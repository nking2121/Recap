import { useQuery } from "@tanstack/react-query";

import { ArrowRight, BarChart3, Calendar, GraduationCap, Users, Zap } from "lucide-react";
import { ColorPage, PageSection, StatCard } from "@/components/layout/color-page";
import { Button } from "@/components/ui/button";
import { AdminEvaluationsCard } from "@/components/evaluations/admin-evaluations-card";
import { TodaysSchedule } from "@/components/todays-schedule";
import { ShiftsToAuditCard } from "@/components/shifts-to-audit-card";

export default function AdminDashboard() {
  // Fetch dashboard data
  const { data: cohorts = [] } = useQuery({
    queryKey: ["/api/cohorts"],
  });

  // Fetch current enrollments for accurate student count
  const { data: currentEnrollments = [] } = useQuery({
    queryKey: ["/api/enrollments/current"],
  });

  // Calculate metrics
  const totalStudents = Array.isArray(currentEnrollments) ? currentEnrollments.filter((enrollment: any) => enrollment.status === 'active').length : 0;
  const activeCohorts = Array.isArray(cohorts) ? cohorts.filter((cohort: any) => cohort.status === 'active').length : 0;

  return (
    <ColorPage dashboard title="Admin Dashboard" description="Manage EMS training programs and track student progress">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <StatCard icon={Users} label="Total Students" value={totalStudents} color="blue" />
        <StatCard icon={GraduationCap} label="Active Cohorts" value={activeCohorts} color="green" />
      </div>

      <TodaysSchedule />

      {/* Quick Actions */}
      <PageSection icon={Zap} color="purple" title="Quick Actions" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <Button 
            variant="outline" 
            className="w-full justify-between h-auto p-3"
            onClick={() => window.location.href = '/manage-program?tab=cohorts'}
          >
            <div className="flex items-center space-x-3">
              <GraduationCap className="w-5 h-5 text-blue-600" />
              <span className="font-medium">Manage Cohorts</span>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground" />
          </Button>
          
          <Button 
            variant="outline" 
            className="w-full justify-between h-auto p-3"
            onClick={() => window.location.href = '/manage-program?tab=instructors'}
          >
            <div className="flex items-center space-x-3">
              <Users className="w-5 h-5 text-green-600" />
              <span className="font-medium">Manage Instructors</span>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground" />
          </Button>
          
          <Button 
            variant="outline" 
            className="w-full justify-between h-auto p-3"
            onClick={() => window.location.href = '/admin-shift-calendar'}
          >
            <div className="flex items-center space-x-3">
              <Calendar className="w-5 h-5 text-purple-600" />
              <span className="font-medium">Student Shift Calendar</span>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground" />
          </Button>
          
          <Button 
            variant="outline" 
            className="w-full justify-between h-auto p-3"
            onClick={() => window.location.href = '/admin-reports'}
          >
            <div className="flex items-center space-x-3">
              <BarChart3 className="w-5 h-5 text-indigo-600" />
              <span className="font-medium">Reports</span>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground" />
            </Button>
      </PageSection>

      <AdminEvaluationsCard />

      <ShiftsToAuditCard />
    </ColorPage>
  );
}