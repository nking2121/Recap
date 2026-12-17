import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { 
  Users, 
  GraduationCap, 
  Calendar, 
  BarChart3, 
  TrendingUp, 
  Clock,
  CheckCircle,
  ArrowRight,
  UserCheck,
  Target,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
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
  


  // Debug: Log data for troubleshooting
  useEffect(() => {
    console.log("Admin Dashboard Data:", {
      cohorts: cohorts?.length || 0,
      currentEnrollments: currentEnrollments?.length || 0,
      totalStudents
    });
  }, [cohorts, currentEnrollments, totalStudents]);

  return (
    <div className="p-6 space-y-6">
      {/* Welcome Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">Admin Dashboard</h1>
        <p className="text-lg text-muted-foreground">Manage EMS training programs and track student progress</p>
        

      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-muted-foreground">Total Students</p>
                <p className="text-3xl font-bold text-foreground">{totalStudents}</p>
                <p className="text-sm text-blue-600 font-medium mt-1 flex items-center">
                  <TrendingUp className="w-4 h-4 mr-1" />
                  Active learners
                </p>
              </div>
              <div className="flex flex-col items-end space-y-2">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Users className="text-blue-600 w-6 h-6" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-muted-foreground">Active Cohorts</p>
                <p className="text-3xl font-bold text-foreground">{activeCohorts}</p>
                <p className="text-sm text-green-600 font-medium mt-1 flex items-center">
                  <GraduationCap className="w-4 h-4 mr-1" />
                  Training programs
                </p>
              </div>
              <div className="flex flex-col items-end space-y-2">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <GraduationCap className="text-green-600 w-6 h-6" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>



      <TodaysSchedule />

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <UserCheck className="w-5 h-5 mr-2 text-blue-600" />
            Quick Actions
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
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
        </CardContent>
      </Card>

      <AdminEvaluationsCard />

      <ShiftsToAuditCard />
    </div>
  );
}