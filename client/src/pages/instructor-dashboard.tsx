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

  // Mock recent assessments data
  const recentAssessments = [
    {
      id: "assessment-1",
      studentName: "Sarah Johnson",
      skillName: "IV Access",
      cohort: "EMT",
      completedDate: "2025-08-09",
      status: "completed",
      score: "95%"
    },
    {
      id: "assessment-2", 
      studentName: "Mike Chen",
      skillName: "Airway Management",
      cohort: "AEMT",
      completedDate: "2025-08-08", 
      status: "completed",
      score: "88%"
    },
    {
      id: "assessment-3",
      studentName: "Jessica Brown", 
      skillName: "Medication Administration",
      cohort: "Paramedic",
      completedDate: "2025-08-07",
      status: "completed", 
      score: "92%"
    }
  ];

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
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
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
        <PageSection icon={CheckCircle} color="green" title="Recent Assessments" hint="Recently completed student evaluations">
            <div className="space-y-3">
              {recentAssessments.map((assessment) => (
                <div key={assessment.id} className="p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium">{assessment.studentName}</h4>
                      <p className="text-sm text-muted-foreground">{assessment.skillName}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {assessment.cohort}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(assessment.completedDate), "MMM d")}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-green-600">{assessment.score}</div>
                      <div className="text-xs text-muted-foreground">Completed</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
        </PageSection>
      </div>
    </ColorPage>
  );
}