import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { Checkbox } from "@/components/ui/checkbox";
import type { SignupWindow } from "@shared/schema";
import { formatShiftDate } from "@/lib/shift-dates";
import { 
  Clock, 
  Users, 
  Building2,
  CheckCircle,
  Save,
  Stethoscope,
  Calendar,
  Plus, 
  Edit, 
  Trash2, 
  Eye, 
  EyeOff, 
  CalendarDays
} from "lucide-react";
import { format, addDays, isAfter, isBefore } from "date-fns";

// Schema for signup window creation/editing
const signupWindowSchema = z.object({
  name: z.string().min(1, "Window name is required"),
  description: z.string().optional(),
  cohortIds: z.array(z.string()).min(1, "At least one cohort must be selected"),
  windowStart: z.string().min(1, "Start date/time is required"),
  windowEnd: z.string().min(1, "End date/time is required"),
  shiftsAvailableFrom: z.string().min(1, "Shifts available from date is required"),
  shiftsAvailableTo: z.string().min(1, "Shifts available to date is required"),
  maxSignupsPerStudent: z.number({ invalid_type_error: "Enter a number" }).int().min(1, "Must allow at least 1 signup per student"),
  allowModifications: z.boolean(),
  requireApproval: z.boolean(),
  isActive: z.boolean(),
})
  .refine(w => w.windowEnd > w.windowStart, { message: "Must be after the start", path: ["windowEnd"] })
  .refine(w => w.shiftsAvailableTo >= w.shiftsAvailableFrom, { message: "Must be on or after the first date", path: ["shiftsAvailableTo"] });

type SavedWindow = SignupWindow & { cohortNames: string[]; signupCount: number };

type SignupWindowFormData = z.infer<typeof signupWindowSchema>;

const BLANK_WINDOW: SignupWindowFormData = {
  name: "",
  description: "",
  cohortIds: [],
  windowStart: "",
  windowEnd: "",
  shiftsAvailableFrom: "",
  shiftsAvailableTo: "",
  maxSignupsPerStudent: 3,
  allowModifications: true,
  requireApproval: false,
  isActive: true,
};

export default function FieldClinicalShiftSettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Signup Window state
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingWindow, setEditingWindow] = useState<any>(null);

  const signupForm = useForm<SignupWindowFormData>({
    resolver: zodResolver(signupWindowSchema),
    defaultValues: BLANK_WINDOW,
  });

  // Fetch PCR settings from API
  const { data: pcrSettings, isLoading: pcrSettingsLoading } = useQuery({
    queryKey: ["/api/pcr-settings"],
    queryFn: () => fetch("/api/pcr-settings").then(res => res.json())
  });

  // Fetch Isolated Skills settings from API
  const { data: isolatedSkillsSettings, isLoading: isolatedSkillsSettingsLoading } = useQuery({
    queryKey: ["/api/isolated-skills-settings"],
    queryFn: () => fetch("/api/isolated-skills-settings").then(res => res.json())
  });

  // Fetch Lab Assessment settings from API
  const { data: labAssessmentSettings, isLoading: labAssessmentSettingsLoading } = useQuery({
    queryKey: ["/api/lab-assessment-settings"],
    queryFn: () => fetch("/api/lab-assessment-settings").then(res => res.json())
  });

  // Fetch signup windows
  const { data: signupWindows = [], isLoading: signupWindowsLoading } = useQuery<SavedWindow[]>({
    queryKey: ["/api/signup-windows"],
    refetchOnMount: "always",
  });

  // Fetch cohorts for selection
  const { data: cohorts = [] } = useQuery<{ id: string; name: string }[]>({
    queryKey: ["/api/cohorts"],
  });

  const [globalPcrTimeLimit, setGlobalPcrTimeLimit] = useState<"24" | "48" | "72" | "no_limit">(
    pcrSettings?.timeLimit || "48"
  );
  const [pcrTimeLimitEnabled, setPcrTimeLimitEnabled] = useState(
    pcrSettings?.enabled ?? true
  );

  const [isolatedSkillsEnabled, setIsolatedSkillsEnabled] = useState(
    isolatedSkillsSettings?.enabled ?? true
  );
  const [allowedShiftTypes, setAllowedShiftTypes] = useState<string[]>(
    isolatedSkillsSettings?.allowedShiftTypes || ["hospital"]
  );

  const [labAssessmentMode, setLabAssessmentMode] = useState<"disabled" | "instructor" | "student" | "both">(
    labAssessmentSettings?.enabled === false ? "disabled" : (labAssessmentSettings?.inputMethod || "disabled") as "disabled" | "instructor" | "student" | "both"
  );

  // Update local state when PCR settings are loaded
  useEffect(() => {
    if (pcrSettings) {
      setGlobalPcrTimeLimit(pcrSettings.timeLimit || "48");
      setPcrTimeLimitEnabled(pcrSettings.enabled ?? true);
    }
  }, [pcrSettings]);

  // Update local state when Isolated Skills settings are loaded
  useEffect(() => {
    if (isolatedSkillsSettings) {
      setIsolatedSkillsEnabled(isolatedSkillsSettings.enabled ?? true);
      setAllowedShiftTypes(isolatedSkillsSettings.allowedShiftTypes || ["hospital"]);
    }
  }, [isolatedSkillsSettings]);

  // Update local state when Lab Assessment settings are loaded
  useEffect(() => {
    if (labAssessmentSettings) {
      setLabAssessmentMode(
        labAssessmentSettings.enabled === false ? "disabled" : (labAssessmentSettings.inputMethod || "disabled") as "disabled" | "instructor" | "student" | "both"
      );
    }
  }, [labAssessmentSettings]);

  // Mutation for saving PCR settings
  const savePcrSettingsMutation = useMutation({
    mutationFn: (settings: { enabled: boolean; timeLimit: string }) =>
      apiRequest("POST", "/api/pcr-settings", settings),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pcr-settings"] });
      toast({
        title: "PCR Policy Saved",
        description: `PCR completion policy has been ${pcrTimeLimitEnabled ? 'enabled' : 'disabled'} successfully.`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save PCR policy settings. Please try again.",
        variant: "destructive",
      });
    }
  });

  // Mutation for saving Isolated Skills settings
  const saveIsolatedSkillsSettingsMutation = useMutation({
    mutationFn: (settings: { enabled: boolean; allowedShiftTypes: string[] }) =>
      apiRequest("POST", "/api/isolated-skills-settings", settings),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/isolated-skills-settings"] });
      toast({
        title: "Isolated Skills Policy Saved",
        description: `Isolated Skills documentation has been ${isolatedSkillsEnabled ? 'enabled' : 'disabled'} successfully.`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save Isolated Skills policy settings. Please try again.",
        variant: "destructive",
      });
    }
  });

  // Mutation for saving Lab Assessment settings
  const saveLabAssessmentSettingsMutation = useMutation({
    mutationFn: (settings: { enabled: boolean; inputMethod: string }) =>
      apiRequest("POST", "/api/lab-assessment-settings", settings),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lab-assessment-settings"] });
      toast({
        title: "Lab Assessment Policy Saved",
        description: labAssessmentMode === "disabled" ? "Lab Assessments have been disabled." : `Lab Assessment input set to: ${labAssessmentMode}.`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save Lab Assessment policy settings. Please try again.",
        variant: "destructive",
      });
    }
  });

  // Create/Update signup window mutation
  const saveWindowMutation = useMutation({
          mutationFn: async (values: SignupWindowFormData) => {
        const data = {
          ...values,
          windowStart: new Date(values.windowStart).toISOString(),
          windowEnd: new Date(values.windowEnd).toISOString(),
        };
        if (editingWindow) {
          return apiRequest("PUT", `/api/signup-windows/${editingWindow.id}`, data);
        } else {
          return apiRequest("POST", "/api/signup-windows", data);
        }
      },
    onSuccess: () => {
      toast({
        title: editingWindow ? "Window Updated" : "Window Created",
        description: editingWindow 
          ? "Signup window has been updated successfully."
          : "New signup window has been created successfully.",
      });
      setIsCreateDialogOpen(false);
      setEditingWindow(null);
      signupForm.reset(BLANK_WINDOW);
      queryClient.invalidateQueries({ queryKey: ["/api/signup-windows"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: errorMessage(error) || "Failed to save signup window",
        variant: "destructive",
      });
    },
  });

  // Delete signup window mutation
  const deleteWindowMutation = useMutation({
    mutationFn: async (windowId: string) => {
      return apiRequest("DELETE", `/api/signup-windows/${windowId}`);
    },
    onSuccess: () => {
      toast({
        title: "Window Deleted",
        description: "Signup window has been deleted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/signup-windows"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: errorMessage(error) || "Failed to delete signup window",
        variant: "destructive",
      });
    },
  });

  const savePcrSettings = () => {
    savePcrSettingsMutation.mutate({
      enabled: pcrTimeLimitEnabled,
      timeLimit: globalPcrTimeLimit
    });
  };

  const saveIsolatedSkillsSettings = () => {
    saveIsolatedSkillsSettingsMutation.mutate({
      enabled: isolatedSkillsEnabled,
      allowedShiftTypes: allowedShiftTypes
    });
  };

  const saveLabAssessmentSettings = () => {
    saveLabAssessmentSettingsMutation.mutate({
      enabled: labAssessmentMode !== "disabled",
      inputMethod: labAssessmentMode === "disabled" ? "instructor" : labAssessmentMode
    });
  };

  const toggleShiftType = (shiftType: string) => {
    if (allowedShiftTypes.includes(shiftType)) {
      setAllowedShiftTypes(allowedShiftTypes.filter(type => type !== shiftType));
    } else {
      setAllowedShiftTypes([...allowedShiftTypes, shiftType]);
    }
  };

  const getPcrTimeLimitText = (timeLimit: string) => {
    switch (timeLimit) {
      case "24":
        return "24 hours";
      case "48":
        return "48 hours";
      case "72":
        return "72 hours";
      case "no_limit":
        return "No time limit";
      default:
        return "48 hours";
    }
  };

  // Signup window helper functions
  const openCreateDialog = () => {
    setEditingWindow(null);
    signupForm.reset(BLANK_WINDOW);
    setIsCreateDialogOpen(true);
  };

  const openEditDialog = (window: any) => {
    setEditingWindow(window);
    signupForm.reset({
      name: window.name,
      description: window.description || "",
      cohortIds: window.cohortIds,
      windowStart: format(new Date(window.windowStart), "yyyy-MM-dd'T'HH:mm"),
      windowEnd: format(new Date(window.windowEnd), "yyyy-MM-dd'T'HH:mm"),
      shiftsAvailableFrom: window.shiftsAvailableFrom,
      shiftsAvailableTo: window.shiftsAvailableTo,
      maxSignupsPerStudent: window.maxSignupsPerStudent,
      allowModifications: window.allowModifications,
      requireApproval: window.requireApproval,
      isActive: window.isActive,
    });
    setIsCreateDialogOpen(true);
  };

  const closeDialog = () => {
    setIsCreateDialogOpen(false);
    setEditingWindow(null);
    signupForm.reset(BLANK_WINDOW);
  };

  const onSubmit = (data: SignupWindowFormData) => {
    saveWindowMutation.mutate(data);
  };

  const getWindowStatus = (window: any) => {
    const now = new Date();
    const start = new Date(window.windowStart);
    const end = new Date(window.windowEnd);
    
    if (!window.isActive) {
      return { status: "Off", color: "bg-gray-100 text-gray-800" };
    }
    
    if (isBefore(now, start)) {
      return { status: "Upcoming", color: "bg-blue-100 text-blue-800" };
    }
    
    if (isAfter(now, end)) {
      return { status: "Closed", color: "bg-red-100 text-red-800" };
    }
    
    return { status: "Open", color: "bg-green-100 text-green-800" };
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          <Clock className="h-8 w-8 text-blue-600" />
          Shift Settings
        </h1>
        <p className="text-gray-600 mt-1">Configure global policies and signup windows for field and clinical shifts</p>
      </div>

      <Tabs defaultValue={new URLSearchParams(window.location.search).get("tab") ?? "policies"} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="policies">Global Policies</TabsTrigger>
          <TabsTrigger value="signup-windows">Signup Windows</TabsTrigger>
        </TabsList>
        
        <TabsContent value="policies" className="space-y-6 mt-6">

      {/* Global PCR Time Limit Settings */}
      <Card className="border-amber-200 bg-amber-50 dark:bg-amber-900/10">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="h-5 w-5 text-amber-600" />
            Global PCR Completion Policy
          </CardTitle>
          <CardDescription>
            Set the global policy for PCR completion time limits that applies to all certification levels
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-3">
            <Switch
              id="pcrTimeLimitEnabled"
              checked={pcrTimeLimitEnabled}
              onCheckedChange={(checked) => {
                setPcrTimeLimitEnabled(checked);
              }}
            />
            <div>
              <Label htmlFor="pcrTimeLimitEnabled" className="text-base font-medium">
                Enable PCR Completion Time Limits
              </Label>
              <p className="text-sm text-gray-600">
                When enabled, students must complete PCRs within the specified time after shift completion
              </p>
            </div>
          </div>

          {pcrTimeLimitEnabled && (
            <div className="ml-6 space-y-3">
              <div>
                <Label htmlFor="globalPcrTimeLimit" className="text-sm font-medium">
                  PCR Completion Time Limit (All Certification Levels)
                </Label>
                <Select 
                  value={globalPcrTimeLimit} 
                  onValueChange={(value: any) => {
                    setGlobalPcrTimeLimit(value);
                  }}
                >
                  <SelectTrigger className="w-64 mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="24">24 hours after shift ends</SelectItem>
                    <SelectItem value="48">48 hours after shift ends</SelectItem>
                    <SelectItem value="72">72 hours after shift ends</SelectItem>
                    <SelectItem value="no_limit">No time limit</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <p className="text-sm text-blue-800 dark:text-blue-300">
                  <strong>Policy Effect:</strong> {globalPcrTimeLimit === "no_limit" ? "With no time limit, documentation stays open. With a limit," : `After ${getPcrTimeLimitText(globalPcrTimeLimit).toLowerCase()},`}{" "}
                  shift documentation will automatically close. To accept a late submission, open the student from Manage Program and click Reopen on that shift.
                  This policy applies to all EMR, EMT, AEMT, and Paramedic certification levels.
                </p>
              </div>
            </div>
          )}

          {!pcrTimeLimitEnabled && (
            <div className="ml-6 p-3 bg-gray-50 dark:bg-gray-900/20 rounded-lg border border-gray-200 dark:border-gray-800">
              <p className="text-sm text-gray-600">
                <strong>No Time Limits:</strong> Students can complete PCRs at any time without restrictions.
                Admin approval is not required for late submissions.
              </p>
            </div>
          )}

          <div className="flex justify-end pt-4 border-t border-gray-200 dark:border-gray-700">
            {pcrSettings && (pcrTimeLimitEnabled !== pcrSettings.enabled || globalPcrTimeLimit !== pcrSettings.timeLimit) && (
              <span className="text-sm text-amber-700 mr-3 self-center">Not saved yet</span>
            )}
            <Button 
              onClick={savePcrSettings}
              disabled={savePcrSettingsMutation.isPending || pcrSettingsLoading}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              <Save className="h-4 w-4 mr-2" />
              {savePcrSettingsMutation.isPending ? "Saving..." : "Save PCR Policy Settings"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Isolated Skills Settings */}
      <Card className="border-green-200 bg-green-50 dark:bg-green-900/10">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <Stethoscope className="h-5 w-5 text-green-600" />
            Isolated Skills Documentation Policy
          </CardTitle>
          <CardDescription>
            Configure which clinical shift types allow isolated skills documentation
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-3">
            <Switch
              id="isolatedSkillsEnabled"
              checked={isolatedSkillsEnabled}
              onCheckedChange={(checked) => {
                setIsolatedSkillsEnabled(checked);
              }}
            />
            <div>
              <Label htmlFor="isolatedSkillsEnabled" className="text-base font-medium">
                Enable Isolated Skills Documentation
              </Label>
              <p className="text-sm text-gray-600">
                When enabled, students can document isolated skills for the selected clinical shift types
              </p>
            </div>
          </div>

          {isolatedSkillsEnabled && (
            <div className="ml-6 space-y-3">
              <div>
                <Label className="text-sm font-medium">
                  Allowed Clinical Shift Types
                </Label>
                <p className="text-xs text-gray-500 mb-3">
                  Select which clinical shift types allow isolated skills documentation
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: "hospital", label: "Hospital-Based Shifts", icon: Building2 },
                    { value: "ambulance", label: "Ambulance Service", icon: "🚑" }
                  ].map((option) => (
                    <div
                      key={option.value}
                      className={`p-3 border rounded-lg cursor-pointer transition-all ${
                        allowedShiftTypes.includes(option.value)
                          ? "border-green-300 bg-green-100 dark:bg-green-900/30"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                      onClick={() => toggleShiftType(option.value)}
                    >
                      <div className="flex items-center space-x-2">
                        {typeof option.icon === 'string' ? (
                          <span className="text-lg">{option.icon}</span>
                        ) : (
                          <option.icon className="h-4 w-4" />
                        )}
                        <span className="text-sm font-medium">{option.label}</span>
                        {allowedShiftTypes.includes(option.value) && (
                          <CheckCircle className="h-4 w-4 text-green-600 ml-auto" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                <p className="text-sm text-green-800 dark:text-green-300">
                  <strong>Policy Effect:</strong> Students will see the isolated skills documentation option 
                  only for {allowedShiftTypes.length === 0 ? "no shift types" : allowedShiftTypes.join(", ")} shifts.
                  {allowedShiftTypes.length === 0 && " Please select at least one shift type."}
                </p>
              </div>
            </div>
          )}

          {!isolatedSkillsEnabled && (
            <div className="ml-6 p-3 bg-gray-50 dark:bg-gray-900/20 rounded-lg border border-gray-200 dark:border-gray-800">
              <p className="text-sm text-gray-600">
                <strong>Disabled:</strong> Students cannot document isolated skills for any shift types.
                This feature is completely disabled across all clinical rotations.
              </p>
            </div>
          )}

          <div className="flex justify-end pt-4 border-t border-gray-200 dark:border-gray-700">
            {isolatedSkillsSettings && (isolatedSkillsEnabled !== isolatedSkillsSettings.enabled
              || [...allowedShiftTypes].sort().join() !== [...isolatedSkillsSettings.allowedShiftTypes].sort().join()) && (
              <span className="text-sm text-amber-700 mr-3 self-center">Not saved yet</span>
            )}
            <Button 
              onClick={saveIsolatedSkillsSettings}
              disabled={saveIsolatedSkillsSettingsMutation.isPending || isolatedSkillsSettingsLoading}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              <Save className="h-4 w-4 mr-2" />
              {saveIsolatedSkillsSettingsMutation.isPending ? "Saving..." : "Save Isolated Skills Policy"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Lab Assessment Settings */}
      <Card className="border-purple-200 bg-purple-50 dark:bg-purple-900/10">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5 text-purple-600" />
            Lab Assessment Input Policy
          </CardTitle>
          <CardDescription>
            Configure who can input lab assessment data for students
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            {[
              {
                value: "disabled",
                label: "Disabled",
                description: "Lab Assessments are hidden from students and instructors.",
                recommended: false
              },
              {
                value: "instructor",
                label: "Instructor Input Only",
                description: "Only instructors can input lab assessment data. Students can view their completed assessments.",
                recommended: true
              },
              {
                value: "student",
                label: "Student Input Only",
                description: "Students input their own lab assessment data. Instructors review and approve.",
                recommended: false
              },
              {
                value: "both",
                label: "Both Student & Instructor",
                description: "Both students and instructors can input lab assessment data.",
                recommended: false
              }
            ].map((option) => (
              <div
                key={option.value}
                className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                  labAssessmentMode === option.value
                    ? "border-purple-300 bg-purple-100 dark:bg-purple-900/30"
                    : "border-gray-200 hover:border-gray-300"
                }`}
                onClick={() => setLabAssessmentMode(option.value as "disabled" | "instructor" | "student" | "both")}
              >
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 mt-1">
                    {labAssessmentMode === option.value ? (
                      <CheckCircle className="h-5 w-5 text-purple-600" />
                    ) : (
                      <div className="h-5 w-5 border-2 border-gray-300 rounded-full" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-sm">{option.label}</span>
                      {option.recommended && (
                        <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">
                          Recommended
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-gray-600 mt-1">{option.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-4 border-t border-gray-200 dark:border-gray-700">
            {labAssessmentSettings && labAssessmentMode !== (labAssessmentSettings.enabled ? labAssessmentSettings.inputMethod : "disabled") && (
              <span className="text-sm text-amber-700 mr-3 self-center">Not saved yet</span>
            )}
            <Button 
              onClick={saveLabAssessmentSettings}
              disabled={saveLabAssessmentSettingsMutation.isPending || labAssessmentSettingsLoading}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              <Save className="h-4 w-4 mr-2" />
              {saveLabAssessmentSettingsMutation.isPending ? "Saving..." : "Save Lab Assessment Policy"}
            </Button>
          </div>
        </CardContent>
      </Card>
        </TabsContent>

        <TabsContent value="signup-windows" className="space-y-6 mt-6">
          {/* Header and Create Button */}
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-xl font-semibold text-gray-900">Shift Signup Windows</h3>
              <p className="text-gray-600 mt-1">
                Once a cohort has a window, its students can only sign up during that window, for shifts in its dates.
                Cohorts without one can sign up at any time.
              </p>
            </div>
            <Button onClick={openCreateDialog} className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" />
              Create Signup Window
            </Button>
          </div>

          {/* Signup Windows Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5" />
                Signup Windows
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Window Name</TableHead>
                      <TableHead>Eligible Cohorts</TableHead>
                      <TableHead>Signup Period</TableHead>
                      <TableHead>Shift Period</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Signups</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {signupWindows.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-gray-500 py-8">
                          {signupWindowsLoading ? "Loading..." : "No signup windows yet. Students can sign up for open shifts at any time."}
                        </TableCell>
                      </TableRow>
                    )}
                    {signupWindows.map((window) => {
                      const statusInfo = getWindowStatus(window);
                      return (
                        <TableRow key={window.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{window.name}</div>
                              {window.description && (
                                <div className="text-sm text-gray-500">{window.description}</div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {window.cohortNames.map((name, index) => (
                                <Badge key={index} variant="outline" className="text-xs">
                                  {name}
                                </Badge>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              <div>{format(new Date(window.windowStart), "MMM d, yyyy h:mm a")}</div>
                              <div className="text-gray-500">to {format(new Date(window.windowEnd), "MMM d, yyyy h:mm a")}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              <div>{formatShiftDate(window.shiftsAvailableFrom)}</div>
                              <div className="text-gray-500">to {formatShiftDate(window.shiftsAvailableTo)}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={statusInfo.color}>
                              {statusInfo.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              <div className="font-medium">{window.signupCount || 0}</div>
                              <div className="text-gray-500">signups</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-2">
                              <Button 
                                variant="outline" 
                                size="sm"
                                aria-label={`Edit ${window.name}`}
                                onClick={() => openEditDialog(window)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm"
                                aria-label={`Delete ${window.name}`}
                                onClick={() => {
                                  if (confirm(`Delete "${window.name}"? Students already signed up stay signed up. A cohort left with no windows can sign up at any time.`)) {
                                    deleteWindowMutation.mutate(window.id);
                                  }
                                }}
                                disabled={deleteWindowMutation.isPending}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Create/Edit Signup Window Dialog */}
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingWindow ? "Edit Signup Window" : "Create Signup Window"}
                </DialogTitle>
              </DialogHeader>
              <Form {...signupForm}>
                <form onSubmit={signupForm.handleSubmit(onSubmit)} className="space-y-6">
                  {/* Basic Information */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={signupForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Window Name</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Fall 2024 Clinical Rotations" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={signupForm.control}
                      name="maxSignupsPerStudent"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Max Signups per Student</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              min="1" 
                              {...field} 
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={signupForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description (Optional)</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Brief description of this signup window..."
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={signupForm.control}
                    name="cohortIds"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cohorts</FormLabel>
                        <div className="space-y-2 rounded-md border p-3">
                          {cohorts.map(cohort => (
                            <label key={cohort.id} className="flex items-center gap-2 text-sm cursor-pointer">
                              <Checkbox
                                checked={field.value.includes(cohort.id)}
                                onCheckedChange={checked =>
                                  field.onChange(checked ? [...field.value, cohort.id] : field.value.filter(id => id !== cohort.id))
                                }
                              />
                              {cohort.name}
                            </label>
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Time Windows */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={signupForm.control}
                      name="windowStart"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Signup Window Start</FormLabel>
                          <FormControl>
                            <Input type="datetime-local" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={signupForm.control}
                      name="windowEnd"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Signup Window End</FormLabel>
                          <FormControl>
                            <Input type="datetime-local" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={signupForm.control}
                      name="shiftsAvailableFrom"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Shifts Available From</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={signupForm.control}
                      name="shiftsAvailableTo"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Shifts Available To</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Settings */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <FormLabel>Allow Modifications</FormLabel>
                        <p className="text-sm text-gray-500">Students can drop a shift while the window is open, until the site assigns them</p>
                      </div>
                      <FormField
                        control={signupForm.control}
                        name="allowModifications"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Switch checked={field.value} onCheckedChange={field.onChange} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <FormLabel>Require Approval</FormLabel>
                        <p className="text-sm text-gray-500">Each signup holds its slot until you approve or decline it on the Student Shift Calendar</p>
                      </div>
                      <FormField
                        control={signupForm.control}
                        name="requireApproval"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Switch checked={field.value} onCheckedChange={field.onChange} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <FormLabel>Active</FormLabel>
                        <p className="text-sm text-gray-500">When off, these cohorts can't sign up through this window</p>
                      </div>
                      <FormField
                        control={signupForm.control}
                        name="isActive"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Switch checked={field.value} onCheckedChange={field.onChange} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex justify-end gap-3 pt-4">
                    <Button type="button" variant="outline" onClick={closeDialog}>
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={saveWindowMutation.isPending}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      {saveWindowMutation.isPending ? "Saving..." : editingWindow ? "Update Window" : "Create Window"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </TabsContent>
      </Tabs>
    </div>
  );
}