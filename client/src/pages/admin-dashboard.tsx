import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { 
  Users, 
  GraduationCap, 
  Calendar, 
  ClipboardCheck, 
  BarChart3, 
  TrendingUp, 
  Clock,
  CheckCircle,
  ArrowRight,
  UserCheck,
  AlertTriangle,
  Target,
  FileText,
  Eye
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { AdminEvaluationsCard } from "@/components/evaluations/admin-evaluations-card";

export default function AdminDashboard() {
  // Fetch dashboard data
  const { data: cohorts = [] } = useQuery({
    queryKey: ["/api/cohorts"],
  });

  const { data: shifts = [] } = useQuery({
    queryKey: ["/api/shifts"],
  });

  // Fetch current enrollments for accurate student count
  const { data: currentEnrollments = [] } = useQuery({
    queryKey: ["/api/enrollments/current"],
  });

  // Fetch recently completed shifts for audit
  const { data: completedShifts = [] } = useQuery({
    queryKey: ["/api/shifts/completed"],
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

  const upcomingShifts = Array.isArray(shifts) ? shifts.filter((shift: any) => {
    const shiftDate = new Date(shift.date);
    const today = new Date();
    return shiftDate >= today && shiftDate <= new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
  }).length : 0;

  // Get today's shifts for the calendar views
  const todayShifts = Array.isArray(shifts) ? shifts.filter((shift: any) => {
    if (!shift.date) return false;
    
    const today = new Date();
    const todayYear = today.getFullYear();
    const todayMonth = today.getMonth();
    const todayDay = today.getDate();
    
    // Handle different date formats
    let shiftYear, shiftMonth, shiftDay;
    
    if (typeof shift.date === 'string') {
      // Check if it's a date-only string (YYYY-MM-DD) or includes time
      if (shift.date.length === 10 && shift.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
        // Date-only string - parse as local date
        const [year, month, day] = shift.date.split('-').map(Number);
        shiftYear = year;
        shiftMonth = month - 1; // JavaScript months are 0-indexed
        shiftDay = day;
      } else {
        // Date with time - parse normally and convert to local
        const shiftDate = new Date(shift.date);
        shiftYear = shiftDate.getFullYear();
        shiftMonth = shiftDate.getMonth();
        shiftDay = shiftDate.getDate();
      }
    } else {
      // Date object - parse normally
      const shiftDate = new Date(shift.date);
      shiftYear = shiftDate.getFullYear();
      shiftMonth = shiftDate.getMonth();
      shiftDay = shiftDate.getDate();
    }
    
    // Compare year, month, and day directly
    return shiftYear === todayYear && shiftMonth === todayMonth && shiftDay === todayDay;
  }) : [];

  const todayLabShifts = todayShifts.filter((shift: any) => shift.shiftType === 'lab');
  const todayClinicalShifts = todayShifts.filter((shift: any) => ['clinical', 'field', 'capstone'].includes(shift.shiftType));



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



      {/* Day View Calendars */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Student Schedule Calendar */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calendar className="w-5 h-5 mr-2 text-blue-600" />
              Student Schedule
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Calendar Header */}
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-lg">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</h3>
                <div className="text-xs text-muted-foreground">
                  {todayClinicalShifts.length} shifts today
                </div>
              </div>
              
              {/* Time Slots */}
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {todayClinicalShifts.length > 0 ? (
                  todayClinicalShifts.map((shift: any, index: number) => (
                    <div key={shift.id || index} className="border-l-4 border-blue-500 pl-4 py-2 bg-blue-50 rounded-r">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-sm">{shift.startTime || 'TBD'} - {shift.endTime || 'TBD'}</p>
                          <p className="text-xs text-muted-foreground">{shift.location || 'Location TBD'}</p>
                          <p className="text-xs text-blue-600">{shift.instructorName || 'Instructor TBD'} ({shift.studentCount || 0} students)</p>
                        </div>
                        <Badge variant="default" className="bg-blue-600">{shift.status || 'Scheduled'}</Badge>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Calendar className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No clinical shifts scheduled for today</p>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Lab Shift Schedule Calendar */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <ClipboardCheck className="w-5 h-5 mr-2 text-green-600" />
              Lab Shift Schedule
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Calendar Header */}
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-lg">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</h3>
                <div className="text-xs text-muted-foreground">
                  {todayLabShifts.length} lab sessions today
                </div>
              </div>
              
              {/* Time Slots */}
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {todayLabShifts.length > 0 ? (
                  todayLabShifts.map((shift: any, index: number) => (
                    <div key={shift.id || index} className="border-l-4 border-green-500 pl-4 py-2 bg-green-50 rounded-r">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-sm">{shift.startTime || 'TBD'} - {shift.endTime || 'TBD'}</p>
                          <p className="text-xs font-medium text-gray-700">Lab Type: {shift.labType || 'Skills Lab'}</p>
                          <p className="text-xs text-muted-foreground">Location: {shift.location || 'Location TBD'}</p>
                          <p className="text-xs text-green-600">{shift.instructorName || 'Instructor TBD'} ({shift.studentCount || 0} students registered)</p>
                        </div>
                        <Badge variant="default" className="bg-green-600">{shift.status || 'Scheduled'}</Badge>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <ClipboardCheck className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No lab sessions scheduled for today</p>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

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

      {/* Recently Completed Student Shifts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center">
              <FileText className="w-5 h-5 mr-2 text-orange-600" />
              Recently Completed Student Shifts
            </div>
            <Badge variant="secondary" className="text-orange-600">
              {Array.isArray(completedShifts) ? completedShifts.length : 0} Need Audit
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Array.isArray(completedShifts) && completedShifts.length > 0 ? (
              completedShifts.map((shift: any, index: number) => (
                <div key={shift.id || index} className="flex items-center justify-between p-3 border-l-4 border-orange-500 bg-orange-50 rounded">
                  <div className="flex items-start space-x-3">
                    <AlertTriangle className="w-4 h-4 text-orange-600 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-foreground">{shift.location || 'Shift Location'}</p>
                      <p className="text-xs text-muted-foreground">{shift.studentName || 'Student Name'} • {shift.facility || 'Facility'} • Completed {shift.completedTime || 'recently'}</p>
                      <p className="text-xs text-red-600">{shift.auditStatus || 'Needs review'}</p>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" className="text-orange-600 border-orange-600 hover:bg-orange-50">
                    <Eye className="w-3 h-3 mr-1" />
                    Review
                  </Button>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No completed shifts requiring audit</p>
              </div>
            )}

            {Array.isArray(completedShifts) && completedShifts.length > 0 && (
              <div className="mt-4 pt-3 border-t border-border">
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => window.location.href = '/admin/shift-audit'}
                >
                  <ArrowRight className="w-4 h-4 mr-2" />
                  View All Completed Shifts
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}