import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { 
  ClipboardList, 
  CheckCircle, 
  XCircle, 
  Save, 
  Send,
  ArrowLeft,
  User,
  Stethoscope
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

const isolatedSkillsSchema = z.object({
  skillName: z.string().min(1, "Skill name is required"),
  certificationLevel: z.string().min(1, "Certification level is required"),
  category: z.string().min(1, "Category is required"),
  competencyLevel: z.enum(["successful", "unsuccessful"]),
  supervisorName: z.string().min(1, "Supervisor name is required"),
  supervisorSignature: z.string().optional(),
  studentNotes: z.string().optional(),
  supervisorNotes: z.string().optional(),
  stepCompletions: z.array(z.object({
    stepId: z.string(),
    completed: z.boolean(),
    notes: z.string().optional()
  })).optional()
});

type IsolatedSkillsFormData = z.infer<typeof isolatedSkillsSchema>;

export default function IsolatedSkillsForm() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  // Get URL parameters
  const urlParams = new URLSearchParams(window.location.search);
  const shiftId = urlParams.get('shiftId');
  const reportId = urlParams.get('reportId'); // For editing existing reports
  
  const studentId = user?.id;

  // Fetch shift details
  const { data: shift } = useQuery({
    queryKey: ["/api/shifts", shiftId],
    enabled: !!shiftId
  });

  // Fetch existing report if editing
  const { data: existingReport, isLoading: isLoadingReport, error: reportError } = useQuery({
    queryKey: ["/api/isolated-skills-reports/report", reportId],
    queryFn: async () => {
      console.log('Fetching existing report with ID:', reportId);
      const response = await fetch(`/api/isolated-skills-reports/report/${reportId}`);
      console.log('Response status:', response.status);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();
      console.log('Fetched report data:', data);
      return data;
    },
    enabled: !!reportId
  });

  // Debug logging for existing report
  console.log('Isolated Skills Form Debug:', {
    reportId,
    existingReport,
    isLoadingReport,
    reportError,
    hasData: !!existingReport,
    timestamp: new Date().toISOString()
  });

  // Fetch available skills for the certification level
  const { data: availableSkills = [] } = useQuery({
    queryKey: ["/api/skills", "isolated"],
  });

  // Fetch skill steps for selected skill
  const [selectedSkill, setSelectedSkill] = useState<string>("");
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  // Note: Using mock data instead of API call since endpoint doesn't exist
  // const { data: skillSteps = [] } = useQuery({
  //   queryKey: ["/api/skill-steps", selectedSkill],
  //   enabled: !!selectedSkill
  // });

  // Mock data for development
  const mockSkills = [
    { name: "Establishing IV Access", category: "labIsolatedSkills", certificationLevel: "paramedic" },
    { name: "Endotracheal Intubation", category: "labIsolatedSkills", certificationLevel: "paramedic" },
    { name: "Cardiac Monitoring", category: "labIsolatedSkills", certificationLevel: "paramedic" },
    { name: "Medication Administration", category: "labIsolatedSkills", certificationLevel: "paramedic" },
    { name: "Spinal Immobilization", category: "labIsolatedSkills", certificationLevel: "emt" },
    { name: "Oxygen Administration", category: "labIsolatedSkills", certificationLevel: "emt" },
  ];

  const mockSteps = [
    { id: "step-1", stepNumber: 1, stepDescription: "Gather necessary equipment", isRequired: "true" },
    { id: "step-2", stepNumber: 2, stepDescription: "Verify patient identification", isRequired: "true" },
    { id: "step-3", stepNumber: 3, stepDescription: "Explain procedure to patient", isRequired: "true" },
    { id: "step-4", stepNumber: 4, stepDescription: "Perform hand hygiene", isRequired: "true" },
    { id: "step-5", stepNumber: 5, stepDescription: "Select appropriate insertion site", isRequired: "true" },
    { id: "step-6", stepNumber: 6, stepDescription: "Clean insertion site", isRequired: "true" },
    { id: "step-7", stepNumber: 7, stepDescription: "Insert IV catheter using proper technique", isRequired: "true" },
    { id: "step-8", stepNumber: 8, stepDescription: "Secure IV catheter", isRequired: "true" },
    { id: "step-9", stepNumber: 9, stepDescription: "Document procedure", isRequired: "true" },
  ];

  const form = useForm<IsolatedSkillsFormData>({
    resolver: zodResolver(isolatedSkillsSchema),
    defaultValues: {
      skillName: "",
      certificationLevel: "",
      category: "labIsolatedSkills",
      competencyLevel: "successful" as const,
      supervisorName: "",
      supervisorSignature: "",
      studentNotes: "",
      supervisorNotes: "",
      stepCompletions: []
    }
  });

  // Prefill form when editing existing report
  useEffect(() => {
    if (existingReport && reportId) {
      console.log('Prefilling form with existing report data:', existingReport);
      
      // Set form values
      form.setValue("skillName", existingReport.skillName || "");
      form.setValue("certificationLevel", existingReport.certificationLevel || "");
      form.setValue("category", existingReport.category || "labIsolatedSkills");
      form.setValue("competencyLevel", existingReport.competencyLevel || "");
      form.setValue("supervisorName", existingReport.supervisorName || "");
      form.setValue("supervisorSignature", existingReport.supervisorSignature || "");
      form.setValue("studentNotes", existingReport.studentNotes || "");
      form.setValue("supervisorNotes", existingReport.supervisorNotes || "");
      
      // Set the selected skill to trigger skill steps display
      setSelectedSkill(existingReport.skillName || "");
      
      // Convert step completions to checked steps format
      if (existingReport.stepCompletions && Array.isArray(existingReport.stepCompletions)) {
        const checkedStepsData: Record<string, boolean> = {};
        existingReport.stepCompletions.forEach((step: any) => {
          if (step.stepId && typeof step.completed === 'boolean') {
            checkedStepsData[step.stepId] = step.completed;
          }
        });
        setCheckedSteps(checkedStepsData);
      }
    }
  }, [existingReport, reportId, form]);

  // Additional debug logging
  useEffect(() => {
    console.log('Debug useEffect - Form state:', {
      formValues: form.getValues(),
      selectedSkill,
      checkedSteps,
      timestamp: new Date().toISOString()
    });
  }, [form, selectedSkill, checkedSteps]);

  // Create/update mutation
  const submitMutation = useMutation({
    mutationFn: async (data: IsolatedSkillsFormData & { status: string }) => {
      const payload = {
        ...data,
        studentId,
        shiftId,
        cohortId: (shift as any)?.cohortId || null,
      };

      if (reportId) {
        return apiRequest("PUT", `/api/isolated-skills-reports/${reportId}`, payload);
      } else {
        return apiRequest("POST", "/api/isolated-skills-reports", payload);
      }
    },
    onSuccess: () => {
      console.log('Isolated Skills Form submission successful, invalidating queries...');
      
      queryClient.invalidateQueries({ queryKey: ["/api/shifts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/isolated-skills-reports"] });
      // Invalidate the specific shift's isolated skills reports to refresh the display
      if (shiftId) {
        console.log('Invalidating specific shift isolated skills query:', ["/api/isolated-skills-reports", shiftId, studentId]);
        queryClient.invalidateQueries({ queryKey: ["/api/isolated-skills-reports", shiftId, studentId] });
      }
      
      toast({
        title: "Success",
        description: "Isolated skills report saved successfully",
      });
      
      console.log('Navigating back to shift detail modal...');
      // Navigate back to the shift detail modal to maintain context
      if (shiftId) {
        setLocation(`/student-my-shifts?shiftId=${shiftId}&openModal=true`);
      } else {
        setLocation("/student-my-shifts");
      }
    },
    onError: (error) => {
      console.error('Isolated Skills Form submission failed:', error);
      toast({
        title: "Error",
        description: "Failed to save isolated skills report",
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: IsolatedSkillsFormData, status: "draft" | "submitted") => {
    console.log('Isolated Skills Form onSubmit called with:', {
      data,
      status,
      shiftId,
      reportId,
      studentId,
      checkedSteps,
      stepCompletions: mockSteps.map(step => ({
        stepId: step.id,
        completed: checkedSteps[step.id] || false,
        notes: ""
      }))
    });

    // Convert checked steps to stepCompletions format
    const stepCompletions = mockSteps.map(step => ({
      stepId: step.id,
      completed: checkedSteps[step.id] || false,
      notes: "" // Could be extended to include individual step notes
    }));

    submitMutation.mutate({ 
      ...data, 
      status,
      stepCompletions
    });
  };

  const onCancel = () => {
    if (shiftId) {
      // Navigate back to the shift detail modal to maintain context
      setLocation(`/student-my-shifts?shiftId=${shiftId}&openModal=true`);
    } else {
      setLocation("/student-my-shifts");
    }
  };

  // Handle select all steps
  const handleSelectAll = () => {
    const allStepsChecked: Record<string, boolean> = {};
    mockSteps.forEach(step => {
      allStepsChecked[step.id] = true;
    });
    setCheckedSteps(allStepsChecked);
  };

  // Handle deselect all steps
  const handleDeselectAll = () => {
    setCheckedSteps({});
  };

  // Check if all steps are selected
  const areAllStepsSelected = mockSteps.length > 0 && mockSteps.every(step => checkedSteps[step.id]);

  // Handle individual step change
  const handleStepChange = (stepId: string, checked: boolean) => {
    setCheckedSteps(prev => ({
      ...prev,
      [stepId]: checked
    }));
  };

  // Automatically update competency level based on checked steps
  useEffect(() => {
    if (selectedSkill && mockSteps.length > 0) {
      const allStepsChecked = mockSteps.every(step => checkedSteps[step.id]);
      const hasAnyStepsChecked = Object.keys(checkedSteps).length > 0;
      
      if (hasAnyStepsChecked) {
        const newCompetencyLevel = allStepsChecked ? "successful" : "unsuccessful";
        form.setValue("competencyLevel", newCompetencyLevel);
      }
    }
  }, [checkedSteps, selectedSkill, mockSteps, form]);

  // Check if user is authenticated
  if (!user) {
    return (
      <div className="container mx-auto p-6 max-w-4xl text-center">
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-red-600">Authentication Required</h1>
          <p className="text-muted-foreground">
            You must be logged in to access the isolated skills form.
          </p>
          <Button onClick={() => setLocation("/login")}>
            Go to Login
          </Button>
        </div>
      </div>
    );
  }

  if (isLoadingReport) {
    return <div>Loading...</div>;
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <ClipboardList className="h-8 w-8" />
            {reportId ? "Edit" : "New"} Isolated Skills Assessment
          </h1>
          <p className="text-muted-foreground">
            {reportId ? "Update your isolated skill demonstration and competency assessment" : "Document isolated skill demonstration and competency assessment"}
          </p>
          {shift && (
            <div className="mt-2 text-sm text-muted-foreground">
              Shift: {String((shift as any)?.title || "Unknown")} • {String((shift as any)?.location || "Unknown")}
            </div>
          )}
        </div>
        <Button variant="outline" onClick={onCancel}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Shift
        </Button>
      </div>

      <Form {...form}>
        <form className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Skill Information</CardTitle>
              <CardDescription>
                Select the skill being assessed and basic information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="skillName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Skill Name</FormLabel>
                      <Select onValueChange={(value) => {
                        field.onChange(value);
                        setSelectedSkill(value);
                      }} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select skill" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {mockSkills.map((skill) => (
                            <SelectItem key={skill.name} value={skill.name}>
                              {skill.name}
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
                  name="certificationLevel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Certification Level</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select level" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="emr">EMR</SelectItem>
                          <SelectItem value="emt">EMT</SelectItem>
                          <SelectItem value="aemt">AEMT</SelectItem>
                          <SelectItem value="paramedic">Paramedic</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="supervisorName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Supervisor Name</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Enter supervisor name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Skill Steps Checklist */}
          {selectedSkill && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Skill Steps Assessment</CardTitle>
                    <CardDescription>
                      Check off each step as it is completed successfully
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    {areAllStepsSelected ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleDeselectAll}
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Deselect All
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleSelectAll}
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Select All
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {mockSteps.map((step, index) => (
                    <div key={step.id} className="flex items-start gap-3 p-3 border rounded-lg">
                      <Checkbox
                        id={`step-${step.id}`}
                        className="mt-1"
                        checked={checkedSteps[step.id] || false}
                        onCheckedChange={(checked) => handleStepChange(step.id, checked as boolean)}
                      />
                      <div className="flex-1">
                        <label
                          htmlFor={`step-${step.id}`}
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                        >
                          Step {step.stepNumber}: {step.stepDescription}
                        </label>
                        {step.isRequired === "true" && (
                          <Badge variant="secondary" className="mt-1 text-xs">
                            Required
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Competency Level Assessment */}
          {selectedSkill && (
            <Card>
              <CardHeader>
                <CardTitle>Competency Assessment</CardTitle>
                <CardDescription>
                  Competency level is automatically determined based on skill steps completion
                </CardDescription>
              </CardHeader>
              <CardContent>
                <FormField
                  control={form.control}
                  name="competencyLevel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Overall Competency Level</FormLabel>
                      <div className="p-3 border rounded-lg bg-muted/50">
                        {field.value ? (
                          <div className="flex items-center gap-2">
                            {field.value === "successful" ? (
                              <>
                                <CheckCircle className="h-5 w-5 text-green-600" />
                                <span className="font-medium text-green-700">Successful</span>
                                <span className="text-sm text-muted-foreground">- All skill steps completed</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="h-5 w-5 text-red-600" />
                                <span className="font-medium text-red-700">Unsuccessful</span>
                                <span className="text-sm text-muted-foreground">- Some skill steps incomplete</span>
                              </>
                            )}
                          </div>
                        ) : (
                          <div className="text-sm text-muted-foreground">
                            Complete the skill steps assessment above to determine competency level
                          </div>
                        )}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          )}

          {/* Notes Section */}
          <Card>
            <CardHeader>
              <CardTitle>Notes & Observations</CardTitle>
              <CardDescription>
                Document any additional observations or notes about the skill demonstration
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="studentNotes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Student Notes</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="Record your observations, challenges, or insights about performing this skill..."
                        className="min-h-[100px]"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="supervisorNotes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        Supervisor Notes (Optional)
                      </div>
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="Supervisor feedback, areas for improvement, or additional observations..."
                        className="min-h-[100px]"
                      />
                    </FormControl>
                    <FormDescription>
                      These notes can be filled in by your supervisor during the assessment
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-between gap-4">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            
            <div className="flex gap-2">
              <Button
                type="button"
                onClick={() => form.handleSubmit((data) => onSubmit(data, "submitted"))()}
                disabled={submitMutation.isPending}
              >
                <Send className="h-4 w-4 mr-2" />
                {reportId ? "Update" : "Submit"} Assessment
              </Button>
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}