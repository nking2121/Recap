import { useToast } from "@/hooks/use-toast";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { 
  FileText, 
  Download, 
  User, 
  Calendar, 
  Clock, 
  Award, 
  Activity, 
  BarChart3, 
  CheckCircle, 
  AlertCircle, 
  Users, 
  FlaskConical, 
  Stethoscope, 
  Heart, 
  Siren, 
  Baby, 
  Car, 
  Target, 
  PlayCircle, 
  MonitorPlay, 
  Pill,
  Syringe,
  ChevronDown,
  ChevronRight,
  Filter,
  FileDown
} from "lucide-react";
import { format } from "date-fns";

export default function AdminReports() {
  const [reportScope, setReportScope] = useState<string>("");
  const { toast } = useToast();
  const [reportType, setReportType] = useState<string>("");
  const [selectedStudent, setSelectedStudent] = useState<string>("");
  const [selectedCohort, setSelectedCohort] = useState<string>("");
  const [beginDate, setBeginDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [reportData, setReportData] = useState<any>(null);
  const [isRunningReport, setIsRunningReport] = useState(false);

  // Fetch cohorts
  const { data: cohorts = [] } = useQuery({
    queryKey: ["/api/cohorts"],
  });

  // Fetch students for selected cohort (when Individual scope is selected)
  const { data: students = [] } = useQuery({
    queryKey: ["/api/cohorts", selectedCohort, "students"],
    enabled: !!selectedCohort && reportScope === "individual",
  });

  // Report type options
  const reportTypes = [
    { value: "student-pcr", label: "Student PCR Report" },
    { value: "student-isolated-skills", label: "Student Isolated Skills Report" },
    { value: "student-lab-scenario", label: "Student Lab: Scenario Report" },
    { value: "student-lab-isolated", label: "Student Lab: Isolated Skills Report" },
    { value: "state-file-review", label: "State File Review" }
  ];

  const runReport = async () => {
    setIsRunningReport(true);

    if (reportType === "state-file-review") {
      try {
        const params = new URLSearchParams({
          cohortId: selectedCohort,
          scope: reportScope,
          ...(reportScope === "individual" && selectedStudent ? { studentId: selectedStudent } : {}),
        });
        const response = await fetch(`/api/reports/state-file-review?${params}`, { credentials: "include" });
        if (!response.ok) {
          const err = await response.json().catch(() => ({ error: "Unknown error" }));
          console.error("State File Review error:", err);
          toast({ title: "State File Review not created", description: err.error, variant: "destructive" });
          setIsRunningReport(false);
          return;
        }
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        // A whole cohort downloads as a zip with one official form per student
        const extension = blob.type.includes("zip") ? "zip" : "xlsx";
        a.download = `StateFileReview_${new Date().toISOString().split("T")[0]}.${extension}`;
        a.click();
        URL.revokeObjectURL(url);
      } catch (err) {
        console.error("State File Review fetch error:", err);
        toast({ title: "State File Review not created", description: "Could not reach the server. Please try again.", variant: "destructive" });
      }
      setIsRunningReport(false);
      return;
    }

    // Simulate API call for other report types
    setTimeout(() => {
      if (reportType === "student-progress") {
        setReportData(generateProgressReportData());
      } else {
        setReportData(generateListReportData());
      }
      setIsRunningReport(false);
    }, 1500);
  };

  const exportToExcel = () => {
    // In a real implementation, this would generate an actual Excel file
    console.log("Exporting to Excel...");
    // You could use a library like xlsx to generate actual Excel files
  };

  const exportToStateForm = (progressData: any, student: any) => {
    // In a real implementation, this would generate a state-compliant form
    console.log("Exporting to State Form...", { progressData, student });
    // This would generate a PDF or formatted document meeting state requirements
  };

  const generateProgressReportData = () => {
    if (reportScope === "individual") {
      return {
        type: "progress",
        student: {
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
        }
      };
    } else {
      // Cohort progress report
      return {
        type: "cohort-progress",
        cohort: {
          name: "Paramedic 2024-P1",
          students: 15,
          startDate: new Date("2024-01-15"),
          expectedGraduation: new Date("2024-12-15")
        },
        overallStats: {
          averageCompletion: 72,
          studentsOnTrack: 12,
          studentsAtRisk: 3,
          totalHoursCompleted: 4800,
          totalHoursRequired: 6150
        },
        studentsList: [
          { name: "Sarah Johnson", completion: 78, hoursCompleted: 320, status: "On Track" },
          { name: "Mike Chen", completion: 85, hoursCompleted: 348, status: "On Track" },
          { name: "Emily Rodriguez", completion: 45, hoursCompleted: 184, status: "At Risk" },
          { name: "John Davis", completion: 92, hoursCompleted: 377, status: "On Track" },
          { name: "Lisa Martinez", completion: 67, hoursCompleted: 275, status: "On Track" }
        ]
      };
    }
  };

  const generateListReportData = () => {
    const baseEntries = [
      {
        id: "entry-1",
        studentName: "Sarah Johnson",
        submittedBy: "Dr. Michael Thompson",
        submissionDate: new Date("2024-08-05T14:30:00"),
        lastModified: new Date("2024-08-05T16:45:00"),
        status: "Completed",
        details: getReportDetails(reportType)
      },
      {
        id: "entry-2",
        studentName: "Mike Chen",
        submittedBy: "Paramedic James Wilson",
        submissionDate: new Date("2024-08-04T09:15:00"),
        lastModified: new Date("2024-08-04T11:20:00"),
        status: "Under Review",
        details: getReportDetails(reportType)
      },
      {
        id: "entry-3",
        studentName: "Emily Rodriguez",
        submittedBy: "Dr. Lisa Chen",
        submissionDate: new Date("2024-08-03T16:45:00"),
        lastModified: new Date("2024-08-03T18:30:00"),
        status: "Completed",
        details: getReportDetails(reportType)
      }
    ];

    return {
      type: "list",
      reportType,
      entries: baseEntries
    };
  };

  const getReportDetails = (type: string) => {
    switch (type) {
      case "student-pcr":
        return {
          incidentNumber: "EMS-2024-0805-001",
          location: "Metro General Hospital",
          chiefComplaint: "Chest Pain",
          treatmentProvided: "O2 Therapy, IV Access, Cardiac Monitoring",
          transportDecision: "Emergency Transport",
          vitalSigns: "BP: 140/90, HR: 88, RR: 18, SpO2: 96%"
        };
      case "student-isolated-skills":
        return {
          skillName: "Advanced Airway Management",
          competencyLevel: "Successful",
          instructor: "Dr. Roberts",
          attempts: 1,
          notes: "Excellent technique, proper equipment handling"
        };
      case "student-lab-scenario":
        return {
          scenarioName: "Cardiac Arrest Simulation",
          scenario: "Adult Cardiac Arrest - VFib",
          teamLeader: "Sarah Johnson",
          performance: "Excellent CPR quality, appropriate drug therapy",
          timeToROSC: "8 minutes"
        };
      case "student-lab-isolated":
        return {
          skillName: "IV Access & Medication Admin",
          equipmentUsed: "18G IV catheter, Normal Saline",
          successRate: "100%",
          timeToComplete: "3 minutes",
          notes: "Clean technique, proper site selection"
        };
      default:
        return {};
    }
  };

  const renderProgressReport = () => {
    if (!reportData || reportData.type !== "progress" && reportData.type !== "cohort-progress") return null;

    if (reportData.type === "cohort-progress") {
      return (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Users className="w-5 h-5" />
                <span>Cohort Overview - {reportData.cohort.name}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">{reportData.overallStats.studentsOnTrack}</div>
                  <div className="text-sm text-gray-500">Students On Track</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-600">{reportData.overallStats.studentsAtRisk}</div>
                  <div className="text-sm text-gray-500">Students At Risk</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-navy-800">{reportData.overallStats.averageCompletion}%</div>
                  <div className="text-sm text-gray-500">Average Completion</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-navy-800">{reportData.overallStats.totalHoursCompleted}</div>
                  <div className="text-sm text-gray-500">Total Hours</div>
                </div>
              </div>
              
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student Name</TableHead>
                    <TableHead>Completion %</TableHead>
                    <TableHead>Hours Completed</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reportData.studentsList.map((student: any, index: number) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{student.name}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Progress value={student.completion} className="w-20" />
                          <span>{student.completion}%</span>
                        </div>
                      </TableCell>
                      <TableCell>{student.hoursCompleted}</TableCell>
                      <TableCell>
                        <Badge variant={student.status === "On Track" ? "default" : "destructive"}>
                          {student.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      );
    }

    // Individual student progress report - matches the student portal "My Progress" page exactly
    const mockProgress = {
      certificationLevel: "paramedic",
      overallCompletion: 78,
      tabs: [
        {
          id: "field_clinical",
          name: "Field/Clinical",
          color: "blue",
          icon: Clock,
          categories: [
            {
              id: "hours",
              name: "Field & Clinical Hours",
              icon: Clock,
              requirements: [
                { name: "Emergency Department", completed: 45, required: 60, percentage: 75 },
                { name: "ICU", completed: 32, required: 45, percentage: 71 },
                { name: "Labor and Delivery", completed: 18, required: 25, percentage: 72 },
                { name: "Psych", completed: 12, required: 20, percentage: 60 },
                { name: "Medical Director", completed: 8, required: 15, percentage: 53 },
                { name: "Other", completed: 25, required: 35, percentage: 71 },
                { name: "Field Med First Responder", completed: 95, required: 150, percentage: 63 },
                { name: "Field EMS", completed: 180, required: 300, percentage: 60 },
                { name: "Capstone Field Internship", completed: 125, required: 250, percentage: 50 },
                { name: "Total Hours", completed: 540, required: 900, percentage: 60 }
              ]
            },
            {
              id: "patient_assessments",
              name: "Patient Assessments",
              icon: Users,
              sections: [
                {
                  id: "by_age",
                  name: "By Age",
                  requirements: [
                    { name: "Neonate", completed: 6, required: 10, percentage: 60 },
                    { name: "Infant", completed: 10, required: 15, percentage: 67 },
                    { name: "Toddler", completed: 14, required: 20, percentage: 70 },
                    { name: "School Aged", completed: 18, required: 25, percentage: 72 },
                    { name: "Adolescent", completed: 22, required: 30, percentage: 73 },
                    { name: "Total Pediatric", completed: 70, required: 85, percentage: 82 },
                    { name: "Adult", completed: 85, required: 100, percentage: 85 },
                    { name: "Geriatric", completed: 38, required: 50, percentage: 76 },
                    { name: "Total Patients", completed: 193, required: 200, percentage: 97 }
                  ]
                },
                {
                  id: "by_pathology",
                  name: "By Pathology",
                  requirements: [
                    { name: "Cardiac Arrest", completed: 18, required: 25, percentage: 72 },
                    { name: "Cardiac Dysrhythmia", completed: 22, required: 30, percentage: 73 },
                    { name: "Cardiac Pathology", completed: 32, required: 40, percentage: 80 },
                    { name: "Distressed Neonate", completed: 6, required: 10, percentage: 60 },
                    { name: "OB Delivery Normal", completed: 12, required: 15, percentage: 80 },
                    { name: "Neuro Pathology", completed: 28, required: 35, percentage: 80 },
                    { name: "Other Medical Complaint", completed: 38, required: 50, percentage: 76 },
                    { name: "Psychiatric", completed: 15, required: 20, percentage: 75 },
                    { name: "Respiratory Pathology", completed: 36, required: 45, percentage: 80 },
                    { name: "Trauma", completed: 45, required: 60, percentage: 75 }
                  ]
                }
              ]
            },
            {
              id: "cardiac_skills",
              name: "Cardiac Skills",
              icon: Activity,
              requirements: [
                { name: "Chest Compressions", completed: 38, required: 50, percentage: 76 },
                { name: "Defibrillation", completed: 18, required: 25, percentage: 72 },
                { name: "Synchronized Cardioversion", completed: 10, required: 15, percentage: 67 },
                { name: "Transcutaneous Pacing", completed: 6, required: 10, percentage: 60 }
              ]
            },
            {
              id: "airway_skills",
              name: "Airway Skills",
              icon: Stethoscope,
              requirements: [
                { name: "Cricothyrotomy", completed: 3, required: 5, percentage: 60 },
                { name: "Endotracheal Intubation", completed: 28, required: 40, percentage: 70 },
                { name: "Endotracheal Suction", completed: 22, required: 30, percentage: 73 },
                { name: "FBAO Removal McGill", completed: 10, required: 15, percentage: 67 },
                { name: "Needle Decompression", completed: 6, required: 10, percentage: 60 },
                { name: "PPV with BVM", completed: 38, required: 50, percentage: 76 },
                { name: "Supraglottic Airway", completed: 18, required: 25, percentage: 72 },
                { name: "Waveform Capnography", completed: 25, required: 35, percentage: 71 }
              ]
            },
            {
              id: "iv_medication",
              name: "IV & Medication Skills",
              icon: Syringe,
              requirements: [
                { name: "Establishing IO Access", completed: 95, required: 120, percentage: 79 },
                { name: "Establishing IV Access", completed: 110, required: 140, percentage: 79 },
                { name: "IM Injection", completed: 45, required: 60, percentage: 75 },
                { name: "Intraosseous Medication", completed: 18, required: 25, percentage: 72 },
                { name: "Intranasal Medication", completed: 22, required: 30, percentage: 73 },
                { name: "IV Infusion Medication", completed: 65, required: 80, percentage: 81 },
                { name: "Other Med Administration", completed: 38, required: 50, percentage: 76 },
                { name: "Venous Blood Sampling", completed: 42, required: 55, percentage: 76 }
              ]
            },
            {
              id: "capstone",
              name: "Capstone",
              icon: CheckCircle,
              requirements: [
                { name: "Leadership Call", completed: 45, required: 60, percentage: 75 },
                { name: "Team Leader", completed: 32, required: 45, percentage: 71 },
                { name: "Field Internship Hours", completed: 125, required: 250, percentage: 50 }
              ]
            }
          ]
        },
        {
          id: "laboratory",
          name: "Laboratory",
          color: "green",
          icon: FlaskConical,
          categories: [
            {
              id: "isolated_skills",
              name: "Isolated Skills",
              icon: Target,
              requirements: [
                { name: "Advanced Airway Management", completed: 8, required: 10, percentage: 80 },
                { name: "IV Access & Medication Admin", completed: 15, required: 18, percentage: 83 },
                { name: "Cardiac Monitoring & Defibrillation", completed: 12, required: 15, percentage: 80 },
                { name: "Patient Assessment Skills", completed: 18, required: 20, percentage: 90 },
                { name: "Trauma Management", completed: 14, required: 16, percentage: 88 },
                { name: "Pediatric Emergency Care", completed: 10, required: 12, percentage: 83 },
                { name: "Obstetric & Gynecologic", completed: 6, required: 8, percentage: 75 },
                { name: "Behavioral & Psychiatric", completed: 5, required: 6, percentage: 83 },
                { name: "Geriatric Assessment", completed: 7, required: 8, percentage: 88 },
                { name: "Pharmacology Applications", completed: 16, required: 20, percentage: 80 }
              ]
            },
            {
              id: "required_simulations",
              name: "Required Simulations",
              icon: MonitorPlay,
              requirements: [
                { name: "Cardiac Arrest Team Leader", completed: 8, required: 10, percentage: 80 },
                { name: "Respiratory Failure Management", completed: 6, required: 8, percentage: 75 },
                { name: "Multi-System Trauma", completed: 5, required: 7, percentage: 71 },
                { name: "Pediatric Cardiac Arrest", completed: 4, required: 6, percentage: 67 },
                { name: "Obstetric Emergency", completed: 3, required: 4, percentage: 75 },
                { name: "Psychiatric Crisis Intervention", completed: 2, required: 3, percentage: 67 },
                { name: "Mass Casualty Incident", completed: 2, required: 3, percentage: 67 },
                { name: "Toxicological Emergency", completed: 3, required: 4, percentage: 75 },
                { name: "Environmental Emergency", completed: 2, required: 3, percentage: 67 },
                { name: "Geriatric Assessment", completed: 4, required: 5, percentage: 80 }
              ]
            },
            {
              id: "simulation_skills",
              name: "Simulation Skills",
              icon: PlayCircle,
              requirements: [
                { name: "Cricothyrotomy", completed: 3, required: 4, percentage: 75 },
                { name: "Defibrillation", completed: 12, required: 15, percentage: 80 },
                { name: "End-tidal CO2 Monitoring & Interpretation", completed: 16, required: 20, percentage: 80 },
                { name: "Endotracheal Intubation", completed: 24, required: 30, percentage: 80 },
                { name: "Establishing IO Access", completed: 12, required: 15, percentage: 80 },
                { name: "FBAO Removal with Magill Forceps", completed: 10, required: 12, percentage: 83 },
                { name: "IM Injection", completed: 16, required: 20, percentage: 80 },
                { name: "Intraosseous Medication", completed: 6, required: 8, percentage: 75 },
                { name: "Intranasal Medication", completed: 10, required: 12, percentage: 83 },
                { name: "IV Infusion Medication", completed: 20, required: 25, percentage: 80 },
                { name: "Needle Decompression", completed: 6, required: 8, percentage: 75 },
                { name: "Other Med. Administration (PO/SL/TD/Etc.)", completed: 14, required: 18, percentage: 78 },
                { name: "Performing Chest Compressions", completed: 28, required: 35, percentage: 80 },
                { name: "Performing Endotracheal Suctioning", completed: 14, required: 18, percentage: 78 },
                { name: "Performing PPV with BVM", completed: 20, required: 25, percentage: 80 },
                { name: "Supraglottic Airway", completed: 16, required: 20, percentage: 80 },
                { name: "Synchronized Cardioversion", completed: 6, required: 8, percentage: 75 },
                { name: "Transcutaneous Pacing", completed: 5, required: 6, percentage: 83 },
                { name: "Venous Blood Sampling (Labs)", completed: 20, required: 25, percentage: 80 }
              ]
            }
          ]
        }
      ]
    };

    const getColorClasses = (color: string) => {
      const colors = {
        blue: "bg-slate-100 dark:bg-navy-950/20 border-slate-200 dark:border-navy-900",
        green: "bg-green-100 dark:bg-green-950/20 border-green-200 dark:border-green-800"
      };
      return colors[color as keyof typeof colors] || colors.blue;
    };

    const getStatusIcon = (percentage: number) => {
      if (percentage >= 100) return <CheckCircle className="h-4 w-4 text-green-600" />;
      if (percentage >= 75) return <AlertCircle className="h-4 w-4 text-yellow-600" />;
      return <AlertCircle className="h-4 w-4 text-red-600" />;
    };

    const getStatusColor = (percentage: number): "default" | "secondary" | "destructive" | "outline" => {
      if (percentage >= 100) return "default";
      if (percentage >= 75) return "secondary";
      return "destructive";
    };

    return (
      <div className="container mx-auto p-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <BarChart3 className="h-8 w-8 text-navy-800" />
              <h1 className="text-3xl font-bold">Individual Progress Report</h1>
            </div>
            <div className="flex gap-2">
              <Button 
                onClick={() => exportToExcel()}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Export to Excel
              </Button>
              <Button 
                onClick={() => exportToStateForm(mockProgress, reportData.student)}
                variant="outline"
                className="flex items-center gap-2"
              >
                <FileText className="h-4 w-4" />
                Export to State Form
              </Button>
            </div>
          </div>
          <p className="text-muted-foreground">
            {reportData.student.name} - {reportData.student.cohortName}
          </p>
          
          {/* Overall Progress */}
          <Card className="mt-4">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold">Overall Progress</h3>
                  <p className="text-sm text-muted-foreground">
                    {mockProgress.certificationLevel.charAt(0).toUpperCase() + mockProgress.certificationLevel.slice(1)} Certification Requirements
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold">{mockProgress.overallCompletion}%</div>
                  <Badge variant={getStatusColor(mockProgress.overallCompletion)}>
                    {mockProgress.overallCompletion >= 100 ? "Complete" : 
                     mockProgress.overallCompletion >= 75 ? "On Track" : "Needs Attention"}
                  </Badge>
                </div>
              </div>
              <Progress value={mockProgress.overallCompletion} className="h-3" />
            </CardContent>
          </Card>
        </div>

        {/* Tabbed Progress View */}
        <Tabs defaultValue="field_clinical" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            {mockProgress.tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <TabsTrigger key={tab.id} value={tab.id} className="flex items-center gap-2">
                  <Icon className="h-4 w-4" />
                  {tab.name}
                </TabsTrigger>
              );
            })}
          </TabsList>

          {mockProgress.tabs.map((tab) => (
            <TabsContent key={tab.id} value={tab.id} className="mt-6">
              <Tabs defaultValue={tab.categories[0]?.id} className="w-full">
                <TabsList className={`grid w-full mb-6 gap-2 ${tab.id === 'laboratory' ? 'grid-cols-3' : `grid-cols-${tab.categories.length}`} bg-gray-100 dark:bg-gray-800 p-1 rounded-lg`}>
                  {tab.categories.map((category) => {
                    const Icon = category.icon;
                    return (
                      <TabsTrigger 
                        key={category.id} 
                        value={category.id} 
                        className="flex flex-col items-center gap-1 text-xs px-3 py-3 min-h-[70px] rounded-md border border-transparent data-[state=active]:border-slate-200 data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:border-navy-400 shadow-sm data-[state=active]:shadow-md transition-all duration-200 hover:bg-gray-50 dark:hover:bg-gray-700"
                      >
                        <Icon className="h-5 w-5 flex-shrink-0 text-gray-600 dark:text-gray-300 data-[state=active]:text-navy-800 dark:data-[state=active]:text-navy-400" />
                        <span className="text-center leading-tight font-medium">{category.name}</span>
                      </TabsTrigger>
                    );
                  })}
                </TabsList>

                {tab.categories.map((category) => {
                  const Icon = category.icon;
                  
                  // Handle categories with sections (like Patient Assessments)
                  if (category.sections) {
                    const allRequirements = category.sections.flatMap(section => section.requirements);
                    const categoryCompletion = Math.round(
                      allRequirements.reduce((sum, req) => sum + req.percentage, 0) / allRequirements.length
                    );
                    
                    return (
                      <TabsContent key={category.id} value={category.id}>
                        <Card className={getColorClasses(tab.color)}>
                          <CardHeader>
                            <CardTitle className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Icon className="h-5 w-5" />
                                {category.name}
                              </div>
                              <div className="flex items-center gap-2">
                                {getStatusIcon(categoryCompletion)}
                                <span className="text-sm font-semibold">{categoryCompletion}%</span>
                              </div>
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="space-y-8">
                              {category.sections.map((section, sectionIndex) => (
                                <div key={section.id} className={sectionIndex > 0 ? "border-t-2 border-gray-300 dark:border-gray-600 pt-8" : ""}>
                                  <div className="bg-gradient-to-r from-slate-50 to-slate-100 dark:from-navy-950/30 dark:to-navy-950/30 rounded-lg p-4 mb-6">
                                    <h4 className="text-xl font-bold text-center text-navy-900 dark:text-slate-200">
                                      {section.name}
                                    </h4>
                                  </div>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {section.requirements.map((requirement, index) => (
                                      <div key={index} className="p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                                        <div className="flex justify-between items-center mb-2">
                                          <span className="text-sm font-medium">{requirement.name}</span>
                                          <div className="flex items-center gap-2">
                                            <span className="text-xs text-muted-foreground">
                                              {requirement.completed}/{requirement.required}
                                            </span>
                                            <Badge 
                                              variant={getStatusColor(requirement.percentage)}
                                              className="text-xs"
                                            >
                                              {requirement.percentage}%
                                            </Badge>
                                          </div>
                                        </div>
                                        <Progress 
                                          value={requirement.percentage} 
                                          className="h-2"
                                        />
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      </TabsContent>
                    );
                  }
                  
                  // Handle regular categories with requirements
                  const categoryCompletion = category.requirements ? Math.round(
                    category.requirements.reduce((sum, req) => sum + req.percentage, 0) / category.requirements.length
                  ) : 0;
                  
                  return (
                    <TabsContent key={category.id} value={category.id}>
                      <Card className={getColorClasses(tab.color)}>
                        <CardHeader>
                          <CardTitle className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Icon className="h-5 w-5" />
                              {category.name}
                            </div>
                            <div className="flex items-center gap-2">
                              {getStatusIcon(categoryCompletion)}
                              <span className="text-sm font-semibold">{categoryCompletion}%</span>
                            </div>
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {category.requirements?.map((requirement, index) => (
                              <div key={index} className="p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg">
                                <div className="flex justify-between items-center mb-2">
                                  <span className="text-sm font-medium">{requirement.name}</span>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs text-muted-foreground">
                                      {requirement.completed}/{requirement.required}
                                    </span>
                                    <Badge 
                                      variant={getStatusColor(requirement.percentage)}
                                      className="text-xs"
                                    >
                                      {requirement.percentage}%
                                    </Badge>
                                  </div>
                                </div>
                                <Progress 
                                  value={requirement.percentage} 
                                  className="h-2"
                                />
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>
                  );
                })}
              </Tabs>
            </TabsContent>
          ))}

        </Tabs>
      </div>
    );
  };

  const renderListReport = () => {
    if (!reportData || reportData.type !== "list") return null;

    return (
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <FileText className="w-5 h-5" />
              <span>{reportTypes.find(rt => rt.value === reportData.reportType)?.label} Entries</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {reportData.entries.map((entry: any) => (
                <Collapsible key={entry.id}>
                  <CollapsibleTrigger asChild>
                    <div className="flex items-center justify-between p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                      <div className="flex items-center space-x-4">
                        <ChevronRight className="w-4 h-4" />
                        <div>
                          <div className="font-medium">{entry.studentName}</div>
                          <div className="text-sm text-gray-500">
                            Submitted: {format(entry.submissionDate, "MMM dd, yyyy 'at' h:mm a")}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant={entry.status === "Completed" ? "default" : "secondary"}>
                          {entry.status}
                        </Badge>
                        <div className="text-sm text-gray-500">
                          by {entry.submittedBy}
                        </div>
                      </div>
                    </div>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="p-4 border-t bg-gray-50">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h4 className="font-medium mb-2">Submission Details</h4>
                          <div className="space-y-1 text-sm">
                            <div><strong>Last Modified:</strong> {format(entry.lastModified, "MMM dd, yyyy 'at' h:mm a")}</div>
                            <div><strong>Status:</strong> {entry.status}</div>
                          </div>
                        </div>
                        <div>
                          <h4 className="font-medium mb-2">Form Details</h4>
                          <div className="space-y-1 text-sm">
                            {Object.entries(entry.details).map(([key, value]: [string, any]) => (
                              <div key={key}>
                                <strong>{key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}:</strong> {value}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Reports</h1>
        <p className="text-gray-600">Generate comprehensive reports for students and cohorts</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Filter className="w-5 h-5" />
            <span>Report Filters</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Report Scope */}
            <div className="space-y-2">
              <Label htmlFor="report-scope">Report Scope</Label>
              <Select value={reportScope} onValueChange={setReportScope}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose scope" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="individual">Individual</SelectItem>
                  <SelectItem value="cohort">Cohort</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Report Type */}
            <div className="space-y-2">
              <Label htmlFor="report-type">Report Type</Label>
              <Select value={reportType} onValueChange={setReportType}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose report type" />
                </SelectTrigger>
                <SelectContent>
                  {reportTypes.map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Cohort Selection */}
            <div className="space-y-2">
              <Label htmlFor="cohort">Cohort</Label>
              <Select value={selectedCohort} onValueChange={setSelectedCohort}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose cohort" />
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

            {/* Student Selection (only when Individual is selected) */}
            {reportScope === "individual" && (
              <div className="space-y-2">
                <Label htmlFor="student">Student</Label>
                <Select value={selectedStudent} onValueChange={setSelectedStudent}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose student" />
                  </SelectTrigger>
                  <SelectContent>
                    {(students as any[]).map((student: any) => (
                      <SelectItem key={student.id} value={student.id}>
                        {student.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Begin Date */}
            <div className="space-y-2">
              <Label htmlFor="begin-date">Begin Date</Label>
              <Input
                id="begin-date"
                type="date"
                value={beginDate}
                onChange={(e) => setBeginDate(e.target.value)}
              />
            </div>

            {/* End Date */}
            <div className="space-y-2">
              <Label htmlFor="end-date">End Date</Label>
              <Input
                id="end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <div className="mt-6">
            <Button 
              onClick={runReport}
              disabled={
                !reportScope || !reportType || !selectedCohort || isRunningReport ||
                (reportScope === "individual" && reportType !== "state-file-review" && !selectedStudent)
              }
              className="flex items-center space-x-2"
            >
              <BarChart3 className="w-4 h-4" />
              <span>{isRunningReport ? "Running Report..." : "Run Report"}</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Report Results */}
      {reportData && (
        <div className="space-y-6">
          <Separator />
          <div>
            <h2 className="text-2xl font-bold mb-4">Report Results</h2>
            {reportType === "student-progress" ? renderProgressReport() : renderListReport()}
          </div>
        </div>
      )}
    </div>
  );
}