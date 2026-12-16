import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ClipboardCheck, Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatShiftDate, shiftHasEnded } from "@/lib/shift-dates";
import type { UnevaluatedShift } from "@shared/preceptorEvaluation";
import { EvaluationRequestDialog } from "./evaluation-request-dialog";
import { EvaluationReviewDialog } from "./evaluation-review-dialog";

/** Evaluations an admin still has to review, and shifts that ended without one */
export function AdminEvaluationsCard() {
  const [reviewing, setReviewing] = useState<any>(null);
  const [requesting, setRequesting] = useState<UnevaluatedShift | null>(null);

  const { data, isError } = useQuery<{ toReview: any[]; unevaluated: UnevaluatedShift[] }>({
    queryKey: ["/api/admin/preceptor-evaluations"],
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });
  const toReview = data?.toReview ?? [];
  const missing = (data?.unevaluated ?? []).filter(s => shiftHasEnded(s.shiftDate, s.startTime, s.endTime));

  const row = "flex items-center justify-between gap-3 p-3 border rounded";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <ClipboardCheck className="w-5 h-5 mr-2 text-blue-600" />
          Preceptor Evaluations
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isError ? (
          <p className="text-sm text-destructive">Evaluations could not be loaded.</p>
        ) : data && (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="space-y-2">
              <h3 className="text-sm font-semibold flex items-center gap-2">Awaiting Your Review <Badge variant="secondary">{toReview.length}</Badge></h3>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {toReview.length === 0 && <p className="text-sm text-muted-foreground">Nothing to review</p>}
                {toReview.map(evaluation => (
                  <div key={evaluation.id} className={row}>
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{evaluation.studentName}</p>
                      <p className="text-xs text-muted-foreground">{formatShiftDate(evaluation.shiftDate)} • {evaluation.site} • by {evaluation.preceptorName}</p>
                      {evaluation.contactCoordinator && (
                        <p className="text-xs text-red-600 flex items-center gap-1 mt-0.5"><Phone className="h-3 w-3" />Asked to be contacted</p>
                      )}
                    </div>
                    <Button size="sm" onClick={() => setReviewing(evaluation)}>Review</Button>
                  </div>
                ))}
              </div>
            </section>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold flex items-center gap-2">Missing Evaluation <Badge variant="secondary">{missing.length}</Badge></h3>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {missing.length === 0 && <p className="text-sm text-muted-foreground">Every finished shift has an evaluation</p>}
                {missing.map(shift => (
                  <div key={shift.scheduledShiftId} className={row}>
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{shift.studentName}</p>
                      <p className="text-xs text-muted-foreground">{formatShiftDate(shift.shiftDate)} • {shift.site} • {shift.preceptorName ?? "No preceptor assigned"}</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => setRequesting(shift)}>Request</Button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </CardContent>
      {reviewing && <EvaluationReviewDialog evaluation={reviewing} studentName={reviewing.studentName} onClose={() => setReviewing(null)} />}
      {requesting && <EvaluationRequestDialog shift={requesting} onClose={() => setRequesting(null)} />}
    </Card>
  );
}
