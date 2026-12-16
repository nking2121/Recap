import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { EvaluationRequest } from "@shared/preceptorEvaluation";
import { useEvaluationLink } from "./use-evaluation-link";

/** The code a student shows their preceptor. Changes to "received" by itself once the preceptor submits. */
export function EvaluationQrDialog({ scheduledShiftId, studentId, onClose }: {
  scheduledShiftId: string;
  studentId: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const { token, link, isError } = useEvaluationLink(scheduledShiftId);

  const { data: request } = useQuery<EvaluationRequest>({
    queryKey: ["/api/evaluation-links", token],
    enabled: !!token,
    staleTime: 0,
    refetchInterval: query => (query.state.data?.submitted ? false : 3000),
    // The check pauses while the phone is locked, so look again as soon as the student is back
    refetchOnWindowFocus: "always",
  });
  const received = !!request?.submitted;

  useEffect(() => {
    if (received) queryClient.invalidateQueries({ queryKey: ["/api/students/preceptor-evaluations", studentId] });
  }, [received, queryClient, studentId]);

  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="max-w-md max-h-[95vh] overflow-y-auto text-center">
        {received ? (
          <div className="space-y-4 py-4">
            <CheckCircle className="h-16 w-16 text-green-600 mx-auto" />
            <DialogTitle>Evaluation received</DialogTitle>
            <DialogDescription>You'll be able to see it once your program has reviewed it.</DialogDescription>
            <Button onClick={onClose}>Done</Button>
          </div>
        ) : (
          <>
            <DialogHeader className="sm:text-center">
              <DialogTitle>Have your preceptor scan this code</DialogTitle>
              <DialogDescription>
                They point their phone's camera at it and the evaluation opens. They don't need a login or an app.
              </DialogDescription>
            </DialogHeader>
            {isError ? (
              <p className="py-10 text-destructive">The code could not be loaded. Please close this and try again.</p>
            ) : !link ? (
              <Loader2 className="h-8 w-8 my-24 animate-spin mx-auto text-muted-foreground" />
            ) : (
              <>
                <div className="bg-white p-4 rounded-lg border mx-auto w-full max-w-[320px]">
                  <QRCodeSVG value={link} size={288} className="w-full h-auto" title="Evaluation QR code" />
                </div>
                <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> Waiting for your preceptor to submit
                </p>
                <Button variant="link" className="whitespace-normal" onClick={() => { window.location.href = `${link}?device=student`; }}>
                  Preceptor can't scan? Complete it on this device
                </Button>
              </>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
