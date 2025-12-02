import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Users, 
  BookOpen,
  Eye,
  Edit,
  CheckCircle,
  AlertCircle,
  GraduationCap,
  Clipboard
} from "lucide-react";
import { format } from "date-fns";

interface LabSession {
  id: string;
  sessionType: string;
  labType: string;
  title: string;
  location: string;
  skills: string[];
  certificationLevel: string;
  date: Date;
  startTime: string;
  endTime: string;
  maxStudents: number;
  currentStudents: number;
  requirements?: string;
  status: "active" | "cancelled" | "completed";
  notes?: string;
  enrollments?: Array<{
    id: string;
    studentId: string;
    studentName: string;
    status: string;
    competencyLevel?: string;
  }>;
}

export default function InstructorMyLabShifts() {
  const [selectedSession, setSelectedSession] = useState<LabSession | null>(null);
  const instructorId = "current-instructor-id"; // In real app, get from auth

  // Fetch instructor's lab sessions
  const { data: labSessions = [], isLoading } = useQuery({
    queryKey: ["/api/lab-sessions/instructor", instructorId],
  });

  // Mock data for development - showing instructor's assigned lab sessions
  const mockLabSessions: LabSession[] = [
    {
      id: "lab-session-1",
      sessionType: "Isolated Skills Practice",
      labType: "Skills Lab",
      title: "IV Access and Medication Administration",
      location: "Skills Lab Room 101",
      skills: ["IV Access", "Medication Administration", "Blood Pressure"],
      certificationLevel: "emt",
      date: new Date("2024-12-15"),
      startTime: "09:00",
      endTime: "12:00",
      maxStudents: 8,
      currentStudents: 6,
      requirements: "Basic anatomy knowledge required",
      status: "active",
      notes: "Focus on proper technique and safety protocols",
      enrollments: [
        { id: "enroll-1", studentId: "student-1", studentName: "John Smith", status: "enrolled", competencyLevel: "not-attempted" },
        { id: "enroll-2", studentId: "student-2", studentName: "Jane Doe", status: "enrolled", competencyLevel: "not-attempted" },
        { id: "enroll-3", studentId: "student-3", studentName: "Mike Johnson", status: "enrolled", competencyLevel: "not-attempted" },
        { id: "enroll-4", studentId: "student-4", studentName: "Sarah Wilson", status: "enrolled", competencyLevel: "not-attempted" },
        { id: "enroll-5", studentId: "student-5", studentName: "Chris Brown", status: "enrolled", competencyLevel: "not-attempted" },
        { id: "enroll-6", studentId: "student-6", studentName: "Emma Davis", status: "enrolled", competencyLevel: "not-attempted" }
      ]
    },
    {
      id: "lab-session-2",
      sessionType: "Required Simulation",
      labType: "Simulation Lab",
      title: "Cardiac Emergency Scenario",
      location: "Simulation Lab A",
      skills: ["Cardiac Assessment", "CPR", "AED Use", "Emergency Communication"],
      certificationLevel: "emt",
      date: new Date("2024-12-18"),
      startTime: "14:00",
      endTime: "17:00",
      maxStudents: 4,
      currentStudents: 4,
      status: "active",
      notes: "High-fidelity simulation with team-based response",
      enrollments: [
        { id: "enroll-7", studentId: "student-7", studentName: "Alex Turner", status: "enrolled", competencyLevel: "not-attempted" },
        { id: "enroll-8", studentId: "student-8", studentName: "Lisa Chen", status: "enrolled", competencyLevel: "not-attempted" },
        { id: "enroll-9", studentId: "student-9", studentName: "David Miller", status: "enrolled", competencyLevel: "not-attempted" },
        { id: "enroll-10", studentId: "student-10", studentName: "Rachel Green", status: "enrolled", competencyLevel: "not-attempted" }
      ]
    },
    {
      id: "lab-session-3",
      sessionType: "Isolated Skills Practice",
      labType: "Skills Lab",
      title: "Airway Management Training",
      location: "Skills Lab Room 102",
      skills: ["OPA Insertion", "NPA Insertion", "BVM Ventilation", "Suctioning"],
      certificationLevel: "emr",
      date: new Date("2024-11-28"),
      startTime: "10:00",
      endTime: "13:00",
      maxStudents: 6,
      currentStudents: 5,
      status: "completed",
      notes: "Students showed excellent progress in airway management",
      enrollments: [
        { id: "enroll-11", studentId: "student-11", studentName: "Tom Anderson", status: "completed", competencyLevel: "competent" },
        { id: "enroll-12", studentId: "student-12", studentName: "Mary Johnson", status: "completed", competencyLevel: "competent" },
        { id: "enroll-13", studentId: "student-13", studentName: "Steve Wilson", status: "completed", competencyLevel: "needs-improvement" },
        { id: "enroll-14", studentId: "student-14", studentName: "Kate Brown", status: "completed", competencyLevel: "competent" },
        { id: "enroll-15", studentId: "student-15", studentName: "Jim Davis", status: "no-show", competencyLevel: "not-attempted" }
      ]
    },
    {
      id: "lab-session-4",
      sessionType: "Advanced Skills",
      labType: "Skills Lab",
      title: "Advanced Cardiac Life Support",
      location: "Skills Lab Room 103",
      skills: ["12-Lead ECG", "Cardioversion", "Advanced Airway", "Medication Administration"],
      certificationLevel: "paramedic",
      date: new Date("2024-12-20"),
      startTime: "08:00",
      endTime: "12:00",
      maxStudents: 6,
      currentStudents: 2,
      status: "active",
      notes: "Prerequisites: Basic ACLS certification required",
      enrollments: [
        { id: "enroll-16", studentId: "student-16", studentName: "Robert Taylor", status: "enrolled", competencyLevel: "not-attempted" },
        { id: "enroll-17", studentId: "student-17", studentName: "Jennifer Lee", status: "enrolled", competencyLevel: "not-attempted" }
      ]
    }
  ];

  // Use mock data for now
  const displaySessions = mockLabSessions;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-green-100 text-green-800 border-green-200";
      case "completed": return "bg-blue-100 text-blue-800 border-blue-200";
      case "cancelled": return "bg-red-100 text-red-800 border-red-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getCertificationColor = (level: string) => {
    switch (level) {
      case "emr": return "bg-purple-100 text-purple-800";
      case "emt": return "bg-blue-100 text-blue-800";
      case "aemt": return "bg-orange-100 text-orange-800";
      case "paramedic": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getCompetencyColor = (level?: string) => {
    switch (level) {
      case "competent": return "bg-green-100 text-green-800";
      case "needs-improvement": return "bg-yellow-100 text-yellow-800";
      case "not-attempted": return "bg-gray-100 text-gray-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const upcomingSessions = displaySessions.filter(session => session.status === "active" && new Date(session.date) >= new Date());
  const completedSessions = displaySessions.filter(session => session.status === "completed");
  const cancelledSessions = displaySessions.filter(session => session.status === "cancelled");

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="animate-pulse space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Lab Shifts</h1>
          <p className="text-gray-600">Manage your assigned lab sessions and track student progress</p>
        </div>
        <div className="flex items-center space-x-2">
          <BookOpen className="h-5 w-5 text-blue-600" />
          <span className="text-sm font-medium text-gray-700">Total Sessions: {displaySessions.length}</span>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-green-600" />
              <div>
                <p className="text-sm font-medium text-gray-600">Upcoming</p>
                <p className="text-xl font-bold text-green-600">{upcomingSessions.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-4 w-4 text-blue-600" />
              <div>
                <p className="text-sm font-medium text-gray-600">Completed</p>
                <p className="text-xl font-bold text-blue-600">{completedSessions.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-purple-600" />
              <div>
                <p className="text-sm font-medium text-gray-600">Total Students</p>
                <p className="text-xl font-bold text-purple-600">
                  {displaySessions.reduce((total, session) => total + session.currentStudents, 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertCircle className="h-4 w-4 text-orange-600" />
              <div>
                <p className="text-sm font-medium text-gray-600">Cancelled</p>
                <p className="text-xl font-bold text-orange-600">{cancelledSessions.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Lab Sessions */}
      {upcomingSessions.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-green-600" />
            Upcoming Lab Sessions
          </h2>
          <div className="grid gap-4">
            {upcomingSessions.map((session) => (
              <Card key={session.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-lg">{session.labType}</CardTitle>
                      <CardDescription className="flex items-center gap-4">
                        <span className="flex items-center gap-1">
                          <MapPin className="h-4 w-4" />
                          {session.location}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {format(session.date, "MMM dd, yyyy")} • {session.startTime} - {session.endTime}
                        </span>
                        <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                          {session.certificationLevel.toUpperCase()}
                        </span>
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getStatusColor(session.status)}>
                        {session.status}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm font-medium text-gray-700 mb-1">Session Details:</p>
                      <p className="text-sm text-gray-600">{session.sessionType} • {session.labType}</p>
                    </div>
                    
                    <div>
                      <p className="text-sm font-medium text-gray-700 mb-1">Skills Covered:</p>
                      <div className="flex flex-wrap gap-1">
                        {session.skills.map((skill, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-gray-600 flex items-center gap-1">
                          <Users className="h-4 w-4" />
                          {session.currentStudents}/{session.maxStudents} students
                        </span>
                        {session.requirements && (
                          <span className="text-xs text-orange-600 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            Prerequisites required
                          </span>
                        )}
                      </div>
                      
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => setSelectedSession(session)}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View Details
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                          <DialogHeader>
                            <DialogTitle>{session.title}</DialogTitle>
                            <DialogDescription>
                              {session.sessionType} • {session.labType}
                            </DialogDescription>
                          </DialogHeader>
                          
                          {selectedSession && (
                            <div className="space-y-4">
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <p className="font-medium text-gray-700">Date & Time</p>
                                  <p className="text-sm text-gray-600">
                                    {format(selectedSession.date, "MMMM dd, yyyy")}
                                    <br />
                                    {selectedSession.startTime} - {selectedSession.endTime}
                                  </p>
                                </div>
                                <div>
                                  <p className="font-medium text-gray-700">Location</p>
                                  <p className="text-sm text-gray-600">{selectedSession.location}</p>
                                </div>
                              </div>

                              {selectedSession.requirements && (
                                <div>
                                  <p className="font-medium text-gray-700 mb-1">Prerequisites</p>
                                  <p className="text-sm text-gray-600">{selectedSession.requirements}</p>
                                </div>
                              )}

                              {selectedSession.notes && (
                                <div>
                                  <p className="font-medium text-gray-700 mb-1">Notes</p>
                                  <p className="text-sm text-gray-600">{selectedSession.notes}</p>
                                </div>
                              )}

                              <div>
                                <p className="font-medium text-gray-700 mb-2">Enrolled Students ({selectedSession.enrollments?.length || 0})</p>
                                <div className="space-y-2">
                                  {selectedSession.enrollments?.map((enrollment) => (
                                    <div key={enrollment.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                                      <div className="flex items-center gap-2">
                                        <GraduationCap className="h-4 w-4 text-gray-500" />
                                        <span className="text-sm font-medium">{enrollment.studentName}</span>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <Badge variant="outline" className="text-xs">
                                          {enrollment.status}
                                        </Badge>
                                        {enrollment.competencyLevel && (
                                          <Badge className={`text-xs ${getCompetencyColor(enrollment.competencyLevel)}`}>
                                            {enrollment.competencyLevel.replace('-', ' ')}
                                          </Badge>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Completed Lab Sessions */}
      {completedSessions.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-blue-600" />
            Completed Lab Sessions
          </h2>
          <div className="grid gap-4">
            {completedSessions.map((session) => (
              <Card key={session.id} className="opacity-90">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <h3 className="font-semibold text-gray-900">{session.labType}</h3>
                      <p className="text-sm text-gray-600 flex items-center gap-4">
                        <span className="flex items-center gap-1">
                          <MapPin className="h-4 w-4" />
                          {session.location}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {format(session.date, "MMM dd, yyyy")}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="h-4 w-4" />
                          {session.currentStudents} students
                        </span>
                        <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                          {session.certificationLevel.toUpperCase()}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getStatusColor(session.status)}>
                        Completed
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {displaySessions.length === 0 && (
        <Card className="p-8 text-center">
          <div className="space-y-3">
            <Clipboard className="h-12 w-12 text-gray-400 mx-auto" />
            <h3 className="text-lg font-medium text-gray-900">No Lab Sessions Assigned</h3>
            <p className="text-gray-600">You don't have any lab sessions assigned yet.</p>
          </div>
        </Card>
      )}
    </div>
  );
}