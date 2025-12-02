import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { Search, Filter, Users, Calendar, CheckCircle, Clock, AlertTriangle, FileText, Settings } from "lucide-react";

export default function CohortRequirements() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [showManageDialog, setShowManageDialog] = useState(false);
  const { toast } = useToast();

  const handleViewDetails = () => {
    setShowDetailsDialog(true);
    toast({
      title: "Viewing Paramedic Requirements",
      description: "Displaying detailed requirements and progress tracking.",
    });
  };

  const handleManageRequirements = () => {
    // Navigation will be handled by the Link component
    toast({
      title: "Opening Requirements Manager",
      description: "Redirecting to requirement management interface.",
    });
  };

  const exportProgressReport = () => {
    toast({
      title: "Progress Report Generated",
      description: "Paramedic requirements report exported successfully.",
    });
  };

  const mockCohorts = [
    {
      id: "cohort-001",
      name: "Emergency Medical Responder (EMR)",
      type: "emr",
      status: "active",
      startDate: new Date("2024-09-01"),
      endDate: new Date("2024-11-30"),
      totalStudents: 18,
      completedStudents: 14,
      requirements: [
        { id: "req-001", name: "CPR/AED Certification", status: "completed", dueDate: new Date("2024-09-15") },
        { id: "req-002", name: "Basic First Aid", status: "completed", dueDate: new Date("2024-09-30") },
        { id: "req-003", name: "Vital Signs Assessment", status: "in-progress", dueDate: new Date("2024-10-30") },
        { id: "req-004", name: "Emergency Vehicle Operations", status: "pending", dueDate: new Date("2024-11-15") },
        { id: "req-005", name: "EMR Practical Exam", status: "pending", dueDate: new Date("2024-11-25") }
      ]
    },
    {
      id: "cohort-002", 
      name: "Emergency Medical Technician (EMT)",
      type: "emt",
      status: "active",
      startDate: new Date("2024-08-15"),
      endDate: new Date("2024-12-20"),
      totalStudents: 24,
      completedStudents: 19,
      requirements: [
        { id: "req-006", name: "EMR Prerequisites", status: "completed", dueDate: new Date("2024-08-30") },
        { id: "req-007", name: "Patient Assessment", status: "completed", dueDate: new Date("2024-09-30") },
        { id: "req-008", name: "Trauma Management", status: "completed", dueDate: new Date("2024-10-15") },
        { id: "req-009", name: "Medical Emergencies", status: "in-progress", dueDate: new Date("2024-11-15") },
        { id: "req-010", name: "Clinical Rotation", status: "pending", dueDate: new Date("2024-12-01") },
        { id: "req-011", name: "EMT National Registry", status: "pending", dueDate: new Date("2024-12-15") }
      ]
    },
    {
      id: "cohort-003",
      name: "Advanced Emergency Medical Technician (AEMT)",
      type: "aemt", 
      status: "active",
      startDate: new Date("2024-10-01"),
      endDate: new Date("2025-02-28"),
      totalStudents: 16,
      completedStudents: 8,
      requirements: [
        { id: "req-012", name: "EMT Certification", status: "completed", dueDate: new Date("2024-10-15") },
        { id: "req-013", name: "IV Therapy & Fluid Administration", status: "in-progress", dueDate: new Date("2024-11-30") },
        { id: "req-014", name: "Advanced Airway Management", status: "pending", dueDate: new Date("2024-12-30") },
        { id: "req-015", name: "Pharmacology", status: "pending", dueDate: new Date("2025-01-15") },
        { id: "req-016", name: "Advanced Medical Assessment", status: "pending", dueDate: new Date("2025-02-01") },
        { id: "req-017", name: "AEMT National Registry", status: "pending", dueDate: new Date("2025-02-20") }
      ]
    },
    {
      id: "cohort-004",
      name: "Paramedic",
      type: "paramedic", 
      status: "planning",
      startDate: new Date("2025-01-15"),
      endDate: new Date("2025-12-15"),
      totalStudents: 12,
      completedStudents: 0,
      requirements: [
        { id: "req-018", name: "AEMT Certification", status: "pending", dueDate: new Date("2025-02-01") },
        { id: "req-019", name: "Advanced Pharmacology", status: "pending", dueDate: new Date("2025-03-30") },
        { id: "req-020", name: "Advanced Cardiac Life Support", status: "pending", dueDate: new Date("2025-04-30") },
        { id: "req-021", name: "12-Lead ECG Interpretation", status: "pending", dueDate: new Date("2025-05-30") },
        { id: "req-022", name: "Pediatric Advanced Life Support", status: "pending", dueDate: new Date("2025-06-30") },
        { id: "req-023", name: "Clinical Internship", status: "pending", dueDate: new Date("2025-10-30") },
        { id: "req-024", name: "Field Internship", status: "pending", dueDate: new Date("2025-11-30") },
        { id: "req-025", name: "Paramedic National Registry", status: "pending", dueDate: new Date("2025-12-10") }
      ]
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "accent-subtle border-accent-color";
      case "planning":
        return "bg-accent text-accent-foreground border-primary";
      case "completed":
        return "bg-muted text-muted-foreground border-border";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  const getRequirementStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "accent-subtle border-accent-color";
      case "in-progress":
        return "bg-warning/10 text-warning border-warning";
      case "pending":
        return "bg-muted text-muted-foreground border-border";
      case "overdue":
        return "bg-destructive/10 text-destructive border-destructive";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  const getRequirementIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-4 h-4" />;
      case "in-progress":
        return <Clock className="w-4 h-4" />;
      case "overdue":
        return <AlertTriangle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "emr":
        return "🚑";
      case "emt":
        return "⚕️";
      case "aemt":
        return "🏥";
      case "paramedic":
        return "🩺";
      default:
        return "📋";
    }
  };

  const getCertificationLevel = (type: string) => {
    switch (type) {
      case "emr":
        return "Entry Level";
      case "emt":
        return "Basic Level";
      case "aemt":
        return "Advanced Level";
      case "paramedic":
        return "Expert Level";
      default:
        return "Unknown Level";
    }
  };

  const filteredCohorts = mockCohorts.filter(cohort =>
    cohort.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    cohort.type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const calculateProgress = (requirements: any[]) => {
    const completed = requirements.filter(req => req.status === "completed").length;
    return Math.round((completed / requirements.length) * 100);
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Cohort Requirements</h1>
          <p className="text-muted-foreground">Manage EMS certification levels: EMR, EMT, AEMT, and Paramedic training requirements</p>
        </div>

      </div>

      <div className="mb-6">
        <div className="flex items-center space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search cohorts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 max-w-md"
            />
          </div>
          <Button variant="outline">
            <Filter className="w-4 h-4 mr-2" />
            Filter
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredCohorts.map((cohort) => (
          <Card key={cohort.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center">
                  <span className="text-2xl mr-2">{getTypeIcon(cohort.type)}</span>
                  {cohort.name}
                </CardTitle>
                <Badge className={getStatusColor(cohort.status)}>
                  {cohort.status.toUpperCase()}
                </Badge>
              </div>
              <div className="space-y-2">
                <div className="flex items-center space-x-4 text-sm text-gray-600">
                  <div className="flex items-center">
                    <Users className="w-4 h-4 mr-1" />
                    {cohort.completedStudents}/{cohort.totalStudents} students
                  </div>
                  <div className="flex items-center">
                    <Calendar className="w-4 h-4 mr-1" />
                    {cohort.startDate.toLocaleDateString()} - {cohort.endDate.toLocaleDateString()}
                  </div>
                </div>
                <div className="text-xs text-blue-600 font-medium bg-blue-50 px-2 py-1 rounded inline-block">
                  {getCertificationLevel(cohort.type)}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex space-x-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={handleViewDetails}>
                  <FileText className="w-4 h-4 mr-2" />
                  View Details
                </Button>
                {cohort.type === "aemt" ? (
                  <Link href="/manage-aemt-requirements">
                    <Button variant="default" size="sm" className="flex-1" onClick={handleManageRequirements}>
                      <Settings className="w-4 h-4 mr-2" />
                      Manage Requirements
                    </Button>
                  </Link>
                ) : cohort.type === "emt" ? (
                  <Link href="/manage-emt-requirements">
                    <Button variant="default" size="sm" className="flex-1" onClick={handleManageRequirements}>
                      <Settings className="w-4 h-4 mr-2" />
                      Manage Requirements
                    </Button>
                  </Link>
                ) : cohort.type === "emr" ? (
                  <Link href="/manage-emr-requirements">
                    <Button variant="default" size="sm" className="flex-1" onClick={handleManageRequirements}>
                      <Settings className="w-4 h-4 mr-2" />
                      Manage Requirements
                    </Button>
                  </Link>
                ) : (
                  <Link href="/manage-paramedic-requirements">
                    <Button variant="default" size="sm" className="flex-1" onClick={handleManageRequirements}>
                      <Settings className="w-4 h-4 mr-2" />
                      Manage Requirements
                    </Button>
                  </Link>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredCohorts.length === 0 && (
        <div className="text-center py-12">
          <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No cohorts found</h3>
          <p className="text-gray-500">Try adjusting your search criteria or add a new cohort.</p>
        </div>
      )}

      {/* View Details Dialog */}
      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Paramedic Requirements - Detailed View</DialogTitle>
            <DialogDescription>
              Complete overview of all paramedic training requirements and current progress
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-semibold text-blue-900">Total Clinical Hours</h4>
                <p className="text-2xl font-bold text-blue-600">167</p>
                <p className="text-sm text-blue-700">out of 900 required</p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <h4 className="font-semibold text-green-900">Patient Assessments</h4>
                <p className="text-2xl font-bold text-green-600">156</p>
                <p className="text-sm text-green-700">out of 250 required</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-red-50 p-4 rounded-lg">
                <h4 className="font-semibold text-red-900">Cardiac Skills</h4>
                <p className="text-xl font-bold text-red-600">64</p>
                <p className="text-sm text-red-700">out of 100 required</p>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <h4 className="font-semibold text-purple-900">Airway Skills</h4>
                <p className="text-xl font-bold text-purple-600">112</p>
                <p className="text-sm text-purple-700">out of 165 required</p>
              </div>
              <div className="bg-orange-50 p-4 rounded-lg">
                <h4 className="font-semibold text-orange-900">IV & Medication</h4>
                <p className="text-xl font-bold text-orange-600">190</p>
                <p className="text-sm text-orange-700">out of 280 required</p>
              </div>
            </div>
            <div className="flex space-x-2">
              <Button onClick={exportProgressReport} className="flex-1">
                Export Progress Report
              </Button>
              <Button variant="outline" onClick={() => setShowDetailsDialog(false)}>
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Manage Requirements Dialog */}
      <Dialog open={showManageDialog} onOpenChange={setShowManageDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Manage Paramedic Requirements</DialogTitle>
            <DialogDescription>
              Administrative tools for managing paramedic training requirements
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <Button variant="outline" className="h-20 flex-col">
                <FileText className="w-6 h-6 mb-2" />
                <span>Generate Report</span>
              </Button>
              <Button variant="outline" className="h-20 flex-col">
                <AlertTriangle className="w-6 h-6 mb-2" />
                <span>Reset Counters</span>
              </Button>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-semibold mb-2">Quick Actions</h4>
              <div className="space-y-2">
                <p className="text-sm text-gray-600">• Export current progress to PDF</p>
                <p className="text-sm text-gray-600">• Reset all requirement counters</p>
                <p className="text-sm text-gray-600">• Generate compliance reports</p>
                <p className="text-sm text-gray-600">• Sync with student management system</p>
              </div>
            </div>
            <div className="flex space-x-2">
              <Button variant="outline" onClick={() => setShowManageDialog(false)} className="flex-1">
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}
