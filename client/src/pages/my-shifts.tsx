import React, { useState, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, Clock, MapPin, User, CheckCircle, Clock as ClockIcon, AlertCircle, GraduationCap } from 'lucide-react';
import { format, isAfter, isBefore, startOfDay } from 'date-fns';

interface Shift {
  id: string;
  title: string;
  shiftType: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  studentSlots: number;
  pcrStatus?: 'pending' | 'completed' | 'overdue';
  pcrDeadline?: string;
}

interface EnrolledShift {
  id: string;
  shiftId: string;
  studentId: string;
  status: string;
  scheduledAt: string;
  shift: Shift;
}

export default function MyShifts() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('upcoming');

  // Fetch enrolled shifts for the current student
  const { data: enrolledShifts = [], isLoading, error } = useQuery({
    queryKey: ['/api/shifts/student', user?.id],
    enabled: !!user?.id,
  });

  // Process and categorize shifts
  const categorizedShifts = useMemo(() => {
    if (!enrolledShifts || enrolledShifts.length === 0) return { upcoming: [], inProgress: [], completed: [] };

    const today = startOfDay(new Date());
    
    return enrolledShifts.reduce((acc: any, enrollment: EnrolledShift) => {
      const shift = enrollment.shift;
      const shiftDate = new Date(shift.date);
      const shiftDay = startOfDay(shiftDate);
      
      // Determine shift status
      let status: 'upcoming' | 'inProgress' | 'completed';
      
      if (isBefore(shiftDay, today)) {
        status = 'completed';
      } else if (isAfter(shiftDay, today)) {
        status = 'upcoming';
      } else {
        status = 'inProgress';
      }
      
      acc[status].push({
        ...enrollment,
        shift,
        status
      });
      
      return acc;
    }, { upcoming: [], inProgress: [], completed: [] });
  }, [enrolledShifts]);

  // Get PCR status badge
  const getPcrStatusBadge = (shift: Shift) => {
    if (!shift.pcrStatus) return null;
    
    switch (shift.pcrStatus) {
      case 'completed':
        return (
          <Badge variant="default" className="bg-green-100 text-green-800 border-green-200">
            <CheckCircle className="w-3 h-3 mr-1" />
            PCR Complete
          </Badge>
        );
      case 'overdue':
        return (
          <Badge variant="destructive" className="bg-red-100 text-red-800 border-red-200">
            <AlertCircle className="w-3 h-3 mr-1" />
            PCR Overdue
          </Badge>
        );
      case 'pending':
        return (
          <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 border-yellow-200">
            <ClockIcon className="w-3 h-3 mr-1" />
            PCR Pending
          </Badge>
        );
      default:
        return null;
    }
  };

  // Get shift type icon
  const getShiftIcon = (shiftType: string) => {
    switch (shiftType) {
      case 'clinical':
        return <User className="w-4 h-4 text-blue-600" />;
      case 'field':
        return <MapPin className="w-4 h-4 text-green-600" />;
      case 'capstone':
        return <GraduationCap className="w-4 h-4 text-orange-600" />;
      case 'lab':
        return <Clock className="w-4 h-4 text-purple-600" />;
      default:
        return <Calendar className="w-4 h-4 text-gray-600" />;
    }
  };

  // Get shift type color
  const getShiftTypeColor = (shiftType: string) => {
    switch (shiftType) {
      case 'clinical':
        return 'border-blue-200 bg-blue-50';
      case 'field':
        return 'border-green-200 bg-green-50';
      case 'capstone':
        return 'border-orange-200 bg-orange-50';
      case 'lab':
        return 'border-purple-200 bg-purple-50';
      default:
        return 'border-gray-200 bg-gray-50';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your shifts...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-4" />
          <p className="text-red-600">Error loading your shifts. Please try again.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 px-4">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">My Shifts</h1>
        <p className="text-gray-600 mt-2">
          View and manage all your enrolled shifts
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Upcoming</p>
                <p className="text-2xl font-bold text-blue-600">{categorizedShifts.upcoming.length}</p>
              </div>
              <Calendar className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">In Progress</p>
                <p className="text-2xl font-bold text-yellow-600">{categorizedShifts.inProgress.length}</p>
              </div>
              <Clock className="w-8 h-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Completed</p>
                <p className="text-2xl font-bold text-green-600">{categorizedShifts.completed.length}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs for filtering */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="upcoming">Upcoming ({categorizedShifts.upcoming.length})</TabsTrigger>
          <TabsTrigger value="inProgress">In Progress ({categorizedShifts.inProgress.length})</TabsTrigger>
          <TabsTrigger value="completed">Completed ({categorizedShifts.completed.length})</TabsTrigger>
        </TabsList>

        {/* Upcoming Shifts */}
        <TabsContent value="upcoming" className="mt-6">
          {categorizedShifts.upcoming.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No upcoming shifts</h3>
                <p className="text-gray-600">You don't have any upcoming shifts scheduled.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categorizedShifts.upcoming.map((enrollment: any) => (
                <ShiftCard key={enrollment.id} enrollment={enrollment} />
              ))}
            </div>
          )}
        </TabsContent>

        {/* In Progress Shifts */}
        <TabsContent value="inProgress" className="mt-6">
          {categorizedShifts.inProgress.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No shifts in progress</h3>
                <p className="text-gray-600">You don't have any shifts happening today.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categorizedShifts.inProgress.map((enrollment: any) => (
                <ShiftCard key={enrollment.id} enrollment={enrollment} />
              ))}
            </div>
          )}
        </TabsContent>

        {/* Completed Shifts */}
        <TabsContent value="completed" className="mt-6">
          {categorizedShifts.completed.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <CheckCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No completed shifts</h3>
                <p className="text-gray-600">You haven't completed any shifts yet.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categorizedShifts.completed.map((enrollment: any) => (
                <ShiftCard key={enrollment.id} enrollment={enrollment} />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Shift Card Component
function ShiftCard({ enrollment }: { enrollment: any }) {
  const shift = enrollment.shift;
  
  return (
    <Card className={`border-2 ${getShiftTypeColor(shift.shiftType)} hover:shadow-md transition-shadow`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            {getShiftIcon(shift.shiftType)}
            <CardTitle className="text-lg">{shift.title}</CardTitle>
          </div>
          <Badge variant="outline" className="text-xs capitalize">
            {shift.shiftType}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="pt-0">
        <div className="space-y-3">
          {/* Date and Time */}
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="w-4 h-4 text-gray-500" />
            <span className="text-gray-700">
              {format(new Date(shift.date), "MMM dd, yyyy")}
            </span>
          </div>
          
          <div className="flex items-center gap-2 text-sm">
            <Clock className="w-4 h-4 text-gray-500" />
            <span className="text-gray-700">
              {shift.startTime} - {shift.endTime}
            </span>
          </div>
          
          {/* Location */}
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="w-4 h-4 text-gray-500" />
            <span className="text-gray-700">{shift.location}</span>
          </div>
          
          {/* PCR Status (for clinical/field shifts) */}
          {shift.shiftType !== 'lab' && getPcrStatusBadge(shift)}
          
          {/* Enrollment Date */}
          <div className="text-xs text-gray-500 pt-2 border-t">
            Enrolled: {format(new Date(enrollment.scheduledAt), "MMM dd, yyyy")}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

