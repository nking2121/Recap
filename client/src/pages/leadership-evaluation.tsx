import { useState, type ReactNode } from "react";
import { useRoute } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Ambulance, CheckCircle, Crown, Loader2, MessageSquare, PenLine, Send, User, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ColorPage, PageSection } from "@/components/layout/color-page";
import { SUBMIT_ON_DARK } from "@/components/layout/navy-theme";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { formatShiftDate } from "@/lib/shift-dates";
import { cn } from "@/lib/utils";
import { PATHOLOGY_OPTIONS } from "@shared/pathologies";
import type { SubmittedVia } from "@shared/preceptorEvaluation";
import {
  LEADERSHIP_QUESTIONS,
  leadershipEvaluationFormSchema,
  passedLeadership,
  type LeadershipEvaluationFormData,
  type LeadershipRequest,
} from "@shared/leadershipEvaluation";

const LEVEL_NAMES: Record<string, string> = { emr: "EMR", emt: "EMT", aemt: "AEMT", paramedic: "Paramedic" };

const CHOICE = "relative flex min-h-12 cursor-pointer items-center justify-center rounded-md border bg-background px-3 text-sm font-medium has-[:checked]:border-navy-800 has-[:checked]:bg-navy-800 has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2";

/**
 * The Leadership (ACLS) Call Evaluation, one per call the student led on a Capstone shift.
 * Opened by the preceptor from the student's QR code, or on the student's own phone (`?device=student`).
 */
export default function LeadershipEvaluation() {
  const [, params] = useRoute("/leadership-eval/:token");
  const token = params?.token ?? "";
  const onStudentDevice = new URLSearchParams(window.location.search).get("device") === "student";
  const [result, setResult] = useState<{ passed: boolean } | null>(null);

  const { data: request, error, isLoading } = useQuery<LeadershipRequest>({
    queryKey: ["/api/leadership-links", token],
    retry: false,
  });

  if (isLoading) return <Message><Loader2 className="mx-auto h-8 w-8 animate-spin text-muted-foreground" /></Message>;
  if (!request) {
    const invalid = error?.message.startsWith("404");
    return (
      <Message title={invalid ? "This evaluation link isn't valid" : "The evaluation could not be loaded"}>
        {invalid ? "Please ask the student to show the code again, or contact the program." : "Please check your connection and reload the page."}
      </Message>
    );
  }
  if (result || request.submitted) {
    return (
      <Message
        icon={<CheckCircle className="mx-auto h-14 w-14 text-green-600" />}
        title={result ? "Thank you. The leadership call evaluation was submitted." : "This evaluation has already been submitted"}
      >
        <p>{request.studentName} • {formatShiftDate(request.shiftDate)}</p>
        {result && <p className="font-medium text-slate-900">{result.passed ? "Team lead: Passed" : "Team lead: Not passed"}</p>}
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
    <LeadershipForm
      token={token}
      request={request}
      submittedVia={onStudentDevice ? "student_device" : "link"}
      onSubmitted={passed => { setResult({ passed }); window.scrollTo(0, 0); }}
    />
  );
}

function Message({ icon, title, children }: { icon?: ReactNode; title?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-800 p-6">
      <div className="max-w-md space-y-4 rounded-xl bg-card p-8 text-center shadow-lg">
        {icon}
        {title && <h1 className="text-xl font-semibold">{title}</h1>}
        <div className="space-y-4 text-muted-foreground">{children}</div>
      </div>
    </div>
  );
}

function LeadershipForm({ token, request, submittedVia, onSubmitted }: {
  token: string;
  request: LeadershipRequest;
  submittedVia: SubmittedVia;
  onSubmitted: (passed: boolean) => void;
}) {
  // Nothing is answered ahead of time, so every answer is the preceptor's own
  const form = useForm<LeadershipEvaluationFormData>({
    resolver: zodResolver(leadershipEvaluationFormSchema),
    defaultValues: {
      preceptorName: request.preceptorName ?? "",
      preceptorEmail: request.preceptorEmail ?? "",
      patientTypes: [],
      comments: "",
      preceptorSignature: "",
    },
  });

  const submit = useMutation({
    mutationFn: (data: LeadershipEvaluationFormData) => apiRequest("POST", `/api/leadership-links/${token}`, { ...data, submittedVia }),
    onSuccess: (_response, data) => onSubmitted(passedLeadership(data)),
  });

  const needsAttention = form.formState.isSubmitted && Object.keys(form.formState.errors).length > 0;

  const choices = <T extends string | boolean>(name: keyof LeadershipEvaluationFormData, label: string, options: { value: T; label: string }[]) => (
    <FormField
      key={name}
      control={form.control}
      name={name}
      render={({ field, fieldState }) => (
        <fieldset className="space-y-2">
          <legend className="font-medium">{label}</legend>
          <div className="grid grid-cols-2 gap-2">
            {options.map((option, index) => (
              <label key={option.label} className={CHOICE}>
                <input
                  type="radio"
                  className="sr-only"
                  name={name}
                  ref={index === 0 ? field.ref : undefined}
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

  return (
    <ColorPage title="Leadership Call Evaluation" description="RECAP • ACLS team leader evaluation for one call">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(data => submit.mutate(data))} className="space-y-6" noValidate>
          <PageSection icon={User} color="blue" title="You are evaluating" className="space-y-1 text-sm">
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
            <FormField control={form.control} name="preceptorEmail" render={({ field }) => (
              <FormItem>
                <FormLabel>Email Address</FormLabel>
                <FormControl><Input {...field} type="email" autoComplete="email" className="text-base" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </PageSection>

          <PageSection icon={Ambulance} color="blue" title="The Call" required className="space-y-6">
            {choices("callType", "Call Type", [{ value: "ALS", label: "ALS" }, { value: "BLS", label: "BLS" }])}
            <FormField control={form.control} name="patientTypes" render={({ field, fieldState }) => (
              <fieldset className="space-y-2">
                <legend className="font-medium">Patient Type <span className="font-normal text-muted-foreground">(choose all that apply)</span></legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {PATHOLOGY_OPTIONS.map(option => {
                    const checked = field.value.includes(option.value);
                    return (
                      <label key={option.value} className={cn(CHOICE, "justify-start")}>
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={checked}
                          onChange={() => field.onChange(checked ? field.value.filter(value => value !== option.value) : [...field.value, option.value])}
                        />
                        {option.label}
                      </label>
                    );
                  })}
                </div>
                {fieldState.error && <p className="text-sm font-medium text-destructive">{fieldState.error.message}</p>}
              </fieldset>
            )} />
          </PageSection>

          <PageSection icon={Crown} color="blue" title="Team Leader Performance" required hint="The call counts as a successful team lead only when every answer is Yes" className="space-y-6">
            <div className="space-y-6 pt-2">
              {LEADERSHIP_QUESTIONS.map(question => choices(question.name, question.label, [{ value: true, label: "Yes" }, { value: false, label: "No" }]))}
            </div>
          </PageSection>

          <PageSection icon={MessageSquare} color="blue" title="Comments" hint="Optional">
            <FormField control={form.control} name="comments" render={({ field }) => (
              <FormItem className="pt-2">
                <FormControl><Textarea {...field} placeholder="What the student did well, and what to work on" className="min-h-[90px] text-base" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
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
              <Send className="mr-2 h-4 w-4" />
              {submit.isPending ? "Submitting..." : "Submit Evaluation"}
            </Button>
          </div>
        </form>
      </Form>
    </ColorPage>
  );
}
