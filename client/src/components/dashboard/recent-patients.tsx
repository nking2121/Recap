import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import PatientModal from "@/components/patients/patient-modal";
import { mockPatients } from "@/lib/mock-data";

export default function RecentPatients() {
  const [selectedPatient, setSelectedPatient] = useState<any>(null);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "critical":
        return "bg-destructive/10 text-destructive border-destructive";
      case "stable":
        return "bg-warning/10 text-warning border-warning";
      case "discharged":
        return "accent-subtle border-accent-color";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const getTimeAgo = (date: Date) => {
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diff < 1) return "Just now";
    if (diff < 60) return `${diff} min ago`;
    
    const hours = Math.floor(diff / 60);
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    
    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? 's' : ''} ago`;
  };

  return (
    <>
      <div className="surface-elevated rounded-xl">
        <div className="p-6 border-b border-border">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-foreground">Recent Patients</h3>
            <Button variant="ghost" className="text-interactive">
              View All <ArrowRight className="ml-1 w-4 h-4" />
            </Button>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted border-b border-border">
              <tr>
                <th className="text-left py-3 px-6 text-xs font-medium text-muted-foreground uppercase tracking-wider">Patient</th>
                <th className="text-left py-3 px-6 text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
                <th className="text-left py-3 px-6 text-xs font-medium text-muted-foreground uppercase tracking-wider">Incident</th>
                <th className="text-left py-3 px-6 text-xs font-medium text-muted-foreground uppercase tracking-wider">Time</th>
                <th className="text-left py-3 px-6 text-xs font-medium text-muted-foreground uppercase tracking-wider">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {mockPatients.map((patient) => (
                <tr key={patient.id} className="hover:bg-muted/50 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center mr-3 text-white text-sm font-medium ${
                        patient.status === 'critical' ? 'bg-destructive' :
                        patient.status === 'stable' ? 'bg-warning' : 'bg-green-500'
                      }`}>
                        {getInitials(patient.name)}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-foreground">{patient.name}</div>
                        <div className="text-sm text-muted-foreground">{patient.medicalRecordNumber}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <Badge className={getStatusColor(patient.status)}>
                      {patient.status.charAt(0).toUpperCase() + patient.status.slice(1)}
                    </Badge>
                  </td>
                  <td className="py-4 px-6">
                    <div className="text-sm text-gray-900">{patient.incident}</div>
                    <div className="text-sm text-gray-500">{patient.ambulanceUnit}</div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="text-sm text-gray-900">
                      {patient.admissionTime.toLocaleTimeString('en-US', { 
                        hour: '2-digit', 
                        minute: '2-digit', 
                        hour12: false 
                      })}
                    </div>
                    <div className="text-sm text-gray-500">{getTimeAgo(patient.admissionTime)}</div>
                  </td>
                  <td className="py-4 px-6">
                    <Button 
                      variant="ghost" 
                      className="text-blue-600 hover:text-blue-700"
                      onClick={() => setSelectedPatient(patient)}
                    >
                      View Details
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <PatientModal 
        patient={selectedPatient} 
        isOpen={!!selectedPatient}
        onClose={() => setSelectedPatient(null)}
      />
    </>
  );
}
