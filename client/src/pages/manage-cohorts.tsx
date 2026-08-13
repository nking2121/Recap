import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { 
  Users, 
  Filter, 
  Eye, 
  CheckCircle, 
  Clock, 
  AlertTriangle,
  Calendar,
  Mail,
  GraduationCap,
  Activity,
  TrendingUp,
  User,
  FileText,
  Download,
  RotateCcw,
  MapPin,
  ArrowLeft,
  Award,
  XCircle,
  Plus,
  X,
  Send
} from "lucide-react";

// Form schema for creating a cohort with email invitations
const addCohortSchema = z.object({
  name: z.string().min(1, "Cohort name is required"),
  type: z.enum(["emr", "emt", "aemt", "paramedic", "aemt_paramedic"], {
    required_error: "Please select a certification type"
  }),
  description: z.string().optional(),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  maxStudents: z.number().min(1).max(100).default(25),
  emails: z.array(z.string().email("Invalid email format")).min(1, "At least one email is required")
});

type AddCohortForm = z.infer<typeof addCohortSchema>;

export default function ManageCohorts() {
  const [statusFilter, setStatusFilter] = useState("active");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedCohort, setSelectedCohort] = useState<any>(null);
  const [showStudentDetails, setShowStudentDetails] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [showShiftDetails, setShowShiftDetails] = useState(false);
  const [selectedShift, setSelectedShift] = useState<any>(null);
  const [showPCRDetails, setShowPCRDetails] = useState(false);
  const [selectedPCR, setSelectedPCR] = useState<any>(null);
  const [showAddCohortDialog, setShowAddCohortDialog] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  const [emailList, setEmailList] = useState<string[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<AddCohortForm>({
    resolver: zodResolver(addCohortSchema),
    defaultValues: {
      name: "",
      type: "emr",
      description: "",
      startDate: "",
      endDate: "",
      maxStudents: 25,
      emails: []
    }
  });

  // Mutation for creating a cohort with email invitations
  const createCohortMutation = useMutation({
    mutationFn: async (data: AddCohortForm) => {
      const response = await fetch('/api/cohorts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) {
        throw new Error('Failed to create cohort');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/cohorts'] });
      toast({
        title: "Cohort Created Successfully",
        description: "Student invitations have been sent via email.",
      });
      setShowAddCohortDialog(false);
      form.reset();
      setEmailList([]);
    },
    onError: (error: any) => {
      toast({
        title: "Error Creating Cohort",
        description: error.message || "Failed to create cohort. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Email management functions
  const addEmail = () => {
    const email = emailInput.trim();
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      if (!emailList.includes(email)) {
        const newEmailList = [...emailList, email];
        setEmailList(newEmailList);
        form.setValue('emails', newEmailList);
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
    form.setValue('emails', newEmailList);
  };

  const handleAddCohort = () => {
    setShowAddCohortDialog(true);
  };

  const onSubmitCohort = async (data: AddCohortForm) => {
    createCohortMutation.mutate(data);
  };

  // Fetch shift PCRs
  const { data: shiftPCRs = [] } = useQuery({
    queryKey: ["/api/pcrs", selectedShift?.id],
    queryFn: async () => {
      const response = await fetch(`/api/pcrs/${selectedShift?.id}`);
      if (!response.ok) throw new Error('Failed to fetch shift PCRs');
      return response.json();
    },
    enabled: !!selectedShift?.id,
  });

  // Fetch shift skills
  const { data: shiftSkills = [] } = useQuery({
    queryKey: ["/api/skills", selectedShift?.id],
    queryFn: async () => {
      const response = await fetch(`/api/skills/${selectedShift?.id}`);
      if (!response.ok) throw new Error('Failed to fetch shift skills');
      return response.json();
    },
    enabled: !!selectedShift?.id,
  });
  
  const [, setLocation] = useLocation();

  // Mutation to reopen a closed shift
  const reopenShiftMutation = useMutation({
    mutationFn: async ({ shiftId, reason }: { shiftId: string; reason: string }) => {
      const response = await fetch(`/api/shifts/${shiftId}/reopen`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason })
      });
      if (!response.ok) throw new Error('Failed to reopen shift');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Shift Reopened",
        description: "The shift documentation has been reopened for the student.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/cohorts'] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to reopen shift. Please try again.",
        variant: "destructive"
      });
    }
  });

  const handleReopenShift = (shift: any) => {
    const reason = `Admin reopened shift on ${new Date().toLocaleDateString()} - Allow student to complete documentation`;
    reopenShiftMutation.mutate({ 
      shiftId: shift.id, 
      reason 
    });
  };

  // Fetch cohorts
  const { data: cohorts = [], isLoading: isLoadingCohorts } = useQuery({
    queryKey: ['/api/cohorts'],
    queryFn: async () => {
      const response = await fetch('/api/cohorts');
      if (!response.ok) throw new Error('Failed to fetch cohorts');
      return response.json();
    }
  });

  // Mock progress data for display (in production, this would come from a progress tracking API)
  const getMockProgressData = (studentId: string) => ({
    overallCompletion: Math.floor(Math.random() * 30) + 70, // 70-100%
    hoursCompleted: Math.floor(Math.random() * 40) + 80, // 80-120 hours
    hoursRequired: 120,
    skillsCompleted: Math.floor(Math.random() * 20) + 40, // 40-60 skills
    skillsRequired: 60,
    lastActivity: new Date(Date.now() - Math.floor(Math.random() * 7) * 24 * 60 * 60 * 1000), // within last week
    shifts: [
      { 
        id: `shift-${studentId}-1`, 
        date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), 
        hours: 8, 
        supervisor: "Dr. Smith", 
        location: "Metro General Hospital",
        status: "completed",
        documentationStatus: "closed", // closed due to timer
        closedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000)
      },
      { 
        id: `shift-${studentId}-2`, 
        date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), 
        hours: 6, 
        supervisor: "Dr. Jones", 
        location: "City Fire Station 12",
        status: "completed",
        documentationStatus: "open"
      },
      { 
        id: `shift-${studentId}-3`, 
        date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), 
        hours: 8, 
        supervisor: "Dr. Brown", 
        location: "Regional Medical Center",
        status: "pending",
        documentationStatus: "open"
      }
    ]
  });

  // Filter cohorts based on status and type
  const filteredCohorts = (cohorts || []).filter((cohort: any) => {
    const matchesStatus = statusFilter === "all" || 
                         (statusFilter === "active" && cohort.status === "active") ||
                         (statusFilter === "graduated" && cohort.status === "completed");
    const matchesType = typeFilter === "all" || cohort.type === typeFilter;
    return matchesStatus && matchesType;
  });

  // Fetch students for selected cohort
  const { data: cohortStudents = [], isLoading: isLoadingStudents } = useQuery({
    queryKey: ['/api/cohorts', selectedCohort?.id, 'students'],
    queryFn: async () => {
      if (!selectedCohort?.id) return [];
      const response = await fetch(`/api/cohorts/${selectedCohort.id}/students`);
      if (!response.ok) throw new Error('Failed to fetch cohort students');
      return response.json();
    },
    enabled: !!selectedCohort?.id
  });

  // Get students for selected cohort
  const getCohortStudents = (cohortId: string) => {
    if (cohortId === selectedCohort?.id) {
      return cohortStudents;
    }
    return [];
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-green-100 text-green-800";
      case "completed": return "bg-blue-100 text-blue-800";
      case "pending": return "bg-yellow-100 text-yellow-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getCertificationDisplay = (type: string) => {
    switch (type) {
      case "emr": return "Emergency Medical Responder";
      case "emt": return "Emergency Medical Technician";
      case "aemt": return "Advanced EMT";
      case "paramedic": return "Paramedic";
      default: return type;
    }
  };

  const viewStudentDetails = (student: any) => {
    // Show student details modal within admin context
    const studentWithProgress = {
      ...student,
      progress: getMockProgressData(student.id),
      shifts: getMockProgressData(student.id).shifts
    };
    setSelectedStudent(studentWithProgress);
    setShowStudentDetails(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manage Cohorts</h1>
          <p className="text-gray-600">Track active cohorts and monitor student progress</p>
        </div>
        <div className="flex items-center space-x-3">
          <Button onClick={handleAddCohort}>
            <Plus className="w-4 h-4 mr-2" />
            Add Cohort
          </Button>
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center space-x-4">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <Filter className="w-4 h-4 mr-2" />
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Active Cohorts</SelectItem>
            <SelectItem value="graduated">Graduated Cohorts</SelectItem>
            <SelectItem value="all">All Cohorts</SelectItem>
          </SelectContent>
        </Select>
        
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-48">
            <GraduationCap className="w-4 h-4 mr-2" />
            <SelectValue placeholder="Select type" />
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

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cohorts List */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Users className="w-5 h-5 mr-2" />
                Active Cohorts ({filteredCohorts.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {isLoadingCohorts ? (
                <div className="text-center py-8 text-gray-500">Loading cohorts...</div>
              ) : filteredCohorts.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>No cohorts found</p>
                </div>
              ) : (
                filteredCohorts.map((cohort: any) => {
                  const students = getCohortStudents(cohort.id);
                  const isSelected = selectedCohort?.id === cohort.id;
                  
                  return (
                    <div
                      key={cohort.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                        isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'
                      }`}
                      onClick={() => setSelectedCohort(cohort)}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold text-sm">{cohort.name || 'Untitled Cohort'}</h3>
                        <Badge className={`text-xs ${getStatusColor(cohort.status || 'pending')}`}>
                          {cohort.status || 'pending'}
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-600 mb-2">
                        {getCertificationDisplay(cohort.type || 'emr')}
                      </p>
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>{students.length} students</span>
                        <span>{cohort.startDate ? new Date(cohort.startDate).toLocaleDateString() : 'No start date'}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>

        {/* Cohort Details */}
        <div className="lg:col-span-2">
          {selectedCohort ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center">
                    <GraduationCap className="w-5 h-5 mr-2" />
                    {selectedCohort.name || 'Untitled Cohort'}
                  </div>
                  <Badge className={getStatusColor(selectedCohort.status || 'pending')}>
                    {selectedCohort.status || 'pending'}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="students" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="students">Students</TabsTrigger>
                    <TabsTrigger value="progress">Progress Overview</TabsTrigger>
                    <TabsTrigger value="details">Cohort Details</TabsTrigger>
                  </TabsList>

                  <TabsContent value="students" className="space-y-4">
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Student</TableHead>
                            <TableHead>Progress</TableHead>
                            <TableHead>Last Activity</TableHead>
                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {isLoadingStudents ? (
                            <TableRow>
                              <TableCell colSpan={4} className="text-center py-8 text-gray-500">
                                Loading students...
                              </TableCell>
                            </TableRow>
                          ) : getCohortStudents(selectedCohort.id).length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={4} className="text-center py-8 text-gray-500">
                                No students enrolled yet
                              </TableCell>
                            </TableRow>
                          ) : (
                            getCohortStudents(selectedCohort.id).map((student: any) => {
                              const progress = getMockProgressData(student.id);
                              return (
                                <TableRow key={student.id}>
                                  <TableCell>
                                    <div>
                                      <div className="font-medium">{student.name || student.username}</div>
                                      <div className="text-sm text-gray-500">Student ID: {student.username}</div>
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <div className="space-y-1">
                                      <div className="flex items-center justify-between">
                                        <span className="text-sm">Overall</span>
                                        <span className="text-sm font-medium">{progress.overallCompletion}%</span>
                                      </div>
                                      <Progress value={progress.overallCompletion} className="h-2" />
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <div className="text-sm text-gray-600">
                                      {progress.lastActivity.toLocaleDateString()}
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <Button variant="outline" size="sm" onClick={() => viewStudentDetails(student)}>
                                      <Eye className="w-4 h-4 mr-1" />
                                      View
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              );
                            })
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </TabsContent>

                  <TabsContent value="progress" className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Card>
                        <CardContent className="pt-6">
                          <div className="flex items-center space-x-2">
                            <Users className="w-8 h-8 text-blue-600" />
                            <div>
                              <p className="text-2xl font-bold">{getCohortStudents(selectedCohort.id).length}</p>
                              <p className="text-sm text-gray-600">Total Students</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-6">
                          <div className="flex items-center space-x-2">
                            <Activity className="w-8 h-8 text-green-600" />
                            <div>
                              <p className="text-2xl font-bold">
                                {getCohortStudents(selectedCohort.id).length > 0 
                                  ? Math.round(getCohortStudents(selectedCohort.id).reduce((sum: number, s: any) => sum + getMockProgressData(s.id).overallCompletion, 0) / getCohortStudents(selectedCohort.id).length)
                                  : 0}%
                              </p>
                              <p className="text-sm text-gray-600">Avg Progress</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-6">
                          <div className="flex items-center space-x-2">
                            <TrendingUp className="w-8 h-8 text-purple-600" />
                            <div>
                              <p className="text-2xl font-bold">
                                {getCohortStudents(selectedCohort.id).filter((s: any) => getMockProgressData(s.id).overallCompletion >= 80).length}
                              </p>
                              <p className="text-sm text-gray-600">Near Completion</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>

                  <TabsContent value="details" className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium text-gray-700">Certification Type</label>
                        <p className="text-sm text-gray-900">{getCertificationDisplay(selectedCohort.type || 'emr')}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-700">Start Date</label>
                        <p className="text-sm text-gray-900">
                          {selectedCohort.startDate ? new Date(selectedCohort.startDate).toLocaleDateString() : 'Not set'}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-700">End Date</label>
                        <p className="text-sm text-gray-900">
                          {selectedCohort.endDate ? new Date(selectedCohort.endDate).toLocaleDateString() : 'Not set'}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-700">Max Students</label>
                        <p className="text-sm text-gray-900">{selectedCohort.maxStudents || 'Not set'}</p>
                      </div>
                    </div>
                    {selectedCohort.description && (
                      <div>
                        <label className="text-sm font-medium text-gray-700">Description</label>
                        <p className="text-sm text-gray-900 mt-1">{selectedCohort.description}</p>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16">
                <Users className="w-16 h-16 text-gray-300 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Cohort</h3>
                <p className="text-gray-600 text-center">
                  Choose a cohort from the list to view student progress and details
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Student Details Modal */}
      <Dialog open={showStudentDetails} onOpenChange={setShowStudentDetails}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <User className="w-5 h-5 mr-2" />
              {selectedStudent?.name} - Progress Details
            </DialogTitle>
            <DialogDescription>
              Detailed view of student progress, shifts, and performance metrics
            </DialogDescription>
          </DialogHeader>
          
          {selectedStudent && (
            <div className="space-y-6">
              {/* Progress Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Overall Progress</span>
                        <span className="text-sm font-bold">{selectedStudent.progress?.overallCompletion || 0}%</span>
                      </div>
                      <Progress value={selectedStudent.progress?.overallCompletion || 0} />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Hours Completed</span>
                        <span className="text-sm font-bold">
                          {selectedStudent.progress?.hoursCompleted || 0}/{selectedStudent.progress?.hoursRequired || 1}
                        </span>
                      </div>
                      <Progress value={((selectedStudent.progress?.hoursCompleted || 0) / (selectedStudent.progress?.hoursRequired || 1)) * 100} />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Skills Completed</span>
                        <span className="text-sm font-bold">
                          {selectedStudent.progress?.skillsCompleted || 0}/{selectedStudent.progress?.skillsRequired || 1}
                        </span>
                      </div>
                      <Progress value={((selectedStudent.progress?.skillsCompleted || 0) / (selectedStudent.progress?.skillsRequired || 1)) * 100} />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Shift History */}
              <div>
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <Calendar className="w-5 h-5 mr-2" />
                  Recent Shifts
                </h3>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Hours</TableHead>
                        <TableHead>Supervisor</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Documentation</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(selectedStudent.shifts || []).map((shift: any) => (
                        <TableRow key={shift.id}>
                          <TableCell>{shift.date.toLocaleDateString()}</TableCell>
                          <TableCell className="text-sm">{shift.location}</TableCell>
                          <TableCell>{shift.hours}h</TableCell>
                          <TableCell>{shift.supervisor}</TableCell>
                          <TableCell>
                            <Badge className={getStatusColor(shift.status)}>
                              {shift.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Badge 
                                variant={shift.documentationStatus === "closed" ? "destructive" : "default"}
                                className="text-xs"
                              >
                                {shift.documentationStatus === "closed" ? (
                                  <>
                                    <Clock className="w-3 h-3 mr-1" />
                                    Closed
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle className="w-3 h-3 mr-1" />
                                    Open
                                  </>
                                )}
                              </Badge>
                              {shift.closedAt && (
                                <span className="text-xs text-gray-500">
                                  {shift.closedAt.toLocaleDateString()}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedShift(shift);
                                  setShowShiftDetails(true);
                                }}
                                disabled={shift.status !== "completed"}
                              >
                                <Eye className="w-4 h-4 mr-1" />
                                View
                              </Button>
                              {shift.documentationStatus === "closed" && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleReopenShift(shift)}
                                  disabled={reopenShiftMutation.isPending}
                                  title="Reopen shift documentation for student"
                                >
                                  <RotateCcw className="w-4 h-4 mr-1" />
                                  Reopen
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {(!selectedStudent.shifts || selectedStudent.shifts.length === 0) && (
                    <div className="text-center py-8 text-gray-500">
                      <Calendar className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                      <p>No shifts recorded for this student</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Shift Details Modal */}
      <Dialog open={showShiftDetails} onOpenChange={setShowShiftDetails}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Calendar className="w-5 h-5 mr-2" />
              Shift Details - {selectedShift?.date?.toLocaleDateString()}
            </DialogTitle>
            <DialogDescription>
              Complete information about this clinical shift
            </DialogDescription>
          </DialogHeader>
          
          {selectedShift && (
            <div className="space-y-6">
              {/* Shift Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Shift Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Date:</span>
                      <span className="font-medium">{selectedShift.date.toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Duration:</span>
                      <span className="font-medium">{selectedShift.hours} hours</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Status:</span>
                      <Badge className={getStatusColor(selectedShift.status)}>
                        {selectedShift.status}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Supervisor Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Name:</span>
                      <span className="font-medium">{selectedShift.supervisor}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Title:</span>
                      <span className="font-medium">Clinical Supervisor</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Contact:</span>
                      <span className="font-medium">{selectedShift.supervisor.toLowerCase().replace(' ', '.')}@hospital.com</span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Patient Care Reports */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center">
                      <FileText className="w-5 h-5 mr-2" />
                      Patient Care Reports ({shiftPCRs.length})
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {shiftPCRs.length > 0 ? (
                    <div className="space-y-4">
                      {shiftPCRs.map((pcr: any, index: number) => (
                        <div key={pcr.id} className="border rounded-lg p-4 hover:bg-gray-50 cursor-pointer transition-colors">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <div className="flex items-center mb-2">
                                <h4 className="font-semibold text-lg">PCR #{index + 1}</h4>
                                <Badge variant="outline" className="ml-2 bg-green-50">
                                  {pcr.status}
                                </Badge>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                <div>
                                  <span className="font-medium text-gray-600">Chief Complaint:</span>
                                  <div className="mt-1">{pcr.chiefComplaint}</div>
                                </div>
                                <div>
                                  <span className="font-medium text-gray-600">Disposition:</span>
                                  <div className="mt-1">{pcr.disposition}</div>
                                </div>
                                <div>
                                  <span className="font-medium text-gray-600">Patient Age:</span>
                                  <div className="mt-1">
                                    {pcr.chiefComplaint === "Chest Pain" ? "45 years old" :
                                     pcr.chiefComplaint === "Motor Vehicle Accident" ? "28 years old" :
                                     pcr.chiefComplaint === "Difficulty Breathing" ? "67 years old" :
                                     pcr.chiefComplaint === "Cardiac Arrest" ? "72 years old" : "Adult"}
                                  </div>
                                </div>
                                <div>
                                  <span className="font-medium text-gray-600">Response Time:</span>
                                  <div className="mt-1">
                                    {pcr.chiefComplaint === "Chest Pain" ? "8 minutes" :
                                     pcr.chiefComplaint === "Motor Vehicle Accident" ? "12 minutes" :
                                     pcr.chiefComplaint === "Difficulty Breathing" ? "6 minutes" :
                                     pcr.chiefComplaint === "Cardiac Arrest" ? "4 minutes" : "8 minutes"}
                                  </div>
                                </div>
                              </div>
                              <div className="mt-3 text-sm">
                                <span className="font-medium text-gray-600">Assessment Summary:</span>
                                <div className="mt-1 text-gray-700">
                                  {pcr.chiefComplaint === "Chest Pain" && "Patient presented with acute chest pain, vital signs stable. ECG showed normal sinus rhythm. Administered oxygen and prepared for transport."}
                                  {pcr.chiefComplaint === "Motor Vehicle Accident" && "Multi-vehicle collision, patient complaint of back pain. C-spine immobilization applied. Vitals stable throughout transport."}
                                  {pcr.chiefComplaint === "Difficulty Breathing" && "Patient experiencing shortness of breath, history of COPD. O2 saturation 88% on room air, improved to 95% with supplemental oxygen."}
                                  {pcr.chiefComplaint === "Cardiac Arrest" && "Patient found in cardiac arrest. CPR initiated immediately. ROSC achieved after 12 minutes. Patient remained unconscious during transport."}
                                </div>
                              </div>
                            </div>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="ml-4"
                              onClick={() => {
                                setSelectedPCR(pcr);
                                setShowPCRDetails(true);
                              }}
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              View Full PCR
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <FileText className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                      <p>No PCRs recorded for this shift</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Skills Performed */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Award className="w-5 h-5 mr-2" />
                    Skills Performed ({shiftSkills.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {shiftSkills.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {shiftSkills.map((skill: any) => (
                        <div key={skill.id} className="border rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-semibold">{skill.skillName}</h4>
                            {skill.successful ? (
                              <CheckCircle className="w-5 h-5 text-green-500" />
                            ) : (
                              <XCircle className="w-5 h-5 text-red-500" />
                            )}
                          </div>
                          <div className="text-sm space-y-1">
                            <div>
                              <span className="text-gray-600">Difficulty:</span> 
                              <Badge variant="outline" className="ml-2">
                                {skill.difficultyLevel}
                              </Badge>
                            </div>
                            <div>
                              <span className="text-gray-600">Status:</span> 
                              <span className={`ml-2 font-medium ${skill.successful ? 'text-green-600' : 'text-red-600'}`}>
                                {skill.successful ? 'Successful' : 'Needs Improvement'}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-600">Notes:</span>
                              <div className="mt-1 text-gray-700">{skill.notes}</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <Award className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                      <p>No skills recorded for this shift</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Performance Overview */}
              {(shiftPCRs.length > 0 || shiftSkills.length > 0) && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Performance Overview</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-6">
                      {shiftPCRs.length > 0 && (
                        <div className="text-center">
                          <div className="text-sm text-gray-600 mb-1">Documentation</div>
                          <div className="text-lg font-semibold text-blue-600">Complete</div>
                        </div>
                      )}
                      {shiftSkills.length > 0 && (
                        <div className="text-center">
                          <div className="text-sm text-gray-600 mb-1">Skills</div>
                          <div className="text-lg font-semibold text-green-600">
                            {shiftSkills.filter((s: any) => s.successful).length}/{shiftSkills.length} Successful
                          </div>
                        </div>
                      )}
                      <div className="text-center">
                        <div className="text-sm text-gray-600 mb-1">Shift Status</div>
                        <Badge className="bg-green-100 text-green-800 border-green-300">
                          {selectedShift?.status || "Completed"}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* PCR Details Modal */}
      <Dialog open={showPCRDetails} onOpenChange={setShowPCRDetails}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <FileText className="w-5 h-5 mr-2" />
              Patient Care Report - {selectedPCR?.chiefComplaint}
            </DialogTitle>
            <DialogDescription>
              Complete documentation for this patient encounter
            </DialogDescription>
          </DialogHeader>
          
          {selectedPCR && (
            <div className="space-y-6">
              {/* Patient Information & Times */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Patient Demographics</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <span className="font-medium text-gray-600">Age:</span>
                      <div className="mt-1">{selectedPCR.patientAge} years old</div>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Gender:</span>
                      <div className="mt-1">{selectedPCR.patientGender}</div>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Chief Complaint:</span>
                      <div className="mt-1">
                        {Array.isArray(selectedPCR.chiefComplaint) 
                          ? selectedPCR.chiefComplaint.join(", ")
                          : selectedPCR.chiefComplaint
                        }
                      </div>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Pathology Assessment:</span>
                      <div className="mt-1">
                        {Array.isArray(selectedPCR.pathologyAssessment) 
                          ? selectedPCR.pathologyAssessment.join(", ")
                          : selectedPCR.pathologyAssessment
                        }
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Response Times</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <span className="font-medium text-gray-600">Dispatch:</span>
                      <div className="mt-1">{selectedPCR.dispatchTime || "N/A"}</div>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">En Route:</span>
                      <div className="mt-1">{selectedPCR.enRouteTime || "N/A"}</div>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">On Scene:</span>
                      <div className="mt-1">{selectedPCR.onSceneTime || "N/A"}</div>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Patient Contact:</span>
                      <div className="mt-1">{selectedPCR.patientContactTime || "N/A"}</div>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Depart Scene:</span>
                      <div className="mt-1">{selectedPCR.departSceneTime || "N/A"}</div>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Hospital Arrival:</span>
                      <div className="mt-1">{selectedPCR.hospitalArrivalTime || "N/A"}</div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Vital Signs */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Vital Signs</CardTitle>
                </CardHeader>
                <CardContent>
                  {selectedPCR.vitalSignsInstances && selectedPCR.vitalSignsInstances.length > 0 ? (
                    <div className="space-y-4">
                      {selectedPCR.vitalSignsInstances.map((vitals: any, index: number) => (
                        <div key={vitals.id || index} className="border rounded-lg p-4 bg-gray-50">
                          <div className="font-medium text-gray-700 mb-3">
                            Time: {vitals.time}
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <span className="text-gray-600">HR:</span>
                              <div>{vitals.hr ? `${vitals.hr} bpm` : "N/A"}</div>
                            </div>
                            <div>
                              <span className="text-gray-600">BP:</span>
                              <div>{vitals.bp_systolic && vitals.bp_diastolic ? `${vitals.bp_systolic}/${vitals.bp_diastolic}` : "N/A"}</div>
                            </div>
                            <div>
                              <span className="text-gray-600">RR:</span>
                              <div>{vitals.rr ? `${vitals.rr} breaths/min` : "N/A"}</div>
                            </div>
                            <div>
                              <span className="text-gray-600">SpO2:</span>
                              <div>{vitals.spo2 ? `${vitals.spo2}%` : "N/A"}</div>
                            </div>
                            <div>
                              <span className="text-gray-600">Temp:</span>
                              <div>{vitals.temp ? `${vitals.temp}°F` : "N/A"}</div>
                            </div>
                            <div>
                              <span className="text-gray-600">GCS:</span>
                              <div>{vitals.gcs || "N/A"}</div>
                            </div>
                            <div>
                              <span className="text-gray-600">EtCO2:</span>
                              <div>{vitals.etco2 || "N/A"}</div>
                            </div>
                            <div>
                              <span className="text-gray-600">BGL:</span>
                              <div>{vitals.bgl || "N/A"}</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 italic">No vital signs recorded</p>
                  )}
                </CardContent>
              </Card>

              {/* Interventions & Medications */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Interventions & Skills</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {selectedPCR.cardiacSkills && selectedPCR.cardiacSkills.length > 0 && (
                      <div>
                        <h4 className="font-medium text-gray-700 mb-2">Cardiac Skills:</h4>
                        <ul className="space-y-1">
                          {selectedPCR.cardiacSkills.map((skill: string, index: number) => (
                            <li key={index} className="flex items-center text-sm">
                              <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                              {skill}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {selectedPCR.airwaySkills && selectedPCR.airwaySkills.length > 0 && (
                      <div>
                        <h4 className="font-medium text-gray-700 mb-2">Airway Skills:</h4>
                        <ul className="space-y-1">
                          {selectedPCR.airwaySkills.map((skill: string, index: number) => (
                            <li key={index} className="flex items-center text-sm">
                              <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                              {skill}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {selectedPCR.ivIoBloodDraw && selectedPCR.ivIoBloodDraw.length > 0 && (
                      <div>
                        <h4 className="font-medium text-gray-700 mb-2">IV/IO/Blood Draw:</h4>
                        <ul className="space-y-1">
                          {selectedPCR.ivIoBloodDraw.map((skill: string, index: number) => (
                            <li key={index} className="flex items-center text-sm">
                              <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                              {skill}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {selectedPCR.interventionInstances && selectedPCR.interventionInstances.length > 0 && (
                      <div>
                        <h4 className="font-medium text-gray-700 mb-2">Additional Interventions:</h4>
                        {selectedPCR.interventionInstances.map((intervention: any, index: number) => (
                          <div key={intervention.id || index} className="border-l-2 border-blue-200 pl-3 mb-3">
                            <div className="font-medium text-sm">{intervention.type}</div>
                            {intervention.details && Object.keys(intervention.details).length > 0 && (
                              <div className="text-xs text-gray-600 mt-1">
                                {Object.entries(intervention.details).map(([key, value]) => (
                                  <div key={key}>{key}: {value}</div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Medications Administered</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {selectedPCR.medicationInstances && selectedPCR.medicationInstances.length > 0 ? (
                      <div className="space-y-3">
                        {selectedPCR.medicationInstances.map((med: any, index: number) => (
                          <div key={med.id || index} className="border-l-2 border-blue-200 pl-3">
                            <div className="font-medium">{med.medication || med.type}</div>
                            <div className="text-sm text-gray-600 space-y-1">
                              {med.dose && <div>Dose: {med.dose}</div>}
                              {med.route && <div>Route: {med.route}</div>}
                              {med.form && <div>Form: {med.form}</div>}
                              {med.duration && <div>Duration: {med.duration}</div>}
                              {med.location && <div>Location: {med.location}</div>}
                              {med.tablets && <div>Tablets: {med.tablets}</div>}
                              {med.nostril && <div>Nostril: {med.nostril}</div>}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-500 italic">No medications administered</p>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Assessment & Physical Exam */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Physical Examination</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-gray-700 leading-relaxed">
                      {selectedPCR.physicalExam || "No physical exam documented"}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Treatment Summary</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-gray-700 leading-relaxed">
                      {selectedPCR.treatment || "No treatment summary documented"}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Narrative */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Narrative Report</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                    {selectedPCR.narrative}
                  </div>
                </CardContent>
              </Card>

              {/* Transport & Crew Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Transport Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <span className="font-medium text-gray-600">Transport Method:</span>
                      <div className="mt-1">{selectedPCR.transportMethod || "N/A"}</div>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Destination:</span>
                      <div className="mt-1">{selectedPCR.destination || "N/A"}</div>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Transport Position:</span>
                      <div className="mt-1">{selectedPCR.transportPosition || "N/A"}</div>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Disposition:</span>
                      <div className="mt-1">{selectedPCR.disposition || "N/A"}</div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Crew & Status</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <span className="font-medium text-gray-600">Crew Member 1:</span>
                      <div className="mt-1">{selectedPCR.crewMember1 || "N/A"}</div>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Crew Member 2:</span>
                      <div className="mt-1">{selectedPCR.crewMember2 || "N/A"}</div>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Documentation Status:</span>
                      <div className="mt-1">
                        <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
                          <CheckCircle className="w-4 h-4 mr-1" />
                          {selectedPCR.status}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Cohort Dialog */}
      <Dialog open={showAddCohortDialog} onOpenChange={setShowAddCohortDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Training Cohort</DialogTitle>
            <DialogDescription>
              Set up a new EMS training cohort and send email invitations to students.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmitCohort)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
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
                  control={form.control}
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
                          <SelectItem value="aemt_paramedic">AEMT/Paramedic Combo</SelectItem>
                          <SelectItem value="paramedic">Paramedic</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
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

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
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
                  control={form.control}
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
                
                <FormField
                  control={form.control}
                  name="maxStudents"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Max Students</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          {...field} 
                          onChange={(e) => field.onChange(parseInt(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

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
                    <Plus className="w-4 h-4 mr-2" />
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

              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowAddCohortDialog(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createCohortMutation.isPending}
                  className="min-w-[140px]"
                >
                  {createCohortMutation.isPending ? (
                    <>
                      <Clock className="w-4 h-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Create & Send Invites
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}