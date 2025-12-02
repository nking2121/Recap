import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { BookOpen, Users, User } from "lucide-react";

// Form schema for lab requirement assessment
const labAssessmentSchema = z.object({
  cohortId: z.string().min(1, "Cohort selection is required"),
  studentId: z.string().min(1, "Student selection is required"),
  labCategory: z.string().min(1, "Lab category is required"),
  specificSkill: z.string().min(1, "Specific skill/requirement is required"),
  competencyLevel: z.string().min(1, "Competency level is required"),
  assessmentNotes: z.string().optional(),
});

type LabAssessmentFormData = z.infer<typeof labAssessmentSchema>;

export default function LabRequirementAssessment() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const studentId = "current-student-id"; // In real app, get from auth

  // Mock student and cohort data for display
  const currentStudent = { name: "Sarah Johnson" };
  const activeCohort = { id: "cohort-2024-p1", name: "Paramedic Cohort 2024-P1" };

  const form = useForm<LabAssessmentFormData>({
    resolver: zodResolver(labAssessmentSchema),
    defaultValues: {
      cohortId: "",
      studentId: "",
      labCategory: "",
      specificSkill: "",
      competencyLevel: "",
      assessmentNotes: "",
    },
  });

  // Auto-fill cohort and student when component loads
  useEffect(() => {
    form.setValue("cohortId", activeCohort.id);
    form.setValue("studentId", studentId);
  }, [form, studentId]);

  // Lab categories and skills data
  const labCategories = [
    "Isolated Skills",
    "Simulations", 
    "Optional Skills"
  ];

  const skillsByCategory: Record<string, string[]> = {
    "Isolated Skills": [
      "Administering IM Injection",
      "Administering Intranasal Med",
      "Administering IV Bolus",
      "Administering IV Infusion",
      "Administering SQ Injections",
      "Assembling Preloads",
      "Draw From Ampule/Vial",
      "End Tidal CO2 Waveform",
      "Establishing IO Access",
      "Establishing IV Access",
      "Inserting Supraglottic Airway",
      "Performing Chest Compressions",
      "Performing Cricothyrotomy",
      "Performing Defibrillation",
      "Performing FBAO Removal",
      "Performing Needle Decompression",
      "Performing Oral ET Suctioning",
      "Performing PPV BVM",
      "Setting Up IV Fluid Admin",
      "Synchronized Cardioversion",
      "Transcutaneous Pacing"
    ],
    "Simulations": [
      "Behavioral Simulation",
      "Cardiac Arrest Scenario",
      "Cardiac Arrest Simulation",
      "Cardiac Complaint Simulation",
      "Cardiac Dysrhythmia Simulation",
      "Complicated OB - Breech Delivery",
      "Complicated OB - Prolapsed Cord",
      "Distressed Neonate Simulation",
      "Neurological Simulation",
      "Other Medical Simulation",
      "Psychiatric Simulation",
      "Respiratory Simulation",
      "Respiratory Simulation (Geriatric)",
      "Respiratory Simulation (Pediatric)",
      "Sepsis Simulation (Geriatric)",
      "Stroke Simulation (Geriatric)",
      "Trauma Simulation (Adult)",
      "Trauma Simulation (Pediatric)",
      "Uncomplicated OB Delivery"
    ],
    "Optional Skills": [
      "Advanced Airway Management",
      "Blood Glucose Testing",
      "Capnography Interpretation",
      "ECG Interpretation",
      "Medication Calculation",
      "Patient Communication",
      "Professional Behavior",
      "Safety Protocols",
      "Team Leadership",
      "Documentation Skills"
    ]
  };

  const competencyLevels = [
    "Successful",
    "Unsuccessful"
  ];

  // Skill steps data - detailed step-by-step checklists for each skill
  const skillStepsData: Record<string, Array<{
    id: string;
    stepNumber: number;
    stepDescription: string;
    isRequired: string;
  }>> = {
    "Administering IM Injection": [
      { id: "im-step-1", stepNumber: 1, stepDescription: "Verify patient identification and medication order", isRequired: "true" },
      { id: "im-step-2", stepNumber: 2, stepDescription: "Perform hand hygiene and don PPE", isRequired: "true" },
      { id: "im-step-3", stepNumber: 3, stepDescription: "Gather and prepare necessary equipment", isRequired: "true" },
      { id: "im-step-4", stepNumber: 4, stepDescription: "Calculate and draw up correct medication dose", isRequired: "true" },
      { id: "im-step-5", stepNumber: 5, stepDescription: "Select appropriate injection site (deltoid/vastus lateralis)", isRequired: "true" },
      { id: "im-step-6", stepNumber: 6, stepDescription: "Clean injection site with alcohol swab", isRequired: "true" },
      { id: "im-step-7", stepNumber: 7, stepDescription: "Insert needle at 90-degree angle using dart-like motion", isRequired: "true" },
      { id: "im-step-8", stepNumber: 8, stepDescription: "Aspirate to check for blood return", isRequired: "true" },
      { id: "im-step-9", stepNumber: 9, stepDescription: "Inject medication slowly and steadily", isRequired: "true" },
      { id: "im-step-10", stepNumber: 10, stepDescription: "Withdraw needle and apply pressure/bandage", isRequired: "true" },
      { id: "im-step-11", stepNumber: 11, stepDescription: "Dispose of needle safely in sharps container", isRequired: "true" },
      { id: "im-step-12", stepNumber: 12, stepDescription: "Document administration including site and patient response", isRequired: "true" }
    ],
    "Administering IV Bolus": [
      { id: "iv-bolus-1", stepNumber: 1, stepDescription: "Verify patient identification and medication order", isRequired: "true" },
      { id: "iv-bolus-2", stepNumber: 2, stepDescription: "Perform hand hygiene and don PPE", isRequired: "true" },
      { id: "iv-bolus-3", stepNumber: 3, stepDescription: "Gather medication, syringe, and saline flush", isRequired: "true" },
      { id: "iv-bolus-4", stepNumber: 4, stepDescription: "Calculate and draw up correct medication dose", isRequired: "true" },
      { id: "iv-bolus-5", stepNumber: 5, stepDescription: "Check IV line patency and placement", isRequired: "true" },
      { id: "iv-bolus-6", stepNumber: 6, stepDescription: "Stop primary IV infusion if applicable", isRequired: "true" },
      { id: "iv-bolus-7", stepNumber: 7, stepDescription: "Clean injection port with alcohol", isRequired: "true" },
      { id: "iv-bolus-8", stepNumber: 8, stepDescription: "Inject medication at appropriate rate", isRequired: "true" },
      { id: "iv-bolus-9", stepNumber: 9, stepDescription: "Flush line with saline to ensure delivery", isRequired: "true" },
      { id: "iv-bolus-10", stepNumber: 10, stepDescription: "Resume primary infusion if applicable", isRequired: "true" },
      { id: "iv-bolus-11", stepNumber: 11, stepDescription: "Monitor patient for immediate adverse reactions", isRequired: "true" },
      { id: "iv-bolus-12", stepNumber: 12, stepDescription: "Document administration and patient response", isRequired: "true" }
    ],
    "Administering IV Infusion": [
      { id: "iv-inf-1", stepNumber: 1, stepDescription: "Verify patient identification and medication order", isRequired: "true" },
      { id: "iv-inf-2", stepNumber: 2, stepDescription: "Perform hand hygiene and don PPE", isRequired: "true" },
      { id: "iv-inf-3", stepNumber: 3, stepDescription: "Prepare IV medication bag and tubing", isRequired: "true" },
      { id: "iv-inf-4", stepNumber: 4, stepDescription: "Check medication concentration and calculate drip rate", isRequired: "true" },
      { id: "iv-inf-5", stepNumber: 5, stepDescription: "Prime IV tubing and eliminate air bubbles", isRequired: "true" },
      { id: "iv-inf-6", stepNumber: 6, stepDescription: "Connect to established IV access point", isRequired: "true" },
      { id: "iv-inf-7", stepNumber: 7, stepDescription: "Set pump parameters or manually calculate drip rate", isRequired: "true" },
      { id: "iv-inf-8", stepNumber: 8, stepDescription: "Start infusion and verify proper flow", isRequired: "true" },
      { id: "iv-inf-9", stepNumber: 9, stepDescription: "Monitor infusion site for infiltration/phlebitis", isRequired: "true" },
      { id: "iv-inf-10", stepNumber: 10, stepDescription: "Document start time, rate, and patient response", isRequired: "true" }
    ],
    "Cardiac Arrest Simulation": [
      { id: "cardiac-1", stepNumber: 1, stepDescription: "Assess scene safety and don appropriate PPE", isRequired: "true" },
      { id: "cardiac-2", stepNumber: 2, stepDescription: "Check patient responsiveness and breathing", isRequired: "true" },
      { id: "cardiac-3", stepNumber: 3, stepDescription: "Call for AED/defibrillator and additional help", isRequired: "true" },
      { id: "cardiac-4", stepNumber: 4, stepDescription: "Position patient on firm surface, open airway", isRequired: "true" },
      { id: "cardiac-5", stepNumber: 5, stepDescription: "Begin chest compressions 30:2 ratio", isRequired: "true" },
      { id: "cardiac-6", stepNumber: 6, stepDescription: "Apply monitor leads and analyze rhythm", isRequired: "true" },
      { id: "cardiac-7", stepNumber: 7, stepDescription: "Deliver appropriate therapy (shock/continue CPR)", isRequired: "true" },
      { id: "cardiac-8", stepNumber: 8, stepDescription: "Establish IV/IO access during CPR", isRequired: "true" },
      { id: "cardiac-9", stepNumber: 9, stepDescription: "Administer appropriate ACLS medications", isRequired: "true" },
      { id: "cardiac-10", stepNumber: 10, stepDescription: "Reassess rhythm every 2 minutes", isRequired: "true" },
      { id: "cardiac-11", stepNumber: 11, stepDescription: "Consider reversible causes (H's and T's)", isRequired: "true" },
      { id: "cardiac-12", stepNumber: 12, stepDescription: "Document interventions and timeline", isRequired: "true" }
    ],
    "Cardiac Arrest Scenario": [
      { id: "cardiac-scen-1", stepNumber: 1, stepDescription: "Assess scene safety and don appropriate PPE", isRequired: "true" },
      { id: "cardiac-scen-2", stepNumber: 2, stepDescription: "Check patient responsiveness and breathing", isRequired: "true" },
      { id: "cardiac-scen-3", stepNumber: 3, stepDescription: "Call for AED/defibrillator and additional help", isRequired: "true" },
      { id: "cardiac-scen-4", stepNumber: 4, stepDescription: "Position patient on firm surface, open airway", isRequired: "true" },
      { id: "cardiac-scen-5", stepNumber: 5, stepDescription: "Begin chest compressions 30:2 ratio", isRequired: "true" },
      { id: "cardiac-scen-6", stepNumber: 6, stepDescription: "Apply monitor leads and analyze rhythm", isRequired: "true" },
      { id: "cardiac-scen-7", stepNumber: 7, stepDescription: "Deliver appropriate therapy (shock/continue CPR)", isRequired: "true" },
      { id: "cardiac-scen-8", stepNumber: 8, stepDescription: "Establish IV/IO access during CPR", isRequired: "true" },
      { id: "cardiac-scen-9", stepNumber: 9, stepDescription: "Administer appropriate ACLS medications", isRequired: "true" },
      { id: "cardiac-scen-10", stepNumber: 10, stepDescription: "Reassess rhythm every 2 minutes", isRequired: "true" },
      { id: "cardiac-scen-11", stepNumber: 11, stepDescription: "Consider reversible causes (H's and T's)", isRequired: "true" },
      { id: "cardiac-scen-12", stepNumber: 12, stepDescription: "Document interventions and timeline", isRequired: "true" }
    ],
    "Establishing IV Access": [
      { id: "iv-access-1", stepNumber: 1, stepDescription: "Gather necessary equipment (catheter, tourniquet, tape, etc.)", isRequired: "true" },
      { id: "iv-access-2", stepNumber: 2, stepDescription: "Verify patient identification", isRequired: "true" },
      { id: "iv-access-3", stepNumber: 3, stepDescription: "Explain procedure to patient and obtain consent", isRequired: "true" },
      { id: "iv-access-4", stepNumber: 4, stepDescription: "Perform hand hygiene and don PPE", isRequired: "true" },
      { id: "iv-access-5", stepNumber: 5, stepDescription: "Select appropriate insertion site", isRequired: "true" },
      { id: "iv-access-6", stepNumber: 6, stepDescription: "Apply tourniquet 4-6 inches above insertion site", isRequired: "true" },
      { id: "iv-access-7", stepNumber: 7, stepDescription: "Clean insertion site with alcohol or antiseptic", isRequired: "true" },
      { id: "iv-access-8", stepNumber: 8, stepDescription: "Insert IV catheter using proper technique", isRequired: "true" },
      { id: "iv-access-9", stepNumber: 9, stepDescription: "Confirm blood flashback and advance catheter", isRequired: "true" },
      { id: "iv-access-10", stepNumber: 10, stepDescription: "Remove tourniquet and secure catheter", isRequired: "true" },
      { id: "iv-access-11", stepNumber: 11, stepDescription: "Connect IV tubing and establish flow", isRequired: "true" },
      { id: "iv-access-12", stepNumber: 12, stepDescription: "Document procedure and monitor site", isRequired: "true" }
    ],
    "Administering Intranasal Med": [
      { id: "nasal-1", stepNumber: 1, stepDescription: "Verify patient identification and medication order", isRequired: "true" },
      { id: "nasal-2", stepNumber: 2, stepDescription: "Perform hand hygiene and don PPE", isRequired: "true" },
      { id: "nasal-3", stepNumber: 3, stepDescription: "Gather medication and intranasal device", isRequired: "true" },
      { id: "nasal-4", stepNumber: 4, stepDescription: "Calculate and prepare correct medication dose", isRequired: "true" },
      { id: "nasal-5", stepNumber: 5, stepDescription: "Position patient appropriately (sitting/supine)", isRequired: "true" },
      { id: "nasal-6", stepNumber: 6, stepDescription: "Insert device gently into nostril", isRequired: "true" },
      { id: "nasal-7", stepNumber: 7, stepDescription: "Administer medication by pressing plunger", isRequired: "true" },
      { id: "nasal-8", stepNumber: 8, stepDescription: "Remove device and dispose properly", isRequired: "true" },
      { id: "nasal-9", stepNumber: 9, stepDescription: "Monitor patient for response and side effects", isRequired: "true" },
      { id: "nasal-10", stepNumber: 10, stepDescription: "Document administration and patient response", isRequired: "true" }
    ],
    "Administering Sublingual Med": [
      { id: "subling-1", stepNumber: 1, stepDescription: "Verify patient identification and medication order", isRequired: "true" },
      { id: "subling-2", stepNumber: 2, stepDescription: "Perform hand hygiene and don PPE", isRequired: "true" },
      { id: "subling-3", stepNumber: 3, stepDescription: "Explain procedure to patient", isRequired: "true" },
      { id: "subling-4", stepNumber: 4, stepDescription: "Check medication name, dose, and expiration", isRequired: "true" },
      { id: "subling-5", stepNumber: 5, stepDescription: "Position patient sitting or semi-upright", isRequired: "true" },
      { id: "subling-6", stepNumber: 6, stepDescription: "Instruct patient to lift tongue", isRequired: "true" },
      { id: "subling-7", stepNumber: 7, stepDescription: "Place medication under patient's tongue", isRequired: "true" },
      { id: "subling-8", stepNumber: 8, stepDescription: "Instruct patient not to swallow or drink", isRequired: "true" },
      { id: "subling-9", stepNumber: 9, stepDescription: "Monitor patient for therapeutic effect", isRequired: "true" },
      { id: "subling-10", stepNumber: 10, stepDescription: "Document administration and patient response", isRequired: "true" }
    ],
    "Blood Pressure by Auscultation": [
      { id: "bp-ausc-1", stepNumber: 1, stepDescription: "Gather appropriate size cuff and stethoscope", isRequired: "true" },
      { id: "bp-ausc-2", stepNumber: 2, stepDescription: "Position patient properly (seated/lying)", isRequired: "true" },
      { id: "bp-ausc-3", stepNumber: 3, stepDescription: "Locate brachial artery by palpation", isRequired: "true" },
      { id: "bp-ausc-4", stepNumber: 4, stepDescription: "Apply cuff 1-2 inches above antecubital fossa", isRequired: "true" },
      { id: "bp-ausc-5", stepNumber: 5, stepDescription: "Place stethoscope over brachial artery", isRequired: "true" },
      { id: "bp-ausc-6", stepNumber: 6, stepDescription: "Inflate cuff to 20-30 mmHg above systolic", isRequired: "true" },
      { id: "bp-ausc-7", stepNumber: 7, stepDescription: "Deflate cuff at 2-3 mmHg per second", isRequired: "true" },
      { id: "bp-ausc-8", stepNumber: 8, stepDescription: "Note first Korotkoff sound (systolic)", isRequired: "true" },
      { id: "bp-ausc-9", stepNumber: 9, stepDescription: "Note last Korotkoff sound (diastolic)", isRequired: "true" },
      { id: "bp-ausc-10", stepNumber: 10, stepDescription: "Remove cuff and document reading", isRequired: "true" }
    ],
    "Blood Pressure by Palpation": [
      { id: "bp-palp-1", stepNumber: 1, stepDescription: "Gather appropriate size cuff", isRequired: "true" },
      { id: "bp-palp-2", stepNumber: 2, stepDescription: "Position patient properly", isRequired: "true" },
      { id: "bp-palp-3", stepNumber: 3, stepDescription: "Locate and palpate radial pulse", isRequired: "true" },
      { id: "bp-palp-4", stepNumber: 4, stepDescription: "Apply cuff 1-2 inches above antecubital fossa", isRequired: "true" },
      { id: "bp-palp-5", stepNumber: 5, stepDescription: "Inflate cuff while palpating radial pulse", isRequired: "true" },
      { id: "bp-palp-6", stepNumber: 6, stepDescription: "Continue inflation 20-30 mmHg past pulse loss", isRequired: "true" },
      { id: "bp-palp-7", stepNumber: 7, stepDescription: "Deflate cuff slowly at 2-3 mmHg per second", isRequired: "true" },
      { id: "bp-palp-8", stepNumber: 8, stepDescription: "Note return of radial pulse (systolic)", isRequired: "true" },
      { id: "bp-palp-9", stepNumber: 9, stepDescription: "Remove cuff completely", isRequired: "true" },
      { id: "bp-palp-10", stepNumber: 10, stepDescription: "Document systolic pressure by palpation", isRequired: "true" }
    ],
    "Obtaining 12-Lead ECG": [
      { id: "ecg-12-1", stepNumber: 1, stepDescription: "Gather ECG machine and electrodes", isRequired: "true" },
      { id: "ecg-12-2", stepNumber: 2, stepDescription: "Explain procedure to patient", isRequired: "true" },
      { id: "ecg-12-3", stepNumber: 3, stepDescription: "Position patient supine with chest exposed", isRequired: "true" },
      { id: "ecg-12-4", stepNumber: 4, stepDescription: "Clean electrode sites if needed", isRequired: "true" },
      { id: "ecg-12-5", stepNumber: 5, stepDescription: "Apply limb leads (RA, LA, RL, LL)", isRequired: "true" },
      { id: "ecg-12-6", stepNumber: 6, stepDescription: "Apply precordial leads V1-V6 in correct positions", isRequired: "true" },
      { id: "ecg-12-7", stepNumber: 7, stepDescription: "Ensure good electrode contact and skin preparation", isRequired: "true" },
      { id: "ecg-12-8", stepNumber: 8, stepDescription: "Obtain 12-lead ECG tracing", isRequired: "true" },
      { id: "ecg-12-9", stepNumber: 9, stepDescription: "Check quality and repeat if necessary", isRequired: "true" },
      { id: "ecg-12-10", stepNumber: 10, stepDescription: "Remove electrodes and document", isRequired: "true" }
    ],
    "Pulse Oximetry": [
      { id: "pulseox-1", stepNumber: 1, stepDescription: "Select appropriate pulse oximetry sensor", isRequired: "true" },
      { id: "pulseox-2", stepNumber: 2, stepDescription: "Check patient's nail polish/circulation", isRequired: "true" },
      { id: "pulseox-3", stepNumber: 3, stepDescription: "Apply sensor to appropriate digit/site", isRequired: "true" },
      { id: "pulseox-4", stepNumber: 4, stepDescription: "Allow time for accurate reading", isRequired: "true" },
      { id: "pulseox-5", stepNumber: 5, stepDescription: "Note oxygen saturation and pulse rate", isRequired: "true" },
      { id: "pulseox-6", stepNumber: 6, stepDescription: "Correlate with patient's clinical condition", isRequired: "true" },
      { id: "pulseox-7", stepNumber: 7, stepDescription: "Document readings and patient response", isRequired: "true" }
    ]
  };

  const getSkillSteps = (skillName: string) => {
    return skillStepsData[skillName] || [];
  };

  const selectedCategory = form.watch("labCategory");
  const availableSkills = selectedCategory ? skillsByCategory[selectedCategory] || [] : [];

  // Submit mutation
  const submitAssessmentMutation = useMutation({
    mutationFn: async (data: LabAssessmentFormData) => {
      return apiRequest("/api/lab-assessments", "POST", data);
    },
    onSuccess: () => {
      toast({
        title: "Assessment Recorded",
        description: "Lab requirement assessment has been successfully recorded.",
      });
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/lab-assessments"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to record assessment",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: LabAssessmentFormData) => {
    submitAssessmentMutation.mutate(data);
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <Card className="bg-white shadow-sm">
        <CardHeader className="border-b bg-blue-50">
          <CardTitle className="flex items-center gap-3 text-xl">
            <BookOpen className="h-6 w-6 text-blue-600" />
            Lab Requirement Assessment
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Cohort and Student Info (Auto-filled) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="cohortId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        Cohort
                      </FormLabel>
                      <FormControl>
                        <div className="flex h-10 w-full rounded-md border border-input bg-gray-50 px-3 py-2 text-sm text-gray-600">
                          {activeCohort.name}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="studentId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        Student
                      </FormLabel>
                      <FormControl>
                        <div className="flex h-10 w-full rounded-md border border-input bg-gray-50 px-3 py-2 text-sm text-gray-600">
                          {currentStudent.name}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Lab Category and Specific Skill */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="labCategory"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Lab Category *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {labCategories.map((category) => (
                            <SelectItem key={category} value={category}>
                              {category}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="specificSkill"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Specific Skill/Requirement *</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        value={field.value}
                        disabled={!selectedCategory}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={!selectedCategory ? "Select category first" : "Choose a skill"} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {availableSkills.map((skill) => (
                            <SelectItem key={skill} value={skill}>
                              {skill}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Skill Steps Checklist - Shows when skill is selected */}
              {form.watch("specificSkill") && (
                <Card className="border-2 border-blue-200 bg-blue-50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg text-blue-800">
                      Skill Steps Checklist - {form.watch("specificSkill")}
                    </CardTitle>
                    <p className="text-sm text-blue-600">
                      Check off each step as the student demonstrates competency
                    </p>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {getSkillSteps(form.watch("specificSkill")).map((step, index) => (
                        <div key={step.id} className="flex items-start space-x-3 p-3 bg-white rounded-lg border">
                          <div className="flex-shrink-0 mt-1">
                            <input
                              type="checkbox"
                              id={step.id}
                              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                            />
                          </div>
                          <div className="flex-grow">
                            <label htmlFor={step.id} className="flex items-center">
                              <span className="w-6 h-6 bg-blue-100 text-blue-800 rounded-full text-xs font-semibold flex items-center justify-center mr-3">
                                {step.stepNumber}
                              </span>
                              <span className="text-sm font-medium text-gray-700">
                                {step.stepDescription}
                              </span>
                              {step.isRequired === "true" && (
                                <span className="ml-2 text-xs text-red-600 font-medium">*Required</span>
                              )}
                            </label>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Competency Level */}
              <FormField
                control={form.control}
                name="competencyLevel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <span>Competency Level *</span>
                    </FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="max-w-md">
                          <SelectValue placeholder="Select competency level" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {competencyLevels.map((level) => (
                          <SelectItem key={level} value={level}>
                            {level}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Assessment Notes */}
              <FormField
                control={form.control}
                name="assessmentNotes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assessment Notes (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Add specific observations, areas for improvement, or additional comments..."
                        className="min-h-[120px] resize-y"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Submit Button */}
              <div className="flex justify-end pt-4">
                <Button
                  type="submit"
                  disabled={submitAssessmentMutation.isPending}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2"
                >
                  {submitAssessmentMutation.isPending ? "Recording..." : "Record Completion"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}