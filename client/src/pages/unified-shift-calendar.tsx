import { useState, useEffect } from "react";
import { useLocation } from "wouter";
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
import { Calendar, Plus, Clock, MapPin, Users, User, Filter, X, GraduationCap, UserCheck, Beaker, FlaskConical, Stethoscope, Building2, Settings } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, isToday, isSameMonth, getDay } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import type { SignupWindow } from "@shared/schema";
import { findSignupWindow } from "@shared/shiftPolicies";
import { useAuth } from "@/contexts/AuthContext";

// Unified shift schema that handles both types
const unifiedShiftSchema = z.object({
  title: z.string().min(1, "Title is required"),
  location: z.string().min(1, "Location is required"),
  position: z.string().optional(),
  date: z.string().min(1, "Date is required"),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
  notes: z.string().optional(),
  shiftType: z.enum(["clinical", "field", "capstone", "lab"]).default("clinical"),
  // Lab-specific fields (optional for clinical/field shifts)
  labType: z.string().optional(),
  sessionType: z.string().optional(),
  skills: z.array(z.string()).optional(),
  certificationLevel: z.enum(["emr", "emt", "aemt", "paramedic"]).optional(),
  instructorId: z.string().optional(),
  // Capacity fields (studentSlots for clinical/field, maxStudents for lab)
  studentSlots: z.number().min(1).optional(),
  maxStudents: z.number().min(1).optional(),
});

// Rotation schema for clinical rotations
const rotationSchema = z.object({
  rotationType: z.enum(["EMS", "Hospital"]),
  location: z.string().min(1, "Location is required"),
  supervisorName: z.string().min(1, "Supervisor name is required"),
  supervisorEmail: z.string().email("Valid email is required"),
  levels: z.array(z.enum(["all", "emr", "emt", "aemt", "paramedic"])).min(1, "At least one certification level is required"),
  notes: z.string().optional(),
});

type UnifiedShiftFormData = z.infer<typeof unifiedShiftSchema>;
type RotationFormData = z.infer<typeof rotationSchema>;

// Shift type options
const shiftTypeOptions = [
  { value: "clinical", label: "Clinical Shift", icon: Stethoscope },
  { value: "field", label: "Field Shift", icon: Building2 },
  { value: "capstone", label: "Capstone Shift", icon: GraduationCap },
  { value: "lab", label: "Lab Session", icon: Beaker },
];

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

export default function UnifiedShiftCalendar() {
  const [location] = useLocation();
  const { user, isAuthenticated } = useAuth();
  
  // Determine if user is accessing from admin portal or student portal
  const isAdminPortal = location.startsWith('/admin') || location.startsWith('/manage') || location.startsWith('/cohort-requirements') || location.startsWith('/reports') || location.startsWith('/clinical-forms') || location.startsWith('/patients') || location.startsWith('/lab-results') || location.startsWith('/equipment') || location.startsWith('/shift-scheduling') || location.startsWith('/student-shift-scheduling') || location.startsWith('/field-clinical-shift-settings') || location.startsWith('/student-progress-report');

  // Student-specific state and data
  const isStudent = !isAdminPortal && user?.role === 'student';
  const isInstructor = !isAdminPortal && user?.role === 'instructor';
  const studentId = isStudent && user ? user.id : null;
  
  const [currentDate, setCurrentDate] = useState(new Date());


  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isCreateRotationDialogOpen, setIsCreateRotationDialogOpen] = useState(false);
  const [isManageRotationsDialogOpen, setIsManageRotationsDialogOpen] = useState(false);
  const [selectedShift, setSelectedShift] = useState<any>(null);
  const [editingRotation, setEditingRotation] = useState<any>(null);
  
  // Filter states
  const [locationFilter, setLocationFilter] = useState<string>("all");
  const [shiftTypeFilter, setShiftTypeFilter] = useState<string>("all");
  const [certLevelFilter, setCertLevelFilter] = useState<string>("all");
  const [showFilters, setShowFilters] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<UnifiedShiftFormData>({
    resolver: zodResolver(unifiedShiftSchema),
    defaultValues: {
      title: "",
      location: "",
      position: "",
      date: format(new Date(), "yyyy-MM-dd"),
      startTime: "07:00",
      endTime: "19:00",
      notes: "",
      shiftType: "clinical",
      labType: "",
      sessionType: "",
      skills: [],
      certificationLevel: "paramedic",
      instructorId: "",
      studentSlots: 1,
      maxStudents: 8,
    },
  });

  const rotationForm = useForm<RotationFormData>({
    resolver: zodResolver(rotationSchema),
    defaultValues: {
      rotationType: "Hospital" as "EMS" | "Hospital",
      location: "",
      supervisorName: "",
      supervisorEmail: "",
      levels: ["all"],
      notes: "",
    },
  });

  // Fetch unified shifts from API (both clinical/field shifts and lab sessions)
  const { data: unifiedShifts = [], isLoading } = useQuery({
    queryKey: ["/api/unified-shifts"],
    // Open slots change as other students sign up
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });


  
  // Get unique locations from shifts for dynamic filter options
  const uniqueLocations = Array.from(new Set(unifiedShifts.map((shift: any) => shift.location))).sort();

  // Student-specific data fetching
  const { data: studentCohorts = [] } = useQuery({
    queryKey: ["/api/cohort-students/student", studentId],
    enabled: !!studentId,
  });

  const { data: enrolledShifts = [] } = useQuery({
    queryKey: ["/api/shifts/student", studentId],
    enabled: !!studentId,
    // The clinical coordinator can update units and times, so always load the latest
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });



  // When this student's cohort may sign up
  const { data: signupWindows } = useQuery<{ cohortId?: string; windows: (SignupWindow & { mySignups: number })[] }>({
    queryKey: ["/api/students", studentId, "signup-windows"],
    enabled: !!studentId,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });

  // Create unified shift mutation
  const createShiftMutation = useMutation({
    mutationFn: async (data: UnifiedShiftFormData) => {
      return apiRequest("POST", "/api/unified-shifts", data);
    },
    onSuccess: () => {
      toast({
        title: "Shift Created!",
        description: "The shift has been scheduled successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/unified-shifts"] });
      setIsCreateDialogOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error Creating Shift",
        description: error.message || "Failed to create shift. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle form submission
  const handleCreateShift = (data: UnifiedShiftFormData) => {
    // Additional validation for lab sessions
    if (data.shiftType === "lab") {
      if (!data.labType || !data.sessionType || !data.certificationLevel) {
        toast({
          title: "Validation Error",
          description: "Lab sessions require Lab Type, Session Type, and Certification Level.",
          variant: "destructive",
        });
        return;
      }
    }
    
    createShiftMutation.mutate(data);
  };

  // Student shift signup/signout mutations
  const signupMutation = useMutation({
    mutationFn: async ({ shiftId }: { shiftId: string }) => {
      if (!studentId) {
        throw new Error("Student ID not available. Please log in again.");
      }
      return (await apiRequest("POST", `/api/shifts/${shiftId}/signup`, { studentId })).json();
    },
    onSuccess: (data: { needsApproval: boolean }, variables) => {
      const status = data.needsApproval ? "pending" : "scheduled";
      toast(data.needsApproval
        ? { title: "Signup Sent for Approval", description: "Your program will approve it before the shift is yours." }
        : { title: "Successfully Signed Up!", description: "You have been registered for this shift." });
      
      // Immediately update the local state for instant UI feedback
      queryClient.setQueryData(["/api/shifts/student", studentId], (oldData: any) => {
        if (!oldData) return oldData;
        return [...oldData, { shiftId: variables.shiftId, studentId, status }];
      });
      
      // Also update the unified shifts to show updated capacity
      queryClient.setQueryData(["/api/unified-shifts"], (oldData: any) => {
        if (!oldData) return oldData;
        return oldData.map((shift: any) => {
          if (shift.id === variables.shiftId) {
            if (shift.shiftType === "lab") {
              return { ...shift, currentStudents: (shift.currentStudents || 0) + 1 };
            } else {
              const currentScheduled = shift.scheduledStudents || [];
              return { 
                ...shift, 
                scheduledStudents: [...currentScheduled, { studentId, status: "scheduled" }]
              };
            }
          }
          return shift;
        });
      });
      
      // Then invalidate queries to ensure data consistency
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/student", studentId] });
      queryClient.invalidateQueries({ queryKey: ["/api/students", studentId, "signup-windows"] });
      queryClient.invalidateQueries({ queryKey: ["/api/unified-shifts"] });
      
      setSelectedShift(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Signup Failed",
        description: errorMessage(error) || "Failed to sign up for shift. Please try again.",
        variant: "destructive",
      });
    },
  });

  const signoutMutation = useMutation({
    mutationFn: async ({ shiftId }: { shiftId: string }) => {
      if (!studentId) {
        throw new Error("Student ID not available. Please log in again.");
      }
      return apiRequest("DELETE", `/api/shifts/${shiftId}/students/${studentId}`);
    },
    onSuccess: (data, variables) => {
      toast({
        title: "Successfully Signed Out!",
        description: "You have been removed from this shift.",
      });
      
      // Immediately update the local state for instant UI feedback
      queryClient.setQueryData(["/api/shifts/student", studentId], (oldData: any) => {
        if (!oldData) return oldData;
        return oldData.filter((enrollment: any) => enrollment.shiftId !== variables.shiftId);
      });
      
      // Also update the unified shifts to show updated capacity
      queryClient.setQueryData(["/api/unified-shifts"], (oldData: any) => {
        if (!oldData) return oldData;
        return oldData.map((shift: any) => {
          if (shift.id === variables.shiftId) {
            if (shift.shiftType === "lab") {
              return { ...shift, currentStudents: Math.max(0, (shift.currentStudents || 0) - 1) };
            } else {
              const currentScheduled = shift.scheduledStudents || [];
              return { 
                ...shift, 
                scheduledStudents: currentScheduled.filter((s: any) => s.studentId !== studentId)
              };
            }
          }
          return shift;
        });
      });
      
      // Then invalidate queries to ensure data consistency
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/student", studentId] });
      queryClient.invalidateQueries({ queryKey: ["/api/students", studentId, "signup-windows"] });
      queryClient.invalidateQueries({ queryKey: ["/api/unified-shifts"] });
      
      setSelectedShift(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Signout Failed",
        description: errorMessage(error) || "Failed to sign out from shift. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Get calendar days for current month
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Student helper functions
  const isStudentEnrolledInShift = (shiftId: string) => {
    if (!isStudent || !studentId || !enrolledShifts) return false;
    
    const isEnrolled = enrolledShifts.some((enrollment: any) => enrollment.shiftId === shiftId);
    

    
    return isEnrolled;
  };



  // Helper function to parse shift dates consistently
  const parseShiftDate = (dateString: string) => {
    // If it's a string like "2025-01-15", parse it directly to local time
    if (dateString.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const [year, month, day] = dateString.split('-').map(Number);
      // Create date in local timezone to avoid UTC conversion issues
      return new Date(year, month - 1, day);
    } else {
      // Try parsing as ISO string
      return new Date(dateString);
    }
  };

  // Why the signup windows keep this student from signing up for a shift, or null if they don't
  const getSignupProblem = (shift: any): string | null => {
    if (!signupWindows) return null;
    const { windows, cohortId } = signupWindows;
    const found = findSignupWindow(windows, cohortId, shift.date, id => windows.find(window => window.id === id)?.mySignups ?? 0);
    return "problem" in found ? found.problem : null;
  };

  // Check if a shift has already passed (for display purposes - compares dates only)
  const isShiftInPast = (shift: any) => {
    const shiftDate = parseShiftDate(shift.date);
    const today = new Date();
    
    // Reset time to start of day for accurate date comparison
    const shiftDay = new Date(shiftDate.getFullYear(), shiftDate.getMonth(), shiftDate.getDate());
    const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    
    const isPast = shiftDay < todayDay;
    
    return isPast;
  };

  // Check if a shift is available for signup (compares actual shift start time)
  const isShiftAvailableForSignup = (shift: any) => {
    const shiftDate = parseShiftDate(shift.date);
    
    // Parse start time (e.g., "07:00" -> 7 hours, 0 minutes)
    const [startHours, startMinutes] = (shift.startTime || "00:00").split(':').map(Number);
    const shiftStartDateTime = new Date(shiftDate);
    shiftStartDateTime.setHours(startHours, startMinutes, 0, 0);
    
    const now = new Date();
    
    // Shift is available for signup if it hasn't started yet
    return now < shiftStartDateTime;
  };

  // This student's own signup for a shift, with the unit and times the site assigned
  const getEnrollment = (shiftId: string) =>
    isStudent ? (enrolledShifts as any[]).find((enrollment: any) => enrollment.shiftId === shiftId) : undefined;
  const getShiftTimes = (shift: any) => {
    const { startTime, endTime } = getEnrollment(shift.id)?.shift ?? shift;
    return `${startTime} - ${endTime}`;
  };

  // Get shift capacity information
  const getShiftCapacity = (shift: any) => {
    if (shift.shiftType === "lab") {
      // For lab sessions, use maxStudents and currentStudents
      const maxStudents = shift.maxStudents ?? Infinity; // no limit when a whole cohort has lab
      const currentStudents = shift.currentStudents || 0;
      return {
        total: maxStudents,
        enrolled: currentStudents,
        available: Math.max(0, maxStudents - currentStudents)
      };
    } else {
      // For clinical/field shifts, use studentSlots
      const totalSlots = shift.studentSlots || 0;
      const enrolled = shift.currentStudents || 0;
      return {
        total: totalSlots,
        enrolled,
        available: Math.max(0, totalSlots - enrolled)
      };
    }
  };

  const isShiftAvailableForStudent = (shift: any) => {
    if (!isStudent || !studentId) return true; // Admins can see all shifts, or if no student ID
    
    // Check if shift is available for signup (compares actual end time)
    if (!isShiftAvailableForSignup(shift)) return false;
    
    // Check if student is already enrolled
    if (isStudentEnrolledInShift(shift.id)) return false;
    
    // Check capacity
    const capacity = getShiftCapacity(shift);
    if (capacity.available <= 0) return false;
    
    // Check if shift is for student's cohort or certification level
    const activeCohort = (studentCohorts as any[]).find((sc: any) => sc.status === "active");
    if (activeCohort) {
      // Check if shift is for student's cohort
      if (shift.cohortId && shift.cohortId !== activeCohort.cohortId) {
        return false;
      }
    }

    // Check certification level compatibility
    if (shift.certificationLevels && shift.certificationLevels.length > 0) {
      const studentLevel = activeCohort?.certificationLevel || "emt"; // Default fallback
      if (!shift.certificationLevels.includes(studentLevel) && !shift.certificationLevels.includes("all")) {
        return false;
      }
    }
    
    return true;
  };

  // Group shifts by date
  const shiftsByDate = unifiedShifts.reduce((acc: any, shift: any) => {
    const shiftDate = parseShiftDate(shift.date);
    
    const dateKey = format(shiftDate, "yyyy-MM-dd");
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(shift);
    return acc;
  }, {});

  // Get shifts for a specific day
  const getShiftsForDay = (day: Date) => {
    const dateKey = format(day, "yyyy-MM-dd");
    return shiftsByDate[dateKey] || [];
  };

  // Filter shifts based on current filters
  const filteredShifts = (shift: any) => {
    // Role-based shift type restriction
    if (isStudent) {
      // Students only see field and clinical shifts
      if (shift.shiftType === "lab") return false;
    } else if (isInstructor) {
      // Instructors only see lab shifts
      if (shift.shiftType !== "lab") return false;
    }
    // Admins see everything

    if (locationFilter !== "all" && shift.location !== locationFilter) return false;
    if (shiftTypeFilter !== "all" && shift.shiftType !== shiftTypeFilter) return false;
    if (certLevelFilter !== "all" && shift.certificationLevel !== certLevelFilter) return false;

    // For students, show all shifts but mark them as available/unavailable
    // Don't filter out past shifts - let them render with "Past" status
    if (isStudent && studentId) {
      // Only filter out shifts that are completely unavailable (wrong cohort/cert level)
      // But keep past shifts to show their "Past" status
      const activeCohort = (studentCohorts as any[]).find((sc: any) => sc.status === "active");
      if (activeCohort) {
        // Check if shift is for student's cohort
        if (shift.cohortId && shift.cohortId !== activeCohort.cohortId) {
          return false;
        }
      }

      // Check certification level compatibility
      if (shift.certificationLevels && shift.certificationLevels.length > 0) {
        const studentLevel = activeCohort?.certificationLevel || "emt"; // Default fallback
        if (!shift.certificationLevels.includes(studentLevel) && !shift.certificationLevels.includes("all")) {
          return false;
        }
      }
    }
    
    return true;
  };

  // Get shift color based on type
  const getShiftColor = (shift: any) => {
    switch (shift.shiftType) {
      case "clinical":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "field":
        return "bg-green-100 text-green-800 border-green-200";
      case "capstone":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "lab":
        return "bg-purple-100 text-purple-800 border-purple-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  // Get shift icon based on type
  const getShiftIcon = (shift: any) => {
    switch (shift.shiftType) {
      case "clinical":
        return <Stethoscope className="w-3 h-3" />;
      case "field":
        return <Building2 className="w-3 h-3" />;
      case "capstone":
        return <GraduationCap className="w-3 h-3" />;
      case "lab":
        return <Beaker className="w-3 h-3" />;
      default:
        return <Calendar className="w-3 h-3" />;
    }
  };

  return (
    <div className="p-6 space-y-6">
             {/* Header */}
       <div className="flex items-center justify-between">
         <div>
           <h1 className="text-3xl font-bold text-foreground">
             {isAdminPortal ? "Unified Shift Calendar" : isInstructor ? "Lab Session Calendar" : "Field & Clinical Shift Calendar"}
           </h1>
           <p className="text-muted-foreground">
             {isAdminPortal
               ? "Manage all clinical, field, and lab sessions in one place"
               : isInstructor
               ? "View and sign up for available lab sessions"
               : "View and sign up for available field and clinical shifts"
             }
           </p>
           
           {/* Student enrollment summary */}
           {isStudent && studentId && enrolledShifts && (
             <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
               <div className="flex items-center gap-2 text-sm text-blue-800">
                 <Calendar className="w-4 h-4" />
                 <span className="font-medium">Your Enrollment Summary:</span>
                 <Badge variant="outline" className="text-blue-700 border-blue-700">
                   {enrolledShifts.length} shift{enrolledShifts.length !== 1 ? 's' : ''} enrolled
                 </Badge>
               </div>
             </div>
           )}
         </div>
         <div className="flex items-center space-x-4">
           {/* Admin-only controls */}
           {isAdminPortal && (
             <>
               <div className="flex items-center space-x-2">
                 <Button 
                   onClick={() => setIsCreateDialogOpen(true)}
                   className="bg-blue-600 hover:bg-blue-700"
                 >
                   <Plus className="w-4 h-4 mr-2" />
                   Create Shift
                 </Button>
                 <Button 
                   onClick={() => setIsManageRotationsDialogOpen(true)}
                   variant="outline"
                   className="border-purple-600 text-purple-600 hover:bg-purple-50"
                 >
                   <Settings className="w-4 h-4 mr-2" />
                   Manage Rotations
                 </Button>
               </div>
             </>
           )}
           

         </div>
       </div>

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

                 {/* Filters - Admin only */}
         {isAdminPortal && (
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
         )}
      </div>

             {/* Filter Panel - Admin only */}
       {isAdminPortal && showFilters && (
         <Card>
           <CardContent className="p-4">
             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
               <div>
                 <Label htmlFor="location-filter" className="text-sm font-medium">Location</Label>
                                  <Select value={locationFilter} onValueChange={setLocationFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Locations" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Locations</SelectItem>
                      {Array.from(new Set(unifiedShifts.map((shift: any) => shift.location))).sort().map(location => (
                        <SelectItem key={location} value={location}>
                          {location}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
               </div>
               
               <div>
                 <Label htmlFor="shift-type-filter" className="text-sm font-medium">Shift Type</Label>
                 <Select value={shiftTypeFilter} onValueChange={setShiftTypeFilter}>
                   <SelectTrigger>
                     <SelectValue placeholder="All Types" />
                   </SelectTrigger>
                   <SelectContent>
                     <SelectItem value="all">All Types</SelectItem>
                     <SelectItem value="clinical">Clinical</SelectItem>
                     <SelectItem value="field">Field</SelectItem>
                     <SelectItem value="capstone">Capstone</SelectItem>
                     <SelectItem value="lab">Lab</SelectItem>
                   </SelectContent>
                 </Select>
               </div>
               
               <div>
                 <Label htmlFor="cert-level-filter" className="text-sm font-medium">Certification Level</Label>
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
             </div>
           </CardContent>
         </Card>
       )}

                    {/* Calendar Grid */}
       <Card>
         <CardContent className="p-6">
           {isLoading ? (
             <div className="flex items-center justify-center py-12">
               <div className="text-center">
                 <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                 <p className="text-muted-foreground">Loading shifts...</p>
               </div>
             </div>
           ) : (
             <>
               {/* Calendar Header */}
               <div className="grid grid-cols-7 gap-1 mb-4">
                 {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
                   <div key={day} className="text-center font-medium text-sm text-muted-foreground p-2">
                     {day}
                   </div>
                 ))}
               </div>
               
               {/* Calendar Days */}
               <div className="grid grid-cols-7 gap-1">
                 {/* Empty cells so the 1st lands on the right weekday */}
                 {Array.from({ length: getDay(monthStart) }, (_, i) => <div key={`empty-${i}`} />)}
                 {monthDays.map(day => {
                   const dayShifts = getShiftsForDay(day).filter(filteredShifts);
                   
                   return (
                     <div 
                       key={day.toISOString()} 
                       className={`min-h-[120px] p-2 border rounded-lg ${
                         isToday(day) ? "bg-blue-50 border-blue-200" : "bg-background"
                       } ${!isSameMonth(day, currentDate) ? "opacity-50" : ""}`}
                     >
                       <div className="font-medium text-sm mb-2">
                         {format(day, "d")}
                       </div>
                       <div className="space-y-1">
                         {dayShifts.map((shift: any) => (
                           <div 
                             key={shift.id}
                             className={`p-2 rounded text-xs cursor-pointer hover:shadow-sm transition-shadow border ${getShiftColor(shift)} ${
                               isShiftInPast(shift) ? 'opacity-50 grayscale' : ''
                             }`}
                             onClick={() => setSelectedShift(shift)}
                           >
                             <div className="font-medium truncate mb-1">
                               {shift.title}
                             </div>
                             <div className="text-xs opacity-75 mb-1">
                               {getShiftTimes(shift)}
                             </div>
                             <div className="text-xs opacity-75 mb-1">
                               {shift.location}
                             </div>
                             <div className="flex items-center justify-between text-xs">
                               <Badge variant="outline" className="text-xs">
                                 {shift.shiftType}
                               </Badge>
                               {isStudent && studentId && isStudentEnrolledInShift(shift.id) && (
                                 <Badge variant="default" className="text-xs bg-green-600">
                                   Enrolled
                                 </Badge>
                               )}
                             </div>
                           </div>
                         ))}
                       </div>
                     </div>
                   );
                 })}
               </div>
             </>
           )}
         </CardContent>
       </Card>

      {/* Create Shift Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Shift</DialogTitle>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleCreateShift)} className="space-y-4">
              <Tabs defaultValue="basic" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="basic">Basic Info</TabsTrigger>
                  <TabsTrigger value="schedule">Schedule</TabsTrigger>
                  <TabsTrigger value="details">Details</TabsTrigger>
                </TabsList>
                
                <TabsContent value="basic" className="space-y-4">
                  <FormField
                    control={form.control}
                    name="shiftType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Shift Type *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select shift type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {shiftTypeOptions.map(type => (
                              <SelectItem key={type.value} value={type.value}>
                                <div className="flex items-center gap-2">
                                  <type.icon className="w-4 h-4" />
                                  {type.label}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title *</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter shift title" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Location *</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter location" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="position"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Position</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter position (optional)" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </TabsContent>
                
                <TabsContent value="schedule" className="space-y-4">
                  <FormField
                    control={form.control}
                    name="date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Date *</FormLabel>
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
                          <FormLabel>Start Time *</FormLabel>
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
                          <FormLabel>End Time *</FormLabel>
                          <FormControl>
                            <Input type="time" {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={form.control}
                    name={form.watch("shiftType") === "lab" ? "maxStudents" : "studentSlots"}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {form.watch("shiftType") === "lab" ? "Max Students" : "Student Slots"} *
                        </FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field} 
                            onChange={(e) => field.onChange(parseInt(e.target.value))}
                            min={1}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </TabsContent>
                
                <TabsContent value="details" className="space-y-4">
                  {/* Lab-specific fields - only show for lab sessions */}
                  {form.watch("shiftType") === "lab" && (
                    <>
                      <FormField
                        control={form.control}
                        name="labType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Lab Type *</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select lab type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {labTypeOptions.map(type => (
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
                        name="sessionType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Session Type *</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select session type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {sessionTypeOptions.map(type => (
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
                        name="certificationLevel"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Certification Level *</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                    </>
                  )}
                  
                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notes</FormLabel>
                        <FormControl>
                          <Textarea {...field} placeholder="Enter any additional notes" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </TabsContent>
              </Tabs>
              
              <div className="flex justify-end space-x-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreateDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={createShiftMutation.isPending}>
                  {createShiftMutation.isPending ? "Creating..." : "Create Shift"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Shift Details Dialog */}
      {selectedShift && (
        <Dialog open={!!selectedShift} onOpenChange={() => setSelectedShift(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {getShiftIcon(selectedShift)}
                {selectedShift.title}
              </DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Type</Label>
                  <p className="font-medium">{selectedShift.shiftType}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Location</Label>
                  <p className="font-medium">{selectedShift.location}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Date</Label>
                  <p className="font-medium">
                    {format(parseShiftDate(selectedShift.date), "MMM dd, yyyy")}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Time</Label>
                  <p className="font-medium">
                    {getShiftTimes(selectedShift)}
                  </p>
                </div>
                {getEnrollment(selectedShift.id) && selectedShift.shiftType !== "lab" && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Unit</Label>
                    <p className="font-medium">{getEnrollment(selectedShift.id).assignedUnit || "Not confirmed yet"}</p>
                  </div>
                )}
                {isStudent && studentId && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Your Status</Label>
                    <p className="text-xs text-muted-foreground mt-1">
                      {(() => {
                        if (isStudentEnrolledInShift(selectedShift.id)) {
                          return getEnrollment(selectedShift.id)?.status === "pending"
                            ? "Waiting for your program to approve this signup"
                            : "You are enrolled in this shift";
                        } else if (isShiftInPast(selectedShift)) {
                          return "This shift has already passed and cannot be signed up for";
                        } else if (getShiftCapacity(selectedShift).available <= 0) {
                          return "This shift is full";
                        } else if (getSignupProblem(selectedShift)) {
                          return getSignupProblem(selectedShift);
                        } else {
                          return "You can sign up for this shift";
                        }
                      })()}
                    </p>
                  </div>
                )}
                {selectedShift.shiftType === "lab" && (
                  <>
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Lab Type</Label>
                      <p className="font-medium">{selectedShift.labType}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Session Type</Label>
                      <p className="font-medium">{selectedShift.sessionType}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Certification Level</Label>
                      <p className="font-medium">{selectedShift.certificationLevel}</p>
                    </div>
                  </>
                )}
              </div>
              
              {selectedShift.notes && (
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Notes</Label>
                  <p className="text-sm">{selectedShift.notes}</p>
                </div>
              )}
              
              <div className="flex justify-end space-x-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setSelectedShift(null)}
                >
                  Close
                </Button>
                
                {/* Show different actions based on user role */}
                {isStudent && studentId ? (
                  // Student actions: signup/signout
                  (() => {
                    const isEnrolled = isStudentEnrolledInShift(selectedShift.id);

                    
                    if (isEnrolled) {
                      return (
                        <Button 
                          variant="outline" 
                          onClick={() => signoutMutation.mutate({ shiftId: selectedShift.id })}
                          disabled={signoutMutation.isPending}
                          className="border-red-600 text-red-600 hover:bg-red-50"
                        >
                          {signoutMutation.isPending ? "Signing Out..." : "Sign Out"}
                        </Button>
                      );
                    } else if (isShiftInPast(selectedShift)) {
                      return (
                        <Button disabled variant="secondary" className="bg-gray-400 text-gray-600">
                          Shift Has Passed
                        </Button>
                      );
                    } else if (getShiftCapacity(selectedShift).available <= 0) {
                      return (
                        <Button disabled variant="secondary">
                          Shift Full
                        </Button>
                      );
                    } else if (getSignupProblem(selectedShift)) {
                      return (
                        <Button disabled variant="secondary">
                          Signup Not Available
                        </Button>
                      );
                    } else {
                      return (
                        <Button 
                          onClick={() => signupMutation.mutate({ shiftId: selectedShift.id })}
                          disabled={signupMutation.isPending}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          {signupMutation.isPending ? "Signing Up..." : "Sign Up"}
                        </Button>
                      );
                    }
                  })()
                ) : (
                  // Admin actions: delete shift
                  <Button variant="destructive">
                    Delete Shift
                  </Button>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
