import { z } from "zod";

/** A Georgia EMS program asking to use RECAP. The page and the server check it with the same rules. */

export const PROGRAM_TYPES = [
  { value: "technical_college", label: "Technical College" },
  { value: "community_college", label: "Community or State College" },
  { value: "hospital_based", label: "Hospital-Based Program" },
  { value: "fire_department", label: "Fire Department" },
  { value: "ems_agency", label: "EMS Agency" },
  { value: "private_training", label: "Private Training Center" },
  { value: "other", label: "Other" },
] as const;

export const CERTIFICATION_LEVELS = [
  { value: "emr", label: "EMR", detail: "Emergency Medical Responder" },
  { value: "emt", label: "EMT", detail: "Emergency Medical Technician" },
  { value: "aemt", label: "AEMT", detail: "Advanced EMT" },
  { value: "paramedic", label: "Paramedic", detail: "Paramedic" },
] as const;

/** The parts of RECAP a program can choose. Clinical documentation is always included. */
export const PROGRAM_FEATURES = [
  { value: "clinical", label: "Clinical & Field Documentation", detail: "PCRs, preceptor evaluations, isolated skills and progress toward the Georgia state forms", included: true },
  { value: "labs", label: "Lab Skills & Simulations", detail: "Instructor lab evaluations, group skills and simulation tracking", included: false },
  { value: "scheduling", label: "Shift Scheduling", detail: "Clinical site calendar, student sign-ups and documentation deadlines", included: false },
] as const;

const levelValues = CERTIFICATION_LEVELS.map(l => l.value) as [string, ...string[]];
const typeValues = PROGRAM_TYPES.map(t => t.value) as [string, ...string[]];
const featureValues = PROGRAM_FEATURES.map(f => f.value) as [string, ...string[]];

const text = (label: string, max = 200) => z.string().trim().min(1, `Enter ${label}`).max(max);

export const programRegistrationSchema = z.object({
  institutionName: text("the program or school name"),
  programType: z.enum(typeValues, { message: "Choose a program type" }),
  certificationLevels: z.array(z.enum(levelValues)).min(1, "Choose at least one level"),
  studentsPerYear: z.string().trim().max(10).regex(/^\d*$/, "Enter a number").optional().default(""),

  contactName: text("your name", 120),
  contactTitle: text("your title", 120),
  contactEmail: z.string().trim().email("Enter a valid email address").max(200),
  contactPhone: z.string().trim().regex(/^[\d\s().+-]{10,20}$/, "Enter a phone number with area code"),

  streetAddress: text("the street address"),
  city: text("the city", 100),
  state: z.string().trim().length(2, "Use the 2-letter state code").toUpperCase(),
  zipCode: z.string().trim().regex(/^\d{5}(-\d{4})?$/, "Enter a 5-digit ZIP code"),

  features: z.array(z.enum(featureValues)).default(["clinical"]),
  notes: z.string().trim().max(2000).optional().default(""),

  // Left empty by people. Bots that fill every field are quietly ignored.
  website: z.string().optional().default(""),
});

export type ProgramRegistrationInput = z.input<typeof programRegistrationSchema>;
export type ProgramRegistration = z.output<typeof programRegistrationSchema>;
