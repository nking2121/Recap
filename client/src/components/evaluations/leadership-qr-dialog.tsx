import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiRequest } from "@/lib/queryClient";
import type { LeadershipRequest } from "@shared/leadershipEvaluation";

export const leadershipEvaluationsKey = (scheduledShiftId: string) => ["/api/scheduled-shifts", scheduledShiftId, "leadership-evaluations"];

/** The code a student shows their preceptor after leading a call. Each call gets its own code. */
export function LeadershipQrDialog({ scheduledShiftId, onClose }: { scheduledShiftId: string; onClose: () => void }) {
  const queryClient = useQueryClient();
  // A used code is never shown again, so always ask the server for the current one
  const { data: token, isError } = useQuery<string>({
    queryKey: ["leadership-link", scheduledShiftId],
    queryFn: async () => (await (await apiRequest("POST", `/api/scheduled-shifts/${scheduledShiftId}/leadership-link`)).json()).token,
    staleTime: 0,
    gcTime: 0,
  });
  const link = token && `${window.location.origin}/leadership-eval/${token}`;

  const { data: request } = useQuery<LeadershipRequest>({
    queryKey: ["/api/leadership-links", token],
    enabled: !!token,
    staleTime: 0,
    refetchInterval: query => (query.state.data?.submitted ? false : 3000),
    refetchOnWindowFocus: "always",
  });
  const received = !!request?.submitted;

  useEffect(() => {
    if (received) queryClient.invalidateQueries({ queryKey: leadershipEvaluationsKey(scheduledShiftId) });
  }, [received, queryClient, scheduledShiftId]);

  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[95vh] max-w-md overflow-y-auto text-center">
        {received ? (
          <div className="space-y-4 py-4">
            <CheckCircle className="mx-auto h-16 w-16 text-green-600" />
            <DialogTitle>Leadership evaluation received</DialogTitle>
            <DialogDescription>It's saved to this shift. Lead another call? Open a new code from My Shifts.</DialogDescription>
            <Button onClick={onClose}>Done</Button>
          </div>
        ) : (
          <>
            <DialogHeader className="sm:text-center">
              <DialogTitle>Leadership Call Evaluation</DialogTitle>
              <DialogDescription>
                Have your preceptor scan this code with their phone's camera. The evaluation for this call opens. They don't need a login or an app.
              </DialogDescription>
            </DialogHeader>
            {isError ? (
              <p className="py-10 text-destructive">The code could not be loaded. Please close this and try again.</p>
            ) : !link ? (
              <Loader2 className="mx-auto my-24 h-8 w-8 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="mx-auto w-full max-w-[320px] rounded-lg border bg-white p-4">
                  <QRCodeSVG value={link} size={288} className="h-auto w-full" title="Leadership evaluation QR code" />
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
