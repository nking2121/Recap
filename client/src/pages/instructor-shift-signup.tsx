import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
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
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Beaker className="h-6 w-6 text-blue-600" />
            Lab Calendar
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Sign up to instruct lab sessions and training activities
          </p>
        </div>

      </div>

      {/* Lab Calendar Navigation */}
      <div className="flex items-center justify-between bg-white p-4 rounded-lg border">
        <div className="flex items-center space-x-4">
          <Button 
            variant="outline" 
            onClick={() => setCurrentDate(subMonths(currentDate, 1))}
          >
            Previous
          </Button>
          <h2 className="text-xl font-semibold">
            {format(currentDate, "MMMM yyyy")} - Lab Schedule
          </h2>
          <Button 
            variant="outline"
            onClick={() => setCurrentDate(addMonths(currentDate, 1))}
          >
            Next
          </Button>
        </div>
      </div>

      <CalendarFilterBar bar={bar} shown={thisMonth.filter(matches).length} total={thisMonth.length} noun="labs" month={format(currentDate, "MMMM")} />

      {/* Lab Sessions Calendar Grid */}
      <div className="bg-white rounded-lg border overflow-hidden">
        {/* Week Headers */}
        <div className="grid grid-cols-7 border-b bg-gray-50">
          {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((day) => (
            <div key={day} className="p-3 text-center font-medium text-gray-700 border-r last:border-r-0">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7">
          {monthDays.map((day, index) => {
            const dateKey = format(day, "yyyy-MM-dd");
            const sessionsForDay = sessionsByDate[dateKey] || [];
            const isCurrentDay = isToday(day);
            const isInCurrentMonth = format(day, "MM") === format(currentDate, "MM");

            return (
              <div
                key={index}
                className={`min-h-[120px] p-2 border-r border-b last:border-r-0 ${
                  !isInCurrentMonth ? "bg-gray-50 text-gray-400" : "bg-white"
                } ${isCurrentDay ? "bg-green-50" : ""}`}
              >
                <div className={`text-sm font-medium mb-2 ${isCurrentDay ? "text-green-600" : ""}`}>
                  {format(day, "d")}
                </div>
                <div className="space-y-1">
                  {sessionsForDay.map(session => {
                    const isCovered = session.instructors.length > 0;

                    return (
                      <div
                        key={session.id}
                        className={`text-xs p-1 rounded cursor-pointer hover:shadow-sm transition-shadow border ${
                          isCovered
                            ? "bg-blue-100 text-blue-800 border-blue-200"
                            : "bg-green-100 text-green-800 border-green-200"
                        } ${isMine(session) ? "ring-2 ring-green-500" : ""} ${isPastLab(session) ? "opacity-50" : ""}`}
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
              </div>
            );
          })}
        </div>
      </div>

      {/* Session Detail Dialog */}
      <Dialog open={!!selectedSession} onOpenChange={() => setSelectedId(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <GraduationCap className="w-5 h-5 mr-2 text-green-600" />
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
                    className="bg-green-600 hover:bg-green-700"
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
    </div>
  );
}