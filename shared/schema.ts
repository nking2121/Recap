import { sql } from "drizzle-orm";
import { AGE_UNITS } from "./patientAge";
import { pgTable, text, varchar, timestamp, integer, decimal, jsonb, boolean, date, type AnyPgColumn } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email"),
  role: text("role").notNull().default("student"),
  name: text("name").notNull(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  institution: text("institution"),
  studentLevel: text("student_level"),
  graduationDate: timestamp("graduation_date"),
  loginEnabled: boolean("login_enabled").notNull().default(true),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// Who is signed in, by a hash of the token in their browser's cookie
export const loginSessions = pgTable("login_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const paramedicRequirements = pgTable("paramedic_requirements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  category: text("category").notNull(), // "clinical_field_hours", "capstone", "patient_assessment_age", "patient_assessment_pathology", "skills"
  subcategory: text("subcategory").notNull(), // specific requirement name
  requiredTotal: integer("required_total").notNull().default(0),
  isNSS: boolean("is_nss").notNull().default(false), // true if "Not State Specified"
  requiresSuccessRate: boolean("requires_success_rate").notNull().default(false), // true if skill requires success rate tracking
  notes: text("notes"), // additional notes about the requirement
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// New table for tracking skill success rates as required by OEMS
export const skillSuccessRates = pgTable("skill_success_rates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  requirementId: varchar("requirement_id").notNull().references(() => paramedicRequirements.id),
  studentId: varchar("student_id").notNull().references(() => users.id),
  totalAttempts: integer("total_attempts").notNull().default(0),
  successfulAttempts: integer("successful_attempts").notNull().default(0),
  unsuccessfulAttempts: integer("unsuccessful_attempts").notNull().default(0),
  successPercentage: decimal("success_percentage", { precision: 5, scale: 2 }).notNull().default("0.00"),
  lastUpdated: timestamp("last_updated").notNull().default(sql`now()`),
});

export const aemtRequirements = pgTable("aemt_requirements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  category: text("category").notNull(),
  subcategory: text("subcategory").notNull(),
  requiredTotal: integer("required_total").notNull().default(0),
  isNss: boolean("is_nss").notNull().default(false),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const emtRequirements = pgTable("emt_requirements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  category: text("category").notNull(),
  subcategory: text("subcategory").notNull(),
  requiredTotal: integer("required_total").notNull().default(0),
  isNss: boolean("is_nss").notNull().default(false),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const emrRequirements = pgTable("emr_requirements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  category: text("category").notNull(),
  subcategory: text("subcategory").notNull(),
  requiredTotal: integer("required_total").notNull().default(0),
  isNss: boolean("is_nss").notNull().default(false),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const COURSE_TYPES = [
  "2024 AEMT/Paramedic Combo",
  "2023 Paramedic",
  "2023 EMT",
  "2023 AEMT",
  "2024 EMT/AEMT Combo",
] as const;

export const cohorts = pgTable("cohorts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  type: text("type").notNull(), // "emr", "emt", "aemt", "paramedic"
  status: text("status").notNull().default("active"), // "planning", "active", "completed", "cancelled"
  startDate: text("start_date"), // Changed from timestamp to text for simpler date handling
  endDate: text("end_date"),     // Changed from timestamp to text for simpler date handling
  description: text("description"),
  leadInstructor: text("lead_instructor"),
  courseType: text("course_type"), // one of COURSE_TYPES
  oemsIdNumber: text("oems_id_number"), // the program's OEMS ID, printed on the State File Review
  courseApprovalNumber: text("course_approval_number"), // printed on the State File Review
  courseCoordinator: text("course_coordinator"), // "Name / License #", printed on the State File Review
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
  // Note: invitationEmails is handled separately in cohort_invitations table
  // New field to indicate if this cohort uses custom requirements
  useCustomRequirements: boolean("use_custom_requirements").notNull().default(false),
  // The named requirement set this cohort uses; none means the program defaults
  requirementSetId: varchar("requirement_set_id"),
});

// New table for cohort-specific requirements
export const cohortRequirements = pgTable("cohort_requirements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cohortId: varchar("cohort_id").notNull().references(() => cohorts.id),
  category: text("category").notNull(), // "hours", "age", "pathology", "cardiac", "airway", "medication", etc.
  subcategory: text("subcategory").notNull(), // specific requirement name
  requiredTotal: integer("required_total").notNull().default(0),
  isOverride: boolean("is_override").notNull().default(false), // true if this overrides global requirement
  notes: text("notes"), // optional notes about why this requirement differs from global
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// Named, shareable required totals for one state form. Any cohort on that form can use the set.
export const requirementSets = pgTable("requirement_sets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  formName: text("form_name").notNull(), // a state form's name, e.g. "2023 Paramedic" or "EMR"
  description: text("description"),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const requirementSetItems = pgTable("requirement_set_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  setId: varchar("set_id").notNull().references(() => requirementSets.id, { onDelete: "cascade" }),
  category: text("category").notNull(),
  subcategory: text("subcategory").notNull(),
  requiredTotal: integer("required_total").notNull().default(0),
});

export const cohortInvitations = pgTable("cohort_invitations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cohortId: varchar("cohort_id").notNull().references(() => cohorts.id),
  email: text("email").notNull(),
  token: text("token").notNull().unique(),
  status: text("status").notNull().default("pending"), // "pending", "accepted", "expired"
  sentAt: timestamp("sent_at").notNull().default(sql`now()`),
  expiresAt: timestamp("expires_at").notNull(),
  acceptedAt: timestamp("accepted_at"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const cohortStudents = pgTable("cohort_students", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cohortId: varchar("cohort_id").notNull().references(() => cohorts.id),
  studentId: varchar("student_id").notNull().references(() => users.id),
  enrolledAt: timestamp("enrolled_at").notNull().default(sql`now()`),
  status: text("status").notNull().default("active"), // "active", "inactive", "withdrawn"
});

// New enrollment system tables
export const currentEnrollments = pgTable("current_enrollments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => users.id),
  cohortId: varchar("cohort_id").notNull().references(() => cohorts.id),
  enrolledAt: timestamp("enrolled_at").notNull().default(sql`now()`),
  status: text("status").notNull().default("active"), // "active", "graduated", "withdrawn", "transferred"
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const enrollmentHistory = pgTable("enrollment_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => users.id),
  cohortId: varchar("cohort_id").notNull().references(() => cohorts.id),
  action: text("action").notNull(), // "enrolled", "graduated", "withdrawn", "transferred"
  actionDate: timestamp("action_date").notNull().default(sql`now()`),
  reason: text("reason"),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const studentLabCompletions = pgTable("student_lab_completions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => users.id),
  instructorId: varchar("instructor_id").references(() => users.id), // null until an instructor reviews what a student entered
  evaluatedBy: varchar("evaluated_by").references(() => users.id), // the instructor who watched it; students name them when entering their own
  cohortId: varchar("cohort_id").notNull().references(() => cohorts.id),
  certificationLevel: text("certification_level").notNull(), // "emr", "emt", "aemt", "paramedic"
  category: text("category").notNull(), // "labIsolatedSkills", "labSimulations", "labOptionalSkills", etc.
  subcategory: text("subcategory").notNull(), // specific skill/requirement name
  completionType: text("completion_type").notNull(), // "skill", "simulation", "scenario"
  competencyLevel: text("competency_level").notNull(), // "successful", "unsuccessful"
  groupMembers: jsonb("group_members"), // array of student IDs who participated in group simulation
  scenarioSkills: jsonb("scenario_skills"), // array of scenario skills demonstrated during simulation
  studentSkillAssignments: jsonb("student_skill_assignments"), // object mapping studentId -> array of skills they performed
  stepCompletions: jsonb("step_completions"), // array of {stepId: string, completed: boolean, notes?: string}
  labSessionId: varchar("lab_session_id").references((): AnyPgColumn => labSessions.id), // the lab it was done in
  reviewStatus: text("review_status").notNull().default("approved"), // "pending" and "declined" are for student entries
  notes: text("notes"),
  completedAt: timestamp("completed_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const shifts = pgTable("shifts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  location: text("location").notNull(),
  position: text("position"),
  date: text("date").notNull(), // Changed from timestamp to text to avoid timezone issues
  startTime: text("start_time").notNull(), // e.g., "07:00"
  endTime: text("end_time").notNull(), // e.g., "19:00"
  studentSlots: integer("student_slots").notNull().default(1),
  notes: text("notes"),
  status: text("status").notNull().default("open"), // "open", "closed"
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
  // New unified fields for both shift types
  shiftType: text("shift_type").notNull().default("clinical"), // "clinical", "field", "capstone", "lab"
  labType: varchar("lab_type"), // Only for lab sessions: "Skills Lab", "Simulation Lab", etc.
  sessionType: varchar("session_type"), // Only for lab sessions: "Isolated Skills Practice", "Required Simulation", etc.
  skills: text("skills").array().default(sql`'{}'`), // Array of skills covered (for lab sessions)
  certificationLevel: text("certification_level"), // For lab sessions: "emr", "emt", "aemt", "paramedic"
  instructorId: varchar("instructor_id").references(() => users.id), // For lab sessions
  maxStudents: integer("max_students"), // For lab sessions (replaces studentSlots for lab type)
  currentStudents: integer("current_students").default(0), // For lab sessions
  rotationId: varchar("rotation_id").references(() => rotations.id), // For linking clinical/field shifts to rotations
  certificationLevels: text("certification_levels").array().default(sql`'{}'`), // Array of certification levels this shift applies to
  // Lab-specific fields
  cohortId: varchar("cohort_id").references(() => cohorts.id), // For linking lab sessions to specific cohorts
  instructorSlots: integer("instructor_slots").default(1), // Number of instructor slots for lab sessions
  sessionDescription: text("session_description"), // Description of what the lab session covers
  
  // Preceptor Information
  preceptorName: text("preceptor_name"), // Name of the preceptor for this shift
  preceptorEmail: text("preceptor_email"), // Email of the preceptor for this shift
  
  // PCR Completion fields
  pcrDeadline: timestamp("pcr_deadline"), // Calculated deadline for PCR completion
  pcrStatus: text("pcr_status").default("pending"), // "pending", "completed", "overdue"
});

// Student Progress Tracking Tables
export const studentCompletions = pgTable("student_completions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => users.id),
  cohortId: varchar("cohort_id").notNull().references(() => cohorts.id),
  requirementType: text("requirement_type").notNull(), // "clinical", "lab", "simulation"
  category: text("category").notNull(), // "hours", "age", "pathology", "cardiac", "airway", "medication", "labIsolatedSkills", "labSimulations", etc.
  subcategory: text("subcategory").notNull(), // specific requirement name like "emergencyDepartment", "neonate", "defibrillation"
  quantity: integer("quantity").notNull(), // how many (hours, contacts, procedures)
  completedAt: timestamp("completed_at").notNull().default(sql`now()`),
  shiftId: varchar("shift_id").references(() => shifts.id), // optional link to clinical shift
  labSessionId: varchar("lab_session_id"), // optional link to lab session (string for flexibility)
  labEvaluationId: varchar("lab_evaluation_id").references(() => studentLabCompletions.id), // the lab evaluation that earned this
  patientCareReportId: varchar("patient_care_report_id").references(() => patientCareReports.id), // the PCR that earned this
  isolatedSkillsReportId: varchar("isolated_skills_report_id").references(() => isolatedSkillsReports.id), // the isolated skill that earned this
  instructorId: varchar("instructor_id").references(() => users.id), // who verified completion
  notes: text("notes"), // optional context about the completion
  status: text("status").notNull().default("completed"), // "completed", "pending", "rejected"
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// Fast-access summary table for UI display (updated via application logic)
export const studentProgressSummary = pgTable("student_progress_summary", {
  studentId: varchar("student_id").primaryKey().references(() => users.id),
  cohortId: varchar("cohort_id").notNull().references(() => cohorts.id),
  certificationLevel: text("certification_level").notNull(), // "emr", "emt", "aemt", "paramedic"
  
  // Hours tracking
  emergencyDepartmentHours: integer("emergency_department_hours").notNull().default(0),
  icuHours: integer("icu_hours").notNull().default(0),
  laborAndDeliveryHours: integer("labor_and_delivery_hours").notNull().default(0),
  orHours: integer("or_hours").notNull().default(0),
  cathLabHours: integer("cath_lab_hours").notNull().default(0),
  psychHours: integer("psych_hours").notNull().default(0),
  otherClinicalHours: integer("other_clinical_hours").notNull().default(0),
  medicalDirectorHours: integer("medical_director_hours").notNull().default(0),
  fieldEMSHours: integer("field_ems_hours").notNull().default(0),
  leadershipHours: integer("leadership_hours").notNull().default(0),
  otherHours: integer("other_hours").notNull().default(0),
  totalHours: integer("total_hours").notNull().default(0),
  
  // Patient assessment tracking
  neonateContacts: integer("neonate_contacts").notNull().default(0),
  infantContacts: integer("infant_contacts").notNull().default(0),
  toddlerContacts: integer("toddler_contacts").notNull().default(0),
  schoolAgedContacts: integer("school_aged_contacts").notNull().default(0),
  adolescentContacts: integer("adolescent_contacts").notNull().default(0),
  totalPediatricContacts: integer("total_pediatric_contacts").notNull().default(0),
  adultContacts: integer("adult_contacts").notNull().default(0),
  geriatricContacts: integer("geriatric_contacts").notNull().default(0),
  totalPatientContacts: integer("total_patient_contacts").notNull().default(0),
  
  // Pathology tracking
  cardiacArrestContacts: integer("cardiac_arrest_contacts").notNull().default(0),
  cardiacDysrhythmiaContacts: integer("cardiac_dysrhythmia_contacts").notNull().default(0),
  cardiacPathoContacts: integer("cardiac_patho_contacts").notNull().default(0),
  distressedNeonateContacts: integer("distressed_neonate_contacts").notNull().default(0),
  neuroPathoContacts: integer("neuro_patho_contacts").notNull().default(0),
  obDeliveryContacts: integer("ob_delivery_contacts").notNull().default(0),
  otherMedicalContacts: integer("other_medical_contacts").notNull().default(0),
  psychiatricContacts: integer("psychiatric_contacts").notNull().default(0),
  respiratoryPathoContacts: integer("respiratory_patho_contacts").notNull().default(0),
  traumaContacts: integer("trauma_contacts").notNull().default(0),
  
  // Cardiac skills tracking (Paramedic only)
  chestCompressions: integer("chest_compressions").notNull().default(0),
  defibrillation: integer("defibrillation").notNull().default(0),
  synchronizedCardioversion: integer("synchronized_cardioversion").notNull().default(0),
  transcutaneousPacing: integer("transcutaneous_pacing").notNull().default(0),
  
  // Airway skills tracking (Paramedic only)
  cricothyrotomy: integer("cricothyrotomy").notNull().default(0),
  endotrachealIntubation: integer("endotracheal_intubation").notNull().default(0),
  endotrachealSuction: integer("endotracheal_suction").notNull().default(0),
  supraglotticAirway: integer("supraglottic_airway").notNull().default(0),
  fbaoRemovalMcGillForceps: integer("fbao_removal_mcgill_forceps").notNull().default(0),
  needleDecompression: integer("needle_decompression").notNull().default(0),
  waveformCapnography: integer("waveform_capnography").notNull().default(0),
  ppvWithBVM: integer("ppv_with_bvm").notNull().default(0),
  
  // IV & Medication skills tracking (Paramedic only)
  ivAccess: integer("iv_access").notNull().default(0),
  ioAccess: integer("io_access").notNull().default(0),
  ivBolusMedication: integer("iv_bolus_medication").notNull().default(0),
  ivInfusionMedication: integer("iv_infusion_medication").notNull().default(0),
  imInjection: integer("im_injection").notNull().default(0),
  intranasalMedication: integer("intranasal_medication").notNull().default(0),
  intraosseousMedication: integer("intraosseous_medication").notNull().default(0),
  otherMedicationAdmin: integer("other_medication_admin").notNull().default(0),
  venousBloodSamplingLabs: integer("venous_blood_sampling_labs").notNull().default(0),
  
  // Capstone tracking
  fieldInternshipHours: integer("field_internship_hours").notNull().default(0),
  successfullyLedALSCalls: integer("successfully_led_als_calls").notNull().default(0),
  
  // Lab skills tracking
  establishingIntravenousAccess: integer("establishing_intravenous_access").notNull().default(0),
  administeringIVInfusionMedication: integer("administering_iv_infusion_medication").notNull().default(0),
  administeringIVBolusMedication: integer("administering_iv_bolus_medication").notNull().default(0),
  administeringIMInjection: integer("administering_im_injection").notNull().default(0),
  establishingIntraosseousAccess: integer("establishing_intraosseous_access").notNull().default(0),
  performingPPVWithBVM: integer("performing_ppv_with_bvm").notNull().default(0),
  performingOralEndotrachealSuctioning: integer("performing_oral_endotracheal_suctioning").notNull().default(0),
  performingFBAORemovalMagillForceps: integer("performing_fbao_removal_magill_forceps").notNull().default(0),
  performingCricothyrotomy: integer("performing_cricothyrotomy").notNull().default(0),
  insertingSupraglotticAirway: integer("inserting_supraglottic_airway").notNull().default(0),
  performingNeedleDecompressionChest: integer("performing_needle_decompression_chest").notNull().default(0),
  performingSynchronizedCardioversion: integer("performing_synchronized_cardioversion").notNull().default(0),
  performingDefibrillation: integer("performing_defibrillation").notNull().default(0),
  performingTranscutaneousPacing: integer("performing_transcutaneous_pacing").notNull().default(0),
  performingChestCompressions: integer("performing_chest_compressions").notNull().default(0),
  endTidalCO2WaveformCapnography: integer("end_tidal_co2_waveform_capnography").notNull().default(0),
  settingUpIVFluidAdministrationSet: integer("setting_up_iv_fluid_administration_set").notNull().default(0),
  assemblingPreloads: integer("assembling_preloads").notNull().default(0),
  drawFromAmpuleOrVial: integer("draw_from_ampule_or_vial").notNull().default(0),
  administeringIntranasalMedication: integer("administering_intranasal_medication").notNull().default(0),
  administeringSQInjections: integer("administering_sq_injections").notNull().default(0),
  
  // Lab simulations tracking
  traumaSimulationPeds: integer("trauma_simulation_peds").notNull().default(0),
  traumaSimulationAdult: integer("trauma_simulation_adult").notNull().default(0),
  psychiatricSimulation: integer("psychiatric_simulation").notNull().default(0),
  complicatedOBDeliveryProlapsedCord: integer("complicated_ob_delivery_prolapsed_cord").notNull().default(0),
  complicatedOBDeliveryBreechDelivery: integer("complicated_ob_delivery_breech_delivery").notNull().default(0),
  distressedNeonateSimulation: integer("distressed_neonate_simulation").notNull().default(0),
  cardiacComplaintSimulation: integer("cardiac_complaint_simulation").notNull().default(0),
  cardiacArrestSimulation: integer("cardiac_arrest_simulation").notNull().default(0),
  strokeSimulationGeriatric: integer("stroke_simulation_geriatric").notNull().default(0),
  respiratorySimulationPeds: integer("respiratory_simulation_peds").notNull().default(0),
  respiratorySimulationGeriatric: integer("respiratory_simulation_geriatric").notNull().default(0),
  sepsisSimulationGeriatric: integer("sepsis_simulation_geriatric").notNull().default(0),
  behavioralSimulation: integer("behavioral_simulation").notNull().default(0),
  uncomplicatedOBDelivery: integer("uncomplicated_ob_delivery").notNull().default(0),
  cardiacDysrhythmiaSimulation: integer("cardiac_dysrhythmia_simulation").notNull().default(0),
  neurologicalSimulation: integer("neurological_simulation").notNull().default(0),
  respiratorySimulation: integer("respiratory_simulation").notNull().default(0),
  otherMedicalSimulation: integer("other_medical_simulation").notNull().default(0),
  
  // Last updated timestamp
  lastUpdated: timestamp("last_updated").notNull().default(sql`now()`),
});

export const rotations = pgTable("rotations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  rotationType: text("rotation_type").notNull(), // "EMS", "Hospital"
  location: text("location").notNull(),
  siteAddress: text("site_address"),
  rotationContact: text("rotation_contact").notNull(),
  contactEmail: text("contact_email").notNull(),
  levels: text("levels").array().notNull(), // ["all", "emr", "emt", "aemt", "paramedic"]
  notes: text("notes"),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const scheduledShifts = pgTable("scheduled_shifts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  shiftId: varchar("shift_id").notNull().references(() => shifts.id),
  studentId: varchar("student_id").notNull().references(() => users.id),
  cohortId: varchar("cohort_id").references(() => cohorts.id),
  status: text("status").notNull().default("scheduled"), // "pending" (needs approval), "scheduled", "completed", "absent", "cancelled"
  attendanceStatus: text("attendance_status").default("pending"), // "pending", "present", "absent"
  shiftEvaluation: text("shift_evaluation"), // "complete", "incomplete", "in-progress"
  hours: decimal("hours", { precision: 4, scale: 2 }).default("0.00"),
  skills: jsonb("skills"), // array of skills practiced
  notes: text("notes"),
  // What the clinical site gave this student after signups closed; null until assigned
  assignedUnit: text("assigned_unit"),
  assignedStartTime: text("assigned_start_time"),
  assignedEndTime: text("assigned_end_time"),
  assignedPreceptorName: text("assigned_preceptor_name"),
  assignedPreceptorEmail: text("assigned_preceptor_email"),
  documentationLocked: boolean("documentation_locked").notNull().default(false),
  documentationLockedAt: timestamp("documentation_locked_at"),
  documentationReopenedAt: timestamp("documentation_reopened_at"), // set when an admin reopens it after the time limit
  signupWindowId: varchar("signup_window_id").references((): AnyPgColumn => signupWindows.id, { onDelete: "set null" }),
  documentationAudited: boolean("documentation_audited").notNull().default(false),
  documentationAuditedAt: timestamp("documentation_audited_at"),
  documentationAuditedBy: varchar("documentation_audited_by").references(() => users.id),
  scheduledAt: timestamp("scheduled_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// Lab Sessions (instructor-led lab training sessions)
export const labSessions = pgTable("lab_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionType: varchar("session_type").notNull(), // "Isolated Skills Practice", "Required Simulation", etc.
  labType: varchar("lab_type").notNull(), // "Skills Lab", "Simulation Lab", etc.
  title: varchar("title").notNull(),
  location: varchar("location").notNull(),
  skills: text("skills").array().default(sql`'{}'`), // Array of skills covered
  certificationLevel: text("certification_level").notNull(), // "emr", "emt", "aemt", "paramedic"
  cohortId: varchar("cohort_id").references(() => cohorts.id), // the cohort having lab
  instructorId: varchar("instructor_id").references(() => users.id), // assigned instructors are in labSessionEnrollments
  date: timestamp("date").notNull(),
  startTime: varchar("start_time").notNull(),
  endTime: varchar("end_time").notNull(),
  maxStudents: integer("max_students"), // null means no limit
  currentStudents: integer("current_students").notNull().default(0),
  status: text("status").notNull().default("active"), // "active", "cancelled", "completed"
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// Lab Session Enrollments (instructors enrolled in lab sessions)
export const labSessionEnrollments = pgTable("lab_session_enrollments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  labSessionId: varchar("lab_session_id").notNull().references(() => labSessions.id),
  instructorId: varchar("instructor_id").notNull().references(() => users.id),
  enrolledAt: timestamp("enrolled_at").notNull().default(sql`now()`),
  status: text("status").notNull().default("enrolled"), // "enrolled", "dropped", "completed"
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const skillSteps = pgTable("skill_steps", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  skillName: text("skill_name").notNull(), // e.g., "Establishing Intravenous Access"
  certificationLevel: text("certification_level").notNull(), // "emr", "emt", "aemt", "paramedic"
  category: text("category").notNull(), // e.g., "labIsolatedSkills"
  stepNumber: integer("step_number").notNull(),
  stepDescription: text("step_description").notNull(),
  isRequired: text("is_required").notNull().default("true"), // "true" or "false"
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const patientCareReports = pgTable("patient_care_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => users.id),
  shiftId: varchar("shift_id").notNull().references(() => shifts.id),
  cohortId: varchar("cohort_id").references(() => cohorts.id),
  callTime: text("call_time"), // HH:MM; null on PCRs from before it was asked
  patientAge: integer("patient_age"),
  patientAgeUnit: text("patient_age_unit", { enum: AGE_UNITS }).notNull().default("years"),
  patientGender: text("patient_gender"),
  chiefComplaint: text("chief_complaint").notNull(),
  // Additional fields for frontend compatibility
  chiefComplaintArray: text("chief_complaint_array").array(),
  pathologyAssessment: text("pathology_assessment").array(),
  vitalSigns: jsonb("vital_signs"), // BP, HR, RR, Temp, O2Sat, etc.
  interventions: jsonb("interventions"), // array of interventions performed
  medications: jsonb("medications"), // array of medications administered
  procedures: jsonb("procedures"), // array of procedures performed
  patientDisposition: text("patient_disposition"), // transported, refused, etc.
  transportDestination: text("transport_destination"),
  narrative: text("narrative"),
  submittedAt: timestamp("submitted_at"),
  reviewedBy: varchar("reviewed_by").references(() => users.id),
  reviewedAt: timestamp("reviewed_at"),
  reviewNotes: text("review_notes"), // the admin's feedback on the narrative
  reviewSeenAt: timestamp("review_seen_at"), // when the student opened that feedback; null = new to them
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const isolatedSkillsReports = pgTable("isolated_skills_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => users.id),
  shiftId: varchar("shift_id").notNull().references(() => shifts.id),
  cohortId: varchar("cohort_id").references(() => cohorts.id),
  skillName: text("skill_name").notNull(),
  certificationLevel: text("certification_level").notNull(),
  category: text("category").notNull(),
  competencyLevel: text("competency_level").notNull(), // "successful", "unsuccessful"
  stepCompletions: jsonb("step_completions"), // array of {stepId: string, completed: boolean, notes?: string}
  skillDetails: jsonb("skill_details"), // answers to the skill's fields in SHIFT_SKILLS, by key
  supervisorName: text("supervisor_name"),
  supervisorSignature: text("supervisor_signature"),
  studentNotes: text("student_notes"),
  supervisorNotes: text("supervisor_notes"),
  status: text("status").notNull().default("draft"), // "draft", "submitted", "reviewed"
  submittedAt: timestamp("submitted_at"),
  reviewedBy: varchar("reviewed_by").references(() => users.id),
  reviewedAt: timestamp("reviewed_at"),
  reviewNotes: text("review_notes"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const preceptorEvaluations = pgTable("preceptor_evaluations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => users.id),
  shiftId: varchar("shift_id").notNull().references(() => shifts.id),
  preceptorName: text("preceptor_name").notNull(),
  preceptorTitle: text("preceptor_title"),
  preceptorEmail: text("preceptor_email"),
  evaluationDate: timestamp("evaluation_date").notNull(),
  
  // Punctuality (True/False)
  punctualityComplete: boolean("punctuality_complete"), // Student arrived on time for shift and stayed for entire shift
  
  // Clinical Performance Areas (1-5 scale)
  patientInterview: integer("patient_interview"), // Patient interview and history gathering (SAMPLE, OPQRST)
  patientAssessment: integer("patient_assessment"), // Student performed appropriate patient assessments based on patient complaint
  clinicalSkills: integer("clinical_skills"), // How well did student perform clinical skills (IV placement, medication administration, airway management)
  fieldImpression: integer("field_impression"), // Student was able to form and voice a field impression and treatment plan
  
  // Professional Conduct Areas (True/False)
  cooperation: boolean("cooperation_new"), // Student showed eagerness to cooperate as a team member, develop and maintain rapport
  communication: boolean("communication_new"), // Student was able to clearly communicate in various situations with patients, bystanders, crew, etc.
  preparedness: boolean("preparedness_new"), // Student arrived prepared for clinical with required items
  initiative: boolean("initiative_new"), // Student showed enthusiasm for learning and improvement, took advantage of opportunities
  timeManagement: boolean("time_management_new"), // Student arrived on time, participated in truck check, showed punctuality, used downtime effectively
  appearance: boolean("appearance_new"), // Student arrived in appropriate uniform, neat/pressed, clean, good personal hygiene and grooming
  

  strengths: text("strengths"),
  areasForImprovement: text("areas_for_improvement"),
  additionalComments: text("additional_comments"),

  // Clinical Coordinator Contact
  contactCoordinator: boolean("contact_coordinator").default(false),
  coordinatorPhoneNumber: text("coordinator_phone_number"),

  preceptorSignature: text("preceptor_signature"),
  status: text("status").notNull().default("pending"), // "pending", "completed"
  completedAt: timestamp("completed_at"),
  submittedVia: text("submitted_via"), // one of SUBMITTED_VIA; null for evaluations from before links existed
  reviewedAt: timestamp("reviewed_at"), // students cannot see the evaluation until this is set
  reviewedBy: varchar("reviewed_by").references(() => users.id),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// The link behind each student's evaluation QR code, one per student per shift
export const preceptorEvaluationLinks = pgTable("preceptor_evaluation_links", {
  token: text("token").primaryKey(),
  scheduledShiftId: varchar("scheduled_shift_id").notNull().unique().references(() => scheduledShifts.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const leadershipCallEvaluations = pgTable("leadership_call_evaluations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => users.id),
  shiftId: varchar("shift_id").notNull().references(() => shifts.id),
  scheduledShiftId: varchar("scheduled_shift_id").references(() => scheduledShifts.id, { onDelete: "cascade" }),
  preceptorName: text("preceptor_name").notNull(),
  preceptorEmail: text("preceptor_email"),
  shiftDate: timestamp("shift_date").notNull(),
  callType: text("call_type").notNull(), // "ALS" or "BLS"
  patientTypes: text("patient_types").array().default(sql`'{}'`), // Array matching PCR pathology options
  
  // CoAEMSP Leadership Competency Questions (Yes/No)
  sceneManagement: boolean("scene_management").notNull(), // Did the student successfully manage the scene as team leader?
  patientAssessment: boolean("patient_assessment").notNull(), // Did the student perform appropriate patient assessment(s)?
  medicalCareDirection: boolean("medical_care_direction").notNull(), // Did the student effectively direct medical care as team leader?
  transportDirection: boolean("transport_direction").notNull(), // Did the student appropriately direct transport decisions?
  minimalAssistance: boolean("minimal_assistance").notNull(), // Did the student function with minimal to no assistance from preceptor?
  
  // Calculated field - true if all competencies are met
  overallSuccess: boolean("overall_success").notNull(),
  
  comments: text("comments"),
  // Digital signature
  preceptorSignature: text("preceptor_signature").notNull(),
  submittedVia: text("submitted_via"), // "link" (QR code) or "student_device"
  
  // Timestamps
  completedAt: timestamp("completed_at").notNull().default(sql`now()`),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// One link per leadership call: the student shows it as a QR code, and it is used up once the preceptor submits
export const leadershipEvalLinks = pgTable("leadership_eval_links", {
  token: text("token").primaryKey(),
  scheduledShiftId: varchar("scheduled_shift_id").notNull().references(() => scheduledShifts.id, { onDelete: "cascade" }),
  evaluationId: varchar("evaluation_id").references(() => leadershipCallEvaluations.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
});

export const insertParamedicRequirementSchema = createInsertSchema(paramedicRequirements).omit({
  id: true,
  updatedAt: true,
});

export const insertAemtRequirementSchema = createInsertSchema(aemtRequirements).omit({
  id: true,
  updatedAt: true,
});

export const insertEmtRequirementSchema = createInsertSchema(emtRequirements).omit({
  id: true,
  updatedAt: true,
});

export const insertEmrRequirementSchema = createInsertSchema(emrRequirements).omit({
  id: true,
  updatedAt: true,
});

export const insertCohortSchema = createInsertSchema(cohorts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCohortRequirementSchema = createInsertSchema(cohortRequirements).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCohortInvitationSchema = createInsertSchema(cohortInvitations).omit({
  id: true,
  sentAt: true,
});

export const insertCohortStudentSchema = createInsertSchema(cohortStudents).omit({
  id: true,
  enrolledAt: true,
});

export const insertShiftSchema = createInsertSchema(shifts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  currentStudents: true, // This is managed by the system
});

// Shift types where students treat patients and owe PCRs
export const PATIENT_CARE_SHIFT_TYPES = ["clinical", "field", "capstone"];

// How the Isolated Skills policy ("hospital", "ambulance") names each kind of shift
const ISOLATED_SKILLS_SHIFT_GROUPS: Record<string, string> = { clinical: "hospital", field: "ambulance", capstone: "ambulance" };

/** Whether the admin's Isolated Skills policy lets students document isolated skills on this type of shift */
export function isolatedSkillsAllowed(settings: { enabled: boolean; allowedShiftTypes: string[] }, shiftType: string): boolean {
  return settings.enabled && settings.allowedShiftTypes.includes(ISOLATED_SKILLS_SHIFT_GROUPS[shiftType]);
}

// Enhanced shift schema for unified shift creation
export const unifiedShiftSchema = z.object({
  title: z.string().min(1, "Title is required"),
  location: z.string().min(1, "Location is required"),
  position: z.string().optional(),
  date: z.string().min(1, "Date is required"),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
  notes: z.string().optional(),
  shiftType: z.enum(["clinical", "field", "capstone", "lab"]).default("clinical"),
  // Lab-specific fields (optional for clinical/field shifts)
  labType: z.string().optional(),
  sessionType: z.string().optional(),
  skills: z.array(z.string()).optional(),
  certificationLevel: z.enum(["emr", "emt", "aemt", "paramedic"]).optional(),
  instructorId: z.string().optional(),
  // Capacity fields (studentSlots for clinical/field, maxStudents for lab)
  studentSlots: z.number().min(1).optional(),
  maxStudents: z.number().min(1).optional(),
});

export const insertRotationSchema = createInsertSchema(rotations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertScheduledShiftSchema = createInsertSchema(scheduledShifts).omit({
  id: true,
  scheduledAt: true,
  updatedAt: true,
});

export const insertSkillStepsSchema = createInsertSchema(skillSteps).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPatientCareReportSchema = createInsertSchema(patientCareReports).omit({
  id: true,
  submittedAt: true,
  reviewedAt: true,
  reviewSeenAt: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  callTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter the time as HH:MM"),
  patientAge: z.number().int().min(0).max(120),
});

export const insertIsolatedSkillsReportSchema = createInsertSchema(isolatedSkillsReports).omit({
  id: true,
  submittedAt: true,
  reviewedAt: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLeadershipCallEvaluationSchema = createInsertSchema(leadershipCallEvaluations).omit({
  id: true,
  completedAt: true,
  createdAt: true,
  updatedAt: true,
});

// Type exports
export type User = typeof users.$inferSelect;
export type ParamedicRequirement = typeof paramedicRequirements.$inferSelect;
export type AemtRequirement = typeof aemtRequirements.$inferSelect;
export type EmtRequirement = typeof emtRequirements.$inferSelect;
export type EmrRequirement = typeof emrRequirements.$inferSelect;
export type Cohort = typeof cohorts.$inferSelect;
export type CohortRequirement = typeof cohortRequirements.$inferSelect;
export type RequirementSet = typeof requirementSets.$inferSelect;
export type RequirementSetItem = typeof requirementSetItems.$inferSelect;
export type CohortInvitation = typeof cohortInvitations.$inferSelect;
export type CohortStudent = typeof cohortStudents.$inferSelect;
export type StudentLabCompletion = typeof studentLabCompletions.$inferSelect;
export type Shift = typeof shifts.$inferSelect;
export type Rotation = typeof rotations.$inferSelect;
export type ScheduledShift = typeof scheduledShifts.$inferSelect;
export type LabSession = typeof labSessions.$inferSelect;
export type LabSessionEnrollment = typeof labSessionEnrollments.$inferSelect;
export type SkillSteps = typeof skillSteps.$inferSelect;
export type PatientCareReport = typeof patientCareReports.$inferSelect;
export type IsolatedSkillsReport = typeof isolatedSkillsReports.$inferSelect;
export type PreceptorEvaluation = typeof preceptorEvaluations.$inferSelect;
export type LeadershipCallEvaluation = typeof leadershipCallEvaluations.$inferSelect;
export type SkillSuccessRate = typeof skillSuccessRates.$inferSelect;

export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertParamedicRequirement = z.infer<typeof insertParamedicRequirementSchema>;
export type InsertAemtRequirement = z.infer<typeof insertAemtRequirementSchema>;
export type InsertEmtRequirement = z.infer<typeof insertEmtRequirementSchema>;
export type InsertEmrRequirement = z.infer<typeof insertEmrRequirementSchema>;
export type InsertCohort = z.infer<typeof insertCohortSchema>;
export type InsertCohortRequirement = z.infer<typeof insertCohortRequirementSchema>;
export type InsertCohortInvitation = z.infer<typeof insertCohortInvitationSchema>;
export type InsertCohortStudent = z.infer<typeof insertCohortStudentSchema>;
export type InsertShift = z.infer<typeof insertShiftSchema>;
export type InsertRotation = z.infer<typeof insertRotationSchema>;
export type InsertScheduledShift = z.infer<typeof insertScheduledShiftSchema>;
export type InsertSkillSteps = z.infer<typeof insertSkillStepsSchema>;
export type InsertPatientCareReport = z.infer<typeof insertPatientCareReportSchema>;
export type InsertIsolatedSkillsReport = z.infer<typeof insertIsolatedSkillsReportSchema>;
export type InsertLeadershipCallEvaluation = z.infer<typeof insertLeadershipCallEvaluationSchema>;

// GEMSIS Reports: the PDF of each GEMSIS Elite report a student finishes in ImageTrend.
// Each approved one counts as one report toward its requirement on the file review form.
export const gemsisReports = pgTable("gemsis_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => users.id),
  cohortId: varchar("cohort_id").references(() => cohorts.id, { onDelete: "cascade" }),
  /** Which requirement it counts toward: "gemsis" or "capstone" */
  kind: text("kind").notNull().default("gemsis"),
  shiftId: varchar("shift_id").references(() => shifts.id),
  fileName: text("file_name").notNull(),
  /** Where the file is kept in file storage */
  fileUrl: text("file_url").notNull(),
  fileSize: integer("file_size"),
  /** A fingerprint of the file, so the same PDF can't be counted twice */
  sha256: text("sha256"),
  uploadedAt: timestamp("uploaded_at").notNull().default(sql`now()`),
  status: text("status").notNull().default("pending"), // "pending", "approved", "declined"
  /** The reviewer's note to the student */
  notes: text("notes"),
  reviewedBy: varchar("reviewed_by").references(() => users.id),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const insertGemsisReportSchema = createInsertSchema(gemsisReports).omit({
  id: true,
  uploadedAt: true,
  createdAt: true,
  updatedAt: true,
});

export type GemsisReport = typeof gemsisReports.$inferSelect;
export type InsertGemsisReport = z.infer<typeof insertGemsisReportSchema>;

export const insertStudentLabCompletionSchema = createInsertSchema(studentLabCompletions).omit({
  id: true,
  completedAt: true,
  updatedAt: true,
});

export const insertLabSessionSchema = createInsertSchema(labSessions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLabSessionEnrollmentSchema = createInsertSchema(labSessionEnrollments).omit({
  id: true,
  enrolledAt: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertStudentLabCompletion = z.infer<typeof insertStudentLabCompletionSchema>;
export type InsertLabSession = z.infer<typeof insertLabSessionSchema>;
export type InsertLabSessionEnrollment = z.infer<typeof insertLabSessionEnrollmentSchema>;

// Instructors table
export const instructors = pgTable("instructors", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: varchar("first_name").notNull(),
  lastName: varchar("last_name").notNull(),
  email: varchar("email").unique().notNull(),
  phone: varchar("phone").notNull(),
  certificationLevel: varchar("certification_level").notNull(), // EMR, EMT, AEMT, Paramedic
  status: varchar("status").default("active"), // active, inactive
  notes: text("notes"),
  // Their login is the row in users with this username, which holds the password
  username: varchar("username").unique(),
  password: varchar("password"), // no longer used; always empty
  hasLoginAccess: varchar("has_login_access").default("false"), // "true" or "false"
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertInstructorSchema = createInsertSchema(instructors).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertInstructor = z.infer<typeof insertInstructorSchema>;
export type Instructor = typeof instructors.$inferSelect;



// Site Evaluations table
export const siteEvaluations = pgTable("site_evaluations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  siteName: varchar("site_name").notNull(),
  evaluatorName: varchar("evaluator_name").notNull(),
  evaluatorType: varchar("evaluator_type").notNull(), // "student", "instructor", "preceptor"
  overallRating: integer("overall_rating").notNull(),
  learningOpportunities: integer("learning_opportunities").notNull(),
  preceptorQuality: integer("preceptor_quality").notNull(),
  equipmentQuality: integer("equipment_quality").notNull(),
  staffSupport: integer("staff_support").notNull(),
  clinicalExposure: integer("clinical_exposure").notNull(),
  comments: text("comments"),
  recommendations: text("recommendations"),
  wouldRecommend: boolean("would_recommend").notNull().default(true),
  submittedAt: timestamp("submitted_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertSiteEvaluationSchema = createInsertSchema(siteEvaluations).omit({
  id: true,
  submittedAt: true,
  createdAt: true,
  updatedAt: true,
});

export type SiteEvaluation = typeof siteEvaluations.$inferSelect;
export type InsertSiteEvaluation = z.infer<typeof insertSiteEvaluationSchema>;

// PCR Settings table for global policy configuration
export const pcrSettings = pgTable("pcr_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  enabled: boolean("enabled").notNull().default(true),
  timeLimit: varchar("time_limit").notNull().default("48"), // "24", "48", "72", "no_limit"
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  updatedBy: varchar("updated_by"), // admin user who made the change
});

export const isolatedSkillsSettings = pgTable("isolated_skills_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  enabled: boolean("enabled").notNull().default(true),
  allowedShiftTypes: text("allowed_shift_types").array().notNull().default(sql`'{"hospital"}'`), // Array of allowed clinical types: "hospital", "ambulance", "transport", "specialty"
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
  updatedBy: varchar("updated_by"), // admin user who made the change
});

export const labAssessmentSettings = pgTable("lab_assessment_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  enabled: boolean("enabled").notNull().default(false),
  inputMethod: varchar("input_method").notNull().default("instructor"), // "student", "instructor", "both"
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
  updatedBy: varchar("updated_by"), // admin user who made the change
});

// Signup Windows (controls when students can sign up for shifts)
export const signupWindows = pgTable("signup_windows", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  cohortIds: text("cohort_ids").array().notNull(), // Array of cohort IDs that can use this window
  windowStart: timestamp("window_start").notNull(), // When students can start signing up
  windowEnd: timestamp("window_end").notNull(), // When signup window closes
  shiftsAvailableFrom: date("shifts_available_from").notNull(), // Earliest shift date available
  shiftsAvailableTo: date("shifts_available_to").notNull(), // Latest shift date available
  maxSignupsPerStudent: integer("max_signups_per_student").notNull().default(3),
  allowModifications: boolean("allow_modifications").notNull().default(true), // Can students modify their signups
  requireApproval: boolean("require_approval").notNull().default(false), // Do signups need admin approval
  isActive: boolean("is_active").notNull().default(true),
  restrictions: text("restrictions"), // Additional eligibility requirements
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const insertPcrSettingsSchema = createInsertSchema(pcrSettings).omit({
  id: true,
  updatedAt: true,
});

// PCR Completion Tracking table
export const pcrCompletions = pgTable("pcr_completions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  shiftId: varchar("shift_id").notNull().references(() => shifts.id),
  studentId: varchar("student_id").notNull().references(() => users.id),
  deadline: timestamp("deadline").notNull(), // When the PCR must be completed
  completedAt: timestamp("completed_at"), // When the PCR was actually completed
  status: text("status").notNull().default("pending"), // "pending", "completed", "overdue"
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// PCR Requirement Mappings table
export const pcrRequirementMappings = pgTable("pcr_requirement_mappings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  pcrFieldType: text("pcr_field_type").notNull(), // 'pathology' or 'intervention'
  pcrFieldValue: text("pcr_field_value").notNull(), // e.g., 'cardiac-arrest', 'endotracheal-intubation'
  requirementCategory: text("requirement_category").notNull(), // e.g., 'cardiac_skills', 'airway_skills'
  requirementSubcategory: text("requirement_subcategory"), // specific requirement within category
  certificationLevels: text("certification_levels").array().default(sql`'{"emr", "emt", "aemt", "paramedic"}'`),
  pointsAwarded: integer("points_awarded").notNull().default(1),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// PCR Requirement Completions table
export const pcrRequirementCompletions = pgTable("pcr_requirement_completions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  pcrCompletionId: varchar("pcr_completion_id").notNull().references(() => pcrCompletions.id),
  studentId: varchar("student_id").notNull().references(() => users.id),
  requirementCategory: text("requirement_category").notNull(),
  requirementSubcategory: text("requirement_subcategory"),
  pcrFieldValue: text("pcr_field_value").notNull(),
  pointsAwarded: integer("points_awarded").notNull().default(1),
  completedAt: timestamp("completed_at").notNull().default(sql`now()`),
});

export const insertSignupWindowSchema = createInsertSchema(signupWindows).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type PcrSettings = typeof pcrSettings.$inferSelect;
export type InsertPcrSettings = z.infer<typeof insertPcrSettingsSchema>;

// PCR Completion Tracking Types
export const insertPcrCompletionSchema = createInsertSchema(pcrCompletions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type PcrCompletion = typeof pcrCompletions.$inferSelect;
export type InsertPcrCompletion = z.infer<typeof insertPcrCompletionSchema>;

// PCR Requirement Integration Types
export const insertPcrRequirementMappingSchema = createInsertSchema(pcrRequirementMappings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPcrRequirementCompletionSchema = createInsertSchema(pcrRequirementCompletions).omit({
  id: true,
  completedAt: true,
});

export type PcrRequirementMapping = typeof pcrRequirementMappings.$inferSelect;
export type InsertPcrRequirementMapping = z.infer<typeof insertPcrRequirementMappingSchema>;
export type PcrRequirementCompletion = typeof pcrRequirementCompletions.$inferSelect;
export type InsertPcrRequirementCompletion = z.infer<typeof insertPcrRequirementCompletionSchema>;

export type SignupWindow = typeof signupWindows.$inferSelect;
export type InsertSignupWindow = z.infer<typeof insertSignupWindowSchema>;

// Isolated Skills Settings Types
export const insertIsolatedSkillsSettingsSchema = createInsertSchema(isolatedSkillsSettings).omit({
  id: true,
  updatedAt: true,
});

export type IsolatedSkillsSettings = typeof isolatedSkillsSettings.$inferSelect;
export type InsertIsolatedSkillsSettings = z.infer<typeof insertIsolatedSkillsSettingsSchema>;

// Lab Assessment Settings Types
export const insertLabAssessmentSettingsSchema = createInsertSchema(labAssessmentSettings).omit({
  id: true,
  updatedAt: true,
});

export type LabAssessmentSettings = typeof labAssessmentSettings.$inferSelect;
export type InsertLabAssessmentSettings = z.infer<typeof insertLabAssessmentSettingsSchema>;

// New enrollment system types
export type CurrentEnrollment = typeof currentEnrollments.$inferSelect;
export type InsertCurrentEnrollment = typeof currentEnrollments.$inferInsert;
export type EnrollmentHistory = typeof enrollmentHistory.$inferSelect;
export type InsertEnrollmentHistory = typeof enrollmentHistory.$inferInsert;

// Student Progress Tracking Types
export const insertStudentCompletionSchema = createInsertSchema(studentCompletions).omit({
  id: true,
  completedAt: true,
  createdAt: true,
  updatedAt: true,
});

export const insertStudentProgressSummarySchema = createInsertSchema(studentProgressSummary).omit({
  studentId: true,
  lastUpdated: true,
});

export type StudentCompletion = typeof studentCompletions.$inferSelect;
export type InsertStudentCompletion = z.infer<typeof insertStudentCompletionSchema>;
export type StudentProgressSummary = typeof studentProgressSummary.$inferSelect;
export type InsertStudentProgressSummary = z.infer<typeof insertStudentProgressSummarySchema>;

// Requests from EMS programs that want to use RECAP (public Program Registration page)
export const programRegistrations = pgTable("program_registrations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  institutionName: text("institution_name").notNull(),
  programType: text("program_type").notNull(),
  certificationLevels: text("certification_levels").array().notNull(),
  studentsPerYear: integer("students_per_year"),
  contactName: text("contact_name").notNull(),
  contactTitle: text("contact_title").notNull(),
  contactEmail: text("contact_email").notNull(),
  contactPhone: text("contact_phone").notNull(),
  streetAddress: text("street_address").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  zipCode: text("zip_code").notNull(),
  features: text("features").array().notNull(),
  notes: text("notes"),
  status: text("status").notNull().default("new"), // new, contacted, onboarded, declined
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export type ProgramRegistrationRecord = typeof programRegistrations.$inferSelect;
