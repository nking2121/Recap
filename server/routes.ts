import express, { type Express } from "express";
import { createServer, type Server } from "http";
import { createHash, randomUUID } from "crypto";
import { storage, type LabCredit } from "./storage";
import { db, pool } from "./db";
import { users, cohorts, studentCompletions, cohortStudents as cohortStudentsTable, type Cohort, type Instructor, COURSE_TYPES, PATIENT_CARE_SHIFT_TYPES, isolatedSkillsAllowed } from "@shared/schema";
import { eq, and, inArray } from "drizzle-orm";
import {
  ObjectStorageService,
  ObjectNotFoundError,
} from "./objectStorage";
import { buildEntryReport, entryReportWorkbook } from "./services/entryReports";
import { isEntryReport } from "@shared/entryReports";
import { leadershipEvaluationFormSchema } from "@shared/leadershipEvaluation";
import { STAFF_KINDS } from "@shared/staff";
import { generateStateFileReview, hasStateForm } from "./services/stateFileReview";
import { insertParamedicRequirementSchema, insertAemtRequirementSchema, insertEmtRequirementSchema, insertEmrRequirementSchema, insertCohortSchema, insertCohortInvitationSchema, insertShiftSchema, insertRotationSchema, insertScheduledShiftSchema, insertStudentLabCompletionSchema, insertSkillStepsSchema, insertInstructorSchema, insertUserSchema, insertPatientCareReportSchema, insertIsolatedSkillsReportSchema, insertSiteEvaluationSchema, insertPcrSettingsSchema, insertPcrCompletionSchema, insertIsolatedSkillsSettingsSchema, insertLabAssessmentSettingsSchema, insertGemsisReportSchema, insertCohortRequirementSchema } from "@shared/schema";
import { z } from "zod";
import { describeUser, hashPassword, loadUser, signIn, signOut } from "./auth";
import { accessRules } from "./accessRules";
import { canEnterLabAssessments, documentationStatus, LAB_INPUT_METHODS, PCR_TIME_LIMITS } from "@shared/shiftPolicies";
import { formatMoment, programToday, shiftHours, shiftHoursCount, shiftStart } from "@shared/shiftTimes";
import { patientAgeProblem } from "@shared/patientAge";
import { preceptorEvaluationFormSchema, SUBMITTED_VIA } from "@shared/preceptorEvaluation";
import { getLabRequirements, getStateForm, getStateFormByName, type FormLevel, type LabRequirement, type StateForm } from "@shared/stateForms";

// Custom schema for shift creation that stores dates as text strings
const createShiftSchema = insertShiftSchema.omit({ date: true }).extend({
  date: z.string().min(1, "Date is required"),
  // Add admin-specific fields that aren't in the base schema
  isActive: z.boolean().optional(),
  requiresApproval: z.boolean().optional(),
  // Transform empty strings to undefined for optional fields
  instructorId: z.string().optional().transform(val => val === "" ? undefined : val),
  rotationId: z.string().optional().transform(val => val === "" ? undefined : val),
  // Ensure certificationLevels is properly handled
  certificationLevels: z.array(z.enum(["all", "emr", "emt", "aemt", "paramedic"])).min(1, "At least one certification level is required").default(["all"]),
  // Lab-specific fields
  cohortId: z.string().optional().transform(val => val === "" ? undefined : val),
  instructorSlots: z.number().min(1, "Instructor slots must be at least 1").default(1),
  sessionDescription: z.string().optional().transform(val => val === "" ? undefined : val),
});

// Import the unified shift schema
import { unifiedShiftSchema, programRegistrations } from "@shared/schema";
import { CERTIFICATION_LEVELS, PROGRAM_FEATURES, PROGRAM_TYPES, programRegistrationSchema } from "@shared/programRegistration";
import { sendProgramRegistrationEmail } from "./services/email";
import { fileStore } from "./services/fileStore";

export async function registerRoutes(app: Express): Promise<Server> {
  // Every /api request is checked against accessRules.ts before it reaches the routes below
  app.use("/api", accessRules);

  const newPassword = z.string({ required_error: "Enter a password" }).min(8, "The password must be at least 8 characters").max(200);

  // Authentication
  app.post("/api/auth/login", async (req, res) => {
    try {
      const parsed = z.object({ username: z.string().min(1), password: z.string().min(1) }).safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Username and password are required" });
      }
      const result = await signIn(req, res, parsed.data.username.trim(), parsed.data.password);
      if ("problem" in result) {
        return res.status(result.status).json({ message: result.problem });
      }
      res.json({ user: describeUser(result.user) });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Sign in isn't working right now. Please try again." });
    }
  });

  app.post("/api/auth/logout", async (req, res) => {
    try {
      await signOut(req, res);
      res.json({ message: "Signed out" });
    } catch (error) {
      console.error("Logout error:", error);
      res.status(500).json({ message: "You could not be signed out. Please try again." });
    }
  });

  // Who is signed in on this browser; null when nobody is
  app.get("/api/auth/me", (req, res) => {
    res.set("Cache-Control", "no-store").json({ user: req.user ? describeUser(req.user) : null });
  });

  // Users API routes
  app.get("/api/users", async (req, res) => {
    try {
      const allUsers = await storage.getAllUsers();
      if (req.user!.role !== "admin") {
        // Instructors only need to pick who teaches a lab
        return res.json(allUsers.filter(user => user.role === "instructor" && user.loginEnabled)
          .map(({ id, role, name, firstName, lastName }) => ({ id, role, name, firstName, lastName })));
      }
      res.json(allUsers.map(({ password, ...safeUser }) => safeUser));
    } catch (error) {
      console.error("Users fetch error:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.post("/api/users", async (req, res) => {
    try {
      const parsed = insertUserSchema.extend({
        role: z.enum(["student", "instructor", "admin"]), password: newPassword,
      }).safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.issues[0].message });
      }
      if (await storage.getUserByUsername(parsed.data.username)) {
        return res.status(400).json({ message: "Username already exists" });
      }
      const { password, ...user } = await storage.createUser({
        ...parsed.data, password: await hashPassword(parsed.data.password),
      });
      res.status(201).json({ message: "User created successfully", user });
    } catch (error) {
      console.error("User creation error:", error);
      res.status(500).json({ message: "User creation failed" });
    }
  });

  // Passwords can't be looked up, so an admin sets a new one when someone forgets theirs
  app.put("/api/users/:id/password", async (req, res) => {
    try {
      const parsed = newPassword.safeParse(req.body?.password);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.issues[0].message });
      }
      if (!(await storage.setPassword(req.params.id, await hashPassword(parsed.data)))) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json({ message: "Password changed" });
    } catch (error) {
      console.error("Password change error:", error);
      res.status(500).json({ message: "The password could not be changed" });
    }
  });

  // Paramedic Requirements
  app.get("/api/paramedic-requirements", async (req, res) => {
    try {
      const requirements = await storage.getAllParamedicRequirements();
      res.json(requirements);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch requirements", error });
    }
  });

  app.post("/api/paramedic-requirements", async (req, res) => {
    try {
      const validatedData = insertParamedicRequirementSchema.parse(req.body);
      const requirement = await storage.createOrUpdateParamedicRequirement(validatedData);
      res.json(requirement);
    } catch (error) {
      res.status(400).json({ message: "Invalid requirement data", error });
    }
  });

  app.post("/api/paramedic-requirements/bulk", async (req, res) => {
    try {
      const requirements = req.body;
      const results = await storage.bulkUpdateParamedicRequirements(requirements);
      res.json(results);
    } catch (error) {
      res.status(500).json({ message: "Failed to bulk update paramedic requirements", error });
    }
  });

  // New endpoint to seed OEMS paramedic requirements
  app.post("/api/paramedic-requirements/seed-oems", async (req, res) => {
    try {
      const results = await storage.seedOemsParamedicRequirements();
      res.json({ 
        message: "OEMS paramedic requirements seeded successfully", 
        count: results.length,
        requirements: results 
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to seed OEMS requirements", error });
    }
  });

  // Get paramedic requirements by category
  app.get("/api/paramedic-requirements/category/:category", async (req, res) => {
    try {
      const { category } = req.params;
      const requirements = await storage.getParamedicRequirementsByCategory(category);
      res.json(requirements);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch requirements by category", error });
    }
  });

  // Get skill success rate for a student and requirement
  app.get("/api/skill-success-rate/:studentId/:requirementId", async (req, res) => {
    try {
      const { studentId, requirementId } = req.params;
      const successRate = await storage.getSkillSuccessRate(studentId, requirementId);
      res.json(successRate);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch skill success rate", error });
    }
  });

  // Update skill success rate for a student and requirement
  app.post("/api/skill-success-rate/:studentId/:requirementId", async (req, res) => {
    try {
      const { studentId, requirementId } = req.params;
      const successData = req.body;
      const result = await storage.updateSkillSuccessRate(studentId, requirementId, successData);
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: "Failed to update skill success rate", error });
    }
  });

  // Get OEMS paramedic requirements for student display
  app.get("/api/paramedic-requirements/student-display", async (req, res) => {
    try {
      const requirements = await storage.getOemsParamedicRequirementsForStudent();
      res.json(requirements);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch OEMS requirements for student display", error });
    }
  });

  // AEMT Requirements
  app.get("/api/aemt-requirements", async (req, res) => {
    try {
      const requirements = await storage.getAllAemtRequirements();
      res.json(requirements);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch AEMT requirements", error });
    }
  });

  app.post("/api/aemt-requirements", async (req, res) => {
    try {
      const validatedData = insertAemtRequirementSchema.parse(req.body);
      const requirement = await storage.createOrUpdateAemtRequirement(validatedData);
      res.json(requirement);
    } catch (error) {
      res.status(400).json({ message: "Invalid AEMT requirement data", error });
    }
  });

  app.post("/api/aemt-requirements/bulk", async (req, res) => {
    try {
      const requirements = req.body;
      const results = await storage.bulkUpdateAemtRequirements(requirements);
      res.json(results);
    } catch (error) {
      res.status(400).json({ message: "Failed to bulk save AEMT requirements", error });
    }
  });

  // EMT Requirements
  app.get("/api/emt-requirements", async (req, res) => {
    try {
      const requirements = await storage.getAllEmtRequirements();
      res.json(requirements);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch EMT requirements", error });
    }
  });

  app.post("/api/emt-requirements", async (req, res) => {
    try {
      const validatedData = insertEmtRequirementSchema.parse(req.body);
      const requirement = await storage.createOrUpdateEmtRequirement(validatedData);
      res.json(requirement);
    } catch (error) {
      res.status(400).json({ message: "Invalid EMT requirement data", error });
    }
  });

  app.post("/api/emt-requirements/bulk", async (req, res) => {
    try {
      const requirements = req.body;
      const results = await storage.bulkUpdateEmtRequirements(requirements);
      res.json(results);
    } catch (error) {
      res.status(400).json({ message: "Failed to bulk save EMT requirements", error });
    }
  });

  // EMR Requirements
  app.get("/api/emr-requirements", async (req, res) => {
    try {
      const requirements = await storage.getAllEmrRequirements();
      res.json(requirements);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch EMR requirements", error });
    }
  });

  app.post("/api/emr-requirements", async (req, res) => {
    try {
      const validatedData = insertEmrRequirementSchema.parse(req.body);
      const requirement = await storage.createOrUpdateEmrRequirement(validatedData);
      res.json(requirement);
    } catch (error) {
      res.status(400).json({ message: "Invalid EMR requirement data", error });
    }
  });

  app.post("/api/emr-requirements/bulk", async (req, res) => {
    try {
      const requirements = req.body;
      const results = await storage.bulkUpdateEmrRequirements(requirements);
      res.json(results);
    } catch (error) {
      res.status(400).json({ message: "Failed to bulk save EMR requirements", error });
    }
  });

  // Cohorts
  app.get("/api/cohorts", async (req, res) => {
    try {
      const cohorts = await storage.getAllCohorts();
      res.json(cohorts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch cohorts", error });
    }
  });

  // Cohort Requirements
  app.get("/api/cohorts/:cohortId/requirements", async (req, res) => {
    try {
      const { cohortId } = req.params;
      const requirements = await storage.getCohortRequirements(cohortId);
      res.json(requirements);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch cohort requirements", error });
    }
  });

  // The cohort's (or a requirement set's, or a level's) state form, with the required total that applies to each item
  async function findStateForm(cohortId: unknown, courseType: unknown, setId?: unknown): Promise<{ form: StateForm; cohortId?: string; setId?: string } | null> {
    if (setId) {
      const set = await storage.getRequirementSet(String(setId));
      const form = set && getStateFormByName(set.formName);
      return set && form ? { form, setId: set.id } : null;
    }
    if (cohortId) {
      const cohort = await storage.getCohort(String(cohortId));
      return cohort ? { form: getStateForm(cohort), cohortId: cohort.id } : null;
    }
    const known = COURSE_TYPES.find(type => type === courseType);
    return known ? { form: getStateForm({ type: "", courseType: known }) } : null;
  }

  const levelDefaults: Record<FormLevel, {
    load: () => Promise<{ category: string; subcategory: string; requiredTotal: number }[]>;
    save: (items: { category: string; subcategory: string; requiredTotal: number }[]) => Promise<unknown>;
  }> = {
    paramedic: { load: () => storage.getAllParamedicRequirements(), save: items => storage.bulkUpdateParamedicRequirements(items) },
    aemt: { load: () => storage.getAllAemtRequirements(), save: items => storage.bulkUpdateAemtRequirements(items) },
    emt: { load: () => storage.getAllEmtRequirements(), save: items => storage.bulkUpdateEmtRequirements(items) },
    emr: { load: () => storage.getAllEmrRequirements(), save: items => storage.bulkUpdateEmrRequirements(items) },
  };

  app.get("/api/state-form", async (req, res) => {
    try {
      const found = await findStateForm(req.query.cohortId, req.query.courseType, req.query.setId);
      if (!found) {
        return res.status(404).json({ message: "State form not found" });
      }
      const keyOf = (item: { category: string; subcategory: string }) => `${item.category}:${item.subcategory}`;
      const defaults = new Map((await levelDefaults[found.form.level].load()).map(row => [keyOf(row), row.requiredTotal]));
      const overrides = new Map(
        (found.setId ? await storage.getRequirementSetItems(found.setId)
          : found.cohortId ? await storage.getCohortRequirements(found.cohortId) : []).map(row => [keyOf(row), row]),
      );
      res.json({
        name: found.form.name,
        level: found.form.level,
        sections: found.form.sections.map(section => {
          const items = section.items.map(item => {
            const override = overrides.get(keyOf(item));
            return {
              ...item,
              requiredTotal: override?.requiredTotal ?? defaults.get(keyOf(item)) ?? item.minimum ?? 0,
              overrideId: override?.id,
            };
          });
          const sum = items.filter(item => !item.sum).reduce((total, item) => total + item.requiredTotal, 0);
          return { ...section, items: items.map(item => item.sum ? { ...item, requiredTotal: sum, overrideId: undefined } : item) };
        }),
      });
    } catch (error) {
      console.error("State form error:", error);
      res.status(500).json({ message: "Failed to load the requirements" });
    }
  });

  const requiredTotalsSchema = z.object({
    cohortId: z.string().optional(),
    courseType: z.string().optional(),
    setId: z.string().optional(),
    items: z.array(z.object({
      category: z.string(),
      subcategory: z.string(),
      requiredTotal: z.number().int().min(0).max(100000),
    })),
  });

  app.put("/api/state-form", async (req, res) => {
    try {
      const parsed = requiredTotalsSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.issues[0].message });
      }
      const { cohortId, courseType, setId, items } = parsed.data;
      const found = await findStateForm(cohortId, courseType, setId);
      if (!found) {
        return res.status(404).json({ message: "State form not found" });
      }
      const onForm = found.form.sections.flatMap(section => section.items).filter(item => !item.sum);
      if (!items.every(item => onForm.some(x => x.category === item.category && x.subcategory === item.subcategory))) {
        return res.status(400).json({ message: "That item is not on this state form" });
      }
      if (found.setId) {
        await storage.saveRequirementSetItems(found.setId, items);
      } else if (found.cohortId) {
        const id = found.cohortId;
        await storage.bulkUpdateCohortRequirements(id, items.map(item => ({ ...item, cohortId: id, isOverride: true })));
      } else {
        await levelDefaults[found.form.level].save(items);
      }
      res.json({ message: "Requirements saved" });
    } catch (error) {
      console.error("State form save error:", error);
      res.status(500).json({ message: "Failed to save the requirements" });
    }
  });

  // Named requirement sets (admin only: not listed in accessRules)
  const requirementSetSchema = z.object({
    name: z.string().trim().min(1, "Give the set a name").max(100),
    description: z.string().trim().max(500).nullish(),
  });

  app.get("/api/requirement-sets", async (_req, res) => {
    try {
      res.json(await storage.getRequirementSets());
    } catch (error) {
      console.error("Requirement sets error:", error);
      res.status(500).json({ message: "Failed to load the requirement sets" });
    }
  });

  app.post("/api/requirement-sets", async (req, res) => {
    try {
      const parsed = requirementSetSchema.extend({
        formName: z.string(),
        copyFromSetId: z.string().nullish(),
      }).safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.issues[0].message });
      }
      const { name, description, formName, copyFromSetId } = parsed.data;
      if (!getStateFormByName(formName)) {
        return res.status(400).json({ message: "Pick a state form" });
      }
      const source = copyFromSetId ? await storage.getRequirementSet(copyFromSetId) : undefined;
      if (copyFromSetId && source?.formName !== formName) {
        return res.status(400).json({ message: "You can only copy a set made for the same state form" });
      }
      const set = await storage.createRequirementSet({ name, formName, description, createdBy: req.user!.id });
      if (source) {
        const items = await storage.getRequirementSetItems(source.id);
        await storage.saveRequirementSetItems(set.id, items.map(({ category, subcategory, requiredTotal }) => ({ category, subcategory, requiredTotal })));
      }
      res.status(201).json(set);
    } catch (error) {
      console.error("Requirement set create error:", error);
      res.status(500).json({ message: "Failed to create the requirement set" });
    }
  });

  app.patch("/api/requirement-sets/:id", async (req, res) => {
    try {
      const parsed = requirementSetSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.issues[0].message });
      }
      const set = await storage.updateRequirementSet(req.params.id, parsed.data);
      if (!set) return res.status(404).json({ message: "Requirement set not found" });
      res.json(set);
    } catch (error) {
      console.error("Requirement set update error:", error);
      res.status(500).json({ message: "Failed to update the requirement set" });
    }
  });

  app.delete("/api/requirement-sets/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteRequirementSet(req.params.id);
      if (!deleted) return res.status(404).json({ message: "Requirement set not found" });
      res.json({ message: "Requirement set deleted" });
    } catch (error) {
      console.error("Requirement set delete error:", error);
      res.status(500).json({ message: "Failed to delete the requirement set" });
    }
  });

  app.delete("/api/requirement-sets/items/:itemId", async (req, res) => {
    try {
      const deleted = await storage.deleteRequirementSetItem(req.params.itemId);
      if (!deleted) return res.status(404).json({ message: "Total not found" });
      res.json({ message: "Total removed" });
    } catch (error) {
      res.status(500).json({ message: "Failed to remove the total" });
    }
  });

  // Which set a cohort uses; null puts it back on the program defaults
  app.put("/api/cohorts/:cohortId/requirement-set", async (req, res) => {
    try {
      const parsed = z.object({ setId: z.string().nullable() }).safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Pick a requirement set" });
      }
      const cohort = await storage.getCohort(req.params.cohortId);
      if (!cohort) return res.status(404).json({ message: "Cohort not found" });
      const { setId } = parsed.data;
      if (setId) {
        const set = await storage.getRequirementSet(setId);
        if (!set) return res.status(404).json({ message: "Requirement set not found" });
        if (set.formName !== getStateForm(cohort).name) {
          return res.status(400).json({ message: `That set is for the ${set.formName} form, but ${cohort.name} uses the ${getStateForm(cohort).name} form` });
        }
      }
      await storage.setCohortRequirementSet(cohort.id, setId);
      res.json({ message: "Requirement set saved" });
    } catch (error) {
      console.error("Cohort requirement set error:", error);
      res.status(500).json({ message: "Failed to save the cohort's requirement set" });
    }
  });

  app.get("/api/cohorts/:cohortId/requirements-with-defaults", async (req, res) => {
    try {
      const { cohortId } = req.params;
      const { certificationLevel } = req.query;
      
      if (!certificationLevel || typeof certificationLevel !== 'string') {
        return res.status(400).json({ message: "certificationLevel query parameter is required" });
      }
      
      const requirements = await storage.getCohortRequirementsWithDefaults(cohortId, certificationLevel);
      res.json(requirements);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch cohort requirements with defaults", error });
    }
  });

  app.post("/api/cohorts/:cohortId/requirements", async (req, res) => {
    try {
      const { cohortId } = req.params;
      const validatedData = insertCohortRequirementSchema.parse({
        ...req.body,
        cohortId
      });
      const requirement = await storage.createOrUpdateCohortRequirement(validatedData);
      res.json(requirement);
    } catch (error) {
      res.status(400).json({ message: "Invalid cohort requirement data", error });
    }
  });

  app.post("/api/cohorts/:cohortId/requirements/bulk", async (req, res) => {
    try {
      const { cohortId } = req.params;
      const requirements = req.body.map((req: any) => ({
        ...req,
        cohortId
      }));
      const results = await storage.bulkUpdateCohortRequirements(cohortId, requirements);
      res.json(results);
    } catch (error) {
      res.status(400).json({ message: "Failed to bulk save cohort requirements", error });
    }
  });

  app.delete("/api/cohorts/requirements/:requirementId", async (req, res) => {
    try {
      const { requirementId } = req.params;
      const success = await storage.deleteCohortRequirement(requirementId);
      if (success) {
        res.json({ message: "Requirement deleted successfully" });
      } else {
        res.status(404).json({ message: "Requirement not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to delete cohort requirement", error });
    }
  });

  app.post("/api/cohorts", async (req, res) => {
    try {
      // Extract invitationEmails before validation since it's not part of the cohort schema
      const { invitationEmails, ...cohortData } = req.body;
      
      // Validate the cohort data (dates are already in YYYY-MM-DD format)
      const inputData = insertCohortSchema.parse(cohortData);
      
      const cohort = await storage.createCohort(inputData);
      
      // Send email invitations to students if provided
      if (invitationEmails && invitationEmails.length > 0) {
        await storage.sendCohortInvitations(cohort.id, invitationEmails);
      }
      
      res.status(201).json(cohort);
    } catch (error) {
      res.status(400).json({ message: "Failed to create cohort", error });
    }
  });

  app.get("/api/cohorts/:id", async (req, res) => {
    try {
      const cohort = await storage.getCohort(req.params.id);
      if (!cohort) {
        return res.status(404).json({ message: "Cohort not found" });
      }
      res.json(cohort);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch cohort", error });
    }
  });



  app.put("/api/cohorts/:id", async (req, res) => {
    try {
      // Full cohort update
      const { invitationEmails, ...cohortData } = req.body;
      
      // Validate the cohort data (dates are already in YYYY-MM-DD format)
      const inputData = insertCohortSchema.parse(cohortData);
      
      const cohort = await storage.updateCohort(req.params.id, inputData);
      
      if (!cohort) {
        return res.status(404).json({ message: "Cohort not found" });
      }
      
      // Send email invitations to students if provided
      if (invitationEmails && invitationEmails.length > 0) {
        await storage.sendCohortInvitations(cohort.id, invitationEmails);
      }
      
      res.json(cohort);
    } catch (error) {
      res.status(400).json({ message: "Failed to update cohort", error });
    }
  });

  // Cohort Students
  app.get("/api/cohorts/:cohortId/students", async (req, res) => {
    try {
      // Use the new enrollment system
      const enrollments = await storage.getCurrentEnrollmentsByCohort(req.params.cohortId);
      
      if (enrollments.length === 0) {
        // No students enrolled in this cohort
        res.json([]);
        return;
      }
      
      // Get student details for enrolled students
      const studentIds = enrollments.map(e => e.studentId);
      const students = await db.select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        name: users.name,
        email: users.email,
        studentLevel: users.studentLevel,
        institution: users.institution
      }).from(users).where(inArray(users.id, studentIds));
      
      res.json(students);
    } catch (error) {
      console.error("Error fetching cohort students:", error);
      res.json([]); // Return empty array instead of all students
    }
  });

  // New enrollment system endpoints
  app.post("/api/enrollments", async (req, res) => {
    try {
      const { studentId, cohortId } = req.body;
      
      if (!studentId || !cohortId) {
        return res.status(400).json({ message: "Student ID and Cohort ID are required" });
      }
      
      const enrollment = await storage.enrollStudent(studentId, cohortId, req.user!.id);
      res.status(201).json(enrollment);
    } catch (error) {
      console.error("Error enrolling student:", error);
      res.status(500).json({ message: "Failed to enroll student", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  app.patch("/api/enrollments/:studentId/status", async (req, res) => {
    try {
      const { status, reason } = req.body;
      
      if (!status || !['graduated', 'withdrawn', 'transferred'].includes(status)) {
        return res.status(400).json({ message: "Valid status is required" });
      }
      
      const enrollment = await storage.updateEnrollmentStatus(req.params.studentId, status, reason, req.user!.id);
      if (!enrollment) {
        return res.status(404).json({ message: "Student enrollment not found" });
      }
      
      res.json(enrollment);
    } catch (error) {
      console.error("Error updating enrollment status:", error);
      res.status(500).json({ message: "Failed to update enrollment status", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  app.get("/api/enrollments/:studentId/history", async (req, res) => {
    try {
      const history = await storage.getEnrollmentHistory(req.params.studentId);
      res.json(history);
    } catch (error) {
      console.error("Error fetching enrollment history:", error);
      res.status(500).json({ message: "Failed to fetch enrollment history", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Get all current enrollments for dashboard metrics
  app.get("/api/enrollments/current", async (req, res) => {
    try {
      const currentEnrollments = await storage.getAllCurrentEnrollments();
      res.json(currentEnrollments);
    } catch (error) {
      console.error("Error fetching current enrollments:", error);
      res.status(500).json({ message: "Failed to fetch current enrollments", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Student cohort lookup endpoints used by progress page
  app.get("/api/current-enrollments/student/:studentId", async (req, res) => {
    try {
      const enrollments = await storage.getCurrentEnrollmentsByStatus('active');
      const studentEnrollments = enrollments.filter((e: any) => e.studentId === req.params.studentId);
      res.json(studentEnrollments);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch student enrollments", error });
    }
  });

  app.get("/api/cohort-students/student/:studentId", async (req, res) => {
    try {
      const enrollments = await storage.getCurrentEnrollmentsByStatus('active');
      const cohorts = await storage.getAllCohorts();
      const studentEnrollments = enrollments.filter((e: any) => e.studentId === req.params.studentId);
      res.json(studentEnrollments.map(enrollment => {
        const cohort = cohorts.find(cohort => cohort.id === enrollment.cohortId);
        return { ...enrollment, cohortName: cohort?.name ?? null, certificationLevel: cohort?.type ?? null };
      }));
    } catch (error) {
      res.status(500).json({ message: "Error fetching student cohorts", error });
    }
  });

  app.get("/api/cohorts/:cohortId/enrollment-history", async (req, res) => {
    try {
      const history = await storage.getEnrollmentHistoryByCohort(req.params.cohortId);
      res.json(history);
    } catch (error) {
      console.error("Error fetching cohort enrollment history:", error);
      res.status(500).json({ message: "Failed to fetch cohort enrollment history", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Get all students from all cohorts
  app.get('/api/students/all', async (req, res) => {
    try {
      // Use the ORM approach since raw queries don't work with Neon
      const allStudents = await db.select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        name: users.name,
        email: users.email,
        studentLevel: users.studentLevel,
        institution: users.institution
      }).from(users).where(eq(users.role, 'student'));
      
      res.json(allStudents);
    } catch (error) {
      console.error('Error fetching all students:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  // Cohort Invitations
  app.get("/api/cohorts/:cohortId/invitations", async (req, res) => {
    try {
      const invitations = await storage.getCohortInvitations(req.params.cohortId);
      res.json(invitations);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch invitations", error });
    }
  });

  app.post("/api/cohorts/:cohortId/invitations", async (req, res) => {
    try {
      const { cohortId } = req.params;
      const { emails } = req.body;
      if (!Array.isArray(emails) || emails.length === 0) {
        return res.status(400).json({ message: "emails array is required" });
      }
      const invitations = await storage.sendCohortInvitations(cohortId, emails);
      res.json({ sent: invitations.length, invitations });
    } catch (error) {
      console.error("Failed to send invitations:", error);
      res.status(500).json({ message: "Failed to send invitations", error });
    }
  });

  // Shifts
  app.get("/api/shifts", async (req, res) => {
    try {
      const shifts = await storage.getAllShifts();
      res.json(shifts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch shifts", error });
    }
  });

  // Get available shifts for student signup
  app.get("/api/shifts/available", async (req, res) => {
    try {
      const shifts = await storage.getAllShifts();
      res.json(shifts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch available shifts", error });
    }
  });

  // Get unified shifts (both clinical/field shifts and lab sessions)
  // Lab dates are saved as midnight UTC; send just the day so it reads the same in every time zone
  const labSessionDay = (session: { date: Date }) => session.date.toISOString().slice(0, 10);

  // The place a shift is at, by name. Shifts made from a rotation may hold the street address as their location.
  const siteNames = async () => {
    const names = new Map((await storage.getAllRotations()).map(rotation => [rotation.id, rotation.location]));
    return (shift: { rotationId: string | null; location: string }) => names.get(shift.rotationId ?? "") ?? shift.location;
  };

  app.get("/api/unified-shifts", async (req, res) => {
    try {
      const shifts = await storage.getAllShifts();
      const labSessions = await storage.getAllLabSessions();
      const signupCounts = new Map<string, number>();
      for (const { shiftId } of await storage.getShiftSignups()) {
        signupCounts.set(shiftId, (signupCounts.get(shiftId) ?? 0) + 1);
      }
      
      // Transform lab sessions to match shift format for unified view
      const transformedLabSessions = labSessions.map((session: any) => ({
        id: session.id,
        title: session.title,
        location: session.location,
        site: session.location,
        date: labSessionDay(session),
        startTime: session.startTime,
        endTime: session.endTime,
        shiftType: "lab",
        cohortId: session.cohortId,
        labType: session.labType,
        sessionType: session.sessionType,
        skills: session.skills,
        certificationLevel: session.certificationLevel,
        instructorId: session.instructorId,
        maxStudents: session.maxStudents,
        currentStudents: session.currentStudents,
        status: session.status,
        notes: session.notes,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
        // Add capacity info for consistency
        studentSlots: session.maxStudents,
        // Mark as lab session for frontend identification
        isLabSession: true,
      }));
      
      const siteOf = await siteNames();
      const shiftsWithCounts = shifts.map((shift: any) => ({
        ...shift,
        site: siteOf(shift),
        currentStudents: signupCounts.get(shift.id) ?? 0,
      }));
      
      // Combine both types
      const unifiedShifts = [...shiftsWithCounts, ...transformedLabSessions];
      
      res.json(unifiedShifts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch unified shifts", error });
    }
  });

  app.get("/api/shifts/:id", async (req, res) => {
    try {
      const shift = await storage.getShift(req.params.id);
      if (!shift) {
        return res.status(404).json({ message: "Shift not found" });
      }
      res.json(shift);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch shift", error });
    }
  });



  app.post("/api/shifts", async (req, res) => {
    try {
      const validatedData = createShiftSchema.parse(req.body);
      const shift = await storage.createShift(validatedData);
      res.status(201).json(shift);
    } catch (error) {
      res.status(400).json({ message: "Failed to create shift", error });
    }
  });

  // Create unified shift (handles both clinical/field shifts and lab sessions)
  app.post("/api/unified-shifts", async (req, res) => {
    try {
      const validatedData = unifiedShiftSchema.parse(req.body);
      
      // Transform the data for database insertion
      const shiftData = {
        ...validatedData,
        date: new Date(validatedData.date),
        // Set appropriate capacity field based on shift type
        studentSlots: validatedData.shiftType === "lab" ? validatedData.maxStudents || 8 : validatedData.studentSlots || 1,
        // For lab sessions, set maxStudents if not provided
        maxStudents: validatedData.shiftType === "lab" ? validatedData.maxStudents || 8 : undefined,
        // For lab sessions, set currentStudents to 0
        currentStudents: validatedData.shiftType === "lab" ? 0 : undefined,
      };
      
      const shift = await storage.createShift(shiftData);
      res.status(201).json(shift);
    } catch (error) {
      res.status(400).json({ message: "Failed to create unified shift", error });
    }
  });

  app.patch("/api/shifts/:id", async (req, res) => {
    try {
      const shift = await storage.updateShift(req.params.id, req.body);
      if (!shift) {
        return res.status(404).json({ message: "Shift not found" });
      }
      res.json(shift);
    } catch (error) {
      res.status(400).json({ message: "Failed to update shift", error });
    }
  });

  app.delete("/api/shifts/:id", async (req, res) => {
    try {
      const success = await storage.deleteShift(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Shift not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete shift", error });
    }
  });

  // Admin Shifts - Admin-specific shift management
  app.get("/api/admin/shifts", async (req, res) => {
    try {
      const [shifts, signups, siteOf] = await Promise.all([storage.getAllShifts(), storage.getShiftSignups(), siteNames()]);
      const signupsByShift = new Map<string, typeof signups>();
      for (const signup of signups) {
        signupsByShift.set(signup.shiftId, [...(signupsByShift.get(signup.shiftId) ?? []), signup]);
      }
      res.json(shifts.map(shift => ({ ...shift, site: siteOf(shift), signups: signupsByShift.get(shift.id) ?? [] })));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch admin shifts", error });
    }
  });

  // Unit, times and preceptor the clinical site gave each student, entered after signups close
  const optionalTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).or(z.literal("")).transform(value => value || null);
  const shiftAssignmentsSchema = z.object({
    assignments: z.array(z.object({
      scheduledShiftId: z.string(),
      unit: z.string().trim().transform(value => value || null),
      preceptorName: z.string().trim().transform(value => value || null),
      startTime: optionalTime,
      endTime: optionalTime,
    }).refine(a => Boolean(a.startTime) === Boolean(a.endTime), "Enter both a start and an end time")).min(1),
  });

  app.patch("/api/admin/shifts/:id/assignments", async (req, res) => {
    try {
      const parsed = shiftAssignmentsSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.issues[0].message });
      }
      if (!(await storage.assignShiftStudents(req.params.id, parsed.data.assignments))) {
        return res.status(404).json({ message: "One of these students is no longer on this shift" });
      }
      res.json({ message: "Assignments saved" });
    } catch (error) {
      console.error("Shift assignment error:", error);
      res.status(500).json({ message: "Failed to save assignments" });
    }
  });

  app.post("/api/admin/shifts", async (req, res) => {
  try {
    console.log("Raw date received:", req.body.date);
    console.log("Date type:", typeof req.body.date);
    const validatedData = createShiftSchema.parse(req.body);
    console.log("Validated date:", validatedData.date);
    console.log("Validated date type:", typeof validatedData.date);
    const shift = await storage.createShift(validatedData);
    res.status(201).json(shift);
  } catch (error) {
    res.status(400).json({ message: "Failed to create admin shift", error });
  }
});

app.patch("/api/admin/shifts/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const validatedData = createShiftSchema.parse(req.body);
    const shift = await storage.updateShift(id, validatedData);
    
    // NEW: Integrate with progress tracking service for shift completion
    if (validatedData.status === 'completed' && shift) {
      try {
        const { ProgressTrackingService } = await import('./services/ProgressTrackingService');
        const progressService = new ProgressTrackingService();
        
        // Get all students enrolled in this shift
        const shiftEnrollments = await storage.getShiftEnrollments(id);
        
        // Track shift completion for each enrolled student
        for (const enrollment of shiftEnrollments) {
          try {
            await progressService.trackShiftCompletion(shift, enrollment.studentId, enrollment.cohortId);
            console.log(`Progress tracking completed for shift completion by student ${enrollment.studentId}`);
          } catch (studentProgressError) {
            console.error(`Progress tracking error for student ${enrollment.studentId}:`, studentProgressError);
            // Continue with other students even if one fails
          }
        }
      } catch (progressError) {
        console.error('Progress tracking error (non-blocking):', progressError);
        // Don't fail the shift update if progress tracking fails
      }
    }
    
    res.json(shift);
  } catch (error) {
    res.status(400).json({ message: "Failed to update admin shift", error });
  }
});

  // Rotations
  app.get("/api/rotations", async (req, res) => {
    try {
      const rotations = await storage.getAllRotations();
      res.json(rotations);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch rotations", error });
    }
  });

  app.get("/api/rotations/:id", async (req, res) => {
    try {
      const rotation = await storage.getRotation(req.params.id);
      if (!rotation) {
        return res.status(404).json({ message: "Rotation not found" });
      }
      res.json(rotation);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch rotation", error });
    }
  });

  app.post("/api/rotations", async (req, res) => {
    try {
      const validatedData = insertRotationSchema.parse(req.body);
      const rotation = await storage.createRotation(validatedData);
      res.status(201).json(rotation);
    } catch (error) {
      res.status(400).json({ message: "Failed to create rotation", error });
    }
  });

  app.patch("/api/rotations/:id", async (req, res) => {
    try {
      const rotation = await storage.updateRotation(req.params.id, req.body);
      if (!rotation) {
        return res.status(404).json({ message: "Rotation not found" });
      }
      res.json(rotation);
    } catch (error) {
      res.status(400).json({ message: "Failed to update rotation", error });
    }
  });

  app.delete("/api/rotations/:id", async (req, res) => {
    try {
      const success = await storage.deleteRotation(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Rotation not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete rotation", error });
    }
  });

  // Scheduled Shifts
  app.get("/api/scheduled-shifts", async (req, res) => {
    try {
      const scheduledShifts = await storage.getAllScheduledShifts();
      res.json(scheduledShifts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch scheduled shifts", error });
    }
  });

  app.get("/api/scheduled-shifts/:id", async (req, res) => {
    try {
      const scheduledShift = await storage.getScheduledShift(req.params.id);
      if (!scheduledShift) {
        return res.status(404).json({ message: "Scheduled shift not found" });
      }
      res.json(scheduledShift);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch scheduled shift", error });
    }
  });

  app.get("/api/students/:studentId/scheduled-shifts", async (req, res) => {
    try {
      const scheduledShifts = await storage.getScheduledShiftsByStudent(req.params.studentId);
      res.json(scheduledShifts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch student scheduled shifts", error });
    }
  });

  // Get student shifts (completed and in-progress)
  app.get("/api/students/:studentId/shifts", async (req, res) => {
    try {
      // Query shifts using raw SQL
      const shifts = await pool.query(`
        SELECT * FROM shifts 
        WHERE user_id = $1 
        ORDER BY date DESC
      `, [req.params.studentId]);
      
      res.json((shifts.rows || []).map((shift: any) => ({
        ...shift,
        site: shift.location, // Map location to site for compatibility
        hours: 12 // Default hours if not stored
      })));
    } catch (error) {
      console.error("Error fetching student shifts:", error);
      res.status(500).json({ message: "Failed to fetch student shifts", error: error.message });
    }
  });

  // Get shift details with PCRs, evaluations, and skills
  app.get("/api/shifts/:shiftId/details", async (req, res) => {
    try {
      const shiftId = req.params.shiftId;
      
      // Get PCRs for this shift
      const pcrsResult = await pool.query(`
        SELECT * FROM pcrs WHERE shift_id = $1
      `, [shiftId]);
      
      // Get evaluations for this shift  
      const evaluationsResult = await pool.query(`
        SELECT * FROM shift_evaluations WHERE shift_id = $1
      `, [shiftId]);
      
      // Get isolated skills for this shift
      const skillsResult = await pool.query(`
        SELECT * FROM isolated_skills WHERE shift_id = $1
      `, [shiftId]);
      
      res.json({
        pcrs: pcrsResult.rows || [],
        evaluations: evaluationsResult.rows || [],
        isolatedSkills: skillsResult.rows || []
      });
    } catch (error) {
      console.error("Error fetching shift details:", error);
      res.status(500).json({ message: "Failed to fetch shift details", error: error.message });
    }
  });

  app.get("/api/shifts/:shiftId/scheduled-shifts", async (req, res) => {
    try {
      const scheduledShifts = await storage.getScheduledShiftsByShift(req.params.shiftId);
      res.json(scheduledShifts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch shift scheduled shifts", error });
    }
  });

  app.post("/api/scheduled-shifts", async (req, res) => {
    try {
      const validatedData = insertScheduledShiftSchema.parse(req.body);
      const scheduledShift = await storage.createScheduledShift(validatedData);
      res.status(201).json(scheduledShift);
    } catch (error) {
      res.status(400).json({ message: "Failed to create scheduled shift", error });
    }
  });

  app.patch("/api/scheduled-shifts/:id", async (req, res) => {
    try {
      const scheduledShift = await storage.updateScheduledShift(req.params.id, req.body);
      if (!scheduledShift) {
        return res.status(404).json({ message: "Scheduled shift not found" });
      }
      res.json(scheduledShift);
    } catch (error) {
      res.status(400).json({ message: "Failed to update scheduled shift", error });
    }
  });

  app.get("/api/admin/shifts-to-audit", async (_req, res) => {
    try {
      res.json(await storage.getShiftsToAudit());
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch shifts to audit", error });
    }
  });

  app.patch("/api/scheduled-shifts/:id/audit", async (req, res) => {
    try {
      const { audited } = req.body;
      if (typeof audited !== "boolean") {
        return res.status(400).json({ message: "audited (boolean) is required" });
      }
      const scheduledShift = await storage.updateScheduledShift(req.params.id, {
        documentationAudited: audited,
        documentationAuditedAt: audited ? new Date() : null,
        documentationAuditedBy: audited ? req.user!.id : null,
      });
      if (!scheduledShift) {
        return res.status(404).json({ message: "Scheduled shift not found" });
      }
      res.json(scheduledShift);
    } catch (error) {
      res.status(500).json({ message: "Failed to update audit status", error });
    }
  });

  app.patch("/api/scheduled-shifts/:id/lock", async (req, res) => {
    try {
      const { locked } = req.body;
      if (typeof locked !== "boolean") {
        return res.status(400).json({ message: "locked (boolean) is required" });
      }

      const existing = await storage.getScheduledShift(req.params.id);
      if (!existing) {
        return res.status(404).json({ message: "Scheduled shift not found" });
      }

      // Unlocking after the time limit has passed also reopens it, or it would still be closed
      const lockedShift = await storage.getShift(existing.shiftId);
      const pastDeadline = !!lockedShift && documentationStatus(await storage.getPcrSettings(), {
        date: lockedShift.date,
        startTime: existing.assignedStartTime ?? lockedShift.startTime,
        endTime: existing.assignedEndTime ?? lockedShift.endTime,
      }, {}).state === "closed";

      const scheduledShift = await storage.updateScheduledShift(req.params.id, {
        documentationLocked: locked,
        documentationLockedAt: locked ? new Date() : null,
        documentationReopenedAt: locked || !pastDeadline ? null : new Date(),
      });

      // When locking, record field/clinical hours as a completion so progress updates
      if (locked && lockedShift && shiftHoursCount(lockedShift, existing)) {
        const shift = lockedShift;
        // Find the student's active cohort enrollment
        const enrollments = await storage.getCurrentEnrollmentsByStatus('active');
        const enrollment = enrollments.find((e: any) => e.studentId === existing.studentId);

        if (shift && enrollment) {
          const hoursQty = Math.round(shiftHours(shift, existing));
          const subcategory = shift.shiftType === 'capstone' ? 'fieldInternshipHours'
            : shift.shiftType === 'field' ? 'fieldEMS' : 'emergencyDepartment';

          // Remove any existing hours completion for this shift to avoid double-counting
          await db.delete(studentCompletions).where(
            and(
              eq(studentCompletions.studentId, existing.studentId),
              eq(studentCompletions.shiftId, shift.id),
              eq(studentCompletions.category, 'clinical_field_hours')
            )
          );

          await storage.recordStudentCompletion({
            studentId: existing.studentId,
            cohortId: enrollment.cohortId,
            requirementType: 'clinical',
            category: 'clinical_field_hours',
            subcategory,
            quantity: hoursQty,
            shiftId: shift.id,
            status: 'completed',
          });
        }
      }

      res.json(scheduledShift);
    } catch (error) {
      console.error("Failed to update lock status:", error);
      res.status(500).json({ message: "Failed to update lock status", error });
    }
  });

  // Student Lab Completions
  app.get("/api/student-lab-completions", async (req, res) => {
    try {
      const completions = await storage.getAllStudentLabCompletions();
      res.json(completions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch lab completions", error });
    }
  });

  app.get("/api/students/:studentId/lab-completions", async (req, res) => {
    try {
      const completions = await storage.getStudentLabCompletionsByStudent(req.params.studentId);
      res.json(completions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch student lab completions", error });
    }
  });

  app.get("/api/cohorts/:cohortId/lab-completions", async (req, res) => {
    try {
      const completions = await storage.getStudentLabCompletionsByCohort(req.params.cohortId);
      res.json(completions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch cohort lab completions", error });
    }
  });

  app.post("/api/student-lab-completions", async (req, res) => {
    try {
      const validatedData = insertStudentLabCompletionSchema.parse(req.body);
      const completion = await storage.createStudentLabCompletion(validatedData);
      res.status(201).json(completion);
    } catch (error) {
      res.status(400).json({ message: "Failed to create lab completion", error });
    }
  });

  app.patch("/api/student-lab-completions/:id", async (req, res) => {
    try {
      const completion = await storage.updateStudentLabCompletion(req.params.id, req.body);
      if (!completion) {
        return res.status(404).json({ message: "Lab completion not found" });
      }
      res.json(completion);
    } catch (error) {
      res.status(400).json({ message: "Failed to update lab completion", error });
    }
  });

  app.delete("/api/student-lab-completions/:id", async (req, res) => {
    try {
      const success = await storage.deleteStudentLabCompletion(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Lab completion not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete lab completion", error });
    }
  });

  // Patient Care Reports API routes
  app.get("/api/patient-care-reports", async (req, res) => {
    try {
      const reports = await storage.getAllPatientCareReports();
      res.json(reports);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch PCR reports", error });
    }
  });

  app.get("/api/students/:studentId/patient-care-reports", async (req, res) => {
    try {
      const reports = await storage.getPatientCareReportsByStudent(req.params.studentId);
      res.json(reports);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch student PCR reports", error });
    }
  });

  // Get individual PCR report by ID
  app.get("/api/patient-care-reports/:id", async (req, res) => {
    try {
      const report = await storage.getPatientCareReport(req.params.id);
      if (!report) {
        return res.status(404).json({ message: "PCR report not found" });
      }
      res.json(report);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch PCR report", error });
    }
  });

  // Why a student can't add or change documentation for a shift, or null if they can
  const documentationProblem = async (shiftId: string, studentId: string): Promise<string | null> => {
    const shift = await storage.getShift(shiftId);
    const signup = (await storage.getScheduledShiftsByShift(shiftId)).find(s => s.studentId === studentId && s.status !== "cancelled");
    if (!shift || !signup) return "You aren't signed up for this shift";
    const { state, deadline } = documentationStatus(await storage.getPcrSettings(), {
      date: shift.date,
      startTime: signup.assignedStartTime ?? shift.startTime,
      endTime: signup.assignedEndTime ?? shift.endTime,
    }, signup);
    switch (state) {
      case "awaiting-approval": return "This shift signup hasn't been approved yet";
      case "upcoming": return "Documentation opens when the shift starts";
      case "locked": return "Documentation for this shift is locked. Ask an admin to unlock it.";
      case "closed": return `Documentation for this shift closed ${formatMoment(deadline!)}. Ask an admin to reopen it.`;
      default: return null;
    }
  };

  // Not the student's to fill in on their own report
  const reviewFields = { reviewedBy: true, reviewNotes: true } as const;

  app.post("/api/patient-care-reports", async (req, res) => {
    try {
      // The cohort comes from the student's enrollment, so it is never taken from the form
      const { cohortId, ...report } = insertPatientCareReportSchema.omit(reviewFields).parse(req.body);
      const ageProblem = patientAgeProblem(report.patientAge, report.patientAgeUnit ?? "years");
      if (ageProblem) return res.status(400).json({ message: ageProblem });
      const problem = await documentationProblem(report.shiftId, report.studentId);
      if (problem) return res.status(403).json({ message: problem });
      res.status(201).json(await storage.createPatientCareReport(report));
    } catch (error) {
      console.error('Error creating PCR:', error);
      res.status(400).json({ message: "Failed to create PCR report", error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.patch("/api/patient-care-reports/:id", async (req, res) => {
    try {
      const changes = insertPatientCareReportSchema.omit({ studentId: true, shiftId: true, cohortId: true, ...reviewFields }).partial().parse(req.body);
      const existing = await storage.getPatientCareReport(req.params.id);
      if (!existing) {
        return res.status(404).json({ message: "PCR report not found" });
      }
      if (changes.patientAge !== undefined || changes.patientAgeUnit !== undefined) {
        const { patientAge, patientAgeUnit } = { ...existing, ...changes };
        const ageProblem = patientAge === null ? "" : patientAgeProblem(patientAge, patientAgeUnit);
        if (ageProblem) return res.status(400).json({ message: ageProblem });
      }
      const problem = await documentationProblem(existing.shiftId, existing.studentId);
      if (problem) return res.status(403).json({ message: problem });
      res.json(await storage.updatePatientCareReport(existing.id, changes));
    } catch (error) {
      console.error('Error updating PCR:', error);
      res.status(400).json({ message: "Failed to update PCR report", error });
    }
  });

  // Admin feedback on how to improve a PCR's narrative. Admin only (not listed in accessRules).
  app.put("/api/patient-care-reports/:id/review", async (req, res) => {
    try {
      const { reviewNotes } = z.object({ reviewNotes: z.string().max(5000) }).parse(req.body);
      const report = await storage.reviewPatientCareReport(req.params.id, req.user!.id, reviewNotes);
      if (!report) return res.status(404).json({ message: "PCR report not found" });
      res.json(report);
    } catch (error) {
      console.error("Error saving PCR feedback:", error);
      res.status(400).json({ message: "The feedback could not be saved", error: error instanceof Error ? error.message : String(error) });
    }
  });

  // The student opened the feedback. An admin reading the PCR doesn't count.
  app.post("/api/patient-care-reports/:id/review-seen", async (req, res) => {
    try {
      if (req.user?.role === "student") await storage.markPatientCareReviewSeen(req.params.id);
      res.json({ ok: true });
    } catch (error) {
      console.error("Error marking PCR feedback seen:", error);
      res.status(500).json({ message: "Failed to mark feedback as read" });
    }
  });

  app.get("/api/students/:studentId/pcr-feedback", async (req, res) => {
    try {
      res.json(await storage.getPatientCareFeedback(req.params.studentId));
    } catch (error) {
      console.error("Error fetching PCR feedback:", error);
      res.status(500).json({ message: "Failed to fetch PCR feedback" });
    }
  });

  // Get PCRs by shift ID for cohort management
  app.get("/api/pcrs/:shiftId", async (req, res) => {
    try {
      const shiftId = req.params.shiftId;
      const studentId = req.query.studentId as string;
      
      let reports;
      if (studentId) {
        // Filter by both shift and student
        reports = await storage.getPatientCareReportsByShiftAndStudent(shiftId, studentId);
      } else {
        // Fallback to shift-only filtering (for admin/cohort management)
        reports = await storage.getPatientCareReportsByShift(shiftId);
      }
      
      res.json(reports);
    } catch (error) {
      console.error('Error fetching PCRs for shift:', error);
      res.status(500).json({ message: "Failed to fetch PCR reports for shift", error: error instanceof Error ? error.message : String(error) });
    }
  });

  // Isolated Skills Reports API routes
  app.get("/api/isolated-skills-reports", async (req, res) => {
    try {
      const reports = await storage.getAllIsolatedSkillsReports();
      res.json(reports);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch isolated skills reports", error });
    }
  });

  app.get("/api/students/:studentId/isolated-skills-reports", async (req, res) => {
    try {
      const reports = await storage.getIsolatedSkillsReportsByStudent(req.params.studentId);
      res.json(reports);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch student isolated skills reports", error });
    }
  });

  // Get Isolated Skills Reports by shift ID
  app.get("/api/isolated-skills-reports/:shiftId", async (req, res) => {
    try {
      const shiftId = req.params.shiftId;
      const studentId = req.query.studentId as string;
      console.log('Fetching Isolated Skills Reports for shiftId:', shiftId, 'and studentId:', studentId);
      
      let reports;
      if (studentId) {
        // Filter by both shift and student
        reports = await storage.getIsolatedSkillsReportsByShiftAndStudent(shiftId, studentId);
      } else {
        // Fallback to shift-only filtering (for admin/cohort management)
        reports = await storage.getIsolatedSkillsReportsByShift(shiftId);
      }
      
      res.json(reports);
    } catch (error) {
      console.error('Error fetching Isolated Skills Reports for shift:', error);
      res.status(500).json({ message: "Failed to fetch Isolated Skills Reports for shift", error: error instanceof Error ? error.message : String(error) });
    }
  });

  // Get single Isolated Skills Report by ID
  app.get("/api/isolated-skills-reports/report/:id", async (req, res) => {
    try {
      const reportId = req.params.id;
      console.log('Fetching Isolated Skills Report by ID:', reportId);
      const report = await storage.getIsolatedSkillsReportById(reportId);
      if (!report) {
        return res.status(404).json({ message: "Isolated skills report not found" });
      }
      res.json(report);
    } catch (error) {
      console.error('Error fetching Isolated Skills Report by ID:', error);
      res.status(500).json({ message: "Failed to fetch Isolated Skills Report", error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.post("/api/isolated-skills-reports", async (req, res) => {
    try {
      const validatedData = insertIsolatedSkillsReportSchema.omit(reviewFields).parse(req.body);
      const shift = await storage.getShift(validatedData.shiftId);
      if (!shift) {
        return res.status(404).json({ message: "Shift not found" });
      }
      if (!isolatedSkillsAllowed(await storage.getIsolatedSkillsSettings(), shift.shiftType)) {
        return res.status(403).json({ message: "Your program doesn't allow isolated skills to be documented on this type of shift" });
      }
      const { cohortId, ...report } = validatedData;
      const problem = await documentationProblem(report.shiftId, report.studentId);
      if (problem) return res.status(403).json({ message: problem });
      res.status(201).json(await storage.createIsolatedSkillsReport(report));
    } catch (error) {
      console.error('Error creating isolated skills report:', error);
      res.status(400).json({ message: "Failed to create isolated skills report", error });
    }
  });

  app.patch("/api/isolated-skills-reports/:id", async (req, res) => {
    try {
      const changes = insertIsolatedSkillsReportSchema.omit({ studentId: true, shiftId: true, cohortId: true, ...reviewFields }).partial().parse(req.body);
      const existing = await storage.getIsolatedSkillsReportById(req.params.id);
      if (!existing) {
        return res.status(404).json({ message: "Isolated skills report not found" });
      }
      const problem = await documentationProblem(existing.shiftId, existing.studentId);
      if (problem) return res.status(403).json({ message: problem });
      res.json(await storage.updateIsolatedSkillsReport(existing.id, changes));
    } catch (error) {
      console.error('Error updating isolated skills report:', error);
      res.status(400).json({ message: "Failed to update isolated skills report", error });
    }
  });

  // Get skills by shift ID for cohort management
  app.get("/api/skills/:shiftId", async (req, res) => {
    try {
      // For demo purposes, return sample skills based on shift ID pattern
      const shiftId = req.params.shiftId;
      let sampleSkills: any[] = [];
      
      if (shiftId.includes('-1')) {
        // First shift - multiple skills
        sampleSkills = [
          {
            id: `skill-${shiftId}-1`,
            shiftId: shiftId,
            skillName: "IV Insertion",
            difficultyLevel: "Intermediate",
            successful: true,
            notes: "Performed successfully on first attempt"
          },
          {
            id: `skill-${shiftId}-2`,
            shiftId: shiftId,
            skillName: "Patient Assessment",
            difficultyLevel: "Basic",
            successful: true,
            notes: "Complete assessment conducted"
          },
          {
            id: `skill-${shiftId}-3`,
            shiftId: shiftId,
            skillName: "Medication Administration",
            difficultyLevel: "Advanced",
            successful: false,
            notes: "Calculation error, required preceptor assistance"
          },
          {
            id: `skill-${shiftId}-4`,
            shiftId: shiftId,
            skillName: "Airway Management",
            difficultyLevel: "Advanced",
            successful: true,
            notes: "Endotracheal intubation successful"
          }
        ];
      } else if (shiftId.includes('-2')) {
        // Second shift - fewer skills
        sampleSkills = [
          {
            id: `skill-${shiftId}-1`,
            shiftId: shiftId,
            skillName: "CPR/AED",
            difficultyLevel: "Basic",
            successful: true,
            notes: "High-quality compressions maintained"
          },
          {
            id: `skill-${shiftId}-2`,
            shiftId: shiftId,
            skillName: "Advanced Cardiac Life Support",
            difficultyLevel: "Advanced",
            successful: true,
            notes: "Led resuscitation efforts effectively"
          }
        ];
      }
      
      res.json(sampleSkills);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch skills for shift", error });
    }
  });

  // Preceptor Evaluations API routes

  // What the student may see: that an evaluation came in, and its contents once an admin has reviewed it.
  // The preceptor's contact details and request to be called by the coordinator stay with the admins.
  app.get("/api/students/:studentId/preceptor-evaluations", async (req, res) => {
    try {
      const evaluations = await storage.getPreceptorEvaluationsByStudent(req.params.studentId);
      res.json(evaluations.map((evaluation) => {
        const { id, studentId, shiftId, preceptorName, completedAt, createdAt } = evaluation;
        if (!evaluation.reviewedAt) {
          return { id, studentId, shiftId, preceptorName, completedAt, createdAt, reviewed: false };
        }
        const { contactCoordinator, coordinatorPhoneNumber, preceptorEmail, reviewedBy, ...visible } = evaluation;
        return { ...visible, reviewed: true };
      }));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch student preceptor evaluations", error });
    }
  });

  app.get("/api/admin/students/:studentId/preceptor-evaluations", async (req, res) => {
    try {
      res.json(await storage.getPreceptorEvaluationsByStudent(req.params.studentId));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch student preceptor evaluations", error });
    }
  });

  // Evaluations waiting for review, and shifts that have none
  app.get("/api/admin/preceptor-evaluations", async (_req, res) => {
    try {
      const today = programToday();
      const [toReview, unevaluated] = await Promise.all([
        storage.getPreceptorEvaluationsToReview(),
        storage.getUnevaluatedShifts(today),
      ]);
      res.json({ toReview, unevaluated });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch preceptor evaluations", error });
    }
  });

  app.patch("/api/admin/preceptor-evaluations/:id/review", async (req, res) => {
    try {
      const { reviewed } = z.object({ reviewed: z.boolean() }).parse(req.body);
      const evaluation = await storage.setPreceptorEvaluationReviewed(req.params.id, reviewed ? req.user!.id : null);
      if (!evaluation) {
        return res.status(404).json({ message: "Evaluation not found" });
      }
      res.json(evaluation);
    } catch (error) {
      res.status(400).json({ message: "Failed to update the evaluation", error });
    }
  });

  app.post("/api/scheduled-shifts/:id/evaluation-link", async (req, res) => {
    try {
      const signup = await storage.getScheduledShift(req.params.id);
      if (!signup) {
        return res.status(404).json({ message: "Shift not found" });
      }
      if (signup.status === "pending") {
        return res.status(403).json({ message: "This shift signup hasn't been approved yet" });
      }
      res.json({ token: await storage.getPreceptorEvaluationToken(req.params.id) });
    } catch (error) {
      res.status(500).json({ message: "Failed to create the evaluation link", error });
    }
  });

  // Opened by preceptors, who have no login: the token in the link is what lets them in
  app.get("/api/evaluation-links/:token", async (req, res) => {
    try {
      const request = await storage.getPreceptorEvaluationRequest(req.params.token);
      if (!request) {
        return res.status(404).json({ message: "This evaluation link isn't valid" });
      }
      res.json(request);
    } catch (error) {
      res.status(500).json({ message: "The evaluation could not be loaded" });
    }
  });

  app.post("/api/evaluation-links/:token", async (req, res) => {
    try {
      const { submittedVia, ...answers } = req.body ?? {};
      const form = preceptorEvaluationFormSchema.safeParse(answers);
      const via = z.enum(SUBMITTED_VIA).safeParse(submittedVia);
      if (!form.success || !via.success) {
        return res.status(400).json({ message: "Some required answers are missing" });
      }
      const result = await storage.submitPreceptorEvaluation(req.params.token, form.data, via.data);
      if (result === "not-found") {
        return res.status(404).json({ message: "This evaluation link isn't valid" });
      }
      if (result === "already-submitted") {
        return res.status(409).json({ message: "This evaluation has already been submitted" });
      }
      res.status(201).json({ submitted: true });
    } catch (error) {
      console.error("Error submitting preceptor evaluation:", error);
      res.status(500).json({ message: "The evaluation could not be saved. Please try again." });
    }
  });

  // PCR Settings API routes
  app.get("/api/pcr-settings", async (req, res) => {
    try {
      res.json(await storage.getPcrSettings());
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch PCR settings", error });
    }
  });

  app.post("/api/pcr-settings", async (req, res) => {
    try {
      const validatedData = insertPcrSettingsSchema.extend({ timeLimit: z.enum(PCR_TIME_LIMITS) }).parse(req.body);
      const settings = await storage.updatePcrSettings(validatedData);
      res.json(settings);
    } catch (error) {
      res.status(400).json({ message: "Failed to save PCR settings", error });
    }
  });

  // PCR Completion Tracking API endpoints
  app.get("/api/pcr-completions/shift/:shiftId", async (req, res) => {
    try {
      const { shiftId } = req.params;
      const completions = await storage.getPcrCompletionsByShift(shiftId);
      res.json(completions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch PCR completions for shift", error });
    }
  });

  app.get("/api/pcr-completions/student/:studentId", async (req, res) => {
    try {
      const { studentId } = req.params;
      const completions = await storage.getPcrCompletionsByStudent(studentId);
      res.json(completions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch PCR completions for student", error });
    }
  });

  app.post("/api/pcr-completions", async (req, res) => {
    try {
      const validatedData = insertPcrCompletionSchema.parse(req.body);
      const completion = await storage.createPcrCompletion(validatedData);
      res.json(completion);
    } catch (error) {
      res.status(400).json({ message: "Failed to create PCR completion", error });
    }
  });

  app.put("/api/pcr-completions/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const completion = await storage.updatePcrCompletion(id, req.body);
      if (!completion) {
        return res.status(404).json({ message: "PCR completion not found" });
      }
      res.json(completion);
    } catch (error) {
      res.status(400).json({ message: "Failed to update PCR completion", error });
    }
  });

  app.post("/api/pcr-completions/:id/calculate-deadline", async (req, res) => {
    try {
      const { id } = req.params;
      const deadline = await storage.calculatePcrDeadline(id);
      res.json({ deadline: deadline.toISOString() });
    } catch (error) {
      res.status(400).json({ message: "Failed to calculate PCR deadline", error });
    }
  });

  // Mark PCR as completed for a student
  app.post("/api/shifts/:shiftId/pcr-complete", async (req, res) => {
    try {
      const { shiftId } = req.params;
      const { studentId } = req.body;
      
      if (!studentId) {
        return res.status(400).json({ message: "Student ID is required" });
      }
      
      await storage.markPcrCompleted(shiftId, studentId);
      res.json({ message: "PCR marked as completed successfully" });
    } catch (error) {
      res.status(400).json({ message: "Failed to mark PCR as completed", error });
    }
  });

  // Test endpoints for PCR requirement integration
  app.get("/api/pcr-requirement-mappings", async (req, res) => {
    try {
      const mappings = await storage.getPcrRequirementMappings();
      res.json({ 
        count: mappings.length,
        mappings: mappings.slice(0, 10), // Show first 10 for testing
        sample: mappings[0] // Show structure
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch PCR requirement mappings", error: error.message });
    }
  });

  // NEW: Student Progress Tracking API Endpoints
  app.get("/api/students/:studentId/progress", async (req, res) => {
    try {
      const { studentId } = req.params;
      const { cohortId } = req.query;

      if (!cohortId) {
        return res.status(400).json({ message: "Cohort ID is required" });
      }

      // Compute clinical hours directly from scheduled_shifts (always accurate)
      const liveHours = await computeStudentHoursFromShifts(studentId);
      const totalClinicalHours = sumClinicalHours(liveHours);

      // Get student progress summary (for PCR-derived data: patient contacts, pathology, skills)
      const progressSummary = await storage.getStudentProgress(studentId, cohortId as string);

      if (!progressSummary) {
        // Return live hours only (no PCR data yet)
        const totalHours = totalHoursOf(liveHours);
        return res.json({ ...liveHours, totalClinicalHours, totalHours, totalPatientContacts: 0, successfullyLedALSCalls: await storage.countPassedAlsLeads(studentId) });
      }

      // Merge: live hours override pre-computed hours, PCR data stays from summary
      const totalHours = totalHoursOf(liveHours);

      res.json({
        ...(await getFormTotals(studentId, cohortId as string)),
        ...progressSummary, ...liveHours, totalClinicalHours, totalHours,
        successfullyLedALSCalls: await storage.countPassedAlsLeads(studentId),
      });
    } catch (error) {
      console.error("Error fetching student progress:", error);
      res.status(500).json({ message: "Failed to fetch student progress", error: error.message });
    }
  });

  // Where a student stands among the active students of their cohort. Only their own totals and places are sent, never a classmate's.
  app.get("/api/students/:studentId/rankings", async (req, res) => {
    try {
      const { studentId } = req.params;
      const cohortId = String(req.query.cohortId ?? "");
      const classmates = await db.select({ studentId: cohortStudentsTable.studentId }).from(cohortStudentsTable)
        .where(and(eq(cohortStudentsTable.cohortId, cohortId), eq(cohortStudentsTable.status, "active")));
      if (!classmates.some(classmate => classmate.studentId === studentId)) {
        return res.status(404).json({ message: "Student is not in this cohort" });
      }

      const totals = await Promise.all(classmates.map(async ({ studentId: id }) => {
        const hours = await computeStudentHoursFromShifts(id);
        const summary: Record<string, any> = (await storage.getStudentProgress(id, cohortId)) ?? {};
        const count = (...keys: string[]) => keys.reduce((sum, key) => sum + (Number(summary[key]) || 0), 0);
        return {
          id,
          hours: totalHoursOf(hours),
          patientContacts: count("totalPatientContacts"),
          ivs: count("ivAccess"),
          medications: count("imInjection", "intranasalMedication", "intraosseousMedication", "ivBolusMedication", "otherMedicationAdmin"),
        };
      }));
      const mine = totals.find(total => total.id === studentId)!;
      const placeIn = (key: "hours" | "patientContacts" | "ivs" | "medications") => ({
        total: mine[key],
        // Students with the same total share a place
        rank: 1 + totals.filter(total => total[key] > mine[key]).length,
        tied: totals.filter(total => total[key] === mine[key]).length > 1,
      });
      res.json({
        cohortSize: totals.length,
        hours: placeIn("hours"), patientContacts: placeIn("patientContacts"),
        ivs: placeIn("ivs"), medications: placeIn("medications"),
      });
    } catch (error) {
      console.error("Error ranking student:", error);
      res.status(500).json({ message: "Failed to rank student", error: (error as Error).message });
    }
  });

  // Totals on the state forms that the saved summary has no fields for: each lab skill and simulation, and the split ages
  async function getFormTotals(studentId: string, cohortId: string): Promise<Record<string, number>> {
    const totals: Record<string, number> = { preschoolContacts: 0, schoolAged6To12Contacts: 0 };
    for (const { status, category, subcategory, quantity } of await storage.getStudentCompletions(studentId, cohortId)) {
      if (status !== "completed") continue;
      const key = ["labIsolatedSkills", "labSimulations"].includes(category) ? subcategory
        : subcategory === "preschool_3_5_years" ? "preschoolContacts"
        : subcategory === "school_aged_6_12_years" || subcategory === "schoolAged" ? "schoolAged6To12Contacts"
        : null;
      if (key) totals[key] = (totals[key] ?? 0) + quantity;
    }
    // Each approved GEMSIS report PDF counts as one report
    const gemsis = await storage.countApprovedGemsisReports(studentId, cohortId);
    totals.gemsisPcrs = Object.values(gemsis).reduce((sum, count) => sum + count, 0);
    return totals;
  }

  // Completed totals for the State File Review, matching the student progress pages
  async function getStateReportProgress(studentId: string, cohortId: string): Promise<any> {
    // Recalculate the saved totals first so the official form is never out of date
    if (!(await storage.updateStudentProgressSummary(studentId, cohortId))) {
      throw new Error(`Could not recalculate progress for student ${studentId}`);
    }
    const summary = await storage.getStudentProgress(studentId, cohortId);
    const hours = await computeStudentHoursFromShifts(studentId);

    const successRates: Record<string, any> = {};
    for (const req of await storage.getParamedicRequirementsByCategory('skills')) {
      if (['iv_access', 'iv_bolus_medication', 'endotracheal_intubation', 'supraglottic_airway'].includes(req.subcategory)) {
        successRates[req.subcategory] = await storage.getSkillSuccessRate(studentId, req.id);
      }
    }

    return {
      ...(await getFormTotals(studentId, cohortId)),
      ...summary, ...hours, totalClinicalHours: sumClinicalHours(hours), successRates,
      successfullyLedALSCalls: await storage.countPassedAlsLeads(studentId),
    };
  }

  // Ambulance and MFR hours are already in fieldEMSHours
  function totalHoursOf(hours: Record<string, number>): number {
    const { ambulanceHours, mfrHours, ...counted } = hours;
    return Object.values(counted).reduce((sum, value) => sum + (Number(value) || 0), 0);
  }

  function sumClinicalHours(hours: Record<string, number>): number {
    return ['emergencyDepartmentHours', 'icuHours', 'laborAndDeliveryHours', 'orHours',
      'cathLabHours', 'psychHours', 'pediatricsClinicalHours', 'otherClinicalHours']
      .reduce((sum, key) => sum + (hours[key] || 0), 0);
  }

  async function computeStudentHoursFromShifts(studentId: string): Promise<Record<string, number>> {
    const scheduledShifts = await storage.getScheduledShiftsByStudent(studentId);
    const hours: Record<string, number> = {
      fieldEMSHours: 0, emergencyDepartmentHours: 0, icuHours: 0,
      laborAndDeliveryHours: 0, orHours: 0, psychHours: 0,
      medicalDirectorHours: 0, leadershipHours: 0, otherClinicalHours: 0,
      cathLabHours: 0, pediatricsClinicalHours: 0, fieldInternshipHours: 0,
      // Both also counted in fieldEMSHours; the state form lists them separately
      ambulanceHours: 0, mfrHours: 0,
    };
    // Each shift counts from its start time to its end time, once it is over
    for (const ss of scheduledShifts) {
      const shift = await storage.getShift(ss.shiftId).catch(() => null);
      if (!shift || !shiftHoursCount(shift, ss)) continue;
      const h = shiftHours(shift, ss);
      const key = shiftToHourKey(shift);
      hours[key] = (hours[key] || 0) + h;
      if (key === "fieldEMSHours") hours[shift?.shiftType?.toLowerCase() === "mfr" ? "mfrHours" : "ambulanceHours"] += h;
    }
    return hours;
  }

  function shiftToHourKey(shift: any): string {
    const loc = (shift.location || "").toLowerCase();
    const type = (shift.shiftType || "").toLowerCase();
    // Shift types offered when creating a shift are unambiguous, so check them before the location
    const byType: Record<string, string> = {
      "leadership": "leadershipHours", "er": "emergencyDepartmentHours", "icu": "icuHours",
      "labor and delivery": "laborAndDeliveryHours", "pediatrics": "pediatricsClinicalHours",
      "ems": "fieldEMSHours", "mfr": "fieldEMSHours",
      "capstone": "fieldInternshipHours",
    };
    if (byType[type]) return byType[type];
    // Hospital shifts are often named for the department, e.g. "Kennestone ER"
    const title = (shift.title || "").toLowerCase();
    const byTitle: [RegExp, string][] = [
      [/\b(er|ed)\b|emergency/, "emergencyDepartmentHours"], [/\bicu\b|intensive care/, "icuHours"],
      [/\bl ?& ?d\b|labor|delivery/, "laborAndDeliveryHours"], [/\bor\b|operating room|surgery/, "orHours"],
      [/cath/, "cathLabHours"], [/pediatric|\bpeds\b/, "pediatricsClinicalHours"], [/psych/, "psychHours"],
    ];
    const titled = byTitle.find(([words]) => words.test(title));
    if (titled) return titled[1];
    if (loc.includes("emergency") || loc.includes(" ed ") || loc.includes("/ed") || type === "ed") return "emergencyDepartmentHours";
    if (loc.includes("icu") || loc.includes("intensive care")) return "icuHours";
    if (loc.includes("labor") || loc.includes("delivery") || loc.includes(" ob ")) return "laborAndDeliveryHours";
    if (loc.includes("operating room") || loc.includes(" or ") || loc.includes("surgery")) return "orHours";
    if (loc.includes("cath lab") || loc.includes("catheterization")) return "cathLabHours";
    if (loc.includes("pediatric")) return "pediatricsClinicalHours";
    if (loc.includes("psych") || type === "psych") return "psychHours";
    if (loc.includes("medical director") || type === "medical director") return "medicalDirectorHours";
    if (type === "field" || loc.includes("ems") || loc.includes("ambulance") || loc.includes("metro")) return "fieldEMSHours";
    return "otherClinicalHours";
  }

  app.get("/api/students/:studentId/completions", async (req, res) => {
    try {
      const { studentId } = req.params;
      const { cohortId, category } = req.query;
      
      // Get student completions
      const completions = await storage.getStudentCompletions(
        studentId, 
        cohortId as string, 
        category as string
      );
      
      res.json({
        count: completions.length,
        completions
      });
    } catch (error) {
      console.error("Error fetching student completions:", error);
      res.status(500).json({ message: "Failed to fetch student completions", error: error.message });
    }
  });

  app.get("/api/cohorts/:cohortId/progress", async (req, res) => {
    try {
      const { cohortId } = req.params;
      
      // Get all student progress for a cohort
      const cohortProgress = await storage.getStudentProgressByCohort(cohortId);
      
      res.json({
        count: cohortProgress.length,
        progress: cohortProgress
      });
    } catch (error) {
      console.error("Error fetching cohort progress:", error);
      res.status(500).json({ message: "Failed to fetch cohort progress", error: error.message });
    }
  });

  app.get("/api/students/:studentId/pcr-requirement-completions", async (req, res) => {
    try {
      const completions = await storage.getPcrRequirementCompletionsByStudent(req.params.studentId);
      res.json({ 
        count: completions.length,
        completions 
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch PCR requirement completions", error: error.message });
    }
  });

  // Populate initial PCR requirement mappings (for testing)
  app.post("/api/pcr-requirement-mappings/populate", async (req, res) => {
    try {
      // Check if mappings already exist
      const existingMappings = await storage.getPcrRequirementMappings();
      if (existingMappings.length > 0) {
        return res.json({ message: `Already populated. Found ${existingMappings.length} existing mappings.` });
      }

      // Sample mappings for testing
      const mappings = [
        { pcrFieldType: 'pathology', pcrFieldValue: 'cardiac-arrest', requirementCategory: 'patient_assessment', requirementSubcategory: 'cardiac', pointsAwarded: 1 },
        { pcrFieldType: 'pathology', pcrFieldValue: 'cardiac-dysrhythmia', requirementCategory: 'patient_assessment', requirementSubcategory: 'cardiac', pointsAwarded: 1 },
        { pcrFieldType: 'intervention', pcrFieldValue: 'chest-compressions', requirementCategory: 'cardiac_skills', requirementSubcategory: 'cpr', pointsAwarded: 1 },
        { pcrFieldType: 'intervention', pcrFieldValue: 'defibrillation', requirementCategory: 'cardiac_skills', requirementSubcategory: 'defibrillation', pointsAwarded: 1 },
        { pcrFieldType: 'intervention', pcrFieldValue: 'endotracheal-intubation', requirementCategory: 'airway_skills', requirementSubcategory: 'intubation', pointsAwarded: 1 },
        { pcrFieldType: 'intervention', pcrFieldValue: 'iv-access', requirementCategory: 'iv_medication_skills', requirementSubcategory: 'iv_access', pointsAwarded: 1 },
        { pcrFieldType: 'intervention', pcrFieldValue: 'iv-bolus-medication', requirementCategory: 'iv_medication_skills', requirementSubcategory: 'medication_administration', pointsAwarded: 1 }
      ];

      await storage.createPcrRequirementMappings(mappings);
      res.json({ message: `Successfully populated ${mappings.length} PCR requirement mappings for testing.` });
    } catch (error) {
      res.status(500).json({ message: "Failed to populate PCR requirement mappings", error: error.message });
    }
  });

  // Isolated Skills Settings
  app.get("/api/isolated-skills-settings", async (req, res) => {
    try {
      res.json(await storage.getIsolatedSkillsSettings());
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch isolated skills settings", error });
    }
  });

  app.post("/api/isolated-skills-settings", async (req, res) => {
    try {
      const validatedData = insertIsolatedSkillsSettingsSchema.parse(req.body);
      const settings = await storage.updateIsolatedSkillsSettings(validatedData);
      res.json(settings);
    } catch (error) {
      res.status(400).json({ message: "Failed to save isolated skills settings", error });
    }
  });

  // Lab Assessment Settings
  app.get("/api/lab-assessment-settings", async (req, res) => {
    try {
      res.json(await storage.getLabAssessmentSettings());
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch lab assessment settings", error });
    }
  });

  app.post("/api/lab-assessment-settings", async (req, res) => {
    try {
      const validatedData = insertLabAssessmentSettingsSchema.extend({ inputMethod: z.enum(LAB_INPUT_METHODS) }).parse(req.body);
      const settings = await storage.updateLabAssessmentSettings(validatedData);
      res.json(settings);
    } catch (error) {
      res.status(400).json({ message: "Failed to save lab assessment settings", error });
    }
  });

  // Student Registration Route
  app.post("/api/students/register", async (req, res) => {
    try {
      const {
        email,
        password,
        firstName,
        lastName,
        institution,
        studentLevel,
        graduationDate,
        invitationToken,
        cohortId,
        // Extra fields stored as metadata
        phone,
        dateOfBirth,
        streetAddress,
        city,
        state,
        zipCode,
        emergencyContactName,
        emergencyContactPhone,
        emergencyContactRelationship,
        highSchoolGraduated,
        collegeEducation,
        currentCertifications,
        previousEmsExperience,
        medicalConditions,
        medications,
        allergies,
        motivationStatement,
        backgroundCheck,
        drugScreening,
      } = req.body;

      if (!email || !password || !firstName || !lastName || !institution || !studentLevel || !graduationDate) {
        return res.status(400).json({ message: "All required fields must be filled out" });
      }

      // Use email as username — check for duplicates
      const existingUser = await storage.getUserByUsername(email);
      if (existingUser) {
        return res.status(400).json({ message: "An account with this email already exists" });
      }

      const strongPassword = newPassword.safeParse(password);
      if (!strongPassword.success) {
        return res.status(400).json({ message: strongPassword.error.issues[0].message });
      }

      // Accounts are by invitation only, and the invitation decides the cohort
      const invitation = invitationToken && cohortId
        ? (await storage.getCohortInvitations(String(cohortId))).find(inv =>
            inv.token === invitationToken && inv.status === "pending" && inv.expiresAt > new Date())
        : undefined;
      if (!invitation) {
        return res.status(400).json({ message: "Invalid or expired invitation" });
      }

      const newUser = await storage.createUser({
        username: email,
        password: await hashPassword(strongPassword.data),
        email,
        role: "student",
        name: `${firstName} ${lastName}`,
        firstName,
        lastName,
        institution,
        studentLevel,
        graduationDate: new Date(graduationDate),
      });
      await storage.enrollStudent(newUser.id, invitation.cohortId);
      await storage.updateCohortInvitationStatus(invitation.id, "accepted");

      const { password: _, ...userResponse } = newUser;
      res.status(201).json({
        message: "Registration successful",
        user: userResponse,
        redirectUrl: "/",
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ message: "Registration failed", error: error.message });
    }
  });

  // Object storage routes for EKG strip uploads
  app.get("/objects/:objectPath(*)", loadUser, async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(
        req.path,
      );
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error checking object access:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.put("/api/ekg-images", async (req, res) => {
    if (!req.body.imageURL) {
      return res.status(400).json({ error: "imageURL is required" });
    }

    try {
      const objectStorageService = new ObjectStorageService();
      const objectPath = objectStorageService.normalizeObjectEntityPath(
        req.body.imageURL,
      );

      res.status(200).json({
        objectPath: objectPath,
      });
    } catch (error) {
      console.error("Error setting EKG image:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Instructors API routes. Passwords live with the login in users, so they are never saved or sent here.
  const instructorDetailsSchema = insertInstructorSchema.omit({ password: true });
  const withoutPassword = ({ password, ...instructor }: Instructor) => instructor;

  const staffKind = z.enum(STAFF_KINDS.map(kind => kind.value) as ["faculty", "adjunct"]);
  /** The login of the faculty member or adjunct with this id, when it is the admin making the change */
  const isOwnLogin = async (req: any, instructorId: string) =>
    (await storage.getStaff()).some(member => member.id === instructorId && member.userId === req.user?.id);

  app.get("/api/instructors", async (req, res) => {
    try {
      res.json(await storage.getStaff());
    } catch (error) {
      res.status(500).json({ message: "Error fetching instructors" });
    }
  });

  app.get("/api/instructors/:id", async (req, res) => {
    try {
      const instructor = await storage.getInstructor(req.params.id);
      if (!instructor) {
        return res.status(404).json({ message: "Instructor not found" });
      }
      res.json(withoutPassword(instructor));
    } catch (error) {
      res.status(500).json({ message: "Error fetching instructor" });
    }
  });

  // A faculty member or adjunct always gets a login: they sign in with their email and the starting password given here
  app.post("/api/instructors", async (req, res) => {
    try {
      const parsed = z.object({
        firstName: z.string().trim().min(1, "Enter a first name").max(100),
        lastName: z.string().trim().min(1, "Enter a last name").max(100),
        email: z.string().trim().email("Enter a valid email"),
        phone: z.string().trim().max(40).optional().default(""),
        certificationLevel: z.enum(["EMR", "EMT", "AEMT", "Paramedic"], { required_error: "Pick a certification level" }),
        notes: z.string().trim().max(2000).nullish(),
        kind: staffKind,
        password: newPassword,
      }).safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.issues[0].message });
      }
      const { kind, password, notes, ...details } = parsed.data;
      const result = await storage.createStaffMember({ ...details, notes: notes || null }, kind, await hashPassword(password));
      if ("problem" in result) {
        return res.status(400).json({ message: result.problem });
      }
      res.status(201).json(withoutPassword(result.instructor));
    } catch (error) {
      console.error("Instructor create error:", error);
      res.status(500).json({ message: "The instructor could not be added" });
    }
  });

  // Their username and login access are changed through /login below, which keeps their account in step
  app.put("/api/instructors/:id", async (req, res) => {
    try {
      const details = instructorDetailsSchema.omit({ username: true, hasLoginAccess: true, lastLoginAt: true }).parse(req.body);
      const instructor = await storage.updateInstructor(req.params.id, details);
      if (!instructor) {
        return res.status(404).json({ message: "Instructor not found" });
      }
      res.json(withoutPassword(instructor));
    } catch (error) {
      res.status(400).json({ message: "Invalid instructor data" });
    }
  });

  app.delete("/api/instructors/:id", async (req, res) => {
    try {
      if (await isOwnLogin(req, req.params.id)) {
        return res.status(400).json({ message: "You can't remove yourself" });
      }
      const success = await storage.deleteInstructor(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Instructor not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Error deleting instructor" });
    }
  });

  app.put("/api/instructors/:id/login", async (req, res) => {
    try {
      const parsed = z.object({
        username: z.string().trim().min(3, "The username must be at least 3 characters").optional(),
        password: newPassword.optional(),
        hasLoginAccess: z.enum(["true", "false"]).optional(),
        kind: staffKind.optional(),
      }).safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.issues[0].message });
      }
      if ((parsed.data.kind === "adjunct" || parsed.data.hasLoginAccess === "false") && await isOwnLogin(req, req.params.id)) {
        return res.status(400).json({ message: "You can't take away your own admin access" });
      }
      const { password, ...login } = parsed.data;
      const result = await storage.updateInstructorLogin(req.params.id, {
        ...login, ...(password && { passwordHash: await hashPassword(password) }),
      });
      if (!result) {
        return res.status(404).json({ message: "Instructor not found" });
      }
      if ("problem" in result) {
        return res.status(400).json({ message: result.problem });
      }
      res.json(withoutPassword(result.instructor));
    } catch (error) {
      console.error("Instructor login error:", error);
      res.status(500).json({ message: "The login could not be changed" });
    }
  });

  // Student Dashboard API endpoints
  app.get("/api/cohort-students/student/:studentId", async (req, res) => {
    try {
      const cohortStudents = await storage.getCohortStudentsByStudent(req.params.studentId);
      res.json(cohortStudents);
    } catch (error) {
      res.status(500).json({ message: "Error fetching student cohorts", error });
    }
  });

  app.get("/api/student-lab-completions/student/:studentId", async (req, res) => {
    try {
      const completions = await storage.getStudentLabCompletionsByStudent(req.params.studentId);
      res.json(completions);
    } catch (error) {
      res.status(500).json({ message: "Error fetching student lab completions", error });
    }
  });

  app.get("/api/shifts/student/:studentId", async (req, res) => {
    try {
      // Get scheduled shifts for this student
      const scheduledShifts = await storage.getScheduledShiftsByStudent(req.params.studentId);
      
      // Enrich with full shift data
      const enrichedShifts = await Promise.all(
        scheduledShifts.map(async (scheduledShift: any) => {
          try {
            const shift = await storage.getShift(scheduledShift.shiftId);
            if (shift) {
              return {
                ...scheduledShift,
                // From the student's start time to their end time; it counts toward their totals once the shift is over
                hours: shiftHours(shift, scheduledShift),
                hoursCounted: shiftHoursCount(shift, scheduledShift),
                // The student's own assigned times and preceptor replace the shift's general ones
                shift: {
                  ...shift,
                  startTime: scheduledShift.assignedStartTime ?? shift.startTime,
                  endTime: scheduledShift.assignedEndTime ?? shift.endTime,
                  // Taken together, so one preceptor's name never appears with another's email
                  ...((scheduledShift.assignedPreceptorName || scheduledShift.assignedPreceptorEmail) && {
                    preceptorName: scheduledShift.assignedPreceptorName,
                    preceptorEmail: scheduledShift.assignedPreceptorEmail,
                  }),
                }
              };
            } else {
              console.warn(`Shift not found for scheduled shift ${scheduledShift.id}`);
              return scheduledShift;
            }
          } catch (error) {
            console.error(`Error fetching shift ${scheduledShift.shiftId}:`, error);
            return scheduledShift;
          }
        })
      );
      
      res.json(enrichedShifts);
    } catch (error) {
      res.status(500).json({ message: "Error fetching student shifts", error });
    }
  });

  // Student sign up for a shift
  app.post("/api/shifts/:shiftId/signup", async (req, res) => {
    try {
      
      const { studentId } = req.body;
      if (!studentId) {
        return res.status(400).json({ message: "Student ID is required" });
      }
      
      // Check if shift exists
      const shift = await storage.getShift(req.params.shiftId);
      if (!shift) {
        return res.status(404).json({ message: "Shift not found" });
      }
      
      if (new Date() >= shiftStart(shift)) {
        return res.status(400).json({ message: "Cannot sign up for shifts that have already started" });
      }
      
      // Checks the open slots and the admin's signup windows
      const result = await storage.signUpForShift(req.params.shiftId, studentId);
      if ("problem" in result) {
        return res.status(400).json({ message: result.problem });
      }
      const scheduledShift = result.signup;
      
      // Create PCR completion record for clinical and field shifts
      const shiftDetails = await storage.getShift(req.params.shiftId);
      if (shiftDetails && PATIENT_CARE_SHIFT_TYPES.includes(shiftDetails.shiftType)) {
        try {
          const pcrDeadline = await storage.calculatePcrDeadline(req.params.shiftId);
          await storage.createPcrCompletion({
            shiftId: req.params.shiftId,
            studentId: studentId,
            deadline: pcrDeadline,
            status: "pending"
          });
        } catch (error) {
          console.warn(`Failed to create PCR completion record for shift ${req.params.shiftId}:`, error);
        }
      }
      
      console.log("Signup successful:", { shiftId: req.params.shiftId, studentId, scheduledShiftId: scheduledShift.id });
      res.json({ message: "Successfully signed up for shift", scheduledShiftId: scheduledShift.id, needsApproval: scheduledShift.status === "pending" });
    } catch (error) {
      console.error("Signup error:", error);
      res.status(500).json({ message: "Error signing up for shift", error });
    }
  });

  // A student dropping a shift they signed up for
  app.delete("/api/shifts/:shiftId/students/:studentId", async (req, res) => {
    try {
      const problem = await storage.dropShift(req.params.shiftId, req.params.studentId);
      if (problem) {
        return res.status(403).json({ message: problem });
      }
      res.json({ message: "Student successfully dropped from shift" });
    } catch (error) {
      console.error("Drop student error:", error);
      res.status(500).json({ message: "Error dropping student from shift", error });
    }
  });

  // Signups made through a window that requires approval
  app.post("/api/admin/scheduled-shifts/:id/approve", async (req, res) => {
    try {
      if (!(await storage.approveSignup(req.params.id))) {
        return res.status(409).json({ message: "This signup is no longer waiting for approval" });
      }
      res.json({ message: "Signup approved" });
    } catch (error) {
      res.status(500).json({ message: "Failed to approve the signup" });
    }
  });

  app.post("/api/admin/scheduled-shifts/:id/decline", async (req, res) => {
    try {
      if (!(await storage.declineSignup(req.params.id))) {
        return res.status(409).json({ message: "This signup is no longer waiting for approval" });
      }
      res.json({ message: "Signup declined" });
    } catch (error) {
      res.status(500).json({ message: "Failed to decline the signup" });
    }
  });

  // Instructor Dashboard API endpoints
  app.get("/api/cohorts/instructor/:instructorId", async (req, res) => {
    try {
      const cohorts = await storage.getCohortsByInstructor(req.params.instructorId);
      res.json(cohorts);
    } catch (error) {
      res.status(500).json({ message: "Error fetching instructor cohorts", error });
    }
  });

  app.get("/api/cohort-students/instructor/:instructorId", async (req, res) => {
    try {
      const students = await storage.getStudentsByInstructor(req.params.instructorId);
      res.json(students);
    } catch (error) {
      res.status(500).json({ message: "Error fetching instructor students", error });
    }
  });

  app.get("/api/shifts/instructor/:instructorId", async (req, res) => {
    try {
      const shifts = await storage.getShiftsByInstructor(req.params.instructorId);
      res.json(shifts);
    } catch (error) {
      res.status(500).json({ message: "Error fetching instructor shifts", error });
    }
  });

  app.get("/api/student-lab-completions/instructor/:instructorId", async (req, res) => {
    try {
      const completions = await storage.getStudentLabCompletionsByInstructor(req.params.instructorId);
      res.json(completions);
    } catch (error) {
      res.status(500).json({ message: "Error fetching instructor lab completions", error });
    }
  });

  // Lab sessions scheduled for a cohort
  const labTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a start and end time");
  const createLabSessionsSchema = z.object({
    cohortId: z.string().min(1, "Choose a cohort"),
    dates: z.array(z.string().date()).min(1, "Choose a date"),
    startTime: labTime,
    endTime: labTime,
    instructorIds: z.array(z.string()),
  });

  app.get("/api/lab-sessions", async (req, res) => {
    try {
      const [sessions, instructors, allCohorts] = await Promise.all([
        storage.getAllLabSessions(), storage.getLabSessionInstructors(), storage.getAllCohorts(),
      ]);
      res.json(sessions.map(session => ({
        ...session,
        date: labSessionDay(session),
        cohortName: allCohorts.find(cohort => cohort.id === session.cohortId)?.name ?? null,
        instructors: instructors.filter(i => i.labSessionId === session.id).map(({ id, name }) => ({ id, name })),
      })).sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)));
    } catch (error) {
      console.error("Lab session list error:", error);
      res.status(500).json({ message: "Failed to fetch lab sessions" });
    }
  });

  app.post("/api/lab-sessions", async (req, res) => {
    try {
      const parsed = createLabSessionsSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.issues[0].message });
      }
      const { cohortId, dates, startTime, endTime, instructorIds } = parsed.data;
      const cohort = (await storage.getAllCohorts()).find(c => c.id === cohortId);
      if (!cohort) {
        return res.status(404).json({ message: "Cohort not found" });
      }
      const sessions = await storage.createLabSessions(
        Array.from(new Set(dates)).map(date => ({
          cohortId,
          date: new Date(date),
          startTime,
          endTime,
          title: `${cohort.name} Lab`,
          sessionType: "Lab Session",
          labType: "Skills Lab",
          location: "Lab",
          certificationLevel: cohort.type,
        })),
        Array.from(new Set(instructorIds)),
      );
      res.status(201).json(sessions);
    } catch (error) {
      console.error("Lab session create error:", error);
      res.status(500).json({ message: "Failed to create lab session" });
    }
  });

  const updateLabSessionSchema = createLabSessionsSchema.omit({ dates: true, instructorIds: true }).extend({
    date: z.string().date(),
    addInstructorIds: z.array(z.string()),
    removeInstructorIds: z.array(z.string()),
  });

  app.put("/api/lab-sessions/:id", async (req, res) => {
    try {
      const parsed = updateLabSessionSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.issues[0].message });
      }
      const { cohortId, date, startTime, endTime, addInstructorIds, removeInstructorIds } = parsed.data;
      const cohort = (await storage.getAllCohorts()).find(c => c.id === cohortId);
      if (!cohort) {
        return res.status(404).json({ message: "Cohort not found" });
      }
      const existing = await storage.getLabSession(req.params.id);
      if (existing && existing.cohortId !== cohortId && (await storage.getLabEvaluations(existing.id)).length > 0) {
        return res.status(409).json({ message: "Students have been evaluated in this lab, so its cohort can't be changed" });
      }
      const session = await storage.updateLabSession(req.params.id, {
        cohortId,
        date: new Date(date),
        startTime,
        endTime,
        title: `${cohort.name} Lab`,
        certificationLevel: cohort.type,
      }, addInstructorIds, removeInstructorIds);
      if (!session) {
        return res.status(404).json({ message: "Lab session not found" });
      }
      res.json(session);
    } catch (error) {
      console.error("Lab session update error:", error);
      res.status(500).json({ message: "Failed to update lab session" });
    }
  });

  app.delete("/api/lab-sessions/:id", async (req, res) => {
    try {
      if ((await storage.getLabEvaluations(req.params.id)).length > 0) {
        return res.status(409).json({ message: "Students have been evaluated in this lab, so it can't be deleted" });
      }
      if (!(await storage.deleteLabSession(req.params.id))) {
        return res.status(404).json({ message: "Lab session not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Lab session delete error:", error);
      res.status(500).json({ message: "Failed to delete lab session" });
    }
  });

  // Students in the lab's cohort, and the evaluations done in that lab
  app.get("/api/lab-sessions/:id/evaluations", async (req, res) => {
    try {
      const session = await storage.getLabSession(req.params.id);
      const cohort = session?.cohortId ? await storage.getCohort(session.cohortId) : undefined;
      if (!session || !cohort) {
        return res.status(404).json({ message: "Lab session not found" });
      }
      const onlyStudent = req.user!.role === "student" ? req.user!.id : null;
      if (onlyStudent && (await storage.getCurrentEnrollment(onlyStudent))?.cohortId !== cohort.id) {
        return res.status(403).json({ message: "This lab is for another cohort" });
      }
      const [enrollments, evaluations, allUsers, instructors] = await Promise.all([
        storage.getCurrentEnrollmentsByCohort(cohort.id),
        storage.getLabEvaluations(session.id),
        storage.getAllUsers(),
        storage.getLabSessionInstructors(),
      ]);
      const nameOf = (id: string) => {
        const user: any = allUsers.find(u => u.id === id);
        return [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.name || "Unknown";
      };
      res.json({
        session: {
          id: session.id, title: session.title, date: labSessionDay(session),
          startTime: session.startTime, endTime: session.endTime, cohortType: cohort.type, courseType: cohort.courseType,
          instructorIds: instructors.filter(i => i.labSessionId === session.id).map(i => i.id),
          // Who a student can name as their evaluator: only these instructors can approve the entry
          instructors: instructors.filter(i => i.labSessionId === session.id).map(({ id, name }) => ({ id, name }))
            .sort((a, b) => a.name.localeCompare(b.name)),
        },
        students: enrollments
          .filter(e => e.status === "active")
          .map(e => ({ id: e.studentId, name: nameOf(e.studentId) }))
          .sort((a, b) => a.name.localeCompare(b.name)),
        // A student opening the lab only sees their own
        evaluations: evaluations.filter(e => !onlyStudent || e.studentId === onlyStudent).map(e => ({
          ...e, studentName: nameOf(e.studentId), instructorName: e.instructorId ? nameOf(e.instructorId) : null,
          evaluatorName: e.evaluatedBy ? nameOf(e.evaluatedBy) : null,
        })),
      });
    } catch (error) {
      console.error("Lab evaluation list error:", error);
      res.status(500).json({ message: "Failed to fetch lab evaluations" });
    }
  });

  const labEvaluationSchema = z.object({
    studentId: z.string().min(1, "Choose a student"),
    type: z.enum(["skill", "simulation"]),
    name: z.string().min(1, "Choose what is being evaluated"),
    result: z.enum(["successful", "unsuccessful"]),
    // Simulation criteria are scored as on the state form; the rest are only checked off
    steps: z.array(z.object({ stepId: z.string(), completed: z.boolean(), score: z.enum(["0", "1"]).optional() })),
    groupSkills: z.record(z.array(z.string())),
    notes: z.string().trim(),
    // The instructor who watched it. Required when a student enters their own.
    evaluatorId: z.string().optional(),
  });

  const teaches = async (sessionId: string, instructorId: string) =>
    (await storage.getLabSessionInstructors()).some(i => i.labSessionId === sessionId && i.id === instructorId);

  /** The progress an evaluation earns, or what is wrong with it */
  const getLabCredits = async (
    cohort: Cohort,
    { studentId, type, name, result, groupSkills }: Omit<z.infer<typeof labEvaluationSchema>, "steps" | "notes">,
  ): Promise<LabCredit[] | { problem: string }> => {
    const enrolled = (await storage.getCurrentEnrollmentsByCohort(cohort.id)).filter(e => e.status === "active");
    if (![studentId, ...Object.keys(groupSkills)].every(id => enrolled.some(e => e.studentId === id))) {
      return { problem: "That student is not in this lab's cohort" };
    }
    const requirements = getLabRequirements(getStateForm(cohort));
    const choices: LabRequirement[] = requirements[type];
    const requirement = choices.flatMap(item => item.types ?? [item]).find(item => item.name === name);
    if (!requirement) {
      return { problem: "That is not a lab requirement for this cohort" };
    }
    const credits: LabCredit[] = [];
    if (result === "successful") {
      credits.push(...requirement.progressKeys.map(progressKey => ({ studentId, type, progressKey })));
    }
    // The result is the evaluated student's; group members are credited for what they performed either way
    for (const [memberId, skills] of type === "simulation" ? Object.entries(groupSkills) : []) {
      for (const skillName of skills) {
        const skill = requirements.groupSkills.find(item => item.name === skillName);
        if (!skill) {
          return { problem: `"${skillName}" is not a group skill for this cohort` };
        }
        credits.push(...skill.progressKeys.map(progressKey => ({ studentId: memberId, type: "skill" as const, progressKey })));
      }
    }
    return credits;
  };

  // Saved by an instructor teaching the lab, or by a student when the Lab Assessment policy lets them.
  // A student's entry earns nothing until an instructor approves it.
  // The signed-in instructor's latest evaluations, for their dashboard
  app.get("/api/instructor/recent-evaluations", async (req, res) => {
    try {
      res.json(await storage.getRecentLabEvaluations(req.user!.id, 5));
    } catch (error) {
      console.error("Recent lab evaluations error:", error);
      res.status(500).json({ message: "Failed to fetch your recent evaluations" });
    }
  });

  app.post("/api/lab-sessions/:id/evaluations", async (req, res) => {
    try {
      const parsed = labEvaluationSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.issues[0].message });
      }
      const { steps, notes, evaluatorId, ...entry } = parsed.data;
      // Instructors and faculty (admins) evaluate; a student enters their own for review
      const instructorId = req.user!.role === "instructor" || req.user!.role === "admin" ? req.user!.id : null;
      const { studentId, type, name, result, groupSkills } = entry;
      const session = await storage.getLabSession(req.params.id);
      const cohort = session?.cohortId ? await storage.getCohort(session.cohortId) : undefined;
      if (!session || !cohort) {
        return res.status(404).json({ message: "Lab session not found" });
      }
      const enteredBy = instructorId ? "instructor" : "student";
      if (!canEnterLabAssessments(await storage.getLabAssessmentSettings(), enteredBy)) {
        return res.status(403).json({ message: `Your program doesn't have ${enteredBy}s enter lab assessments` });
      }
      if (req.user!.role === "instructor" && !(await teaches(session.id, instructorId!))) {
        return res.status(403).json({ message: "Sign up to teach this lab before evaluating students" });
      }
      if (!instructorId && !(evaluatorId && await teaches(session.id, evaluatorId))) {
        return res.status(400).json({ message: "Choose the instructor who evaluated you" });
      }
      const credits = await getLabCredits(cohort, entry);
      if ("problem" in credits) {
        return res.status(400).json({ message: credits.problem });
      }
      const evaluation = await storage.createLabEvaluation({
        studentId,
        instructorId,
        evaluatedBy: instructorId ?? evaluatorId,
        reviewStatus: instructorId ? "approved" : "pending",
        cohortId: cohort.id,
        labSessionId: session.id,
        certificationLevel: cohort.type,
        category: type === "simulation" ? "labSimulations" : "labIsolatedSkills",
        subcategory: name,
        completionType: type,
        competencyLevel: result,
        stepCompletions: steps,
        studentSkillAssignments: type === "simulation" ? groupSkills : null,
        notes: notes || null,
      }, instructorId ? credits : []);
      res.status(201).json(evaluation);
    } catch (error) {
      console.error("Lab evaluation save error:", error);
      res.status(500).json({ message: "Failed to save the evaluation" });
    }
  });

  // An instructor approving or declining what a student entered
  app.post("/api/lab-sessions/:id/evaluations/:evaluationId/review", async (req, res) => {
    try {
      // An instructor can open the entry and correct it before approving, or add notes when declining
      const parsed = z.object({
        approved: z.boolean(),
        changes: labEvaluationSchema.omit({ studentId: true, evaluatorId: true }).optional(),
      }).safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.issues[0]?.message ?? "The review is missing information" });
      }
      const { approved, changes } = parsed.data;
      const instructorId = req.user!.id;
      if (req.user!.role !== "admin" && !(await teaches(req.params.id, instructorId))) {
        return res.status(403).json({ message: "Only instructors signed up for this lab can review its assessments" });
      }
      const evaluation = (await storage.getLabEvaluations(req.params.id)).find(e => e.id === req.params.evaluationId);
      const cohort = evaluation && await storage.getCohort(evaluation.cohortId);
      if (!evaluation || !cohort) {
        return res.status(404).json({ message: "Assessment not found" });
      }
      const final = changes ? { ...changes, studentId: evaluation.studentId } : {
        studentId: evaluation.studentId,
        type: evaluation.completionType as "skill" | "simulation",
        name: evaluation.subcategory,
        result: evaluation.competencyLevel as "successful" | "unsuccessful",
        groupSkills: (evaluation.studentSkillAssignments ?? {}) as Record<string, string[]>,
      };
      const credits = approved ? await getLabCredits(cohort, final) : null;
      if (credits && "problem" in credits) {
        return res.status(400).json({ message: credits.problem });
      }
      const edits = !changes ? {} : approved ? {
        category: changes.type === "simulation" ? "labSimulations" : "labIsolatedSkills",
        subcategory: changes.name,
        completionType: changes.type,
        competencyLevel: changes.result,
        stepCompletions: changes.steps,
        studentSkillAssignments: changes.type === "simulation" ? changes.groupSkills : null,
        notes: changes.notes || null,
      } : { notes: changes.notes || null }; // A declined entry keeps what the student sent, plus the instructor's notes
      const reviewed = await storage.reviewLabEvaluation(evaluation.id, instructorId, credits, edits);
      if (!reviewed) {
        return res.status(409).json({ message: "This assessment has already been reviewed" });
      }
      res.json(reviewed);
    } catch (error) {
      console.error("Lab evaluation review error:", error);
      res.status(500).json({ message: "Failed to review the assessment" });
    }
  });

  // A student's lab assessments, and their cohort's labs so far
  app.get("/api/students/:studentId/lab-assessments", async (req, res) => {
    try {
      const { studentId } = req.params;
      if (!(await storage.getLabAssessmentSettings()).enabled) {
        return res.json({ labs: [], assessments: [] });
      }
      const cohortId = (await storage.getCurrentEnrollment(studentId))?.cohortId;
      const [sessions, evaluations, allUsers] = await Promise.all([
        storage.getAllLabSessions(), storage.getLabEvaluationsByStudent(studentId), storage.getAllUsers(),
      ]);
      res.json({
        labs: sessions
          .filter(s => cohortId && s.cohortId === cohortId
            && shiftStart({ date: labSessionDay(s), startTime: s.startTime, endTime: s.endTime }) <= new Date())
          .map(s => ({ id: s.id, title: s.title, date: labSessionDay(s), startTime: s.startTime, endTime: s.endTime }))
          .sort((a, b) => b.date.localeCompare(a.date)),
        assessments: evaluations.map(e => ({
          id: e.id,
          name: e.subcategory,
          result: e.competencyLevel,
          reviewStatus: e.reviewStatus,
          notes: e.notes,
          completedAt: e.completedAt,
          instructorName: allUsers.find(u => u.id === (e.evaluatedBy ?? e.instructorId))?.name ?? null,
        })),
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch lab assessments" });
    }
  });

  app.delete("/api/lab-sessions/:id/evaluations/:evaluationId", async (req, res) => {
    try {
      const evaluation = (await storage.getLabEvaluations(req.params.id)).find(e => e.id === req.params.evaluationId);
      if (!evaluation) {
        return res.status(404).json({ message: "Evaluation not found" });
      }
      if (req.user!.role !== "admin" && !(await teaches(req.params.id, req.user!.id))) {
        return res.status(403).json({ message: "Only instructors signed up for this lab can remove its evaluations" });
      }
      await storage.deleteLabEvaluation(evaluation);
      res.status(204).send();
    } catch (error) {
      console.error("Lab evaluation delete error:", error);
      res.status(500).json({ message: "Failed to remove the evaluation" });
    }
  });

  // Instructors signing themselves up for a lab, or dropping it
  app.post("/api/lab-sessions/:sessionId/instructor-signup", async (req, res) => {
    try {
      if (!(await storage.getLabSession(req.params.sessionId))) {
        return res.status(404).json({ message: "This lab is no longer scheduled" });
      }
      await storage.addLabSessionInstructor(req.params.sessionId, req.user!.id);
      res.json({ message: "Signed up for lab session" });
    } catch (error) {
      console.error("Lab signup error:", error);
      res.status(500).json({ message: "Failed to sign up for lab session" });
    }
  });

  app.delete("/api/lab-sessions/:sessionId/instructor-signup", async (req, res) => {
    try {
      await storage.removeLabSessionInstructor(req.params.sessionId, req.user!.id);
      res.json({ message: "Dropped lab session" });
    } catch (error) {
      console.error("Lab drop error:", error);
      res.status(500).json({ message: "Failed to drop lab session" });
    }
  });

  // Skill Steps API routes
  app.get("/api/skill-steps/:skillName/:certificationLevel/:category", async (req, res) => {
    try {
      const { skillName, certificationLevel, category } = req.params;
      const steps = await storage.getSkillSteps(
        decodeURIComponent(skillName),
        certificationLevel,
        category
      );
      res.json(steps);
    } catch (error) {
      res.status(500).json({ message: "Error fetching skill steps", error });
    }
  });

  app.post("/api/skill-steps", async (req, res) => {
    try {
      const validatedData = insertSkillStepsSchema.array().parse(req.body);
      const steps = await storage.createSkillSteps(validatedData);
      res.status(201).json(steps);
    } catch (error) {
      res.status(400).json({ message: "Invalid skill steps data", error });
    }
  });

  app.post("/api/skill-steps/bulk/:skillName/:certificationLevel/:category", async (req, res) => {
    try {
      const { skillName, certificationLevel, category } = req.params;
      const { steps } = req.body;
      
      if (!Array.isArray(steps)) {
        return res.status(400).json({ message: "Steps must be an array of strings" });
      }

      const createdSteps = await storage.bulkCreateSkillSteps(
        decodeURIComponent(skillName),
        certificationLevel,
        category,
        steps
      );
      res.status(201).json(createdSteps);
    } catch (error) {
      res.status(400).json({ message: "Error creating skill steps", error });
    }
  });

  // Site Evaluations
  app.get("/api/site-evaluations", async (req, res) => {
    try {
      const evaluations = await storage.getAllSiteEvaluations();
      res.json(evaluations);
    } catch (error) {
      console.error("Error fetching site evaluations:", error);
      res.status(500).json({ message: "Failed to fetch site evaluations" });
    }
  });

  app.get("/api/site-evaluations/:id", async (req, res) => {
    try {
      const evaluation = await storage.getSiteEvaluation(req.params.id);
      if (!evaluation) {
        return res.status(404).json({ message: "Site evaluation not found" });
      }
      res.json(evaluation);
    } catch (error) {
      console.error("Error fetching site evaluation:", error);
      res.status(500).json({ message: "Failed to fetch site evaluation" });
    }
  });

  app.post("/api/site-evaluations", async (req, res) => {
    try {
      const validatedData = insertSiteEvaluationSchema.parse(req.body);
      const evaluation = await storage.createSiteEvaluation(validatedData);
      res.status(201).json(evaluation);
    } catch (error) {
      console.error("Error creating site evaluation:", error);
      res.status(400).json({ message: "Invalid site evaluation data", error });
    }
  });

  // Signup Windows API endpoints
  app.get("/api/signup-windows", async (req, res) => {
    try {
      const [windows, allCohorts] = await Promise.all([storage.getSignupWindows(), storage.getAllCohorts()]);
      res.json(windows.map(window => ({
        ...window,
        cohortNames: window.cohortIds.map(id => allCohorts.find(cohort => cohort.id === id)?.name ?? "Deleted cohort"),
      })));
    } catch (error) {
      res.status(500).json({ message: "Error fetching signup windows", error });
    }
  });

  // The windows for a student's cohort, with how many signups they have made through each
  app.get("/api/students/:studentId/signup-windows", async (req, res) => {
    try {
      const cohortId = (await storage.getCurrentEnrollment(req.params.studentId))?.cohortId;
      const [windows, signups] = await Promise.all([
        storage.getSignupWindows(),
        storage.getScheduledShiftsByStudent(req.params.studentId),
      ]);
      res.json({
        cohortId,
        windows: windows
          .filter(window => cohortId && window.cohortIds.includes(cohortId))
          .map(({ signupCount, ...window }) => ({
            ...window,
            mySignups: signups.filter(s => s.signupWindowId === window.id && s.status !== "cancelled").length,
          })),
      });
    } catch (error) {
      res.status(500).json({ message: "Error fetching signup windows", error });
    }
  });

  const plainDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date");
  const signupWindowSchema = z.object({
    name: z.string().trim().min(1, "Window name is required"),
    description: z.string().trim().nullish().transform(value => value || null),
    cohortIds: z.array(z.string()).min(1, "Choose at least one cohort"),
    windowStart: z.coerce.date(),
    windowEnd: z.coerce.date(),
    shiftsAvailableFrom: plainDay,
    shiftsAvailableTo: plainDay,
    allowModifications: z.boolean(),
    requireApproval: z.boolean(),
    isActive: z.boolean(),
  })
    .refine(w => w.windowEnd > w.windowStart, "The signup window must end after it starts")
    .refine(w => w.shiftsAvailableTo >= w.shiftsAvailableFrom, "The last shift date must be on or after the first");

  app.post("/api/signup-windows", async (req, res) => {
    try {
      const parsed = signupWindowSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message });
      res.status(201).json(await storage.createSignupWindow(parsed.data));
    } catch (error) {
      console.error("Signup window save error:", error);
      res.status(500).json({ message: "Failed to save the signup window" });
    }
  });

  app.put("/api/signup-windows/:id", async (req, res) => {
    try {
      const parsed = signupWindowSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message });
      const window = await storage.updateSignupWindow(req.params.id, parsed.data);
      if (!window) return res.status(404).json({ message: "Signup window not found" });
      res.json(window);
    } catch (error) {
      console.error("Signup window save error:", error);
      res.status(500).json({ message: "Failed to save the signup window" });
    }
  });

  app.delete("/api/signup-windows/:id", async (req, res) => {
    try {
      if (!(await storage.deleteSignupWindow(req.params.id))) {
        return res.status(404).json({ message: "Signup window not found" });
      }
      res.json({ message: "Signup window deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Error deleting signup window", error });
    }
  });

  // Student Progress Report API endpoints
  app.get("/api/students/:studentId/progress-report", async (req, res) => {
    try {
      // Mock comprehensive progress data for state file review
      const mockProgressData = {
        student: {
          id: req.params.studentId,
          name: "Sarah Johnson",
          email: "sarah.johnson@email.com",
          cohortName: "Paramedic 2024-P1",
          certificationLevel: "Paramedic",
          startDate: new Date("2024-01-15"),
          expectedGraduation: new Date("2024-12-15"),
          currentStatus: "Active"
        },
        overallProgress: {
          completionPercentage: 78,
          hoursCompleted: 320,
          hoursRequired: 410,
          skillsCompleted: 42,
          skillsRequired: 58,
          clinicalShiftsCompleted: 28,
          clinicalShiftsRequired: 35
        },
        fieldClinicalHours: {
          adultPatients: { completed: 85, required: 100 },
          pediatricPatients: { completed: 12, required: 20 },
          geriatricPatients: { completed: 28, required: 30 },
          cardiacCalls: { completed: 15, required: 20 },
          respiratoryCalls: { completed: 18, required: 25 },
          traumaCalls: { completed: 22, required: 30 },
          medicalCalls: { completed: 45, required: 50 },
          obstetricCalls: { completed: 3, required: 5 }
        },
        labRequirements: {
          isolatedSkills: { completed: 18, required: 21 },
          simulations: { completed: 12, required: 15 },
          optionalSkills: { completed: 8, required: 10 }
        },
        recentShifts: [
          {
            id: "shift-1",
            date: new Date("2024-08-05"),
            location: "Metro General Hospital",
            hours: 12,
            preceptor: "Dr. Michael Thompson",
            status: "Completed",
            pcrStatus: "Submitted",
            evaluationScore: 4.2
          },
          {
            id: "shift-2", 
            date: new Date("2024-08-02"),
            location: "City Fire Station 12",
            hours: 10,
            preceptor: "Paramedic James Wilson",
            status: "Completed",
            pcrStatus: "Submitted",
            evaluationScore: 4.5
          },
          {
            id: "shift-3",
            date: new Date("2024-07-29"),
            location: "Regional Medical Center",
            hours: 8,
            preceptor: "Dr. Lisa Chen",
            status: "Completed", 
            pcrStatus: "Under Review",
            evaluationScore: 4.0
          }
        ],
        skillAssessments: [
          {
            skill: "Advanced Airway Management",
            category: "Isolated Skills",
            dateCompleted: new Date("2024-07-25"),
            competencyLevel: "Successful",
            instructor: "Dr. Roberts"
          },
          {
            skill: "Cardiac Arrest Simulation",
            category: "Simulations",
            dateCompleted: new Date("2024-07-20"),
            competencyLevel: "Successful", 
            instructor: "Paramedic Davis"
          },
          {
            skill: "IV Access & Medication Admin",
            category: "Isolated Skills",
            dateCompleted: new Date("2024-07-15"),
            competencyLevel: "Successful",
            instructor: "Dr. Martinez"
          }
        ],
        alerts: [
          {
            type: "warning",
            message: "Behind on Pediatric Patient contacts - needs 8 more",
            priority: "medium"
          },
          {
            type: "info",
            message: "Excellent performance in recent evaluations",
            priority: "low"
          }
        ]
      };
      
      res.json(mockProgressData);
    } catch (error) {
      res.status(500).json({ message: "Error fetching student progress report", error });
    }
  });

  // Student Progress Tracking API endpoints
  app.post("/api/students/:studentId/completions", async (req, res) => {
    try {
      const { studentId } = req.params;
      const completionData = {
        ...req.body,
        studentId,
        completedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const newCompletion = await storage.recordStudentCompletion(completionData);
      res.status(201).json({
        message: "Completion recorded successfully",
        completion: newCompletion
      });
    } catch (error) {
      console.error("Error recording student completion:", error);
      res.status(500).json({ message: "Error recording completion", error: error.message });
    }
  });

  app.get("/api/students/:studentId/progress", async (req, res) => {
    try {
      const { studentId } = req.params;
      const { cohortId } = req.query;

      if (!cohortId || typeof cohortId !== 'string') {
        return res.status(400).json({ message: "cohortId query parameter is required" });
      }

      const progress = await storage.getStudentProgress(studentId, cohortId);
      if (!progress) {
        return res.status(404).json({ message: "Student progress not found" });
      }

      res.json(progress);
    } catch (error) {
      console.error("Error fetching student progress:", error);
      res.status(500).json({ message: "Error fetching progress", error: error.message });
    }
  });

  app.get("/api/students/:studentId/completions", async (req, res) => {
    try {
      const { studentId } = req.params;
      const { cohortId, category } = req.query;

      const completions = await storage.getStudentCompletions(
        studentId, 
        typeof cohortId === 'string' ? cohortId : undefined,
        typeof category === 'string' ? category : undefined
      );

      res.json(completions);
    } catch (error) {
      console.error("Error fetching student completions:", error);
      res.status(500).json({ message: "Error fetching completions", error: error.message });
    }
  });

  app.put("/api/students/:studentId/completions/:completionId", async (req, res) => {
    try {
      const { completionId } = req.params;
      const updateData = {
        ...req.body,
        updatedAt: new Date()
      };

      const updatedCompletion = await storage.updateStudentCompletion(completionId, updateData);
      if (!updatedCompletion) {
        return res.status(404).json({ message: "Completion not found" });
      }

      res.json({
        message: "Completion updated successfully",
        completion: updatedCompletion
      });
    } catch (error) {
      console.error("Error updating student completion:", error);
      res.status(500).json({ message: "Error updating completion", error: error.message });
    }
  });

  app.delete("/api/students/:studentId/completions/:completionId", async (req, res) => {
    try {
      const { completionId } = req.params;
      const success = await storage.deleteStudentCompletion(completionId);

      if (!success) {
        return res.status(404).json({ message: "Completion not found" });
      }

      res.json({ message: "Completion deleted successfully" });
    } catch (error) {
      console.error("Error deleting student completion:", error);
      res.status(500).json({ message: "Error deleting completion", error: error.message });
    }
  });

  app.get("/api/cohorts/:cohortId/student-progress", async (req, res) => {
    try {
      const { cohortId } = req.params;
      const progress = await storage.getStudentProgressByCohort(cohortId);
      res.json(progress);
    } catch (error) {
      console.error("Error fetching cohort student progress:", error);
      res.status(500).json({ message: "Error fetching cohort progress", error: error.message });
    }
  });

  app.get("/api/requirements/:category/:subcategory/progress", async (req, res) => {
    try {
      const { category, subcategory } = req.params;
      const { cohortId } = req.query;

      const progress = await storage.getStudentProgressByRequirement(
        category, 
        subcategory, 
        typeof cohortId === 'string' ? cohortId : undefined
      );

      res.json(progress);
    } catch (error) {
      console.error("Error fetching requirement progress:", error);
      res.status(500).json({ message: "Error fetching requirement progress", error: error.message });
    }
  });

  // A program asking to use RECAP (public page). Saved for the RECAP team, who are emailed when email is set up.
  const registrationTimes = new Map<string, number[]>();
  app.post("/api/program-registration", async (req, res) => {
    // At most 5 an hour from one address, so the public form can't be flooded
    const ip = req.ip ?? "unknown";
    const hourAgo = Date.now() - 60 * 60 * 1000;
    const recent = (registrationTimes.get(ip) ?? []).filter(t => t > hourAgo);
    if (recent.length >= 5) {
      return res.status(429).json({ message: "Too many registrations from this connection. Please try again later." });
    }
    registrationTimes.set(ip, [...recent, Date.now()]);
    const parsed = programRegistrationSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message ?? "Check the form and try again" });
    }
    const { website, studentsPerYear, ...form } = parsed.data;
    // A filled hidden field means a bot: answer as if it worked and keep nothing
    if (website) return res.status(201).json({ ok: true });
    try {
      const features = Array.from(new Set(["clinical", ...form.features]));
      const [saved] = await db.insert(programRegistrations).values({
        ...form,
        features,
        notes: form.notes || null,
        studentsPerYear: studentsPerYear ? Number(studentsPerYear) : null,
      }).returning();
      const label = (list: readonly { value: string; label: string }[], values: string[]) =>
        values.map(v => list.find(o => o.value === v)?.label ?? v).join(", ");
      sendProgramRegistrationEmail({
        institutionName: saved.institutionName,
        rows: [
          ["Program", saved.institutionName],
          ["Type", label(PROGRAM_TYPES, [saved.programType])],
          ["Levels", label(CERTIFICATION_LEVELS, saved.certificationLevels)],
          ["Students per year", saved.studentsPerYear?.toString() ?? ""],
          ["Wants", label(PROGRAM_FEATURES, saved.features)],
          ["Contact", `${saved.contactName}, ${saved.contactTitle}`],
          ["Email", saved.contactEmail],
          ["Phone", saved.contactPhone],
          ["Address", `${saved.streetAddress}\n${saved.city}, ${saved.state} ${saved.zipCode}`],
          ["Notes", saved.notes ?? ""],
        ],
      }).catch(error => console.error("Program registration email failed:", error));
      res.status(201).json({ ok: true, id: saved.id });
    } catch (error) {
      console.error("Error saving program registration:", error);
      res.status(500).json({ message: "Your registration could not be sent. Please try again." });
    }
  });

  // Leadership (ALS) call evaluations. On a Capstone shift the student shows a new QR code for each call they lead.
  app.post("/api/scheduled-shifts/:id/leadership-link", async (req, res) => {
    try {
      const signup = await storage.getScheduledShift(req.params.id);
      if (!signup) return res.status(404).json({ message: "Shift not found" });
      if (signup.status === "pending" || signup.status === "cancelled") {
        return res.status(403).json({ message: "This shift signup isn't active" });
      }
      const shift = await storage.getShift(signup.shiftId);
      if (shift?.shiftType !== "capstone") {
        return res.status(400).json({ message: "Leadership call evaluations are for Capstone shifts" });
      }
      if (signup.documentationLocked) {
        return res.status(403).json({ message: "Documentation for this shift is closed" });
      }
      res.json({ token: await storage.getLeadershipEvalToken(req.params.id) });
    } catch (error) {
      res.status(500).json({ message: "Failed to create the evaluation link" });
    }
  });

  app.get("/api/scheduled-shifts/:id/leadership-evaluations", async (req, res) => {
    try {
      res.json(await storage.getLeadershipEvaluations(req.params.id));
    } catch (error) {
      res.status(500).json({ message: "Failed to load leadership evaluations" });
    }
  });

  // Opened by preceptors, who have no login: the token in the link is what lets them in
  app.get("/api/leadership-links/:token", async (req, res) => {
    try {
      const request = await storage.getLeadershipRequest(req.params.token);
      if (!request) return res.status(404).json({ message: "This evaluation link isn't valid" });
      res.json(request);
    } catch (error) {
      res.status(500).json({ message: "The evaluation could not be loaded" });
    }
  });

  app.post("/api/leadership-links/:token", async (req, res) => {
    try {
      const { submittedVia, ...answers } = req.body ?? {};
      const form = leadershipEvaluationFormSchema.safeParse(answers);
      const via = z.enum(SUBMITTED_VIA).safeParse(submittedVia);
      if (!form.success || !via.success) return res.status(400).json({ message: "Some required answers are missing" });
      const result = await storage.submitLeadershipEvaluation(req.params.token, form.data, via.data);
      if (result === "not-found") return res.status(404).json({ message: "This evaluation link isn't valid" });
      if (result === "already-submitted") return res.status(409).json({ message: "This evaluation has already been submitted" });
      res.status(201).json({ submitted: true });
    } catch (error) {
      console.error("Error submitting leadership evaluation:", error);
      res.status(500).json({ message: "The evaluation could not be saved. Please try again." });
    }
  });

  // Object Storage API endpoints
  app.post("/api/objects/upload", async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  // GEMSIS Reports: students drop in the PDF of each GEMSIS Elite report they finish in ImageTrend,
  // and each one an admin approves counts as one report on the file review form
  const GEMSIS_MAX_BYTES = 15 * 1024 * 1024;

  /** The GEMSIS line of the student's state form, if it has one */
  async function gemsisRequirementFor(cohortId: string) {
    const cohort = await storage.getCohort(cohortId);
    if (!cohort) return null;
    const item = getStateForm(cohort).sections.flatMap(section => section.items)
      .find(item => item.progress.includes("gemsisPcrs"));
    return item ?? null;
  }

  app.get("/api/gemsis-reports", async (req, res) => {
    try {
      // Students only ever see their own; the access rules check the studentId
      const studentId = req.user!.role === "student" ? req.user!.id : (req.query.studentId ? String(req.query.studentId) : undefined);
      const status = req.query.status ? String(req.query.status) : undefined;
      res.json(await storage.getGemsisReports({ studentId, status }));
    } catch (error) {
      console.error("Error fetching GEMSIS reports:", error);
      res.status(500).json({ message: "GEMSIS reports could not be loaded" });
    }
  });

  app.post("/api/gemsis-reports", express.raw({ type: "application/pdf", limit: GEMSIS_MAX_BYTES }), async (req, res) => {
    try {
      const studentId = req.user!.id;
      const data = req.body;
      if (!Buffer.isBuffer(data) || data.length === 0) {
        return res.status(400).json({ message: "Choose a PDF to upload" });
      }
      // Every PDF starts with %PDF-, whatever its name says
      if (data.subarray(0, 5).toString("latin1") !== "%PDF-") {
        return res.status(400).json({ message: "That file isn't a PDF. Download the report from ImageTrend as a PDF and try again." });
      }
      const cohortId = (await storage.getCurrentEnrollment(studentId))?.cohortId;
      if (!cohortId) return res.status(400).json({ message: "You aren't in a cohort yet" });
      if (!(await gemsisRequirementFor(cohortId))) {
        return res.status(400).json({ message: "Your program's file review form has no GEMSIS reports line" });
      }
      const sha256 = createHash("sha256").update(data).digest("hex");
      const already = await storage.findGemsisReportByFile(studentId, sha256);
      if (already) {
        return res.status(409).json({ message: `You already uploaded this report as "${already.fileName}"` });
      }
      const fileName = String(req.query.fileName ?? "GEMSIS report.pdf").replace(/[\\/\r\n"]/g, "_").slice(0, 200);
      const key = await fileStore.save(`gemsis/${studentId}`, data, "application/pdf");
      const report = await storage.createGemsisReport({
        studentId, cohortId, kind: "gemsis", fileName, fileUrl: key, fileSize: data.length, sha256, status: "pending",
      });
      res.status(201).json(report);
    } catch (error: any) {
      console.error("Error uploading GEMSIS report:", error);
      res.status(500).json({ message: "The report could not be uploaded. Please try again." });
    }
  });

  app.get("/api/gemsis-reports/:id/file", async (req, res) => {
    try {
      const report = await storage.getGemsisReport(req.params.id);
      if (!report) return res.status(404).json({ message: "Report not found" });
      const data = await fileStore.read(report.fileUrl);
      res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${report.fileName.replace(/"/g, "")}"`,
        "Cache-Control": "private, no-store",
      }).send(data);
    } catch (error) {
      console.error("Error reading GEMSIS report:", error);
      res.status(500).json({ message: "The report could not be opened" });
    }
  });

  app.post("/api/gemsis-reports/:id/review", async (req, res) => {
    try {
      const parsed = z.object({ approved: z.boolean(), notes: z.string().trim().max(2000).optional() }).safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "Choose Approve or Decline" });
      const { approved, notes } = parsed.data;
      if (!approved && !notes) return res.status(400).json({ message: "Tell the student why it was declined" });
      const report = await storage.reviewGemsisReport(req.params.id, req.user!.id, approved, notes || null);
      if (!report) return res.status(404).json({ message: "Report not found" });
      res.json(report);
    } catch (error) {
      console.error("Error reviewing GEMSIS report:", error);
      res.status(500).json({ message: "The review could not be saved" });
    }
  });

  app.delete("/api/gemsis-reports/:id", async (req, res) => {
    try {
      const report = await storage.getGemsisReport(req.params.id);
      if (!report) return res.status(404).json({ message: "Report not found" });
      // Once approved it counts toward the form, so only an admin can take it back out
      if (req.user!.role !== "admin" && report.status === "approved") {
        return res.status(400).json({ message: "Approved reports can only be removed by your program" });
      }
      await storage.deleteGemsisReport(report.id);
      await fileStore.remove(report.fileUrl).catch(error => console.error("GEMSIS file left behind:", report.fileUrl, error));
      res.status(204).end();
    } catch (error) {
      console.error("Error removing GEMSIS report:", error);
      res.status(500).json({ message: "The report could not be removed" });
    }
  });

  // Student Progress Tracking API endpoints
  app.post('/api/students/:studentId/completions', async (req, res) => {
    try {
      const { studentId } = req.params;
      const completionData = req.body;
      
      const success = await storage.recordStudentCompletion(studentId, completionData);
      
      if (success) {
        res.json({ success: true, message: 'Completion recorded successfully' });
      } else {
        res.status(400).json({ success: false, message: 'Failed to record completion' });
      }
    } catch (error) {
      console.error('Error recording completion:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  app.get('/api/students/:studentId/progress', async (req, res) => {
    try {
      const { studentId } = req.params;
      const { cohortId } = req.query;
      
      if (!cohortId) {
        return res.status(400).json({ success: false, message: 'cohortId is required' });
      }
      
      const progress = await storage.getStudentProgress(studentId, cohortId as string);
      
      if (progress) {
        res.json(progress);
      } else {
        res.status(404).json({ success: false, message: 'Progress not found' });
      }
    } catch (error) {
      console.error('Error fetching student progress:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  app.get('/api/students/:studentId/completions', async (req, res) => {
    try {
      const { studentId } = req.params;
      const { cohortId, category } = req.query;
      
      const completions = await storage.getStudentCompletions(
        studentId, 
        cohortId as string, 
        category as string
      );
      
      res.json(completions);
    } catch (error) {
      console.error('Error fetching student completions:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  app.put('/api/students/:studentId/completions/:completionId', async (req, res) => {
    try {
      const { studentId, completionId } = req.params;
      const updateData = req.body;
      
      const success = await storage.updateStudentCompletion(completionId, updateData);
      
      if (success) {
        res.json({ success: true, message: 'Completion updated successfully' });
      } else {
        res.status(400).json({ success: false, message: 'Failed to update completion' });
      }
    } catch (error) {
      console.error('Error updating completion:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  app.delete('/api/students/:studentId/completions/:completionId', async (req, res) => {
    try {
      const { completionId } = req.params;
      
      const success = await storage.deleteStudentCompletion(completionId);
      
      if (success) {
        res.json({ success: true, message: 'Completion deleted successfully' });
      } else {
        res.status(400).json({ success: false, message: 'Failed to delete completion' });
      }
    } catch (error) {
      console.error('Error deleting completion:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  app.get('/api/cohorts/:cohortId/student-progress', async (req, res) => {
    try {
      const { cohortId } = req.params;
      
      const progress = await storage.getStudentProgressByCohort(cohortId);
      
      res.json(progress);
    } catch (error) {
      console.error('Error fetching cohort student progress:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  app.get('/api/requirements/:category/:subcategory/progress', async (req, res) => {
    try {
      const { category, subcategory } = req.params;
      const { cohortId } = req.query;
      
      const progress = await storage.getStudentProgressByRequirement(
        category, 
        subcategory, 
        cohortId as string
      );
      
      res.json(progress);
    } catch (error) {
      console.error('Error fetching requirement progress:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // New endpoint for Dashboard cohort progress overview
  app.get('/api/cohorts/progress', async (req, res) => {
    try {
      // Get all active cohorts with their student progress
      const cohorts = await storage.getCohorts();
      const progressData = [];
      
      for (const cohort of cohorts) {
        if (cohort.status === 'active') {
          const students = await storage.getStudentsByCohort(cohort.id);
          const cohortProgress = {
            id: cohort.id,
            name: cohort.name,
            type: cohort.type,
            status: cohort.status,
            students: []
          };
          
          for (const student of students) {
            const progress = await storage.getStudentProgress(student.id, cohort.id);
            if (progress) {
              // Calculate overall progress percentage
              const totalRequirements = Object.values(progress).filter(val => 
                typeof val === 'number' && val > 0
              ).length;
              const completedRequirements = Object.values(progress).filter(val => 
                typeof val === 'number' && val > 0
              ).reduce((sum: number, val: any) => sum + (val || 0), 0);
              
              const progressPercentage = totalRequirements > 0 ? 
                Math.round((completedRequirements / totalRequirements) * 100) : 0;
              
              cohortProgress.students.push({
                id: student.id,
                name: student.name || student.firstName + ' ' + student.lastName,
                progress: progressPercentage,
                clinicalHours: progress.totalHours || 0,
                labSkills: progress.establishingIntravenousAccess || 0,
                simulations: progress.traumaSimulationPeds || 0,
                patientContacts: progress.totalPatientContacts || 0,
                totalCompletions: Object.values(progress).filter(val => 
                  typeof val === 'number' && val > 0
                ).reduce((sum: number, val: any) => sum + (val || 0), 0)
              });
            }
          }
          
          progressData.push(cohortProgress);
        }
      }
      
      res.json(progressData);
    } catch (error) {
      console.error('Error fetching cohort progress overview:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // New endpoint specifically for student requirements - only shows cohort-specific requirements
  app.get("/api/cohorts/:cohortId/student-requirements", async (req, res) => {
    try {
      const { cohortId } = req.params;
      
      // Get only cohort-specific requirements for student display
      const requirements = await storage.getCohortRequirements(cohortId);
      
      // Format requirements for student display
      const studentRequirements = requirements.map(req => ({
        ...req,
        source: 'cohort',
        isRequired: true
      }));
      
      res.json(studentRequirements);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch student requirements", error });
    }
  });

  // State File Review Report — generates official OEMS Excel workbook
  app.get("/api/reports/state-file-review", async (req, res) => {
    try {
      const { cohortId, scope, studentId } = req.query as Record<string, string>;
      if (!cohortId) return res.status(400).json({ error: "cohortId is required" });

      const cohort = await storage.getCohort(cohortId);
      if (!cohort) return res.status(404).json({ error: "Cohort not found" });
      // The course type decides which official form is used, so never guess one
      if (!hasStateForm(cohort.courseType)) {
        return res.status(400).json({
          error: `Choose a Course Type for ${cohort.name} in Manage Program first. It decides which state form is used.`,
        });
      }

      let students: any[] = [];
      if (scope === "individual" && studentId) {
        const user = await storage.getUser(studentId);
        if (user) students = [user];
      } else {
        // Same enrollment list the cohort roster uses, minus students who left
        const enrollments = await storage.getCurrentEnrollmentsByCohort(cohortId);
        const ids = enrollments.filter(e => !['withdrawn', 'transferred'].includes(e.status)).map(e => e.studentId);
        students = ids.length
          ? await db.select().from(users).where(inArray(users.id, ids)).orderBy(users.lastName, users.firstName)
          : [];
      }

      if (students.length === 0) {
        return res.status(404).json({ error: "No enrolled students found for this report" });
      }

      const { data, extension } = await generateStateFileReview(
        students,
        cohort,
        getStateReportProgress
      );

      const filename = `StateFileReview_${programToday()}.${extension}`;
      res.setHeader("Content-Type", extension === "zip"
        ? "application/zip"
        : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(data);
    } catch (error) {
      console.error("State File Review error:", error);
      res.status(500).json({ error: "Failed to generate state file review" });
    }
  });

  // PCR, isolated skill and lab records for a cohort or one student, as a table or an Excel file
  app.get("/api/reports/entries", async (req, res) => {
    try {
      const { type, cohortId, studentId, begin, end, format } = req.query as Record<string, string | undefined>;
      if (!type || !isEntryReport(type)) return res.status(400).json({ error: "Choose a report type" });
      if (!cohortId) return res.status(400).json({ error: "Choose a cohort" });
      const cohort = await storage.getCohort(cohortId);
      if (!cohort) return res.status(404).json({ error: "Cohort not found" });
      const isDate = (value?: string) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value);
      if (!isDate(begin) || !isDate(end)) return res.status(400).json({ error: "Dates must be YYYY-MM-DD" });

      // One student, or everyone still enrolled in the cohort
      const enrollments = await storage.getCurrentEnrollmentsByCohort(cohortId);
      const enrolled = enrollments.filter(e => !["withdrawn", "transferred"].includes(e.status)).map(e => e.studentId);
      const studentIds = studentId ? [studentId] : enrolled;

      const report = await buildEntryReport(type, { studentIds, begin: begin || undefined, end: end || undefined });
      if (format !== "xlsx") return res.json(report);

      const who = studentId ? (await storage.getUser(studentId))?.name ?? "Student" : cohort.name;
      const dates = begin || end ? ` • ${begin || "start"} to ${end || programToday()}` : "";
      const data = await entryReportWorkbook(report, `${who}${dates} • Created ${programToday()}`);
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="${type}_${programToday()}.xlsx"`);
      res.send(data);
    } catch (error) {
      console.error("Entry report error:", error);
      res.status(500).json({ error: "Failed to create the report" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
