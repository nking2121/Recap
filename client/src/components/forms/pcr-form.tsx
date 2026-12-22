import { useState, useMemo, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { InterventionsCard } from "@/components/forms/interventions-card";
import { PageSection } from "@/components/layout/color-page";
import { EMPTY_VITALS, VitalSignsCard } from "@/components/forms/vital-signs-card";
import { callTimeLabel } from "@shared/shiftPolicies";
import { AGE_UNITS, patientAgeProblem } from "@shared/patientAge";
import { hasReading, readVitals, writeVitals } from "@shared/vitalSigns";
import { Activity, Ambulance, ChevronDown, ClipboardList, NotebookPen, Stethoscope, Syringe, User } from "lucide-react";
import { SUBMIT_ON_DARK } from "@/components/layout/navy-theme";

// Schema that works with both complex tracking and server requirements
const pcrSchema = z.object({
  // Required fields for EMS documentation
  callTime: z.string({ message: "Enter the time" }).min(1, "Enter the time"),
  patientAge: z.number({ message: "Enter the age" }),
  patientAgeUnit: z.enum(AGE_UNITS).optional(), // years unless months is chosen
  patientGender: z.string().min(1, "Patient gender is required"),
  chiefComplaint: z.string().optional(), // This will be populated from chiefComplaintArray
  patientDisposition: z.string().min(1, "Patient disposition is required"),
  narrative: z.string().min(10, "Narrative must be at least 10 characters"),
  
  // Optional fields for EMS documentation
  transportDestination: z.string().optional(),
  
  // Complex tracking fields (will be converted to JSON for server)
  vitalSignsInstances: z.array(z.object({
    id: z.string(),
    time: z.string(),
    hr: z.string().optional(),
    bp_systolic: z.string().optional(),
    bp_diastolic: z.string().optional(),
    rr: z.string().optional(),
    spo2: z.string().optional(),
    etco2: z.string().optional(),
    bgl: z.string().optional(),
    temp: z.string().optional(),
    gcs: z.string().optional()
  })).optional(),
  
  interventionInstances: z.array(z.object({
    id: z.string(),
    category: z.string(),
    type: z.string(),
    details: z.record(z.string(), z.string()),
    successful: z.boolean().optional()
  })).optional(),
  
  medicationInstances: z.array(z.object({
    id: z.string(),
    type: z.string(),
    medication: z.string(),
    dose: z.string(),
    route: z.string().optional(),
    location: z.string().optional(),
    form: z.string().optional(),
    tablets: z.string().optional(),
    nostril: z.string().optional(),
    duration: z.string().optional()
  })).optional(),
  
  // Legacy fields for backward compatibility
  chiefComplaintArray: z.array(z.string()).min(1, "Chief complaint is required").max(2, "Maximum 2 complaints allowed"),
  pathologyAssessment: z.array(z.string()).min(1, "Pathology assessment is required").max(2, "Maximum 2 pathologies allowed"),
  
  // Server JSON fields (will be populated from complex tracking)
  vitalSigns: z.record(z.string(), z.any()).optional(),
  interventions: z.record(z.string(), z.any()).optional(),
  medications: z.record(z.string(), z.any()).optional(),
  procedures: z.record(z.string(), z.any()).optional(),
});

type PCRFormData = z.infer<typeof pcrSchema>;

interface PCRFormProps {
  onSubmit: (data: PCRFormData) => void;
  onCancel: () => void;
  initialData?: any; // Allow any type to handle database format
  isSubmitting?: boolean;
  /** Hospital shifts ask for the time of patient contact instead of the time of the call. */
  shiftType?: string;
}

/** Where the patient went. Hospital (clinical) shifts follow the patient through the hospital; field shifts end at transport or refusal. */
const FIELD_DISPOSITIONS = ["Transported Patient", "Patient Refusal"];
const HOSPITAL_DISPOSITIONS = [
  "Discharged Home",
  "Admitted to Floor",
  "Admitted to Observation",
  "Admitted to ICU/Critical Care",
  "Admitted to Labor and Delivery",
  "Taken to Surgery or Cath Lab",
  "Transferred to Another Facility",
  "Left Against Medical Advice (AMA)",
  "Still Being Treated at End of Shift",
  "Deceased",
];

export default function PCRForm({ onSubmit, onCancel, initialData, isSubmitting, shiftType }: PCRFormProps) {
  const isHospital = shiftType === "clinical";
  const dispositions = isHospital ? HOSPITAL_DISPOSITIONS : FIELD_DISPOSITIONS;
  const [showVitalSigns, setShowVitalSigns] = useState(false);
  const [showInterventions, setShowInterventions] = useState(false);
  const [medicationCounter, setMedicationCounter] = useState(0);
  const [vitalDraft, setVitalDraft] = useState(EMPTY_VITALS);
  const [unsavedVitals, setUnsavedVitals] = useState(false);

  // Process initialData to ensure proper format for form
  const processedInitialData = useMemo(() => {
    if (!initialData) return {};
    
    // Convert database JSONB fields to form instances
    const convertInterventionsToInstances = (interventions: any) => {
      if (!interventions || typeof interventions !== 'object') return [];
      
      return Object.entries(interventions).map(([id, intervention]: [string, any]) => ({
        id: id,
        category: intervention.category || "",
        type: intervention.type || "",
        details: intervention.details || {},
        successful: intervention.successful
      }));
    };

    const convertMedicationsToInstances = (medications: any) => {
      if (!medications || typeof medications !== 'object') return [];
      
      return Object.entries(medications).map(([id, medication]: [string, any]) => ({
        id: id,
        type: medication.type || "",
        medication: medication.medication || "",
        dose: medication.dose || "",
        route: medication.route || "",
        location: medication.location || "",
        form: medication.form || "",
        tablets: medication.tablets || "",
        nostril: medication.nostril || "",
        duration: medication.duration || ""
      }));
    };

    return {
      // Basic fields - handle database underscore naming vs JavaScript camelCase
      callTime: initialData.callTime || "",
      patientAge: initialData.patientAge ?? initialData.patient_age ?? undefined,
      patientAgeUnit: initialData.patientAgeUnit,
      patientGender: initialData.patientGender || initialData.patient_gender || "",
      patientDisposition: initialData.patientDisposition || initialData.patient_disposition || "",
      transportDestination: initialData.transportDestination || initialData.transport_destination || "",
      narrative: initialData.narrative || "",
      
      // Array fields - handle both array and string formats
      chiefComplaintArray: Array.isArray(initialData.chiefComplaintArray) 
        ? initialData.chiefComplaintArray 
        : initialData.chiefComplaint 
          ? [initialData.chiefComplaint] 
          : [],
      pathologyAssessment: Array.isArray(initialData.pathologyAssessment) 
        ? initialData.pathologyAssessment 
        : [],
      
      // Complex tracking fields - convert from database JSONB to form instances
      vitalSignsInstances: readVitals(initialData.vitalSigns || initialData.vital_signs),
      interventionInstances: convertInterventionsToInstances(initialData.interventions),
      medicationInstances: convertMedicationsToInstances(initialData.medications),
      
      // Server JSON fields
      vitalSigns: initialData.vitalSigns || initialData.vital_signs || {},
      interventions: initialData.interventions || {},
      medications: initialData.medications || {},
      procedures: initialData.procedures || {},
    };
  }, [initialData]);

  // Update counters based on existing data
  useEffect(() => {
    if (processedInitialData.medicationInstances?.length) {
      setMedicationCounter(processedInitialData.medicationInstances.length);
    }
  }, [processedInitialData]);

  const form = useForm<PCRFormData>({
    resolver: zodResolver(pcrSchema),
    defaultValues: {
      callTime: "",
      patientAge: undefined,
      patientGender: "",
      chiefComplaint: "",
      vitalSigns: {},
      interventions: {},
      medications: {},
      procedures: {},
      patientDisposition: "",
      transportDestination: "",
      narrative: "",
      
      // Complex tracking fields
      vitalSignsInstances: [],
      interventionInstances: [],
      medicationInstances: [],
      
      // Legacy fields
      chiefComplaintArray: [],
      pathologyAssessment: [],
      
      ...processedInitialData,
    },
  });

  // Reset form when initialData changes (for editing different PCRs)
  useEffect(() => {
    if (processedInitialData) {
      form.reset(processedInitialData);
    }
  }, [processedInitialData, form]);

  const age = form.watch("patientAge");
  const ageUnit = form.watch("patientAgeUnit") ?? "years";
  const ageProblem = age === undefined ? "" : patientAgeProblem(age, ageUnit);

  const changeVitalDraft = (draft: typeof vitalDraft) => {
    setVitalDraft(draft);
    setUnsavedVitals(false);
  };

  const handleSubmit = (data: PCRFormData) => {
    if (patientAgeProblem(data.patientAge, data.patientAgeUnit ?? "years")) {
      form.setFocus("patientAge");
      return;
    }

    // Additional validation check
    if (!data.chiefComplaintArray || data.chiefComplaintArray.length === 0) {
      return;
    }
    
    if (!data.pathologyAssessment || data.pathologyAssessment.length === 0) {
      return;
    }

    // Don't lose a set of vital signs that was typed but never added
    if (hasReading(vitalDraft)) {
      setShowVitalSigns(true);
      setUnsavedVitals(true);
      setTimeout(() => document.getElementById("vital-signs-entry")?.scrollIntoView({ behavior: "smooth", block: "center" }));
      return;
    }

    // Convert complex tracking data to server format
    const serverData = {
      ...data,
      // Convert chief complaint array to string for server (backward compatibility)
      chiefComplaint: data.chiefComplaintArray?.join(", ") || "",
      // Keep the array format for frontend display
      chiefComplaintArray: data.chiefComplaintArray || [],
      pathologyAssessment: data.pathologyAssessment || [],
      
      // Convert vital signs instances to JSON
      vitalSigns: writeVitals(data.vitalSignsInstances ?? []),
      
      // Convert intervention instances to JSON
      interventions: data.interventionInstances?.reduce((acc, intervention) => {
        acc[intervention.id] = {
          category: intervention.category,
          type: intervention.type,
          details: intervention.details,
          successful: intervention.successful
        };
        return acc;
      }, {} as Record<string, any>) || {},
      
      // Convert medication instances to JSON
      medications: data.medicationInstances?.reduce((acc, medication) => {
        acc[medication.id] = {
          type: medication.type,
          medication: medication.medication,
          dose: medication.dose,
          route: medication.route,
          location: medication.location,
          form: medication.form,
          tablets: medication.tablets,
          nostril: medication.nostril,
          duration: medication.duration
        };
        return acc;
      }, {} as Record<string, any>) || {},
      
      // Set procedures to empty object for now
      procedures: {}
    };
    
    onSubmit(serverData);
  };

  return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          {/* Patient Demographics */}
          <PageSection icon={User} color="blue" title="Patient Information">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="callTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{callTimeLabel(shiftType)} *</FormLabel>
                      <FormControl>
                        <Input type="time" {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="patientAge"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Age *</FormLabel>
                      <div className="flex gap-2">
                        <FormControl>
                          <Input
                            type="number"
                            {...field}
                            value={field.value ?? ""}
                            onChange={(e) => field.onChange(e.target.value === "" ? undefined : parseInt(e.target.value))}
                          />
                        </FormControl>
                        <div className="flex shrink-0 overflow-hidden rounded-md border" role="group" aria-label="Age in">
                          {AGE_UNITS.map(unit => (
                            <button
                              key={unit}
                              type="button"
                              aria-pressed={unit === ageUnit}
                              onClick={() => form.setValue("patientAgeUnit", unit, { shouldDirty: true })}
                              className={`px-3 text-sm font-medium capitalize transition-colors ${
                                unit === ageUnit ? "bg-navy-800 text-white" : "bg-background hover:bg-muted"
                              }`}
                            >
                              {unit}
                            </button>
                          ))}
                        </div>
                      </div>
                      {ageProblem && <p role="alert" className="text-sm font-medium text-destructive">{ageProblem}</p>}
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="patientGender"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Sex *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select sex" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
          </PageSection>

          {/* Chief Complaint - Checkbox Selection */}
          <PageSection icon={Stethoscope} color="orange" title="Chief Complaint" hint="Select up to 2" required>
              <FormField
                control={form.control}
                name="chiefComplaintArray"
                render={() => (
                  <FormItem>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {[
                        "Abdominal Pain",
                        "Allergic Reaction", 
                        "Altered Mental Status",
                        "Assault",
                        "Back Pain",
                        "Breathing Problems",
                        "Burns",
                        "Cardiac Arrest",
                        "Chest Pain",
                        "Diabetic Emergency",
                        "Drowning",
                        "Drug/Alcohol Problem",
                        "Electrocution",
                        "Eye Problems",
                        "Falls",
                        "Headache",
                        "Heart Problems",
                        "Heat/Cold Exposure",
                        "Hemorrhage/Lacerations",
                        "Motor Vehicle Accident",
                        "Nausea/Vomiting",
                        "Overdose/Poisoning",
                        "Pregnancy/Childbirth",
                        "Psychiatric/Behavioral",
                        "Seizures",
                        "Sick Person",
                        "Stroke",
                        "Traumatic Injuries",
                        "Unconscious/Fainting",
                        "Weakness"
                      ].map((complaint) => (
                        <FormField
                          key={complaint}
                          control={form.control}
                          name="chiefComplaintArray"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(complaint)}
                                  onCheckedChange={(checked) => {
                                    const currentValue = field.value || [];
                                    let newValue;
                                    if (checked) {
                                      if (currentValue.length < 2) {
                                        newValue = [...currentValue, complaint];
                                      } else {
                                        newValue = currentValue; // Don't add if already at limit
                                      }
                                    } else {
                                      newValue = currentValue.filter((value) => value !== complaint);
                                    }
                                    
                                    field.onChange(newValue);
                                  }}
                                />
                              </FormControl>
                              <FormLabel className="text-sm font-normal cursor-pointer">
                                {complaint}
                              </FormLabel>
                            </FormItem>
                          )}
                        />
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
          </PageSection>



          {/* Patient Assessment by Pathology */}
          <PageSection icon={ClipboardList} color="purple" title="Patient Assessment by Pathology" hint="Select up to 2" required>
              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="pathologyAssessment"
                  render={() => (
                    <FormItem>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {[
                          { value: "cardiac-arrest", label: "Cardiac Arrest" },
                          { value: "cardiac-dysrhythmia", label: "Cardiac Dysrhythmia" },
                          { value: "cardiac-patho", label: "Cardiac Patho/Complaint" },
                          { value: "distressed-neonate", label: "Distressed Neonate" },
                          { value: "neuro-patho", label: "Neuro Patho/Complaint" },
                          { value: "ob-delivery", label: "OB Delivery Normal/Abnormal" },
                          { value: "other-medical", label: "Other Medical Complaint" },
                          { value: "psychiatric", label: "Psychiatric/Behavior" },
                          { value: "respiratory-patho", label: "Respiratory Patho/Complaint" },
                          { value: "trauma", label: "Trauma" }
                        ].map((item) => (
                          <FormField
                            key={item.value}
                            control={form.control}
                            name="pathologyAssessment"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value?.includes(item.value)}
                                    onCheckedChange={(checked) => {
                                      const currentValue = field.value || [];
                                      if (checked) {
                                        if ((currentValue.length || 0) < 2) {
                                          field.onChange([...currentValue, item.value]);
                                        }
                                      } else {
                                        field.onChange(currentValue.filter((value) => value !== item.value));
                                      }
                                    }}
                                    disabled={!field.value?.includes(item.value) && (field.value?.length || 0) >= 2}
                                  />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                  <FormLabel className="text-sm font-normal cursor-pointer">
                                    {item.label}
                                  </FormLabel>
                                </div>
                              </FormItem>
                            )}
                          />
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
          </PageSection>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { label: "Vital Signs", icon: Activity, isOpen: showVitalSigns, toggle: () => setShowVitalSigns(!showVitalSigns) },
              { label: "Interventions", icon: Syringe, isOpen: showInterventions, toggle: () => setShowInterventions(!showInterventions) },
            ].map(({ label, icon: Icon, isOpen, toggle }) => (
              <button
                key={label}
                type="button"
                aria-expanded={isOpen}
                onClick={toggle}
                className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left font-medium shadow-lg transition-all hover:border-navy-400 ${
                  isOpen ? "border-navy-400 bg-slate-50 text-navy-950" : "border-white bg-white text-gray-800"
                }`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy-800 text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="flex-1">{isOpen ? "Hide" : "Add"} {label}</span>
                <ChevronDown className={`h-5 w-5 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </button>
            ))}
          </div>

          <VitalSignsCard
            isAdding={showVitalSigns}
            vitals={form.watch("vitalSignsInstances") ?? []}
            draft={vitalDraft}
            unsavedWarning={unsavedVitals}
            onDraftChange={changeVitalDraft}
            onEdit={vitals => { changeVitalDraft(vitals); setShowVitalSigns(true); }}
            onChange={vitals => form.setValue("vitalSignsInstances", vitals, { shouldDirty: true })}
            onSaved={() => { changeVitalDraft(EMPTY_VITALS); setShowVitalSigns(false); }}
          />

          <InterventionsCard
            isAdding={showInterventions}
            interventions={form.watch("interventionInstances") ?? []}
            onChange={interventions => form.setValue("interventionInstances", interventions, { shouldDirty: true })}
          />

          {/* Disposition and Transport */}
          <PageSection icon={Ambulance} color="blue" title={isHospital ? "Disposition" : "Disposition and Transport"}>
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="patientDisposition"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Patient Disposition *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select disposition" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {/* A PCR saved before these options keeps its answer */}
                        {[...dispositions, ...(field.value && !dispositions.includes(field.value) ? [field.value] : [])].map(option => (
                          <SelectItem key={option} value={option}>{option}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="transportDestination"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{isHospital ? "Unit or Facility" : "Transport Destination"}</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder={isHospital ? "Where the patient went, e.g. 4 West, Cardiac ICU or another hospital" : "Enter hospital or facility name"} 
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </PageSection>

          {/* Narrative */}
          <PageSection icon={NotebookPen} color="purple" title="Narrative" required>
              <FormField
                control={form.control}
                name="narrative"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Patient Care Narrative</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Provide a detailed narrative of the patient encounter, assessment findings, treatments provided, and patient response..."
                        className="min-h-[150px]"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
          </PageSection>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-4 pt-4">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" className={SUBMIT_ON_DARK} disabled={isSubmitting}>
              Submit PCR
            </Button>
          </div>
        </form>
      </Form>
  );
}
