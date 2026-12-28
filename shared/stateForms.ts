// The items on Georgia OEMS's file review forms, worded as printed (server/templates/state-forms)
// except for the state's typos and a few wording choices, which are changed here and listed in scripts/check-state-forms.ts.
// The State File Review itself is filled in on the state's own files, so its wording is never changed.
// Requirements, progress pages, lab evaluations and the State File Review all read these lists.
// Run "npx tsx scripts/check-state-forms.ts" after editing to compare them with the official files.
import type { COURSE_TYPES } from "./schema";

export type CourseType = (typeof COURSE_TYPES)[number];
export type FormLevel = "emr" | "emt" | "aemt" | "paramedic";
export type LabEvaluationType = "skill" | "simulation";
export type SectionId =
  | "hours" | "teamLeads" | "ages" | "pathology" | "skills"
  | "labSkills" | "simulations" | "additional" | "optional";

export interface FormItem {
  /** Printed on the form, with typos corrected. Never change subcategory to match: totals are saved under it. */
  label: string;
  /** Heading it is printed under, when the form groups its items */
  group?: string;
  /** Where the required total is stored */
  category: string;
  subcategory: string;
  /** The state's minimum, used until an admin sets a total. null is the form's "NSS" (not state specified), or an optional item:
   * the form suggests numbers for those, but says they are not required. */
  minimum: number | null;
  /** Progress totals that count toward it. Empty when RECAP does not track it. */
  progress: string[];
  /** Full name, when the label alone is ambiguous */
  name?: string;
  /** Skill manual checklist to use, when it is filed under a different name */
  checklist?: string;
  /** Additional Requirements skill: the lab total it adds to when performed in a simulation */
  credit?: string;
  /** Additional Requirements pathology that can be run as a simulation, and the lab total it adds to */
  simulation?: string;
  /** Required total is the sum of the rest of its section */
  sum?: boolean;
  /** Optional skill that is also a required one: the form copies its completed count from the required list */
  copied?: boolean;
  /** Our own breakdown of a line on the form, not a line of its own */
  program?: boolean;
  /** Lab skill that can also be performed during a simulation, where the state's form doesn't list it under Additional Requirements */
  inSimulations?: boolean;
  /** Printed in this other section of the state's form, but shown in this one. The required total is saved the same way. */
  printedIn?: SectionId;
}

export interface FormSection<Item = FormItem> {
  id: SectionId;
  title: string;
  items: Item[];
}

export interface StateForm {
  name: string;
  /** Which program-wide defaults its required totals come from */
  level: FormLevel;
  sections: FormSection[];
}

export const itemName = (item: FormItem) => item.name ?? item.label;

const STATE_FORMS: Record<CourseType | "EMR", StateForm> = {
  "2023 EMT": {
    name: "2023 EMT",
    level: "emt",
    sections: [
      {
        id: "hours",
        title: "Clinical/Field Hours",
        items: [
          { label: "Field: Ambulance", category: "hours", subcategory: "field ambulance", minimum: 24, progress: ["ambulanceHours", "fieldInternshipHours"] },
          { label: "Field: MFR", category: "hours", subcategory: "field mfr", minimum: null, progress: ["mfrHours"] },
          { label: "Clinical", category: "hours", subcategory: "clinical", minimum: null, progress: ["totalClinicalHours"] },
          { label: "TOTAL HOURS", category: "hours", subcategory: "total hours", minimum: 48, progress: ["totalHours"] },
        ],
      },
      {
        id: "ages",
        title: "Patient Assessment by Age",
        items: [
          { label: "Pediatric (0-18 years)", category: "age", subcategory: "pediatric", minimum: 2, progress: ["totalPediatricContacts"] },
          { label: "Adult (19-64 years)", category: "age", subcategory: "adult", minimum: 5, progress: ["adultContacts"] },
          { label: "Geriatric (65+ years)", category: "age", subcategory: "geriatric", minimum: 5, progress: ["geriatricContacts"] },
          { label: "TOTAL ASSESSMENTS", category: "age", subcategory: "total assessments", minimum: 20, progress: ["totalPatientContacts"] },
        ],
      },
      {
        id: "skills",
        title: "Skills Completed",
        items: [
          { label: "Vital Signs (B/P, Pulse, Respirations)", category: "pathology", subcategory: "vital signs", minimum: 20, progress: [] },
          { label: "Transports", category: "pathology", subcategory: "transports", minimum: 10, progress: [] },
          { label: "GEMSIS Elite PCRs", category: "pathology", subcategory: "gemsis elite pcrs", minimum: 10, progress: ["gemsisPcrs"] },
        ],
      },
      {
        id: "labSkills",
        title: "Isolated Lab Skills",
        items: [
          { label: "Lifting and Transferring a Patient to a Stretcher", category: "labSkills", subcategory: "lifting and transferring patient to stretcher", minimum: 2, progress: ["liftingAndTransferringPatientToStretcher"] },
          { label: "Inserting an OPA", category: "labSkills", subcategory: "inserting an opa", minimum: 2, progress: ["insertingAnOPA"] },
          { label: "Inserting an NPA", category: "labSkills", subcategory: "inserting a npa", minimum: 2, progress: ["insertingANPA"] },
          { label: "Performing Oral Suctioning", category: "labSkills", subcategory: "performing oral suctioning", minimum: 2, progress: ["performingOralSuctioning"] },
          { label: "Performing FBAO: Adult", category: "labSkills", subcategory: "performing fbao adult", minimum: 2, progress: ["performingFBAOAdult"] },
          { label: "Ventilating an Adult Patient with a BVM", category: "labSkills", subcategory: "ventilating adult patient with bvm", minimum: 2, progress: ["ventilatingAdultPatientWithBVM"] },
          { label: "Application of Automatic Transport Ventilator", category: "labSkills", subcategory: "application of automatic transport ventilator", minimum: 2, progress: ["applicationOfAutomaticTransportVentilator"] },
          { label: "Application of CPAP", category: "labSkills", subcategory: "application of cpap", minimum: 2, progress: ["applicationOfCPAP"] },
          { label: "Administering Oxygen by Nasal Cannula", category: "labSkills", subcategory: "administering oxygen by nasal cannula", minimum: 2, progress: ["administeringOxygenByNasalCannula"] },
          { label: "Administering Oxygen by Non-Rebreather", category: "labSkills", subcategory: "administering oxygen by non-rebreather", minimum: 2, progress: ["administeringOxygenByNonRebreather"] },
          { label: "Cardiac Monitoring: 12-lead ECG Acquisition and Transmission", category: "labSkills", subcategory: "cardiac monitoring 12 lead ecg acquisition and transmission", minimum: 2, progress: ["cardiacMonitoring12LeadECGAcquisitionAndTransmission"] },
          { label: "Performing a Comprehensive Physical Assessment (Vitals, SPO2, Glucose)", category: "labSkills", subcategory: "performing comprehensive physical assessment vitals spo2 glucose", minimum: 2, progress: ["performingComprehensivePhysicalAssessmentVitalsSPO2Glucose"] },
          { label: "Medication Administration (Aerosol/Nebulized, Inhaled, IM, IN, SL, Oral)", category: "labSkills", subcategory: "medication administration aerosol nebulized inhaled im ins l oral", minimum: 2, progress: ["medicationAdministrationAerosolNebulizedInhaledIMINSLOral"] },
          { label: "Performing CPR: Adult", category: "labSkills", subcategory: "performing cpr adult", minimum: 2, progress: ["performingCPRAdult"] },
          { label: "Mechanical CPR Device", category: "labSkills", subcategory: "mechanical cpr device", minimum: 2, progress: ["mechanicalCPRDevice"] },
          { label: "Defibrillation: Automated or Semi-Automated", category: "labSkills", subcategory: "defibrillation automated or semi-automated", minimum: 2, progress: ["defibrillationAutomatedOrSemiAutomated"] },
          { label: "Mechanical Patient Restraint", category: "labSkills", subcategory: "mechanical patient restraint", minimum: 2, progress: ["mechanicalPatientRestraint"] },
          { label: "Performing Complicated/Uncomplicated Delivery", category: "labSkills", subcategory: "performing complicated uncomplicated delivery", minimum: 2, progress: ["performingComplicatedUncomplicatedDelivery"] },
          { label: "Ventilating a Pediatric Patient with a BVM", category: "labSkills", subcategory: "ventilating pediatric patient with bvm", minimum: 2, progress: ["ventilatingPediatricPatientWithBVM"] },
          { label: "Ventilating a Neonate Patient with a BVM", category: "labSkills", subcategory: "ventilating neonate patient with bvm", minimum: 2, progress: ["ventilatingNeonatePatientWithBVM"] },
          { label: "Performing CPR: Pediatric", category: "labSkills", subcategory: "performing cpr pediatric", minimum: 2, progress: ["performingCPRPediatric"] },
          { label: "Performing CPR: Neonate", category: "labSkills", subcategory: "performing cpr neonate", minimum: 2, progress: ["performingCPRNeonate"] },
          { label: "Performing FBAO: Infant", category: "labSkills", subcategory: "performing fbao infant", minimum: 2, progress: ["performingFBAOInfant"] },
          { label: "Pediatric Restraint Device for Stretcher", category: "labSkills", subcategory: "pediatric restraint device for stretcher", minimum: 2, progress: ["pediatricRestraintDeviceForStretcher"] },
          { label: "Applying a Cervical Collar & LSB", category: "labSkills", subcategory: "applying cervical collar and lsb", minimum: 2, progress: ["applyingCervicalCollarAndLSB"] },
          { label: "Performing Spinal Motion Restriction", category: "labSkills", subcategory: "performing spinal motion restriction", minimum: 2, progress: ["performingSpinalMotionRestriction"] },
          { label: "Hemorrhage Control and Shock Management", category: "labSkills", subcategory: "hemorrhage control and shock management", minimum: 2, progress: ["hemorrhageControlAndShockManagement"] },
          { label: "Dressing and Bandaging a Soft Tissue Injury", category: "labSkills", subcategory: "dressing and bandaging soft tissue injury", minimum: 2, progress: ["dressingAndBandagingSoftTissueInjury"] },
          { label: "Packing a Bleeding Wound", category: "labSkills", subcategory: "packing bleeding wound", minimum: 2, progress: ["packingBleedingWound"] },
          { label: "Applying an Occlusive Dressing to an Open Wound to the Thorax", category: "labSkills", subcategory: "applying occlusive dressing to open wound to thorax", minimum: 2, progress: ["applyingOcclusiveDressingToOpenWoundToThorax"] },
          { label: "Stabilizing an Impaled Object", category: "labSkills", subcategory: "stabilizing impaled object", minimum: 2, progress: ["stabilizingImpaledObject"] },
          { label: "Eye Irrigation", category: "labSkills", subcategory: "eye irrigation", minimum: 2, progress: ["eyeIrrigation"] },
          { label: "Splinting a Suspected Long Bone Injury", category: "labSkills", subcategory: "splinting suspected long bone injury", minimum: 2, progress: ["splintingSuspectedLongBoneInjury"] },
          { label: "Splinting a Suspected Joint Injury", category: "labSkills", subcategory: "splinting suspected joint injury", minimum: 2, progress: ["splintingSuspectedJointInjury"] },
          { label: "Application of a Traction Splint", category: "labSkills", subcategory: "application of traction splint", minimum: 2, progress: ["applicationOfTractionSplint"] },
        ],
      },
      {
        id: "simulations",
        title: "Simulations",
        items: [
          { label: "Respiratory/Cardiac", group: "Pediatric", category: "labSims", subcategory: "pediatric respiratory cardiac", minimum: 1, progress: ["pediatricRespiratoryCardiacScenario"], name: "Pediatric: Respiratory/Cardiac" },
          { label: "Medical", group: "Pediatric", category: "labSims", subcategory: "pediatric medical", minimum: 1, progress: ["pediatricMedicalScenario"], name: "Pediatric: Medical" },
          { label: "Trauma", group: "Pediatric", category: "labSims", subcategory: "pediatric trauma", minimum: 1, progress: ["pediatricTraumaScenario"], name: "Pediatric: Trauma" },
          { label: "Cardiac", group: "Adult", category: "labSims", subcategory: "adult cardiac", minimum: 1, progress: ["adultCardiacScenario"], name: "Adult: Cardiac" },
          { label: "Medical", group: "Adult", category: "labSims", subcategory: "adult medical", minimum: 1, progress: ["adultMedicalScenario"], name: "Adult: Medical" },
          { label: "Trauma", group: "Adult", category: "labSims", subcategory: "adult trauma", minimum: 1, progress: ["adultTraumaScenario"], name: "Adult: Trauma" },
          { label: "Cardiac", group: "Geriatric", category: "labSims", subcategory: "geriatric cardiac", minimum: 1, progress: ["geriatricCardiacScenario"], name: "Geriatric: Cardiac" },
          { label: "Medical", group: "Geriatric", category: "labSims", subcategory: "geriatric medical", minimum: 1, progress: ["geriatricMedicalScenario"], name: "Geriatric: Medical" },
          { label: "Trauma", group: "Geriatric", category: "labSims", subcategory: "geriatric trauma", minimum: 1, progress: ["geriatricTraumaScenario"], name: "Geriatric: Trauma" },
        ],
      },
      {
        id: "optional",
        title: "Optional Lab Skills",
        items: [
          { label: "Donning & Doffing of PPE Gown, Gloves, Mask & Goggles/Face Shield", group: "Operations", category: "labOptional", subcategory: "donning & doffing of ppe gown, gloves, mask & goggles/face shield", minimum: null, progress: ["optionalDonningAndDoffingOfPPEGownGlovesMaskAndGogglesFaceShield"] },
          { label: "Long Spine Board Diamond Carry", group: "Operations", category: "labOptional", subcategory: "long spine board diamond carry", minimum: null, progress: ["optionalLongSpineBoardDiamondCarry"] },
          { label: "Direct Ground Lift", group: "Operations", category: "labOptional", subcategory: "direct ground lift", minimum: null, progress: ["optionalDirectGroundLift"] },
          { label: "Scoop Stretcher", group: "Operations", category: "labOptional", subcategory: "scoop stretcher", minimum: null, progress: ["optionalScoopStretcher"] },
          { label: "Stair Chair", group: "Operations", category: "labOptional", subcategory: "stair chair", minimum: null, progress: ["optionalStairChair"] },
          { label: "Stretcher Operations Manual/Automatic", group: "Operations", category: "labOptional", subcategory: "stretcher operations manual/automatic", minimum: null, progress: ["optionalStretcherOperationsManualAutomatic"] },
          { label: "Lifting and Transferring a Patient to a Stretcher", group: "Operations", category: "labOptional", subcategory: "lifting and transferring a patient to a stretcher", minimum: null, progress: ["liftingAndTransferringPatientToStretcher"], copied: true },
          { label: "Powerlift", group: "Operations", category: "labOptional", subcategory: "powerlift", minimum: null, progress: ["optionalPowerlift"] },
          { label: "Moving a Patient using the Drawsheet Method", group: "Operations", category: "labOptional", subcategory: "moving a patient using the drawsheet method", minimum: null, progress: ["optionalMovingAPatientUsingTheDrawsheetMethod"] },
          { label: "Transfer a Patient to a Hospital Stretcher", group: "Operations", category: "labOptional", subcategory: "transfer a patient to a hospital stretcher", minimum: null, progress: ["optionalTransferAPatientToAHospitalStretcher"] },
          { label: "Positioning Patient from Prone to Supine", group: "Airway", category: "labOptional", subcategory: "positioning patient from prone to supine", minimum: null, progress: ["optionalPositioningPatientFromProneToSupine"] },
          { label: "Basic Airway Maneuvers (Head-Tilt, Chin-Lift and Jaw-Thrust)", group: "Airway", category: "labOptional", subcategory: "basic airway maneuvers (head-tilt, chin-lift and jaw-thrust)", minimum: null, progress: ["optionalBasicAirwayManeuversHeadTiltChinLiftAndJawThrust"] },
          { label: "Inserting an OPA", group: "Airway", category: "labOptional", subcategory: "inserting an opa", minimum: null, progress: ["insertingAnOPA"], copied: true },
          { label: "Inserting an NPA", group: "Airway", category: "labOptional", subcategory: "inserting an npa", minimum: null, progress: ["insertingANPA"], copied: true },
          { label: "Performing Oral Suctioning", group: "Airway", category: "labOptional", subcategory: "performing oral suctioning", minimum: null, progress: ["performingOralSuctioning"], copied: true },
          { label: "Performing Nasal Suctioning", group: "Airway", category: "labOptional", subcategory: "performing nasal suctioning", minimum: null, progress: ["optionalPerformingNasalSuctioning"] },
          { label: "Performing FBAO: Adult", group: "Airway", category: "labOptional", subcategory: "performing fbao: adult", minimum: null, progress: ["performingFBAOAdult"], copied: true },
          { label: "Mouth to Mask Ventilation", group: "Airway", category: "labOptional", subcategory: "mouth to mask ventilation", minimum: null, progress: ["optionalMouthToMaskVentilation"] },
          { label: "Mask to Stoma Ventilation", group: "Airway", category: "labOptional", subcategory: "mask to stoma ventilation", minimum: null, progress: ["optionalMaskToStomaVentilation"] },
          { label: "Ventilating an Adult Patient with BVM", group: "Airway", category: "labOptional", subcategory: "ventilating an adult patient with bvm", minimum: null, progress: ["ventilatingAdultPatientWithBVM"], copied: true },
          { label: "Ventilating an Adult Patient with BVM (Two-Rescuer)", group: "Airway", category: "labOptional", subcategory: "ventilating an adult patient with bvm (two-rescuer)", minimum: null, progress: ["optionalVentilatingAnAdultPatientWithBVMTwoRescuer"] },
          { label: "FROPVD Ventilation", group: "Airway", category: "labOptional", subcategory: "fropvd ventilation", minimum: null, progress: ["optionalFropvdVentilation"] },
          { label: "Application of Automatic Transport Ventilator", group: "Airway", category: "labOptional", subcategory: "application of automatic transport ventilator", minimum: null, progress: ["applicationOfAutomaticTransportVentilator"], copied: true },
          { label: "Application of CPAP", group: "Airway", category: "labOptional", subcategory: "application of cpap", minimum: null, progress: ["applicationOfCPAP"], copied: true },
          { label: "Administration of Humidified Oxygen", group: "Airway", category: "labOptional", subcategory: "administration of humidified oxygen", minimum: null, progress: ["optionalAdministrationOfHumidifiedOxygen"] },
          { label: "Administering Oxygen by Nasal Cannula", group: "Airway", category: "labOptional", subcategory: "administering oxygen by nasal cannula", minimum: null, progress: ["administeringOxygenByNasalCannula"], copied: true },
          { label: "Administering Oxygen by Non-Rebreather", group: "Airway", category: "labOptional", subcategory: "administering oxygen by non-rebreather", minimum: null, progress: ["administeringOxygenByNonRebreather"], copied: true },
          { label: "Administering Oxygen by Partial-Rebreather", group: "Airway", category: "labOptional", subcategory: "administering oxygen by partial-rebreather", minimum: null, progress: ["optionalAdministeringOxygenByPartialRebreather"] },
          { label: "Administering Oxygen by Venturi Mask", group: "Airway", category: "labOptional", subcategory: "administering oxygen by venturi mask", minimum: null, progress: ["optionalAdministeringOxygenByVenturiMask"] },
          { label: "Assessment of Breathing and Breath Sounds", group: "Vital Signs", category: "labOptional", subcategory: "assessment of breathing and breath sounds", minimum: null, progress: ["optionalAssessmentOfBreathingAndBreathSounds"] },
          { label: "Assessment of Pulses", group: "Vital Signs", category: "labOptional", subcategory: "assessment of pulses", minimum: null, progress: ["optionalAssessmentOfPulses"] },
          { label: "Assessment of Skin Signs", group: "Vital Signs", category: "labOptional", subcategory: "assessment of skin signs", minimum: null, progress: ["optionalAssessmentOfSkinSigns"] },
          { label: "Assessment of Capillary Refill", group: "Vital Signs", category: "labOptional", subcategory: "assessment of capillary refill", minimum: null, progress: ["optionalAssessmentOfCapillaryRefill"] },
          { label: "Application of Cardiac Monitor", group: "Vital Signs", category: "labOptional", subcategory: "application of cardiac monitor", minimum: null, progress: ["optionalApplicationOfCardiacMonitor"] },
          { label: "Cardiac Monitoring: 12-lead ECG Acquisition and Transmission", group: "Vital Signs", category: "labOptional", subcategory: "cardiac monitoring: 12-lead ecg acquistion and transmission", minimum: null, progress: ["cardiacMonitoring12LeadECGAcquisitionAndTransmission"], copied: true },
          { label: "Assessment of Pulse Oximetry", group: "Vital Signs", category: "labOptional", subcategory: "assessment of pulse oximetry", minimum: null, progress: ["optionalAssessmentOfPulseOximetry"] },
          { label: "Assessment of Pupillary Status", group: "Vital Signs", category: "labOptional", subcategory: "assessment of pupillary status", minimum: null, progress: ["optionalAssessmentOfPupillaryStatus"] },
          { label: "Assessing Blood Pressure by Auscultation", group: "Vital Signs", category: "labOptional", subcategory: "assessing blood pressure by auscultation", minimum: null, progress: ["optionalAssessingBloodPressureByAuscultation"] },
          { label: "Assessing Blood Pressure by Palpation", group: "Vital Signs", category: "labOptional", subcategory: "assessing blood pressure by palpation", minimum: null, progress: ["optionalAssessingBloodPressureByPalpation"] },
          { label: "Assessment of Blood Glucose Levels", group: "Vital Signs", category: "labOptional", subcategory: "assessment of blood glucose levels", minimum: null, progress: ["optionalAssessmentOfBloodGlucoseLevels"] },
          { label: "Rapid Primary Assessment", group: "Assessments", category: "labOptional", subcategory: "rapid primary assessment", minimum: null, progress: ["optionalRapidPrimaryAssessment"] },
          { label: "Adult/Geriatric Medical Patient Assessment", group: "Assessments", category: "labOptional", subcategory: "adult/geriatric medical patient assessment", minimum: null, progress: ["optionalAdultGeriatricMedicalPatientAssessment"] },
          { label: "Adult/Geriatric Trauma Patient Assessment", group: "Assessments", category: "labOptional", subcategory: "adult/geriatric trauma patient assessment", minimum: null, progress: ["optionalAdultGeriatricTraumaPatientAssessment"] },
          { label: "Performing a Comprehensive Physical Assessment (Vitals, SPO2, Glucose)", group: "Assessments", category: "labOptional", subcategory: "performing a comprehensive physicial assessment (vitals, spo2, glucose)", minimum: null, progress: ["performingComprehensivePhysicalAssessmentVitalsSPO2Glucose"], copied: true },
          { label: "Radio Transmission", group: "Assessments", category: "labOptional", subcategory: "radio transmission", minimum: null, progress: ["optionalRadioTransmission"] },
          { label: "Administering Sublingual/Mucosal Medication", group: "Medicine Administration", category: "labOptional", subcategory: "administering sublingual/mucosal medication", minimum: null, progress: ["optionalAdministeringSublingualMucosalMedication"] },
          { label: "Administering Medication Via Metered-Dose Inhaler", group: "Medicine Administration", category: "labOptional", subcategory: "administering medication via metered-dose inhaler", minimum: null, progress: ["optionalAdministeringMedicationViaMeteredDoseInhaler"] },
          { label: "Administering Medication Via Metered-Dose Inhaler With a Spacer", group: "Medicine Administration", category: "labOptional", subcategory: "administering medication via metered-dose inhaler with a spacer", minimum: null, progress: ["optionalAdministeringMedicationViaMeteredDoseInhalerWithASpacer"] },
          { label: "Administering Nebulized Medications", group: "Medicine Administration", category: "labOptional", subcategory: "administering nebulized medications", minimum: null, progress: ["optionalAdministeringNebulizedMedications"] },
          { label: "Administering Approved OTC Medications", group: "Medicine Administration", category: "labOptional", subcategory: "administering approved otc medications", minimum: null, progress: ["optionalAdministeringApprovedOTCMedications"] },
          { label: "Administering Oral Glucose", group: "Medicine Administration", category: "labOptional", subcategory: "administering oral glucose", minimum: null, progress: ["optionalAdministeringOralGlucose"] },
          { label: "Administering EpiPen", group: "Medicine Administration", category: "labOptional", subcategory: "administering epipen", minimum: null, progress: ["optionalAdministeringEpiPen"] },
          { label: "Administering Prefilled Intranasal Medication", group: "Medicine Administration", category: "labOptional", subcategory: "administering prefilled intranasal medication", minimum: null, progress: ["optionalAdministeringPrefilledIntranasalMedication"] },
          { label: "Administering Naloxone", group: "Medicine Administration", category: "labOptional", subcategory: "administering nalaxone", minimum: null, progress: ["optionalAdministeringNaloxone"] },
          { label: "Management of Difficulty Breathing", group: "Medical", category: "labOptional", subcategory: "management of difficulty breathing", minimum: null, progress: ["optionalManagementOfDifficultyBreathing"] },
          { label: "Managing an Allergic Reaction", group: "Medical", category: "labOptional", subcategory: "managing an allergic reaction", minimum: null, progress: ["optionalManagingAnAllergicReaction"] },
          { label: "Managing Chest Pain", group: "Medical", category: "labOptional", subcategory: "managing chest pain", minimum: null, progress: ["optionalManagingChestPain"] },
          { label: "Performing CPR: Adult", group: "Medical", category: "labOptional", subcategory: "performing cpr: adult", minimum: null, progress: ["performingCPRAdult"], copied: true },
          { label: "Mechanical CPR Device", group: "Medical", category: "labOptional", subcategory: "mechanical cpr device", minimum: null, progress: ["mechanicalCPRDevice"], copied: true },
          { label: "Defibrillation: Automated or Semi-Automated", group: "Medical", category: "labOptional", subcategory: "defibrillation: automated or semi-automated", minimum: null, progress: ["defibrillationAutomatedOrSemiAutomated"], copied: true },
          { label: "Management of Diabetic Emergency", group: "Medical", category: "labOptional", subcategory: "management of diabetic emergency", minimum: null, progress: ["optionalManagementOfDiabeticEmergency"] },
          { label: "Mechanical Patient Restraint", group: "Medical", category: "labOptional", subcategory: "mechanical patient restraint", minimum: null, progress: ["mechanicalPatientRestraint"], copied: true },
          { label: "Performing Complicated/Uncomplicated Childbirth", group: "Pediatric", category: "labOptional", subcategory: "performing complicated/uncomplicated childbirth", minimum: null, progress: ["performingComplicatedUncomplicatedDelivery"], copied: true },
          { label: "Ventilating a Pediatric Patient with a BVM", group: "Pediatric", category: "labOptional", subcategory: "ventilating a pediatric patient with a bvm", minimum: null, progress: ["ventilatingPediatricPatientWithBVM"], copied: true },
          { label: "Ventilating a Neonate Patient with a BVM", group: "Pediatric", category: "labOptional", subcategory: "ventilating a neonate patient with a bvm", minimum: null, progress: ["ventilatingNeonatePatientWithBVM"], copied: true },
          { label: "Performing CPR: Pediatric", group: "Pediatric", category: "labOptional", subcategory: "performing cpr: pediatric", minimum: null, progress: ["performingCPRPediatric"], copied: true },
          { label: "Performing CPR: Neonate", group: "Pediatric", category: "labOptional", subcategory: "performing cpr: neonate", minimum: null, progress: ["performingCPRNeonate"], copied: true },
          { label: "Performing FBAO: Infant", group: "Pediatric", category: "labOptional", subcategory: "performing fbao: infant", minimum: null, progress: ["performingFBAOInfant"], copied: true },
          { label: "Pediatric Trauma Assessment", group: "Pediatric", category: "labOptional", subcategory: "pediatric trauma assessment", minimum: null, progress: ["optionalPediatricTraumaAssessment"] },
          { label: "Pediatric Medical Assessment", group: "Pediatric", category: "labOptional", subcategory: "pediatric medical assessment", minimum: null, progress: ["optionalPediatricMedicalAssessment"] },
          { label: "Pediatric Patient: Inserting an OPA", group: "Pediatric", category: "labOptional", subcategory: "pediatric patient: inserting an opa", minimum: null, progress: ["optionalPediatricPatientInsertingAnOPA"] },
          { label: "Pediatric Patient: Inserting an NPA", group: "Pediatric", category: "labOptional", subcategory: "pediatric patient: inserting an npa", minimum: null, progress: ["optionalPediatricPatientInsertingAnNPA"] },
          { label: "Pediatric Respiratory Compromise", group: "Pediatric", category: "labOptional", subcategory: "pediatric respiratory compromise", minimum: null, progress: ["optionalPediatricRespiratoryCompromise"] },
          { label: "Pediatric Ventilatory Management", group: "Pediatric", category: "labOptional", subcategory: "pediatric ventilatory management", minimum: null, progress: ["optionalPediatricVentilatoryManagement"] },
          { label: "Pediatric Restraining System for Stretcher", group: "Pediatric", category: "labOptional", subcategory: "pediatric restraining system for stretcher", minimum: null, progress: ["pediatricRestraintDeviceForStretcher"], copied: true },
          { label: "Applying a Cervical Collar & LSB", group: "Trauma", category: "labOptional", subcategory: "applying a cervical collar & lsb", minimum: null, progress: ["applyingCervicalCollarAndLSB"], copied: true },
          { label: "Performing Spinal Motion Restriction", group: "Trauma", category: "labOptional", subcategory: "performing spinal motion restriction", minimum: null, progress: ["performingSpinalMotionRestriction"], copied: true },
          { label: "Immobilization of a Seated Patient with a KED", group: "Trauma", category: "labOptional", subcategory: "immobilization of a seated patient with a ked", minimum: null, progress: ["optionalImmobilizationOfASeatedPatientWithAKED"] },
          { label: "Immobilizing a Standing Patient-3 Rescuer", group: "Trauma", category: "labOptional", subcategory: "immobilizing a standing patient-3 rescuer", minimum: null, progress: ["optionalImmobilizingAStandingPatient3Rescuer"] },
          { label: "Rapid Extrication", group: "Trauma", category: "labOptional", subcategory: "rapid extrication", minimum: null, progress: ["optionalRapidExtrication"] },
          { label: "Selective Spinal Immobilization", group: "Trauma", category: "labOptional", subcategory: "selective spinal immobilization", minimum: null, progress: ["optionalSelectiveSpinalImmobilization"] },
          { label: "Hemorrhage Control and Shock Management", group: "Trauma", category: "labOptional", subcategory: "hemorrhage control and shock management", minimum: null, progress: ["hemorrhageControlAndShockManagement"], copied: true },
          { label: "Dressing and Bandaging a Soft Tissue Injury", group: "Trauma", category: "labOptional", subcategory: "dressing and bandaging a soft tissue injury", minimum: null, progress: ["dressingAndBandagingSoftTissueInjury"], copied: true },
          { label: "Packing a Bleeding Wound", group: "Trauma", category: "labOptional", subcategory: "packing a bleeding wound", minimum: null, progress: ["packingBleedingWound"], copied: true },
          { label: "Managing Burns", group: "Trauma", category: "labOptional", subcategory: "managing burns", minimum: null, progress: ["optionalManagingBurns"] },
          { label: "Electrical Burns and Lightning Injuries", group: "Trauma", category: "labOptional", subcategory: "electrical burns and lightning injuries", minimum: null, progress: ["optionalElectricalBurnsAndLightningInjuries"] },
          { label: "Applying a Dressing to an Abdominal Evisceration", group: "Trauma", category: "labOptional", subcategory: "applying a dressing to an abdominal evisceration", minimum: null, progress: ["optionalApplyingADressingToAnAbdominalEvisceration"] },
          { label: "Applying an Occlusive Dressing to an Open Wound to the Thorax", group: "Trauma", category: "labOptional", subcategory: "applying an occlusive dressing to an open wound to the thorax", minimum: null, progress: ["applyingOcclusiveDressingToOpenWoundToThorax"], copied: true },
          { label: "Stabilizing an Impaled Object", group: "Trauma", category: "labOptional", subcategory: "stabilizing an impaled object", minimum: null, progress: ["stabilizingImpaledObject"], copied: true },
          { label: "Impaled Object in the Eye", group: "Trauma", category: "labOptional", subcategory: "impaled object in the eye", minimum: null, progress: ["optionalImpaledObjectInTheEye"] },
          { label: "Eye Irrigation", group: "Trauma", category: "labOptional", subcategory: "eye irrigation", minimum: null, progress: ["eyeIrrigation"], copied: true },
          { label: "Splinting a Suspected Long Bone Injury", group: "Trauma", category: "labOptional", subcategory: "splinting a suspected long bone injury", minimum: null, progress: ["splintingSuspectedLongBoneInjury"], copied: true },
          { label: "Splinting a Suspected Joint Injury", group: "Trauma", category: "labOptional", subcategory: "splinting a suspected joint injury", minimum: null, progress: ["splintingSuspectedJointInjury"], copied: true },
          { label: "Immobilized Knee injury in Straight Position", group: "Trauma", category: "labOptional", subcategory: "immobilized knee injury in straight position", minimum: null, progress: ["optionalImmobilizedKneeInjuryInStraightPosition"] },
          { label: "Rigid Splint for Hip Injury", group: "Trauma", category: "labOptional", subcategory: "rigid splint for hip injury", minimum: null, progress: ["optionalRigidSplintForHipInjury"] },
          { label: "Application of a Traction Splint", group: "Trauma", category: "labOptional", subcategory: "application of a traction splint", minimum: null, progress: ["applicationOfTractionSplint"], copied: true },
          { label: "Partial Face Helmet Removal", group: "Trauma", category: "labOptional", subcategory: "partial face helmet removal", minimum: null, progress: ["optionalPartialFaceHelmetRemoval"] },
          { label: "Full Face Helmet Removal", group: "Trauma", category: "labOptional", subcategory: "full face helmet removal", minimum: null, progress: ["optionalFullFaceHelmetRemoval"] },
        ],
      },
    ],
  },
  "2023 AEMT": {
    name: "2023 AEMT",
    level: "aemt",
    sections: [
      {
        id: "hours",
        title: "Clinical/Field Hours",
        items: [
          { label: "Field: Ambulance", category: "hours", subcategory: "field ambulance", minimum: 48, progress: ["ambulanceHours"] },
          { label: "Field: MFR", category: "hours", subcategory: "field mfr", minimum: null, progress: ["mfrHours"] },
          { label: "Clinical", category: "hours", subcategory: "clinical", minimum: null, progress: ["totalClinicalHours"] },
          { label: "Capstone Field Internship", category: "hours", subcategory: "capstone field internship", minimum: 24, progress: ["fieldInternshipHours"] },
          { label: "TOTAL HOURS", category: "hours", subcategory: "total hours", minimum: 96, progress: ["totalHours"] },
        ],
      },
      {
        id: "ages",
        title: "Patient Assessment by Age",
        items: [
          { label: "Pediatric (0-18 years)", category: "age", subcategory: "pediatric", minimum: 5, progress: ["totalPediatricContacts"] },
          { label: "Adult (19-64 years)", category: "age", subcategory: "adult", minimum: 10, progress: ["adultContacts"] },
          { label: "Geriatric (65+ years)", category: "age", subcategory: "geriatric", minimum: 5, progress: ["geriatricContacts"] },
          { label: "TOTAL ASSESSMENTS", category: "age", subcategory: "total assessments", minimum: 30, progress: ["totalPatientContacts"] },
        ],
      },
      {
        id: "pathology",
        title: "Patient Assessment by Pathology",
        items: [
          { label: "Cardiac Arrest", category: "pathology", subcategory: "cardiac arrest", minimum: null, progress: ["cardiacArrestContacts"] },
          { label: "Cardiac Patho/Complaint", category: "pathology", subcategory: "cardiac patho complaint", minimum: 4, progress: ["cardiacPathoContacts"] },
          { label: "Distressed Neonate", category: "pathology", subcategory: "distressed neonate", minimum: null, progress: ["distressedNeonateContacts"] },
          { label: "Neuro Patho/Complaint", category: "pathology", subcategory: "medical neuro patho complaint", minimum: 4, progress: ["neuroPathoContacts"] },
          { label: "OB Delivery Normal/Abnormal", category: "pathology", subcategory: "ob delivery normal abnormal", minimum: null, progress: ["obDeliveryContacts"] },
          { label: "Other Medical Complaint", category: "pathology", subcategory: "other medical complaint", minimum: 2, progress: ["otherMedicalContacts"] },
          { label: "Psychiatric/Behavior", category: "pathology", subcategory: "psychiatric behavior", minimum: 2, progress: ["psychiatricContacts"] },
          { label: "Respiratory Patho/Complaint", category: "pathology", subcategory: "respiratory patho complaint", minimum: 4, progress: ["respiratoryPathoContacts"] },
          { label: "Trauma", category: "pathology", subcategory: "trauma", minimum: 4, progress: ["traumaContacts"] },
        ],
      },
      {
        id: "skills",
        title: "Skills Completed",
        items: [
          { label: "Defibrillation: Auto or Semi-Auto", category: "cardiac", subcategory: "defibrillation auto or semi-auto", minimum: null, progress: ["defibrillation"] },
          { label: "Performing PPV with BVM", category: "airway", subcategory: "performing ppv with bvm", minimum: null, progress: ["ppvWithBVM"] },
          { label: "Performing Chest Compressions", category: "cardiac", subcategory: "performing chest compressions", minimum: null, progress: ["chestCompressions"] },
          { label: "Performing Endotracheal Suctioning", category: "airway", subcategory: "performing endotracheal suctioning", minimum: null, progress: ["endotrachealSuction"] },
          { label: "Administering IM Injection", category: "medication", subcategory: "administering im injection", minimum: null, progress: ["imInjection"] },
          { label: "Administering Intranasal Medication", category: "medication", subcategory: "administering intranasal medication", minimum: null, progress: ["intranasalMedication"] },
          { label: "Administering Intraosseous Medication", category: "medication", subcategory: "administering intraosseous medication", minimum: null, progress: ["intraosseousMedication"] },
          { label: "Administering IV Bolus Medication", category: "medication", subcategory: "administering iv bolus medication", minimum: null, progress: ["ivBolusMedication"] },
          { label: "Other Med. Administration (PO/SL/TD)", category: "medication", subcategory: "other med administration", minimum: null, progress: ["otherMedicationAdmin"] },
          { label: "Medication Administration", category: "medication", subcategory: "medication administration", minimum: 1, progress: ["imInjection", "intranasalMedication", "intraosseousMedication", "ivBolusMedication", "otherMedicationAdmin"] },
          { label: "Establishing IV Access", category: "medication", subcategory: "establishing iv access", minimum: 10, progress: ["ivAccess"] },
          { label: "Establishing IO Access", category: "medication", subcategory: "establishing io access", minimum: null, progress: ["ioAccess"] },
          { label: "GEMSIS Elite PCRs", category: "pathology", subcategory: "gemsis elite pcrs", minimum: 20, progress: ["gemsisPcrs"] },
          { label: "Inserting Supraglottic Airway", category: "airway", subcategory: "inserting supraglottic airway", minimum: null, progress: ["supraglotticAirway"] },
          { label: "Venous Blood Sampling (Labs)", category: "medication", subcategory: "venous blood sampling", minimum: null, progress: ["venousBloodSamplingLabs"] },
          { label: "Waveform Capnography", category: "airway", subcategory: "waveform capnography", minimum: null, progress: ["waveformCapnography"] },
          { label: "Internship Team Leads", category: "capstone", subcategory: "internship team leads", minimum: 5, progress: ["successfullyLedALSCalls"] },
        ],
      },
      {
        id: "labSkills",
        title: "Isolated Lab Skills",
        items: [
          { label: "Supraglottic Airway Insertion & Removal", group: "Airway", category: "labSkills", subcategory: "supraglottic airway insertion removal", minimum: 5, progress: ["insertingSupraglotticAirway"] },
          { label: "Tracheal Suctioning", group: "Airway", category: "labSkills", subcategory: "tracheal suctioning", minimum: 2, progress: ["performingOralEndotrachealSuctioning"], checklist: "Performing Tracheal Suctioning" },
          { label: "End-Tidal CO2 Waveform Capnography (Side-stream and In-line)", group: "Airway", category: "labSkills", subcategory: "end-tidal co2 waveform capnography", minimum: 2, progress: ["endTidalCO2WaveformCapnography"], checklist: "Performing End Tidal CO2 Waveform Capnography" },
          { label: "Setting up an IV Fluid Administration Set and Setting the Drip Rate", group: "Medication Administration", category: "labSkills", subcategory: "setting up iv fluid administration set", minimum: 2, progress: ["settingUpIVFluidAdministrationSet"], checklist: "Setting Up an IV Fluid Administration Set and Setting the Drip Rate" },
          { label: "Establishing Intravenous Access", group: "Medication Administration", category: "labSkills", subcategory: "establishing intravenous access lab", minimum: 4, progress: ["establishingIntravenousAccess"] },
          { label: "Establishing Intraosseous Access", group: "Medication Administration", category: "labSkills", subcategory: "establishing intraosseous access lab", minimum: 4, progress: ["establishingIntraosseousAccess"], checklist: "Establishing IO Access" },
          { label: "Assembling Preloads", group: "Medication Administration", category: "labSkills", subcategory: "assembling preloads", minimum: 2, progress: ["assemblingPreloads"] },
          { label: "Draw from Ampule or Vial", group: "Medication Administration", category: "labSkills", subcategory: "draw from ampule or vial", minimum: 2, progress: ["drawFromAmpuleOrVial"] },
          { label: "Administering Intranasal Medication", group: "Medication Administration", category: "labSkills", subcategory: "administering intranasal medication lab", minimum: 2, progress: ["administeringIntranasalMedication"] },
          { label: "Administering IM Injection", group: "Medication Administration", category: "labSkills", subcategory: "administering im injection lab", minimum: 2, progress: ["administeringIMInjection"] },
          { label: "Administering SQ Injection", group: "Medication Administration", category: "labSkills", subcategory: "administering sq injection lab", minimum: 2, progress: ["administeringSQInjections"], checklist: "Administering Subcutaneous Injection" },
          { label: "IV Bolus Medication Administration", group: "Medication Administration", category: "labSkills", subcategory: "iv bolus medication administration lab", minimum: 2, progress: ["administeringIVBolusMedication"], checklist: "Administering IV Bolus" },
        ],
      },
      {
        id: "simulations",
        title: "Simulations",
        items: [
          { label: "Respiratory/Cardiac", group: "Pediatric", category: "labSims", subcategory: "pediatric respiratory cardiac", minimum: 1, progress: ["pediatricRespiratoryCardiacScenario"], name: "Pediatric: Respiratory/Cardiac" },
          { label: "Medical", group: "Pediatric", category: "labSims", subcategory: "pediatric medical", minimum: 1, progress: ["pediatricMedicalScenario"], name: "Pediatric: Medical" },
          { label: "Trauma", group: "Pediatric", category: "labSims", subcategory: "pediatric trauma", minimum: 1, progress: ["pediatricTraumaScenario"], name: "Pediatric: Trauma" },
          { label: "Cardiac", group: "Adult", category: "labSims", subcategory: "adult cardiac", minimum: 1, progress: ["adultCardiacScenario"], name: "Adult: Cardiac" },
          { label: "Medical", group: "Adult", category: "labSims", subcategory: "adult medical", minimum: 1, progress: ["adultMedicalScenario"], name: "Adult: Medical" },
          { label: "Trauma", group: "Adult", category: "labSims", subcategory: "adult trauma", minimum: 1, progress: ["adultTraumaScenario"], name: "Adult: Trauma" },
          { label: "Cardiac", group: "Geriatric", category: "labSims", subcategory: "geriatric cardiac", minimum: 1, progress: ["geriatricCardiacScenario"], name: "Geriatric: Cardiac" },
          { label: "Medical", group: "Geriatric", category: "labSims", subcategory: "geriatric medical", minimum: 1, progress: ["geriatricMedicalScenario"], name: "Geriatric: Medical" },
          { label: "Trauma", group: "Geriatric", category: "labSims", subcategory: "geriatric trauma", minimum: 1, progress: ["geriatricTraumaScenario"], name: "Geriatric: Trauma" },
        ],
      },
      {
        id: "additional",
        title: "Additional Requirements",
        items: [
          { label: "Cardiac Arrest", group: "Patient Contact or Simulation", category: "simulation_skills", subcategory: "cardiac_arrest", minimum: 2, progress: ["cardiacArrestContacts", "cardiacArrestSimulation"], simulation: "cardiacArrestSimulation" },
          { label: "Distressed Neonate", group: "Patient Contact or Simulation", category: "simulation_skills", subcategory: "distressed_neonate", minimum: 2, progress: ["distressedNeonateContacts", "distressedNeonateSimulation"], simulation: "distressedNeonateSimulation" },
          { label: "OB Delivery Normal/Abnormal", group: "Patient Contact or Simulation", category: "simulation_skills", subcategory: "ob_delivery_normal_abnormal", minimum: 2, progress: ["obDeliveryContacts", "uncomplicatedOBDelivery", "complicatedOBDeliveryProlapsedCord", "complicatedOBDeliveryBreechDelivery"], simulation: "uncomplicatedOBDelivery" },
          { label: "Defibrillation: Automated or Semi-automated", group: "Skills", category: "simulation_skills", subcategory: "defibrillation", minimum: 2, progress: ["defibrillation", "performingDefibrillation"], credit: "performingDefibrillation" },
          { label: "Performing PPV with BVM", group: "Skills", category: "simulation_skills", subcategory: "ppv_with_bvm", minimum: 4, progress: ["ppvWithBVM", "performingPPVWithBVM"], credit: "performingPPVWithBVM" },
          { label: "Performing Chest Compressions", group: "Skills", category: "simulation_skills", subcategory: "chest_compressions", minimum: 2, progress: ["chestCompressions", "performingChestCompressions"], credit: "performingChestCompressions" },
          { label: "Performing Endotracheal Suctioning", group: "Skills", category: "simulation_skills", subcategory: "endotracheal_suctioning", minimum: 2, progress: ["endotrachealSuction", "performingOralEndotrachealSuctioning"], credit: "performingOralEndotrachealSuctioning" },
          { label: "Administering IM Injection", group: "Skills", category: "simulation_skills", subcategory: "im_injection", minimum: 4, progress: ["imInjection", "administeringIMInjection"], credit: "administeringIMInjection" },
          { label: "Intranasal Medication", group: "Skills", category: "simulation_skills", subcategory: "intranasal_medication", minimum: 4, progress: ["intranasalMedication", "administeringIntranasalMedication"], credit: "administeringIntranasalMedication" },
          { label: "Intraosseous Medication", group: "Skills", category: "simulation_skills", subcategory: "intraosseous_medication", minimum: 4, progress: ["intraosseousMedication", "intraosseousMedicationSimulation"], credit: "intraosseousMedicationSimulation" },
          { label: "Administering IV Bolus Medication", group: "Skills", category: "simulation_skills", subcategory: "iv_bolus_medication", minimum: 4, progress: ["ivBolusMedication", "administeringIVBolusMedication"], credit: "administeringIVBolusMedication" },
          { label: "Other Med. Administration (PO/SL/TD)", group: "Skills", category: "simulation_skills", subcategory: "other_med_admin", minimum: 4, progress: ["otherMedicationAdmin", "otherMedicationSimulation"], credit: "otherMedicationSimulation" },
          { label: "Establishing IV Access", group: "Skills", category: "simulation_skills", subcategory: "iv_access", minimum: 4, progress: ["ivAccess", "establishingIntravenousAccess"], credit: "establishingIntravenousAccess" },
          { label: "Establishing IO Access", group: "Skills", category: "simulation_skills", subcategory: "io_access", minimum: 4, progress: ["ioAccess", "establishingIntraosseousAccess"], credit: "establishingIntraosseousAccess" },
          { label: "Inserting a Supraglottic Airway", group: "Skills", category: "simulation_skills", subcategory: "supraglottic_airway", minimum: 4, progress: ["supraglotticAirway", "insertingSupraglotticAirway"], credit: "insertingSupraglotticAirway" },
          { label: "Venous Blood Sampling (Labs)", group: "Skills", category: "simulation_skills", subcategory: "venous_blood_sampling", minimum: 4, progress: ["venousBloodSamplingLabs", "venousBloodSamplingSimulation"], credit: "venousBloodSamplingSimulation" },
          { label: "End-tidal CO2 Monitoring & Interpretation of Waveform Capnography", group: "Skills", category: "simulation_skills", subcategory: "etco2", minimum: 4, progress: ["waveformCapnography", "endTidalCO2WaveformCapnography"], credit: "endTidalCO2WaveformCapnography" },
        ],
      },
    ],
  },
  "2024 EMT/AEMT Combo": {
    name: "2024 EMT/AEMT Combo",
    level: "aemt",
    sections: [
      {
        id: "hours",
        title: "Clinical/Field Hours",
        items: [
          { label: "Field: Ambulance", category: "hours", subcategory: "field ambulance", minimum: 84, progress: ["ambulanceHours"] },
          { label: "Field: MFR", category: "hours", subcategory: "field mfr", minimum: null, progress: ["mfrHours"] },
          { label: "Clinical", category: "hours", subcategory: "clinical", minimum: null, progress: ["totalClinicalHours"] },
          { label: "Capstone Field Internship", category: "hours", subcategory: "capstone field internship", minimum: 24, progress: ["fieldInternshipHours"] },
          { label: "TOTAL HOURS", category: "hours", subcategory: "total hours", minimum: 144, progress: ["totalHours"] },
        ],
      },
      {
        id: "ages",
        title: "Patient Assessment by Age",
        items: [
          { label: "Pediatric (0-18 years)", category: "age", subcategory: "pediatric", minimum: 7, progress: ["totalPediatricContacts"] },
          { label: "Adult (19-64 years)", category: "age", subcategory: "adult", minimum: 15, progress: ["adultContacts"] },
          { label: "Geriatric (65+ years)", category: "age", subcategory: "geriatric", minimum: 10, progress: ["geriatricContacts"] },
          { label: "TOTAL ASSESSMENTS", category: "age", subcategory: "total assessments", minimum: 50, progress: ["totalPatientContacts"] },
        ],
      },
      {
        id: "pathology",
        title: "Patient Assessment by Pathology",
        items: [
          { label: "Cardiac Arrest", category: "pathology", subcategory: "cardiac arrest", minimum: null, progress: ["cardiacArrestContacts"] },
          { label: "Cardiac Patho/Complaint", category: "pathology", subcategory: "cardiac patho complaint", minimum: 4, progress: ["cardiacPathoContacts"] },
          { label: "Distressed Neonate", category: "pathology", subcategory: "distressed neonate", minimum: null, progress: ["distressedNeonateContacts"] },
          { label: "Neuro Patho/Complaint", category: "pathology", subcategory: "medical neuro patho complaint", minimum: 4, progress: ["neuroPathoContacts"] },
          { label: "OB Delivery Normal/Abnormal", category: "pathology", subcategory: "ob delivery normal abnormal", minimum: null, progress: ["obDeliveryContacts"] },
          { label: "Other Medical Complaint", category: "pathology", subcategory: "other medical complaint", minimum: 2, progress: ["otherMedicalContacts"] },
          { label: "Psychiatric/Behavior", category: "pathology", subcategory: "psychiatric behavior", minimum: 2, progress: ["psychiatricContacts"] },
          { label: "Respiratory Patho/Complaint", category: "pathology", subcategory: "respiratory patho complaint", minimum: 4, progress: ["respiratoryPathoContacts"] },
          { label: "Trauma", category: "pathology", subcategory: "trauma", minimum: 4, progress: ["traumaContacts"] },
        ],
      },
      {
        id: "skills",
        title: "Skills Completed",
        items: [
          { label: "Vital Signs (BP, Pulse, Respirations)", category: "pathology", subcategory: "vital signs", minimum: 20, progress: [] },
          { label: "Transports", category: "pathology", subcategory: "transports", minimum: 10, progress: [] },
          { label: "Defibrillation: Auto or Semi-Auto", category: "cardiac", subcategory: "defibrillation auto or semi-auto", minimum: null, progress: ["defibrillation"] },
          { label: "Performing PPV with BVM", category: "airway", subcategory: "performing ppv with bvm", minimum: null, progress: ["ppvWithBVM"] },
          { label: "Performing Chest Compressions", category: "cardiac", subcategory: "performing chest compressions", minimum: null, progress: ["chestCompressions"] },
          { label: "Performing Endotracheal Suctioning", category: "airway", subcategory: "performing endotracheal suctioning", minimum: null, progress: ["endotrachealSuction"] },
          { label: "Administering IM Injection", category: "medication", subcategory: "administering im injection", minimum: null, progress: ["imInjection"] },
          { label: "Administering Intranasal Medication", category: "medication", subcategory: "administering intranasal medication", minimum: null, progress: ["intranasalMedication"] },
          { label: "Administering Intraosseous Medication", category: "medication", subcategory: "administering intraosseous medication", minimum: null, progress: ["intraosseousMedication"] },
          { label: "Administering IV Bolus Medication", category: "medication", subcategory: "administering iv bolus medication", minimum: null, progress: ["ivBolusMedication"] },
          { label: "Other Med. Administration (PO/SL/TD)", category: "medication", subcategory: "other med administration", minimum: null, progress: ["otherMedicationAdmin"] },
          { label: "Medication Administration", category: "medication", subcategory: "medication administration", minimum: 1, progress: ["imInjection", "intranasalMedication", "intraosseousMedication", "ivBolusMedication", "otherMedicationAdmin"] },
          { label: "Establishing IV Access", category: "medication", subcategory: "establishing iv access", minimum: 10, progress: ["ivAccess"] },
          { label: "Establishing IO Access", category: "medication", subcategory: "establishing io access", minimum: null, progress: ["ioAccess"] },
          { label: "GEMSIS Elite PCRs", category: "pathology", subcategory: "gemsis elite pcrs", minimum: 30, progress: ["gemsisPcrs"] },
          { label: "Inserting Supraglottic Airway", category: "airway", subcategory: "inserting supraglottic airway", minimum: null, progress: ["supraglotticAirway"] },
          { label: "Venous Blood Sampling (Labs)", category: "medication", subcategory: "venous blood sampling", minimum: null, progress: ["venousBloodSamplingLabs"] },
          { label: "Waveform Capnography", category: "airway", subcategory: "waveform capnography", minimum: null, progress: ["waveformCapnography"] },
          { label: "Internship Team Leads", category: "capstone", subcategory: "internship team leads", minimum: 5, progress: ["successfullyLedALSCalls"] },
        ],
      },
      {
        id: "labSkills",
        title: "Isolated Lab Skills",
        items: [
          { label: "Lifting and Transferring a Patient to a Stretcher", category: "labSkills", subcategory: "lifting and transferring patient to stretcher", minimum: 2, progress: ["liftingAndTransferringPatientToStretcher"], group: "EMT Required Lab Skills" },
          { label: "Inserting an OPA", category: "labSkills", subcategory: "inserting an opa", minimum: 2, progress: ["insertingAnOPA"], group: "EMT Required Lab Skills" },
          { label: "Inserting an NPA", category: "labSkills", subcategory: "inserting a npa", minimum: 2, progress: ["insertingANPA"], group: "EMT Required Lab Skills" },
          { label: "Performing Oral Suctioning", category: "labSkills", subcategory: "performing oral suctioning", minimum: 2, progress: ["performingOralSuctioning"], group: "EMT Required Lab Skills" },
          { label: "Performing FBAO: Adult", category: "labSkills", subcategory: "performing fbao adult", minimum: 2, progress: ["performingFBAOAdult"], group: "EMT Required Lab Skills" },
          { label: "Ventilating an Adult Patient with a BVM", category: "labSkills", subcategory: "ventilating adult patient with bvm", minimum: 2, progress: ["ventilatingAdultPatientWithBVM"], group: "EMT Required Lab Skills" },
          { label: "Application of Automatic Transport Ventilator", category: "labSkills", subcategory: "application of automatic transport ventilator", minimum: 2, progress: ["applicationOfAutomaticTransportVentilator"], group: "EMT Required Lab Skills" },
          { label: "Application of CPAP", category: "labSkills", subcategory: "application of cpap", minimum: 2, progress: ["applicationOfCPAP"], group: "EMT Required Lab Skills" },
          { label: "Administering Oxygen by Nasal Cannula", category: "labSkills", subcategory: "administering oxygen by nasal cannula", minimum: 2, progress: ["administeringOxygenByNasalCannula"], group: "EMT Required Lab Skills" },
          { label: "Administering Oxygen by Non-Rebreather", category: "labSkills", subcategory: "administering oxygen by non-rebreather", minimum: 2, progress: ["administeringOxygenByNonRebreather"], group: "EMT Required Lab Skills" },
          { label: "Cardiac Monitoring: 12-lead ECG Acquisition and Transmission", category: "labSkills", subcategory: "cardiac monitoring 12 lead ecg acquisition and transmission", minimum: 2, progress: ["cardiacMonitoring12LeadECGAcquisitionAndTransmission"], group: "EMT Required Lab Skills" },
          { label: "Performing a Comprehensive Physical Assessment (Vitals, SPO2, Glucose)", category: "labSkills", subcategory: "performing comprehensive physical assessment vitals spo2 glucose", minimum: 2, progress: ["performingComprehensivePhysicalAssessmentVitalsSPO2Glucose"], group: "EMT Required Lab Skills" },
          { label: "Medication Administration (Aerosol/Nebulized, Inhaled, IM, IN, SL, Oral)", category: "labSkills", subcategory: "medication administration aerosol nebulized inhaled im ins l oral", minimum: 2, progress: ["medicationAdministrationAerosolNebulizedInhaledIMINSLOral"], group: "EMT Required Lab Skills" },
          { label: "Performing CPR: Adult", category: "labSkills", subcategory: "performing cpr adult", minimum: 2, progress: ["performingCPRAdult"], group: "EMT Required Lab Skills" },
          { label: "Mechanical CPR Device", category: "labSkills", subcategory: "mechanical cpr device", minimum: 2, progress: ["mechanicalCPRDevice"], group: "EMT Required Lab Skills" },
          { label: "Defibrillation: Automated or Semi-Automated", category: "labSkills", subcategory: "defibrillation automated or semi-automated", minimum: 2, progress: ["defibrillationAutomatedOrSemiAutomated"], group: "EMT Required Lab Skills" },
          { label: "Mechanical Patient Restraint", category: "labSkills", subcategory: "mechanical patient restraint", minimum: 2, progress: ["mechanicalPatientRestraint"], group: "EMT Required Lab Skills" },
          { label: "Performing Complicated/Uncomplicated Delivery", category: "labSkills", subcategory: "performing complicated uncomplicated delivery", minimum: 2, progress: ["performingComplicatedUncomplicatedDelivery"], group: "EMT Required Lab Skills" },
          { label: "Ventilating a Pediatric Patient with a BVM", category: "labSkills", subcategory: "ventilating pediatric patient with bvm", minimum: 2, progress: ["ventilatingPediatricPatientWithBVM"], group: "EMT Required Lab Skills" },
          { label: "Ventilating a Neonate Patient with a BVM", category: "labSkills", subcategory: "ventilating neonate patient with bvm", minimum: 2, progress: ["ventilatingNeonatePatientWithBVM"], group: "EMT Required Lab Skills" },
          { label: "Performing CPR: Pediatric", category: "labSkills", subcategory: "performing cpr pediatric", minimum: 2, progress: ["performingCPRPediatric"], group: "EMT Required Lab Skills" },
          { label: "Performing CPR: Neonate", category: "labSkills", subcategory: "performing cpr neonate", minimum: 2, progress: ["performingCPRNeonate"], group: "EMT Required Lab Skills" },
          { label: "Performing FBAO: Infant", category: "labSkills", subcategory: "performing fbao infant", minimum: 2, progress: ["performingFBAOInfant"], group: "EMT Required Lab Skills" },
          { label: "Pediatric Restraint Device for Stretcher", category: "labSkills", subcategory: "pediatric restraint device for stretcher", minimum: 2, progress: ["pediatricRestraintDeviceForStretcher"], group: "EMT Required Lab Skills" },
          { label: "Applying a Cervical Collar & LSB", category: "labSkills", subcategory: "applying cervical collar and lsb", minimum: 2, progress: ["applyingCervicalCollarAndLSB"], group: "EMT Required Lab Skills" },
          { label: "Performing Spinal Motion Restriction", category: "labSkills", subcategory: "performing spinal motion restriction", minimum: 2, progress: ["performingSpinalMotionRestriction"], group: "EMT Required Lab Skills" },
          { label: "Hemorrhage Control and Shock Management", category: "labSkills", subcategory: "hemorrhage control and shock management", minimum: 2, progress: ["hemorrhageControlAndShockManagement"], group: "EMT Required Lab Skills" },
          { label: "Dressing and Bandaging a Soft Tissue Injury", category: "labSkills", subcategory: "dressing and bandaging soft tissue injury", minimum: 2, progress: ["dressingAndBandagingSoftTissueInjury"], group: "EMT Required Lab Skills" },
          { label: "Packing a Bleeding Wound", category: "labSkills", subcategory: "packing bleeding wound", minimum: 2, progress: ["packingBleedingWound"], group: "EMT Required Lab Skills" },
          { label: "Applying an Occlusive Dressing to an Open Wound to the Thorax", category: "labSkills", subcategory: "applying occlusive dressing to open wound to thorax", minimum: 2, progress: ["applyingOcclusiveDressingToOpenWoundToThorax"], group: "EMT Required Lab Skills" },
          { label: "Stabilizing an Impaled Object", category: "labSkills", subcategory: "stabilizing impaled object", minimum: 2, progress: ["stabilizingImpaledObject"], group: "EMT Required Lab Skills" },
          { label: "Eye Irrigation", category: "labSkills", subcategory: "eye irrigation", minimum: 2, progress: ["eyeIrrigation"], group: "EMT Required Lab Skills" },
          { label: "Splinting a Suspected Long Bone Injury", category: "labSkills", subcategory: "splinting suspected long bone injury", minimum: 2, progress: ["splintingSuspectedLongBoneInjury"], group: "EMT Required Lab Skills" },
          { label: "Splinting a Suspected Joint Injury", category: "labSkills", subcategory: "splinting suspected joint injury", minimum: 2, progress: ["splintingSuspectedJointInjury"], group: "EMT Required Lab Skills" },
          { label: "Application of a Traction Splint", category: "labSkills", subcategory: "application of traction splint", minimum: 2, progress: ["applicationOfTractionSplint"], group: "EMT Required Lab Skills" },
          { label: "Supraglottic Airway Insertion & Removal", group: "Airway", category: "labSkills", subcategory: "supraglottic airway insertion removal", minimum: 5, progress: ["insertingSupraglotticAirway"] },
          { label: "Tracheal Suctioning", group: "Airway", category: "labSkills", subcategory: "tracheal suctioning", minimum: 2, progress: ["performingOralEndotrachealSuctioning"], checklist: "Performing Tracheal Suctioning" },
          { label: "End-Tidal CO2 Waveform Capnography (Side-stream and In-line)", group: "Airway", category: "labSkills", subcategory: "end-tidal co2 waveform capnography", minimum: 2, progress: ["endTidalCO2WaveformCapnography"], checklist: "Performing End Tidal CO2 Waveform Capnography" },
          { label: "Setting up an IV Fluid Administration Set and Setting the Drip Rate", group: "Medication Administration", category: "labSkills", subcategory: "setting up iv fluid administration set", minimum: 2, progress: ["settingUpIVFluidAdministrationSet"], checklist: "Setting Up an IV Fluid Administration Set and Setting the Drip Rate" },
          { label: "Establishing Intravenous Access", group: "Medication Administration", category: "labSkills", subcategory: "establishing intravenous access lab", minimum: 4, progress: ["establishingIntravenousAccess"] },
          { label: "Establishing Intraosseous Access", group: "Medication Administration", category: "labSkills", subcategory: "establishing intraosseous access lab", minimum: 4, progress: ["establishingIntraosseousAccess"], checklist: "Establishing IO Access" },
          { label: "Assembling Preloads", group: "Medication Administration", category: "labSkills", subcategory: "assembling preloads", minimum: 2, progress: ["assemblingPreloads"] },
          { label: "Draw from Ampule or Vial", group: "Medication Administration", category: "labSkills", subcategory: "draw from ampule or vial", minimum: 2, progress: ["drawFromAmpuleOrVial"] },
          { label: "Administering Intranasal Medication", group: "Medication Administration", category: "labSkills", subcategory: "administering intranasal medication lab", minimum: 2, progress: ["administeringIntranasalMedication"] },
          { label: "Administering IM Injection", group: "Medication Administration", category: "labSkills", subcategory: "administering im injection lab", minimum: 2, progress: ["administeringIMInjection"] },
          { label: "Administering SQ Injection", group: "Medication Administration", category: "labSkills", subcategory: "administering sq injection lab", minimum: 2, progress: ["administeringSQInjections"], checklist: "Administering Subcutaneous Injection" },
          { label: "IV Bolus Medication Administration", group: "Medication Administration", category: "labSkills", subcategory: "iv bolus medication administration lab", minimum: 2, progress: ["administeringIVBolusMedication"], checklist: "Administering IV Bolus" },
        ],
      },
      {
        id: "simulations",
        title: "Simulations",
        items: [
          { label: "Respiratory/Cardiac", group: "Pediatric", category: "labSims", subcategory: "pediatric respiratory cardiac", minimum: 2, progress: ["pediatricRespiratoryCardiacScenario"], name: "Pediatric: Respiratory/Cardiac" },
          { label: "Medical", group: "Pediatric", category: "labSims", subcategory: "pediatric medical", minimum: 2, progress: ["pediatricMedicalScenario"], name: "Pediatric: Medical" },
          { label: "Trauma", group: "Pediatric", category: "labSims", subcategory: "pediatric trauma", minimum: 2, progress: ["pediatricTraumaScenario"], name: "Pediatric: Trauma" },
          { label: "Cardiac", group: "Adult", category: "labSims", subcategory: "adult cardiac", minimum: 2, progress: ["adultCardiacScenario"], name: "Adult: Cardiac" },
          { label: "Medical", group: "Adult", category: "labSims", subcategory: "adult medical", minimum: 2, progress: ["adultMedicalScenario"], name: "Adult: Medical" },
          { label: "Trauma", group: "Adult", category: "labSims", subcategory: "adult trauma", minimum: 2, progress: ["adultTraumaScenario"], name: "Adult: Trauma" },
          { label: "Cardiac", group: "Geriatric", category: "labSims", subcategory: "geriatric cardiac", minimum: 2, progress: ["geriatricCardiacScenario"], name: "Geriatric: Cardiac" },
          { label: "Medical", group: "Geriatric", category: "labSims", subcategory: "geriatric medical", minimum: 2, progress: ["geriatricMedicalScenario"], name: "Geriatric: Medical" },
          { label: "Trauma", group: "Geriatric", category: "labSims", subcategory: "geriatric trauma", minimum: 2, progress: ["geriatricTraumaScenario"], name: "Geriatric: Trauma" },
        ],
      },
      {
        id: "additional",
        title: "Additional Requirements",
        items: [
          { label: "Cardiac Arrest", group: "Patient Contact or Simulation", category: "simulation_skills", subcategory: "cardiac_arrest", minimum: 2, progress: ["cardiacArrestContacts", "cardiacArrestSimulation"], simulation: "cardiacArrestSimulation" },
          { label: "Distressed Neonate", group: "Patient Contact or Simulation", category: "simulation_skills", subcategory: "distressed_neonate", minimum: 2, progress: ["distressedNeonateContacts", "distressedNeonateSimulation"], simulation: "distressedNeonateSimulation" },
          { label: "OB Delivery Normal/Abnormal", group: "Patient Contact or Simulation", category: "simulation_skills", subcategory: "ob_delivery_normal_abnormal", minimum: 2, progress: ["obDeliveryContacts", "uncomplicatedOBDelivery", "complicatedOBDeliveryProlapsedCord", "complicatedOBDeliveryBreechDelivery"], simulation: "uncomplicatedOBDelivery" },
          { label: "Defibrillation: Automated or Semi-automated", group: "Skills", category: "simulation_skills", subcategory: "defibrillation", minimum: 2, progress: ["defibrillation", "performingDefibrillation", "defibrillationAutomatedOrSemiAutomated"], credit: "defibrillationAutomatedOrSemiAutomated" },
          { label: "Performing PPV with BVM", group: "Skills", category: "simulation_skills", subcategory: "ppv_with_bvm", minimum: 4, progress: ["ppvWithBVM", "performingPPVWithBVM"], credit: "performingPPVWithBVM" },
          { label: "Performing Chest Compressions", group: "Skills", category: "simulation_skills", subcategory: "chest_compressions", minimum: 2, progress: ["chestCompressions", "performingChestCompressions"], credit: "performingChestCompressions" },
          { label: "Performing Endotracheal Suctioning", group: "Skills", category: "simulation_skills", subcategory: "endotracheal_suctioning", minimum: 2, progress: ["endotrachealSuction", "performingOralEndotrachealSuctioning"], credit: "performingOralEndotrachealSuctioning" },
          { label: "Administering IM Injection", group: "Skills", category: "simulation_skills", subcategory: "im_injection", minimum: 4, progress: ["imInjection", "administeringIMInjection"], credit: "administeringIMInjection" },
          { label: "Intranasal Medication", group: "Skills", category: "simulation_skills", subcategory: "intranasal_medication", minimum: 4, progress: ["intranasalMedication", "administeringIntranasalMedication"], credit: "administeringIntranasalMedication" },
          { label: "Intraosseous Medication", group: "Skills", category: "simulation_skills", subcategory: "intraosseous_medication", minimum: 4, progress: ["intraosseousMedication", "intraosseousMedicationSimulation"], credit: "intraosseousMedicationSimulation" },
          { label: "Administering IV Bolus Medication", group: "Skills", category: "simulation_skills", subcategory: "iv_bolus_medication", minimum: 4, progress: ["ivBolusMedication", "administeringIVBolusMedication"], credit: "administeringIVBolusMedication" },
          { label: "Other Med. Administration (PO/SL/TD)", group: "Skills", category: "simulation_skills", subcategory: "other_med_admin", minimum: 4, progress: ["otherMedicationAdmin", "otherMedicationSimulation"], credit: "otherMedicationSimulation" },
          { label: "Establishing IV Access", group: "Skills", category: "simulation_skills", subcategory: "iv_access", minimum: 4, progress: ["ivAccess", "establishingIntravenousAccess"], credit: "establishingIntravenousAccess" },
          { label: "Establishing IO Access", group: "Skills", category: "simulation_skills", subcategory: "io_access", minimum: 4, progress: ["ioAccess", "establishingIntraosseousAccess"], credit: "establishingIntraosseousAccess" },
          { label: "Inserting a Supraglottic Airway", group: "Skills", category: "simulation_skills", subcategory: "supraglottic_airway", minimum: 4, progress: ["supraglotticAirway", "insertingSupraglotticAirway"], credit: "insertingSupraglotticAirway" },
          { label: "Venous Blood Sampling (Labs)", group: "Skills", category: "simulation_skills", subcategory: "venous_blood_sampling", minimum: 4, progress: ["venousBloodSamplingLabs", "venousBloodSamplingSimulation"], credit: "venousBloodSamplingSimulation" },
          { label: "End-tidal CO2 Monitoring & Interpretation of Waveform Capnography", group: "Skills", category: "simulation_skills", subcategory: "etco2", minimum: 4, progress: ["waveformCapnography", "endTidalCO2WaveformCapnography"], credit: "endTidalCO2WaveformCapnography" },
        ],
      },
    ],
  },
  "2023 Paramedic": {
    name: "2023 Paramedic",
    level: "paramedic",
    sections: [
      {
        id: "hours",
        title: "Clinical/Field Hours",
        items: [
          { label: "Clinical: Other", category: "clinical_field_hours", subcategory: "clinical_other", minimum: null, progress: ["otherClinicalHours"] },
          { label: "Emergency Department", category: "clinical_field_hours", subcategory: "emergency_department", minimum: null, progress: ["emergencyDepartmentHours"], program: true },
          { label: "Labor and Delivery", category: "clinical_field_hours", subcategory: "labor_and_delivery", minimum: null, progress: ["laborAndDeliveryHours"], program: true },
          { label: "ICU", category: "clinical_field_hours", subcategory: "icu", minimum: null, progress: ["icuHours"], program: true },
          { label: "Psychiatric", category: "clinical_field_hours", subcategory: "psychiatric", minimum: null, progress: ["psychHours"], program: true },
          { label: "Cath Lab", category: "clinical_field_hours", subcategory: "cath_lab", minimum: null, progress: ["cathLabHours"], program: true },
          { label: "Operating Room", category: "clinical_field_hours", subcategory: "operating_room", minimum: null, progress: ["orHours"], program: true },
          { label: "Pediatrics", category: "clinical_field_hours", subcategory: "pediatrics_clinical", minimum: null, progress: ["pediatricsClinicalHours"], program: true },
          { label: "Medical Director", category: "clinical_field_hours", subcategory: "medical_director", minimum: null, progress: ["medicalDirectorHours"], program: true },
          { label: "Field: Med. First Responder", category: "clinical_field_hours", subcategory: "field_med_first_responder", minimum: null, progress: ["mfrHours"] },
          { label: "Field: Ambulance", category: "clinical_field_hours", subcategory: "field_ambulance", minimum: null, progress: ["ambulanceHours"] },
          { label: "Capstone Field Internship", category: "clinical_field_hours", subcategory: "capstone_field_internship", minimum: 48, progress: ["fieldInternshipHours"] },
          { label: "TOTAL HRS (Clinical + Field)", category: "clinical_field_hours", subcategory: "total_clinical_field_hours", minimum: 348, progress: ["totalHours"], sum: true },
        ],
      },
      {
        id: "teamLeads",
        title: "Clinical Field Internship (Capstone)",
        items: [
          { label: "ALS Team Leads during Capstone", category: "capstone", subcategory: "als_team_leads_capstone", minimum: 20, progress: ["successfullyLedALSCalls"] },
          { label: "GEMSIS Elite PCRs (Capstones)", category: "skills", subcategory: "gemsis_elite_pcrs_capstones", minimum: 20, progress: ["gemsisPcrs"], printedIn: "skills" },
        ],
      },
      {
        id: "ages",
        title: "Patient Assessment by Age",
        items: [
          { label: "Neonate (0-30 days)", group: "Pediatrics", category: "patient_assessment_age", subcategory: "neonate_0_30_days", minimum: 2, progress: ["neonateContacts"] },
          { label: "Infant (1 month-1 year)", group: "Pediatrics", category: "patient_assessment_age", subcategory: "infant_1month_1year", minimum: 2, progress: ["infantContacts"] },
          { label: "Toddler (1 to 2 years)", group: "Pediatrics", category: "patient_assessment_age", subcategory: "toddler_1_2_years", minimum: 2, progress: ["toddlerContacts"] },
          { label: "Preschool (3 to 5 years)", group: "Pediatrics", category: "patient_assessment_age", subcategory: "preschool_3_5_years", minimum: 2, progress: ["preschoolContacts"] },
          { label: "School-Aged (6 to 12 years)", group: "Pediatrics", category: "patient_assessment_age", subcategory: "school_aged_6_12_years", minimum: 2, progress: ["schoolAged6To12Contacts"] },
          { label: "Adolescent (13 to 18 years)", group: "Pediatrics", category: "patient_assessment_age", subcategory: "adolescent_13_18_years", minimum: 2, progress: ["adolescentContacts"] },
          { label: "TOTAL", group: "Pediatrics", category: "patient_assessment_age", subcategory: "total_pediatric", minimum: 30, progress: ["totalPediatricContacts"] },
          { label: "Adult (19-64 years)", category: "patient_assessment_age", subcategory: "adult_19_64_years", minimum: 60, progress: ["adultContacts"] },
          { label: "Geriatric (65+ years)", category: "patient_assessment_age", subcategory: "geriatric_65_plus", minimum: 18, progress: ["geriatricContacts"] },
          { label: "TOTAL ASSESSMENTS", category: "patient_assessment_age", subcategory: "total_patients", minimum: 108, progress: ["totalPatientContacts"] },
        ],
      },
      {
        id: "pathology",
        title: "Patient Assessment by Pathology",
        items: [
          { label: "Cardiac Arrest", category: "patient_assessment_pathology", subcategory: "cardiac_arrest", minimum: null, progress: ["cardiacArrestContacts"] },
          { label: "Cardiac Dysrhythmias", category: "patient_assessment_pathology", subcategory: "cardiac_dysrhythmias", minimum: 6, progress: ["cardiacDysrhythmiaContacts"] },
          { label: "Cardiac Patho/Complaint", category: "patient_assessment_pathology", subcategory: "cardiac_patho_complaint", minimum: 6, progress: ["cardiacPathoContacts"] },
          { label: "Distressed Neonate", category: "patient_assessment_pathology", subcategory: "distressed_neonate", minimum: null, progress: ["distressedNeonateContacts"] },
          { label: "Neuro Patho/Complaint", category: "patient_assessment_pathology", subcategory: "medical_neuro_patho_complaint", minimum: 6, progress: ["neuroPathoContacts"] },
          { label: "OB Delivery Normal/Abnormal", category: "patient_assessment_pathology", subcategory: "ob_delivery_normal_abnormal", minimum: null, progress: ["obDeliveryContacts"] },
          { label: "Other Medical Complaint", category: "patient_assessment_pathology", subcategory: "other_medical_complaint", minimum: 6, progress: ["otherMedicalContacts"] },
          { label: "Psychiatric/Behavior", category: "patient_assessment_pathology", subcategory: "psychiatric_behavior", minimum: 6, progress: ["psychiatricContacts"] },
          { label: "Respiratory Patho/Complaint", category: "patient_assessment_pathology", subcategory: "respiratory_patho_complaint", minimum: 4, progress: ["respiratoryPathoContacts"] },
          { label: "Trauma", category: "patient_assessment_pathology", subcategory: "trauma", minimum: 9, progress: ["traumaContacts"] },
        ],
      },
      {
        id: "skills",
        title: "Skills Completed",
        items: [
          { label: "Defibrillation", category: "skills", subcategory: "defibrillation", minimum: null, progress: ["defibrillation"] },
          { label: "Synchronized Cardioversion", category: "skills", subcategory: "synchronized_cardioversion", minimum: null, progress: ["synchronizedCardioversion"] },
          { label: "Transcutaneous Pacing", category: "skills", subcategory: "transcutaneous_pacing", minimum: null, progress: ["transcutaneousPacing"] },
          { label: "PPV with BVM", category: "skills", subcategory: "ppv_with_bvm", minimum: 5, progress: ["ppvWithBVM"] },
          { label: "Chest Compressions", category: "skills", subcategory: "chest_compressions", minimum: null, progress: ["chestCompressions"] },
          { label: "Endotracheal Intubation", category: "skills", subcategory: "endotracheal_intubation", minimum: 5, progress: ["endotrachealIntubation"] },
          { label: "Supraglottic Airway", category: "skills", subcategory: "supraglottic_airway", minimum: null, progress: ["supraglotticAirway"] },
          { label: "Endotracheal Suctioning", category: "skills", subcategory: "endotracheal_suctioning", minimum: null, progress: ["endotrachealSuction"] },
          { label: "FBAO removal with Magill Forceps", category: "skills", subcategory: "fbao_removal_magill_forceps", minimum: null, progress: ["fbaoRemovalMcGillForceps"] },
          { label: "Cricothyrotomy", category: "skills", subcategory: "cricothyrotomy", minimum: null, progress: ["cricothyrotomy"] },
          { label: "Needle Decompression", category: "skills", subcategory: "needle_decompression", minimum: null, progress: ["needleDecompression"] },
          { label: "IV Access", category: "skills", subcategory: "iv_access", minimum: 25, progress: ["ivAccess"] },
          { label: "IO Access", category: "skills", subcategory: "io_access", minimum: null, progress: ["ioAccess"] },
          { label: "IV Bolus Medication", category: "skills", subcategory: "iv_bolus_medication", minimum: 10, progress: ["ivBolusMedication"] },
          { label: "IV Infusion Medication", category: "skills", subcategory: "iv_infusion_medication", minimum: null, progress: ["ivInfusionMedication"] },
          { label: "IM Injection", category: "skills", subcategory: "im_injection", minimum: 2, progress: ["imInjection"] },
        ],
      },
      {
        id: "labSkills",
        title: "Isolated Lab Skills",
        items: [
          { label: "Establishing Intravenous Access", category: "lab_isolated_skills", subcategory: "iv_access", minimum: 2, progress: ["establishingIntravenousAccess"] },
          { label: "Administering IV Infusion Medication", category: "lab_isolated_skills", subcategory: "iv_infusion_medication", minimum: 2, progress: ["administeringIVInfusionMedication"], checklist: "Administering IV Infusion" },
          { label: "Administering IV Bolus Medication", category: "lab_isolated_skills", subcategory: "iv_bolus_medication", minimum: 2, progress: ["administeringIVBolusMedication"], checklist: "Administering IV Bolus", inSimulations: true },
          { label: "Administering IM Injection", category: "lab_isolated_skills", subcategory: "im_injection", minimum: 2, progress: ["administeringIMInjection"] },
          { label: "Establishing Intraosseous Access", category: "lab_isolated_skills", subcategory: "io_access", minimum: 2, progress: ["establishingIntraosseousAccess"], checklist: "Establishing IO Access" },
          { label: "Performing PPV with BVM", category: "lab_isolated_skills", subcategory: "ppv_with_bvm", minimum: 2, progress: ["performingPPVWithBVM"], checklist: "Performing PPV BVM" },
          { label: "Performing Oral Endotracheal Suctioning", category: "lab_isolated_skills", subcategory: "endotracheal_suctioning", minimum: 2, progress: ["performingOralEndotrachealSuctioning"], checklist: "Performing Oral/ET Suctioning" },
          { label: "Performing FBAO removal using Magill Forceps", category: "lab_isolated_skills", subcategory: "fbao_removal_magill_forceps", minimum: 2, progress: ["performingFBAORemovalMagillForceps"], checklist: "Performing FBAO Removal" },
          { label: "Performing Cricothyrotomy", category: "lab_isolated_skills", subcategory: "cricothyrotomy", minimum: 2, progress: ["performingCricothyrotomy"] },
          { label: "Inserting Supraglottic Airway", category: "lab_isolated_skills", subcategory: "supraglottic_airway", minimum: 2, progress: ["insertingSupraglotticAirway"] },
          { label: "Performing Needle Decompression of the Chest", category: "lab_isolated_skills", subcategory: "needle_decompression", minimum: 2, progress: ["performingNeedleDecompressionChest"], checklist: "Performing Needle Decompression" },
          { label: "Performing Synchronized Cardioversion", category: "lab_isolated_skills", subcategory: "synchronized_cardioversion", minimum: 2, progress: ["performingSynchronizedCardioversion"] },
          { label: "Performing Defibrillation", category: "lab_isolated_skills", subcategory: "defibrillation", minimum: 2, progress: ["performingDefibrillation"] },
          { label: "Performing Transcutaneous Pacing", category: "lab_isolated_skills", subcategory: "transcutaneous_pacing", minimum: 2, progress: ["performingTranscutaneousPacing"] },
          { label: "Performing Chest Compressions", category: "lab_isolated_skills", subcategory: "chest_compressions", minimum: 2, progress: ["performingChestCompressions"] },
        ],
      },
      {
        id: "simulations",
        title: "Lab Simulations",
        items: [
          { label: "Trauma Simulation (Peds)", category: "lab_simulations", subcategory: "trauma_simulation_peds", minimum: 1, progress: ["traumaSimulationPeds"] },
          { label: "Trauma Simulation (Adult)", category: "lab_simulations", subcategory: "trauma_simulation_adult", minimum: 1, progress: ["traumaSimulationAdult"] },
          { label: "Psychiatric Simulation", category: "lab_simulations", subcategory: "psychiatric_simulation", minimum: 1, progress: ["psychiatricSimulation"] },
          { label: "Complicated OB Delivery-Prolapsed Cord", category: "lab_simulations", subcategory: "complicated_ob_prolapsed_cord", minimum: 1, progress: ["complicatedOBDeliveryProlapsedCord"] },
          { label: "Complicated OB Delivery-Breech Delivery", category: "lab_simulations", subcategory: "complicated_ob_breech_delivery", minimum: 1, progress: ["complicatedOBDeliveryBreechDelivery"] },
          { label: "Distressed Neonate Simulation", category: "lab_simulations", subcategory: "distressed_neonate_simulation", minimum: 1, progress: ["distressedNeonateSimulation"] },
          { label: "Cardiac Complaint Simulation", category: "lab_simulations", subcategory: "cardiac_complaint_simulation", minimum: 1, progress: ["cardiacComplaintSimulation"] },
          { label: "Cardiac Arrest Simulation", category: "lab_simulations", subcategory: "cardiac_arrest_simulation", minimum: 1, progress: ["cardiacArrestSimulation"] },
          { label: "Stroke Simulation (Geriatric)", category: "lab_simulations", subcategory: "stroke_simulation_geriatric", minimum: 1, progress: ["strokeSimulationGeriatric"] },
          { label: "Respiratory Simulation (Peds)", category: "lab_simulations", subcategory: "respiratory_simulation_peds", minimum: 1, progress: ["respiratorySimulationPeds"] },
          { label: "Respiratory Simulation (Geriatric)", category: "lab_simulations", subcategory: "respiratory_simulation_geriatric", minimum: 1, progress: ["respiratorySimulationGeriatric"] },
          { label: "Sepsis Simulation (Geriatric)", category: "lab_simulations", subcategory: "sepsis_simulation_geriatric", minimum: 1, progress: ["sepsisSimulationGeriatric"] },
          { label: "Behavioral Simulation", category: "lab_simulations", subcategory: "behavioral_simulation", minimum: null, progress: ["behavioralSimulation"] },
          { label: "Uncomplicated OB Delivery", category: "lab_simulations", subcategory: "uncomplicated_ob_delivery", minimum: null, progress: ["uncomplicatedOBDelivery"] },
          { label: "Cardiac Dysrhythmia Simulation", category: "lab_simulations", subcategory: "cardiac_dysrhythmia_simulation", minimum: null, progress: ["cardiacDysrhythmiaSimulation"] },
          { label: "Neurological Simulation", category: "lab_simulations", subcategory: "neurological_simulation", minimum: null, progress: ["neurologicalSimulation"] },
          { label: "Respiratory Simulation", category: "lab_simulations", subcategory: "respiratory_simulation", minimum: null, progress: ["respiratorySimulation"] },
          { label: "Other Medical Simulation", category: "lab_simulations", subcategory: "other_medical_simulation", minimum: null, progress: ["otherMedicalSimulation"] },
        ],
      },
      {
        id: "additional",
        title: "Additional Requirements",
        items: [
          { label: "Cardiac Arrest", group: "Patient Contact or Simulation", category: "simulation_skills", subcategory: "cardiac_arrest", minimum: 2, progress: ["cardiacArrestContacts", "cardiacArrestSimulation"] },
          { label: "Distressed Neonate", group: "Patient Contact or Simulation", category: "simulation_skills", subcategory: "distressed_neonate", minimum: 2, progress: ["distressedNeonateContacts", "distressedNeonateSimulation"] },
          { label: "OB Delivery Normal/Abnormal", group: "Patient Contact or Simulation", category: "simulation_skills", subcategory: "ob_delivery_normal_abnormal", minimum: 2, progress: ["obDeliveryContacts", "uncomplicatedOBDelivery", "complicatedOBDeliveryProlapsedCord", "complicatedOBDeliveryBreechDelivery"] },
          { label: "Defibrillation", group: "Skills", category: "simulation_skills", subcategory: "defibrillation", minimum: 2, progress: ["defibrillation", "performingDefibrillation"], credit: "performingDefibrillation" },
          { label: "Synchronized Cardioversion", group: "Skills", category: "simulation_skills", subcategory: "synchronized_cardioversion", minimum: 2, progress: ["synchronizedCardioversion", "performingSynchronizedCardioversion"], credit: "performingSynchronizedCardioversion" },
          { label: "Transcutaneous Pacing", group: "Skills", category: "simulation_skills", subcategory: "transcutaneous_pacing", minimum: 2, progress: ["transcutaneousPacing", "performingTranscutaneousPacing"], credit: "performingTranscutaneousPacing" },
          { label: "Performing PPV with BVM", group: "Skills", category: "simulation_skills", subcategory: "ppv_with_bvm", minimum: 10, progress: ["ppvWithBVM", "performingPPVWithBVM"], credit: "performingPPVWithBVM" },
          { label: "Performing Chest Compressions", group: "Skills", category: "simulation_skills", subcategory: "chest_compressions", minimum: 2, progress: ["chestCompressions", "performingChestCompressions"], credit: "performingChestCompressions" },
          { label: "Endotracheal Intubation", group: "Skills", category: "simulation_skills", subcategory: "endotracheal_intubation", minimum: 10, progress: ["endotrachealIntubation", "endotrachealIntubationSimulation"], credit: "endotrachealIntubationSimulation" },
          { label: "Supraglottic Airway", group: "Skills", category: "simulation_skills", subcategory: "supraglottic_airway", minimum: 10, progress: ["supraglotticAirway", "insertingSupraglotticAirway"], credit: "insertingSupraglotticAirway" },
          { label: "Performing Endotracheal Suctioning", group: "Skills", category: "simulation_skills", subcategory: "endotracheal_suctioning", minimum: 2, progress: ["endotrachealSuction", "performingOralEndotrachealSuctioning"], credit: "performingOralEndotrachealSuctioning" },
          { label: "FBAO removal with Magill Forceps", group: "Skills", category: "simulation_skills", subcategory: "fbao_removal_magill_forceps", minimum: 2, progress: ["fbaoRemovalMcGillForceps", "performingFBAORemovalMagillForceps"], credit: "performingFBAORemovalMagillForceps" },
          { label: "Cricothyrotomy", group: "Skills", category: "simulation_skills", subcategory: "cricothyrotomy", minimum: 2, progress: ["cricothyrotomy", "performingCricothyrotomy"], credit: "performingCricothyrotomy" },
          { label: "Needle Decompression", group: "Skills", category: "simulation_skills", subcategory: "needle_decompression", minimum: 2, progress: ["needleDecompression", "performingNeedleDecompressionChest"], credit: "performingNeedleDecompressionChest" },
          { label: "Establishing IO Access", group: "Skills", category: "simulation_skills", subcategory: "io_access", minimum: 2, progress: ["ioAccess", "establishingIntraosseousAccess"], credit: "establishingIntraosseousAccess" },
          { label: "IV Infusion Medication", group: "Skills", category: "simulation_skills", subcategory: "iv_infusion_medication", minimum: 2, progress: ["ivInfusionMedication", "administeringIVInfusionMedication"], credit: "administeringIVInfusionMedication" },
        ],
      },
    ],
  },
  "2024 AEMT/Paramedic Combo": {
    name: "2024 AEMT/Paramedic Combo",
    level: "paramedic",
    sections: [
      {
        id: "hours",
        title: "Clinical/Field Hours",
        items: [
          { label: "Clinical: Other", category: "clinical_field_hours", subcategory: "clinical_other", minimum: null, progress: ["otherClinicalHours"] },
          { label: "Emergency Department", category: "clinical_field_hours", subcategory: "emergency_department", minimum: null, progress: ["emergencyDepartmentHours"], program: true },
          { label: "Labor and Delivery", category: "clinical_field_hours", subcategory: "labor_and_delivery", minimum: null, progress: ["laborAndDeliveryHours"], program: true },
          { label: "ICU", category: "clinical_field_hours", subcategory: "icu", minimum: null, progress: ["icuHours"], program: true },
          { label: "Psychiatric", category: "clinical_field_hours", subcategory: "psychiatric", minimum: null, progress: ["psychHours"], program: true },
          { label: "Cath Lab", category: "clinical_field_hours", subcategory: "cath_lab", minimum: null, progress: ["cathLabHours"], program: true },
          { label: "Operating Room", category: "clinical_field_hours", subcategory: "operating_room", minimum: null, progress: ["orHours"], program: true },
          { label: "Pediatrics", category: "clinical_field_hours", subcategory: "pediatrics_clinical", minimum: null, progress: ["pediatricsClinicalHours"], program: true },
          { label: "Medical Director", category: "clinical_field_hours", subcategory: "medical_director", minimum: null, progress: ["medicalDirectorHours"], program: true },
          { label: "Field: Med. First Responder", category: "clinical_field_hours", subcategory: "field_med_first_responder", minimum: null, progress: ["mfrHours"] },
          { label: "Field: Ambulance", category: "clinical_field_hours", subcategory: "field_ambulance", minimum: null, progress: ["ambulanceHours"] },
          { label: "Capstone Field Internship", category: "clinical_field_hours", subcategory: "capstone_field_internship", minimum: 60, progress: ["fieldInternshipHours"] },
          { label: "TOTAL HRS (Clinical + Field)", category: "clinical_field_hours", subcategory: "total_clinical_field_hours", minimum: 396, progress: ["totalHours"], sum: true },
        ],
      },
      {
        id: "teamLeads",
        title: "Clinical Field Internship (Capstone)",
        items: [
          { label: "ALS Team Leads during Capstone", category: "capstone", subcategory: "als_team_leads_capstone", minimum: 25, progress: ["successfullyLedALSCalls"] },
          { label: "GEMSIS Elite PCRs (Capstones)", category: "skills", subcategory: "gemsis_elite_pcrs_capstones", minimum: 25, progress: ["gemsisPcrs"], printedIn: "skills" },
        ],
      },
      {
        id: "ages",
        title: "Patient Assessment by Age",
        items: [
          { label: "Neonate (0-30 days)", group: "Pediatrics", category: "patient_assessment_age", subcategory: "neonate_0_30_days", minimum: 2, progress: ["neonateContacts"] },
          { label: "Infant (1 month-1 year)", group: "Pediatrics", category: "patient_assessment_age", subcategory: "infant_1month_1year", minimum: 2, progress: ["infantContacts"] },
          { label: "Toddler (1 to 2 years)", group: "Pediatrics", category: "patient_assessment_age", subcategory: "toddler_1_2_years", minimum: 2, progress: ["toddlerContacts"] },
          { label: "Preschool (3 to 5 years)", group: "Pediatrics", category: "patient_assessment_age", subcategory: "preschool_3_5_years", minimum: 2, progress: ["preschoolContacts"] },
          { label: "School-Aged (6 to 12 years)", group: "Pediatrics", category: "patient_assessment_age", subcategory: "school_aged_6_12_years", minimum: 2, progress: ["schoolAged6To12Contacts"] },
          { label: "Adolescent (13 to 18 years)", group: "Pediatrics", category: "patient_assessment_age", subcategory: "adolescent_13_18_years", minimum: 2, progress: ["adolescentContacts"] },
          { label: "TOTAL", group: "Pediatrics", category: "patient_assessment_age", subcategory: "total_pediatric", minimum: 30, progress: ["totalPediatricContacts"] },
          { label: "Adult (19-64 years)", category: "patient_assessment_age", subcategory: "adult_19_64_years", minimum: 60, progress: ["adultContacts"] },
          { label: "Geriatric (65+ years)", category: "patient_assessment_age", subcategory: "geriatric_65_plus", minimum: 20, progress: ["geriatricContacts"] },
          { label: "TOTAL ASSESSMENTS", category: "patient_assessment_age", subcategory: "total_patients", minimum: 125, progress: ["totalPatientContacts"] },
        ],
      },
      {
        id: "pathology",
        title: "Patient Assessment by Pathology",
        items: [
          { label: "Cardiac Arrest", category: "patient_assessment_pathology", subcategory: "cardiac_arrest", minimum: null, progress: ["cardiacArrestContacts"] },
          { label: "Cardiac Dysrhythmias", category: "patient_assessment_pathology", subcategory: "cardiac_dysrhythmias", minimum: 6, progress: ["cardiacDysrhythmiaContacts"] },
          { label: "Cardiac Patho/Complaint", category: "patient_assessment_pathology", subcategory: "cardiac_patho_complaint", minimum: 8, progress: ["cardiacPathoContacts"] },
          { label: "Distressed Neonate", category: "patient_assessment_pathology", subcategory: "distressed_neonate", minimum: null, progress: ["distressedNeonateContacts"] },
          { label: "Neuro Patho/Complaint", category: "patient_assessment_pathology", subcategory: "medical_neuro_patho_complaint", minimum: 8, progress: ["neuroPathoContacts"] },
          { label: "OB Delivery Normal/Abnormal", category: "patient_assessment_pathology", subcategory: "ob_delivery_normal_abnormal", minimum: null, progress: ["obDeliveryContacts"] },
          { label: "Other Medical Complaint", category: "patient_assessment_pathology", subcategory: "other_medical_complaint", minimum: 6, progress: ["otherMedicalContacts"] },
          { label: "Psychiatric/Behavior", category: "patient_assessment_pathology", subcategory: "psychiatric_behavior", minimum: 6, progress: ["psychiatricContacts"] },
          { label: "Respiratory Patho/Complaint", category: "patient_assessment_pathology", subcategory: "respiratory_patho_complaint", minimum: 6, progress: ["respiratoryPathoContacts"] },
          { label: "Trauma", category: "patient_assessment_pathology", subcategory: "trauma", minimum: 10, progress: ["traumaContacts"] },
        ],
      },
      {
        id: "skills",
        title: "Skills Completed",
        items: [
          { label: "Defibrillation", category: "skills", subcategory: "defibrillation", minimum: null, progress: ["defibrillation"] },
          { label: "Synchronized Cardioversion", category: "skills", subcategory: "synchronized_cardioversion", minimum: null, progress: ["synchronizedCardioversion"] },
          { label: "Transcutaneous Pacing", category: "skills", subcategory: "transcutaneous_pacing", minimum: null, progress: ["transcutaneousPacing"] },
          { label: "PPV with BVM", category: "skills", subcategory: "ppv_with_bvm", minimum: 5, progress: ["ppvWithBVM"] },
          { label: "Chest Compressions", category: "skills", subcategory: "chest_compressions", minimum: null, progress: ["chestCompressions"] },
          { label: "Endotracheal Intubation", category: "skills", subcategory: "endotracheal_intubation", minimum: 5, progress: ["endotrachealIntubation"] },
          { label: "Supraglottic Airway", category: "skills", subcategory: "supraglottic_airway", minimum: null, progress: ["supraglotticAirway"] },
          { label: "Endotracheal Suctioning", category: "skills", subcategory: "endotracheal_suctioning", minimum: null, progress: ["endotrachealSuction"] },
          { label: "FBAO removal with Magill Forceps", category: "skills", subcategory: "fbao_removal_magill_forceps", minimum: null, progress: ["fbaoRemovalMcGillForceps"] },
          { label: "Cricothyrotomy", category: "skills", subcategory: "cricothyrotomy", minimum: null, progress: ["cricothyrotomy"] },
          { label: "Needle Decompression", category: "skills", subcategory: "needle_decompression", minimum: null, progress: ["needleDecompression"] },
          { label: "IV Access", category: "skills", subcategory: "iv_access", minimum: 30, progress: ["ivAccess"] },
          { label: "IO Access", category: "skills", subcategory: "io_access", minimum: null, progress: ["ioAccess"] },
          { label: "IV Bolus Medication", category: "skills", subcategory: "iv_bolus_medication", minimum: 10, progress: ["ivBolusMedication"] },
          { label: "IV Infusion Medication", category: "skills", subcategory: "iv_infusion_medication", minimum: null, progress: ["ivInfusionMedication"] },
          { label: "IM Injection", category: "skills", subcategory: "im_injection", minimum: 2, progress: ["imInjection"] },
          { label: "Intranasal Medication", category: "skills", subcategory: "intranasal_medication", minimum: null, progress: ["intranasalMedication"] },
          { label: "Intraosseous Medication", category: "skills", subcategory: "intraosseous_medication", minimum: null, progress: ["intraosseousMedication"] },
          { label: "Other Med Administration (PO/SL/TD/Etc)", category: "skills", subcategory: "other_med_admin", minimum: null, progress: ["otherMedicationAdmin"] },
          { label: "Venous Blood Sampling (Labs)", category: "skills", subcategory: "venous_blood_sampling", minimum: null, progress: ["venousBloodSamplingLabs"] },
          { label: "Waveform Capnography", category: "skills", subcategory: "etco2", minimum: null, progress: ["waveformCapnography"] },
        ],
      },
      {
        id: "labSkills",
        title: "Isolated Lab Skills",
        items: [
          { label: "Establishing Intravenous Access", category: "lab_isolated_skills", subcategory: "iv_access", minimum: 4, progress: ["establishingIntravenousAccess"] },
          { label: "Administering IV Infusion Medication", category: "lab_isolated_skills", subcategory: "iv_infusion_medication", minimum: 2, progress: ["administeringIVInfusionMedication"], checklist: "Administering IV Infusion" },
          { label: "Administering IV Bolus Medication", category: "lab_isolated_skills", subcategory: "iv_bolus_medication", minimum: 2, progress: ["administeringIVBolusMedication"], checklist: "Administering IV Bolus", inSimulations: true },
          { label: "Administering IM Injection", category: "lab_isolated_skills", subcategory: "im_injection", minimum: 3, progress: ["administeringIMInjection"] },
          { label: "Establishing Intraosseous Access", category: "lab_isolated_skills", subcategory: "io_access", minimum: 4, progress: ["establishingIntraosseousAccess"], checklist: "Establishing IO Access" },
          { label: "Performing PPV with BVM", category: "lab_isolated_skills", subcategory: "ppv_with_bvm", minimum: 2, progress: ["performingPPVWithBVM"], checklist: "Performing PPV BVM" },
          { label: "Performing Oral Endotracheal Suctioning", category: "lab_isolated_skills", subcategory: "endotracheal_suctioning", minimum: 3, progress: ["performingOralEndotrachealSuctioning"], checklist: "Performing Oral/ET Suctioning" },
          { label: "Performing FBAO removal using Magill Forceps", category: "lab_isolated_skills", subcategory: "fbao_removal_magill_forceps", minimum: 2, progress: ["performingFBAORemovalMagillForceps"], checklist: "Performing FBAO Removal" },
          { label: "Performing Cricothyrotomy", category: "lab_isolated_skills", subcategory: "cricothyrotomy", minimum: 2, progress: ["performingCricothyrotomy"] },
          { label: "Inserting Supraglottic Airway", category: "lab_isolated_skills", subcategory: "supraglottic_airway", minimum: 3, progress: ["insertingSupraglotticAirway"] },
          { label: "Performing Needle Decompression of the Chest", category: "lab_isolated_skills", subcategory: "needle_decompression", minimum: 2, progress: ["performingNeedleDecompressionChest"], checklist: "Performing Needle Decompression" },
          { label: "Performing Synchronized Cardioversion", category: "lab_isolated_skills", subcategory: "synchronized_cardioversion", minimum: 2, progress: ["performingSynchronizedCardioversion"] },
          { label: "Performing Defibrillation", category: "lab_isolated_skills", subcategory: "defibrillation", minimum: 2, progress: ["performingDefibrillation"] },
          { label: "Performing Transcutaneous Pacing", category: "lab_isolated_skills", subcategory: "transcutaneous_pacing", minimum: 2, progress: ["performingTranscutaneousPacing"] },
          { label: "Performing Chest Compressions", category: "lab_isolated_skills", subcategory: "chest_compressions", minimum: 2, progress: ["performingChestCompressions"] },
          { label: "End-tidal CO2 Waveform Capnography", category: "lab_isolated_skills", subcategory: "etco2", minimum: 2, progress: ["endTidalCO2WaveformCapnography"], checklist: "Performing End Tidal CO2 Waveform Capnography" },
          { label: "Setting up an IV Fluid Administration Set and Drip Rate", category: "lab_isolated_skills", subcategory: "iv_fluid_admin_set", minimum: 2, progress: ["settingUpIVFluidAdministrationSet"], checklist: "Setting Up an IV Fluid Administration Set and Setting the Drip Rate" },
          { label: "Assembling Preloads", category: "lab_isolated_skills", subcategory: "assembling_preloads", minimum: 2, progress: ["assemblingPreloads"] },
          { label: "Draw from an Ampule or Vial", category: "lab_isolated_skills", subcategory: "draw_from_ampule_vial", minimum: 2, progress: ["drawFromAmpuleOrVial"], checklist: "Draw from Ampule or Vial" },
          { label: "Administering Intranasal Medication", category: "lab_isolated_skills", subcategory: "intranasal_medication", minimum: 2, progress: ["administeringIntranasalMedication"] },
          { label: "Administering SQ Injections", category: "lab_isolated_skills", subcategory: "sq_injection", minimum: 2, progress: ["administeringSQInjections"], checklist: "Administering Subcutaneous Injection" },
        ],
      },
      {
        id: "simulations",
        title: "Lab Simulations",
        items: [
          { label: "Trauma Simulation (Peds)", category: "lab_simulations", subcategory: "trauma_simulation_peds", minimum: 1, progress: ["traumaSimulationPeds"] },
          { label: "Trauma Simulation (Adult)", category: "lab_simulations", subcategory: "trauma_simulation_adult", minimum: 1, progress: ["traumaSimulationAdult"] },
          { label: "Psychiatric Simulation", category: "lab_simulations", subcategory: "psychiatric_simulation", minimum: 1, progress: ["psychiatricSimulation"] },
          { label: "Complicated OB Delivery-Prolapsed Cord", category: "lab_simulations", subcategory: "complicated_ob_prolapsed_cord", minimum: 1, progress: ["complicatedOBDeliveryProlapsedCord"] },
          { label: "Complicated OB Delivery-Breech Delivery", category: "lab_simulations", subcategory: "complicated_ob_breech_delivery", minimum: 1, progress: ["complicatedOBDeliveryBreechDelivery"] },
          { label: "Distressed Neonate Simulation", category: "lab_simulations", subcategory: "distressed_neonate_simulation", minimum: 1, progress: ["distressedNeonateSimulation"] },
          { label: "Cardiac Complaint Simulation", category: "lab_simulations", subcategory: "cardiac_complaint_simulation", minimum: 1, progress: ["cardiacComplaintSimulation"] },
          { label: "Cardiac Arrest Simulation", category: "lab_simulations", subcategory: "cardiac_arrest_simulation", minimum: 1, progress: ["cardiacArrestSimulation"] },
          { label: "Stroke Simulation (Geriatric)", category: "lab_simulations", subcategory: "stroke_simulation_geriatric", minimum: 1, progress: ["strokeSimulationGeriatric"] },
          { label: "Respiratory Simulation (Peds)", category: "lab_simulations", subcategory: "respiratory_simulation_peds", minimum: 1, progress: ["respiratorySimulationPeds"] },
          { label: "Respiratory Simulation (Geriatric)", category: "lab_simulations", subcategory: "respiratory_simulation_geriatric", minimum: 1, progress: ["respiratorySimulationGeriatric"] },
          { label: "Sepsis Simulation (Geriatric)", category: "lab_simulations", subcategory: "sepsis_simulation_geriatric", minimum: 1, progress: ["sepsisSimulationGeriatric"] },
          { label: "Behavioral Simulation", category: "lab_simulations", subcategory: "behavioral_simulation", minimum: 1, progress: ["behavioralSimulation"] },
          { label: "Uncomplicated OB Delivery", category: "lab_simulations", subcategory: "uncomplicated_ob_delivery", minimum: 1, progress: ["uncomplicatedOBDelivery"] },
          { label: "Cardiac Dysrhythmia Simulation", category: "lab_simulations", subcategory: "cardiac_dysrhythmia_simulation", minimum: 1, progress: ["cardiacDysrhythmiaSimulation"] },
          { label: "Neurological Simulation", category: "lab_simulations", subcategory: "neurological_simulation", minimum: 1, progress: ["neurologicalSimulation"] },
          { label: "Respiratory Simulation", category: "lab_simulations", subcategory: "respiratory_simulation", minimum: 1, progress: ["respiratorySimulation"] },
          { label: "Other Medical Simulation", category: "lab_simulations", subcategory: "other_medical_simulation", minimum: 1, progress: ["otherMedicalSimulation"] },
        ],
      },
      {
        id: "additional",
        title: "Additional Requirements",
        items: [
          { label: "Cardiac Arrest", group: "Patient Contact or Simulation", category: "simulation_skills", subcategory: "cardiac_arrest", minimum: 4, progress: ["cardiacArrestContacts", "cardiacArrestSimulation"] },
          { label: "Distressed Neonate", group: "Patient Contact or Simulation", category: "simulation_skills", subcategory: "distressed_neonate", minimum: 4, progress: ["distressedNeonateContacts", "distressedNeonateSimulation"] },
          { label: "OB Delivery Normal/Abnormal", group: "Patient Contact or Simulation", category: "simulation_skills", subcategory: "ob_delivery_normal_abnormal", minimum: 4, progress: ["obDeliveryContacts", "uncomplicatedOBDelivery", "complicatedOBDeliveryProlapsedCord", "complicatedOBDeliveryBreechDelivery"] },
          { label: "Defibrillation", group: "Skills", category: "simulation_skills", subcategory: "defibrillation", minimum: 4, progress: ["defibrillation", "performingDefibrillation"], credit: "performingDefibrillation" },
          { label: "Synchronized Cardioversion", group: "Skills", category: "simulation_skills", subcategory: "synchronized_cardioversion", minimum: 2, progress: ["synchronizedCardioversion", "performingSynchronizedCardioversion"], credit: "performingSynchronizedCardioversion" },
          { label: "Transcutaneous Pacing", group: "Skills", category: "simulation_skills", subcategory: "transcutaneous_pacing", minimum: 2, progress: ["transcutaneousPacing", "performingTranscutaneousPacing"], credit: "performingTranscutaneousPacing" },
          { label: "Performing PPV with BVM", group: "Skills", category: "simulation_skills", subcategory: "ppv_with_bvm", minimum: 12, progress: ["ppvWithBVM", "performingPPVWithBVM"], credit: "performingPPVWithBVM" },
          { label: "Performing Chest Compressions", group: "Skills", category: "simulation_skills", subcategory: "chest_compressions", minimum: 4, progress: ["chestCompressions", "performingChestCompressions"], credit: "performingChestCompressions" },
          { label: "Endotracheal Intubation", group: "Skills", category: "simulation_skills", subcategory: "endotracheal_intubation", minimum: 10, progress: ["endotrachealIntubation", "endotrachealIntubationSimulation"], credit: "endotrachealIntubationSimulation" },
          { label: "Supraglottic Airway", group: "Skills", category: "simulation_skills", subcategory: "supraglottic_airway", minimum: 12, progress: ["supraglotticAirway", "insertingSupraglotticAirway"], credit: "insertingSupraglotticAirway" },
          { label: "Performing Endotracheal Suctioning", group: "Skills", category: "simulation_skills", subcategory: "endotracheal_suctioning", minimum: 4, progress: ["endotrachealSuction", "performingOralEndotrachealSuctioning"], credit: "performingOralEndotrachealSuctioning" },
          { label: "FBAO removal with Magill Forceps", group: "Skills", category: "simulation_skills", subcategory: "fbao_removal_magill_forceps", minimum: 2, progress: ["fbaoRemovalMcGillForceps", "performingFBAORemovalMagillForceps"], credit: "performingFBAORemovalMagillForceps" },
          { label: "Cricothyrotomy", group: "Skills", category: "simulation_skills", subcategory: "cricothyrotomy", minimum: 2, progress: ["cricothyrotomy", "performingCricothyrotomy"], credit: "performingCricothyrotomy" },
          { label: "Needle Decompression", group: "Skills", category: "simulation_skills", subcategory: "needle_decompression", minimum: 2, progress: ["needleDecompression", "performingNeedleDecompressionChest"], credit: "performingNeedleDecompressionChest" },
          { label: "Establishing IO Access", group: "Skills", category: "simulation_skills", subcategory: "io_access", minimum: 4, progress: ["ioAccess", "establishingIntraosseousAccess"], credit: "establishingIntraosseousAccess" },
          { label: "IV Infusion Medication", group: "Skills", category: "simulation_skills", subcategory: "iv_infusion_medication", minimum: 4, progress: ["ivInfusionMedication", "administeringIVInfusionMedication"], credit: "administeringIVInfusionMedication" },
          { label: "IM Injection", group: "Skills", category: "simulation_skills", subcategory: "im_injection", minimum: 4, progress: ["imInjection", "administeringIMInjection"], credit: "administeringIMInjection" },
          { label: "Intranasal Medication", group: "Skills", category: "simulation_skills", subcategory: "intranasal_medication", minimum: 4, progress: ["intranasalMedication", "administeringIntranasalMedication"], credit: "administeringIntranasalMedication" },
          { label: "Intraosseous Medication", group: "Skills", category: "simulation_skills", subcategory: "intraosseous_medication", minimum: 4, progress: ["intraosseousMedication", "intraosseousMedicationSimulation"], credit: "intraosseousMedicationSimulation" },
          { label: "Other Med. Administration (PO/SL/TD/Etc.)", group: "Skills", category: "simulation_skills", subcategory: "other_med_admin", minimum: 4, progress: ["otherMedicationAdmin", "otherMedicationSimulation"], credit: "otherMedicationSimulation" },
          { label: "Venous Blood Sampling (Labs)", group: "Skills", category: "simulation_skills", subcategory: "venous_blood_sampling", minimum: 4, progress: ["venousBloodSamplingLabs", "venousBloodSamplingSimulation"], credit: "venousBloodSamplingSimulation" },
          { label: "End-tidal CO2 Monitoring & Interpretation of Waveform Capnography", group: "Skills", category: "simulation_skills", subcategory: "etco2", minimum: 4, progress: ["waveformCapnography", "endTidalCO2WaveformCapnography"], credit: "endTidalCO2WaveformCapnography" },
        ],
      },
    ],
  },
  // The state has not given us an EMR form, so these are our own lists
  EMR: {
    name: "EMR",
    level: "emr",
    sections: [
      {
        id: "hours",
        title: "Clinical/Field Hours",
        items: [
          { label: "Field: Ambulance", category: "hours", subcategory: "field ambulance", minimum: null, progress: ["ambulanceHours"] },
          { label: "Field: MFR", category: "hours", subcategory: "field mfr", minimum: null, progress: ["mfrHours"] },
          { label: "Clinical", category: "hours", subcategory: "clinical", minimum: null, progress: ["totalClinicalHours"] },
          { label: "Total Hours", category: "hours", subcategory: "total hours", minimum: null, progress: ["totalHours"] },
        ],
      },
      {
        id: "ages",
        title: "Patient Assessment by Age",
        items: [
          { label: "Pediatric (0-18 years)", category: "age", subcategory: "pediatric", minimum: null, progress: ["totalPediatricContacts"] },
          { label: "Adult (19-64 years)", category: "age", subcategory: "adult", minimum: null, progress: ["adultContacts"] },
          { label: "Geriatric (65+ years)", category: "age", subcategory: "geriatric", minimum: null, progress: ["geriatricContacts"] },
          { label: "Total Assessments", category: "age", subcategory: "total assessments", minimum: null, progress: ["totalPatientContacts"] },
        ],
      },
      {
        id: "skills",
        title: "Skills Completed",
        items: [
          { label: "Vital Signs (B/P, Pulse, Respirations)", category: "pathology", subcategory: "vital signs", minimum: null, progress: [] },
          { label: "GEMSIS Elite PCRs", category: "pathology", subcategory: "gemsis elite pcrs", minimum: null, progress: ["gemsisPcrs"] },
        ],
      },
      {
        id: "labSkills",
        title: "Isolated Lab Skills",
        items: [
          { label: "Stretcher Operations Manual/Automatic", category: "labSkills", subcategory: "stretcher operations manual automatic", minimum: null, progress: ["stretcherOperationsManualAutomatic"] },
          { label: "Lifting and Transferring a Patient to a Stretcher", category: "labSkills", subcategory: "lifting transferring patient stretcher", minimum: null, progress: ["liftingTransferringPatientStretcher"] },
          { label: "Basic Airway Maneuvers (Head-Tilt, Chin-Lift and Jaw-Thrust)", category: "labSkills", subcategory: "basic airway maneuvers", minimum: null, progress: ["basicAirwayManeuvers"] },
          { label: "Inserting an OPA", category: "labSkills", subcategory: "inserting opa", minimum: null, progress: ["insertingOPA"] },
          { label: "Performing Oral Suctioning", category: "labSkills", subcategory: "performing oral suctioning", minimum: null, progress: ["performingOralSuctioning"] },
          { label: "Ventilating an Adult Patient with BVM", category: "labSkills", subcategory: "ventilating adult bvm", minimum: null, progress: ["ventilatingAdultBVM"], checklist: "Ventilating an Adult Patient with a BVM" },
          { label: "Administering Oxygen by Nasal Cannula", category: "labSkills", subcategory: "administering oxygen nasal cannula", minimum: null, progress: ["administeringOxygenNasalCannula"] },
          { label: "Administering Oxygen by Non-Rebreather", category: "labSkills", subcategory: "administering oxygen non-rebreather", minimum: null, progress: ["administeringOxygenNonRebreather"] },
          { label: "Assessment of Breathing and Breath Sounds", category: "labSkills", subcategory: "assessment breathing breath sounds", minimum: null, progress: ["assessmentBreathingBreathSounds"] },
          { label: "Assessment of Pulses", category: "labSkills", subcategory: "assessment pulses", minimum: null, progress: ["assessmentPulses"] },
          { label: "Assessment of Pulse Oximetry", category: "labSkills", subcategory: "assessment pulse oximetry", minimum: null, progress: ["assessmentPulseOximetry"] },
          { label: "Assessment of Blood Pressure by Auscultation", category: "labSkills", subcategory: "assessment blood pressure auscultation", minimum: null, progress: ["assessmentBloodPressureAuscultation"] },
          { label: "Assessment of Blood Glucose Levels", category: "labSkills", subcategory: "assessment blood glucose levels", minimum: null, progress: ["assessmentBloodGlucoseLevels"] },
          { label: "Assist with Administering EpiPen", category: "labSkills", subcategory: "assist administering epi pen", minimum: null, progress: ["assistAdministeringEpiPen"] },
          { label: "Assist with Administering Naloxone Autoinjector (IN Only)", category: "labSkills", subcategory: "assist administering naloxone", minimum: null, progress: ["assistAdministeringNaloxone"] },
          { label: "Performing CPR/AED: Adult", category: "labSkills", subcategory: "performing cpr aed", minimum: null, progress: ["performingCPRAED"], checklist: "Performing CPR: Adult" },
          { label: "Performing Uncomplicated Childbirth", category: "labSkills", subcategory: "performing uncomplicated childbirth", minimum: null, progress: ["performingUncomplicatedChildbirth"] },
          { label: "Pediatric Restraining System for Stretcher", category: "labSkills", subcategory: "pediatric restraining system", minimum: null, progress: ["pediatricRestrainingSystem"] },
          { label: "Applying a Cervical Collar & LSB", category: "labSkills", subcategory: "applying cervical collar lsb", minimum: null, progress: ["applyingCervicalCollarLSB"] },
          { label: "Hemorrhage Control and Shock Management", category: "labSkills", subcategory: "hemorrhage control shock management", minimum: null, progress: ["hemorrhageControlShockManagement"] },
          { label: "Dressing and Bandaging a Soft Tissue Injury", category: "labSkills", subcategory: "dressing bandaging soft tissue", minimum: null, progress: ["dressingBandagingSoftTissue"] },
          { label: "Managing Burns", category: "labSkills", subcategory: "managing burns", minimum: null, progress: ["managingBurns"] },
          { label: "Stabilizing an Impaled Object", category: "labSkills", subcategory: "stabilizing impaled object", minimum: null, progress: ["stabilizingImpaledObject"] },
          { label: "Splinting a Suspected Long Bone Injury", category: "labSkills", subcategory: "splinting long bone injury", minimum: null, progress: ["splintingLongBoneInjury"] },
          { label: "Splinting a Suspected Joint Injury", category: "labSkills", subcategory: "splinting joint injury", minimum: null, progress: ["splintingJointInjury"] },
        ],
      },
      {
        id: "simulations",
        title: "Simulations",
        items: [
          { label: "Respiratory/Cardiac", group: "Pediatric", category: "labSims", subcategory: "pediatric respiratory", minimum: null, progress: ["pediatricRespiratoryCardiacScenario"], name: "Pediatric: Respiratory/Cardiac" },
          { label: "Medical", group: "Pediatric", category: "labSims", subcategory: "pediatric medical", minimum: null, progress: ["pediatricMedicalScenario"], name: "Pediatric: Medical" },
          { label: "Trauma", group: "Pediatric", category: "labSims", subcategory: "pediatric trauma", minimum: null, progress: ["pediatricTraumaScenario"], name: "Pediatric: Trauma" },
          { label: "Cardiac", group: "Adult", category: "labSims", subcategory: "adult cardiac", minimum: null, progress: ["adultCardiacScenario"], name: "Adult: Cardiac" },
          { label: "Medical", group: "Adult", category: "labSims", subcategory: "adult medical", minimum: null, progress: ["adultMedicalScenario"], name: "Adult: Medical" },
          { label: "Trauma", group: "Adult", category: "labSims", subcategory: "adult trauma", minimum: null, progress: ["adultTraumaScenario"], name: "Adult: Trauma" },
          { label: "Cardiac", group: "Geriatric", category: "labSims", subcategory: "geriatric cardiac", minimum: null, progress: ["geriatricCardiacScenario"], name: "Geriatric: Cardiac" },
          { label: "Medical", group: "Geriatric", category: "labSims", subcategory: "geriatric medical", minimum: null, progress: ["geriatricMedicalScenario"], name: "Geriatric: Medical" },
          { label: "Trauma", group: "Geriatric", category: "labSims", subcategory: "geriatric trauma", minimum: null, progress: ["geriatricTraumaScenario"], name: "Geriatric: Trauma" },
        ],
      },
    ],
  },
};

const FORM_BY_COHORT_TYPE: Record<string, CourseType | "EMR"> = {
  emr: "EMR",
  emt: "2023 EMT",
  aemt: "2023 AEMT",
  paramedic: "2023 Paramedic",
  aemt_paramedic: "2024 AEMT/Paramedic Combo",
};

/** The cohort's form: its Course Type, or the usual form for its level when that is not set */
export function getStateForm(cohort: { type: string; courseType?: string | null }): StateForm {
  return STATE_FORMS[cohort.courseType as CourseType]
    ?? STATE_FORMS[FORM_BY_COHORT_TYPE[cohort.type.toLowerCase()] ?? "2023 Paramedic"];
}

/** A line shown under a group's heading, explaining what counts toward it */
export const GROUP_NOTES: Record<string, string> = {
  "Patient Contact or Simulation": "May be obtained through field or clinical experience, or high-fidelity simulation.",
};

/** Every state form's name, for picking which form a requirement set is for */
export const STATE_FORM_NAMES = Object.keys(STATE_FORMS) as (CourseType | "EMR")[];

/** A state form by its name, or undefined when there is no such form */
export const getStateFormByName = (name: string): StateForm | undefined =>
  STATE_FORMS[name as CourseType | "EMR"];

export interface LabRequirement {
  name: string;
  /** Progress totals it adds to */
  progressKeys: string[];
  checklist: string;
  optional: boolean;
  /** Set when the skill is evaluated as one of several kinds, each with its own checklist */
  types?: LabRequirement[];
}

// The forms require one "Medication Administration" skill, but the EMT Lab Manual has a sheet for each kind.
// Evaluating any of them adds to the required skill, and to that optional skill where the form lists it.
const MEDICATION_ADMINISTRATION = "medicationAdministrationAerosolNebulizedInhaledIMINSLOral";
const MEDICATION_TYPES = STATE_FORMS["2023 EMT"].sections.find(section => section.id === "optional")!.items
  .filter(item => item.group === "Medicine Administration");

/** What can be evaluated in a lab, and what group members can be credited with in a simulation */
/** A section's items as the state's form prints them: items RECAP shows elsewhere (printedIn) go back where they came from */
export const printedItems = (form: StateForm, id: SectionId): FormItem[] =>
  form.sections.flatMap(section => section.items.filter(item => item.printedIn ? item.printedIn === id : section.id === id));

export function getLabRequirements(form: StateForm) {
  const items = (id: SectionId) => printedItems(form, id);
  const toLab = (item: FormItem, progressKey: string): LabRequirement =>
    ({ name: itemName(item), progressKeys: [progressKey], checklist: item.checklist ?? item.label, optional: item.category === "labOptional" });
  const hasOptional = items("optional").length > 0;
  const medicationTypes = MEDICATION_TYPES.map(item => ({
    ...toLab(item, item.progress[0]),
    progressKeys: [MEDICATION_ADMINISTRATION, ...(hasOptional ? item.progress : [])],
  }));

  const optional = items("optional").filter(item => !item.copied)
    .map(item => medicationTypes.find(medication => medication.name === item.label) ?? toLab(item, item.progress[0]));
  const skill: LabRequirement[] = [
    ...items("labSkills").map(item => ({
      ...toLab(item, item.progress[0]),
      ...(item.progress[0] === MEDICATION_ADMINISTRATION && { types: medicationTypes }),
    })),
    ...optional,
  ];
  const simulation = [
    ...items("simulations").map(item => toLab(item, item.progress[0])),
    ...items("additional").filter(item => item.simulation).map(item => toLab(item, item.simulation!)),
  ];
  const groupSkills = items("additional").filter(item => item.credit).map(item => toLab(item, item.credit!));
  // EMT and EMR forms have no Additional Requirements, so group members are credited with lab skills
  const isBasic = form.level === "emt" || form.level === "emr";
  for (const item of items("labSkills")) {
    const isListed = groupSkills.some(({ name }) => name.toLowerCase() === item.label.toLowerCase());
    if ((isBasic || item.group === "EMT Required Lab Skills" || item.inSimulations) && !isListed) groupSkills.push(toLab(item, item.progress[0]));
  }
  groupSkills.push(...optional);
  return { skill, simulation, groupSkills };
}
