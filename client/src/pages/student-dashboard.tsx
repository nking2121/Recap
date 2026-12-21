import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ColorPage, PageSection, StatCard } from "@/components/layout/color-page";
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
import { format, differenceInMinutes } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { DEFAULT_PCR_POLICY, documentationStatus, siteAssignsUnits, type PcrPolicy } from "@shared/shiftPolicies";
import { formatMoment, shiftEnd } from "@shared/shiftTimes";
import { completedTotal, useStateForm, type RequiredItem } from "@/hooks/use-state-form";
import PCRForm from "@/components/forms/pcr-form";
import { PCRViewDialog } from "@/components/pcr/pcr-view-dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { EvaluationQrDialog } from "@/components/evaluations/evaluation-qr-dialog";

export default function StudentDashboard() {
  const [pcrModalShift, setPcrModalShift] = useState<{ id: string; shiftType: string } | null>(null);
  const [evalModalScheduledShiftId, setEvalModalScheduledShiftId] = useState<string | null>(null);

  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const studentId = user?.id;

  // The cohort the student is in now
  const { data: enrollments = [] } = useQuery<{ cohortId: string; cohortName: string | null; certificationLevel: string | null; status: string }[]>({
    queryKey: [`/api/cohort-students/student/${studentId}`],
    enabled: !!studentId,
  });
  const activeCohort = enrollments[0];
  const cohortId = activeCohort?.cohortId;

  // The same requirements and totals as My Progress, so the two pages always agree
  const { data: stateForm } = useStateForm({ cohortId });
  const { data: progress } = useQuery<Record<string, unknown>>({
    queryKey: [`/api/students/${studentId}/progress?cohortId=${cohortId}`],
    enabled: !!studentId && !!cohortId,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });

  // Admin feedback on PCR narratives; new feedback is what the Notifications button counts
  const { data: pcrFeedback = [] } = useQuery<any[]>({
    queryKey: [`/api/students/${studentId}/pcr-feedback`],
    enabled: !!studentId,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });
  const unreadFeedback = pcrFeedback.filter(f => !f.reviewSeenAt);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [feedbackPcr, setFeedbackPcr] = useState<any>(null);

  // Fetch upcoming/all shifts for student
  const { data: upcomingShifts = [] } = useQuery({
    queryKey: ["/api/shifts/student", studentId],
    // The clinical coordinator can update units and times, so always load the latest
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });

  // Fetch PCR settings
  const { data: pcrSettings } = useQuery<PcrPolicy>({
    queryKey: ["/api/pcr-settings"],
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });

  const formItems = stateForm?.sections.flatMap(section => section.items) ?? [];
  const totalItem = (key: string) => formItems.find(item => item.progress.length === 1 && item.progress[0] === key);
  const done = (item: RequiredItem | undefined) => (item && progress ? completedTotal(item, progress) ?? 0 : 0);
  const hoursItem = totalItem("totalHours");
  const contactsItem = totalItem("totalPatientContacts");

  // Each requirement counts the same, however large its total. Doing more of one doesn't make up for another.
  const required = formItems.filter(item => item.requiredTotal > 0 && !item.copied && item.progress.length > 0);
  const overallProgressPct = required.length > 0 && progress
    ? Math.floor(100 * required.reduce((sum, item) => sum + Math.min(1, done(item) / item.requiredTotal), 0) / required.length)
    : 0;

  const LEVEL_NAMES: Record<string, string> = { emr: "EMR", emt: "EMT", aemt: "AEMT", paramedic: "Paramedic" };
  const cohortName = activeCohort?.cohortName ?? "Not in a cohort";
  const cohortLevel = LEVEL_NAMES[activeCohort?.certificationLevel ?? ""] ?? activeCohort?.certificationLevel;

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
    if (!shift?.date || !shift?.startTime || !shift?.endTime) return null;
    const { state, deadline } = documentationStatus(pcrSettings ?? DEFAULT_PCR_POLICY, shift, item);
    if (state === "awaiting-approval" || state === "upcoming" || state === "closed") return null;

    const isLocked = state === "locked";
    const minutesLeft = deadline && !isLocked ? differenceInMinutes(deadline, now) : 0;
    const hoursRemaining = Math.floor(minutesLeft / 60);
    return {
      shift,
      scheduledShiftId: item.id,
      documentationLocked: isLocked,
      deadline,
      opened: shiftEnd(shift),
      hoursRemaining,
      minutesRemaining: minutesLeft % 60,
      // Shifts with no time limit come after the ones that are closing
      totalMinutes: deadline ? minutesLeft : Infinity,
      urgency: !deadline ? "medium" : hoursRemaining < 6 ? "critical" : hoursRemaining < 24 ? "high" : "medium",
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
      // Active: sort by most urgent first (fewest minutes remaining)
      return a.totalMinutes === b.totalMinutes ? 0 : a.totalMinutes - b.totalMinutes;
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
    const { shift, scheduledShiftId, hoursRemaining, minutesRemaining, urgency, deadline, opened, totalMinutes, documentationLocked } = countdown;
    const totalDeadlineMinutes = deadline ? differenceInMinutes(deadline, opened) : 0;
    const progressPercentage = deadline
      ? Math.max(0, Math.min(100, ((totalDeadlineMinutes - totalMinutes) / totalDeadlineMinutes) * 100))
      : 0;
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
                {deadline ? <>{hoursRemaining > 0 && `${hoursRemaining}h `}{minutesRemaining}m left</> : "No time limit"}
              </p>
              <p className="text-xs text-muted-foreground">{deadline ? "Until documentation closes" : "Documentation stays open"}</p>
            </div>
            <div className="text-right text-xs text-muted-foreground max-w-[120px]">
              {deadline && <p>Due: {formatMoment(deadline)}</p>}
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
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" className="flex-1 gap-0 px-2" onClick={() => setPcrModalShift(shift)}>
              <FileText className="h-3 w-3 mr-1.5" />
              Add PCR
            </Button>
            <Button size="sm" variant="outline" className="flex-1 gap-0 px-2" onClick={() => setEvalModalScheduledShiftId(scheduledShiftId)}>
              <ClipboardCheck className="h-3 w-3 mr-1.5" />
              Get Evaluation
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
      const payload = { ...data, studentId, shiftId: pcrModalShift?.id };
      return apiRequest("POST", "/api/patient-care-reports", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/patient-care-reports"] });
      if (studentId) {
        queryClient.invalidateQueries({ queryKey: ["/api/students", studentId, "completions"] });
      }
      toast({ title: "Success", description: "PCR submitted successfully" });
      setPcrModalShift(null);
    },
    onError: (error: Error) => {
      toast({ title: "PCR Not Saved", description: errorMessage(error), variant: "destructive" });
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
      <Dialog open={!!pcrModalShift} onOpenChange={(open) => { if (!open) setPcrModalShift(null); }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto border-slate-700 bg-slate-800 [&>button]:text-white">
          <DialogHeader>
            <DialogTitle className="text-white">New Patient Care Report</DialogTitle>
          </DialogHeader>
          {pcrModalShift && (
            <PCRForm
              onSubmit={(data) => pcrSubmitMutation.mutate(data)}
              onCancel={() => setPcrModalShift(null)}
              isSubmitting={pcrSubmitMutation.isPending}
              shiftType={pcrModalShift.shiftType}
            />
          )}
        </DialogContent>
      </Dialog>

      {feedbackPcr && (
        <PCRViewDialog pcr={feedbackPcr} shiftType={feedbackPcr.shiftType} onClose={() => setFeedbackPcr(null)} />
      )}

      {evalModalScheduledShiftId && studentId && (
        <EvaluationQrDialog
          scheduledShiftId={evalModalScheduledShiftId}
          studentId={studentId}
          onClose={() => setEvalModalScheduledShiftId(null)}
        />
      )}

      <ColorPage
        dashboard
        media={
          <Avatar className="h-14 w-14">
            <AvatarFallback className="text-lg font-semibold">{userInitials}</AvatarFallback>
          </Avatar>
        }
        title={`Welcome back, ${user?.name || "Student"}!`}
        description={
          <>
            <p className="text-sm mt-0.5">{cohortName}</p>
            {cohortLevel && (
              <div className="flex gap-2 mt-1.5">
                <Badge className="text-xs uppercase tracking-wide">{cohortLevel}</Badge>
              </div>
            )}
          </>
        }
        action={
          <Popover open={notificationsOpen} onOpenChange={setNotificationsOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="relative">
                <Bell className="h-4 w-4 mr-2" />
                Notifications
                {unreadFeedback.length > 0 && (
                  <span className="ml-2 rounded-full bg-amber-500 text-white text-xs font-semibold min-w-5 h-5 px-1.5 inline-flex items-center justify-center"
                    aria-label={`${unreadFeedback.length} new`}>
                    {unreadFeedback.length}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-96 p-0">
              <div className="px-4 py-3 border-b">
                <p className="font-semibold text-sm">PCR Narrative Feedback</p>
                <p className="text-xs text-muted-foreground">Notes from your program on how to improve your narratives</p>
              </div>
              <div className="max-h-96 overflow-y-auto">
                {pcrFeedback.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">No feedback yet.</p>
                ) : pcrFeedback.map((f: any) => (
                  <button key={f.id} onClick={() => { setNotificationsOpen(false); setFeedbackPcr(f); }}
                    className={`w-full text-left px-4 py-3 border-b last:border-b-0 hover:bg-muted/50 transition-colors ${f.reviewSeenAt ? "" : "bg-amber-50"}`}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium truncate">{f.shiftTitle}</p>
                      {!f.reviewSeenAt && <Badge className="text-xs bg-amber-500 text-white hover:bg-amber-500 shrink-0">New</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {f.shiftDate ? format(parseShiftDate(f.shiftDate), "MMM d, yyyy") : ""}
                      {f.chiefComplaint ? ` • ${f.chiefComplaint}` : ""}
                    </p>
                    <p className="text-xs mt-1 line-clamp-2">{f.reviewNotes}</p>
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        }
      >
        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard icon={TrendingUp} label="Overall Progress" value={`${overallProgressPct}%`} color="green">
            <p className="text-sm text-muted-foreground mt-1">across {required.length} requirements</p>
            <Progress value={overallProgressPct} className="mt-3 h-2 w-36" />
          </StatCard>
          <StatCard icon={Clock} label="Experience Hours" value={+done(hoursItem).toFixed(1)} color="blue">
            {!!hoursItem?.requiredTotal && <p className="text-sm text-muted-foreground mt-1">of {hoursItem.requiredTotal} required</p>}
          </StatCard>
          <StatCard icon={CheckCircle} label="Patient Contacts" value={done(contactsItem)} color="purple">
            {!!contactsItem?.requiredTotal && <p className="text-sm text-muted-foreground mt-1">of {contactsItem.requiredTotal} required</p>}
          </StatCard>
        </div>

        {/* Two-column layout: Upcoming Shifts + Documentation Countdown */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Upcoming Shifts — wider left column */}
          <div className="lg:col-span-3">
            <PageSection icon={Calendar} color="blue" title="Upcoming Shifts" hint="Your schedule for the next 7 days" className="space-y-3">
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
                            {item.status === "pending" ? (
                              <p className="text-sm text-amber-700 mt-0.5">Waiting for approval</p>
                            ) : item.assignedUnit ? (
                              <p className="text-sm font-medium mt-0.5">Unit: {item.assignedUnit}</p>
                            ) : siteAssignsUnits(shift.shiftType) && (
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
            </PageSection>
          </div>

          {/* Documentation Countdown — narrower right column */}
          <div className="lg:col-span-2">
            <PageSection icon={Timer} color="orange" title="Documentation Countdown" hint="Time remaining to complete shift documentation" className="space-y-3">
                {activeCountdowns.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No pending documentation.
                  </p>
                ) : (
                  activeCountdowns.map((countdown: any, index: number) => (
                    <DocumentationCountdownCard key={countdown.shift.id || index} countdown={countdown} />
                  ))
                )}
            </PageSection>
          </div>
        </div>
      </ColorPage>
    </>
  );
}
