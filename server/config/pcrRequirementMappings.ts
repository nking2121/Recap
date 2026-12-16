/**
 * PCR Requirement Mappings
 * Maps PCR fields to specific EMS certification requirements
 */

export interface PcrRequirementMapping {
  category: string;
  subcategory: string;
  quantity: number;
  requirementType: 'clinical' | 'lab' | 'simulation';
}

export const PCR_REQUIREMENT_MAPPINGS: Record<string, PcrRequirementMapping> = {
  // Pathology Mappings
  'cardiac-arrest': {
    category: 'patient_assessment_pathology',
    subcategory: 'cardiac_arrest',
    quantity: 1,
    requirementType: 'clinical'
  },
  'cardiac-dysrhythmia': {
    category: 'patient_assessment_pathology',
    subcategory: 'cardiac_dysrhythmia',
    quantity: 1,
    requirementType: 'clinical'
  },
  'cardiac-pathology': {
    category: 'patient_assessment_pathology',
    subcategory: 'cardiac_patho',
    quantity: 1,
    requirementType: 'clinical'
  },
  'distressed-neonate': {
    category: 'patient_assessment_pathology',
    subcategory: 'distressed_neonate',
    quantity: 1,
    requirementType: 'clinical'
  },
  'neurological': {
    category: 'patient_assessment_pathology',
    subcategory: 'neuro_patho',
    quantity: 1,
    requirementType: 'clinical'
  },
  'ob-delivery': {
    category: 'patient_assessment_pathology',
    subcategory: 'ob_delivery',
    quantity: 1,
    requirementType: 'clinical'
  },
  'psychiatric': {
    category: 'patient_assessment_pathology',
    subcategory: 'psychiatric',
    quantity: 1,
    requirementType: 'clinical'
  },
  'respiratory': {
    category: 'patient_assessment_pathology',
    subcategory: 'respiratory_patho',
    quantity: 1,
    requirementType: 'clinical'
  },
  'trauma': {
    category: 'patient_assessment_pathology',
    subcategory: 'trauma',
    quantity: 1,
    requirementType: 'clinical'
  },
  
  // Intervention Mappings
  'endotracheal-intubation': {
    category: 'skills',
    subcategory: 'endotracheal_intubation',
    quantity: 1,
    requirementType: 'clinical'
  },
  'supraglottic-airway': {
    category: 'skills',
    subcategory: 'supraglottic_airway',
    quantity: 1,
    requirementType: 'clinical'
  },
  'needle-decompression': {
    category: 'skills',
    subcategory: 'needle_decompression',
    quantity: 1,
    requirementType: 'clinical'
  },
  'iv-access': {
    category: 'skills',
    subcategory: 'iv_access',
    quantity: 1,
    requirementType: 'clinical'
  },
  'io-access': {
    category: 'skills',
    subcategory: 'io_access',
    quantity: 1,
    requirementType: 'clinical'
  },
  'iv-bolus-medication': {
    category: 'skills',
    subcategory: 'iv_bolus_medication',
    quantity: 1,
    requirementType: 'clinical'
  },
  'iv-infusion-medication': {
    category: 'skills',
    subcategory: 'iv_infusion_medication',
    quantity: 1,
    requirementType: 'clinical'
  },
  'im-injection': {
    category: 'skills',
    subcategory: 'im_injection',
    quantity: 1,
    requirementType: 'clinical'
  },
  'intranasal-medication': {
    category: 'skills',
    subcategory: 'intranasal_medication',
    quantity: 1,
    requirementType: 'clinical'
  },
  'intraosseous-medication': {
    category: 'skills',
    subcategory: 'intraosseous_medication',
    quantity: 1,
    requirementType: 'clinical'
  },
  'chest-compressions': {
    category: 'skills',
    subcategory: 'chest_compressions',
    quantity: 1,
    requirementType: 'clinical'
  },
  'defibrillation': {
    category: 'skills',
    subcategory: 'defibrillation',
    quantity: 1,
    requirementType: 'clinical'
  },
  'synchronized-cardioversion': {
    category: 'skills',
    subcategory: 'synchronized_cardioversion',
    quantity: 1,
    requirementType: 'clinical'
  },
  'transcutaneous-pacing': {
    category: 'skills',
    subcategory: 'transcutaneous_pacing',
    quantity: 1,
    requirementType: 'clinical'
  },
  'ppv-with-bvm': {
    category: 'skills',
    subcategory: 'ppv_with_bvm',
    quantity: 1,
    requirementType: 'clinical'
  },
  'endotracheal-suctioning': {
    category: 'skills',
    subcategory: 'endotracheal_suctioning',
    quantity: 1,
    requirementType: 'clinical'
  },
  'fbao-removal-magill-forceps': {
    category: 'skills',
    subcategory: 'fbao_removal_magill_forceps',
    quantity: 1,
    requirementType: 'clinical'
  },
  'cricothyrotomy': {
    category: 'skills',
    subcategory: 'cricothyrotomy',
    quantity: 1,
    requirementType: 'clinical'
  }
};

const pathology = (subcategory: string): PcrRequirementMapping =>
  ({ category: 'patient_assessment_pathology', subcategory, quantity: 1, requirementType: 'clinical' });
const skill = (subcategory: string): PcrRequirementMapping =>
  ({ category: 'skills', subcategory, quantity: 1, requirementType: 'clinical' });

// Option values the PCR form submits that differ from the keys above.
// Keep in sync with the options in client/src/components/forms/pcr-form.tsx
Object.assign(PCR_REQUIREMENT_MAPPINGS, {
  'cardiac-patho': pathology('cardiac_patho'),
  'neuro-patho': pathology('neuro_patho'),
  'respiratory-patho': pathology('respiratory_patho'),
  'other-medical': pathology('other_medical'),
  'endotracheal-suction': skill('endotracheal_suctioning'),
  'fbao-removal': skill('fbao_removal_magill_forceps'),
  'ppv-bvm': skill('ppv_with_bvm'),
  'waveform-capnography': skill('waveform_capnography'),
  'venous-blood-sampling': skill('venous_blood_sampling_labs'),
  'oral': skill('other_medication_admin'),
  'rectal': skill('other_medication_admin'),
  'sub-lingual': skill('other_medication_admin'),
  'transdermal': skill('other_medication_admin'),
});

/**
 * Get requirement mapping for a PCR field value
 */
export function getPcrRequirementMapping(fieldValue: string): PcrRequirementMapping | null {
  return PCR_REQUIREMENT_MAPPINGS[fieldValue] || null;
}

/**
 * Get all requirement mappings for a PCR
 */
export function getPcrRequirementMappings(pcr: any): PcrRequirementMapping[] {
  const mappings: PcrRequirementMapping[] = [];
  
  // Check chief complaint array
  if (pcr.chiefComplaintArray && Array.isArray(pcr.chiefComplaintArray)) {
    pcr.chiefComplaintArray.forEach((complaint: string) => {
      const mapping = getPcrRequirementMapping(complaint);
      if (mapping) {
        mappings.push(mapping);
      }
    });
  }
  
  // Check pathology assessment array
  if (pcr.pathologyAssessment && Array.isArray(pcr.pathologyAssessment)) {
    pcr.pathologyAssessment.forEach((pathology: string) => {
      const mapping = getPcrRequirementMapping(pathology);
      if (mapping) {
        mappings.push(mapping);
      }
    });
  }
  
  // Check interventions array
  if (pcr.interventions && Array.isArray(pcr.interventions)) {
    pcr.interventions.forEach((intervention: string) => {
      const mapping = getPcrRequirementMapping(intervention);
      if (mapping) {
        mappings.push(mapping);
      }
    });
  }
  
  // Check procedures array
  if (pcr.procedures && Array.isArray(pcr.procedures)) {
    pcr.procedures.forEach((procedure: string) => {
      const mapping = getPcrRequirementMapping(procedure);
      if (mapping) {
        mappings.push(mapping);
      }
    });
  }
  
  return mappings;
}

