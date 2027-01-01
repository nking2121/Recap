import { useState } from "react";
import { Link } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { CheckCircle, ClipboardCheck, ListChecks, User, Users, X } from "lucide-react";
import { getLabRequirements, getStateForm, type LabEvaluationType, type LabRequirement } from "@shared/stateForms";
import { canEnterLabAssessments } from "@shared/shiftPolicies";
import { useLabPolicy } from "@/hooks/use-lab-policy";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { EMT_SKILL_SHEETS } from "@/lib/emt-skill-sheets";
import { DEBRIEFING_QUESTIONS, SIMULATION_CRITERIA, SKILL_STEPS } from "@/lib/lab-checklists";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ColorPage, PageSection } from "@/components/layout/color-page";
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
    /** Instructors signed up for this lab: the ones a student can name, and who can approve the entry */
    instructors: { id: string; name: string }[];
  };
  students: { id: string; name: string }[];
  evaluations: {
    id: string;
    studentId: string;
    completionType: string;
    studentName: string;
    instructorName: string | null;
    evaluatorName: string | null;
    reviewStatus: "approved" | "pending" | "declined";
    studentSkillAssignments: Record<string, string[]> | null;
    subcategory: string;
    competencyLevel: string;
    notes: string | null;
    stepCompletions: { stepId: string; completed: boolean; score?: Score | "NA" }[] | null;
  }[];
}

// Saved as the state form's points: 1 demonstrates competency, 0 does not
type Score = "0" | "1";
const SCORES: { value: Score; label: string }[] = [
  { value: "1", label: "Yes" },
  { value: "0", label: "No" },
];

/** Points earned out of the scored criteria, or null when none are. Older evaluations may also hold "NA", which isn't counted. */
function earnedScore(scores: (Score | "NA" | undefined)[]) {
  const earned = scores.filter(score => score === "1").length;
  const applicable = scores.filter(score => score === "0" || score === "1").length;
  return applicable > 0 ? `${earned} of ${applicable} points (${Math.round((earned / applicable) * 100)}%)` : null;
}

const SECTION_BAR = "rounded bg-slate-100 px-3 py-1.5 text-sm font-semibold text-navy-950 dark:bg-navy-950 dark:text-slate-50";

interface ChecklistSection {
  title: string;
  /** Prompts and headings are shown between the steps without a checkbox */
  items: { id: string; text: string; isPrompt?: boolean; isHeading?: boolean; isScored?: boolean }[];
}

function skillItems(checklist: string): ChecklistSection["items"] {
  return SKILL_STEPS[checklist]?.map(step => ({ id: step.id, text: step.description, isPrompt: step.isPrompt, isHeading: step.isHeading }))
    ?? (EMT_SKILL_SHEETS[checklist] ?? []).map((line, index) => ({
      id: `step-${index + 1}`,
      text: typeof line === "string" ? line : "heading" in line ? line.heading : line.prompt,
      isPrompt: typeof line !== "string" && "prompt" in line,
      isHeading: typeof line !== "string" && "heading" in line,
    }));
}

const simulationChecklist: ChecklistSection[] = [
  ...Array.from(new Set(SIMULATION_CRITERIA.map(item => item.category))).map(category => ({
    title: category,
    items: SIMULATION_CRITERIA
      .map((item, index) => ({ ...item, text: `${index + 1}. ${item.text}`, isScored: true }))
      .filter(item => item.category === category),
  })),
  { title: "POST SIMULATION DEBRIEFING (Discussed)", items: DEBRIEFING_QUESTIONS },
];

function Picker({ label, required, value, onChange, options, placeholder }: {
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}{required && <span className="text-destructive"> *</span>}</Label>
      {/* Remounted when cleared: a select set back to empty would keep showing its last choice */}
      <Select key={value ? "chosen" : "empty"} value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label} aria-required={required}><SelectValue placeholder={placeholder} /></SelectTrigger>
        <SelectContent>
          {options.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

/** Instructors evaluate students here; students enter their own assessments when the program allows it */
export default function LabEvaluationForm() {
  const sessionId = new URLSearchParams(window.location.search).get("session");
  const { user } = useAuth();
  const isStudent = user?.role === "student";
  const policy = useLabPolicy();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [type, setType] = useState<LabEvaluationType>("skill");
  const [name, setName] = useState("");
  const [kind, setKind] = useState("");
  const [pickedStudent, setPickedStudent] = useState("");
  const studentId = isStudent ? user.id : pickedStudent;
  const [checked, setChecked] = useState<string[]>([]);
  const [scores, setScores] = useState<Record<string, Score>>({});
  const [groupSkills, setGroupSkills] = useState<{ studentId: string; skill: string }[]>([]);
  const [groupStudent, setGroupStudent] = useState("");
  const [groupSkill, setGroupSkill] = useState("");
  const [result, setResult] = useState("");
  const [notes, setNotes] = useState("");
  const [evaluator, setEvaluator] = useState("");
  // The student entry an instructor opened to review, shown in the form above the list
  const [reviewing, setReviewing] = useState<LabEvaluations["evaluations"][number] | null>(null);

  const queryKey = [`/api/lab-sessions/${sessionId}/evaluations`];
  const { data, isLoading } = useQuery<LabEvaluations>({
    queryKey,
    enabled: !!sessionId,
    refetchOnMount: "always",
  });
  // A lab with one instructor needs no choosing
  const labInstructors = data?.session.instructors ?? [];
  const evaluatorId = evaluator || (labInstructors.length === 1 ? labInstructors[0].id : "");

  // Clears the whole form, ready for the next entry
  const startNextStudent = () => {
    setType("skill");
    setName("");
    setKind("");
    setEvaluator("");
    setPickedStudent("");
    setChecked([]);
    setScores({});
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
    setScores({});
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
  const items = checklist.flatMap(section => section.items);
  const stepIds = items.filter(item => !item.isPrompt && !item.isHeading && !item.isScored).map(item => item.id);
  const scoredIds = items.filter(item => item.isScored).map(item => item.id);
  const isAllChecked = checked.length === stepIds.length && scoredIds.every(id => scores[id] === "1");
  const unscored = scoredIds.filter(id => !scores[id]).length;
  const stillNeeded = [
    !chosen && (type === "skill" ? "Skill" : "Simulation"),
    chosen && !requirement && "Medication Type",
    !studentId && "Student",
    isStudent && !evaluatorId && "Instructor",
    unscored > 0 && `Yes or No on ${unscored} more criteria`,
    !result && "Result",
  ].filter(Boolean);
  /** Anything entered for this student yet; a fresh form shows no reminder */
  const started = Boolean(pickedStudent || result || notes || checked.length || groupSkills.length || Object.keys(scores).length);

  /** What the form holds, as the server takes it */
  const formEntry = () => {
    const skillsByStudent: Record<string, string[]> = {};
    for (const entry of groupSkills) {
      skillsByStudent[entry.studentId] = [...(skillsByStudent[entry.studentId] ?? []), entry.skill];
    }
    return {
      type,
      name: requirement?.name ?? "",
      result: result as "successful" | "unsuccessful",
      steps: [
        ...scoredIds.map(stepId => ({ stepId, completed: scores[stepId] === "1", score: scores[stepId] })),
        ...stepIds.map(stepId => ({ stepId, completed: checked.includes(stepId) })),
      ],
      groupSkills: skillsByStudent,
      notes,
    };
  };

  /** Fills the form with a student's entry so an instructor can check it, correct it and approve it */
  const openReview = (evaluation: LabEvaluations["evaluations"][number]) => {
    const evaluationType = evaluation.completionType === "simulation" ? "simulation" : "skill";
    const parent = (requirements[evaluationType] as LabRequirement[])
      .find(item => item.name === evaluation.subcategory || item.types?.some(kindItem => kindItem.name === evaluation.subcategory));
    const steps = evaluation.stepCompletions ?? [];
    setReviewing(evaluation);
    setType(evaluationType);
    setName(parent?.name ?? evaluation.subcategory);
    setKind(parent?.types ? evaluation.subcategory : "");
    setPickedStudent(evaluation.studentId);
    setChecked(steps.filter(step => step.score === undefined && step.completed).map(step => step.stepId));
    setScores(Object.fromEntries(steps.flatMap(step => step.score === "0" || step.score === "1" ? [[step.stepId, step.score]] : [])));
    setGroupSkills(Object.entries(evaluation.studentSkillAssignments ?? {})
      .flatMap(([memberId, skills]) => skills.map(skill => ({ studentId: memberId, skill }))));
    setGroupStudent("");
    setGroupSkill("");
    setResult(evaluation.competencyLevel);
    setNotes(evaluation.notes ?? "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeReview = () => {
    setReviewing(null);
    startNextStudent();
    setName("");
    setKind("");
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/lab-sessions/${sessionId}/evaluations`, {
        ...formEntry(),
        studentId,
        ...(isStudent && { evaluatorId }),
      });
      await queryClient.invalidateQueries({ queryKey });
    },
    onSuccess: () => {
      toast(isStudent
        ? { title: "Assessment Sent", description: `An instructor will review your ${requirement?.name}` }
        : { title: "Evaluation Saved", description: `${requirement?.name} for ${nameOf(studentId)}` });
      startNextStudent();
    },
    onError: (error: Error) =>
      toast({ title: "Evaluation Not Saved", description: errorMessage(error), variant: "destructive" }),
  });

  const reviewMutation = useMutation({
    mutationFn: async ({ evaluationId, approved, edited }: { evaluationId: string; approved: boolean; edited?: boolean }) => {
      await apiRequest("POST", `/api/lab-sessions/${sessionId}/evaluations/${evaluationId}/review`,
        { approved, ...(edited && { changes: formEntry() }) });
    },
    onSuccess: (_data, { approved, evaluationId }) => {
      if (reviewing?.id === evaluationId) closeReview();
      toast(approved
        ? { title: "Assessment Approved", description: "It now counts toward the student's progress" }
        : { title: "Assessment Declined", description: "It won't count toward the student's progress" });
    },
    onError: (error: Error) =>
      toast({ title: "Review Not Saved", description: errorMessage(error), variant: "destructive" }),
    // Also after an error, since another instructor may have just reviewed it
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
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

  if (!data || !policy) {
    return (
      <ColorPage title="Lab Evaluations">
        {isLoading ? <p className="text-slate-300">Loading...</p> : (
          <p className="text-slate-300">
            Choose a lab from{" "}
            {isStudent
              ? <Link href="/lab-assessments" className="text-slate-300 hover:underline">Lab Assessments</Link>
              : <><Link href="/instructor-my-lab-shifts" className="text-slate-300 hover:underline">My Lab Shifts</Link> to evaluate its students</>}.
          </p>
        )}
      </ColorPage>
    );
  }

  const { session, students, evaluations } = data;
  const nameOf = (id: string) => students.find(student => student.id === id)?.name ?? "";
  const studentOptions = students.map(student => ({ value: student.id, label: student.name }));
  // Full-time faculty sign in as admins and can evaluate in any lab
  const isTeaching = user?.role === "admin" || session.instructorIds.includes(user?.id ?? "");
  const inputAllowed = canEnterLabAssessments(policy, isStudent ? "student" : "instructor");
  const canEnter = inputAllowed && (isStudent ? students.some(student => student.id === user.id) : isTeaching);

  return (
    <ColorPage
      title={`${session.title} Evaluations`}
      description={`${format(parseISO(session.date), "EEEE, MMMM d, yyyy")} • ${session.startTime} - ${session.endTime}`}
    >

      {!inputAllowed && (
        <p className="text-slate-300">
          {!policy.enabled ? "Your program isn't using lab assessments."
            : isStudent ? "Your program has instructors enter lab assessments."
            : "Your program has students enter their own lab assessments. Approve them below, or click Review & Edit to check and correct one first."}
        </p>
      )}
      {!isStudent && !isTeaching && (
        <p className="text-slate-300">Only instructors signed up for this lab can evaluate students in it.</p>
      )}
      {students.length === 0 && <p className="text-slate-300">This cohort has no students yet.</p>}

      {(canEnter || reviewing) && students.length > 0 && (
        <>
          <PageSection
            icon={User} color="blue"
            title={reviewing ? `Reviewing ${reviewing.studentName}'s Assessment` : isStudent ? "Enter an Assessment" : "Evaluate a Student"}
            hint={reviewing ? `Sent by the student${reviewing.evaluatorName ? `, evaluated by ${reviewing.evaluatorName}` : ""}. Correct anything below, then approve it.` : undefined}
            className="space-y-6"
          >
            <div className="grid gap-4 md:grid-cols-3">
              <Picker
                label="Evaluation Type"
                required
                value={type}
                onChange={value => chooseRequirement(value as LabEvaluationType, "")}
                options={[{ value: "skill", label: "Isolated Skill" }, { value: "simulation", label: "Simulation" }]}
                placeholder="Choose a type"
              />
              <Picker
                label={type === "skill" ? "Skill" : "Simulation"}
                required
                value={name}
                onChange={value => chooseRequirement(type, value)}
                options={requirements[type].map(toOption)}
                placeholder={type === "skill" ? "Choose a skill" : "Choose a simulation"}
              />
              {isStudent ? (
                <Picker
                  label="Instructor"
                  required
                  value={evaluatorId}
                  onChange={setEvaluator}
                  options={labInstructors.map(instructor => ({ value: instructor.id, label: instructor.name }))}
                  placeholder={labInstructors.length ? "Who evaluated you?" : "No instructors signed up for this lab"}
                />
              ) : reviewing ? (
                <div className="space-y-2">
                  <Label>Student</Label>
                  <p className="flex h-10 items-center rounded-md border bg-muted px-3 text-sm">{reviewing.studentName}</p>
                </div>
              ) : (
                <Picker label="Student" required value={studentId} onChange={setPickedStudent} options={studentOptions} placeholder="Choose a student" />
              )}
            </div>

            {chosen?.types && (
              <Picker
                label="Medication Type"
                required
                value={kind}
                onChange={value => { setKind(value); setChecked([]); }}
                options={chosen.types.map(item => ({ value: item.name, label: item.name }))}
                placeholder="Choose the type of medication given"
              />
            )}
          </PageSection>

            {checklist.length > 0 && (
              <PageSection icon={ListChecks} color="purple" title="Checklist" className="space-y-4">
                <div className="flex items-center gap-3 rounded-md bg-slate-50 p-3 dark:bg-navy-950">
                  <Checkbox
                    id="check-all"
                    checked={isAllChecked ? true : checked.length > 0 || Object.keys(scores).length > 0 ? "indeterminate" : false}
                    onCheckedChange={isChecked => {
                      setChecked(isChecked ? stepIds : []);
                      setScores(isChecked ? Object.fromEntries(scoredIds.map(id => [id, "1" as const])) : {});
                    }}
                  />
                  <label htmlFor="check-all" className="flex-1 cursor-pointer text-sm font-semibold">Check All</label>
                  <span className="text-sm text-muted-foreground">
                    {scoredIds.length > 0
                      ? `Earned score: ${earnedScore(Object.values(scores)) ?? "none yet"}`
                      : `${checked.length} of ${stepIds.length} checked`}
                  </span>
                </div>
                {scoredIds.length > 0 && (
                  <p className="text-sm text-muted-foreground">
                    Did the student demonstrate competency? Check All marks every criterion Yes.
                  </p>
                )}
                {checklist.map(section => (
                  <div key={section.title} className="space-y-2">
                    <h3 className={SECTION_BAR}>{section.title}</h3>
                    {section.items.map(item => item.isHeading ? (
                      <h4 key={item.id} className={SECTION_BAR}>{item.text}</h4>
                    ) : item.isPrompt ? (
                      <p key={item.id} className="rounded bg-muted px-3 py-1.5 text-sm font-medium">{item.text}</p>
                    ) : item.isScored ? (
                      <div key={item.id} className="flex items-center justify-between gap-4 text-sm">
                        <span>{item.text}</span>
                        <div className="flex shrink-0 gap-1">
                          {SCORES.map(({ value, label }) => (
                            <Button
                              key={value}
                              type="button"
                              size="sm"
                              className="h-7 w-12 px-0"
                              variant={scores[item.id] === value ? "default" : "outline"}
                              aria-label={`${item.text}: ${label}`}
                              aria-pressed={scores[item.id] === value}
                              onClick={() => setScores(current => ({ ...current, [item.id]: value }))}
                            >
                              {label}
                            </Button>
                          ))}
                        </div>
                      </div>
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
              </PageSection>
            )}

            {type === "simulation" && requirement && (
              <PageSection icon={Users} color="orange" title="Skills Performed by Group Members" hint="Optional" className="space-y-3">
                <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
                  <Picker
                    label="Skill Performed"
                    value={groupSkill}
                    onChange={setGroupSkill}
                    options={requirements.groupSkills.map(toOption).sort((a, b) => a.label.localeCompare(b.label))}
                    placeholder="Choose a skill"
                  />
                  <Picker label="Group Member" value={groupStudent} onChange={setGroupStudent} options={studentOptions} placeholder="Choose a student" />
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
                    <span>{entry.skill}: {nameOf(entry.studentId)}</span>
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
              </PageSection>
            )}

          <PageSection icon={ClipboardCheck} color="blue" title="Result" className="space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
              <Picker
                label="Result"
                required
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

            <div className="flex items-center justify-end gap-4">
              {stillNeeded.length > 0 && (started || reviewing) && (
                <p className="text-sm text-slate-500">Still needed: {stillNeeded.join(", ")}</p>
              )}
              {reviewing ? (
                <>
                  <Button variant="ghost" onClick={closeReview} disabled={reviewMutation.isPending}>Cancel</Button>
                  <Button
                    variant="outline"
                    className="border-red-300 text-red-700 hover:bg-red-50"
                    disabled={reviewMutation.isPending}
                    onClick={() => reviewMutation.mutate({ evaluationId: reviewing.id, approved: false, edited: true })}
                  >
                    Decline
                  </Button>
                  <Button
                    disabled={stillNeeded.length > 0 || reviewMutation.isPending}
                    onClick={() => reviewMutation.mutate({ evaluationId: reviewing.id, approved: true, edited: true })}
                  >
                    {reviewMutation.isPending ? "Saving..." : "Save and Approve"}
                  </Button>
                </>
              ) : (
                <Button
                  onClick={() => saveMutation.mutate()}
                  disabled={stillNeeded.length > 0 || saveMutation.isPending}
                >
                  {saveMutation.isPending ? "Saving..." : isStudent ? "Send for Review" : "Save Evaluation"}
                </Button>
              )}
            </div>
          </PageSection>
        </>
      )}

      <PageSection
        icon={CheckCircle} color="green" className="space-y-2"
        title={`${isStudent ? "My Assessments in This Lab" : "Done in This Lab"} (${evaluations.length})`}
      >
          {evaluations.length === 0 && <p className="text-muted-foreground">No evaluations yet.</p>}
          {evaluations.map(evaluation => {
            const steps = evaluation.stepCompletions ?? [];
            const score = earnedScore(steps.map(step => step.score));
            const needsReview = evaluation.reviewStatus === "pending";
            return (
            <div key={evaluation.id} className={`flex items-center justify-between gap-4 rounded-md border p-3 ${reviewing?.id === evaluation.id ? "border-navy-600 bg-slate-50 ring-1 ring-slate-300" : ""}`}>
              <div>
                <p className="font-medium">{evaluation.studentName}</p>
                <p className="text-sm text-muted-foreground">{[evaluation.subcategory, evaluation.evaluatorName ? `Evaluated by ${evaluation.evaluatorName}` : evaluation.instructorName].filter(Boolean).join(" • ")}</p>
                {evaluation.reviewStatus === "pending" && steps.length > 0 && (
                  <p className="text-sm text-muted-foreground">{steps.filter(step => step.completed).length} of {steps.length} steps checked</p>
                )}
                {evaluation.reviewStatus === "pending" && Object.entries(evaluation.studentSkillAssignments ?? {}).map(([id, skills]) => (
                  <p key={id} className="text-sm text-muted-foreground">{nameOf(id)}: {skills.join(", ")}</p>
                ))}
                {score && <p className="text-sm text-muted-foreground">Earned score: {score}</p>}
                {evaluation.notes && <p className="text-sm mt-1">{evaluation.notes}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {needsReview && <Badge variant="secondary">Awaiting review</Badge>}
                {evaluation.reviewStatus === "declined" && <Badge variant="outline">Not approved</Badge>}
                <Badge variant={evaluation.competencyLevel === "successful" ? "default" : "destructive"} className={`capitalize ${evaluation.competencyLevel === "successful" ? "bg-green-600 hover:bg-green-600" : ""}`}>
                  {evaluation.competencyLevel}
                </Badge>
                {isTeaching && needsReview && (
                  <>
                    <Button size="sm" variant="outline" disabled={reviewMutation.isPending} onClick={() => openReview(evaluation)}>
                      {reviewing?.id === evaluation.id ? "Reviewing Above" : "Review & Edit"}
                    </Button>
                    <Button size="sm" disabled={reviewMutation.isPending} onClick={() => reviewMutation.mutate({ evaluationId: evaluation.id, approved: true })}>
                      Approve
                    </Button>
                    <Button size="sm" variant="outline" disabled={reviewMutation.isPending} onClick={() => reviewMutation.mutate({ evaluationId: evaluation.id, approved: false })}>
                      Decline
                    </Button>
                  </>
                )}
                {isTeaching && !needsReview && (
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
            );
          })}
      </PageSection>
    </ColorPage>
  );
}
