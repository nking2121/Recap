import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Clock,
  CheckCircle,
  Calendar,
  Activity,
  TrendingUp,
  MapPin,
  Bell,
  Building2,
  Timer,
  ClipboardCheck,
  FileText,
  ArrowRight,
  Stethoscope,
  Lock,
} from "lucide-react";
import { Link } from "wouter";
import { format, addHours, isAfter, differenceInHours, differenceInMinutes } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import PCRForm from "@/components/forms/pcr-form";
import PreceptorEvaluationForm from "@/pages/preceptor-evaluation-form";

export default function StudentDashboard() {
  const [pcrModalShiftId, setPcrModalShiftId] = useState<string | null>(null);
  const [evalModalScheduledShiftId, setEvalModalScheduledShiftId] = useState<string | null>(null);

  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const studentId = user?.id;

  // Fetch student's cohorts
  const { data: studentCohorts = [] } = useQuery({
    queryKey: ["/api/cohort-students/student", studentId],
    queryFn: async () => {
      try {
        const response = await fetch(`/api/cohort-students/student/${studentId}`);
        if (response.ok) return response.json();
        const enrollResponse = await fetch(`/api/current-enrollments/student/${studentId}`);
        if (enrollResponse.ok) return enrollResponse.json();
        try {
          const cohortResponse = await fetch(`/api/students/${studentId}/cohort`);
          if (cohortResponse.ok) {
            const cohortData = await cohortResponse.json();
            return [cohortData];
          }
        } catch {}
        return [];
      } catch {
        return [];
      }
    },
    enabled: !!studentId,
  });

  const activeCohort = studentCohorts.find((sc: any) => sc.status === "active") ||
                       studentCohorts.find((sc: any) => sc.status === "enrolled") ||
                       studentCohorts[0] ||
                       { cohortId: "cohort-paramedic-001", status: "active" };

  // Fetch student's completions for stats
  const { data: studentCompletions = [] } = useQuery({
    queryKey: ["/api/students", studentId, "completions", activeCohort?.cohortId],
    queryFn: async () => {
      if (!activeCohort?.cohortId) return [];
      const response = await fetch(`/api/students/${studentId}/completions?cohortId=${activeCohort.cohortId}`);
      if (!response.ok) return [];
      const data = await response.json();
      return data.completions || [];
    },
    enabled: !!studentId && !!activeCohort?.cohortId,
  });

  // Fetch cohort requirements
  const { data: requirements = [] } = useQuery({
    queryKey: ["/api/cohorts", activeCohort?.cohortId, "requirements"],
    queryFn: async () => {
      if (!activeCohort?.cohortId) return [];
      try {
        const res = await fetch(`/api/cohorts/${activeCohort.cohortId}/requirements`);
        return res.ok ? res.json() : [];
      } catch {
        return [];
      }
    },
    enabled: !!activeCohort?.cohortId,
  });

  // Fetch student progress summary for hours
  const { data: progressSummary } = useQuery({
    queryKey: ["/api/students", studentId, "progress", activeCohort?.cohortId],
    queryFn: async () => {
      if (!studentId || !activeCohort?.cohortId) return null;
      try {
        const res = await fetch(`/api/students/${studentId}/progress?cohortId=${activeCohort.cohortId}`);
        return res.ok ? res.json() : null;
      } catch {
        return null;
      }
    },
    enabled: !!studentId && !!activeCohort?.cohortId,
  });

  // Fetch upcoming/all shifts for student
  const { data: upcomingShifts = [] } = useQuery({
    queryKey: ["/api/shifts/student", studentId],
    // The clinical coordinator can update units and times, so always load the latest
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });

  // Fetch PCR settings
  const { data: pcrSettings } = useQuery({
    queryKey: ["/api/pcr-settings"],
    queryFn: () => fetch("/api/pcr-settings").then(res => res.json()),
  });

  // Calculate requirements progress
  const requirementsProgress = requirements.map((requirement: any) => {
    const matchingCompletions = studentCompletions.filter((c: any) =>
      c.category === requirement.category && c.subcategory === requirement.subcategory
    );
    const completed = matchingCompletions.reduce((sum: number, c: any) => sum + (c.quantity || 1), 0);
    const percentage = requirement.requiredTotal > 0 ? Math.min(100, (completed / requirement.requiredTotal) * 100) : 0;
    return {
      ...requirement,
      completed,
      percentage,
      isComplete: completed >= requirement.requiredTotal,
      remaining: Math.max(0, requirement.requiredTotal - completed),
    };
  });

  const totalRequirements = requirements.length;
  const completedRequirements = requirementsProgress.filter((r: any) => r.isComplete).length;
  const overallProgressPct = totalRequirements > 0
    ? Math.round((completedRequirements / totalRequirements) * 100)
    : 0;

  // Experience hours from progress summary
  const clinicalHoursCompleted = progressSummary?.hours?.totalHours ?? 0;
  const clinicalHoursRequired = (requirements as any[])
    .filter((r: any) => r.category === 'hours')
    .reduce((sum: number, r: any) => sum + (r.requiredTotal || 0), 0);

  // Patient contacts from progress summary
  const patientContactsCompleted = progressSummary?.patientContacts?.totalPatientContacts ?? 0;
  const patientContactsRequired = (requirements as any[])
    .filter((r: any) => r.category === 'patient_assessment_age' || r.category === 'patient_assessment_pathology')
    .reduce((sum: number, r: any) => sum + (r.requiredTotal || 0), 0);

  // Cohort display info
  const cohortName = activeCohort?.cohort?.name || activeCohort?.cohortName || activeCohort?.name || "EMS Program";
  const cohortLevel = (activeCohort?.cohort?.studentLevel || activeCohort?.studentLevel || user?.studentLevel || "PARAMEDIC").toUpperCase();
  const cohortPhase = activeCohort?.cohort?.phase || "Clinical Rotations";

  // Read "2026-12-16" as that day here; new Date() alone reads it as UTC and shows the day before
  const parseShiftDate = (date: string) => {
    const [year, month, day] = date.split("T")[0].split("-").map(Number);
    return new Date(year, month - 1, day);
  };

  // Upcoming shifts: not completed, sorted by date
  const now = new Date();
  const upcomingShiftsFiltered = (upcomingShifts as any[])
    .filter((item: any) => {
      if (item?.status === "completed") return false;
      const shift = item?.shift || item;
      if (!shift?.date) return false;
      return parseShiftDate(shift.date) >= new Date(now.toDateString()); // on or after today
    })
    .sort((a: any, b: any) => {
      const dateA = new Date((a?.shift || a)?.date || 0);
      const dateB = new Date((b?.shift || b)?.date || 0);
      return dateA.getTime() - dateB.getTime();
    })
    .slice(0, 7);

  // Documentation countdown calculation
  const getDocumentationCountdown = (item: any) => {
    const shift = item?.shift || item;
    if (!pcrSettings?.enabled) return null;
    if (!shift?.date || !shift?.endTime) return null;

    // Show locked shifts
    if (item.documentationLocked) {
      return {
        shift,
        scheduledShiftId: item.id,
        documentationLocked: true,
        deadline: new Date(),
        hoursRemaining: 0,
        minutesRemaining: 0,
        totalMinutes: 0,
        urgency: "medium" as const,
        isOverdue: false,
      };
    }

    const shiftEndDateTime = parseShiftDate(shift.date);
    const [hours, minutes] = shift.endTime.split(':');
    shiftEndDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    // Overnight shifts end the next day
    if (shift.startTime && shift.endTime <= shift.startTime) shiftEndDateTime.setDate(shiftEndDateTime.getDate() + 1);

    let deadlineHours = 48;
    let noLimit = false;
    switch (pcrSettings.timeLimit) {
      case "24": deadlineHours = 24; break;
      case "48": deadlineHours = 48; break;
      case "72": deadlineHours = 72; break;
      case "no_limit": noLimit = true; break;
    }

    if (noLimit) {
      return {
        shift,
        scheduledShiftId: item.id,
        documentationLocked: false,
        deadline: new Date(9999, 11, 31),
        hoursRemaining: 0,
        minutesRemaining: 0,
        totalMinutes: 999999,
        urgency: "medium" as const,
        isOverdue: false,
      };
    }

    const deadline = addHours(shiftEndDateTime, deadlineHours);

    // Past deadline = shift was auto-locked by the system; skip (will show via documentationLocked path)
    if (isAfter(now, deadline)) return null;

    const hoursRemaining = differenceInHours(deadline, now);
    const minutesRemaining = differenceInMinutes(deadline, now) % 60;

    return {
      shift,
      scheduledShiftId: item.id,
      documentationLocked: item.documentationLocked ?? false,
      deadline,
      hoursRemaining,
      minutesRemaining,
      totalMinutes: differenceInMinutes(deadline, now),
      urgency: hoursRemaining < 6 ? "critical" : hoursRemaining < 24 ? "high" : "medium",
      isOverdue: false,
    };
  };

  useEffect(() => {
    const interval = setInterval(() => {}, 60000);
    return () => clearInterval(interval);
  }, []);

  // Past shifts: date on or before today, sorted most recent first
  const pastShifts = (upcomingShifts as any[])
    .filter((item: any) => {
      const shift = item?.shift || item;
      if (!shift?.date) return false;
      return parseShiftDate(shift.date) <= new Date(now.toDateString());
    })
    .sort((a: any, b: any) => {
      const dateA = new Date((a?.shift || a)?.date || 0);
      const dateB = new Date((b?.shift || b)?.date || 0);
      return dateB.getTime() - dateA.getTime(); // most recent first
    });

  const mostRecentShift = pastShifts[0];
  const openPastShifts = pastShifts.filter((item: any) => !item.documentationLocked);

  // Show all open shifts + always include most recent shift (even if locked)
  const shiftsForCountdown = [...openPastShifts];
  if (mostRecentShift && !shiftsForCountdown.find((s: any) => s.id === mostRecentShift.id)) {
    shiftsForCountdown.push(mostRecentShift);
  }

  const activeCountdowns = (shiftsForCountdown
    .map(getDocumentationCountdown)
    .filter(Boolean) as NonNullable<ReturnType<typeof getDocumentationCountdown>>[])
    .sort((a, b) => {
      // Locked shifts go to the bottom
      if (a.documentationLocked && !b.documentationLocked) return 1;
      if (!a.documentationLocked && b.documentationLocked) return -1;
      // Overdue unlocked shifts come before active countdowns
      if (a.isOverdue && !b.isOverdue) return -1;
      if (!a.isOverdue && b.isOverdue) return 1;
      // Active: sort by most urgent first (fewest minutes remaining)
      return a.totalMinutes - b.totalMinutes;
    });

  // Lock documentation mutation
  const lockDocumentationMutation = useMutation({
    mutationFn: async ({ scheduledShiftId, locked }: { scheduledShiftId: string; locked: boolean }) =>
      apiRequest("PATCH", `/api/scheduled-shifts/${scheduledShiftId}/lock`, { locked }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/student", studentId] });
      toast({
        title: variables.locked ? "Documentation Locked" : "Documentation Unlocked",
        description: variables.locked
          ? "This shift's documentation has been marked complete."
          : "Documentation has been reopened.",
      });
    },
    onError: () => {
      toast({ title: "Error", description: "Could not update lock status.", variant: "destructive" });
    },
  });

  // Documentation countdown card
  const DocumentationCountdownCard = ({ countdown }: { countdown: any }) => {
    const { shift, scheduledShiftId, hoursRemaining, minutesRemaining, urgency, deadline, totalMinutes, documentationLocked, isOverdue } = countdown;
    const totalDeadlineMinutes = pcrSettings?.timeLimit === "24" ? 1440 :
                                 pcrSettings?.timeLimit === "48" ? 2880 :
                                 pcrSettings?.timeLimit === "72" ? 4320 : 2880;
    const timeElapsed = totalDeadlineMinutes - totalMinutes;
    const progressPercentage = Math.max(0, Math.min(100, (timeElapsed / totalDeadlineMinutes) * 100));
    const isUrgent = urgency === "critical" || urgency === "high";
    const isLocked = documentationLocked;

    const borderColor = isLocked ? "border-green-500" : isUrgent ? "border-orange-500" : "border-blue-500";
    const bgColor = isLocked ? "bg-green-50 dark:bg-green-950/20" : isUrgent ? "bg-orange-50 dark:bg-orange-950/20" : "bg-blue-50 dark:bg-blue-950/20";
    const progressBg = isLocked ? "bg-green-500" : isUrgent ? "bg-orange-500" : "bg-blue-500";

    const isLocking = lockDocumentationMutation.isPending &&
      (lockDocumentationMutation.variables as any)?.scheduledShiftId === scheduledShiftId;

    return (
      <div className={`p-4 rounded-lg border-l-4 ${borderColor} ${bgColor}`}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Timer className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-sm text-muted-foreground font-medium">{shift.title}</span>
          </div>
          {isLocked && (
            <Badge className="text-xs bg-green-100 text-green-800 border-green-300">
              <Lock className="h-3 w-3 mr-1" />
              Locked
            </Badge>
          )}
        </div>

        {isLocked ? (
          <div className="mb-3">
            <p className="text-sm font-semibold text-green-700 dark:text-green-400 flex items-center gap-1.5">
              <CheckCircle className="h-4 w-4" />
              Documentation complete
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">{shift.location}</p>
          </div>
        ) : (
          <div className="flex justify-between items-start mb-3">
            <div>
              <p className="text-xl font-bold">
                {hoursRemaining > 0 && `${hoursRemaining}h `}{minutesRemaining}m left
              </p>
              <p className="text-xs text-muted-foreground">Until documentation closes</p>
            </div>
            <div className="text-right text-xs text-muted-foreground max-w-[120px]">
              <p>Due: {format(deadline, "MMM d, h:mm a")}</p>
              <p>{shift.location}</p>
            </div>
          </div>
        )}

        <div className="w-full bg-muted rounded-full h-2 mb-3 overflow-hidden">
          <div
            className={`${progressBg} h-2 rounded-full transition-all`}
            style={{ width: isLocked ? "100%" : `${progressPercentage}%` }}
          />
        </div>

        {isLocked ? (
          <div className="flex items-center justify-center gap-1.5 text-xs text-purple-600 dark:text-purple-400 py-1">
            <Lock className="h-3.5 w-3.5" />
            <span className="font-medium">Documentation locked — contact instructor to unlock</span>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="flex-1" onClick={() => setPcrModalShiftId(shift.id)}>
              <FileText className="h-3 w-3 mr-1.5" />
              Add PCR
            </Button>
            <Button size="sm" variant="outline" className="flex-1" onClick={() => setEvalModalScheduledShiftId(scheduledShiftId)}>
              <ClipboardCheck className="h-3 w-3 mr-1.5" />
              Log Skills
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="shrink-0 text-muted-foreground hover:text-green-700 hover:border-green-500"
              onClick={() => lockDocumentationMutation.mutate({ scheduledShiftId, locked: true })}
              disabled={isLocking}
              title="Lock documentation as complete"
            >
              <Lock className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>
    );
  };

  // PCR submit mutation
  const pcrSubmitMutation = useMutation({
    mutationFn: async (data: any) => {
      const payload = { ...data, studentId, shiftId: pcrModalShiftId };
      return apiRequest("POST", "/api/patient-care-reports", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/patient-care-reports"] });
      if (studentId) {
        queryClient.invalidateQueries({ queryKey: ["/api/students", studentId, "completions"] });
      }
      toast({ title: "Success", description: "PCR submitted successfully" });
      setPcrModalShiftId(null);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save PCR. Please try again.", variant: "destructive" });
    },
  });

  const getShiftIcon = (item: any) => {
    const shift = item?.shift || item;
    const title = (shift?.title || "").toLowerCase();
    if (title.includes("field") || title.includes("ambulance") || title.includes("ems")) {
      return <Activity className="h-4 w-4 text-orange-600" />;
    }
    if (title.includes("ed") || title.includes("emergency dept")) {
      return <Stethoscope className="h-4 w-4 text-red-600" />;
    }
    return <Building2 className="h-4 w-4 text-blue-600" />;
  };

  const userInitials = user?.name?.split(' ')?.map((n: string) => n[0])?.join('')?.slice(0, 2)?.toUpperCase() || "ST";

  return (
    <>
      {/* PCR Modal */}
      <Dialog open={!!pcrModalShiftId} onOpenChange={(open) => { if (!open) setPcrModalShiftId(null); }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Patient Care Report</DialogTitle>
          </DialogHeader>
          {pcrModalShiftId && (
            <PCRForm
              onSubmit={(data) => pcrSubmitMutation.mutate(data)}
              onCancel={() => setPcrModalShiftId(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Shift Eval Modal */}
      <Dialog open={!!evalModalScheduledShiftId} onOpenChange={(open) => { if (!open) setEvalModalScheduledShiftId(null); }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Shift Evaluation</DialogTitle>
          </DialogHeader>
          {evalModalScheduledShiftId && (
            <PreceptorEvaluationForm
              shiftId={evalModalScheduledShiftId}
              onSuccess={() => setEvalModalScheduledShiftId(null)}
              onCancel={() => setEvalModalScheduledShiftId(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <div className="container mx-auto p-6 space-y-6">
        {/* Welcome Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Avatar className="h-14 w-14">
              <AvatarFallback className="text-lg font-semibold">{userInitials}</AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-3xl font-bold">Welcome back, {user?.name || "Student"}!</h1>
              <p className="text-muted-foreground text-sm mt-0.5">{cohortName} • {cohortPhase}</p>
              <div className="flex gap-2 mt-1.5">
                <Badge className="text-xs uppercase tracking-wide">{cohortLevel}</Badge>
                <Badge variant="outline" className="text-xs">{activeCohort?.status || "active"}</Badge>
              </div>
            </div>
          </div>
          <Button variant="outline" size="sm">
            <Bell className="h-4 w-4 mr-2" />
            Notifications
          </Button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Overall Progress */}
          <Card>
            <CardContent className="pt-5 pb-5">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <p className="text-sm text-muted-foreground mb-1">Overall Progress</p>
                  <p className="text-4xl font-bold">{overallProgressPct}%</p>
                  <Progress value={overallProgressPct} className="mt-3 h-2 w-36" />
                </div>
                <TrendingUp className="h-7 w-7 text-green-500 mt-1" />
              </div>
            </CardContent>
          </Card>

          {/* Experience Hours */}
          <Card>
            <CardContent className="pt-5 pb-5">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Experience Hours</p>
                  <p className="text-4xl font-bold">{clinicalHoursCompleted}</p>
                  {clinicalHoursRequired > 0 && (
                    <p className="text-sm text-muted-foreground mt-1">of {clinicalHoursRequired} required</p>
                  )}
                </div>
                <Clock className="h-7 w-7 text-blue-500 mt-1" />
              </div>
            </CardContent>
          </Card>

          {/* Patient Contacts */}
          <Card>
            <CardContent className="pt-5 pb-5">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Patient Contacts</p>
                  <p className="text-4xl font-bold">{patientContactsCompleted}</p>
                  {patientContactsRequired > 0 && (
                    <p className="text-sm text-muted-foreground mt-1">of {patientContactsRequired} required</p>
                  )}
                </div>
                <CheckCircle className="h-7 w-7 text-green-500 mt-1" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Two-column layout: Upcoming Shifts + Documentation Countdown */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Upcoming Shifts — wider left column */}
          <div className="lg:col-span-3">
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Upcoming Shifts
                </CardTitle>
                <CardDescription>Your schedule for the next 7 days</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {upcomingShiftsFiltered.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No upcoming shifts scheduled.{" "}
                    <Link href="/student-my-shifts" className="underline">
                      View all shifts
                    </Link>
                  </p>
                ) : (
                  upcomingShiftsFiltered.map((item: any) => {
                    const shift = item?.shift || item;
                    return (
                      <div
                        key={item.id || shift.id}
                        className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-muted rounded-lg shrink-0">
                            {getShiftIcon(item)}
                          </div>
                          <div>
                            <p className="font-medium">{shift.title}</p>
                            <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                              <Calendar className="h-3 w-3" />
                              {shift.date
                                ? format(parseShiftDate(shift.date), "MMM d, yyyy")
                                : "—"}
                              {shift.startTime && shift.endTime && (
                                <> • {shift.startTime} - {shift.endTime}</>
                              )}
                            </p>
                            {item.assignedUnit ? (
                              <p className="text-sm font-medium mt-0.5">Unit: {item.assignedUnit}</p>
                            ) : shift.shiftType !== "lab" && (
                              <p className="text-sm text-amber-700 mt-0.5">Unit not confirmed yet</p>
                            )}
                            {shift.location && (
                              <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                                <MapPin className="h-3 w-3" />
                                {shift.location}
                              </p>
                            )}
                          </div>
                        </div>
                        <Link href="/student-my-shifts">
                          <Button variant="outline" size="sm">
                            View Shift
                          </Button>
                        </Link>
                      </div>
                    );
                  })
                )}
                {upcomingShiftsFiltered.length > 0 && (
                  <Link href="/student-my-shifts">
                    <Button variant="ghost" size="sm" className="w-full mt-2">
                      View all shifts
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  </Link>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Documentation Countdown — narrower right column */}
          <div className="lg:col-span-2">
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Timer className="h-5 w-5" />
                  Documentation Countdown
                </CardTitle>
                <CardDescription>Time remaining to complete shift documentation</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {activeCountdowns.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No pending documentation.
                  </p>
                ) : (
                  activeCountdowns.map((countdown: any, index: number) => (
                    <DocumentationCountdownCard key={countdown.shift.id || index} countdown={countdown} />
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
