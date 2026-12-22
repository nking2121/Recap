import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Search, Plus, FileText, Clock, CheckCircle, ChevronDown, ClipboardList } from "lucide-react";

export default function ClinicalForms() {
  const [searchQuery, setSearchQuery] = useState("");
  const [, setLocation] = useLocation();

  const mockForms = [
    {
      id: "form-001",
      title: "Patient Care Report",
      patient: "John Doe",
      patientId: "#PT-2024-001",
      status: "completed",
      createdAt: new Date(Date.now() - 30 * 60 * 1000),
      formType: "pcr"
    },
    {
      id: "form-002",
      title: "Patient Care Report",
      patient: "Maria Santos",
      patientId: "#PT-2024-002",
      status: "in-progress",
      createdAt: new Date(Date.now() - 15 * 60 * 1000),
      formType: "pcr"
    },
    {
      id: "form-003",
      title: "Patient Care Report",
      patient: "Robert Johnson",
      patientId: "#PT-2024-003",
      status: "pending",
      createdAt: new Date(Date.now() - 60 * 60 * 1000),
      formType: "pcr"
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-50 text-green-700 border-green-200";
      case "in-progress":
        return "bg-yellow-50 text-yellow-700 border-yellow-200";
      case "pending":
        return "bg-gray-50 text-gray-700 border-gray-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-4 h-4" />;
      case "in-progress":
        return <Clock className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  const filteredForms = mockForms.filter(form =>
    form.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    form.patient.toLowerCase().includes(searchQuery.toLowerCase()) ||
    form.patientId.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Clinical Forms</h1>
          <p className="text-gray-600">Manage patient assessment and treatment forms in Recap</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              New Form
              <ChevronDown className="w-4 h-4 ml-2" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setLocation("/pcr-form")}>
              <ClipboardList className="w-4 h-4 mr-2" />
              Patient Care Report (PCR)
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Search forms..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 max-w-md"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredForms.map((form) => (
          <Card key={form.id} className="hover:shadow-md transition-shadow cursor-pointer">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{form.title}</CardTitle>
                <Badge className={getStatusColor(form.status)}>
                  <div className="flex items-center space-x-1">
                    {getStatusIcon(form.status)}
                    <span>{form.status.replace('-', ' ')}</span>
                  </div>
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-gray-900">{form.patient}</p>
                  <p className="text-sm text-gray-500">{form.patientId}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Created</p>
                  <p className="text-sm text-gray-900">{form.createdAt.toLocaleString()}</p>
                </div>
                <div className="flex items-center justify-between pt-3">
                  <span className="text-xs bg-slate-50 text-navy-900 px-2 py-1 rounded">
                    {form.formType.toUpperCase()}
                  </span>
                  <Button variant="outline" size="sm">
                    {form.status === 'completed' ? 'View' : 'Continue'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredForms.length === 0 && (
        <div className="text-center py-12">
          <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No forms found</h3>
          <p className="text-gray-500">Try adjusting your search criteria or create a new form.</p>
        </div>
      )}
    </div>
  );
}
