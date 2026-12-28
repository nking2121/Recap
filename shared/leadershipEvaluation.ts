import { z } from "zod";
import { PATHOLOGY_OPTIONS } from "./pathologies";

/** The CoAEMSP team leader questions. The call is passed only when every answer is Yes. */
export const LEADERSHIP_QUESTIONS = [
  { name: "sceneManagement", label: "Did the student successfully manage the scene as team leader?" },
  { name: "patientAssessment", label: "Did the student perform appropriate patient assessment(s)?" },
  { name: "medicalCareDirection", label: "Did the student effectively direct medical care as team leader?" },
  { name: "transportDirection", label: "Did the student appropriately direct transport decisions?" },
  { name: "minimalAssistance", label: "Did the student function with minimal to no assistance from the preceptor?" },
] as const;

export type LeadershipQuestion = typeof LEADERSHIP_QUESTIONS[number]["name"];

const answer = z.boolean({ required_error: "Choose Yes or No", invalid_type_error: "Choose Yes or No" });

export const leadershipEvaluationFormSchema = z.object({
  preceptorName: z.string().trim().min(1, "Enter your name").max(200),
  preceptorEmail: z.string().trim().email("Enter a valid email").or(z.literal("")).optional(),
  callType: z.enum(["ALS", "BLS"], { required_error: "Choose ALS or BLS", invalid_type_error: "Choose ALS or BLS" }),
  patientTypes: z.array(z.enum(PATHOLOGY_OPTIONS.map(option => option.value) as [string, ...string[]]))
    .min(1, "Choose at least one patient type"),
  sceneManagement: answer,
  patientAssessment: answer,
  medicalCareDirection: answer,
  transportDirection: answer,
  minimalAssistance: answer,
  comments: z.string().trim().max(2000).optional(),
  preceptorSignature: z.string().trim().min(1, "Please type your full name to sign").max(200),
});

export type LeadershipEvaluationFormData = z.infer<typeof leadershipEvaluationFormSchema>;

/** Passed when the preceptor answered Yes to every team leader question */
export const passedLeadership = (answers: Pick<LeadershipEvaluationFormData, LeadershipQuestion>) =>
  LEADERSHIP_QUESTIONS.every(question => answers[question.name] === true);

/** What the preceptor sees about the call they are evaluating */
export interface LeadershipRequest {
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

/** One finished evaluation, as the student and admins see it */
export interface LeadershipEvaluationSummary {
  id: string;
  callType: "ALS" | "BLS";
  patientTypes: string[];
  passed: boolean;
  preceptorName: string;
  preceptorEmail: string | null;
  comments: string | null;
  completedAt: string;
  /** The preceptor's Yes/No answer to each team leader question */
  answers: Record<LeadershipQuestion, boolean>;
  preceptorSignature: string;
  /** "link" (preceptor's phone) or "student_device" */
  submittedVia: string | null;
}
