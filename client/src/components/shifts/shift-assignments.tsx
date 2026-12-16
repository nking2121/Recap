import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface ShiftSignup {
  scheduledShiftId: string;
  studentId: string;
  name: string;
  /** Signed up through a window that requires the program's approval */
  needsApproval: boolean;
  unit: string | null;
  startTime: string | null;
  endTime: string | null;
  preceptorName: string | null;
  preceptorEmail: string | null;
}

type Assignment = { unit: string; startTime: string; endTime: string; preceptorName: string; preceptorEmail: string };

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

/** The end time that keeps the shift's usual length when a student starts at a different time */
function endTimeFor(startTime: string, shift: { startTime: string; endTime: string }): string {
  const length = toMinutes(shift.endTime) - toMinutes(shift.startTime);
  const end = (toMinutes(startTime) + length + 2 * 1440) % 1440;
  return `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
}

/** Lets the clinical coordinator enter the unit, times and preceptor the site gave each student */
export function ShiftAssignments({ shift, signups, slots }: { shift: any; signups: ShiftSignup[]; slots: number }) {
  // Only unsaved edits live here, so a background refresh never wipes what is being typed
  const [edits, setEdits] = useState<Record<string, Partial<Assignment>>>({});
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const valueOf = (signup: ShiftSignup): Assignment => ({
    unit: signup.unit ?? "",
    startTime: signup.startTime ?? "",
    endTime: signup.endTime ?? "",
    preceptorName: signup.preceptorName ?? "",
    preceptorEmail: signup.preceptorEmail ?? "",
    ...edits[signup.scheduledShiftId],
  });
  const edit = (signup: ShiftSignup, change: Partial<Assignment>) =>
    setEdits(current => ({ ...current, [signup.scheduledShiftId]: { ...current[signup.scheduledShiftId], ...change } }));

  const changed = signups.filter(signup => edits[signup.scheduledShiftId]);
  const incomplete = changed.some(signup => {
    const { startTime, endTime } = valueOf(signup);
    return Boolean(startTime) !== Boolean(endTime);
  });

  const badEmail = changed.some(signup => {
    const email = valueOf(signup).preceptorEmail.trim();
    return email !== "" && !/^\S+@\S+\.\S+$/.test(email);
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PATCH", `/api/admin/shifts/${shift.id}/assignments`, {
        assignments: changed.map(signup => ({ scheduledShiftId: signup.scheduledShiftId, ...valueOf(signup) })),
      });
      await queryClient.invalidateQueries({ queryKey: ["/api/admin/shifts"] });
    },
    onSuccess: () => {
      setEdits({});
      toast({ title: "Assignments Saved", description: "Students can now see their assignments." });
    },
    onError: (error: Error) => {
      toast({ title: "Assignments Not Saved", description: error.message, variant: "destructive" });
    },
  });

  const approvalMutation = useMutation({
    mutationFn: async ({ scheduledShiftId, decision }: { scheduledShiftId: string; decision: "approve" | "decline" }) => {
      await apiRequest("POST", `/api/admin/scheduled-shifts/${scheduledShiftId}/${decision}`);
    },
    onSuccess: (_data, { decision }) =>
      toast(decision === "approve"
        ? { title: "Signup Approved", description: "The student can now see the shift is theirs." }
        : { title: "Signup Declined", description: "The slot is open again." }),
    onError: (error: Error) =>
      toast({ title: "Not Saved", description: errorMessage(error), variant: "destructive" }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["/api/admin/shifts"] }),
  });

  return (
    <div className="rounded-md border bg-muted/50 p-3 text-sm">
      <div className="font-medium">Students signed up ({signups.length} of {slots})</div>
      {signups.length === 0 ? (
        <p className="mt-1 text-muted-foreground">No one has signed up yet.</p>
      ) : (
        <>
          <p className="mt-1 text-muted-foreground">
            Enter the unit, times and preceptor the site assigned to each student.
          </p>
          <div className="mt-3 space-y-3">
            {signups.map(signup => {
              const value = valueOf(signup);
              if (signup.needsApproval) {
                return (
                  <div key={signup.scheduledShiftId} className="flex items-center justify-between gap-3 rounded-md border bg-background p-3">
                    <span><span className="font-medium">{signup.name}</span> needs approval</span>
                    <div className="flex gap-2">
                      <Button type="button" size="sm" disabled={approvalMutation.isPending}
                        onClick={() => approvalMutation.mutate({ scheduledShiftId: signup.scheduledShiftId, decision: "approve" })}>
                        Approve
                      </Button>
                      <Button type="button" size="sm" variant="outline" disabled={approvalMutation.isPending}
                        onClick={() => {
                          if (window.confirm(`Decline ${signup.name}'s signup? The slot opens up again.`)) {
                            approvalMutation.mutate({ scheduledShiftId: signup.scheduledShiftId, decision: "decline" });
                          }
                        }}>
                        Decline
                      </Button>
                    </div>
                  </div>
                );
              }
              return (
                <fieldset key={signup.scheduledShiftId} className="rounded-md border bg-background p-3">
                  <legend className="px-1 font-medium">{signup.name}</legend>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="space-y-1 text-xs text-muted-foreground">
                      Unit
                      <Input
                        aria-label={`Unit for ${signup.name}`}
                        className="text-foreground"
                        value={value.unit}
                        onChange={e => edit(signup, { unit: e.target.value })}
                      />
                    </label>
                    <label className="space-y-1 text-xs text-muted-foreground">
                      Start
                      <Input
                        aria-label={`Start time for ${signup.name}`}
                        className="text-foreground"
                        type="time"
                        value={value.startTime}
                        onChange={e => edit(signup, {
                          startTime: e.target.value,
                          endTime: e.target.value ? endTimeFor(e.target.value, shift) : "",
                        })}
                      />
                    </label>
                    <label className="space-y-1 text-xs text-muted-foreground">
                      End
                      <Input
                        aria-label={`End time for ${signup.name}`}
                        className="text-foreground"
                        type="time"
                        value={value.endTime}
                        onChange={e => edit(signup, { endTime: e.target.value })}
                      />
                    </label>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <label className="space-y-1 text-xs text-muted-foreground">
                      Preceptor name
                      <Input
                        aria-label={`Preceptor name for ${signup.name}`}
                        className="text-foreground"
                        value={value.preceptorName}
                        onChange={e => edit(signup, { preceptorName: e.target.value })}
                      />
                    </label>
                    <label className="space-y-1 text-xs text-muted-foreground">
                      Preceptor email
                      <Input
                        aria-label={`Preceptor email for ${signup.name}`}
                        className="text-foreground"
                        type="email"
                        value={value.preceptorEmail}
                        onChange={e => edit(signup, { preceptorEmail: e.target.value })}
                      />
                    </label>
                  </div>
                </fieldset>
              );
            })}
          </div>
          <div className="mt-3 flex items-center justify-end gap-3">
            {incomplete && <span className="text-destructive">Enter both a start and an end time.</span>}
            {badEmail && <span className="text-destructive">Enter a valid preceptor email.</span>}
            <Button
              type="button"
              size="sm"
              onClick={() => saveMutation.mutate()}
              disabled={changed.length === 0 || incomplete || badEmail || saveMutation.isPending}
            >
              {saveMutation.isPending ? "Saving..." : "Save Assignments"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
