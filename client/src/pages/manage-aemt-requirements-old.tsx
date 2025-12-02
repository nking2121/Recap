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
import type { AemtRequirement, InsertAemtRequirement } from "@shared/schema";

export default function ManageAemtRequirements() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Fetch requirements from the database
  const { data: dbRequirements, isLoading } = useQuery<AemtRequirement[]>({
    queryKey: ['/api/aemt-requirements'],
  });

  const [requiredTotals, setRequiredTotals] = useState({
    // Hours
    fieldAmbulance: 50,
    fieldMFR: 20,
    clinical: 20,
    capstoneFieldInternship: 10,
    
    // Patient Assessment by Age (including totals)
    pediatric: 25, // 0-18 years
    adult: 40, // 19-64 years 
    geriatric: 20, // 65+ years
    totalAssessments: 85,
    
    // Patient Assessment by Pathology
    cardiacArrest: 10,
    cardiacPatho: 15,
    distressedNeonate: 3,
    neuroPatho: 10,
    obDeliveryNormal: 5,
    otherMedicalComplaint: 15,
    psychiatric: 8,
    respiratoryPatho: 12,
    trauma: 15,
    
    // Cardiac Skills
    defibrillationAuto: 10,
    chestCompressions: 15,
    
    // Airway Skills
    ppvWithBVM: 15,
    endotrachealSuctioning: 10,
    supraglotticAirway: 8,
    waveformCapnography: 12,
    
    // IV and Medication Admin Skills
    imInjection: 10,
    intranasalMedication: 8,
    intraosseousMedication: 6,
    ivBolusMedication: 12,
    otherMedicationAdmin: 8,
    ivAccess: 15,
    ioAccess: 8,
    ivInfusionFluidSet: 10,
    
    // Lab: Isolated Skills
    supraglotticAirwayInsertion: 5,
    trachealSuctioning: 8,
    endTidalCo2Capnography: 10,
    ivFluidAdminSet: 8,
    ivAccess4: 10,
    ioAccess2: 6,
    assemblingPreloads: 5,
    drawFromAmpuleVial: 8,
    intranasalMedAdmin: 6,
    imInjectionAdmin: 8,
    sqInjection: 5,
    ivBolusMedAdmin: 10,
    
    // Lab: Required Simulations  
    pediatricRespiratory: 3,
    pediatricMedical: 3,
    pediatricTrauma: 3,
    adultCardiac: 4,
    adultMedical: 4,
    adultTrauma: 4,
    geriatricCardiac: 3,
    geriatricMedical: 3,
    geriatricTrauma: 3,
    cardiacArrestSim: 4,
    distressedNeonateSim: 2,
    obDeliveryNormalSim: 2,
    
    // Lab: Scenario Skills
    defibrillationAutoScenario: 3,
    ppvWithBVMScenario: 4,
    chestCompressionsScenario: 4,
    endotrachealSuctioningScenario: 3,
    imInjectionScenario: 3,
    intranasalMedicationScenario: 3,
    intraosseousMedicationScenario: 3,
    ivBolusMedicationScenario: 4,
    otherMedicationAdminScenario: 3,
    ivAccessScenario: 4,
    ioAccessScenario: 3,
    supraglotticAirwayScenario: 3,
    venousBloodSamplingScenario: 2,
    endTidalCo2MonitoringScenario: 3,
  });

  // Load data from database when it's available
  useEffect(() => {
    if (dbRequirements && Array.isArray(dbRequirements)) {
      const newTotals = { ...requiredTotals };
      
      dbRequirements.forEach((req: AemtRequirement) => {
        const key = getKeyFromCategorySubcategory(req.category, req.subcategory);
        if (key && key in newTotals) {
          newTotals[key as keyof typeof newTotals] = req.requiredTotal;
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
      },
      age: {
        'pediatric': 'pediatric',
        'adult': 'adult', 
        'geriatric': 'geriatric',
        'total assessments': 'totalAssessments',
      },
      pathology: {
        'cardiac arrest': 'cardiacArrest',
        'cardiac patho/complaint': 'cardiacPatho',
        'distressed neonate': 'distressedNeonate',
        'neuro patho/complaint': 'neuroPatho',
        'ob delivery normal/abnormal': 'obDeliveryNormal',
        'other medical complaint': 'otherMedicalComplaint',
        'psychiatric/behavior': 'psychiatric',
        'respiratory patho/complaint': 'respiratoryPatho',
        'trauma': 'trauma',
      },
      cardiac: {
        'defibrillation auto or semi-auto': 'defibrillationAuto',
        'performing chest compressions': 'chestCompressions',
      },
      airway: {
        'performing ppv with bvm': 'ppvWithBVM',
        'performing endotracheal suctioning': 'endotrachealSuctioning',
        'inserting supraglottic airway': 'supraglotticAirway',
        'waveform capnography': 'waveformCapnography',
      },
      medication: {
        'administering im injection': 'imInjection',
        'administering intranasal medication': 'intranasalMedication',
        'administering intraosseous medication': 'intraosseousMedication',
        'administering iv bolus medication': 'ivBolusMedication',
        'other med administration': 'otherMedicationAdmin',
        'establishing iv access': 'ivAccess',
        'establishing io access': 'ioAccess',
        'setting up iv fluid administration set': 'ivInfusionFluidSet',
      },
      labIsolatedSkills: {
        'supraglottic airway insertion removal': 'supraglotticAirwayInsertion',
        'tracheal suctioning': 'trachealSuctioning',
        'end tidal co2 waveform capnography': 'endTidalCo2Capnography',
        'setting up iv fluid administration set drip rate': 'ivFluidAdminSet',
        'establishing iv access': 'ivAccess4',
        'establishing io access': 'ioAccess2',
        'assembling preloads': 'assemblingPreloads',
        'draw from ampule or vial': 'drawFromAmpuleVial',
        'administering intranasal medication': 'intranasalMedAdmin',
        'administering im injection': 'imInjectionAdmin',
        'administering sq injection': 'sqInjection',
        'iv bolus medication administration': 'ivBolusMedAdmin',
      },
      labSimulations: {
        'pediatric respiratory cardiac': 'pediatricRespiratory',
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
        'ob delivery normal abnormal': 'obDeliveryNormalSim',
      },
      labScenarioSkills: {
        'defibrillation automated or semi-automated': 'defibrillationAutoScenario',
        'performing ppv with bvm': 'ppvWithBVMScenario',
        'performing chest compressions': 'chestCompressionsScenario',
        'performing endotracheal suctioning': 'endotrachealSuctioningScenario',
        'administering im injection': 'imInjectionScenario',
        'intranasal medication': 'intranasalMedicationScenario',
        'intraosseous medication': 'intraosseousMedicationScenario',
        'administering iv bolus medication': 'ivBolusMedicationScenario',
        'other med administration': 'otherMedicationAdminScenario',
        'establishing iv access': 'ivAccessScenario',
        'establishing io access': 'ioAccessScenario',
        'inserting a supraglottic airway': 'supraglotticAirwayScenario',
        'venous blood sampling labs': 'venousBloodSamplingScenario',
        'end tidal co2 monitoring interpretation': 'endTidalCo2MonitoringScenario',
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
      // Reset to default values
      fieldAmbulance: 50,
      fieldMFR: 20,
      clinical: 20,
      capstoneFieldInternship: 10,
      pediatric: 25,
      adult: 40,
      geriatric: 20,
      totalAssessments: 85,
      cardiacArrest: 10,
      cardiacPatho: 15,
      distressedNeonate: 3,
      neuroPatho: 10,
      obDeliveryNormal: 5,
      otherMedicalComplaint: 15,
      psychiatric: 8,
      respiratoryPatho: 12,
      trauma: 15,
      defibrillationAuto: 10,
      chestCompressions: 15,
      ppvWithBVM: 15,
      endotrachealSuctioning: 10,
      supraglotticAirway: 8,
      waveformCapnography: 12,
      imInjection: 10,
      intranasalMedication: 8,
      intraosseousMedication: 6,
      ivBolusMedication: 12,
      otherMedicationAdmin: 8,
      ivAccess: 15,
      ioAccess: 8,
      ivInfusionFluidSet: 10,
      supraglotticAirwayInsertion: 5,
      trachealSuctioning: 8,
      endTidalCo2Capnography: 10,
      ivFluidAdminSet: 8,
      ivAccess4: 10,
      ioAccess2: 6,
      assemblingPreloads: 5,
      drawFromAmpuleVial: 8,
      intranasalMedAdmin: 6,
      imInjectionAdmin: 8,
      sqInjection: 5,
      ivBolusMedAdmin: 10,
      pediatricRespiratory: 3,
      pediatricMedical: 3,
      pediatricTrauma: 3,
      adultCardiac: 4,
      adultMedical: 4,
      adultTrauma: 4,
      geriatricCardiac: 3,
      geriatricMedical: 3,
      geriatricTrauma: 3,
      cardiacArrestSim: 4,
      distressedNeonateSim: 2,
      obDeliveryNormalSim: 2,
      defibrillationAutoScenario: 3,
      ppvWithBVMScenario: 4,
      chestCompressionsScenario: 4,
      endotrachealSuctioningScenario: 3,
      imInjectionScenario: 3,
      intranasalMedicationScenario: 3,
      intraosseousMedicationScenario: 3,
      ivBolusMedicationScenario: 4,
      otherMedicationAdminScenario: 3,
      ivAccessScenario: 4,
      ioAccessScenario: 3,
      supraglotticAirwayScenario: 3,
      venousBloodSamplingScenario: 2,
      endTidalCo2MonitoringScenario: 3,
    });
    
    toast({
      title: "Reset Complete",
      description: "All AEMT requirements have been reset to default values.",
    });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const requirements: InsertAemtRequirement[] = [];

      // Hours
      requirements.push(
        { category: 'hours', subcategory: 'field ambulance', requiredTotal: requiredTotals.fieldAmbulance },
        { category: 'hours', subcategory: 'field mfr', requiredTotal: requiredTotals.fieldMFR },
        { category: 'hours', subcategory: 'clinical', requiredTotal: requiredTotals.clinical },
        { category: 'hours', subcategory: 'capstone field internship', requiredTotal: requiredTotals.capstoneFieldInternship }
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
        { category: 'pathology', subcategory: 'cardiac patho/complaint', requiredTotal: requiredTotals.cardiacPatho },
        { category: 'pathology', subcategory: 'distressed neonate', requiredTotal: requiredTotals.distressedNeonate },
        { category: 'pathology', subcategory: 'neuro patho/complaint', requiredTotal: requiredTotals.neuroPatho },
        { category: 'pathology', subcategory: 'ob delivery normal/abnormal', requiredTotal: requiredTotals.obDeliveryNormal },
        { category: 'pathology', subcategory: 'other medical complaint', requiredTotal: requiredTotals.otherMedicalComplaint },
        { category: 'pathology', subcategory: 'psychiatric/behavior', requiredTotal: requiredTotals.psychiatric },
        { category: 'pathology', subcategory: 'respiratory patho/complaint', requiredTotal: requiredTotals.respiratoryPatho },
        { category: 'pathology', subcategory: 'trauma', requiredTotal: requiredTotals.trauma }
      );

      // Cardiac Skills
      requirements.push(
        { category: 'cardiac', subcategory: 'defibrillation auto or semi-auto', requiredTotal: requiredTotals.defibrillationAuto },
        { category: 'cardiac', subcategory: 'performing chest compressions', requiredTotal: requiredTotals.chestCompressions }
      );

      // Airway Skills
      requirements.push(
        { category: 'airway', subcategory: 'performing ppv with bvm', requiredTotal: requiredTotals.ppvWithBVM },
        { category: 'airway', subcategory: 'performing endotracheal suctioning', requiredTotal: requiredTotals.endotrachealSuctioning },
        { category: 'airway', subcategory: 'inserting supraglottic airway', requiredTotal: requiredTotals.supraglotticAirway },
        { category: 'airway', subcategory: 'waveform capnography', requiredTotal: requiredTotals.waveformCapnography }
      );

      // IV and Medication Admin Skills
      requirements.push(
        { category: 'medication', subcategory: 'administering im injection', requiredTotal: requiredTotals.imInjection },
        { category: 'medication', subcategory: 'administering intranasal medication', requiredTotal: requiredTotals.intranasalMedication },
        { category: 'medication', subcategory: 'administering intraosseous medication', requiredTotal: requiredTotals.intraosseousMedication },
        { category: 'medication', subcategory: 'administering iv bolus medication', requiredTotal: requiredTotals.ivBolusMedication },
        { category: 'medication', subcategory: 'other med administration', requiredTotal: requiredTotals.otherMedicationAdmin },
        { category: 'medication', subcategory: 'establishing iv access', requiredTotal: requiredTotals.ivAccess },
        { category: 'medication', subcategory: 'establishing io access', requiredTotal: requiredTotals.ioAccess },
        { category: 'medication', subcategory: 'setting up iv fluid administration set', requiredTotal: requiredTotals.ivInfusionFluidSet }
      );

      // Lab: Isolated Skills
      requirements.push(
        { category: 'labIsolatedSkills', subcategory: 'supraglottic airway insertion removal', requiredTotal: requiredTotals.supraglotticAirwayInsertion },
        { category: 'labIsolatedSkills', subcategory: 'tracheal suctioning', requiredTotal: requiredTotals.trachealSuctioning },
        { category: 'labIsolatedSkills', subcategory: 'end tidal co2 waveform capnography', requiredTotal: requiredTotals.endTidalCo2Capnography },
        { category: 'labIsolatedSkills', subcategory: 'setting up iv fluid administration set drip rate', requiredTotal: requiredTotals.ivFluidAdminSet },
        { category: 'labIsolatedSkills', subcategory: 'establishing iv access', requiredTotal: requiredTotals.ivAccess4 },
        { category: 'labIsolatedSkills', subcategory: 'establishing io access', requiredTotal: requiredTotals.ioAccess2 },
        { category: 'labIsolatedSkills', subcategory: 'assembling preloads', requiredTotal: requiredTotals.assemblingPreloads },
        { category: 'labIsolatedSkills', subcategory: 'draw from ampule or vial', requiredTotal: requiredTotals.drawFromAmpuleVial },
        { category: 'labIsolatedSkills', subcategory: 'administering intranasal medication', requiredTotal: requiredTotals.intranasalMedAdmin },
        { category: 'labIsolatedSkills', subcategory: 'administering im injection', requiredTotal: requiredTotals.imInjectionAdmin },
        { category: 'labIsolatedSkills', subcategory: 'administering sq injection', requiredTotal: requiredTotals.sqInjection },
        { category: 'labIsolatedSkills', subcategory: 'iv bolus medication administration', requiredTotal: requiredTotals.ivBolusMedAdmin }
      );

      // Lab: Required Simulations
      requirements.push(
        { category: 'labSimulations', subcategory: 'pediatric respiratory cardiac', requiredTotal: requiredTotals.pediatricRespiratory },
        { category: 'labSimulations', subcategory: 'pediatric medical', requiredTotal: requiredTotals.pediatricMedical },
        { category: 'labSimulations', subcategory: 'pediatric trauma', requiredTotal: requiredTotals.pediatricTrauma },
        { category: 'labSimulations', subcategory: 'adult cardiac', requiredTotal: requiredTotals.adultCardiac },
        { category: 'labSimulations', subcategory: 'adult medical', requiredTotal: requiredTotals.adultMedical },
        { category: 'labSimulations', subcategory: 'adult trauma', requiredTotal: requiredTotals.adultTrauma },
        { category: 'labSimulations', subcategory: 'geriatric cardiac', requiredTotal: requiredTotals.geriatricCardiac },
        { category: 'labSimulations', subcategory: 'geriatric medical', requiredTotal: requiredTotals.geriatricMedical },
        { category: 'labSimulations', subcategory: 'geriatric trauma', requiredTotal: requiredTotals.geriatricTrauma },
        { category: 'labSimulations', subcategory: 'cardiac arrest', requiredTotal: requiredTotals.cardiacArrestSim },
        { category: 'labSimulations', subcategory: 'distressed neonate', requiredTotal: requiredTotals.distressedNeonateSim },
        { category: 'labSimulations', subcategory: 'ob delivery normal abnormal', requiredTotal: requiredTotals.obDeliveryNormalSim }
      );

      // Lab: Scenario Skills
      requirements.push(
        { category: 'labScenarioSkills', subcategory: 'defibrillation automated or semi-automated', requiredTotal: requiredTotals.defibrillationAutoScenario },
        { category: 'labScenarioSkills', subcategory: 'performing ppv with bvm', requiredTotal: requiredTotals.ppvWithBVMScenario },
        { category: 'labScenarioSkills', subcategory: 'performing chest compressions', requiredTotal: requiredTotals.chestCompressionsScenario },
        { category: 'labScenarioSkills', subcategory: 'performing endotracheal suctioning', requiredTotal: requiredTotals.endotrachealSuctioningScenario },
        { category: 'labScenarioSkills', subcategory: 'administering im injection', requiredTotal: requiredTotals.imInjectionScenario },
        { category: 'labScenarioSkills', subcategory: 'intranasal medication', requiredTotal: requiredTotals.intranasalMedicationScenario },
        { category: 'labScenarioSkills', subcategory: 'intraosseous medication', requiredTotal: requiredTotals.intraosseousMedicationScenario },
        { category: 'labScenarioSkills', subcategory: 'administering iv bolus medication', requiredTotal: requiredTotals.ivBolusMedicationScenario },
        { category: 'labScenarioSkills', subcategory: 'other med administration', requiredTotal: requiredTotals.otherMedicationAdminScenario },
        { category: 'labScenarioSkills', subcategory: 'establishing iv access', requiredTotal: requiredTotals.ivAccessScenario },
        { category: 'labScenarioSkills', subcategory: 'establishing io access', requiredTotal: requiredTotals.ioAccessScenario },
        { category: 'labScenarioSkills', subcategory: 'inserting a supraglottic airway', requiredTotal: requiredTotals.supraglotticAirwayScenario },
        { category: 'labScenarioSkills', subcategory: 'venous blood sampling labs', requiredTotal: requiredTotals.venousBloodSamplingScenario },
        { category: 'labScenarioSkills', subcategory: 'end tidal co2 monitoring interpretation', requiredTotal: requiredTotals.endTidalCo2MonitoringScenario }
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

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            AEMT Clinical and Lab Requirements Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="hours" className="w-full">
            <TabsList className="grid w-full grid-cols-7">
              <TabsTrigger value="hours">Hours</TabsTrigger>
              <TabsTrigger value="age">By Age</TabsTrigger>
              <TabsTrigger value="pathology">By Pathology</TabsTrigger>
              <TabsTrigger value="cardiac">Cardiac Skills</TabsTrigger>
              <TabsTrigger value="airway">Airway Skills</TabsTrigger>
              <TabsTrigger value="medication">IV & Meds</TabsTrigger>
              <TabsTrigger value="labSkills">Lab Skills</TabsTrigger>
            </TabsList>
            
            <TabsContent value="hours" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-gray-900">Clinical Hours Requirements</h4>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "fieldAmbulance" as const, label: "Field: Ambulance" },
                  { key: "fieldMFR" as const, label: "Field: MFR" },
                  { key: "clinical" as const, label: "Clinical" },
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
                  { key: "cardiacPatho" as const, label: "Cardiac Patho/Complaint" },
                  { key: "distressedNeonate" as const, label: "Distressed Neonate" },
                  { key: "neuroPatho" as const, label: "Medical Neuro Patho/Complaint" },
                  { key: "obDeliveryNormal" as const, label: "OB Delivery Normal/Abnormal" },
                  { key: "otherMedicalComplaint" as const, label: "Other Medical Complaint" },
                  { key: "psychiatric" as const, label: "Psychiatric/Behavior" },
                  { key: "respiratoryPatho" as const, label: "Respiratory Patho/Complaint" },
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
            
            <TabsContent value="cardiac" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-gray-900">Cardiac Skills Requirements</h4>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "defibrillationAuto" as const, label: "Defibrillation: Auto or Semi-Auto" },
                  { key: "chestCompressions" as const, label: "Performing Chest Compressions" }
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
            
            <TabsContent value="airway" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-gray-900">Airway Skills Requirements</h4>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "ppvWithBVM" as const, label: "Performing PPV with BVM" },
                  { key: "endotrachealSuctioning" as const, label: "Performing Endotracheal Suctioning" },
                  { key: "supraglotticAirway" as const, label: "Inserting Supraglottic Airway" },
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
              <h4 className="text-lg font-medium text-gray-900">IV and Medication Administration Skills Requirements</h4>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "imInjection" as const, label: "Administering IM Injection" },
                  { key: "intranasalMedication" as const, label: "Administering Intranasal Medication" },
                  { key: "intraosseousMedication" as const, label: "Administering Intraosseous Medication" },
                  { key: "ivBolusMedication" as const, label: "Administering IV Bolus Medication" },
                  { key: "otherMedicationAdmin" as const, label: "Other Med. Administration (PO/SL/TD)" },
                  { key: "ivAccess" as const, label: "Establishing IV Access" },
                  { key: "ioAccess" as const, label: "Establishing IO Access" },
                  { key: "ivInfusionFluidSet" as const, label: "Setting up IV Fluid Administration Set" }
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
            
            <TabsContent value="labSkills" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-gray-900">Lab: Isolated Skills Requirements</h4>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "supraglotticAirwayInsertion" as const, label: "Supraglottic Airway Insertion & Removal" },
                  { key: "trachealSuctioning" as const, label: "Tracheal Suctioning" },
                  { key: "endTidalCo2Capnography" as const, label: "End-Tidal CO2 Waveform Capnography" },
                  { key: "ivFluidAdminSet" as const, label: "Setting up IV Fluid Administration Set and Drip Rate" },
                  { key: "ivAccess4" as const, label: "Establishing Intravenous Access" },
                  { key: "ioAccess2" as const, label: "Establishing Intraosseous Access" },
                  { key: "assemblingPreloads" as const, label: "Assembling Preloads" },
                  { key: "drawFromAmpuleVial" as const, label: "Draw from Ampule or Vial" },
                  { key: "intranasalMedAdmin" as const, label: "Administering Intranasal Medication" },
                  { key: "imInjectionAdmin" as const, label: "Administering IM Injection" },
                  { key: "sqInjection" as const, label: "Administering SQ Injection" },
                  { key: "ivBolusMedAdmin" as const, label: "IV Bolus Medication Administration" }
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
            
            <TabsContent value="labSims" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-gray-900">Lab: Required Simulations Requirements</h4>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "pediatricRespiratory" as const, label: "Pediatric: Respiratory/Cardiac" },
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
                  { key: "obDeliveryNormalSim" as const, label: "OB Delivery Normal/Abnormal" }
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
            
            <TabsContent value="labScenarios" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-gray-900">Lab: Scenario Skills Requirements</h4>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "defibrillationAutoScenario" as const, label: "Defibrillation: Automated or Semi-automated" },
                  { key: "ppvWithBVMScenario" as const, label: "Performing PPV with BVM" },
                  { key: "chestCompressionsScenario" as const, label: "Performing Chest Compressions" },
                  { key: "endotrachealSuctioningScenario" as const, label: "Performing Endotracheal Suctioning" },
                  { key: "imInjectionScenario" as const, label: "Administering IM Injection" },
                  { key: "intranasalMedicationScenario" as const, label: "Intranasal Medication" },
                  { key: "intraosseousMedicationScenario" as const, label: "Intraosseous Medication" },
                  { key: "ivBolusMedicationScenario" as const, label: "Administering IV Bolus Medication" },
                  { key: "otherMedicationAdminScenario" as const, label: "Other Med. Administration (PO/SL/TD)" },
                  { key: "ivAccessScenario" as const, label: "Establishing IV Access" },
                  { key: "ioAccessScenario" as const, label: "Establishing IO Access" },
                  { key: "supraglotticAirwayScenario" as const, label: "Inserting a Supraglottic Airway" },
                  { key: "venousBloodSamplingScenario" as const, label: "Venous Blood Sampling (Labs)" },
                  { key: "endTidalCo2MonitoringScenario" as const, label: "End-tidal CO2 Monitoring & Interpretation" }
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
        </CardContent>
      </Card>
    </div>
  );
}