import { useQuery } from "@tanstack/react-query";

import { GraduationCap, Users } from "lucide-react";
import { ColorPage, StatCard } from "@/components/layout/color-page";
import { TodaysSchedule } from "@/components/todays-schedule";
import { ShiftReviewCard } from "@/components/shift-review-card";
import { GemsisReviewCard } from "@/components/gemsis/gemsis-review-card";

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

      <ShiftReviewCard />

      <GemsisReviewCard />
    </ColorPage>
  );
}