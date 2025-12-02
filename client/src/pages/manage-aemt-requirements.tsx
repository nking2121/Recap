import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { ArrowLeft, Save, RotateCcw, FileText } from "lucide-react";
import { Link } from "wouter";

export default function ManageAemtRequirements() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Fetch requirements from the database
  const { data: dbRequirements, isLoading } = useQuery({
    queryKey: ['/api/aemt-requirements'],
  });

  const [requiredTotals, setRequiredTotals] = useState({
    // Hours
    fieldAmbulance: 160,
    fieldMFR: 1,
    clinical: 1,
    capstoneFieldInternship: 2,
    totalHours: 164,
    
    // Patient Assessment by Age  
    pediatric: 25, // 0-18 years
    adult: 50, // 19-64 years
    geriatric: 25, // 65+ years 
    totalAssessments: 100,
    
    // Patient Assessment by Pathology
    cardiacArrest: 10,
    cardiacPathoComplaint: 15,
    distressedNeonate: 5,
    medicalNeuroPathoComplaint: 20,
    obDeliveryNormalAbnormal: 10,
    otherMedicalComplaint: 25,
    psychiatricBehavior: 5,
    respiratoryPathoComplaint: 20,
    trauma: 25,
    
    // Cardiac Skills
    defibrillationAutoSemi: 5,
    performingChestCompressionsField: 10,
    performingChestCompressions: 10,
    
    // Airway Skills
    performingPPVBVM: 10,
    performingEndotrachealSuctioning: 5,
    insertingSupraglotticAirwayField: 3,
    insertingSupraglotticAirway: 3,
    waveformCapnography: 3,
    
    // IV and Medication Admin Skills (Field/Clinical)
    administeringIMInjection: 5,
    administeringIntranasalMedication: 3,
    administeringIntraosseousMedication: 3,
    administeringIVBolusMedication: 10,
    establishingIVAccess: 4,
    establishingIOAccess: 3,
    administeringOralMedication: 5,
    administeringNebulizedMedication: 3,
    administeringSublingual: 3,
    administeringTransdermal: 3,
    otherMedAdministration: 5,
    
    // Additional Lab Fields
    administeringIntranasalMed: 3,
    administeringIMInjectionLab: 5,
    administeringSQInjection: 3,
    ivBolusMedicationAdministration: 10,
    supraglotticAirwayInsertionRemoval: 3,
    trachealSuctioning: 5,
    endTidalCO2WaveformCapnography: 3,
    settingUpIVFluidAdminSet: 5,
    establishingIntravenousAccessLab: 15,
    drawFromAmpuleVial: 5,
    administeringIntranasalMedicationLab: 3,
    administeringSQInjectionLab: 3,
    ivBolusMedicationAdministrationLab: 10,
    venousBloodSamplingLabs: 3,
    endTidalCO2MonitoringInterpretation: 3,
    
    // Clinical fields
    clinicalOther: 0,
    fieldMedFirstResponder: 0,
    fieldEMS: 0,
    
    // Simulation fields
    pediatricRespiratoryCardiac: 3,
    pediatricMedical: 3,
    pediatricTrauma: 3,
    adultCardiac: 5,
    adultMedical: 5,
    adultTrauma: 5,
    geriatricCardiac: 3,
    geriatricMedical: 3,
    geriatricTrauma: 3,
    cardiacArrestSim: 5,
    distressedNeonateSim: 2,
    obDeliveryNormalAbnormalSim: 3,
    
    // GEMSIS Elite PCRs
    gemsisElitePCRs: 0,
    
    // Lab: Isolated Skills - 21 Skills as specified
    establishingIntravenousAccess: 15,
    administeringIvInfusionMedication: 0,
    administeringIvBolusMedication: 0,
    administeringImInjection: 0,
    establishingIntraosseousAccess: 5,
    performingPpvWithBvm: 0,
    performingOralEndotrachealSuctioning: 0,
    performingFbaoRemovalUsingMagillForceps: 0,
    performingCricothyrotomy: 0,
    performingNeedleDecompressionOfTheChest: 0,
    performingSynchronizedCardioversion: 0,
    performingDefibrillation: 0,
    performingTranscutaneousPacing: 0,
    endTidalCo2WaveformCapnography: 0,
    settingUpAnIvFluidAdministrationSetAndDripRate: 0,
    assemblingPreloads: 5,
    drawFromAnAmpuleOrVial: 5,
    administeringSqInjections: 3,
    
    // Lab: Required Simulations - 21 Simulations as specified
    traumaSimulationPeds: 0,
    traumaSimulationAdult: 0,
    psychiatricSimulation: 0,
    complicatedObDeliveryProlapsedCord: 0,
    complicatedObDeliveryBreechDelivery: 0,
    distressedNeonateSimulation: 0,
    cardiacComplaintSimulation: 0,
    cardiacArrestSimulation: 0,
    strokeSimulationGeriatric: 0,
    respiratorySimulationPeds: 0,
    respiratorySimulationGeriatric: 0,
    sepsisSimulationGeriatric: 0,
    behavioralSimulation: 0,
    uncomplicatedObDelivery: 0,
    cardiacDysrhythmiaSimulation: 0,
    neurologicalSimulation: 0,
    respiratorySimulation: 0,
    otherMedicalSimulation: 0,
    cardiacArrestScenario: 0,
    distressedNeonateScenario: 0,
    obDeliveryNormalAbnormalScenario: 0,
  });

  // Load data from database when it's available
  useEffect(() => {
    if (dbRequirements && Array.isArray(dbRequirements)) {
      const newTotals = { ...requiredTotals };
      
      dbRequirements.forEach((req: any) => {
        const key = getKeyFromCategorySubcategory(req.category, req.subcategory);
        if (key && key in newTotals) {
          (newTotals as any)[key] = req.requiredTotal;
        }
      });
      
      setRequiredTotals(newTotals);
    }
  }, [dbRequirements]);

  const getKeyFromCategorySubcategory = (category: string, subcategory: string): string | null => {
    const keyMappings: Record<string, Record<string, string>> = {
      hours: {
        'field ambulance': 'fieldAmbulance',
        'field mfr': 'fieldMFR',
        'clinical': 'clinical',
        'capstone field internship': 'capstoneFieldInternship',
        'total hours': 'totalHours',
      },
      age: {
        'pediatric': 'pediatric',
        'adult': 'adult',
        'geriatric': 'geriatric',
        'total assessments': 'totalAssessments',
      },
      pathology: {
        'cardiac arrest': 'cardiacArrest',
        'cardiac patho complaint': 'cardiacPathoComplaint',
        'distressed neonate': 'distressedNeonate',
        'medical neuro patho complaint': 'medicalNeuroPathoComplaint',
        'ob delivery normal abnormal': 'obDeliveryNormalAbnormal',
        'other medical complaint': 'otherMedicalComplaint',
        'psychiatric behavior': 'psychiatricBehavior',
        'respiratory patho complaint': 'respiratoryPathoComplaint',
        'trauma': 'trauma',
      },
      cardiac: {
        'defibrillation auto or semi-auto': 'defibrillationAutoSemi',
        'performing chest compressions': 'performingChestCompressions',
      },
      airway: {
        'performing ppv with bvm': 'performingPPVBVM',
        'performing endotracheal suctioning': 'performingEndotrachealSuctioning',
        'inserting supraglottic airway': 'insertingSupraglotticAirway',
        'waveform capnography': 'waveformCapnography',
      },
      medication: {
        'administering im injection': 'administeringIMInjection',
        'administering intranasal medication': 'administeringIntranasalMedication',
        'administering intraosseous medication': 'administeringIntraosseousMedication',
        'administering iv bolus medication': 'administeringIVBolusMedication',
        'other med administration': 'otherMedAdministration',
        'establishing intravenous access': 'establishingIntravenousAccess',
        'establishing intraosseous access': 'establishingIntraosseousAccess',
        'establishing iv access': 'establishingIVAccess',
        'establishing io access': 'establishingIOAccess',
        'administering intranasal med': 'administeringIntranasalMed',
        'administering im injection lab': 'administeringIMInjectionLab',
        'administering sq injection': 'administeringSQInjection',
        'iv bolus medication administration': 'ivBolusMedicationAdministration',
      },
      labSkills: {
        'supraglottic airway insertion removal': 'supraglotticAirwayInsertionRemoval',
        'tracheal suctioning': 'trachealSuctioning',
        'end-tidal co2 waveform capnography': 'endTidalCO2WaveformCapnography',
        'setting up iv fluid administration set': 'settingUpIVFluidAdminSet',
        'establishing intravenous access lab': 'establishingIntravenousAccessLab',
        'assembling preloads': 'assemblingPreloads',
        'draw from ampule or vial': 'drawFromAmpuleVial',
        'administering intranasal medication lab': 'administeringIntranasalMedicationLab',
        'administering sq injection lab': 'administeringSQInjectionLab',
        'iv bolus medication administration lab': 'ivBolusMedicationAdministrationLab',
        'venous blood sampling labs': 'venousBloodSamplingLabs',
        'end-tidal co2 monitoring interpretation': 'endTidalCO2MonitoringInterpretation',
      },
      labSims: {
        'pediatric respiratory cardiac': 'pediatricRespiratoryCardiac',
        'pediatric medical': 'pediatricMedical',
        'pediatric trauma': 'pediatricTrauma',
        'adult cardiac': 'adultCardiac',
        'adult medical': 'adultMedical',
        'adult trauma': 'adultTrauma',
        'geriatric cardiac': 'geriatricCardiac',
        'geriatric medical': 'geriatricMedical',
        'geriatric trauma': 'geriatricTrauma',
        'cardiac arrest': 'cardiacArrestSim',
        'distressed neonate': 'distressedNeonateSim',
        'ob delivery normal abnormal': 'obDeliveryNormalAbnormalSim',
      }
    };

    return keyMappings[category]?.[subcategory] || null;
  };

  const updateRequiredTotal = (key: string, value: string) => {
    const numValue = parseInt(value) || 0;
    setRequiredTotals(prev => ({
      ...prev,
      [key]: numValue
    }));
  };

  const resetToDefaults = () => {
    setRequiredTotals({
      // Hours
      fieldAmbulance: 160,
      fieldMFR: 1,
      clinical: 1,
      capstoneFieldInternship: 2,
      totalHours: 164,
      
      // Patient Assessment by Age  
      pediatric: 25, // 0-18 years
      adult: 50, // 19-64 years
      geriatric: 25, // 65+ years 
      totalAssessments: 100,
      
      // Patient Assessment by Pathology
      cardiacArrest: 10,
      cardiacPathoComplaint: 15,
      distressedNeonate: 5,
      medicalNeuroPathoComplaint: 20,
      obDeliveryNormalAbnormal: 10,
      otherMedicalComplaint: 25,
      psychiatricBehavior: 5,
      respiratoryPathoComplaint: 20,
      trauma: 25,
      
      // Cardiac Skills
      defibrillationAutoSemi: 5,
      performingChestCompressionsField: 10,
      performingChestCompressions: 10,
      
      // Airway Skills
      performingPPVBVM: 10,
      performingEndotrachealSuctioning: 5,
      insertingSupraglotticAirwayField: 3,
      insertingSupraglotticAirway: 3,
      waveformCapnography: 3,
      
      // IV and Medication Admin Skills (Field/Clinical)
      administeringIMInjection: 5,
      administeringIntranasalMedication: 3,
      administeringIntraosseousMedication: 3,
      administeringIVBolusMedication: 10,
      establishingIVAccess: 4,
      establishingIOAccess: 3,
      administeringOralMedication: 5,
      administeringNebulizedMedication: 3,
      administeringSublingual: 3,
      administeringTransdermal: 3,
      otherMedAdministration: 5,
      
      // Additional Lab Fields
      administeringIntranasalMed: 3,
      administeringIMInjectionLab: 5,
      administeringSQInjection: 3,
      ivBolusMedicationAdministration: 10,
      supraglotticAirwayInsertionRemoval: 3,
      trachealSuctioning: 5,
      endTidalCO2WaveformCapnography: 3,
      settingUpIVFluidAdminSet: 5,
      establishingIntravenousAccessLab: 15,
      drawFromAmpuleVial: 5,
      administeringIntranasalMedicationLab: 3,
      administeringSQInjectionLab: 3,
      ivBolusMedicationAdministrationLab: 10,
      venousBloodSamplingLabs: 3,
      endTidalCO2MonitoringInterpretation: 3,
      
      // Clinical fields
      clinicalOther: 0,
      fieldMedFirstResponder: 0,
      fieldEMS: 0,
      
      // Simulation fields
      pediatricRespiratoryCardiac: 3,
      pediatricMedical: 3,
      pediatricTrauma: 3,
      adultCardiac: 5,
      adultMedical: 5,
      adultTrauma: 5,
      geriatricCardiac: 3,
      geriatricMedical: 3,
      geriatricTrauma: 3,
      cardiacArrestSim: 5,
      distressedNeonateSim: 2,
      obDeliveryNormalAbnormalSim: 3,
      
      // GEMSIS Elite PCRs
      gemsisElitePCRs: 0,
      
      // Lab: Isolated Skills - 21 Skills as specified
      establishingIntravenousAccess: 15,
      administeringIvInfusionMedication: 0,
      administeringIvBolusMedication: 0,
      administeringImInjection: 0,
      establishingIntraosseousAccess: 5,
      performingPpvWithBvm: 0,
      performingOralEndotrachealSuctioning: 0,
      performingFbaoRemovalUsingMagillForceps: 0,
      performingCricothyrotomy: 0,
      performingNeedleDecompressionOfTheChest: 0,
      performingSynchronizedCardioversion: 0,
      performingDefibrillation: 0,
      performingTranscutaneousPacing: 0,
      endTidalCo2WaveformCapnography: 0,
      settingUpAnIvFluidAdministrationSetAndDripRate: 0,
      assemblingPreloads: 5,
      drawFromAnAmpuleOrVial: 5,
      administeringSqInjections: 3,
      
      // Lab: Required Simulations - 21 Simulations as specified
      traumaSimulationPeds: 0,
      traumaSimulationAdult: 0,
      psychiatricSimulation: 0,
      complicatedObDeliveryProlapsedCord: 0,
      complicatedObDeliveryBreechDelivery: 0,
      distressedNeonateSimulation: 0,
      cardiacComplaintSimulation: 0,
      cardiacArrestSimulation: 0,
      strokeSimulationGeriatric: 0,
      respiratorySimulationPeds: 0,
      respiratorySimulationGeriatric: 0,
      sepsisSimulationGeriatric: 0,
      behavioralSimulation: 0,
      uncomplicatedObDelivery: 0,
      cardiacDysrhythmiaSimulation: 0,
      neurologicalSimulation: 0,
      respiratorySimulation: 0,
      otherMedicalSimulation: 0,
      cardiacArrestScenario: 0,
      distressedNeonateScenario: 0,
      obDeliveryNormalAbnormalScenario: 0,
    });
    
    toast({
      title: "Reset Complete",
      description: "All AEMT requirements have been reset to default values.",
    });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const requirements: any[] = [];

      // Hours
      requirements.push(
        { category: 'hours', subcategory: 'field ambulance', requiredTotal: requiredTotals.fieldAmbulance },
        { category: 'hours', subcategory: 'field mfr', requiredTotal: requiredTotals.fieldMFR },
        { category: 'hours', subcategory: 'clinical', requiredTotal: requiredTotals.clinical },
        { category: 'hours', subcategory: 'capstone field internship', requiredTotal: requiredTotals.capstoneFieldInternship },
        { category: 'hours', subcategory: 'total hours', requiredTotal: requiredTotals.totalHours }
      );

      // Patient Assessment by Age
      requirements.push(
        { category: 'age', subcategory: 'pediatric', requiredTotal: requiredTotals.pediatric },
        { category: 'age', subcategory: 'adult', requiredTotal: requiredTotals.adult },
        { category: 'age', subcategory: 'geriatric', requiredTotal: requiredTotals.geriatric },
        { category: 'age', subcategory: 'total assessments', requiredTotal: requiredTotals.totalAssessments }
      );

      // Patient Assessment by Pathology
      requirements.push(
        { category: 'pathology', subcategory: 'cardiac arrest', requiredTotal: requiredTotals.cardiacArrest },
        { category: 'pathology', subcategory: 'cardiac patho complaint', requiredTotal: requiredTotals.cardiacPathoComplaint },
        { category: 'pathology', subcategory: 'distressed neonate', requiredTotal: requiredTotals.distressedNeonate },
        { category: 'pathology', subcategory: 'medical neuro patho complaint', requiredTotal: requiredTotals.medicalNeuroPathoComplaint },
        { category: 'pathology', subcategory: 'ob delivery normal abnormal', requiredTotal: requiredTotals.obDeliveryNormalAbnormal },
        { category: 'pathology', subcategory: 'other medical complaint', requiredTotal: requiredTotals.otherMedicalComplaint },
        { category: 'pathology', subcategory: 'psychiatric behavior', requiredTotal: requiredTotals.psychiatricBehavior },
        { category: 'pathology', subcategory: 'respiratory patho complaint', requiredTotal: requiredTotals.respiratoryPathoComplaint },
        { category: 'pathology', subcategory: 'trauma', requiredTotal: requiredTotals.trauma }
      );

      // Cardiac Skills
      requirements.push(
        { category: 'cardiac', subcategory: 'defibrillation auto or semi-auto', requiredTotal: requiredTotals.defibrillationAutoSemi },
        { category: 'cardiac', subcategory: 'performing chest compressions', requiredTotal: requiredTotals.performingChestCompressions }
      );

      // Airway Skills
      requirements.push(
        { category: 'airway', subcategory: 'performing ppv with bvm', requiredTotal: requiredTotals.performingPPVBVM },
        { category: 'airway', subcategory: 'performing endotracheal suctioning', requiredTotal: requiredTotals.performingEndotrachealSuctioning },
        { category: 'airway', subcategory: 'inserting supraglottic airway', requiredTotal: requiredTotals.insertingSupraglotticAirway },
        { category: 'airway', subcategory: 'waveform capnography', requiredTotal: requiredTotals.waveformCapnography }
      );

      // IV and Medication Skills
      const medicationSkills = [
        { subcategory: 'administering im injection', value: requiredTotals.administeringIMInjection },
        { subcategory: 'administering intranasal medication', value: requiredTotals.administeringIntranasalMedication },
        { subcategory: 'administering intraosseous medication', value: requiredTotals.administeringIntraosseousMedication },
        { subcategory: 'administering iv bolus medication', value: requiredTotals.administeringIVBolusMedication },
        { subcategory: 'other med administration', value: requiredTotals.otherMedAdministration },
        { subcategory: 'establishing intravenous access', value: requiredTotals.establishingIntravenousAccess },
        { subcategory: 'establishing intraosseous access', value: requiredTotals.establishingIntraosseousAccess },
        { subcategory: 'establishing iv access', value: requiredTotals.establishingIVAccess },
        { subcategory: 'establishing io access', value: requiredTotals.establishingIOAccess },
        { subcategory: 'administering intranasal med', value: requiredTotals.administeringIntranasalMed },
        { subcategory: 'administering im injection lab', value: requiredTotals.administeringIMInjectionLab },
        { subcategory: 'administering sq injection', value: requiredTotals.administeringSQInjection },
        { subcategory: 'iv bolus medication administration', value: requiredTotals.ivBolusMedicationAdministration },
      ];

      medicationSkills.forEach(skill => {
        requirements.push({ category: 'medication', subcategory: skill.subcategory, requiredTotal: skill.value });
      });

      // Lab Skills
      const labSkills = [
        { subcategory: 'supraglottic airway insertion removal', value: requiredTotals.supraglotticAirwayInsertionRemoval },
        { subcategory: 'tracheal suctioning', value: requiredTotals.trachealSuctioning },
        { subcategory: 'end-tidal co2 waveform capnography', value: requiredTotals.endTidalCO2WaveformCapnography },
        { subcategory: 'setting up iv fluid administration set', value: requiredTotals.settingUpIVFluidAdminSet },
        { subcategory: 'establishing intravenous access lab', value: requiredTotals.establishingIntravenousAccessLab },
        { subcategory: 'assembling preloads', value: requiredTotals.assemblingPreloads },
        { subcategory: 'draw from ampule or vial', value: requiredTotals.drawFromAmpuleVial },
        { subcategory: 'administering intranasal medication lab', value: requiredTotals.administeringIntranasalMedicationLab },
        { subcategory: 'administering sq injection lab', value: requiredTotals.administeringSQInjectionLab },
        { subcategory: 'iv bolus medication administration lab', value: requiredTotals.ivBolusMedicationAdministrationLab },
        { subcategory: 'venous blood sampling labs', value: requiredTotals.venousBloodSamplingLabs },
        { subcategory: 'end-tidal co2 monitoring interpretation', value: requiredTotals.endTidalCO2MonitoringInterpretation },
      ];

      labSkills.forEach(skill => {
        requirements.push({ category: 'labSkills', subcategory: skill.subcategory, requiredTotal: skill.value });
      });

      // Lab Simulations
      requirements.push(
        { category: 'labSims', subcategory: 'pediatric respiratory cardiac', requiredTotal: requiredTotals.pediatricRespiratoryCardiac },
        { category: 'labSims', subcategory: 'pediatric medical', requiredTotal: requiredTotals.pediatricMedical },
        { category: 'labSims', subcategory: 'pediatric trauma', requiredTotal: requiredTotals.pediatricTrauma },
        { category: 'labSims', subcategory: 'adult cardiac', requiredTotal: requiredTotals.adultCardiac },
        { category: 'labSims', subcategory: 'adult medical', requiredTotal: requiredTotals.adultMedical },
        { category: 'labSims', subcategory: 'adult trauma', requiredTotal: requiredTotals.adultTrauma },
        { category: 'labSims', subcategory: 'geriatric cardiac', requiredTotal: requiredTotals.geriatricCardiac },
        { category: 'labSims', subcategory: 'geriatric medical', requiredTotal: requiredTotals.geriatricMedical },
        { category: 'labSims', subcategory: 'geriatric trauma', requiredTotal: requiredTotals.geriatricTrauma },
        { category: 'labSims', subcategory: 'cardiac arrest', requiredTotal: requiredTotals.cardiacArrestSim },
        { category: 'labSims', subcategory: 'distressed neonate', requiredTotal: requiredTotals.distressedNeonateSim },
        { category: 'labSims', subcategory: 'ob delivery normal abnormal', requiredTotal: requiredTotals.obDeliveryNormalAbnormalSim }
      );

      return apiRequest('POST', '/api/aemt-requirements/bulk', requirements);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/aemt-requirements'] });
      toast({
        title: "Requirements Saved",
        description: "AEMT requirements have been successfully updated.",
      });
    },
    onError: (error) => {
      toast({
        title: "Save Failed",
        description: "Failed to save AEMT requirements. Please try again.",
        variant: "destructive",
      });
      console.error('Save error:', error);
    },
  });

  const handleSave = () => {
    saveMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading AEMT requirements...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/cohort-requirements">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Cohort Requirements
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Manage AEMT Requirements</h1>
            <p className="text-gray-600 mt-1">Set required totals for Advanced Emergency Medical Technician certification tracking</p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={resetToDefaults}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset to Defaults
          </Button>
          <Button onClick={handleSave} disabled={saveMutation.isPending}>
            <Save className="h-4 w-4 mr-2" />
            {saveMutation.isPending ? "Saving..." : "Save Requirements"}
          </Button>
        </div>
      </div>

      <div className="space-y-8">
        {/* Main Category Tabs */}
        <Tabs defaultValue="field-clinical" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="field-clinical" className="bg-blue-50 data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              Field/Clinical/Capstone
            </TabsTrigger>
            <TabsTrigger value="lab" className="bg-green-50 data-[state=active]:bg-green-600 data-[state=active]:text-white">
              Lab
            </TabsTrigger>
          </TabsList>
          
          {/* Field/Clinical/Capstone Tab Content */}
          <TabsContent value="field-clinical" className="space-y-6">
            <div className="bg-blue-50 dark:bg-blue-950 p-6 rounded-lg border border-blue-200 dark:border-blue-800">
              <h3 className="text-xl font-semibold text-blue-900 dark:text-blue-100 mb-4">
                Field/Clinical/Capstone Requirements
              </h3>
              <p className="text-blue-700 dark:text-blue-300 text-sm mb-6">
                These requirements must be completed during actual field ambulance shifts, clinical rotations, or capstone experiences with real patients.
              </p>
              
              <Tabs defaultValue="hours" className="w-full">
                <TabsList className="grid w-full grid-cols-7 bg-blue-100 dark:bg-blue-900">
                  <TabsTrigger value="hours" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">Hours</TabsTrigger>
                  <TabsTrigger value="age" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">By Age</TabsTrigger>
                  <TabsTrigger value="pathology" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">By Pathology</TabsTrigger>
                  <TabsTrigger value="cardiac-airway" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">Cardiac/Airway</TabsTrigger>
                  <TabsTrigger value="medication" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">IV & Meds</TabsTrigger>
                  <TabsTrigger value="pcr" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">GEMSIS</TabsTrigger>
                  <TabsTrigger value="capstone" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">Capstone</TabsTrigger>
                </TabsList>
            
            <TabsContent value="hours" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-gray-900">Clinical Hours Requirements</h4>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "clinicalOther" as const, label: "Clinical Other" },
                  { key: "fieldMedFirstResponder" as const, label: "Field: Med First Responder" },
                  { key: "fieldEMS" as const, label: "Field: EMS" },
                  { key: "capstoneFieldInternship" as const, label: "Capstone Field Internship" }
                ].map(item => (
                  <div key={item.key} className="space-y-2">
                    <Label htmlFor={item.key}>{item.label}</Label>
                    <Input
                      id={item.key}
                      type="number"
                      min="0"
                      value={requiredTotals[item.key]}
                      onChange={(e) => updateRequiredTotal(item.key, e.target.value)}
                      className="w-full"
                    />
                  </div>
                ))}
              </div>
              
              <div className="mt-6 pt-4 border-t border-gray-200">
                <h5 className="text-md font-medium text-gray-900 mb-4">Total Hours</h5>
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="totalHours">Total Hours</Label>
                    <Input
                      id="totalHours"
                      type="number"
                      min="0"
                      value={requiredTotals.totalHours}
                      onChange={(e) => updateRequiredTotal("totalHours", e.target.value)}
                      className="w-full"
                    />
                  </div>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="age" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-gray-900">Patient Assessment by Age Requirements</h4>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "pediatric" as const, label: "Pediatric (0-18 years)" },
                  { key: "adult" as const, label: "Adult (19-64 years)" },
                  { key: "geriatric" as const, label: "Geriatric (65+ years)" },
                  { key: "totalAssessments" as const, label: "Total Assessments" }
                ].map(item => (
                  <div key={item.key} className="space-y-2">
                    <Label htmlFor={item.key}>{item.label}</Label>
                    <Input
                      id={item.key}
                      type="number"
                      min="0"
                      value={requiredTotals[item.key]}
                      onChange={(e) => updateRequiredTotal(item.key, e.target.value)}
                      className="w-full"
                    />
                  </div>
                ))}
              </div>
            </TabsContent>
            
            <TabsContent value="pathology" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-gray-900">Patient Assessment by Pathology Requirements</h4>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "cardiacArrest" as const, label: "Cardiac Arrest" },
                  { key: "cardiacPathoComplaint" as const, label: "Cardiac Patho/Complaint" },
                  { key: "distressedNeonate" as const, label: "Distressed Neonate" },
                  { key: "medicalNeuroPathoComplaint" as const, label: "Medical Neuro Patho/Complaint" },
                  { key: "obDeliveryNormalAbnormal" as const, label: "OB Delivery Normal/Abnormal" },
                  { key: "otherMedicalComplaint" as const, label: "Other Medical Complaint" },
                  { key: "psychiatricBehavior" as const, label: "Psychiatric/Behavior" },
                  { key: "respiratoryPathoComplaint" as const, label: "Respiratory Patho/Complaint" },
                  { key: "trauma" as const, label: "Trauma" }
                ].map(item => (
                  <div key={item.key} className="space-y-2">
                    <Label htmlFor={item.key}>{item.label}</Label>
                    <Input
                      id={item.key}
                      type="number"
                      min="0"
                      value={requiredTotals[item.key]}
                      onChange={(e) => updateRequiredTotal(item.key, e.target.value)}
                      className="w-full"
                    />
                  </div>
                ))}
              </div>
            </TabsContent>
            
            <TabsContent value="cardiac-airway" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-blue-900 dark:text-blue-100">Cardiac/Airway Skills Requirements</h4>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "defibrillationAutoSemi" as const, label: "Defibrillation: Auto or Semi-Auto" },
                  { key: "performingChestCompressions" as const, label: "Performing Chest Compressions" },
                  { key: "performingPPVBVM" as const, label: "Performing PPV with BVM" },
                  { key: "performingEndotrachealSuctioning" as const, label: "Performing Endotracheal Suctioning" },
                  { key: "insertingSupraglotticAirway" as const, label: "Inserting Supraglottic Airway" },
                  { key: "waveformCapnography" as const, label: "Waveform Capnography" }
                ].map(item => (
                  <div key={item.key} className="space-y-2">
                    <Label htmlFor={item.key}>{item.label}</Label>
                    <Input
                      id={item.key}
                      type="number"
                      min="0"
                      value={requiredTotals[item.key]}
                      onChange={(e) => updateRequiredTotal(item.key, e.target.value)}
                      className="w-full"
                    />
                  </div>
                ))}
              </div>
            </TabsContent>
            
            <TabsContent value="medication" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-blue-900 dark:text-blue-100">IV and Medication Administration Skills Requirements</h4>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "administeringIMInjection" as const, label: "Administering IM Injection" },
                  { key: "administeringIntranasalMedication" as const, label: "Administering Intranasal Medication" },
                  { key: "administeringIntraosseousMedication" as const, label: "Administering Intraosseous Medication" },
                  { key: "administeringIVBolusMedication" as const, label: "Administering IV Bolus Medication" },
                  { key: "establishingIVAccess" as const, label: "Establishing IV Access" },
                  { key: "establishingIOAccess" as const, label: "Establishing IO Access" },
                  { key: "administeringOralMedication" as const, label: "Administering Oral Medication" },
                  { key: "administeringNebulizedMedication" as const, label: "Administering Nebulized Medication" },
                  { key: "administeringSublingual" as const, label: "Administering Sub-Lingual Medication" },
                  { key: "administeringTransdermal" as const, label: "Administering Transdermal Medication" }
                ].map(item => (
                  <div key={item.key} className="space-y-2">
                    <Label htmlFor={item.key}>{item.label}</Label>
                    <Input
                      id={item.key}
                      type="number"
                      min="0"
                      value={requiredTotals[item.key]}
                      onChange={(e) => updateRequiredTotal(item.key, e.target.value)}
                      className="w-full"
                    />
                  </div>
                ))}
              </div>
            </TabsContent>
            
            <TabsContent value="pcr" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-blue-900 dark:text-blue-100">GEMSIS Elite PCR Requirements</h4>
              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="gemsisElitePCRs">GEMSIS Elite PCRs</Label>
                  <Input
                    id="gemsisElitePCRs"
                    type="number"
                    min="0"
                    value={requiredTotals.gemsisElitePCRs}
                    onChange={(e) => updateRequiredTotal("gemsisElitePCRs", e.target.value)}
                    className="w-full"
                  />
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="lab-isolated" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-gray-900">Lab: Isolated Skills Requirements</h4>
              <div className="grid grid-cols-2 gap-4 max-h-96 overflow-y-auto">
                {[
                  { key: "supraglotticAirwayInsertionRemoval" as const, label: "Supraglottic Airway Insertion & Removal" },
                  { key: "trachealSuctioning" as const, label: "Tracheal Suctioning" },
                  { key: "endTidalCO2WaveformCapnography" as const, label: "End-Tidal CO2 Waveform Capnography (Side-stream and In-line)" },
                  { key: "settingUpIVFluidAdminSet" as const, label: "Setting up an IV Fluid Administration Set and Setting the Drip Rate" },
                  { key: "establishingIntravenousAccessLab" as const, label: "Establishing Intravenous Access" },
                  { key: "assemblingPreloads" as const, label: "Assembling Preloads" },
                  { key: "drawFromAmpuleVial" as const, label: "Draw from Ampule or Vial" },
                  { key: "administeringIntranasalMedicationLab" as const, label: "Administering Intranasal Medication" },
                  { key: "administeringSQInjectionLab" as const, label: "Administering SQ Injection" },
                  { key: "ivBolusMedicationAdministrationLab" as const, label: "IV Bolus Medication Administration" },
                  { key: "venousBloodSamplingLabs" as const, label: "Venous Blood Sampling (Labs)" },
                  { key: "endTidalCO2MonitoringInterpretation" as const, label: "End-tidal CO2 Monitoring & Interpretation of Waveform Capnography" }
                ].map(item => (
                  <div key={item.key} className="space-y-2">
                    <Label htmlFor={item.key} className="text-xs">{item.label}</Label>
                    <Input
                      id={item.key}
                      type="number"
                      min="0"
                      value={requiredTotals[item.key]}
                      onChange={(e) => updateRequiredTotal(item.key, e.target.value)}
                      className="w-full"
                    />
                  </div>
                ))}
              </div>
            </TabsContent>
            
            <TabsContent value="lab-simulations" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-gray-900">Lab: Required Simulations Requirements</h4>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "pediatricRespiratoryCardiac" as const, label: "Pediatric: Respiratory/Cardiac" },
                  { key: "pediatricMedical" as const, label: "Pediatric: Medical" },
                  { key: "pediatricTrauma" as const, label: "Pediatric: Trauma" },
                  { key: "adultCardiac" as const, label: "Adult: Cardiac" },
                  { key: "adultMedical" as const, label: "Adult: Medical" },
                  { key: "adultTrauma" as const, label: "Adult: Trauma" },
                  { key: "geriatricCardiac" as const, label: "Geriatric: Cardiac" },
                  { key: "geriatricMedical" as const, label: "Geriatric: Medical" },
                  { key: "geriatricTrauma" as const, label: "Geriatric: Trauma" },
                  { key: "cardiacArrestSim" as const, label: "Cardiac Arrest" },
                  { key: "distressedNeonateSim" as const, label: "Distressed Neonate" },
                  { key: "obDeliveryNormalAbnormalSim" as const, label: "OB Delivery Normal/Abnormal" }
                ].map(item => (
                  <div key={item.key} className="space-y-2">
                    <Label htmlFor={item.key}>{item.label}</Label>
                    <Input
                      id={item.key}
                      type="number"
                      min="0"
                      value={requiredTotals[item.key]}
                      onChange={(e) => updateRequiredTotal(item.key, e.target.value)}
                      className="w-full"
                    />
                  </div>
                ))}
              </div>
            </TabsContent>
            
            <TabsContent value="lab-scenarios" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-gray-900">Lab: Simulation Skill Requirements</h4>
              <div className="text-sm text-gray-600 mb-4">Advanced scenario-based skills for AEMT level</div>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "defibrillationAutoSemi" as const, label: "Defibrillation: Automated or Semi-automated" },
                  { key: "performingPPVBVM" as const, label: "Performing PPV with BVM" },
                  { key: "performingChestCompressions" as const, label: "Performing Chest Compressions" },
                  { key: "performingEndotrachealSuctioning" as const, label: "Performing Endotracheal Suctioning" },
                  { key: "administeringIMInjection" as const, label: "Administering IM Injection" },
                  { key: "administeringIntranasalMedication" as const, label: "Intranasal Medication" },
                  { key: "administeringIntraosseousMedication" as const, label: "Intraosseous Medication" },
                  { key: "administeringIVBolusMedication" as const, label: "Administering IV Bolus Medication" },
                  { key: "otherMedAdministration" as const, label: "Other Med. Administration (PO/SL/TD)" },
                  { key: "establishingIVAccess" as const, label: "Establishing IV Access" },
                  { key: "establishingIOAccess" as const, label: "Establishing IO Access" },
                  { key: "insertingSupraglotticAirway" as const, label: "Inserting a Supraglottic Airway" },
                  { key: "venousBloodSamplingLabs" as const, label: "Venous Blood Sampling (Labs)" },
                  { key: "endTidalCO2MonitoringInterpretation" as const, label: "End-tidal CO2 Monitoring & Interpretation of Waveform Capnography" }
                ].map(item => (
                  <div key={item.key} className="space-y-2">
                    <Label htmlFor={item.key} className="text-xs">{item.label}</Label>
                    <Input
                      id={item.key}
                      type="number"
                      min="0"
                      value={requiredTotals[item.key]}
                      onChange={(e) => updateRequiredTotal(item.key, e.target.value)}
                      className="w-full"
                    />
                  </div>
                ))}
              </div>
            </TabsContent>
            
            {/* Add Capstone Tab Content */}
            <TabsContent value="capstone" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-blue-900 dark:text-blue-100">Capstone Field Internship Requirements</h4>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "capstoneFieldInternship" as const, label: "Capstone Team Leads" }
                ].map(item => (
                  <div key={item.key} className="space-y-2">
                    <Label htmlFor={item.key}>{item.label}</Label>
                    <Input
                      id={item.key}
                      type="number"
                      min="0"
                      value={requiredTotals[item.key]}
                      onChange={(e) => updateRequiredTotal(item.key, e.target.value)}
                      className="w-full"
                    />
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </TabsContent>
      
      {/* Lab Tab Content */}
      <TabsContent value="lab" className="space-y-6">
        <div className="bg-green-50 dark:bg-green-950 p-6 rounded-lg border border-green-200 dark:border-green-800">
          <h3 className="text-xl font-semibold text-green-900 dark:text-green-100 mb-4">
            Laboratory Requirements
          </h3>
          <p className="text-green-700 dark:text-green-300 text-sm mb-6">
            These requirements are completed in a controlled laboratory or simulation environment with practice equipment.
          </p>
          
          <Tabs defaultValue="lab-isolated" className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-green-100 dark:bg-green-900">
              <TabsTrigger value="lab-isolated" className="data-[state=active]:bg-green-600 data-[state=active]:text-white">Lab: Skills</TabsTrigger>
              <TabsTrigger value="lab-simulations" className="data-[state=active]:bg-green-600 data-[state=active]:text-white">Lab: Simulations</TabsTrigger>
              <TabsTrigger value="lab-scenarios" className="data-[state=active]:bg-green-600 data-[state=active]:text-white">Lab: Simulation Skills</TabsTrigger>
            </TabsList>
            
            <TabsContent value="lab-isolated" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-green-900 dark:text-green-100">Lab: Isolated Skills Requirements</h4>
              <div className="grid grid-cols-2 gap-4 max-h-96 overflow-y-auto">
                {[
                  { key: "supraglotticAirwayInsertionRemoval" as const, label: "Supraglottic Airway Insertion & Removal" },
                  { key: "trachealSuctioning" as const, label: "Tracheal Suctioning" },
                  { key: "endTidalCO2WaveformCapnography" as const, label: "End-Tidal CO2 Waveform Capnography (Side-stream and In-line)" },
                  { key: "settingUpIVFluidAdminSet" as const, label: "Setting up an IV Fluid Administration Set and Setting the Drip Rate" },
                  { key: "establishingIntravenousAccessLab" as const, label: "Establishing Intravenous Access" },
                  { key: "assemblingPreloads" as const, label: "Assembling Preloads" },
                  { key: "drawFromAmpuleVial" as const, label: "Draw from Ampule or Vial" },
                  { key: "administeringIntranasalMedicationLab" as const, label: "Administering Intranasal Medication" },
                  { key: "administeringSQInjectionLab" as const, label: "Administering SQ Injection" },
                  { key: "ivBolusMedicationAdministrationLab" as const, label: "IV Bolus Medication Administration" },
                  { key: "venousBloodSamplingLabs" as const, label: "Venous Blood Sampling (Labs)" },
                  { key: "endTidalCO2MonitoringInterpretation" as const, label: "End-tidal CO2 Monitoring & Interpretation of Waveform Capnography" }
                ].map(item => (
                  <div key={item.key} className="space-y-2">
                    <Label htmlFor={item.key} className="text-xs">{item.label}</Label>
                    <Input
                      id={item.key}
                      type="number"
                      min="0"
                      value={requiredTotals[item.key]}
                      onChange={(e) => updateRequiredTotal(item.key, e.target.value)}
                      className="w-full"
                    />
                  </div>
                ))}
              </div>
            </TabsContent>
            
            <TabsContent value="lab-simulations" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-green-900 dark:text-green-100">Lab: Required Simulations Requirements</h4>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "pediatricRespiratoryCardiac" as const, label: "Pediatric: Respiratory/Cardiac" },
                  { key: "pediatricMedical" as const, label: "Pediatric: Medical" },
                  { key: "pediatricTrauma" as const, label: "Pediatric: Trauma" },
                  { key: "adultCardiac" as const, label: "Adult: Cardiac" },
                  { key: "adultMedical" as const, label: "Adult: Medical" },
                  { key: "adultTrauma" as const, label: "Adult: Trauma" },
                  { key: "geriatricCardiac" as const, label: "Geriatric: Cardiac" },
                  { key: "geriatricMedical" as const, label: "Geriatric: Medical" },
                  { key: "geriatricTrauma" as const, label: "Geriatric: Trauma" },
                  { key: "cardiacArrestSim" as const, label: "Cardiac Arrest" },
                  { key: "distressedNeonateSim" as const, label: "Distressed Neonate" },
                  { key: "obDeliveryNormalAbnormalSim" as const, label: "OB Delivery Normal/Abnormal" }
                ].map(item => (
                  <div key={item.key} className="space-y-2">
                    <Label htmlFor={item.key}>{item.label}</Label>
                    <Input
                      id={item.key}
                      type="number"
                      min="0"
                      value={requiredTotals[item.key]}
                      onChange={(e) => updateRequiredTotal(item.key, e.target.value)}
                      className="w-full"
                    />
                  </div>
                ))}
              </div>
            </TabsContent>
            
            <TabsContent value="lab-scenarios" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-green-900 dark:text-green-100">Lab: Simulation Skill Requirements</h4>
              <div className="text-sm text-green-600 mb-4">Advanced scenario-based skills for AEMT level</div>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "defibrillationAutoSemi" as const, label: "Defibrillation: Automated or Semi-automated" },
                  { key: "performingPPVBVM" as const, label: "Performing PPV with BVM" },
                  { key: "performingChestCompressions" as const, label: "Performing Chest Compressions" },
                  { key: "performingEndotrachealSuctioning" as const, label: "Performing Endotracheal Suctioning" },
                  { key: "administeringIMInjection" as const, label: "Administering IM Injection" },
                  { key: "administeringIntranasalMedication" as const, label: "Intranasal Medication" },
                  { key: "administeringIntraosseousMedication" as const, label: "Intraosseous Medication" },
                  { key: "administeringIVBolusMedication" as const, label: "Administering IV Bolus Medication" },
                  { key: "otherMedAdministration" as const, label: "Other Med. Administration (PO/SL/TD)" },
                  { key: "establishingIVAccess" as const, label: "Establishing IV Access" },
                  { key: "establishingIOAccess" as const, label: "Establishing IO Access" },
                  { key: "insertingSupraglotticAirway" as const, label: "Inserting a Supraglottic Airway" },
                  { key: "venousBloodSamplingLabs" as const, label: "Venous Blood Sampling (Labs)" },
                  { key: "endTidalCO2MonitoringInterpretation" as const, label: "End-tidal CO2 Monitoring & Interpretation of Waveform Capnography" }
                ].map(item => (
                  <div key={item.key} className="space-y-2">
                    <Label htmlFor={item.key} className="text-xs">{item.label}</Label>
                    <Input
                      id={item.key}
                      type="number"
                      min="0"
                      value={requiredTotals[item.key]}
                      onChange={(e) => updateRequiredTotal(item.key, e.target.value)}
                      className="w-full"
                    />
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </TabsContent>
    </Tabs>
    </div>
    </div>
  );
}