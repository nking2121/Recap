import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { ClipboardList, CheckCircle, XCircle, Send, ArrowLeft } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

type SkillDef = { label: string; category: string; fields: { key: string; label: string; placeholder: string }[] };

// Matches the PCR form's intervention options exactly
const SKILLS: Record<string, SkillDef> = {
  // Cardiac Skills
  "chest-compressions": { label: "Chest Compressions", category: "Cardiac Skills", fields: [] },
  "defibrillation": {
    label: "Defibrillation", category: "Cardiac Skills",
    fields: [
      { key: "energy", label: "Energy (J)", placeholder: "120, 150, 200, etc." },
      { key: "shocks", label: "# of Shocks", placeholder: "1, 2, 3, etc." },
      { key: "outcome", label: "Outcome", placeholder: "ROSC, no change, etc." },
    ],
  },
  "synchronized-cardioversion": {
    label: "Synchronized Cardioversion", category: "Cardiac Skills",
    fields: [
      { key: "energy", label: "Energy (J)", placeholder: "50, 100, 200, etc." },
      { key: "rhythm", label: "Rhythm", placeholder: "A-fib, A-flutter, etc." },
    ],
  },
  "transcutaneous-pacing": {
    label: "Transcutaneous Pacing", category: "Cardiac Skills",
    fields: [
      { key: "rate", label: "Rate (bpm)", placeholder: "60, 80, 100, etc." },
      { key: "current", label: "Current (mA)", placeholder: "50, 100, 150, etc." },
    ],
  },
  "ekg": {
    label: "EKG", category: "Cardiac Skills",
    fields: [
      { key: "rhythm", label: "Rhythm", placeholder: "NSR, A-fib, V-tach, etc." },
      { key: "rate", label: "Rate", placeholder: "80, 120, etc." },
    ],
  },
  "12-lead-ekg": {
    label: "12-Lead EKG", category: "Cardiac Skills",
    fields: [
      { key: "rhythm", label: "Rhythm", placeholder: "NSR, A-fib, V-tach, etc." },
      { key: "rate", label: "Rate", placeholder: "80, 120, etc." },
      { key: "findings", label: "Findings", placeholder: "ST elevation, T wave inversion, etc." },
    ],
  },
  // Airway Skills
  "endotracheal-intubation": {
    label: "Endotracheal Intubation", category: "Airway Skills",
    fields: [
      { key: "size", label: "Tube Size", placeholder: "6.0, 7.0, 8.0, etc." },
      { key: "depth", label: "Depth (cm)", placeholder: "21, 23, 25, etc." },
      { key: "attempts", label: "# of Attempts", placeholder: "1, 2, 3, etc." },
    ],
  },
  "supraglottic-airway": {
    label: "Supraglottic Airway", category: "Airway Skills",
    fields: [
      { key: "type", label: "Type", placeholder: "King LT, i-gel, etc." },
      { key: "size", label: "Size", placeholder: "3, 4, 5, etc." },
    ],
  },
  "needle-decompression": {
    label: "Needle Decompression", category: "Airway Skills",
    fields: [
      { key: "location", label: "Location", placeholder: "2nd ICS, 3rd ICS, etc." },
      { key: "needle-size", label: "Needle Size", placeholder: "14g, 16g, etc." },
    ],
  },
  "cricothyrotomy": { label: "Cricothyrotomy", category: "Airway Skills", fields: [] },
  "endotracheal-suction": { label: "Endotracheal Suction", category: "Airway Skills", fields: [] },
  "fbao-removal": { label: "FBAO Removal with McGill Forceps", category: "Airway Skills", fields: [] },
  "waveform-capnography": {
    label: "Waveform Capnography", category: "Airway Skills",
    fields: [{ key: "etco2", label: "EtCO2 (mmHg)", placeholder: "35, 40, 45, etc." }],
  },
  "ppv-bvm": { label: "PPV with BVM", category: "Airway Skills", fields: [] },
  // IV/IO/Blood Draw Skills
  "iv-access": {
    label: "IV Access", category: "IV/IO/Blood Draw Skills",
    fields: [
      { key: "gauge", label: "Gauge", placeholder: "18, 20, 22, etc." },
      { key: "location", label: "Location", placeholder: "AC, hand, etc." },
      { key: "attempts", label: "# of Attempts", placeholder: "1, 2, 3, etc." },
    ],
  },
  "io-access": {
    label: "IO Access", category: "IV/IO/Blood Draw Skills",
    fields: [
      { key: "location", label: "Location", placeholder: "Tibia, humerus, etc." },
      { key: "needle-size", label: "Needle Size", placeholder: "15mm, 25mm, etc." },
    ],
  },
  "venous-blood-sampling": {
    label: "Venous Blood Sampling", category: "IV/IO/Blood Draw Skills",
    fields: [
      { key: "tubes", label: "Tubes", placeholder: "Red, purple, etc." },
      { key: "amount", label: "Amount (mL)", placeholder: "5, 10, etc." },
    ],
  },
  // Medications
  "iv-bolus-medication": {
    label: "IV Bolus Medication", category: "Medications",
    fields: [
      { key: "medication", label: "Medication", placeholder: "Aspirin, Nitro, etc." },
      { key: "dose", label: "Dose", placeholder: "324mg, 0.4mg, etc." },
    ],
  },
  "iv-infusion-medication": {
    label: "IV Infusion Medication", category: "Medications",
    fields: [
      { key: "medication", label: "Medication", placeholder: "Dopamine, Dobutamine, etc." },
      { key: "dose", label: "Dose/Rate", placeholder: "5mcg/kg/min, etc." },
    ],
  },
  "im-injection": {
    label: "IM Injection", category: "Medications",
    fields: [
      { key: "medication", label: "Medication", placeholder: "EpiPen, Glucagon, etc." },
      { key: "dose", label: "Dose", placeholder: "0.3mg, 1mg, etc." },
    ],
  },
  "intranasal-medication": {
    label: "Intranasal Medication", category: "Medications",
    fields: [
      { key: "medication", label: "Medication", placeholder: "Naloxone, Midazolam, etc." },
      { key: "dose", label: "Dose", placeholder: "2mg, 5mg, etc." },
    ],
  },
  "intraosseous-medication": {
    label: "Intraosseous Medication", category: "Medications",
    fields: [
      { key: "medication", label: "Medication", placeholder: "Epi, Atropine, etc." },
      { key: "dose", label: "Dose", placeholder: "1mg, 0.5mg, etc." },
    ],
  },
  "sq-injection": {
    label: "SQ Injection", category: "Medications",
    fields: [
      { key: "medication", label: "Medication", placeholder: "Insulin, etc." },
      { key: "dose", label: "Dose", placeholder: "10 units, etc." },
    ],
  },
  "oral-medication": {
    label: "Oral Medication", category: "Medications",
    fields: [
      { key: "medication", label: "Medication", placeholder: "Aspirin, Nitro, etc." },
      { key: "dose", label: "Dose", placeholder: "324mg, 0.4mg, etc." },
    ],
  },
};

const SKILL_CATEGORIES = ["Cardiac Skills", "Airway Skills", "IV/IO/Blood Draw Skills", "Medications"] as const;

const schema = z.object({
  skillName: z.string().min(1, "Skill name is required"),
  category: z.string().default("labIsolatedSkills"),
  competencyLevel: z.enum(["successful", "unsuccessful"]),
  skillDetails: z.record(z.string()).optional(),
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
      category: "labIsolatedSkills",
      competencyLevel: "successful",
      skillDetails: {},
    },
  });

  const selectedSkillKey = form.watch("skillName");
  const selectedSkillDef = SKILLS[selectedSkillKey];

  // Prefill when editing
  useEffect(() => {
    if (existingReport && reportId) {
      form.setValue("skillName", existingReport.skillName || "");
      form.setValue("category", existingReport.category || "labIsolatedSkills");
      form.setValue("competencyLevel", existingReport.competencyLevel || "successful");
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
        cohortId: (shift as any)?.cohortId || null,
        skillDetails,
      };
      if (reportId) {
        return apiRequest("PUT", `/api/isolated-skills-reports/${reportId}`, payload);
      }
      return apiRequest("POST", "/api/isolated-skills-reports", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/isolated-skills-reports"] });
      if (shiftId) queryClient.invalidateQueries({ queryKey: ["/api/isolated-skills-reports", shiftId, studentId] });
      toast({ title: "Success", description: "Isolated skills report saved successfully" });
      setLocation(shiftId ? `/student-my-shifts?shiftId=${shiftId}&openModal=true` : "/student-my-shifts");
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save isolated skills report", variant: "destructive" });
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
                        {SKILL_CATEGORIES.map((cat) => (
                          <SelectGroup key={cat}>
                            <SelectLabel>{cat}</SelectLabel>
                            {Object.entries(SKILLS)
                              .filter(([, def]) => def.category === cat)
                              .map(([key, def]) => (
                                <SelectItem key={key} value={key}>{def.label}</SelectItem>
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
                    <div className="flex gap-4">
                      <button
                        type="button"
                        onClick={() => field.onChange("successful")}
                        className={`flex-1 flex items-center justify-center gap-2 p-4 rounded-lg border-2 transition-colors ${
                          field.value === "successful"
                            ? "border-green-500 bg-green-50 text-green-700"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <CheckCircle className={`h-5 w-5 ${field.value === "successful" ? "text-green-600" : "text-gray-400"}`} />
                        <span className="font-medium">Successful</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => field.onChange("unsuccessful")}
                        className={`flex-1 flex items-center justify-center gap-2 p-4 rounded-lg border-2 transition-colors ${
                          field.value === "unsuccessful"
                            ? "border-red-500 bg-red-50 text-red-700"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <XCircle className={`h-5 w-5 ${field.value === "unsuccessful" ? "text-red-600" : "text-gray-400"}`} />
                        <span className="font-medium">Unsuccessful</span>
                      </button>
                    </div>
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
