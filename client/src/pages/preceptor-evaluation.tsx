import { useState, type ReactNode } from "react";
import { useRoute } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle, Clock, HeartHandshake, Loader2, MessageSquare, PenLine, Phone, Send, Stethoscope, User, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ColorPage, PageSection } from "@/components/layout/color-page";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { formatShiftDate } from "@/lib/shift-dates";
import { SUBMIT_ON_DARK } from "@/components/layout/navy-theme";
import {
  CLINICAL_AREAS,
  CLINICAL_RATINGS,
  CONDUCT_AREAS,
  PUNCTUALITY_STATEMENT,
  preceptorEvaluationFormSchema,
  type EvaluationRequest,
  type PreceptorEvaluationFormData,
  type SubmittedVia,
} from "@shared/preceptorEvaluation";

const LEVEL_NAMES: Record<string, string> = { emr: "EMR", emt: "EMT", aemt: "AEMT", paramedic: "Paramedic" };

const TRUE_FALSE = [
  { value: true, label: "True" },
  { value: false, label: "False" },
];

/**
 * Opened by a preceptor from a QR code or emailed link, usually on their own phone and always without a login.
 * `?device=student` marks the backup where the student hands over their own device.
 */
export default function PreceptorEvaluation() {
  const [, params] = useRoute("/evaluate/:token");
  const token = params?.token ?? "";
  const onStudentDevice = new URLSearchParams(window.location.search).get("device") === "student";
  const [submitted, setSubmitted] = useState(false);

  const { data: request, error, isLoading } = useQuery<EvaluationRequest>({
    queryKey: ["/api/evaluation-links", token],
    retry: false,
  });

  if (isLoading) {
    return <Message><Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" /></Message>;
  }
  if (!request) {
    const invalid = error?.message.startsWith("404");
    return (
      <Message title={invalid ? "This evaluation link isn't valid" : "The evaluation could not be loaded"}>
        {invalid
          ? "Please ask the student to show the code again, or contact the program."
          : "Please check your connection and reload the page."}
      </Message>
    );
  }
  if (submitted || request.submitted) {
    return (
      <Message
        icon={<CheckCircle className="h-14 w-14 text-green-600 mx-auto" />}
        title={submitted ? "Thank you. Your evaluation was submitted." : "This evaluation has already been submitted"}
      >
        <p>{request.studentName} • {formatShiftDate(request.shiftDate)}</p>
        {onStudentDevice ? (
          <>
            <p>Please hand the device back to the student.</p>
            <Button variant="outline" onClick={() => { window.location.href = "/student-my-shifts"; }}>Back to My Shifts</Button>
          </>
        ) : (
          <p>You can close this page.</p>
        )}
      </Message>
    );
  }
  return (
    <EvaluationForm
      token={token}
      request={request}
      submittedVia={onStudentDevice ? "student_device" : "link"}
      onSubmitted={() => { setSubmitted(true); window.scrollTo(0, 0); }}
    />
  );
}

function Message({ icon, title, children }: { icon?: ReactNode; title?: string; children: ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-800 p-6">
      <div className="max-w-md rounded-xl bg-card p-8 text-center shadow-lg space-y-4">
        {icon}
        {title && <h1 className="text-xl font-semibold">{title}</h1>}
        <div className="text-muted-foreground space-y-4">{children}</div>
      </div>
    </div>
  );
}

function EvaluationForm({ token, request, submittedVia, onSubmitted }: {
  token: string;
  request: EvaluationRequest;
  submittedVia: SubmittedVia;
  onSubmitted: () => void;
}) {
  // Ratings start unanswered so every one of them is the preceptor's own choice
  const form = useForm<PreceptorEvaluationFormData>({
    resolver: zodResolver(preceptorEvaluationFormSchema),
    defaultValues: {
      preceptorName: request.preceptorName ?? "",
      preceptorTitle: "",
      preceptorEmail: request.preceptorEmail ?? "",
      strengths: "",
      areasForImprovement: "",
      additionalComments: "",
      contactCoordinator: false,
      coordinatorPhoneNumber: "",
      preceptorSignature: "",
    },
  });

  const submit = useMutation({
    mutationFn: (data: PreceptorEvaluationFormData) =>
      apiRequest("POST", `/api/evaluation-links/${token}`, { ...data, submittedVia }),
    onSuccess: onSubmitted,
  });

  const needsAttention = form.formState.isSubmitted && Object.keys(form.formState.errors).length > 0;

  const choiceField = (
    name: keyof PreceptorEvaluationFormData,
    label: string,
    options: readonly { value: number | boolean; label: string }[],
    description?: string,
  ) => (
    <FormField
      key={name}
      control={form.control}
      name={name}
      render={({ field, fieldState }) => (
        <fieldset className="space-y-2">
          <legend className="font-medium">{label}</legend>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
          <div className={`grid gap-2 ${options.length === 3 ? "sm:grid-cols-3" : "grid-cols-2"}`}>
            {options.map((option, i) => (
              <label
                key={option.label}
                className="relative flex items-center justify-center min-h-12 px-3 rounded-md border bg-background text-sm font-medium cursor-pointer has-[:checked]:bg-navy-800 has-[:checked]:border-navy-800 has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2"
              >
                <input
                  type="radio"
                  className="sr-only"
                  name={name}
                  ref={i === 0 ? field.ref : undefined}
                  checked={field.value === option.value}
                  onChange={() => field.onChange(option.value)}
                />
                {option.label}
              </label>
            ))}
          </div>
          {fieldState.error && <p className="text-sm font-medium text-destructive">{fieldState.error.message}</p>}
        </fieldset>
      )}
    />
  );

  const commentField = (name: "strengths" | "areasForImprovement" | "additionalComments", label: string, placeholder: string) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl><Textarea {...field} placeholder={placeholder} className="min-h-[90px] text-base" /></FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <ColorPage title="Preceptor Evaluation" description="RECAP">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(data => submit.mutate(data))} className="space-y-6" noValidate>
          <PageSection icon={User} color="blue" title="You are evaluating" className="text-sm space-y-1">
              <p className="text-xl font-semibold">{request.studentName}</p>
              {request.level && <p>{LEVEL_NAMES[request.level] ?? request.level} student</p>}
              <p>{request.shiftTitle}</p>
              {request.site !== request.shiftTitle && <p>{request.site}</p>}
              <p>{formatShiftDate(request.shiftDate)}</p>
          </PageSection>

          <PageSection icon={UserCheck} color="blue" title="Your Information" className="space-y-4">
              <FormField control={form.control} name="preceptorName" render={({ field }) => (
                <FormItem>
                  <FormLabel>Preceptor Name *</FormLabel>
                  <FormControl><Input {...field} autoComplete="name" className="text-base" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="preceptorTitle" render={({ field }) => (
                <FormItem>
                  <FormLabel>Title/Position</FormLabel>
                  <FormControl><Input {...field} placeholder="e.g., RN, MD, Paramedic" className="text-base" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="preceptorEmail" render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Address</FormLabel>
                  <FormControl><Input {...field} type="email" autoComplete="email" className="text-base" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
          </PageSection>

          <PageSection icon={Clock} color="orange" title="Punctuality & Shift Commitment" required>
            {choiceField("punctualityComplete", PUNCTUALITY_STATEMENT, TRUE_FALSE)}
          </PageSection>

          <PageSection icon={Stethoscope} color="purple" title="Clinical Performance" required hint="Rate the student in each area" className="space-y-6">
              {CLINICAL_AREAS.map(area => choiceField(area.name, area.label, CLINICAL_RATINGS, area.description))}
          </PageSection>

          <PageSection icon={HeartHandshake} color="orange" title="Professional Conduct" required hint="Is each statement true or false?" className="space-y-6">
              {CONDUCT_AREAS.map(area => choiceField(area.name, area.label, TRUE_FALSE, area.description))}
          </PageSection>

          <PageSection icon={MessageSquare} color="blue" title="Comments" hint="Optional" className="space-y-4">
              {commentField("strengths", "Student Strengths", "Key strengths you saw during this shift")}
              {commentField("areasForImprovement", "Areas for Improvement", "Where the student can improve, and how")}
              {commentField("additionalComments", "Additional Comments", "Anything else about the student's performance")}
          </PageSection>

          <PageSection icon={Phone} color="purple" title="Clinical Coordinator Contact" className="space-y-4">
              <FormField control={form.control} name="contactCoordinator" render={({ field }) => (
                <FormItem className="flex items-start gap-3 space-y-0">
                  <FormControl><Checkbox checked={field.value} onCheckedChange={checked => field.onChange(checked === true)} /></FormControl>
                  <div className="space-y-1">
                    <FormLabel>I would like the Clinical Coordinator to contact me</FormLabel>
                    <FormDescription>The student will not see this request.</FormDescription>
                  </div>
                </FormItem>
              )} />
              {form.watch("contactCoordinator") && (
                <FormField control={form.control} name="coordinatorPhoneNumber" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number *</FormLabel>
                    <FormControl><Input {...field} type="tel" autoComplete="tel" className="text-base" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              )}
          </PageSection>

          <PageSection icon={PenLine} color="blue" title="Signature" required>
              <FormField control={form.control} name="preceptorSignature" render={({ field }) => (
                <FormItem>
                  <FormLabel>Type your full name</FormLabel>
                  <FormControl><Input {...field} className="text-base" /></FormControl>
                  <FormDescription>By typing your name, you certify that this evaluation is accurate and complete.</FormDescription>
                  <FormMessage />
                </FormItem>
              )} />
          </PageSection>

          <div className="space-y-3 pb-8">
            {needsAttention && (
              <p role="alert" className="text-sm font-medium text-red-300">Some answers still need your attention. They are marked in red above.</p>
            )}
            {submit.error && <p role="alert" className="text-sm font-medium text-red-300">{errorMessage(submit.error)}</p>}
            <Button type="submit" size="lg" className={`w-full ${SUBMIT_ON_DARK}`} disabled={submit.isPending}>
              <Send className="h-4 w-4 mr-2" />
              {submit.isPending ? "Submitting..." : "Submit Evaluation"}
            </Button>
          </div>
        </form>
      </Form>
    </ColorPage>
  );
}
