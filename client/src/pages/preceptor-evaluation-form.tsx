import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { 
  User, 
  Star, 
  ArrowLeft,
  Save,
  Send,
  QrCode,
  Share,
  ClipboardCheck
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

const preceptorEvaluationSchema = z.object({
  preceptorName: z.string().min(1, "Preceptor name is required"),
  preceptorTitle: z.string().optional(),
  preceptorEmail: z.string().email().optional().or(z.literal("")),
  evaluationDate: z.string().min(1, "Evaluation date is required"),
  
  // Punctuality (True/False) - REQUIRED
  punctualityComplete: z.boolean().refine(val => val !== undefined, "Punctuality assessment is required"),
  
  // Clinical Performance Areas (1-3 scale: 1=not attempted, 3=competent) - ALL REQUIRED
  patientInterview: z.coerce.number().min(1).max(3, "Patient interview rating is required"),
  patientAssessment: z.coerce.number().min(1).max(3, "Patient assessment rating is required"),
  clinicalSkills: z.coerce.number().min(1).max(3, "Clinical skills rating is required"),
  fieldImpression: z.coerce.number().min(1).max(3, "Field impression rating is required"),
  
  // Professional Conduct Areas (True/False) - ALL REQUIRED
  cooperation: z.boolean().refine(val => val !== undefined, "Cooperation assessment is required"),
  communication: z.boolean().refine(val => val !== undefined, "Communication assessment is required"),
  preparedness: z.boolean().refine(val => val !== undefined, "Preparedness assessment is required"),
  initiative: z.boolean().refine(val => val !== undefined, "Initiative assessment is required"),
  timeManagement: z.boolean().refine(val => val !== undefined, "Time management assessment is required"),
  appearance: z.boolean().refine(val => val !== undefined, "Appearance assessment is required"),
  
  // Optional fields
  strengths: z.string().optional(),
  areasForImprovement: z.string().optional(),
  additionalComments: z.string().optional(),

  // Clinical Coordinator Contact
  contactCoordinator: z.boolean(),
  coordinatorPhoneNumber: z.string().optional(),

  // Digital Signature - REQUIRED
  preceptorSignature: z.string().min(1, "Digital signature is required"),
  status: z.enum(["pending", "completed"]).default("pending")
});

type PreceptorEvaluationFormData = z.infer<typeof preceptorEvaluationSchema>;

interface PreceptorEvaluationFormProps {
  shiftId?: string;       // override URL param (scheduled shift ID)
  onSuccess?: () => void; // override navigation on submit
  onCancel?: () => void;  // override navigation on cancel
}

export default function PreceptorEvaluationForm({ shiftId: propShiftId, onSuccess: propOnSuccess, onCancel: propOnCancel }: PreceptorEvaluationFormProps = {}) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [showQRCode, setShowQRCode] = useState(false);

  // Get URL parameters (fallback when not provided as props)
  const urlParams = new URLSearchParams(window.location.search);
  const scheduledShiftId = propShiftId || urlParams.get('shiftId');
  const evaluationId = urlParams.get('evaluationId');

  const studentId = user?.id;

  // Fetch scheduled shift to get the actual shift ID
  const { data: scheduledShift, error: scheduledShiftError, isLoading: isLoadingScheduledShift } = useQuery({
    queryKey: ["/api/scheduled-shifts", scheduledShiftId],
    queryFn: () => fetch(`/api/scheduled-shifts/${scheduledShiftId}`).then(res => res.json()),
    enabled: !!scheduledShiftId
  });

  // Fetch shift details using the shift_id from the scheduled shift
  const { data: shift, error: shiftError } = useQuery<{ id: string; title: string; location: string; date: string }>({
    queryKey: ["/api/shifts", scheduledShift?.shiftId],
    queryFn: () => fetch(`/api/shifts/${scheduledShift?.shiftId}`).then(res => res.json()),
    enabled: !!scheduledShift?.shiftId
  });

  // Debug logging
  console.log('Preceptor Evaluation Form Debug:', {
    scheduledShiftId,
    scheduledShift,
    scheduledShiftError,
    shift,
    shiftError,
    user: user?.id
  });



  // Fetch existing evaluation if editing
  const { data: existingEvaluation, isLoading: isLoadingEvaluation } = useQuery({
    queryKey: ["/api/preceptor-evaluations", evaluationId],
    enabled: !!evaluationId
  });

  const form = useForm<PreceptorEvaluationFormData>({
    resolver: zodResolver(preceptorEvaluationSchema),
    defaultValues: {
      preceptorName: "",
      preceptorTitle: "",
      preceptorEmail: "",
      evaluationDate: new Date().toISOString().split('T')[0],
      
      // Punctuality
      punctualityComplete: true,
      
      // Clinical Performance Areas
      patientInterview: 3,
      patientAssessment: 3,
      clinicalSkills: 3,
      fieldImpression: 3,
      
      // Professional Conduct Areas
      cooperation: true,
      communication: true,
      preparedness: true,
      initiative: true,
      timeManagement: true,
      appearance: true,
      

      strengths: "",
      areasForImprovement: "",
      additionalComments: "",

      // Clinical Coordinator Contact
      contactCoordinator: false,
      coordinatorPhoneNumber: "",

      preceptorSignature: "",
      status: "pending"
    }
  });

  // Create/update mutation
  const submitMutation = useMutation({
    mutationFn: async (data: PreceptorEvaluationFormData) => {
      const payload = {
        ...data,
        studentId,
        shiftId: shift?.id || scheduledShift?.shiftId, // Use the actual shift ID, fallback to scheduled shift ID
        evaluationDate: new Date(data.evaluationDate + 'T00:00:00.000Z').toISOString() // Ensure proper ISO format
      };

      console.log('Mutation payload:', payload);

      if (evaluationId) {
        return apiRequest("PUT", `/api/preceptor-evaluations/${evaluationId}`, payload);
      } else {
        return apiRequest("POST", "/api/preceptor-evaluations", payload);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/preceptor-evaluations"] });
      if (studentId) {
        queryClient.invalidateQueries({ queryKey: ["/api/students/preceptor-evaluations", studentId] });
        queryClient.refetchQueries({ queryKey: ["/api/students/preceptor-evaluations", studentId] });
      }
      toast({
        title: "Success",
        description: "Preceptor evaluation saved successfully",
      });
      if (propOnSuccess) {
        propOnSuccess();
      } else if (scheduledShiftId) {
        setLocation(`/student-my-shifts?shiftId=${scheduledShiftId}&openModal=true`);
      } else {
        setLocation("/student-my-shifts");
      }
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to save preceptor evaluation",
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: PreceptorEvaluationFormData, status: "pending" | "completed") => {
    if (!studentId) {
      toast({
        title: "Authentication Error",
        description: "Please log in to submit an evaluation",
        variant: "destructive"
      });
      return;
    }

    if (!scheduledShiftId) {
      toast({
        title: "Missing Shift Information",
        description: "No shift ID provided. Please return to your shifts and try again.",
        variant: "destructive"
      });
      return;
    }

    if (!scheduledShift?.shiftId) {
      toast({
        title: "Shift Information Error",
        description: "Unable to retrieve shift details. Please try again.",
        variant: "destructive"
      });
      return;
    }
    
    console.log('Submitting evaluation with:', { 
      studentId, 
      scheduledShiftShiftId: scheduledShift?.shiftId, 
      actualShiftId: shift?.id,
      finalShiftId: shift?.id || scheduledShift?.shiftId,
      data 
    });
    const formData = { ...data, status };
    submitMutation.mutate(formData);
  };

  const onCancel = () => {
    if (propOnCancel) {
      propOnCancel();
    } else if (scheduledShiftId) {
      setLocation(`/student-my-shifts?shiftId=${scheduledShiftId}`);
    } else {
      setLocation("/student-my-shifts");
    }
  };

  const generateShareableLink = () => {
    const baseUrl = window.location.origin;
    const evaluationLink = `${baseUrl}/preceptor-evaluation-form?shiftId=${scheduledShiftId}&studentId=${studentId}`;
    navigator.clipboard.writeText(evaluationLink);
    toast({
      title: "Link Copied",
      description: "Evaluation link has been copied to clipboard",
    });
  };

  const ClinicalRatingField = ({ name, label, description }: { name: keyof PreceptorEvaluationFormData, label: string, description?: string }) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-base">{label}</FormLabel>
          {description && <FormDescription>{description}</FormDescription>}
          <FormControl>
            <RadioGroup
              onValueChange={field.onChange}
              defaultValue={field.value?.toString()}
              className="flex items-center gap-8"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="1" id={`${name}-1`} />
                <Label htmlFor={`${name}-1`} className="text-red-600 font-medium">
                  1 - Not Attempted
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="2" id={`${name}-2`} />
                <Label htmlFor={`${name}-2`} className="text-yellow-600 font-medium">
                  2 - Needs Improvement
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="3" id={`${name}-3`} />
                <Label htmlFor={`${name}-3`} className="text-green-600 font-medium">
                  3 - Competent
                </Label>
              </div>
            </RadioGroup>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  const RatingField = ({ name, label, description }: { name: keyof PreceptorEvaluationFormData, label: string, description?: string }) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-base">{label}</FormLabel>
          {description && <FormDescription>{description}</FormDescription>}
          <FormControl>
            <RadioGroup
              onValueChange={field.onChange}
              defaultValue={field.value?.toString()}
              className="flex items-center gap-6"
            >
              {[1, 2, 3, 4, 5].map((rating) => (
                <div key={rating} className="flex items-center space-x-2">
                  <RadioGroupItem value={rating.toString()} id={`${name}-${rating}`} />
                  <Label htmlFor={`${name}-${rating}`} className="flex items-center gap-1">
                    <Star className="h-4 w-4" fill={rating <= (Number(field.value) || 0) ? "currentColor" : "none"} />
                    {rating}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  const TrueFalseField = ({ name, label, description }: { name: keyof PreceptorEvaluationFormData, label: string, description?: string }) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-base">{label}</FormLabel>
          {description && <FormDescription>{description}</FormDescription>}
          <FormControl>
            <RadioGroup
              onValueChange={(value) => field.onChange(value === "true")}
              defaultValue={field.value?.toString()}
              className="flex items-center gap-8"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="true" id={`${name}-true`} />
                <Label htmlFor={`${name}-true`} className="text-green-600 font-medium">
                  True
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="false" id={`${name}-false`} />
                <Label htmlFor={`${name}-false`} className="text-red-600 font-medium">
                  False
                </Label>
              </div>
            </RadioGroup>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  if (isLoadingEvaluation) {
    return <div>Loading...</div>;
  }

  if (!studentId) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600">Authentication Required</h1>
          <p className="text-muted-foreground mt-2">
            Please log in to access the preceptor evaluation form.
          </p>
        </div>
      </div>
    );
  }

  if (!scheduledShiftId) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600">Missing Shift Information</h1>
          <p className="text-muted-foreground mt-2">
            No shift ID provided. Please return to your shifts and try again.
          </p>
          <Button onClick={() => setLocation("/student-my-shifts")} className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to My Shifts
          </Button>
        </div>
      </div>
    );
  }

  if (scheduledShiftId && isLoadingScheduledShift) {
    return <div className="p-8 text-center text-muted-foreground">Loading shift details...</div>;
  }

  if (scheduledShiftId && !scheduledShift) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600">Scheduled Shift Not Found</h1>
          <p className="text-muted-foreground mt-2">
            The specified scheduled shift could not be found. It may have been deleted or you may not have access to it.
          </p>
          <Button onClick={() => onCancel()} className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to My Shifts
          </Button>
        </div>
      </div>
    );
  }



  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <ClipboardCheck className="h-8 w-8" />
            Preceptor Evaluation Form
          </h1>
          <p className="text-muted-foreground">
            Clinical performance evaluation to be completed by the supervising preceptor
          </p>
          {shift && (
            <div className="mt-2 text-sm text-muted-foreground">
              Shift: {shift.title} • {shift.location}
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={generateShareableLink}>
            <Share className="h-4 w-4 mr-2" />
            Share with Preceptor
          </Button>
          <Button variant="outline" onClick={onCancel}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Shift
          </Button>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit((data) => onSubmit(data, "completed"))} className="space-y-6">
          {/* Required Fields Notice */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
              <div>
                <h4 className="font-medium text-blue-900 mb-1">Required Fields</h4>
                <p className="text-sm text-blue-800">
                  Fields marked with an asterisk (*) are required and must be completed before submitting the evaluation. 
                  This includes: Preceptor Name, Evaluation Date, Punctuality Assessment, all Clinical Performance ratings, 
                  all Professional Conduct assessments, and Digital Signature.
                </p>
              </div>
            </div>
          </div>
          
          {/* Student Information */}
          <Card>
            <CardHeader>
              <CardTitle>Student Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">Student Name</Label>
                  <div className="p-2 bg-muted rounded">{user?.name || user?.firstName + " " + user?.lastName || "Unknown"}</div>
                </div>
                <div>
                  <Label className="text-sm font-medium">Certification Program</Label>
                  <div className="p-2 bg-muted rounded">{user?.studentLevel || "Paramedic"}</div>
                </div>
                <div>
                  <Label className="text-sm font-medium">Clinical Site</Label>
                  <div className="p-2 bg-muted rounded">{shift?.location || "Metro General Hospital"}</div>
                </div>
                <div>
                  <Label className="text-sm font-medium">Shift Date</Label>
                  <div className="p-2 bg-muted rounded">
                    {shift?.date ? (() => {
                      // Parse date string to local time to avoid timezone issues
                      if (typeof shift.date === 'string' && shift.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
                        const [year, month, day] = shift.date.split('-').map(Number);
                        const localDate = new Date(year, month - 1, day); // month is 0-indexed
                        return localDate.toLocaleDateString();
                      } else {
                        return new Date(shift.date).toLocaleDateString();
                      }
                    })() : "December 10, 2024"}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Preceptor Information */}
          <Card>
            <CardHeader>
              <CardTitle>Preceptor Information</CardTitle>
              <CardDescription>
                Information about the supervising preceptor completing this evaluation
              </CardDescription>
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
                  name="preceptorTitle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title/Position</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g., RN, MD, Paramedic" />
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
                      <FormLabel>Email Address</FormLabel>
                      <FormControl>
                        <Input {...field} type="email" placeholder="preceptor@hospital.org" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="evaluationDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Evaluation Date *</FormLabel>
                      <FormControl>
                        <Input {...field} type="date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Punctuality */}
          <Card>
            <CardHeader>
              <CardTitle>Punctuality & Shift Commitment *</CardTitle>
              <CardDescription>
                Please indicate if the following statement is true or false
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TrueFalseField
                name="punctualityComplete"
                label="Student arrived on time for shift and stayed for entire shift"
              />
            </CardContent>
          </Card>

          {/* Clinical Performance */}
          <Card>
            <CardHeader>
              <CardTitle>Clinical Performance *</CardTitle>
              <CardDescription>
                Rate the student's clinical performance in each area using a 1-3 scale (1 = Not Attempted, 2 = Needs Improvement, 3 = Competent). All fields are required.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              
              <ClinicalRatingField
                name="patientInterview"
                label="Patient Interview & History Gathering"
                description="Student asked patient appropriate and necessary questions in order to provide patient care (SAMPLE, OPQRST)"
              />
              
              <ClinicalRatingField
                name="patientAssessment"
                label="Patient Assessment"
                description="Student performed appropriate patient assessments based on patient complaint"
              />
              
              <ClinicalRatingField
                name="clinicalSkills"
                label="Clinical Skills Performance"
                description="How well did student perform clinical skills? i.e. IV placement, medication administration, airway management"
              />
              
              <ClinicalRatingField
                name="fieldImpression"
                label="Field Impression & Treatment Planning"
                description="Student was able to form and voice a field impression and treatment plan"
              />
            </CardContent>
          </Card>

          {/* Professional Conduct */}
          <Card>
            <CardHeader>
              <CardTitle>Professional Conduct *</CardTitle>
              <CardDescription>
                Please indicate if the following statements about the student's professional conduct are true or false. All fields are required.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <TrueFalseField
                name="cooperation"
                label="Cooperation"
                description="Student showed eagerness to cooperate as a team member. Student was able to develop and maintain rapport with team members"
              />
              
              <TrueFalseField
                name="communication"
                label="Communication"
                description="Student was able to clearly communicate in various situations with patients, bystanders, crew, etc."
              />
              
              <TrueFalseField
                name="preparedness"
                label="Preparedness"
                description="Student arrived prepared for clinical with the following: student badge, stethoscope, watch, pen, clinical forms, study material (for downtime)"
              />
              
              <TrueFalseField
                name="initiative"
                label="Initiative"
                description="Student showed enthusiasm for learning and improvement; took advantage of learning opportunities; helped clean and restock supplies without being prompted"
              />
              
              <TrueFalseField
                name="timeManagement"
                label="Time Management"
                description="Student arrived on time for shift and participated in truck check off (if applies); showed punctuality when completing tasks; used 'downtime' to its highest potential; completed entire shift and did not leave early"
              />
              
              <TrueFalseField
                name="appearance"
                label="Appearance"
                description="Student arrived in appropriate uniform, neat/pressed, clean and well maintained. Student presented with good personal hygiene and grooming"
              />
            </CardContent>
          </Card>



          {/* Comments */}
          <Card>
            <CardHeader>
              <CardTitle>Comments</CardTitle>
              <CardDescription>
                Provide detailed feedback to help the student improve and grow
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="strengths"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Student Strengths</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="Describe the student's key strengths and positive attributes observed during this shift..."
                        className="min-h-[100px]"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="areasForImprovement"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Areas for Improvement</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="Identify specific areas where the student can improve and suggestions for development..."
                        className="min-h-[100px]"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="additionalComments"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Additional Comments</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="Any additional observations or feedback about the student's performance..."
                        className="min-h-[100px]"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Clinical Coordinator Contact */}
          <Card>
            <CardHeader>
              <CardTitle>Clinical Coordinator Contact</CardTitle>
              <CardDescription>
                Optional: Request contact from the Clinical Coordinator regarding this evaluation
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="contactCoordinator"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>
                        Check this box if you wish to be contacted by Clinical Coordinator
                      </FormLabel>
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="coordinatorPhoneNumber"
                render={({ field }) => (
                  <FormItem className={!form.watch("contactCoordinator") ? "hidden" : ""}>
                    <FormLabel>Phone Number for Contact</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        placeholder="(555) 123-4567" 
                        type="tel"
                      />
                    </FormControl>
                    <FormDescription>
                      Please provide a phone number where the Clinical Coordinator can reach you
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Signature */}
          <Card>
            <CardHeader>
              <CardTitle>Digital Signature *</CardTitle>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="preceptorSignature"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Electronic Signature *</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Type your full name to serve as electronic signature" />
                    </FormControl>
                    <FormDescription>
                      By typing your name above, you certify that this evaluation is accurate and complete. This field is required.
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
                variant="outline"
                onClick={() => onSubmit(form.getValues(), "pending")}
                disabled={submitMutation.isPending}
              >
                <Save className="h-4 w-4 mr-2" />
                Save Draft
              </Button>
              
              <Button
                type="submit"
                disabled={submitMutation.isPending}
              >
                <Send className="h-4 w-4 mr-2" />
                Submit Evaluation
              </Button>
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}