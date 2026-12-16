import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { EvaluationDetails } from "./evaluation-details";

const when = (date: string) =>
  new Date(date).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

const SUBMITTED_FROM: Record<string, string> = {
  link: "from the preceptor's link or QR code",
  student_device: "on the student's device",
};

/** An admin reads the evaluation here and decides when the student can see it */
export function EvaluationReviewDialog({ evaluation, studentName, onClose }: {
  evaluation: any;
  studentName?: string;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const review = useMutation({
    mutationFn: (reviewed: boolean) =>
      apiRequest("PATCH", `/api/admin/preceptor-evaluations/${evaluation.id}/review`, { reviewedBy: reviewed ? user!.id : null }),
    onSuccess: (_response, reviewed) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/preceptor-evaluations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/students", evaluation.studentId, "preceptor-evaluations"] });
      toast({ title: reviewed ? "Reviewed. The student can now see this evaluation." : "Hidden from the student" });
      onClose();
    },
    onError: (error: Error) => toast({ title: "Could not save", description: errorMessage(error), variant: "destructive" }),
  });

  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Preceptor Evaluation{studentName && `: ${studentName}`}</DialogTitle>
          <DialogDescription>
            {[evaluation.preceptorName, evaluation.preceptorTitle, evaluation.preceptorEmail].filter(Boolean).join(" • ")}
            <br />
            Submitted {when(evaluation.completedAt ?? evaluation.createdAt)} {SUBMITTED_FROM[evaluation.submittedVia]}
            {evaluation.preceptorSignature && <><br />Signed: {evaluation.preceptorSignature}</>}
          </DialogDescription>
        </DialogHeader>

        {evaluation.contactCoordinator && (
          <div className="flex items-start gap-2 p-3 bg-red-50 rounded border border-red-200 text-sm text-red-800">
            <Phone className="h-4 w-4 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">The preceptor asked to be contacted: {evaluation.coordinatorPhoneNumber || "no phone number given"}</p>
              <p>The student never sees this request.</p>
            </div>
          </div>
        )}

        <EvaluationDetails evaluation={evaluation} />

        <div className="flex items-center justify-between gap-3 border-t pt-4">
          <p className="text-sm text-muted-foreground">
            {evaluation.reviewedAt ? `Reviewed ${when(evaluation.reviewedAt)}. The student can see this.` : "The student can't see this yet."}
          </p>
          {evaluation.reviewedAt ? (
            <Button variant="outline" disabled={review.isPending} onClick={() => review.mutate(false)}>
              <EyeOff className="h-4 w-4 mr-2" />Hide from Student
            </Button>
          ) : (
            <Button disabled={review.isPending} onClick={() => review.mutate(true)}>
              <Eye className="h-4 w-4 mr-2" />Mark Reviewed
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
