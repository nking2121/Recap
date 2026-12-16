import { useState, useEffect } from "react";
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
import { Calendar, Plus, Clock, MapPin, Users, User, Filter, X, GraduationCap, UserCheck, Beaker, FlaskConical, Stethoscope, Building2, Settings, BarChart3, Eye } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, isToday, isSameMonth } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ShiftAssignments, type ShiftSignup } from "@/components/shifts/shift-assignments";
import { GoogleMapsLink } from "@/components/shifts/google-maps-link";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

// Admin shift schema for comprehensive shift management
const adminShiftSchema = z.object({
  title: z.string().min(1, "Title is required"),
  location: z.string().min(1, "Location is required"),
  position: z.string().optional(),
  date: z.string().min(1, "Date is required").regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
  notes: z.string().optional(),
  shiftType: z.enum(["clinical", "field", "capstone", "lab"]).default("clinical"),
  // Lab-specific fields
  cohortId: z.string().optional(),
  instructorSlots: z.number().min(1, "Instructor slots must be at least 1").default(1),
  sessionDescription: z.string().optional(),
  // Legacy lab fields (kept for backward compatibility)
  labType: z.string().optional(),
  sessionType: z.string().optional(),
  skills: z.array(z.string()).optional(),
  certificationLevel: z.enum(["emr", "emt", "aemt", "paramedic"]).optional(),
  instructorId: z.string().optional(),
  // Capacity fields
  studentSlots: z.number().min(1, "Student slots must be at least 1").default(1),
  maxStudents: z.number().min(1).optional(),
  // Admin-specific fields
  isActive: z.boolean().default(true),
  requiresApproval: z.boolean().default(false),
  // Rotation linking - required for clinical/field shifts, optional for lab shifts
  rotationId: z.string().optional(),
  // Certification levels this shift applies to
  certificationLevels: z.array(z.enum(["all", "emr", "emt", "aemt", "paramedic"])).min(1, "At least one certification level is required").default(["all"]),
  // Preceptor Information
  preceptorName: z.string().optional(),
  preceptorEmail: z.string().email("Valid email format required").optional().or(z.literal("")),
}).superRefine((data, ctx) => {
  if (data.shiftType !== "lab") {
    if (!data.rotationId || data.rotationId.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Rotation is required for clinical, field and capstone shifts",
        path: ["rotationId"],
      });
    }
  }
  
  // Lab-specific validation
  if (data.shiftType === "lab") {
    if (!data.cohortId || data.cohortId.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Cohort is required for lab sessions",
        path: ["cohortId"],
      });
    }
    if (!data.sessionDescription || data.sessionDescription.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Session description is required for lab sessions",
        path: ["sessionDescription"],
      });
    }
  }
});

// Rotation schema for clinical rotations
const rotationSchema = z.object({
  rotationType: z.enum(["EMS", "Hospital"]),
  location: z.string().min(1, "Location is required"),
  siteAddress: z.string().trim().optional(),
  rotationContact: z.string().min(1, "Rotation contact is required"),
  contactEmail: z.string().email("Valid email is required"),
  levels: z.array(z.enum(["all", "emr", "emt", "aemt", "paramedic"])).min(1, "At least one certification level is required"),
  notes: z.string().optional(),
});

type AdminShiftFormData = z.infer<typeof adminShiftSchema>;
type RotationFormData = z.infer<typeof rotationSchema>;

const blankShift = (): AdminShiftFormData => ({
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
  instructorId: undefined,
  studentSlots: 1,
  maxStudents: 8,
  isActive: true,
  requiresApproval: false,
  rotationId: undefined,
  certificationLevels: ["all"],
  // Lab-specific fields
  cohortId: undefined,
  instructorSlots: 1,
  sessionDescription: "",
  // Preceptor Information
  preceptorName: "",
  preceptorEmail: "",
});

const blankRotation: RotationFormData = {
  rotationType: "Hospital",
  location: "",
  siteAddress: "",
  rotationContact: "",
  contactEmail: "",
  levels: ["all"],
  notes: "",
};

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

export default function AdminShiftCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isCreateRotationDialogOpen, setIsCreateRotationDialogOpen] = useState(false);
  const [isManageRotationsDialogOpen, setIsManageRotationsDialogOpen] = useState(false);
  const [isEditRotationDialogOpen, setIsEditRotationDialogOpen] = useState(false);
  const [isDeleteRotationDialogOpen, setIsDeleteRotationDialogOpen] = useState(false);
  const [selectedShift, setSelectedShift] = useState<any>(null);
  const [editingRotation, setEditingRotation] = useState<any>(null);
  const [deletingRotation, setDeletingRotation] = useState<any>(null);
  const [isEditShiftDialogOpen, setIsEditShiftDialogOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<any>(null);

  
  // Filter states
  const [locationFilter, setLocationFilter] = useState<string>("all");
  const [shiftTypeFilter, setShiftTypeFilter] = useState<string>("all");
  const [certLevelFilter, setCertLevelFilter] = useState<string>("all");
  const [rotationFilter, setRotationFilter] = useState<string>("all");
  const [showFilters, setShowFilters] = useState(false);
  
  // Admin management state
  const [signupsEnabled, setSignupsEnabled] = useState(true);

  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<AdminShiftFormData>({
    resolver: zodResolver(adminShiftSchema),
    defaultValues: blankShift(),
  });

  const rotationForm = useForm<RotationFormData>({
    resolver: zodResolver(rotationSchema),
    defaultValues: blankRotation,
  });

  // Fetch admin shifts from API
  const { data: adminShifts = [], isLoading } = useQuery({
    queryKey: ["/api/admin/shifts"],
    // Students sign up from their own accounts, so keep checking for changes
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    refetchInterval: 30_000,
  });
  
  // Get unique locations from shifts for dynamic filter options
  const uniqueLocations = Array.from(new Set((adminShifts as any[]).map((shift: any) => shift.location))).sort();

  // Fetch current signup settings
  const { data: signupSettings } = useQuery({
    queryKey: ["/api/shifts/signup-settings"],
  });

  // Fetch rotations for management
  const { data: rotations = [] } = useQuery({
    queryKey: ["/api/rotations"],
  });

  // Fetch cohorts for lab sessions
  const { data: cohorts = [] } = useQuery({
    queryKey: ["/api/cohorts"],
  });

  // Create admin shift mutation
  const createShiftMutation = useMutation({
    mutationFn: async (data: AdminShiftFormData) => {
      return apiRequest("POST", "/api/admin/shifts", data);
    },
    onSuccess: () => {
      toast({
        title: "Shift Created!",
        description: "The shift has been scheduled successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/shifts"] });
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

  // Create rotation mutation
  const createRotationMutation = useMutation({
    mutationFn: async (data: RotationFormData) => {
      return apiRequest("POST", "/api/rotations", data);
    },
    onSuccess: () => {
      toast({
        title: "Rotation Created!",
        description: "The clinical rotation has been created successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/rotations"] });
      setIsCreateRotationDialogOpen(false);
      rotationForm.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error Creating Rotation",
        description: error.message || "Failed to create rotation. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update rotation mutation
  const updateRotationMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: RotationFormData }) => {
      return apiRequest("PATCH", `/api/rotations/${id}`, data);
    },
    onSuccess: () => {
      toast({
        title: "Rotation Updated!",
        description: "The clinical rotation has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/rotations"] });
      setIsEditRotationDialogOpen(false);
      setEditingRotation(null);
      rotationForm.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error Updating Rotation",
        description: error.message || "Failed to update rotation. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete rotation mutation
  const deleteRotationMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/rotations/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Rotation Deleted!",
        description: "The clinical rotation has been deleted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/rotations"] });
      setIsDeleteRotationDialogOpen(false);
      setDeletingRotation(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Error Deleting Rotation",
        description: error.message || "Failed to delete rotation. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update shift mutation
  const updateShiftMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: AdminShiftFormData }) => {
      return apiRequest("PATCH", `/api/admin/shifts/${id}`, data);
    },
    onSuccess: () => {
      toast({
        title: "Shift Updated!",
        description: "The shift has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/shifts"] });
      setIsEditShiftDialogOpen(false);
      setEditingShift(null);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error Updating Shift",
        description: error.message || "Failed to update shift. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Toggle signup settings
  const handleSignupToggle = async () => {
    try {
      await apiRequest("PUT", "/api/shifts/signup-settings", {
        enabled: !signupsEnabled
      });
      setSignupsEnabled(!signupsEnabled);
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/signup-settings"] });
      toast({
        title: "Signup Settings Updated",
        description: `Student signups are now ${!signupsEnabled ? 'enabled' : 'disabled'}.`,
      });
    } catch (error: any) {
      toast({
        title: "Error Updating Settings",
        description: error.message || "Failed to update signup settings.",
        variant: "destructive",
      });
    }
  };

  // Handle form submission
  const onSubmit = (data: AdminShiftFormData) => {
    // Clean the data by removing empty strings and converting them to undefined
    const cleanedData = {
      ...data,
      instructorId: data.instructorId === "" ? undefined : data.instructorId,
      rotationId: data.rotationId === "" ? undefined : data.rotationId,
      labType: data.labType === "" ? undefined : data.labType,
      sessionType: data.sessionType === "" ? undefined : data.sessionType,
      position: data.position === "" ? undefined : data.position,
      notes: data.notes === "" ? undefined : data.notes,
      // Clean lab-specific fields
      cohortId: data.cohortId === "" ? undefined : data.cohortId,
      sessionDescription: data.sessionDescription === "" ? undefined : data.sessionDescription,
      // Clean preceptor fields
      preceptorName: data.preceptorName === "" ? undefined : data.preceptorName,
      preceptorEmail: data.preceptorEmail === "" ? undefined : data.preceptorEmail,
    };
    
    // Debug: Log the date value being sent
    console.log("Date being sent to backend:", data.date);
    console.log("Type of date:", typeof data.date);
    
    // Ensure the date is in YYYY-MM-DD format (remove any timezone info)
    if (cleanedData.date && typeof cleanedData.date === 'string') {
      cleanedData.date = cleanedData.date.split('T')[0];
      console.log("Cleaned date:", cleanedData.date);
    }
    
    createShiftMutation.mutate(cleanedData);
  };

  // Reset rotationId when shift type changes to lab (since lab shifts don't need rotations)
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === "shiftType" && value.shiftType === "lab") {
        form.setValue("rotationId", undefined);
      }
    });
    return () => subscription.unsubscribe();
  }, [form]);

  // Choosing a rotation fills in the shift's location, which can still be changed
  const handleRotationSelect = (rotationId: string) => {
    form.setValue("rotationId", rotationId, { shouldDirty: true, shouldValidate: true });
    const rotation = (rotations as any[]).find(r => r.id === rotationId);
    if (rotation) {
      form.setValue("location", rotation.siteAddress || rotation.location, { shouldDirty: true, shouldValidate: true });
    }
  };

  // Handle rotation form submission
  const onRotationSubmit = (data: RotationFormData) => {
    createRotationMutation.mutate(data);
  };

  // Handle edit rotation
  const handleEditRotation = (rotation: any) => {
    setEditingRotation(rotation);
    rotationForm.reset({
      rotationType: rotation.rotationType as "EMS" | "Hospital",
      location: rotation.location,
      siteAddress: rotation.siteAddress || "",
      rotationContact: rotation.rotationContact,
      contactEmail: rotation.contactEmail,
      levels: rotation.levels,
      notes: rotation.notes || "",
    });
    setIsEditRotationDialogOpen(true);
  };

  // Handle update rotation
  const onUpdateRotationSubmit = (data: RotationFormData) => {
    if (editingRotation) {
      updateRotationMutation.mutate({ id: editingRotation.id, data });
    }
  };

  // Handle delete rotation
  const handleDeleteRotation = (rotation: any) => {
    setDeletingRotation(rotation);
    setIsDeleteRotationDialogOpen(true);
  };

  // Confirm delete rotation
  const confirmDeleteRotation = () => {
    if (deletingRotation) {
      deleteRotationMutation.mutate(deletingRotation.id);
    }
  };

  // Handle edit shift
  const handleEditShift = (shift: any) => {
    setEditingShift(shift);
    form.reset({
      title: shift.title,
      location: shift.location,
      position: shift.position || "",
      date: shift.date ? (shift.date.includes('T') ? shift.date.split('T')[0] : shift.date) : format(new Date(), "yyyy-MM-dd"),
      startTime: shift.startTime,
      endTime: shift.endTime,
      notes: shift.notes || "",
      shiftType: shift.shiftType,
      labType: shift.labType || "",
      sessionType: shift.sessionType || "",
      skills: shift.skills || [],
      certificationLevel: shift.certificationLevel || "paramedic",
      instructorId: shift.instructorId || undefined,
      studentSlots: shift.studentSlots || 1,
      maxStudents: shift.maxStudents || 8,
      isActive: shift.isActive !== undefined ? shift.isActive : true,
      requiresApproval: shift.requiresApproval !== undefined ? shift.requiresApproval : false,
      rotationId: shift.rotationId || undefined,
      certificationLevels: shift.certificationLevels || ["all"],
      cohortId: shift.cohortId || undefined,
      instructorSlots: shift.instructorSlots || 1,
      sessionDescription: shift.sessionDescription || "",
      // Preceptor Information
      preceptorName: shift.preceptorName || "",
      preceptorEmail: shift.preceptorEmail || "",
    });
    setIsEditShiftDialogOpen(true);
  };

  // Handle update shift
  const onUpdateShiftSubmit = (data: AdminShiftFormData) => {
    if (editingShift) {
      // Clean the data by removing empty strings and converting them to undefined
      const cleanedData = {
        ...data,
        instructorId: data.instructorId === "" ? undefined : data.instructorId,
        rotationId: data.rotationId === "" ? undefined : data.rotationId,
        labType: data.labType === "" ? undefined : data.labType,
        sessionType: data.sessionType === "" ? undefined : data.sessionType,
        position: data.position === "" ? undefined : data.position,
        notes: data.notes === "" ? undefined : data.notes,
        // Clean lab-specific fields
        cohortId: data.cohortId === "" ? undefined : data.cohortId,
        sessionDescription: data.sessionDescription === "" ? undefined : data.sessionDescription,
        // Clean preceptor fields
        preceptorName: data.preceptorName === "" ? undefined : data.preceptorName,
        preceptorEmail: data.preceptorEmail === "" ? undefined : data.preceptorEmail,
      };
      updateShiftMutation.mutate({ id: editingShift.id, data: cleanedData });
    }
  };

  // Generate calendar days for the current month
  const calendarDays = eachDayOfInterval({
    start: startOfMonth(currentDate),
    end: endOfMonth(currentDate),
  });

  // Get shifts for a specific day
  const getShiftsForDay = (day: Date) => {
    return (adminShifts as any[]).filter((shift: any) => {
      // Handle both timestamp and text date formats
      const dayString = format(day, "yyyy-MM-dd");
      let sameDay = false;
      
      if (shift.date) {
        if (typeof shift.date === 'string') {
          // If it's already a date string (YYYY-MM-DD format)
          if (shift.date.includes('T')) {
            // It's a timestamp string, extract just the date part
            sameDay = shift.date.split('T')[0] === dayString;
          } else {
            // It's already a date string
            sameDay = shift.date === dayString;
          }
        } else if (shift.date instanceof Date) {
          // If it's a Date object
          sameDay = format(shift.date, "yyyy-MM-dd") === dayString;
        }
      }
      
      const matchesLocation = locationFilter === "all" || shift.location === locationFilter;
      const matchesShiftType = shiftTypeFilter === "all" || shift.shiftType === shiftTypeFilter;
      const matchesCertLevel = certLevelFilter === "all" || shift.certificationLevel === certLevelFilter;
      const matchesRotation = rotationFilter === "all" || shift.rotationId === rotationFilter;
      
      return sameDay && matchesLocation && matchesShiftType && matchesCertLevel && matchesRotation;
    });
  };

  // Get shift count for a day
  const getShiftCountForDay = (day: Date) => {
    return getShiftsForDay(day).length;
  };

  // Get shift type color
  const getShiftTypeColor = (shiftType: string) => {
    switch (shiftType) {
      case "clinical": return "bg-blue-500";
      case "field": return "bg-green-500";
      case "capstone": return "bg-orange-500";
      case "lab": return "bg-purple-500";
      default: return "bg-gray-500";
    }
  };

  // Pale, dashed look for shifts nobody has signed up for yet
  const getOpenShiftColor = (shiftType: string) => {
    switch (shiftType) {
      case "clinical": return "border-blue-500 bg-blue-50 text-blue-800";
      case "field": return "border-green-600 bg-green-50 text-green-800";
      case "capstone": return "border-orange-500 bg-orange-50 text-orange-800";
      case "lab": return "border-purple-500 bg-purple-50 text-purple-800";
      default: return "border-gray-500 bg-gray-50 text-gray-800";
    }
  };

  const getSignupInfo = (shift: any) => {
    const signups: ShiftSignup[] = shift.signups ?? [];
    const slots = (shift.shiftType === "lab" ? shift.maxStudents : shift.studentSlots) || 1;
    return { signups, slots, isFull: signups.length >= slots };
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Student Shift Calendar
          </h1>
          <p className="text-muted-foreground">
            Manage all clinical, field, and lab sessions in one place
          </p>
        </div>
        <div className="flex items-center space-x-4">
          {/* Admin Controls */}
          <div className="flex items-center space-x-3 px-4 py-2 bg-muted/50 rounded-lg border">
            <div className="flex flex-col">
              <span className="text-sm font-medium">Student Signups</span>
              <span className="text-xs text-muted-foreground">
                {signupsEnabled ? 'Students can sign up for shifts' : 'Signups disabled'}
              </span>
            </div>
            <Switch
              checked={signupsEnabled}
              onCheckedChange={handleSignupToggle}
              className="data-[state=checked]:bg-green-600"
            />
          </div>
          
          <div className="flex items-center space-x-2">
            <Button 
              onClick={() => {
                // Create and Edit share this form, so clear whatever was last in it
                form.reset(blankShift());
                setIsCreateDialogOpen(true);
              }}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Shift
            </Button>
            <Button 
              onClick={() => {
                // Create and Edit share this form, so clear whatever was last in it
                rotationForm.reset(blankRotation);
                setIsCreateRotationDialogOpen(true);
              }}
              variant="outline"
              className="border-purple-600 text-purple-600 hover:bg-purple-50"
            >
              <Settings className="w-4 h-4 mr-2" />
              Create Rotation
            </Button>
            <Button 
              onClick={() => setIsManageRotationsDialogOpen(true)}
              variant="outline"
              className="border-orange-600 text-orange-600 hover:bg-orange-50"
            >
              <Eye className="w-4 h-4 mr-2" />
              Manage Rotations
            </Button>
          </div>
        </div>
      </div>

             {/* Calendar View Only */}
       <div className="w-full">

                 {/* Calendar View */}
         <div className="space-y-6">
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
                                 <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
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
                    <Label htmlFor="shift-type-filter">Shift Type</Label>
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
                  
                                     <div>
                     <Label htmlFor="rotation-filter">Rotation</Label>
                     <Select value={rotationFilter} onValueChange={setRotationFilter}>
                       <SelectTrigger>
                         <SelectValue placeholder="All Rotations" />
                       </SelectTrigger>
                       <SelectContent>
                         <SelectItem value="all">All Rotations</SelectItem>
                         {rotations.map((rotation: any) => (
                           <SelectItem key={rotation.id} value={rotation.id}>
                             {rotation.rotationType} - {rotation.location}
                           </SelectItem>
                         ))}
                       </SelectContent>
                     </Select>
                   </div>
                   
                   <div className="flex items-end">
                     <Button
                       variant="outline"
                       onClick={() => {
                         setLocationFilter("all");
                         setShiftTypeFilter("all");
                         setCertLevelFilter("all");
                         setRotationFilter("all");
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
                 {/* Day headers - Calculate based on actual month */}
                 {(() => {
                   // Get the first day of the month to determine which day of week it starts on
                   const firstDayOfMonth = startOfMonth(currentDate);
                   const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
                   
                   // Create array starting from the correct day of week
                   const headerDays = [];
                   for (let i = 0; i < 7; i++) {
                     const dayIndex = (firstDayOfMonth.getDay() + i) % 7;
                     headerDays.push(dayNames[dayIndex]);
                   }
                   
                   return headerDays.map((day, index) => (
                     <div key={index} className="p-2 text-center font-medium text-sm text-muted-foreground">
                       {day}
                     </div>
                   ));
                 })()}
                 
                 {/* Calendar days */}
                 {calendarDays.map((day, index) => {
                   const shifts = getShiftsForDay(day);
                   const shiftCount = getShiftCountForDay(day);
                   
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
                       
                                               {/* Shift indicators */}
                        {shifts.map((shift: any, shiftIndex: number) => {
                          const { signups, slots, isFull } = getSignupInfo(shift);
                          const look = signups.length > 0
                            ? `border-transparent text-white ${getShiftTypeColor(shift.shiftType)}`
                            : `border-dashed ${getOpenShiftColor(shift.shiftType)}`;
                          const isAssigned = (signup: ShiftSignup) => signup.unit && signup.startTime;
                          const names = signups.map(signup => signup.name);
                          const waiting = shift.shiftType === "lab" ? 0 : signups.filter(signup => !isAssigned(signup)).length;
                          return (
                            <div
                              key={shiftIndex}
                              className={`text-xs p-1 mb-1 rounded border ${look} cursor-pointer hover:opacity-80 transition-opacity`}
                              title={`${shift.title} - ${shift.shiftType}${shift.rotationId ? ' (Linked to rotation)' : ''}\n${names.length ? `Signed up: ${names.join(", ")}` : "No one signed up yet"}\nClick to edit`}
                              onClick={() => handleEditShift(shift)}
                            >
                              <div className="font-medium truncate">{shift.title}</div>
                              {signups.slice(0, 3).map(signup => (
                                <div key={signup.scheduledShiftId} className="leading-tight mt-0.5">
                                  <div className="truncate">• {signup.name}</div>
                                  {(signup.unit || signup.startTime) && (
                                    <div className="truncate pl-2 opacity-90">
                                      {[signup.unit, signup.startTime].filter(Boolean).join(" · ")}
                                    </div>
                                  )}
                                </div>
                              ))}
                              {names.length > 3 && <div>+{names.length - 3} more</div>}
                              <div className={signups.length > 0 ? "font-semibold mt-0.5" : "mt-0.5"}>
                                {signups.length > 0
                                  ? `${signups.length}/${slots} ${isFull ? "Full" : "signed up"}`
                                  : `Open: ${slots} slot${slots !== 1 ? "s" : ""}`}
                              </div>
                              {waiting > 0 && <div>{waiting} need{waiting === 1 ? "s" : ""} unit/time</div>}
                            </div>
                          );
                        })}
                       
                       {/* Shift count badge */}
                       {shiftCount > 0 && (
                         <Badge variant="secondary" className="text-xs mt-1">
                           {shiftCount} shift{shiftCount !== 1 ? 's' : ''}
                         </Badge>
                       )}
                     </div>
                   );
                 })}
               </div>
             </CardContent>
           </Card>
         </div>
       </div>

             {/* Create Shift Dialog */}
       <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
         <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Shift</DialogTitle>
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
                        <Input {...field} placeholder="Shift title" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="shiftType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Shift Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select shift type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {shiftTypeOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              <div className="flex items-center gap-2">
                                <option.icon className="w-4 h-4" />
                                {option.label}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
              </div>

                             {/* Rotation Selection - Required for Clinical/Field shifts */}
               {form.watch("shiftType") !== "lab" && (
                 <FormField
                   control={form.control}
                   name="rotationId"
                   render={({ field }) => (
                     <FormItem>
                       <FormLabel>Clinical Rotation *</FormLabel>
                       <Select onValueChange={handleRotationSelect} value={field.value}>
                         <FormControl>
                           <SelectTrigger>
                             <SelectValue placeholder="Select a rotation for this shift" />
                           </SelectTrigger>
                         </FormControl>
                         <SelectContent>
                           {rotations.map((rotation: any) => (
                             <SelectItem key={rotation.id} value={rotation.id}>
                               <div className="flex flex-col">
                                 <span className="font-medium">{rotation.rotationType} - {rotation.location}</span>
                                 <span className="text-xs text-muted-foreground">
                                   Contact: {rotation.rotationContact}
                                 </span>
                               </div>
                             </SelectItem>
                           ))}
                         </SelectContent>
                       </Select>
                       <p className="text-sm text-muted-foreground">
                         Clinical, field and capstone shifts must be linked to an existing rotation
                       </p>
                     </FormItem>
                   )}
                 />
               )}

                               {/* Student Slots and Certification Levels - Hidden for Lab Sessions */}
                {form.watch("shiftType") !== "lab" && (
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="studentSlots"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Student Slots *</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              {...field} 
                              onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                              min="1"
                              placeholder="Number of students"
                            />
                          </FormControl>
                          <p className="text-sm text-muted-foreground">
                            How many students can join this shift
                          </p>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="certificationLevels"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Certification Levels *</FormLabel>
                          <FormControl>
                            <div className="space-y-3">
                              <div className="flex items-center space-x-2">
                                <input
                                  type="checkbox"
                                  id="shift-all-levels"
                                  checked={field.value.includes("all")}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      field.onChange(["all"]);
                                    } else {
                                      field.onChange([]);
                                    }
                                  }}
                                  className="rounded border-gray-300"
                                />
                                <Label htmlFor="shift-all-levels" className="font-medium">
                                  All Certification Levels
                                </Label>
                              </div>
                              
                              {["emr", "emt", "aemt", "paramedic"].map((level) => (
                                <div key={level} className="flex items-center space-x-2 ml-4">
                                  <input
                                    type="checkbox"
                                    id={`shift-${level}`}
                                    checked={field.value.includes(level)}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        if (field.value.includes("all")) {
                                          // Remove "all" and add specific level
                                          field.onChange([level]);
                                        } else {
                                          // Add specific level
                                          field.onChange([...field.value, level]);
                                        }
                                      } else {
                                        // Remove specific level
                                        field.onChange(field.value.filter((l) => l !== level));
                                      }
                                    }}
                                    disabled={field.value.includes("all")}
                                    className="rounded border-gray-300 disabled:opacity-50"
                                  />
                                  <Label htmlFor={`shift-${level}`} className="capitalize">
                                    {level.toUpperCase()}
                                  </Label>
                                </div>
                              ))}
                            </div>
                          </FormControl>
                          <p className="text-sm text-muted-foreground">
                            Select which certification levels this shift applies to
                          </p>
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                {/* Certification Levels Only - For Lab Sessions */}
                {form.watch("shiftType") === "lab" && (
                  <FormField
                    control={form.control}
                    name="certificationLevels"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Certification Levels *</FormLabel>
                        <FormControl>
                          <div className="space-y-3">
                            <div className="flex items-center space-x-2">
                              <input
                                type="checkbox"
                                id="shift-all-levels"
                                checked={field.value.includes("all")}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    field.onChange(["all"]);
                                  } else {
                                    field.onChange([]);
                                  }
                                }}
                                className="rounded border-gray-300"
                              />
                              <Label htmlFor="shift-all-levels" className="font-medium">
                                All Certification Levels
                              </Label>
                            </div>
                            
                            {["emr", "emt", "aemt", "paramedic"].map((level) => (
                              <div key={level} className="flex items-center space-x-2 ml-4">
                                <input
                                  type="checkbox"
                                  id={`shift-${level}`}
                                  checked={field.value.includes(level)}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      if (field.value.includes("all")) {
                                        // Remove "all" and add specific level
                                        field.onChange([level]);
                                      } else {
                                        // Add specific level
                                        field.onChange([...field.value, level]);
                                      }
                                    } else {
                                      // Remove specific level
                                      field.onChange(field.value.filter((l) => l !== level));
                                    }
                                  }}
                                  disabled={field.value.includes("all")}
                                  className="rounded border-gray-300 disabled:opacity-50"
                                />
                                <Label htmlFor={`shift-${level}`} className="capitalize">
                                  {level.toUpperCase()}
                                </Label>
                              </div>
                            ))}
                          </div>
                        </FormControl>
                        <p className="text-sm text-muted-foreground">
                          Select which certification levels this lab session applies to
                        </p>
                      </FormItem>
                    )}
                  />
                )}

                {/* Lab Session Specific Fields */}
                {form.watch("shiftType") === "lab" && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="cohortId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Cohort *</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select a cohort for this lab session" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {cohorts.map((cohort: any) => (
                                  <SelectItem key={cohort.id} value={cohort.id}>
                                    <div className="flex flex-col">
                                      <span className="font-medium">{cohort.name}</span>
                                      <span className="text-xs text-muted-foreground">
                                        {cohort.certificationLevel} • {cohort.startDate ? new Date(cohort.startDate).getFullYear() : 'N/A'}
                                      </span>
                                    </div>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <p className="text-sm text-muted-foreground">
                              Select which cohort this lab session is for
                            </p>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="instructorSlots"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Instructor Slots *</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                {...field} 
                                onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                                min="1"
                                placeholder="Number of instructors"
                              />
                            </FormControl>
                            <p className="text-sm text-muted-foreground">
                              How many instructors can teach this session
                            </p>
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="sessionDescription"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Session Description *</FormLabel>
                          <FormControl>
                                                             <Textarea 
                                   {...field} 
                                   placeholder="Describe what this lab session covers (skills, objectives, etc.)"
                                   rows={3}
                                 />
                               </FormControl>
                               <p className="text-sm text-muted-foreground">
                                 Provide a clear description of what students will learn/practice
                               </p>
                             </FormItem>
                           )}
                         />
                  </div>
                )}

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
                        <Input {...field} placeholder="Shift location" />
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

              {/* Preceptor Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Preceptor Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="preceptorName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Preceptor Name</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Preceptor's full name" />
                        </FormControl>
                        <p className="text-sm text-muted-foreground">
                          Name of the preceptor supervising this shift
                        </p>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="preceptorEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Preceptor Email</FormLabel>
                        <FormControl>
                          <Input type="email" {...field} placeholder="preceptor@email.com" />
                        </FormControl>
                        <p className="text-sm text-muted-foreground">
                          Email for preceptor communications
                        </p>
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2">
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

             {/* Create Rotation Dialog */}
       <Dialog open={isCreateRotationDialogOpen} onOpenChange={setIsCreateRotationDialogOpen}>
         <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
           <DialogHeader>
             <DialogTitle>Create Clinical Rotation</DialogTitle>
           </DialogHeader>
           <Form {...rotationForm}>
             <form onSubmit={rotationForm.handleSubmit(onRotationSubmit)} className="space-y-4">
               <div className="grid grid-cols-2 gap-4">
                 <FormField
                   control={rotationForm.control}
                   name="rotationType"
                   render={({ field }) => (
                     <FormItem>
                       <FormLabel>Rotation Type</FormLabel>
                       <Select onValueChange={field.onChange} defaultValue={field.value}>
                         <FormControl>
                           <SelectTrigger>
                             <SelectValue placeholder="Select rotation type" />
                           </SelectTrigger>
                         </FormControl>
                         <SelectContent>
                           <SelectItem value="EMS">EMS</SelectItem>
                           <SelectItem value="Hospital">Hospital</SelectItem>
                         </SelectContent>
                       </Select>
                     </FormItem>
                   )}
                 />
                 
                 <FormField
                   control={rotationForm.control}
                   name="location"
                   render={({ field }) => (
                     <FormItem>
                       <FormLabel>Location</FormLabel>
                       <FormControl>
                         <Input {...field} placeholder="Rotation location" />
                       </FormControl>
                     </FormItem>
                   )}
                 />
               </div>

               <div className="grid grid-cols-2 gap-4">
                 <FormField
                   control={rotationForm.control}
                   name="rotationContact"
                   render={({ field }) => (
                     <FormItem>
                       <FormLabel>Rotation Contact</FormLabel>
                       <FormControl>
                         <Input {...field} placeholder="Contact person name" />
                       </FormControl>
                     </FormItem>
                   )}
                 />
                 
                 <FormField
                   control={rotationForm.control}
                   name="contactEmail"
                   render={({ field }) => (
                     <FormItem>
                       <FormLabel>Contact Email</FormLabel>
                       <FormControl>
                         <Input type="email" {...field} placeholder="contact@email.com" />
                       </FormControl>
                     </FormItem>
                   )}
                 />
               </div>

               <FormField
                 control={rotationForm.control}
                 name="siteAddress"
                 render={({ field }) => (
                   <FormItem>
                     <FormLabel>Site Address</FormLabel>
                     <FormControl>
                       <Input {...field} placeholder="Street, city, state, ZIP" />
                     </FormControl>
                     <GoogleMapsLink address={field.value}>Open in Google Maps</GoogleMapsLink>
                   </FormItem>
                 )}
               />

               <FormField
                 control={rotationForm.control}
                 name="levels"
                 render={({ field }) => (
                   <FormItem>
                     <FormLabel>Certification Levels</FormLabel>
                     <FormControl>
                       <div className="space-y-3">
                         <div className="flex items-center space-x-2">
                           <input
                             type="checkbox"
                             id="all-levels"
                             checked={field.value.includes("all")}
                             onChange={(e) => {
                               if (e.target.checked) {
                                 field.onChange(["all"]);
                               } else {
                                 field.onChange([]);
                               }
                             }}
                             className="rounded border-gray-300"
                           />
                           <Label htmlFor="all-levels" className="font-medium">
                             All Certification Levels
                           </Label>
                         </div>
                         
                         {["emr", "emt", "aemt", "paramedic"].map((level) => (
                           <div key={level} className="flex items-center space-x-2 ml-4">
                             <input
                               type="checkbox"
                               id={level}
                               checked={field.value.includes(level)}
                               onChange={(e) => {
                                 if (e.target.checked) {
                                   if (field.value.includes("all")) {
                                     // Remove "all" and add specific level
                                     field.onChange([level]);
                                   } else {
                                     // Add specific level
                                     field.onChange([...field.value, level]);
                                   }
                                 } else {
                                   // Remove specific level
                                   field.onChange(field.value.filter((l) => l !== level));
                                 }
                               }}
                               disabled={field.value.includes("all")}
                               className="rounded border-gray-300 disabled:opacity-50"
                             />
                             <Label htmlFor={level} className="capitalize">
                               {level.toUpperCase()}
                             </Label>
                           </div>
                         ))}
                       </div>
                     </FormControl>
                     <p className="text-sm text-muted-foreground">
                       Select which certification levels this rotation applies to
                     </p>
                   </FormItem>
                 )}
               />

               <FormField
                 control={rotationForm.control}
                 name="notes"
                 render={({ field }) => (
                   <FormItem>
                     <FormLabel>Notes</FormLabel>
                     <FormControl>
                       <Textarea {...field} placeholder="Additional notes about the rotation" />
                     </FormControl>
                   </FormItem>
                 )}
               />

               <div className="flex justify-end space-x-2">
                 <Button
                   type="button"
                   variant="outline"
                   onClick={() => setIsCreateRotationDialogOpen(false)}
                 >
                   Cancel
                 </Button>
                 <Button type="submit" disabled={createRotationMutation.isPending}>
                   {createRotationMutation.isPending ? "Creating..." : "Create Rotation"}
                 </Button>
               </div>
             </form>
           </Form>
         </DialogContent>
                </Dialog>

       {/* Edit Rotation Dialog */}
       <Dialog open={isEditRotationDialogOpen} onOpenChange={setIsEditRotationDialogOpen}>
         <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
           <DialogHeader>
             <DialogTitle>Edit Clinical Rotation</DialogTitle>
           </DialogHeader>
           <Form {...rotationForm}>
             <form onSubmit={rotationForm.handleSubmit(onUpdateRotationSubmit)} className="space-y-4">
               <div className="grid grid-cols-2 gap-4">
                 <FormField
                   control={rotationForm.control}
                   name="rotationType"
                   render={({ field }) => (
                     <FormItem>
                       <FormLabel>Rotation Type</FormLabel>
                       <Select onValueChange={field.onChange} value={field.value}>
                         <FormControl>
                           <SelectTrigger>
                             <SelectValue placeholder="Select rotation type" />
                           </SelectTrigger>
                         </FormControl>
                         <SelectContent>
                           <SelectItem value="EMS">EMS</SelectItem>
                           <SelectItem value="Hospital">Hospital</SelectItem>
                         </SelectContent>
                       </Select>
                     </FormItem>
                   )}
                 />
                 
                 <FormField
                   control={rotationForm.control}
                   name="location"
                   render={({ field }) => (
                     <FormItem>
                       <FormLabel>Location</FormLabel>
                       <FormControl>
                         <Input {...field} placeholder="Rotation location" />
                       </FormControl>
                     </FormItem>
                   )}
                 />
               </div>

               <div className="grid grid-cols-2 gap-4">
                 <FormField
                   control={rotationForm.control}
                   name="rotationContact"
                   render={({ field }) => (
                     <FormItem>
                       <FormLabel>Rotation Contact</FormLabel>
                       <FormControl>
                         <Input {...field} placeholder="Contact person name" />
                       </FormControl>
                     </FormItem>
                   )}
                 />
                 
                 <FormField
                   control={rotationForm.control}
                   name="contactEmail"
                   render={({ field }) => (
                     <FormItem>
                       <FormLabel>Contact Email</FormLabel>
                       <FormControl>
                         <Input type="email" {...field} placeholder="contact@email.com" />
                       </FormControl>
                     </FormItem>
                   )}
                 />
               </div>

               <FormField
                 control={rotationForm.control}
                 name="siteAddress"
                 render={({ field }) => (
                   <FormItem>
                     <FormLabel>Site Address</FormLabel>
                     <FormControl>
                       <Input {...field} placeholder="Street, city, state, ZIP" />
                     </FormControl>
                     <GoogleMapsLink address={field.value}>Open in Google Maps</GoogleMapsLink>
                   </FormItem>
                 )}
               />

               <FormField
                 control={rotationForm.control}
                 name="levels"
                 render={({ field }) => (
                   <FormItem>
                     <FormLabel>Certification Levels</FormLabel>
                     <FormControl>
                       <div className="space-y-3">
                         <div className="flex items-center space-x-2">
                           <input
                             type="checkbox"
                             id="edit-all-levels"
                             checked={field.value.includes("all")}
                             onChange={(e) => {
                               if (e.target.checked) {
                                 field.onChange(["all"]);
                               } else {
                                 field.onChange([]);
                               }
                             }}
                             className="rounded border-gray-300"
                           />
                           <Label htmlFor="edit-all-levels" className="font-medium">
                             All Certification Levels
                           </Label>
                         </div>
                         
                         {["emr", "emt", "aemt", "paramedic"].map((level) => (
                           <div key={level} className="flex items-center space-x-2 ml-4">
                             <input
                               type="checkbox"
                               id={`edit-${level}`}
                               checked={field.value.includes(level)}
                               onChange={(e) => {
                                 if (e.target.checked) {
                                   if (field.value.includes("all")) {
                                     // Remove "all" and add specific level
                                     field.onChange([level]);
                                   } else {
                                     // Add specific level
                                     field.onChange([...field.value, level]);
                                   }
                                 } else {
                                   // Remove specific level
                                   field.onChange(field.value.filter((l) => l !== level));
                                 }
                               }}
                               disabled={field.value.includes("all")}
                               className="rounded border-gray-300 disabled:opacity-50"
                             />
                             <Label htmlFor={`edit-${level}`} className="capitalize">
                               {level.toUpperCase()}
                             </Label>
                           </div>
                         ))}
                       </div>
                     </FormControl>
                     <p className="text-sm text-muted-foreground">
                       Select which certification levels this rotation applies to
                     </p>
                   </FormItem>
                 )}
               />

               <FormField
                 control={rotationForm.control}
                 name="notes"
                 render={({ field }) => (
                   <FormItem>
                     <FormLabel>Notes</FormLabel>
                     <FormControl>
                       <Textarea {...field} placeholder="Additional notes about the rotation" />
                     </FormControl>
                   </FormItem>
                 )}
               />

               <div className="flex justify-end space-x-2">
                 <Button
                   type="button"
                   variant="outline"
                   onClick={() => {
                     setIsEditRotationDialogOpen(false);
                     setEditingRotation(null);
                     rotationForm.reset();
                   }}
                 >
                   Cancel
                 </Button>
                 <Button type="submit" disabled={updateRotationMutation.isPending}>
                   {updateRotationMutation.isPending ? "Updating..." : "Update Rotation"}
                 </Button>
               </div>
             </form>
           </Form>
         </DialogContent>
       </Dialog>

       {/* Delete Rotation Confirmation Dialog */}
       <Dialog open={isDeleteRotationDialogOpen} onOpenChange={setIsDeleteRotationDialogOpen}>
         <DialogContent className="max-w-md">
           <DialogHeader>
             <DialogTitle>Delete Rotation</DialogTitle>
           </DialogHeader>
           <div className="space-y-4">
             <p className="text-muted-foreground">
               Are you sure you want to delete the "{deletingRotation?.rotationType} - {deletingRotation?.location}" rotation? 
               This action cannot be undone.
             </p>
             <div className="flex justify-end space-x-2">
               <Button
                 variant="outline"
                 onClick={() => {
                   setIsDeleteRotationDialogOpen(false);
                   setDeletingRotation(null);
                 }}
               >
                 Cancel
               </Button>
               <Button
                 variant="destructive"
                 onClick={confirmDeleteRotation}
                 disabled={deleteRotationMutation.isPending}
               >
                 {deleteRotationMutation.isPending ? "Deleting..." : "Delete Rotation"}
               </Button>
             </div>
           </div>
         </DialogContent>
       </Dialog>
 
       {/* Manage Rotations Dialog */}
      <Dialog open={isManageRotationsDialogOpen} onOpenChange={setIsManageRotationsDialogOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Manage Clinical Rotations</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {rotations.length > 0 ? (
              <div className="space-y-3">
                {rotations.map((rotation: any) => (
                  <Card key={rotation.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                                                 <div>
                           <h4 className="font-medium">{rotation.rotationType} Rotation</h4>
                           <p className="text-sm text-muted-foreground">
                             {rotation.location} • {rotation.rotationContact}
                           </p>
                           <GoogleMapsLink address={rotation.siteAddress}>{rotation.siteAddress}</GoogleMapsLink>
                         </div>
                                                 <div className="flex items-center gap-2">
                           <Badge variant="outline">{rotation.levels.join(", ")}</Badge>
                           <Button 
                             variant="outline" 
                             size="sm"
                             onClick={() => handleEditRotation(rotation)}
                           >
                             Edit
                           </Button>
                           <Button 
                             variant="destructive" 
                             size="sm"
                             onClick={() => handleDeleteRotation(rotation)}
                           >
                             Delete
                           </Button>
                         </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                No rotations created yet. Create your first rotation to get started.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Shift Dialog */}
      <Dialog open={isEditShiftDialogOpen} onOpenChange={setIsEditShiftDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Shift</DialogTitle>
          </DialogHeader>
          {editingShift && (() => {
            // Use the latest copy so new signups show up while this is open
            const shift = (adminShifts as any[]).find(s => s.id === editingShift.id) ?? editingShift;
            const { signups, slots } = getSignupInfo(shift);
            return <ShiftAssignments key={shift.id} shift={shift} signups={signups} slots={slots} />;
          })()}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onUpdateShiftSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Shift title" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="shiftType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Shift Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select shift type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {shiftTypeOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              <div className="flex items-center gap-2">
                                <option.icon className="w-4 h-4" />
                                {option.label}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
              </div>

              {/* Rotation Selection - Required for Clinical/Field shifts */}
              {form.watch("shiftType") !== "lab" && (
                <FormField
                  control={form.control}
                  name="rotationId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Clinical Rotation *</FormLabel>
                      <Select onValueChange={handleRotationSelect} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a rotation for this shift" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {rotations.map((rotation: any) => (
                            <SelectItem key={rotation.id} value={rotation.id}>
                              <div className="flex flex-col">
                                <span className="font-medium">{rotation.rotationType} - {rotation.location}</span>
                                <span className="text-xs text-muted-foreground">
                                  Contact: {rotation.rotationContact}
                                </span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-sm text-muted-foreground">
                        Clinical, field and capstone shifts must be linked to an existing rotation
                      </p>
                    </FormItem>
                  )}
                />
              )}

              {/* Student Slots and Certification Levels - Hidden for Lab Sessions */}
              {form.watch("shiftType") !== "lab" && (
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="studentSlots"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Student Slots *</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field} 
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                            min="1"
                            placeholder="Number of students"
                          />
                        </FormControl>
                        <p className="text-sm text-muted-foreground">
                          How many students can join this shift
                        </p>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="certificationLevels"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Certification Levels *</FormLabel>
                        <FormControl>
                          <div className="space-y-3">
                            <div className="flex items-center space-x-2">
                              <input
                                type="checkbox"
                                id="edit-shift-all-levels"
                                checked={field.value.includes("all")}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    field.onChange(["all"]);
                                  } else {
                                    field.onChange([]);
                                  }
                                }}
                                className="rounded border-gray-300"
                              />
                              <Label htmlFor="edit-shift-all-levels" className="font-medium">
                                All Certification Levels
                              </Label>
                            </div>
                            
                            {["emr", "emt", "aemt", "paramedic"].map((level) => (
                              <div key={level} className="flex items-center space-x-2 ml-4">
                                <input
                                  type="checkbox"
                                  id={`edit-shift-${level}`}
                                  checked={field.value.includes(level)}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      if (field.value.includes("all")) {
                                        // Remove "all" and add specific level
                                        field.onChange([level]);
                                      } else {
                                        // Add specific level
                                        field.onChange([...field.value, level]);
                                      }
                                    } else {
                                      // Remove specific level
                                      field.onChange(field.value.filter((l) => l !== level));
                                    }
                                  }}
                                  disabled={field.value.includes("all")}
                                  className="rounded border-gray-300 disabled:opacity-50"
                                />
                                <Label htmlFor={`edit-shift-${level}`} className="capitalize">
                                  {level.toUpperCase()}
                                </Label>
                              </div>
                            ))}
                          </div>
                        </FormControl>
                        <p className="text-sm text-muted-foreground">
                          Select which certification levels this shift applies to
                        </p>
                      </FormItem>
                    )}
                  />
                </div>
              )}

              {/* Certification Levels Only - For Lab Sessions */}
              {form.watch("shiftType") === "lab" && (
                <FormField
                  control={form.control}
                  name="certificationLevels"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Certification Levels *</FormLabel>
                      <FormControl>
                        <div className="space-y-3">
                          <div className="flex items-center space-x-2">
                                                           <input
                                 type="checkbox"
                                 id="edit-lab-all-levels"
                                 checked={field.value.includes("all")}
                                 onChange={(e) => {
                                   if (e.target.checked) {
                                     field.onChange(["all"]);
                                   } else {
                                     field.onChange([]);
                                   }
                                 }}
                                 className="rounded border-gray-300"
                               />
                            <Label htmlFor="edit-lab-all-levels" className="font-medium">
                              All Certification Levels
                            </Label>
                          </div>
                          
                          {["emr", "emt", "aemt", "paramedic"].map((level) => (
                            <div key={level} className="flex items-center space-x-2 ml-4">
                              <input
                                type="checkbox"
                                id={`edit-lab-${level}`}
                                checked={field.value.includes(level)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    if (field.value.includes("all")) {
                                      // Remove "all" and add specific level
                                      field.onChange([level]);
                                      } else {
                                        // Add specific level
                                        field.onChange([...field.value, level]);
                                      }
                                    } else {
                                      // Remove specific level
                                      field.onChange(field.value.filter((l) => l !== level));
                                    }
                                  }}
                                  disabled={field.value.includes("all")}
                                  className="rounded border-gray-300 disabled:opacity-50"
                                />
                                <Label htmlFor={`edit-lab-${level}`} className="capitalize">
                                  {level.toUpperCase()}
                                </Label>
                              </div>
                            ))}
                          </div>
                        </FormControl>
                        <p className="text-sm text-muted-foreground">
                          Select which certification levels this lab session applies to
                        </p>
                      </FormItem>
                    )}
                  />
                )}

              {/* Lab Session Specific Fields */}
              {form.watch("shiftType") === "lab" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="cohortId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Cohort *</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a cohort for this lab session" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {cohorts.map((cohort: any) => (
                                <SelectItem key={cohort.id} value={cohort.id}>
                                  <div className="flex flex-col">
                                    <span className="font-medium">{cohort.name}</span>
                                    <span className="text-xs text-muted-foreground">
                                      {cohort.certificationLevel} • {cohort.startDate ? new Date(cohort.startDate).getFullYear() : 'N/A'}
                                    </span>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <p className="text-sm text-muted-foreground">
                            Select which cohort this lab session is for
                          </p>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="instructorSlots"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Instructor Slots *</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              {...field} 
                              onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                              min="1"
                              placeholder="Number of instructors"
                            />
                          </FormControl>
                          <p className="text-sm text-muted-foreground">
                            How many instructors can teach this session
                          </p>
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="sessionDescription"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Session Description *</FormLabel>
                        <FormControl>
                          <Textarea 
                            {...field} 
                            placeholder="Describe what this lab session covers (skills, objectives, etc.)"
                            rows={3}
                            />
                          </FormControl>
                          <p className="text-sm text-muted-foreground">
                            Provide a clear description of what students will learn/practice
                          </p>
                        </FormItem>
                      )}
                    />
                  </div>
                )}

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
                        <Input {...field} placeholder="Shift location" />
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

              {/* Preceptor Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Preceptor Information</h3>
                {form.watch("shiftType") !== "lab" && (
                  <p className="text-sm text-muted-foreground">
                    Used for any student who has no preceptor of their own entered above.
                  </p>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="preceptorName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Preceptor Name</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Preceptor's full name" />
                        </FormControl>
                        <p className="text-sm text-muted-foreground">
                          Name of the preceptor supervising this shift
                        </p>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="preceptorEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Preceptor Email</FormLabel>
                        <FormControl>
                          <Input type="email" {...field} placeholder="preceptor@email.com" />
                        </FormControl>
                        <p className="text-sm text-muted-foreground">
                          Email for preceptor communications
                        </p>
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsEditShiftDialogOpen(false);
                    setEditingShift(null);
                    form.reset();
                  }}
                >
                  Cancel
                </Button>
                                 <Button type="submit" disabled={updateShiftMutation.isPending}>
                   {updateShiftMutation.isPending ? "Updating..." : "Update Shift"}
                 </Button>
               </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
