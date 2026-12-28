import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle, Crown, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { pathologyLabel } from "@shared/pathologies";
import { LEADERSHIP_QUESTIONS, type LeadershipEvaluationSummary } from "@shared/leadershipEvaluation";
import { leadershipEvaluationsKey } from "./leadership-qr-dialog";

function ResultBadge({ passed }: { passed: boolean }) {
  return (
    <Badge variant={passed ? "default" : "destructive"} className={`text-xs ${passed ? "bg-green-600 hover:bg-green-600" : ""}`}>
      {passed ? "Successful" : "Unsuccessful"}
    </Badge>
  );
}

/** For admins reviewing a Capstone shift: the ACLS (leadership) calls the student led, each one opening in full */
export function LeadershipCallsReview({ scheduledShiftId, studentName }: { scheduledShiftId: string; studentName?: string }) {
  const [viewing, setViewing] = useState<{ evaluation: LeadershipEvaluationSummary; number: number } | null>(null);
  const { data: evaluations = [], isLoading } = useQuery<LeadershipEvaluationSummary[]>({
    queryKey: leadershipEvaluationsKey(scheduledShiftId),
  });
  const passedAls = evaluations.filter(evaluation => evaluation.passed && evaluation.callType === "ALS").length;

  return (
    <div className="space-y-2">
      <h5 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1 mb-2">
        <Crown className="h-3.5 w-3.5" /> ACLS Calls ({evaluations.length})
      </h5>
      {isLoading ? null : evaluations.length === 0 ? (
        <p className="text-sm text-muted-foreground italic">No leadership calls evaluated</p>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">{passedAls} successful ALS team lead{passedAls === 1 ? "" : "s"}</p>
          {evaluations.map((evaluation, index) => (
            <button key={evaluation.id} onClick={() => setViewing({ evaluation, number: index + 1 })}
              className="w-full text-left p-2 bg-gray-50 hover:bg-slate-50 rounded border hover:border-slate-300 transition-colors">
              <div className="text-xs font-medium">Call {index + 1}: {evaluation.callType}</div>
              <div className="text-xs text-muted-foreground truncate">{evaluation.patientTypes.map(pathologyLabel).join(", ")}</div>
              <div className="text-xs text-muted-foreground mt-0.5">Evaluated by {evaluation.preceptorName}</div>
              <div className="mt-1"><ResultBadge passed={evaluation.passed} /></div>
              <div className="text-xs text-navy-800 mt-1">Click to read full evaluation →</div>
            </button>
          ))}
        </>
      )}

      {viewing && (
        <Dialog open onOpenChange={open => !open && setViewing(null)}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Crown className="h-5 w-5" /> Leadership Call {viewing.number}
              </DialogTitle>
              <DialogDescription>{studentName ? `${studentName} • ` : ""}{viewing.evaluation.callType} call</DialogDescription>
            </DialogHeader>
            <LeadershipEvaluationDetails evaluation={viewing.evaluation} />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function LeadershipEvaluationDetails({ evaluation }: { evaluation: LeadershipEvaluationSummary }) {
  return (
    <div className="space-y-4 text-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="font-semibold text-slate-900">Result</span>
        <ResultBadge passed={evaluation.passed} />
      </div>

      <div className="space-y-1">
        <p className="font-semibold text-slate-900">Patient type</p>
        <p className="text-slate-700">{evaluation.patientTypes.map(pathologyLabel).join(", ") || "—"}</p>
      </div>

      <div className="space-y-2">
        <p className="font-semibold text-slate-900">Team leader questions</p>
        {LEADERSHIP_QUESTIONS.map(question => {
          const yes = evaluation.answers[question.name];
          return (
            <div key={question.name} className="flex items-start justify-between gap-3 rounded border border-slate-200 p-2">
              <span className="text-slate-700">{question.label}</span>
              <span className={`flex shrink-0 items-center gap-1 font-semibold ${yes ? "text-green-700" : "text-red-700"}`}>
                {yes ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}{yes ? "Yes" : "No"}
              </span>
            </div>
          );
        })}
      </div>

      {evaluation.comments && (
        <div className="space-y-1">
          <p className="font-semibold text-slate-900">Comments</p>
          <p className="whitespace-pre-wrap text-slate-700">{evaluation.comments}</p>
        </div>
      )}

      <div className="space-y-1 border-t pt-3">
        <p className="font-semibold text-slate-900">Preceptor</p>
        <p className="text-slate-700">{evaluation.preceptorName}</p>
        {evaluation.preceptorEmail && <p className="text-slate-700">{evaluation.preceptorEmail}</p>}
        <p className="text-slate-700">Signed: <span className="italic">{evaluation.preceptorSignature}</span></p>
        <p className="text-xs text-slate-500">
          {evaluation.submittedVia === "student_device" ? "Filled out on the student's phone" : "Filled out on the preceptor's phone"}
        </p>
      </div>
    </div>
  );
}
