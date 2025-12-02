export const mockPatients = [
  {
    id: "pt-001",
    name: "John Doe",
    dateOfBirth: new Date("1975-03-15"),
    medicalRecordNumber: "#PT-2024-001",
    status: "critical",
    incident: "Cardiac Arrest",
    ambulanceUnit: "Ambulance 12",
    admissionTime: new Date(Date.now() - 2 * 60 * 1000),
    vitals: {
      bloodPressure: "120/80",
      heartRate: 72,
      temperature: 98.6,
      oxygenSaturation: 98
    }
  },
  {
    id: "pt-002",
    name: "Maria Santos",
    dateOfBirth: new Date("1982-07-22"),
    medicalRecordNumber: "#PT-2024-002",
    status: "stable",
    incident: "Motor Vehicle Accident",
    ambulanceUnit: "Ambulance 07",
    admissionTime: new Date(Date.now() - 19 * 60 * 1000),
    vitals: {
      bloodPressure: "115/75",
      heartRate: 78,
      temperature: 98.4,
      oxygenSaturation: 99
    }
  },
  {
    id: "pt-003",
    name: "Robert Johnson",
    dateOfBirth: new Date("1990-11-08"),
    medicalRecordNumber: "#PT-2024-003",
    status: "discharged",
    incident: "Allergic Reaction",
    ambulanceUnit: "Ambulance 03",
    admissionTime: new Date(Date.now() - 49 * 60 * 1000),
    vitals: {
      bloodPressure: "110/70",
      heartRate: 65,
      temperature: 98.2,
      oxygenSaturation: 100
    }
  }
];

export const mockLabResults = [
  {
    id: "lab-001",
    patientId: "pt-001",
    testName: "CBC Panel",
    status: "pending",
    priority: "urgent",
    orderedAt: new Date(Date.now() - 30 * 60 * 1000),
    estimatedCompletion: new Date(Date.now() + 2 * 60 * 60 * 1000)
  },
  {
    id: "lab-002",
    patientId: "pt-002",
    testName: "Lipid Panel",
    status: "pending",
    priority: "standard",
    orderedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    estimatedCompletion: new Date(Date.now() + 30 * 60 * 1000)
  },
  {
    id: "lab-003",
    patientId: "pt-003",
    testName: "Drug Screen",
    status: "completed",
    priority: "routine",
    orderedAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
    estimatedCompletion: new Date(Date.now() - 1 * 60 * 60 * 1000),
    results: {
      cocaine: "negative",
      marijuana: "negative",
      alcohol: "negative"
    }
  }
];

export const mockEquipment = [
  {
    id: "eq-001",
    name: "Defibrillators",
    type: "cardiac",
    status: "operational",
    unitsAvailable: 5,
    unitsTotal: 5,
    location: "Emergency Bay"
  },
  {
    id: "eq-002",
    name: "Ventilators",
    type: "respiratory",
    status: "operational",
    unitsAvailable: 8,
    unitsTotal: 8,
    location: "ICU"
  },
  {
    id: "eq-003",
    name: "Monitors",
    type: "diagnostic",
    status: "maintenance",
    unitsAvailable: 11,
    unitsTotal: 12,
    location: "Various"
  },
  {
    id: "eq-004",
    name: "Ambulances",
    type: "transport",
    status: "ready",
    unitsAvailable: 12,
    unitsTotal: 15,
    location: "Fleet Garage"
  }
];

export const mockAlerts = [
  {
    id: "alert-001",
    type: "critical",
    severity: "high",
    title: "Critical Lab Result",
    description: "Patient #PT-2024-001 - Troponin levels elevated",
    patientId: "pt-001",
    createdAt: new Date(Date.now() - 5 * 60 * 1000),
    isRead: "false"
  },
  {
    id: "alert-002",
    type: "maintenance",
    severity: "medium",
    title: "Equipment Maintenance",
    description: "Defibrillator Unit 3 due for calibration",
    createdAt: new Date(Date.now() - 60 * 60 * 1000),
    isRead: "false"
  },
  {
    id: "alert-003",
    type: "info",
    severity: "low",
    title: "System Update",
    description: "New clinical protocols available for review",
    createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
    isRead: "false"
  }
];
