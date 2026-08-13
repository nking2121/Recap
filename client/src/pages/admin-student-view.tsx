import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import {
  ArrowLeft, User, Calendar, Clock, Lock, Unlock, Edit, MapPin,
  Activity, Users, GraduationCap, ChevronDown, ChevronRight,
  FileText, Stethoscope, Star, CheckCircle, XCircle, Minus, ClipboardCheck,
} from "lucide-react";

// ── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (dateStr: string | null | undefined) => {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleString("en-US", {
      month: "short", day: "numeric", year: "numeric",
      hour: "numeric", minute: "2-digit",
    });
  } catch { return dateStr; }
};

const fmtDate = (dateStr: string | null | undefined) => {
  if (!dateStr) return "—";
  const [year, month, day] = dateStr.split("T")[0].split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric",
  });
};

const Score = ({ label, value }: { label: string; value: number | null | undefined }) => (
  <div className="flex justify-between items-center py-1">
    <span className="text-sm text-muted-foreground">{label}</span>
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(n => (
        <div key={n} className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-medium
          ${value != null && n <= value ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-400"}`}>
          {n}
        </div>
      ))}
    </div>
  </div>
);

const BoolField = ({ label, value }: { label: string; value: boolean | null | undefined }) => (
  <div className="flex items-center gap-2 py-0.5 text-sm">
    {value === true ? <CheckCircle className="h-4 w-4 text-green-500 shrink-0" /> :
     value === false ? <XCircle className="h-4 w-4 text-red-400 shrink-0" /> :
     <Minus className="h-4 w-4 text-gray-300 shrink-0" />}
    <span className={value === false ? "text-red-600" : value === true ? "text-green-700" : "text-muted-foreground"}>{label}</span>
  </div>
);

// ── Full PCR Dialog ───────────────────────────────────────────────────────────

function PCRDialog({ pcr, onClose }: { pcr: any; onClose: () => void }) {
  // vitalSigns is keyed by time: { "13:48": { hr, bp_systolic, bp_diastolic, rr, spo2, etco2, bgl, temp, gcs } }
  const vitalsObj = pcr.vitalSigns ?? pcr.vital_signs ?? {};
  const vitalsEntries = Object.entries(vitalsObj) as [string, any][];

  // interventions is keyed by id: { "id": { category, type, details: {} } }
  const interventionsObj = pcr.interventions ?? {};
  const interventionList = Object.values(interventionsObj) as any[];

  // medications is keyed by id: { "id": { type, medication, dose, route, location, form, tablets, nostril, duration } }
  const medicationsObj = pcr.medications ?? {};
  const medicationList = Object.values(medicationsObj) as any[];

  const hasVitals = vitalsEntries.length > 0;
  const hasInterventions = interventionList.length > 0;
  const hasMedications = medicationList.length > 0;

  return (
    <Dialog open onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" /> Patient Care Report
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            Submitted: {fmt(pcr.submittedAt ?? pcr.submitted_at ?? pcr.createdAt ?? pcr.created_at)}
          </p>
        </DialogHeader>

        <div className="space-y-4">
          {/* Patient */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Patient</h4>
            <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
              <div><span className="text-muted-foreground">Age:</span> {pcr.patientAge ?? pcr.patient_age ?? "—"}</div>
              <div><span className="text-muted-foreground">Gender:</span> {pcr.patientGender ?? pcr.patient_gender ?? "—"}</div>
              <div className="col-span-2"><span className="text-muted-foreground">Chief Complaint:</span> {pcr.chiefComplaint ?? pcr.chief_complaint ?? "—"}</div>
              {(pcr.patientDisposition ?? pcr.patient_disposition) && (
                <div><span className="text-muted-foreground">Disposition:</span> {pcr.patientDisposition ?? pcr.patient_disposition}</div>
              )}
              {pcr.transportDestination && (
                <div><span className="text-muted-foreground">Transport To:</span> {pcr.transportDestination}</div>
              )}
            </div>
          </div>

          {/* Pathology */}
          {pcr.pathologyAssessment?.length > 0 && (
            <>
              <Separator />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Pathology Assessment</h4>
                <div className="flex flex-wrap gap-1">
                  {pcr.pathologyAssessment.map((p: string, i: number) => (
                    <Badge key={i} variant="secondary">{p}</Badge>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Vital Signs — one card per timestamp */}
          <Separator />
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
              Vital Signs {!hasVitals && <span className="normal-case font-normal">(none recorded)</span>}
            </h4>
            {hasVitals ? (
              <div className="space-y-3">
                {vitalsEntries.map(([time, v]) => {
                  const val = (x: any) => (x !== undefined && x !== null && x !== "") ? x : "—";
                  return (
                    <div key={time} className="bg-gray-50 rounded p-3 border">
                      <div className="text-xs font-semibold text-blue-700 mb-2">@ {time}</div>
                      <div className="grid grid-cols-4 gap-x-4 gap-y-2 text-sm">
                        <div><span className="text-xs text-muted-foreground block">HR</span>{val(v.hr)}</div>
                        <div><span className="text-xs text-muted-foreground block">BP</span>{val(v.bp_systolic)}/{val(v.bp_diastolic)}</div>
                        <div><span className="text-xs text-muted-foreground block">RR</span>{val(v.rr)}</div>
                        <div><span className="text-xs text-muted-foreground block">SpO2</span>{val(v.spo2)}{v.spo2 ? "%" : ""}</div>
                        <div><span className="text-xs text-muted-foreground block">EtCO2</span>{val(v.etco2)}</div>
                        <div><span className="text-xs text-muted-foreground block">BGL</span>{val(v.bgl)}</div>
                        <div><span className="text-xs text-muted-foreground block">Temp</span>{val(v.temp)}</div>
                        <div><span className="text-xs text-muted-foreground block">GCS</span>{val(v.gcs)}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground italic">No vital signs recorded</p>
            )}
          </div>

          {/* Interventions */}
          {hasInterventions && (
            <>
              <Separator />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Interventions</h4>
                <div className="space-y-2">
                  {interventionList.map((item: any, i: number) => (
                    <div key={i} className="bg-gray-50 rounded p-2 text-sm">
                      <div className="font-medium">{item.type || item.name || "—"}</div>
                      {item.category && <div className="text-xs text-muted-foreground">{item.category}</div>}
                      {item.details && Object.keys(item.details).length > 0 && (
                        <div className="mt-1 space-y-0.5">
                          {Object.entries(item.details).map(([k, v]) => (
                            <div key={k} className="text-xs text-muted-foreground">
                              <span className="capitalize">{k.replace(/_/g, " ")}:</span> {String(v)}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Medications */}
          {hasMedications && (
            <>
              <Separator />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Medications</h4>
                <div className="space-y-2">
                  {medicationList.map((item: any, i: number) => (
                    <div key={i} className="bg-gray-50 rounded p-2 text-sm">
                      <div className="font-medium">{item.medication || item.type || "—"}</div>
                      <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-1 text-xs text-muted-foreground">
                        {item.dose && <span>Dose: {item.dose}</span>}
                        {item.route && <span>Route: {item.route}</span>}
                        {item.form && <span>Form: {item.form}</span>}
                        {item.location && <span>Location: {item.location}</span>}
                        {item.tablets && <span>Tablets: {item.tablets}</span>}
                        {item.nostril && <span>Nostril: {item.nostril}</span>}
                        {item.duration && <span>Duration: {item.duration}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Narrative */}
          {pcr.narrative && (
            <>
              <Separator />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Narrative</h4>
                <p className="text-sm whitespace-pre-wrap leading-relaxed bg-gray-50 rounded p-3">{pcr.narrative}</p>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── Full Evaluation Dialog ────────────────────────────────────────────────────

function EvalDialog({ ev, onClose }: { ev: any; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Star className="h-5 w-5" /> Preceptor Evaluation
          </DialogTitle>
          <div className="text-xs text-muted-foreground space-y-0.5">
            <div>Preceptor: <span className="font-medium text-foreground">{ev.preceptorName ?? ev.preceptor_name}</span>
              {ev.preceptorTitle && <span className="ml-1 text-muted-foreground">({ev.preceptorTitle})</span>}
            </div>
            <div>Evaluation Date: {fmt(ev.evaluationDate ?? ev.evaluation_date)}</div>
            <div>Submitted: {fmt(ev.completedAt ?? ev.completed_at ?? ev.createdAt ?? ev.created_at)}</div>
            <Badge variant="outline" className="capitalize mt-1">{ev.status ?? "completed"}</Badge>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {/* Punctuality */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Punctuality</h4>
            <BoolField label="Arrived on time and stayed for entire shift" value={ev.punctualityComplete ?? ev.punctuality_complete} />
          </div>

          <Separator />

          {/* Clinical Performance (1–5) */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Clinical Performance (1 = Poor, 5 = Excellent)</h4>
            <Score label="Patient Interview & History" value={ev.patientInterview ?? ev.patient_interview} />
            <Score label="Patient Assessment" value={ev.patientAssessment ?? ev.patient_assessment} />
            <Score label="Clinical Skills" value={ev.clinicalSkills ?? ev.clinical_skills} />
            <Score label="Field Impression & Treatment Plan" value={ev.fieldImpression ?? ev.field_impression} />
          </div>

          <Separator />

          {/* Professional Conduct (True/False) */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Professional Conduct</h4>
            <BoolField label="Cooperation — Eagerness to work as a team member" value={ev.cooperation ?? ev.cooperation_new} />
            <BoolField label="Communication — Clearly communicated in various situations" value={ev.communication ?? ev.communication_new} />
            <BoolField label="Preparedness — Arrived with required items" value={ev.preparedness ?? ev.preparedness_new} />
            <BoolField label="Initiative — Showed enthusiasm and took opportunities to learn" value={ev.initiative ?? ev.initiative_new} />
            <BoolField label="Time Management — Punctual, participated in truck check" value={ev.timeManagement ?? ev.time_management_new} />
            <BoolField label="Appearance — Appropriate uniform, neat and professional" value={ev.appearance ?? ev.appearance_new} />
          </div>

          {/* Strengths */}
          {ev.strengths && (
            <>
              <Separator />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">Strengths</h4>
                <p className="text-sm whitespace-pre-wrap bg-green-50 rounded p-3 text-green-900">{ev.strengths}</p>
              </div>
            </>
          )}

          {/* Areas for Improvement */}
          {ev.areasForImprovement && (
            <>
              <Separator />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">Areas for Improvement</h4>
                <p className="text-sm whitespace-pre-wrap bg-orange-50 rounded p-3 text-orange-900">{ev.areasForImprovement}</p>
              </div>
            </>
          )}

          {/* Additional Comments */}
          {ev.additionalComments && (
            <>
              <Separator />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">Additional Comments</h4>
                <p className="text-sm whitespace-pre-wrap bg-gray-50 rounded p-3">{ev.additionalComments}</p>
              </div>
            </>
          )}

          {/* Contact Coordinator flag */}
          {ev.contactCoordinator && (
            <>
              <Separator />
              <div className="flex items-center gap-2 p-3 bg-red-50 rounded border border-red-200">
                <XCircle className="h-4 w-4 text-red-500 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-red-800">Preceptor requested coordinator contact</p>
                  {ev.coordinatorPhoneNumber && <p className="text-xs text-red-600">Phone: {ev.coordinatorPhoneNumber}</p>}
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── Full Isolated Skills Dialog ───────────────────────────────────────────────

function SkillDialog({ skill, onClose }: { skill: any; onClose: () => void }) {
  const steps: any[] = skill.stepCompletions ?? skill.step_completions ?? [];
  return (
    <Dialog open onOpenChange={() => onClose()}>
      <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5" /> Isolated Skills Report
          </DialogTitle>
          <div className="text-xs text-muted-foreground space-y-0.5">
            <div>Submitted: {fmt(skill.submittedAt ?? skill.submitted_at ?? skill.createdAt ?? skill.created_at)}</div>
            {(skill.reviewedAt ?? skill.reviewed_at) && (
              <div>Reviewed: {fmt(skill.reviewedAt ?? skill.reviewed_at)}</div>
            )}
          </div>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
            <div><span className="text-muted-foreground">Skill:</span> <span className="font-medium">{skill.skillName ?? skill.skill_name}</span></div>
            <div><span className="text-muted-foreground">Category:</span> {skill.category ?? "—"}</div>
            <div><span className="text-muted-foreground">Cert Level:</span> {skill.certificationLevel ?? skill.certification_level ?? "—"}</div>
            <div>
              <span className="text-muted-foreground">Result:</span>{" "}
              <Badge variant={skill.competencyLevel === "successful" ? "default" : "destructive"} className="capitalize">
                {skill.competencyLevel ?? skill.competency_level ?? "—"}
              </Badge>
            </div>
            {skill.supervisorName && (
              <div className="col-span-2"><span className="text-muted-foreground">Supervisor:</span> {skill.supervisorName}</div>
            )}
            <div><span className="text-muted-foreground">Status:</span> <Badge variant="outline" className="capitalize">{skill.status}</Badge></div>
          </div>

          {/* Step Completions */}
          {steps.length > 0 && (
            <>
              <Separator />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Steps</h4>
                <div className="space-y-1">
                  {steps.map((step: any, i: number) => (
                    <div key={i} className="flex items-start gap-2 text-sm">
                      {step.completed
                        ? <CheckCircle className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                        : <XCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />}
                      <div>
                        <span>{step.stepId ?? step.name ?? `Step ${i + 1}`}</span>
                        {step.notes && <p className="text-xs text-muted-foreground">{step.notes}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {skill.studentNotes && (
            <>
              <Separator />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">Student Notes</h4>
                <p className="text-sm whitespace-pre-wrap bg-blue-50 rounded p-3">{skill.studentNotes}</p>
              </div>
            </>
          )}

          {skill.supervisorNotes && (
            <>
              <Separator />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">Supervisor Notes</h4>
                <p className="text-sm whitespace-pre-wrap bg-gray-50 rounded p-3">{skill.supervisorNotes}</p>
              </div>
            </>
          )}

          {skill.reviewNotes && (
            <>
              <Separator />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">Review Notes</h4>
                <p className="text-sm whitespace-pre-wrap bg-yellow-50 rounded p-3">{skill.reviewNotes}</p>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function AdminStudentView() {
  const [, params] = useRoute("/admin/student/:studentId");
  const [, setLocation] = useLocation();
  const studentId = params?.studentId;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState("shifts");
  const [expandedShiftId, setExpandedShiftId] = useState<string | null>(null);
  const [editingShift, setEditingShift] = useState<any>(null);
  const [editHours, setEditHours] = useState("");
  const [viewingPCR, setViewingPCR] = useState<any>(null);
  const [viewingEval, setViewingEval] = useState<any>(null);
  const [viewingSkill, setViewingSkill] = useState<any>(null);

  // Student info
  const { data: allUsers = [] } = useQuery<any[]>({ queryKey: ["/api/users"], enabled: !!studentId });
  const student = (allUsers as any[]).find((u: any) => u.id === studentId);

  // Cohort
  const { data: studentCohorts = [] } = useQuery<any[]>({
    queryKey: ["/api/current-enrollments/student", studentId],
    queryFn: async () => {
      const r = await fetch(`/api/current-enrollments/student/${studentId}`);
      if (r.ok) return r.json();
      const r2 = await fetch(`/api/cohort-students/student/${studentId}`);
      return r2.ok ? r2.json() : [];
    },
    enabled: !!studentId,
  });
  const cohortId: string | undefined = (studentCohorts[0] as any)?.cohortId;
  const { data: cohorts = [] } = useQuery<any[]>({ queryKey: ["/api/cohorts"] });
  const cohort = cohorts.find((c: any) => c.id === cohortId);

  // Shifts
  const { data: enrolledShifts = [], isLoading: shiftsLoading } = useQuery<any[]>({
    queryKey: ["/api/shifts/student", studentId],
    queryFn: () => fetch(`/api/shifts/student/${studentId}`).then(r => r.json()),
    enabled: !!studentId,
  });

  // Documentation for expanded shift
  const expandedEnrollment = enrolledShifts.find(
    (e: any) => e.enrollmentId === expandedShiftId || e.id === expandedShiftId
  );
  const expandedShiftActualId = expandedEnrollment?.shiftId || expandedEnrollment?.shift?.id;

  const { data: shiftPCRs = [], isLoading: pcrsLoading } = useQuery<any[]>({
    queryKey: ["/api/pcrs", expandedShiftActualId, studentId],
    queryFn: () => fetch(`/api/pcrs/${expandedShiftActualId}?studentId=${studentId}`).then(r => r.json()),
    enabled: !!expandedShiftActualId,
  });
  const { data: shiftSkills = [], isLoading: skillsLoading } = useQuery<any[]>({
    queryKey: ["/api/isolated-skills-reports", expandedShiftActualId, studentId],
    queryFn: () => fetch(`/api/isolated-skills-reports/${expandedShiftActualId}?studentId=${studentId}`).then(r => r.json()),
    enabled: !!expandedShiftActualId,
  });
  const { data: allEvaluations = [] } = useQuery<any[]>({
    queryKey: ["/api/students/preceptor-evaluations", studentId],
    queryFn: () => fetch(`/api/students/${studentId}/preceptor-evaluations`).then(r => r.json()),
    enabled: !!studentId,
  });
  const shiftEvaluations = (allEvaluations as any[]).filter((e: any) => e.shiftId === expandedShiftActualId);

  // Progress
  const { data: progressFlat, isLoading: progressLoading } = useQuery<any>({
    queryKey: ["student-progress", studentId, cohortId],
    queryFn: () => fetch(`/api/students/${studentId}/progress${cohortId ? `?cohortId=${cohortId}` : ""}`).then(r => r.json()),
    enabled: !!studentId,
  });
  const { data: cohortRequirements = [] } = useQuery<any[]>({
    queryKey: ["/api/cohorts", cohortId, "requirements"],
    queryFn: () => fetch(`/api/cohorts/${cohortId}/requirements`).then(r => r.json()),
    enabled: !!cohortId,
  });
  const reqMap: Record<string, number> = (cohortRequirements as any[]).reduce((acc, req) => {
    if (req.subcategory) acc[req.subcategory.toLowerCase()] = req.requiredTotal;
    return acc;
  }, {});

  // Mutations
  const lockMutation = useMutation({
    mutationFn: ({ scheduledShiftId, locked }: { scheduledShiftId: string; locked: boolean }) =>
      apiRequest("PATCH", `/api/scheduled-shifts/${scheduledShiftId}/lock`, { locked }),
    onSuccess: (_d, vars) => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/student", studentId] });
      queryClient.invalidateQueries({ queryKey: ["student-progress", studentId] });
      toast({ title: vars.locked ? "Shift Locked" : "Shift Unlocked" });
    },
    onError: () => toast({ title: "Error", description: "Could not update lock status.", variant: "destructive" }),
  });

  const editHoursMutation = useMutation({
    mutationFn: ({ scheduledShiftId, hours }: { scheduledShiftId: string; hours: string }) =>
      apiRequest("PATCH", `/api/scheduled-shifts/${scheduledShiftId}`, { hours }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/student", studentId] });
      queryClient.invalidateQueries({ queryKey: ["student-progress", studentId] });
      setEditingShift(null);
      toast({ title: "Hours Updated" });
    },
    onError: () => toast({ title: "Error", description: "Could not update hours.", variant: "destructive" }),
  });

  const auditMutation = useMutation({
    mutationFn: ({ scheduledShiftId, audited }: { scheduledShiftId: string; audited: boolean }) =>
      apiRequest("PATCH", `/api/scheduled-shifts/${scheduledShiftId}`, {
        documentationAudited: audited,
        documentationAuditedAt: audited ? new Date().toISOString() : null,
      }),
    onSuccess: (_d, vars) => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/student", studentId] });
      toast({ title: vars.audited ? "Shift marked as audited" : "Audit mark removed" });
    },
    onError: () => toast({ title: "Error", description: "Could not update audit status.", variant: "destructive" }),
  });

  const getDocStatus = (shift: any) => {
    if (shift.documentationLocked) return { status: "locked", label: "Locked", color: "purple" };
    if (shift.status === "upcoming") return { status: "upcoming", label: "Upcoming", color: "blue" };
    if (shift.status === "completed" || shift.status === "closed") return { status: "closed", label: "Closed", color: "gray" };
    return { status: "open", label: "Open", color: "green" };
  };

  const calcPct = (val: number, req: number) => req > 0 ? Math.min(100, Math.round((val / req) * 100)) : 0;

  const hourRows = [
    { key: "fieldEMSHours", label: "Field EMS", def: 200 },
    { key: "emergencyDepartmentHours", label: "Emergency Department", def: 72 },
    { key: "icuHours", label: "ICU", def: 24 },
    { key: "laborAndDeliveryHours", label: "Labor & Delivery", def: 12 },
    { key: "orHours", label: "Operating Room", def: 12 },
    { key: "psychHours", label: "Psychiatric", def: 24 },
    { key: "medicalDirectorHours", label: "Medical Director", def: 4 },
    { key: "leadershipHours", label: "Leadership", def: 0 },
    { key: "otherClinicalHours", label: "Other Clinical", def: 0 },
  ];
  const contactRows = [
    { key: "neonateContacts", label: "Neonate (0–30 days)", def: 2 },
    { key: "infantContacts", label: "Infant (1 mo–1 yr)", def: 2 },
    { key: "toddlerContacts", label: "Toddler (1–2 yrs)", def: 2 },
    { key: "schoolAgedContacts", label: "School-Aged (3–12 yrs)", def: 4 },
    { key: "adolescentContacts", label: "Adolescent (13–18 yrs)", def: 4 },
    { key: "adultContacts", label: "Adult (19–64 yrs)", def: 60 },
    { key: "geriatricContacts", label: "Geriatric (65+)", def: 18 },
  ];

  if (!studentId) return null;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => setLocation("/manage-program?tab=cohorts")}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <User className="h-6 w-6 text-blue-600" />
            {student ? `${student.firstName || ""} ${student.lastName || ""}`.trim() || student.name || student.username : "Loading..."}
          </h1>
          <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground flex-wrap">
            {student?.email && <span>{student.email}</span>}
            {cohort && <><span>•</span><span className="flex items-center gap-1"><GraduationCap className="h-3 w-3" />{cohort.name}</span></>}
            {student?.certificationLevel && <><span>•</span><Badge variant="outline">{student.certificationLevel}</Badge></>}
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="shifts"><Calendar className="h-4 w-4 mr-2" />Shifts & Documentation</TabsTrigger>
          <TabsTrigger value="progress"><Activity className="h-4 w-4 mr-2" />Progress</TabsTrigger>
        </TabsList>

        {/* ── Shifts Tab ── */}
        <TabsContent value="shifts" className="mt-4 space-y-3">
          <p className="text-sm text-muted-foreground">
            Click a shift row to audit documentation. {enrolledShifts.length} shift{enrolledShifts.length !== 1 ? "s" : ""} total.
          </p>

          {shiftsLoading ? (
            <div className="text-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto" /></div>
          ) : enrolledShifts.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Calendar className="h-12 w-12 mx-auto mb-3 opacity-40" /><p>No shifts found.</p>
            </div>
          ) : enrolledShifts.map((enrollment: any) => {
            const shift = enrollment.shift || enrollment;
            const docStatus = getDocStatus(enrollment);
            const scheduledShiftId = enrollment.enrollmentId || enrollment.id;
            const isExpanded = expandedShiftId === scheduledShiftId;
            const isLocking = lockMutation.isPending && (lockMutation.variables as any)?.scheduledShiftId === scheduledShiftId;
            const isAuditing = auditMutation.isPending && (auditMutation.variables as any)?.scheduledShiftId === scheduledShiftId;
            const isAudited = !!(enrollment.documentationAudited ?? enrollment.documentation_audited);
            const docsLoading = pcrsLoading || skillsLoading;

            return (
              <Card key={scheduledShiftId} className={`border-l-4 ${
                docStatus.color === "purple" ? "border-l-purple-500" :
                docStatus.color === "green" ? "border-l-green-500" :
                docStatus.color === "blue" ? "border-l-blue-400" : "border-l-gray-300"
              }`}>
                <CardContent className="p-4">
                  {/* Shift Header */}
                  <div className="flex items-start justify-between gap-4">
                    <button className="flex-1 text-left" onClick={() => setExpandedShiftId(isExpanded ? null : scheduledShiftId)}>
                      <div className="flex items-center gap-2 flex-wrap">
                        {isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" /> : <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />}
                        <span className="font-medium">{shift.title || shift.location || "Shift"}</span>
                        <Badge variant="outline" className={
                          docStatus.color === "purple" ? "border-purple-400 text-purple-700 bg-purple-50" :
                          docStatus.color === "green" ? "border-green-400 text-green-700 bg-green-50" :
                          docStatus.color === "blue" ? "border-blue-400 text-blue-700 bg-blue-50" : ""
                        }>
                          {docStatus.color === "purple" ? <Lock className="h-3 w-3 mr-1" /> : <Unlock className="h-3 w-3 mr-1" />}
                          {docStatus.label}
                        </Badge>
                        {shift.shiftType && <Badge variant="secondary" className="text-xs capitalize">{shift.shiftType}</Badge>}
                        {isAudited && (
                          <Badge className="text-xs bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-100">
                            <ClipboardCheck className="h-3 w-3 mr-1" /> Audited
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1 ml-6 flex-wrap">
                        {(shift.date || enrollment.date) && <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{fmtDate(shift.date || enrollment.date)}</span>}
                        <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{enrollment.hours ?? shift.hours ?? 0} hrs</span>
                        {(shift.location || shift.stationName) && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{shift.location || shift.stationName}</span>}
                        {shift.preceptorName && <span className="flex items-center gap-1"><User className="h-3 w-3" />{shift.preceptorName}</span>}
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button size="sm" variant="outline" onClick={() => { setEditingShift({ scheduledShiftId, shift }); setEditHours(String(enrollment.hours ?? shift.hours ?? "")); }}>
                        <Edit className="h-3 w-3 mr-1" /> Edit Hours
                      </Button>
                      {isAudited ? (
                        <Button size="sm" variant="outline" className="text-emerald-700 border-emerald-400 hover:bg-emerald-50" disabled={isAuditing}
                          onClick={() => auditMutation.mutate({ scheduledShiftId, audited: false })}>
                          <ClipboardCheck className="h-3 w-3 mr-1" /> Audited ✓
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" className="text-gray-600 border-gray-300 hover:bg-gray-50" disabled={isAuditing}
                          onClick={() => auditMutation.mutate({ scheduledShiftId, audited: true })}>
                          <ClipboardCheck className="h-3 w-3 mr-1" /> Mark Audited
                        </Button>
                      )}
                      {docStatus.status === "locked" ? (
                        <Button size="sm" variant="outline" className="text-orange-600 border-orange-300 hover:bg-orange-50" disabled={isLocking}
                          onClick={() => lockMutation.mutate({ scheduledShiftId, locked: false })}>
                          <Unlock className="h-3 w-3 mr-1" /> Unlock
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" className="text-purple-600 border-purple-300 hover:bg-purple-50"
                          disabled={docStatus.status === "upcoming" || isLocking}
                          onClick={() => lockMutation.mutate({ scheduledShiftId, locked: true })}>
                          <Lock className="h-3 w-3 mr-1" /> Lock
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Documentation Audit Panel */}
                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t">
                      {isAudited && (
                        <div className="flex items-center gap-2 mb-3 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-3 py-2">
                          <ClipboardCheck className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            Documentation audited{" "}
                            {(enrollment.documentationAuditedAt ?? enrollment.documentation_audited_at)
                              ? `on ${fmt(enrollment.documentationAuditedAt ?? enrollment.documentation_audited_at)}`
                              : ""}
                          </span>
                        </div>
                      )}
                      {docsLoading ? (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600" /> Loading documentation...
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                          {/* PCRs */}
                          <div className="space-y-2">
                            <h5 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1 mb-2">
                              <FileText className="h-3.5 w-3.5" /> PCRs ({shiftPCRs.length})
                            </h5>
                            {shiftPCRs.length === 0 ? (
                              <p className="text-sm text-muted-foreground italic">No PCRs documented</p>
                            ) : shiftPCRs.map((pcr: any, i: number) => (
                              <button key={i} onClick={() => setViewingPCR(pcr)}
                                className="w-full text-left p-2 bg-gray-50 hover:bg-blue-50 rounded border hover:border-blue-300 transition-colors">
                                <div className="text-xs font-medium">
                                  {pcr.patientAge ?? pcr.patient_age ?? "?"} y/o {pcr.patientGender ?? pcr.patient_gender ?? ""}
                                </div>
                                <div className="text-xs text-muted-foreground truncate">{pcr.chiefComplaint ?? pcr.chief_complaint ?? "—"}</div>
                                <div className="text-xs text-muted-foreground mt-0.5">
                                  {fmt(pcr.submittedAt ?? pcr.submitted_at ?? pcr.createdAt)}
                                </div>
                                <div className="text-xs text-blue-600 mt-1">Click to read full PCR →</div>
                              </button>
                            ))}
                          </div>

                          {/* Evaluations */}
                          <div className="space-y-2">
                            <h5 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1 mb-2">
                              <Star className="h-3.5 w-3.5" /> Evaluations ({shiftEvaluations.length})
                            </h5>
                            {shiftEvaluations.length === 0 ? (
                              <p className="text-sm text-muted-foreground italic">No evaluations completed</p>
                            ) : shiftEvaluations.map((ev: any, i: number) => (
                              <button key={i} onClick={() => setViewingEval(ev)}
                                className="w-full text-left p-2 bg-gray-50 hover:bg-blue-50 rounded border hover:border-blue-300 transition-colors">
                                <div className="text-xs font-medium">{ev.preceptorName ?? ev.preceptor_name}</div>
                                {ev.preceptorTitle && <div className="text-xs text-muted-foreground">{ev.preceptorTitle}</div>}
                                <div className="text-xs text-muted-foreground mt-0.5">
                                  Eval date: {fmt(ev.evaluationDate ?? ev.evaluation_date)}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  Submitted: {fmt(ev.completedAt ?? ev.created_at ?? ev.createdAt)}
                                </div>
                                <div className="flex gap-1 mt-1 flex-wrap">
                                  {ev.patientInterview != null && <span className="text-xs bg-blue-100 text-blue-700 px-1 rounded">Interview: {ev.patientInterview}/5</span>}
                                  {ev.clinicalSkills != null && <span className="text-xs bg-blue-100 text-blue-700 px-1 rounded">Skills: {ev.clinicalSkills}/5</span>}
                                </div>
                                <div className="text-xs text-blue-600 mt-1">Click to read full evaluation →</div>
                              </button>
                            ))}
                          </div>

                          {/* Isolated Skills */}
                          <div className="space-y-2">
                            <h5 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1 mb-2">
                              <Stethoscope className="h-3.5 w-3.5" /> Isolated Skills ({shiftSkills.length})
                            </h5>
                            {shiftSkills.length === 0 ? (
                              <p className="text-sm text-muted-foreground italic">No isolated skills documented</p>
                            ) : shiftSkills.map((skill: any, i: number) => (
                              <button key={i} onClick={() => setViewingSkill(skill)}
                                className="w-full text-left p-2 bg-gray-50 hover:bg-blue-50 rounded border hover:border-blue-300 transition-colors">
                                <div className="text-xs font-medium">{skill.skillName ?? skill.skill_name}</div>
                                <Badge variant={skill.competencyLevel === "successful" ? "default" : "destructive"}
                                  className="text-xs mt-0.5 capitalize">{skill.competencyLevel ?? "—"}</Badge>
                                <div className="text-xs text-muted-foreground mt-0.5">
                                  {fmt(skill.submittedAt ?? skill.submitted_at ?? skill.createdAt)}
                                </div>
                                <div className="text-xs text-blue-600 mt-1">Click to read full report →</div>
                              </button>
                            ))}
                          </div>

                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>

        {/* ── Progress Tab ── */}
        <TabsContent value="progress" className="mt-4 space-y-6">
          {progressLoading ? (
            <div className="text-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto" /></div>
          ) : !progressFlat ? (
            <div className="text-center py-12 text-muted-foreground">
              <Activity className="h-12 w-12 mx-auto mb-3 opacity-40" /><p>No progress data found.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-4">
                {[
                  { label: "Total Hours", value: progressFlat.totalHours ?? 0 },
                  { label: "Patient Contacts", value: progressFlat.totalPatientContacts ?? 0 },
                  { label: "Field EMS Hours", value: `${progressFlat.fieldEMSHours ?? 0} / 200` },
                ].map(({ label, value }) => (
                  <Card key={label}><CardContent className="pt-4">
                    <div className="text-xs text-muted-foreground mb-1">{label}</div>
                    <div className="text-2xl font-bold">{value}</div>
                  </CardContent></Card>
                ))}
              </div>

              <Card>
                <CardHeader><CardTitle className="text-base flex items-center gap-2"><Clock className="h-4 w-4" /> Clinical Hours</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {hourRows.map(({ key, label, def }) => {
                    const val = progressFlat[key] ?? 0;
                    const req = reqMap[label.toLowerCase()] ?? (def > 0 ? def : null);
                    return (
                      <div key={key} className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span>{label}</span>
                          <span className="text-muted-foreground">{val}{req ? ` / ${req}` : ""}</span>
                        </div>
                        {req && <Progress value={calcPct(val, req)} className="h-1.5" />}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base flex items-center gap-2"><Users className="h-4 w-4" /> Patient Contacts</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {contactRows.map(({ key, label, def }) => {
                    const val = progressFlat[key] ?? 0;
                    const req = reqMap[label.toLowerCase()] ?? def;
                    return (
                      <div key={key} className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span>{label}</span>
                          <span className="text-muted-foreground">{val} / {req}</span>
                        </div>
                        <Progress value={calcPct(val, req)} className="h-1.5" />
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>
      </Tabs>

      {/* Edit Hours Dialog */}
      <Dialog open={!!editingShift} onOpenChange={(open) => { if (!open) setEditingShift(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Edit className="h-4 w-4" /> Edit Shift Hours</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {editingShift?.shift?.title || editingShift?.shift?.location || "Shift"} — {fmtDate(editingShift?.shift?.date)}
            </p>
            <div className="space-y-1">
              <label className="text-sm font-medium">Hours</label>
              <Input type="number" min="0" max="24" step="0.5" value={editHours} onChange={e => setEditHours(e.target.value)} placeholder="e.g. 12" />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditingShift(null)}>Cancel</Button>
              <Button disabled={!editHours || editHoursMutation.isPending}
                onClick={() => editHoursMutation.mutate({ scheduledShiftId: editingShift.scheduledShiftId, hours: editHours })}>
                {editHoursMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Full Doc Dialogs */}
      {viewingPCR && <PCRDialog pcr={viewingPCR} onClose={() => setViewingPCR(null)} />}
      {viewingEval && <EvalDialog ev={viewingEval} onClose={() => setViewingEval(null)} />}
      {viewingSkill && <SkillDialog skill={viewingSkill} onClose={() => setViewingSkill(null)} />}
    </div>
  );
}
