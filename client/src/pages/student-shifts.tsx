import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { 
  ArrowLeft,
  Calendar,
  Clock,
  CheckCircle,
  AlertTriangle,
  User,
  MapPin,
  Phone,
  Mail,
  GraduationCap,
  Activity,
  Plus,
  UserCheck,
  UserX,
  Settings
} from "lucide-react";

export default function StudentShifts() {
  const [location, setLocation] = useLocation();
  const urlParams = new URLSearchParams(location.split('?')[1] || '');
  const studentId = urlParams.get('studentId');
  const cohortId = urlParams.get('cohortId');
  
  // Mock student data (in production, fetch from API using studentId)
  const mockStudent = {
    id: studentId || "student-001",
    name: "Sarah Johnson",
    username: "sarah.johnson",
    cohortName: "Paramedic Class Fall 2024",
    certificationLevel: "paramedic",
    status: "active",
    joinedDate: new Date("2024-09-15"),
    contactInfo: {
      email: "sarah.johnson@email.com",
      phone: "(555) 123-4567",
      address: "123 Main St, City, ST 12345"
    },
    progress: {
      overallCompletion: 78,
      hoursCompleted: 89,
      hoursRequired: 120,
      skillsCompleted: 45,
      skillsRequired: 60,
      lastActivity: new Date("2024-11-25")
    }
  };

  // Mock shift data with more comprehensive details
  const mockShifts = [
    {
      id: "shift-001",
      date: new Date("2024-11-20"),
      startTime: "08:00",
      endTime: "16:00",
      hours: 8,
      actualHours: 8, // Hours earned (0 if absent)
      location: "Metro General Hospital",
      supervisor: "Dr. Emily Smith",
      supervisorEmail: "emily.smith@metrohealth.org",
      department: "Emergency Department",
      status: "completed",
      attendanceStatus: "present",
      notes: "Excellent performance during cardiac arrest response. Demonstrated strong clinical decision-making skills.",
      skills: ["IV insertion", "Patient assessment", "Medication administration", "Documentation"],
      shiftEvaluation: "complete"
    },
    {
      id: "shift-002",
      date: new Date("2024-11-22"),
      startTime: "18:00",
      endTime: "06:00",
      hours: 12,
      actualHours: 12,
      location: "City Fire Station 12",
      supervisor: "Captain Mike Jones",
      supervisorEmail: "mjones@cityfire.gov",
      department: "Emergency Medical Services",
      status: "completed",
      attendanceStatus: "present",
      notes: "Night shift rotation. Responded to 8 emergency calls including trauma and medical emergencies.",
      skills: ["Airway management", "Trauma assessment", "Radio communication", "Equipment maintenance"],
      shiftEvaluation: "complete"
    },
    {
      id: "shift-003",
      date: new Date("2024-11-25"),
      startTime: "12:00",
      endTime: "20:00",
      hours: 8,
      actualHours: 8,
      location: "Regional Medical Center",
      supervisor: "Dr. Jennifer Brown",
      supervisorEmail: "jbrown@regionalmed.org",
      department: "Intensive Care Unit",
      status: "completed",
      attendanceStatus: "present",
      notes: "ICU clinical rotation. Observed advanced life support procedures and critical care protocols.",
      skills: ["Ventilator monitoring", "Critical care procedures", "Family communication", "Chart review"],
      shiftEvaluation: "incomplete"
    },
    {
      id: "shift-004",
      date: new Date("2024-11-28"),
      startTime: "09:00",
      endTime: "17:00",
      hours: 8,
      actualHours: null, // Will be set when marked completed/absent
      location: "Downtown Ambulance Service",
      supervisor: "Paramedic Lisa Wilson",
      supervisorEmail: "lwilson@downtownems.com",
      department: "Field Operations",
      status: "scheduled",
      attendanceStatus: "pending",
      notes: "Upcoming field rotation focusing on advanced cardiac life support scenarios.",
      skills: ["ACLS protocols", "Field assessment", "Transport procedures", "Team leadership"],
      shiftEvaluation: "in-progress"
    },
    {
      id: "shift-005",
      date: new Date("2024-12-01"),
      startTime: "07:00",
      endTime: "19:00",
      hours: 12,
      actualHours: null,
      location: "Children's Hospital",
      supervisor: "Dr. Robert Davis",
      supervisorEmail: "rdavis@childrenshosp.org",
      department: "Pediatric Emergency",
      status: "scheduled",
      attendanceStatus: "pending",
      notes: "Pediatric emergency medicine rotation. Focus on age-specific assessment and treatment protocols.",
      skills: ["Pediatric assessment", "Age-appropriate communication", "Family-centered care", "Specialized equipment"],
      shiftEvaluation: null
    },
    {
      id: "shift-006",
      date: new Date("2024-12-05"),
      startTime: "16:00",
      endTime: "08:00",
      hours: 16,
      actualHours: null,
      location: "Trauma Center East",
      supervisor: "Dr. Angela Martinez",
      supervisorEmail: "amartinez@traumaeast.org",
      department: "Trauma Surgery",
      status: "scheduled",
      attendanceStatus: "pending",
      notes: "Extended trauma center rotation including OR observation and post-operative care.",
      skills: ["Trauma protocols", "Surgical observation", "Post-op monitoring", "Multi-disciplinary rounds"],
      shiftEvaluation: null
    }
  ];

  const completedShifts = mockShifts.filter(shift => shift.status === "completed");
  const upcomingShifts = mockShifts.filter(shift => shift.status === "scheduled");

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-100 text-green-800";
      case "scheduled": return "bg-blue-100 text-blue-800";
      case "cancelled": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getShiftEvaluationColor = (evaluation: string | null) => {
    switch (evaluation) {
      case "complete": return "bg-green-100 text-green-800 border-green-200";
      case "incomplete": return "bg-red-100 text-red-800 border-red-200";
      case "in-progress": return "bg-yellow-100 text-yellow-800 border-yellow-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getCertificationDisplay = (level: string) => {
    switch (level) {
      case "emr": return "Emergency Medical Responder";
      case "emt": return "Emergency Medical Technician";
      case "aemt": return "Advanced Emergency Medical Technician";
      case "paramedic": return "Paramedic";
      default: return level;
    }
  };

  const handleMarkCompleted = (shiftId: string) => {
    // TODO: API call to mark shift as completed
    console.log(`Marking shift ${shiftId} as completed`);
    // This would update the shift status and move it to completed tab
  };

  const handleMarkAbsent = (shiftId: string) => {
    // TODO: API call to mark shift as absent
    console.log(`Marking shift ${shiftId} as absent`);
    // This would update the shift status to absent
  };

  return (
    <div className="space-y-6">
      {/* Header with Back Button */}
      <div className="flex items-center space-x-4">
        <Button 
          variant="outline" 
          onClick={() => setLocation('/manage-cohorts')}
          className="flex items-center space-x-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Cohorts</span>
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{mockStudent.name} - Shift Management</h1>
          <p className="text-gray-600">{mockStudent.cohortName} • {getCertificationDisplay(mockStudent.certificationLevel)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Student Info Sidebar */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="w-5 h-5 mr-2" />
                Student Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold">{mockStudent.name}</h3>
                <p className="text-sm text-gray-600">ID: {mockStudent.username}</p>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center text-sm">
                  <Mail className="w-4 h-4 mr-2 text-gray-400" />
                  {mockStudent.contactInfo.email}
                </div>
                <div className="flex items-center text-sm">
                  <Phone className="w-4 h-4 mr-2 text-gray-400" />
                  {mockStudent.contactInfo.phone}
                </div>
                <div className="flex items-center text-sm">
                  <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                  {mockStudent.contactInfo.address}
                </div>
              </div>

              <div className="pt-4 border-t">
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Overall Progress</span>
                      <span className="font-medium">{mockStudent.progress.overallCompletion}%</span>
                    </div>
                    <Progress value={mockStudent.progress.overallCompletion} className="h-2" />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-gray-600">Hours</p>
                      <p className="font-medium">{mockStudent.progress.hoursCompleted}/{mockStudent.progress.hoursRequired}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Skills</p>
                      <p className="font-medium">{mockStudent.progress.skillsCompleted}/{mockStudent.progress.skillsRequired}</p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="text-lg">Shift Statistics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3">
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <p className="text-2xl font-bold text-green-600">{completedShifts.length}</p>
                  <p className="text-sm text-green-700">Completed</p>
                </div>
                <div className="text-center p-3 bg-blue-50 rounded-lg">
                  <p className="text-2xl font-bold text-blue-600">{upcomingShifts.length}</p>
                  <p className="text-sm text-blue-700">Upcoming</p>
                </div>
                <div className="text-center p-3 bg-purple-50 rounded-lg">
                  <p className="text-2xl font-bold text-purple-600">
                    {completedShifts.reduce((sum, shift) => sum + shift.hours, 0)}
                  </p>
                  <p className="text-sm text-purple-700">Total Hours</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3">
          <Tabs defaultValue="upcoming" className="w-full">
            <div className="flex justify-between items-center mb-4">
              <TabsList className="grid w-full max-w-md grid-cols-2">
                <TabsTrigger value="upcoming">Upcoming Shifts ({upcomingShifts.length})</TabsTrigger>
                <TabsTrigger value="completed">Completed Shifts ({completedShifts.length})</TabsTrigger>
              </TabsList>
              <Button className="flex items-center space-x-2">
                <Plus className="w-4 h-4" />
                <span>Schedule New Shift</span>
              </Button>
            </div>

            <TabsContent value="upcoming" className="space-y-4">
              {upcomingShifts.length === 0 ? (
                <Card>
                  <CardContent className="py-8 text-center text-gray-500">
                    <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                    <p>No upcoming shifts scheduled</p>
                  </CardContent>
                </Card>
              ) : (
                upcomingShifts.map((shift) => (
                  <Card key={shift.id}>
                    <CardContent className="p-6">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="font-semibold">{shift.location}</h3>
                            <Badge className={getStatusColor(shift.status)}>
                              {shift.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-600 mb-1">{shift.department}</p>
                          <div className="flex items-center text-sm text-gray-500">
                            <Calendar className="w-4 h-4 mr-1" />
                            {shift.date.toLocaleDateString()}
                          </div>
                          <div className="flex items-center text-sm text-gray-500">
                            <Clock className="w-4 h-4 mr-1" />
                            {shift.startTime} - {shift.endTime} ({shift.hours}h)
                          </div>
                        </div>
                        
                        <div>
                          <div className="mb-2">
                            <p className="font-medium text-sm">Preceptor</p>
                            <p className="text-sm">{shift.supervisor}</p>
                            <p className="text-xs text-gray-500">{shift.supervisorEmail}</p>
                          </div>
                          <div>
                            <p className="font-medium text-sm mb-1">Focus Skills</p>
                            <div className="flex flex-wrap gap-1">
                              {shift.skills.slice(0, 2).map((skill, index) => (
                                <Badge key={index} variant="outline" className="text-xs">
                                  {skill}
                                </Badge>
                              ))}
                              {shift.skills.length > 2 && (
                                <Badge variant="outline" className="text-xs">
                                  +{shift.skills.length - 2} more
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        
                        <div>
                          <div className="mb-2">
                            <p className="font-medium text-sm">Notes</p>
                            <p className="text-sm text-gray-600">{shift.notes}</p>
                          </div>
                          <div className="flex space-x-2 mt-4">
                            <Button size="sm" variant="outline">Edit</Button>
                            <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700 hover:bg-red-50">Drop Shift</Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>

            <TabsContent value="completed" className="space-y-6">
              {completedShifts.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center text-gray-500">
                    <CheckCircle className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                    <p className="text-lg">No completed shifts yet</p>
                  </CardContent>
                </Card>
              ) : (
                completedShifts.map((shift) => (
                  <Card key={shift.id}>
                    <CardContent className="p-6">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="font-semibold">{shift.location}</h3>
                            <Badge className={getStatusColor(shift.status)}>
                              <CheckCircle className="w-3 h-3 mr-1" />
                              {shift.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-600 mb-1">{shift.department}</p>
                          <div className="flex items-center text-sm text-gray-500">
                            <Calendar className="w-4 h-4 mr-1" />
                            {shift.date.toLocaleDateString()}
                          </div>
                          <div className="flex items-center text-sm text-gray-500">
                            <Clock className="w-4 h-4 mr-1" />
                            {shift.startTime} - {shift.endTime} ({shift.hours}h)
                          </div>
                        </div>
                        
                        <div>
                          <div className="mb-2">
                            <p className="font-medium text-sm">Preceptor</p>
                            <p className="text-sm">{shift.supervisor}</p>
                            <p className="text-xs text-gray-500">{shift.supervisorEmail}</p>
                          </div>
                          {shift.shiftEvaluation && (
                            <div>
                              <p className="font-medium text-sm">Shift Evaluation</p>
                              <div className="flex items-center space-x-2">
                                <Badge variant="outline" className={`text-xs ${getShiftEvaluationColor(shift.shiftEvaluation)}`}>
                                  {shift.shiftEvaluation}
                                </Badge>
                              </div>
                            </div>
                          )}
                        </div>
                        
                        <div>
                          <p className="font-medium text-sm mb-1">Skills Practiced</p>
                          <div className="flex flex-wrap gap-1 mb-2">
                            {shift.skills.map((skill, index) => (
                              <Badge key={index} variant="outline" className="text-xs">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        
                        <div>
                          <div className="flex flex-col space-y-2 mt-4">
                            <Button size="sm" variant="outline" className="w-full">View Details</Button>
                            <Button size="sm" variant="outline" className="w-full">Download Report</Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button size="sm" variant="outline" className="flex items-center justify-center space-x-1 w-full">
                                  <Settings className="w-3 h-3" />
                                  <span>Audit</span>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem 
                                  onClick={() => handleMarkCompleted(shift.id)}
                                  className="flex items-center space-x-2 text-green-600"
                                >
                                  <UserCheck className="w-4 h-4" />
                                  <span>Verify as Completed</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  onClick={() => handleMarkAbsent(shift.id)}
                                  className="flex items-center space-x-2 text-red-600"
                                >
                                  <UserX className="w-4 h-4" />
                                  <span>Mark as Absent</span>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem className="flex items-center space-x-2 text-blue-600">
                                  <Settings className="w-4 h-4" />
                                  <span>Edit Evaluation</span>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}