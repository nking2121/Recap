import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Calendar, 
  Clock, 
  MapPin, 
  User, 
  Users,

  CheckCircle,
  UserPlus,
  ChevronLeft,
  ChevronRight,

  Beaker,
  FlaskConical,
  GraduationCap
} from "lucide-react";
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, getDay } from "date-fns";

export default function InstructorShiftSignup() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedSession, setSelectedSession] = useState<any>(null);
  const [cohortFilter, setCohortFilter] = useState("all");

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Mock instructor ID - in real app this would come from authentication
  const instructorId = "current-instructor-id";

  // Fetch available lab sessions
  const { data: labSessions = [], isLoading } = useQuery({
    queryKey: ["/api/lab-sessions/available"],
  });

  // Fetch instructor's enrolled sessions
  const { data: enrolledSessions = [] } = useQuery({
    queryKey: ["/api/lab-sessions/instructor-enrolled", instructorId],
  });

  // Sign up for lab session mutation
  const signupMutation = useMutation({
    mutationFn: async ({ sessionId }: { sessionId: string }) => {
      return apiRequest("POST", `/api/lab-sessions/${sessionId}/instructor-signup`, { instructorId });
    },
    onSuccess: () => {
      toast({
        title: "Successfully Signed Up!",
        description: "You have been registered to instruct this lab session.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/lab-sessions/available"] });
      queryClient.invalidateQueries({ queryKey: ["/api/lab-sessions/instructor-enrolled", instructorId] });
      setSelectedSession(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Signup Failed",
        description: error.message || "Failed to sign up for lab session. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Drop lab session mutation
  const dropMutation = useMutation({
    mutationFn: async ({ sessionId }: { sessionId: string }) => {
      return apiRequest("DELETE", `/api/lab-sessions/${sessionId}/instructor-signup`, { instructorId });
    },
    onSuccess: () => {
      toast({
        title: "Successfully Dropped",
        description: "You have been removed from this lab session.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/lab-sessions/available"] });
      queryClient.invalidateQueries({ queryKey: ["/api/lab-sessions/instructor-enrolled", instructorId] });
      setSelectedSession(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Drop Failed",
        description: error.message || "Failed to drop lab session. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Get calendar days for current month
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = new Date(monthStart);
  calendarStart.setDate(calendarStart.getDate() - getDay(monthStart));
  const calendarEnd = new Date(monthEnd);
  calendarEnd.setDate(calendarEnd.getDate() + (6 - getDay(monthEnd)));
  const monthDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  // Filter sessions by cohort
  const filteredSessions = labSessions.filter((session: any) => {
    const matchesCohort = cohortFilter === "all" || session.certificationLevel === cohortFilter;
    return matchesCohort;
  });

  // Group sessions by date
  const sessionsByDate = filteredSessions.reduce((acc: any, session: any) => {
    const dateKey = format(new Date(session.date), "yyyy-MM-dd");
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(session);
    return acc;
  }, {});

  const getLabTypeColor = (labType: string) => {
    const colors: { [key: string]: string } = {
      "Skills Lab": "bg-blue-100 text-blue-800 border-blue-200",
      "Simulation Lab": "bg-green-100 text-green-800 border-green-200", 
      "Cardiac Lab": "bg-red-100 text-red-800 border-red-200",
      "Airway Lab": "bg-purple-100 text-purple-800 border-purple-200",
      "IV/Med Lab": "bg-orange-100 text-orange-800 border-orange-200",
      "Assessment Lab": "bg-yellow-100 text-yellow-800 border-yellow-200",
      "CPR Training": "bg-pink-100 text-pink-800 border-pink-200",
      "Equipment Training": "bg-gray-100 text-gray-800 border-gray-200"
    };
    return colors[labType] || "bg-gray-100 text-gray-800 border-gray-200";
  };

  const getCertificationBadgeColor = (level: string) => {
    const colors: { [key: string]: string } = {
      "emr": "bg-green-500 text-white",
      "emt": "bg-blue-500 text-white",
      "aemt": "bg-purple-500 text-white", 
      "paramedic": "bg-red-500 text-white"
    };
    return colors[level] || "bg-gray-500 text-white";
  };

  const isInstructorEnrolled = (sessionId: string) => {
    return enrolledSessions.some((enrolled: any) => enrolled.labSessionId === sessionId);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Beaker className="h-6 w-6 text-blue-600" />
            Lab Calendar
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Sign up to instruct lab sessions and training activities
          </p>
        </div>

      </div>

      {/* Lab Calendar Navigation */}
      <div className="flex items-center justify-between bg-white p-4 rounded-lg border">
        <div className="flex items-center space-x-4">
          <Button 
            variant="outline" 
            onClick={() => setCurrentDate(subMonths(currentDate, 1))}
          >
            Previous
          </Button>
          <h2 className="text-xl font-semibold">
            {format(currentDate, "MMMM yyyy")} - Lab Schedule
          </h2>
          <Button 
            variant="outline"
            onClick={() => setCurrentDate(addMonths(currentDate, 1))}
          >
            Next
          </Button>
        </div>
        <div className="flex items-center space-x-2">
          <Select value={cohortFilter} onValueChange={setCohortFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Cohorts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Cohorts</SelectItem>
              <SelectItem value="emr">EMR</SelectItem>
              <SelectItem value="emt">EMT</SelectItem>
              <SelectItem value="aemt">AEMT</SelectItem>
              <SelectItem value="paramedic">Paramedic</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Lab Sessions Calendar Grid */}
      <div className="bg-white rounded-lg border overflow-hidden">
        {/* Week Headers */}
        <div className="grid grid-cols-7 border-b bg-gray-50">
          {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((day) => (
            <div key={day} className="p-3 text-center font-medium text-gray-700 border-r last:border-r-0">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7">
          {monthDays.map((day, index) => {
            const dateKey = format(day, "yyyy-MM-dd");
            const sessionsForDay = sessionsByDate[dateKey] || [];
            const isCurrentDay = isToday(day);
            const isInCurrentMonth = format(day, "MM") === format(currentDate, "MM");

            return (
              <div
                key={index}
                className={`min-h-[120px] p-2 border-r border-b last:border-r-0 ${
                  !isInCurrentMonth ? "bg-gray-50 text-gray-400" : "bg-white"
                } ${isCurrentDay ? "bg-green-50" : ""}`}
              >
                <div className={`text-sm font-medium mb-2 ${isCurrentDay ? "text-green-600" : ""}`}>
                  {format(day, "d")}
                </div>
                <div className="space-y-1">
                  {sessionsForDay.map((session: any) => {
                    const isEnrolled = isInstructorEnrolled(session.id);
                    const isFilled = session.status === "filled";
                    
                    return (
                      <div
                        key={session.id}
                        className={`text-xs p-1 rounded cursor-pointer hover:shadow-sm transition-shadow border ${
                          isFilled 
                            ? "bg-blue-100 text-blue-800 border-blue-200" 
                            : "bg-green-100 text-green-800 border-green-200"
                        } ${isEnrolled ? 'ring-2 ring-green-500' : ''}`}
                        onClick={() => setSelectedSession(session)}
                      >
                        <div className="font-medium truncate">
                          {session.certificationLevel?.toUpperCase() || session.title} Lab {session.availableSlots 
                            ? `(${session.availableSlots} available)` 
                            : `- Slot ${session.slotNumber || 1}`
                          }
                          {isEnrolled && <span className="ml-1">✓</span>}
                        </div>
                        <div className="flex items-center space-x-1 text-[10px] text-green-600">
                          <Clock className="w-3 h-3" />
                          <span>{session.startTime}-{session.endTime}</span>
                        </div>
                        <div className="flex items-center space-x-1 text-[10px]">
                          <GraduationCap className="w-3 h-3" />
                          <span className={isFilled ? "text-blue-600" : "text-green-600"}>
                            {session.employee || "Available to Teach"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Session Detail Dialog */}
      <Dialog open={!!selectedSession} onOpenChange={() => setSelectedSession(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <GraduationCap className="w-5 h-5 mr-2 text-green-600" />
              {selectedSession?.certificationLevel?.toUpperCase() || selectedSession?.title} Lab - Instructor Slot {selectedSession?.slotNumber || 1}
            </DialogTitle>
          </DialogHeader>
          
          {selectedSession && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-600">Date & Time</Label>
                  <p className="text-sm">{format(new Date(selectedSession.date), "MMMM d, yyyy")}</p>
                  <p className="text-sm text-gray-500">{selectedSession.startTime} - {selectedSession.endTime}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-600">Cohort</Label>
                  <div className="mt-1">
                    <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">
                      {selectedSession.certificationLevel?.toUpperCase() || selectedSession.title}
                    </Badge>
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-600">Location</Label>
                <div className="flex items-center mt-1">
                  <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                  <span className="text-sm">{selectedSession.location}</span>
                </div>
              </div>

              {selectedSession.position && (
                <div>
                  <Label className="text-sm font-medium text-gray-600">Session Description</Label>
                  <p className="text-sm mt-1">{selectedSession.position}</p>
                </div>
              )}



              {selectedSession.notes && (
                <div>
                  <Label className="text-sm font-medium text-gray-600">Notes</Label>
                  <p className="text-sm mt-1 text-gray-700">{selectedSession.notes}</p>
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-4">
                <Button 
                  variant="outline" 
                  onClick={() => setSelectedSession(null)}
                >
                  Close
                </Button>
                {selectedSession.status === "available" ? (
                  <Button 
                    className="bg-green-600 hover:bg-green-700"
                    onClick={() => signupMutation.mutate({ sessionId: selectedSession.id })}
                    disabled={signupMutation.isPending}
                  >
                    {signupMutation.isPending ? "Signing Up..." : "Sign Up to Teach"}
                  </Button>
                ) : isInstructorEnrolled(selectedSession.id) ? (
                  <>
                    <Button 
                      variant="outline"
                      onClick={() => {
                        console.log("Edit assignment for slot:", selectedSession.id);
                        setSelectedSession(null);
                      }}
                      className="text-blue-600 border-blue-200 hover:bg-blue-50"
                    >
                      Edit Assignment
                    </Button>
                    <Button 
                      variant="destructive"
                      onClick={() => dropMutation.mutate({ sessionId: selectedSession.id })}
                      disabled={dropMutation.isPending}
                    >
                      {dropMutation.isPending ? "Dropping..." : "Drop Shift"}
                    </Button>
                  </>
                ) : (
                  <Button 
                    className="bg-green-600 hover:bg-green-700"
                    onClick={() => signupMutation.mutate({ sessionId: selectedSession.id })}
                    disabled={signupMutation.isPending}
                  >
                    {signupMutation.isPending ? "Signing Up..." : "Sign Up to Teach"}
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}