import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, 
  Clock,
  MapPin,
  Users,
  GraduationCap,
  CheckCircle
} from "lucide-react";
import { format } from "date-fns";

export default function InstructorDashboard() {
  // Mock instructor ID - in real app this would come from authentication
  const instructorId = "current-instructor-id";

  // Fetch available lab sessions that need instructors
  const { data: openShifts = [] } = useQuery({
    queryKey: ["/api/lab-sessions/available"],
  });

  // Fetch instructor's enrolled sessions (upcoming shifts)
  const { data: upcomingShifts = [] } = useQuery({
    queryKey: ["/api/lab-sessions/instructor-enrolled", instructorId],
  });

  // Filter for shifts that don't have instructors assigned
  const shiftsNeedingInstructors = openShifts.filter((shift: any) => !shift.instructorId);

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
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Instructor Dashboard</h1>
          <p className="text-muted-foreground">
            Manage your upcoming shifts and track student progress
          </p>
        </div>
      </div>

      {/* Three Main Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        
        {/* 1. Upcoming Shifts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              Upcoming Shifts
            </CardTitle>
            <CardDescription>
              Your scheduled lab sessions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {upcomingShifts.length > 0 ? (
                upcomingShifts.slice(0, 3).map((shift: any) => (
                  <div key={shift.id} className="p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium">{shift.certificationLevel?.toUpperCase()} Lab</h4>
                        <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          {format(new Date(shift.date), "MMM d")} • {shift.startTime}-{shift.endTime}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                          <MapPin className="h-4 w-4" />
                          {shift.location}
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
          </CardContent>
        </Card>

        {/* 2. Open Shifts That Need Instructors */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-orange-600" />
              Open Shifts
            </CardTitle>
            <CardDescription>
              Lab sessions needing instructors
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {shiftsNeedingInstructors.length > 0 ? (
                shiftsNeedingInstructors.slice(0, 3).map((shift: any) => (
                  <div key={shift.id} className="p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium">{shift.certificationLevel?.toUpperCase()} Lab</h4>
                        <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          {format(new Date(shift.date), "MMM d")} • {shift.startTime}-{shift.endTime}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                          <MapPin className="h-4 w-4" />
                          {shift.location}
                        </div>
                      </div>
                      <Button size="sm" variant="outline">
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
          </CardContent>
        </Card>

        {/* 3. Recently Completed Assessments */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Recent Assessments
            </CardTitle>
            <CardDescription>
              Recently completed student evaluations
            </CardDescription>
          </CardHeader>
          <CardContent>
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
          </CardContent>
        </Card>
      </div>
    </div>
  );
}