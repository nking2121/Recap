import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock, Crown, Lock, QrCode } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SectionBar } from "@/components/shifts/section-bar";
import { pathologyLabel } from "@shared/pathologies";
import type { LeadershipEvaluationSummary } from "@shared/leadershipEvaluation";
import { LeadershipQrDialog, leadershipEvaluationsKey } from "./leadership-qr-dialog";

/** On a Capstone shift: one Leadership Call Evaluation for each call the student led */
export function LeadershipCallsSection({ scheduledShiftId, upcoming, docOpen, closedLabel }: {
  scheduledShiftId: string;
  upcoming: boolean;
  docOpen: boolean;
  /** Why no new evaluation can be added, once documentation has closed */
  closedLabel?: string;
}) {
  const [showingCode, setShowingCode] = useState(false);
  const { data: evaluations = [], isLoading } = useQuery<LeadershipEvaluationSummary[]>({
    queryKey: leadershipEvaluationsKey(scheduledShiftId),
    refetchOnMount: "always",
  });
  const passedAls = evaluations.filter(evaluation => evaluation.passed && evaluation.callType === "ALS").length;

  return (
    <div>
      <SectionBar icon={Crown} title="Leadership Call Evaluations" color="blue">
        {upcoming ? (
          <Button size="sm" disabled><Clock className="mr-2 h-4 w-4" />Available During Shift</Button>
        ) : docOpen ? (
          <Button size="sm" onClick={() => setShowingCode(true)}><QrCode className="mr-2 h-4 w-4" />New Leadership Eval</Button>
        ) : (
          <Button size="sm" disabled><Lock className="mr-2 h-4 w-4" />{closedLabel ?? "Documentation Closed"}</Button>
        )}
      </SectionBar>

      {isLoading ? null : evaluations.length === 0 ? (
        <p className="rounded-lg border-2 border-dashed border-slate-200 p-5 text-center text-sm text-slate-500">
          {upcoming
            ? "After you lead a call on this shift, show your preceptor a code to evaluate it."
            : docOpen
            ? "No leadership calls yet. After each call you lead, tap New Leadership Eval and have your preceptor scan the code."
            : "No leadership calls were evaluated on this shift."}
        </p>
      ) : (
        <div className="space-y-2">
          <p className="text-sm text-slate-600">
            {passedAls} successful ALS team lead{passedAls === 1 ? "" : "s"} on this shift count toward your Capstone requirement.
          </p>
          {evaluations.map((evaluation, index) => (
            <div key={evaluation.id} className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-semibold text-slate-900">
                  Call {index + 1}: {evaluation.callType} • {evaluation.patientTypes.map(pathologyLabel).join(", ")}
                </p>
                <p className="text-xs text-slate-500">
                  Evaluated by {evaluation.preceptorName}
                </p>
                {evaluation.comments && <p className="pt-1 text-sm text-slate-700">{evaluation.comments}</p>}
              </div>
              <Badge className={evaluation.passed ? "shrink-0 bg-green-600 hover:bg-green-600" : "shrink-0"} variant={evaluation.passed ? "default" : "destructive"}>
                {evaluation.passed ? "Successful" : "Unsuccessful"}
              </Badge>
            </div>
          ))}
        </div>
      )}

      {showingCode && <LeadershipQrDialog scheduledShiftId={scheduledShiftId} onClose={() => setShowingCode(false)} />}
    </div>
  );
}
