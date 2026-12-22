import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import type { RecentLabEvaluation } from "@shared/labEvaluations";
import { isPastLab, useLabSessions, useLabSignup } from "@/hooks/use-lab-sessions";
import { ColorPage, PageSection } from "@/components/layout/color-page";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, 
  Clock,
  Users,
  CheckCircle
} from "lucide-react";
import { format, parseISO } from "date-fns";

export default function InstructorDashboard() {
  const { data: labSessions = [] } = useLabSessions();
  const { isMine, signUp } = useLabSignup();

  const upcomingLabs = labSessions.filter(session => !isPastLab(session));
  const upcomingShifts = upcomingLabs.filter(isMine);
  const shiftsNeedingInstructors = upcomingLabs.filter(session => session.instructors.length === 0);

  const recent = useQuery<RecentLabEvaluation[]>({
    queryKey: ["/api/instructor/recent-evaluations"],
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });

  return (
    <ColorPage dashboard title="Instructor Dashboard" description="Manage your upcoming shifts and track student progress">
      {/* Three Main Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        
        {/* 1. Upcoming Shifts */}
        <PageSection icon={Calendar} color="blue" title="Upcoming Shifts" hint="Your scheduled lab sessions">
            <div className="space-y-3">
              {upcomingShifts.length > 0 ? (
                upcomingShifts.slice(0, 3).map((shift) => (
                  <div key={shift.id} className="p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium">{shift.cohortName ?? shift.title}</h4>
                        <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          {format(parseISO(shift.date), "MMM d")} • {shift.startTime}-{shift.endTime}
                        </div>
                      </div>
                      <Badge variant="outline" className="bg-slate-50 text-navy-900 border-slate-200">
                        Confirmed
                      </Badge>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground py-4">No upcoming shifts scheduled</p>
              )}
            </div>
        </PageSection>

        {/* 2. Open Shifts That Need Instructors */}
        <PageSection icon={Users} color="orange" title="Open Shifts" hint="Lab sessions needing instructors">
            <div className="space-y-3">
              {shiftsNeedingInstructors.length > 0 ? (
                shiftsNeedingInstructors.slice(0, 3).map((shift) => (
                  <div key={shift.id} className="p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium">{shift.cohortName ?? shift.title}</h4>
                        <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          {format(parseISO(shift.date), "MMM d")} • {shift.startTime}-{shift.endTime}
                        </div>
                      </div>
                      <Button size="sm" variant="outline" disabled={signUp.isPending} onClick={() => signUp.mutate(shift.id)}>
                        Sign Up
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground py-4">All shifts are covered</p>
              )}
              {shiftsNeedingInstructors.length > 3 && (
                <p className="text-xs text-muted-foreground pt-2">
                  +{shiftsNeedingInstructors.length - 3} more available
                </p>
              )}
            </div>
        </PageSection>

        {/* 3. Recently Completed Assessments */}
        <PageSection icon={CheckCircle} color="green" title="Recent Assessments" hint="Your latest lab evaluations">
          <div className="space-y-3">
            {recent.isError && <p className="text-sm text-destructive">Your evaluations could not be loaded.</p>}
            {recent.data?.length === 0 && (
              <p className="text-sm text-muted-foreground py-4">You haven't evaluated any students yet</p>
            )}
            {recent.data?.map(evaluation => {
              const failed = evaluation.result === "unsuccessful";
              const row = (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="font-medium">{evaluation.studentName}</h4>
                    <p className="text-sm text-muted-foreground">{evaluation.name}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs">{evaluation.cohortName}</Badge>
                      {evaluation.labDate && (
                        <span className="text-xs text-muted-foreground">{format(parseISO(evaluation.labDate), "MMM d")}</span>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className={`text-sm font-medium ${failed ? "text-red-600" : "text-green-600"}`}>
                      {failed ? "Unsuccessful" : "Successful"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {evaluation.reviewStatus === "declined" ? "You declined it" : evaluation.type === "simulation" ? "Simulation" : "Skill"}
                    </div>
                  </div>
                </div>
              );
              const look = "block p-3 border rounded-lg";
              return evaluation.labSessionId ? (
                <Link key={evaluation.id} href={`/instructor-lab-form?session=${evaluation.labSessionId}`} className={`${look} hover:bg-muted/50 transition-colors`}>
                  {row}
                </Link>
              ) : (
                <div key={evaluation.id} className={look}>{row}</div>
              );
            })}
          </div>
        </PageSection>
      </div>
    </ColorPage>
  );
}