import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Calendar, Plus, Clock, X, Repeat, ChevronLeft, ChevronRight, Beaker, FlaskConical, UserPlus } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, addMonths, subMonths, isToday, isSameMonth, getDay, parseISO } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useOpenFromLink } from "@/hooks/use-open-from-link";
import { useToast } from "@/hooks/use-toast";
import { CalendarFilterBar, labFilters, useCalendarFilters } from "@/components/calendar-filters";
import { useLabSessions, type LabSession } from "@/hooks/use-lab-sessions";
import { apiRequest, errorMessage } from "@/lib/queryClient";

const labSessionSchema = z.object({
  cohortId: z.string().min(1, "Choose a cohort"),
  date: z.string().min(1, "Date is required"),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
});


type LabSessionFormData = z.infer<typeof labSessionSchema>;

export default function LabSessionScheduling() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<LabSession | null>(null);
  // The session being changed in the dialog; null when creating a new one
  const [editingSession, setEditingSession] = useState<LabSession | null>(null);



  // Assign instructors state
  const [assignedInstructorIds, setAssignedInstructorIds] = useState<string[]>([]);
  const [instructorSearch, setInstructorSearch] = useState("");

  // Repeat/bulk dates state
  const [repeatEnabled, setRepeatEnabled] = useState(false);
  const [repeatCalMonth, setRepeatCalMonth] = useState(new Date());
  const [repeatDates, setRepeatDates] = useState<string[]>([]);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<LabSessionFormData>({
    resolver: zodResolver(labSessionSchema),
    defaultValues: {
      cohortId: "",
      date: "",
      startTime: "",
      endTime: "",
    },
  });

  const { data: labSessions = [], isLoading: labsLoading } = useLabSessions();
  // The dashboard links straight to one of today's labs
  useOpenFromLink("session", labsLoading ? undefined : labSessions, session => {
    setCurrentDate(parseISO(session.date));
    setSelectedSession(session);
  });
  const { matches, bar } = useCalendarFilters(labFilters(labSessions));

  const { data: cohorts = [] } = useQuery<any[]>({ queryKey: ["/api/cohorts"] });
  const currentCohorts = cohorts.filter(cohort =>
    cohort.id === editingSession?.cohortId || (cohort.status !== "completed" && cohort.status !== "cancelled"));

  // Start every new session from a blank form, with the date filled in when a day was clicked
  const openCreateDialog = (date = "") => {
    setEditingSession(null);
    form.reset({ cohortId: "", date, startTime: "", endTime: "" });
    setAssignedInstructorIds([]);
    setInstructorSearch("");
    setRepeatDates([]);
    setRepeatEnabled(false);
    setIsCreateDialogOpen(true);
  };

  const openEditDialog = (session: LabSession) => {
    setSelectedSession(null);
    setEditingSession(session);
    form.reset({
      cohortId: session.cohortId ?? "",
      date: session.date,
      startTime: session.startTime,
      endTime: session.endTime,
    });
    setAssignedInstructorIds(session.instructors.map(i => i.id));
    setInstructorSearch("");
    setRepeatDates([]);
    setRepeatEnabled(false);
    setIsCreateDialogOpen(true);
  };

  // Fetch instructors for assign feature
  const { data: allUsers = [] } = useQuery({ queryKey: ["/api/users"] });
  const instructors = (allUsers as any[]).filter((u: any) => u.role === "instructor");
  const filteredInstructors = instructors.filter((i: any) =>
    `${i.firstName} ${i.lastName}`.toLowerCase().includes(instructorSearch.toLowerCase())
  );

  // Create lab session mutation — creates one session per date (base + repeats)
  const createLabSessionMutation = useMutation({
    mutationFn: async (data: LabSessionFormData) => {
      const { date, ...session } = data;
      const dates = Array.from(new Set([date, ...(repeatEnabled ? repeatDates : [])]));
      await apiRequest("POST", "/api/lab-sessions", { ...session, dates, instructorIds: assignedInstructorIds });
      return dates.length;
    },
    onSuccess: (count) => {
      toast({
        title: "Lab Session Created!",
        description: count > 1
          ? `${count} sessions scheduled successfully.`
          : "The lab session has been scheduled successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/lab-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/unified-shifts"] });
      setIsCreateDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error Creating Lab Session",
        description: error.message || "Failed to create lab session. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateLabSessionMutation = useMutation({
    mutationFn: async ({ session, data }: { session: LabSession; data: LabSessionFormData }) => {
      const before = session.instructors.map(i => i.id);
      await apiRequest("PUT", `/api/lab-sessions/${session.id}`, {
        ...data,
        addInstructorIds: assignedInstructorIds.filter(id => !before.includes(id)),
        removeInstructorIds: before.filter(id => !assignedInstructorIds.includes(id)),
      });
    },
    onSuccess: () => {
      toast({ title: "Lab Session Updated" });
      queryClient.invalidateQueries({ queryKey: ["/api/lab-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/unified-shifts"] });
      setIsCreateDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error Updating Lab Session", description: errorMessage(error), variant: "destructive" });
    },
  });
  const isSaving = createLabSessionMutation.isPending || updateLabSessionMutation.isPending;

  const deleteLabSessionMutation = useMutation({
    mutationFn: async (id: string) => {
      try {
        await apiRequest("DELETE", `/api/lab-sessions/${id}`);
      } catch (error) {
        // Already deleted somewhere else, which is what was wanted; just refresh the calendar
        if (!(error as Error).message.startsWith("404:")) throw error;
      }
    },
    onSuccess: () => {
      toast({ title: "Lab Session Deleted" });
      queryClient.invalidateQueries({ queryKey: ["/api/lab-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/unified-shifts"] });
      setSelectedSession(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error Deleting Lab Session", description: errorMessage(error), variant: "destructive" });
    },
  });

  // Get calendar days for current month
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const thisMonth = labSessions.filter(session => session.date.startsWith(format(currentDate, "yyyy-MM")));

  // Group sessions by date
  const sessionsByDate = labSessions.filter(matches).reduce((acc: any, session: any) => {
    if (!acc[session.date]) acc[session.date] = [];
    acc[session.date].push(session);
    return acc;
  }, {});

  const handleCreateLabSession = (data: LabSessionFormData) => {
    if (editingSession) {
      updateLabSessionMutation.mutate({ session: editingSession, data });
    } else {
      createLabSessionMutation.mutate(data);
    }
  };



  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Beaker className="h-6 w-6 text-navy-800" />
            Lab Session Scheduling
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Schedule skills training and simulation sessions for students
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            onClick={() => openCreateDialog()}
            className="flex items-center gap-2 bg-navy-800 hover:bg-navy-900"
          >
            <Plus className="h-4 w-4" />
            New Lab Session
          </Button>
        </div>
      </div>

      <CalendarFilterBar bar={bar} shown={thisMonth.filter(matches).length} total={thisMonth.length} noun="labs" month={format(currentDate, "MMMM")} />

      {/* Calendar Navigation */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h2 className="text-lg font-semibold">
                {format(currentDate, "MMMM yyyy")}
              </h2>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentDate(subMonths(currentDate, 1))}
                >
                  <Calendar className="h-4 w-4 mr-1" />
                  Previous
                </Button>
                <Button
                  variant="outline" 
                  size="sm"
                  onClick={() => setCurrentDate(addMonths(currentDate, 1))}
                >
                  Next
                  <Calendar className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {labSessions.length} lab sessions scheduled
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-2">
            {/* Headers */}
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
              <div key={day} className="p-2 text-center text-sm font-medium text-gray-600 dark:text-gray-400">
                {day}
              </div>
            ))}
            
            {/* Leading empty cells so the 1st lands on the right weekday */}
            {Array.from({ length: getDay(monthStart) }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}

            {/* Calendar Days */}
            {monthDays.map(day => {
              const dateKey = format(day, "yyyy-MM-dd");
              const sessionsForDay = sessionsByDate[dateKey] || [];
              const isCurrentMonth = isSameMonth(day, currentDate);
              
              return (
                <div
                  key={day.toISOString()}
                  className={`
                    min-h-[120px] p-2 border rounded-lg cursor-pointer transition-colors
                    ${isCurrentMonth ? 'bg-white dark:bg-gray-800' : 'bg-gray-50 dark:bg-gray-700'}
                    ${isToday(day) ? 'ring-2 ring-navy-600' : ''}
                    hover:bg-gray-50 dark:hover:bg-gray-700
                  `}
                  onClick={() => openCreateDialog(dateKey)}
                >
                  <div className={`
                    text-sm font-medium mb-1
                    ${isCurrentMonth ? 'text-gray-900 dark:text-white' : 'text-gray-400'}
                    ${isToday(day) ? 'text-navy-800 font-bold' : ''}
                  `}>
                    {format(day, "d")}
                  </div>
                  
                  <div className="space-y-1">
                    {sessionsForDay.slice(0, 3).map((session: any) => (
                      <div
                        key={session.id}
                        className="text-xs p-1 rounded border cursor-pointer bg-slate-100 text-navy-900 border-slate-200"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedSession(session);
                        }}
                      >
                        <div className="truncate font-medium">{session.cohortName ?? session.title}</div>
                        <div className="flex items-center gap-1 text-xs">
                          <Clock className="h-3 w-3" />
                          {session.startTime}-{session.endTime}
                        </div>
                      </div>
                    ))}
                    {sessionsForDay.length > 3 && (
                      <div className="text-xs text-gray-500 pl-1">
                        +{sessionsForDay.length - 3} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Create Lab Session Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-navy-800" />
              {editingSession ? "Edit Lab Session" : "Schedule New Lab Session"}
            </DialogTitle>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleCreateLabSession)} className="space-y-6">
              {/* Cohort */}
              <FormField
                control={form.control}
                name="cohortId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cohort</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select the cohort having lab" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {currentCohorts.map(cohort => (
                          <SelectItem key={cohort.id} value={cohort.id}>{cohort.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Date & Time */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="startTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Time</FormLabel>
                      <FormControl>
                        <Input type="time" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="endTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End Time</FormLabel>
                      <FormControl>
                        <Input type="time" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              {/* Assign Instructors */}
              <div className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-2 font-medium text-sm">
                  <UserPlus className="h-4 w-4 text-navy-800" />
                  Assign Instructors
                </div>
                <p className="text-xs text-gray-500">
                  Pre-assign adjunct instructors to this shift. They can also sign up on their own.
                </p>
                <Input
                  placeholder="Search instructors..."
                  value={instructorSearch}
                  onChange={(e) => setInstructorSearch(e.target.value)}
                  className="text-sm"
                />
                {filteredInstructors.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-2">No instructors found</p>
                ) : (
                  <div className="max-h-40 overflow-y-auto space-y-1 border rounded p-2">
                    {filteredInstructors.map((i: any) => (
                      <label key={i.id} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 rounded px-1 py-0.5">
                        <input
                          type="checkbox"
                          className="rounded"
                          checked={assignedInstructorIds.includes(String(i.id))}
                          onChange={(e) => {
                            const id = String(i.id);
                            setAssignedInstructorIds(prev =>
                              e.target.checked ? [...prev, id] : prev.filter(x => x !== id)
                            );
                          }}
                        />
                        <span>{i.firstName} {i.lastName}</span>
                      </label>
                    ))}
                  </div>
                )}
                {assignedInstructorIds.length > 0 && (
                  <p className="text-xs text-navy-800">{assignedInstructorIds.length} instructor{assignedInstructorIds.length !== 1 ? 's' : ''} assigned</p>
                )}
              </div>

              {/* Repeat on Multiple Dates - only when creating */}
              {!editingSession && <div className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-medium text-sm">
                    <Repeat className="h-4 w-4 text-navy-800" />
                    Repeat on Multiple Dates
                  </div>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={repeatEnabled}
                      onChange={(e) => setRepeatEnabled(e.target.checked)}
                    />
                    Enable
                  </label>
                </div>
                {repeatEnabled && (
                  <div className="space-y-3">
                    <p className="text-xs text-gray-500">
                      Click days below to schedule this session on additional dates. One session will be created per selected date.
                    </p>
                    {/* Mini calendar header */}
                    <div className="flex items-center justify-between text-sm font-medium">
                      <button
                        type="button"
                        onClick={() => setRepeatCalMonth(m => subMonths(m, 1))}
                        className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <span>{format(repeatCalMonth, "MMMM yyyy")}</span>
                      <button
                        type="button"
                        onClick={() => setRepeatCalMonth(m => addMonths(m, 1))}
                        className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                    {/* Mini calendar grid */}
                    <div className="grid grid-cols-7 gap-0.5 text-center text-xs">
                      {["Su","Mo","Tu","We","Th","Fr","Sa"].map(d => (
                        <div key={d} className="py-1 font-medium text-gray-500">{d}</div>
                      ))}
                      {/* leading empty cells */}
                      {Array.from({ length: getDay(startOfMonth(repeatCalMonth)) }).map((_, i) => (
                        <div key={`empty-${i}`} />
                      ))}
                      {eachDayOfInterval({ start: startOfMonth(repeatCalMonth), end: endOfMonth(repeatCalMonth) }).map(day => {
                        const iso = format(day, "yyyy-MM-dd");
                        const selected = repeatDates.includes(iso);
                        return (
                          <button
                            key={iso}
                            type="button"
                            onClick={() => setRepeatDates(prev =>
                              prev.includes(iso) ? prev.filter(d => d !== iso) : [...prev, iso]
                            )}
                            className={`py-1 rounded text-xs font-medium transition-colors ${
                              selected
                                ? "bg-navy-800 text-white"
                                : "hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
                            } ${isToday(day) ? "ring-1 ring-navy-400" : ""}`}
                          >
                            {format(day, "d")}
                          </button>
                        );
                      })}
                    </div>
                    {/* Selected date chips */}
                    {repeatDates.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {repeatDates.sort().map(iso => (
                          <span key={iso} className="inline-flex items-center gap-1 text-xs bg-slate-100 text-navy-900 rounded-full px-2 py-0.5">
                            {format(parseISO(iso), "MMM d")}
                            <button
                              type="button"
                              onClick={() => setRepeatDates(prev => prev.filter(d => d !== iso))}
                              className="hover:text-navy-800"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    {repeatDates.length > 0 && (
                      <p className="text-xs text-navy-800">
                        {1 + repeatDates.length} total sessions will be created (base date + {repeatDates.length} repeat{repeatDates.length !== 1 ? 's' : ''})
                      </p>
                    )}
                  </div>
                )}
              </div>}

              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreateDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="bg-navy-800 hover:bg-navy-900"
                >
                  {isSaving ? "Saving..." : editingSession ? "Save Changes" : "Create Lab Session"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Lab Session Details */}
      <Dialog open={!!selectedSession} onOpenChange={(open) => !open && setSelectedSession(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedSession?.title}</DialogTitle>
          </DialogHeader>
          {selectedSession && (
            <div className="space-y-4 text-sm">
              <p>
                {format(parseISO(selectedSession.date), "EEEE, MMMM d, yyyy")} • {selectedSession.startTime} - {selectedSession.endTime}
              </p>
              <div>
                <div className="font-medium">Instructors</div>
                <p className="text-muted-foreground">
                  {selectedSession.instructors.map(i => i.name).join(", ") || "None assigned yet"}
                </p>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setSelectedSession(null)}>Close</Button>
                <Button onClick={() => openEditDialog(selectedSession)}>Edit</Button>
                <Button
                  variant="destructive"
                  disabled={deleteLabSessionMutation.isPending}
                  onClick={() => {
                    if (window.confirm("Delete this lab session?")) deleteLabSessionMutation.mutate(selectedSession.id);
                  }}
                >
                  {deleteLabSessionMutation.isPending ? "Deleting..." : "Delete Session"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}