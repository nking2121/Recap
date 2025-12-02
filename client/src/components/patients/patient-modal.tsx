import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

interface PatientModalProps {
  patient: any;
  isOpen: boolean;
  onClose: () => void;
}

export default function PatientModal({ patient, isOpen, onClose }: PatientModalProps) {
  if (!patient) return null;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "critical":
        return "bg-red-50 text-red-700 border-red-200";
      case "stable":
        return "bg-yellow-50 text-yellow-700 border-yellow-200";
      case "discharged":
        return "bg-green-50 text-green-700 border-green-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-screen overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Patient Details</span>
            <Badge className={getStatusColor(patient.status)}>
              {patient.status.charAt(0).toUpperCase() + patient.status.slice(1)}
            </Badge>
          </DialogTitle>
        </DialogHeader>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4">Patient Information</h3>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-600">Full Name</label>
                <p className="text-sm text-gray-900">{patient.name}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Date of Birth</label>
                <p className="text-sm text-gray-900">
                  {patient.dateOfBirth.toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Medical Record Number</label>
                <p className="text-sm text-gray-900">{patient.medicalRecordNumber}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Incident</label>
                <p className="text-sm text-gray-900">{patient.incident}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Ambulance Unit</label>
                <p className="text-sm text-gray-900">{patient.ambulanceUnit}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Admission Time</label>
                <p className="text-sm text-gray-900">
                  {patient.admissionTime.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
          
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4">Vital Signs</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Blood Pressure</span>
                <span className="text-sm font-medium text-gray-900">
                  {patient.vitals?.bloodPressure || "N/A"} mmHg
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Heart Rate</span>
                <span className="text-sm font-medium text-gray-900">
                  {patient.vitals?.heartRate || "N/A"} bpm
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Temperature</span>
                <span className="text-sm font-medium text-gray-900">
                  {patient.vitals?.temperature || "N/A"}°F
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Oxygen Saturation</span>
                <span className="text-sm font-medium text-gray-900">
                  {patient.vitals?.oxygenSaturation || "N/A"}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
