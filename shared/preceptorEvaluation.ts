import { z } from "zod";

export const CLINICAL_RATINGS = [
  { value: 1, label: "Not Attempted" },
  { value: 2, label: "Needs Improvement" },
  { value: 3, label: "Competent" },
] as const;

export const PUNCTUALITY_STATEMENT = "Student arrived on time for shift and stayed for entire shift";

/** Rated with CLINICAL_RATINGS */
export const CLINICAL_AREAS = [
  {
    name: "patientInterview",
    label: "Patient Interview & History Gathering",
    description: "Student asked patient appropriate and necessary questions in order to provide patient care (SAMPLE, OPQRST)",
  },
  {
    name: "patientAssessment",
    label: "Patient Assessment",
    description: "Student performed appropriate patient assessments based on patient complaint",
  },
  {
    name: "clinicalSkills",
    label: "Clinical Skills Performance",
    description: "How well did student perform clinical skills? i.e. IV placement, medication administration, airway management",
  },
  {
    name: "fieldImpression",
    label: "Field Impression & Treatment Planning",
    description: "Student was able to form and voice a field impression and treatment plan",
  },
] as const;

/** Answered true or false */
export const CONDUCT_AREAS = [
  {
    name: "cooperation",
    label: "Cooperation",
    description: "Student showed eagerness to cooperate as a team member. Student was able to develop and maintain rapport with team members",
  },
  {
    name: "communication",
    label: "Communication",
    description: "Student was able to clearly communicate in various situations with patients, bystanders, crew, etc.",
  },
  {
    name: "preparedness",
    label: "Preparedness",
    description: "Student arrived prepared for clinical with the following: student badge, stethoscope, watch, pen, clinical forms, study material (for downtime)",
  },
  {
    name: "initiative",
    label: "Initiative",
    description: "Student showed enthusiasm for learning and improvement; took advantage of learning opportunities; helped clean and restock supplies without being prompted",
  },
  {
    name: "timeManagement",
    label: "Time Management",
    description: "Student arrived on time for shift and participated in truck check off (if applies); showed punctuality when completing tasks; used 'downtime' to its highest potential; completed entire shift and did not leave early",
  },
  {
    name: "appearance",
    label: "Appearance",
    description: "Student arrived in appropriate uniform, neat/pressed, clean and well maintained. Student presented with good personal hygiene and grooming",
  },
] as const;

const rating = z.number({ required_error: "Please choose a rating" }).int().min(1).max(3);
const trueFalse = z.boolean({ required_error: "Please choose True or False" });
const optionalText = z.string().trim().max(5000).optional();

/** What a preceptor fills in. The student, shift and date come from the link, never from the form. */
export const preceptorEvaluationFormSchema = z
  .object({
    preceptorName: z.string().trim().min(1, "Please enter your name").max(200),
    preceptorTitle: z.string().trim().max(200).optional(),
    preceptorEmail: z.string().trim().email("Please enter a valid email").optional().or(z.literal("")),
    punctualityComplete: trueFalse,
    patientInterview: rating,
    patientAssessment: rating,
    clinicalSkills: rating,
    fieldImpression: rating,
    cooperation: trueFalse,
    communication: trueFalse,
    preparedness: trueFalse,
    initiative: trueFalse,
    timeManagement: trueFalse,
    appearance: trueFalse,
    strengths: optionalText,
    areasForImprovement: optionalText,
    additionalComments: optionalText,
    contactCoordinator: z.boolean(),
    coordinatorPhoneNumber: z.string().trim().max(50).optional(),
    preceptorSignature: z.string().trim().min(1, "Please type your full name to sign").max(200),
  })
  .refine(data => !data.contactCoordinator || data.coordinatorPhoneNumber, {
    path: ["coordinatorPhoneNumber"],
    message: "Please enter a phone number so the coordinator can reach you",
  });

export type PreceptorEvaluationFormData = z.infer<typeof preceptorEvaluationFormSchema>;

/** "link": the QR code or an emailed link. "student_device": the student handed over their own device. */
export const SUBMITTED_VIA = ["link", "student_device"] as const;
export type SubmittedVia = (typeof SUBMITTED_VIA)[number];

/** What the person opening an evaluation link is shown about the shift */
export interface EvaluationRequest {
  studentName: string;
  level: string | null;
  shiftTitle: string;
  site: string;
  shiftDate: string;
  /** The preceptor on the shift, filled in for them; they can change it */
  preceptorName: string | null;
  preceptorEmail: string | null;
  submitted: boolean;
}

/** A shift with no evaluation yet. Includes shifts that have not ended. */
export interface UnevaluatedShift {
  scheduledShiftId: string;
  shiftId: string;
  studentId: string;
  studentName: string;
  shiftTitle: string;
  site: string;
  shiftDate: string;
  startTime: string;
  endTime: string;
  preceptorName: string | null;
  preceptorEmail: string | null;
}
