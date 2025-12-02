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
import { Calendar, Plus, Clock, MapPin, Users, User, Filter, X, GraduationCap, UserCheck, Beaker, FlaskConical } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, isToday, isSameMonth } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const labSessionSchema = z.object({
  sessionType: z.string().min(1, "Session type is required"),
  labType: z.string().min(1, "Lab type is required"),
  title: z.string().min(1, "Title is required"),
  location: z.string().min(1, "Location is required"),
  skills: z.array(z.string()).optional(),
  certificationLevel: z.enum(["emr", "emt", "aemt", "paramedic"]),
  date: z.string().min(1, "Date is required"),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
  maxStudents: z.number().min(1, "At least 1 student slot required"),
  requirements: z.string().optional(),
  notes: z.string().optional(),
});

const labSessionTypes = [
  "Isolated Skills Practice",
  "Required Simulation Scenario", 
  "Competency Assessment",
  "Remediation Session",
  "Group Skills Review",
  "Equipment Orientation",
  "Certification Testing"
];

const labTypes = [
  "Skills Lab",
  "Simulation Lab", 
  "Cardiac Lab",
  "Airway Lab",
  "IV/Med Lab",
  "Assessment Lab",
  "CPR Training",
  "Equipment Training"
];

const skillOptions = [
  "Patient Assessment",
  "Vital Signs",
  "CPR/BLS",
  "IV Access",
  "Medication Administration",
  "Airway Management",
  "Cardiac Monitoring",
  "Splinting",
  "Wound Care",
  "Oxygen Therapy",
  "Spinal Immobilization",
  "Medical Equipment Operation"
];

type LabSessionFormData = z.infer<typeof labSessionSchema>;

export default function LabSessionScheduling() {
  const [currentDate, setCurrentDate] = useState(new Date(2025, 7, 1));
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<any>(null);
  const [viewMode, setViewMode] = useState<"month" | "week">("month");
  
  // Filter states
  const [labTypeFilter, setLabTypeFilter] = useState<string>("all");
  const [certLevelFilter, setCertLevelFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [showFilters, setShowFilters] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Mock instructor ID - in real app this would come from authentication
  const instructorId = "current-instructor-id";

  const form = useForm<LabSessionFormData>({
    resolver: zodResolver(labSessionSchema),
    defaultValues: {
      sessionType: "",
      labType: "",
      title: "",
      location: "",
      skills: [],
      certificationLevel: "paramedic",
      date: "",
      startTime: "",
      endTime: "",
      maxStudents: 8,
      requirements: "",
      notes: "",
    },
  });

  // Fetch lab sessions for this instructor
  const { data: labSessions = [], isLoading } = useQuery({
    queryKey: ["/api/lab-sessions/instructor", instructorId],
  });

  // Create lab session mutation
  const createLabSessionMutation = useMutation({
    mutationFn: async (data: LabSessionFormData) => {
      return apiRequest("POST", "/api/lab-sessions", {
        ...data,
        instructorId,
        date: new Date(data.date).toISOString(),
      });
    },
    onSuccess: () => {
      toast({
        title: "Lab Session Created!",
        description: "The lab session has been scheduled successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/lab-sessions/instructor", instructorId] });
      setIsCreateDialogOpen(false);
      form.reset();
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

  const getLabTypeColor = (labType: string) => {
    const colors: { [key: string]: string } = {
      "Skills Lab": "bg-blue-100 text-blue-800 border-blue-200",
      "Simulation Lab": "bg-green-100 text-green-800 border-green-200", 
      "Cardiac Lab": "bg-red-100 text-red-800 border-red-200",
      "Airway Lab": "bg-purple-100 text-purple-800 border-purple-200",
      "IV/Med Lab": "bg-orange-100 text-orange-800 border-orange-200",
      "Assessment Lab": "bg-yellow-100 text-yellow-800 border-yellow-200",
      "CPR Training": "bg-pink-100 text-pink-800 border-pink-200",
      "Equipment Training": "bg-gray-100 text-gray-800 border-gray-200"
    };
    return colors[labType] || "bg-gray-100 text-gray-800 border-gray-200";
  };

  const getCertificationLevelColor = (level: string) => {
    const colors: { [key: string]: string } = {
      "emr": "bg-green-500",
      "emt": "bg-blue-500", 
      "aemt": "bg-purple-500",
      "paramedic": "bg-red-500"
    };
    return colors[level] || "bg-gray-500";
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
            variant="outline"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2"
          >
            <Filter className="h-4 w-4" />
            Filters
          </Button>
          <Button
            onClick={() => setIsCreateDialogOpen(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            New Lab Session
          </Button>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Filter className="h-4 w-4" />
                Filter Lab Sessions
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowFilters(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="lab-type-filter" className="text-sm font-medium">Lab Type</Label>
                <Select value={labTypeFilter} onValueChange={setLabTypeFilter}>
                  <SelectTrigger id="lab-type-filter">
                    <SelectValue placeholder="All lab types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Lab Types</SelectItem>
                    {labTypes.map(type => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="cert-filter" className="text-sm font-medium">Certification Level</Label>
                <Select value={certLevelFilter} onValueChange={setCertLevelFilter}>
                  <SelectTrigger id="cert-filter">
                    <SelectValue placeholder="All levels" />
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
              <div>
                <Label htmlFor="status-filter" className="text-sm font-medium">Status</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger id="status-filter">
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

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
                    {sessionsForDay.slice(0, 3).map((session: any, index: number) => (
                      <div
                        key={session.id}
                        className={`
                          text-xs p-1 rounded border cursor-pointer
                          ${getLabTypeColor(session.labType)}
                        `}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedSession(session);
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium truncate">{session.title}</span>
                          <div className={`w-2 h-2 rounded-full ${getCertificationLevelColor(session.certificationLevel)}`} />
                        </div>
                        <div className="flex items-center gap-1 text-xs opacity-75">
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
              {/* Session Type & Lab Type */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="sessionType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Session Type</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select session type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {labSessionTypes.map(type => (
                            <SelectItem key={type} value={type}>{type}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="labType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Lab Type</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select lab type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {labTypes.map(type => (
                            <SelectItem key={type} value={type}>{type}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
              </div>

              {/* Title & Location */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Session Title</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., IV Access Skills Practice" {...field} />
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
                        <Input placeholder="e.g., Skills Lab Room 201" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              {/* Certification Level & Max Students */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="certificationLevel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Certification Level</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select level" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="emr">EMR</SelectItem>
                          <SelectItem value="emt">EMT</SelectItem>
                          <SelectItem value="aemt">AEMT</SelectItem>
                          <SelectItem value="paramedic">Paramedic</SelectItem>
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
                        <Input 
                          type="number" 
                          min="1" 
                          max="20"
                          placeholder="8"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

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

              {/* Requirements & Notes */}
              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="requirements"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Prerequisites/Requirements</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="e.g., Must have completed BLS certification, bring lab coat"
                          {...field}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Additional Notes</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Any additional information for students..."
                          {...field}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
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