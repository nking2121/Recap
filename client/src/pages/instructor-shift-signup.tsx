import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { MonthCalendar } from "@/components/calendar/month-calendar";
import { ColorPage } from "@/components/layout/color-page";
import { CalendarFilterBar, labFilters, useCalendarFilters } from "@/components/calendar-filters";
import { isPastLab, useLabSessions, useLabSignup, type LabSession } from "@/hooks/use-lab-sessions";
import { Clock, Beaker, GraduationCap } from "lucide-react";
import { format, parseISO, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isToday, getDay } from "date-fns";

export default function InstructorShiftSignup() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: labSessions = [] } = useLabSessions();
  const { matches, bar } = useCalendarFilters(labFilters(labSessions));
  const { isMine, signUp, drop } = useLabSignup(() => setSelectedId(null));
  const selectedSession = labSessions.find(session => session.id === selectedId);

  // Get calendar days for current month
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = new Date(monthStart);
  calendarStart.setDate(calendarStart.getDate() - getDay(monthStart));
  const calendarEnd = new Date(monthEnd);
  calendarEnd.setDate(calendarEnd.getDate() + (6 - getDay(monthEnd)));
  const monthDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const filteredSessions = labSessions.filter(matches);
  const thisMonth = labSessions.filter(session => session.date.startsWith(format(currentDate, "yyyy-MM")));

  // Group sessions by date
  const sessionsByDate = filteredSessions.reduce<Record<string, LabSession[]>>((acc, session) => {
    (acc[session.date] ??= []).push(session);
    return acc;
  }, {});

  return (
    <ColorPage dashboard title="Lab Calendar" description="Sign up to instruct lab sessions and training activities">
      <CalendarFilterBar bar={bar} shown={thisMonth.filter(matches).length} total={thisMonth.length} noun="labs" month={format(currentDate, "MMMM")} />

      <MonthCalendar
        month={currentDate}
        onMonthChange={setCurrentDate}
        extra={<span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-dashed border-navy-400" />Needs an instructor</span>}
        renderDay={day => {
          const sessionsForDay = sessionsByDate[format(day, "yyyy-MM-dd")] || [];
          return (
                <div className="space-y-1">
                  {sessionsForDay.map(session => {
                    const isCovered = session.instructors.length > 0;

                    return (
                      <div
                        key={session.id}
                        className={`text-xs p-1 rounded cursor-pointer hover:shadow-sm transition-shadow border ${
                          isCovered
                            ? "bg-slate-100 text-navy-900 border-slate-200"
                            : "border-dashed border-navy-400 bg-white text-navy-900"
                        } ${isMine(session) ? "ring-2 ring-navy-600" : ""} ${isPastLab(session) ? "opacity-50" : ""}`}
                        onClick={() => setSelectedId(session.id)}
                      >
                        <div className="font-medium truncate">
                          {session.cohortName ?? session.title}
                          {isMine(session) && <span className="ml-1">✓</span>}
                        </div>
                        <div className="flex items-center space-x-1 text-[10px]">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>{session.startTime}-{session.endTime}</span>
                        </div>
                        <div className="flex items-center space-x-1 text-[10px]">
                          <GraduationCap className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            {session.instructors.map(i => i.name).join(", ") || (isPastLab(session) ? "No instructor" : "Needs an instructor")}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
          );
        }}
      />

      {/* Session Detail Dialog */}
      <Dialog open={!!selectedSession} onOpenChange={() => setSelectedId(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <GraduationCap className="w-5 h-5 mr-2 text-navy-800" />
              {selectedSession?.title}
            </DialogTitle>
          </DialogHeader>

          {selectedSession && (
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium text-gray-600">Date & Time</Label>
                <p className="text-sm">{format(parseISO(selectedSession.date), "EEEE, MMMM d, yyyy")}</p>
                <p className="text-sm text-gray-500">{selectedSession.startTime} - {selectedSession.endTime}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-600">Instructors</Label>
                <p className="text-sm">{selectedSession.instructors.map(i => i.name).join(", ") || "None yet"}</p>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button variant="outline" onClick={() => setSelectedId(null)}>Close</Button>
                {isPastLab(selectedSession) ? null : isMine(selectedSession) ? (
                  <Button variant="destructive" onClick={() => drop.mutate(selectedSession.id)} disabled={drop.isPending}>
                    {drop.isPending ? "Dropping..." : "Drop Shift"}
                  </Button>
                ) : (
                  <Button
                    onClick={() => signUp.mutate(selectedSession.id)}
                    disabled={signUp.isPending}
                  >
                    {signUp.isPending ? "Signing Up..." : "Sign Up to Teach"}
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </ColorPage>
  );
}
