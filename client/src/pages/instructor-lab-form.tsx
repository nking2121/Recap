import { useState } from "react";
import { Link } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { ClipboardCheck, X } from "lucide-react";
import { getLabRequirements, getStateForm, type LabEvaluationType, type LabRequirement } from "@shared/stateForms";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { EMT_SKILL_SHEETS } from "@/lib/emt-skill-sheets";
import { DEBRIEFING_QUESTIONS, SIMULATION_CRITERIA, SKILL_STEPS } from "@/lib/lab-checklists";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface LabEvaluations {
  session: {
    id: string;
    title: string;
    date: string;
    startTime: string;
    endTime: string;
    cohortType: string;
    courseType: string | null;
    instructorIds: string[];
  };
  students: { id: string; name: string }[];
  evaluations: {
    id: string;
    studentName: string;
    instructorName: string;
    subcategory: string;
    competencyLevel: string;
    notes: string | null;
  }[];
}

interface ChecklistSection {
  title: string;
  /** A prompt is shown between the steps without a checkbox */
  items: { id: string; text: string; isPrompt?: boolean }[];
}

function skillItems(checklist: string): ChecklistSection["items"] {
  return SKILL_STEPS[checklist]?.map(step => ({ id: step.id, text: step.description, isPrompt: step.isPrompt }))
    ?? (EMT_SKILL_SHEETS[checklist] ?? []).map((line, index) => ({
      id: `step-${index + 1}`,
      text: typeof line === "string" ? line : line.prompt,
      isPrompt: typeof line !== "string",
    }));
}

const simulationChecklist: ChecklistSection[] = [
  ...Array.from(new Set(SIMULATION_CRITERIA.map(item => item.category))).map(category => ({
    title: category,
    items: SIMULATION_CRITERIA.filter(item => item.category === category),
  })),
  { title: "POST SIMULATION DEBRIEFING (Discussed)", items: DEBRIEFING_QUESTIONS },
];

function Picker({ label, value, onChange, options, placeholder }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label}><SelectValue placeholder={placeholder} /></SelectTrigger>
        <SelectContent>
          {options.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

export default function InstructorLabForm() {
  const sessionId = new URLSearchParams(window.location.search).get("session");
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [type, setType] = useState<LabEvaluationType>("skill");
  const [name, setName] = useState("");
  const [kind, setKind] = useState("");
  const [studentId, setStudentId] = useState("");
  const [checked, setChecked] = useState<string[]>([]);
  const [groupSkills, setGroupSkills] = useState<{ studentId: string; skill: string }[]>([]);
  const [groupStudent, setGroupStudent] = useState("");
  const [groupSkill, setGroupSkill] = useState("");
  const [result, setResult] = useState("");
  const [notes, setNotes] = useState("");

  const queryKey = [`/api/lab-sessions/${sessionId}/evaluations`];
  const { data, isLoading } = useQuery<LabEvaluations>({
    queryKey,
    enabled: !!sessionId,
    refetchOnMount: "always",
  });

  // Clears everything about the last student but keeps the skill, so a whole group can be run through it
  const startNextStudent = () => {
    setStudentId("");
    setChecked([]);
    setGroupSkills([]);
    setGroupStudent("");
    setGroupSkill("");
    setResult("");
    setNotes("");
  };

  const chooseRequirement = (newType: LabEvaluationType, newName: string) => {
    setType(newType);
    setName(newName);
    setKind("");
    setChecked([]);
    setGroupSkills([]);
    setResult("");
  };

  const requirements = getLabRequirements(
    getStateForm({ type: data?.session.cohortType ?? "", courseType: data?.session.courseType }),
  );
  const toOption = (item: LabRequirement) =>
    ({ value: item.name, label: item.optional ? `${item.name} (optional)` : item.name });
  const choices: LabRequirement[] = requirements[type];
  const chosen = choices.find(item => item.name === name);
  // Some skills are evaluated as one of several kinds, such as the type of medication given
  const requirement = chosen?.types ? chosen.types.find(item => item.name === kind) : chosen;
  const skillSteps = requirement ? skillItems(requirement.checklist) : [];
  const checklist: ChecklistSection[] = !requirement ? []
    : type === "simulation" ? simulationChecklist
    : skillSteps.length > 0 ? [{ title: "Georgia State Skill Manual Checklist", items: skillSteps }]
    : [];
  const stepIds = checklist.flatMap(section => section.items.filter(item => !item.isPrompt).map(item => item.id));

  const saveMutation = useMutation({
    mutationFn: async () => {
      const skillsByStudent: Record<string, string[]> = {};
      for (const entry of groupSkills) {
        skillsByStudent[entry.studentId] = [...(skillsByStudent[entry.studentId] ?? []), entry.skill];
      }
      await apiRequest("POST", `/api/lab-sessions/${sessionId}/evaluations`, {
        instructorId: user?.id,
        studentId,
        type,
        name: requirement?.name,
        result,
        steps: stepIds.map(stepId => ({ stepId, completed: checked.includes(stepId) })),
        groupSkills: skillsByStudent,
        notes,
      });
      await queryClient.invalidateQueries({ queryKey });
    },
    onSuccess: () => {
      toast({ title: "Evaluation Saved", description: `${requirement?.name} for ${nameOf(studentId)}` });
      startNextStudent();
    },
    onError: (error: Error) =>
      toast({ title: "Evaluation Not Saved", description: errorMessage(error), variant: "destructive" }),
  });

  const removeMutation = useMutation({
    mutationFn: async (evaluationId: string) => {
      await apiRequest("DELETE", `/api/lab-sessions/${sessionId}/evaluations/${evaluationId}`);
      await queryClient.invalidateQueries({ queryKey });
    },
    onSuccess: () => toast({ title: "Evaluation Removed" }),
    onError: (error: Error) =>
      toast({ title: "Evaluation Not Removed", description: errorMessage(error), variant: "destructive" }),
  });

  if (!data) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-2">
        <h1 className="text-2xl font-bold">Lab Evaluations</h1>
        {isLoading ? <p className="text-muted-foreground">Loading...</p> : (
          <p className="text-muted-foreground">
            Choose a lab from <Link href="/instructor-my-lab-shifts" className="text-blue-600 hover:underline">My Lab Shifts</Link> to evaluate its students.
          </p>
        )}
      </div>
    );
  }

  const { session, students, evaluations } = data;
  const nameOf = (id: string) => students.find(student => student.id === id)?.name ?? "";
  const studentOptions = students.map(student => ({ value: student.id, label: student.name }));
  const isTeaching = session.instructorIds.includes(user?.id ?? "");

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ClipboardCheck className="h-6 w-6 text-blue-600" />
          {session.title} Evaluations
        </h1>
        <p className="text-muted-foreground">
          {format(parseISO(session.date), "EEEE, MMMM d, yyyy")} • {session.startTime} - {session.endTime}
        </p>
      </div>

      {!isTeaching && (
        <p className="text-muted-foreground">Only instructors signed up for this lab can evaluate students in it.</p>
      )}
      {students.length === 0 && <p className="text-muted-foreground">This cohort has no students yet.</p>}

      {isTeaching && students.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Evaluate a Student</CardTitle></CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
              <Picker
                label="Evaluation Type"
                value={type}
                onChange={value => chooseRequirement(value as LabEvaluationType, "")}
                options={[{ value: "skill", label: "Isolated Skill" }, { value: "simulation", label: "Simulation" }]}
                placeholder="Choose a type"
              />
              <Picker
                label={type === "skill" ? "Skill" : "Simulation"}
                value={name}
                onChange={value => chooseRequirement(type, value)}
                options={requirements[type].map(toOption)}
                placeholder={type === "skill" ? "Choose a skill" : "Choose a simulation"}
              />
              <Picker label="Student" value={studentId} onChange={setStudentId} options={studentOptions} placeholder="Choose a student" />
            </div>

            {chosen?.types && (
              <Picker
                label="Medication Type"
                value={kind}
                onChange={value => { setKind(value); setChecked([]); }}
                options={chosen.types.map(item => ({ value: item.name, label: item.name }))}
                placeholder="Choose the type of medication given"
              />
            )}

            {checklist.length > 0 && (
              <div className="rounded-md border p-4 space-y-4">
                <div className="flex items-center gap-3 rounded-md bg-blue-50 p-3 dark:bg-blue-950">
                  <Checkbox
                    id="check-all"
                    checked={checked.length === stepIds.length ? true : checked.length > 0 ? "indeterminate" : false}
                    onCheckedChange={isChecked => setChecked(isChecked ? stepIds : [])}
                  />
                  <label htmlFor="check-all" className="flex-1 cursor-pointer text-sm font-semibold">Check All</label>
                  <span className="text-sm text-muted-foreground">
                    {checked.length} of {stepIds.length} checked
                  </span>
                </div>
                {checklist.map(section => (
                  <div key={section.title} className="space-y-2">
                    <h3 className="font-semibold border-b pb-1">{section.title}</h3>
                    {section.items.map(item => item.isPrompt ? (
                      <p key={item.id} className="rounded bg-muted px-3 py-1.5 text-sm font-medium">{item.text}</p>
                    ) : (
                      <div key={item.id} className="flex items-start gap-3">
                        <Checkbox
                          id={item.id}
                          className="mt-0.5"
                          checked={checked.includes(item.id)}
                          onCheckedChange={isChecked =>
                            setChecked(current => isChecked ? [...current, item.id] : current.filter(id => id !== item.id))
                          }
                        />
                        <label htmlFor={item.id} className="text-sm cursor-pointer">{item.text}</label>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}

            {type === "simulation" && requirement && (
              <div className="rounded-md border p-4 space-y-3">
                <h3 className="font-semibold">Skills Performed by Group Members (optional)</h3>
                <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
                  <Picker label="Group Member" value={groupStudent} onChange={setGroupStudent} options={studentOptions} placeholder="Choose a student" />
                  <Picker
                    label="Skill Performed"
                    value={groupSkill}
                    onChange={setGroupSkill}
                    options={requirements.groupSkills.map(toOption)}
                    placeholder="Choose a skill"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!groupStudent || !groupSkill}
                    onClick={() => {
                      setGroupSkills(current => [...current, { studentId: groupStudent, skill: groupSkill }]);
                      setGroupSkill("");
                    }}
                  >
                    Add
                  </Button>
                </div>
                {groupSkills.map((entry, index) => (
                  <div key={index} className="flex items-center justify-between rounded bg-muted px-3 py-1 text-sm">
                    <span>{nameOf(entry.studentId)}: {entry.skill}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label="Remove group skill"
                      onClick={() => setGroupSkills(current => current.filter((_, i) => i !== index))}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-3">
              <Picker
                label="Result"
                value={result}
                onChange={setResult}
                options={[{ value: "successful", label: "Successful" }, { value: "unsuccessful", label: "Unsuccessful" }]}
                placeholder="Choose a result"
              />
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="notes">Notes (optional)</Label>
                <Textarea id="notes" value={notes} onChange={e => setNotes(e.target.value)} />
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                onClick={() => saveMutation.mutate()}
                disabled={!requirement || !studentId || !result || saveMutation.isPending}
              >
                {saveMutation.isPending ? "Saving..." : "Save Evaluation"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>Done in This Lab ({evaluations.length})</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {evaluations.length === 0 && <p className="text-muted-foreground">No evaluations yet.</p>}
          {evaluations.map(evaluation => (
            <div key={evaluation.id} className="flex items-center justify-between gap-4 rounded-md border p-3">
              <div>
                <p className="font-medium">{evaluation.studentName}</p>
                <p className="text-sm text-muted-foreground">{evaluation.subcategory} • {evaluation.instructorName}</p>
                {evaluation.notes && <p className="text-sm mt-1">{evaluation.notes}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Badge variant={evaluation.competencyLevel === "successful" ? "default" : "destructive"} className="capitalize">
                  {evaluation.competencyLevel}
                </Badge>
                {isTeaching && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={removeMutation.isPending}
                    onClick={() => {
                      if (window.confirm(`Remove this evaluation for ${evaluation.studentName}? Any progress it earned is removed too.`)) {
                        removeMutation.mutate(evaluation.id);
                      }
                    }}
                  >
                    Remove
                  </Button>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
