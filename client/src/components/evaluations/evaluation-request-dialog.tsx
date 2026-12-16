import { Copy, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { formatShiftDate } from "@/lib/shift-dates";
import type { UnevaluatedShift } from "@shared/preceptorEvaluation";
import { useEvaluationLink } from "./use-evaluation-link";

export type EvaluationRequestShift = Pick<
  UnevaluatedShift,
  "scheduledShiftId" | "studentName" | "site" | "shiftDate" | "preceptorName" | "preceptorEmail"
>;

/** For an admin to send a preceptor the link when a shift ended without an evaluation */
export function EvaluationRequestDialog({ shift, onClose }: { shift: EvaluationRequestShift; onClose: () => void }) {
  const { toast } = useToast();
  const { link, isError } = useEvaluationLink(shift.scheduledShiftId);
  const date = formatShiftDate(shift.shiftDate);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link!);
      toast({ title: "Link copied" });
    } catch {
      toast({ title: "Could not copy", description: "Select the link and copy it instead.", variant: "destructive" });
    }
  };

  const subject = `Evaluation needed: ${shift.studentName}, ${date}`;
  const body = [
    `Hello${shift.preceptorName ? ` ${shift.preceptorName}` : ""},`,
    `Thank you for precepting ${shift.studentName} on ${date} at ${shift.site}. We have not received an evaluation for this shift.`,
    `Please complete it here. No login is needed:\r\n${link}`,
    "Thank you",
  ].join("\r\n\r\n");
  const mailto = `mailto:${encodeURIComponent(shift.preceptorEmail ?? "")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Request Evaluation</DialogTitle>
          <DialogDescription>{shift.studentName} • {date} • {shift.site}</DialogDescription>
        </DialogHeader>
        <p className="text-sm">
          <span className="text-muted-foreground">Preceptor: </span>
          {[shift.preceptorName, shift.preceptorEmail].filter(Boolean).join(" • ") || "None assigned"}
        </p>
        {isError ? (
          <p className="text-sm text-destructive">The link could not be loaded. Please close this and try again.</p>
        ) : (
          <>
            <Input readOnly value={link ?? "Loading..."} aria-label="Evaluation link" onFocus={e => e.target.select()} />
            <div className="flex justify-end gap-2">
              <Button variant="outline" disabled={!link} onClick={copy}><Copy className="h-4 w-4 mr-2" />Copy Link</Button>
              {link && <Button asChild><a href={mailto}><Mail className="h-4 w-4 mr-2" />Email Preceptor</a></Button>}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
