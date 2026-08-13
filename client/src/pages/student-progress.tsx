import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Button } from '../components/ui/button';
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
  fieldEMSHours: number;
  leadershipHours: number;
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
  const { user } = useAuth();

  const studentId = user?.id;

  // Fetch the student's enrolled cohort (try multiple endpoints)
  const { data: studentCohorts = [] } = useQuery({
    queryKey: ['/api/cohort-students/student', studentId],
    queryFn: async () => {
      const res = await fetch(`/api/cohort-students/student/${studentId}`);
      if (res.ok) return res.json();
      const res2 = await fetch(`/api/current-enrollments/student/${studentId}`);
      if (res2.ok) return res2.json();
      return [];
    },
    enabled: !!studentId,
  });

  const cohortId: string | undefined = (studentCohorts[0] as any)?.cohortId || (studentCohorts[0] as any)?.id;

  // Fetch cohort requirements set by admin
  const { data: cohortRequirements = [] } = useQuery({
    queryKey: ['/api/cohorts', cohortId, 'requirements'],
    queryFn: () => fetch(`/api/cohorts/${cohortId}/requirements`).then(r => r.json()),
    enabled: !!cohortId,
  });

  // Build a lookup: subcategory (lowercase) → requiredTotal
  const reqMap: Record<string, number> = (cohortRequirements as any[]).reduce((acc: Record<string, number>, req: any) => {
    if (req.subcategory) acc[req.subcategory.toLowerCase()] = req.requiredTotal;
    return acc;
  }, {});

  // Returns the admin-set required value for a given subcategory, or null if not set
  const getRequired = (subcategory: string, fallback: number | null = null): number | null => {
    const key = subcategory.toLowerCase().replace(/\s*hours?\s*$/, '').trim();
    if (key in reqMap) return reqMap[key];
    if (subcategory.toLowerCase() in reqMap) return reqMap[subcategory.toLowerCase()];
    return fallback;
  };

  // Fetch student progress data
  const { data: progressData, isLoading: progressLoading } = useQuery({
    queryKey: ['student-progress', studentId, cohortId],
    queryFn: async (): Promise<ProgressSummary | null> => {
      const response = await fetch(`/api/students/${studentId}/progress?cohortId=${cohortId}`);
      if (!response.ok) return null;
      const flat = await response.json();
      // API returns a flat object; map it to the nested ProgressSummary shape
      return {
        studentId: flat.studentId,
        cohortId: flat.cohortId,
        certificationLevel: flat.certificationLevel,
        lastUpdated: flat.lastUpdated,
        hours: {
          emergencyDepartmentHours: flat.emergencyDepartmentHours ?? 0,
          icuHours: flat.icuHours ?? 0,
          laborAndDeliveryHours: flat.laborAndDeliveryHours ?? 0,
          orHours: flat.orHours ?? 0,
          cathLabHours: flat.cathLabHours ?? 0,
          psychHours: flat.psychHours ?? 0,
          otherClinicalHours: flat.otherClinicalHours ?? 0,
          medicalDirectorHours: flat.medicalDirectorHours ?? 0,
          fieldEMSHours: flat.fieldEMSHours ?? 0,
          leadershipHours: flat.leadershipHours ?? 0,
          otherHours: flat.otherHours ?? 0,
          totalHours: flat.totalHours ?? 0,
        },
        patientContacts: {
          neonateContacts: flat.neonateContacts ?? 0,
          infantContacts: flat.infantContacts ?? 0,
          toddlerContacts: flat.toddlerContacts ?? 0,
          schoolAgedContacts: flat.schoolAgedContacts ?? 0,
          adolescentContacts: flat.adolescentContacts ?? 0,
          totalPediatricContacts: flat.totalPediatricContacts ?? 0,
          adultContacts: flat.adultContacts ?? 0,
          geriatricContacts: flat.geriatricContacts ?? 0,
          totalPatientContacts: flat.totalPatientContacts ?? 0,
        },
        pathology: {
          cardiacArrestContacts: flat.cardiacArrestContacts ?? 0,
          cardiacDysrhythmiaContacts: flat.cardiacDysrhythmiaContacts ?? 0,
          cardiacPathoContacts: flat.cardiacPathoContacts ?? 0,
          distressedNeonateContacts: flat.distressedNeonateContacts ?? 0,
          neuroPathoContacts: flat.neuroPathoContacts ?? 0,
          obDeliveryContacts: flat.obDeliveryContacts ?? 0,
          otherMedicalContacts: flat.otherMedicalContacts ?? 0,
          psychiatricContacts: flat.psychiatricContacts ?? 0,
          respiratoryPathoContacts: flat.respiratoryPathoContacts ?? 0,
          traumaContacts: flat.traumaContacts ?? 0,
        },
        cardiacSkills: {
          chestCompressions: flat.chestCompressions ?? 0,
          defibrillation: flat.defibrillation ?? 0,
          synchronizedCardioversion: flat.synchronizedCardioversion ?? 0,
          transcutaneousPacing: flat.transcutaneousPacing ?? 0,
        },
        airwaySkills: {
          cricothyrotomy: flat.cricothyrotomy ?? 0,
          endotrachealIntubation: flat.endotrachealIntubation ?? 0,
          endotrachealSuction: flat.endotrachealSuction ?? 0,
          supraglotticAirway: flat.supraglotticAirway ?? 0,
          fbaoRemovalMcGillForceps: flat.fbaoRemovalMcGillForceps ?? 0,
          needleDecompression: flat.needleDecompression ?? 0,
          waveformCapnography: flat.waveformCapnography ?? 0,
          ppvWithBVM: flat.ppvWithBVM ?? 0,
        },
        medicationSkills: {
          ivAccess: flat.ivAccess ?? 0,
          ioAccess: flat.ioAccess ?? 0,
          ivBolusMedication: flat.ivBolusMedication ?? 0,
          ivInfusionMedication: flat.ivInfusionMedication ?? 0,
          imInjection: flat.imInjection ?? 0,
          intranasalMedication: flat.intranasalMedication ?? 0,
          intraosseousMedication: flat.intraosseousMedication ?? 0,
          otherMedicationAdmin: flat.otherMedicationAdmin ?? 0,
          venousBloodSamplingLabs: flat.venousBloodSamplingLabs ?? 0,
        },
        labSkills: {
          establishingIntravenousAccess: flat.establishingIntravenousAccess ?? 0,
          administeringIVInfusionMedication: flat.administeringIVInfusionMedication ?? 0,
          administeringIVBolusMedication: flat.administeringIVBolusMedication ?? 0,
          administeringIMInjection: flat.administeringIMInjection ?? 0,
          establishingIntraosseousAccess: flat.establishingIntraosseousAccess ?? 0,
          performingPPVWithBVM: flat.performingPPVWithBVM ?? 0,
          performingOralEndotrachealSuctioning: flat.performingOralEndotrachealSuctioning ?? 0,
          performingFBAORemovalMagillForceps: flat.performingFBAORemovalMagillForceps ?? 0,
          performingCricothyrotomy: flat.performingCricothyrotomy ?? 0,
          insertingSupraglotticAirway: flat.insertingSupraglotticAirway ?? 0,
          performingNeedleDecompressionChest: flat.performingNeedleDecompressionChest ?? 0,
          performingSynchronizedCardioversion: flat.performingSynchronizedCardioversion ?? 0,
          performingDefibrillation: flat.performingDefibrillation ?? 0,
          performingTranscutaneousPacing: flat.performingTranscutaneousPacing ?? 0,
          performingChestCompressions: flat.performingChestCompressions ?? 0,
          endTidalCO2WaveformCapnography: flat.endTidalCO2WaveformCapnography ?? 0,
          settingUpIVFluidAdministrationSet: flat.settingUpIVFluidAdministrationSet ?? 0,
          assemblingPreloads: flat.assemblingPreloads ?? 0,
          drawFromAmpuleOrVial: flat.drawFromAmpuleOrVial ?? 0,
          administeringIntranasalMedication: flat.administeringIntranasalMedication ?? 0,
          administeringSQInjections: flat.administeringSQInjections ?? 0,
        },
        labSimulations: {
          traumaSimulationPeds: flat.traumaSimulationPeds ?? 0,
          traumaSimulationAdult: flat.traumaSimulationAdult ?? 0,
          psychiatricSimulation: flat.psychiatricSimulation ?? 0,
          complicatedOBDeliveryProlapsedCord: flat.complicatedOBDeliveryProlapsedCord ?? 0,
          complicatedOBDeliveryBreechDelivery: flat.complicatedOBDeliveryBreechDelivery ?? 0,
          distressedNeonateSimulation: flat.distressedNeonateSimulation ?? 0,
          cardiacComplaintSimulation: flat.cardiacComplaintSimulation ?? 0,
          cardiacArrestSimulation: flat.cardiacArrestSimulation ?? 0,
          strokeSimulationGeriatric: flat.strokeSimulationGeriatric ?? 0,
          respiratorySimulationPeds: flat.respiratorySimulationPeds ?? 0,
          respiratorySimulationGeriatric: flat.respiratorySimulationGeriatric ?? 0,
          sepsisSimulationGeriatric: flat.sepsisSimulationGeriatric ?? 0,
          behavioralSimulation: flat.behavioralSimulation ?? 0,
          uncomplicatedOBDelivery: flat.uncomplicatedOBDelivery ?? 0,
          cardiacDysrhythmiaSimulation: flat.cardiacDysrhythmiaSimulation ?? 0,
          neurologicalSimulation: flat.neurologicalSimulation ?? 0,
          respiratorySimulation: flat.respiratorySimulation ?? 0,
          otherMedicalSimulation: flat.otherMedicalSimulation ?? 0,
        },
        capstone: {
          fieldInternshipHours: flat.fieldInternshipHours ?? 0,
          successfullyLedALSCalls: flat.successfullyLedALSCalls ?? 0,
        },
      };
    },
    enabled: !!studentId && !!cohortId,
  });

  // Fetch student completions
  const { data: completionsData, isLoading: completionsLoading } = useQuery({
    queryKey: ['student-completions', studentId, cohortId],
    queryFn: async () => {
      const response = await fetch(`/api/students/${studentId}/completions?cohortId=${cohortId}`);
      if (!response.ok) return { count: 0, completions: [] };
      return response.json() as Promise<{ count: number; completions: StudentCompletion[] }>;
    },
    enabled: !!studentId && !!cohortId,
  });

  // Empty baseline — all zeros, used when no locked shifts exist yet
  const emptyProgressData: ProgressSummary = {
    studentId: studentId || '',
    cohortId: cohortId || '',
    certificationLevel: 'paramedic',
    hours: { emergencyDepartmentHours: 0, icuHours: 0, laborAndDeliveryHours: 0, orHours: 0, cathLabHours: 0, psychHours: 0, otherClinicalHours: 0, medicalDirectorHours: 0, fieldEMSHours: 0, leadershipHours: 0, otherHours: 0, totalHours: 0 },
    patientContacts: { neonateContacts: 0, infantContacts: 0, toddlerContacts: 0, schoolAgedContacts: 0, adolescentContacts: 0, totalPediatricContacts: 0, adultContacts: 0, geriatricContacts: 0, totalPatientContacts: 0 },
    pathology: { cardiacArrestContacts: 0, cardiacDysrhythmiaContacts: 0, cardiacPathoContacts: 0, distressedNeonateContacts: 0, neuroPathoContacts: 0, obDeliveryContacts: 0, otherMedicalContacts: 0, psychiatricContacts: 0, respiratoryPathoContacts: 0, traumaContacts: 0 },
    cardiacSkills: { chestCompressions: 0, defibrillation: 0, synchronizedCardioversion: 0, transcutaneousPacing: 0 },
    airwaySkills: { cricothyrotomy: 0, endotrachealIntubation: 0, endotrachealSuction: 0, supraglotticAirway: 0, fbaoRemovalMcGillForceps: 0, needleDecompression: 0, waveformCapnography: 0, ppvWithBVM: 0 },
    medicationSkills: { ivAccess: 0, ioAccess: 0, ivBolusMedication: 0, ivInfusionMedication: 0, imInjection: 0, intranasalMedication: 0, intraosseousMedication: 0, otherMedicationAdmin: 0, venousBloodSamplingLabs: 0 },
    labSkills: { establishingIntravenousAccess: 0, administeringIVInfusionMedication: 0, administeringIVBolusMedication: 0, administeringIMInjection: 0, establishingIntraosseousAccess: 0, performingPPVWithBVM: 0, performingOralEndotrachealSuctioning: 0, performingFBAORemovalMagillForceps: 0, performingCricothyrotomy: 0, insertingSupraglotticAirway: 0, performingNeedleDecompressionChest: 0, performingSynchronizedCardioversion: 0, performingDefibrillation: 0, performingTranscutaneousPacing: 0, performingChestCompressions: 0, endTidalCO2WaveformCapnography: 0, settingUpIVFluidAdministrationSet: 0, assemblingPreloads: 0, drawFromAmpuleOrVial: 0, administeringIntranasalMedication: 0, administeringSQInjections: 0 },
    labSimulations: { traumaSimulationPeds: 0, traumaSimulationAdult: 0, psychiatricSimulation: 0, complicatedOBDeliveryProlapsedCord: 0, complicatedOBDeliveryBreechDelivery: 0, distressedNeonateSimulation: 0, cardiacComplaintSimulation: 0, cardiacArrestSimulation: 0, strokeSimulationGeriatric: 0, respiratorySimulationPeds: 0, respiratorySimulationGeriatric: 0, sepsisSimulationGeriatric: 0, behavioralSimulation: 0, uncomplicatedOBDelivery: 0, cardiacDysrhythmiaSimulation: 0, neurologicalSimulation: 0, respiratorySimulation: 0, otherMedicalSimulation: 0 },
    capstone: { fieldInternshipHours: 0, successfullyLedALSCalls: 0 },
    lastUpdated: new Date().toISOString()
  };

  const data = progressData || emptyProgressData;

  if (progressLoading) {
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
              value={getRequired('total hours') !== null ? calculateProgressPercentage(data.hours.totalHours, getRequired('total hours')!) : 0}
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {data.hours.totalHours}{getRequired('total hours') !== null ? `/${getRequired('total hours')} hours required` : ' hrs logged'}</p>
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
              value={getRequired('total patients') !== null ? calculateProgressPercentage(data.patientContacts.totalPatientContacts, getRequired('total patients')!) : 0}
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {data.patientContacts.totalPatientContacts}{getRequired('total patients') !== null ? `/${getRequired('total patients')} required` : ' contacts logged'}</p>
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
                getRequired('total lab skills', 50)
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
                getRequired('total lab simulations', 30)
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
              <CardDescription>Detailed breakdown of clinical hours by department</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {([
                { key: 'emergencyDepartmentHours', label: 'Emergency Department', oemsDefault: 72 },
                { key: 'icuHours',                 label: 'ICU',                  oemsDefault: 24 },
                { key: 'laborAndDeliveryHours',    label: 'Labor & Delivery',     oemsDefault: 12 },
                { key: 'orHours',                  label: 'Operating Room',       oemsDefault: 12 },
                { key: 'cathLabHours',             label: 'Cath Lab',             oemsDefault: 0  },
                { key: 'psychHours',               label: 'Psychiatric',          oemsDefault: 24 },
                { key: 'medicalDirectorHours',     label: 'Medical Director',     oemsDefault: 4  },
                { key: 'fieldEMSHours',            label: 'Field EMS',            oemsDefault: 200 },
                { key: 'leadershipHours',          label: 'Leadership',           oemsDefault: 0  },
                { key: 'otherClinicalHours',       label: 'Other Clinical',       oemsDefault: 0  },
              ] as { key: keyof typeof data.hours; label: string; oemsDefault: number }[]).map(({ key, label, oemsDefault }) => {
                const hours = data.hours[key] as number;
                const subcategory = label.toLowerCase().replace(/\s+/g, ' ');
                const required = getRequired(subcategory) ?? (oemsDefault > 0 ? oemsDefault : null);
                return (
                  <div key={key} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">{label}</span>
                      <span className="text-sm text-muted-foreground">
                        {formatHours(hours)}{required !== null ? ` / ${required} hrs` : ''}
                      </span>
                    </div>
                    <Progress value={required !== null ? calculateProgressPercentage(hours, required) : 0} className="h-2" />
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
              <CardDescription>Patient contacts by age group</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {([
                { key: 'neonateContacts',    label: 'Neonate (0–30 days)',    oemsDefault: 2  },
                { key: 'infantContacts',     label: 'Infant (1 mo–1 yr)',     oemsDefault: 2  },
                { key: 'toddlerContacts',    label: 'Toddler (1–2 yrs)',      oemsDefault: 2  },
                { key: 'schoolAgedContacts', label: 'School-Aged (3–12 yrs)', oemsDefault: 4  },
                { key: 'adolescentContacts', label: 'Adolescent (13–18 yrs)', oemsDefault: 4  },
                { key: 'adultContacts',      label: 'Adult (19–64 yrs)',      oemsDefault: 60 },
                { key: 'geriatricContacts',  label: 'Geriatric (65+)',        oemsDefault: 18 },
              ] as { key: keyof typeof data.patientContacts; label: string; oemsDefault: number }[]).map(({ key, label, oemsDefault }) => {
                const count = data.patientContacts[key] as number;
                const required = getRequired(label.toLowerCase()) ?? oemsDefault;
                return (
                  <div key={key} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">{label}</span>
                      <span className="text-sm text-muted-foreground">{formatCount(count)} / {required}</span>
                    </div>
                    <Progress value={calculateProgressPercentage(count, required)} className="h-2" />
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
                const subcategory = key.replace(/([A-Z])/g, ' $1').toLowerCase().trim();
                const required = getRequired(subcategory);
                return (
                  <div key={key} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">{displayName}</span>
                      <span className="text-sm text-muted-foreground">
                        {formatCount(count)}{required !== null ? ` / ${required}` : ''}
                      </span>
                    </div>
                    <Progress value={required !== null ? calculateProgressPercentage(count, required) : 0} className="h-2" />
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
