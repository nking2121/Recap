import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  BookOpen, 
  Clock, 
  Users, 
  CheckCircle, 
  AlertCircle, 
  Calendar,
  Award,
  Activity,
  Stethoscope,
  Heart,
  TrendingUp,
  MapPin,
  Bell,
  Building2,
  Timer,
  ClipboardCheck,
  FileText,
  Play,
  ArrowRight,
  GraduationCap,
  Wind,
  Syringe
} from "lucide-react";
import { Link } from "wouter";
import { format, addHours, isAfter, differenceInHours, differenceInMinutes } from "date-fns";
import { PcrCountdownDashboard } from "@/components/dashboard/pcr-countdown-dashboard";
import { useAuth } from "@/contexts/AuthContext";

export default function StudentDashboard() {
  const [selectedCohort, setSelectedCohort] = useState<string>("");
  const [currentTime, setCurrentTime] = useState(new Date());

  // Get the current authenticated user
  const { user } = useAuth();
  const studentId = user?.id;

  // Fetch student's cohorts - try multiple endpoints to find the right one
  const { data: studentCohorts = [] } = useQuery({
    queryKey: ["/api/cohort-students/student", studentId],
    queryFn: async () => {
      try {
        console.log('Fetching cohort data for student:', studentId);
        
        // Try the cohort-students endpoint first
        const response = await fetch(`/api/cohort-students/student/${studentId}`);
        console.log('Cohort response status:', response.status);
        
        if (response.ok) {
          const data = await response.json();
          console.log('Cohort data from cohort-students:', data);
          return data;
        } else {
          console.log('Cohort endpoint failed with status:', response.status);
          const errorText = await response.text();
          console.log('Error response:', errorText);
        }
        
        // Fallback to current-enrollments endpoint
        const enrollResponse = await fetch(`/api/current-enrollments/student/${studentId}`);
        console.log('Enrollment response status:', enrollResponse.status);
        
        if (enrollResponse.ok) {
          const enrollData = await enrollResponse.json();
          console.log('Enrollment data from current-enrollments:', enrollData);
          return enrollData;
        } else {
          console.log('Enrollment endpoint failed with status:', enrollResponse.status);
          const errorText = await enrollResponse.text();
          console.log('Error response:', errorText);
        }
        
        // Try to get cohort directly from the student's enrollment
        console.log('Trying to get cohort from student enrollment...');
        try {
          const cohortResponse = await fetch(`/api/students/${studentId}/cohort`);
          if (cohortResponse.ok) {
            const cohortData = await cohortResponse.json();
            console.log('Cohort data from student endpoint:', cohortData);
            return [cohortData];
          }
        } catch (error) {
          console.log('Student cohort endpoint failed:', error);
        }
        
        console.log('No cohort data found from any endpoint');
        return [];
      } catch (error) {
        console.error('Error fetching cohort data:', error);
        return [];
      }
    },
    enabled: !!studentId,
  });

  // Find active cohort first (before using it in other queries)
  const activeCohort = studentCohorts.find((sc: any) => sc.status === "active") || 
                       studentCohorts.find((sc: any) => sc.status === "enrolled") ||
                       studentCohorts[0] || // Fallback to first cohort if no status found
                       { cohortId: "cohort-paramedic-001", status: "active" }; // Manual fallback for testing

  // Fetch student's progress data from the new progress tracking system
  const { data: studentProgress } = useQuery({
    queryKey: ["/api/students", studentId, "progress", activeCohort?.cohortId],
    queryFn: async () => {
      if (!activeCohort?.cohortId) return null;
      const response = await fetch(`/api/students/${studentId}/progress?cohortId=${activeCohort.cohortId}`);
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!studentId && !!activeCohort?.cohortId,
  });

  // Fetch student's individual completions for detailed tracking
  const { data: studentCompletions = [] } = useQuery({
    queryKey: ["/api/students", studentId, "completions", activeCohort?.cohortId],
    queryFn: async () => {
      if (!activeCohort?.cohortId) return [];
      const response = await fetch(`/api/students/${studentId}/completions?cohortId=${activeCohort.cohortId}`);
      if (!response.ok) return [];
      const data = await response.json();
      const completions = data.completions || [];
      console.log('Student completions loaded:', completions);
      console.log('Completions count:', completions.length);
      if (completions.length > 0) {
        console.log('Sample completion:', completions[0]);
        const categories = Array.from(new Set(completions.map((c: any) => c.category)));
        const subcategories = Array.from(new Set(completions.map((c: any) => c.subcategory)));
        console.log('Completion categories:', categories);
        console.log('Completion subcategories:', subcategories);
      }
      return completions;
    },
    enabled: !!studentId && !!activeCohort?.cohortId,
  });

  // Fetch requirements for the active cohort
  const { data: requirements = [] } = useQuery({
    queryKey: ["/api/paramedic-requirements", "student-display"],
    queryFn: async () => {
      try {
        // Directly fetch OEMS paramedic requirements for student display
        const oemsResponse = await fetch('/api/paramedic-requirements/student-display');
        if (oemsResponse.ok) {
          const oemsData = await oemsResponse.json();
          console.log('OEMS requirements loaded:', oemsData);
          console.log('Requirements count:', oemsData.length);
          console.log('Sample requirement:', oemsData[0]);
          return oemsData;
        } else {
          console.error('Failed to fetch OEMS requirements:', oemsResponse.status);
          return [];
        }
      } catch (error) {
        console.error('Error fetching OEMS requirements:', error);
        return [];
      }
    },
    enabled: true, // Always enabled since we want OEMS requirements
  });

  // Fetch upcoming shifts for student
  const { data: upcomingShifts = [] } = useQuery({
    queryKey: ["/api/shifts/student", studentId],
  });

  // Fetch PCR settings to determine documentation deadlines
  const { data: pcrSettings } = useQuery({
    queryKey: ["/api/pcr-settings"],
    queryFn: () => fetch("/api/pcr-settings").then(res => res.json())
  });

  // Calculate progress statistics from the new progress tracking system
  const totalCompletions = studentCompletions.length;
  const successfulCompletions = studentCompletions.filter(
    (completion: any) => completion.status === "completed"
  ).length;
  const completionRate = totalCompletions > 0 ? (successfulCompletions / totalCompletions) * 100 : 0;

  // Calculate overall progress from progress summary
  const overallProgress = studentProgress ? 
    Math.round((studentProgress.totalHours / 500) * 100) : 0; // Assuming 500 total hours required

  // Group completions by category for better organization
  const completionsByCategory = studentCompletions.reduce((acc: any, completion: any) => {
    if (!acc[completion.category]) {
      acc[completion.category] = [];
    }
    acc[completion.category].push(completion);
    return acc;
  }, {});

  // Calculate requirements progress
  const requirementsProgress = requirements.map((requirement: any) => {
    const category = requirement.category;
    const subcategory = requirement.subcategory;
    const required = requirement.requiredTotal;
    
    console.log(`Processing requirement: ${category} - ${subcategory} (required: ${required})`);
    
    // Find completions that match this requirement
    const matchingCompletions = studentCompletions.filter((completion: any) => {
      const matches = completion.category === category && completion.subcategory === subcategory;
      if (matches) {
        console.log(`Found matching completion:`, completion);
      }
      return matches;
    });
    
    const completed = matchingCompletions.reduce((sum: number, completion: any) => 
      sum + (completion.quantity || 1), 0
    );
    
    const percentage = required > 0 ? Math.min(100, (completed / required) * 100) : 0;
    const isComplete = completed >= required;
    
    console.log(`Requirement ${subcategory}: ${completed}/${required} (${percentage}%) - Complete: ${isComplete}`);
    
    return {
      ...requirement,
      completed,
      percentage,
      isComplete,
      remaining: Math.max(0, required - completed)
    };
  });

  // Group requirements by category for display
  const requirementsByCategory = requirementsProgress.reduce((acc: any, requirement: any) => {
    if (!acc[requirement.category]) {
      acc[requirement.category] = [];
    }
    acc[requirement.category].push(requirement);
    return acc;
  }, {});

  // Calculate overall progress
  const totalRequirements = requirements.length;
  const completedRequirements = requirementsProgress.filter(r => r.isComplete).length;





  // Utility function to calculate documentation countdown
  const getDocumentationCountdown = (shift: any) => {
    if (shift.status !== "completed" || !pcrSettings?.enabled) {
      return null;
    }

    const shiftEndDateTime = new Date(shift.date);
    const [hours, minutes] = shift.endTime.split(':');
    shiftEndDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);

    let deadlineHours = 48; // default
    switch (pcrSettings.timeLimit) {
      case "24": deadlineHours = 24; break;
      case "48": deadlineHours = 48; break;
      case "72": deadlineHours = 72; break;
      case "no_limit": return null;
    }

    const deadline = addHours(shiftEndDateTime, deadlineHours);
    const now = new Date();
    
    if (isAfter(now, deadline)) {
      return null; // Already expired
    }

    const hoursRemaining = differenceInHours(deadline, now);
    const minutesRemaining = differenceInMinutes(deadline, now) % 60;

    return {
      shift,
      deadline,
      hoursRemaining,
      minutesRemaining,
      totalMinutes: differenceInMinutes(deadline, now),
      urgency: hoursRemaining < 6 ? "critical" : hoursRemaining < 24 ? "high" : "medium"
    };
  };

  // Update time every minute for real-time countdown
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

  // Get active documentation countdowns
  const activeCountdowns = upcomingShifts
    .map(getDocumentationCountdown)
    .filter(Boolean)
    .sort((a, b) => a.totalMinutes - b.totalMinutes); // Sort by most urgent first

  // Documentation countdown card component
  const DocumentationCountdownCard = ({ countdown }: { countdown: any }) => {
    const { shift, hoursRemaining, minutesRemaining, urgency, deadline, totalMinutes } = countdown;
    
    // Calculate progress (percentage of time elapsed)
    const totalDeadlineMinutes = pcrSettings?.timeLimit === "24" ? 1440 : 
                                 pcrSettings?.timeLimit === "48" ? 2880 : 
                                 pcrSettings?.timeLimit === "72" ? 4320 : 2880;
    const timeElapsed = totalDeadlineMinutes - totalMinutes;
    const progressPercentage = Math.max(0, Math.min(100, (timeElapsed / totalDeadlineMinutes) * 100));
    
    const getUrgencyColor = (urgency: string) => {
      switch (urgency) {
        case "critical": return "border-red-500 bg-red-50 dark:bg-red-950/20";
        case "high": return "border-orange-500 bg-orange-50 dark:bg-orange-950/20";
        default: return "border-blue-500 bg-blue-50 dark:bg-blue-950/20";
      }
    };

    const getProgressColor = (urgency: string) => {
      switch (urgency) {
        case "critical": return "bg-red-500";
        case "high": return "bg-orange-500";
        default: return "bg-blue-500";
      }
    };

    return (
      <div className={`p-4 rounded-lg border-l-4 ${getUrgencyColor(urgency)} hover:shadow-md transition-shadow`}>
        <div className="flex items-center gap-2 mb-2">
          <Timer className="h-4 w-4" />
          <span className="font-medium text-sm">{shift.title}</span>
        </div>
        
        <div className="space-y-2 mb-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-lg font-bold">
                {hoursRemaining > 0 && `${hoursRemaining}h `}
                {minutesRemaining}m left
              </p>
              <p className="text-xs text-muted-foreground">Until documentation closes</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">
                Due: {format(deadline, "MMM dd, h:mm a")}
              </p>
              <p className="text-xs text-muted-foreground">{shift.location}</p>
            </div>
          </div>
          
          <Progress value={progressPercentage} className="h-2">
            <div className={`h-2 rounded-full transition-all ${getProgressColor(urgency)}`} 
                 style={{ width: `${progressPercentage}%` }} />
          </Progress>
        </div>
        
        <div className="flex gap-2">
          <Link href={`/pcr-form?shiftId=${shift.id}`}>
            <Button size="sm" variant="outline" className="w-full">
              <FileText className="h-4 w-4 mr-2" />
              Complete PCR
            </Button>
          </Link>
          <Link href={`/isolated-skills-form?shiftId=${shift.id}`}>
            <Button size="sm" variant="outline" className="w-full">
              <ClipboardCheck className="h-4 w-4 mr-2" />
              Skills Eval
            </Button>
          </Link>
        </div>
      </div>
    );
  };



  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header - Student Welcome */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16">
            <AvatarFallback className="text-lg font-semibold">
              {user?.name?.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() || "AR"}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-3xl font-bold">Welcome back, {user?.name || "Student"}!</h1>
          </div>
        </div>
        

      </div>



      {/* Debug Information - Remove this after testing */}
      <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-blue-800 dark:text-blue-200">
            Debug Info
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <p><strong>Current User:</strong> {user?.name || 'Not loaded'}</p>
              <p><strong>User ID:</strong> {user?.id || 'Not loaded'}</p>
              <p><strong>User Role:</strong> {user?.role || 'Not loaded'}</p>
              <p><strong>Active Cohort:</strong> {activeCohort?.cohortId || 'None'}</p>
              <p><strong>Cohort Status:</strong> {activeCohort?.status || 'None'}</p>
              <p><strong>Cohorts Found:</strong> {studentCohorts.length}</p>
            </div>
            <div>
              <p><strong>Student Progress:</strong> {studentProgress ? 'Loaded' : 'Not loaded'}</p>
              <p><strong>Requirements Count:</strong> {requirements.length}</p>
              <p><strong>Completions Count:</strong> {studentCompletions.length}</p>
              <p><strong>Total Hours:</strong> {studentProgress?.totalHours || 0}</p>
              <p><strong>Patient Contacts:</strong> {studentProgress?.totalPatientContacts || 0}</p>
              <p><strong>Overall Progress:</strong> {overallProgress}%</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Documentation Countdown - High Priority */}
      {activeCountdowns.length > 0 && (
        <Card className="border-orange-200 bg-orange-50 dark:bg-orange-950/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-800 dark:text-orange-200">
              <Timer className="h-5 w-5" />
              Documentation Countdown - Action Required
            </CardTitle>
            <CardDescription className="text-orange-700 dark:text-orange-300">
              Complete shift documentation before time expires
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeCountdowns.slice(0, 3).map((countdown, index) => (
                <DocumentationCountdownCard key={countdown.shift.id} countdown={countdown} />
              ))}
            </div>
            {activeCountdowns.length > 3 && (
              <div className="text-center pt-4">
                <Link href="/student-my-shifts">
                  <Button variant="outline" size="sm" className="w-full">
                    View All Shifts ({activeCountdowns.length})
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Requirements Progress Tracker */}
      <div className="space-y-6">

        {/* Overall Progress Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5" />
              Overall Certification Progress
            </CardTitle>
            <CardDescription>
              Track your progress toward completing all requirements for your specific cohort program
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-600">{Math.round(overallProgress)}%</div>
                <div className="text-sm text-muted-foreground">Overall Complete</div>
                <Progress value={overallProgress} className="mt-2 h-2" />
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-green-600">{completedRequirements}</div>
                <div className="text-sm text-muted-foreground">Requirements Met</div>
                <div className="text-xs text-muted-foreground">of {totalRequirements} total</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-orange-600">{totalRequirements - completedRequirements}</div>
                <div className="text-sm text-muted-foreground">Requirements Remaining</div>
              </div>
            </div>
          </CardContent>
                </Card>

        {/* Requirements by Category */}
        {!activeCohort?.cohortId ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5" />
                Loading Requirements
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-center text-muted-foreground py-8">
                Loading your certification requirements...
              </p>
            </CardContent>
          </Card>
        ) : Object.entries(requirementsByCategory).length > 0 ? (
          Object.entries(requirementsByCategory).map(([category, categoryRequirements]: [string, any[]]) => (
          <Card key={category}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 capitalize">
                {category === 'clinical_field_hours' && <Clock className="h-5 w-5 text-blue-600" />}
                {category === 'capstone' && <GraduationCap className="h-5 w-5 text-purple-600" />}
                {category === 'patient_assessment_age' && <Users className="h-5 w-5 text-green-600" />}
                {category === 'patient_assessment_pathology' && <Stethoscope className="h-5 w-5 text-orange-600" />}
                {category === 'skills' && <Activity className="h-5 w-5 text-indigo-600" />}
                {category.replace(/_/g, ' ')}
              </CardTitle>
              <CardDescription>
                {categoryRequirements.filter(r => r.isComplete).length} of {categoryRequirements.length} requirements completed
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {categoryRequirements.map((requirement: any) => (
                  <div key={requirement.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-medium capitalize">
                          {requirement.subcategory.replace(/_/g, ' ')}
                        </span>
                        {requirement.isComplete && (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        )}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {requirement.completed} / {requirement.requiredTotal}
                      </div>
                    </div>
                    <Progress 
                      value={requirement.percentage} 
                      className="h-2"
                      style={{
                        '--progress-color': requirement.isComplete ? 'rgb(34 197 94)' : 'rgb(59 130 246)'
                      } as any}
                    />
                    {requirement.remaining > 0 && (
                      <p className="text-xs text-muted-foreground">
                        {requirement.remaining} more needed
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5" />
                No Requirements Found
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-center text-muted-foreground py-8">
                No requirements have been configured for your certification level yet. 
                Contact your instructor to set up the required skills and assessments.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              <Link href="/student-my-shifts">
                <Button variant="outline" className="w-full justify-between h-auto p-3">
                  <div className="flex items-center space-x-3">
                    <Calendar className="h-5 w-5 text-blue-600" />
                    <span className="font-medium">My Shifts</span>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </Button>
              </Link>
              
              <Link href="/pcr-form">
                <Button variant="outline" className="w-full justify-between h-auto p-3">
                  <div className="flex items-center space-x-3">
                    <FileText className="h-5 w-5 text-purple-600" />
                    <span className="font-medium">Submit PCR</span>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </Button>
              </Link>
              
              <Link href="/isolated-skills-form">
                <Button variant="outline" className="w-full justify-between h-auto p-3">
                  <div className="flex items-center space-x-3">
                    <ClipboardCheck className="h-5 w-5 text-green-600" />
                    <span className="font-medium">Skills Eval</span>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </Button>
              </Link>
              
              <Link href="/student-progress">
                <Button variant="outline" className="w-full justify-between h-auto p-3">
                  <div className="flex items-center space-x-3">
                    <TrendingUp className="h-5 w-5 text-orange-600" />
                    <span className="font-medium">Detailed Progress</span>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}