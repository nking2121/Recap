/** Skills students document on shifts, in a PCR or as an isolated skill. Both credit the same total. */
export interface ShiftSkill {
  value: string;
  label: string;
  group: ShiftSkillGroup;
  /** The clinical total a successful attempt counts toward; null when no state form or requirement tracks it */
  credit: string | null;
  fields: { key: string; label: string; placeholder: string }[];
}

export const SHIFT_SKILL_GROUPS = ["Cardiac Skills", "Airway Skills", "IV/IO/Blood Draw Skills", "Medications"] as const;
export type ShiftSkillGroup = (typeof SHIFT_SKILL_GROUPS)[number];

const field = (key: string, label: string, placeholder: string) => ({ key, label, placeholder });
const medication = (value: string, label: string, credit: string, drugs: string, doses: string): ShiftSkill => ({
  value, label, credit, group: "Medications",
  fields: [field("medication", "Medication", drugs), field("dose", "Dose", doses)],
});

// Saved PCRs record a skill by its label, so do not rename one without updating them
export const SHIFT_SKILLS: ShiftSkill[] = [
  { value: "chest-compressions", label: "Chest Compressions", group: "Cardiac Skills", credit: "chest_compressions", fields: [] },
  { value: "defibrillation", label: "Defibrillation", group: "Cardiac Skills", credit: "defibrillation", fields: [
    field("energy", "Energy (J)", "120, 150, 200, etc."),
    field("shocks", "# of Shocks", "1, 2, 3, etc."),
    field("outcome", "Outcome", "ROSC, no change, etc."),
  ] },
  { value: "synchronized-cardioversion", label: "Synchronized Cardioversion", group: "Cardiac Skills", credit: "synchronized_cardioversion", fields: [
    field("energy", "Energy (J)", "50, 100, 200, etc."),
    field("rhythm", "Rhythm", "A-fib, A-flutter, etc."),
  ] },
  { value: "transcutaneous-pacing", label: "Transcutaneous Pacing", group: "Cardiac Skills", credit: "transcutaneous_pacing", fields: [
    field("rate", "Rate (bpm)", "60, 80, 100, etc."),
    field("current", "Current (mA)", "50, 100, 150, etc."),
  ] },
  { value: "ekg", label: "EKG", group: "Cardiac Skills", credit: null, fields: [
    field("rhythm", "Rhythm", "NSR, A-fib, V-tach, etc."),
    field("rate", "Rate", "80, 120, etc."),
  ] },
  { value: "12-lead-ekg", label: "12-Lead EKG", group: "Cardiac Skills", credit: null, fields: [
    field("rhythm", "Rhythm", "NSR, A-fib, V-tach, etc."),
    field("rate", "Rate", "80, 120, etc."),
    field("findings", "Findings", "ST elevation, T wave inversion, etc."),
  ] },

  { value: "endotracheal-intubation", label: "Endotracheal Intubation", group: "Airway Skills", credit: "endotracheal_intubation", fields: [
    field("size", "Tube Size", "6.0, 7.0, 8.0, etc."),
    field("depth", "Depth (cm)", "21, 23, 25, etc."),
    field("attempts", "# of Attempts", "1, 2, 3, etc."),
  ] },
  { value: "supraglottic-airway", label: "Supraglottic Airway", group: "Airway Skills", credit: "supraglottic_airway", fields: [
    field("type", "Type", "King LT, i-gel, etc."),
    field("size", "Size", "3, 4, 5, etc."),
  ] },
  { value: "needle-decompression", label: "Needle Decompression", group: "Airway Skills", credit: "needle_decompression", fields: [
    field("location", "Location", "2nd ICS, 3rd ICS, etc."),
    field("needle-size", "Needle Size", "14g, 16g, etc."),
  ] },
  { value: "cricothyrotomy", label: "Cricothyrotomy", group: "Airway Skills", credit: "cricothyrotomy", fields: [] },
  { value: "endotracheal-suction", label: "Endotracheal Suction", group: "Airway Skills", credit: "endotracheal_suctioning", fields: [] },
  { value: "fbao-removal", label: "FBAO Removal with McGill Forceps", group: "Airway Skills", credit: "fbao_removal_magill_forceps", fields: [] },
  { value: "waveform-capnography", label: "Waveform Capnography", group: "Airway Skills", credit: "waveform_capnography", fields: [
    field("etco2", "EtCO2 (mmHg)", "35, 40, 45, etc."),
  ] },
  { value: "ppv-bvm", label: "PPV with BVM", group: "Airway Skills", credit: "ppv_with_bvm", fields: [] },

  { value: "iv-access", label: "IV Access", group: "IV/IO/Blood Draw Skills", credit: "iv_access", fields: [
    field("gauge", "Gauge", "18, 20, 22, etc."),
    field("location", "Location", "AC, hand, etc."),
    field("attempts", "# of Attempts", "1, 2, 3, etc."),
  ] },
  { value: "io-access", label: "IO Access", group: "IV/IO/Blood Draw Skills", credit: "io_access", fields: [
    field("location", "Location", "Tibia, humerus, etc."),
    field("needle-size", "Needle Size", "15mm, 25mm, etc."),
  ] },
  { value: "venous-blood-sampling", label: "Venous Blood Sampling", group: "IV/IO/Blood Draw Skills", credit: "venous_blood_sampling_labs", fields: [
    field("tubes", "Tubes", "Red, purple, etc."),
    field("amount", "Amount (mL)", "5, 10, etc."),
  ] },

  medication("iv-bolus-medication", "IV Bolus Medication", "iv_bolus_medication", "Epi, Amiodarone, etc.", "1mg, 300mg, etc."),
  medication("iv-infusion-medication", "IV Infusion Medication", "iv_infusion_medication", "Dopamine, Dobutamine, etc.", "5mcg/kg/min, 10mcg/kg/min, etc."),
  { value: "im-injection", label: "IM Injection", group: "Medications", credit: "im_injection", fields: [
    field("medication", "Medication", "EpiPen, Glucagon, etc."),
    field("dose", "Dose", "0.3mg, 1mg, etc."),
    field("location", "Location", "Deltoid, vastus lateralis, etc."),
  ] },
  medication("intranasal-medication", "Intranasal Medication", "intranasal_medication", "Naloxone, Midazolam, etc.", "2mg, 5mg, etc."),
  medication("intraosseous-medication", "Intraosseous Medication", "intraosseous_medication", "Epi, Atropine, etc.", "1mg, 0.5mg, etc."),
  medication("subcutaneous", "Sub-Cutaneous", "other_medication_admin", "Insulin, etc.", "10 units, etc."),
  medication("oral", "Oral", "other_medication_admin", "Aspirin, etc.", "324mg, etc."),
  medication("rectal", "Rectal", "other_medication_admin", "Diazepam, etc.", "5mg, 10mg, etc."),
  medication("sub-lingual", "Sub-Lingual", "other_medication_admin", "Nitroglycerin, etc.", "0.4mg, etc."),
  medication("transdermal", "Transdermal", "other_medication_admin", "Nitroglycerin patch, etc.", "0.2mg/hr, etc."),
];

/** Finds a skill by its value, as isolated skills save it, or its label, as PCRs do */
export const findShiftSkill = (name: string): ShiftSkill | undefined =>
  SHIFT_SKILLS.find(skill => skill.value === name || skill.label === name);

/** One skill performed on a patient, as saved in a PCR's interventions */
export interface PcrIntervention {
  category: string;
  type: string;
  details: Record<string, string>;
  /** Missing on PCRs from before the question was asked; those count as successful */
  successful?: boolean;
}
