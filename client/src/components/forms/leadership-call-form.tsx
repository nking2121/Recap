import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, XCircle, Signature, Calendar, Clock } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

// Form validation schema
const leadershipCallFormSchema = z.object({
  studentId: z.string().min(1, "Student ID is required"),
  shiftId: z.string().min(1, "Shift ID is required"),
  preceptorName: z.string().min(1, "Preceptor name is required"),
  preceptorEmail: z.string().email("Valid email is required"),
  shiftDate: z.string().min(1, "Shift date is required"),
  callType: z.enum(["ALS", "BLS"], { required_error: "Call type is required" }),
  patientTypes: z.array(z.string()).min(1, "At least one patient type must be selected"),
  
  // CoAEMSP Leadership Competency Questions
  sceneManagement: z.boolean({ required_error: "This question must be answered" }),
  patientAssessment: z.boolean({ required_error: "This question must be answered" }),
  medicalCareDirection: z.boolean({ required_error: "This question must be answered" }),
  transportDirection: z.boolean({ required_error: "This question must be answered" }),
  minimalAssistance: z.boolean({ required_error: "This question must be answered" }),
  
  preceptorSignature: z.string().min(1, "Digital signature is required"),
});

type LeadershipCallFormData = z.infer<typeof leadershipCallFormSchema>;

interface LeadershipCallFormProps {
  studentId?: string;
  shiftId?: string;
  onSubmit?: (data: any) => void;
  onCancel?: () => void;
}

export function LeadershipCallForm({ 
  studentId = "current-student-id", 
  shiftId,
  onSubmit,
  onCancel 
}: LeadershipCallFormProps) {
  const [showResult, setShowResult] = useState(false);
  const [isSuccessful, setIsSuccessful] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get URL parameters to extract shift info
  const urlParams = new URLSearchParams(window.location.search);
  const urlShiftId = urlParams.get('shiftId') || shiftId;

  // Fetch shift details to get the actual shift date
  const { data: shiftDetails } = useQuery({
    queryKey: ["/api/shifts", urlShiftId],
    enabled: !!urlShiftId,
  });

  const form = useForm<LeadershipCallFormData>({
    resolver: zodResolver(leadershipCallFormSchema),
    defaultValues: {
      studentId,
      shiftId: urlShiftId || "",
      preceptorName: "",
      preceptorEmail: "",
      shiftDate: new Date().toISOString().split('T')[0],
      callType: undefined,
      patientTypes: [],
      sceneManagement: undefined,
      patientAssessment: undefined,
      medicalCareDirection: undefined,
      transportDirection: undefined,
      minimalAssistance: undefined,
      preceptorSignature: "",
    },
  });

  // Update form when shift details are loaded
  useEffect(() => {
    if (shiftDetails && typeof shiftDetails === 'object') {
      if ('date' in shiftDetails && shiftDetails.date) {
        form.setValue('shiftDate', new Date(shiftDetails.date as string).toISOString().split('T')[0]);
      }
      if ('preceptor' in shiftDetails && shiftDetails.preceptor) {
        form.setValue('preceptorName', shiftDetails.preceptor as string);
      }
      if ('preceptorEmail' in shiftDetails && shiftDetails.preceptorEmail) {
        form.setValue('preceptorEmail', shiftDetails.preceptorEmail as string);
      }
    }
  }, [shiftDetails, form]);

  const createEvaluationMutation = useMutation({
    mutationFn: (data: any) => fetch("/api/leadership-call-evaluations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    }).then(res => res.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leadership-call-evaluations"] });
      toast({
        title: "Success",
        description: "Leadership call evaluation submitted successfully",
      });
      if (onSubmit) onSubmit(form.getValues());
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to submit evaluation",
        variant: "destructive",
      });
    },
  });

  // Patient type options matching PCR form pathology section
  const patientTypeOptions = [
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
  ];

  // Check if all competency questions are answered with "Yes"
  const checkCompetencyResults = (data: LeadershipCallFormData) => {
    const allCompetenciesMet = 
      data.sceneManagement &&
      data.patientAssessment &&
      data.medicalCareDirection &&
      data.transportDirection &&
      data.minimalAssistance;
    
    setIsSuccessful(allCompetenciesMet);
    setShowResult(true);
    
    return allCompetenciesMet;
  };

  const handleFormSubmit = (data: LeadershipCallFormData) => {
    const overallSuccess = checkCompetencyResults(data);
    
    // Convert form data to API format
    const evaluationData = {
      ...data,
      shiftDate: new Date(data.shiftDate),
      overallSuccess,
    };

    createEvaluationMutation.mutate(evaluationData);
  };

  const competencyQuestions = [
    {
      key: "sceneManagement" as const,
      question: "Did the student successfully manage the scene as team leader?"
    },
    {
      key: "patientAssessment" as const,
      question: "Did the student perform appropriate patient assessment(s)?"
    },
    {
      key: "medicalCareDirection" as const,
      question: "Did the student effectively direct medical care as team leader?"
    },
    {
      key: "transportDirection" as const,
      question: "Did the student appropriately direct transport decisions?"
    },
    {
      key: "minimalAssistance" as const,
      question: "Did the student function with minimal to no assistance from preceptor?"
    }
  ];

  // Watch form values to check if all competencies are met
  const watchedValues = form.watch([
    "sceneManagement",
    "patientAssessment", 
    "medicalCareDirection",
    "transportDirection",
    "minimalAssistance"
  ]);

  const allCompetenciesMet = watchedValues.every(value => value === true);
  const hasAnyNoAnswer = watchedValues.some(value => value === false);
  const allQuestionsAnswered = watchedValues.every(value => value !== undefined);

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader className="bg-blue-50 dark:bg-blue-900/20">
          <CardTitle className="flex items-center gap-2 text-blue-800 dark:text-blue-200">
            <CheckCircle className="w-6 h-6" />
            Leadership Call Evaluation Form
          </CardTitle>
          <p className="text-sm text-blue-600 dark:text-blue-300">
            CoAEMSP Leadership Competency Assessment for Paramedic Students
          </p>
        </CardHeader>
        <CardContent className="p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">
              
              {/* Basic Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="preceptorName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Preceptor Name *</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter preceptor name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="preceptorEmail"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Preceptor Email *</FormLabel>
                          <FormControl>
                            <Input {...field} type="email" placeholder="Enter preceptor email" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="shiftDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <Calendar className="w-4 h-4" />
                          Shift Date *
                        </FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            type="date" 
                            readOnly 
                            className="bg-gray-50 dark:bg-gray-800 cursor-not-allowed"
                            title="Date is automatically set from the shift"
                          />
                        </FormControl>
                        <p className="text-xs text-muted-foreground mt-1">
                          Date is automatically set from the shift
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Call Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Call Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="callType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Call Type *</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            value={field.value}
                            className="flex gap-6"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="ALS" id="als" />
                              <Label htmlFor="als" className="font-medium">ALS</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="BLS" id="bls" />
                              <Label htmlFor="bls" className="font-medium">BLS</Label>
                            </div>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="patientTypes"
                    render={() => (
                      <FormItem>
                        <FormLabel>Patient Type (Select all that apply) *</FormLabel>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {patientTypeOptions.map((option) => (
                            <FormField
                              key={option.value}
                              control={form.control}
                              name="patientTypes"
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value?.includes(option.value)}
                                      onCheckedChange={(checked) => {
                                        const currentValue = field.value || [];
                                        if (checked) {
                                          field.onChange([...currentValue, option.value]);
                                        } else {
                                          field.onChange(currentValue.filter((value) => value !== option.value));
                                        }
                                      }}
                                    />
                                  </FormControl>
                                  <FormLabel className="text-sm font-normal cursor-pointer">
                                    {option.label}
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

              {/* CoAEMSP Leadership Competency Questions */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg text-blue-800 dark:text-blue-200">
                    CoAEMSP Leadership Competency Questions
                  </CardTitle>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    All questions must be answered with "Yes" for a successful leadership call evaluation
                  </p>
                  
                  {/* Success/Unsuccessful Indicators */}
                  {allCompetenciesMet && allQuestionsAnswered && (
                    <div className="mt-4 p-3 bg-green-100 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-md">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                        <span className="font-medium text-green-800 dark:text-green-200">
                          Successful
                        </span>
                      </div>
                      <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                        All leadership competencies have been met successfully
                      </p>
                    </div>
                  )}
                  
                  {hasAnyNoAnswer && (
                    <div className="mt-4 p-3 bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-md">
                      <div className="flex items-center gap-2">
                        <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                        <span className="font-medium text-red-800 dark:text-red-200">
                          Unsuccessful
                        </span>
                      </div>
                      <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                        One or more leadership competencies were not met
                      </p>
                    </div>
                  )}
                </CardHeader>
                <CardContent className="space-y-6">
                  {competencyQuestions.map((item, index) => (
                    <FormField
                      key={item.key}
                      control={form.control}
                      name={item.key}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-base font-medium">
                            {index + 1}. {item.question} *
                          </FormLabel>
                          <FormControl>
                            <RadioGroup
                              onValueChange={(value) => field.onChange(value === "yes")}
                              value={field.value === true ? "yes" : field.value === false ? "no" : ""}
                              className="flex gap-8"
                            >
                              <div className="flex items-center space-x-2">
                                <RadioGroupItem value="yes" id={`${item.key}-yes`} />
                                <Label htmlFor={`${item.key}-yes`} className="font-medium text-green-700 dark:text-green-400">
                                  Yes
                                </Label>
                              </div>
                              <div className="flex items-center space-x-2">
                                <RadioGroupItem value="no" id={`${item.key}-no`} />
                                <Label htmlFor={`${item.key}-no`} className="font-medium text-red-700 dark:text-red-400">
                                  No
                                </Label>
                              </div>
                            </RadioGroup>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ))}
                </CardContent>
              </Card>

              {/* Digital Signature */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Signature className="w-5 h-5" />
                    Digital Signature
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <FormField
                    control={form.control}
                    name="preceptorSignature"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Preceptor Digital Signature *</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            placeholder="Type your full name as digital signature"
                            className="font-mono"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Result Display */}
              {showResult && (
                <Alert className={isSuccessful ? "border-green-500 bg-green-50 dark:bg-green-900/20" : "border-red-500 bg-red-50 dark:bg-red-900/20"}>
                  <div className="flex items-center gap-2">
                    {isSuccessful ? (
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-600" />
                    )}
                    <AlertDescription className={`font-medium ${isSuccessful ? "text-green-800 dark:text-green-200" : "text-red-800 dark:text-red-200"}`}>
                      {isSuccessful ? "SUCCESSFUL" : "UNSUCCESSFUL"}
                    </AlertDescription>
                  </div>
                  <AlertDescription className="mt-2 text-sm">
                    {isSuccessful 
                      ? "All CoAEMSP leadership competencies have been successfully demonstrated."
                      : "One or more leadership competencies were not met. Additional training and practice required."
                    }
                  </AlertDescription>
                </Alert>
              )}

              {/* Action Buttons */}
              <div className="flex gap-4 pt-4">
                <Button 
                  type="submit" 
                  disabled={createEvaluationMutation.isPending}
                  className="flex items-center gap-2"
                >
                  <Clock className="w-4 h-4" />
                  {createEvaluationMutation.isPending ? "Submitting..." : "Submit Evaluation"}
                </Button>
                
                {onCancel && (
                  <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}