import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, Download, Filter, BarChart3, FileText, TrendingUp, Clock, Users, User, Activity, FlaskConical } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

export default function Reports() {
  const [selectedPeriod, setSelectedPeriod] = useState("week");
  const [selectedCohort, setSelectedCohort] = useState("");
  const [selectedSkill, setSelectedSkill] = useState("");

  // Sample data - in real app, this would come from API
  const cohorts = [
    { id: "cohort-1", name: "EMS Training Cohort A - 2025", students: 15 },
    { id: "cohort-2", name: "Advanced EMT Cohort B - 2025", students: 12 },
    { id: "cohort-3", name: "Paramedic Training Cohort C - 2025", students: 8 }
  ];

  // Get the selected cohort details to determine certification level
  const selectedCohortData = cohorts.find(c => c.id === selectedCohort);
  
  // Define actual EMS requirements based on certification levels
  const getRequirements = (cohortLevel: string) => {
    switch (cohortLevel) {
      case "emr":
        return {
          fieldClinical: {
            totalHours: 2,
            patientAssessments: 0,
            vitalSigns: 0,
            gemsisPCRs: 0
          },
          lab: {
            isolatedSkills: 67, // Core EMR Skills count
            simulations: 9, // Required Simulations count
            optionalSkills: 66 // Optional Skills count
          }
        };
      case "emt":
        return {
          fieldClinical: {
            totalHours: 122,
            patientAssessments: 80,
            vitalSigns: 50,
            gemsisPCRs: 80
          },
          lab: {
            isolatedSkills: 79, // Isolated Skills count
            simulations: 22, // Required Simulations count
            optionalSkills: 50 // Optional Skills estimate
          }
        };
      case "aemt":
        return {
          fieldClinical: {
            totalHours: 164,
            patientAssessments: 100,
            cardiacSkills: 15,
            airwaySkills: 21,
            ivMedicationSkills: 42,
            gemsisPCRs: 0
          },
          lab: {
            isolatedSkills: 10, // Lab Isolated Skills
            simulations: 33, // Required Simulations count
            optionalSkills: 25 // Optional Skills estimate
          }
        };
      case "paramedic":
        return {
          fieldClinical: {
            totalHours: 450,
            patientAssessments: 200,
            cardiacSkills: 35,
            airwaySkills: 45,
            ivMedicationSkills: 85,
            gemsisPCRs: 200
          },
          lab: {
            isolatedSkills: 125, // Estimated based on comprehensive paramedic training
            simulations: 50, // Required Simulations count
            optionalSkills: 75 // Optional Skills estimate
          }
        };
      default:
        return {
          fieldClinical: { totalHours: 0, patientAssessments: 0, vitalSigns: 0, gemsisPCRs: 0 },
          lab: { isolatedSkills: 0, simulations: 0, optionalSkills: 0 }
        };
    }
  };

  const requirements = selectedCohortData ? getRequirements(selectedCohortData.name.includes("EMR") ? "emr" : 
    selectedCohortData.name.includes("EMT") ? "emt" : 
    selectedCohortData.name.includes("AEMT") ? "aemt" : "paramedic") : 
    getRequirements("emt");

  // Define available skills based on certification level
  const getAvailableSkills = (cohortLevel: string) => {
    const baseSkills = [
      { id: "iv-access", name: "IV Access", category: "IV Skills" },
      { id: "iv-medication", name: "IV Medication Administration", category: "IV Skills" },
      { id: "io-access", name: "Intraosseous (IO) Access", category: "IV Skills" },
      { id: "im-injection", name: "Intramuscular (IM) Injection", category: "Medication Skills" },
      { id: "intranasal-medication", name: "Intranasal Medication", category: "Medication Skills" },
      { id: "oral-medication", name: "Oral Medication", category: "Medication Skills" },
      { id: "nebulized-medication", name: "Nebulized Medication", category: "Medication Skills" },
      { id: "sublingual-medication", name: "Sublingual Medication", category: "Medication Skills" },
      { id: "bvm-ventilation", name: "BVM Ventilation", category: "Airway Skills" },
      { id: "oral-suctioning", name: "Oral Suctioning", category: "Airway Skills" },
      { id: "opa-insertion", name: "OPA Insertion", category: "Airway Skills" },
      { id: "npa-insertion", name: "NPA Insertion", category: "Airway Skills" },
      { id: "supraglottic-airway", name: "Supraglottic Airway", category: "Airway Skills" },
      { id: "cpr-adult", name: "CPR - Adult", category: "Cardiac Skills" },
      { id: "cpr-pediatric", name: "CPR - Pediatric", category: "Cardiac Skills" },
      { id: "defibrillation", name: "Defibrillation", category: "Cardiac Skills" },
      { id: "ecg-acquisition", name: "12-Lead ECG Acquisition", category: "Cardiac Skills" },
      { id: "vital-signs", name: "Vital Signs Assessment", category: "Assessment Skills" },
      { id: "blood-glucose", name: "Blood Glucose Assessment", category: "Assessment Skills" },
      { id: "pulse-oximetry", name: "Pulse Oximetry", category: "Assessment Skills" }
    ];
    
    return baseSkills;
  };

  const availableSkills = selectedCohortData ? 
    getAvailableSkills(selectedCohortData.name.includes("EMR") ? "emr" : 
      selectedCohortData.name.includes("EMT") ? "emt" : 
      selectedCohortData.name.includes("AEMT") ? "aemt" : "paramedic") : 
    getAvailableSkills("emt");

  // Helper functions for requirement tracking
  const getRequirementDisplayName = (requirementId: string) => {
    switch (requirementId) {
      case "field-hours": return "Field Hours";
      case "clinical-hours": return "Clinical Hours";
      case "total-hours": return "Total Hours";
      case "pt-contacts-pediatric": return "Patient Contacts - Pediatric";
      case "pt-contacts-adult": return "Patient Contacts - Adult";
      case "pt-contacts-geriatric": return "Patient Contacts - Geriatric";
      case "pt-contacts-medical": return "Patient Contacts - Medical";
      case "pt-contacts-trauma": return "Patient Contacts - Trauma";
      case "pt-contacts-cardiac": return "Patient Contacts - Cardiac";
      case "pt-contacts-respiratory": return "Patient Contacts - Respiratory";
      case "pt-contacts-behavioral": return "Patient Contacts - Behavioral";
      case "pt-contacts-obstetric": return "Patient Contacts - Obstetric";
      default:
        const skill = availableSkills.find(s => s.id === requirementId);
        return skill ? skill.name : "Unknown Requirement";
    }
  };

  const getRequirementValue = (student: any, requirementId: string) => {
    switch (requirementId) {
      case "field-hours": return student.fieldHours;
      case "clinical-hours": return student.clinicalHours;
      case "total-hours": return student.fieldHours + student.clinicalHours;
      case "pt-contacts-pediatric": return student.pediatricAssessments;
      case "pt-contacts-adult": return student.adultAssessments;
      case "pt-contacts-geriatric": return student.geriatricAssessments;
      case "pt-contacts-medical": return student.medicalContacts;
      case "pt-contacts-trauma": return student.traumaContacts;
      case "pt-contacts-cardiac": return student.cardiacContacts;
      case "pt-contacts-respiratory": return student.respiratoryContacts;
      case "pt-contacts-behavioral": return student.behavioralContacts;
      case "pt-contacts-obstetric": return student.obstetricContacts;
      default:
        return student.skillCounts[requirementId] || 0;
    }
  };

  const getRequirementTarget = (requirementId: string, requirements: any) => {
    switch (requirementId) {
      case "field-hours": return Math.floor(requirements.fieldClinical.totalHours * 0.7);
      case "clinical-hours": return Math.floor(requirements.fieldClinical.totalHours * 0.3);
      case "total-hours": return requirements.fieldClinical.totalHours;
      case "pt-contacts-pediatric": return Math.floor(requirements.fieldClinical.patientAssessments * 0.25);
      case "pt-contacts-adult": return Math.floor(requirements.fieldClinical.patientAssessments * 0.5);
      case "pt-contacts-geriatric": return Math.floor(requirements.fieldClinical.patientAssessments * 0.25);
      case "pt-contacts-medical": return Math.floor(requirements.fieldClinical.patientAssessments * 0.4);
      case "pt-contacts-trauma": return Math.floor(requirements.fieldClinical.patientAssessments * 0.25);
      case "pt-contacts-cardiac": return Math.floor(requirements.fieldClinical.patientAssessments * 0.15);
      case "pt-contacts-respiratory": return Math.floor(requirements.fieldClinical.patientAssessments * 0.1);
      case "pt-contacts-behavioral": return Math.floor(requirements.fieldClinical.patientAssessments * 0.06);
      case "pt-contacts-obstetric": return Math.floor(requirements.fieldClinical.patientAssessments * 0.04);
      default:
        return requirementId.includes('iv') ? 15 : 
               requirementId.includes('medication') ? 20 :
               requirementId.includes('airway') || requirementId.includes('bvm') || requirementId.includes('suctioning') ? 25 :
               requirementId.includes('cpr') || requirementId.includes('cardiac') ? 18 : 30;
    }
  };

  const getRequirementCategory = (requirementId: string) => {
    switch (requirementId) {
      case "field-hours":
      case "clinical-hours":
      case "total-hours":
        return "Hours";
      case "pt-contacts-pediatric":
      case "pt-contacts-adult":
      case "pt-contacts-geriatric":
        return "Patient Contacts by Age";
      case "pt-contacts-medical":
      case "pt-contacts-trauma":
      case "pt-contacts-cardiac":
      case "pt-contacts-respiratory":
      case "pt-contacts-behavioral":
      case "pt-contacts-obstetric":
        return "Patient Contacts by Pathology";
      default:
        const skill = availableSkills.find(s => s.id === requirementId);
        return skill ? skill.category : "Skills";
    }
  };

  // Generate realistic progress data based on actual requirements
  const students = [
    "Sarah Johnson", "Mike Chen", "Emily Rodriguez", "John Davis", 
    "Lisa Martinez", "David Kim", "Rachel Thompson", "Alex Parker",
    "Jessica Wilson", "Ryan Cooper", "Amanda Foster", "Marcus Brown",
    "Nicole Taylor", "Kevin Anderson", "Stephanie Lee", "Brandon White"
  ];

  const shiftProgressData = students.slice(0, 8).map((name, index) => {
    const baseProgress = 0.6 + (Math.random() * 0.4); // 60-100% completion range
    const hoursCompleted = Math.floor(requirements.fieldClinical.totalHours * baseProgress);
    const assessmentsCompleted = Math.floor(requirements.fieldClinical.patientAssessments * baseProgress);
    
    // Generate progress for additional skill categories
    const cardiacProgress = requirements.fieldClinical.cardiacSkills ? 
      Math.floor(requirements.fieldClinical.cardiacSkills * baseProgress * 0.8) : 0;
    const airwayProgress = requirements.fieldClinical.airwaySkills ? 
      Math.floor(requirements.fieldClinical.airwaySkills * baseProgress * 0.75) : 0;
    const vitalSignsProgress = requirements.fieldClinical.vitalSigns ? 
      Math.floor(requirements.fieldClinical.vitalSigns * baseProgress * 0.85) : 0;

    // Generate specific skill counts
    const generateSkillCount = (baseCount: number) => Math.floor(baseCount * (0.7 + Math.random() * 0.3));
    const skillCounts: Record<string, number> = {};
    availableSkills.forEach(skill => {
      let baseCount;
      switch (skill.category) {
        case "IV Skills":
          baseCount = Math.floor(15 * baseProgress); // Base IV skills target
          break;
        case "Medication Skills":
          baseCount = Math.floor(20 * baseProgress); // Base medication skills target
          break;
        case "Airway Skills":
          baseCount = Math.floor(25 * baseProgress); // Base airway skills target
          break;
        case "Cardiac Skills":
          baseCount = Math.floor(18 * baseProgress); // Base cardiac skills target
          break;
        case "Assessment Skills":
          baseCount = Math.floor(30 * baseProgress); // Base assessment skills target
          break;
        default:
          baseCount = Math.floor(10 * baseProgress);
      }
      skillCounts[skill.id] = generateSkillCount(baseCount);
    });
    
    // Patient assessment by age breakdown
    const pediatricAssessments = assessmentsCompleted > 0 ? Math.floor(assessmentsCompleted * 0.25) : 0;
    const adultAssessments = assessmentsCompleted > 0 ? Math.floor(assessmentsCompleted * 0.5) : 0;
    const geriatricAssessments = assessmentsCompleted > 0 ? Math.floor(assessmentsCompleted * 0.25) : 0;
    
    // Patient contacts by pathology breakdown
    const medicalContacts = assessmentsCompleted > 0 ? Math.floor(assessmentsCompleted * 0.4) : 0;
    const traumaContacts = assessmentsCompleted > 0 ? Math.floor(assessmentsCompleted * 0.25) : 0;
    const cardiacContacts = assessmentsCompleted > 0 ? Math.floor(assessmentsCompleted * 0.15) : 0;
    const respiratoryContacts = assessmentsCompleted > 0 ? Math.floor(assessmentsCompleted * 0.1) : 0;
    const behavioralContacts = assessmentsCompleted > 0 ? Math.floor(assessmentsCompleted * 0.06) : 0;
    const obstetricContacts = assessmentsCompleted > 0 ? Math.floor(assessmentsCompleted * 0.04) : 0;
    
    return {
      student: name.split(' ').map(n => n.charAt(0).toUpperCase()).join('. '),
      fieldHours: Math.floor(hoursCompleted * 0.7), // 70% field hours
      clinicalHours: Math.floor(hoursCompleted * 0.3), // 30% clinical hours
      patientAssessments: assessmentsCompleted,
      pediatricAssessments,
      adultAssessments, 
      geriatricAssessments,
      medicalContacts,
      traumaContacts,
      cardiacContacts,
      respiratoryContacts,
      behavioralContacts,
      obstetricContacts,
      cardiacSkills: cardiacProgress,
      airwaySkills: airwayProgress,
      vitalSigns: vitalSignsProgress,
      skillCounts,
      totalRequired: requirements.fieldClinical.totalHours,
      assessmentRequired: requirements.fieldClinical.patientAssessments,
      cardiacRequired: requirements.fieldClinical.cardiacSkills || 0,
      airwayRequired: requirements.fieldClinical.airwaySkills || 0,
      vitalSignsRequired: requirements.fieldClinical.vitalSigns || 0,
      completionRate: Math.round(baseProgress * 100)
    };
  });

  const labProgressData = students.slice(0, 8).map((name, index) => {
    const baseProgress = 0.5 + (Math.random() * 0.5); // 50-100% completion range
    const isolatedCompleted = Math.floor(requirements.lab.isolatedSkills * baseProgress);
    const simulationsCompleted = Math.floor(requirements.lab.simulations * baseProgress);
    const optionalCompleted = Math.floor(requirements.lab.optionalSkills * baseProgress);
    const totalCompleted = isolatedCompleted + simulationsCompleted + optionalCompleted;
    const totalRequired = requirements.lab.isolatedSkills + requirements.lab.simulations + requirements.lab.optionalSkills;
    
    return {
      student: name.split(' ').map(n => n.charAt(0).toUpperCase()).join('. '),
      isolatedSkills: isolatedCompleted,
      simulations: simulationsCompleted,
      optionalSkills: optionalCompleted,
      totalRequired: totalRequired,
      isolatedRequired: requirements.lab.isolatedSkills,
      simulationsRequired: requirements.lab.simulations,
      optionalRequired: requirements.lab.optionalSkills,
      completionRate: Math.round((totalCompleted / totalRequired) * 100)
    };
  });

  const getTimeAgo = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    
    if (days > 0) {
      return `${days} day${days > 1 ? 's' : ''} ago`;
    } else {
      return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ready':
        return 'bg-green-100 text-green-800';
      case 'generating':
        return 'bg-yellow-100 text-yellow-800';
      case 'error':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const generateShiftReport = () => {
    // Export shift progress data with actual requirements
    const cohortLevel = selectedCohortData?.name.includes("EMR") ? "EMR" : 
      selectedCohortData?.name.includes("EMT") ? "EMT" : 
      selectedCohortData?.name.includes("AEMT") ? "AEMT" : "Paramedic";
      
    const reportData = {
      cohort: selectedCohortData?.name || "Selected Cohort",
      certificationLevel: cohortLevel,
      reportType: "Field/Clinical Shift Progress Report",
      reportPeriod: selectedPeriod === "full-program" ? "Full Program Duration" : 
                   selectedPeriod === "semester" ? "Current Semester" :
                   selectedPeriod === "quarter" ? "Current Quarter" :
                   selectedPeriod === "month" ? "Current Month" : "Current Week",
      generatedDate: new Date().toISOString(),
      selectedRequirement: selectedSkill && selectedSkill !== "all-skills" ? getRequirementDisplayName(selectedSkill) : null,
      requirements: {
        totalHours: requirements.fieldClinical.totalHours,
        patientAssessments: requirements.fieldClinical.patientAssessments,
        additionalRequirements: requirements.fieldClinical
      },
      studentProgress: shiftProgressData.map(student => ({
        studentName: student.student,
        fieldHours: student.fieldHours,
        clinicalHours: student.clinicalHours,
        totalHoursCompleted: student.fieldHours + student.clinicalHours,
        totalHoursRequired: student.totalRequired,
        patientAssessments: {
          total: student.patientAssessments,
          pediatric: student.pediatricAssessments,
          adult: student.adultAssessments,
          geriatric: student.geriatricAssessments,
          required: student.assessmentRequired
        },
        skills: {
          cardiac: `${student.cardiacSkills}/${student.cardiacRequired}`,
          airway: `${student.airwaySkills}/${student.airwayRequired}`,
          vitalSigns: `${student.vitalSigns}/${student.vitalSignsRequired}`
        },
        skillCounts: selectedSkill ? { [selectedSkill]: student.skillCounts[selectedSkill] || 0 } : student.skillCounts,
        completionRate: student.completionRate,
        status: student.completionRate >= 80 ? "On Track" : "Needs Attention"
      }))
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Cohort_Shift_Report_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const generateLabReport = () => {
    // Export lab requirements data with actual requirements
    const cohortLevel = selectedCohortData?.name.includes("EMR") ? "EMR" : 
      selectedCohortData?.name.includes("EMT") ? "EMT" : 
      selectedCohortData?.name.includes("AEMT") ? "AEMT" : "Paramedic";
      
    const reportData = {
      cohort: selectedCohortData?.name || "Selected Cohort",
      certificationLevel: cohortLevel,
      reportType: "Lab Requirements Progress Report",
      reportPeriod: selectedPeriod === "full-program" ? "Full Program Duration" : 
                   selectedPeriod === "semester" ? "Current Semester" :
                   selectedPeriod === "quarter" ? "Current Quarter" :
                   selectedPeriod === "month" ? "Current Month" : "Current Week",
      generatedDate: new Date().toISOString(),
      requirements: {
        isolatedSkills: requirements.lab.isolatedSkills,
        simulations: requirements.lab.simulations,
        optionalSkills: requirements.lab.optionalSkills,
        totalRequired: requirements.lab.isolatedSkills + requirements.lab.simulations + requirements.lab.optionalSkills
      },
      studentProgress: labProgressData.map(student => ({
        studentName: student.student,
        isolatedSkills: `${student.isolatedSkills}/${student.isolatedRequired}`,
        simulations: `${student.simulations}/${student.simulationsRequired}`,
        optionalSkills: `${student.optionalSkills}/${student.optionalRequired}`,
        totalCompleted: student.isolatedSkills + student.simulations + student.optionalSkills,
        totalRequired: student.totalRequired,
        completionRate: student.completionRate,
        status: student.completionRate >= 80 ? "On Track" : "Needs Attention"
      }))
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Cohort_Lab_Report_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Reports & Analytics</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Generate and manage cohort progress reports for shifts and lab requirements
          </p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline">
            <Filter className="w-4 h-4 mr-2" />
            Filters
          </Button>
          <Button variant="outline">
            <Calendar className="w-4 h-4 mr-2" />
            Date Range
          </Button>
        </div>
      </div>

      {/* Cohort Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Select Cohort for Reporting</CardTitle>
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
                  {cohorts.map((cohort) => (
                    <SelectItem key={cohort.id} value={cohort.id}>
                      {cohort.name} ({cohort.students} students)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Report Period</label>
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger>
                  <SelectValue placeholder="Select period..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">This Week</SelectItem>
                  <SelectItem value="month">This Month</SelectItem>
                  <SelectItem value="quarter">This Quarter</SelectItem>
                  <SelectItem value="semester">This Semester</SelectItem>
                  <SelectItem value="full-program">Full Program</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {/* Requirement Selection for Shift Reports */}
          {selectedCohort && (
            <div className="mt-4">
              <label className="block text-sm font-medium mb-2">Track Specific Requirement (Optional)</label>
              <Select value={selectedSkill} onValueChange={setSelectedSkill}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a requirement to track across cohort..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all-skills">All Requirements Overview</SelectItem>
                  <SelectItem value="field-hours">Field Hours</SelectItem>
                  <SelectItem value="clinical-hours">Clinical Hours</SelectItem>
                  <SelectItem value="total-hours">Total Hours</SelectItem>
                  <SelectItem value="pt-contacts-pediatric">Patient Contacts - Pediatric</SelectItem>
                  <SelectItem value="pt-contacts-adult">Patient Contacts - Adult</SelectItem>
                  <SelectItem value="pt-contacts-geriatric">Patient Contacts - Geriatric</SelectItem>
                  <SelectItem value="pt-contacts-medical">Patient Contacts - Medical</SelectItem>
                  <SelectItem value="pt-contacts-trauma">Patient Contacts - Trauma</SelectItem>
                  <SelectItem value="pt-contacts-cardiac">Patient Contacts - Cardiac</SelectItem>
                  <SelectItem value="pt-contacts-respiratory">Patient Contacts - Respiratory</SelectItem>
                  <SelectItem value="pt-contacts-behavioral">Patient Contacts - Behavioral</SelectItem>
                  <SelectItem value="pt-contacts-obstetric">Patient Contacts - Obstetric</SelectItem>
                  {availableSkills.map((skill) => (
                    <SelectItem key={skill.id} value={skill.id}>
                      {skill.name} ({skill.category})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reports Tabs */}
      {selectedCohort && (
        <Tabs defaultValue="shift-reports" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="shift-reports" className="flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Shift Reports
            </TabsTrigger>
            <TabsTrigger value="lab-reports" className="flex items-center gap-2">
              <FlaskConical className="h-4 w-4" />
              Lab Reports
            </TabsTrigger>
          </TabsList>

          {/* Shift Reports Tab */}
          <TabsContent value="shift-reports" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Cohort Field/Clinical Progress Report</h2>
              <Button onClick={generateShiftReport} className="bg-blue-600 hover:bg-blue-700">
                <Download className="h-4 w-4 mr-2" />
                Export Field/Clinical Report
              </Button>
            </div>
            
            {/* Skill-Specific Chart or General Progress */}
            {selectedSkill && selectedSkill !== "all-skills" ? (
              <Card>
                <CardHeader>
                  <CardTitle>
                    {getRequirementDisplayName(selectedSkill)} Progress Across Cohort
                  </CardTitle>
                  <p className="text-sm text-gray-600">
                    Individual student progress for {getRequirementDisplayName(selectedSkill)}
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="h-96">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart 
                        data={shiftProgressData.map(student => ({
                          student: student.student,
                          completed: getRequirementValue(student, selectedSkill),
                          target: getRequirementTarget(selectedSkill, requirements)
                        }))} 
                        margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="student" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="completed" fill="#10b981" name="Completed" />
                        <Bar dataKey="target" fill="#ef4444" name="Target" fillOpacity={0.3} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle>Individual Student Field/Clinical Hours Progress</CardTitle>
                  <p className="text-sm text-gray-600">Field and clinical hours based on {selectedCohortData?.name.includes("EMR") ? "EMR" : selectedCohortData?.name.includes("EMT") ? "EMT" : selectedCohortData?.name.includes("AEMT") ? "AEMT" : "Paramedic"} certification requirements</p>
                </CardHeader>
                <CardContent>
                  <div className="h-96">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={shiftProgressData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="student" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="fieldHours" stackId="a" fill="#3b82f6" name="Field Hours" />
                        <Bar dataKey="clinicalHours" stackId="a" fill="#10b981" name="Clinical Hours" />
                        <Bar dataKey="totalRequired" fill="#ef4444" name="Total Required" fillOpacity={0.3} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Detailed Progress Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>
                  {selectedSkill && selectedSkill !== "all-skills" ? 
                    `${getRequirementDisplayName(selectedSkill)} Individual Counts` : 
                    "Completion Rates"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {shiftProgressData.map((student, index) => (
                    <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <p className="font-medium">{student.student}</p>
                        {selectedSkill && selectedSkill !== "all-skills" ? (
                          <p className="text-sm text-gray-600">
                            {getRequirementDisplayName(selectedSkill)}: {getRequirementValue(student, selectedSkill)} completed
                          </p>
                        ) : (
                          <p className="text-sm text-gray-600">
                            {student.fieldHours + student.clinicalHours} / {student.totalRequired} hours • {student.patientAssessments} / {student.assessmentRequired} assessments
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        {selectedSkill && selectedSkill !== "all-skills" ? (
                          <div>
                            <span className="text-lg font-semibold text-blue-600">
                              {getRequirementValue(student, selectedSkill)}
                            </span>
                            <p className="text-xs text-gray-500 mt-1">
                              {getRequirementCategory(selectedSkill)}
                            </p>
                          </div>
                        ) : (
                          <div>
                            <Badge variant={student.completionRate >= 80 ? "default" : "destructive"}>
                              {student.completionRate}%
                            </Badge>
                            <p className="text-xs text-gray-500 mt-1">
                              {student.completionRate >= 80 ? "On Track" : "Needs Attention"}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Lab Reports Tab */}
          <TabsContent value="lab-reports" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Cohort Lab Requirements Report</h2>
              <Button onClick={generateLabReport} className="bg-green-600 hover:bg-green-700">
                <Download className="h-4 w-4 mr-2" />
                Export Lab Report
              </Button>
            </div>
            
            {/* Lab Requirements Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Individual Student Lab Requirements Progress</CardTitle>
                <p className="text-sm text-gray-600">Isolated skills, simulations, and optional skills based on {selectedCohortData?.name.includes("EMR") ? "EMR" : selectedCohortData?.name.includes("EMT") ? "EMT" : selectedCohortData?.name.includes("AEMT") ? "AEMT" : "Paramedic"} certification requirements</p>
              </CardHeader>
              <CardContent>
                <div className="h-96">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={labProgressData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="student" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="isolatedSkills" stackId="a" fill="#8b5cf6" name="Isolated Skills" />
                      <Bar dataKey="simulations" stackId="a" fill="#06b6d4" name="Simulations" />
                      <Bar dataKey="optionalSkills" stackId="a" fill="#f59e0b" name="Optional Skills" />
                      <Bar dataKey="totalRequired" fill="#ef4444" name="Total Required" fillOpacity={0.3} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Lab Completion Rates */}
            <Card>
              <CardHeader>
                <CardTitle>Lab Completion Rates</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {labProgressData.map((student, index) => (
                    <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <p className="font-medium">{student.student}</p>
                        <p className="text-sm text-gray-600">
                          Skills: {student.isolatedSkills}/{student.isolatedRequired} • Sims: {student.simulations}/{student.simulationsRequired} • Optional: {student.optionalSkills}/{student.optionalRequired}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge variant={student.completionRate >= 80 ? "default" : "destructive"}>
                          {student.completionRate}%
                        </Badge>
                        <p className="text-xs text-gray-500 mt-1">
                          {student.completionRate >= 80 ? "On Track" : "Needs Attention"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* Instructions when no cohort selected */}
      {!selectedCohort && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <BarChart3 className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Cohort to Begin</h3>
              <p className="text-gray-600">
                Choose a cohort above to generate comprehensive shift and lab requirement reports with individual student progress tracking.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}