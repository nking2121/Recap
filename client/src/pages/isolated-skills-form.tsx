import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ColorPage, PageSection } from "@/components/layout/color-page";
import { Button } from "@/components/ui/button";
import { OutcomeChoice } from "@/components/forms/outcome-choice";
import { SkillPicker } from "@/components/forms/skill-picker";
import { describeDetails } from "@/components/forms/interventions-card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { CheckCircle, ClipboardList, Send, ArrowLeft, XCircle } from "lucide-react";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { findShiftSkill } from "@shared/shiftSkills";
import { SUBMIT_ON_DARK } from "@/components/layout/navy-theme";

const schema = z.object({
  skillName: z.string().min(1, "Choose a skill"),
  competencyLevel: z.enum(["successful", "unsuccessful"], { required_error: "Please choose whether the skill was successful" }),
});

type FormData = z.infer<typeof schema>;

export default function IsolatedSkillsForm() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const urlParams = new URLSearchParams(window.location.search);
  const shiftId = urlParams.get("shiftId");
  const reportId = urlParams.get("reportId");
  const studentId = user?.id;

  const isEditedFromList = urlParams.get("from") === "form";

  const [isChangingSkill, setIsChangingSkill] = useState(false);
  const [skillDetails, setSkillDetails] = useState<Record<string, string>>({});

  const { data: shift } = useQuery<{ title: string; location: string }>({
    queryKey: ["/api/shifts", shiftId],
    enabled: !!shiftId,
  });

  const { data: submittedSkills = [] } = useQuery<any[]>({
    queryKey: ["/api/isolated-skills-reports", shiftId, studentId],
    queryFn: async () => (await apiRequest("GET", `/api/isolated-skills-reports/${shiftId}?studentId=${studentId}`)).json(),
    enabled: !!shiftId && !!studentId && !reportId,
    refetchOnMount: "always",
  });

  const { data: existingReport, isLoading: isLoadingReport } = useQuery({
    queryKey: ["/api/isolated-skills-reports/report", reportId],
    queryFn: async () => {
      const response = await fetch(`/api/isolated-skills-reports/report/${reportId}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    },
    enabled: !!reportId,
  });

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      skillName: "",
    },
  });

  const selectedSkillKey = form.watch("skillName");
  const selectedSkillDef = findShiftSkill(selectedSkillKey);

  // Prefill when editing
  useEffect(() => {
    if (existingReport && reportId) {
      form.setValue("skillName", existingReport.skillName || "");
      form.setValue("competencyLevel", existingReport.competencyLevel);
      if (existingReport.skillDetails) {
        setSkillDetails(existingReport.skillDetails);
      }
    }
  }, [existingReport, reportId, form]);

  const leave = () => {
    if (isEditedFromList) window.location.href = `/isolated-skills-form?shiftId=${shiftId}`;
    else setLocation(shiftId ? `/student-my-shifts?shiftId=${shiftId}&openModal=true` : "/student-my-shifts");
  };

  const submitMutation = useMutation({
    mutationFn: async (data: FormData & { status: string }) => {
      const payload = {
        ...data,
        studentId,
        shiftId,
        certificationLevel: user?.studentLevel || "paramedic",
        category: "skills",
        skillDetails,
      };
      if (reportId) {
        return apiRequest("PATCH", `/api/isolated-skills-reports/${reportId}`, payload);
      }
      return apiRequest("POST", "/api/isolated-skills-reports", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/isolated-skills-reports"] });
      queryClient.invalidateQueries({ queryKey: ["/api/isolated-skills-reports/report", reportId] });
      if (shiftId) queryClient.invalidateQueries({ queryKey: ["/api/isolated-skills-reports", shiftId, studentId] });
      if (reportId) {
        toast({ title: "Skill Updated" });
        leave();
        return;
      }
      // Stay for the next skill
      toast({ title: `${selectedSkillDef?.label ?? "Skill"} Submitted`, description: "Add another, or tap Done." });
      form.reset({ skillName: "", competencyLevel: undefined });
      setSkillDetails({});
      setIsChangingSkill(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    onError: (error: Error) => {
      toast({ title: "Could not save", description: errorMessage(error), variant: "destructive" });
    },
  });

  const onSubmit = (data: FormData) => {
    submitMutation.mutate({ ...data, status: "submitted" });
  };

  const onCancel = () => {
    if (!reportId && selectedSkillDef && !window.confirm(`${selectedSkillDef.label} hasn't been submitted. Leave without it?`)) return;
    leave();
  };

  if (!user) {
    return (
      <div className="container mx-auto p-6 max-w-4xl text-center">
        <p className="text-red-600 font-bold">Authentication Required</p>
        <Button onClick={() => setLocation("/login")}>Go to Login</Button>
      </div>
    );
  }

  if (isLoadingReport) return <ColorPage title="Edit Isolated Skill" description="Loading..." />;

  const competency = form.watch("competencyLevel");

  return (
    <ColorPage
      title={`${reportId ? "Edit" : "New"} Isolated Skill`}
      description={shift && `${shift.title} • ${shift.location}`}
      action={
        <Button variant="outline" onClick={onCancel}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          {isEditedFromList ? "Back" : "Back to Shift"}
        </Button>
      }
    >

      {!reportId && submittedSkills.length > 0 && (
        <div className="space-y-3 rounded-xl border-2 border-green-500 shadow-lg bg-green-50 p-4">
          <h2 className="text-lg font-medium text-green-800">Submitted for this shift ({submittedSkills.length})</h2>
          {submittedSkills.map(report => {
            const failed = report.competencyLevel === "unsuccessful";
            const Icon = failed ? XCircle : CheckCircle;
            return (
              <div key={report.id} className="flex items-center justify-between gap-2 rounded-lg border bg-white p-3">
                <div className="flex min-w-0 items-start gap-2">
                  <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${failed ? "text-red-600" : "text-green-600"}`} />
                  <div className="min-w-0 break-words text-sm">
                    <span className="font-medium">{findShiftSkill(report.skillName)?.label ?? report.skillName}</span>
                    {failed && <span className="ml-2 text-red-600">Unsuccessful</span>}
                    <p className="text-muted-foreground">{describeDetails({ type: report.skillName, details: report.skillDetails ?? {} })}</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <a href={`/isolated-skills-form?shiftId=${shiftId}&reportId=${report.id}&from=form`}>Edit</a>
                </Button>
              </div>
            );
          })}
        </div>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Skill Selection */}
          <PageSection icon={ClipboardList} color="purple" title="Skill" required className="space-y-6">
              {/* Skill Name */}
              <FormField
                control={form.control}
                name="skillName"
                render={() => (
                  <FormItem>
                    {selectedSkillDef && !isChangingSkill ? (
                      <div className="flex items-center justify-between gap-2 rounded-lg border-2 border-navy-800 bg-slate-50 px-3 py-2">
                        <span className="font-medium text-navy-900">{selectedSkillDef.label}</span>
                        <Button type="button" variant="outline" size="sm" onClick={() => setIsChangingSkill(true)}>Change</Button>
                      </div>
                    ) : (
                      <SkillPicker
                        selected={selectedSkillDef?.value ?? ""}
                        onPick={skill => {
                          if (skill.value !== selectedSkillDef?.value) setSkillDetails({});
                          form.setValue("skillName", skill.value, { shouldDirty: true, shouldValidate: true });
                          setIsChangingSkill(false);
                        }}
                      />
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Dynamic skill detail fields */}
              {selectedSkillDef && selectedSkillDef.fields.length > 0 && !isChangingSkill && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t">
                  <p className="col-span-full text-sm font-medium text-muted-foreground">
                    {selectedSkillDef.label} Details:
                  </p>
                  {selectedSkillDef.fields.map((f) => (
                    <div key={f.key} className="space-y-1">
                      <label className="text-sm font-medium">{f.label}</label>
                      <Input
                        placeholder={f.placeholder}
                        value={skillDetails[f.key] || ""}
                        onChange={(e) =>
                          setSkillDetails((prev) => ({ ...prev, [f.key]: e.target.value }))
                        }
                      />
                    </div>
                  ))}
                </div>
              )}
          </PageSection>

          {/* Outcome */}
          <PageSection icon={CheckCircle} color="blue" title="Outcome" required>
              <FormField
                control={form.control}
                name="competencyLevel"
                render={({ field }) => (
                  <FormItem>
                    <OutcomeChoice
                      value={field.value ? field.value === "successful" : undefined}
                      onChange={successful => field.onChange(successful ? "successful" : "unsuccessful")}
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
          </PageSection>

          {/* Actions */}
          <div className="flex justify-between">
            <Button type="button" variant="outline" onClick={onCancel}>
              {!reportId && submittedSkills.length > 0 ? "Done" : "Cancel"}
            </Button>
            <Button type="submit" className={SUBMIT_ON_DARK} disabled={submitMutation.isPending}>
              <Send className="h-4 w-4 mr-2" />
              {reportId ? "Update" : "Submit"} Skill
            </Button>
          </div>
        </form>
      </Form>
    </ColorPage>
  );
}
