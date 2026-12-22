import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FileText, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { callTimeLabel } from "@shared/shiftPolicies";
import { describeAge } from "@shared/patientAge";
import { readVitals } from "@shared/vitalSigns";

// Read-only view of a whole PCR, for admins and for students once documentation is closed.

const fmt = (dateStr: string | null | undefined) => {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleString("en-US", {
      month: "short", day: "numeric", year: "numeric",
      hour: "numeric", minute: "2-digit",
    });
  } catch { return dateStr; }
};

/**
 * reviewer: an admin, who can write feedback on the narrative.
 * student: the student, who reads that feedback; opening it marks it as read.
 */
export function PCRViewDialog({ pcr, shiftType, onClose, mode = "student" }: { pcr: any; shiftType?: string; onClose: () => void; mode?: "reviewer" | "student" }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [savedNotes, setSavedNotes] = useState<string>(pcr.reviewNotes ?? "");
  const [draft, setDraft] = useState<string>(pcr.reviewNotes ?? "");
  const [reviewedAt, setReviewedAt] = useState<string | null>(pcr.reviewedAt ?? null);

  const refreshLists = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/pcrs"] });
    queryClient.invalidateQueries({ queryKey: [`/api/students/${pcr.studentId}/pcr-feedback`] });
  };

  const save = useMutation({
    mutationFn: async (reviewNotes: string) =>
      (await apiRequest("PUT", `/api/patient-care-reports/${pcr.id}/review`, { reviewNotes })).json(),
    onSuccess: (row: any) => {
      setSavedNotes(row.reviewNotes ?? "");
      setDraft(row.reviewNotes ?? "");
      setReviewedAt(row.reviewedAt ?? null);
      refreshLists();
      toast({ title: row.reviewNotes ? "Feedback saved" : "Feedback removed", description: row.reviewNotes ? "The student will see it on their dashboard." : undefined });
    },
    onError: (error: Error) => toast({ title: "Feedback not saved", description: errorMessage(error), variant: "destructive" }),
  });

  // The student has now read this feedback
  useEffect(() => {
    if (mode !== "student" || !pcr.reviewNotes || pcr.reviewSeenAt) return;
    apiRequest("POST", `/api/patient-care-reports/${pcr.id}/review-seen`).then(refreshLists).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pcr.id]);

  const vitalSets = readVitals(pcr.vitalSigns ?? pcr.vital_signs);

  // interventions is keyed by id: { "id": { category, type, details: {} } }
  const interventionsObj = pcr.interventions ?? {};
  const interventionList = Object.values(interventionsObj) as any[];

  // medications is keyed by id: { "id": { type, medication, dose, route, location, form, tablets, nostril, duration } }
  const medicationsObj = pcr.medications ?? {};
  const medicationList = Object.values(medicationsObj) as any[];

  const hasVitals = vitalSets.length > 0;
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
              {pcr.callTime && (
                <div className="col-span-2"><span className="text-muted-foreground">{callTimeLabel(shiftType)}:</span> {pcr.callTime}</div>
              )}
              <div><span className="text-muted-foreground">Age:</span> {describeAge(pcr)}</div>
              <div><span className="text-muted-foreground">Gender:</span> {pcr.patientGender ?? pcr.patient_gender ?? "—"}</div>
              <div className="col-span-2"><span className="text-muted-foreground">Chief Complaint:</span> {pcr.chiefComplaint ?? pcr.chief_complaint ?? "—"}</div>
              {(pcr.patientDisposition ?? pcr.patient_disposition) && (
                <div><span className="text-muted-foreground">Disposition:</span> {pcr.patientDisposition ?? pcr.patient_disposition}</div>
              )}
              {pcr.transportDestination && (
                <div><span className="text-muted-foreground">{shiftType === "clinical" ? "Unit or Facility" : "Transport To"}:</span> {pcr.transportDestination}</div>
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
                {vitalSets.map(v => {
                  const val = (x: any) => (x !== undefined && x !== null && x !== "") ? x : "—";
                  return (
                    <div key={v.id} className="bg-gray-50 rounded p-3 border">
                      <div className="text-xs font-semibold text-navy-900 mb-2">{v.time ? `@ ${v.time}` : "Vitals"}</div>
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
                      <div className="font-medium">
                        {item.type || item.name || "—"}
                        {item.successful === false && <span className="ml-2 text-red-600">(Unsuccessful)</span>}
                      </div>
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

          {/* Narrative feedback: written by an admin, read by the student */}
          {mode === "reviewer" ? (
            <>
              <Separator />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2 flex items-center gap-1">
                  <MessageSquare className="h-3.5 w-3.5" /> Narrative Feedback for the Student
                </h4>
                <Textarea
                  value={draft}
                  onChange={e => setDraft(e.target.value)}
                  placeholder="How could the student improve this narrative?"
                  rows={4}
                  maxLength={5000}
                  aria-label="Narrative feedback"
                />
                <div className="flex items-center justify-between mt-2 gap-2">
                  <span className="text-xs text-muted-foreground">
                    {savedNotes
                      ? `Saved ${fmt(reviewedAt)}${pcr.reviewSeenAt && savedNotes === (pcr.reviewNotes ?? "") ? " • read by the student" : ""}`
                      : "The student is notified when you save feedback."}
                  </span>
                  <div className="flex gap-2">
                    {savedNotes && (
                      <Button size="sm" variant="ghost" disabled={save.isPending} onClick={() => save.mutate("")}>Remove</Button>
                    )}
                    <Button size="sm" disabled={save.isPending || !draft.trim() || draft.trim() === savedNotes}
                      onClick={() => save.mutate(draft)}>
                      {save.isPending ? "Saving..." : savedNotes ? "Update Feedback" : "Save Feedback"}
                    </Button>
                  </div>
                </div>
              </div>
            </>
          ) : pcr.reviewNotes ? (
            <>
              <Separator />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-amber-700 mb-2 flex items-center gap-1">
                  <MessageSquare className="h-3.5 w-3.5" /> Narrative Feedback
                </h4>
                <div className="bg-amber-50 border border-amber-200 rounded p-3">
                  <p className="text-sm whitespace-pre-wrap leading-relaxed text-gray-900">{pcr.reviewNotes}</p>
                  <p className="text-xs text-muted-foreground mt-2">
                    {pcr.reviewerName ? `From ${pcr.reviewerName} • ` : ""}{fmt(pcr.reviewedAt)}
                  </p>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
