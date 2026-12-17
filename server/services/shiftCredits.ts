import { ageGroup } from "@shared/patientAge";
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

function skillCredit(name: string): ShiftCredit[] {
  const credit = findShiftSkill(name)?.credit;
  return credit ? [{ category: "skills", subcategory: credit }] : [];
}

/** The patient's age and pathologies, and every successful skill. Doing a skill twice counts twice. */
export function pcrCredits(pcr: Pick<PatientCareReport, "patientAge" | "patientAgeUnit" | "pathologyAssessment" | "interventions">): ShiftCredit[] {
  const interventions = Object.values((pcr.interventions ?? {}) as Record<string, PcrIntervention>);
  return [
    ...(pcr.patientAge === null ? [] : [{ category: "patient_assessment_age" as const, subcategory: ageGroup(pcr.patientAge, pcr.patientAgeUnit) }]),
    ...(pcr.pathologyAssessment ?? [])
      .filter(pathology => pathology in PATHOLOGY_CREDITS)
      .map(pathology => ({ category: "patient_assessment_pathology" as const, subcategory: PATHOLOGY_CREDITS[pathology] })),
    ...interventions.filter(i => i.successful !== false).flatMap(i => skillCredit(i.type)),
  ];
}

export function isolatedSkillCredits(report: Pick<IsolatedSkillsReport, "skillName" | "competencyLevel">): ShiftCredit[] {
  return report.competencyLevel === "successful" ? skillCredit(report.skillName) : [];
}
