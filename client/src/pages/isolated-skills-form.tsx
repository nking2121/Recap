import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { OutcomeChoice } from "@/components/forms/outcome-choice";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { ClipboardList, Send, ArrowLeft } from "lucide-react";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { findShiftSkill, SHIFT_SKILL_GROUPS, SHIFT_SKILLS } from "@shared/shiftSkills";

const schema = z.object({
  skillName: z.string().min(1, "Skill name is required"),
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

  const [skillDetails, setSkillDetails] = useState<Record<string, string>>({});

  const { data: shift } = useQuery({
    queryKey: ["/api/shifts", shiftId],
    enabled: !!shiftId,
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
      toast({ title: "Success", description: "Isolated skills report saved successfully" });
      setLocation(shiftId ? `/student-my-shifts?shiftId=${shiftId}&openModal=true` : "/student-my-shifts");
    },
    onError: (error: Error) => {
      toast({ title: "Could not save", description: errorMessage(error), variant: "destructive" });
    },
  });

  const onSubmit = (data: FormData) => {
    submitMutation.mutate({ ...data, status: "submitted" });
  };

  const onCancel = () => {
    setLocation(shiftId ? `/student-my-shifts?shiftId=${shiftId}&openModal=true` : "/student-my-shifts");
  };

  if (!user) {
    return (
      <div className="container mx-auto p-6 max-w-4xl text-center">
        <p className="text-red-600 font-bold">Authentication Required</p>
        <Button onClick={() => setLocation("/login")}>Go to Login</Button>
      </div>
    );
  }

  if (isLoadingReport) return <div>Loading...</div>;

  const competency = form.watch("competencyLevel");

  return (
    <div className="container mx-auto p-6 max-w-3xl">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <ClipboardList className="h-8 w-8" />
            {reportId ? "Edit" : "New"} Isolated Skill
          </h1>
          <p className="text-muted-foreground">Document a skill performed during a clinical or field shift</p>
          {shift && (
            <p className="mt-1 text-sm text-muted-foreground">
              {String((shift as any)?.title || "")} • {String((shift as any)?.location || "")}
            </p>
          )}
        </div>
        <Button variant="outline" onClick={onCancel}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Shift
        </Button>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Skill Selection */}
          <Card>
            <CardHeader>
              <CardTitle>Skill Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Skill Name */}
              <FormField
                control={form.control}
                name="skillName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Skill</FormLabel>
                    <Select
                      onValueChange={(value) => {
                        field.onChange(value);
                        setSkillDetails({});
                      }}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a skill" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {SHIFT_SKILL_GROUPS.map((cat) => (
                          <SelectGroup key={cat}>
                            <SelectLabel>{cat}</SelectLabel>
                            {SHIFT_SKILLS.filter(skill => skill.group === cat).map(skill => (
                              <SelectItem key={skill.value} value={skill.value}>{skill.label}</SelectItem>
                            ))}
                          </SelectGroup>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Dynamic skill detail fields */}
              {selectedSkillDef && (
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
            </CardContent>
          </Card>

          {/* Outcome */}
          <Card>
            <CardHeader>
              <CardTitle>Outcome</CardTitle>
            </CardHeader>
            <CardContent>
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
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-between">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitMutation.isPending}>
              <Send className="h-4 w-4 mr-2" />
              {reportId ? "Update" : "Submit"} Skill
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
