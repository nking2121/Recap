import type { Express } from "express";
import { createServer, type Server } from "http";
import { randomUUID } from "crypto";
import { storage, type LabCredit } from "./storage";
import { db, pool } from "./db";
import { users, cohorts, studentCompletions, COURSE_TYPES, PATIENT_CARE_SHIFT_TYPES } from "@shared/schema";
import { eq, and, inArray } from "drizzle-orm";
import {
  ObjectStorageService,
  ObjectNotFoundError,
} from "./objectStorage";
import { getChatCompletion, type ChatMessage } from "./services/aiAssistant";
import { generateStateFileReview, hasStateForm } from "./services/stateFileReview";
import { insertParamedicRequirementSchema, insertAemtRequirementSchema, insertEmtRequirementSchema, insertEmrRequirementSchema, insertCohortSchema, insertCohortInvitationSchema, insertShiftSchema, insertRotationSchema, insertScheduledShiftSchema, insertStudentLabCompletionSchema, insertSkillStepsSchema, insertInstructorSchema, insertUserSchema, insertPatientCareReportSchema, insertIsolatedSkillsReportSchema, insertSiteEvaluationSchema, insertPcrSettingsSchema, insertPcrCompletionSchema, insertIsolatedSkillsSettingsSchema, insertLabAssessmentSettingsSchema, insertSignupWindowSchema, insertLeadershipCallEvaluationSchema, insertGemsisReportSchema, insertCohortRequirementSchema } from "@shared/schema";
import { z } from "zod";
import { preceptorEvaluationFormSchema, SUBMITTED_VIA } from "@shared/preceptorEvaluation";
import { getLabRequirements, getStateForm, type FormLevel, type LabRequirement, type StateForm } from "@shared/stateForms";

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
import { unifiedShiftSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body || {};
      if (!username || !password) {
        return res.status(400).json({ error: "Username and password are required" });
      }

      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      // For now, use plain-text comparison if a password exists on the user record.
      // If the user record has no password (e.g., in-memory seed), allow any password in dev.
      if ((user as any).password && (user as any).password !== password) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const safeUser = {
        id: (user as any).id,
        username: (user as any).username,
        name: (user as any).name,
        email: (user as any).email || null,
        role: (user as any).role,
        firstName: (user as any).firstName || null,
        lastName: (user as any).lastName || null,
        institution: (user as any).institution || null,
        studentLevel: (user as any).studentLevel || null,
      };

      // Optionally issue a placeholder token for client-side storage
      const token = "dev-token";

      return res.json({ user: safeUser, role: safeUser.role, token });
    } catch (error) {
      console.error("Login error:", error);
      const devDetails = process.env.NODE_ENV === 'development' && error instanceof Error ? { details: error.message } : {};
      return res.status(500).json({ error: "Login failed", ...devDetails });
    }
  });

  // Users API routes
  app.get("/api/users", async (req, res) => {
    try {
      const allUsers = await storage.getAllUsers();
      // Filter out passwords for security
      const safeUsers = allUsers.map(user => {
        const { password: _, ...safeUser } = user;
        return safeUser;
      });
      res.json(safeUsers);
    } catch (error) {
      console.error("Users fetch error:", error);
      res.status(500).json({ message: "Failed to fetch users", error: error.message });
    }
  });

  app.post("/api/users", async (req, res) => {
    try {
      const validatedData = insertUserSchema.parse(req.body);
      
      // Check if username already exists
      const existingUser = await storage.getUserByUsername(validatedData.username);
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }

      // Create the user
      const newUser = await storage.createUser(validatedData);

      // Return success response (don't include password)
      const { password: _, ...userResponse } = newUser;
      res.status(201).json({
        message: "User created successfully",
        user: userResponse
      });
    } catch (error) {
      console.error("User creation error:", error);
      res.status(500).json({ message: "User creation failed", error: error.message });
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

  // The cohort's (or a level's) state form, with the required total that applies to each item
  async function findStateForm(cohortId: unknown, courseType: unknown): Promise<{ form: StateForm; cohortId?: string } | null> {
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
      const found = await findStateForm(req.query.cohortId, req.query.courseType);
      if (!found) {
        return res.status(404).json({ message: "State form not found" });
      }
      const keyOf = (item: { category: string; subcategory: string }) => `${item.category}:${item.subcategory}`;
      const defaults = new Map((await levelDefaults[found.form.level].load()).map(row => [keyOf(row), row.requiredTotal]));
      const overrides = new Map(
        (found.cohortId ? await storage.getCohortRequirements(found.cohortId) : []).map(row => [keyOf(row), row]),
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
      const { cohortId, courseType, items } = parsed.data;
      const found = await findStateForm(cohortId, courseType);
      if (!found) {
        return res.status(404).json({ message: "State form not found" });
      }
      const onForm = found.form.sections.flatMap(section => section.items).filter(item => !item.sum);
      if (!items.every(item => onForm.some(x => x.category === item.category && x.subcategory === item.subcategory))) {
        return res.status(400).json({ message: "That item is not on this state form" });
      }
      if (found.cohortId) {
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
      const { studentId, cohortId, createdBy } = req.body;
      
      if (!studentId || !cohortId) {
        return res.status(400).json({ message: "Student ID and Cohort ID are required" });
      }
      
      const enrollment = await storage.enrollStudent(studentId, cohortId, createdBy);
      res.status(201).json(enrollment);
    } catch (error) {
      console.error("Error enrolling student:", error);
      res.status(500).json({ message: "Failed to enroll student", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  app.patch("/api/enrollments/:studentId/status", async (req, res) => {
    try {
      const { status, reason, createdBy } = req.body;
      
      if (!status || !['graduated', 'withdrawn', 'transferred'].includes(status)) {
        return res.status(400).json({ message: "Valid status is required" });
      }
      
      const enrollment = await storage.updateEnrollmentStatus(req.params.studentId, status, reason, createdBy);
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
      const studentEnrollments = enrollments.filter((e: any) => e.studentId === req.params.studentId);
      res.json(studentEnrollments);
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
      
      const shiftsWithCounts = shifts.map((shift: any) => ({
        ...shift,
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

  // Reopen a closed shift for documentation
  app.post("/api/shifts/:id/reopen", async (req, res) => {
    try {
      const { reason } = req.body;
      if (!reason) {
        return res.status(400).json({ message: "Reason is required for reopening" });
      }
      
      // Update the shift status to open
      const shift = await storage.updateShift(req.params.id, { 
        status: "open",
        notes: reason 
      });
      
      if (!shift) {
        return res.status(404).json({ message: "Shift not found" });
      }

      // Also update any related scheduled shifts to allow documentation
      await storage.reopenScheduledShiftsForShift(req.params.id);
      
      res.json({ 
        message: "Shift reopened successfully", 
        shift,
        reopenedAt: new Date().toISOString(),
        reason 
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to reopen shift", error });
    }
  });

  // Global signup settings
  app.get("/api/shifts/signup-settings", async (req, res) => {
    try {
      // For now, we'll use a simple in-memory state. In production, this would be stored in database
      const signupSettings = { signupsEnabled: true };
      res.json(signupSettings);
    } catch (error) {
      res.status(500).json({ message: "Failed to get signup settings", error });
    }
  });

  app.put("/api/shifts/signup-settings", async (req, res) => {
    try {
      const { signupsEnabled } = req.body;
      if (typeof signupsEnabled !== 'boolean') {
        return res.status(400).json({ message: "signupsEnabled must be a boolean" });
      }
      
      // For now, we'll just return success. In production, this would update database settings
      const updatedSettings = { signupsEnabled };
      res.json({ 
        message: `Student signups ${signupsEnabled ? 'enabled' : 'disabled'} successfully`,
        settings: updatedSettings 
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to update signup settings", error });
    }
  });

  // Admin Shifts - Admin-specific shift management
  app.get("/api/admin/shifts", async (req, res) => {
    try {
      const [shifts, signups] = await Promise.all([storage.getAllShifts(), storage.getShiftSignups()]);
      const signupsByShift = new Map<string, typeof signups>();
      for (const signup of signups) {
        signupsByShift.set(signup.shiftId, [...(signupsByShift.get(signup.shiftId) ?? []), signup]);
      }
      res.json(shifts.map(shift => ({ ...shift, signups: signupsByShift.get(shift.id) ?? [] })));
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
      preceptorEmail: z.string().trim().email("Enter a valid preceptor email").or(z.literal("")).transform(value => value || null),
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

      const scheduledShift = await storage.updateScheduledShift(req.params.id, {
        documentationLocked: locked,
        documentationLockedAt: locked ? new Date() : null,
      });

      // When locking, record field/clinical hours as a completion so progress updates
      if (locked && existing.hours && parseFloat(existing.hours as string) > 0) {
        const shift = await storage.getShift(existing.shiftId);
        // Find the student's active cohort enrollment
        const enrollments = await storage.getCurrentEnrollmentsByStatus('active');
        const enrollment = enrollments.find((e: any) => e.studentId === existing.studentId);

        if (shift && enrollment) {
          const hoursQty = Math.round(parseFloat(existing.hours as string));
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

  app.post("/api/patient-care-reports", async (req, res) => {
    try {
      console.log('Creating PCR with data:', req.body);
      const validatedData = insertPatientCareReportSchema.parse(req.body);
      // Automatically set submittedAt since PCRs are no longer drafts
      validatedData.submittedAt = new Date();
      console.log('Validated PCR data:', validatedData);
      const report = await storage.createPatientCareReport(validatedData);
      console.log('Created PCR report:', report);
      
      // NEW: Integrate with progress tracking service
      console.log('Starting progress tracking integration...');
      try {
        console.log('Attempting to import ProgressTrackingService...');
        const { ProgressTrackingService } = await import('./services/ProgressTrackingService');
        console.log('ProgressTrackingService imported successfully');
        
        const progressService = new ProgressTrackingService();
        console.log('ProgressTrackingService instantiated');
        
        // Get the student's cohort ID for progress tracking
        console.log('Getting student enrollment for studentId:', validatedData.studentId);
        const studentEnrollment = await storage.getCurrentEnrollment(validatedData.studentId);
        console.log('Student enrollment result:', studentEnrollment);
        
        if (studentEnrollment) {
          console.log('Creating PCR object for progress tracking...');
          // Create a PCR object for progress tracking
          const pcrForTracking = {
            id: report.id,
            studentId: validatedData.studentId,
            cohortId: studentEnrollment.cohortId,
            shiftId: validatedData.shiftId,
            chiefComplaint: validatedData.chiefComplaint || 'Not specified',
            patientAge: validatedData.patientAge || null,
            chiefComplaintArray: validatedData.chiefComplaintArray || [],
            pathologyAssessment: validatedData.pathologyAssessment || [],
            interventions: [
              ...(Array.isArray(req.body.cardiacSkills) ? req.body.cardiacSkills : []),
              ...(Array.isArray(req.body.airwaySkills) ? req.body.airwaySkills : []),
              ...(Array.isArray(req.body.ivIoBloodDraw) ? req.body.ivIoBloodDraw : []),
              ...(Array.isArray(req.body.medications) ? req.body.medications : [])
            ],
            procedures: validatedData.procedures || []
          };
          
          console.log('PCR object created for tracking:', pcrForTracking);
          console.log('Debug - Original data:');
          console.log('  cardiacSkills:', req.body.cardiacSkills);
          console.log('  airwaySkills:', req.body.airwaySkills);
          console.log('  ivIoBloodDraw:', req.body.ivIoBloodDraw);
          console.log('  medications:', req.body.medications);
          console.log('  Final interventions array:', pcrForTracking.interventions);
          
          // Track PCR completion for progress
          console.log('Calling trackPcrCompletion...');
          await progressService.trackPcrCompletion(pcrForTracking);
          console.log(`Progress tracking completed for PCR submission by student ${validatedData.studentId}`);
        } else {
          console.log('No student enrollment found for studentId:', validatedData.studentId);
        }
      } catch (progressError) {
        console.error('Progress tracking error (non-blocking):', progressError);
        console.error('Error stack:', progressError instanceof Error ? progressError.stack : 'No stack trace');
        // Don't fail the PCR submission if progress tracking fails
      }
      
      res.status(201).json(report);
    } catch (error) {
      console.error('Error creating PCR:', error);
      res.status(400).json({ message: "Failed to create PCR report", error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.patch("/api/patient-care-reports/:id", async (req, res) => {
    try {
      // Automatically set submittedAt since PCRs are no longer drafts
      const updateData = { ...req.body, submittedAt: new Date() };
      const report = await storage.updatePatientCareReport(req.params.id, updateData);
      if (!report) {
        return res.status(404).json({ message: "PCR report not found" });
      }
      res.json(report);
    } catch (error) {
      res.status(400).json({ message: "Failed to update PCR report", error });
    }
  });



  // Get PCRs by shift ID for cohort management
  app.get("/api/pcrs/:shiftId", async (req, res) => {
    try {
      const shiftId = req.params.shiftId;
      const studentId = req.query.studentId as string;
      console.log('Fetching PCRs for shiftId:', shiftId, 'and studentId:', studentId);
      
      let reports;
      if (studentId) {
        // Filter by both shift and student
        reports = await storage.getPatientCareReportsByShiftAndStudent(shiftId, studentId);
      } else {
        // Fallback to shift-only filtering (for admin/cohort management)
        reports = await storage.getPatientCareReportsByShift(shiftId);
      }
      
      console.log('Retrieved PCRs for shift:', reports);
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
      
      console.log('Retrieved Isolated Skills Reports for shift:', reports);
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
      console.log('Retrieved Isolated Skills Report:', report);
      res.json(report);
    } catch (error) {
      console.error('Error fetching Isolated Skills Report by ID:', error);
      res.status(500).json({ message: "Failed to fetch Isolated Skills Report", error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.post("/api/isolated-skills-reports", async (req, res) => {
    try {
      const validatedData = insertIsolatedSkillsReportSchema.parse(req.body);
      const report = await storage.createIsolatedSkillsReport(validatedData);
      
      // NEW: Integrate with progress tracking service
      try {
        const { ProgressTrackingService } = await import('./services/ProgressTrackingService');
        const progressService = new ProgressTrackingService();
        
        // Get the student's cohort ID for progress tracking
        const studentEnrollment = await storage.getCurrentEnrollment(validatedData.studentId);
        if (studentEnrollment) {
          // Track isolated skills completion for progress
          await progressService.trackIsolatedSkillsCompletion(report);
          console.log(`Progress tracking completed for isolated skills submission by student ${validatedData.studentId}`);
        }
      } catch (progressError) {
        console.error('Progress tracking error (non-blocking):', progressError);
        // Don't fail the skills submission if progress tracking fails
      }
      
      res.status(201).json(report);
    } catch (error) {
      res.status(400).json({ message: "Failed to create isolated skills report", error });
    }
  });

  app.patch("/api/isolated-skills-reports/:id", async (req, res) => {
    try {
      const report = await storage.updateIsolatedSkillsReport(req.params.id, req.body);
      if (!report) {
        return res.status(404).json({ message: "Isolated skills report not found" });
      }
      res.json(report);
    } catch (error) {
      res.status(400).json({ message: "Failed to update isolated skills report", error });
    }
  });

  // Mark isolated skills report as submitted with timestamp
  app.patch("/api/isolated-skills-reports/:id/submit", async (req, res) => {
    try {
      const report = await storage.updateIsolatedSkillsReport(req.params.id, {
        status: "submitted",
        submittedAt: new Date()
      });
      if (!report) {
        return res.status(404).json({ message: "Isolated skills report not found" });
      }
      res.json(report);
    } catch (error) {
      res.status(400).json({ message: "Failed to submit isolated skills report", error });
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
      const today = new Date().toISOString().slice(0, 10);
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
      const { reviewedBy } = z.object({ reviewedBy: z.string().nullable() }).parse(req.body);
      if (reviewedBy && (await storage.getUser(reviewedBy))?.role !== "admin") {
        return res.status(403).json({ message: "Only an admin can review an evaluation" });
      }
      const evaluation = await storage.setPreceptorEvaluationReviewed(req.params.id, reviewedBy);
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
      if (!(await storage.getScheduledShift(req.params.id))) {
        return res.status(404).json({ message: "Shift not found" });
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
      const settings = await storage.getPcrSettings();
      if (!settings) {
        // Return default settings if none exist
        return res.json({
          enabled: true,
          timeLimit: "48"
        });
      }
      res.json(settings);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch PCR settings", error });
    }
  });

  app.post("/api/pcr-settings", async (req, res) => {
    try {
      const validatedData = insertPcrSettingsSchema.parse(req.body);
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

  // Submit PCR form data and process requirements
  app.post("/api/shifts/:shiftId/pcr-submit", async (req, res) => {
    try {
      const { shiftId } = req.params;
      const { studentId, pcrData } = req.body;
      
      if (!studentId || !pcrData) {
        return res.status(400).json({ message: "Student ID and PCR data are required" });
      }
      
      // First, mark the PCR as completed
      await storage.markPcrCompleted(shiftId, studentId);
      
      // Then process the PCR data for requirement completions (legacy system)
      await storage.processPcrForRequirements(pcrData, studentId, shiftId);
      
      // NEW: Integrate with progress tracking service
      console.log('Starting progress tracking integration...');
      try {
        console.log('Attempting to import ProgressTrackingService...');
        const { ProgressTrackingService } = await import('./services/ProgressTrackingService');
        console.log('ProgressTrackingService imported successfully');
        
        const progressService = new ProgressTrackingService();
        console.log('ProgressTrackingService instantiated');
        
        // Get the student's cohort ID for progress tracking
        console.log('Getting student enrollment for studentId:', studentId);
        const studentEnrollment = await storage.getCurrentEnrollment(studentId);
        console.log('Student enrollment result:', studentEnrollment);
        
        if (studentEnrollment) {
          console.log('Creating PCR object for progress tracking...');
          // Create a PCR object for progress tracking
          const pcrForTracking = {
            id: `pcr-${shiftId}-${studentId}`,
            studentId,
            cohortId: studentEnrollment.cohortId,
            shiftId,
            chiefComplaint: pcrData.chiefComplaint || 'Not specified',
            patientAge: pcrData.patientAge || null,
            chiefComplaintArray: pcrData.chiefComplaintArray || [],
            pathologyAssessment: pcrData.pathologyAssessment || [],
            interventions: [
              ...(pcrData.cardiacSkills || []),
              ...(pcrData.airwaySkills || []),
              ...(pcrData.ivIoBloodDraw || []),
              ...(pcrData.medications || [])
            ],
            procedures: pcrData.procedures || []
          };
          
          console.log('PCR object created:', pcrForTracking);
          
          // Track PCR completion for progress
          console.log('Calling trackPcrCompletion...');
          await progressService.trackPcrCompletion(pcrForTracking);
          console.log(`Progress tracking completed for PCR submission by student ${studentId}`);
        } else {
          console.log('No student enrollment found for studentId:', studentId);
        }
      } catch (progressError) {
        console.error('Progress tracking error (non-blocking):', progressError);
        console.error('Error stack:', progressError instanceof Error ? progressError.stack : 'No stack trace');
        // Don't fail the PCR submission if progress tracking fails
      }
      
      res.json({ 
        message: "PCR submitted successfully and requirements processed",
        studentId,
        shiftId
      });
    } catch (error) {
      console.error("PCR submission error:", error);
      res.status(500).json({ message: "Failed to submit PCR", error: error.message });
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
        const { ambulanceHours, mfrHours, ...counted } = liveHours;
        const totalHours = Object.values(counted).reduce((sum: number, v: any) => sum + (Number(v) || 0), 0);
        return res.json({ ...liveHours, totalClinicalHours, totalHours, totalPatientContacts: 0 });
      }

      // Merge: live hours override pre-computed hours, PCR data stays from summary
      const totalHours = (liveHours.fieldEMSHours || 0) + (liveHours.emergencyDepartmentHours || 0) +
        (liveHours.icuHours || 0) + (liveHours.laborAndDeliveryHours || 0) + (liveHours.orHours || 0) +
        (liveHours.psychHours || 0) + (liveHours.medicalDirectorHours || 0) + (liveHours.otherClinicalHours || 0) +
        (liveHours.leadershipHours || 0) + (liveHours.cathLabHours || 0) + (liveHours.pediatricsClinicalHours || 0) +
        (liveHours.fieldInternshipHours || 0);

      res.json({
        ...(await getFormTotals(studentId, cohortId as string)),
        ...progressSummary, ...liveHours, totalClinicalHours, totalHours,
      });
    } catch (error) {
      console.error("Error fetching student progress:", error);
      res.status(500).json({ message: "Failed to fetch student progress", error: error.message });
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
    };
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
    for (const ss of scheduledShifts) {
      const h = parseFloat(String(ss.hours ?? 0)) || 0;
      if (h === 0) continue;
      const shift = await storage.getShift(ss.shiftId).catch(() => null);
      const key = shift ? shiftToHourKey(shift) : "otherClinicalHours";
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
      const settings = await storage.getIsolatedSkillsSettings();
      if (!settings) {
        // Return default settings if none exist
        return res.json({
          enabled: true,
          allowedShiftTypes: ["hospital"]
        });
      }
      res.json(settings);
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
      const settings = await storage.getLabAssessmentSettings();
      if (!settings) {
        // Return default settings if none exist
        return res.json({
          inputMethod: "instructor"
        });
      }
      res.json(settings);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch lab assessment settings", error });
    }
  });

  app.post("/api/lab-assessment-settings", async (req, res) => {
    try {
      const validatedData = insertLabAssessmentSettingsSchema.parse(req.body);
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

      // Verify invitation token
      if (invitationToken && cohortId) {
        const invitations = await storage.getCohortInvitations(cohortId);
        const validInvitation = invitations.find(
          (inv: any) => inv.token === invitationToken && inv.status === 'pending'
        );
        if (!validInvitation) {
          return res.status(400).json({ message: "Invalid or expired invitation" });
        }
      }

      const newUser = await storage.createUser({
        username: email,
        password,
        email,
        role: "student",
        name: `${firstName} ${lastName}`,
        firstName,
        lastName,
        institution,
        studentLevel,
        graduationDate: new Date(graduationDate),
        cohortId: cohortId || null,
      });

      if (cohortId) {
        await storage.enrollStudent(newUser.id, cohortId);

        if (invitationToken) {
          const invitations = await storage.getCohortInvitations(cohortId);
          const invitation = invitations.find((inv: any) => inv.token === invitationToken);
          if (invitation) {
            await storage.updateCohortInvitationStatus(invitation.id, 'accepted');
          }
        }
      }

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
  app.get("/objects/:objectPath(*)", async (req, res) => {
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

  app.post("/api/objects/upload", async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    const uploadURL = await objectStorageService.getObjectEntityUploadURL();
    res.json({ uploadURL });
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

  // Instructors API routes
  app.get("/api/instructors", async (req, res) => {
    try {
      const instructors = await storage.getAllInstructors();
      res.json(instructors);
    } catch (error) {
      res.status(500).json({ message: "Error fetching instructors", error });
    }
  });

  app.get("/api/instructors/:id", async (req, res) => {
    try {
      const instructor = await storage.getInstructor(req.params.id);
      if (!instructor) {
        return res.status(404).json({ message: "Instructor not found" });
      }
      res.json(instructor);
    } catch (error) {
      res.status(500).json({ message: "Error fetching instructor", error });
    }
  });

  app.post("/api/instructors", async (req, res) => {
    try {
      const validatedData = insertInstructorSchema.parse(req.body);
      const instructor = await storage.createInstructor(validatedData);
      res.status(201).json(instructor);
    } catch (error) {
      res.status(400).json({ message: "Invalid instructor data", error });
    }
  });

  app.put("/api/instructors/:id", async (req, res) => {
    try {
      const validatedData = insertInstructorSchema.parse(req.body);
      const instructor = await storage.updateInstructor(req.params.id, validatedData);
      if (!instructor) {
        return res.status(404).json({ message: "Instructor not found" });
      }
      res.json(instructor);
    } catch (error) {
      res.status(400).json({ message: "Invalid instructor data", error });
    }
  });

  app.delete("/api/instructors/:id", async (req, res) => {
    try {
      const success = await storage.deleteInstructor(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Instructor not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Error deleting instructor", error });
    }
  });

  // Update instructor login credentials
  app.put("/api/instructors/:id/login", async (req, res) => {
    try {
      const { username, password, hasLoginAccess } = req.body;
      const instructor = await storage.updateInstructorLogin(req.params.id, {
        username,
        password,
        hasLoginAccess,
      });
      if (!instructor) {
        return res.status(404).json({ message: "Instructor not found" });
      }
      res.json(instructor);
    } catch (error) {
      res.status(400).json({ message: "Invalid login data", error });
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
      console.log("Shift signup request:", { shiftId: req.params.shiftId, body: req.body });
      
      const { studentId } = req.body;
      if (!studentId) {
        return res.status(400).json({ message: "Student ID is required" });
      }
      
      // Check if shift exists
      const shift = await storage.getShift(req.params.shiftId);
      if (!shift) {
        return res.status(404).json({ message: "Shift not found" });
      }
      
      // Check if shift has already passed (compare actual start time, not just date)
      let shiftDate: Date;
      
      // Parse date string to local time to avoid timezone issues
      if (typeof shift.date === 'string' && shift.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
        const [year, month, day] = shift.date.split('-').map(Number);
        shiftDate = new Date(year, month - 1, day); // month is 0-indexed
      } else {
        shiftDate = new Date(shift.date);
      }
      
      // Parse start time and create full datetime
      const [startHours, startMinutes] = (shift.startTime || "00:00").split(':').map(Number);
      const shiftStartDateTime = new Date(shiftDate);
      shiftStartDateTime.setHours(startHours, startMinutes, 0, 0);
      
      const now = new Date();
      
      // Shift is available for signup if it hasn't started yet
      if (now >= shiftStartDateTime) {
        return res.status(400).json({ message: "Cannot sign up for shifts that have already started" });
      }
      
      // Create scheduled shift entry if a slot is still open
      const scheduledShift = await storage.signUpForShift(req.params.shiftId, studentId);
      if (scheduledShift === "duplicate") {
        return res.status(400).json({ message: "Student already signed up for this shift" });
      }
      if (scheduledShift === "full") {
        return res.status(400).json({ message: "This shift is full" });
      }
      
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
      res.json({ message: "Successfully signed up for shift", scheduledShiftId: scheduledShift.id });
    } catch (error) {
      console.error("Signup error:", error);
      res.status(500).json({ message: "Error signing up for shift", error });
    }
  });

  // Drop student from shift
  app.delete("/api/shifts/:shiftId/students/:studentId", async (req, res) => {
    try {
      const { shiftId, studentId } = req.params;
      
      // Check if shift exists
      const shift = await storage.getShift(shiftId);
      if (!shift) {
        return res.status(404).json({ message: "Shift not found" });
      }
      
      // Find and delete the scheduled shift entry
      const scheduledShifts = await storage.getScheduledShiftsByShift(shiftId);
      const scheduledShift = scheduledShifts.find(ss => ss.studentId === studentId);
      
      if (!scheduledShift) {
        return res.status(404).json({ message: "Student not found in this shift" });
      }
      
      const success = await storage.deleteScheduledShift(scheduledShift.id);
      if (!success) {
        return res.status(500).json({ message: "Failed to drop student from shift" });
      }
      
      // Delete PCR completion record for clinical and field shifts
      if (PATIENT_CARE_SHIFT_TYPES.includes(shift.shiftType)) {
        try {
          const pcrCompletions = await storage.getPcrCompletionsByShift(shiftId);
          const studentPcrCompletion = pcrCompletions.find(pcr => pcr.studentId === studentId);
          if (studentPcrCompletion) {
            await storage.deletePcrCompletion(studentPcrCompletion.id);
          }
        } catch (error) {
          console.warn(`Failed to delete PCR completion record for shift ${shiftId}:`, error);
        }
      }
      
      res.json({ message: "Student successfully dropped from shift" });
    } catch (error) {
      console.error("Drop student error:", error);
      res.status(500).json({ message: "Error dropping student from shift", error });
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
        },
        students: enrollments
          .filter(e => e.status === "active")
          .map(e => ({ id: e.studentId, name: nameOf(e.studentId) }))
          .sort((a, b) => a.name.localeCompare(b.name)),
        evaluations: evaluations.map(e => ({
          ...e, studentName: nameOf(e.studentId), instructorName: nameOf(e.instructorId),
        })),
      });
    } catch (error) {
      console.error("Lab evaluation list error:", error);
      res.status(500).json({ message: "Failed to fetch lab evaluations" });
    }
  });

  const labEvaluationSchema = z.object({
    instructorId: z.string(),
    studentId: z.string().min(1, "Choose a student"),
    type: z.enum(["skill", "simulation"]),
    name: z.string().min(1, "Choose what is being evaluated"),
    result: z.enum(["successful", "unsuccessful"]),
    // Simulation criteria are scored as on the state form; the rest are only checked off
    steps: z.array(z.object({ stepId: z.string(), completed: z.boolean(), score: z.enum(["0", "1", "NA"]).optional() })),
    groupSkills: z.record(z.array(z.string())),
    notes: z.string().trim(),
  });

  app.post("/api/lab-sessions/:id/evaluations", async (req, res) => {
    try {
      const parsed = labEvaluationSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.issues[0].message });
      }
      const { instructorId, studentId, type, name, result, steps, groupSkills, notes } = parsed.data;
      const session = await storage.getLabSession(req.params.id);
      const cohort = session?.cohortId ? await storage.getCohort(session.cohortId) : undefined;
      if (!session || !cohort) {
        return res.status(404).json({ message: "Lab session not found" });
      }
      const instructors = await storage.getLabSessionInstructors();
      if (!instructors.some(i => i.labSessionId === session.id && i.id === instructorId)) {
        return res.status(403).json({ message: "Sign up to teach this lab before evaluating students" });
      }
      const enrolled = (await storage.getCurrentEnrollmentsByCohort(cohort.id)).filter(e => e.status === "active");
      if (![studentId, ...Object.keys(groupSkills)].every(id => enrolled.some(e => e.studentId === id))) {
        return res.status(400).json({ message: "That student is not in this lab's cohort" });
      }
      const requirements = getLabRequirements(getStateForm(cohort));
      const choices: LabRequirement[] = requirements[type];
      const requirement = choices.flatMap(item => item.types ?? [item]).find(item => item.name === name);
      if (!requirement) {
        return res.status(400).json({ message: "That is not a lab requirement for this cohort" });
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
            return res.status(400).json({ message: `"${skillName}" is not a group skill for this cohort` });
          }
          credits.push(...skill.progressKeys.map(progressKey => ({ studentId: memberId, type: "skill" as const, progressKey })));
        }
      }
      const evaluation = await storage.createLabEvaluation({
        studentId,
        instructorId,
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
      }, credits);
      res.status(201).json(evaluation);
    } catch (error) {
      console.error("Lab evaluation save error:", error);
      res.status(500).json({ message: "Failed to save the evaluation" });
    }
  });

  app.delete("/api/lab-sessions/:id/evaluations/:evaluationId", async (req, res) => {
    try {
      const evaluation = (await storage.getLabEvaluations(req.params.id)).find(e => e.id === req.params.evaluationId);
      if (!evaluation) {
        return res.status(404).json({ message: "Evaluation not found" });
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
      const instructor = await storage.getUser(String(req.body.instructorId));
      if (instructor?.role !== "instructor") {
        return res.status(403).json({ message: "Only instructors can sign up to teach a lab" });
      }
      if (!(await storage.getLabSession(req.params.sessionId))) {
        return res.status(404).json({ message: "This lab is no longer scheduled" });
      }
      await storage.addLabSessionInstructor(req.params.sessionId, instructor.id);
      res.json({ message: "Signed up for lab session" });
    } catch (error) {
      console.error("Lab signup error:", error);
      res.status(500).json({ message: "Failed to sign up for lab session" });
    }
  });

  app.delete("/api/lab-sessions/:sessionId/instructor-signup", async (req, res) => {
    try {
      await storage.removeLabSessionInstructor(req.params.sessionId, String(req.body.instructorId));
      res.json({ message: "Dropped lab session" });
    } catch (error) {
      console.error("Lab drop error:", error);
      res.status(500).json({ message: "Failed to drop lab session" });
    }
  });

  // Seed sample instructors (development only)
  app.post("/api/instructors/seed", async (req, res) => {
    try {
      const sampleInstructors = [
        {
          firstName: "Sarah",
          lastName: "Johnson",
          email: "sarah.johnson@ems.edu",
          phone: "555-0101",
          certificationLevel: "Paramedic",
          yearsExperience: 8,
          specialties: "Cardiac, Advanced Airway",
          status: "active",
          notes: "Lead instructor for advanced cardiac protocols",
          username: "sjohnson",
          password: "instructor123",
          hasLoginAccess: "true"
        },
        {
          firstName: "Michael",
          lastName: "Chen",
          email: "michael.chen@ems.edu",
          phone: "555-0102",
          certificationLevel: "AEMT",
          yearsExperience: 5,
          specialties: "Trauma, IV Therapy",
          status: "active",
          notes: "Specializes in trauma scenarios and IV skills",
          username: "mchen",
          password: "instructor456",
          hasLoginAccess: "true"
        },
        {
          firstName: "Jessica",
          lastName: "Martinez",
          email: "jessica.martinez@ems.edu",
          phone: "555-0103",
          certificationLevel: "EMT",
          yearsExperience: 3,
          specialties: "Patient Assessment, BLS",
          status: "active",
          notes: "Excellent with basic life support training",
          hasLoginAccess: "false"
        },
        {
          firstName: "David",
          lastName: "Thompson",
          email: "david.thompson@ems.edu",
          phone: "555-0104",
          certificationLevel: "Paramedic",
          yearsExperience: 12,
          specialties: "Pediatric Emergency Care, Flight Medicine",
          status: "active",
          notes: "Former flight paramedic with extensive pediatric experience",
          username: "dthompson",
          password: "instructor789",
          hasLoginAccess: "true"
        },
        {
          firstName: "Amanda",
          lastName: "Rodriguez",
          email: "amanda.rodriguez@ems.edu",
          phone: "555-0105",
          certificationLevel: "EMR",
          yearsExperience: 1,
          specialties: "Basic Skills, CPR",
          status: "active",
          notes: "New instructor focusing on fundamental skills",
          hasLoginAccess: "false"
        }
      ];

      const createdInstructors = [];
      for (const instructorData of sampleInstructors) {
        const instructor = await storage.createInstructor(instructorData);
        createdInstructors.push(instructor);
      }

      res.json({ 
        message: "Sample instructors created successfully", 
        count: createdInstructors.length,
        instructors: createdInstructors 
      });
    } catch (error) {
      res.status(500).json({ message: "Error creating sample instructors", error });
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
      // For now, return mock data since we haven't implemented the storage interface yet
      const mockWindows = [
        {
          id: "window-1",
          name: "Fall 2024 Clinical Signup",
          description: "Primary signup window for fall clinical rotations",
          cohortIds: ["cohort-1", "cohort-2"],
          cohortNames: ["Paramedic 2024-P1", "EMT 2024-E2"],
          windowStart: new Date("2024-08-15T09:00:00"),
          windowEnd: new Date("2024-08-22T17:00:00"),
          shiftsAvailableFrom: new Date("2024-09-01"),
          shiftsAvailableTo: new Date("2024-12-15"),
          maxSignupsPerStudent: 3,
          allowModifications: true,
          requireApproval: false,
          isActive: true,
          totalSignups: 47,
          restrictions: "Students must have completed Basic Life Support certification",
          createdAt: new Date("2024-08-01T10:00:00"),
          updatedAt: new Date("2024-08-01T10:00:00"),
        },
        {
          id: "window-2", 
          name: "Emergency Makeup Window",
          description: "For students who missed the main signup period",
          cohortIds: ["cohort-1"],
          cohortNames: ["Paramedic 2024-P1"],
          windowStart: new Date("2024-08-23T09:00:00"),
          windowEnd: new Date("2024-08-25T17:00:00"),
          shiftsAvailableFrom: new Date("2024-09-01"),
          shiftsAvailableTo: new Date("2024-10-31"),
          maxSignupsPerStudent: 2,
          allowModifications: false,
          requireApproval: true,
          isActive: true,
          totalSignups: 8,
          restrictions: "Requires instructor approval and valid reason for missing main window",
          createdAt: new Date("2024-08-20T10:00:00"),
          updatedAt: new Date("2024-08-20T10:00:00"),
        }
      ];
      res.json(mockWindows);
    } catch (error) {
      res.status(500).json({ message: "Error fetching signup windows", error });
    }
  });

  app.post("/api/signup-windows", async (req, res) => {
    try {
      const validatedData = insertSignupWindowSchema.parse(req.body);
      // For now, return the data with a generated ID since we haven't implemented storage
      const newWindow = {
        id: randomUUID(),
        ...validatedData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      res.status(201).json(newWindow);
    } catch (error) {
      res.status(400).json({ message: "Invalid signup window data", error });
    }
  });

  app.put("/api/signup-windows/:id", async (req, res) => {
    try {
      const validatedData = insertSignupWindowSchema.parse(req.body);
      // For now, return the updated data since we haven't implemented storage
      const updatedWindow = {
        id: req.params.id,
        ...validatedData,
        updatedAt: new Date(),
      };
      res.json(updatedWindow);
    } catch (error) {
      res.status(400).json({ message: "Invalid signup window data", error });
    }
  });

  app.patch("/api/signup-windows/:id/toggle", async (req, res) => {
    try {
      const { isActive } = req.body;
      // For now, return success since we haven't implemented storage
      res.json({ id: req.params.id, isActive, updatedAt: new Date() });
    } catch (error) {
      res.status(400).json({ message: "Error updating window status", error });
    }
  });

  app.delete("/api/signup-windows/:id", async (req, res) => {
    try {
      // For now, return success since we haven't implemented storage
      res.json({ message: "Signup window deleted successfully" });
    } catch (error) {
      res.status(400).json({ message: "Error deleting signup window", error });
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

  // Program Registration endpoint
  app.post("/api/program-registration", async (req, res) => {
    try {
      // In a real application, this would:
      // 1. Validate the registration data
      // 2. Store it in the database
      // 3. Send notification emails
      // 4. Create initial admin accounts
      
      console.log("New program registration received:", {
        programName: req.body.programName,
        institutionName: req.body.institutionName,
        contactEmail: req.body.primaryContactEmail,
        certificationLevels: req.body.certificationLevels,
        expectedStudentCount: req.body.expectedStudentCount
      });
      
      // For now, just acknowledge receipt
      res.status(201).json({ 
        message: "Program registration received successfully",
        registrationId: randomUUID(),
        status: "pending_review",
        nextSteps: [
          "Our team will review your application within 2 business days",
          "You will receive setup instructions via email",
          "A customer success representative will contact you to schedule onboarding"
        ]
      });
    } catch (error) {
      console.error("Error processing program registration:", error);
      res.status(500).json({ message: "Error processing registration", error });
    }
  });

  // Leadership Call Evaluations
  app.get("/api/leadership-call-evaluations", async (req, res) => {
    try {
      const evaluations = await storage.getAllLeadershipCallEvaluations();
      res.json(evaluations);
    } catch (error) {
      res.status(500).json({ message: "Error fetching leadership call evaluations", error });
    }
  });

  app.get("/api/leadership-call-evaluations/student/:studentId", async (req, res) => {
    try {
      const evaluations = await storage.getLeadershipCallEvaluationsByStudent(req.params.studentId);
      res.json(evaluations);
    } catch (error) {
      res.status(500).json({ message: "Error fetching student leadership call evaluations", error });
    }
  });

  app.get("/api/leadership-call-evaluations/shift/:shiftId", async (req, res) => {
    try {
      const evaluations = await storage.getLeadershipCallEvaluationsByShift(req.params.shiftId);
      res.json(evaluations);
    } catch (error) {
      res.status(500).json({ message: "Error fetching shift leadership call evaluations", error });
    }
  });

  app.post("/api/leadership-call-evaluations", async (req, res) => {
    try {
      const validatedData = insertLeadershipCallEvaluationSchema.parse(req.body);
      const evaluation = await storage.createLeadershipCallEvaluation(validatedData);
      res.status(201).json(evaluation);
    } catch (error) {
      res.status(400).json({ message: "Invalid leadership call evaluation data", error });
    }
  });

  app.patch("/api/leadership-call-evaluations/:id", async (req, res) => {
    try {
      const evaluation = await storage.updateLeadershipCallEvaluation(req.params.id, req.body);
      if (!evaluation) {
        return res.status(404).json({ message: "Leadership call evaluation not found" });
      }
      res.json(evaluation);
    } catch (error) {
      res.status(400).json({ message: "Invalid update data", error });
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

  // GEMSIS Reports API endpoints
  app.get("/api/gemsis-reports/shift/:shiftId", async (req, res) => {
    try {
      const reports = await storage.getGemsisReportsByShift(req.params.shiftId);
      res.json(reports);
    } catch (error) {
      res.status(500).json({ message: "Error fetching GEMSIS reports", error });
    }
  });

  app.post("/api/gemsis-reports", async (req, res) => {
    try {
      const validatedData = insertGemsisReportSchema.parse(req.body);
      const report = await storage.createGemsisReport(validatedData);
      res.status(201).json(report);
    } catch (error) {
      res.status(400).json({ message: "Invalid GEMSIS report data", error });
    }
  });

  app.delete("/api/gemsis-reports/:id", async (req, res) => {
    try {
      const success = await storage.deleteGemsisReport(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "GEMSIS report not found" });
      }
      res.json({ message: "GEMSIS report deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Error deleting GEMSIS report", error });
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

      const filename = `StateFileReview_${new Date().toISOString().split("T")[0]}.${extension}`;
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

  // AI Assistant Chat endpoint
  app.post("/api/ai/chat", async (req, res) => {
    try {
      const { messages, userContext } = req.body;
      
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "Messages array is required" });
      }

      const response = await getChatCompletion(messages as ChatMessage[], userContext);
      
      res.json({ 
        message: response,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error("AI Chat error:", error);
      res.status(500).json({ error: "Failed to get AI response" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
