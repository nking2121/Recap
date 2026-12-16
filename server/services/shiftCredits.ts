import { findShiftSkill, type PcrIntervention } from "@shared/shiftSkills";
import type { IsolatedSkillsReport, PatientCareReport } from "@shared/schema";

/** One thing a student's shift documentation counts toward */
export interface ShiftCredit {
  category: "skills" | "patient_assessment_pathology" | "patient_assessment_age";
  subcategory: string;
}

// The PCR form's pathology choices
const PATHOLOGY_CREDITS: Record<string, string> = {
  "cardiac-arrest": "cardiac_arrest",
  "cardiac-dysrhythmia": "cardiac_dysrhythmia",
  "cardiac-patho": "cardiac_patho",
  "distressed-neonate": "distressed_neonate",
  "neuro-patho": "neuro_patho",
  "ob-delivery": "ob_delivery",
  "other-medical": "other_medical",
  "psychiatric": "psychiatric",
  "respiratory-patho": "respiratory_patho",
  "trauma": "trauma",
};

function ageCategory(age: number): string {
  if (age <= 0.25) return "neonate_0_30_days";
  if (age <= 1) return "infant_1month_1year";
  if (age <= 2) return "toddler_1_2_years";
  if (age <= 5) return "preschool_3_5_years";
  if (age <= 12) return "school_aged_6_12_years";
  if (age <= 18) return "adolescent_13_18_years";
  if (age <= 64) return "adult_19_64_years";
  return "geriatric_65_plus";
}

function skillCredit(name: string): ShiftCredit[] {
  const credit = findShiftSkill(name)?.credit;
  return credit ? [{ category: "skills", subcategory: credit }] : [];
}

/** The patient's age and pathologies, and every successful skill. Doing a skill twice counts twice. */
export function pcrCredits(pcr: Pick<PatientCareReport, "patientAge" | "pathologyAssessment" | "interventions">): ShiftCredit[] {
  const interventions = Object.values((pcr.interventions ?? {}) as Record<string, PcrIntervention>);
  return [
    ...(pcr.patientAge === null ? [] : [{ category: "patient_assessment_age" as const, subcategory: ageCategory(pcr.patientAge) }]),
    ...(pcr.pathologyAssessment ?? [])
      .filter(pathology => pathology in PATHOLOGY_CREDITS)
      .map(pathology => ({ category: "patient_assessment_pathology" as const, subcategory: PATHOLOGY_CREDITS[pathology] })),
    ...interventions.filter(i => i.successful !== false).flatMap(i => skillCredit(i.type)),
  ];
}

export function isolatedSkillCredits(report: Pick<IsolatedSkillsReport, "skillName" | "competencyLevel">): ShiftCredit[] {
  return report.competencyLevel === "successful" ? skillCredit(report.skillName) : [];
}
