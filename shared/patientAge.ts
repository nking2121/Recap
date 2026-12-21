export const AGE_UNITS = ["years", "months"] as const;
export type AgeUnit = (typeof AGE_UNITS)[number];

/** Why an age can't be used, or "". Zero years is refused because it can't tell a newborn from an older baby. */
export function patientAgeProblem(age: number, unit: AgeUnit): string {
  if (unit === "years" && age === 0) return "For a baby under 1 year old, choose Months";
  if (unit === "months" && age > 36) return "Over 36 months, choose Years";
  return age < 0 || age > 120 ? "Check the age" : "";
}

/** Such as "40yr" or "9 months" */
export function describeAge({ patientAge, patientAgeUnit }: { patientAge?: number | null; patientAgeUnit?: string | null }): string {
  if (patientAge === null || patientAge === undefined) return "Age unknown";
  if (patientAgeUnit !== "months") return `${patientAge}yr`;
  return patientAge === 0 ? "Under 1 month" : `${patientAge} month${patientAge === 1 ? "" : "s"}`;
}

/** The age group on the progress report that a patient counts toward */
export function ageGroup(age: number, unit: string): string {
  // The form's Infant is 1 month to 1 year, so a 12-month-old is still an infant; Toddler starts after that
  if (unit === "months" && age <= 12) return age === 0 ? "neonate_0_30_days" : "infant_1month_1year";
  const years = unit === "months" ? Math.floor(age / 12) : age;
  // Only PCRs from before months could be chosen have an age of zero years
  if (years === 0) return "neonate_0_30_days";
  if (years <= 2) return "toddler_1_2_years";
  if (years <= 5) return "preschool_3_5_years";
  if (years <= 12) return "school_aged_6_12_years";
  if (years <= 18) return "adolescent_13_18_years";
  if (years <= 64) return "adult_19_64_years";
  return "geriatric_65_plus";
}
