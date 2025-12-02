import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Button } from '../components/ui/button';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Clock, Users, Activity, Award, Target, BookOpen, Syringe, Heart, Wind } from 'lucide-react';

interface ClinicalHours {
  emergencyDepartmentHours: number;
  icuHours: number;
  laborAndDeliveryHours: number;
  orHours: number;
  cathLabHours: number;
  psychHours: number;
  otherClinicalHours: number;
  medicalDirectorHours: number;
  otherHours: number;
  totalHours: number;
}

interface PatientContacts {
  neonateContacts: number;
  infantContacts: number;
  toddlerContacts: number;
  schoolAgedContacts: number;
  adolescentContacts: number;
  totalPediatricContacts: number;
  adultContacts: number;
  geriatricContacts: number;
  totalPatientContacts: number;
}

interface PathologyContacts {
  cardiacArrestContacts: number;
  cardiacDysrhythmiaContacts: number;
  cardiacPathoContacts: number;
  distressedNeonateContacts: number;
  neuroPathoContacts: number;
  obDeliveryContacts: number;
  otherMedicalContacts: number;
  psychiatricContacts: number;
  respiratoryPathoContacts: number;
  traumaContacts: number;
}

interface CardiacSkills {
  chestCompressions: number;
  defibrillation: number;
  synchronizedCardioversion: number;
  transcutaneousPacing: number;
}

interface AirwaySkills {
  cricothyrotomy: number;
  endotrachealIntubation: number;
  endotrachealSuction: number;
  supraglotticAirway: number;
  fbaoRemovalMcGillForceps: number;
  needleDecompression: number;
  waveformCapnography: number;
  ppvWithBVM: number;
}

interface MedicationSkills {
  ivAccess: number;
  ioAccess: number;
  ivBolusMedication: number;
  ivInfusionMedication: number;
  imInjection: number;
  intranasalMedication: number;
  intraosseousMedication: number;
  otherMedicationAdmin: number;
  venousBloodSamplingLabs: number;
}

interface LabSkills {
  establishingIntravenousAccess: number;
  administeringIVInfusionMedication: number;
  administeringIVBolusMedication: number;
  administeringIMInjection: number;
  establishingIntraosseousAccess: number;
  performingPPVWithBVM: number;
  performingOralEndotrachealSuctioning: number;
  performingFBAORemovalMagillForceps: number;
  performingCricothyrotomy: number;
  insertingSupraglotticAirway: number;
  performingNeedleDecompressionChest: number;
  performingSynchronizedCardioversion: number;
  performingDefibrillation: number;
  performingTranscutaneousPacing: number;
  performingChestCompressions: number;
  endTidalCO2WaveformCapnography: number;
  settingUpIVFluidAdministrationSet: number;
  assemblingPreloads: number;
  drawFromAmpuleOrVial: number;
  administeringIntranasalMedication: number;
  administeringSQInjections: number;
}

interface LabSimulations {
  traumaSimulationPeds: number;
  traumaSimulationAdult: number;
  psychiatricSimulation: number;
  complicatedOBDeliveryProlapsedCord: number;
  complicatedOBDeliveryBreechDelivery: number;
  distressedNeonateSimulation: number;
  cardiacComplaintSimulation: number;
  cardiacArrestSimulation: number;
  strokeSimulationGeriatric: number;
  respiratorySimulationPeds: number;
  respiratorySimulationGeriatric: number;
  sepsisSimulationGeriatric: number;
  behavioralSimulation: number;
  uncomplicatedOBDelivery: number;
  cardiacDysrhythmiaSimulation: number;
  neurologicalSimulation: number;
  respiratorySimulation: number;
  otherMedicalSimulation: number;
}

interface ProgressSummary {
  studentId: string;
  cohortId: string;
  certificationLevel: string;
  hours: ClinicalHours;
  patientContacts: PatientContacts;
  pathology: PathologyContacts;
  cardiacSkills: CardiacSkills;
  airwaySkills: AirwaySkills;
  medicationSkills: MedicationSkills;
  labSkills: LabSkills;
  labSimulations: LabSimulations;
  capstone: {
    fieldInternshipHours: number;
    successfullyLedALSCalls: number;
  };
  lastUpdated: string;
}

interface StudentCompletion {
  id: string;
  studentId: string;
  cohortId: string;
  requirementType: 'clinical' | 'lab' | 'simulation';
  category: string;
  subcategory: string;
  quantity: number;
  completedAt: string;
  shiftId?: string;
  labSessionId?: string;
  instructorId?: string;
  notes?: string;
  status: 'completed' | 'pending';
  createdAt: string;
  updatedAt: string;
}

export default function StudentProgress() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState('overview');
  
  // Mock student ID and cohort ID (in real app, these would come from auth context)
  const studentId = 'current-student-id';
  const cohortId = 'current-cohort-id';

  // Fetch student progress data
  const { data: progressData, isLoading: progressLoading, error: progressError } = useQuery({
    queryKey: ['student-progress', studentId, cohortId],
    queryFn: async () => {
      const response = await fetch(`/api/students/${studentId}/progress?cohortId=${cohortId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch progress data');
      }
      return response.json() as Promise<ProgressSummary>;
    },
    enabled: !!studentId && !!cohortId,
  });

  // Fetch student completions
  const { data: completionsData, isLoading: completionsLoading } = useQuery({
    queryKey: ['student-completions', studentId, cohortId],
    queryFn: async () => {
      const response = await fetch(`/api/students/${studentId}/completions?cohortId=${cohortId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch completions data');
      }
      return response.json() as Promise<{ count: number; completions: StudentCompletion[] }>;
    },
    enabled: !!studentId && !!cohortId,
  });

  // Mock data for development (remove when real API is working)
  const mockProgressData: ProgressSummary = {
    studentId: 'student-1',
    cohortId: 'cohort-1',
    certificationLevel: 'paramedic',
    hours: {
      emergencyDepartmentHours: 45.5,
      icuHours: 12.0,
      laborAndDeliveryHours: 8.0,
      orHours: 6.0,
      cathLabHours: 4.0,
      psychHours: 3.0,
      otherClinicalHours: 15.5,
      medicalDirectorHours: 2.0,
      otherHours: 0,
      totalHours: 107.0
    },
    patientContacts: {
      neonateContacts: 2,
      infantContacts: 3,
      toddlerContacts: 4,
      schoolAgedContacts: 5,
      adolescentContacts: 6,
      totalPediatricContacts: 20,
      adultContacts: 45,
      geriatricContacts: 12,
      totalPatientContacts: 77
    },
    pathology: {
      cardiacArrestContacts: 3,
      cardiacDysrhythmiaContacts: 8,
      cardiacPathoContacts: 15,
      distressedNeonateContacts: 2,
      neuroPathoContacts: 6,
      obDeliveryContacts: 4,
      otherMedicalContacts: 12,
      psychiatricContacts: 5,
      respiratoryPathoContacts: 10,
      traumaContacts: 18
    },
    cardiacSkills: {
      chestCompressions: 5,
      defibrillation: 3,
      synchronizedCardioversion: 2,
      transcutaneousPacing: 1
    },
    airwaySkills: {
      cricothyrotomy: 1,
      endotrachealIntubation: 8,
      endotrachealSuction: 12,
      supraglotticAirway: 4,
      fbaoRemovalMcGillForceps: 2,
      needleDecompression: 1,
      waveformCapnography: 15,
      ppvWithBVM: 25
    },
    medicationSkills: {
      ivAccess: 35,
      ioAccess: 2,
      ivBolusMedication: 18,
      ivInfusionMedication: 12,
      imInjection: 8,
      intranasalMedication: 5,
      intraosseousMedication: 1,
      otherMedicationAdmin: 3,
      venousBloodSamplingLabs: 22
    },
    labSkills: {
      establishingIntravenousAccess: 15,
      administeringIVInfusionMedication: 8,
      administeringIVBolusMedication: 12,
      administeringIMInjection: 6,
      establishingIntraosseousAccess: 2,
      performingPPVWithBVM: 10,
      performingOralEndotrachealSuctioning: 8,
      performingFBAORemovalMagillForceps: 3,
      performingCricothyrotomy: 1,
      insertingSupraglotticAirway: 4,
      performingNeedleDecompressionChest: 1,
      performingSynchronizedCardioversion: 2,
      performingDefibrillation: 3,
      performingTranscutaneousPacing: 1,
      performingChestCompressions: 5,
      endTidalCO2WaveformCapnography: 8,
      settingUpIVFluidAdministrationSet: 12,
      assemblingPreloads: 6,
      drawFromAmpuleOrVial: 8,
      administeringIntranasalMedication: 4,
      administeringSQInjections: 3
    },
    labSimulations: {
      traumaSimulationPeds: 2,
      traumaSimulationAdult: 3,
      psychiatricSimulation: 1,
      complicatedOBDeliveryProlapsedCord: 1,
      complicatedOBDeliveryBreechDelivery: 1,
      distressedNeonateSimulation: 1,
      cardiacComplaintSimulation: 2,
      cardiacArrestSimulation: 3,
      strokeSimulationGeriatric: 2,
      respiratorySimulationPeds: 1,
      respiratorySimulationGeriatric: 2,
      sepsisSimulationGeriatric: 1,
      behavioralSimulation: 1,
      uncomplicatedOBDelivery: 2,
      cardiacDysrhythmiaSimulation: 2,
      neurologicalSimulation: 1,
      respiratorySimulation: 2,
      otherMedicalSimulation: 3
    },
    capstone: {
      fieldInternshipHours: 0,
      successfullyLedALSCalls: 0
    },
    lastUpdated: new Date().toISOString()
  };

  // Use mock data for now, replace with real data when API is working
  const data = progressData || mockProgressData;
  const isLoading = progressLoading;
  const error = progressError;

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading progress data...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Alert variant="destructive">
          <AlertDescription>
            Error loading progress data: {error.message}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const calculateProgressPercentage = (current: number, required: number) => {
    if (required === 0) return 0;
    return Math.min((current / required) * 100, 100);
  };

  const formatHours = (hours: number) => {
    return `${hours.toFixed(1)} hrs`;
  };

  const formatCount = (count: number) => {
    return count.toString();
  };

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Progress</h1>
            <p className="text-gray-600 mt-2">
              Track your progress toward {data.certificationLevel} certification
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Last updated: {new Date(data.lastUpdated).toLocaleDateString()}
            </p>
          </div>
          <Button 
            variant="outline" 
            onClick={() => setLocation('/student-my-shifts')}
          >
            View My Shifts
          </Button>
        </div>
      </div>

      {/* Progress Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Clinical Hours</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatHours(data.hours.totalHours)}</div>
            <Progress 
              value={calculateProgressPercentage(data.hours.totalHours, 200)} 
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {data.hours.totalHours}/200 hours required
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Patient Contacts</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCount(data.patientContacts.totalPatientContacts)}</div>
            <Progress 
              value={calculateProgressPercentage(data.patientContacts.totalPatientContacts, 100)} 
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {data.patientContacts.totalPatientContacts}/100 contacts required
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Lab Skills</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Object.values(data.labSkills).reduce((sum, count) => sum + count, 0)}
            </div>
            <Progress 
              value={calculateProgressPercentage(
                Object.values(data.labSkills).reduce((sum, count) => sum + count, 0), 
                50
              )} 
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Lab skills completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Simulations</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Object.values(data.labSimulations).reduce((sum, count) => sum + count, 0)}
            </div>
            <Progress 
              value={calculateProgressPercentage(
                Object.values(data.labSimulations).reduce((sum, count) => sum + count, 0), 
                30
              )} 
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Simulations completed
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Progress Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="hours">Clinical Hours</TabsTrigger>
          <TabsTrigger value="contacts">Patient Contacts</TabsTrigger>
          <TabsTrigger value="skills">Skills</TabsTrigger>
          <TabsTrigger value="pathology">Pathology</TabsTrigger>
          <TabsTrigger value="completions">Recent Completions</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Clinical Hours Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Clinical Hours Summary
                </CardTitle>
                <CardDescription>
                  Total: {formatHours(data.hours.totalHours)}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Emergency Department</span>
                  <span className="font-medium">{formatHours(data.hours.emergencyDepartmentHours)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">ICU</span>
                  <span className="font-medium">{formatHours(data.hours.icuHours)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Labor & Delivery</span>
                  <span className="font-medium">{formatHours(data.hours.laborAndDeliveryHours)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Operating Room</span>
                  <span className="font-medium">{formatHours(data.hours.orHours)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Cath Lab</span>
                  <span className="font-medium">{formatHours(data.hours.cathLabHours)}</span>
                </div>
              </CardContent>
            </Card>

            {/* Patient Contacts Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Patient Contacts Summary
                </CardTitle>
                <CardDescription>
                  Total: {formatCount(data.patientContacts.totalPatientContacts)}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Pediatric (0-18)</span>
                  <span className="font-medium">{formatCount(data.patientContacts.totalPediatricContacts)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Adult (19-64)</span>
                  <span className="font-medium">{formatCount(data.patientContacts.adultContacts)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Geriatric (65+)</span>
                  <span className="font-medium">{formatCount(data.patientContacts.geriatricContacts)}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Clinical Hours Tab */}
        <TabsContent value="hours" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Clinical Hours Breakdown</CardTitle>
              <CardDescription>
                Detailed breakdown of clinical hours by department
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries(data.hours).map(([key, hours]) => {
                if (key === 'totalHours') return null;
                const displayName = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                return (
                  <div key={key} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">{displayName}</span>
                      <span className="text-sm text-muted-foreground">{formatHours(hours)}</span>
                    </div>
                    <Progress value={calculateProgressPercentage(hours, 50)} className="h-2" />
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Patient Contacts Tab */}
        <TabsContent value="contacts" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Patient Age Group Contacts</CardTitle>
              <CardDescription>
                Patient contacts by age group
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries(data.patientContacts).map(([key, count]) => {
                if (key.includes('total')) return null;
                const displayName = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                return (
                  <div key={key} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">{displayName}</span>
                      <span className="text-sm text-muted-foreground">{formatCount(count)}</span>
                    </div>
                    <Progress value={calculateProgressPercentage(count, 10)} className="h-2" />
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Skills Tab */}
        <TabsContent value="skills" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Cardiac Skills */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="h-5 w-5" />
                  Cardiac Skills
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {Object.entries(data.cardiacSkills).map(([key, count]) => {
                  const displayName = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                  return (
                    <div key={key} className="flex justify-between items-center">
                      <span className="text-sm">{displayName}</span>
                      <Badge variant="secondary">{formatCount(count)}</Badge>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Airway Skills */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wind className="h-5 w-5" />
                  Airway Skills
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {Object.entries(data.airwaySkills).map(([key, count]) => {
                  const displayName = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                  return (
                    <div key={key} className="flex justify-between items-center">
                      <span className="text-sm">{displayName}</span>
                      <Badge variant="secondary">{formatCount(count)}</Badge>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Medication Skills */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Syringe className="h-5 w-5" />
                  Medication Skills
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {Object.entries(data.medicationSkills).map(([key, count]) => {
                  const displayName = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                  return (
                    <div key={key} className="flex justify-between items-center">
                      <span className="text-sm">{displayName}</span>
                      <Badge variant="secondary">{formatCount(count)}</Badge>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Lab Skills */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Lab Skills
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {Object.entries(data.labSkills).slice(0, 10).map(([key, count]) => {
                  const displayName = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                  return (
                    <div key={key} className="flex justify-between items-center">
                      <span className="text-sm">{displayName}</span>
                      <Badge variant="secondary">{formatCount(count)}</Badge>
                    </div>
                  );
                })}
                {Object.entries(data.labSkills).length > 10 && (
                  <div className="text-sm text-muted-foreground text-center pt-2">
                    +{Object.entries(data.labSkills).length - 10} more skills
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Pathology Tab */}
        <TabsContent value="pathology" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Pathology Contacts</CardTitle>
              <CardDescription>
                Patient contacts by pathology type
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries(data.pathology).map(([key, count]) => {
                if (key === 'otherMedicalContacts') return null;
                const displayName = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                return (
                  <div key={key} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">{displayName}</span>
                      <span className="text-sm text-muted-foreground">{formatCount(count)}</span>
                    </div>
                    <Progress value={calculateProgressPercentage(count, 5)} className="h-2" />
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Recent Completions Tab */}
        <TabsContent value="completions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent Completions</CardTitle>
              <CardDescription>
                Latest activities and completions
              </CardDescription>
            </CardHeader>
            <CardContent>
              {completionsLoading ? (
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="text-sm text-gray-600 mt-2">Loading completions...</p>
                </div>
              ) : completionsData?.completions && completionsData.completions.length > 0 ? (
                <div className="space-y-3">
                  {completionsData.completions.slice(0, 10).map((completion) => (
                    <div key={completion.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">{completion.subcategory}</p>
                        <p className="text-sm text-gray-600">{completion.category}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(completion.completedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge variant={completion.status === 'completed' ? 'default' : 'secondary'}>
                        {completion.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <BookOpen className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No completions found</p>
                  <p className="text-sm">Complete activities to see them here</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
