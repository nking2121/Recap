import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, Download, User, Calendar, Clock, Award, Activity, BarChart3, CheckCircle, AlertCircle, Users, FlaskConical, Stethoscope, Heart, Siren, Baby, Car, Target, PlayCircle, MonitorPlay, Pill } from "lucide-react";
import { format } from "date-fns";

export default function StudentProgressReport() {
  const [selectedStudent, setSelectedStudent] = useState<string>("");
  const [selectedCohort, setSelectedCohort] = useState<string>("");

  // Fetch cohorts
  const { data: cohorts = [] } = useQuery({
    queryKey: ["/api/cohorts"],
  });

  // Fetch students for selected cohort
  const { data: students = [] } = useQuery({
    queryKey: ["/api/cohorts", selectedCohort, "students"],
    enabled: !!selectedCohort,
  });

  // Fetch student progress data
  const { data: progressData, isLoading: isLoadingProgress } = useQuery({
    queryKey: ["/api/students", selectedStudent, "progress-report"],
    enabled: !!selectedStudent,
  });

  // Mock comprehensive progress data for demonstration
  const mockProgressData = selectedStudent ? {
    student: {
      id: selectedStudent,
      name: "Sarah Johnson",
      email: "sarah.johnson@email.com",
      cohortName: "Paramedic 2024-P1",
      certificationLevel: "Paramedic",
      startDate: new Date("2024-01-15"),
      expectedGraduation: new Date("2024-12-15"),
      currentStatus: "Active"
    },
    overallProgress: {
      completionPercentage: 78,
      hoursCompleted: 320,
      hoursRequired: 410,
      skillsCompleted: 42,
      skillsRequired: 58,
      clinicalShiftsCompleted: 28,
      clinicalShiftsRequired: 35
    },
    fieldClinicalHours: {
      adultPatients: { completed: 85, required: 100 },
      pediatricPatients: { completed: 12, required: 20 },
      geriatricPatients: { completed: 28, required: 30 },
      cardiacCalls: { completed: 15, required: 20 },
      respiratoryCalls: { completed: 18, required: 25 },
      traumaCalls: { completed: 22, required: 30 },
      medicalCalls: { completed: 45, required: 50 },
      obstetricCalls: { completed: 3, required: 5 }
    },
    labRequirements: {
      isolatedSkills: { completed: 18, required: 21 },
      simulations: { completed: 12, required: 15 },
      optionalSkills: { completed: 8, required: 10 }
    },
    recentShifts: [
      {
        id: "shift-1",
        date: new Date("2024-08-05"),
        location: "Metro General Hospital",
        hours: 12,
        preceptor: "Dr. Michael Thompson",
        status: "Completed",
        pcrStatus: "Submitted",
        evaluationScore: 4.2
      },
      {
        id: "shift-2", 
        date: new Date("2024-08-02"),
        location: "City Fire Station 12",
        hours: 10,
        preceptor: "Paramedic James Wilson",
        status: "Completed",
        pcrStatus: "Submitted",
        evaluationScore: 4.5
      },
      {
        id: "shift-3",
        date: new Date("2024-07-29"),
        location: "Regional Medical Center",
        hours: 8,
        preceptor: "Dr. Lisa Chen",
        status: "Completed", 
        pcrStatus: "Under Review",
        evaluationScore: 4.0
      }
    ],
    skillAssessments: [
      {
        skill: "Advanced Airway Management",
        category: "Isolated Skills",
        dateCompleted: new Date("2024-07-25"),
        competencyLevel: "Successful",
        instructor: "Dr. Roberts"
      },
      {
        skill: "Cardiac Arrest Simulation",
        category: "Simulations",
        dateCompleted: new Date("2024-07-20"),
        competencyLevel: "Successful", 
        instructor: "Paramedic Davis"
      },
      {
        skill: "IV Access & Medication Admin",
        category: "Isolated Skills",
        dateCompleted: new Date("2024-07-15"),
        competencyLevel: "Successful",
        instructor: "Dr. Martinez"
      }
    ],
    alerts: [
      {
        type: "warning",
        message: "Behind on Pediatric Patient contacts - needs 8 more",
        priority: "medium"
      },
      {
        type: "info",
        message: "Excellent performance in recent evaluations",
        priority: "low"
      }
    ]
  } : null;

  const exportToStateForm = () => {
    if (!mockProgressData) return;

    const stateFormData = {
      studentInfo: mockProgressData.student,
      progressSummary: mockProgressData.overallProgress,
      fieldClinicalBreakdown: mockProgressData.fieldClinicalHours,
      labCompletions: mockProgressData.labRequirements,
      recentActivity: mockProgressData.recentShifts.slice(0, 10),
      skillAssessments: mockProgressData.skillAssessments,
      generatedDate: new Date().toISOString(),
      reportType: "State File Review Form"
    };

    // Create downloadable JSON file for state review
    const blob = new Blob([JSON.stringify(stateFormData, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${mockProgressData.student.name.replace(/\s+/g, '_')}_State_Review_Form_${format(new Date(), 'yyyy-MM-dd')}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getCompletionColor = (completed: number, required: number) => {
    const percentage = (completed / required) * 100;
    if (percentage >= 100) return "text-green-600";
    if (percentage >= 80) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div className="container mx-auto p-6 pb-16 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <FileText className="h-6 w-6 text-navy-800" />
            Individual Student Progress Report
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Generate comprehensive progress reports for state file review
          </p>
        </div>
        {selectedStudent && (
          <Button onClick={exportToStateForm} className="bg-navy-800 hover:bg-navy-900">
            <Download className="h-4 w-4 mr-2" />
            Export State Form
          </Button>
        )}
      </div>

      {/* Student Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Select Student
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Cohort</label>
              <Select value={selectedCohort} onValueChange={setSelectedCohort}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a cohort..." />
                </SelectTrigger>
                <SelectContent>
                  {(cohorts as any[]).map((cohort: any) => (
                    <SelectItem key={cohort.id} value={cohort.id}>
                      {cohort.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Student</label>
              <Select value={selectedStudent} onValueChange={setSelectedStudent} disabled={!selectedCohort}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a student..." />
                </SelectTrigger>
                <SelectContent>
                  {(students as any[]).map((student: any) => (
                    <SelectItem key={student.id} value={student.id}>
                      {student.name}
                    </SelectItem>
                  ))}
                  {/* Mock students for demonstration */}
                  <SelectItem value="student-1">Sarah Johnson</SelectItem>
                  <SelectItem value="student-2">Michael Chen</SelectItem>
                  <SelectItem value="student-3">Emily Rodriguez</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Progress Report */}
      {mockProgressData && (
        <div className="space-y-8">
          {/* Student Info Header */}
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <h3 className="font-semibold text-lg">{mockProgressData.student.name}</h3>
                  <p className="text-gray-600">{mockProgressData.student.email}</p>
                  <p className="text-sm text-gray-500">{mockProgressData.student.cohortName}</p>
                </div>
                <div>
                  <div className="space-y-1">
                    <p className="text-sm"><span className="font-medium">Certification Level:</span> {mockProgressData.student.certificationLevel}</p>
                    <p className="text-sm"><span className="font-medium">Start Date:</span> {format(mockProgressData.student.startDate, 'MMM dd, yyyy')}</p>
                    <p className="text-sm"><span className="font-medium">Expected Graduation:</span> {format(mockProgressData.student.expectedGraduation, 'MMM dd, yyyy')}</p>
                  </div>
                </div>
                <div>
                  <Badge variant={mockProgressData.student.currentStatus === 'Active' ? 'default' : 'secondary'}>
                    {mockProgressData.student.currentStatus}
                  </Badge>
                  <div className="mt-2">
                    <p className="text-2xl font-bold text-navy-800">{mockProgressData.overallProgress.completionPercentage}%</p>
                    <p className="text-sm text-gray-500">Overall Completion</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Overall Progress Summary */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold">Overall Progress</h3>
                  <p className="text-sm text-muted-foreground">
                    Paramedic Certification Requirements
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold">{mockProgressData.overallProgress.completionPercentage}%</div>
                  <Badge variant="secondary">
                    {mockProgressData.overallProgress.completionPercentage >= 100 ? "Complete" : 
                     mockProgressData.overallProgress.completionPercentage >= 75 ? "On Track" : "Needs Attention"}
                  </Badge>
                </div>
              </div>
              <Progress value={mockProgressData.overallProgress.completionPercentage} className="h-3" />
            </CardContent>
          </Card>

          {/* Tabbed Progress View */}
          <Tabs defaultValue="field_clinical" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="field_clinical" className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Field/Clinical
              </TabsTrigger>
              <TabsTrigger value="laboratory" className="flex items-center gap-2">
                <FlaskConical className="h-4 w-4" />
                Laboratory
              </TabsTrigger>
            </TabsList>

            <TabsContent value="field_clinical" className="mt-6">
              <Tabs defaultValue="hours" className="w-full">
                <TabsList className="flex justify-center w-full mb-6 gap-2" style={{ flexWrap: 'wrap' }}>
                  <TabsTrigger value="hours" className="flex flex-col items-center gap-1 text-xs px-1 py-2 min-h-[60px] max-w-[140px]">
                    <Clock className="h-4 w-4 flex-shrink-0" />
                    <span className="text-center leading-tight">Clinical Hours</span>
                  </TabsTrigger>
                  <TabsTrigger value="assessments" className="flex flex-col items-center gap-1 text-xs px-1 py-2 min-h-[60px] max-w-[140px]">
                    <Users className="h-4 w-4 flex-shrink-0" />
                    <span className="text-center leading-tight">Patient Assessments</span>
                  </TabsTrigger>
                  <TabsTrigger value="cardiac_skills" className="flex flex-col items-center gap-1 text-xs px-1 py-2 min-h-[60px] max-w-[140px]">
                    <Heart className="h-4 w-4 flex-shrink-0" />
                    <span className="text-center leading-tight">Cardiac Skills</span>
                  </TabsTrigger>
                  <TabsTrigger value="airway_skills" className="flex flex-col items-center gap-1 text-xs px-1 py-2 min-h-[60px] max-w-[140px]">
                    <Stethoscope className="h-4 w-4 flex-shrink-0" />
                    <span className="text-center leading-tight">Airway Skills</span>
                  </TabsTrigger>
                  <TabsTrigger value="iv_medication" className="flex flex-col items-center gap-1 text-xs px-1 py-2 min-h-[60px] max-w-[140px]">
                    <Pill className="h-4 w-4 flex-shrink-0" />
                    <span className="text-center leading-tight">IV and Medication Skills</span>
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="hours">
                  <Card className="bg-slate-100 dark:bg-navy-950/20 border-slate-200 dark:border-navy-900">
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Clock className="h-5 w-5" />
                          Clinical Hours
                        </div>
                        <div className="flex items-center gap-2">
                          <AlertCircle className="h-4 w-4 text-red-600" />
                          <span className="text-sm font-semibold">62%</span>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Clinical Other</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">156/200</span>
                              <Badge variant="secondary" className="text-xs">78%</Badge>
                            </div>
                          </div>
                          <Progress value={78} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Field Med First Responder</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">95/150</span>
                              <Badge variant="secondary" className="text-xs">63%</Badge>
                            </div>
                          </div>
                          <Progress value={63} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Field EMS</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">180/300</span>
                              <Badge variant="secondary" className="text-xs">60%</Badge>
                            </div>
                          </div>
                          <Progress value={60} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Capstone Field Internship</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">125/250</span>
                              <Badge variant="secondary" className="text-xs">50%</Badge>
                            </div>
                          </div>
                          <Progress value={50} className="h-2" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="assessments">
                  <Card className="bg-slate-100 dark:bg-navy-950/20 border-slate-200 dark:border-navy-900">
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Users className="h-5 w-5" />
                          Patient Assessments
                        </div>
                        <div className="flex items-center gap-2">
                          <AlertCircle className="h-4 w-4 text-yellow-600" />
                          <span className="text-sm font-semibold">75%</span>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-8">
                        <div>
                          <div className="bg-gradient-to-r from-slate-50 to-slate-100 dark:from-navy-950/30 dark:to-navy-950/30 rounded-lg p-4 mb-6">
                            <h4 className="text-xl font-bold text-center text-navy-900 dark:text-slate-200">
                              By Age
                            </h4>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium">Adult</span>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-muted-foreground">85/100</span>
                                  <Badge variant="secondary" className="text-xs">85%</Badge>
                                </div>
                              </div>
                              <Progress value={85} className="h-2" />
                            </div>
                            <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium">Pediatric</span>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-muted-foreground">12/20</span>
                                  <Badge variant="secondary" className="text-xs">60%</Badge>
                                </div>
                              </div>
                              <Progress value={60} className="h-2" />
                            </div>
                            <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium">Geriatric</span>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-muted-foreground">28/30</span>
                                  <Badge variant="secondary" className="text-xs">93%</Badge>
                                </div>
                              </div>
                              <Progress value={93} className="h-2" />
                            </div>
                          </div>
                        </div>
                        
                        <div className="border-t-2 border-gray-300 dark:border-gray-600 pt-8">
                          <div className="bg-gradient-to-r from-slate-50 to-slate-100 dark:from-navy-950/30 dark:to-navy-950/30 rounded-lg p-4 mb-6">
                            <h4 className="text-xl font-bold text-center text-navy-900 dark:text-slate-200">
                              By Pathology
                            </h4>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium">Cardiac Calls</span>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-muted-foreground">15/20</span>
                                  <Badge variant="secondary" className="text-xs">75%</Badge>
                                </div>
                              </div>
                              <Progress value={75} className="h-2" />
                            </div>
                            <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium">Respiratory Calls</span>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-muted-foreground">18/25</span>
                                  <Badge variant="secondary" className="text-xs">72%</Badge>
                                </div>
                              </div>
                              <Progress value={72} className="h-2" />
                            </div>
                            <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium">Trauma Calls</span>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-muted-foreground">22/30</span>
                                  <Badge variant="secondary" className="text-xs">73%</Badge>
                                </div>
                              </div>
                              <Progress value={73} className="h-2" />
                            </div>
                            <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium">Medical Calls</span>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-muted-foreground">45/50</span>
                                  <Badge variant="secondary" className="text-xs">90%</Badge>
                                </div>
                              </div>
                              <Progress value={90} className="h-2" />
                            </div>
                            <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium">Obstetric Calls</span>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-muted-foreground">3/5</span>
                                  <Badge variant="secondary" className="text-xs">60%</Badge>
                                </div>
                              </div>
                              <Progress value={60} className="h-2" />
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="cardiac_skills">
                  <Card className="bg-slate-100 dark:bg-navy-950/20 border-slate-200 dark:border-navy-900">
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Heart className="h-5 w-5" />
                          Cardiac Skills
                        </div>
                        <div className="flex items-center gap-2">
                          <AlertCircle className="h-4 w-4 text-yellow-600" />
                          <span className="text-sm font-semibold">78%</span>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">12-Lead ECG Acquisition</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">40/50</span>
                              <Badge variant="secondary" className="text-xs">80%</Badge>
                            </div>
                          </div>
                          <Progress value={80} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Defibrillation</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">20/25</span>
                              <Badge variant="secondary" className="text-xs">80%</Badge>
                            </div>
                          </div>
                          <Progress value={80} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Synchronized Cardioversion</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">15/20</span>
                              <Badge variant="secondary" className="text-xs">75%</Badge>
                            </div>
                          </div>
                          <Progress value={75} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Transcutaneous Pacing</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">12/15</span>
                              <Badge variant="secondary" className="text-xs">80%</Badge>
                            </div>
                          </div>
                          <Progress value={80} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Chest Compressions</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">42/50</span>
                              <Badge variant="secondary" className="text-xs">84%</Badge>
                            </div>
                          </div>
                          <Progress value={84} className="h-2" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="airway_skills">
                  <Card className="bg-slate-100 dark:bg-navy-950/20 border-slate-200 dark:border-navy-900">
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Stethoscope className="h-5 w-5" />
                          Airway Skills
                        </div>
                        <div className="flex items-center gap-2">
                          <AlertCircle className="h-4 w-4 text-yellow-600" />
                          <span className="text-sm font-semibold">76%</span>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Endotracheal Intubation</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">24/30</span>
                              <Badge variant="secondary" className="text-xs">80%</Badge>
                            </div>
                          </div>
                          <Progress value={80} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Supraglottic Airway</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">18/25</span>
                              <Badge variant="secondary" className="text-xs">72%</Badge>
                            </div>
                          </div>
                          <Progress value={72} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Cricothyrotomy</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">3/4</span>
                              <Badge variant="secondary" className="text-xs">75%</Badge>
                            </div>
                          </div>
                          <Progress value={75} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">PPV with BVM</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">20/25</span>
                              <Badge variant="secondary" className="text-xs">80%</Badge>
                            </div>
                          </div>
                          <Progress value={80} className="h-2" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="iv_medication">
                  <Card className="bg-slate-100 dark:bg-navy-950/20 border-slate-200 dark:border-navy-900">
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Pill className="h-5 w-5" />
                          IV and Medication Skills
                        </div>
                        <div className="flex items-center gap-2">
                          <AlertCircle className="h-4 w-4 text-yellow-600" />
                          <span className="text-sm font-semibold">71%</span>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">IM Injection</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">18/25</span>
                              <Badge variant="secondary" className="text-xs">72%</Badge>
                            </div>
                          </div>
                          <Progress value={72} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">IV Access</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">56/75</span>
                              <Badge variant="secondary" className="text-xs">75%</Badge>
                            </div>
                          </div>
                          <Progress value={75} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">IV Bolus Medication</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">28/40</span>
                              <Badge variant="secondary" className="text-xs">70%</Badge>
                            </div>
                          </div>
                          <Progress value={70} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Venous Blood Sampling</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">25/35</span>
                              <Badge variant="secondary" className="text-xs">71%</Badge>
                            </div>
                          </div>
                          <Progress value={71} className="h-2" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </TabsContent>

            <TabsContent value="laboratory" className="mt-6">
              <Tabs defaultValue="isolated_skills" className="w-full">
                <TabsList className="flex justify-center w-full mb-6 gap-2" style={{ flexWrap: 'wrap' }}>
                  <TabsTrigger value="isolated_skills" className="flex flex-col items-center gap-1 text-xs px-1 py-2 min-h-[60px] max-w-[140px]">
                    <FlaskConical className="h-4 w-4 flex-shrink-0" />
                    <span className="text-center leading-tight">Isolated Skills</span>
                  </TabsTrigger>
                  <TabsTrigger value="required_simulations" className="flex flex-col items-center gap-1 text-xs px-1 py-2 min-h-[60px] max-w-[140px]">
                    <PlayCircle className="h-4 w-4 flex-shrink-0" />
                    <span className="text-center leading-tight">Required Simulations</span>
                  </TabsTrigger>
                  <TabsTrigger value="simulation_skills" className="flex flex-col items-center gap-1 text-xs px-1 py-2 min-h-[60px] max-w-[140px]">
                    <MonitorPlay className="h-4 w-4 flex-shrink-0" />
                    <span className="text-center leading-tight">Simulation Skills</span>
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="isolated_skills">
                  <Card className="bg-green-100 dark:bg-green-950/20 border-green-200 dark:border-green-800">
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FlaskConical className="h-5 w-5" />
                          Isolated Skills
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          <span className="text-sm font-semibold">80%</span>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Administering IM Injection</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">20/25</span>
                              <Badge variant="secondary" className="text-xs">80%</Badge>
                            </div>
                          </div>
                          <Progress value={80} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Establishing IV Access</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">8/10</span>
                              <Badge variant="secondary" className="text-xs">80%</Badge>
                            </div>
                          </div>
                          <Progress value={80} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Performing Chest Compressions</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">32/40</span>
                              <Badge variant="secondary" className="text-xs">80%</Badge>
                            </div>
                          </div>
                          <Progress value={80} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Inserting Supraglottic Airway</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">16/20</span>
                              <Badge variant="secondary" className="text-xs">80%</Badge>
                            </div>
                          </div>
                          <Progress value={80} className="h-2" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="required_simulations">
                  <Card className="bg-green-100 dark:bg-green-950/20 border-green-200 dark:border-green-800">
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <PlayCircle className="h-5 w-5" />
                          Required Simulations
                        </div>
                        <div className="flex items-center gap-2">
                          <AlertCircle className="h-4 w-4 text-yellow-600" />
                          <span className="text-sm font-semibold">79%</span>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Behavioral Simulation</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">5/6</span>
                              <Badge variant="secondary" className="text-xs">83%</Badge>
                            </div>
                          </div>
                          <Progress value={83} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Cardiac Arrest Scenario</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">16/20</span>
                              <Badge variant="secondary" className="text-xs">80%</Badge>
                            </div>
                          </div>
                          <Progress value={80} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Respiratory Simulation</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">10/12</span>
                              <Badge variant="secondary" className="text-xs">83%</Badge>
                            </div>
                          </div>
                          <Progress value={83} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Trauma Simulation (Adult)</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">8/10</span>
                              <Badge variant="secondary" className="text-xs">80%</Badge>
                            </div>
                          </div>
                          <Progress value={80} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Uncomplicated OB Delivery</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">6/8</span>
                              <Badge variant="secondary" className="text-xs">75%</Badge>
                            </div>
                          </div>
                          <Progress value={75} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Neurological Simulation</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">6/8</span>
                              <Badge variant="secondary" className="text-xs">75%</Badge>
                            </div>
                          </div>
                          <Progress value={75} className="h-2" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="simulation_skills">
                  <Card className="bg-green-100 dark:bg-green-950/20 border-green-200 dark:border-green-800">
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <MonitorPlay className="h-5 w-5" />
                          Simulation Skills
                        </div>
                        <div className="flex items-center gap-2">
                          <AlertCircle className="h-4 w-4 text-yellow-600" />
                          <span className="text-sm font-semibold">79%</span>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Cricothyrotomy</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">3/4</span>
                              <Badge variant="secondary" className="text-xs">75%</Badge>
                            </div>
                          </div>
                          <Progress value={75} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Defibrillation</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">12/15</span>
                              <Badge variant="secondary" className="text-xs">80%</Badge>
                            </div>
                          </div>
                          <Progress value={80} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Endotracheal Intubation</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">24/30</span>
                              <Badge variant="secondary" className="text-xs">80%</Badge>
                            </div>
                          </div>
                          <Progress value={80} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">IV Infusion Medication</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">20/25</span>
                              <Badge variant="secondary" className="text-xs">80%</Badge>
                            </div>
                          </div>
                          <Progress value={80} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Performing Chest Compressions</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">28/35</span>
                              <Badge variant="secondary" className="text-xs">80%</Badge>
                            </div>
                          </div>
                          <Progress value={80} className="h-2" />
                        </div>
                        <div className="p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Venous Blood Sampling (Labs)</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">20/25</span>
                              <Badge variant="secondary" className="text-xs">80%</Badge>
                            </div>
                          </div>
                          <Progress value={80} className="h-2" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </TabsContent>
          </Tabs>
        </div>
      )}
    </div>
  );
}