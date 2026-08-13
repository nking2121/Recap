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
import { Upload } from "lucide-react";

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
    details: z.record(z.string(), z.string())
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
  cardiacSkills: z.array(z.string()).optional(),
  airwaySkills: z.array(z.string()).optional(),
  ivIoBloodDraw: z.array(z.string()).optional(),
  medicationsArray: z.array(z.string()).optional(),
  interventionDetails: z.record(z.string(), z.string()).optional(),
  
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
}

export default function PCRForm({ onSubmit, onCancel, initialData }: PCRFormProps) {
  const [activeTab, setActiveTab] = useState("patient");
  const [showInterventions, setShowInterventions] = useState(false);
  const [showVitalSigns, setShowVitalSigns] = useState(false);
  const [selectedInterventions, setSelectedInterventions] = useState<Set<string>>(new Set());
  const [medicationCounter, setMedicationCounter] = useState(0);
  const [interventionCounter, setInterventionCounter] = useState(0);
  const [vitalSignsCounter, setVitalSignsCounter] = useState(0);

  // Process initialData to ensure proper format for form
  const processedInitialData = useMemo(() => {
    if (!initialData) return {};
    
    // Convert database JSONB fields to form instances
    const convertVitalSignsToInstances = (vitalSigns: any) => {
      if (!vitalSigns || typeof vitalSigns !== 'object') return [];
      
      return Object.entries(vitalSigns).map(([time, vitals]: [string, any]) => ({
        id: `vitals-${time}`,
        time: time,
        hr: vitals.hr || "",
        bp_systolic: vitals.bp_systolic || "",
        bp_diastolic: vitals.bp_diastolic || "",
        rr: vitals.rr || "",
        spo2: vitals.spo2 || "",
        etco2: vitals.etco2 || "",
        bgl: vitals.bgl || "",
        temp: vitals.temp || "",
        gcs: vitals.gcs || ""
      }));
    };

    const convertInterventionsToInstances = (interventions: any) => {
      if (!interventions || typeof interventions !== 'object') return [];
      
      return Object.entries(interventions).map(([id, intervention]: [string, any]) => ({
        id: id,
        category: intervention.category || "",
        type: intervention.type || "",
        details: intervention.details || {}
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

    // Extract skills from interventions to populate checkboxes
    const extractSkillsFromInterventions = (interventions: any) => {
      if (!interventions || typeof interventions !== 'object') return { cardiacSkills: [], airwaySkills: [], ivIoBloodDraw: [], medicationsArray: [] };
      
      const skills: { cardiacSkills: string[], airwaySkills: string[], ivIoBloodDraw: string[], medicationsArray: string[] } = { 
        cardiacSkills: [], 
        airwaySkills: [], 
        ivIoBloodDraw: [], 
        medicationsArray: [] 
      };
      
      Object.values(interventions).forEach((intervention: any) => {
        if (intervention.category === "Cardiac Skills") {
          skills.cardiacSkills.push(intervention.type);
        } else if (intervention.category === "Airway Skills") {
          skills.airwaySkills.push(intervention.type);
        } else if (intervention.category === "IV/IO/Blood Draw Skills") {
          skills.ivIoBloodDraw.push(intervention.type);
        } else if (intervention.category === "Medications") {
          skills.medicationsArray.push(intervention.type);
        }
      });
      
      return skills;
    };

    const extractedSkills = extractSkillsFromInterventions(initialData.interventions);
    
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
      vitalSignsInstances: convertVitalSignsToInstances(initialData.vitalSigns || initialData.vital_signs),
      interventionInstances: convertInterventionsToInstances(initialData.interventions),
      medicationInstances: convertMedicationsToInstances(initialData.medications),
      
      // Legacy fields - extract from interventions or use existing
      cardiacSkills: initialData.cardiacSkills || extractedSkills.cardiacSkills || [],
      airwaySkills: initialData.airwaySkills || extractedSkills.airwaySkills || [],
      ivIoBloodDraw: initialData.ivIoBloodDraw || extractedSkills.ivIoBloodDraw || [],
      medicationsArray: initialData.medicationsArray || extractedSkills.medicationsArray || [],
      interventionDetails: initialData.interventionDetails || {},
      
      // Server JSON fields
      vitalSigns: initialData.vitalSigns || initialData.vital_signs || {},
      interventions: initialData.interventions || {},
      medications: initialData.medications || {},
      procedures: initialData.procedures || {},
    };
  }, [initialData]);

  // Update counters and selected interventions based on existing data
  useEffect(() => {
    if (processedInitialData.interventionInstances?.length) {
      setInterventionCounter(processedInitialData.interventionInstances.length);
    }
    if (processedInitialData.vitalSignsInstances?.length) {
      setVitalSignsCounter(processedInitialData.vitalSignsInstances.length);
    }
    if (processedInitialData.medicationInstances?.length) {
      setMedicationCounter(processedInitialData.medicationInstances.length);
    }
    
    // Set selected interventions based on existing data
    const existingInterventions = new Set<string>();
    if (processedInitialData.cardiacSkills) {
      processedInitialData.cardiacSkills.forEach((skill: string) => existingInterventions.add(skill));
    }
    if (processedInitialData.airwaySkills) {
      processedInitialData.airwaySkills.forEach((skill: string) => existingInterventions.add(skill));
    }
    if (processedInitialData.ivIoBloodDraw) {
      processedInitialData.ivIoBloodDraw.forEach((skill: string) => existingInterventions.add(skill));
    }
    if (processedInitialData.medicationsArray) {
      processedInitialData.medicationsArray.forEach((skill: string) => existingInterventions.add(skill));
    }
    setSelectedInterventions(existingInterventions);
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
      cardiacSkills: [],
      airwaySkills: [],
      ivIoBloodDraw: [],
      medicationsArray: [],
      interventionDetails: {},
      
      ...processedInitialData,
    },
  });

  // Reset form when initialData changes (for editing different PCRs)
  useEffect(() => {
    if (processedInitialData) {
      form.reset(processedInitialData);
    }
  }, [processedInitialData, form]);

  const handleSubmit = (data: PCRFormData) => {
    // Additional validation check
    if (!data.chiefComplaintArray || data.chiefComplaintArray.length === 0) {
      return;
    }
    
    if (!data.pathologyAssessment || data.pathologyAssessment.length === 0) {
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
      vitalSigns: data.vitalSignsInstances?.reduce((acc, vitals) => {
        acc[vitals.time] = {
          hr: vitals.hr,
          bp_systolic: vitals.bp_systolic,
          bp_diastolic: vitals.bp_diastolic,
          rr: vitals.rr,
          spo2: vitals.spo2,
          etco2: vitals.etco2,
          bgl: vitals.bgl,
          temp: vitals.temp,
          gcs: vitals.gcs
        };
        return acc;
      }, {} as Record<string, any>) || {},
      
      // Convert intervention instances to JSON
      interventions: data.interventionInstances?.reduce((acc, intervention) => {
        acc[intervention.id] = {
          category: intervention.category,
          type: intervention.type,
          details: intervention.details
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

          {/* Add Vital Signs and Interventions Buttons */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                className="w-full h-20 flex flex-col items-center justify-center gap-2 border-2 border-dashed hover:border-solid hover:bg-gray-50"
                onClick={() => {
                  setShowVitalSigns(!showVitalSigns);
                }}
              >
                <span className="text-lg">📊</span>
                <span>{showVitalSigns ? "Hide Vital Signs Form" : "Add Vital Signs"}</span>
              </Button>
            </div>
            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                className="w-full h-20 flex flex-col items-center justify-center gap-2 border-2 border-dashed hover:border-solid hover:bg-gray-50"
                onClick={() => setShowInterventions(!showInterventions)}
              >
                <span className="text-lg">🩺</span>
                <span>{showInterventions ? "Hide Interventions" : "Add Interventions"}</span>
              </Button>
            </div>
          </div>



          {/* Vital Signs Form - Shown when button is clicked */}
          {showVitalSigns && (
            <div className="mt-6 p-4 bg-blue-50 border-2 border-blue-300 rounded-lg space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium text-gray-800">Add New Vital Signs</h3>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => {
                    const currentTime = new Date().toLocaleTimeString('en-US', { 
                      hour12: false, 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    });

                    const newVitalSigns = {
                      id: `vitals-${vitalSignsCounter}`,
                      time: currentTime,
                      hr: (document.getElementById('temp-hr') as HTMLInputElement)?.value || "",
                      bp_systolic: (document.getElementById('temp-bp-sys') as HTMLInputElement)?.value || "",
                      bp_diastolic: (document.getElementById('temp-bp-dia') as HTMLInputElement)?.value || "",
                      rr: (document.getElementById('temp-rr') as HTMLInputElement)?.value || "",
                      spo2: (document.getElementById('temp-spo2') as HTMLInputElement)?.value || "",
                      etco2: (document.getElementById('temp-etco2') as HTMLInputElement)?.value || "",
                      bgl: (document.getElementById('temp-bgl') as HTMLInputElement)?.value || "",
                      temp: (document.getElementById('temp-temp') as HTMLInputElement)?.value || "",
                      gcs: (document.getElementById('temp-gcs') as HTMLInputElement)?.value || ""
                    };

                    const currentInstances = form.getValues("vitalSignsInstances") || [];
                    form.setValue("vitalSignsInstances", [...currentInstances, newVitalSigns]);
                    setVitalSignsCounter(vitalSignsCounter + 1);

                    // Clear the input fields
                    ['temp-hr', 'temp-bp-sys', 'temp-bp-dia', 'temp-rr', 'temp-spo2', 'temp-etco2', 'temp-bgl', 'temp-temp', 'temp-gcs'].forEach(id => {
                      const element = document.getElementById(id) as HTMLInputElement;
                      if (element) element.value = '';
                    });

                    setShowVitalSigns(false);
                  }}
                  className="text-xs"
                >
                  Save Vital Signs
                </Button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-sm font-medium text-gray-700">Heart Rate (HR)</label>
                  <Input id="temp-hr" placeholder="80 bpm" className="text-sm" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">BP Systolic</label>
                  <Input id="temp-bp-sys" placeholder="120" className="text-sm" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">BP Diastolic</label>
                  <Input id="temp-bp-dia" placeholder="80" className="text-sm" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Respiratory Rate (RR)</label>
                  <Input id="temp-rr" placeholder="16 /min" className="text-sm" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">SpO2</label>
                  <Input id="temp-spo2" placeholder="98%" className="text-sm" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">EtCO2</label>
                  <Input id="temp-etco2" placeholder="35 mmHg" className="text-sm" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Blood Glucose (BGL)</label>
                  <Input id="temp-bgl" placeholder="100 mg/dL" className="text-sm" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Temperature</label>
                  <Input id="temp-temp" placeholder="98.6°F" className="text-sm" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Glasgow Coma Scale (GCS)</label>
                  <Input id="temp-gcs" placeholder="15" className="text-sm" />
                </div>
              </div>
            </div>
          )}

          {/* Display all recorded vital signs */}
          {(form.watch("vitalSignsInstances")?.length ?? 0) > 0 && (
            <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
              <h3 className="text-lg font-medium text-green-800 mb-3">Recorded Vital Signs</h3>
              <div className="space-y-3">
                {form.watch("vitalSignsInstances")?.map((vitals) => (
                  <div key={vitals.id} className="p-3 bg-white border rounded-lg">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="text-sm font-medium text-green-800 mb-2">
                          Time: {vitals.time || "Not specified"}
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm text-green-700">
                          {vitals.hr && <div>HR: {vitals.hr} bpm</div>}
                          {(vitals.bp_systolic || vitals.bp_diastolic) && (
                            <div>BP: {vitals.bp_systolic || "?"}/{vitals.bp_systolic || "?"} mmHg</div>
                          )}
                          {vitals.rr && <div>RR: {vitals.rr} /min</div>}
                          {vitals.spo2 && <div>SpO2: {vitals.spo2}%</div>}
                          {vitals.etco2 && <div>EtCO2: {vitals.etco2} mmHg</div>}
                          {vitals.bgl && <div>BGL: {vitals.bgl} mg/dL</div>}
                          {vitals.temp && <div>Temp: {vitals.temp}°F</div>}
                          {vitals.gcs && <div>GCS: {vitals.gcs}</div>}
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const currentInstances = form.getValues("vitalSignsInstances") || [];
                          const updatedInstances = currentInstances.filter(inst => inst.id !== vitals.id);
                          form.setValue("vitalSignsInstances", updatedInstances);
                        }}
                        className="text-red-600 hover:text-red-800 hover:bg-red-100"
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Display all recorded interventions */}
          {(form.watch("interventionInstances")?.length ?? 0) > 0 && (
            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="text-lg font-medium text-blue-800 mb-3">Recorded Interventions</h3>
              <div className="space-y-3">
                {form.watch("interventionInstances")?.map((intervention) => (
                  <div key={intervention.id} className="p-3 bg-white border rounded-lg">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="text-sm font-medium text-blue-800 mb-2">
                          {intervention.category}: {intervention.type}
                        </div>
                        {Object.keys(intervention.details).length > 0 && (
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm text-blue-700">
                            {Object.entries(intervention.details).map(([key, value]) => (
                              <div key={key}>{key}: {value}</div>
                            ))}
                          </div>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const currentInstances = form.getValues("interventionInstances") || [];
                          const updatedInstances = currentInstances.filter(inst => inst.id !== intervention.id);
                          form.setValue("interventionInstances", updatedInstances, {
                            shouldValidate: true,
                            shouldDirty: true,
                            shouldTouch: true
                          });
                        }}
                        className="text-red-600 hover:text-red-800 hover:bg-red-100"
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Interventions Section */}
          {showInterventions && (
            <div className="space-y-6 mt-6 p-4 border rounded-lg bg-gray-50">
              <h4 className="text-lg font-semibold text-gray-900">Add Interventions</h4>
              
                                    {/* Cardiac Skills */}
                      <div className="space-y-3">
                        <h5 className="text-md font-medium text-gray-800">Cardiac Skills</h5>
                        
                        <div className="space-y-4">
                          {[
                            { 
                              value: "chest-compressions", 
                              label: "Chest Compressions"
                            },
                            { 
                              value: "defibrillation", 
                              label: "Defibrillation",
                              detailFields: [
                                { key: "energy", label: "Energy (J)", placeholder: "120, 150, 200, etc." },
                                { key: "shocks", label: "# of Shocks", placeholder: "1, 2, 3, etc." },
                                { key: "outcome", label: "Outcome", placeholder: "ROSC, no change, etc." }
                              ]
                            },
                            { 
                              value: "synchronized-cardioversion", 
                              label: "Synchronized Cardioversion",
                              detailFields: [
                                { key: "energy", label: "Energy (J)", placeholder: "50, 100, 200, etc." },
                                { key: "rhythm", label: "Rhythm", placeholder: "A-fib, A-flutter, etc." }
                              ]
                            },
                            { 
                              value: "transcutaneous-pacing", 
                              label: "Transcutaneous Pacing",
                              detailFields: [
                                { key: "rate", label: "Rate (bpm)", placeholder: "60, 80, 100, etc." },
                                { key: "current", label: "Current (mA)", placeholder: "50, 100, 150, etc." }
                              ]
                            },
                            { 
                              value: "ekg", 
                              label: "EKG",
                              detailFields: [
                                { key: "rhythm", label: "Rhythm", placeholder: "NSR, A-fib, V-tach, etc." },
                                { key: "rate", label: "Rate", placeholder: "80, 120, etc." }
                              ]
                            },
                            { 
                              value: "12-lead-ekg", 
                              label: "12-Lead EKG",
                              detailFields: [
                                { key: "rhythm", label: "Rhythm", placeholder: "NSR, A-fib, V-tach, etc." },
                                { key: "rate", label: "Rate", placeholder: "80, 120, etc." },
                                { key: "findings", label: "Findings", placeholder: "ST elevation, T wave inversion, etc." }
                              ]
                            }
                          ].map((item) => (
                            <div key={item.value} className="space-y-2">
                              <FormField
                                control={form.control}
                                name="cardiacSkills"
                                render={({ field }) => (
                                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                    <FormControl>
                                      <Checkbox
                                        checked={field.value?.includes(item.value)}
                                        onCheckedChange={(checked) => {
                                          const currentValue = field.value || [];
                                          const newSelectedInterventions = new Set(selectedInterventions);
                                          
                                          if (checked) {
                                            field.onChange([...currentValue, item.value]);
                                            newSelectedInterventions.add(item.value);
                                          } else {
                                            field.onChange(currentValue.filter((value) => value !== item.value));
                                            newSelectedInterventions.delete(item.value);
                                          }
                                          setSelectedInterventions(newSelectedInterventions);
                                        }}
                                      />
                                    </FormControl>
                                    <FormLabel className="text-sm font-normal cursor-pointer">
                                      {item.label}
                                    </FormLabel>
                                  </FormItem>
                                )}
                              />
                              
                              {/* Add Intervention Button */}
                              {selectedInterventions.has(item.value) && (
                                <div className="ml-6 p-3 bg-white border rounded-lg space-y-3">
                                  <div className="flex justify-between items-center">
                                    <h6 className="text-sm font-medium text-gray-700">
                                      {('detailFields' in item && item.detailFields && item.detailFields.length > 0) ? `${item.label} Details:` : `${item.label}:`}
                                    </h6>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        
                                        const detailData: any = {};
                                        if ('detailFields' in item && item.detailFields && item.detailFields.length > 0) {
                                          item.detailFields.forEach((field) => {
                                            const key = `${item.value}-${field.key}`;
                                            const value = form.getValues("interventionDetails")?.[key] || "";
                                            detailData[field.key] = value;
                                          });
                                        }

                                        const newIntervention = {
                                          id: `${item.value}-${interventionCounter}`,
                                          category: "Cardiac Skills",
                                          type: item.label,
                                          details: detailData
                                        };

                                        const currentInstances = form.getValues("interventionInstances") || [];
                                        const updatedInstances = [...currentInstances, newIntervention];
                                        
                                        form.setValue("interventionInstances", updatedInstances, { 
                                          shouldValidate: true,
                                          shouldDirty: true,
                                          shouldTouch: true
                                        });
                                        
                                        setInterventionCounter(interventionCounter + 1);

                                        // Clear the detail fields
                                        if ('detailFields' in item && item.detailFields && item.detailFields.length > 0) {
                                          const currentDetails = form.getValues("interventionDetails") || {};
                                          const clearedDetails = { ...currentDetails };
                                          item.detailFields.forEach((detailField) => {
                                            const key = `${item.value}-${detailField.key}`;
                                            clearedDetails[key] = "";
                                          });
                                          form.setValue("interventionDetails", clearedDetails, {
                                            shouldValidate: true,
                                            shouldDirty: true,
                                            shouldTouch: true
                                          });
                                        }
                                        setShowInterventions(false);

                                      }}
                                      className="text-xs"
                                    >
                                      Add Intervention
                                    </Button>
                                  </div>
                                  {/* Only show detail fields if they exist */}
                                  {'detailFields' in item && item.detailFields && item.detailFields.length > 0 && (
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                      {item.detailFields?.map((detailField) => (
                                        <FormField
                                          key={`${item.value}-${detailField.key}`}
                                          control={form.control}
                                          name="interventionDetails"
                                          render={({ field }) => (
                                            <FormItem>
                                              <FormLabel className="text-xs">{detailField.label}</FormLabel>
                                              <FormControl>
                                                <Input
                                                  placeholder={detailField.placeholder}
                                                  value={field.value?.[`${item.value}-${detailField.key}`] || ""}
                                                  onChange={(e) => {
                                                    const currentDetails = field.value || {};
                                                    field.onChange({
                                                      ...currentDetails,
                                                      [`${item.value}-${detailField.key}`]: e.target.value
                                                    });
                                                  }}
                                                  className="text-xs"
                                                />
                                              </FormControl>
                                            </FormItem>
                                          )}
                                        />
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Airway Skills */}
                      <div className="space-y-3">
                        <h5 className="text-md font-medium text-gray-800">Airway Skills</h5>
                        
                        <div className="space-y-4">
                          {[
                            { 
                              value: "endotracheal-intubation", 
                              label: "Endotracheal Intubation",
                              detailFields: [
                                { key: "size", label: "Tube Size", placeholder: "6.0, 7.0, 8.0, etc." },
                                { key: "depth", label: "Depth (cm)", placeholder: "21, 23, 25, etc." },
                                { key: "attempts", label: "# of Attempts", placeholder: "1, 2, 3, etc." }
                              ]
                            },
                            { 
                              value: "supraglottic-airway", 
                              label: "Supraglottic Airway",
                              detailFields: [
                                { key: "type", label: "Type", placeholder: "King LT, i-gel, etc." },
                                { key: "size", label: "Size", placeholder: "3, 4, 5, etc." }
                              ]
                            },
                            { 
                              value: "needle-decompression", 
                              label: "Needle Decompression",
                              detailFields: [
                                { key: "location", label: "Location", placeholder: "2nd ICS, 3rd ICS, etc." },
                                { key: "needle-size", label: "Needle Size", placeholder: "14g, 16g, etc." }
                              ]
                            },
                            { 
                              value: "cricothyrotomy", 
                              label: "Cricothyrotomy"
                            },
                            { 
                              value: "endotracheal-suction", 
                              label: "Endotracheal Suction"
                            },
                            { 
                              value: "fbao-removal", 
                              label: "FBAO Removal with McGill Forceps"
                            },
                            { 
                              value: "waveform-capnography", 
                              label: "Waveform Capnography",
                              detailFields: [
                                { key: "etco2", label: "EtCO2 (mmHg)", placeholder: "35, 40, 45, etc." }
                              ]
                            },
                            { 
                              value: "ppv-bvm", 
                              label: "PPV with BVM"
                            }
                          ].map((item) => (
                            <div key={item.value} className="space-y-2">
                              <FormField
                                control={form.control}
                                name="airwaySkills"
                                render={({ field }) => (
                                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                    <FormControl>
                                      <Checkbox
                                        checked={field.value?.includes(item.value)}
                                        onCheckedChange={(checked) => {
                                          const currentValue = field.value || [];
                                          const newSelectedInterventions = new Set(selectedInterventions);
                                          
                                          if (checked) {
                                            field.onChange([...currentValue, item.value]);
                                            newSelectedInterventions.add(item.value);
                                          } else {
                                            field.onChange(currentValue.filter((value) => value !== item.value));
                                            newSelectedInterventions.delete(item.value);
                                          }
                                          setSelectedInterventions(newSelectedInterventions);
                                        }}
                                      />
                                    </FormControl>
                                    <FormLabel className="text-sm font-normal cursor-pointer">
                                      {item.label}
                                    </FormLabel>
                                  </FormItem>
                                )}
                              />
                              
                              {/* Add Intervention Button */}
                              {selectedInterventions.has(item.value) && (
                                <div className="ml-6 p-3 bg-white border rounded-lg space-y-3">
                                  <div className="flex justify-between items-center">
                                    <h6 className="text-sm font-medium text-gray-700">
                                      {('detailFields' in item && item.detailFields && item.detailFields.length > 0) ? `${item.label} Details:` : `${item.label}:`}
                                    </h6>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        
                                        const detailData: any = {};
                                        if ('detailFields' in item && item.detailFields && item.detailFields.length > 0) {
                                          item.detailFields.forEach((field) => {
                                            const key = `${item.value}-${field.key}`;
                                            const value = form.getValues("interventionDetails")?.[key] || "";
                                            detailData[field.key] = value;
                                          });
                                        }

                                        const newIntervention = {
                                          id: `${item.value}-${interventionCounter}`,
                                          category: "Airway Skills",
                                          type: item.label,
                                          details: detailData
                                        };

                                        const currentInstances = form.getValues("interventionInstances") || [];
                                        const updatedInstances = [...currentInstances, newIntervention];
                                        
                                        form.setValue("interventionInstances", updatedInstances, { 
                                          shouldValidate: true,
                                          shouldDirty: true,
                                          shouldTouch: true
                                        });
                                        
                                        setInterventionCounter(interventionCounter + 1);

                                        // Clear the detail fields
                                        if ('detailFields' in item && item.detailFields && item.detailFields.length > 0) {
                                          const currentDetails = form.getValues("interventionDetails") || {};
                                          const clearedDetails = { ...currentDetails };
                                          item.detailFields.forEach((detailField) => {
                                            const key = `${item.value}-${detailField.key}`;
                                            clearedDetails[key] = "";
                                          });
                                          form.setValue("interventionDetails", clearedDetails, {
                                            shouldValidate: true,
                                            shouldDirty: true,
                                            shouldTouch: true
                                          });
                                        }
                                        setShowInterventions(false);

                                      }}
                                      className="text-xs"
                                    >
                                      Add Intervention
                                    </Button>
                                  </div>
                                  {/* Only show detail fields if they exist */}
                                  {'detailFields' in item && item.detailFields && item.detailFields.length > 0 && (
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                      {item.detailFields?.map((detailField) => (
                                        <FormField
                                          key={`${item.value}-${detailField.key}`}
                                          control={form.control}
                                          name="interventionDetails"
                                          render={({ field }) => (
                                            <FormItem>
                                              <FormLabel className="text-xs">{detailField.label}</FormLabel>
                                              <FormControl>
                                                <Input
                                                  placeholder={detailField.placeholder}
                                                  value={field.value?.[`${item.value}-${detailField.key}`] || ""}
                                                  onChange={(e) => {
                                                    const currentDetails = field.value || {};
                                                    field.onChange({
                                                      ...currentDetails,
                                                      [`${item.value}-${detailField.key}`]: e.target.value
                                                    });
                                                  }}
                                                  className="text-xs"
                                                />
                                              </FormControl>
                                            </FormItem>
                                          )}
                                        />
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* IV/IO/Blood Draw Skills */}
                      <div className="space-y-3">
                        <h5 className="text-md font-medium text-gray-800">IV/IO/Blood Draw Skills</h5>
                        
                        <div className="space-y-4">
                          {[
                            { 
                              value: "iv-access", 
                              label: "IV Access",
                              detailFields: [
                                { key: "gauge", label: "Gauge", placeholder: "18, 20, 22, etc." },
                                { key: "location", label: "Location", placeholder: "AC, hand, etc." },
                                { key: "attempts", label: "# of Attempts", placeholder: "1, 2, 3, etc." }
                              ]
                            },
                            { 
                              value: "io-access", 
                              label: "IO Access",
                              detailFields: [
                                { key: "location", label: "Location", placeholder: "Tibia, humerus, etc." },
                                { key: "needle-size", label: "Needle Size", placeholder: "15mm, 25mm, etc." }
                              ]
                            },
                            { 
                              value: "venous-blood-sampling", 
                              label: "Venous Blood Sampling",
                              detailFields: [
                                { key: "tubes", label: "Tubes", placeholder: "Red, purple, etc." },
                                { key: "amount", label: "Amount (mL)", placeholder: "5, 10, etc." }
                              ]
                            }
                          ].map((item) => (
                            <div key={item.value} className="space-y-2">
                              <FormField
                                control={form.control}
                                name="ivIoBloodDraw"
                                render={({ field }) => (
                                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                    <FormControl>
                                      <Checkbox
                                        checked={field.value?.includes(item.value)}
                                        onCheckedChange={(checked) => {
                                          const currentValue = field.value || [];
                                          const newSelectedInterventions = new Set(selectedInterventions);
                                          
                                          if (checked) {
                                            field.onChange([...currentValue, item.value]);
                                            newSelectedInterventions.add(item.value);
                                          } else {
                                            field.onChange(currentValue.filter((value) => value !== item.value));
                                            newSelectedInterventions.delete(item.value);
                                          }
                                          setSelectedInterventions(newSelectedInterventions);
                                        }}
                                      />
                                    </FormControl>
                                    <FormLabel className="text-sm font-normal cursor-pointer">
                                      {item.label}
                                    </FormLabel>
                                  </FormItem>
                                )}
                              />
                              
                              {/* Add Intervention Button */}
                              {selectedInterventions.has(item.value) && (
                                <div className="ml-6 p-3 bg-white border rounded-lg space-y-3">
                                  <div className="flex justify-between items-center">
                                    <h6 className="text-sm font-medium text-gray-700">
                                      {('detailFields' in item && item.detailFields && item.detailFields.length > 0) ? `${item.label} Details:` : `${item.label}:`}
                                    </h6>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        const detailData: any = {};
                                        if ('detailFields' in item && item.detailFields && item.detailFields.length > 0) {
                                          item.detailFields.forEach((field) => {
                                            const key = `${item.value}-${field.key}`;
                                            const value = form.getValues("interventionDetails")?.[key] || "";
                                            detailData[field.key] = value;
                                          });
                                        }

                                        const newIntervention = {
                                          id: `${item.value}-${interventionCounter}`,
                                          category: "IV/IO/Blood Draw Skills",
                                          type: item.label,
                                          details: detailData
                                        };

                                        const currentInstances = form.getValues("interventionInstances") || [];
                                        form.setValue("interventionInstances", [...currentInstances, newIntervention]);
                                        setInterventionCounter(interventionCounter + 1);

                                        // Clear the detail fields
                                        if ('detailFields' in item && item.detailFields && item.detailFields.length > 0) {
                                          const currentDetails = form.getValues("interventionDetails") || {};
                                          const clearedDetails = { ...currentDetails };
                                          item.detailFields.forEach((detailField) => {
                                            const key = `${item.value}-${detailField.key}`;
                                            clearedDetails[key] = "";
                                          });
                                          form.setValue("interventionDetails", clearedDetails);
                                        }
                                        setShowInterventions(false);
                                      }}
                                      className="text-xs"
                                    >
                                      Add Intervention
                                    </Button>
                                  </div>
                                  {/* Only show detail fields if they exist */}
                                  {'detailFields' in item && item.detailFields && item.detailFields.length > 0 && (
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                      {item.detailFields?.map((detailField) => (
                                        <FormField
                                          key={`${item.value}-${detailField.key}`}
                                          control={form.control}
                                          name="interventionDetails"
                                          render={({ field }) => (
                                            <FormItem>
                                              <FormLabel className="text-xs">{detailField.label}</FormLabel>
                                              <FormControl>
                                                <Input
                                                  placeholder={detailField.placeholder}
                                                  value={field.value?.[`${item.value}-${detailField.key}`] || ""}
                                                  onChange={(e) => {
                                                    const currentDetails = field.value || {};
                                                    field.onChange({
                                                      ...currentDetails,
                                                      [`${item.value}-${detailField.key}`]: e.target.value
                                                    });
                                                  }}
                                                  className="text-xs"
                                                />
                                              </FormControl>
                                            </FormItem>
                                          )}
                                        />
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Medications */}
                      <div className="space-y-3">
                        <h5 className="text-md font-medium text-gray-800">Medications</h5>
                        
                        <div className="space-y-4">
                          {[
                            { 
                              value: "iv-bolus-medication", 
                              label: "IV Bolus Medication",
                              detailFields: [
                                { key: "medication", label: "Medication", placeholder: "Aspirin, Nitro, etc." },
                                { key: "dose", label: "Dose", placeholder: "325mg, 0.4mg, etc." }
                              ]
                            },
                            { 
                              value: "iv-infusion-medication", 
                              label: "IV Infusion Medication",
                              detailFields: [
                                { key: "medication", label: "Medication", placeholder: "Dopamine, Dobutamine, etc." },
                                { key: "dose", label: "Dose", placeholder: "5mcg/kg/min, 10mcg/kg/min, etc." }
                              ]
                            },
                            { 
                              value: "im-injection", 
                              label: "IM Injection",
                              detailFields: [
                                { key: "medication", label: "Medication", placeholder: "EpiPen, Glucagon, etc." },
                                { key: "dose", label: "Dose", placeholder: "0.3mg, 1mg, etc." },
                                { key: "location", label: "Location", placeholder: "Deltoid, vastus lateralis, etc." }
                              ]
                            },
                            { 
                              value: "intranasal-medication", 
                              label: "Intranasal Medication",
                              detailFields: [
                                { key: "medication", label: "Medication", placeholder: "Naloxone, Midazolam, etc." },
                                { key: "dose", label: "Dose", placeholder: "2mg, 5mg, etc." }
                              ]
                            },
                            { 
                              value: "intraosseous-medication", 
                              label: "Intraosseous Medication",
                              detailFields: [
                                { key: "medication", label: "Medication", placeholder: "Epi, Atropine, etc." },
                                { key: "dose", label: "Dose", placeholder: "1mg, 0.5mg, etc." }
                              ]
                            },
                            { 
                              value: "subcutaneous", 
                              label: "Sub-Cutaneous",
                              detailFields: [
                                { key: "medication", label: "Medication", placeholder: "Insulin, etc." },
                                { key: "dose", label: "Dose", placeholder: "10 units, etc." }
                              ]
                            },
                            { 
                              value: "oral", 
                              label: "Oral",
                              detailFields: [
                                { key: "medication", label: "Medication", placeholder: "Aspirin, Nitro, etc." },
                                { key: "dose", label: "Dose", placeholder: "325mg, 0.4mg, etc." }
                              ]
                            },
                            { 
                              value: "rectal", 
                              label: "Rectal",
                              detailFields: [
                                { key: "medication", label: "Medication", placeholder: "Diazepam, etc." },
                                { key: "dose", label: "Dose", placeholder: "5mg, 10mg, etc." }
                              ]
                            },
                            { 
                              value: "sub-lingual", 
                              label: "Sub-Lingual",
                              detailFields: [
                                { key: "medication", label: "Medication", placeholder: "Nitroglycerin, etc." },
                                { key: "dose", label: "Dose", placeholder: "0.4mg, etc." }
                              ]
                            },
                            { 
                              value: "transdermal", 
                              label: "Transdermal",
                              detailFields: [
                                { key: "medication", label: "Medication", placeholder: "Nitroglycerin patch, etc." },
                                { key: "dose", label: "Dose", placeholder: "0.2mg/hr, etc." }
                              ]
                            }
                          ].map((item) => (
                            <div key={item.value} className="space-y-2">
                              <FormField
                                control={form.control}
                                name="medicationsArray"
                                render={({ field }) => (
                                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                    <FormControl>
                                      <Checkbox
                                        checked={field.value?.includes(item.value)}
                                        onCheckedChange={(checked) => {
                                          const currentValue = field.value || [];
                                          const newSelectedInterventions = new Set(selectedInterventions);
                                          
                                          if (checked) {
                                            field.onChange([...currentValue, item.value]);
                                            newSelectedInterventions.add(item.value);
                                          } else {
                                            field.onChange(currentValue.filter((value) => value !== item.value));
                                            newSelectedInterventions.delete(item.value);
                                          }
                                          setSelectedInterventions(newSelectedInterventions);
                                        }}
                                      />
                                    </FormControl>
                                    <FormLabel className="text-sm font-normal cursor-pointer">
                                      {item.label}
                                    </FormLabel>
                                  </FormItem>
                                )}
                              />
                              
                              {/* Add Intervention Button */}
                              {selectedInterventions.has(item.value) && (
                                <div className="ml-6 p-3 bg-white border rounded-lg space-y-3">
                                  <div className="flex justify-between items-center">
                                    <h6 className="text-sm font-medium text-gray-700">
                                      {('detailFields' in item && item.detailFields && item.detailFields.length > 0) ? `${item.label} Details:` : `${item.label}:`}
                                    </h6>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        const detailData: any = {};
                                        if ('detailFields' in item && item.detailFields && item.detailFields.length > 0) {
                                          item.detailFields.forEach((field) => {
                                            const key = `${item.value}-${field.key}`;
                                            const value = form.getValues("interventionDetails")?.[key] || "";
                                            detailData[field.key] = value;
                                          });
                                        }

                                        const newIntervention = {
                                          id: `${item.value}-${interventionCounter}`,
                                          category: "Medications",
                                          type: item.label,
                                          details: detailData
                                        };

                                        const currentInstances = form.getValues("interventionInstances") || [];
                                        form.setValue("interventionInstances", [...currentInstances, newIntervention]);
                                        setInterventionCounter(interventionCounter + 1);

                                        // Clear the detail fields
                                        if ('detailFields' in item && item.detailFields && item.detailFields.length > 0) {
                                          const currentDetails = form.getValues("interventionDetails") || {};
                                          const clearedDetails = { ...currentDetails };
                                          item.detailFields.forEach((detailField) => {
                                            const key = `${item.value}-${detailField.key}`;
                                            clearedDetails[key] = "";
                                          });
                                          form.setValue("interventionDetails", clearedDetails);
                                        }
                                        setShowInterventions(false);
                                      }}
                                      className="text-xs"
                                    >
                                      Add Intervention
                                    </Button>
                                  </div>
                                  {/* Only show detail fields if they exist */}
                                  {'detailFields' in item && item.detailFields && item.detailFields.length > 0 && (
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                      {item.detailFields?.map((detailField) => (
                                        <FormField
                                          key={`${item.value}-${detailField.key}`}
                                          control={form.control}
                                          name="interventionDetails"
                                          render={({ field }) => (
                                            <FormItem>
                                              <FormLabel className="text-xs">{detailField.label}</FormLabel>
                                              <FormControl>
                                                <Input
                                                  placeholder={detailField.placeholder}
                                                  value={field.value?.[`${item.value}-${detailField.key}`] || ""}
                                                  onChange={(e) => {
                                                    const currentDetails = field.value || {};
                                                    field.onChange({
                                                      ...currentDetails,
                                                      [`${item.value}-${detailField.key}`]: e.target.value
                                                    });
                                                  }}
                                                  className="text-xs"
                                                />
                                              </FormControl>
                                            </FormItem>
                                          )}
                                        />
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
          )}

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
            <Button type="submit">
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
