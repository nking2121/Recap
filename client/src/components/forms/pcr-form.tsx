import { useState, useMemo, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { UploadResult } from "@uppy/core";
import { InterventionsCard } from "@/components/forms/interventions-card";
import { newVitalDraft, VitalSignsCard } from "@/components/forms/vital-signs-card";
import { hasReading, readVitals, writeVitals } from "@shared/vitalSigns";
import { Activity, ChevronDown, Syringe, Upload } from "lucide-react";

// Schema that works with both complex tracking and server requirements
const pcrSchema = z.object({
  // Required fields for EMS documentation
  patientAge: z.coerce.number().min(0, "Patient age must be a positive number"),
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
}

export default function PCRForm({ onSubmit, onCancel, initialData, isSubmitting }: PCRFormProps) {
  const [activeTab, setActiveTab] = useState("patient");
  const [showVitalSigns, setShowVitalSigns] = useState(false);
  const [showInterventions, setShowInterventions] = useState(false);
  const [medicationCounter, setMedicationCounter] = useState(0);
  const [vitalDraft, setVitalDraft] = useState(newVitalDraft);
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
      patientAge: initialData.patientAge || initialData.patient_age || 0,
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
      patientAge: 0,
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

  const changeVitalDraft = (draft: typeof vitalDraft) => {
    setVitalDraft(draft);
    setUnsavedVitals(false);
  };

  const toggleVitalSigns = () => {
    // Start from the time now, unless a set is already being typed
    if (!showVitalSigns && !vitalDraft.id && !hasReading(vitalDraft)) changeVitalDraft(newVitalDraft());
    setShowVitalSigns(!showVitalSigns);
  };

  const handleSubmit = (data: PCRFormData) => {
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
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Patient Care Report (PCR)</h2>
        <p className="text-gray-600">Complete all required fields to document EMS interventions and patient care</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-1">
              <TabsTrigger value="patient">Patient Care Report</TabsTrigger>
            </TabsList>

            <TabsContent value="patient" className="space-y-4">
          
          {/* Patient Demographics */}
          <Card>
            <CardHeader>
              <CardTitle>Patient Demographics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="patientAge"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Age *</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="25" 
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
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
            </CardContent>
          </Card>

          {/* Chief Complaint - Checkbox Selection */}
          <Card>
            <CardHeader>
              <CardTitle>Chief Complaint * (Select up to 2)</CardTitle>
            </CardHeader>
            <CardContent>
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
            </CardContent>
          </Card>



          {/* Patient Assessment by Pathology */}
          <Card>
            <CardHeader>
              <CardTitle>Patient Assessment by Pathology *</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Pathology Assessment (Select up to 2)</h3>
                <FormField
                  control={form.control}
                  name="pathologyAssessment"
                  render={() => (
                    <FormItem>
                      <FormLabel>Pathology Assessment * (Select up to 2)</FormLabel>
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
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            {[
              { label: "Vital Signs", icon: Activity, isOpen: showVitalSigns, toggle: toggleVitalSigns },
              { label: "Interventions", icon: Syringe, isOpen: showInterventions, toggle: () => setShowInterventions(!showInterventions) },
            ].map(({ label, icon: Icon, isOpen, toggle }) => (
              <button
                key={label}
                type="button"
                aria-expanded={isOpen}
                onClick={toggle}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left font-medium transition-all hover:border-blue-300 hover:shadow-sm ${
                  isOpen ? "border-blue-300 bg-blue-50 text-blue-900" : "border-gray-200 bg-white text-gray-800"
                }`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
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
            onSaved={() => { changeVitalDraft(newVitalDraft()); setShowVitalSigns(false); }}
          />

          <InterventionsCard
            isAdding={showInterventions}
            interventions={form.watch("interventionInstances") ?? []}
            onChange={interventions => form.setValue("interventionInstances", interventions, { shouldDirty: true })}
          />

          {/* Patient Disposition */}
          <Card>
            <CardHeader>
              <CardTitle>Patient Disposition *</CardTitle>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="patientDisposition"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Patient Disposition</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select disposition" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Transported Patient">Transported Patient</SelectItem>
                        <SelectItem value="Patient Refusal">Patient Refusal</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Transport Information */}
          <Card>
            <CardHeader>
              <CardTitle>Transport Information</CardTitle>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="transportDestination"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Transport Destination</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Enter hospital or facility name" 
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Narrative */}
          <Card>
            <CardHeader>
              <CardTitle>Narrative *</CardTitle>
            </CardHeader>
            <CardContent>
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
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-4 pt-4">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              Submit PCR
            </Button>
          </div>
            </TabsContent>
          </Tabs>
        </form>
      </Form>
    </div>
  );
}
