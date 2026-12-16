import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { isStateFormQuery, useStateForm } from "@/hooks/use-state-form";
import { itemName } from "@shared/stateForms";
import { apiRequest } from "@/lib/queryClient";
import { 
  Users, 
  GraduationCap, 
  UserCheck, 
  BookOpen,
  Settings,
  Plus,
  Search,
  Filter,
  Calendar,
  Mail,
  Edit3,
  Edit,
  AlertCircle,
  X
} from "lucide-react";
import React from "react";
import { COURSE_TYPES } from "@shared/schema";

interface Cohort {
  id: string;
  name: string;
  type: string;
  startDate: string;
  endDate: string;
  status: string;
  description?: string;
  leadInstructor?: string;
  courseType?: string | null;
  oemsIdNumber?: string | null;
  courseApprovalNumber?: string | null;
  courseCoordinator?: string | null;
  maxStudents?: number;
}

interface Instructor {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  certificationLevel: string;
  status: string;
  notes?: string;
  username?: string;
  hasLoginAccess: string;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

// Cohort form schema - match the database schema
const cohortSchema = z.object({
  name: z.string().min(1, "Cohort name is required"),
  type: z.enum(["emr", "emt", "aemt", "paramedic", "aemt_paramedic"], {
    required_error: "Please select a certification level",
  }),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  leadInstructor: z.string().min(1, "Lead instructor is required"),
  courseType: z.string().optional(),
  oemsIdNumber: z.string().trim().optional(),
  courseApprovalNumber: z.string().trim().optional(),
  courseCoordinator: z.string().trim().optional(),
  description: z.string().optional(),
  status: z.enum(["planning", "active", "completed", "cancelled"]).optional(), // Will be set automatically
});

type CohortFormData = z.infer<typeof cohortSchema>;

// Course details shared by the create and edit cohort forms
function CourseDetailsFields({ control }: { control: Control<CohortFormData> }) {
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          control={control}
          name="courseType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Course Type</FormLabel>
              <Select onValueChange={field.onChange} value={field.value || ""}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select course type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {COURSE_TYPES.map((courseType) => (
                    <SelectItem key={courseType} value={courseType}>{courseType}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name="oemsIdNumber"
          render={({ field }) => (
            <FormItem>
              <FormLabel>OEMS ID Number</FormLabel>
              <FormControl>
                <Input placeholder="e.g., 16" {...field} value={field.value || ""} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <FormField
        control={control}
        name="courseApprovalNumber"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Course Approval Number</FormLabel>
            <FormControl>
              <Input {...field} value={field.value || ""} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="courseCoordinator"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Course Coordinator/Program Director (Name/License #)</FormLabel>
            <FormControl>
              <Input placeholder="e.g., Jane Smith / P012345" {...field} value={field.value || ""} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
}

// Instructor form schema - match the database schema
const instructorSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(1, "Phone number is required"),
  certificationLevel: z.enum(["EMR", "EMT", "AEMT", "Paramedic"], {
    required_error: "Please select a certification level",
  }),
  notes: z.string().optional(),
  username: z.string().optional(),
  password: z.string().optional(),
  hasLoginAccess: z.boolean().default(false),
}).refine((data) => {
  // If login access is enabled, username and password are required
  if (data.hasLoginAccess) {
    return data.username && data.username.length > 0 && data.password && data.password.length > 0;
  }
  return true;
}, {
  message: "Username and password are required when login access is enabled",
  path: ["username", "password"],
});

type InstructorFormData = z.infer<typeof instructorSchema>;

function CohortRequirementsOverride({ cohortId, cohortName, cohortLevel, editPath }: { cohortId: string; cohortName: string; cohortLevel: string; editPath?: string | null }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: form, isLoading } = useStateForm({ cohortId });
  // Older totals for items that are not on the cohort's state form have no effect, so they are left out
  const overrides = (form?.sections ?? []).flatMap(section =>
    section.items.filter(item => item.overrideId).map(item => ({ ...item, section: section.title })));

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest('DELETE', `/api/cohorts/requirements/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ predicate: isStateFormQuery });
      toast({ title: "Override removed" });
    },
  });

  const hasOverrides = overrides.length > 0;

  return (
    <div className="border rounded-lg p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="font-semibold text-gray-900">Cohort-Specific Overrides</h3>
          <p className="text-sm text-gray-500 mt-0.5">
            {hasOverrides
              ? `${overrides.length} override(s) set for ${cohortName}`
              : `No overrides — ${cohortName} uses state defaults`}
          </p>
        </div>
        <div className="flex gap-2">
          {editPath && (
            <Link href={editPath}>
              <Button size="sm" variant="outline">
                <Settings className="h-4 w-4 mr-2" />
                Edit Custom Requirements
              </Button>
            </Link>
          )}
          <Button size="sm" variant="outline" onClick={() => setOpen(!open)}>
            {open ? 'Hide' : 'Show'} Overrides
          </Button>
        </div>
      </div>

      {open && (
        <div className="mt-3">
          {isLoading ? (
            <p className="text-sm text-gray-500">Loading…</p>
          ) : hasOverrides ? (
            <div className="overflow-auto max-h-64 border rounded">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="text-left px-3 py-2 font-medium text-gray-600">Section</th>
                    <th className="text-left px-3 py-2 font-medium text-gray-600">Item</th>
                    <th className="text-right px-3 py-2 font-medium text-gray-600">Required</th>
                    <th className="px-3 py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {overrides.map(r => (
                    <tr key={r.overrideId} className="border-t hover:bg-gray-50">
                      <td className="px-3 py-1.5 text-gray-700">{r.section}</td>
                      <td className="px-3 py-1.5 text-gray-700">{itemName(r)}</td>
                      <td className="px-3 py-1.5 text-right font-mono">{r.requiredTotal}</td>
                      <td className="px-3 py-1.5 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 px-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => deleteMutation.mutate(r.overrideId!)}
                        >
                          Remove
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-gray-500 italic">No cohort-specific overrides. Global defaults apply.</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function ManageProgram() {
  const [activeTab, setActiveTab] = useState("students");
  const [selectedCohort, setSelectedCohort] = useState<string>("");
  const [, setLocation] = useLocation();
  
  // Handle tab parameter from URL when navigating from dashboard
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get('tab');
    if (tabParam && ['students', 'cohorts', 'instructors', 'requirements'].includes(tabParam)) {
      setActiveTab(tabParam);
      // Clear the tab parameter from URL
      const newUrl = window.location.pathname;
      setLocation(newUrl);
    }
  }, [setLocation]);
  const [selectedStudentCohort, setSelectedStudentCohort] = useState<string>("");
  const [selectedStudent, setSelectedStudent] = useState<string>("");
  const [selectedShift, setSelectedShift] = useState<string>("");
  const [expandedShift, setExpandedShift] = useState<string>("");
  const [isEnrollStudentDialogOpen, setIsEnrollStudentDialogOpen] = useState(false);
  const [selectedStudentForEnrollment, setSelectedStudentForEnrollment] = useState<string>("");

  const [isManageCohortDialogOpen, setIsManageCohortDialogOpen] = useState(false);
  const [managingCohort, setManagingCohort] = useState<Cohort | null>(null);
  const [manageCohortTab, setManageCohortTab] = useState("details");
  const [inviteEmailInput, setInviteEmailInput] = useState("");
  const [inviteEmailList, setInviteEmailList] = useState<string[]>([]);
  
  // Instructor management states
  const [isAddInstructorDialogOpen, setIsAddInstructorDialogOpen] = useState(false);
  const [isEditInstructorDialogOpen, setIsEditInstructorDialogOpen] = useState(false);
  const [editingInstructor, setEditingInstructor] = useState<Instructor | null>(null);
  const [instructorSearchQuery, setInstructorSearchQuery] = useState("");
  
  // Cohort management states
  const [showAddCohortDialog, setShowAddCohortDialog] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  const [emailList, setEmailList] = useState<string[]>([]);
  
  // Filter states
  const [isFilterDialogOpen, setIsFilterDialogOpen] = useState(false);
  const [cohortFilters, setCohortFilters] = useState({
    status: 'all',
    type: 'all',
    instructor: 'all'
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch cohorts for the requirements dropdown
  const { data: cohorts, isLoading: cohortsLoading } = useQuery<Cohort[]>({
    queryKey: ["/api/cohorts"],
  });

  // Fetch instructors for the lead instructor dropdown
  const { data: instructors, isLoading: instructorsLoading, error: instructorsError } = useQuery<Instructor[]>({
    queryKey: ["/api/instructors"],
    enabled: true, // Always fetch instructors
    retry: 3,
  });

  // Debug: Log instructors data when it changes
  React.useEffect(() => {
    console.log("Instructors data changed:", { instructors, instructorsLoading, instructorsError });
  }, [instructors, instructorsLoading, instructorsError]);



  // Fetch students from selected cohort
  const { data: allStudents, isLoading: studentsLoading } = useQuery({
    queryKey: ["/api/cohorts", selectedCohort, "students"],
    enabled: !!selectedCohort,
  });

  // Fetch all available students for enrollment
  const { data: availableStudents, isLoading: availableStudentsLoading } = useQuery({
    queryKey: ["/api/users"],
    enabled: true,
  });



  // Fetch shifts for selected student
  const { data: studentShifts, isLoading: shiftsLoading } = useQuery({
    queryKey: ["/api/students", selectedStudent, "shifts"],
    enabled: !!selectedStudent,
  });

  // Fetch all shifts
  const { data: allShifts, isLoading: allShiftsLoading } = useQuery({
    queryKey: ["/api/shifts"],
  });

  // Fetch shift details for expanded shift
  const { data: shiftDetails, isLoading: shiftDetailsLoading } = useQuery({
    queryKey: ["/api/shifts", expandedShift, "details"],
    enabled: !!expandedShift,
  });

  // Background status update effect - runs when cohorts data changes
  // Temporarily disabled due to API compatibility issues
  /*
  React.useEffect(() => {
    if (!cohorts || cohorts.length === 0) return;

    const updateCohortStatuses = async () => {
      const updates = [];
      
      for (const cohort of cohorts) {
        const currentStatus = getCohortStatus(cohort);
        const storedStatus = cohort.status;
        
        // Only update if status has changed
        if (currentStatus !== storedStatus) {
          updates.push({
            id: cohort.id,
            status: currentStatus
          });
        }
      }
      
      // Send updates in batches if there are any
      if (updates.length > 0) {
        console.log(`Updating ${updates.length} cohort statuses:`, updates);
        
        try {
          // Update each cohort status using the existing PUT endpoint
          for (const update of updates) {
            await apiRequest("PUT", `/api/cohorts/${update.id}`, {
              status: update.status
            });
          }
          
          // Refresh cohorts data to get updated statuses
          queryClient.invalidateQueries({ queryKey: ["/api/cohorts"] });
          
        } catch (error) {
          console.error('Failed to update cohort statuses:', error);
          // Temporarily disable automatic updates to prevent errors
          console.log('Automatic status updates disabled due to API error');
          return; // Exit early to prevent further errors
        }
      }
    };

    // Run status update check
    updateCohortStatuses();
  }, [cohorts, queryClient]);
  */

  // Periodic status check effect - runs every 5 minutes to catch date changes
  // Temporarily disabled due to API compatibility issues
  /*
  React.useEffect(() => {
    if (!cohorts || cohorts.length === 0) return;

    const interval = setInterval(() => {
      // Check if any statuses need updating
      const needsUpdate = cohorts.some(cohort => {
        const currentStatus = getCohortStatus(cohort);
        return currentStatus !== cohort.status;
      });

      if (needsUpdate) {
        // Trigger a refresh of cohorts data
        queryClient.invalidateQueries({ queryKey: ["/api/cohorts"] });
      }
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(interval);
  }, [cohorts, queryClient]);
  */

  // Create cohort form
  const cohortForm = useForm<CohortFormData>({
    resolver: zodResolver(cohortSchema),
    defaultValues: {
      name: "",
      type: "",
      startDate: new Date().toISOString().split('T')[0], // Default to today's date
      endDate: new Date().toISOString().split('T')[0], // Default to today's date
      leadInstructor: "",
      courseType: "",
      oemsIdNumber: "",
      courseApprovalNumber: "",
      courseCoordinator: "",
      description: "",
    },
  });

  // Create instructor form
  const instructorForm = useForm<InstructorFormData>({
    resolver: zodResolver(instructorSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      certificationLevel: "EMT",
      notes: "",
      username: "",
      password: "",
      hasLoginAccess: false,
    },
  });

  // Create instructor mutation
  const createInstructorMutation = useMutation({
    mutationFn: async (data: InstructorFormData) => {
      console.log('createInstructorMutation.mutationFn called with:', data);
      
      // Process the data for the API
      const processedData = {
        ...data,
        hasLoginAccess: data.hasLoginAccess ? "true" : "false",
      };
      
      console.log('Processed instructor data being sent to API:', processedData);
      
      // Create instructor first
      const instructorResponse = await apiRequest("POST", "/api/instructors", processedData);
      
      // If login access is enabled, also create a user account
      if (data.hasLoginAccess && data.username && data.password) {
        try {
          const userData = {
            username: data.username,
            password: data.password,
            email: data.email,
            role: "instructor",
            name: `${data.firstName} ${data.lastName}`,
            firstName: data.firstName,
            lastName: data.lastName,
          };
          
          console.log('Creating user account for instructor:', userData);
          await apiRequest("POST", "/api/users", userData);
          
          toast({
            title: "User Account Created",
            description: `Login credentials created for ${data.firstName} ${data.lastName}`,
          });
        } catch (userError: any) {
          console.error('Failed to create user account:', userError);
          // Don't fail the entire operation, just log the error
          toast({
            title: "Warning",
            description: "Instructor created but user account creation failed. Please contact support.",
            variant: "destructive",
          });
        }
      }
      
      return instructorResponse;
    },
    onSuccess: (response, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/instructors"] });
      setIsAddInstructorDialogOpen(false);
      instructorForm.reset();
      
      toast({
        title: "Success",
        description: `Instructor ${variables.firstName} ${variables.lastName} created successfully!`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create instructor",
        variant: "destructive",
      });
    },
  });

  const handleCreateInstructor = (data: InstructorFormData) => {
    console.log('handleCreateInstructor called with data:', data);
    console.log('Form validation state:', instructorForm.formState);
    createInstructorMutation.mutate(data);
  };

  // Edit instructor form - simplified schema without login access fields
  const editInstructorSchema = z.object({
    firstName: z.string().min(1, "First name is required"),
    lastName: z.string().min(1, "Last name is required"),
    email: z.string().email("Valid email is required"),
    phone: z.string().min(1, "Phone number is required"),
    certificationLevel: z.enum(["EMR", "EMT", "AEMT", "Paramedic"], {
      required_error: "Please select a certification level",
    }),
    notes: z.string().optional(),
  });

  type EditInstructorFormData = z.infer<typeof editInstructorSchema>;

  const editInstructorForm = useForm<EditInstructorFormData>({
    resolver: zodResolver(editInstructorSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      certificationLevel: "EMT",
      notes: "",
    },
  });

  // Update instructor mutation
  const updateInstructorMutation = useMutation({
    mutationFn: async (data: EditInstructorFormData) => {
      if (!editingInstructor) throw new Error("No instructor selected for editing");
      
      console.log('updateInstructorMutation.mutationFn called with:', data);
      
      // Process the data for the API - preserve existing login access settings
      const processedData = {
        ...data,
        // Keep existing login access settings unchanged
        hasLoginAccess: editingInstructor.hasLoginAccess,
        username: editingInstructor.username || "",
        password: editingInstructor.password || "",
      };
      
      console.log('Processed instructor data being sent to API:', processedData);
      
      // Update instructor
      const instructorResponse = await apiRequest("PUT", `/api/instructors/${editingInstructor.id}`, processedData);
      
      return instructorResponse;
    },
    onSuccess: (response, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/instructors"] });
      setIsEditInstructorDialogOpen(false);
      setEditingInstructor(null);
      editInstructorForm.reset();
      
      toast({
        title: "Success",
        description: `Instructor ${variables.firstName} ${variables.lastName} updated successfully!`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update instructor",
        variant: "destructive",
      });
    },
  });

  const handleEditInstructor = (data: InstructorFormData) => {
    console.log('handleEditInstructor called with data:', data);
    console.log('Form validation state:', editInstructorForm.formState);
    updateInstructorMutation.mutate(data);
  };

  const handleEditInstructorClick = (instructor: Instructor) => {
    setEditingInstructor(instructor);
    
    // Set form values - only the fields that can be edited
    editInstructorForm.reset({
      firstName: instructor.firstName,
      lastName: instructor.lastName,
      email: instructor.email,
      phone: instructor.phone,
      certificationLevel: instructor.certificationLevel as "EMR" | "EMT" | "AEMT" | "Paramedic",
      notes: instructor.notes || "",
    });
    
    setIsEditInstructorDialogOpen(true);
  };

  // Filter instructors based on search query
  const filteredInstructors = React.useMemo(() => {
    if (!instructors || !instructorSearchQuery.trim()) {
      return instructors;
    }

    const query = instructorSearchQuery.toLowerCase().trim();
    return instructors.filter((instructor) => {
      const firstName = instructor.firstName?.toLowerCase() || "";
      const lastName = instructor.lastName?.toLowerCase() || "";
      const fullName = `${firstName} ${lastName}`.toLowerCase();
      
      return firstName.includes(query) || 
             lastName.includes(query) || 
             fullName.includes(query);
    });
  }, [instructors, instructorSearchQuery]);

  // Send invitations to an existing cohort
  const sendInvitationsMutation = useMutation({
    mutationFn: async ({ cohortId, emails }: { cohortId: string; emails: string[] }) =>
      apiRequest("POST", `/api/cohorts/${cohortId}/invitations`, { emails }),
    onSuccess: () => {
      setInviteEmailList([]);
      setInviteEmailInput("");
      toast({ title: "Invitations sent", description: "Registration links have been sent to the provided emails." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to send invitations.", variant: "destructive" });
    },
  });

  // Enroll student in cohort mutation
  const enrollStudentMutation = useMutation({
    mutationFn: async ({ studentId, cohortId }: { studentId: string; cohortId: string }) => {
      const enrollmentData = {
        studentId,
        cohortId,
        status: "active"
      };
      
      return apiRequest("POST", "/api/enrollments", enrollmentData);
    },
    onSuccess: (response, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cohorts", selectedCohort, "students"] });
      setIsEnrollStudentDialogOpen(false);
      setSelectedStudentForEnrollment("");
      
      toast({
        title: "Student Enrolled",
        description: "Student has been successfully enrolled in the cohort.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to enroll student in cohort",
        variant: "destructive",
      });
    },
  });

  // Create cohort mutation
  const createCohortMutation = useMutation({
    mutationFn: async (data: CohortFormData) => {
      const processedData = {
        ...data,
        startDate: data.startDate,
        endDate: data.endDate,
        status: determineCohortStatus(data.startDate, data.endDate),
      };

      const cohort = await apiRequest("POST", "/api/cohorts", processedData);

      if (emailList.length > 0) {
        await apiRequest("POST", `/api/cohorts/${cohort.id}/invitations`, { emails: emailList });
      }

      return { cohort, emailCount: emailList.length };
    },
    onSuccess: ({ emailCount }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cohorts"] });
      setShowAddCohortDialog(false);
      cohortForm.reset();
      setEmailList([]);

      toast({
        title: "Success",
        description: emailCount > 0
          ? `Cohort created! Invitations sent to ${emailCount} student${emailCount > 1 ? 's' : ''}.`
          : "Cohort created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create cohort",
        variant: "destructive",
      });
    },
  });

  const handleCreateCohort = (data: CohortFormData) => {
    console.log('handleCreateCohort called with data:', data);
    console.log('Form validation state:', cohortForm.formState);
    createCohortMutation.mutate(data);
  };

  const handleCohortChange = (cohortId: string) => {
    setSelectedCohort(cohortId);
    setSelectedStudent(''); // Clear student selection when cohort changes
    setExpandedShift(null);
  };

  // Edit cohort form - separate from create form
  const editCohortForm = useForm<CohortFormData>({
    resolver: zodResolver(cohortSchema),
    defaultValues: {
      name: "",
      type: "emt",
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      leadInstructor: "",
      courseType: "",
      oemsIdNumber: "",
      courseApprovalNumber: "",
      courseCoordinator: "",
      description: "",
      
    },
  });

  // Update cohort mutation
  const updateCohortMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: CohortFormData }): Promise<Cohort> => {
      const processedData = {
        ...data,
        startDate: data.startDate,
        endDate: data.endDate,
        status: determineCohortStatus(data.startDate, data.endDate),
      };
      const response = await apiRequest("PUT", `/api/cohorts/${id}`, processedData);
      return response.json();
    },
    onSuccess: (updatedCohort: Cohort) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cohorts"] });
      // Keep showing the saved values while the dialog stays open
      setManagingCohort((current) => (current?.id === updatedCohort.id ? updatedCohort : current));
      toast({ title: "Success", description: "Cohort updated successfully!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to update cohort", variant: "destructive" });
    },
  });

  const handleManageCohort = (cohort: Cohort) => {
    setManagingCohort(cohort);
    setSelectedCohort(cohort.id);
    setManageCohortTab("details");
    setIsManageCohortDialogOpen(true);
  };

  // Sync edit form when manage dialog opens
  React.useEffect(() => {
    if (managingCohort && isManageCohortDialogOpen) {
      editCohortForm.reset({
        name: managingCohort.name || "",
        type: managingCohort.type as "emr" | "emt" | "aemt" | "paramedic" | "aemt_paramedic",
        startDate: managingCohort.startDate ? new Date(managingCohort.startDate).toISOString().split('T')[0] : '',
        endDate: managingCohort.endDate ? new Date(managingCohort.endDate).toISOString().split('T')[0] : '',
        leadInstructor: managingCohort.leadInstructor || "",
        courseType: managingCohort.courseType || "",
        oemsIdNumber: managingCohort.oemsIdNumber || "",
        courseApprovalNumber: managingCohort.courseApprovalNumber || "",
        courseCoordinator: managingCohort.courseCoordinator || "",
        description: managingCohort.description || "",
      });
    }
  }, [managingCohort, isManageCohortDialogOpen, editCohortForm]);

  const handleUpdateCohort = (data: CohortFormData) => {
    if (managingCohort) {
      updateCohortMutation.mutate({ id: managingCohort.id, data });
    }
  };

  const handleEnrollStudent = () => {
    if (selectedStudentForEnrollment && selectedCohort) {
      enrollStudentMutation.mutate({
        studentId: selectedStudentForEnrollment,
        cohortId: selectedCohort
      });
    }
  };

  // Email management functions for cohort creation
  const addEmail = () => {
    const email = emailInput.trim();
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      if (!emailList.includes(email)) {
        const newEmailList = [...emailList, email];
        setEmailList(newEmailList);
        setEmailInput("");
      } else {
        toast({
          title: "Duplicate Email",
          description: "This email has already been added.",
          variant: "destructive"
        });
      }
    } else {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address.",
        variant: "destructive"
      });
    }
  };

  const removeEmail = (emailToRemove: string) => {
    const newEmailList = emailList.filter(email => email !== emailToRemove);
    setEmailList(newEmailList);
  };

  const handleViewShiftDetails = (shiftId: string) => {
    setExpandedShift(expandedShift === shiftId ? "" : shiftId);
  };

  // Helper function to get instructor name by ID
  const getInstructorName = (instructorId: string | null | undefined): string => {
    if (!instructorId || !instructors) return 'Not assigned';
    
    const instructor = (instructors as any[])?.find((instructor: any) => instructor.id === instructorId);
    if (!instructor) return 'Unknown instructor';
    
    const firstName = instructor.firstName || '';
    const lastName = instructor.lastName || '';
    
    if (firstName && lastName) {
      return `${firstName} ${lastName}`;
    } else if (firstName || lastName) {
      return firstName || lastName;
    } else {
      return instructor.name || 'Unknown instructor';
    }
  };

  // Helper function to parse YYYY-MM-DD dates without timezone issues
  const parseLocalDate = (dateString: string | null | undefined): Date | null => {
    if (!dateString) return null;
    
    try {
      // Split the date string into components
      const [year, month, day] = dateString.split('-').map(Number);
      
      // Create date in local timezone (month is 0-indexed in JavaScript)
      const date = new Date(year, month - 1, day);
      
      // Validate the date
      if (isNaN(date.getTime())) return null;
      
      return date;
    } catch (error) {
      return null;
    }
  };

  // Smart status logic based on dates - always calculates current status
  const getCohortStatus = (cohort: any): string => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time to start of day for accurate comparison
    
    const start = parseLocalDate(cohort.startDate);
    const end = parseLocalDate(cohort.endDate);
    
    if (!start || !end) return 'planning'; // Default to planning if dates are invalid
    
    // If start date is in the future, cohort is still in planning
    if (start > today) {
      return 'planning';
    }
    
    // If end date is in the past, cohort is completed
    if (end < today) {
      return 'completed';
    }
    
    // If we're between start and end dates, cohort is active
    if (start <= today && end >= today) {
      return 'active';
    }
    
    // Fallback to planning
    return 'planning';
  };

  // Smart status logic for form submission (used when creating/updating)
  const determineCohortStatus = (startDate: string, endDate: string): string => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time to start of day for accurate comparison
    
    const start = parseLocalDate(startDate);
    const end = parseLocalDate(endDate);
    
    if (!start || !end) return 'planning'; // Default to planning if dates are invalid
    
    // If start date is in the future, cohort is still in planning
    if (start > today) {
      return 'planning';
    }
    
    // If end date is in the past, cohort is completed
    if (end < today) {
      return 'completed';
    }
    
    // If we're between start and end dates, cohort is active
    if (start <= today && end >= today) {
      return 'active';
    }
    
    // Fallback to planning
    return 'planning';
  };

  // Filter cohorts based on current filters
  const filteredCohorts = React.useMemo(() => {
    if (!cohorts) return [];
    
    return cohorts.filter((cohort) => {
      // Filter by status (use dynamic status calculation)
      if (cohortFilters.status !== 'all' && getCohortStatus(cohort) !== cohortFilters.status) {
        return false;
      }
      
      // Filter by type
      if (cohortFilters.type !== 'all' && cohort.type !== cohortFilters.type) {
        return false;
      }
      
      // Filter by instructor
      if (cohortFilters.instructor !== 'all') {
        if (cohortFilters.instructor === 'unassigned' && cohort.leadInstructor) {
          return false;
        }
        if (cohortFilters.instructor !== 'unassigned' && cohort.leadInstructor !== cohortFilters.instructor) {
          return false;
        }
      }
      
      return true;
    });
  }, [cohorts, cohortFilters]);

  // Reset filters
  const resetFilters = () => {
    setCohortFilters({
      status: 'all',
      type: 'all',
      instructor: 'all'
    });
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Manage Program</h1>
          <p className="text-gray-600">Comprehensive program management for EMS training</p>
        </div>
        <Badge variant="outline" className="px-3 py-1">
          Administrative Controls
        </Badge>
      </div>

      {/* Main Management Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
          <TabsTrigger 
            value="students" 
            className="flex items-center gap-2 px-4 py-3 rounded-md data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700"
          >
            <Users className="h-4 w-4" />
            Students
          </TabsTrigger>
          <TabsTrigger 
            value="cohorts" 
            className="flex items-center gap-2 px-4 py-3 rounded-md data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700"
          >
            <GraduationCap className="h-4 w-4" />
            Cohorts
          </TabsTrigger>
          <TabsTrigger 
            value="instructors" 
            className="flex items-center gap-2 px-4 py-3 rounded-md data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700"
          >
            <UserCheck className="h-4 w-4" />
            Instructors
          </TabsTrigger>
          <TabsTrigger 
            value="requirements" 
            className="flex items-center gap-2 px-4 py-3 rounded-md data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700"
          >
            <BookOpen className="h-4 w-4" />
            Requirements
          </TabsTrigger>
        </TabsList>

        {/* Students Management */}
        <TabsContent value="students" className="mt-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Student Management
                  </CardTitle>
                  <CardDescription>
                    Manage student enrollments, progress tracking, and academic records
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    disabled={!selectedCohort}
                    onClick={() => setIsEnrollStudentDialogOpen(true)}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Enroll Student
                  </Button>
                  <Button variant="outline" size="sm">
                    <Search className="h-4 w-4 mr-2" />
                    Search Students
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Cohort Selection */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Cohort</label>
                <Select value={selectedCohort} onValueChange={handleCohortChange}>
                  <SelectTrigger className="w-full max-w-md">
                    <SelectValue placeholder={cohortsLoading ? "Loading cohorts..." : "Choose a cohort to view students"} />
                  </SelectTrigger>
                  <SelectContent>
                    {cohorts?.map((cohort: any) => (
                      <SelectItem key={cohort.id} value={cohort.id}>
                        {cohort.name} ({cohort.type.toUpperCase()})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Student Selection */}
              {selectedCohort && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Select Student</label>
                  <Select value={selectedStudent} onValueChange={(id) => setLocation(`/admin/student/${id}`)}>
                    <SelectTrigger className="w-full max-w-md">
                      <SelectValue placeholder={studentsLoading ? "Loading students..." : "Choose a student to view their page"} />
                    </SelectTrigger>
                    <SelectContent>
                      {allStudents?.map((student: any) => (
                        <SelectItem key={student.id} value={student.id}>
                          {student.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Student Shifts Display */}
              {selectedStudent && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-base font-medium">Completed Field/Clinical Shifts</h4>
                    <Badge variant="secondary">{studentShifts?.filter((shift: any) => shift.status === 'closed').length || 0} Completed Shifts</Badge>
                  </div>
                  
                  <div className="grid gap-4">
                    {studentShifts?.filter((shift: any) => shift.status === 'closed').map((shift: any) => (
                    <div key={shift.id} className="border rounded-lg p-4 hover:bg-gray-50">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h5 className="font-medium">{shift.title || shift.location}</h5>
                          <p className="text-sm text-gray-600">
                            Student: {shift.employee || 'Not assigned'} • {shift.date ? new Date(shift.date).toLocaleDateString() : 'No date'} • {shift.hours || 12}h
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewShiftDetails(shift.id)}
                          data-testid={`button-view-shift-${shift.id}`}
                        >
                          {expandedShift === shift.id ? 'Hide Details' : 'View Details'}
                        </Button>
                      </div>
                      
                      {expandedShift === shift.id && shiftDetails && (
                        <div className="mt-4 border-t pt-4">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Completed PCRs */}
                            <div className="space-y-3">
                              <h6 className="font-medium text-sm text-gray-600 uppercase tracking-wide">
                                PCRs ({shiftDetails?.pcrs?.length || 0})
                              </h6>
                              <div className="space-y-2 max-h-48 overflow-y-auto">
                                {shiftDetails?.pcrs && shiftDetails.pcrs.length > 0 ? (
                                  shiftDetails.pcrs.map((pcr: any, index: number) => (
                                    <div key={index} className="p-2 bg-white rounded border text-sm">
                                      <div className="font-medium">{pcr.patient_age || pcr.patientAge} year old {pcr.patient_gender || pcr.patientGender}</div>
                                      <div className="text-gray-600">{pcr.chief_complaint || pcr.chiefComplaint}</div>
                                    </div>
                                  ))
                                ) : (
                                  <div className="text-sm text-gray-500">No PCRs documented</div>
                                )}
                              </div>
                            </div>

                            {/* Shift Evaluations */}
                            <div className="space-y-3">
                              <h6 className="font-medium text-sm text-gray-600 uppercase tracking-wide">
                                Evaluations ({shiftDetails?.evaluations?.length || 0})
                              </h6>
                              <div className="space-y-2 max-h-48 overflow-y-auto">
                                {shiftDetails?.evaluations && shiftDetails.evaluations.length > 0 ? (
                                  shiftDetails.evaluations.map((evaluation: any, index: number) => (
                                    <div key={index} className="p-2 bg-white rounded border text-sm">
                                      <div className="font-medium">{evaluation.preceptor_name || evaluation.preceptorName}</div>
                                      <div className="text-gray-600">Score: {evaluation.score}/100</div>
                                    </div>
                                  ))
                                ) : (
                                  <div className="text-sm text-gray-500">No evaluations completed</div>
                                )}
                              </div>
                            </div>

                            {/* Documented Isolated Skills */}
                            <div className="space-y-3">
                              <h6 className="font-medium text-sm text-gray-600 uppercase tracking-wide">
                                Skills ({shiftDetails?.isolatedSkills?.length || 0})
                              </h6>
                              <div className="space-y-2 max-h-48 overflow-y-auto">
                                {shiftDetails?.isolatedSkills && shiftDetails.isolatedSkills.length > 0 ? (
                                  shiftDetails.isolatedSkills.map((skill: any, index: number) => (
                                    <div key={index} className="p-2 bg-white rounded border text-sm">
                                      <div className="font-medium">{skill.skill_name || skill.skillName}</div>
                                      <div className="text-gray-600">{skill.performance}</div>
                                    </div>
                                  ))
                                ) : (
                                  <div className="text-sm text-gray-500">No skills documented</div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  
                    {!studentShifts?.filter((shift: any) => shift.status === 'closed').length && (
                      <div className="text-center py-8 text-gray-500">
                        <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <h3 className="text-lg font-medium mb-2">No Completed Shifts</h3>
                        <p>No completed shifts found for this student.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Empty State */}
              {!selectedCohort && (
                <div className="text-center py-12 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <h3 className="text-lg font-medium mb-2">Student Progress Tracking</h3>
                  <p>Select a cohort and then choose a student to view their completed shifts and documentation.</p>
                </div>
              )}


              {/* Student not selected state */}
              {selectedCohort && !selectedStudent && (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-8 w-8 mx-auto mb-3 opacity-50" />
                  <h4 className="text-base font-medium mb-1">Choose a Student</h4>
                  <p className="text-sm">Select a student from the dropdown above to view their progress.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Cohorts Management */}
        <TabsContent value="cohorts" className="mt-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <GraduationCap className="h-5 w-5" />
                    Cohort Management
                  </CardTitle>
                  <CardDescription>
                    Manage training cohorts, schedules, and group assignments
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => setIsFilterDialogOpen(true)}
                  >
                    <Filter className="h-4 w-4 mr-2" />
                    Filter Cohorts
                  </Button>
                  <Button 
                    size="sm"
                    onClick={() => setShowAddCohortDialog(true)}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Cohort
                  </Button>

                </div>
              </div>
            </CardHeader>
            
            <CardContent>
              {cohortsLoading ? (
                <div className="text-center py-12 text-muted-foreground">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <p>Loading cohorts...</p>
                </div>
              ) : cohorts && cohorts.length > 0 ? (
                <div className="space-y-4">
                  {/* Filter Summary */}
                  {(cohortFilters.status !== 'all' || cohortFilters.type !== 'all' || cohortFilters.instructor !== 'all') && (
                    <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="flex items-center gap-2 text-sm text-blue-700">
                        <Filter className="h-4 w-4" />
                        <span>Active Filters:</span>
                        {cohortFilters.status !== 'all' && (
                          <Badge variant="outline" className="text-xs">
                            Status: {cohortFilters.status.charAt(0).toUpperCase() + cohortFilters.status.slice(1)}
                          </Badge>
                        )}
                        {cohortFilters.type !== 'all' && (
                          <Badge variant="outline" className="text-xs">
                            Type: {cohortFilters.type.toUpperCase()}
                          </Badge>
                        )}
                        {cohortFilters.instructor !== 'all' && (
                          <Badge variant="outline" className="text-xs">
                            Instructor: {cohortFilters.instructor === 'unassigned' ? 'Unassigned' : getInstructorName(cohortFilters.instructor)}
                          </Badge>
                        )}
                      </div>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={resetFilters}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        Clear All
                      </Button>
                    </div>
                  )}
                  
                  <div className="grid gap-4">
                    {filteredCohorts.map((cohort) => (
                      <div
                        key={cohort.id}
                        className="border rounded-lg p-4 hover:shadow-md hover:border-blue-300 transition-all cursor-pointer"
                        onClick={() => handleManageCohort(cohort)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="p-2 bg-blue-100 rounded-lg">
                              <GraduationCap className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                              <h4 className="font-medium">{cohort.name}</h4>
                              <p className="text-sm text-muted-foreground">{cohort.type.toUpperCase()} Certification</p>
                              <p className="text-xs text-muted-foreground">
                                Lead: {getInstructorName(cohort.leadInstructor)}
                              </p>
                              {(cohort.startDate || cohort.endDate) && (
                                <div className="flex items-center gap-1 mt-1">
                                  <Calendar className="h-3 w-3 text-muted-foreground" />
                                  <p className="text-xs text-muted-foreground">
                                    {cohort.startDate && parseLocalDate(cohort.startDate)?.toLocaleDateString('en-US', {
                                      month: 'short',
                                      day: 'numeric',
                                      year: 'numeric'
                                    })}
                                    {cohort.startDate && cohort.endDate && ' - '}
                                    {cohort.endDate && parseLocalDate(cohort.endDate)?.toLocaleDateString('en-US', {
                                      month: 'short',
                                      day: 'numeric',
                                      year: 'numeric'
                                    })}
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            <Badge
                              variant={
                                getCohortStatus(cohort) === "active" ? "default" :
                                getCohortStatus(cohort) === "planning" ? "outline" :
                                getCohortStatus(cohort) === "completed" ? "secondary" :
                                "destructive"
                              }
                              className={
                                getCohortStatus(cohort) === "planning" ? "border-blue-500 text-blue-700" :
                                getCohortStatus(cohort) === "active" ? "" :
                                getCohortStatus(cohort) === "completed" ? "bg-green-100 text-green-800" :
                                ""
                              }
                            >
                              {getCohortStatus(cohort).charAt(0).toUpperCase() + getCohortStatus(cohort).slice(1)}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  

                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <GraduationCap className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <h3 className="text-lg font-medium mb-2">
                    {cohorts && cohorts.length > 0 ? 'No Cohorts Match Filters' : 'No Cohorts Yet'}
                  </h3>
                  <p>
                    {cohorts && cohorts.length > 0 
                      ? 'Try adjusting your filters or create a new cohort.'
                      : 'Create your first training cohort to get started.'
                    }
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Instructors Management */}
        <TabsContent value="instructors" className="mt-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <UserCheck className="h-5 w-5" />
                    Instructor Management
                  </CardTitle>
                  <CardDescription>
                    Manage instructor profiles, credentials, and scheduling availability
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <div className="relative">
                    <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Search instructors by name..."
                      value={instructorSearchQuery}
                      onChange={(e) => setInstructorSearchQuery(e.target.value)}
                      className="pl-10 w-64"
                    />
                  </div>
                  <Button size="sm" onClick={() => setIsAddInstructorDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Instructor
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {instructorsLoading ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                  <p className="text-muted-foreground">Loading instructors...</p>
                </div>
              ) : instructorsError ? (
                <div className="text-center py-12 text-destructive">
                  <AlertCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <h3 className="text-lg font-medium mb-2">Error Loading Instructors</h3>
                  <p className="text-sm">Failed to load instructor data. Please try again.</p>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-4"
                    onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/instructors"] })}
                  >
                    Retry
                  </Button>
                </div>
              ) : filteredInstructors && filteredInstructors.length > 0 ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                      Showing {filteredInstructors.length} instructor{filteredInstructors.length !== 1 ? 's' : ''}
                      {instructorSearchQuery && (
                        <span className="ml-2 text-primary">
                          for "{instructorSearchQuery}"
                        </span>
                      )}
                    </p>
                    {instructorSearchQuery && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setInstructorSearchQuery("")}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <X className="h-4 w-4 mr-1" />
                        Clear Search
                      </Button>
                    )}
                  </div>
                  <div className="grid gap-4">
                    {filteredInstructors.map((instructor) => (
                      <Card key={instructor.id} className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <Avatar className="h-10 w-10">
                              <AvatarFallback className="bg-primary text-primary-foreground">
                                {instructor.firstName?.charAt(0)}{instructor.lastName?.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <h4 className="font-medium">
                                {instructor.firstName} {instructor.lastName}
                              </h4>
                              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                <span>{instructor.email}</span>
                                <span>•</span>
                                <span>{instructor.phone}</span>
                                <span>•</span>
                              </div>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="outline" className="text-xs">
                                  {instructor.certificationLevel}
                                </Badge>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleEditInstructorClick(instructor)}
                            >
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </Button>
                          </div>
                        </div>
                        {instructor.notes && (
                          <div className="mt-3 pt-3 border-t">
                            <p className="text-sm text-muted-foreground">
                              <strong>Notes:</strong> {instructor.notes}
                            </p>
                          </div>
                        )}
                      </Card>
                    ))}
                  </div>
                </div>
              ) : instructorSearchQuery ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <h3 className="text-lg font-medium mb-2">No Instructors Found</h3>
                  <p className="text-sm mb-4">
                    No instructors found matching "{instructorSearchQuery}".
                  </p>
                  <div className="flex gap-2 justify-center">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setInstructorSearchQuery("")}
                    >
                      <X className="h-4 w-4 mr-2" />
                      Clear Search
                    </Button>
                    <Button size="sm" onClick={() => setIsAddInstructorDialogOpen(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add New Instructor
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <UserCheck className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <h3 className="text-lg font-medium mb-2">No Instructors Found</h3>
                  <p className="text-sm mb-4">Get started by adding your first instructor to the system.</p>
                  <Button size="sm" onClick={() => setIsAddInstructorDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Instructor
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Requirements Management */}
        <TabsContent value="requirements" className="mt-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5" />
                    Cohort Requirements Management
                  </CardTitle>
                  <CardDescription>
                    Configure certification requirements for different EMS training levels
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" disabled={!selectedCohort}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Requirement
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Cohort Selection */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Cohort</label>
                <Select value={selectedCohort} onValueChange={setSelectedCohort}>
                  <SelectTrigger className="w-full max-w-md">
                    <SelectValue placeholder={cohortsLoading ? "Loading cohorts..." : "Choose a cohort to manage requirements"} />
                  </SelectTrigger>
                  <SelectContent>
                    {cohorts?.map((cohort) => (
                      <SelectItem key={cohort.id} value={cohort.id}>
                        <div className="flex items-center justify-between w-full">
                          <span>{cohort.name}</span>
                          <Badge variant="outline" className="ml-2">
                            {cohort.type.toUpperCase()}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Requirements Content */}
              {selectedCohort ? (
                (() => {
                  const cohort = cohorts?.find(c => c.id === selectedCohort);
                  if (!cohort) return null;
                  const level = cohort.type?.toLowerCase() ?? '';
                  const reqPath =
                    level === 'paramedic' ? '/manage-paramedic-requirements' :
                    level === 'aemt' ? '/manage-aemt-requirements' :
                    level === 'emt' ? '/manage-emt-requirements' :
                    level === 'emr' ? '/manage-emr-requirements' :
                    level === 'aemt_paramedic' ? '/manage-paramedic-requirements' :
                    null;

                  return (
                    <div className="space-y-4">
                      {/* Global defaults link */}
                      <div className="border rounded-lg p-5 bg-amber-50 border-amber-200">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <h3 className="font-semibold text-amber-900">
                              State Defaults — {cohort.type.toUpperCase().replace('_', '/')}
                            </h3>
                            <p className="text-sm text-amber-800 mt-1">
                              These are the state-mandated GA OEMS minimums that apply to all{' '}
                              {cohort.type.toUpperCase().replace('_', '/')} cohorts unless a custom override is set.
                              Edit them here to update the defaults for every cohort of this type.
                            </p>
                          </div>
                          {reqPath && (
                            <Link href={reqPath}>
                              <Button size="sm" className="shrink-0 bg-amber-700 hover:bg-amber-800 text-white">
                                <Settings className="h-4 w-4 mr-2" />
                                Edit State Defaults
                              </Button>
                            </Link>
                          )}
                        </div>
                      </div>

                      {/* Cohort-specific overrides (cohort_requirements table) */}
                      <CohortRequirementsOverride
                        cohortId={cohort.id}
                        cohortName={cohort.name}
                        cohortLevel={cohort.type}
                        editPath={reqPath ? `${reqPath}?cohortId=${cohort.id}&cohortName=${encodeURIComponent(cohort.name)}` : null}
                      />
                    </div>
                  );
                })()
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <h3 className="text-lg font-medium mb-2">Select a Cohort</h3>
                  <p>Choose a cohort from the dropdown above to view and manage its requirements.</p>
                  <p className="text-sm mt-2">Requirements include Field/Clinical hours, Laboratory skills, and certification-specific criteria.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Manage Cohort Dialog */}
      <Dialog
        open={isManageCohortDialogOpen}
        onOpenChange={(open) => {
          setIsManageCohortDialogOpen(open);
          if (!open) { setManagingCohort(null); setInviteEmailInput(""); setInviteEmailList([]); }
        }}
      >
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-blue-600" />
              Manage Cohort: {managingCohort?.name}
            </DialogTitle>
          </DialogHeader>

          {managingCohort && (
            <Tabs value={manageCohortTab} onValueChange={setManageCohortTab}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="details" className="flex items-center gap-2">
                  <Edit3 className="h-4 w-4" />
                  Cohort Details
                </TabsTrigger>
                <TabsTrigger value="students" className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Students
                </TabsTrigger>
              </TabsList>

              {/* Details Tab */}
              <TabsContent value="details" className="mt-4">
                <Form {...editCohortForm}>
                  <form onSubmit={editCohortForm.handleSubmit(handleUpdateCohort)} className="space-y-4">
                    <FormField
                      control={editCohortForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Cohort Name</FormLabel>
                          <FormControl>
                            <Input placeholder="EMT Class 2025-A" {...field} value={field.value || ""} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={editCohortForm.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Certification Level</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select certification level" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="emr">EMR - Emergency Medical Responder</SelectItem>
                              <SelectItem value="emt">EMT - Emergency Medical Technician</SelectItem>
                              <SelectItem value="aemt">AEMT - Advanced Emergency Medical Technician</SelectItem>
                              <SelectItem value="aemt_paramedic">AEMT/Paramedic Combo</SelectItem>
                              <SelectItem value="paramedic">Paramedic</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={editCohortForm.control}
                        name="startDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Start Date</FormLabel>
                            <FormControl>
                              <Input type="date" value={field.value} onChange={(e) => field.onChange(e.target.value)} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={editCohortForm.control}
                        name="endDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>End Date</FormLabel>
                            <FormControl>
                              <Input type="date" value={field.value} onChange={(e) => field.onChange(e.target.value)} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={editCohortForm.control}
                      name="leadInstructor"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Lead Instructor</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select lead instructor" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {(() => {
                                const selectedType = editCohortForm.watch("type");
                                const filtered = instructors?.filter((i: any) =>
                                  i.certificationLevel?.toLowerCase() === selectedType?.toLowerCase()
                                );
                                if (!filtered || filtered.length === 0) {
                                  return <div className="p-2 text-sm text-gray-500">No {selectedType?.toUpperCase()} instructors found</div>;
                                }
                                return filtered.map((i: any) => (
                                  <SelectItem key={i.id} value={i.id}>{i.firstName} {i.lastName}</SelectItem>
                                ));
                              })()}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <CourseDetailsFields control={editCohortForm.control} />

                    <FormField
                      control={editCohortForm.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description (Optional)</FormLabel>
                          <FormControl>
                            <Textarea placeholder="Additional details about the cohort..." className="min-h-[60px]" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex justify-end space-x-2">
                      <Button type="button" variant="outline" onClick={() => setIsManageCohortDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" className="bg-blue-600 hover:bg-blue-700" disabled={updateCohortMutation.isPending}>
                        {updateCohortMutation.isPending ? "Saving..." : "Save Changes"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </TabsContent>

              {/* Students Tab */}
              <TabsContent value="students" className="mt-4 space-y-6">
                {/* Invite Students */}
                <div className="space-y-3">
                  <h3 className="text-base font-semibold flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    Invite Students
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Enter email addresses to send registration invitations. Students who register via the link will automatically be enrolled in this cohort.
                  </p>
                  <div className="flex gap-2">
                    <Input
                      type="email"
                      placeholder="student@email.com"
                      value={inviteEmailInput}
                      onChange={(e) => setInviteEmailInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          const email = inviteEmailInput.trim();
                          if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !inviteEmailList.includes(email)) {
                            setInviteEmailList((prev) => [...prev, email]);
                            setInviteEmailInput("");
                          }
                        }
                      }}
                      className="flex-1"
                    />
                    <Button
                      variant="outline"
                      onClick={() => {
                        const email = inviteEmailInput.trim();
                        if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !inviteEmailList.includes(email)) {
                          setInviteEmailList((prev) => [...prev, email]);
                          setInviteEmailInput("");
                        }
                      }}
                    >
                      Add
                    </Button>
                  </div>
                  {inviteEmailList.length > 0 && (
                    <div className="space-y-1">
                      {inviteEmailList.map((email) => (
                        <div key={email} className="flex items-center justify-between px-3 py-1.5 bg-blue-50 rounded text-sm">
                          <span>{email}</span>
                          <button
                            onClick={() => setInviteEmailList((prev) => prev.filter((e) => e !== email))}
                            className="text-gray-400 hover:text-red-500 ml-2"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                      <Button
                        size="sm"
                        className="mt-1"
                        disabled={sendInvitationsMutation.isPending}
                        onClick={() => sendInvitationsMutation.mutate({ cohortId: managingCohort.id, emails: inviteEmailList })}
                      >
                        {sendInvitationsMutation.isPending ? "Sending..." : `Send ${inviteEmailList.length} Invitation${inviteEmailList.length > 1 ? "s" : ""}`}
                      </Button>
                    </div>
                  )}
                </div>

                {/* Student Roster */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-base font-semibold flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Student Roster
                      {allStudents && Array.isArray(allStudents) && (
                        <Badge variant="secondary">{allStudents.length}</Badge>
                      )}
                    </h3>
                  </div>
                  <div className="border rounded-lg">
                    <div className="p-3 border-b bg-gray-50">
                      <div className="grid grid-cols-3 gap-4 text-sm font-medium text-gray-600">
                        <span>Name</span>
                        <span>Email</span>
                        <span>Status</span>
                      </div>
                    </div>
                    <div className="divide-y">
                      {studentsLoading ? (
                        <div className="p-4 text-center text-gray-500">
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary mx-auto mb-2" />
                          <p className="text-sm">Loading students...</p>
                        </div>
                      ) : allStudents && Array.isArray(allStudents) && allStudents.length > 0 ? (
                        allStudents.map((student: any) => (
                          <div
                            key={student.id}
                            className="p-3 grid grid-cols-3 gap-4 text-sm items-center cursor-pointer hover:bg-blue-50 transition-colors"
                            onClick={() => setLocation(`/admin/student/${student.id}`)}
                          >
                            <span className="font-medium text-blue-700 underline-offset-2 hover:underline">
                              {student.name || `${student.firstName || ''} ${student.lastName || ''}`.trim() || 'Unknown'}
                            </span>
                            <span className="text-gray-500">{student.email || '—'}</span>
                            <Badge variant="outline" className="w-fit">{student.status || 'Active'}</Badge>
                          </div>
                        ))
                      ) : (
                        <div className="p-6 text-center text-gray-500">
                          <Users className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                          <p className="text-sm">No students enrolled yet</p>
                          <p className="text-xs mt-1">Use the invite section above to bring students in</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>

      {/* Enroll Student Dialog */}
      <Dialog open={isEnrollStudentDialogOpen} onOpenChange={setIsEnrollStudentDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Enroll Student in Cohort
            </DialogTitle>
            <DialogDescription>
              Select a student to enroll in the {cohorts?.find(c => c.id === selectedCohort)?.name} cohort.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Select Student</label>
              <Select
                value={selectedStudentForEnrollment}
                onValueChange={setSelectedStudentForEnrollment}
              >
                <SelectTrigger>
                  <SelectValue placeholder={availableStudentsLoading ? "Loading students..." : "Choose a student to enroll"} />
                </SelectTrigger>
                <SelectContent>
                  {availableStudentsLoading ? (
                    <div className="p-2 text-sm text-gray-500">Loading students...</div>
                  ) : availableStudents && availableStudents.length > 0 ? (
                    (() => {
                      const students = availableStudents
                        .filter((user: any) => user.role === 'student')
                        .filter((student: any) => {
                          return !allStudents?.some((enrolledStudent: any) =>
                            enrolledStudent.id === student.id
                          );
                        });

                      if (students.length === 0) {
                        return (
                          <div className="p-2 text-sm text-gray-500">
                            {availableStudents.filter((u: any) => u.role === 'student').length === 0
                              ? "No students found in system"
                              : "All students already enrolled in this cohort"
                            }
                          </div>
                        );
                      }

                      return students.map((student: any) => (
                        <SelectItem key={student.id} value={student.id}>
                          {student.name || `${student.firstName || ''} ${student.lastName || ''}`.trim() || 'Unknown Student'}
                        </SelectItem>
                      ));
                    })()
                  ) : (
                    <div className="p-2 text-sm text-gray-500">
                      {availableStudentsLoading ? "Loading..." : "No users found"}
                    </div>
                  )}
                </SelectContent>
              </Select>
            </div>

            {selectedStudentForEnrollment && (
              <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-sm text-blue-800">
                  <strong>Ready to enroll:</strong> {
                    availableStudents?.find((s: any) => s.id === selectedStudentForEnrollment)?.name ||
                    `${availableStudents?.find((s: any) => s.id === selectedStudentForEnrollment)?.firstName || ''} ${availableStudents?.find((s: any) => s.id === selectedStudentForEnrollment)?.lastName || ''}`.trim() ||
                    'Selected Student'
                  }
                </p>
              </div>
            )}

            <div className="flex justify-end space-x-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsEnrollStudentDialogOpen(false);
                  setSelectedStudentForEnrollment("");
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleEnrollStudent}
                disabled={!selectedStudentForEnrollment || enrollStudentMutation.isPending}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {enrollStudentMutation.isPending ? "Enrolling..." : "Enroll Student"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Filter Cohorts Dialog */}
      <Dialog open={isFilterDialogOpen} onOpenChange={setIsFilterDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filter Cohorts
            </DialogTitle>
            <DialogDescription>
              Filter cohorts by status, type, and lead instructor
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Status Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select 
                value={cohortFilters.status} 
                onValueChange={(value) => setCohortFilters(prev => ({ ...prev, status: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="planning">Planning</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Type Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Certification Type</label>
              <Select 
                value={cohortFilters.type} 
                onValueChange={(value) => setCohortFilters(prev => ({ ...prev, type: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="emr">EMR</SelectItem>
                  <SelectItem value="emt">EMT</SelectItem>
                  <SelectItem value="aemt">AEMT</SelectItem>
                  <SelectItem value="aemt_paramedic">AEMT/Paramedic Combo</SelectItem>
                  <SelectItem value="paramedic">Paramedic</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Instructor Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Lead Instructor</label>
              <Select 
                value={cohortFilters.instructor} 
                onValueChange={(value) => setCohortFilters(prev => ({ ...prev, instructor: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Instructors</SelectItem>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {instructors?.map((instructor: any) => (
                    <SelectItem key={instructor.id} value={instructor.id}>
                      {instructor.firstName && instructor.lastName 
                        ? `${instructor.firstName} ${instructor.lastName}`
                        : instructor.name || 'Unknown Instructor'
                      }
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex justify-between pt-4">
            <Button variant="outline" onClick={resetFilters}>
              Reset Filters
            </Button>
            <Button onClick={() => setIsFilterDialogOpen(false)}>
              Apply Filters
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Instructor Dialog */}
      <Dialog open={isAddInstructorDialogOpen} onOpenChange={setIsAddInstructorDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5" />
              Add New Instructor
            </DialogTitle>
            <DialogDescription>
              Add a new instructor to the system. Fill in the required information below.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...instructorForm}>
            <form onSubmit={instructorForm.handleSubmit(handleCreateInstructor)} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                {/* First Name */}
                <FormField
                  control={instructorForm.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter first name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Last Name */}
                <FormField
                  control={instructorForm.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter last name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Email */}
                <FormField
                  control={instructorForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email *</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="Enter email address" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Phone */}
                <FormField
                  control={instructorForm.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone *</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter phone number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 gap-4">
                {/* Certification Level */}
                <FormField
                  control={instructorForm.control}
                  name="certificationLevel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Certification Level *</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select certification level" />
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
              </div>

              {/* Notes */}
              <FormField
                control={instructorForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Enter any additional notes about this instructor" 
                        className="resize-none" 
                        rows={3}
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Login Access Section */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <FormField
                    control={instructorForm.control}
                    name="hasLoginAccess"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                        <FormControl>
                          <input
                            type="checkbox"
                            checked={field.value}
                            onChange={field.onChange}
                            className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                          />
                        </FormControl>
                        <FormLabel className="text-sm font-normal">
                          Grant login access to this instructor
                        </FormLabel>
                      </FormItem>
                    )}
                  />
                </div>

                {instructorForm.watch("hasLoginAccess") && (
                  <div className="grid grid-cols-2 gap-4">
                    {/* Username */}
                    <FormField
                      control={instructorForm.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Username</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter username" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Password */}
                    <FormField
                      control={instructorForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Password</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="Enter password" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsAddInstructorDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createInstructorMutation.isPending}
                >
                  {createInstructorMutation.isPending ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4 mr-2" />
                      Create Instructor
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Instructor Dialog */}
      <Dialog open={isEditInstructorDialogOpen} onOpenChange={setIsEditInstructorDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5" />
              Edit Instructor
            </DialogTitle>
            <DialogDescription>
              Update instructor information. Changes will be saved immediately.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...editInstructorForm}>
            <form onSubmit={editInstructorForm.handleSubmit(handleEditInstructor)} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                {/* First Name */}
                <FormField
                  control={editInstructorForm.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter first name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Last Name */}
                <FormField
                  control={editInstructorForm.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter last name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Email */}
                <FormField
                  control={editInstructorForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email *</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="Enter email address" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Phone */}
                <FormField
                  control={editInstructorForm.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone *</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter phone number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 gap-4">
                {/* Certification Level */}
                <FormField
                  control={editInstructorForm.control}
                  name="certificationLevel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Certification Level *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select certification level" />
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
              </div>

              {/* Notes */}
              <FormField
                control={editInstructorForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Enter any additional notes about this instructor" 
                        className="resize-none" 
                        rows={3}
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />



              <div className="flex justify-end space-x-2 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setIsEditInstructorDialogOpen(false);
                    setEditingInstructor(null);
                    editInstructorForm.reset();
                  }}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={updateInstructorMutation.isPending}
                >
                  {updateInstructorMutation.isPending ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Updating...
                    </>
                  ) : (
                    <>
                      <Edit className="h-4 w-4 mr-2" />
                      Update Instructor
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Enhanced Add Cohort Dialog */}
      <Dialog open={showAddCohortDialog} onOpenChange={setShowAddCohortDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Training Cohort</DialogTitle>
            <DialogDescription>
              Set up a new EMS training cohort and send email invitations to students.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...cohortForm}>
            <form onSubmit={cohortForm.handleSubmit(handleCreateCohort)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={cohortForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cohort Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Fall 2024 EMT Cohort" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={cohortForm.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Certification Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select certification level" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="emr">Emergency Medical Responder (EMR)</SelectItem>
                          <SelectItem value="emt">Emergency Medical Technician (EMT)</SelectItem>
                          <SelectItem value="aemt">Advanced EMT (AEMT)</SelectItem>
                          <SelectItem value="paramedic">Paramedic</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={cohortForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Brief description of the cohort..."
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={cohortForm.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={cohortForm.control}
                  name="endDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={cohortForm.control}
                name="leadInstructor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Lead Instructor</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select lead instructor" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {(() => {
                          const selectedType = cohortForm.watch("type");
                          const filteredInstructors = instructors?.filter((instructor: any) => {
                            const instructorLevel = instructor.certificationLevel?.toLowerCase();
                            const formType = selectedType?.toLowerCase();
                            return instructorLevel === formType;
                          });
                          
                          if (!filteredInstructors || filteredInstructors.length === 0) {
                            return (
                              <div className="p-2 text-sm text-gray-500">
                                No {selectedType?.toUpperCase()} instructors found
                              </div>
                            );
                          }
                          
                          return filteredInstructors.map((instructor: any) => (
                            <SelectItem key={instructor.id} value={instructor.id}>
                              {instructor.firstName} {instructor.lastName}
                            </SelectItem>
                          ));
                        })()}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <CourseDetailsFields control={cohortForm.control} />

              {/* Email Invitations Section */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Student Email Invitations</h3>
                  <p className="text-sm text-gray-600 mb-4">
                    Add student email addresses to send enrollment invitations. Students will receive login credentials and access instructions.
                  </p>
                </div>

                <div className="flex space-x-2">
                  <Input
                    type="email"
                    placeholder="Enter student email address"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addEmail();
                      }
                    }}
                    className="flex-1"
                  />
                  <Button type="button" onClick={addEmail} variant="outline">
                    <Plus className="h-4 w-4 mr-2" />
                    Add
                  </Button>
                </div>

                {/* Email List */}
                {emailList.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-sm font-medium text-gray-700">
                      Added Emails ({emailList.length}):
                    </div>
                    <div className="max-h-32 overflow-y-auto space-y-1">
                      {emailList.map((email, index) => (
                        <div key={index} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded border">
                          <span className="text-sm">{email}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeEmail(email)}
                            className="h-6 w-6 p-0 hover:bg-red-100"
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowAddCohortDialog(false);
                    cohortForm.reset();
                    setEmailList([]);
                  }}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={createCohortMutation.isPending}
                >
                  {createCohortMutation.isPending ? "Creating..." : 
                    (emailList.length > 0 ? "Create Cohort & Send Invitations" : "Create Cohort")
                  }
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}