import { StudentCompletion, Shift, PatientCareReport, IsolatedSkillsReport } from '@shared/schema';

export interface ClinicalHours {
  emergencyDepartmentHours: number;
  icuHours: number;
  laborAndDeliveryHours: number;
  orHours: number;
  cathLabHours: number;
  psychHours: number;
  otherClinicalHours: number;
  medicalDirectorHours: number;
  otherHours: number;
  totalHours: number;
}

export interface PatientContacts {
  neonateContacts: number;
  infantContacts: number;
  toddlerContacts: number;
  schoolAgedContacts: number;
  adolescentContacts: number;
  totalPediatricContacts: number;
  adultContacts: number;
  geriatricContacts: number;
  totalPatientContacts: number;
}

export interface PathologyContacts {
  cardiacArrestContacts: number;
  cardiacDysrhythmiaContacts: number;
  cardiacPathoContacts: number;
  distressedNeonateContacts: number;
  neuroPathoContacts: number;
  obDeliveryContacts: number;
  otherMedicalContacts: number;
  psychiatricContacts: number;
  respiratoryPathoContacts: number;
  traumaContacts: number;
}

export interface CardiacSkills {
  chestCompressions: number;
  defibrillation: number;
  synchronizedCardioversion: number;
  transcutaneousPacing: number;
}

export interface AirwaySkills {
  cricothyrotomy: number;
  endotrachealIntubation: number;
  endotrachealSuction: number;
  supraglotticAirway: number;
  fbaoRemovalMcGillForceps: number;
  needleDecompression: number;
  waveformCapnography: number;
  ppvWithBVM: number;
}

export interface MedicationSkills {
  ivAccess: number;
  ioAccess: number;
  ivBolusMedication: number;
  ivInfusionMedication: number;
  imInjection: number;
  intranasalMedication: number;
  intraosseousMedication: number;
  otherMedicationAdmin: number;
  venousBloodSamplingLabs: number;
}

export interface LabSkills {
  establishingIntravenousAccess: number;
  administeringIVInfusionMedication: number;
  administeringIVBolusMedication: number;
  administeringIMInjection: number;
  establishingIntraosseousAccess: number;
  performingPPVWithBVM: number;
  performingOralEndotrachealSuctioning: number;
  performingFBAORemovalMagillForceps: number;
  performingCricothyrotomy: number;
  insertingSupraglotticAirway: number;
  performingNeedleDecompressionChest: number;
  performingSynchronizedCardioversion: number;
  performingDefibrillation: number;
  performingTranscutaneousPacing: number;
  performingChestCompressions: number;
  endTidalCO2WaveformCapnography: number;
  settingUpIVFluidAdministrationSet: number;
  assemblingPreloads: number;
  drawFromAmpuleOrVial: number;
  administeringIntranasalMedication: number;
  administeringSQInjections: number;
}

export interface LabSimulations {
  traumaSimulationPeds: number;
  traumaSimulationAdult: number;
  psychiatricSimulation: number;
  complicatedOBDeliveryProlapsedCord: number;
  complicatedOBDeliveryBreechDelivery: number;
  distressedNeonateSimulation: number;
  cardiacComplaintSimulation: number;
  cardiacArrestSimulation: number;
  strokeSimulationGeriatric: number;
  respiratorySimulationPeds: number;
  respiratorySimulationGeriatric: number;
  sepsisSimulationGeriatric: number;
  behavioralSimulation: number;
  uncomplicatedOBDelivery: number;
  cardiacDysrhythmiaSimulation: number;
  neurologicalSimulation: number;
  respiratorySimulation: number;
  otherMedicalSimulation: number;
}

export interface ProgressSummary {
  certificationLevel: string;
  hours: ClinicalHours;
  patientContacts: PatientContacts;
  pathology: PathologyContacts;
  cardiacSkills: CardiacSkills;
  airwaySkills: AirwaySkills;
  medicationSkills: MedicationSkills;
  labSkills: LabSkills;
  labSimulations: LabSimulations;
  capstone: {
    fieldInternshipHours: number;
    successfullyLedALSCalls: number;
  };
}

export class ProgressCalculationEngine {
  
  /**
   * Calculate clinical hours from shift completions
   */
  calculateClinicalHours(completions: StudentCompletion[]): ClinicalHours {
    const hours = {
      emergencyDepartmentHours: 0,
      icuHours: 0,
      laborAndDeliveryHours: 0,
      orHours: 0,
      cathLabHours: 0,
      psychHours: 0,
      otherClinicalHours: 0,
      medicalDirectorHours: 0,
      otherHours: 0,
      totalHours: 0
    };
    
    // Filter for hour-related completions
    const hourCompletions = completions.filter(comp => 
      comp.requirementType === 'clinical' && comp.category === 'hours'
    );
    
    hourCompletions.forEach(comp => {
      const quantity = comp.quantity || 0;
      
      switch (comp.subcategory) {
        case 'emergencyDepartment':
          hours.emergencyDepartmentHours += quantity;
          break;
        case 'icu':
          hours.icuHours += quantity;
          break;
        case 'laborAndDelivery':
          hours.laborAndDeliveryHours += quantity;
          break;
        case 'or':
          hours.orHours += quantity;
          break;
        case 'cathLab':
          hours.cathLabHours += quantity;
          break;
        case 'psych':
          hours.psychHours += quantity;
          break;
        case 'medicalDirector':
          hours.medicalDirectorHours += quantity;
          break;
        default:
          hours.otherClinicalHours += quantity;
          break;
      }
      
      hours.totalHours += quantity;
    });
    
    return hours;
  }
  
  /**
   * Calculate patient contacts from PCR completions
   */
  calculatePatientContacts(completions: StudentCompletion[]): PatientContacts {
    const contacts = {
      neonateContacts: 0,
      infantContacts: 0,
      toddlerContacts: 0,
      schoolAgedContacts: 0,
      adolescentContacts: 0,
      totalPediatricContacts: 0,
      adultContacts: 0,
      geriatricContacts: 0,
      totalPatientContacts: 0
    };
    
    // Filter for patient contact completions
    const contactCompletions = completions.filter(comp => 
      comp.requirementType === 'clinical' && comp.category === 'age'
    );
    
    contactCompletions.forEach(comp => {
      const quantity = comp.quantity || 0;
      
      switch (comp.subcategory) {
        case 'neonate':
          contacts.neonateContacts += quantity;
          break;
        case 'infant':
          contacts.infantContacts += quantity;
          break;
        case 'toddler':
          contacts.toddlerContacts += quantity;
          break;
        case 'schoolAged':
          contacts.schoolAgedContacts += quantity;
          break;
        case 'adolescent':
          contacts.adolescentContacts += quantity;
          break;
        case 'adult':
          contacts.adultContacts += quantity;
          break;
        case 'geriatric':
          contacts.geriatricContacts += quantity;
          break;
      }
    });
    
    // Calculate totals
    contacts.totalPediatricContacts = 
      contacts.neonateContacts + 
      contacts.infantContacts + 
      contacts.toddlerContacts + 
      contacts.schoolAgedContacts + 
      contacts.adolescentContacts;
    
    contacts.totalPatientContacts = 
      contacts.totalPediatricContacts + 
      contacts.adultContacts + 
      contacts.geriatricContacts;
    
    return contacts;
  }
  
  /**
   * Calculate pathology contacts from PCR completions
   */
  calculatePathologyContacts(completions: StudentCompletion[]): PathologyContacts {
    const pathology = {
      cardiacArrestContacts: 0,
      cardiacDysrhythmiaContacts: 0,
      cardiacPathoContacts: 0,
      distressedNeonateContacts: 0,
      neuroPathoContacts: 0,
      obDeliveryContacts: 0,
      otherMedicalContacts: 0,
      psychiatricContacts: 0,
      respiratoryPathoContacts: 0,
      traumaContacts: 0
    };
    
    // Filter for pathology completions
    const pathologyCompletions = completions.filter(comp => 
      comp.requirementType === 'clinical' && comp.category === 'pathology'
    );
    
    pathologyCompletions.forEach(comp => {
      const quantity = comp.quantity || 0;
      
      switch (comp.subcategory) {
        case 'cardiac_arrest':
          pathology.cardiacArrestContacts += quantity;
          break;
        case 'cardiac_dysrhythmia':
          pathology.cardiacDysrhythmiaContacts += quantity;
          break;
        case 'cardiac_patho':
          pathology.cardiacPathoContacts += quantity;
          break;
        case 'distressed_neonate':
          pathology.distressedNeonateContacts += quantity;
          break;
        case 'neuro_patho':
          pathology.neuroPathoContacts += quantity;
          break;
        case 'ob_delivery':
          pathology.obDeliveryContacts += quantity;
          break;
        case 'psychiatric':
          pathology.psychiatricContacts += quantity;
          break;
        case 'respiratory_patho':
          pathology.respiratoryPathoContacts += quantity;
          break;
        case 'trauma':
          pathology.traumaContacts += quantity;
          break;
        default:
          pathology.otherMedicalContacts += quantity;
          break;
      }
    });
    
    return pathology;
  }
  
  /**
   * Calculate overall progress summary from all completions
   */
  calculateOverallProgress(completions: StudentCompletion[]): ProgressSummary {
    const hours = this.calculateClinicalHours(completions);
    const patientContacts = this.calculatePatientContacts(completions);
    const pathology = this.calculatePathologyContacts(completions);
    
    // Initialize other skill categories (to be implemented in next steps)
    const cardiacSkills: CardiacSkills = {
      chestCompressions: 0,
      defibrillation: 0,
      synchronizedCardioversion: 0,
      transcutaneousPacing: 0
    };
    
    const airwaySkills: AirwaySkills = {
      cricothyrotomy: 0,
      endotrachealIntubation: 0,
      endotrachealSuction: 0,
      supraglotticAirway: 0,
      fbaoRemovalMcGillForceps: 0,
      needleDecompression: 0,
      waveformCapnography: 0,
      ppvWithBVM: 0
    };
    
    const medicationSkills: MedicationSkills = {
      ivAccess: 0,
      ioAccess: 0,
      ivBolusMedication: 0,
      ivInfusionMedication: 0,
      imInjection: 0,
      intranasalMedication: 0,
      intraosseousMedication: 0,
      otherMedicationAdmin: 0,
      venousBloodSamplingLabs: 0
    };
    
    const labSkills: LabSkills = {
      establishingIntravenousAccess: 0,
      administeringIVInfusionMedication: 0,
      administeringIVBolusMedication: 0,
      administeringIMInjection: 0,
      establishingIntraosseousAccess: 0,
      performingPPVWithBVM: 0,
      performingOralEndotrachealSuctioning: 0,
      performingFBAORemovalMagillForceps: 0,
      performingCricothyrotomy: 0,
      insertingSupraglotticAirway: 0,
      performingNeedleDecompressionChest: 0,
      performingSynchronizedCardioversion: 0,
      performingDefibrillation: 0,
      performingTranscutaneousPacing: 0,
      performingChestCompressions: 0,
      endTidalCO2WaveformCapnography: 0,
      settingUpIVFluidAdministrationSet: 0,
      assemblingPreloads: 0,
      drawFromAmpuleOrVial: 0,
      administeringIntranasalMedication: 0,
      administeringSQInjections: 0
    };
    
    const labSimulations: LabSimulations = {
      traumaSimulationPeds: 0,
      traumaSimulationAdult: 0,
      psychiatricSimulation: 0,
      complicatedOBDeliveryProlapsedCord: 0,
      complicatedOBDeliveryBreechDelivery: 0,
      distressedNeonateSimulation: 0,
      cardiacComplaintSimulation: 0,
      cardiacArrestSimulation: 0,
      strokeSimulationGeriatric: 0,
      respiratorySimulationPeds: 0,
      respiratorySimulationGeriatric: 0,
      sepsisSimulationGeriatric: 0,
      behavioralSimulation: 0,
      uncomplicatedOBDelivery: 0,
      cardiacDysrhythmiaSimulation: 0,
      neurologicalSimulation: 0,
      respiratorySimulation: 0,
      otherMedicalSimulation: 0
    };
    
    // Get certification level from completions (assume all completions have same level)
    // Since StudentCompletion doesn't have certificationLevel, we'll default to paramedic
    // This could be enhanced later by looking up the student's cohort certification level
    const certificationLevel = 'paramedic';
    
    return {
      certificationLevel,
      hours,
      patientContacts,
      pathology,
      cardiacSkills,
      airwaySkills,
      medicationSkills,
      labSkills,
      labSimulations,
      capstone: {
        fieldInternshipHours: 0,
        successfullyLedALSCalls: 0
      }
    };
  }
}
