import JSZip from "jszip";
import { readFile } from "fs/promises";
import path from "path";
import { COURSE_TYPES } from "@shared/schema";
import { getStateForm, printedItems } from "@shared/stateForms";
import { fillOfficialForm, type Cells, type CellValue, type FormInputs } from "./officialForm";

// The state's own Excel files. Their minimums are the state's and intentionally differ from our
// cohort requirements, so they are never changed here. The one exception is the EMT optional skills.
const FORMS_FOLDER = path.resolve(process.cwd(), "server/templates/state-forms");

type CourseType = (typeof COURSE_TYPES)[number];

interface StateForm {
  file: string;
  /** Entries in the state's file that must not appear on a student's form, such as leftover samples */
  clear?: Record<string, string[]>;
  inputs: (p: any, info: StudentInfo) => FormInputs;
}

interface StudentInfo {
  name: string;
  oemsId: string;
  courseApprovalNumber: string;
  programName: string;
  completionDate: string;
  coordinator: string;
}

const n = (v: any) => Number(v) || 0;
// For items RECAP may not be tracking: leave the box empty for hand entry instead of claiming zero
const orBlank = (v: any) => n(v) || null;

/** Consecutive rows of one column, top to bottom. null leaves that row blank. */
const rows = (column: string, first: number, values: CellValue[]): Cells =>
  Object.fromEntries(values.map((v, i) => [`${column}${first + i}`, v]));

const infoCells = (info: StudentInfo): Cells => ({
  J7: info.name,
  J8: info.oemsId,
  J9: info.courseApprovalNumber,
  J10: info.programName,
  J11: info.completionDate,
  J12: info.coordinator,
});

// The forms count completed skills as successes, so only failed attempts are entered
function unsuccessful(p: any, skill: string): number | null {
  const rate = p.successRates?.[skill];
  return n(rate?.totalAttempts) > 0 ? n(rate.totalAttempts) - n(rate.successfulAttempts) : null;
}

const ambulanceHours = (p: any) => n(p.fieldEMSHours) - n(p.mfrHours);
const obSimulations = (p: any) =>
  n(p.uncomplicatedOBDelivery) + n(p.complicatedOBDeliveryProlapsedCord) + n(p.complicatedOBDeliveryBreechDelivery);

// ── Paramedic forms ──

/** Hours, team leads, ages and pathologies: the same cells on both paramedic forms */
const paramedicLeftSide = (p: any): Cells => ({
  H21: n(p.totalClinicalHours), // every hospital department; the form has no other clinical row
  H22: orBlank(p.mfrHours),
  H23: ambulanceHours(p),
  H24: n(p.fieldInternshipHours),
  H32: orBlank(p.successfullyLedALSCalls),
  ...rows("H", 39, [
    n(p.neonateContacts), n(p.infantContacts), n(p.toddlerContacts), n(p.preschoolContacts),
    n(p.schoolAgedContacts) - n(p.preschoolContacts), // our school-aged total includes preschool
    n(p.adolescentContacts),
  ]),
  ...rows("H", 46, [n(p.adultContacts), n(p.geriatricContacts)]),
  ...rows("H", 54, [
    n(p.cardiacArrestContacts), n(p.cardiacDysrhythmiaContacts), n(p.cardiacPathoContacts),
    n(p.distressedNeonateContacts), n(p.neuroPathoContacts), n(p.obDeliveryContacts),
    n(p.otherMedicalContacts), n(p.psychiatricContacts), n(p.respiratoryPathoContacts),
    n(p.traumaContacts),
  ]),
});

/** Defibrillation through IM injection */
const paramedicSkills = (p: any) => [
  n(p.defibrillation), n(p.synchronizedCardioversion), n(p.transcutaneousPacing), n(p.ppvWithBVM),
  n(p.chestCompressions), n(p.endotrachealIntubation), n(p.supraglotticAirway),
  n(p.endotrachealSuction), n(p.fbaoRemovalMcGillForceps), n(p.cricothyrotomy),
  n(p.needleDecompression), n(p.ivAccess), n(p.ioAccess), n(p.ivBolusMedication),
  n(p.ivInfusionMedication), n(p.imInjection),
];

/** Intravenous access through chest compressions */
const paramedicLabSkills = (p: any) => [
  n(p.establishingIntravenousAccess), n(p.administeringIVInfusionMedication),
  n(p.administeringIVBolusMedication), n(p.administeringIMInjection),
  n(p.establishingIntraosseousAccess), n(p.performingPPVWithBVM),
  n(p.performingOralEndotrachealSuctioning), n(p.performingFBAORemovalMagillForceps),
  n(p.performingCricothyrotomy), n(p.insertingSupraglotticAirway),
  n(p.performingNeedleDecompressionChest), n(p.performingSynchronizedCardioversion),
  n(p.performingDefibrillation), n(p.performingTranscutaneousPacing),
  n(p.performingChestCompressions),
];

const paramedicSimulations = (p: any) => [
  n(p.traumaSimulationPeds), n(p.traumaSimulationAdult), n(p.psychiatricSimulation),
  n(p.complicatedOBDeliveryProlapsedCord), n(p.complicatedOBDeliveryBreechDelivery),
  n(p.distressedNeonateSimulation), n(p.cardiacComplaintSimulation), n(p.cardiacArrestSimulation),
  n(p.strokeSimulationGeriatric), n(p.respiratorySimulationPeds), n(p.respiratorySimulationGeriatric),
  n(p.sepsisSimulationGeriatric), n(p.behavioralSimulation), n(p.uncomplicatedOBDelivery),
  n(p.cardiacDysrhythmiaSimulation), n(p.neurologicalSimulation), n(p.respiratorySimulation),
  n(p.otherMedicalSimulation),
];

/** "Simulations" column of Additional Requirements, cardiac arrest through IV infusion */
const paramedicCombined = (p: any) => [
  n(p.cardiacArrestSimulation), n(p.distressedNeonateSimulation), obSimulations(p),
  n(p.performingDefibrillation), n(p.performingSynchronizedCardioversion),
  n(p.performingTranscutaneousPacing), n(p.performingPPVWithBVM), n(p.performingChestCompressions),
  n(p.endotrachealIntubationSimulation),
  n(p.insertingSupraglotticAirway), n(p.performingOralEndotrachealSuctioning),
  n(p.performingFBAORemovalMagillForceps), n(p.performingCricothyrotomy),
  n(p.performingNeedleDecompressionChest), n(p.establishingIntraosseousAccess),
  n(p.administeringIVInfusionMedication),
];

const paramedicUnsuccessful = (p: any) =>
  ["iv_access", "iv_bolus_medication", "endotracheal_intubation"].map(skill => unsuccessful(p, skill));

// ── AEMT forms ──

/** Hours, ages and pathologies: the same cells on both AEMT forms */
const aemtLeftSide = (p: any): Cells => ({
  ...rows("H", 20, [ambulanceHours(p), orBlank(p.mfrHours), n(p.totalClinicalHours), n(p.fieldInternshipHours)]),
  ...rows("H", 34, [n(p.totalPediatricContacts), n(p.adultContacts), n(p.geriatricContacts)]),
  ...rows("H", 43, [
    n(p.cardiacArrestContacts), n(p.cardiacPathoContacts), n(p.distressedNeonateContacts),
    n(p.neuroPathoContacts), n(p.obDeliveryContacts), n(p.otherMedicalContacts),
    n(p.psychiatricContacts), n(p.respiratoryPathoContacts), n(p.traumaContacts),
  ]),
});

/** Defibrillation through other medications; the next row is the form's medication total */
const aemtSkillsBeforeTotal = (p: any) => [
  n(p.defibrillation), n(p.ppvWithBVM), n(p.chestCompressions), n(p.endotrachealSuction),
  n(p.imInjection), n(p.intranasalMedication), n(p.intraosseousMedication), n(p.ivBolusMedication),
  n(p.otherMedicationAdmin),
];
const aemtSkillsAfterTotal = (p: any) => [
  n(p.ivAccess), n(p.ioAccess), orBlank(p.gemsisPcrs), n(p.supraglotticAirway),
  n(p.venousBloodSamplingLabs), n(p.waveformCapnography), orBlank(p.successfullyLedALSCalls),
];

const aemtLabs = (p: any): Cells => ({
  ...rows("R", 23, [
    n(p.insertingSupraglotticAirway), n(p.performingOralEndotrachealSuctioning),
    n(p.endTidalCO2WaveformCapnography), n(p.settingUpIVFluidAdministrationSet),
    n(p.establishingIntravenousAccess), n(p.establishingIntraosseousAccess), n(p.assemblingPreloads),
    n(p.drawFromAmpuleOrVial), n(p.administeringIntranasalMedication), n(p.administeringIMInjection),
    n(p.administeringSQInjections), n(p.administeringIVBolusMedication),
  ]),
  ...rows("P", 47, [
    n(p.cardiacArrestSimulation), n(p.distressedNeonateSimulation), obSimulations(p),
    // On the combo form, EMT defibrillation is the same skill
    n(p.performingDefibrillation) + n(p.defibrillationAutomatedOrSemiAutomated),
    n(p.performingPPVWithBVM), n(p.performingChestCompressions),
    n(p.performingOralEndotrachealSuctioning), n(p.administeringIMInjection),
    n(p.administeringIntranasalMedication),
    n(p.intraosseousMedicationSimulation),
    n(p.administeringIVBolusMedication),
    n(p.otherMedicationSimulation),
    n(p.establishingIntravenousAccess), n(p.establishingIntraosseousAccess), n(p.insertingSupraglotticAirway),
    n(p.venousBloodSamplingSimulation),
    n(p.endTidalCO2WaveformCapnography),
  ]),
});

/** Totals for one section of the 2023 EMT form, in the order it lists them */
const emtSection = (p: any, id: "labSkills" | "simulations") =>
  printedItems(getStateForm({ type: "emt" }), id).map(item => n(p[item.progress[0]]));

/** Pediatric, adult and geriatric scenarios: the same nine on the EMT and AEMT forms */
const scenarios = (p: any) => emtSection(p, "simulations");
const emtLabs = (p: any): Cells => rows("R", 23, emtSection(p, "labSkills"));

/** Completed optional skills. The form itself copies the ones that are also required, and the rest stay blank until done. */
const emtOptionalLabs = (p: any): Cells => rows("R", 20,
  getStateForm({ type: "emt" }).sections.find(section => section.id === "optional")!.items
    .map(item => item.copied ? null : orBlank(p[item.progress[0]])));

const STATE_FORMS: Record<CourseType, StateForm> = {
  "2024 AEMT/Paramedic Combo": {
    file: "2024-aemt-paramedic.xlsx",
    inputs: (p, info) => ({
      "PMDC File Review": {
        ...infoCells(info),
        ...paramedicLeftSide(p),
        ...rows("R", 21, [
          ...paramedicSkills(p),
          n(p.intranasalMedication), n(p.intraosseousMedication), n(p.otherMedicationAdmin),
          n(p.venousBloodSamplingLabs), n(p.waveformCapnography), orBlank(p.gemsisPcrs),
        ]),
        ...rows("R", 53, paramedicUnsuccessful(p)),
      },
      "PMCD & AEMT Required Labs": {
        ...rows("R", 23, [
          ...paramedicLabSkills(p),
          n(p.endTidalCO2WaveformCapnography), n(p.settingUpIVFluidAdministrationSet), n(p.assemblingPreloads),
          n(p.drawFromAmpuleOrVial), n(p.administeringIntranasalMedication), n(p.administeringSQInjections),
        ]),
        ...rows("R", 54, paramedicSimulations(p)),
        ...rows("P", 81, [
          ...paramedicCombined(p),
          n(p.administeringIMInjection), n(p.administeringIntranasalMedication),
          n(p.intraosseousMedicationSimulation), n(p.otherMedicationSimulation), n(p.venousBloodSamplingSimulation),
          n(p.endTidalCO2WaveformCapnography),
        ]),
      },
    }),
  },

  "2023 Paramedic": {
    file: "2023-paramedic.xlsx",
    clear: { "PMDC File Review": ["J7"], "PMCD Required Labs": ["R26"] },
    inputs: (p, info) => ({
      "PMDC File Review": {
        ...infoCells(info),
        ...paramedicLeftSide(p),
        ...rows("R", 21, [...paramedicSkills(p), orBlank(p.gemsisPcrs)]),
        ...rows("R", 47, paramedicUnsuccessful(p)),
      },
      "PMCD Required Labs": {
        ...rows("R", 23, paramedicLabSkills(p)),
        ...rows("R", 48, paramedicSimulations(p)),
        ...rows("P", 75, paramedicCombined(p)),
      },
    }),
  },

  "2023 EMT": {
    file: "2023-emt.xlsx",
    // The state prints minimums beside the optional skills by mistake: nothing on that tab is required
    clear: { "EMT Optional Labs": ["L", "N"].flatMap(column => Array.from({ length: 98 }, (_, i) => `${column}${20 + i}`)) },
    // Vital signs and transports are not recorded in RECAP, so they stay blank
    inputs: (p, info) => ({
      "EMT Terminal Competency Form": infoCells(info),
      "EMT File Review": {
        P23: orBlank(p.gemsisPcrs), // approved GEMSIS reports
        ...rows("G", 21, [
          ambulanceHours(p) + n(p.fieldInternshipHours), // the EMT form has no capstone row
          orBlank(p.mfrHours), n(p.totalClinicalHours),
        ]),
        ...rows("G", 32, [n(p.totalPediatricContacts), n(p.adultContacts), n(p.geriatricContacts)]),
        ...rows("P", 29, scenarios(p)),
      },
      "EMT Required Labs": emtLabs(p),
      "EMT Optional Labs": emtOptionalLabs(p),
    }),
  },

  "2023 AEMT": {
    file: "2023-aemt.xlsx",
    clear: { "EMT Required Labs": ["L22", "L23"] },
    inputs: (p, info) => ({
      "AEMT Terminal Competency Form": infoCells(info),
      "AEMT File Review": {
        J7: info.name, // the only heading this form does not copy from its first tab
        ...aemtLeftSide(p),
        ...rows("R", 20, aemtSkillsBeforeTotal(p)),
        ...rows("R", 30, aemtSkillsAfterTotal(p)),
        ...rows("R", 47, scenarios(p)),
        ...rows("H", 57, [unsuccessful(p, "iv_access"), unsuccessful(p, "supraglottic_airway")]),
      },
      "AEMT Required Labs": aemtLabs(p),
    }),
  },

  "2024 EMT/AEMT Combo": {
    file: "2024-emt-aemt.xlsx",
    // Vital signs and transports are not recorded in RECAP, so they stay blank
    inputs: (p, info) => ({
      "EMT & AEMT TCF": infoCells(info),
      "EMT & AEMT File Review": {
        ...aemtLeftSide(p),
        ...rows("R", 22, aemtSkillsBeforeTotal(p)),
        ...rows("R", 32, aemtSkillsAfterTotal(p)),
        ...rows("H", 57, scenarios(p)),
        ...rows("R", 49, [unsuccessful(p, "iv_access"), unsuccessful(p, "supraglottic_airway")]),
      },
      "AEMT Required Labs": aemtLabs(p),
      "EMT Required Labs": emtLabs(p),
    }),
  },
};

export const hasStateForm = (courseType: unknown): courseType is CourseType =>
  COURSE_TYPES.includes(courseType as CourseType);

function formatDate(value: any): string {
  const iso = String(value ?? "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return iso ? `${iso[2]}/${iso[3]}/${iso[1]}` : String(value ?? "");
}

const studentName = (student: any): string =>
  [student.firstName, student.lastName].filter(Boolean).join(" ") || student.name || student.username || "";

/**
 * Fills in the state form that goes with the cohort's course type.
 * One student gives the official workbook; several give a zip with one workbook each.
 */
export async function generateStateFileReview(
  students: any[],
  cohort: any,
  getProgress: (studentId: string, cohortId: string) => Promise<any>
): Promise<{ data: Buffer; extension: "xlsx" | "zip" }> {
  if (!hasStateForm(cohort?.courseType)) throw new Error(`No state form for course type "${cohort?.courseType}"`);
  const form = STATE_FORMS[cohort.courseType as CourseType];
  const template = await readFile(path.join(FORMS_FOLDER, form.file));

  const fill = async (student: any) => {
    // Let failures stop the report: zeros on an official form would look like real data
    const progress = (await getProgress(student.id, cohort.id ?? "")) ?? {};
    return fillOfficialForm(template, form.inputs(progress, {
      name: studentName(student),
      oemsId: cohort.oemsIdNumber ?? "",
      courseApprovalNumber: cohort.courseApprovalNumber ?? "",
      programName: cohort.name ?? "",
      completionDate: formatDate(cohort.endDate),
      coordinator: cohort.courseCoordinator ?? "",
    }), form.clear);
  };

  if (students.length === 1) return { data: await fill(students[0]), extension: "xlsx" };

  const zip = new JSZip();
  const used = new Set<string>();
  for (const student of students) {
    const { firstName, lastName } = student;
    const base = (lastName ? [lastName, firstName].filter(Boolean).join(", ") : studentName(student))
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, "-").trim() || "Student";
    let label = base;
    for (let k = 2; used.has(label.toLowerCase()); k++) label = `${base} ${k}`;
    used.add(label.toLowerCase());
    zip.file(`${label} - State File Review.xlsx`, await fill(student));
  }
  return { data: await zip.generateAsync({ type: "nodebuffer" }), extension: "zip" };
}
