import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Filter, TestTube } from "lucide-react";
import { mockLabResults, mockPatients } from "@/lib/mock-data";

export default function LabResults() {
  const [searchQuery, setSearchQuery] = useState("");

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-50 text-green-700 border-green-200";
      case "pending":
        return "bg-yellow-50 text-yellow-700 border-yellow-200";
      case "processing":
        return "bg-slate-50 text-navy-900 border-slate-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "bg-red-50 text-red-700 border-red-200";
      case "standard":
        return "bg-yellow-50 text-yellow-700 border-yellow-200";
      case "routine":
        return "bg-slate-50 text-navy-900 border-slate-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  const getPatientName = (patientId: string) => {
    const patient = mockPatients.find(p => p.id === patientId);
    return patient ? patient.name : "Unknown Patient";
  };

  const filteredResults = mockLabResults.filter(result =>
    result.testName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    getPatientName(result.patientId).toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getTimeRemaining = (estimatedCompletion: Date | null) => {
    if (!estimatedCompletion) return "N/A";
    
    const now = new Date();
    const diff = estimatedCompletion.getTime() - now.getTime();
    
    if (diff <= 0) return "Overdue";
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Lab Results</h1>
          <p className="text-gray-600">Track and manage laboratory test results in Recap</p>
        </div>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          New Lab Order
        </Button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center space-x-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search lab results..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button variant="outline">
              <Filter className="w-4 h-4 mr-2" />
              Filter
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left py-4 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Test</th>
                <th className="text-left py-4 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Patient</th>
                <th className="text-left py-4 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Priority</th>
                <th className="text-left py-4 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="text-left py-4 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Ordered</th>
                <th className="text-left py-4 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Est. Completion</th>
                <th className="text-left py-4 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredResults.map((result) => (
                <tr key={result.id} className="hover:bg-gray-50 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center">
                      <TestTube className="w-4 h-4 text-gray-400 mr-3" />
                      <div className="text-sm font-medium text-gray-900">{result.testName}</div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="text-sm text-gray-900">{getPatientName(result.patientId)}</div>
                  </td>
                  <td className="py-4 px-6">
                    <Badge className={getPriorityColor(result.priority)}>
                      {result.priority.toUpperCase()}
                    </Badge>
                  </td>
                  <td className="py-4 px-6">
                    <Badge className={getStatusColor(result.status)}>
                      {result.status.charAt(0).toUpperCase() + result.status.slice(1)}
                    </Badge>
                  </td>
                  <td className="py-4 px-6">
                    <div className="text-sm text-gray-900">
                      {result.orderedAt.toLocaleDateString()}
                    </div>
                    <div className="text-sm text-gray-500">
                      {result.orderedAt.toLocaleTimeString()}
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="text-sm text-gray-900">
                      {result.estimatedCompletion ? result.estimatedCompletion.toLocaleTimeString() : "N/A"}
                    </div>
                    <div className="text-sm text-gray-500">
                      {getTimeRemaining(result.estimatedCompletion)}
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <Button variant="ghost" size="sm">
                      {result.status === 'completed' ? 'View Results' : 'View Status'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {filteredResults.length === 0 && (
        <div className="text-center py-12">
          <TestTube className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No lab results found</h3>
          <p className="text-gray-500">Try adjusting your search criteria or create a new lab order.</p>
        </div>
      )}
    </div>
  );
}
