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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Calendar, Plus, Clock, MapPin, Users, User, Filter, X, GraduationCap, UserCheck } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, isToday, isSameMonth } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";



const shiftSchema = z.object({
  title: z.string().min(1, "Lab type is required"),
  location: z.string().min(1, "Location is required"),
  position: z.string().optional(),
  levels: z.array(z.enum(["all", "emr", "emt", "aemt", "paramedic"])).min(1, "At least one certification level is required"),
  date: z.string().min(1, "Date is required"),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
  studentSlots: z.number().min(1, "At least 1 student slot required"),
  notes: z.string().optional(),
});

const labSessionSchema = z.object({
  sessionType: z.string().min(1, "Session type is required"),
  labType: z.string().min(1, "Lab type is required"),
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

const departmentOptions = [
  "Skills Lab",
  "Simulation Lab",
  "Cardiac Lab",
  "Airway Lab", 
  "IV/Med Lab",
  "Assessment Lab",
  "CPR Training",
  "Equipment Training"
];

const labSessionTypes = [
  "Isolated Skills Practice",
  "Required Simulation Scenario",
  "Competency Assessment",
  "Remediation Session",
  "Group Skills Review",
  "Equipment Orientation",
  "Certification Testing"
];

type ShiftFormData = z.infer<typeof shiftSchema>;

export default function ShiftScheduling() {
  const [currentDate, setCurrentDate] = useState(new Date(2025, 1, 1)); // Start in February 2025 to show current sample data
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isCreateLabDialogOpen, setIsCreateLabDialogOpen] = useState(false);
  const [isEditLabDialogOpen, setIsEditLabDialogOpen] = useState(false);
  const [selectedShift, setSelectedShift] = useState<any>(null);
  const [selectedLabSession, setSelectedLabSession] = useState<any>(null);
  const [viewMode, setViewMode] = useState<"month" | "week">("month");
  
  // Debug logging for dialog state
  console.log("Component render - isCreateDialogOpen:", isCreateDialogOpen, "isCreateLabDialogOpen:", isCreateLabDialogOpen);
  
  // Filter states
  const [siteFilter, setSiteFilter] = useState<string>("all");
  const [studentFilter, setStudentFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [showFilters, setShowFilters] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<ShiftFormData>({
    resolver: zodResolver(shiftSchema),
    defaultValues: {
      title: "",
      location: "",
      position: "",
      levels: ["all"],
      date: format(new Date(), "yyyy-MM-dd"),
      startTime: "07:00",
      endTime: "19:00",
      studentSlots: 1,
      notes: "",
    },
  });

  // Lab session form
  const labForm = useForm<ShiftFormData>({
    resolver: zodResolver(shiftSchema),
    defaultValues: {
      title: "EMT",
      location: "",
      position: "",
      levels: ["all"],
      date: format(new Date(), "yyyy-MM-dd"),
      startTime: "09:00",
      endTime: "12:00",
      studentSlots: 4,
      notes: "",
    },
  });

  // Fetch shifts from API
  const { data: shifts = [], isLoading } = useQuery({
    queryKey: ["/api/shifts"],
    select: (data: any[]) => {
      if (!data) return [];
      
      // Add sample lab sessions for demonstration - slots represent instructor positions
      const sampleLabSessions = [
        // February 15 - EMT Lab with 3 slots, 2 instructors signed up, 1 available
        {
          id: "lab-session-feb15-slot1",
          title: "EMT Skills Lab",
          location: "Skills Lab Room A",
          position: "IV Insertion Practice", 
          date: new Date(2025, 1, 15),
          startTime: "09:00",
          endTime: "12:00",
          studentSlots: 8,
          employee: "Dr. Rebecca Thompson",
          instructorContact: "rthompson@hospital.edu",
          notes: "Bring IV supplies and practice arms",
          status: "filled",
          scheduledStudents: [
            { id: "student-1", name: "Michael Chen" },
            { id: "student-2", name: "Sarah Johnson" },
            { id: "student-3", name: "David Martinez" },
            { id: "student-4", name: "Lisa Park" },
            { id: "student-5", name: "James Wilson" }
          ]
        },
        {
          id: "lab-session-feb15-slot2",
          title: "Cardiac Skills Lab",
          location: "Skills Lab Room C",
          position: "ECG & Cardiac Monitoring",
          date: new Date(2025, 1, 20),
          startTime: "13:00",
          endTime: "16:00",
          studentSlots: 6,
          employee: "Paramedic John Davis",
          instructorContact: "jdavis@emt.org",
          notes: "Cardiac rhythm recognition practice",
          status: "filled",
          scheduledStudents: [
            { id: "student-9", name: "Robert Kim" },
            { id: "student-10", name: "Jessica Brown" },
            { id: "student-11", name: "Tyler Anderson" },
            { id: "student-12", name: "Maria Garcia" }
          ]
        },
        {
          id: "lab-session-feb15-slot3",
          title: "EMT",
          location: "Skills Lab Room A",
          position: "IV Insertion Practice",
          date: new Date(2025, 1, 15),
          startTime: "09:00",
          endTime: "12:00",
          totalSlots: 3,
          slotNumber: 3,
          employee: null,
          instructorContact: null,
          notes: "Bring IV supplies and practice arms",
          status: "available"
        },
        
        // February 18 - Paramedic Lab with 2 slots, both filled
        {
          id: "lab-session-feb18-slot1",
          title: "Advanced Airway Lab",
          location: "Skills Lab Room B",
          position: "Advanced Airway Management",
          date: new Date(2025, 1, 18),
          startTime: "14:00",
          endTime: "17:00",
          studentSlots: 6,
          employee: "Dr. Sarah Mitchell",
          instructorContact: "smitchell@hospital.edu",
          notes: "Advanced intubation techniques",
          status: "filled",
          scheduledStudents: [
            { id: "student-6", name: "Emma Rodriguez" },
            { id: "student-7", name: "Kevin Thompson" },
            { id: "student-8", name: "Ashley Davis" }
          ]
        },
        {
          id: "lab-session-feb18-slot2",
          title: "Paramedic",
          location: "Skills Lab Room B",
          position: "Advanced Airway Management",
          date: new Date(2025, 1, 18),
          startTime: "14:00",
          endTime: "17:00",
          totalSlots: 2,
          slotNumber: 2,
          employee: "Paramedic James Rodriguez",
          instructorContact: "james.rodriguez@ems.org",
          notes: "Advanced intubation techniques",
          status: "filled"
        },

        // August 5 - EMT Lab with 4 slots, 1 filled, 3 available
        {
          id: "lab-session-aug5-slot1",
          title: "EMT",
          location: "Skills Lab Room A",
          position: "Trauma Assessment",
          date: new Date(2025, 7, 5),
          startTime: "08:00",
          endTime: "11:00",
          totalSlots: 4,
          slotNumber: 1,
          employee: "Paramedic Tom Anderson",
          instructorContact: "tanderson@emergencycare.org",
          notes: "Primary and secondary assessment focus",
          status: "filled"
        },
        {
          id: "lab-session-aug5-slot2",
          title: "EMT",
          location: "Skills Lab Room A", 
          position: "Trauma Assessment",
          date: new Date(2025, 7, 5),
          startTime: "08:00",
          endTime: "11:00",
          totalSlots: 4,
          slotNumber: 2,
          employee: null,
          instructorContact: null,
          notes: "Primary and secondary assessment focus",
          status: "available"
        },
        {
          id: "lab-session-aug5-slot3",
          title: "EMT",
          location: "Skills Lab Room A",
          position: "Trauma Assessment", 
          date: new Date(2025, 7, 5),
          startTime: "08:00",
          endTime: "11:00",
          totalSlots: 4,
          slotNumber: 3,
          employee: null,
          instructorContact: null,
          notes: "Primary and secondary assessment focus",
          status: "available"
        },
        {
          id: "lab-session-aug5-slot4",
          title: "EMT",
          location: "Skills Lab Room A",
          position: "Trauma Assessment",
          date: new Date(2025, 7, 5),
          startTime: "08:00",
          endTime: "11:00", 
          totalSlots: 4,
          slotNumber: 4,
          employee: null,
          instructorContact: null,
          notes: "Primary and secondary assessment focus",
          status: "available"
        }
      ];
      
      // Combine actual shifts with sample lab sessions
      const processedShifts = data.map((shift) => ({
        ...shift,
        date: new Date(shift.date)
      }));
      
      return [...processedShifts, ...sampleLabSessions];
    }
  });

  // Fetch students for the student filter
  const { data: students = [] } = useQuery({
    queryKey: ["/api/users"],
    select: (data: any[]) => data ? data.filter((user) => user.role === "student") : [],
    queryFn: async () => {
      const response = await fetch("/api/users");
      if (!response.ok) throw new Error("Failed to fetch users");
      return response.json();
    }
  });

  // Mutation for creating shifts
  const createShiftMutation = useMutation({
    mutationFn: (data: ShiftFormData) => 
      fetch("/api/shifts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      }).then(res => res.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts"] });
      setIsCreateDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Shift created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create shift",
        variant: "destructive",
      });
    },
  });

  // Mutation for creating lab sessions
  const createLabSessionMutation = useMutation({
    mutationFn: async (data: ShiftFormData) => {
      // Create multiple instructor slots for the lab session
      const slots = Array.from({ length: data.studentSlots }, (_, index) => ({
        ...data,
        employee: null,
        slotNumber: index + 1,
        totalSlots: data.studentSlots,
        id: `lab-session-${format(new Date(data.date), 'MMMdd').toLowerCase()}-slot${index + 1}`,
        status: "available"
      }));

      // Create each slot as a separate shift in the database
      const promises = slots.map(slot => 
        fetch("/api/shifts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(slot)
        }).then(res => res.json())
      );

      return Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts"] });
      setIsCreateLabDialogOpen(false);
      labForm.reset();
      toast({
        title: "Success",
        description: "Lab session created with instructor slots",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create lab session",
        variant: "destructive",
      });
    },
  });

  // Mutation for deleting shifts
  const deleteShiftMutation = useMutation({
    mutationFn: (shiftId: string) =>
      fetch(`/api/shifts/${shiftId}`, {
        method: "DELETE"
      }).then(res => {
        if (!res.ok) throw new Error("Failed to delete shift");
        return res.json();
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts"] });
      setSelectedShift(null);
      toast({
        title: "Shift Deleted",
        description: "The lab session has been deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete the shift",
        variant: "destructive",
      });
    },
  });

  // Mutation for dropping students from shifts
  const dropStudentMutation = useMutation({
    mutationFn: ({ shiftId, studentId }: { shiftId: string; studentId: string }) =>
      fetch(`/api/shifts/${shiftId}/students/${studentId}`, {
        method: "DELETE"
      }).then(res => {
        if (!res.ok) throw new Error("Failed to drop student");
        return res.json();
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts"] });
      toast({
        title: "Student Dropped",
        description: "Student has been dropped from the shift",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to drop student",
        variant: "destructive",
      });
    },
  });

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Get unique sites from shifts - handle undefined shifts array
  const sites = Array.from(new Set((shifts || []).map((shift: any) => shift.location))).filter(Boolean);

  // Filter shifts based on selected filters
  const getFilteredShifts = () => {
    if (!shifts || !Array.isArray(shifts)) return [];
    return shifts.filter((shift: any) => {
      // Site filter
      if (siteFilter !== "all" && shift.location !== siteFilter) {
        return false;
      }

      // For instructor lab sessions, handle different filtering logic
      if (shift.slotNumber !== undefined) {
        // This is a lab session slot
        if (statusFilter !== "all") {
          if (statusFilter === "available" && shift.status !== "available") {
            return false;
          }
          if (statusFilter === "scheduled" && shift.status !== "filled") {
            return false;
          }
        }
        return true;
      }

      // For regular student shifts
      if (studentFilter !== "all") {
        const isStudentAssigned = shift.scheduledStudents?.some((student: any) => student.id === studentFilter);
        if (!isStudentAssigned) {
          return false;
        }
      }

      // Status filter - Available vs Scheduled for regular shifts
      if (statusFilter !== "all") {
        const hasAvailableSlots = (shift.scheduledStudents?.length || 0) < (shift.studentSlots || 0);
        if (statusFilter === "available" && !hasAvailableSlots) {
          return false;
        }
        if (statusFilter === "scheduled" && hasAvailableSlots) {
          return false;
        }
      }

      return true;
    });
  };

  const getShiftsForDay = (day: Date) => {
    const filteredShifts = getFilteredShifts();
    const dayShifts = filteredShifts.filter((shift: any) => isSameDay(shift.date, day));
    
    // Debug: Check if we have shifts for this day
    if (dayShifts.length === 0) {
      // No additional logging needed
    }
    
    // For instructor lab sessions, consolidate available slots
    const labSessions = dayShifts.filter((shift: any) => shift.slotNumber !== undefined);
    const regularShifts = dayShifts.filter((shift: any) => shift.slotNumber === undefined);
    
    // Group lab sessions by base session (same time, location, position)
    const sessionGroups = new Map();
    
    labSessions.forEach((session: any) => {
      const key = `${session.title}-${session.location}-${session.position}-${session.startTime}`;
      if (!sessionGroups.has(key)) {
        sessionGroups.set(key, []);
      }
      sessionGroups.get(key).push(session);
    });
    
    // Convert groups to display entries
    const consolidatedLabSessions: any[] = [];
    sessionGroups.forEach((sessions: any[]) => {
      const filledSessions = sessions.filter(s => s.status === "filled");
      const availableSessions = sessions.filter(s => s.status === "available");
      
      // Add each filled session as individual entry
      filledSessions.forEach((session: any) => {
        consolidatedLabSessions.push(session);
      });
      
      // Add one consolidated entry for all available slots
      if (availableSessions.length > 0) {
        const firstAvailable = availableSessions[0];
        consolidatedLabSessions.push({
          ...firstAvailable,
          id: `available-${firstAvailable.title}-${firstAvailable.startTime}`,
          availableSlots: availableSessions.length,
          isConsolidated: true
        });
      }
    });
    
    return [...regularShifts, ...consolidatedLabSessions];
  };

  const onSubmit = (data: ShiftFormData) => {
    createShiftMutation.mutate(data);
  };

  const onLabSubmit = (data: ShiftFormData) => {
    createLabSessionMutation.mutate(data);
  };

  const getShiftStatusColor = (status: string) => {
    switch (status) {
      case "open": return "bg-green-100 text-green-800 border-green-200";
      case "closed": return "bg-red-100 text-red-800 border-red-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getDayNumber = (day: Date) => {
    return format(day, "d");
  };

  const isCurrentMonth = (day: Date) => {
    return isSameMonth(day, currentDate);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Lab Shift Schedule</h1>
          <p className="text-gray-600 mt-1">Manage lab sessions and instructor assignments</p>
        </div>
        <div className="flex items-center space-x-4">
          <Select value={viewMode} onValueChange={(value: "month" | "week") => setViewMode(value)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="month">Month</SelectItem>
              <SelectItem value="week">Week</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Create Shift Dialog */}
      {console.log("Rendering Dialog component with open:", isCreateDialogOpen)}
      <Dialog open={isCreateDialogOpen} onOpenChange={(open) => {
        console.log("Dialog onOpenChange called with:", open);
        setIsCreateDialogOpen(open);
      }}>
        <DialogContent className="max-w-md" style={{ zIndex: 9999 }}>
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <GraduationCap className="w-5 h-5 mr-2" />
              Create Lab Session
            </DialogTitle>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cohort</FormLabel>
                    <FormControl>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select cohort" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Skills Lab">Skills Lab</SelectItem>
                          <SelectItem value="Simulation Lab">Simulation Lab</SelectItem>
                          <SelectItem value="Cardiac Lab">Cardiac Lab</SelectItem>
                          <SelectItem value="Airway Lab">Airway Lab</SelectItem>
                          <SelectItem value="IV/Med Lab">IV/Med Lab</SelectItem>
                          <SelectItem value="Assessment Lab">Assessment Lab</SelectItem>
                          <SelectItem value="CPR Training">CPR Training</SelectItem>
                          <SelectItem value="Equipment Training">Equipment Training</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormControl>
                  </FormItem>
                )}
              />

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

              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Skills Lab Room A" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="position"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Session Description</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., IV Insertion Practice" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="levels"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Certification Levels</FormLabel>
                    <FormControl>
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-2">
                          {(Array.isArray(field.value) ? field.value : []).map((level) => (
                            <Badge key={level} variant="secondary" className="flex items-center gap-1">
                              {level === "all" ? "All Levels" : level.toUpperCase()}
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-auto p-0 text-muted-foreground hover:text-foreground"
                                onClick={() => {
                                  const newLevels = (Array.isArray(field.value) ? field.value : []).filter(l => l !== level);
                                  field.onChange(newLevels);
                                }}
                              >
                                <X className="w-3 h-3" />
                              </Button>
                            </Badge>
                          ))}
                        </div>
                        <Select 
                          value="" 
                          onValueChange={(value) => {
                            if (value === "all") {
                              // If "All" is selected, clear other selections and set only "all"
                              field.onChange(["all"]);
                            } else {
                              // If a specific level is selected, remove "all" if present and add the level
                              const currentLevels = (Array.isArray(field.value) ? field.value : []).filter(l => l !== "all");
                              if (!currentLevels.includes(value as any)) {
                                field.onChange([...currentLevels, value]);
                              }
                            }
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Add certification level" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Levels</SelectItem>
                            <SelectItem value="emr">EMR (Emergency Medical Responder)</SelectItem>
                            <SelectItem value="emt">EMT (Emergency Medical Technician)</SelectItem>
                            <SelectItem value="aemt">AEMT (Advanced Emergency Medical Technician)</SelectItem>
                            <SelectItem value="paramedic">Paramedic</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="studentSlots"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Student Capacity</FormLabel>
                    <FormControl>
                      <Select value={field.value?.toString()} onValueChange={(value) => field.onChange(parseInt(value))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select student capacity" />
                        </SelectTrigger>
                        <SelectContent>
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                            <SelectItem key={num} value={num.toString()}>
                              {num} Student{num > 1 ? 's' : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Additional notes about the lab session..."
                        className="min-h-[80px]"
                        {...field} 
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreateDialogOpen(false)}
                  disabled={createShiftMutation.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={createShiftMutation.isPending}>
                  {createShiftMutation.isPending ? "Creating Session..." : "Create Session"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Shift Details Dialog */}
      {selectedShift && (
        <Dialog open={!!selectedShift} onOpenChange={() => setSelectedShift(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center">
                <Calendar className="w-5 h-5 mr-2" />
                {selectedShift.title}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-600">Date & Time</Label>
                  <p className="text-sm">{format(selectedShift.date, "MMMM d, yyyy")}</p>
                  <p className="text-sm text-gray-500">{selectedShift.startTime} - {selectedShift.endTime}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-600">Status</Label>
                  <div className="mt-1">
                    <Badge variant="outline" className={getShiftStatusColor(selectedShift.status)}>
                      {selectedShift.status}
                    </Badge>
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-600">Location</Label>
                <div className="flex items-center mt-1">
                  <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                  <span className="text-sm">{selectedShift.location}</span>
                </div>
              </div>

              {selectedShift.position && (
                <div>
                  <Label className="text-sm font-medium text-gray-600">Position</Label>
                  <p className="text-sm mt-1">{selectedShift.position}</p>
                </div>
              )}

              {selectedShift.employee && (
                <div>
                  <Label className="text-sm font-medium text-gray-600">Preceptor</Label>
                  <div className="flex items-center mt-1">
                    <User className="w-4 h-4 mr-2 text-gray-400" />
                    <span className="text-sm">{selectedShift.employee}</span>
                  </div>
                </div>
              )}

              <div>
                <Label className="text-sm font-medium text-gray-600">Enrolled Students ({selectedShift.scheduledStudents?.length || 0} / {selectedShift.studentSlots})</Label>
                <div className="mt-2 space-y-2">
                  {selectedShift.scheduledStudents && selectedShift.scheduledStudents.length > 0 ? (
                    selectedShift.scheduledStudents.map((student: any, index: number) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded-md">
                        <div className="flex items-center">
                          <User className="w-4 h-4 mr-2 text-gray-400" />
                          <span className="text-sm">{student.name || `Student ${index + 1}`}</span>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => {
                            if (confirm(`Are you sure you want to drop ${student.name || `Student ${index + 1}`} from this shift?`)) {
                              // For now, update locally since we don't have the API endpoint yet
                              const updatedStudents = selectedShift.scheduledStudents.filter((_: any, i: number) => i !== index);
                              setSelectedShift({
                                ...selectedShift,
                                scheduledStudents: updatedStudents
                              });
                              
                              // Use the API endpoint to drop the student
                              dropStudentMutation.mutate({ 
                                shiftId: selectedShift.id, 
                                studentId: student.id || `student-${index + 1}`
                              });
                              
                              toast({
                                title: "Student Dropped",
                                description: `${student.name || `Student ${index + 1}`} has been dropped from the shift`,
                              });
                            }
                          }}
                          disabled={dropStudentMutation.isPending}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-4 text-gray-500">
                      <Users className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                      <p className="text-sm">No students enrolled yet</p>
                    </div>
                  )}
                </div>
              </div>

              {selectedShift.notes && (
                <div>
                  <Label className="text-sm font-medium text-gray-600">Notes</Label>
                  <p className="text-sm mt-1 text-gray-700">{selectedShift.notes}</p>
                </div>
              )}

              <div className="flex justify-between pt-4 border-t">
                <Button 
                  variant="destructive"
                  onClick={() => {
                    if (confirm("Are you sure you want to delete this entire shift? This action cannot be undone.")) {
                      deleteShiftMutation.mutate(selectedShift.id);
                    }
                  }}
                  disabled={deleteShiftMutation.isPending}
                >
                  Delete Shift
                </Button>
                <div className="flex space-x-2">
                  <Button variant="outline" onClick={() => setSelectedShift(null)}>
                    Close
                  </Button>
                  <Button onClick={() => {
                    // Could add edit functionality here
                    toast({
                      title: "Edit Feature",
                      description: "Edit functionality can be added here",
                    });
                  }}>
                    Edit Session
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Lab Section - Direct content without tabs */}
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
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className={showFilters ? "bg-green-50 text-green-600 border-green-200" : ""}
              >
                <Filter className="w-4 h-4 mr-2" />
                Filters
              </Button>
              <Button
                variant="outline"
                onClick={() => setCurrentDate(new Date())}
              >
                Today
              </Button>
              <Button
                onClick={() => {
                  console.log("Create Session button clicked");
                  setIsCreateLabDialogOpen(true);
                  console.log("Lab dialog opened");
                }}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Session
              </Button>
            </div>
          </div>

          {/* Lab Filters Section */}
          {showFilters && (
            <Card className="border-green-200 bg-green-50">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-medium text-green-900 flex items-center">
                    <Filter className="w-4 h-4 mr-2" />
                    Filter Lab Sessions
                  </h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSiteFilter("all");
                      setStudentFilter("all");
                      setStatusFilter("all");
                    }}
                    className="text-green-600 hover:text-green-700"
                  >
                    Clear All
                  </Button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Cohort Filter */}  
                  <div>
                    <Label className="text-sm font-medium text-green-900 mb-2 block">Cohort</Label>
                    <Select value={siteFilter} onValueChange={setSiteFilter}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="All cohorts" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Cohorts</SelectItem>
                        <SelectItem value="skills-lab">Skills Lab</SelectItem>
                        <SelectItem value="simulation">Simulation</SelectItem>
                        <SelectItem value="scenario">Scenario Practice</SelectItem>
                        <SelectItem value="assessment">Assessment</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Instructor Filter */}
                  <div>
                    <Label className="text-sm font-medium text-green-900 mb-2 block">Instructor</Label>
                    <Select value={studentFilter} onValueChange={setStudentFilter}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="All instructors" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Instructors</SelectItem>
                        {students.filter((user: any) => user.role === "instructor" || user.role === "staff").map((instructor: any) => (
                          <SelectItem key={instructor.id} value={instructor.id}>
                            {instructor.name || instructor.username}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Availability Filter */}
                  <div>
                    <Label className="text-sm font-medium text-green-900 mb-2 block">Availability</Label>
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="All sessions" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Sessions</SelectItem>
                        <SelectItem value="available">Need Instructor</SelectItem>
                        <SelectItem value="scheduled">Instructor Assigned</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Active Lab Filters Display */}
                {(siteFilter !== "all" || studentFilter !== "all" || statusFilter !== "all") && (
                  <div className="mt-4 pt-4 border-t border-green-200">
                    <div className="flex flex-wrap gap-2">
                      {siteFilter !== "all" && (
                        <Badge variant="secondary" className="bg-green-100 text-green-800">
                          Type: {siteFilter}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="ml-1 h-auto p-0 text-green-600 hover:text-green-800"
                            onClick={() => setSiteFilter("all")}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </Badge>
                      )}
                      {studentFilter !== "all" && (
                        <Badge variant="secondary" className="bg-green-100 text-green-800">
                          Instructor: {students.find((s: any) => s.id === studentFilter)?.name || studentFilter}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="ml-1 h-auto p-0 text-green-600 hover:text-green-800"
                            onClick={() => setStudentFilter("all")}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </Badge>
                      )}
                      {statusFilter !== "all" && (
                        <Badge variant="secondary" className="bg-green-100 text-green-800">
                          Status: {statusFilter === "available" ? "Need Instructor" : "Instructor Assigned"}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="ml-1 h-auto p-0 text-green-600 hover:text-green-800"
                            onClick={() => setStatusFilter("all")}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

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
              {isLoading ? (
                <div className="col-span-7 p-8 text-center text-gray-500">
                  Loading lab sessions...
                </div>
              ) : (
                monthDays.map((day, index) => {
                  const shiftsForDay = getShiftsForDay(day);
                  const isCurrentDay = isToday(day);
                  const isInCurrentMonth = isCurrentMonth(day);

                  return (
                    <div
                      key={index}
                      className={`min-h-[120px] p-2 border-r border-b last:border-r-0 ${
                        !isInCurrentMonth ? "bg-gray-50 text-gray-400" : "bg-white"
                      } ${isCurrentDay ? "bg-green-50" : ""}`}
                    >
                      <div className={`text-sm font-medium mb-2 ${isCurrentDay ? "text-green-600" : ""}`}>
                        {getDayNumber(day)}
                      </div>
                      <div className="space-y-1">
                        {shiftsForDay
                          .filter((shift: any) => shift.slotNumber !== undefined || shift.isConsolidated) // Only show instructor lab sessions
                          .map((shift: any) => {
                          const isFilled = shift.status === "filled";
                          const isConsolidated = shift.isConsolidated;
                          
                          return (
                            <div
                              key={shift.id}
                              className={`text-xs p-1 rounded cursor-pointer hover:shadow-sm transition-shadow border ${
                                isFilled 
                                  ? "bg-slate-100 text-navy-900 border-slate-200" 
                                  : "bg-green-100 text-green-800 border-green-200"
                              }`}
                              onClick={() => setSelectedLabSession(shift)}
                            >
                              <div className="font-medium truncate">
                                {shift.title} Lab {isConsolidated 
                                  ? `(${shift.availableSlots} available)` 
                                  : `- Slot ${shift.slotNumber}`
                                }
                              </div>
                              <div className="flex items-center space-x-1 text-[10px] text-green-600">
                                <Clock className="w-3 h-3" />
                                <span>{shift.startTime}-{shift.endTime}</span>
                              </div>
                              <div className="flex items-center space-x-1 text-[10px]">
                                <GraduationCap className="w-3 h-3" />
                                <span className={isFilled ? "text-navy-800" : "text-green-600"}>
                                  {shift.employee || "Available to Teach"}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

      {/* Create Lab Session Dialog */}
      <Dialog open={isCreateLabDialogOpen} onOpenChange={setIsCreateLabDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <GraduationCap className="w-5 h-5 mr-2 text-green-600" />
              Create Lab Session
            </DialogTitle>
          </DialogHeader>

          <Form {...labForm}>
            <form onSubmit={labForm.handleSubmit(onLabSubmit)} className="space-y-4">
              <FormField
                control={labForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cohort</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select cohort" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="EMR">EMR</SelectItem>
                        <SelectItem value="EMT">EMT</SelectItem>
                        <SelectItem value="AEMT">AEMT</SelectItem>
                        <SelectItem value="Paramedic">Paramedic</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={labForm.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={labForm.control}
                  name="studentSlots"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Instructor Slots</FormLabel>
                      <Select onValueChange={(value) => field.onChange(parseInt(value))} defaultValue={field.value?.toString()}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select slots" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                            <SelectItem key={num} value={num.toString()}>
                              {num} Instructor{num > 1 ? 's' : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={labForm.control}
                  name="startTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Time</FormLabel>
                      <FormControl>
                        <Input type="time" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={labForm.control}
                  name="endTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End Time</FormLabel>
                      <FormControl>
                        <Input type="time" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={labForm.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Skills Lab Room A" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={labForm.control}
                name="position"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Session Description</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., IV Insertion Practice" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={labForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Additional notes about the lab session..."
                        className="min-h-[80px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsCreateLabDialogOpen(false);
                    labForm.reset();
                  }}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  className="bg-green-600 hover:bg-green-700"
                  disabled={createLabSessionMutation.isPending}
                >
                  {createLabSessionMutation.isPending ? "Creating..." : "Create Session"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Lab Session Details Dialog */}
      {selectedLabSession && (
        <Dialog open={!!selectedLabSession} onOpenChange={() => setSelectedLabSession(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center">
                <GraduationCap className="w-5 h-5 mr-2 text-green-600" />
                {selectedLabSession.title} Lab - Instructor Slot {selectedLabSession.slotNumber}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-600">Date & Time</Label>
                  <p className="text-sm">{format(selectedLabSession.date, "MMMM d, yyyy")}</p>
                  <p className="text-sm text-gray-500">{selectedLabSession.startTime} - {selectedLabSession.endTime}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-600">Cohort</Label>
                  <div className="mt-1">
                    <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">
                      {selectedLabSession.title}
                    </Badge>
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-600">Location</Label>
                <div className="flex items-center mt-1">
                  <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                  <span className="text-sm">{selectedLabSession.location}</span>
                </div>
              </div>

              {selectedLabSession.position && (
                <div>
                  <Label className="text-sm font-medium text-gray-600">Session Description</Label>
                  <p className="text-sm mt-1">{selectedLabSession.position}</p>
                </div>
              )}

              <div>
                <Label className="text-sm font-medium text-gray-600">Instructor Slot Status</Label>
                <div className="flex items-center mt-1">
                  <Users className="w-4 h-4 mr-2 text-gray-400" />
                  <span className="text-sm">
                    Slot {selectedLabSession.slotNumber} of {selectedLabSession.totalSlots} total instructor positions
                  </span>
                </div>
                <div className="mt-2">
                  <Badge 
                    variant="outline" 
                    className={selectedLabSession.status === "filled" 
                      ? "bg-slate-100 text-navy-900 border-slate-200" 
                      : "bg-green-100 text-green-800 border-green-200"
                    }
                  >
                    {selectedLabSession.status === "filled" ? "Instructor Assigned" : "Available for Signup"}
                  </Badge>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-600">Instructor Assignment</Label>
                <div className="flex items-center mt-1">
                  <GraduationCap className="w-4 h-4 mr-2 text-gray-400" />
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">
                      {selectedLabSession.employee || "Instructor Needed"}
                    </span>
                    {selectedLabSession.instructorContact && (
                      <span className="text-xs text-gray-500">
                        {selectedLabSession.instructorContact}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {selectedLabSession.notes && (
                <div>
                  <Label className="text-sm font-medium text-gray-600">Notes</Label>
                  <p className="text-sm mt-1 text-gray-700">{selectedLabSession.notes}</p>
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-4">
                <Button 
                  variant="outline" 
                  onClick={() => setSelectedLabSession(null)}
                >
                  Close
                </Button>
                {selectedLabSession.status === "available" ? (
                  <Button 
                    className="bg-green-600 hover:bg-green-700"
                    onClick={() => {
                      console.log("Instructor signing up for slot:", selectedLabSession.id);
                      setSelectedLabSession(null);
                    }}
                  >
                    Sign Up to Teach
                  </Button>
                ) : (
                  <>
                    <Button 
                      variant="outline"
                      onClick={() => {
                        setIsEditLabDialogOpen(true);
                        setSelectedLabSession(null);
                      }}
                      className="text-navy-800 border-slate-200 hover:bg-slate-50"
                    >
                      Edit Assignment
                    </Button>
                    <Button 
                      variant="destructive"
                      onClick={() => {
                        console.log("Instructor dropping from slot:", selectedLabSession.id);
                        setSelectedLabSession(null);
                      }}
                    >
                      Delete Shift
                    </Button>
                  </>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Edit Lab Session Dialog */}
      <Dialog open={isEditLabDialogOpen} onOpenChange={setIsEditLabDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <GraduationCap className="w-5 h-5 mr-2 text-green-600" />
              Edit Lab Session
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label>Cohort</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select cohort" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EMR">EMR</SelectItem>
                  <SelectItem value="EMT">EMT</SelectItem>
                  <SelectItem value="AEMT">AEMT</SelectItem>
                  <SelectItem value="Paramedic">Paramedic</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Date</Label>
                <Input type="date" defaultValue={format(new Date(), "yyyy-MM-dd")} />
              </div>
              <div>
                <Label>Slots</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select slots" />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                      <SelectItem key={num} value={num.toString()}>
                        {num} Slots
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Start Time</Label>
                <Input type="time" defaultValue="09:00" />
              </div>
              <div>
                <Label>End Time</Label>
                <Input type="time" defaultValue="12:00" />
              </div>
            </div>

            <div>
              <Label>Location</Label>
              <Input placeholder="e.g., Skills Lab Room A" />
            </div>

            <div>
              <Label>Session Description</Label>
              <Input placeholder="e.g., IV Insertion Practice" />
            </div>

            <div>
              <Label>Notes</Label>
              <Textarea 
                placeholder="Additional notes about the lab session..."
                className="min-h-[80px]"
              />
            </div>

            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditLabDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button 
                className="bg-green-600 hover:bg-green-700"
                onClick={() => {
                  console.log("Lab session updated");
                  setIsEditLabDialogOpen(false);
                }}
              >
                Update Session
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}