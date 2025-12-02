import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Calendar, Plus, Clock, MapPin, Users, User, Filter, X, GraduationCap, UserCheck, Beaker, FlaskConical, Stethoscope, Building2, Settings, BarChart3, Eye, BookOpen } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, isToday, isSameMonth } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

// Instructor lab session schema
const instructorLabSchema = z.object({
  title: z.string().min(1, "Title is required"),
  location: z.string().min(1, "Location is required"),
  date: z.string().min(1, "Date is required"),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
  notes: z.string().optional(),
  labType: z.string().min(1, "Lab type is required"),
  sessionType: z.string().min(1, "Session type is required"),
  skills: z.array(z.string()).optional(),
  certificationLevel: z.enum(["emr", "emt", "aemt", "paramedic"]).optional(),
  maxStudents: z.number().min(1, "Maximum students is required"),
  isActive: z.boolean().default(true),
});

type InstructorLabFormData = z.infer<typeof instructorLabSchema>;

// Lab type options
const labTypeOptions = [
  "Skills Lab",
  "Simulation Lab", 
  "Cardiac Lab",
  "Airway Lab",
  "IV/Med Lab",
  "Assessment Lab",
  "CPR Training",
  "Equipment Training"
];

// Session type options
const sessionTypeOptions = [
  "Isolated Skills Practice",
  "Required Simulation Scenario",
  "Competency Assessment",
  "Remediation Session",
  "Group Skills Review",
  "Equipment Orientation",
  "Certification Testing"
];

export default function InstructorShiftCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<any>(null);

  
  // Filter states
  const [locationFilter, setLocationFilter] = useState<string>("all");
  const [labTypeFilter, setLabTypeFilter] = useState<string>("all");
  const [certLevelFilter, setCertLevelFilter] = useState<string>("all");
  const [showFilters, setShowFilters] = useState(false);
  
  // Instructor view state
  const [selectedView, setSelectedView] = useState<"calendar" | "my-sessions" | "availability">("calendar");
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<InstructorLabFormData>({
    resolver: zodResolver(instructorLabSchema),
    defaultValues: {
      title: "",
      location: "",
      date: format(new Date(), "yyyy-MM-dd"),
      startTime: "09:00",
      endTime: "17:00",
      notes: "",
      labType: "",
      sessionType: "",
      skills: [],
      certificationLevel: "paramedic",
      maxStudents: 8,
      isActive: true,
    },
  });

  // Fetch instructor lab sessions from API
  const { data: instructorSessions = [], isLoading } = useQuery({
    queryKey: ["/api/instructor/lab-sessions"],
  });
  
  // Get unique locations from sessions for dynamic filter options
  const uniqueLocations = Array.from(new Set(instructorSessions.map((session: any) => session.location))).sort();

  // Fetch instructor's assigned lab sessions
  const { data: assignedSessions = [] } = useQuery({
    queryKey: ["/api/instructor/assigned-sessions"],
  });

  // Create instructor lab session mutation
  const createSessionMutation = useMutation({
    mutationFn: async (data: InstructorLabFormData) => {
      return apiRequest("POST", "/api/instructor/lab-sessions", data);
    },
    onSuccess: () => {
      toast({
        title: "Lab Session Created!",
        description: "The lab session has been scheduled successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/instructor/lab-sessions"] });
      setIsCreateDialogOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error Creating Session",
        description: error.message || "Failed to create lab session. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle form submission
  const onSubmit = (data: InstructorLabFormData) => {
    createSessionMutation.mutate(data);
  };

  // Generate calendar days for the current month
  const calendarDays = eachDayOfInterval({
    start: startOfMonth(currentDate),
    end: endOfMonth(currentDate),
  });

  // Get sessions for a specific day
  const getSessionsForDay = (day: Date) => {
    return instructorSessions.filter((session: any) => 
      isSameDay(new Date(session.date), day)
    );
  };

  // Get session count for a day
  const getSessionCountForDay = (day: Date) => {
    return getSessionsForDay(day).length;
  };

  // Get lab type color
  const getLabTypeColor = (labType: string) => {
    switch (labType) {
      case "Skills Lab": return "bg-blue-500";
      case "Simulation Lab": return "bg-purple-500";
      case "Cardiac Lab": return "bg-red-500";
      case "Airway Lab": return "bg-green-500";
      case "IV/Med Lab": return "bg-orange-500";
      case "Assessment Lab": return "bg-indigo-500";
      case "CPR Training": return "bg-pink-500";
      case "Equipment Training": return "bg-teal-500";
      default: return "bg-gray-500";
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Instructor Lab Calendar
          </h1>
          <p className="text-muted-foreground">
            Manage your lab sessions and view assigned clinical shifts
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button 
            onClick={() => setIsCreateDialogOpen(true)}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Lab Session
          </Button>
        </div>
      </div>

      {/* View Tabs */}
      <Tabs value={selectedView} onValueChange={(value: any) => setSelectedView(value)} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="calendar">Calendar View</TabsTrigger>
          <TabsTrigger value="my-sessions">My Sessions</TabsTrigger>
          <TabsTrigger value="availability">Availability</TabsTrigger>
        </TabsList>

        {/* Calendar View */}
        <TabsContent value="calendar" className="space-y-6">
          {/* Calendar Controls */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="outline"
                onClick={() => setCurrentDate(subMonths(currentDate, 1))}
              >
                Previous
              </Button>
              
              <h2 className="text-xl font-semibold">
                {format(currentDate, "MMMM yyyy")}
              </h2>
              
              <Button
                variant="outline"
                onClick={() => setCurrentDate(addMonths(currentDate, 1))}
              >
                Next
              </Button>
              

            </div>

            {/* Filters */}
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center space-x-2"
              >
                <Filter className="w-4 h-4" />
                Filters
              </Button>
            </div>
          </div>

          {/* Filter Panel */}
          {showFilters && (
            <Card>
              <CardContent className="p-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="location-filter">Location</Label>
                    <Select value={locationFilter} onValueChange={setLocationFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Locations" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Locations</SelectItem>
                        {uniqueLocations.map((location) => (
                          <SelectItem key={location} value={location}>
                            {location}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="lab-type-filter">Lab Type</Label>
                    <Select value={labTypeFilter} onValueChange={setLabTypeFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Types" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        {labTypeOptions.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="cert-level-filter">Certification Level</Label>
                    <Select value={certLevelFilter} onValueChange={setCertLevelFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Levels" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Levels</SelectItem>
                        <SelectItem value="emr">EMR</SelectItem>
                        <SelectItem value="emt">EMT</SelectItem>
                        <SelectItem value="aemt">AEMT</SelectItem>
                        <SelectItem value="paramedic">Paramedic</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="flex items-end">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setLocationFilter("all");
                        setLabTypeFilter("all");
                        setCertLevelFilter("all");
                      }}
                      className="w-full"
                    >
                      Clear Filters
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Calendar Grid */}
          <Card>
            <CardContent className="p-6">
              <div className="grid grid-cols-7 gap-1">
                {/* Day headers */}
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                  <div key={day} className="p-2 text-center font-medium text-sm text-muted-foreground">
                    {day}
                  </div>
                ))}
                
                {/* Calendar days */}
                {calendarDays.map((day, index) => {
                  const sessions = getSessionsForDay(day);
                  const sessionCount = getSessionCountForDay(day);
                  
                  return (
                    <div
                      key={index}
                      className={`min-h-[120px] p-2 border rounded-lg ${
                        isToday(day) ? "bg-blue-50 border-blue-200" : ""
                      } ${isSameMonth(day, currentDate) ? "" : "text-muted-foreground"}`}
                    >
                      <div className="text-sm font-medium mb-2">
                        {format(day, "d")}
                      </div>
                      
                      {/* Session indicators */}
                      {sessions.map((session: any, sessionIndex: number) => (
                        <div
                          key={sessionIndex}
                          className={`text-xs p-1 mb-1 rounded text-white ${getLabTypeColor(session.labType)}`}
                          title={`${session.title} - ${session.labType}`}
                        >
                          {session.title.length > 15 ? `${session.title.substring(0, 15)}...` : session.title}
                        </div>
                      ))}
                      
                      {/* Session count badge */}
                      {sessionCount > 0 && (
                        <Badge variant="secondary" className="text-xs mt-1">
                          {sessionCount} session{sessionCount !== 1 ? 's' : ''}
                        </Badge>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* My Sessions Tab */}
        <TabsContent value="my-sessions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                My Assigned Sessions
              </CardTitle>
              <CardDescription>
                Lab sessions and clinical shifts you're assigned to
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {assignedSessions.length > 0 ? (
                  assignedSessions.map((session: any) => (
                    <div key={session.id} className="flex items-center justify-between p-4 rounded-lg border">
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${getLabTypeColor(session.labType || 'default')}`} />
                        <div>
                          <h4 className="font-medium">{session.title}</h4>
                          <p className="text-sm text-muted-foreground">
                            {new Date(session.date).toLocaleDateString()} • {session.startTime} - {session.endTime}
                          </p>
                          <p className="text-xs text-muted-foreground">{session.location}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{session.labType || session.shiftType}</Badge>
                        <Button variant="outline" size="sm">
                          View Details
                        </Button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-muted-foreground py-8">
                    No sessions assigned yet. Contact your administrator for assignments.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Availability Tab */}
        <TabsContent value="availability" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                My Availability
              </CardTitle>
              <CardDescription>
                Set your availability for lab sessions and clinical shifts
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                  <h4 className="font-medium mb-2">Availability Management</h4>
                  <p className="text-sm text-muted-foreground mb-3">
                    Set your preferred days, times, and certification levels for teaching assignments.
                  </p>
                  <Button variant="outline" size="sm">
                    Manage Availability
                  </Button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg border">
                    <h4 className="font-medium mb-2">Preferred Days</h4>
                    <p className="text-sm text-muted-foreground">
                      Monday, Wednesday, Friday
                    </p>
                  </div>
                  
                  <div className="p-4 rounded-lg border">
                    <h4 className="font-medium mb-2">Preferred Times</h4>
                    <p className="text-sm text-muted-foreground">
                      09:00 - 17:00
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Lab Session Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create New Lab Session</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Lab session title" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="labType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Lab Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select lab type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {labTypeOptions.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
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
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Location</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Lab location" />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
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

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="sessionType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Session Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select session type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {sessionTypeOptions.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="maxStudents"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Max Students</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} min="1" max="20" />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder="Additional notes" />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreateDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={createSessionMutation.isPending}>
                  {createSessionMutation.isPending ? "Creating..." : "Create Session"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
