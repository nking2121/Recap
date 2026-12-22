/** The pathology choices on a PCR, with the names people read */
export const PATHOLOGY_OPTIONS = [
  { value: "cardiac-arrest", label: "Cardiac Arrest" },
  { value: "cardiac-dysrhythmia", label: "Cardiac Dysrhythmia" },
  { value: "cardiac-patho", label: "Cardiac Patho/Complaint" },
  { value: "distressed-neonate", label: "Distressed Neonate" },
  { value: "neuro-patho", label: "Neuro Patho/Complaint" },
  { value: "ob-delivery", label: "OB Delivery Normal/Abnormal" },
  { value: "other-medical", label: "Other Medical Complaint" },
  { value: "psychiatric", label: "Psychiatric/Behavior" },
  { value: "respiratory-patho", label: "Respiratory Patho/Complaint" },
  { value: "trauma", label: "Trauma" },
] as const;

export const pathologyLabel = (value: string) => PATHOLOGY_OPTIONS.find(option => option.value === value)?.label ?? value;
