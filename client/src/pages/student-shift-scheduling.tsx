import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Calendar, Plus, Clock, MapPin, Users, User, Filter, X, GraduationCap, UserCheck, Building2, Settings, Edit2, Trash2 } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, isToday, isSameMonth } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const studentShiftSchema = z.object({
  shiftType: z.string().min(1, "Shift type is required"),
  location: z.string().min(1, "Location is required"),
  levels: z.array(z.enum(["all", "emr", "emt", "aemt", "paramedic"])).min(1, "At least one certification level is required"),
  date: z.string().min(1, "Date is required"),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
  studentSlots: z.number().min(1, "At least 1 student slot required"),
  notes: z.string().optional(),
});

const rotationSchema = z.object({
  rotationType: z.enum(["EMS", "Hospital"], {
    required_error: "Rotation type is required",
  }),
  location: z.string().min(1, "Location is required"),
  supervisorName: z.string().min(1, "Rotation contact is required"),
  supervisorEmail: z.string().email("Valid contact email is required"),
  levels: z.array(z.enum(["all", "emr", "emt", "aemt", "paramedic"])).min(1, "At least one certification level is required"),
  notes: z.string().optional(),
});



const shiftTypeOptions = [
  "EMS",
  "ER", 
  "ICU",
  "Labor and Delivery",
  "Leadership",
  "Medical Director",
  "MFR",
  "Other",
  "Pediatrics",
  "Psych"
];

const locationOptions = [
  "Metro General Hospital",
  "Regional Medical Center",
  "City EMS Station 1",
  "City EMS Station 7",
  "County Fire Department",
  "University Hospital",
  "Children's Medical Center",
  "Heart Institute",
  "Trauma Center",
  "Community Hospital"
];

type StudentShiftFormData = z.infer<typeof studentShiftSchema>;
type RotationFormData = z.infer<typeof rotationSchema>;

export default function StudentShiftScheduling() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isCreateRotationDialogOpen, setIsCreateRotationDialogOpen] = useState(false);
  const [isManageRotationsDialogOpen, setIsManageRotationsDialogOpen] = useState(false);
  const [selectedShift, setSelectedShift] = useState<any>(null);
  const [editingRotation, setEditingRotation] = useState<any>(null);
  const [viewMode, setViewMode] = useState<"month" | "week">("month");
  
  // Filter states
  const [locationFilter, setLocationFilter] = useState<string>("all");
  const [levelFilter, setLevelFilter] = useState<string>("all");
  const [showFilters, setShowFilters] = useState(false);
  
  // Signup management state
  const [signupsEnabled, setSignupsEnabled] = useState(true);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<StudentShiftFormData>({
    resolver: zodResolver(studentShiftSchema),
    defaultValues: {
      shiftType: "",
      location: "",
      levels: ["all"],
      date: format(new Date(), "yyyy-MM-dd"),
      startTime: "07:00",
      endTime: "19:00",
      studentSlots: 1,
      notes: "",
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

  // Fetch student shifts from API
  const { data: shifts = [], isLoading } = useQuery({
    queryKey: ["/api/shifts"],
    select: (data: any[]) => {
      if (!data) return [];
      
      // Filter for student shifts only (exclude lab sessions)
      return data.filter((shift: any) => 
        shift.type === "clinical" || shift.type === "field" || !shift.type
      );
    }
  });

  // Fetch current signup settings
  const { data: signupSettings } = useQuery({
    queryKey: ["/api/shifts/signup-settings"],
    onSuccess: (data) => {
      if (data?.signupsEnabled !== undefined) {
        setSignupsEnabled(data.signupsEnabled);
      }
    }
  });

  // Get unique rotations from shifts
  const rotations = Array.from(
    new Map(
      shifts
        .filter((shift: any) => shift.isRotation && shift.rotationId)
        .map((shift: any) => [
          shift.rotationId,
          {
            id: shift.rotationId,
            name: shift.shiftType,
            location: shift.location,

            levels: shift.levels,
            startTime: shift.startTime,
            endTime: shift.endTime,
            studentSlots: shift.studentSlots,
            notes: shift.notes,
            shiftCount: shifts.filter(s => s.rotationId === shift.rotationId).length,
            shifts: shifts.filter(s => s.rotationId === shift.rotationId)
          }
        ])
    ).values()
  );

  // Create student shift mutation
  const createShiftMutation = useMutation({
    mutationFn: async (data: StudentShiftFormData) => {
      const shiftData = {
        ...data,
        type: "clinical", // Mark as clinical shift
        date: new Date(data.date),
        slots: Array.from({ length: data.studentSlots }, (_, i) => ({
          slotNumber: i + 1,
          student: null,
          status: "available"
        }))
      };
      
      const response = await fetch("/api/shifts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(shiftData)
      });
      
      if (!response.ok) {
        throw new Error("Failed to create shift");
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Student shift created successfully"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/shifts"] });
      setIsCreateDialogOpen(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to create shift: ${error.message}`,
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: StudentShiftFormData) => {
    createShiftMutation.mutate(data);
  };

  // Create rotation mutation
  const createRotationMutation = useMutation({
    mutationFn: async (data: RotationFormData) => {
      // Create a rotation definition using the backend schema
      const rotationData = {
        rotationType: data.rotationType,
        location: data.location,
        supervisorName: data.supervisorName,
        supervisorEmail: data.supervisorEmail,
        levels: data.levels,
        notes: data.notes || ""
      };
      
      return apiRequest("/api/rotations", "POST", rotationData);
    },
    onSuccess: (result) => {
      toast({
        title: "Success",
        description: "New rotation created successfully"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/rotations"] });
      setIsCreateRotationDialogOpen(false);
      rotationForm.reset();
    },
    onError: (error) => {
      console.error("Rotation creation error:", error);
      toast({
        title: "Error",
        description: `Failed to create rotation: ${error.message}`,
        variant: "destructive"
      });
    }
  });

  const onRotationSubmit = (data: RotationFormData) => {
    console.log("Rotation form data:", data);
    console.log("Form errors:", rotationForm.formState.errors);
    createRotationMutation.mutate(data);
  };

  // Delete rotation mutation
  const deleteRotationMutation = useMutation({
    mutationFn: async (rotationId: string) => {
      const rotationShifts = shifts.filter(shift => shift.rotationId === rotationId);
      
      // Delete all shifts for this rotation
      const promises = rotationShifts.map(async shift => {
        const response = await fetch(`/api/shifts/${shift.id}`, {
          method: "DELETE",
        });
        
        if (!response.ok) {
          throw new Error("Failed to delete shift");
        }
        
        return response.json();
      });
      
      return Promise.all(promises);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Rotation deleted successfully"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/shifts"] });
      setIsManageRotationsDialogOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to delete rotation: ${error.message}`,
        variant: "destructive"
      });
    }
  });

  // Update signup settings mutation
  const updateSignupsMutation = useMutation({
    mutationFn: async (enabled: boolean) => {
      return apiRequest("/api/shifts/signup-settings", {
        method: "PUT",
        body: { signupsEnabled: enabled },
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: `Student signups ${signupsEnabled ? 'enabled' : 'disabled'} successfully`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to update signup settings: ${error.message}`,
        variant: "destructive"
      });
      // Revert the toggle on error
      setSignupsEnabled(!signupsEnabled);
    }
  });

  // Handle signup toggle change
  const handleSignupToggle = (enabled: boolean) => {
    setSignupsEnabled(enabled);
    updateSignupsMutation.mutate(enabled);
  };

  // Calendar navigation
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const today = () => setCurrentDate(new Date());

  // Get calendar days
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Get shifts for a specific day
  const getShiftsForDay = (date: Date) => {
    return shifts.filter((shift: any) => 
      isSameDay(new Date(shift.date), date)
    );
  };

  // Apply filters
  const filteredShifts = shifts.filter((shift: any) => {
    if (locationFilter !== "all" && shift.location !== locationFilter) return false;
    if (levelFilter !== "all" && !shift.levels?.includes(levelFilter) && !shift.levels?.includes("all")) return false;
    return true;
  });

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Student Shift Schedule</h1>
          <p className="text-muted-foreground">Manage clinical and field experience shifts for students</p>
        </div>
        <div className="flex items-center space-x-4">
          {/* Student Signups Toggle */}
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
        </div>
      </div>

      {/* Calendar Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Button variant="outline" size="sm" onClick={prevMonth}>
              &larr;
            </Button>
            <Button variant="outline" size="sm" onClick={today}>
              Today
            </Button>
            <Button variant="outline" size="sm" onClick={nextMonth}>
              &rarr;
            </Button>
          </div>
          <h2 className="text-xl font-semibold">
            {format(currentDate, "MMMM yyyy")}
          </h2>
        </div>

        {/* Filters */}
        <div className="flex items-center space-x-2">
          <Button
            variant="outline" 
            size="sm" 
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter className="w-4 h-4 mr-1" />
            Filters
          </Button>
        </div>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Location</Label>
                <Select value={locationFilter} onValueChange={setLocationFilter}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Locations</SelectItem>
                    {locationOptions.map(location => (
                      <SelectItem key={location} value={location}>{location}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Certification Level</Label>
                <Select value={levelFilter} onValueChange={setLevelFilter}>
                  <SelectTrigger>
                    <SelectValue />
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
            <div className="flex justify-end mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setLocationFilter("all");

                  setLevelFilter("all");
                }}
              >
                Clear Filters
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Calendar Grid */}
      <Card>
        <CardHeader>
          <CardTitle>Calendar View</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-2">
            {/* Day headers */}
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
              <div key={day} className="p-2 text-center font-medium text-sm text-muted-foreground">
                {day}
              </div>
            ))}
            
            {/* Calendar days */}
            {calendarDays.map(day => {
              const dayShifts = getShiftsForDay(day).filter((shift: any) => {
                if (locationFilter !== "all" && shift.location !== locationFilter) return false;
                if (levelFilter !== "all" && !shift.levels?.includes(levelFilter) && !shift.levels?.includes("all")) return false;
                return true;
              });
              
              return (
                <div 
                  key={day.toISOString()} 
                  className={`min-h-[100px] p-2 border rounded-lg ${
                    isToday(day) ? "bg-blue-50 border-blue-200" : "bg-background"
                  } ${!isSameMonth(day, currentDate) ? "opacity-50" : ""}`}
                >
                  <div className="font-medium text-sm mb-1">
                    {format(day, "d")}
                  </div>
                  <div className="space-y-1">
                    {dayShifts.map((shift: any) => (
                      <div 
                        key={shift.id}
                        className="p-1 rounded text-xs bg-green-100 text-green-800 cursor-pointer hover:bg-green-200"
                        onClick={() => setSelectedShift(shift)}
                      >
                        <div className="font-medium truncate">{shift.shiftType}</div>
                        <div className="text-xs opacity-75">
                          {shift.startTime} - {shift.location}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Create Student Shift Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Student Shift</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="shiftType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Shift Type *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select shift type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {shiftTypeOptions.map(type => (
                            <SelectItem key={type} value={type}>{type}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Location *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select location" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {locationOptions.map(location => (
                            <SelectItem key={location} value={location}>{location}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date *</FormLabel>
                      <FormControl>
                        <Input {...field} type="date" />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="studentSlots"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Student Slots *</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          type="number" 
                          min="1" 
                          onChange={e => field.onChange(parseInt(e.target.value))}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="startTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Time *</FormLabel>
                      <FormControl>
                        <Input {...field} type="time" />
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
                        <Input {...field} type="time" />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="levels"
                render={() => (
                  <FormItem>
                    <FormLabel>Certification Levels *</FormLabel>
                    <div className="flex flex-wrap gap-2">
                      {["all", "emr", "emt", "aemt", "paramedic"].map((level) => (
                        <FormField
                          key={level}
                          control={form.control}
                          name="levels"
                          render={({ field }) => (
                            <FormItem className="flex items-center space-x-2">
                              <FormControl>
                                <input
                                  type="checkbox"
                                  checked={field.value?.includes(level as any)}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      field.onChange([...field.value, level as any]);
                                    } else {
                                      field.onChange(field.value.filter((v) => v !== level));
                                    }
                                  }}
                                />
                              </FormControl>
                              <Label className="text-sm font-normal">
                                {level.toUpperCase()}
                              </Label>
                            </FormItem>
                          )}
                        />
                      ))}
                    </div>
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
                        {...field} 
                        placeholder="Additional information or requirements..."
                        className="min-h-[80px]"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-4 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsCreateDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  disabled={createShiftMutation.isPending}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {createShiftMutation.isPending ? "Creating..." : "Create Shift"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Shift Detail Dialog */}
      {selectedShift && (
        <Dialog open={!!selectedShift} onOpenChange={() => setSelectedShift(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                {selectedShift.shiftType}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">Location</Label>
                  <p className="text-sm text-muted-foreground">{selectedShift.location}</p>
                </div>

                <div>
                  <Label className="text-sm font-medium">Time</Label>
                  <p className="text-sm text-muted-foreground">
                    {selectedShift.startTime} - {selectedShift.endTime}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Student Slots</Label>
                  <p className="text-sm text-muted-foreground">{selectedShift.studentSlots}</p>
                </div>
              </div>

              {selectedShift.notes && (
                <div>
                  <Label className="text-sm font-medium">Notes</Label>
                  <p className="text-sm text-muted-foreground">{selectedShift.notes}</p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Create Rotation Dialog */}
      <Dialog open={isCreateRotationDialogOpen} onOpenChange={setIsCreateRotationDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-green-600" />
              Create New Rotation
            </DialogTitle>
          </DialogHeader>
          <Form {...rotationForm}>
            <form onSubmit={rotationForm.handleSubmit(onRotationSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={rotationForm.control}
                  name="rotationType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Rotation Type *</FormLabel>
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
                      <FormLabel>Location *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select location" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {locationOptions.map(location => (
                            <SelectItem key={location} value={location}>{location}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />

                <FormField
                  control={rotationForm.control}
                  name="supervisorName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Rotation Contact *</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Dr. Sarah Johnson" />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={rotationForm.control}
                  name="supervisorEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Email *</FormLabel>
                      <FormControl>
                        <Input {...field} type="email" placeholder="contact@hospital.org" />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={rotationForm.control}
                name="levels"
                render={() => (
                  <FormItem>
                    <FormLabel>Certification Levels *</FormLabel>
                    <div className="flex flex-wrap gap-2">
                      {["all", "emr", "emt", "aemt", "paramedic"].map((level) => (
                        <FormField
                          key={level}
                          control={rotationForm.control}
                          name="levels"
                          render={({ field }) => (
                            <FormItem className="flex items-center space-x-2">
                              <FormControl>
                                <input
                                  type="checkbox"
                                  checked={field.value?.includes(level as any)}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      field.onChange([...field.value, level as any]);
                                    } else {
                                      field.onChange(field.value.filter((v: any) => v !== level));
                                    }
                                  }}
                                />
                              </FormControl>
                              <Label className="text-sm font-normal">
                                {level.toUpperCase()}
                              </Label>
                            </FormItem>
                          )}
                        />
                      ))}
                    </div>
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
                      <Textarea 
                        {...field} 
                        placeholder="Additional information about the rotation..."
                        className="min-h-[80px]"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-4 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsCreateRotationDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  disabled={createRotationMutation.isPending}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {createRotationMutation.isPending ? "Creating..." : "Create Rotation"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Manage Rotations Dialog */}
      <Dialog open={isManageRotationsDialogOpen} onOpenChange={setIsManageRotationsDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Settings className="w-5 h-5 mr-2" />
              Manage Rotations
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {rotations.length === 0 ? (
              <div className="text-center py-8">
                <Building2 className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                <p className="text-gray-500">No rotations created yet</p>
                <Button 
                  onClick={() => {
                    setIsManageRotationsDialogOpen(false);
                    setIsCreateRotationDialogOpen(true);
                  }}
                  className="mt-4"
                >
                  Create Your First Rotation
                </Button>
              </div>
            ) : (
              <div className="grid gap-4">
                {rotations.map((rotation: any) => (
                  <Card key={rotation.id} className="border-l-4 border-l-purple-600">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Building2 className="w-5 h-5 text-purple-600" />
                          <div>
                            <CardTitle className="text-lg">{rotation.name}</CardTitle>
                            <p className="text-sm text-gray-600">
                              {rotation.location} • {rotation.department}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline" className="text-purple-600">
                            {rotation.shiftCount} shifts
                          </Badge>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => deleteRotationMutation.mutate(rotation.id)}
                            disabled={deleteRotationMutation.isPending}
                            className="text-red-600 border-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <Label className="font-medium text-gray-600">Schedule</Label>
                          <p>{rotation.startTime} - {rotation.endTime}</p>
                        </div>
                        <div>
                          <Label className="font-medium text-gray-600">Capacity</Label>
                          <p>{rotation.studentSlots} students per shift</p>
                        </div>
                        <div>
                          <Label className="font-medium text-gray-600">Levels</Label>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {rotation.levels?.map((level: string) => (
                              <Badge key={level} variant="secondary" className="text-xs">
                                {level === "all" ? "All Levels" : level.toUpperCase()}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <div>
                          <Label className="font-medium text-gray-600">Status</Label>
                          <p className="text-green-600">Active</p>
                        </div>
                      </div>
                      
                      {rotation.notes && (
                        <div className="mt-3 pt-3 border-t">
                          <Label className="font-medium text-gray-600">Notes</Label>
                          <p className="text-sm text-gray-700 mt-1">{rotation.notes}</p>
                        </div>
                      )}

                      {/* Show upcoming shifts */}
                      <div className="mt-4 pt-4 border-t">
                        <Label className="font-medium text-gray-600 mb-2 block">Upcoming Shifts</Label>
                        <div className="grid gap-2 max-h-32 overflow-y-auto">
                          {rotation.shifts
                            .filter((shift: any) => new Date(shift.date) >= new Date())
                            .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime())
                            .slice(0, 3)
                            .map((shift: any, index: number) => (
                              <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded text-xs">
                                <span>{format(new Date(shift.date), "MMM d, yyyy")}</span>
                                <span>{shift.startTime} - {shift.endTime}</span>
                                <Badge variant={shift.slots?.some((s: any) => s.student) ? "default" : "secondary"}>
                                  {shift.slots?.filter((s: any) => s.student).length || 0}/{shift.studentSlots} filled
                                </Badge>
                              </div>
                            ))}
                          {rotation.shifts.filter((shift: any) => new Date(shift.date) >= new Date()).length === 0 && (
                            <p className="text-gray-500 text-xs">No upcoming shifts</p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end pt-4">
            <Button variant="outline" onClick={() => setIsManageRotationsDialogOpen(false)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}