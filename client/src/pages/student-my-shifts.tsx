import { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "wouter";
import { 
  Activity,
  Calendar, 
  Clock, 
  MapPin, 
  User, 
  FileText, 
  Stethoscope, 
  ClipboardList,
  ClipboardCheck,
  Eye,
  Edit,
  Plus,
  CheckCircle,
  AlertCircle,
  Lock,
  Unlock,
  Upload,
  File,
  Trash2
} from "lucide-react";
import { ObjectUploader } from "@/components/ObjectUploader";
import { EvaluationDetails } from "@/components/evaluations/evaluation-details";
import { EvaluationQrDialog } from "@/components/evaluations/evaluation-qr-dialog";
import { queryClient } from "@/lib/queryClient";
import { format, addHours, isAfter, isBefore, startOfDay } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { isolatedSkillsAllowed } from "@shared/schema";
import { findShiftSkill } from "@shared/shiftSkills";

export default function StudentMyShifts() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [selectedShift, setSelectedShift] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [evaluationShiftId, setEvaluationShiftId] = useState<string | null>(null);
  const [viewingEvaluation, setViewingEvaluation] = useState<any>(null);
  
  // Get URL parameters
  const urlParams = new URLSearchParams(window.location.search);
  const shiftIdParam = urlParams.get('shiftId');
  const shouldOpenModal = urlParams.get('openModal') === 'true';



  const studentId = user?.id;

  // Fetch student's enrolled shifts
  const { data: enrolledShifts = [], isLoading, error } = useQuery<any[]>({
    queryKey: ["/api/shifts/student", studentId],
    enabled: !!studentId,
    // The clinical coordinator can update units and times, so always load the latest
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });

  // Fetch PCR settings to determine shift documentation status
  const { data: pcrSettings } = useQuery({
    queryKey: ["/api/pcr-settings"],
    queryFn: () => fetch("/api/pcr-settings").then(res => res.json())
  });

  // The admin's policy on which shifts allow isolated skills
  const { data: isolatedSkillsSettings } = useQuery<{ enabled: boolean; allowedShiftTypes: string[] }>({
    queryKey: ["/api/isolated-skills-settings"],
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });

  // Fetch GEMSIS Reports for the selected shift
  const { data: gemsisReports = [], refetch: refetchGemsisReports } = useQuery({
    queryKey: ["/api/gemsis-reports/shift", selectedShift?.id],
    enabled: !!selectedShift?.id,
  });

  // Fetch PCRs for the selected shift and current student
  const { data: shiftPCRs = [], refetch: refetchShiftPCRs } = useQuery<any[]>({
    queryKey: ["/api/pcrs", selectedShift?.id, studentId],
    queryFn: () => fetch(`/api/pcrs/${selectedShift?.id}?studentId=${studentId}`).then(res => res.json()),
    enabled: !!selectedShift?.id && !!studentId,
  });

  // Fetch Isolated Skills Reports for the selected shift and current student
  const { data: shiftIsolatedSkills = [], refetch: refetchShiftIsolatedSkills, isLoading: isLoadingIsolatedSkills } = useQuery<any[]>({
    queryKey: ["/api/isolated-skills-reports", selectedShift?.id, studentId],
    queryFn: async () => {
      console.log('Fetching isolated skills for shift:', selectedShift?.id, 'and student:', studentId);
      const response = await fetch(`/api/isolated-skills-reports/${selectedShift?.id}?studentId=${studentId}`);
      const data = await response.json();
      console.log('Isolated skills API response:', data);
      return data;
    },
    enabled: !!selectedShift?.id && !!studentId,
  });



  // Fetch preceptor evaluations for all student shifts
  const { data: preceptorEvaluations = [], refetch: refetchPreceptorEvaluations } = useQuery<any[]>({
    queryKey: ["/api/students/preceptor-evaluations", studentId],
    queryFn: () => fetch(`/api/students/${studentId}/preceptor-evaluations`).then(res => res.json()),
    enabled: !!studentId,
    // Evaluations arrive from preceptors and open up once reviewed, so always load the latest
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });

  // Auto-open shift detail modal when returning from evaluation form
  useEffect(() => {
    if (shouldOpenModal && shiftIdParam && enrolledShifts.length > 0) {
      console.log('Auto-opening modal with:', { shiftIdParam, enrolledShiftsCount: enrolledShifts.length });
      
      // Find the shift that matches the shiftId parameter
      const targetShift = enrolledShifts.find((enrollment: any) => 
        enrollment.id === shiftIdParam || enrollment.shift?.id === shiftIdParam
      );
      
      console.log('Found target shift:', targetShift);
      
      if (targetShift) {
        // Create a corrected shift object with the proper ID
        const correctedShift = {
          ...targetShift.shift,
          id: targetShift.shiftId, // Use the actual shift ID, not the enrollment ID
          enrollmentId: targetShift.id,
          preceptor: targetShift.shift.preceptorName || "Not assigned",
        };
        console.log('Setting selected shift:', correctedShift);
        setSelectedShift(correctedShift);
        // Refresh preceptor evaluations to get the latest data
        console.log('Refreshing preceptor evaluations...');
        refetchPreceptorEvaluations().then(() => {
          console.log('Preceptor evaluations refetch completed');
        }).catch((error) => {
          console.error('Error refetching preceptor evaluations:', error);
        });
        // Refresh PCRs to get the latest data
        console.log('Refreshing PCRs...');
        refetchShiftPCRs().then(() => {
          console.log('PCRs refetch completed');
        }).catch((error) => {
          console.error('Error refetching PCRs:', error);
        });
        // Refresh Isolated Skills to get the latest data
        console.log('Refreshing Isolated Skills...');
        refetchShiftIsolatedSkills().then(() => {
          console.log('Isolated Skills refetch completed');
        }).catch((error) => {
          console.error('Error refetching Isolated Skills:', error);
        });
        // Clear the URL parameters after opening the modal
        setLocation('/student-my-shifts');
      }
    }
  }, [shouldOpenModal, shiftIdParam, enrolledShifts, setLocation, refetchPreceptorEvaluations, refetchShiftPCRs, refetchShiftIsolatedSkills]);



  // Helper functions for GEMSIS Reports
  const handleGemsisUploadParameters = async () => {
    try {
      const response = await fetch("/api/objects/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await response.json();
      return {
        method: "PUT" as const,
        url: data.uploadURL,
      };
    } catch (error) {
      console.error("Error getting upload parameters:", error);
      throw error;
    }
  };

  const handleGemsisUploadComplete = async (result: any) => {
    if (!selectedShift || result.successful.length === 0) return;

    const uploadedFile = result.successful[0];
    try {
      const response = await fetch("/api/gemsis-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shiftId: selectedShift.id,
          fileName: uploadedFile.name,
          filePath: uploadedFile.uploadURL,
          uploadDate: new Date().toISOString(),
        }),
      });

      if (response.ok) {
        refetchGemsisReports();
      }
    } catch (error) {
      console.error("Error saving GEMSIS report:", error);
    }
  };

  const handleDeleteGemsisReport = async (reportId: string) => {
    try {
      const response = await fetch(`/api/gemsis-reports/${reportId}`, {
        method: "DELETE",
      });
      if (response.ok) {
        refetchGemsisReports();
      }
    } catch (error) {
      console.error("Error deleting GEMSIS report:", error);
    }
  };

  // The contents are only included once an admin has reviewed the evaluation
  const getShiftEvaluation = (shiftId: string) =>
    preceptorEvaluations.find((evaluation: any) => evaluation.shiftId === shiftId);

  // Utility function to parse shift dates consistently and avoid timezone issues
  const parseShiftDate = (dateInput: string | Date): Date => {
    if (typeof dateInput === 'string') {
      // If it's a string like "2025-01-15", parse it directly
      if (dateInput.match(/^\d{4}-\d{2}-\d{2}$/)) {
        // Date-only string, create date at midnight local time
        const [year, month, day] = dateInput.split('-').map(Number);
        // Create date directly in local time to avoid timezone conversion issues
        return new Date(year, month - 1, day, 0, 0, 0, 0);
      } else {
        // Try parsing as ISO string
        // Force the date to be interpreted as local time by extracting just the date part
        const dateOnly = dateInput.split('T')[0]; // Extract YYYY-MM-DD part
        const [year, month, day] = dateOnly.split('-').map(Number);
        return new Date(year, month - 1, day, 0, 0, 0, 0);
      }
    } else {
      return new Date(dateInput);
    }
  };

  // Utility function to calculate shift documentation status
  const getShiftDocumentationStatus = (shift: any) => {
    // Documentation locked by student — supersedes time-based status
    if (shift.documentationLocked) {
      return { status: "locked", message: "Documentation locked", color: "purple" };
    }

    const now = new Date();
    
    // Parse shift date and times correctly to avoid timezone issues
    const shiftDate = parseShiftDate(shift.date);
    let shiftStartDateTime = new Date(shiftDate);
    let shiftEndDateTime = new Date(shiftDate);
    
    const [startHours, startMinutes] = shift.startTime.split(':');
    shiftStartDateTime.setHours(parseInt(startHours), parseInt(startMinutes), 0, 0);
    
    const [endHours, endMinutes] = shift.endTime.split(':');
    shiftEndDateTime.setHours(parseInt(endHours), parseInt(endMinutes), 0, 0);
    // Overnight shifts end the next day
    if (shiftEndDateTime <= shiftStartDateTime) shiftEndDateTime.setDate(shiftEndDateTime.getDate() + 1);

    // Check if shift has started
    const hasStarted = isAfter(now, shiftStartDateTime) || shift.status === "in-progress" || shift.status === "completed";
    
    // Check if shift has ended
    const hasEnded = isAfter(now, shiftEndDateTime) || shift.status === "completed";

    if (!hasStarted) {
      return { status: "upcoming", message: "Shift not started", color: "blue" };
    }

    if (hasStarted && !hasEnded) {
      return { status: "in-progress", message: "Documentation available", color: "yellow" };
    }

    // Shift has completed - now check time limits
    if (!pcrSettings?.enabled) {
      return { status: "open", message: "Documentation open", color: "green" };
    }

    let deadlineHours = 0;
    switch (pcrSettings.timeLimit) {
      case "24":
        deadlineHours = 24;
        break;
      case "48":
        deadlineHours = 48;
        break;
      case "72":
        deadlineHours = 72;
        break;
      case "no_limit":
        return { status: "open", message: "Documentation open", color: "green" };
      default:
        deadlineHours = 48;
    }

    const deadline = addHours(shiftEndDateTime, deadlineHours);
    const isExpired = isAfter(now, deadline);

    if (isExpired) {
      return { 
        status: "closed", 
        message: `Documentation closed (${pcrSettings.timeLimit}h limit expired)`, 
        color: "red",
        deadline: format(deadline, "MMM dd, yyyy 'at' h:mm a")
      };
    } else {
      const timeRemaining = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60));
      return { 
        status: "open", 
        message: `Documentation open (${timeRemaining}h remaining)`, 
        color: "green",
        deadline: format(deadline, "MMM dd, yyyy 'at' h:mm a")
      };
    }
  };

  // Process and categorize enrolled shifts
  const categorizedShifts = useMemo(() => {
    // Ensure enrolledShifts is an array and has data
    if (!Array.isArray(enrolledShifts) || enrolledShifts.length === 0) {
      console.log('No enrolled shifts data available:', enrolledShifts);
      return { upcoming: [], inProgress: [], completed: [] };
    }

    // Use UTC to avoid timezone issues when determining "today"
    const now = new Date();
    const today = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
    
    const result = enrolledShifts.reduce((acc: any, enrollment: any) => {

      
      // Check if this enrollment has the expected structure
      if (!enrollment || !enrollment.shift) {
        console.log('Invalid enrollment structure:', enrollment);
        return acc;
      }
      
      const shift = enrollment.shift;
      
      // Debug logging for raw shift data from database
      console.log('Raw shift data from database:', {
        shiftId: shift.id,
        title: shift.title,
        preceptorName: shift.preceptorName,
        preceptorEmail: shift.preceptorEmail,
        hasPreceptorName: !!shift.preceptorName,
        hasPreceptorEmail: !!shift.preceptorEmail
      });
      
      // Ensure shift has required fields
      if (!shift.date || !shift.startTime || !shift.endTime) {
        console.log('Shift missing required fields:', shift);
        return acc;
      }
      
      // Parse date string correctly to avoid timezone issues
      const shiftDate = parseShiftDate(shift.date);
      const shiftDay = startOfDay(shiftDate);
      
      // Determine shift status
      let status: 'upcoming' | 'inProgress' | 'completed';
      
      if (isBefore(shiftDay, today)) {
        status = 'completed';
      } else if (isAfter(shiftDay, today)) {
        status = 'upcoming';
      } else {
        status = 'inProgress';
      }
      
      console.log('Shift status determined:', { shiftId: shift.id, title: shift.title, status, shiftDate, today });
      
      // Transform enrollment data to match expected format
      const transformedShift = {
        ...shift,
        enrollmentId: enrollment.id, // Keep enrollment ID separate
        documentationLocked: enrollment.documentationLocked ?? false, // from scheduled_shifts record
        assignedUnit: enrollment.assignedUnit,
        assignedStartTime: enrollment.assignedStartTime,
        status: status,
        preceptor: shift.preceptorName || "Not assigned", // Use actual preceptor name from database
        preceptorEmail: shift.preceptorEmail || "Not provided", // Use actual preceptor email from database
        notes: shift.notes || "",
        skills: [], // Will need to be added to shift data
        pcrs: [], // Will need to be added to shift data
        isolatedSkills: [], // Will need to be added to shift data
        preceptorEvaluation: null, // Will need to be added to shift data
        type: shift.shiftType === "lab" ? "lab" : "clinical" // Map shift type
      };
      
      // Debug logging for preceptor information
      console.log('Transformed shift preceptor info:', {
        shiftId: shift.id,
        originalPreceptorName: shift.preceptorName,
        originalPreceptorEmail: shift.preceptorEmail,
        transformedPreceptor: transformedShift.preceptor,
        transformedPreceptorEmail: transformedShift.preceptorEmail
      });
      
      acc[status].push({
        ...enrollment,
        shift: transformedShift,
        status
      });
      
      return acc;
    }, { upcoming: [], inProgress: [], completed: [] } as { upcoming: any[], inProgress: any[], completed: any[] });

    // Sort each category newest-to-oldest
    const sortNewestFirst = (a: any, b: any) => {
      const dateA = parseShiftDate((a?.shift || a)?.date || 0);
      const dateB = parseShiftDate((b?.shift || b)?.date || 0);
      return dateB.getTime() - dateA.getTime();
    };
    result.upcoming.sort(sortNewestFirst);
    result.inProgress.sort(sortNewestFirst);
    result.completed.sort(sortNewestFirst);
    return result;
  }, [enrolledShifts]);

  const upcomingCount = categorizedShifts.upcoming.length;
  const inProgressCount = categorizedShifts.inProgress.length;
  const completedCount = categorizedShifts.completed.length;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "upcoming": return "default";
      case "in-progress": return "outline";
      case "completed": return "secondary";
      case "cancelled": return "destructive";
      default: return "default";
    }
  };

  const formatShiftTime = (dateInput: string | Date, startTime: string, endTime: string) => {
    const date = parseShiftDate(dateInput);
    return `${format(date, "MMM dd, yyyy")} • ${startTime} - ${endTime}`;
  };

  // The student's unit, or a reminder that the site has not confirmed it yet
  const ShiftAssignmentNote = ({ shift }: { shift: any }) => {
    if (shift.type === "lab") return null;
    const notConfirmed = !shift.assignedUnit && !shift.assignedStartTime ? "Unit and start time"
      : !shift.assignedUnit ? "Unit"
      : !shift.assignedStartTime ? "Start time"
      : null;
    return (
      <div className="text-sm mb-4 -mt-2">
        {shift.assignedUnit && <p className="font-medium">Unit: {shift.assignedUnit}</p>}
        {notConfirmed && shift.status !== "completed" && (
          <p className="text-amber-700 dark:text-amber-400">{notConfirmed} not confirmed yet</p>
        )}
      </div>
    );
  };

  const ShiftCard = ({ shift, showActions = false }: { shift: any, showActions?: boolean }) => {
    
    const isUpcoming = shift.status === "upcoming";
    const isInProgress = shift.status === "in-progress";
    const isLeadership = shift.type === "leadership_shift";
    const docStatus = getShiftDocumentationStatus(shift);
    
    const getCardStyling = () => {
      if (isLeadership) {
        return isUpcoming 
          ? "border-l-4 border-l-orange-600 bg-orange-100/60 dark:bg-orange-950/30 shadow-orange-100/20" 
          : isInProgress
          ? "border-l-4 border-l-orange-500 bg-orange-50/70 dark:bg-orange-950/25 shadow-orange-200/30"
          : "border-l-4 border-l-orange-400 bg-orange-50/40 dark:bg-orange-950/15";
      }
      
      return isUpcoming 
        ? "border-l-4 border-l-blue-500 bg-blue-50/50 dark:bg-blue-950/20" 
        : isInProgress
        ? "border-l-4 border-l-yellow-500 bg-yellow-50/50 dark:bg-yellow-950/20"
        : "border-l-4 border-l-gray-300 dark:border-l-gray-600";
    };
    
    return (
      <Card 
        className={`cursor-pointer hover:shadow-md transition-all duration-200 ${getCardStyling()}`} 
        onClick={() => setSelectedShift(shift)}
      >
        <CardContent className="p-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold text-lg">{shift.title}</h3>

                {/* Documentation Status Badge */}
                {!isUpcoming && (
                  <Badge
                    variant="outline"
                    className={`
                      ${docStatus.color === "green" ? "border-green-500 text-green-700 dark:text-green-400" : ""}
                      ${docStatus.color === "yellow" ? "border-yellow-500 text-yellow-700 dark:text-yellow-400" : ""}
                      ${docStatus.color === "red" ? "border-red-500 text-red-700 dark:text-red-400" : ""}
                      ${docStatus.color === "purple" ? "border-purple-500 bg-purple-50 text-purple-700 dark:bg-purple-950/30 dark:text-purple-300" : ""}
                    `}
                  >
                    {docStatus.status === "locked" ? (
                      <Lock className="h-3 w-3 mr-1" />
                    ) : docStatus.status === "open" || docStatus.status === "in-progress" ? (
                      <Unlock className="h-3 w-3 mr-1" />
                    ) : (
                      <Lock className="h-3 w-3 mr-1" />
                    )}
                    {docStatus.status === "locked" ? "Documentation Locked" :
                     docStatus.status === "open" ? "Open" :
                     docStatus.status === "in-progress" ? "Active" : "Closed"}
                  </Badge>
                )}
                
                {/* Preceptor Evaluation Status Badge */}
                {(() => {
                  const evaluation = getShiftEvaluation(shift.id);
                  if (evaluation) {
                    return evaluation.reviewed ? (
                      <Badge variant="default" className="bg-green-600 hover:bg-green-700">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Evaluation Complete
                      </Badge>
                    ) : (
                      <Badge variant="secondary">
                        <Clock className="h-3 w-3 mr-1" />
                        Evaluation Awaiting Review
                      </Badge>
                    );
                  }
                  return null;
                })()}
              </div>
              <div className="flex items-center gap-2 text-muted-foreground mt-1">
                <MapPin className="h-4 w-4" />
                <span className="text-sm">{shift.location}</span>
              </div>
              {/* Documentation Status Message */}
              {!isUpcoming && (
                <div className={`flex items-center gap-1 mt-1 text-xs ${
                  docStatus.color === "green" ? "text-green-600 dark:text-green-400" :
                  docStatus.color === "yellow" ? "text-yellow-600 dark:text-yellow-400" :
                  docStatus.color === "red" ? "text-red-600 dark:text-red-400" :
                  docStatus.color === "purple" ? "text-purple-600 dark:text-purple-400" : ""
                }`}>
                  <Clock className="h-3 w-3" />
                  <span>{docStatus.message}</span>
                </div>
              )}
            </div>
            {isUpcoming && (
              <div className={`flex items-center gap-1 ${
                isLeadership 
                  ? "text-orange-600 dark:text-orange-400" 
                  : "text-blue-600 dark:text-blue-400"
              }`}>
                <Clock className="h-4 w-4" />
                <span className="text-sm font-medium">Scheduled</span>
              </div>
            )}
            {isInProgress && (
              <div className="flex items-center gap-1 text-yellow-600 dark:text-yellow-400">
                <Activity className="h-4 w-4" />
                <span className="text-sm font-medium">Active</span>
              </div>
            )}
          </div>

        <div className="flex items-center gap-2 mb-4">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm">{formatShiftTime(shift.date, shift.startTime, shift.endTime)}</span>
        </div>
        <ShiftAssignmentNote shift={shift} />

        {shift.notes && (
          <p className="text-sm text-muted-foreground mb-4">{shift.notes}</p>
        )}


      </CardContent>
    </Card>
  );
};

  const ShiftDetailDialog = ({ shift }: { shift: any }) => {
    if (!shift) return null;

    // Debug logging for preceptor information in detail dialog
    console.log('ShiftDetailDialog preceptor info:', {
      shiftId: shift.id,
      preceptor: shift.preceptor,
      preceptorEmail: shift.preceptorEmail,
      originalPreceptorName: shift.preceptorName,
      originalPreceptorEmail: shift.preceptorEmail
    });

    const docStatus = getShiftDocumentationStatus(shift);
    const docOpen = docStatus.status === "open" || docStatus.status === "in-progress";
    const docLocked = docStatus.status === "locked";
    const docClosed = docStatus.status === "closed" || docLocked;
    const skillsAllowed = !!isolatedSkillsSettings && isolatedSkillsAllowed(isolatedSkillsSettings, shift.shiftType);

    return (
      <Dialog open={!!shift} onOpenChange={() => setSelectedShift(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5" />
              {shift.title}
              {/* Documentation Status Badge in Header */}
              {shift.status !== "upcoming" && (
                <Badge
                  variant="outline"
                  className={`
                    ${docStatus.color === "green" ? "border-green-500 text-green-700 dark:text-green-400" : ""}
                    ${docStatus.color === "yellow" ? "border-yellow-500 text-yellow-700 dark:text-yellow-400" : ""}
                    ${docStatus.color === "red" ? "border-red-500 text-red-700 dark:text-red-400" : ""}
                    ${docStatus.color === "purple" ? "border-purple-500 bg-purple-50 text-purple-700 dark:bg-purple-950/30 dark:text-purple-300" : ""}
                  `}
                >
                  {docStatus.status === "locked" || docClosed ? (
                    <Lock className="h-3 w-3 mr-1" />
                  ) : (
                    <Unlock className="h-3 w-3 mr-1" />
                  )}
                  {docStatus.status === "locked" ? "Documentation Locked" :
                   docStatus.status === "open" ? "Open for Documentation" :
                   docStatus.status === "in-progress" ? "Documentation Available" : "Documentation Closed"}
                </Badge>
              )}
            </DialogTitle>
            <DialogDescription>
              {formatShiftTime(shift.date, shift.startTime, shift.endTime)} • {shift.location}
              {/* Documentation Status Description */}
              {shift.status !== "upcoming" && (
                <div className={`flex items-center gap-1 mt-1 text-xs ${
                  docStatus.color === "green" ? "text-green-600 dark:text-green-400" : 
                  docStatus.color === "yellow" ? "text-yellow-600 dark:text-yellow-400" :
                  docStatus.color === "red" ? "text-red-600 dark:text-red-400" : ""
                }`}>
                  <Clock className="h-3 w-3" />
                  <span>{docStatus.message}</span>
                  {docStatus.deadline && (
                    <span> • Deadline: {docStatus.deadline}</span>
                  )}
                </div>
              )}
            </DialogDescription>
          </DialogHeader>

          <ShiftAssignmentNote shift={shift} />

          <div className="space-y-6">
            {/* Shift Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium mb-2">Preceptor Information</h4>
                <div className="space-y-1 text-sm">
                  <div>Name: {shift.preceptor}</div>
                  <div>Email: {shift.preceptorEmail}</div>
                </div>
              </div>
              <div>
                <h4 className="font-medium mb-2">Skills Focus</h4>
                <div className="flex flex-wrap gap-1">
                  {shift.skills.map((skill: string, index: number) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            {shift.notes && (
              <div>
                <h4 className="font-medium mb-2">Shift Notes</h4>
                <p className="text-sm text-muted-foreground">{shift.notes}</p>
              </div>
            )}

            {/* Leadership Call Evaluation Section - Only for Leadership Shifts */}
            {shift.type === 'leadership_shift' && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-medium flex items-center gap-2">
                    <ClipboardCheck className="h-4 w-4 text-orange-600" />
                    Leadership Call Evaluation
                  </h4>
                  {!shift.leadershipEvaluation && (docOpen) && (
                    <Button 
                      size="sm" 
                      className="bg-orange-600 hover:bg-orange-700"
                      onClick={() => {
                        // Use the enrollment ID stored in the transformed shift
                        if (shift.enrollmentId) {
                          console.log('Using enrollment ID from transformed shift:', shift.enrollmentId);
                          window.location.href = `/leadership-call-form?shiftId=${shift.enrollmentId}`;
                        } else {
                          console.error('No enrollment ID found in transformed shift');
                        }
                      }}
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        New Leadership Eval
                      </Button>
                  )}
                  {docClosed && (
                    <Button size="sm" disabled className="cursor-not-allowed">
                      <Lock className="h-4 w-4 mr-2" />
                      {docLocked ? "Documentation Locked" : "Documentation Closed"}
                    </Button>
                  )}
                  {shift.status === "upcoming" && (
                    <Button size="sm" disabled className="cursor-not-allowed">
                      <Clock className="h-4 w-4 mr-2" />
                      Available During Shift
                    </Button>
                  )}
                </div>
                
                {shift.leadershipEvaluations && shift.leadershipEvaluations.length > 0 ? (
                  <div className="space-y-2">
                    {shift.leadershipEvaluations.map((evaluation: any) => (
                      <div key={evaluation.id} className={`flex items-center justify-between p-3 border rounded-lg ${
                        evaluation.overallSuccess ? 'bg-green-50 border-green-200 dark:bg-green-950/20' : 'bg-red-50 border-red-200 dark:bg-red-950/20'
                      }`}>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <div className="font-medium text-sm">
                              {evaluation.callType} Call - {evaluation.patientTypes.join(", ")}
                            </div>
                            <Badge variant={evaluation.overallSuccess ? "default" : "destructive"} className="text-xs">
                              {evaluation.overallSuccess ? "SUCCESSFUL" : "UNSUCCESSFUL"}
                            </Badge>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Preceptor: {evaluation.preceptorName} • {new Date(evaluation.shiftDate).toLocaleDateString()}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                          {(docOpen) ? (
                            <Link href={`/leadership-call-form?shiftId=${shift.id}&evaluationId=${evaluation.id}`}>
                              <Button variant="ghost" size="sm">
                                <Edit className="h-4 w-4" />
                              </Button>
                            </Link>
                          ) : (
                            <Button variant="ghost" size="sm" disabled>
                              <Edit className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center p-6 border-2 border-dashed rounded-lg border-orange-200">
                    <ClipboardCheck className="h-8 w-8 text-orange-500 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">
                      {shift.status === "upcoming" 
                        ? "Leadership evaluations can be completed during the shift" 
                        : docClosed
                        ? "No leadership evaluations documented (documentation period has ended)"
                        : "No leadership call evaluations documented yet"
                      }
                    </p>

                  </div>
                )}
              </div>
            )}

            {/* Preceptor Evaluation Section */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-medium flex items-center gap-2">
                  <Stethoscope className="h-4 w-4" />
                  Preceptor Evaluation
                </h4>
                <div className="flex gap-2">
                  {/* Never closes: a missed evaluation can still be collected later */}
                  {!getShiftEvaluation(shift.id) && docStatus.status !== "upcoming" && (
                    <Button
                      size="sm"
                      className="bg-green-600 hover:bg-green-700 text-white border-green-700"
                      onClick={() => setEvaluationShiftId(shift.enrollmentId)}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Get Evaluation
                    </Button>
                  )}
                </div>
              </div>
              
              {(() => {
                const evaluation = getShiftEvaluation(shift.id);
                if (evaluation) {
                  return (
                <div className={`p-4 border rounded-lg flex items-center justify-between gap-3 ${evaluation.reviewed ? "bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800" : "bg-muted/50"}`}>
                  <div className="flex items-center gap-2">
                    {evaluation.reviewed
                      ? <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
                      : <Clock className="h-5 w-5 text-muted-foreground shrink-0" />}
                    <div>
                      <div className="font-medium text-sm">{evaluation.reviewed ? "Evaluation Completed" : "Evaluation received, awaiting review"}</div>
                      <div className="text-xs text-muted-foreground">
                        Preceptor: {evaluation.preceptorName} • {new Date(evaluation.completedAt ?? evaluation.createdAt).toLocaleDateString()}
                      </div>
                      {!evaluation.reviewed && (
                        <div className="text-xs text-muted-foreground">You'll be able to see it once your program has reviewed it.</div>
                      )}
                    </div>
                  </div>
                  {evaluation.reviewed && (
                    <Button size="sm" variant="outline" onClick={() => setViewingEvaluation(evaluation)}>
                      <Eye className="h-4 w-4 mr-2" />
                      View
                    </Button>
                  )}
                </div>
                  );
                } else {
                  return (
                <div className="text-center p-6 border-2 border-dashed rounded-lg">
                  <Stethoscope className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">
                    {shift.status === "upcoming" 
                      ? "Get this from your preceptor before you leave the site"
                      : "No evaluation yet. Tap Get Evaluation and have your preceptor scan the code."
                    }
                  </p>
                </div>
                  );
                }
              })()}
            </div>

            {/* PCRs Section */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-medium flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Patient Care Reports (PCRs)
                </h4>
                {(docOpen) && (
                  <Button 
                    size="sm"
                    onClick={() => {
                      // Navigate directly to the PCR form
                      window.location.href = `/pcr-form?shiftId=${shift.id}`;
                    }}
                  >
                      <Plus className="h-4 w-4 mr-2" />
                      New PCR
                    </Button>
                )}
                {docClosed && (
                  <Button size="sm" disabled className="cursor-not-allowed">
                    <Lock className="h-4 w-4 mr-2" />
                    Documentation Closed
                  </Button>
                )}
                {shift.status === "upcoming" && (
                  <Button size="sm" disabled className="cursor-not-allowed">
                    <Clock className="h-4 w-4 mr-2" />
                    Shift Not Started
                  </Button>
                )}
                {shift.status === "upcoming" && (
                  <Button size="sm" disabled className="cursor-not-allowed">
                    <Clock className="h-4 w-4 mr-2" />
                    Available After Shift
                  </Button>
                )}
              </div>
              
              {shiftPCRs && Array.isArray(shiftPCRs) && shiftPCRs.length > 0 ? (
                <div className="space-y-2">
                  {shiftPCRs.map((pcr: any) => (
                    <div key={pcr.id} className="p-4 border rounded-lg bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="font-medium text-sm">
                              {pcr.patientAge}yr {pcr.patientGender}
                            </div>
                            <Badge variant="outline" className="text-xs">
                              {Array.isArray(pcr.chiefComplaint) ? pcr.chiefComplaint.join(", ") : pcr.chiefComplaint}
                            </Badge>
                          </div>
                          <div className="text-xs text-muted-foreground mb-2">
                            Pathology: {Array.isArray(pcr.pathologyAssessment) ? pcr.pathologyAssessment.join(", ") : "Not specified"}
                          </div>
                          {pcr.submittedAt && (
                            <div className="text-xs text-muted-foreground">
                              Submitted: {new Date(pcr.submittedAt).toLocaleDateString()} at {new Date(pcr.submittedAt).toLocaleTimeString()}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {(docOpen) ? (
                            <Link href={`/pcr-form?shiftId=${shift.id}&pcrId=${pcr.id}`}>
                              <Button variant="ghost" size="sm">
                                <Edit className="h-4 w-4" />
                              </Button>
                            </Link>
                          ) : (
                            <Button variant="ghost" size="sm" disabled>
                              <Edit className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center p-6 border-2 border-dashed rounded-lg">
                  <FileText className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">
                    {shift.status === "upcoming" 
                      ? "PCRs can be added after the shift begins" 
                      : docClosed
                      ? "No PCRs documented (documentation period has ended)"
                      : "No PCRs documented yet"
                    }
                  </p>
                </div>
              )}
            </div>

            {/* Isolated Skills Section - only where the policy allows it, or where skills were already documented */}
            {(skillsAllowed || shiftIsolatedSkills.length > 0) && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-medium flex items-center gap-2">
                  <ClipboardList className="h-4 w-4" />
                  Isolated Skills
                </h4>
                {docOpen && skillsAllowed && (
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => {
                      // Navigate directly to the isolated skills form
                      window.location.href = `/isolated-skills-form?shiftId=${shift.id}`;
                    }}
                  >
                      <Plus className="h-4 w-4 mr-2" />
                      New Isolated Skills
                  </Button>
                )}
                {docClosed && (
                  <Button size="sm" variant="outline" disabled className="cursor-not-allowed">
                    <Lock className="h-4 w-4 mr-2" />
                    Documentation Closed
                  </Button>
                )}
                {shift.status === "upcoming" && (
                  <Button size="sm" variant="outline" disabled className="cursor-not-allowed">
                    <Clock className="h-4 w-4 mr-2" />
                    Available After Shift Starts
                  </Button>
                )}
              </div>
              
              {shiftIsolatedSkills && Array.isArray(shiftIsolatedSkills) && shiftIsolatedSkills.length > 0 ? (
                <div className="space-y-2">
                  {shiftIsolatedSkills.map((skill: any) => (
                    <div key={skill.id} className="p-4 border rounded-lg bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="font-medium text-sm">
                              {findShiftSkill(skill.skillName)?.label ?? skill.skillName}
                            </div>
                            <Badge variant={skill.competencyLevel === "successful" ? "default" : "destructive"} className="text-xs">
                              {skill.competencyLevel === "successful" ? "SUCCESSFUL" : "UNSUCCESSFUL"}
                            </Badge>
                          </div>
                          <div className="text-xs text-muted-foreground mb-2">
                            Supervisor: {skill.supervisorName || "Not specified"}
                          </div>
                          {skill.submittedAt && (
                            <div className="text-xs text-muted-foreground">
                              Submitted: {new Date(skill.submittedAt).toLocaleDateString()} at {new Date(skill.submittedAt).toLocaleTimeString()}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {(docOpen) ? (
                            <Link href={`/isolated-skills-form?shiftId=${shift.id}&reportId=${skill.id}`}>
                              <Button variant="ghost" size="sm">
                                <Edit className="h-4 w-4" />
                              </Button>
                            </Link>
                          ) : (
                            <Button variant="ghost" size="sm" disabled>
                              <Edit className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center p-6 border-2 border-dashed rounded-lg">
                  <ClipboardList className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">
                    {shift.status === "upcoming" 
                      ? "Skills can be logged after the shift begins" 
                      : docClosed
                      ? "No skills documented (documentation period has ended)"
                      : "No isolated skills documented yet"
                    }
                  </p>
                </div>
              )}
            </div>
            )}

            {/* GEMSIS Reports Section - Only for Leadership Field Rotations */}
            {shift.type === 'leadership_shift' && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-medium flex items-center gap-2">
                    <File className="h-4 w-4 text-blue-600" />
                    GEMSIS Reports
                  </h4>
                  {(docOpen) && (
                    <ObjectUploader
                      maxNumberOfFiles={5}
                      maxFileSize={10485760} // 10MB
                      onGetUploadParameters={handleGemsisUploadParameters}
                      onComplete={handleGemsisUploadComplete}
                      buttonClassName="bg-blue-600 hover:bg-blue-700"
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Files
                    </ObjectUploader>
                  )}
                  {docClosed && (
                    <Button size="sm" disabled className="cursor-not-allowed">
                      <Lock className="h-4 w-4 mr-2" />
                      {docLocked ? "Documentation Locked" : "Documentation Closed"}
                    </Button>
                  )}
                  {shift.status === "upcoming" && (
                    <Button size="sm" disabled className="cursor-not-allowed">
                      <Clock className="h-4 w-4 mr-2" />
                      Available During Shift
                    </Button>
                  )}
                </div>
                
                {Array.isArray(gemsisReports) && gemsisReports.length > 0 ? (
                  <div className="space-y-2">
                    {gemsisReports.map((report: any) => (
                      <div key={report.id} className="flex items-center justify-between p-3 border rounded-lg bg-gray-50 dark:bg-gray-900">
                        <div className="flex items-center gap-3">
                          <File className="h-4 w-4 text-blue-600" />
                          <div>
                            <div className="font-medium text-sm">{report.fileName}</div>
                            <div className="text-xs text-muted-foreground">
                              Uploaded {new Date(report.uploadDate).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button variant="ghost" size="sm" asChild>
                            <a href={report.filePath} target="_blank" rel="noopener noreferrer">
                              <Eye className="h-4 w-4" />
                            </a>
                          </Button>
                          {(docOpen) && (
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleDeleteGemsisReport(report.id)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center p-6 border-2 border-dashed rounded-lg">
                    <File className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">
                      {shift.status === "upcoming" 
                        ? "GEMSIS reports will be available during the shift"
                        : "No GEMSIS reports uploaded yet"
                      }
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    );
  };

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">My Shifts</h1>
            <p className="text-muted-foreground">
              Manage your clinical rotations, document patient encounters, and track your progress
            </p>
          </div>

        </div>
      </div>

      {/* Tabs for filtering */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="upcoming">Upcoming ({upcomingCount})</TabsTrigger>
          <TabsTrigger value="inProgress">In Progress ({inProgressCount})</TabsTrigger>
          <TabsTrigger value="completed">Completed ({completedCount})</TabsTrigger>
        </TabsList>

        {/* Upcoming Shifts */}
        <TabsContent value="upcoming" className="mt-6">
          {categorizedShifts.upcoming.length === 0 ? (
          <Card>
              <CardContent className="p-8 text-center">
              <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No upcoming shifts</h3>
                <p className="text-muted-foreground">You don't have any upcoming shifts scheduled.</p>
            </CardContent>
          </Card>
          ) : (
            <div className="space-y-4">
              {categorizedShifts.upcoming.map((enrollment: any) => {
                return <ShiftCard key={enrollment.id} shift={enrollment.shift} showActions={true} />;
              })}
            </div>
          )}
        </TabsContent>

        {/* In Progress Shifts */}
        <TabsContent value="inProgress" className="mt-6">
          {categorizedShifts.inProgress.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Clock className="h-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No shifts in progress</h3>
                <p className="text-muted-foreground">You don't have any shifts happening today.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {categorizedShifts.inProgress.map((enrollment: any) => {
                return <ShiftCard key={enrollment.id} shift={enrollment.shift} showActions={false} />;
              })}
            </div>
          )}
        </TabsContent>

        {/* Completed Shifts */}
        <TabsContent value="completed" className="mt-6">
          {categorizedShifts.completed.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <CheckCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No completed shifts</h3>
                <p className="text-muted-foreground">You haven't completed any shifts yet.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {categorizedShifts.completed.map((enrollment: any) => {
                return <ShiftCard key={enrollment.id} shift={enrollment.shift} showActions={false} />;
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {selectedShift && <ShiftDetailDialog shift={selectedShift} />}

      {evaluationShiftId && studentId && (
        <EvaluationQrDialog
          scheduledShiftId={evaluationShiftId}
          studentId={studentId}
          onClose={() => setEvaluationShiftId(null)}
        />
      )}

      <Dialog open={!!viewingEvaluation} onOpenChange={(open) => { if (!open) setViewingEvaluation(null); }}>
        {viewingEvaluation && (
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Preceptor Evaluation</DialogTitle>
              <DialogDescription>
                {[viewingEvaluation.preceptorName, viewingEvaluation.preceptorTitle].filter(Boolean).join(" • ")}
              </DialogDescription>
            </DialogHeader>
            <EvaluationDetails evaluation={viewingEvaluation} />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
