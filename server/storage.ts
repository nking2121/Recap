import { type User, type InsertUser, type ParamedicRequirement, type InsertParamedicRequirement, type AemtRequirement, type InsertAemtRequirement, type EmtRequirement, type InsertEmtRequirement, type EmrRequirement, type InsertEmrRequirement, type Cohort, type InsertCohort, type CohortRequirement, type InsertCohortRequirement, type RequirementSet, type RequirementSetItem, type CohortInvitation, type InsertCohortInvitation, type CohortStudent, type Shift, type InsertShift, type Rotation, type InsertRotation, type ScheduledShift, type InsertScheduledShift, type SkillSteps, type InsertSkillSteps, type StudentLabCompletion, type InsertStudentLabCompletion, type LabSession, type InsertLabSession, type Instructor, type InsertInstructor, type PatientCareReport, type InsertPatientCareReport, type IsolatedSkillsReport, type InsertIsolatedSkillsReport, type PreceptorEvaluation, type SiteEvaluation, type InsertSiteEvaluation, type PcrSettings, type InsertPcrSettings, type PcrCompletion, type InsertPcrCompletion, type PcrRequirementMapping, type InsertPcrRequirementMapping, type PcrRequirementCompletion, type InsertPcrRequirementCompletion, type IsolatedSkillsSettings, type InsertIsolatedSkillsSettings, type LabAssessmentSettings, type InsertLabAssessmentSettings, type SignupWindow, type InsertSignupWindow, type LeadershipCallEvaluation, type InsertLeadershipCallEvaluation, type GemsisReport, type InsertGemsisReport, type CurrentEnrollment, type InsertCurrentEnrollment, type EnrollmentHistory, type InsertEnrollmentHistory, type StudentCompletion, type InsertStudentCompletion, type StudentProgressSummary, type InsertStudentProgressSummary, type SkillSuccessRate, users, loginSessions, paramedicRequirements, aemtRequirements, emtRequirements, emrRequirements, cohorts, cohortRequirements, requirementSets, requirementSetItems, cohortInvitations, cohortStudents, currentEnrollments, enrollmentHistory, shifts, rotations, scheduledShifts, skillSteps, studentLabCompletions, labSessions, labSessionEnrollments, instructors, patientCareReports, isolatedSkillsReports, preceptorEvaluations, siteEvaluations, pcrSettings, pcrCompletions, pcrRequirementMappings, pcrRequirementCompletions, isolatedSkillsSettings, labAssessmentSettings, signupWindows, leadershipCallEvaluations, gemsisReports, studentCompletions, studentProgressSummary, skillSuccessRates } from "@shared/schema";
import type { RecentLabEvaluation } from "@shared/labEvaluations";
import { passedLeadership, type LeadershipEvaluationFormData, type LeadershipEvaluationSummary, type LeadershipRequest } from "@shared/leadershipEvaluation";
import { PATIENT_CARE_SHIFT_TYPES, leadershipEvalLinks, preceptorEvaluationLinks } from "@shared/schema";
import type { EvaluationRequest, PreceptorEvaluationFormData, SubmittedVia, UnevaluatedShift } from "@shared/preceptorEvaluation";
import { DEFAULT_LAB_POLICY, DEFAULT_PCR_POLICY, documentationDeadline, documentationStatus, dropProblem, findSignupWindow, siteAssignsUnits, sortByCallTime, type LabPolicy, type PcrPolicy, type ShiftToAudit } from "@shared/shiftPolicies";
import { shiftEnd } from "@shared/shiftTimes";
import { getStateForm, getStateFormByName } from "@shared/stateForms";
import { isolatedSkillCredits, pcrCredits, type ShiftCredit } from "./services/shiftCredits";
import { randomBytes, randomUUID } from "crypto";

export type PatientCareFeedback = PatientCareReport & { shiftTitle: string; shiftDate: string; shiftType: string; reviewerName: string | null };
import { db } from "./db";
import { asc, eq, and, desc, ne, inArray, isNull, lte, notInArray, sql } from "drizzle-orm";
import { kindOfRole, roleOfKind, STAFF_ROLES, type StaffKind, type StaffMember } from "@shared/staff";
import { alias } from "drizzle-orm/pg-core";
import { sendCohortInvitationEmail } from "./services/email";

interface AssignedTimes {
  startTime: string | null;
  endTime: string | null;
}

export interface ShiftAssignment extends AssignedTimes {
  scheduledShiftId: string;
  unit: string | null;
  preceptorName: string | null;
}

export interface ShiftSignup extends ShiftAssignment {
  shiftId: string;
  studentId: string;
  name: string;
  needsApproval: boolean;
}

/** One lab skill or simulation to add to a student's progress */
export interface LabCredit {
  studentId: string;
  type: "skill" | "simulation";
  progressKey: string;
}

/** A GEMSIS report with the names a review list shows */
export type GemsisReportRow = GemsisReport & { studentName: string; cohortName: string | null; reviewerName: string | null };

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  
  // Paramedic Requirements
  getAllParamedicRequirements(): Promise<ParamedicRequirement[]>;
  createOrUpdateParamedicRequirement(requirement: InsertParamedicRequirement): Promise<ParamedicRequirement>;
  bulkUpdateParamedicRequirements(requirements: InsertParamedicRequirement[]): Promise<ParamedicRequirement[]>;
  seedOemsParamedicRequirements(): Promise<ParamedicRequirement[]>;
  getParamedicRequirementsByCategory(category: string): Promise<ParamedicRequirement[]>;
  
  // AEMT Requirements
  getAllAemtRequirements(): Promise<AemtRequirement[]>;
  createOrUpdateAemtRequirement(requirement: InsertAemtRequirement): Promise<AemtRequirement>;
  bulkUpdateAemtRequirements(requirements: InsertAemtRequirement[]): Promise<AemtRequirement[]>;
  
  // EMT Requirements
  getAllEmtRequirements(): Promise<EmtRequirement[]>;
  createOrUpdateEmtRequirement(requirement: InsertEmtRequirement): Promise<EmtRequirement>;
  bulkUpdateEmtRequirements(requirements: InsertEmtRequirement[]): Promise<EmtRequirement[]>;
  
  // EMR Requirements
  getAllEmrRequirements(): Promise<EmrRequirement[]>;
  createOrUpdateEmrRequirement(requirement: InsertEmrRequirement): Promise<EmrRequirement>;
  bulkUpdateEmrRequirements(requirements: InsertEmrRequirement[]): Promise<EmrRequirement[]>;
  
  // Cohorts
  getAllCohorts(): Promise<Cohort[]>;
  getCohort(id: string): Promise<Cohort | undefined>;
  createCohort(cohort: InsertCohort): Promise<Cohort>;
  updateCohort(id: string, cohort: InsertCohort): Promise<Cohort | undefined>;
  getCohortStudents(cohortId: string): Promise<User[]>;
  
  // Cohort Requirements
  getCohortRequirements(cohortId: string): Promise<CohortRequirement[]>;
  createOrUpdateCohortRequirement(requirement: InsertCohortRequirement): Promise<CohortRequirement>;
  bulkUpdateCohortRequirements(cohortId: string, requirements: InsertCohortRequirement[]): Promise<CohortRequirement[]>;
  deleteCohortRequirement(id: string): Promise<boolean>;
  requirementSetForCohort(cohortId: string): Promise<string>;
  getRequirementSets(): Promise<(RequirementSet & { itemCount: number; cohorts: { id: string; name: string }[] })[]>;
  getRequirementSet(id: string): Promise<RequirementSet | undefined>;
  createRequirementSet(values: { name: string; formName: string; description?: string | null; createdBy?: string | null }): Promise<RequirementSet>;
  updateRequirementSet(id: string, values: { name?: string; description?: string | null }): Promise<RequirementSet | undefined>;
  deleteRequirementSet(id: string): Promise<boolean>;
  getRequirementSetItems(setId: string): Promise<RequirementSetItem[]>;
  saveRequirementSetItems(setId: string, items: { category: string; subcategory: string; requiredTotal: number }[]): Promise<void>;
  deleteRequirementSetItem(id: string): Promise<boolean>;
  setCohortRequirementSet(cohortId: string, setId: string | null): Promise<void>;
  getCohortRequirementsWithDefaults(cohortId: string, certificationLevel: string): Promise<any[]>;
  getOemsParamedicRequirementsForStudent(): Promise<any[]>;
  
  // Cohort Invitations
  getCohortInvitations(cohortId: string): Promise<CohortInvitation[]>;
  sendCohortInvitations(cohortId: string, emails: string[]): Promise<CohortInvitation[]>;
  updateCohortInvitationStatus(invitationId: string, status: string): Promise<CohortInvitation | undefined>;
  addStudentToCohort(studentId: string, cohortId: string): Promise<boolean>;
  
  // Shifts
  getAllShifts(): Promise<Shift[]>;
  getShift(id: string): Promise<Shift | undefined>;
  createShift(shift: InsertShift): Promise<Shift>;
  updateShift(id: string, shift: Partial<Shift>): Promise<Shift | undefined>;
  deleteShift(id: string): Promise<boolean>;
  
  // Lab Sessions
  getAllLabSessions(): Promise<LabSession[]>;
  getLabSession(id: string): Promise<LabSession | undefined>;
  getRecentLabEvaluations(instructorId: string, limit: number): Promise<RecentLabEvaluation[]>;
  createLabSessions(sessions: InsertLabSession[], instructorIds: string[]): Promise<LabSession[]>;
  getLabSessionInstructors(): Promise<{ labSessionId: string; id: string; name: string }[]>;
  addLabSessionInstructor(labSessionId: string, instructorId: string): Promise<void>;
  removeLabSessionInstructor(labSessionId: string, instructorId: string): Promise<void>;
  updateLabSession(id: string, session: Partial<LabSession>, addInstructorIds: string[], removeInstructorIds: string[]): Promise<LabSession | undefined>;
  deleteLabSession(id: string): Promise<boolean>;
  
  // Rotations
  getAllRotations(): Promise<Rotation[]>;
  getRotation(id: string): Promise<Rotation | undefined>;
  createRotation(rotation: InsertRotation): Promise<Rotation>;
  updateRotation(id: string, rotation: Partial<Rotation>): Promise<Rotation | undefined>;
  deleteRotation(id: string): Promise<boolean>;
  
  // Scheduled Shifts
  getAllScheduledShifts(): Promise<ScheduledShift[]>;
  getScheduledShift(id: string): Promise<ScheduledShift | undefined>;
  getScheduledShiftsByStudent(studentId: string): Promise<ScheduledShift[]>;
  getScheduledShiftsByShift(shiftId: string): Promise<ScheduledShift[]>;
  getShiftSignups(): Promise<ShiftSignup[]>;
  signUpForShift(shiftId: string, studentId: string): Promise<{ signup: ScheduledShift } | { problem: string }>;
  approveSignup(scheduledShiftId: string): Promise<boolean>;
  declineSignup(scheduledShiftId: string): Promise<boolean>;
  dropShift(shiftId: string, studentId: string): Promise<string | null>;
  assignShiftStudents(shiftId: string, assignments: ShiftAssignment[]): Promise<boolean>;
  createScheduledShift(scheduledShift: InsertScheduledShift): Promise<ScheduledShift>;
  updateScheduledShift(id: string, scheduledShift: Partial<ScheduledShift>): Promise<ScheduledShift | undefined>;
  getSignupWindows(): Promise<(SignupWindow & { signupCount: number })[]>;
  createSignupWindow(window: InsertSignupWindow): Promise<SignupWindow>;
  updateSignupWindow(id: string, window: InsertSignupWindow): Promise<SignupWindow | undefined>;
  deleteSignupWindow(id: string): Promise<boolean>;
  
  // Skill Steps
  getSkillSteps(skillName: string, certificationLevel: string, category: string): Promise<SkillSteps[]>;
  createSkillSteps(steps: InsertSkillSteps[]): Promise<SkillSteps[]>;
  bulkCreateSkillSteps(skillName: string, certificationLevel: string, category: string, steps: string[]): Promise<SkillSteps[]>;

  // Student Lab Completions
  getAllStudentLabCompletions(): Promise<StudentLabCompletion[]>;
  getStudentLabCompletionsByStudent(studentId: string): Promise<StudentLabCompletion[]>;
  getStudentLabCompletionsByCohort(cohortId: string): Promise<StudentLabCompletion[]>;
  createStudentLabCompletion(completion: InsertStudentLabCompletion): Promise<StudentLabCompletion>;
  updateStudentLabCompletion(id: string, completion: Partial<StudentLabCompletion>): Promise<StudentLabCompletion | undefined>;
  deleteStudentLabCompletion(id: string): Promise<boolean>;
  getLabEvaluations(labSessionId: string): Promise<StudentLabCompletion[]>;
  createLabEvaluation(evaluation: InsertStudentLabCompletion, credits: LabCredit[]): Promise<StudentLabCompletion>;
  getLabEvaluationsByStudent(studentId: string): Promise<StudentLabCompletion[]>;
  reviewLabEvaluation(id: string, instructorId: string, credits: LabCredit[] | null, changes?: Partial<InsertStudentLabCompletion>): Promise<StudentLabCompletion | undefined>;
  deleteLabEvaluation(evaluation: StudentLabCompletion): Promise<void>;

  // Student Progress Tracking
  recordStudentCompletion(completion: any): Promise<any>;
  getStudentProgress(studentId: string, cohortId: string): Promise<any>;
  getStudentCompletions(studentId: string, cohortId?: string, category?: string): Promise<any[]>;
  updateStudentCompletion(completionId: string, updateData: Partial<any>): Promise<any>;
  updateStudentProgressSummary(studentId: string, cohortId: string): Promise<boolean>;

  // Current Enrollments
  getAllCurrentEnrollments(): Promise<CurrentEnrollment[]>;
  getCurrentEnrollment(studentId: string): Promise<CurrentEnrollment | undefined>;
  deleteStudentCompletion(completionId: string): Promise<boolean>;
  getStudentProgressByCohort(cohortId: string): Promise<any[]>;
  getStudentProgressByRequirement(category: string, subcategory: string, cohortId?: string): Promise<any[]>;

  // Instructors
  getAllInstructors(): Promise<Instructor[]>;
  getInstructor(id: string): Promise<Instructor | undefined>;
  createInstructor(instructor: InsertInstructor): Promise<Instructor>;
  updateInstructor(id: string, instructor: InsertInstructor): Promise<Instructor | undefined>;
  updateInstructorLogin(id: string, login: { username?: string; passwordHash?: string; hasLoginAccess?: string; kind?: StaffKind }): Promise<{ instructor: Instructor } | { problem: string } | undefined>;
  getStaff(): Promise<StaffMember[]>;
  createStaffMember(details: Omit<InsertInstructor, "username" | "password" | "hasLoginAccess">, kind: StaffKind, passwordHash: string): Promise<{ instructor: Instructor } | { problem: string }>;
  setPassword(userId: string, passwordHash: string): Promise<boolean>;
  deleteInstructor(id: string): Promise<boolean>;

  // Patient Care Reports
  getAllPatientCareReports(): Promise<PatientCareReport[]>;
  getPatientCareReport(id: string): Promise<PatientCareReport | undefined>;
  getPatientCareReportsByStudent(studentId: string): Promise<PatientCareReport[]>;
  getPatientCareReportsByShift(shiftId: string): Promise<PatientCareReport[]>;
  getPatientCareReportsByShiftAndStudent(shiftId: string, studentId: string): Promise<PatientCareReport[]>;
  createPatientCareReport(report: InsertPatientCareReport): Promise<PatientCareReport>;
  updatePatientCareReport(id: string, report: Partial<InsertPatientCareReport>): Promise<PatientCareReport | undefined>;
  reviewPatientCareReport(id: string, reviewerId: string, notes: string): Promise<PatientCareReport | undefined>;
  markPatientCareReviewSeen(id: string): Promise<void>;
  getPatientCareFeedback(studentId: string): Promise<PatientCareFeedback[]>;

  // Isolated Skills Reports
  getAllIsolatedSkillsReports(): Promise<IsolatedSkillsReport[]>;
  getIsolatedSkillsReportsByStudent(studentId: string): Promise<IsolatedSkillsReport[]>;
  getIsolatedSkillsReportsByShift(shiftId: string): Promise<IsolatedSkillsReport[]>;
  getIsolatedSkillsReportsByShiftAndStudent(shiftId: string, studentId: string): Promise<IsolatedSkillsReport[]>;
  getIsolatedSkillsReportById(id: string): Promise<IsolatedSkillsReport | null>;
  createIsolatedSkillsReport(report: InsertIsolatedSkillsReport): Promise<IsolatedSkillsReport>;
  updateIsolatedSkillsReport(id: string, report: Partial<InsertIsolatedSkillsReport>): Promise<IsolatedSkillsReport | undefined>;

  // Preceptor Evaluations
  getPreceptorEvaluationsByStudent(studentId: string): Promise<PreceptorEvaluation[]>;
  getPreceptorEvaluationsToReview(): Promise<(PreceptorEvaluation & { studentName: string; site: string; shiftDate: string })[]>;
  getUnevaluatedShifts(throughDate: string): Promise<UnevaluatedShift[]>;
  getShiftsToAudit(): Promise<ShiftToAudit[]>;
  getPreceptorEvaluationToken(scheduledShiftId: string): Promise<string>;
  getPreceptorEvaluationRequest(token: string): Promise<EvaluationRequest | undefined>;
  submitPreceptorEvaluation(token: string, form: PreceptorEvaluationFormData, submittedVia: SubmittedVia): Promise<"submitted" | "already-submitted" | "not-found">;
  setPreceptorEvaluationReviewed(id: string, reviewedBy: string | null): Promise<PreceptorEvaluation | undefined>;

  // Site Evaluations
  getAllSiteEvaluations(): Promise<SiteEvaluation[]>;
  getSiteEvaluation(id: string): Promise<SiteEvaluation | undefined>;
  createSiteEvaluation(evaluation: InsertSiteEvaluation): Promise<SiteEvaluation>;

  // PCR Settings
  getPcrSettings(): Promise<PcrPolicy>;
  updatePcrSettings(settings: InsertPcrSettings): Promise<PcrSettings>;
  
  // PCR Completion Tracking
  getPcrCompletionsByShift(shiftId: string): Promise<PcrCompletion[]>;
  getPcrCompletionsByStudent(studentId: string): Promise<PcrCompletion[]>;
  createPcrCompletion(completion: InsertPcrCompletion): Promise<PcrCompletion>;
  updatePcrCompletion(id: string, completion: Partial<PcrCompletion>): Promise<PcrCompletion | undefined>;
  deletePcrCompletion(id: string): Promise<boolean>;
  calculatePcrDeadline(shiftId: string, assigned?: AssignedTimes): Promise<Date>;
  updateShiftPcrStatus(shiftId: string, status: string): Promise<void>;
  markPcrCompleted(shiftId: string, studentId: string): Promise<void>;

  // PCR Requirement Integration
  getPcrRequirementMappings(): Promise<PcrRequirementMapping[]>;
  getPcrRequirementCompletionsByStudent(studentId: string): Promise<PcrRequirementCompletion[]>;
  createPcrRequirementMappings(mappings: InsertPcrRequirementMapping[]): Promise<PcrRequirementMapping[]>;
  processPcrForRequirements(pcrData: any, studentId: string, shiftId: string): Promise<void>;
  
  // Shift Enrollments
  getShiftEnrollments(shiftId: string): Promise<any[]>;

  // Isolated Skills Settings
  getIsolatedSkillsSettings(): Promise<Pick<IsolatedSkillsSettings, "enabled" | "allowedShiftTypes">>;
  updateIsolatedSkillsSettings(settings: InsertIsolatedSkillsSettings): Promise<IsolatedSkillsSettings>;

  // Lab Assessment Settings
  getLabAssessmentSettings(): Promise<LabPolicy>;
  updateLabAssessmentSettings(settings: InsertLabAssessmentSettings): Promise<LabAssessmentSettings>;

  // Leadership Call Evaluations
  getLeadershipEvalToken(scheduledShiftId: string): Promise<string>;
  getLeadershipRequest(token: string): Promise<LeadershipRequest | undefined>;
  submitLeadershipEvaluation(token: string, form: LeadershipEvaluationFormData, submittedVia: SubmittedVia): Promise<"not-found" | "already-submitted" | "submitted">;
  getLeadershipEvaluations(scheduledShiftId: string): Promise<LeadershipEvaluationSummary[]>;
  countPassedAlsLeads(studentId: string): Promise<number>;

  // GEMSIS Reports: PDFs of GEMSIS Elite reports students drop in for review
  getGemsisReports(filter: { studentId?: string; cohortId?: string; status?: string }): Promise<GemsisReportRow[]>;
  createGemsisReport(report: InsertGemsisReport): Promise<GemsisReport>;
  getGemsisReport(id: string): Promise<GemsisReport | undefined>;
  findGemsisReportByFile(studentId: string, sha256: string): Promise<GemsisReport | undefined>;
  reviewGemsisReport(id: string, reviewerId: string, approved: boolean, notes: string | null): Promise<GemsisReport | undefined>;
  countApprovedGemsisReports(studentId: string, cohortId: string): Promise<Record<string, number>>;
  deleteGemsisReport(id: string): Promise<boolean>;

  // Skill Success Rates
  getSkillSuccessRate(studentId: string, requirementId: string): Promise<any>;
  updateSkillSuccessRate(studentId: string, requirementId: string, successData: any): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // Also signs them out everywhere, since the old password may be why it's being changed
  async setPassword(userId: string, passwordHash: string): Promise<boolean> {
    return await db.transaction(async (tx) => {
      const changed = await tx.update(users).set({ password: passwordHash, updatedAt: new Date() })
        .where(eq(users.id, userId)).returning({ id: users.id });
      await tx.delete(loginSessions).where(eq(loginSessions.userId, userId));
      return changed.length > 0;
    });
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async getAllParamedicRequirements(): Promise<ParamedicRequirement[]> {
    return await db.select().from(paramedicRequirements);
  }

  async createOrUpdateParamedicRequirement(insertRequirement: InsertParamedicRequirement): Promise<ParamedicRequirement> {
    const [existing] = await db.select().from(paramedicRequirements)
      .where(and(
        eq(paramedicRequirements.category, insertRequirement.category),
        eq(paramedicRequirements.subcategory, insertRequirement.subcategory)
      ));

    if (existing) {
      const [updated] = await db.update(paramedicRequirements)
        .set({ 
          requiredTotal: insertRequirement.requiredTotal,
          isNSS: insertRequirement.isNSS,
          requiresSuccessRate: insertRequirement.requiresSuccessRate,
          notes: insertRequirement.notes,
          updatedAt: new Date()
        })
        .where(eq(paramedicRequirements.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(paramedicRequirements)
        .values(insertRequirement)
        .returning();
      return created;
    }
  }

  async bulkUpdateParamedicRequirements(requirements: InsertParamedicRequirement[]): Promise<ParamedicRequirement[]> {
    const results: ParamedicRequirement[] = [];
    for (const requirement of requirements) {
      const result = await this.createOrUpdateParamedicRequirement(requirement);
      results.push(result);
    }
    return results;
  }

  async seedOemsParamedicRequirements(): Promise<ParamedicRequirement[]> {
    // Clear existing paramedic requirements to start fresh with OEMS structure
    await db.delete(paramedicRequirements);
    
    // Define OEMS requirements data
    const oemsRequirements: InsertParamedicRequirement[] = [
      // CLINICAL/FIELD HOURS (NON CAPSTONE)
      { category: 'clinical_field_hours', subcategory: 'clinical_other', requiredTotal: 0, isNSS: true, requiresSuccessRate: false, notes: 'Not State Specified' },
      { category: 'clinical_field_hours', subcategory: 'field_med_first_responder', requiredTotal: 0, isNSS: true, requiresSuccessRate: false, notes: 'Not State Specified - Up to 96 hours may be performed on a MFR' },
      { category: 'clinical_field_hours', subcategory: 'field_ambulance', requiredTotal: 0, isNSS: true, requiresSuccessRate: false, notes: 'Not State Specified' },
      { category: 'clinical_field_hours', subcategory: 'capstone_field_internship', requiredTotal: 48, isNSS: false, requiresSuccessRate: false, notes: 'Required capstone field internship hours' },
      { category: 'clinical_field_hours', subcategory: 'total_clinical_field_hours', requiredTotal: 348, isNSS: false, requiresSuccessRate: false, notes: 'Total required clinical and field hours' },
      
      // CLINICAL FIELD INTERNSHIP (CAPSTONE)
      { category: 'capstone', subcategory: 'als_team_leads_capstone', requiredTotal: 20, isNSS: false, requiresSuccessRate: false, notes: 'ALS Team Leads during Capstone - Does not include refusals' },
      
      // PATIENT ASSESSMENT BY AGE
      { category: 'patient_assessment_age', subcategory: 'neonate_0_30_days', requiredTotal: 2, isNSS: false, requiresSuccessRate: false, notes: 'Pediatric assessment - Neonate (0-30 days)' },
      { category: 'patient_assessment_age', subcategory: 'infant_1month_1year', requiredTotal: 2, isNSS: false, requiresSuccessRate: false, notes: 'Pediatric assessment - Infant (1 month-1 year)' },
      { category: 'patient_assessment_age', subcategory: 'toddler_1_2_years', requiredTotal: 2, isNSS: false, requiresSuccessRate: false, notes: 'Pediatric assessment - Toddler (1 to 2 years)' },
      { category: 'patient_assessment_age', subcategory: 'preschool_3_5_years', requiredTotal: 2, isNSS: false, requiresSuccessRate: false, notes: 'Pediatric assessment - Preschool (3 to 5 years)' },
      { category: 'patient_assessment_age', subcategory: 'school_aged_6_12_years', requiredTotal: 2, isNSS: false, requiresSuccessRate: false, notes: 'Pediatric assessment - School-Aged (6 to 12 years)' },
      { category: 'patient_assessment_age', subcategory: 'adolescent_13_18_years', requiredTotal: 2, isNSS: false, requiresSuccessRate: false, notes: 'Pediatric assessment - Adolescent (13 to 18 years)' },
      { category: 'patient_assessment_age', subcategory: 'adult_19_64_years', requiredTotal: 60, isNSS: false, requiresSuccessRate: false, notes: 'Adult assessment (19-64 years)' },
      { category: 'patient_assessment_age', subcategory: 'geriatric_65_plus', requiredTotal: 18, isNSS: false, requiresSuccessRate: false, notes: 'Geriatric assessment (65+ years)' },
      
      // PATIENT ASSESSMENT BY PATHOLOGY
      { category: 'patient_assessment_pathology', subcategory: 'cardiac_arrest', requiredTotal: 0, isNSS: true, requiresSuccessRate: false, notes: 'Not State Specified' },
      { category: 'patient_assessment_pathology', subcategory: 'cardiac_dysrhythmias', requiredTotal: 6, isNSS: false, requiresSuccessRate: false, notes: 'Cardiac dysrhythmias assessment' },
      { category: 'patient_assessment_pathology', subcategory: 'cardiac_patho_complaint', requiredTotal: 6, isNSS: false, requiresSuccessRate: false, notes: 'Cardiac pathology/complaint assessment' },
      { category: 'patient_assessment_pathology', subcategory: 'distressed_neonate', requiredTotal: 0, isNSS: true, requiresSuccessRate: false, notes: 'Not State Specified' },
      { category: 'patient_assessment_pathology', subcategory: 'medical_neuro_patho_complaint', requiredTotal: 6, isNSS: false, requiresSuccessRate: false, notes: 'Medical neuro pathology/complaint assessment' },
      { category: 'patient_assessment_pathology', subcategory: 'ob_delivery_normal_abnormal', requiredTotal: 0, isNSS: true, requiresSuccessRate: false, notes: 'Not State Specified' },
      { category: 'patient_assessment_pathology', subcategory: 'other_medical_complaint', requiredTotal: 6, isNSS: false, requiresSuccessRate: false, notes: 'Other medical complaint assessment' },
      { category: 'patient_assessment_pathology', subcategory: 'psychiatric_behavior', requiredTotal: 6, isNSS: false, requiresSuccessRate: false, notes: 'Psychiatric/behavior assessment' },
      { category: 'patient_assessment_pathology', subcategory: 'respiratory_patho_complaint', requiredTotal: 4, isNSS: false, requiresSuccessRate: false, notes: 'Respiratory pathology/complaint assessment' },
      { category: 'patient_assessment_pathology', subcategory: 'trauma', requiredTotal: 9, isNSS: false, requiresSuccessRate: false, notes: 'Trauma assessment' },
      
      // SKILLS COMPLETED
      { category: 'skills', subcategory: 'defibrillation', requiredTotal: 0, isNSS: true, requiresSuccessRate: true, notes: 'Not State Specified - Requires success rate tracking' },
      { category: 'skills', subcategory: 'synchronized_cardioversion', requiredTotal: 0, isNSS: true, requiresSuccessRate: true, notes: 'Not State Specified - Requires success rate tracking' },
      { category: 'skills', subcategory: 'transcutaneous_pacing', requiredTotal: 0, isNSS: true, requiresSuccessRate: true, notes: 'Not State Specified - Requires success rate tracking' },
      { category: 'skills', subcategory: 'ppv_with_bvm', requiredTotal: 5, isNSS: false, requiresSuccessRate: true, notes: 'PPV with BVM - Requires success rate tracking' },
      { category: 'skills', subcategory: 'chest_compressions', requiredTotal: 0, isNSS: true, requiresSuccessRate: true, notes: 'Not State Specified - Requires success rate tracking' },
      { category: 'skills', subcategory: 'endotracheal_intubation', requiredTotal: 5, isNSS: false, requiresSuccessRate: true, notes: 'Endotracheal Intubation - Requires success rate tracking' },
      { category: 'skills', subcategory: 'supraglottic_airway', requiredTotal: 0, isNSS: true, requiresSuccessRate: true, notes: 'Not State Specified - Requires success rate tracking' },
      { category: 'skills', subcategory: 'endotracheal_suctioning', requiredTotal: 0, isNSS: true, requiresSuccessRate: true, notes: 'Not State Specified - Requires success rate tracking' },
      { category: 'skills', subcategory: 'fbao_removal_magill_forceps', requiredTotal: 0, isNSS: true, requiresSuccessRate: true, notes: 'FBAO removal with Magill Forceps - Not State Specified' },
      { category: 'skills', subcategory: 'cricothyrotomy', requiredTotal: 0, isNSS: true, requiresSuccessRate: true, notes: 'Not State Specified - Requires success rate tracking' },
      { category: 'skills', subcategory: 'needle_decompression', requiredTotal: 0, isNSS: true, requiresSuccessRate: true, notes: 'Not State Specified - Requires success rate tracking' },
      { category: 'skills', subcategory: 'iv_access', requiredTotal: 25, isNSS: false, requiresSuccessRate: true, notes: 'IV Access - Must be on live patients, successful if able to push fluids and secure without infiltration' },
      { category: 'skills', subcategory: 'io_access', requiredTotal: 0, isNSS: true, requiresSuccessRate: true, notes: 'Not State Specified - Requires success rate tracking' },
      { category: 'skills', subcategory: 'iv_bolus_medication', requiredTotal: 10, isNSS: false, requiresSuccessRate: true, notes: 'IV Bolus Medication - Does not include crystalloid solutions or oxygen, must be within PMDC Scope of Practice' },
      { category: 'skills', subcategory: 'iv_infusion_medication', requiredTotal: 0, isNSS: true, requiresSuccessRate: true, notes: 'Not State Specified - Requires success rate tracking' },
      { category: 'skills', subcategory: 'im_injection', requiredTotal: 2, isNSS: false, requiresSuccessRate: true, notes: 'IM Injection - Requires success rate tracking' },
      { category: 'skills', subcategory: 'gemsis_elite_pcrs_capstones', requiredTotal: 20, isNSS: false, requiresSuccessRate: false, notes: 'GEMSIS Elite PCRs (Capstones)' }
    ];
    
    // Insert all OEMS requirements
    const results = await db.insert(paramedicRequirements).values(oemsRequirements).returning();
    console.log(`Seeded ${results.length} OEMS paramedic requirements`);
    
    return results;
  }

  async getAllAemtRequirements(): Promise<AemtRequirement[]> {
    return await db.select().from(aemtRequirements);
  }

  async createOrUpdateAemtRequirement(insertRequirement: InsertAemtRequirement): Promise<AemtRequirement> {
    const [existing] = await db.select().from(aemtRequirements)
      .where(and(
        eq(aemtRequirements.category, insertRequirement.category),
        eq(aemtRequirements.subcategory, insertRequirement.subcategory)
      ));

    if (existing) {
      const [updated] = await db.update(aemtRequirements)
        .set({ 
          requiredTotal: insertRequirement.requiredTotal,
          updatedAt: new Date()
        })
        .where(eq(aemtRequirements.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(aemtRequirements)
        .values(insertRequirement)
        .returning();
      return created;
    }
  }

  async bulkUpdateAemtRequirements(requirements: InsertAemtRequirement[]): Promise<AemtRequirement[]> {
    const results: AemtRequirement[] = [];
    for (const requirement of requirements) {
      const result = await this.createOrUpdateAemtRequirement(requirement);
      results.push(result);
    }
    return results;
  }

  async getAllEmtRequirements(): Promise<EmtRequirement[]> {
    return await db.select().from(emtRequirements);
  }

  async createOrUpdateEmtRequirement(insertRequirement: InsertEmtRequirement): Promise<EmtRequirement> {
    const [existing] = await db.select().from(emtRequirements)
      .where(and(
        eq(emtRequirements.category, insertRequirement.category),
        eq(emtRequirements.subcategory, insertRequirement.subcategory)
      ));

    if (existing) {
      const [updated] = await db.update(emtRequirements)
        .set({ 
          requiredTotal: insertRequirement.requiredTotal,
          updatedAt: new Date()
        })
        .where(eq(emtRequirements.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(emtRequirements)
        .values(insertRequirement)
        .returning();
      return created;
    }
  }

  async bulkUpdateEmtRequirements(requirements: InsertEmtRequirement[]): Promise<EmtRequirement[]> {
    const results: EmtRequirement[] = [];
    for (const requirement of requirements) {
      const result = await this.createOrUpdateEmtRequirement(requirement);
      results.push(result);
    }
    return results;
  }

  async getAllEmrRequirements(): Promise<EmrRequirement[]> {
    return await db.select().from(emrRequirements);
  }

  async createOrUpdateEmrRequirement(insertRequirement: InsertEmrRequirement): Promise<EmrRequirement> {
    const [existing] = await db.select().from(emrRequirements)
      .where(and(
        eq(emrRequirements.category, insertRequirement.category),
        eq(emrRequirements.subcategory, insertRequirement.subcategory)
      ));

    if (existing) {
      const [updated] = await db.update(emrRequirements)
        .set({ 
          requiredTotal: insertRequirement.requiredTotal,
          updatedAt: new Date()
        })
        .where(eq(emrRequirements.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(emrRequirements)
        .values(insertRequirement)
        .returning();
      return created;
    }
  }

  async bulkUpdateEmrRequirements(requirements: InsertEmrRequirement[]): Promise<EmrRequirement[]> {
    const results: EmrRequirement[] = [];
    for (const requirement of requirements) {
      const result = await this.createOrUpdateEmrRequirement(requirement);
      results.push(result);
    }
    return results;
  }

  // Cohort methods
  async getAllCohorts(): Promise<Cohort[]> {
    return await db.select().from(cohorts);
  }

  async getCohort(id: string): Promise<Cohort | undefined> {
    const [cohort] = await db.select().from(cohorts).where(eq(cohorts.id, id));
    return cohort || undefined;
  }

  async createCohort(insertCohort: InsertCohort): Promise<Cohort> {
    const [cohort] = await db.insert(cohorts).values(insertCohort).returning();
    return cohort;
  }

  async updateCohort(id: string, cohort: InsertCohort): Promise<Cohort | undefined> {
    const [updatedCohort] = await db.update(cohorts).set(cohort).where(eq(cohorts.id, id)).returning();
    return updatedCohort || undefined;
  }

  async getCohortStudents(cohortId: string): Promise<User[]> {
    const result = await db
      .select({
        id: users.id,
        username: users.username,
        password: users.password,
        role: users.role,
        name: users.name
      })
      .from(cohortStudents)
      .innerJoin(users, eq(cohortStudents.studentId, users.id))
      .where(eq(cohortStudents.cohortId, cohortId));
    
    return result;
  }

  // Cohort Requirements: a cohort's own totals are the items of the named requirement set it uses
  async getCohortRequirements(cohortId: string): Promise<CohortRequirement[]> {
    const cohort = await this.getCohort(cohortId);
    if (!cohort?.requirementSetId) return [];
    const items = await this.getRequirementSetItems(cohort.requirementSetId);
    // Shaped like the old per-cohort rows, so every reader keeps working
    return items.map(item => ({
      id: item.id, cohortId, category: item.category, subcategory: item.subcategory, requiredTotal: item.requiredTotal,
      isOverride: true, notes: null, createdBy: null, createdAt: new Date(0), updatedAt: new Date(0),
    }));
  }

  /** The set a cohort uses, making one named after the cohort when it has none yet */
  async requirementSetForCohort(cohortId: string): Promise<string> {
    const cohort = await this.getCohort(cohortId);
    if (!cohort) throw new Error("Cohort not found");
    if (cohort.requirementSetId) return cohort.requirementSetId;
    const set = await this.createRequirementSet({ name: cohort.name, formName: getStateForm(cohort).name });
    await db.update(cohorts).set({ requirementSetId: set.id }).where(eq(cohorts.id, cohortId));
    return set.id;
  }

  async createOrUpdateCohortRequirement(insertRequirement: InsertCohortRequirement): Promise<CohortRequirement> {
    const setId = await this.requirementSetForCohort(insertRequirement.cohortId);
    await this.saveRequirementSetItems(setId, [{
      category: insertRequirement.category, subcategory: insertRequirement.subcategory, requiredTotal: insertRequirement.requiredTotal ?? 0,
    }]);
    const rows = await this.getCohortRequirements(insertRequirement.cohortId);
    return rows.find(row => row.category === insertRequirement.category && row.subcategory === insertRequirement.subcategory)!;
  }

  async bulkUpdateCohortRequirements(cohortId: string, requirements: InsertCohortRequirement[]): Promise<CohortRequirement[]> {
    const setId = await this.requirementSetForCohort(cohortId);
    await this.saveRequirementSetItems(setId, requirements.map(r => ({ category: r.category, subcategory: r.subcategory, requiredTotal: r.requiredTotal ?? 0 })));
    return this.getCohortRequirements(cohortId);
  }

  async deleteCohortRequirement(id: string): Promise<boolean> {
    return this.deleteRequirementSetItem(id);
  }

  // Named requirement sets
  async getRequirementSets(): Promise<(RequirementSet & { itemCount: number; cohorts: { id: string; name: string }[] })[]> {
    const sets = await db.select().from(requirementSets).orderBy(requirementSets.name);
    const items = await db.select({ setId: requirementSetItems.setId, category: requirementSetItems.category, subcategory: requirementSetItems.subcategory })
      .from(requirementSetItems);
    const users = await db.select({ id: cohorts.id, name: cohorts.name, setId: cohorts.requirementSetId }).from(cohorts);
    // Only totals for items on the set's form count: older ones have no effect
    const onForm = (formName: string) => new Set((getStateFormByName(formName)?.sections ?? [])
      .flatMap(section => section.items.filter(item => !item.sum)).map(item => `${item.category}:${item.subcategory}`));
    return sets.map(set => ({
      ...set,
      itemCount: (keys => items.filter(i => i.setId === set.id && keys.has(`${i.category}:${i.subcategory}`)).length)(onForm(set.formName)),
      cohorts: users.filter(c => c.setId === set.id).map(({ id, name }) => ({ id, name })),
    }));
  }

  async getRequirementSet(id: string): Promise<RequirementSet | undefined> {
    const [set] = await db.select().from(requirementSets).where(eq(requirementSets.id, id));
    return set;
  }

  async createRequirementSet(values: { name: string; formName: string; description?: string | null; createdBy?: string | null }): Promise<RequirementSet> {
    const [set] = await db.insert(requirementSets).values(values).returning();
    return set;
  }

  async updateRequirementSet(id: string, values: { name?: string; description?: string | null }): Promise<RequirementSet | undefined> {
    const [set] = await db.update(requirementSets).set({ ...values, updatedAt: new Date() }).where(eq(requirementSets.id, id)).returning();
    return set;
  }

  /** Deletes the set; cohorts that used it go back to the program defaults */
  async deleteRequirementSet(id: string): Promise<boolean> {
    return db.transaction(async tx => {
      await tx.update(cohorts).set({ requirementSetId: null }).where(eq(cohorts.requirementSetId, id));
      const result = await tx.delete(requirementSets).where(eq(requirementSets.id, id));
      return (result.rowCount ?? 0) > 0;
    });
  }

  async getRequirementSetItems(setId: string): Promise<RequirementSetItem[]> {
    return db.select().from(requirementSetItems).where(eq(requirementSetItems.setId, setId));
  }

  async saveRequirementSetItems(setId: string, items: { category: string; subcategory: string; requiredTotal: number }[]): Promise<void> {
    if (items.length === 0) return;
    await db.insert(requirementSetItems)
      .values(items.map(item => ({ ...item, setId })))
      .onConflictDoUpdate({
        target: [requirementSetItems.setId, requirementSetItems.category, requirementSetItems.subcategory],
        set: { requiredTotal: sql`excluded.required_total` },
      });
    await db.update(requirementSets).set({ updatedAt: new Date() }).where(eq(requirementSets.id, setId));
  }

  async deleteRequirementSetItem(id: string): Promise<boolean> {
    const result = await db.delete(requirementSetItems).where(eq(requirementSetItems.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async setCohortRequirementSet(cohortId: string, setId: string | null): Promise<void> {
    await db.update(cohorts).set({ requirementSetId: setId }).where(eq(cohorts.id, cohortId));
  }

  async getCohortRequirementsWithDefaults(cohortId: string, certificationLevel: string): Promise<any[]> {
    const cohortReqs = await this.getCohortRequirements(cohortId);
    const cohortMap = new Map(cohortReqs.map(r => [`${r.category}:${r.subcategory}`, r]));

    const loadDefaults: Record<string, () => Promise<any[]>> = {
      paramedic: () => this.getAllParamedicRequirements(),
      aemt: () => this.getAllAemtRequirements(),
      emt: () => this.getAllEmtRequirements(),
      emr: () => this.getAllEmrRequirements(),
    };

    if (loadDefaults[certificationLevel]) {
      const defaults = await loadDefaults[certificationLevel]();
      return defaults.map(def => {
        const override = cohortMap.get(`${def.category}:${def.subcategory}`);
        return override
          ? { ...def, requiredTotal: override.requiredTotal, isOverride: true }
          : { ...def, isOverride: false };
      });
    }

    // Unknown cert level: only the cohort's own rows are available
    return cohortReqs.map(req => ({ ...req, isOverride: true }));
  }

  // New method to get OEMS paramedic requirements for student display
  async getOemsParamedicRequirementsForStudent(): Promise<any[]> {
    // Get all OEMS paramedic requirements as the baseline
    const oemsReqs = await this.getAllParamedicRequirements();
    
    // Return requirements formatted for student display
    return oemsReqs.map(req => ({
      ...req,
      source: 'oems',
      isBaseline: true,
      displayName: req.subcategory.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
      categoryDisplayName: req.category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
    }));
  }

  // Cohort invitation methods
  async getCohortInvitations(cohortId: string): Promise<CohortInvitation[]> {
    return await db.select().from(cohortInvitations).where(eq(cohortInvitations.cohortId, cohortId));
  }

  async sendCohortInvitations(cohortId: string, emails: string[]): Promise<CohortInvitation[]> {
    const cohort = await this.getCohort(cohortId);
    const cohortName = cohort?.name ?? "EMS Training";

    const invitations: InsertCohortInvitation[] = emails.map(email => ({
      cohortId,
      email,
      token: randomUUID(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      status: 'pending'
    }));

    const createdInvitations = await db.insert(cohortInvitations).values(invitations).returning();

    // Send emails (requires SENDGRID_API_KEY in .env)
    await Promise.allSettled(
      createdInvitations.map(inv =>
        sendCohortInvitationEmail({
          toEmail: inv.email,
          cohortName,
          cohortId,
          token: inv.token,
          expiresAt: inv.expiresAt,
        })
      )
    );

    return createdInvitations;
  }

  async updateCohortInvitationStatus(invitationId: string, status: string): Promise<CohortInvitation | undefined> {
    const [invitation] = await db
      .update(cohortInvitations)
      .set({ status, updatedAt: new Date() })
      .where(eq(cohortInvitations.id, invitationId))
      .returning();
    
    return invitation || undefined;
  }

  async addStudentToCohort(studentId: string, cohortId: string): Promise<boolean> {
    try {
      await db.insert(cohortStudents).values({
        studentId,
        cohortId,
        enrolledAt: new Date()
      });
      return true;
    } catch (error) {
      console.error("Error adding student to cohort:", error);
      return false;
    }
  }

  // Shift methods
  async getAllShifts(): Promise<Shift[]> {
    return await db.select().from(shifts);
  }

  async getShift(id: string): Promise<Shift | undefined> {
    const [shift] = await db.select().from(shifts).where(eq(shifts.id, id));
    return shift || undefined;
  }

  async createShift(insertShift: InsertShift): Promise<Shift> {
    const [shift] = await db.insert(shifts).values(insertShift).returning();
    
    // Automatically calculate PCR deadline for clinical and field shifts
    if (PATIENT_CARE_SHIFT_TYPES.includes(shift.shiftType)) {
      try {
        const pcrDeadline = await this.calculatePcrDeadline(shift.id);
        await this.updateShiftPcrStatus(shift.id, "pending");
        
        // Update the shift with the calculated deadline
        await db.update(shifts)
          .set({
            pcrDeadline: pcrDeadline,
            updatedAt: new Date()
          })
          .where(eq(shifts.id, shift.id));
          
      } catch (error) {
        console.warn(`Failed to calculate PCR deadline for shift ${shift.id}:`, error);
      }
    }
    
    return shift;
  }

  async updateShift(id: string, shiftUpdate: Partial<Shift>): Promise<Shift | undefined> {
    const [shift] = await db.update(shifts).set(shiftUpdate).where(eq(shifts.id, id)).returning();
    // Nothing on screen could clear these once it is no longer an ambulance shift
    if (shift && !siteAssignsUnits(shift.shiftType)) {
      await db.update(scheduledShifts)
        .set({ assignedUnit: null, assignedStartTime: null, assignedEndTime: null })
        .where(eq(scheduledShifts.shiftId, id));
    }
    return shift || undefined;
  }

  async deleteShift(id: string): Promise<boolean> {
    const result = await db.delete(shifts).where(eq(shifts.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Lab Session methods
  async getAllLabSessions(): Promise<LabSession[]> {
    return await db.select().from(labSessions);
  }

  async getLabSession(id: string): Promise<LabSession | undefined> {
    const [session] = await db.select().from(labSessions).where(eq(labSessions.id, id));
    return session || undefined;
  }

  // Saves every date together, each with the same instructors
  async createLabSessions(sessions: InsertLabSession[], instructorIds: string[]): Promise<LabSession[]> {
    return await db.transaction(async (tx) => {
      const created = await tx.insert(labSessions).values(sessions).returning();
      if (instructorIds.length > 0) {
        await tx.insert(labSessionEnrollments).values(
          created.flatMap(session => instructorIds.map(instructorId => ({ labSessionId: session.id, instructorId }))),
        );
      }
      return created;
    });
  }

  async addLabSessionInstructor(labSessionId: string, instructorId: string): Promise<void> {
    await db.insert(labSessionEnrollments).values({ labSessionId, instructorId }).onConflictDoNothing();
  }

  async removeLabSessionInstructor(labSessionId: string, instructorId: string): Promise<void> {
    await db.delete(labSessionEnrollments).where(and(
      eq(labSessionEnrollments.labSessionId, labSessionId),
      eq(labSessionEnrollments.instructorId, instructorId),
    ));
  }

  async getLabSessionInstructors(): Promise<{ labSessionId: string; id: string; name: string }[]> {
    const rows = await db
      .select({
        labSessionId: labSessionEnrollments.labSessionId,
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        username: users.username,
      })
      .from(labSessionEnrollments)
      .innerJoin(users, eq(labSessionEnrollments.instructorId, users.id))
      .where(eq(labSessionEnrollments.status, "enrolled"));
    return rows.map(({ labSessionId, id, firstName, lastName, username }) => ({
      labSessionId,
      id,
      name: [firstName, lastName].filter(Boolean).join(" ") || username,
    }));
  }

  // Takes only the instructors that changed, so anyone who signed up in the meantime is kept
  async updateLabSession(
    id: string,
    sessionUpdate: Partial<LabSession>,
    addInstructorIds: string[],
    removeInstructorIds: string[],
  ): Promise<LabSession | undefined> {
    return await db.transaction(async (tx) => {
      const [session] = await tx.update(labSessions)
        .set({ ...sessionUpdate, updatedAt: new Date() })
        .where(eq(labSessions.id, id))
        .returning();
      if (!session) return undefined;
      if (removeInstructorIds.length > 0) {
        await tx.delete(labSessionEnrollments).where(and(
          eq(labSessionEnrollments.labSessionId, id),
          inArray(labSessionEnrollments.instructorId, removeInstructorIds),
        ));
      }
      if (addInstructorIds.length > 0) {
        await tx.insert(labSessionEnrollments)
          .values(addInstructorIds.map(instructorId => ({ labSessionId: id, instructorId })))
          .onConflictDoNothing();
      }
      return session;
    });
  }

  async deleteLabSession(id: string): Promise<boolean> {
    return await db.transaction(async (tx) => {
      await tx.delete(labSessionEnrollments).where(eq(labSessionEnrollments.labSessionId, id));
      const result = await tx.delete(labSessions).where(eq(labSessions.id, id));
      return result.rowCount ? result.rowCount > 0 : false;
    });
  }

  // Rotation methods
  async getAllRotations(): Promise<Rotation[]> {
    return await db.select().from(rotations);
  }

  async getRotation(id: string): Promise<Rotation | undefined> {
    const [rotation] = await db.select().from(rotations).where(eq(rotations.id, id));
    return rotation || undefined;
  }

  async createRotation(insertRotation: InsertRotation): Promise<Rotation> {
    const [rotation] = await db.insert(rotations).values(insertRotation).returning();
    return rotation;
  }

  async updateRotation(id: string, rotationUpdate: Partial<Rotation>): Promise<Rotation | undefined> {
    const [rotation] = await db.update(rotations).set(rotationUpdate).where(eq(rotations.id, id)).returning();
    return rotation || undefined;
  }

  async deleteRotation(id: string): Promise<boolean> {
    const result = await db.delete(rotations).where(eq(rotations.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Scheduled shift methods
  async getAllScheduledShifts(): Promise<ScheduledShift[]> {
    return await db.select().from(scheduledShifts);
  }

  async getScheduledShift(id: string): Promise<ScheduledShift | undefined> {
    const [scheduledShift] = await db.select().from(scheduledShifts).where(eq(scheduledShifts.id, id));
    return scheduledShift || undefined;
  }

  async getScheduledShiftsByStudent(studentId: string): Promise<ScheduledShift[]> {
    return await db.select().from(scheduledShifts).where(eq(scheduledShifts.studentId, studentId));
  }

  async getScheduledShiftsByShift(shiftId: string): Promise<ScheduledShift[]> {
    return await db.select().from(scheduledShifts).where(eq(scheduledShifts.shiftId, shiftId));
  }

  // Students signed up for each shift, in the order they signed up
  async getShiftSignups(): Promise<ShiftSignup[]> {
    const rows = await db
      .select({
        scheduledShiftId: scheduledShifts.id,
        shiftId: scheduledShifts.shiftId,
        studentId: users.id,
        status: scheduledShifts.status,
        unit: scheduledShifts.assignedUnit,
        startTime: scheduledShifts.assignedStartTime,
        endTime: scheduledShifts.assignedEndTime,
        preceptorName: scheduledShifts.assignedPreceptorName,
        firstName: users.firstName,
        lastName: users.lastName,
        name: users.name,
        username: users.username,
      })
      .from(scheduledShifts)
      .innerJoin(users, eq(scheduledShifts.studentId, users.id))
      .orderBy(scheduledShifts.scheduledAt);
    return rows
      .filter(row => row.status !== "cancelled")
      .map(({ status, firstName, lastName, name, username, ...signup }) => ({
        ...signup,
        needsApproval: status === "pending",
        name: [firstName, lastName].filter(Boolean).join(" ") || name || username,
      }));
  }

  async signUpForShift(shiftId: string, studentId: string): Promise<{ signup: ScheduledShift } | { problem: string }> {
    const cohortId = (await this.getCurrentEnrollment(studentId))?.cohortId;
    const windows = await db.select().from(signupWindows).orderBy(signupWindows.windowEnd);
    return await db.transaction(async (tx) => {
      // Locked while checking, so two students can't both take the last slot and one can't slip past their limit
      await tx.select({ id: users.id }).from(users).where(eq(users.id, studentId)).for("update");
      const [shift] = await tx.select().from(shifts).where(eq(shifts.id, shiftId)).for("update");
      const signups = (await tx.select().from(scheduledShifts).where(eq(scheduledShifts.shiftId, shiftId)))
        .filter(signup => signup.status !== "cancelled");
      if (signups.some(signup => signup.studentId === studentId)) return { problem: "Student already signed up for this shift" };
      const slots = (shift.shiftType === "lab" ? shift.maxStudents : shift.studentSlots) ?? 1;
      if (signups.length >= slots) return { problem: "This shift is full" };

      const found = findSignupWindow(windows, cohortId, shift.date);
      if ("problem" in found) return found;
      const [signup] = await tx.insert(scheduledShifts).values({
        shiftId,
        studentId,
        signupWindowId: found.window?.id,
        status: found.window?.requireApproval ? "pending" : "scheduled",
      }).returning();
      return { signup };
    });
  }

  async approveSignup(scheduledShiftId: string): Promise<boolean> {
    const approved = await db.update(scheduledShifts)
      .set({ status: "scheduled", updatedAt: new Date() })
      .where(and(eq(scheduledShifts.id, scheduledShiftId), eq(scheduledShifts.status, "pending")))
      .returning({ id: scheduledShifts.id });
    return approved.length > 0;
  }

  async declineSignup(scheduledShiftId: string): Promise<boolean> {
    return await db.transaction(async (tx) => {
      const [signup] = await tx.delete(scheduledShifts)
        .where(and(eq(scheduledShifts.id, scheduledShiftId), eq(scheduledShifts.status, "pending")))
        .returning();
      if (signup) await this.removePcrTracking(tx, signup);
      return !!signup;
    });
  }

  // Returns why the student can't drop the shift, or null once they are off it
  async dropShift(shiftId: string, studentId: string): Promise<string | null> {
    return await db.transaction(async (tx) => {
      const [signup] = await tx.select().from(scheduledShifts)
        .where(and(eq(scheduledShifts.shiftId, shiftId), eq(scheduledShifts.studentId, studentId)))
        .for("update");
      if (!signup) return "You aren't signed up for this shift";
      const [shift] = await tx.select().from(shifts).where(eq(shifts.id, shiftId));
      const [window] = signup.signupWindowId
        ? await tx.select().from(signupWindows).where(eq(signupWindows.id, signup.signupWindowId))
        : [];
      const problem = dropProblem(shift, signup, window);
      if (problem) return problem;
      await tx.delete(scheduledShifts).where(eq(scheduledShifts.id, signup.id));
      await this.removePcrTracking(tx, signup);
      return null;
    });
  }

  private async removePcrTracking(tx: Pick<typeof db, "delete">, signup: ScheduledShift) {
    await tx.delete(pcrCompletions)
      .where(and(eq(pcrCompletions.shiftId, signup.shiftId), eq(pcrCompletions.studentId, signup.studentId)));
  }

  // Signup windows
  async getSignupWindows(): Promise<(SignupWindow & { signupCount: number })[]> {
    const [windows, signups] = await Promise.all([
      db.select().from(signupWindows).orderBy(desc(signupWindows.windowStart)),
      db.select({ windowId: scheduledShifts.signupWindowId }).from(scheduledShifts).where(notInArray(scheduledShifts.status, ["cancelled"])),
    ]);
    return windows.map(window => ({ ...window, signupCount: signups.filter(s => s.windowId === window.id).length }));
  }

  async createSignupWindow(insertWindow: InsertSignupWindow): Promise<SignupWindow> {
    const [window] = await db.insert(signupWindows).values(insertWindow).returning();
    return window;
  }

  async updateSignupWindow(id: string, changes: InsertSignupWindow): Promise<SignupWindow | undefined> {
    const [window] = await db.update(signupWindows).set({ ...changes, updatedAt: new Date() }).where(eq(signupWindows.id, id)).returning();
    return window;
  }

  async deleteSignupWindow(id: string): Promise<boolean> {
    return (await db.delete(signupWindows).where(eq(signupWindows.id, id)).returning({ id: signupWindows.id })).length > 0;
  }

  // Saves every student's unit, times and preceptor together. Returns false if any of them is not on this shift.
  async assignShiftStudents(shiftId: string, requested: ShiftAssignment[]): Promise<boolean> {
    const shift = await this.getShift(shiftId);
    if (!shift) return false;
    const assignments = siteAssignsUnits(shift.shiftType)
      ? requested
      : requested.map(assignment => ({ ...assignment, unit: null, startTime: null, endTime: null }));
    const signups = await this.getScheduledShiftsByShift(shiftId);
    if (assignments.some(a => !signups.some(signup => signup.id === a.scheduledShiftId))) return false;

    // Each student's PCR deadline follows their own end time
    const deadlines = await Promise.all(assignments.map(a => this.calculatePcrDeadline(shiftId, a)));
    await db.transaction(async (tx) => {
      for (const [i, assignment] of Array.from(assignments.entries())) {
        const [signup] = await tx.update(scheduledShifts)
          .set({
            assignedUnit: assignment.unit,
            assignedStartTime: assignment.startTime,
            assignedEndTime: assignment.endTime,
            assignedPreceptorName: assignment.preceptorName,
            updatedAt: new Date(),
          })
          .where(eq(scheduledShifts.id, assignment.scheduledShiftId))
          .returning();
        await tx.update(pcrCompletions)
          .set({ deadline: deadlines[i], updatedAt: new Date() })
          .where(and(
            eq(pcrCompletions.shiftId, shiftId),
            eq(pcrCompletions.studentId, signup.studentId),
            eq(pcrCompletions.status, "pending"),
          ));
      }
    });
    return true;
  }

  async createScheduledShift(insertScheduledShift: InsertScheduledShift): Promise<ScheduledShift> {
    const [scheduledShift] = await db.insert(scheduledShifts).values(insertScheduledShift).returning();
    return scheduledShift;
  }

  async updateScheduledShift(id: string, scheduledShiftUpdate: Partial<ScheduledShift>): Promise<ScheduledShift | undefined> {
    const [scheduledShift] = await db.update(scheduledShifts).set(scheduledShiftUpdate).where(eq(scheduledShifts.id, id)).returning();
    return scheduledShift || undefined;
  }

  // Student Lab Completions
  async getAllStudentLabCompletions(): Promise<StudentLabCompletion[]> {
    return await db.select().from(studentLabCompletions);
  }

  async getStudentLabCompletionsByStudent(studentId: string): Promise<StudentLabCompletion[]> {
    return await db.select().from(studentLabCompletions).where(eq(studentLabCompletions.studentId, studentId));
  }

  async getStudentLabCompletionsByCohort(cohortId: string): Promise<StudentLabCompletion[]> {
    return await db.select().from(studentLabCompletions).where(eq(studentLabCompletions.cohortId, cohortId));
  }

  async createStudentLabCompletion(insertCompletion: InsertStudentLabCompletion): Promise<StudentLabCompletion> {
    const [completion] = await db.insert(studentLabCompletions).values(insertCompletion).returning();
    return completion;
  }

  async updateStudentLabCompletion(id: string, updateCompletion: Partial<StudentLabCompletion>): Promise<StudentLabCompletion | undefined> {
    const [completion] = await db.update(studentLabCompletions).set(updateCompletion).where(eq(studentLabCompletions.id, id)).returning();
    return completion || undefined;
  }

  async getLabEvaluations(labSessionId: string): Promise<StudentLabCompletion[]> {
    return await db.select().from(studentLabCompletions)
      .where(eq(studentLabCompletions.labSessionId, labSessionId))
      .orderBy(desc(studentLabCompletions.completedAt));
  }

  // Newest first. A student's own entries count once this instructor has approved or declined them.
  async getRecentLabEvaluations(instructorId: string, limit: number): Promise<RecentLabEvaluation[]> {
    const rows = await db.select({
      id: studentLabCompletions.id,
      firstName: users.firstName,
      lastName: users.lastName,
      fullName: users.name,
      name: studentLabCompletions.subcategory,
      type: studentLabCompletions.completionType,
      result: studentLabCompletions.competencyLevel,
      reviewStatus: studentLabCompletions.reviewStatus,
      cohortName: cohorts.name,
      labDate: labSessions.date,
      labSessionId: studentLabCompletions.labSessionId,
    })
      .from(studentLabCompletions)
      .innerJoin(users, eq(users.id, studentLabCompletions.studentId))
      .innerJoin(cohorts, eq(cohorts.id, studentLabCompletions.cohortId))
      .leftJoin(labSessions, eq(labSessions.id, studentLabCompletions.labSessionId))
      .where(and(eq(studentLabCompletions.instructorId, instructorId), ne(studentLabCompletions.reviewStatus, "pending")))
      .orderBy(desc(studentLabCompletions.updatedAt))
      .limit(limit);
    return rows.map(({ firstName, lastName, fullName, labDate, ...row }) => ({
      ...row,
      studentName: [firstName, lastName].filter(Boolean).join(" ") || fullName,
      labDate: labDate ? labDate.toISOString().slice(0, 10) : null,
    })) as RecentLabEvaluation[];
  }

  async getLabEvaluationsByStudent(studentId: string): Promise<StudentLabCompletion[]> {
    return await db.select().from(studentLabCompletions)
      .where(eq(studentLabCompletions.studentId, studentId))
      .orderBy(desc(studentLabCompletions.completedAt));
  }

  // Credits are the progress this evaluation earns, for the student and for group members in a simulation
  async createLabEvaluation(evaluation: InsertStudentLabCompletion, credits: LabCredit[]): Promise<StudentLabCompletion> {
    const created = await db.transaction(async (tx) => {
      const [row] = await tx.insert(studentLabCompletions).values(evaluation).returning();
      await this.addLabCredits(tx, row, credits);
      return row;
    });
    await this.refreshLabProgress(credits, created.cohortId);
    return created;
  }

  private async addLabCredits(tx: Pick<typeof db, "insert">, evaluation: StudentLabCompletion, credits: LabCredit[]) {
    if (credits.length === 0) return;
    await tx.insert(studentCompletions).values(credits.map(credit => ({
      studentId: credit.studentId,
      cohortId: evaluation.cohortId,
      requirementType: credit.type === "simulation" ? "simulation" : "lab",
      category: credit.type === "simulation" ? "labSimulations" : "labIsolatedSkills",
      subcategory: credit.progressKey,
      quantity: 1,
      labSessionId: evaluation.labSessionId,
      labEvaluationId: evaluation.id,
      instructorId: evaluation.instructorId,
    })));
  }

  private async refreshLabProgress(credits: { studentId: string }[], cohortId: string) {
    for (const studentId of Array.from(new Set(credits.map(credit => credit.studentId)))) {
      await this.updateStudentProgressSummary(studentId, cohortId);
    }
  }

  // Approves what a student entered, giving the credits it earned, or declines it when credits is null.
  // Only a pending entry can be reviewed, so two instructors can't both credit it.
  /** Approves (with credits) or declines a student's entry, saving any changes the instructor made while reviewing it */
  async reviewLabEvaluation(id: string, instructorId: string, credits: LabCredit[] | null, changes: Partial<InsertStudentLabCompletion> = {}): Promise<StudentLabCompletion | undefined> {
    const reviewed = await db.transaction(async (tx) => {
      const [row] = await tx.update(studentLabCompletions)
        .set({ ...changes, reviewStatus: credits ? "approved" : "declined", instructorId, updatedAt: new Date() })
        .where(and(eq(studentLabCompletions.id, id), eq(studentLabCompletions.reviewStatus, "pending")))
        .returning();
      if (row && credits) await this.addLabCredits(tx, row, credits);
      return row;
    });
    if (reviewed && credits) await this.refreshLabProgress(credits, reviewed.cohortId);
    return reviewed;
  }

  async deleteLabEvaluation(evaluation: StudentLabCompletion): Promise<void> {
    const credits = await db.transaction(async (tx) => {
      const removed = await tx.delete(studentCompletions)
        .where(eq(studentCompletions.labEvaluationId, evaluation.id))
        .returning({ studentId: studentCompletions.studentId });
      await tx.delete(studentLabCompletions).where(eq(studentLabCompletions.id, evaluation.id));
      return removed;
    });
    await this.refreshLabProgress(credits, evaluation.cohortId);
  }

  async deleteStudentLabCompletion(id: string): Promise<boolean> {
    const result = await db.delete(studentLabCompletions).where(eq(studentLabCompletions.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Skill Steps
  async getSkillSteps(skillName: string, certificationLevel: string, category: string): Promise<SkillSteps[]> {
    return await db.select().from(skillSteps).where(
      and(
        eq(skillSteps.skillName, skillName),
        eq(skillSteps.certificationLevel, certificationLevel),
        eq(skillSteps.category, category)
      )
    );
  }

  async createSkillSteps(steps: InsertSkillSteps[]): Promise<SkillSteps[]> {
    const result = await db.insert(skillSteps).values(steps).returning();
    return result;
  }

  async bulkCreateSkillSteps(skillName: string, certificationLevel: string, category: string, stepDescriptions: string[]): Promise<SkillSteps[]> {
    const stepsToInsert: InsertSkillSteps[] = stepDescriptions.map((stepDescription, index) => ({
      skillName,
      certificationLevel,
      category,
      stepNumber: index + 1,
      stepDescription,
      isRequired: "true"
    }));
    
    return await this.createSkillSteps(stepsToInsert);
  }

  // Instructors
  async getAllInstructors(): Promise<Instructor[]> {
    return await db.select().from(instructors);
  }

  async getInstructor(id: string): Promise<Instructor | undefined> {
    const [instructor] = await db.select().from(instructors).where(eq(instructors.id, id));
    return instructor || undefined;
  }

  async createInstructor(insertInstructor: InsertInstructor): Promise<Instructor> {
    const [instructor] = await db.insert(instructors).values(insertInstructor).returning();
    return instructor;
  }

  async updateInstructor(id: string, instructorUpdate: InsertInstructor): Promise<Instructor | undefined> {
    const [instructor] = await db.update(instructors).set({
      ...instructorUpdate,
      updatedAt: new Date()
    }).where(eq(instructors.id, id)).returning();
    return instructor || undefined;
  }

  // An instructor signs in with the users row that has their username, so both are kept in step
  /** Faculty and adjuncts, each with the kind their login makes them */
  async getStaff(): Promise<StaffMember[]> {
    const rows = await db.select({ instructor: instructors, userId: users.id, role: users.role, loginEnabled: users.loginEnabled })
      .from(instructors)
      .leftJoin(users, and(eq(users.username, instructors.username), inArray(users.role, STAFF_ROLES)))
      .orderBy(asc(instructors.lastName), asc(instructors.firstName));
    return rows.map(({ instructor: { password, ...instructor }, userId, role, loginEnabled }) => ({
      ...instructor,
      kind: kindOfRole(role),
      userId: userId ?? null,
      canSignIn: !!userId && loginEnabled !== false && instructor.hasLoginAccess === "true",
    }));
  }

  /** A new faculty member or adjunct, with a login that signs in with their email */
  async createStaffMember(details: Omit<InsertInstructor, "username" | "password" | "hasLoginAccess">, kind: StaffKind, passwordHash: string): Promise<{ instructor: Instructor } | { problem: string }> {
    const email = details.email.trim().toLowerCase();
    return await db.transaction(async (tx) => {
      const [taken] = await tx.select({ id: users.id }).from(users)
        .where(sql`lower(${users.username}) = ${email} or lower(${users.email}) = ${email}`);
      const [listed] = await tx.select({ id: instructors.id }).from(instructors).where(sql`lower(${instructors.email}) = ${email}`);
      if (taken || listed) return { problem: "Someone already signs in with that email" };
      await tx.insert(users).values({
        username: email,
        password: passwordHash,
        email,
        role: roleOfKind(kind),
        name: `${details.firstName.trim()} ${details.lastName.trim()}`,
        firstName: details.firstName.trim(),
        lastName: details.lastName.trim(),
      });
      const [instructor] = await tx.insert(instructors).values({
        ...details, email, username: email, hasLoginAccess: "true",
      }).returning();
      return { instructor };
    });
  }

  async updateInstructorLogin(id: string, login: { username?: string; passwordHash?: string; hasLoginAccess?: string; kind?: StaffKind }): Promise<{ instructor: Instructor } | { problem: string } | undefined> {
    return await db.transaction(async (tx) => {
      const [existing] = await tx.select().from(instructors).where(eq(instructors.id, id)).for("update");
      if (!existing) return undefined;
      const username = login.username || existing.username;
      const hasLoginAccess = login.hasLoginAccess ?? existing.hasLoginAccess;
      const [account] = existing.username
        ? await tx.select().from(users).where(and(eq(users.username, existing.username), inArray(users.role, STAFF_ROLES)))
        : [];

      if (username && username !== account?.username) {
        const [taken] = await tx.select({ id: users.id }).from(users).where(eq(users.username, username));
        if (taken) return { problem: "That username is already taken" };
      }
      if (account) {
        await tx.update(users).set({
          username: username!,
          loginEnabled: hasLoginAccess === "true",
          ...(login.kind && { role: roleOfKind(login.kind) }),
          ...(login.passwordHash && { password: login.passwordHash }),
          updatedAt: new Date(),
        }).where(eq(users.id, account.id));
        await tx.delete(loginSessions).where(eq(loginSessions.userId, account.id));
      } else if (hasLoginAccess === "true") {
        if (!username || !login.passwordHash) return { problem: "Choose a username and password for this instructor" };
        await tx.insert(users).values({
          username,
          password: login.passwordHash,
          email: existing.email,
          role: roleOfKind(login.kind ?? "adjunct"),
          name: `${existing.firstName} ${existing.lastName}`,
          firstName: existing.firstName,
          lastName: existing.lastName,
        });
      }

      const [instructor] = await tx.update(instructors).set({ username, hasLoginAccess, updatedAt: new Date() })
        .where(eq(instructors.id, id)).returning();
      return { instructor };
    });
  }

  // Their login stays, since past evaluations refer to it, but it can no longer be used
  async deleteInstructor(id: string): Promise<boolean> {
    return await db.transaction(async (tx) => {
      const [removed] = await tx.delete(instructors).where(eq(instructors.id, id)).returning();
      if (!removed) return false;
      if (removed.username) {
        const accounts = await tx.update(users).set({ loginEnabled: false, updatedAt: new Date() })
          .where(and(eq(users.username, removed.username), inArray(users.role, STAFF_ROLES))).returning({ id: users.id });
        for (const account of accounts) await tx.delete(loginSessions).where(eq(loginSessions.userId, account.id));
      }
      return true;
    });
  }

  // Patient Care Reports
  async getAllPatientCareReports(): Promise<PatientCareReport[]> {
    return await db.select().from(patientCareReports);
  }

  async getPatientCareReport(id: string): Promise<PatientCareReport | undefined> {
    const [report] = await db.select().from(patientCareReports).where(eq(patientCareReports.id, id));
    return report || undefined;
  }

  /** Saves the admin's narrative feedback. Blank notes remove it. Changed feedback counts as new to the student again. */
  async reviewPatientCareReport(id: string, reviewerId: string, notes: string): Promise<PatientCareReport | undefined> {
    const text = notes.trim();
    const [row] = await db.update(patientCareReports).set(text
      ? { reviewNotes: text, reviewedBy: reviewerId, reviewedAt: new Date(), reviewSeenAt: null }
      : { reviewNotes: null, reviewedBy: null, reviewedAt: null, reviewSeenAt: null })
      .where(eq(patientCareReports.id, id)).returning();
    return row;
  }

  async markPatientCareReviewSeen(id: string): Promise<void> {
    await db.update(patientCareReports).set({ reviewSeenAt: new Date() })
      .where(and(eq(patientCareReports.id, id), isNull(patientCareReports.reviewSeenAt)));
  }

  /** A student's PCRs that have narrative feedback, newest first, with the shift they came from */
  async getPatientCareFeedback(studentId: string): Promise<PatientCareFeedback[]> {
    const rows = await db.select({ pcr: patientCareReports, shift: shifts, reviewer: users })
      .from(patientCareReports)
      .innerJoin(shifts, eq(shifts.id, patientCareReports.shiftId))
      .leftJoin(users, eq(users.id, patientCareReports.reviewedBy))
      .where(and(eq(patientCareReports.studentId, studentId), sql`${patientCareReports.reviewNotes} is not null`))
      .orderBy(desc(patientCareReports.reviewedAt));
    return rows.map(({ pcr, shift, reviewer }) => ({
      ...pcr,
      shiftTitle: shift.title,
      shiftDate: shift.date,
      shiftType: shift.shiftType,
      reviewerName: reviewer ? [reviewer.firstName, reviewer.lastName].filter(Boolean).join(" ") || null : null,
    }));
  }

  async getPatientCareReportsByStudent(studentId: string): Promise<PatientCareReport[]> {
    return await db.select().from(patientCareReports).where(eq(patientCareReports.studentId, studentId));
  }

  async getPatientCareReportsByShift(shiftId: string): Promise<PatientCareReport[]> {
    return await db.select().from(patientCareReports).where(eq(patientCareReports.shiftId, shiftId));
  }

  async getPatientCareReportsByShiftAndStudent(shiftId: string, studentId: string): Promise<PatientCareReport[]> {
    const [shift] = await db.select({ startTime: shifts.startTime }).from(shifts).where(eq(shifts.id, shiftId));
    const reports = await db.select().from(patientCareReports).where(and(
      eq(patientCareReports.shiftId, shiftId),
      eq(patientCareReports.studentId, studentId)
    )).orderBy(patientCareReports.createdAt);
    return sortByCallTime(reports, shift?.startTime);
  }

  async createPatientCareReport(insertReport: InsertPatientCareReport): Promise<PatientCareReport> {
    const cohortId = await this.creditedCohort(insertReport);
    const report = await db.transaction(async (tx) => {
      const [row] = await tx.insert(patientCareReports).values({ ...insertReport, cohortId, submittedAt: new Date() }).returning();
      await this.replaceShiftCredits(tx, { patientCareReportId: row.id }, row, pcrCredits(row));
      return row;
    });
    await this.refreshProgress(report);
    return report;
  }

  async updatePatientCareReport(id: string, reportUpdate: Partial<InsertPatientCareReport>): Promise<PatientCareReport | undefined> {
    const existing = await this.getPatientCareReport(id);
    if (!existing) return undefined;
    const cohortId = await this.creditedCohort(existing);
    const now = new Date();
    const report = await db.transaction(async (tx) => {
      const [row] = await tx.update(patientCareReports).set({ ...reportUpdate, cohortId, submittedAt: now, updatedAt: now })
        .where(eq(patientCareReports.id, id)).returning();
      await this.replaceShiftCredits(tx, { patientCareReportId: id }, row, pcrCredits(row));
      return row;
    });
    await this.refreshProgress(report);
    return report;
  }

  // Once a report has earned credit in a cohort it stays there, even if the student later changes cohorts
  private async creditedCohort(report: { studentId: string; cohortId?: string | null }): Promise<string | null> {
    return report.cohortId ?? (await this.getCurrentEnrollment(report.studentId))?.cohortId ?? null;
  }

  // Swaps whatever this PCR or isolated skill earned before for what it earns now
  private async replaceShiftCredits(
    tx: Pick<typeof db, "delete" | "insert">,
    source: { patientCareReportId: string } | { isolatedSkillsReportId: string },
    report: { studentId: string; cohortId: string | null; shiftId: string; submittedAt: Date | null; createdAt: Date },
    credits: ShiftCredit[],
  ): Promise<void> {
    await tx.delete(studentCompletions).where("patientCareReportId" in source
      ? eq(studentCompletions.patientCareReportId, source.patientCareReportId)
      : eq(studentCompletions.isolatedSkillsReportId, source.isolatedSkillsReportId));
    const { studentId, cohortId, shiftId } = report;
    if (!cohortId || credits.length === 0) return;
    await tx.insert(studentCompletions).values(credits.map(credit => ({
      ...credit,
      ...source,
      studentId,
      cohortId,
      shiftId,
      requirementType: "clinical",
      quantity: 1,
      completedAt: report.submittedAt ?? report.createdAt,
    })));
  }

  private async refreshProgress({ studentId, cohortId }: { studentId: string; cohortId: string | null }): Promise<void> {
    if (cohortId) await this.updateStudentProgressSummary(studentId, cohortId);
  }

  /** Recalculates what every saved PCR and isolated skill earned. For scripts/credit-shift-documentation.ts */
  async recreditShiftDocumentation(): Promise<void> {
    const pcrs = await db.select().from(patientCareReports);
    const skills = await db.select().from(isolatedSkillsReports);
    const cohortOf = new Map<string, string | null>();
    for (const report of [...pcrs, ...skills]) cohortOf.set(report.id, await this.creditedCohort(report));

    await db.transaction(async (tx) => {
      for (const report of [...pcrs, ...skills]) {
        // Credits from before they were linked to what earned them
        await tx.delete(studentCompletions).where(and(
          eq(studentCompletions.studentId, report.studentId),
          eq(studentCompletions.shiftId, report.shiftId),
          inArray(studentCompletions.category, ["skills", "patient_assessment_pathology", "patient_assessment_age", "labIsolatedSkills"]),
          isNull(studentCompletions.patientCareReportId),
          isNull(studentCompletions.isolatedSkillsReportId),
          isNull(studentCompletions.labEvaluationId),
        ));
      }
      for (const pcr of pcrs) {
        const cohortId = cohortOf.get(pcr.id)!;
        await tx.update(patientCareReports).set({ cohortId }).where(eq(patientCareReports.id, pcr.id));
        await this.replaceShiftCredits(tx, { patientCareReportId: pcr.id }, { ...pcr, cohortId }, pcrCredits(pcr));
      }
      for (const skill of skills) {
        const cohortId = cohortOf.get(skill.id)!;
        await tx.update(isolatedSkillsReports).set({ cohortId }).where(eq(isolatedSkillsReports.id, skill.id));
        await this.replaceShiftCredits(tx, { isolatedSkillsReportId: skill.id }, { ...skill, cohortId }, isolatedSkillCredits(skill));
      }
    });
    for (const report of [...pcrs, ...skills]) {
      await this.refreshProgress({ studentId: report.studentId, cohortId: cohortOf.get(report.id)! });
    }
  }

  // Isolated Skills Reports
  async getAllIsolatedSkillsReports(): Promise<IsolatedSkillsReport[]> {
    return await db.select().from(isolatedSkillsReports);
  }

  async getIsolatedSkillsReportsByStudent(studentId: string): Promise<IsolatedSkillsReport[]> {
    return await db.select().from(isolatedSkillsReports).where(eq(isolatedSkillsReports.studentId, studentId));
  }

  async getIsolatedSkillsReportsByShift(shiftId: string): Promise<IsolatedSkillsReport[]> {
    return await db.select().from(isolatedSkillsReports).where(eq(isolatedSkillsReports.shiftId, shiftId));
  }

  async getIsolatedSkillsReportsByShiftAndStudent(shiftId: string, studentId: string): Promise<IsolatedSkillsReport[]> {
    return await db.select().from(isolatedSkillsReports).where(and(
      eq(isolatedSkillsReports.shiftId, shiftId),
      eq(isolatedSkillsReports.studentId, studentId)
    ));
  }

  async getIsolatedSkillsReportById(id: string): Promise<IsolatedSkillsReport | null> {
    const [report] = await db.select().from(isolatedSkillsReports).where(eq(isolatedSkillsReports.id, id));
    return report || null;
  }

  async createIsolatedSkillsReport(insertReport: InsertIsolatedSkillsReport): Promise<IsolatedSkillsReport> {
    const cohortId = await this.creditedCohort(insertReport);
    const report = await db.transaction(async (tx) => {
      const [row] = await tx.insert(isolatedSkillsReports).values({ ...insertReport, cohortId, submittedAt: new Date() }).returning();
      await this.replaceShiftCredits(tx, { isolatedSkillsReportId: row.id }, row, isolatedSkillCredits(row));
      return row;
    });
    await this.refreshProgress(report);
    return report;
  }

  async updateIsolatedSkillsReport(id: string, reportUpdate: Partial<InsertIsolatedSkillsReport>): Promise<IsolatedSkillsReport | undefined> {
    const existing = await this.getIsolatedSkillsReportById(id);
    if (!existing) return undefined;
    const cohortId = await this.creditedCohort(existing);
    const report = await db.transaction(async (tx) => {
      const [row] = await tx.update(isolatedSkillsReports).set({ ...reportUpdate, cohortId, updatedAt: new Date() })
        .where(eq(isolatedSkillsReports.id, id)).returning();
      await this.replaceShiftCredits(tx, { isolatedSkillsReportId: id }, row, isolatedSkillCredits(row));
      return row;
    });
    await this.refreshProgress(report);
    return report;
  }

  // Preceptor Evaluations
  async getPreceptorEvaluationsByStudent(studentId: string): Promise<PreceptorEvaluation[]> {
    return await db.select().from(preceptorEvaluations).where(eq(preceptorEvaluations.studentId, studentId));
  }

  async getPreceptorEvaluationsToReview() {
    const rows = await db
      .select({ evaluation: preceptorEvaluations, studentName: users.name, site: shifts.location, shiftDate: shifts.date, shiftTitle: shifts.title })
      .from(preceptorEvaluations)
      .innerJoin(users, eq(users.id, preceptorEvaluations.studentId))
      .innerJoin(shifts, eq(shifts.id, preceptorEvaluations.shiftId))
      .where(isNull(preceptorEvaluations.reviewedAt))
      .orderBy(preceptorEvaluations.createdAt);
    return rows.map(({ evaluation, ...shift }) => ({ ...evaluation, ...shift }));
  }

  async getUnevaluatedShifts(throughDate: string): Promise<UnevaluatedShift[]> {
    const rows = await db
      .select({ scheduled: scheduledShifts, shift: shifts, studentName: users.name })
      .from(scheduledShifts)
      .innerJoin(shifts, eq(shifts.id, scheduledShifts.shiftId))
      .innerJoin(users, eq(users.id, scheduledShifts.studentId))
      .leftJoin(preceptorEvaluations, and(
        eq(preceptorEvaluations.shiftId, scheduledShifts.shiftId),
        eq(preceptorEvaluations.studentId, scheduledShifts.studentId),
      ))
      .where(and(
        isNull(preceptorEvaluations.id),
        inArray(shifts.shiftType, PATIENT_CARE_SHIFT_TYPES),
        notInArray(scheduledShifts.status, ["pending", "absent", "cancelled"]),
        lte(shifts.date, throughDate),
      ))
      .orderBy(desc(shifts.date));
    return rows.map(({ scheduled, shift, studentName }) => ({
      scheduledShiftId: scheduled.id,
      shiftId: shift.id,
      studentId: scheduled.studentId,
      studentName,
      shiftTitle: shift.title,
      site: shift.location,
      shiftDate: shift.date,
      startTime: scheduled.assignedStartTime ?? shift.startTime,
      endTime: scheduled.assignedEndTime ?? shift.endTime,
      ...this.shiftPreceptor(scheduled, shift),
    }));
  }

  async getShiftsToAudit(): Promise<ShiftToAudit[]> {
    const countFor = (table: typeof patientCareReports | typeof isolatedSkillsReports) => sql<number>`(
      select count(*)::int from ${table}
      where ${table.shiftId} = ${scheduledShifts.shiftId} and ${table.studentId} = ${scheduledShifts.studentId}
    )`;
    const [policy, rows] = await Promise.all([
      this.getPcrSettings(),
      db
        .select({
          scheduled: scheduledShifts, shift: shifts, studentName: users.name,
          pcrCount: countFor(patientCareReports), isolatedSkillCount: countFor(isolatedSkillsReports),
        })
        .from(scheduledShifts)
        .innerJoin(shifts, eq(shifts.id, scheduledShifts.shiftId))
        .innerJoin(users, eq(users.id, scheduledShifts.studentId))
        .where(and(
          eq(scheduledShifts.documentationAudited, false),
          notInArray(scheduledShifts.status, ["pending", "absent", "cancelled"]),
        ))
        .orderBy(desc(shifts.date), users.name),
    ]);
    const now = new Date();
    return rows.flatMap(({ scheduled, shift, studentName, pcrCount, isolatedSkillCount }) => {
      const times = {
        date: shift.date,
        startTime: scheduled.assignedStartTime ?? shift.startTime,
        endTime: scheduled.assignedEndTime ?? shift.endTime,
      };
      if (now < shiftEnd(times)) return [];
      const { state, deadline } = documentationStatus(policy, times, scheduled, now);
      return [{
        scheduledShiftId: scheduled.id,
        shiftId: shift.id,
        studentId: scheduled.studentId,
        studentName,
        shiftTitle: shift.title,
        site: shift.location,
        shiftDate: shift.date,
        pcrCount,
        isolatedSkillCount,
        documentationOpen: state === "open",
        deadline,
      }];
    });
  }

  // Taken together, so one preceptor's name never appears with another's email
  private shiftPreceptor(scheduled: ScheduledShift, shift: Shift) {
    return scheduled.assignedPreceptorName || scheduled.assignedPreceptorEmail
      ? { preceptorName: scheduled.assignedPreceptorName, preceptorEmail: scheduled.assignedPreceptorEmail }
      : { preceptorName: shift.preceptorName, preceptorEmail: shift.preceptorEmail };
  }

  // The same link every time it is asked for, so a QR code and a later email both keep working
  async getPreceptorEvaluationToken(scheduledShiftId: string): Promise<string> {
    await db.insert(preceptorEvaluationLinks)
      .values({ token: randomBytes(24).toString("base64url"), scheduledShiftId })
      .onConflictDoNothing({ target: preceptorEvaluationLinks.scheduledShiftId });
    const [link] = await db.select().from(preceptorEvaluationLinks)
      .where(eq(preceptorEvaluationLinks.scheduledShiftId, scheduledShiftId));
    return link.token;
  }

  async getPreceptorEvaluationRequest(token: string): Promise<EvaluationRequest | undefined> {
    const [row] = await db
      .select({ scheduled: scheduledShifts, shift: shifts, studentName: users.name, level: cohorts.type, evaluationId: preceptorEvaluations.id })
      .from(preceptorEvaluationLinks)
      .innerJoin(scheduledShifts, eq(scheduledShifts.id, preceptorEvaluationLinks.scheduledShiftId))
      .innerJoin(shifts, eq(shifts.id, scheduledShifts.shiftId))
      .innerJoin(users, eq(users.id, scheduledShifts.studentId))
      .leftJoin(cohorts, eq(cohorts.id, scheduledShifts.cohortId))
      .leftJoin(preceptorEvaluations, and(
        eq(preceptorEvaluations.shiftId, scheduledShifts.shiftId),
        eq(preceptorEvaluations.studentId, scheduledShifts.studentId),
      ))
      .where(eq(preceptorEvaluationLinks.token, token));
    if (!row) return undefined;
    return {
      studentName: row.studentName,
      level: row.level,
      shiftTitle: row.shift.title,
      site: row.shift.location,
      shiftDate: row.shift.date,
      ...this.shiftPreceptor(row.scheduled, row.shift),
      submitted: row.evaluationId !== null,
    };
  }

  async submitPreceptorEvaluation(token: string, form: PreceptorEvaluationFormData, submittedVia: SubmittedVia) {
    return await db.transaction(async (tx) => {
      // Locking the link makes two submissions at the same moment take turns, so only one is saved
      const [link] = await tx.select().from(preceptorEvaluationLinks)
        .where(eq(preceptorEvaluationLinks.token, token)).for("update");
      if (!link) return "not-found" as const;
      const [scheduled] = await tx.select().from(scheduledShifts).where(eq(scheduledShifts.id, link.scheduledShiftId));
      const { studentId, shiftId } = scheduled;
      const existing = await tx.select({ id: preceptorEvaluations.id }).from(preceptorEvaluations)
        .where(and(eq(preceptorEvaluations.studentId, studentId), eq(preceptorEvaluations.shiftId, shiftId)));
      if (existing.length > 0) return "already-submitted" as const;

      const now = new Date();
      await tx.insert(preceptorEvaluations).values({
        ...form,
        studentId,
        shiftId,
        submittedVia,
        evaluationDate: now,
        completedAt: now,
        status: "completed",
      });
      return "submitted" as const;
    });
  }

  async setPreceptorEvaluationReviewed(id: string, reviewedBy: string | null): Promise<PreceptorEvaluation | undefined> {
    const now = new Date();
    const [evaluation] = await db.update(preceptorEvaluations)
      .set({ reviewedBy, reviewedAt: reviewedBy ? now : null, updatedAt: now })
      .where(eq(preceptorEvaluations.id, id))
      .returning();
    return evaluation || undefined;
  }

  // Site Evaluations
  async getAllSiteEvaluations(): Promise<SiteEvaluation[]> {
    return await db.select().from(siteEvaluations);
  }

  async getSiteEvaluation(id: string): Promise<SiteEvaluation | undefined> {
    const [evaluation] = await db.select().from(siteEvaluations).where(eq(siteEvaluations.id, id));
    return evaluation || undefined;
  }

  async createSiteEvaluation(insertEvaluation: InsertSiteEvaluation): Promise<SiteEvaluation> {
    const [evaluation] = await db.insert(siteEvaluations).values(insertEvaluation).returning();
    return evaluation;
  }

  // PCR Settings
  async getPcrSettings(): Promise<PcrPolicy> {
    const [settings] = await db.select().from(pcrSettings).limit(1);
    return settings ?? DEFAULT_PCR_POLICY;
  }

  async updatePcrSettings(insertSettings: InsertPcrSettings): Promise<PcrSettings> {
    // Check if settings exist
    const [existing] = await db.select().from(pcrSettings).limit(1);
    
    if (existing) {
      // Update existing settings
      const [settings] = await db.update(pcrSettings).set({
        ...insertSettings,
        updatedAt: new Date()
      }).where(eq(pcrSettings.id, existing.id)).returning();
      return settings;
    } else {
      // Create new settings
      const [settings] = await db.insert(pcrSettings).values(insertSettings).returning();
      return settings;
    }
  }

  // PCR Completion Tracking
  async getPcrCompletionsByShift(shiftId: string): Promise<PcrCompletion[]> {
    return await db.select().from(pcrCompletions).where(eq(pcrCompletions.shiftId, shiftId));
  }

  async getPcrCompletionsByStudent(studentId: string): Promise<PcrCompletion[]> {
    return await db.select().from(pcrCompletions).where(eq(pcrCompletions.studentId, studentId));
  }

  async createPcrCompletion(completion: InsertPcrCompletion): Promise<PcrCompletion> {
    const [newCompletion] = await db.insert(pcrCompletions).values(completion).returning();
    return newCompletion;
  }

  async updatePcrCompletion(id: string, completion: Partial<PcrCompletion>): Promise<PcrCompletion | undefined> {
    const [updatedCompletion] = await db.update(pcrCompletions).set({
      ...completion,
      updatedAt: new Date()
    }).where(eq(pcrCompletions.id, id)).returning();
    return updatedCompletion || undefined;
  }

  async calculatePcrDeadline(shiftId: string, assigned?: AssignedTimes): Promise<Date> {
    const shift = await this.getShift(shiftId);
    if (!shift) {
      throw new Error('Shift not found');
    }
    const times = {
      date: shift.date,
      startTime: assigned?.startTime ?? shift.startTime,
      endTime: assigned?.endTime ?? shift.endTime,
    };
    // The record needs a date even when the program has no limit, so use one a year out
    return documentationDeadline(await this.getPcrSettings(), times)
      ?? new Date(shiftEnd(times).getTime() + 365 * 24 * 60 * 60 * 1000);
  }

  async updateShiftPcrStatus(shiftId: string, status: string): Promise<void> {
    await db.update(shifts).set({
      pcrStatus: status,
      updatedAt: new Date()
    }).where(eq(shifts.id, shiftId));
  }

  async markPcrCompleted(shiftId: string, studentId: string): Promise<void> {
    // Update PCR completion record
    await db.update(pcrCompletions)
      .set({
        status: "completed",
        completedAt: new Date(),
        updatedAt: new Date()
      })
      .where(and(
        eq(pcrCompletions.shiftId, shiftId),
        eq(pcrCompletions.studentId, studentId)
      ));
    
    // Update shift PCR status if all students have completed
    const shiftCompletions = await this.getPcrCompletionsByShift(shiftId);
    const allCompleted = shiftCompletions.every(pcr => pcr.status === "completed");
    
    if (allCompleted) {
      await db.update(shifts)
        .set({
          pcrStatus: "completed",
          updatedAt: new Date()
        })
        .where(eq(shifts.id, shiftId));
    }
  }

  async deletePcrCompletion(id: string): Promise<boolean> {
    const result = await db.delete(pcrCompletions).where(eq(pcrCompletions.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // PCR Requirement Integration
  async getPcrRequirementMappings(): Promise<PcrRequirementMapping[]> {
    return await db.select().from(pcrRequirementMappings);
  }

  async getPcrRequirementCompletionsByStudent(studentId: string): Promise<PcrRequirementCompletion[]> {
    return await db.select().from(pcrRequirementCompletions).where(eq(pcrRequirementCompletions.studentId, studentId));
  }

  async createPcrRequirementCompletions(completions: InsertPcrRequirementCompletion[]): Promise<PcrRequirementCompletion[]> {
    const results = await db.insert(pcrRequirementCompletions).values(completions).returning();
    return results;
  }

  async createPcrRequirementMappings(mappings: InsertPcrRequirementMapping[]): Promise<PcrRequirementMapping[]> {
    const results = await db.insert(pcrRequirementMappings).values(mappings).returning();
    return results;
  }

  async processPcrForRequirements(pcrData: any, studentId: string, shiftId: string): Promise<void> {
    try {
      // Get all PCR requirement mappings
      const mappings = await this.getPcrRequirementMappings();
      
      // Get the PCR completion record for this student and shift
      const pcrCompletions = await this.getPcrCompletionsByShift(shiftId);
      const studentPcrCompletion = pcrCompletions.find(pcr => pcr.studentId === studentId);
      
      if (!studentPcrCompletion) {
        throw new Error(`No PCR completion record found for student ${studentId} and shift ${shiftId}`);
      }
      
      // Prepare completions array
      const completions: InsertPcrRequirementCompletion[] = [];
      
      // Process Pathology Assessment (Patient Assessment by Pathology)
      if (pcrData.pathologyAssessment && Array.isArray(pcrData.pathologyAssessment)) {
        for (const pathology of pcrData.pathologyAssessment) {
          const mapping = mappings.find(m => 
            m.pcrFieldType === 'pathology' && m.pcrFieldValue === pathology
          );
          
          if (mapping) {
            completions.push({
              studentId,
              pcrCompletionId: studentPcrCompletion.id,
              requirementCategory: mapping.requirementCategory,
              requirementSubcategory: mapping.requirementSubcategory || null,
              pcrFieldValue: pathology,
              pointsAwarded: mapping.pointsAwarded
            });
          }
        }
      }
      
      // Process Cardiac Skills Interventions
      if (pcrData.cardiacSkills && Array.isArray(pcrData.cardiacSkills)) {
        for (const skill of pcrData.cardiacSkills) {
          const mapping = mappings.find(m => 
            m.pcrFieldType === 'intervention' && m.pcrFieldValue === skill
          );
          
          if (mapping) {
            completions.push({
              studentId,
              pcrCompletionId: studentPcrCompletion.id,
              requirementCategory: mapping.requirementCategory,
              requirementSubcategory: mapping.requirementSubcategory || null,
              pcrFieldValue: skill,
              pointsAwarded: mapping.pointsAwarded
            });
          }
        }
      }
      
      // Process Airway Skills Interventions
      if (pcrData.airwaySkills && Array.isArray(pcrData.airwaySkills)) {
        for (const skill of pcrData.airwaySkills) {
          const mapping = mappings.find(m => 
            m.pcrFieldType === 'intervention' && m.pcrFieldValue === skill
          );
          
          if (mapping) {
            completions.push({
              studentId,
              pcrCompletionId: studentPcrCompletion.id,
              requirementCategory: mapping.requirementCategory,
              requirementSubcategory: mapping.requirementSubcategory || null,
              pcrFieldValue: skill,
              pointsAwarded: mapping.pointsAwarded
            });
          }
        }
      }
      
      // Process IV/IO/Blood Draw Interventions
      if (pcrData.ivIoBloodDraw && Array.isArray(pcrData.ivIoBloodDraw)) {
        for (const skill of pcrData.ivIoBloodDraw) {
          const mapping = mappings.find(m => 
            m.pcrFieldType === 'intervention' && m.pcrFieldValue === skill
          );
          
          if (mapping) {
            completions.push({
              studentId,
              pcrCompletionId: studentPcrCompletion.id,
              requirementCategory: mapping.requirementCategory,
              requirementSubcategory: mapping.requirementSubcategory || null,
              pcrFieldValue: skill,
              pointsAwarded: mapping.pointsAwarded
            });
          }
        }
      }
      
      // Process Medication Interventions
      if (pcrData.medications && Array.isArray(pcrData.medications)) {
        for (const medication of pcrData.medications) {
          const mapping = mappings.find(m => 
            m.pcrFieldType === 'intervention' && m.pcrFieldValue === medication
          );
          
          if (mapping) {
            completions.push({
              studentId,
              pcrCompletionId: studentPcrCompletion.id,
              requirementCategory: mapping.requirementCategory,
              requirementSubcategory: mapping.requirementSubcategory || null,
              pcrFieldValue: medication,
              pointsAwarded: mapping.pointsAwarded
            });
          }
        }
      }
      
      // Create all requirement completions if we have any
      if (completions.length > 0) {
        await this.createPcrRequirementCompletions(completions);
        console.log(`Created ${completions.length} requirement completions for student ${studentId}`);
      } else {
        console.log(`No requirement completions found for student ${studentId}`);
      }
      
    } catch (error) {
      console.error('Error processing PCR for requirements:', error);
      throw error;
    }
  }

  // Isolated Skills Settings
  async getIsolatedSkillsSettings(): Promise<Pick<IsolatedSkillsSettings, "enabled" | "allowedShiftTypes">> {
    const [settings] = await db.select().from(isolatedSkillsSettings).limit(1);
    // Until an admin saves a policy, only hospital shifts allow isolated skills
    return settings ?? { enabled: true, allowedShiftTypes: ["hospital"] };
  }

  async updateIsolatedSkillsSettings(insertSettings: InsertIsolatedSkillsSettings): Promise<IsolatedSkillsSettings> {
    // Check if settings exist
    const [existing] = await db.select().from(isolatedSkillsSettings).limit(1);
    
    if (existing) {
      // Update existing settings
      const [settings] = await db.update(isolatedSkillsSettings).set({
        ...insertSettings,
        updatedAt: new Date()
      }).where(eq(isolatedSkillsSettings.id, existing.id)).returning();
      return settings;
    } else {
      // Create new settings
      const [settings] = await db.insert(isolatedSkillsSettings).values(insertSettings).returning();
      return settings;
    }
  }

  // Lab Assessment Settings
  async getLabAssessmentSettings(): Promise<LabPolicy> {
    const [settings] = await db.select().from(labAssessmentSettings).limit(1);
    return settings ?? DEFAULT_LAB_POLICY;
  }

  async updateLabAssessmentSettings(insertSettings: InsertLabAssessmentSettings): Promise<LabAssessmentSettings> {
    // Check if settings exist
    const [existing] = await db.select().from(labAssessmentSettings).limit(1);
    
    if (existing) {
      // Update existing settings
      const [settings] = await db.update(labAssessmentSettings).set({
        ...insertSettings,
        updatedAt: new Date()
      }).where(eq(labAssessmentSettings.id, existing.id)).returning();
      return settings;
    } else {
      // Create new settings
      const [settings] = await db.insert(labAssessmentSettings).values(insertSettings).returning();
      return settings;
    }
  }

  // Leadership (ALS) call evaluations: one per call the student leads on a Capstone shift
  /** The link for the student's next call. An unused one is reused, so reopening the code shows the same one. */
  async getLeadershipEvalToken(scheduledShiftId: string): Promise<string> {
    const [unused] = await db.select().from(leadershipEvalLinks)
      .where(and(eq(leadershipEvalLinks.scheduledShiftId, scheduledShiftId), isNull(leadershipEvalLinks.evaluationId)))
      .orderBy(desc(leadershipEvalLinks.createdAt)).limit(1);
    if (unused) return unused.token;
    const token = randomBytes(24).toString("base64url");
    await db.insert(leadershipEvalLinks).values({ token, scheduledShiftId });
    return token;
  }

  async getLeadershipRequest(token: string): Promise<LeadershipRequest | undefined> {
    const [row] = await db
      .select({ link: leadershipEvalLinks, scheduled: scheduledShifts, shift: shifts, studentName: users.name, level: cohorts.type })
      .from(leadershipEvalLinks)
      .innerJoin(scheduledShifts, eq(scheduledShifts.id, leadershipEvalLinks.scheduledShiftId))
      .innerJoin(shifts, eq(shifts.id, scheduledShifts.shiftId))
      .innerJoin(users, eq(users.id, scheduledShifts.studentId))
      .leftJoin(cohorts, eq(cohorts.id, scheduledShifts.cohortId))
      .where(eq(leadershipEvalLinks.token, token));
    if (!row) return undefined;
    return {
      studentName: row.studentName,
      level: row.level,
      shiftTitle: row.shift.title,
      site: row.shift.location,
      shiftDate: row.shift.date,
      ...this.shiftPreceptor(row.scheduled, row.shift),
      submitted: row.link.evaluationId !== null,
    };
  }

  async submitLeadershipEvaluation(token: string, form: LeadershipEvaluationFormData, submittedVia: SubmittedVia) {
    return await db.transaction(async (tx) => {
      // Locking the link makes two submissions at the same moment take turns, so only one is saved
      const [link] = await tx.select().from(leadershipEvalLinks).where(eq(leadershipEvalLinks.token, token)).for("update");
      if (!link) return "not-found" as const;
      if (link.evaluationId) return "already-submitted" as const;
      const [scheduled] = await tx.select().from(scheduledShifts).where(eq(scheduledShifts.id, link.scheduledShiftId));
      const [shift] = await tx.select().from(shifts).where(eq(shifts.id, scheduled.shiftId));
      const [evaluation] = await tx.insert(leadershipCallEvaluations).values({
        studentId: scheduled.studentId,
        shiftId: scheduled.shiftId,
        scheduledShiftId: scheduled.id,
        shiftDate: new Date(`${shift.date}T12:00:00`),
        preceptorName: form.preceptorName,
        preceptorEmail: form.preceptorEmail || null,
        callType: form.callType,
        patientTypes: form.patientTypes,
        sceneManagement: form.sceneManagement,
        patientAssessment: form.patientAssessment,
        medicalCareDirection: form.medicalCareDirection,
        transportDirection: form.transportDirection,
        minimalAssistance: form.minimalAssistance,
        overallSuccess: passedLeadership(form),
        comments: form.comments || null,
        preceptorSignature: form.preceptorSignature,
        submittedVia,
      }).returning();
      await tx.update(leadershipEvalLinks).set({ evaluationId: evaluation.id }).where(eq(leadershipEvalLinks.token, token));
      return "submitted" as const;
    });
  }

  async getLeadershipEvaluations(scheduledShiftId: string): Promise<LeadershipEvaluationSummary[]> {
    const rows = await db.select().from(leadershipCallEvaluations)
      .where(eq(leadershipCallEvaluations.scheduledShiftId, scheduledShiftId))
      .orderBy(asc(leadershipCallEvaluations.completedAt));
    return rows.map(row => ({
      id: row.id,
      callType: row.callType as "ALS" | "BLS",
      patientTypes: row.patientTypes ?? [],
      passed: row.overallSuccess,
      preceptorName: row.preceptorName,
      preceptorEmail: row.preceptorEmail,
      comments: row.comments,
      completedAt: row.completedAt.toISOString(),
      answers: {
        sceneManagement: row.sceneManagement,
        patientAssessment: row.patientAssessment,
        medicalCareDirection: row.medicalCareDirection,
        transportDirection: row.transportDirection,
        minimalAssistance: row.minimalAssistance,
      },
      preceptorSignature: row.preceptorSignature,
      submittedVia: row.submittedVia,
    }));
  }

  /** Passed ALS calls the student led: the team lead count on the state file review form */
  async countPassedAlsLeads(studentId: string): Promise<number> {
    const [row] = await db.select({ count: sql<number>`count(*)::int` }).from(leadershipCallEvaluations)
      .where(and(
        eq(leadershipCallEvaluations.studentId, studentId),
        eq(leadershipCallEvaluations.callType, "ALS"),
        eq(leadershipCallEvaluations.overallSuccess, true),
      ));
    return row?.count ?? 0;
  }

  // GEMSIS Reports methods
  async getGemsisReports(filter: { studentId?: string; cohortId?: string; status?: string }): Promise<GemsisReportRow[]> {
    const conditions = [isNull(gemsisReports.shiftId)];
    if (filter.studentId) conditions.push(eq(gemsisReports.studentId, filter.studentId));
    if (filter.cohortId) conditions.push(eq(gemsisReports.cohortId, filter.cohortId));
    if (filter.status) conditions.push(eq(gemsisReports.status, filter.status));
    const reviewers = alias(users, "reviewers");
    const rows = await db.select({
      report: gemsisReports,
      studentName: users.name,
      cohortName: cohorts.name,
      reviewerName: reviewers.name,
    }).from(gemsisReports)
      .innerJoin(users, eq(users.id, gemsisReports.studentId))
      .leftJoin(cohorts, eq(cohorts.id, gemsisReports.cohortId))
      .leftJoin(reviewers, eq(reviewers.id, gemsisReports.reviewedBy))
      .where(and(...conditions))
      .orderBy(desc(gemsisReports.uploadedAt));
    return rows.map(({ report, ...names }) => ({ ...report, ...names }));
  }

  async createGemsisReport(insertReport: InsertGemsisReport): Promise<GemsisReport> {
    const [report] = await db.insert(gemsisReports).values(insertReport).returning();
    return report;
  }

  async getGemsisReport(id: string): Promise<GemsisReport | undefined> {
    const [report] = await db.select().from(gemsisReports).where(eq(gemsisReports.id, id));
    return report || undefined;
  }

  async findGemsisReportByFile(studentId: string, sha256: string): Promise<GemsisReport | undefined> {
    const [report] = await db.select().from(gemsisReports)
      .where(and(eq(gemsisReports.studentId, studentId), eq(gemsisReports.sha256, sha256)));
    return report || undefined;
  }

  async reviewGemsisReport(id: string, reviewerId: string, approved: boolean, notes: string | null): Promise<GemsisReport | undefined> {
    const now = new Date();
    const [report] = await db.update(gemsisReports).set({
      status: approved ? "approved" : "declined", notes, reviewedBy: reviewerId, reviewedAt: now, updatedAt: now,
    }).where(eq(gemsisReports.id, id)).returning();
    return report || undefined;
  }

  /** Approved reports by kind, for the GEMSIS lines of the file review form */
  async countApprovedGemsisReports(studentId: string, cohortId: string): Promise<Record<string, number>> {
    const rows = await db.select({ kind: gemsisReports.kind, count: sql<number>`count(*)::int` })
      .from(gemsisReports)
      .where(and(eq(gemsisReports.studentId, studentId), eq(gemsisReports.cohortId, cohortId), eq(gemsisReports.status, "approved")))
      .groupBy(gemsisReports.kind);
    return Object.fromEntries(rows.map(row => [row.kind, row.count]));
  }

  async deleteGemsisReport(id: string): Promise<boolean> {
    const result = await db.delete(gemsisReports).where(eq(gemsisReports.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // New enrollment system methods
  async getCurrentEnrollment(studentId: string): Promise<CurrentEnrollment | undefined> {
    const [enrollment] = await db.select().from(currentEnrollments).where(eq(currentEnrollments.studentId, studentId));
    return enrollment || undefined;
  }

  async getCurrentEnrollmentsByCohort(cohortId: string): Promise<CurrentEnrollment[]> {
    return await db.select().from(currentEnrollments).where(eq(currentEnrollments.cohortId, cohortId));
  }

  async getCurrentEnrollmentsByStatus(status: string): Promise<CurrentEnrollment[]> {
    return await db.select().from(currentEnrollments).where(eq(currentEnrollments.status, status));
  }

  async enrollStudent(studentId: string, cohortId: string, createdBy?: string): Promise<CurrentEnrollment> {
    // First, check if student is already enrolled elsewhere
    const existingEnrollment = await this.getCurrentEnrollment(studentId);
    
    if (existingEnrollment) {
      // Update existing enrollment to new cohort
      const [updatedEnrollment] = await db.update(currentEnrollments).set({
        cohortId,
        enrolledAt: new Date(),
        status: 'active',
        updatedAt: new Date()
      }).where(eq(currentEnrollments.studentId, studentId)).returning();
      
      // Add to history
      await this.addEnrollmentHistoryRecord(studentId, existingEnrollment.cohortId, 'transferred', 'Transferred to new cohort', createdBy);
      await this.addEnrollmentHistoryRecord(studentId, cohortId, 'enrolled', 'Enrolled in new cohort', createdBy);
      
      return updatedEnrollment;
    } else {
      // Create new enrollment
      const [newEnrollment] = await db.insert(currentEnrollments).values({
        studentId,
        cohortId,
        enrolledAt: new Date(),
        status: 'active',
        updatedAt: new Date()
      }).returning();
      
      // Add to history
      await this.addEnrollmentHistoryRecord(studentId, cohortId, 'enrolled', 'Initial enrollment', createdBy);
      
      return newEnrollment;
    }
  }

  async updateEnrollmentStatus(studentId: string, status: 'graduated' | 'withdrawn' | 'transferred', reason?: string, createdBy?: string): Promise<CurrentEnrollment | undefined> {
    const [updatedEnrollment] = await db.update(currentEnrollments).set({
      status,
      updatedAt: new Date()
    }).where(eq(currentEnrollments.studentId, studentId)).returning();
    
    if (updatedEnrollment) {
      // Add to history
      await this.addEnrollmentHistoryRecord(studentId, updatedEnrollment.cohortId, status, reason, createdBy);
    }
    
    return updatedEnrollment || undefined;
  }

  async addEnrollmentHistoryRecord(studentId: string, cohortId: string, action: string, reason?: string, createdBy?: string): Promise<EnrollmentHistory> {
    const [historyRecord] = await db.insert(enrollmentHistory).values({
      studentId,
      cohortId,
      action,
      reason,
      createdBy
    }).returning();
    
    return historyRecord;
  }

  async getEnrollmentHistory(studentId: string): Promise<EnrollmentHistory[]> {
    return await db.select().from(enrollmentHistory).where(eq(enrollmentHistory.studentId, studentId)).orderBy(desc(enrollmentHistory.actionDate));
  }

  async getEnrollmentHistoryByCohort(cohortId: string): Promise<EnrollmentHistory[]> {
    return await db.select().from(enrollmentHistory).where(eq(enrollmentHistory.cohortId, cohortId)).orderBy(desc(enrollmentHistory.actionDate));
  }

  async getShiftEnrollments(shiftId: string): Promise<any[]> {
    // Get all students enrolled in a specific shift
    return await db.select()
      .from(currentEnrollments)
      .innerJoin(scheduledShifts, eq(currentEnrollments.studentId, scheduledShifts.studentId))
      .where(eq(scheduledShifts.shiftId, shiftId));
  }

  // Student Progress Tracking Methods
  async recordStudentCompletion(completion: InsertStudentCompletion): Promise<StudentCompletion> {
    const [newCompletion] = await db.insert(studentCompletions).values(completion).returning();
    
    // Update the progress summary after recording completion
    await this.updateStudentProgressSummary(completion.studentId, completion.cohortId);
    
    return newCompletion;
  }

  async getStudentProgress(studentId: string, cohortId: string): Promise<StudentProgressSummary | undefined> {
    const [progress] = await db.select().from(studentProgressSummary)
      .where(and(
        eq(studentProgressSummary.studentId, studentId),
        eq(studentProgressSummary.cohortId, cohortId)
      ));
    
    return progress || undefined;
  }

  async getStudentCompletions(studentId: string, cohortId?: string, category?: string): Promise<StudentCompletion[]> {
    const conditions = [eq(studentCompletions.studentId, studentId)];
    
    if (cohortId) {
      conditions.push(eq(studentCompletions.cohortId, cohortId));
    }
    
    if (category) {
      conditions.push(eq(studentCompletions.category, category));
    }
    
    return await db.select().from(studentCompletions)
      .where(and(...conditions))
      .orderBy(desc(studentCompletions.completedAt));
  }

  async updateStudentProgressSummary(studentId: string, cohortId: string): Promise<boolean> {
    try {
      // Get all completions for this student in this cohort
      const completions = await this.getStudentCompletions(studentId, cohortId);
      
      // Get cohort info for certification level
      const cohort = await this.getCohort(cohortId);
      if (!cohort) return false;
      
      // Calculate totals for each requirement type
      const summary: any = {
        studentId,
        cohortId,
        certificationLevel: cohort.type,
        lastUpdated: new Date()
      };
      
      // Initialize all fields to 0
      const allFields = [
        'emergencyDepartmentHours', 'icuHours', 'laborAndDeliveryHours', 'orHours', 'cathLabHours',
        'psychHours', 'otherClinicalHours', 'medicalDirectorHours', 'fieldEMSHours', 'leadershipHours',
        'otherHours', 'totalHours',
        'neonateContacts', 'infantContacts', 'toddlerContacts', 'schoolAgedContacts', 'adolescentContacts',
        'totalPediatricContacts', 'adultContacts', 'geriatricContacts', 'totalPatientContacts',
        'cardiacArrestContacts', 'cardiacDysrhythmiaContacts', 'cardiacPathoContacts', 'distressedNeonateContacts',
        'neuroPathoContacts', 'obDeliveryContacts', 'otherMedicalContacts', 'psychiatricContacts',
        'respiratoryPathoContacts', 'traumaContacts', 'chestCompressions', 'defibrillation',
        'synchronizedCardioversion', 'transcutaneousPacing', 'cricothyrotomy', 'endotrachealIntubation',
        'endotrachealSuction', 'supraglotticAirway', 'fbaoRemovalMcGillForceps', 'needleDecompression',
        'waveformCapnography', 'ppvWithBVM', 'ivAccess', 'ioAccess', 'ivBolusMedication',
        'ivInfusionMedication', 'imInjection', 'intranasalMedication', 'intraosseousMedication',
        'otherMedicationAdmin', 'venousBloodSamplingLabs', 'fieldInternshipHours', 'successfullyLedALSCalls',
        'establishingIntravenousAccess', 'administeringIVInfusionMedication', 'administeringIVBolusMedication',
        'administeringIMInjection', 'establishingIntraosseousAccess', 'performingPPVWithBVM',
        'performingOralEndotrachealSuctioning', 'performingFBAORemovalMagillForceps', 'performingCricothyrotomy',
        'insertingSupraglotticAirway', 'performingNeedleDecompressionChest', 'performingSynchronizedCardioversion',
        'performingDefibrillation', 'performingTranscutaneousPacing', 'performingChestCompressions',
        'endTidalCO2WaveformCapnography', 'settingUpIVFluidAdministrationSet', 'assemblingPreloads',
        'drawFromAmpuleOrVial', 'administeringIntranasalMedication', 'administeringSQInjections',
        'traumaSimulationPeds', 'traumaSimulationAdult', 'psychiatricSimulation', 'complicatedOBDeliveryProlapsedCord',
        'complicatedOBDeliveryBreechDelivery', 'distressedNeonateSimulation', 'cardiacComplaintSimulation',
        'cardiacArrestSimulation', 'strokeSimulationGeriatric', 'respiratorySimulationPeds',
        'respiratorySimulationGeriatric', 'sepsisSimulationGeriatric', 'behavioralSimulation',
        'uncomplicatedOBDelivery', 'cardiacDysrhythmiaSimulation', 'neurologicalSimulation',
        'respiratorySimulation', 'otherMedicalSimulation'
      ];
      
      allFields.forEach(field => {
        summary[field] = 0;
      });
      
      // Aggregate completions by category and subcategory
      completions.forEach(completion => {
        if (completion.status === 'completed') {
          const fieldName = this.mapCompletionToField(completion.category, completion.subcategory);
          if (fieldName && summary.hasOwnProperty(fieldName)) {
            summary[fieldName] += completion.quantity;
          }
        }
      });
      
      // Calculate derived totals
      summary.totalHours = summary.emergencyDepartmentHours + summary.icuHours + summary.laborAndDeliveryHours +
                           summary.orHours + summary.cathLabHours + summary.psychHours + summary.otherClinicalHours +
                           summary.medicalDirectorHours + summary.fieldEMSHours + summary.leadershipHours + summary.otherHours +
                           summary.fieldInternshipHours;
      
      summary.totalPediatricContacts = summary.neonateContacts + summary.infantContacts + summary.toddlerContacts + 
                                      summary.schoolAgedContacts + summary.adolescentContacts;
      
      summary.totalPatientContacts = summary.totalPediatricContacts + summary.adultContacts + summary.geriatricContacts;
      
      // Check if summary already exists
      const existingSummary = await this.getStudentProgress(studentId, cohortId);
      
      if (existingSummary) {
        // Update existing summary
        await db.update(studentProgressSummary)
          .set(summary)
          .where(and(
            eq(studentProgressSummary.studentId, studentId),
            eq(studentProgressSummary.cohortId, cohortId)
          ));
      } else {
        // Create new summary
        await db.insert(studentProgressSummary).values(summary);
      }
      
      return true;
    } catch (error) {
      console.error('Error updating student progress summary:', error);
      return false;
    }
  }

  async getAllCurrentEnrollments(): Promise<CurrentEnrollment[]> {
    try {
      return await db.select().from(currentEnrollments);
    } catch (error) {
      console.error('Error fetching current enrollments:', error);
      return [];
    }
  }

  async updateStudentCompletion(completionId: string, updateData: Partial<StudentCompletion>): Promise<StudentCompletion | undefined> {
    try {
      const [updatedCompletion] = await db.update(studentCompletions)
        .set({
          ...updateData,
          updatedAt: new Date()
        })
        .where(eq(studentCompletions.id, completionId))
        .returning();
      
      if (updatedCompletion) {
        // Update the progress summary after modification
        await this.updateStudentProgressSummary(updatedCompletion.studentId, updatedCompletion.cohortId);
      }
      
      return updatedCompletion || undefined;
    } catch (error) {
      console.error('Error updating student completion:', error);
      return undefined;
    }
  }

  async deleteStudentCompletion(completionId: string): Promise<boolean> {
    try {
      // Get the completion to know which student/cohort to update
      const [completion] = await db.select().from(studentCompletions)
        .where(eq(studentCompletions.id, completionId));
      
      if (!completion) return false;
      
      // Delete the completion
      const result = await db.delete(studentCompletions)
        .where(eq(studentCompletions.id, completionId));
      
      if ((result.rowCount ?? 0) > 0) {
        // Update the progress summary after deletion
        await this.updateStudentProgressSummary(completion.studentId, completion.cohortId);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error deleting student completion:', error);
      return false;
    }
  }

  async getStudentProgressByCohort(cohortId: string): Promise<StudentProgressSummary[]> {
    return await db.select().from(studentProgressSummary)
      .where(eq(studentProgressSummary.cohortId, cohortId))
      .orderBy(desc(studentProgressSummary.lastUpdated));
  }

  async getStudentProgressByRequirement(category: string, subcategory: string, cohortId?: string): Promise<any[]> {
    const conditions = [
      eq(studentCompletions.category, category),
      eq(studentCompletions.subcategory, subcategory)
    ];
    
    if (cohortId) {
      conditions.push(eq(studentCompletions.cohortId, cohortId));
    }
    
    return await db.select().from(studentCompletions)
      .where(and(...conditions))
      .orderBy(desc(studentCompletions.completedAt));
  }

  // Helper method to map completion category/subcategory to summary field names
  private mapCompletionToField(category: string, subcategory: string): string | null {
    // Direct mappings for most fields
    const fieldMappings: { [key: string]: string } = {
      // Hours
      'emergencyDepartment': 'emergencyDepartmentHours',
      'icu': 'icuHours',
      'laborAndDelivery': 'laborAndDeliveryHours',
      'or': 'orHours',
      'cathLab': 'cathLabHours',
      'psych': 'psychHours',
      'otherClinical': 'otherClinicalHours',
      'medicalDirector': 'medicalDirectorHours',
      'other': 'otherHours',
      'fieldEMS': 'fieldEMSHours',
      'leadership': 'leadershipHours',

      // Patient assessments (camelCase)
      'neonate': 'neonateContacts',
      'infant': 'infantContacts',
      'toddler': 'toddlerContacts',
      'schoolAged': 'schoolAgedContacts',
      'adolescent': 'adolescentContacts',
      'adult': 'adultContacts',
      'geriatric': 'geriatricContacts',
      // Patient assessments (snake_case — actual stored values)
      'neonate_0_30_days': 'neonateContacts',
      'infant_1month_1year': 'infantContacts',
      'toddler_1_2_years': 'toddlerContacts',
      'preschool_3_5_years': 'schoolAgedContacts',
      'school_aged_6_12_years': 'schoolAgedContacts',
      'adolescent_13_18_years': 'adolescentContacts',
      'adult_19_64_years': 'adultContacts',
      'geriatric_65_plus': 'geriatricContacts',

      // Pathology (camelCase)
      'cardiacArrest': 'cardiacArrestContacts',
      'cardiacDysrhythmia': 'cardiacDysrhythmiaContacts',
      'cardiacPatho': 'cardiacPathoContacts',
      'distressedNeonate': 'distressedNeonateContacts',
      'neuroPatho': 'neuroPathoContacts',
      'obDelivery': 'obDeliveryContacts',
      'otherMedical': 'otherMedicalContacts',
      'psychiatric': 'psychiatricContacts',
      'respiratoryPatho': 'respiratoryPathoContacts',
      'trauma': 'traumaContacts',
      // Pathology (snake_case)
      'cardiac_arrest': 'cardiacArrestContacts',
      'cardiac_dysrhythmia': 'cardiacDysrhythmiaContacts',
      'cardiac_patho': 'cardiacPathoContacts',
      'distressed_neonate': 'distressedNeonateContacts',
      'neuro_patho': 'neuroPathoContacts',
      'ob_delivery': 'obDeliveryContacts',
      'other_medical': 'otherMedicalContacts',
      'respiratory_patho': 'respiratoryPathoContacts',
      
      // Skills (camelCase)
      'chestCompressions': 'chestCompressions',
      'defibrillation': 'defibrillation',
      'synchronizedCardioversion': 'synchronizedCardioversion',
      'transcutaneousPacing': 'transcutaneousPacing',
      'cricothyrotomy': 'cricothyrotomy',
      'endotrachealIntubation': 'endotrachealIntubation',
      'endotrachealSuction': 'endotrachealSuction',
      'supraglotticAirway': 'supraglotticAirway',
      'fbaoRemovalMcGillForceps': 'fbaoRemovalMcGillForceps',
      'needleDecompression': 'needleDecompression',
      'waveformCapnography': 'waveformCapnography',
      'waveformeCapnography': 'waveformCapnography',
      'ppvWithBVM': 'ppvWithBVM',
      'ivAccess': 'ivAccess',
      'ioAccess': 'ioAccess',
      'ivBolusMedication': 'ivBolusMedication',
      'ivInfusionMedication': 'ivInfusionMedication',
      'imInjection': 'imInjection',
      'intranasalMedication': 'intranasalMedication',
      'intraosseousMedication': 'intraosseousMedication',
      'otherMedicationAdmin': 'otherMedicationAdmin',
      'venousBloodSamplingLabs': 'venousBloodSamplingLabs',
      'fieldInternshipHours': 'fieldInternshipHours',
      'successfullyLedALSCalls': 'successfullyLedALSCalls',
      // Skills (snake_case — actual stored values)
      'chest_compressions': 'chestCompressions',
      'synchronized_cardioversion': 'synchronizedCardioversion',
      'transcutaneous_pacing': 'transcutaneousPacing',
      'endotracheal_intubation': 'endotrachealIntubation',
      'endotracheal_suctioning': 'endotrachealSuction',
      'supraglottic_airway': 'supraglotticAirway',
      'fbao_removal_magill_forceps': 'fbaoRemovalMcGillForceps',
      'needle_decompression': 'needleDecompression',
      'waveform_capnography': 'waveformCapnography',
      'ppv_with_bvm': 'ppvWithBVM',
      'iv_access': 'ivAccess',
      'io_access': 'ioAccess',
      'iv_bolus_medication': 'ivBolusMedication',
      'iv_infusion_medication': 'ivInfusionMedication',
      'im_injection': 'imInjection',
      'intranasal_medication': 'intranasalMedication',
      'intraosseous_medication': 'intraosseousMedication',
      'other_medication_admin': 'otherMedicationAdmin',
      'venous_blood_sampling_labs': 'venousBloodSamplingLabs',
      'field_internship_hours': 'fieldInternshipHours',
      'successfully_led_als_calls': 'successfullyLedALSCalls',
      
      // Lab skills
      'establishingIntravenousAccess': 'establishingIntravenousAccess',
      'administeringIVInfusionMedication': 'administeringIVInfusionMedication',
      'administeringIVBolusMedication': 'administeringIVBolusMedication',
      'administeringIMInjection': 'administeringIMInjection',
      'establishingIntraosseousAccess': 'establishingIntraosseousAccess',
      'performingPPVWithBVM': 'performingPPVWithBVM',
      'performingOralEndotrachealSuctioning': 'performingOralEndotrachealSuctioning',
      'performingFBAORemovalMagillForceps': 'performingFBAORemovalMagillForceps',
      'performingCricothyrotomy': 'performingCricothyrotomy',
      'insertingSupraglotticAirway': 'insertingSupraglotticAirway',
      'performingNeedleDecompressionChest': 'performingNeedleDecompressionChest',
      'performingSynchronizedCardioversion': 'performingSynchronizedCardioversion',
      'performingDefibrillation': 'performingDefibrillation',
      'performingTranscutaneousPacing': 'performingTranscutaneousPacing',
      'performingChestCompressions': 'performingChestCompressions',
      'endTidalCO2WaveformCapnography': 'endTidalCO2WaveformCapnography',
      'settingUpIVFluidAdministrationSet': 'settingUpIVFluidAdministrationSet',
      'assemblingPreloads': 'assemblingPreloads',
      'drawFromAmpuleOrVial': 'drawFromAmpuleOrVial',
      'administeringIntranasalMedication': 'administeringIntranasalMedication',
      'administeringSQInjections': 'administeringSQInjections',
      
      // Lab simulations
      'traumaSimulationPeds': 'traumaSimulationPeds',
      'traumaSimulationAdult': 'traumaSimulationAdult',
      'psychiatricSimulation': 'psychiatricSimulation',
      'complicatedOBDeliveryProlapsedCord': 'complicatedOBDeliveryProlapsedCord',
      'complicatedOBDeliveryBreechDelivery': 'complicatedOBDeliveryBreechDelivery',
      'distressedNeonateSimulation': 'distressedNeonateSimulation',
      'cardiacComplaintSimulation': 'cardiacComplaintSimulation',
      'cardiacArrestSimulation': 'cardiacArrestSimulation',
      'strokeSimulationGeriatric': 'strokeSimulationGeriatric',
      'respiratorySimulationPeds': 'respiratorySimulationPeds',
      'respiratorySimulationGeriatric': 'respiratorySimulationGeriatric',
      'sepsisSimulationGeriatric': 'sepsisSimulationGeriatric',
      'behavioralSimulation': 'behavioralSimulation',
      'uncomplicatedOBDelivery': 'uncomplicatedOBDelivery',
      'cardiacDysrhythmiaSimulation': 'cardiacDysrhythmiaSimulation',
      'neurologicalSimulation': 'neurologicalSimulation',
      'respiratorySimulation': 'respiratorySimulation',
      'otherMedicalSimulation': 'otherMedicalSimulation'
    };
    
    return fieldMappings[subcategory] || null;
  }

  async getParamedicRequirementsByCategory(category: string): Promise<ParamedicRequirement[]> {
    return await db.select().from(paramedicRequirements).where(eq(paramedicRequirements.category, category));
  }

  async getSkillSuccessRate(studentId: string, requirementId: string): Promise<any> {
    const [result] = await db.select().from(skillSuccessRates).where(and(
      eq(skillSuccessRates.studentId, studentId),
      eq(skillSuccessRates.requirementId, requirementId)
    ));
    return result || null;
  }

  async updateSkillSuccessRate(studentId: string, requirementId: string, successData: any): Promise<any> {
    const [result] = await db.select().from(skillSuccessRates).where(and(
      eq(skillSuccessRates.studentId, studentId),
      eq(skillSuccessRates.requirementId, requirementId)
    ));

    if (result) {
      return await db.update(skillSuccessRates).set({
        ...successData,
        updatedAt: new Date()
      }).where(eq(skillSuccessRates.id, result.id)).returning();
    } else {
      return await db.insert(skillSuccessRates).values({
        ...successData,
        studentId,
        requirementId
      }).returning();
    }
  }
}

export const storage = new DatabaseStorage();
