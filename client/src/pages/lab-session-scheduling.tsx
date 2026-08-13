import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Calendar, Plus, Clock, X, Repeat, ChevronLeft, ChevronRight, Beaker, FlaskConical, UserPlus } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, addMonths, subMonths, isToday, isSameMonth, getDay, parseISO } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const labSessionSchema = z.object({
  date: z.string().min(1, "Date is required"),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
  maxStudents: z.number().min(1, "At least 1 student slot required"),
});


type LabSessionFormData = z.infer<typeof labSessionSchema>;

export default function LabSessionScheduling() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<any>(null);



  // Assign instructors state
  const [assignedInstructorIds, setAssignedInstructorIds] = useState<string[]>([]);
  const [instructorSearch, setInstructorSearch] = useState("");

  // Repeat/bulk dates state
  const [repeatEnabled, setRepeatEnabled] = useState(false);
  const [repeatCalMonth, setRepeatCalMonth] = useState(new Date());
  const [repeatDates, setRepeatDates] = useState<string[]>([]);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const instructorId = "current-instructor-id";

  const form = useForm<LabSessionFormData>({
    resolver: zodResolver(labSessionSchema),
    defaultValues: {
      date: "",
      startTime: "",
      endTime: "",
      maxStudents: 8,
    },
  });

  // Fetch lab sessions for this instructor
  const { data: labSessions = [], isLoading } = useQuery({
    queryKey: ["/api/lab-sessions/instructor", instructorId],
  });

  // Fetch instructors for assign feature
  const { data: allUsers = [] } = useQuery({ queryKey: ["/api/users"] });
  const instructors = (allUsers as any[]).filter((u: any) => u.role === "instructor");
  const filteredInstructors = instructors.filter((i: any) =>
    `${i.firstName} ${i.lastName}`.toLowerCase().includes(instructorSearch.toLowerCase())
  );

  // Create lab session mutation — creates one session per date (base + repeats)
  const createLabSessionMutation = useMutation({
    mutationFn: async (data: LabSessionFormData) => {
      const allDates = [data.date, ...repeatDates.filter(d => d !== data.date)];
      const results = await Promise.all(
        allDates.map(date =>
          apiRequest("POST", "/api/lab-sessions", {
            ...data,
            instructorId,
            date: new Date(date).toISOString(),
            assignedInstructorIds,
          })
        )
      );
      return results;
    },
    onSuccess: (_, data) => {
      const count = 1 + repeatDates.filter(d => d !== data.date).length;
      toast({
        title: "Lab Session Created!",
        description: count > 1
          ? `${count} sessions scheduled successfully.`
          : "The lab session has been scheduled successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/lab-sessions/instructor", instructorId] });
      setIsCreateDialogOpen(false);
      form.reset();
      setAssignedInstructorIds([]);
      setRepeatDates([]);
      setRepeatEnabled(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error Creating Lab Session",
        description: error.message || "Failed to create lab session. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Get calendar days for current month
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Group sessions by date
  const sessionsByDate = labSessions.reduce((acc: any, session: any) => {
    const dateKey = format(new Date(session.date), "yyyy-MM-dd");
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(session);
    return acc;
  }, {});

  const handleCreateLabSession = (data: LabSessionFormData) => {
    createLabSessionMutation.mutate(data);
  };



  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Beaker className="h-6 w-6 text-blue-600" />
            Lab Session Scheduling
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Schedule skills training and simulation sessions for students
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            onClick={() => setIsCreateDialogOpen(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            New Lab Session
          </Button>
        </div>
      </div>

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
                    ${isToday(day) ? 'ring-2 ring-blue-500' : ''}
                    hover:bg-gray-50 dark:hover:bg-gray-700
                  `}
                  onClick={() => setIsCreateDialogOpen(true)}
                >
                  <div className={`
                    text-sm font-medium mb-1
                    ${isCurrentMonth ? 'text-gray-900 dark:text-white' : 'text-gray-400'}
                    ${isToday(day) ? 'text-blue-600 font-bold' : ''}
                  `}>
                    {format(day, "d")}
                  </div>
                  
                  <div className="space-y-1">
                    {sessionsForDay.slice(0, 3).map((session: any) => (
                      <div
                        key={session.id}
                        className="text-xs p-1 rounded border cursor-pointer bg-blue-100 text-blue-800 border-blue-200"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedSession(session);
                        }}
                      >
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
              <FlaskConical className="h-5 w-5 text-blue-600" />
              Schedule New Lab Session
            </DialogTitle>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleCreateLabSession)} className="space-y-6">
              {/* Max Students */}
              <FormField
                control={form.control}
                name="maxStudents"
                render={({ field }) => (
                  <FormItem className="max-w-[160px]">
                    <FormLabel>Max Students</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="1"
                        max="50"
                        placeholder="8"
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                      />
                    </FormControl>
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
                  <UserPlus className="h-4 w-4 text-blue-600" />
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
                  <p className="text-xs text-blue-600">{assignedInstructorIds.length} instructor{assignedInstructorIds.length !== 1 ? 's' : ''} assigned</p>
                )}
              </div>

              {/* Repeat on Multiple Dates */}
              <div className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-medium text-sm">
                    <Repeat className="h-4 w-4 text-blue-600" />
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
                                ? "bg-blue-600 text-white"
                                : "hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
                            } ${isToday(day) ? "ring-1 ring-blue-400" : ""}`}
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
                          <span key={iso} className="inline-flex items-center gap-1 text-xs bg-blue-100 text-blue-800 rounded-full px-2 py-0.5">
                            {format(parseISO(iso), "MMM d")}
                            <button
                              type="button"
                              onClick={() => setRepeatDates(prev => prev.filter(d => d !== iso))}
                              className="hover:text-blue-600"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    {repeatDates.length > 0 && (
                      <p className="text-xs text-blue-600">
                        {1 + repeatDates.length} total sessions will be created (base date + {repeatDates.length} repeat{repeatDates.length !== 1 ? 's' : ''})
                      </p>
                    )}
                  </div>
                )}
              </div>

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
                  disabled={createLabSessionMutation.isPending}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {createLabSessionMutation.isPending ? "Creating..." : "Create Lab Session"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}