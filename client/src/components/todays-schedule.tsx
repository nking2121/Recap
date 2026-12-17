import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Calendar, ChevronRight, ClipboardCheck, type LucideIcon } from "lucide-react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ShiftSignup } from "@/components/shifts/shift-assignments";
import { useLabSessions } from "@/hooks/use-lab-sessions";

interface ShiftToday {
  id: string;
  title: string;
  site: string;
  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  shiftType: string;
  studentSlots: number | null;
  signups: ShiftSignup[];
}

/** Today's student shifts and labs. Each one opens on the calendar it is managed from. */
export function TodaysSchedule() {
  const shifts = useQuery<ShiftToday[]>({
    queryKey: ["/api/admin/shifts"],
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });
  const labs = useLabSessions();

  const today = format(new Date(), "yyyy-MM-dd");
  const isToday = ({ date }: { date: string }) => date.slice(0, 10) === today;
  const byStart = (a: { startTime: string }, b: { startTime: string }) => a.startTime.localeCompare(b.startTime);
  const shiftsToday = shifts.data?.filter(shift => isToday(shift) && shift.shiftType !== "lab").sort(byStart);
  const labsToday = labs.data?.filter(isToday).sort(byStart);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <ScheduleCard title="Student Schedule" icon={Calendar} iconClass="text-blue-600" noun="shift" count={shiftsToday?.length} failed={shifts.isError}>
        {shiftsToday?.map(({ signups, ...shift }) => {
          const slots = shift.studentSlots || 1;
          return (
            <ScheduleRow key={shift.id} href={`/admin-shift-calendar?shift=${shift.id}`} look="border-blue-500 bg-blue-50 hover:bg-blue-100">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-sm">{shift.startTime} - {shift.endTime} • {shift.title}</p>
                {shift.site !== shift.title && <p className="text-xs text-muted-foreground">{shift.site}</p>}
                {signups.length === 0 && <p className="text-xs text-blue-700">No one signed up</p>}
                {signups.map(signup => (
                  <p key={signup.scheduledShiftId} className="text-xs text-blue-700">
                    {[
                      signup.name,
                      signup.unit,
                      signup.startTime && `${signup.startTime} - ${signup.endTime}`,
                      signup.needsApproval && "needs approval",
                    ].filter(Boolean).join(" • ")}
                  </p>
                ))}
              </div>
              <Badge className="shrink-0 bg-blue-600">{signups.length >= slots ? "Full" : `${signups.length} of ${slots} filled`}</Badge>
            </ScheduleRow>
          );
        })}
      </ScheduleCard>

      <ScheduleCard title="Lab Shift Schedule" icon={ClipboardCheck} iconClass="text-green-600" noun="lab" count={labsToday?.length} failed={labs.isError}>
        {labsToday?.map(lab => (
          <ScheduleRow key={lab.id} href={`/lab-session-scheduling?session=${lab.id}`} look="border-green-500 bg-green-50 hover:bg-green-100">
            <div className="min-w-0 flex-1">
              <p className="font-medium text-sm">{lab.startTime} - {lab.endTime} • {lab.cohortName ?? lab.title}</p>
              <p className="text-xs text-green-700">{lab.instructors.map(({ name }) => name).join(", ") || "Needs an instructor"}</p>
            </div>
          </ScheduleRow>
        ))}
      </ScheduleCard>
    </div>
  );
}

function ScheduleCard({ title, icon: Icon, iconClass, noun, count, failed, children }: {
  title: string;
  icon: LucideIcon;
  iconClass: string;
  noun: string;
  /** Undefined until loaded */
  count: number | undefined;
  failed: boolean;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center"><Icon className={`w-5 h-5 mr-2 ${iconClass}`} />{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold text-lg">{format(new Date(), "EEEE, MMMM d, yyyy")}</h3>
          {count !== undefined && <span className="text-xs text-muted-foreground">{count} {noun}{count === 1 ? "" : "s"} today</span>}
        </div>
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {children}
          {failed && count === undefined && <p className="text-sm text-destructive">Today's {noun}s could not be loaded.</p>}
          {count === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <Icon className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No {noun}s scheduled for today</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ScheduleRow({ href, look, children }: { href: string; look: string; children: ReactNode }) {
  return (
    <Link href={href} className={`flex items-center gap-3 border-l-4 rounded-r py-2 pl-4 pr-2 transition-colors ${look}`}>
      {children}
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}
