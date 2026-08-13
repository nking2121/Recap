import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { ArrowLeft, Save, RotateCcw } from "lucide-react";
import { Link } from "wouter";

function ReqInput({ fieldKey, label, isNSS, value, onUpdate }: {
  fieldKey: string; label: string; isNSS: boolean; value: number; onUpdate: (key: string, val: string) => void;
}) {
  const [localValue, setLocalValue] = useState(String(value ?? 0));
  useEffect(() => { setLocalValue(String(value ?? 0)); }, [value]);
  return (
    <div className="space-y-2">
      <Label htmlFor={fieldKey} className={isNSS ? 'text-gray-400' : ''}>
        {label}
        {isNSS && <span className="ml-2 text-xs font-normal bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">NSS</span>}
      </Label>
      <Input
        id={fieldKey}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value.replace(/[^0-9]/g, ''))}
        onBlur={() => {
          const num = parseInt(localValue) || 0;
          setLocalValue(String(num));
          onUpdate(fieldKey, String(num));
        }}
        onFocus={(e) => e.target.select()}
        className={`w-full ${isNSS ? 'bg-gray-50 text-gray-400 cursor-not-allowed' : ''}`}
        disabled={isNSS}
      />
    </div>
  );
}

export default function ManageEmtRequirements() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const urlParams = new URLSearchParams(window.location.search);
  const cohortId = urlParams.get('cohortId');
  const cohortName = urlParams.get('cohortName') ?? '';
  const isOverrideMode = !!cohortId;

  // Fetch requirements from the database
  const { data: dbRequirements, isLoading } = useQuery({
    queryKey: ['/api/emt-requirements'],
  });

  // Field/Clinical requirements state
  const [fieldClinicalTotals, setFieldClinicalTotals] = useState({
    // Hours
    fieldAmbulance: 120,
    fieldMFR: 1,
    clinical: 1,
    totalHours: 122,
    
    // Patient Assessment by Age
    pediatric: 20,
    adult: 40,
    geriatric: 20,
    totalAssessments: 80,
    
    // Patient Assessment by Pathology
    vitalSigns: 50,
    transports: 30,
    gemsisPCRs: 80,
  });

  // Lab requirements state
  const [labTotals, setLabTotals] = useState({
    // Lab: Isolated Skills
    liftingAndTransferringPatientToStretcher: 10,
    insertingAnOPA: 5,
    insertingANPA: 5,
    performingOralSuctioning: 5,
    performingFBAOAdult: 3,
    ventilatingAdultPatientWithBVM: 10,
    applicationOfAutomaticTransportVentilator: 3,
    applicationOfCPAP: 3,
    administeringOxygenByNasalCannula: 5,
    administeringOxygenByNonRebreather: 5,
    cardiacMonitoring12LeadECGAcquisitionAndTransmission: 10,
    performingComprehensivePhysicalAssessmentVitalsSPO2Glucose: 20,
    medicationAdministrationAerosolNebulizedInhaledIMINSLOral: 15,
    performingCPRAdult: 5,
    mechanicalCPRDevice: 3,
    defibrillationAutomatedOrSemiAutomated: 10,
    mechanicalPatientRestraint: 2,
    performingComplicatedUncomplicatedDelivery: 3,
    ventilatingPediatricPatientWithBVM: 5,
    ventilatingNeonatePatientWithBVM: 3,
    performingCPRPediatric: 3,
    performingCPRNeonate: 2,
    performingFBAOInfant: 2,
    pediatricRestraintDeviceForStretcher: 2,
    applyingCervicalCollarAndLSB: 15,
    performingSpinalMotionRestriction: 10,
    hemorrhageControlAndShockManagement: 10,
    dressingAndBandagingSoftTissueInjury: 5,
    packingBleedingWound: 3,
    applyingOcclusiveDressingToOpenWoundToThorax: 3,
    stabilizingImpaledObject: 3,
    eyeIrrigation: 2,
    splintingSuspectedLongBoneInjury: 10,
    splintingSuspectedJointInjury: 5,
    applicationOfTractionSplint: 3,
    
    // Lab: Required Simulations
    cardiacArrestAdult: 3,
    respiratoryFailureAdult: 3,
    shockAdult: 3,
    cardiacArrestPediatric: 2,
    respiratoryFailurePediatric: 2,
    shockPediatric: 2,
    majorTraumaAdult: 3,
    majorTraumaPediatric: 2,
    strokeCVAAdult: 2,
    overdosePoisoningAdult: 2,
    behavioralEmergencyAdult: 2,
    obstetricEmergency: 2,
    neonatalResuscitation: 2,
    multiPatientIncident: 1,
    hazmatResponse: 1,
    
    // Lab: Optional Skills
    donningDoffingPPE: 3,
    longSpineBoardDiamondCarry: 2,
    directGroundLift: 3,
    scoopStretcher: 2,
    stairChair: 3,
    stretcherOperationsManualAutomatic: 3,
    liftingTransferringPatientStretcherOpt: 5,
    powerlift: 2,
    movingPatientDrawsheetMethod: 2,
    transferPatientHospitalStretcher: 3,
    positioningPatientProneSupine: 2,
    basicAirwayManeuvers: 5,
    insertingOPAOpt: 3,
    insertingNPAOpt: 3,
    performingOralSuctioningOpt: 3,
    performingNasalSuctioning: 2,
    performingFBAOAdultOpt: 2,
    mouthToMaskVentilation: 3,
    maskToStomaVentilation: 2,
    ventilatingAdultBVMOpt: 5,
    ventilatingAdultBVMTwoRescuer: 3,
    fropvdVentilation: 2,
    applicationAutomaticTransportVentilatorOpt: 2,
    applicationCPAPOpt: 2,
    administrationHumidifiedOxygen: 2,
    administeringOxygenNasalCannulaOpt: 3,
    administeringOxygenNonRebreatherOpt: 3,
    administeringOxygenPartialRebreather: 2,
    administeringOxygenVenturiMask: 2,
    assessmentBreathingBreathSounds: 5,
    assessmentPulses: 5,
    assessmentSkinSigns: 5,
    assessmentCapillaryRefill: 5,
    applicationCardiacMonitor: 3,
    cardiacMonitoring12LeadOpt: 5,
    assessmentPulseOximetry: 5,
    assessmentPupillaryStatus: 5,
    assessingBloodPressureAuscultation: 5,
    assessingBloodPressurePalpation: 3,
    assessmentBloodGlucoseLevels: 5,
    rapidPrimaryAssessment: 10,
    adultGeriatricMedicalPatientAssessment: 10,
    adultGeriatricTraumaPatientAssessment: 10,
    performingComprehensivePhysicalAssessmentOpt: 10,
    radioTransmission: 5,
    administeringSublingualMucosalMedication: 3,
    administeringMedicationMeteredDoseInhaler: 3,
    administeringMedicationMeteredDoseInhalerSpacer: 3,
    administeringNebulizedMedications: 3,
    administeringApprovedOTCMedications: 2,
    administeringOralGlucose: 3,
    administeringEpiPen: 3,
    administeringPrefilledIntranasalMedication: 2,
    administeringNaloxone: 3,
    managementDifficultyBreathing: 5,
    managingAllergicReaction: 3,
    managingChestPain: 3,
    performingCPRAdultOpt: 3,
    mechanicalCPRDeviceOpt: 2,
    defibrillationAutomatedOpt: 5,
    managementDiabeticEmergency: 3,
    mechanicalPatientRestraintOpt: 2,
    performingComplicatedDeliveryOpt: 2,
    ventilatingPediatricBVMOpt: 3,
    ventilatingNeonateBVMOpt: 2,
    performingCPRPediatricOpt: 2,
    performingCPRNeonateOpt: 2,
    performingFBAOInfantOpt: 2,
    pediatricTraumaAssessment: 5,
    pediatricMedicalAssessment: 5,
    pediatricPatientInsertingOPA: 2,
    pediatricPatientInsertingNPA: 2,
    pediatricRespiratoryCompromise: 3,
    pediatricVentilatoryManagement: 3,
    pediatricRestrainingSystemStretcher: 2,
    applyingCervicalCollarLSBOpt: 5,
    performingSpinalMotionRestrictionOpt: 5,
    immobilizationSeatedPatientKED: 3,
    immobilizingStandingPatientThreeRescuer: 2,
    rapidExtrication: 3,
    selectiveSpinalImmobilizationOpt: 3,
    hemorrhageControlShockManagementOpt: 5,
    dressingBandagingSoftTissueInjuryOpt: 3,
    packingBleedingWoundOpt: 2,
    managingBurnsOpt: 3,
    electricalBurnsLightningInjuriesOpt: 2,
    applyingDressingAbdominalEviscerationOpt: 2,
    applyingOcclusiveDressingThoraxOpt: 2,
    stabilizingImpaledObjectOpt: 2,
    impaledObjectEyeOpt: 2,
    eyeIrrigationOpt: 2,
    splintingLongBoneInjuryOpt: 5,
    splintingJointInjuryOpt: 3,
    immobilizedKneeInjuryStraightPositionOpt: 2,
    rigidSplintHipInjuryOpt: 2,
    applicationTractionSplintOpt: 2,
    partialFaceHelmetRemovalOpt: 2,
    fullFaceHelmetRemovalOpt: 2,
  });

  // GA OEMS 2023 EMT — fields marked "NSS" on the state form
  const nssKeys = new Set([
    'fieldMFR', 'clinical',
    'overdosePoisoningAdult', 'behavioralEmergencyAdult', 'obstetricEmergency',
    'neonatalResuscitation', 'multiPatientIncident', 'hazmatResponse',
  ]);

  const fieldReq = (fieldKey: string, label: string) => (
    <ReqInput key={fieldKey} fieldKey={fieldKey} label={label}
      isNSS={!isOverrideMode && nssKeys.has(fieldKey)}
      value={(fieldClinicalTotals as any)[fieldKey] ?? 0}
      onUpdate={updateFieldClinicalTotal} />
  );
  const labReq = (fieldKey: string, label: string) => (
    <ReqInput key={fieldKey} fieldKey={fieldKey} label={label}
      isNSS={!isOverrideMode && nssKeys.has(fieldKey)}
      value={(labTotals as any)[fieldKey] ?? 0}
      onUpdate={updateLabTotal} />
  );

  // Load data from database when available
  useEffect(() => {
    if (dbRequirements && Array.isArray(dbRequirements)) {
      const newFieldClinical = { ...fieldClinicalTotals };
      const newLab = { ...labTotals };
      
      dbRequirements.forEach((req: any) => {
        const key = getKeyFromCategorySubcategory(req.category, req.subcategory);
        if (key) {
          if (key in newFieldClinical) {
            (newFieldClinical as any)[key] = req.requiredTotal;
          } else if (key in newLab) {
            (newLab as any)[key] = req.requiredTotal;
          }
        }
      });
      
      setFieldClinicalTotals(newFieldClinical);
      setLabTotals(newLab);
    }
  }, [dbRequirements]);

  const getKeyFromCategorySubcategory = (category: string, subcategory: string): string | null => {
    const keyMappings: Record<string, Record<string, string>> = {
      hours: {
        'field ambulance': 'fieldAmbulance',
        'field mfr': 'fieldMFR',
        'clinical': 'clinical',
        'total hours': 'totalHours',
      },
      age: {
        'pediatric': 'pediatric',
        'adult': 'adult',
        'geriatric': 'geriatric',
        'total assessments': 'totalAssessments',
      },
      pathology: {
        'vital signs': 'vitalSigns',
        'transports': 'transports',
        'gemsis elite pcrs': 'gemsisPCRs',
      },
      // Lab skills and simulations would be mapped here
    };

    return keyMappings[category]?.[subcategory] || null;
  };

  const updateFieldClinicalTotal = (key: string, value: string) => {
    const numValue = parseInt(value) || 0;
    setFieldClinicalTotals(prev => ({
      ...prev,
      [key]: numValue
    }));
  };

  const updateLabTotal = (key: string, value: string) => {
    const numValue = parseInt(value) || 0;
    setLabTotals(prev => ({
      ...prev,
      [key]: numValue
    }));
  };

  const resetToDefaults = () => {
    setFieldClinicalTotals({
      fieldAmbulance: 120,
      fieldMFR: 1,
      clinical: 1,
      totalHours: 122,
      pediatric: 20,
      adult: 40,
      geriatric: 20,
      totalAssessments: 80,
      vitalSigns: 50,
      transports: 30,
      gemsisPCRs: 80,
    });

    setLabTotals({
      liftingAndTransferringPatientToStretcher: 10,
      insertingAnOPA: 5,
      insertingANPA: 5,
      performingOralSuctioning: 5,
      performingFBAOAdult: 3,
      ventilatingAdultPatientWithBVM: 10,
      applicationOfAutomaticTransportVentilator: 3,
      applicationOfCPAP: 3,
      administeringOxygenByNasalCannula: 5,
      administeringOxygenByNonRebreather: 5,
      cardiacMonitoring12LeadECGAcquisitionAndTransmission: 10,
      performingComprehensivePhysicalAssessmentVitalsSPO2Glucose: 20,
      medicationAdministrationAerosolNebulizedInhaledIMINSLOral: 15,
      performingCPRAdult: 5,
      mechanicalCPRDevice: 3,
      defibrillationAutomatedOrSemiAutomated: 10,
      mechanicalPatientRestraint: 2,
      performingComplicatedUncomplicatedDelivery: 3,
      ventilatingPediatricPatientWithBVM: 5,
      ventilatingNeonatePatientWithBVM: 3,
      performingCPRPediatric: 3,
      performingCPRNeonate: 2,
      performingFBAOInfant: 2,
      pediatricRestraintDeviceForStretcher: 2,
      applyingCervicalCollarAndLSB: 15,
      performingSpinalMotionRestriction: 10,
      hemorrhageControlAndShockManagement: 10,
      dressingAndBandagingSoftTissueInjury: 5,
      packingBleedingWound: 3,
      applyingOcclusiveDressingToOpenWoundToThorax: 3,
      stabilizingImpaledObject: 3,
      eyeIrrigation: 2,
      splintingSuspectedLongBoneInjury: 10,
      splintingSuspectedJointInjury: 5,
      applicationOfTractionSplint: 3,
      cardiacArrestAdult: 3,
      respiratoryFailureAdult: 3,
      shockAdult: 3,
      cardiacArrestPediatric: 2,
      respiratoryFailurePediatric: 2,
      shockPediatric: 2,
      majorTraumaAdult: 3,
      majorTraumaPediatric: 2,
      strokeCVAAdult: 2,
      overdosePoisoningAdult: 2,
      behavioralEmergencyAdult: 2,
      obstetricEmergency: 2,
      neonatalResuscitation: 2,
      multiPatientIncident: 1,
      hazmatResponse: 1,
      donningDoffingPPE: 3,
      longSpineBoardDiamondCarry: 2,
      directGroundLift: 3,
      scoopStretcher: 2,
      stairChair: 3,
      stretcherOperationsManualAutomatic: 3,
      liftingTransferringPatientStretcherOpt: 5,
      powerlift: 2,
      movingPatientDrawsheetMethod: 2,
      transferPatientHospitalStretcher: 3,
      positioningPatientProneSupine: 2,
      basicAirwayManeuvers: 5,
      insertingOPAOpt: 3,
      insertingNPAOpt: 3,
      performingOralSuctioningOpt: 3,
      performingNasalSuctioning: 2,
      performingFBAOAdultOpt: 2,
      mouthToMaskVentilation: 3,
      maskToStomaVentilation: 2,
      ventilatingAdultBVMOpt: 5,
      ventilatingAdultBVMTwoRescuer: 3,
      fropvdVentilation: 2,
      applicationAutomaticTransportVentilatorOpt: 2,
      applicationCPAPOpt: 2,
      administrationHumidifiedOxygen: 2,
      administeringOxygenNasalCannulaOpt: 3,
      administeringOxygenNonRebreatherOpt: 3,
      administeringOxygenPartialRebreather: 2,
      administeringOxygenVenturiMask: 2,
      assessmentBreathingBreathSounds: 5,
      assessmentPulses: 5,
      assessmentSkinSigns: 5,
      assessmentCapillaryRefill: 5,
      applicationCardiacMonitor: 3,
      cardiacMonitoring12LeadOpt: 5,
      assessmentPulseOximetry: 5,
      assessmentPupillaryStatus: 5,
      assessingBloodPressureAuscultation: 5,
      assessingBloodPressurePalpation: 3,
      assessmentBloodGlucoseLevels: 5,
      rapidPrimaryAssessment: 10,
      adultGeriatricMedicalPatientAssessment: 10,
      adultGeriatricTraumaPatientAssessment: 10,
      performingComprehensivePhysicalAssessmentOpt: 10,
      radioTransmission: 5,
      administeringSublingualMucosalMedication: 3,
      administeringMedicationMeteredDoseInhaler: 3,
      administeringMedicationMeteredDoseInhalerSpacer: 3,
      administeringNebulizedMedications: 3,
      administeringApprovedOTCMedications: 2,
      administeringOralGlucose: 3,
      administeringEpiPen: 3,
      administeringPrefilledIntranasalMedication: 2,
      administeringNaloxone: 3,
      managementDifficultyBreathing: 5,
      managingAllergicReaction: 3,
      managingChestPain: 3,
      performingCPRAdultOpt: 3,
      mechanicalCPRDeviceOpt: 2,
      defibrillationAutomatedOpt: 5,
      managementDiabeticEmergency: 3,
      mechanicalPatientRestraintOpt: 2,
      performingComplicatedDeliveryOpt: 2,
      ventilatingPediatricBVMOpt: 3,
      ventilatingNeonateBVMOpt: 2,
      performingCPRPediatricOpt: 2,
      performingCPRNeonateOpt: 2,
      performingFBAOInfantOpt: 2,
      pediatricTraumaAssessment: 5,
      pediatricMedicalAssessment: 5,
      pediatricPatientInsertingOPA: 2,
      pediatricPatientInsertingNPA: 2,
      pediatricRespiratoryCompromise: 3,
      pediatricVentilatoryManagement: 3,
      pediatricRestrainingSystemStretcher: 2,
      applyingCervicalCollarLSBOpt: 5,
      performingSpinalMotionRestrictionOpt: 5,
      immobilizationSeatedPatientKED: 3,
      immobilizingStandingPatientThreeRescuer: 2,
      rapidExtrication: 3,
      selectiveSpinalImmobilizationOpt: 3,
      hemorrhageControlShockManagementOpt: 5,
      dressingBandagingSoftTissueInjuryOpt: 3,
      packingBleedingWoundOpt: 2,
      managingBurnsOpt: 3,
      electricalBurnsLightningInjuriesOpt: 2,
      applyingDressingAbdominalEviscerationOpt: 2,
      applyingOcclusiveDressingThoraxOpt: 2,
      stabilizingImpaledObjectOpt: 2,
      impaledObjectEyeOpt: 2,
      eyeIrrigationOpt: 2,
      splintingLongBoneInjuryOpt: 5,
      splintingJointInjuryOpt: 3,
      immobilizedKneeInjuryStraightPositionOpt: 2,
      rigidSplintHipInjuryOpt: 2,
      applicationTractionSplintOpt: 2,
      partialFaceHelmetRemovalOpt: 2,
      fullFaceHelmetRemovalOpt: 2,
    });

    toast({
      title: "Reset Complete",
      description: "All EMT requirements have been reset to default values",
    });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const allRequirements = [
        // Field/Clinical requirements
        ...Object.entries(fieldClinicalTotals).map(([key, value]) => {
          const { category, subcategory } = getCategorySubcategoryFromKey(key);
          return {
            certificationLevel: 'EMT',
            category,
            subcategory,
            requiredTotal: value
          };
        }),
        // Lab requirements
        ...Object.entries(labTotals).map(([key, value]) => {
          const { category, subcategory } = getCategorySubcategoryFromKey(key);
          return {
            certificationLevel: 'EMT',
            category,
            subcategory,
            requiredTotal: value
          };
        })
      ];

      if (isOverrideMode) {
        await apiRequest('POST', `/api/cohorts/${cohortId}/requirements/bulk`, allRequirements);
      } else {
        await apiRequest('POST', '/api/emt-requirements', { requirements: allRequirements });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: isOverrideMode ? [`/api/cohorts/${cohortId}/requirements`] : ['/api/emt-requirements'],
      });
      toast({
        title: "Requirements Saved",
        description: isOverrideMode
          ? `Override requirements saved for ${cohortName}.`
          : "EMT requirements have been updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Save Failed",
        description: "Failed to save EMT requirements. Please try again.",
        variant: "destructive",
      });
    },
  });

  const getCategorySubcategoryFromKey = (key: string): { category: string; subcategory: string } => {
    // This would map keys back to categories and subcategories
    const reverseMappings: Record<string, { category: string; subcategory: string }> = {
      // Hours
      fieldAmbulance: { category: 'hours', subcategory: 'field ambulance' },
      fieldMFR: { category: 'hours', subcategory: 'field mfr' },
      clinical: { category: 'hours', subcategory: 'clinical' },
      totalHours: { category: 'hours', subcategory: 'total hours' },
      
      // Age
      pediatric: { category: 'age', subcategory: 'pediatric' },
      adult: { category: 'age', subcategory: 'adult' },
      geriatric: { category: 'age', subcategory: 'geriatric' },
      totalAssessments: { category: 'age', subcategory: 'total assessments' },
      
      // Pathology
      vitalSigns: { category: 'pathology', subcategory: 'vital signs' },
      transports: { category: 'pathology', subcategory: 'transports' },
      gemsisPCRs: { category: 'pathology', subcategory: 'gemsis elite pcrs' },
      
      // Add mappings for lab skills and simulations...
    };

    return reverseMappings[key] || { category: 'unknown', subcategory: key };
  };

  const handleSave = () => {
    saveMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading EMT requirements...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/manage-program?tab=requirements">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Program
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {isOverrideMode ? `Custom Requirements — ${cohortName}` : 'Manage EMT Requirements'}
            </h1>
            <p className="text-gray-600 mt-1">
              {isOverrideMode
                ? 'Set cohort-specific overrides. All fields including NSS are editable.'
                : 'Set required totals for Emergency Medical Technician certification tracking'}
            </p>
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
              Field & Clinical
            </TabsTrigger>
            <TabsTrigger value="lab" className="bg-green-50 data-[state=active]:bg-green-600 data-[state=active]:text-white">
              Lab
            </TabsTrigger>
          </TabsList>
          
          {/* Field/Clinical Tab Content */}
          <TabsContent value="field-clinical" className="space-y-6">
            <div className="bg-blue-50 dark:bg-blue-950 p-6 rounded-lg border border-blue-200 dark:border-blue-800">
              <h3 className="text-xl font-semibold text-blue-900 dark:text-blue-100 mb-4">
                Field/Clinical Requirements
              </h3>
              <p className="text-blue-700 dark:text-blue-300 text-sm mb-6">
                These requirements must be completed during actual field ambulance shifts or clinical rotations with real patients.
              </p>
              
              <Tabs defaultValue="hours" className="w-full">
                <TabsList className="grid w-full grid-cols-3 bg-blue-100 dark:bg-blue-900">
                  <TabsTrigger value="hours" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">Field and Clinical Hours</TabsTrigger>
                  <TabsTrigger value="age" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">Patient Contacts</TabsTrigger>
                  <TabsTrigger value="pathology" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">Skills</TabsTrigger>
                </TabsList>
                
                <TabsContent value="hours" className="space-y-4 mt-6">
                  <h4 className="text-lg font-medium text-blue-900 dark:text-blue-100">Field and Clinical Hours Requirements</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { key: "fieldAmbulance" as const, label: "Field: Ambulance" },
                      { key: "fieldMFR" as const, label: "Field: MFR" },
                      { key: "clinical" as const, label: "Clinical" },
                      { key: "totalHours" as const, label: "Total Hours" }
                    ].map(item => (
                      fieldReq(item.key, item.label)
                    ))}
                  </div>
                </TabsContent>
                
                <TabsContent value="age" className="space-y-4 mt-6">
                  <h4 className="text-lg font-medium text-blue-900 dark:text-blue-100">Patient Contacts Requirements</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { key: "pediatric" as const, label: "Pediatric (0-18 years)" },
                      { key: "adult" as const, label: "Adult (19-64 years)" },
                      { key: "geriatric" as const, label: "Geriatric (65+ years)" },
                      { key: "totalAssessments" as const, label: "Total Assessments" }
                    ].map(item => (
                      fieldReq(item.key, item.label)
                    ))}
                  </div>
                </TabsContent>
                
                <TabsContent value="pathology" className="space-y-4 mt-6">
                  <h4 className="text-lg font-medium text-blue-900 dark:text-blue-100">Skills Requirements</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { key: "vitalSigns" as const, label: "Vital Signs (B/P, Pulse, Respirations)" },
                      { key: "transports" as const, label: "Transports" },
                      { key: "gemsisPCRs" as const, label: "GEMSIS Elite PCRs" }
                    ].map(item => (
                      fieldReq(item.key, item.label)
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
                  <TabsTrigger value="lab-optional" className="data-[state=active]:bg-green-600 data-[state=active]:text-white">Lab: Optional Skills</TabsTrigger>
                </TabsList>
                
                <TabsContent value="lab-isolated" className="space-y-4 mt-6">
                  <h4 className="text-lg font-medium text-green-900 dark:text-green-100">Lab: Isolated Skills Requirements</h4>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { key: "liftingAndTransferringPatientToStretcher" as const, label: "Lifting and Transferring a Patient to a Stretcher" },
                      { key: "insertingAnOPA" as const, label: "Inserting an OPA" },
                      { key: "insertingANPA" as const, label: "Inserting a NPA" },
                      { key: "performingOralSuctioning" as const, label: "Performing Oral Suctioning" },
                      { key: "performingFBAOAdult" as const, label: "Performing FBAO: Adult" },
                      { key: "ventilatingAdultPatientWithBVM" as const, label: "Ventilating an Adult Patient with a BVM" },
                      { key: "applicationOfAutomaticTransportVentilator" as const, label: "Application of Automatic Transport Ventilator" },
                      { key: "applicationOfCPAP" as const, label: "Application of CPAP" },
                      { key: "administeringOxygenByNasalCannula" as const, label: "Administering Oxygen by Nasal Cannula" },
                      { key: "administeringOxygenByNonRebreather" as const, label: "Administering Oxygen by Non-Rebreather" },
                      { key: "cardiacMonitoring12LeadECGAcquisitionAndTransmission" as const, label: "Cardiac Monitoring: 12-Lead ECG Acquisition and Transmission" },
                      { key: "performingComprehensivePhysicalAssessmentVitalsSPO2Glucose" as const, label: "Performing a Comprehensive Physical Assessment (Vitals, SPO2, Glucose)" },
                      { key: "medicationAdministrationAerosolNebulizedInhaledIMINSLOral" as const, label: "Medication Administration (Aerosol/Nebulized, Inhaled, IM, IN, SL, Oral)" },
                      { key: "performingCPRAdult" as const, label: "Performing CPR: Adult" },
                      { key: "mechanicalCPRDevice" as const, label: "Mechanical CPR Device" },
                      { key: "defibrillationAutomatedOrSemiAutomated" as const, label: "Defibrillation: Automated or Semi-Automated" },
                      { key: "mechanicalPatientRestraint" as const, label: "Mechanical Patient Restraint" },
                      { key: "performingComplicatedUncomplicatedDelivery" as const, label: "Performing Complicated/Uncomplicated Delivery" },
                      { key: "ventilatingPediatricPatientWithBVM" as const, label: "Ventilating a Pediatric Patient with a BVM" },
                      { key: "ventilatingNeonatePatientWithBVM" as const, label: "Ventilating a Neonate Patient with a BVM" },
                      { key: "performingCPRPediatric" as const, label: "Performing CPR: Pediatric" },
                      { key: "performingCPRNeonate" as const, label: "Performing CPR: Neonate" },
                      { key: "performingFBAOInfant" as const, label: "Performing FBAO: Infant" },
                      { key: "pediatricRestraintDeviceForStretcher" as const, label: "Pediatric Restraint Device for Stretcher" },
                      { key: "applyingCervicalCollarAndLSB" as const, label: "Applying a Cervical Collar & LSB" },
                      { key: "performingSpinalMotionRestriction" as const, label: "Performing Spinal Motion Restriction" },
                      { key: "hemorrhageControlAndShockManagement" as const, label: "Hemorrhage Control and Shock Management" },
                      { key: "dressingAndBandagingSoftTissueInjury" as const, label: "Dressing and Bandaging a Soft Tissue Injury" },
                      { key: "packingBleedingWound" as const, label: "Packing a Bleeding Wound" },
                      { key: "applyingOcclusiveDressingToOpenWoundToThorax" as const, label: "Applying an Occlusive Dressing to an Open Wound to the Thorax" },
                      { key: "stabilizingImpaledObject" as const, label: "Stabilizing an Impaled Object" },
                      { key: "eyeIrrigation" as const, label: "Eye Irrigation" },
                      { key: "splintingSuspectedLongBoneInjury" as const, label: "Splinting a Suspected Long Bone Injury" },
                      { key: "splintingSuspectedJointInjury" as const, label: "Splinting a Suspected Joint Injury" },
                      { key: "applicationOfTractionSplint" as const, label: "Application of a Traction Splint" }
                    ].map(item => (
                      <div key={item.key} className="bg-white p-3 rounded border border-green-200 space-y-2">
                        <Label htmlFor={item.key} className="text-xs font-medium text-green-700 leading-tight">{item.label}</Label>
                        <Input
                          id={item.key}
                          type="number"
                          min="0"
                          value={labTotals[item.key]}
                          onChange={(e) => updateLabTotal(item.key, e.target.value)}
                          className="w-full text-center font-mono text-sm"
                          placeholder="0"
                        />
                      </div>
                    ))}
                  </div>
                </TabsContent>
                
                <TabsContent value="lab-simulations" className="space-y-4 mt-6">
                  <h4 className="text-lg font-medium text-green-900 dark:text-green-100">Lab: Required Simulations Requirements</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { key: "cardiacArrestAdult" as const, label: "Cardiac Arrest: Adult" },
                      { key: "respiratoryFailureAdult" as const, label: "Respiratory Failure: Adult" },
                      { key: "shockAdult" as const, label: "Shock: Adult" },
                      { key: "cardiacArrestPediatric" as const, label: "Cardiac Arrest: Pediatric" },
                      { key: "respiratoryFailurePediatric" as const, label: "Respiratory Failure: Pediatric" },
                      { key: "shockPediatric" as const, label: "Shock: Pediatric" },
                      { key: "majorTraumaAdult" as const, label: "Major Trauma: Adult" },
                      { key: "majorTraumaPediatric" as const, label: "Major Trauma: Pediatric" },
                      { key: "strokeCVAAdult" as const, label: "Stroke/CVA: Adult" },
                      { key: "overdosePoisoningAdult" as const, label: "Overdose/Poisoning: Adult" },
                      { key: "behavioralEmergencyAdult" as const, label: "Behavioral Emergency: Adult" },
                      { key: "obstetricEmergency" as const, label: "Obstetric Emergency" },
                      { key: "neonatalResuscitation" as const, label: "Neonatal Resuscitation" },
                      { key: "multiPatientIncident" as const, label: "Multi-Patient Incident" },
                      { key: "hazmatResponse" as const, label: "Hazmat Response" }
                    ].map(item => (
                      labReq(item.key, item.label)
                    ))}
                  </div>
                </TabsContent>
                
                <TabsContent value="lab-optional" className="space-y-4 mt-6">
                  <h4 className="text-lg font-medium text-green-900 dark:text-green-100">Lab: Optional Skills Requirements</h4>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { key: "donningDoffingPPE" as const, label: "Donning & Doffing of PPE Gown, Gloves, Mask & Goggles/Face Shield" },
                      { key: "longSpineBoardDiamondCarry" as const, label: "Long Spine Board Diamond Carry" },
                      { key: "directGroundLift" as const, label: "Direct Ground Lift" },
                      { key: "scoopStretcher" as const, label: "Scoop Stretcher" },
                      { key: "stairChair" as const, label: "Stair Chair" },
                      { key: "stretcherOperationsManualAutomatic" as const, label: "Stretcher Operations Manual/Automatic" },
                      { key: "liftingTransferringPatientStretcherOpt" as const, label: "Lifting and Transferring a Patient to a Stretcher" },
                      { key: "powerlift" as const, label: "Powerlift" },
                      { key: "movingPatientDrawsheetMethod" as const, label: "Moving a Patient using the Drawsheet Method" },
                      { key: "transferPatientHospitalStretcher" as const, label: "Transfer a Patient to a Hospital Stretcher" },
                      { key: "positioningPatientProneSupine" as const, label: "Positioning Patient from Prone to Supine" },
                      { key: "basicAirwayManeuvers" as const, label: "Basic Airway Maneuvers (Head-Tilt, Chin-Lift and Jaw-Thrust)" },
                      { key: "insertingOPAOpt" as const, label: "Inserting an OPA" },
                      { key: "insertingNPAOpt" as const, label: "Inserting an NPA" },
                      { key: "performingOralSuctioningOpt" as const, label: "Performing Oral Suctioning" },
                      { key: "performingNasalSuctioning" as const, label: "Performing Nasal Suctioning" },
                      { key: "performingFBAOAdultOpt" as const, label: "Performing FBAO: Adult" },
                      { key: "mouthToMaskVentilation" as const, label: "Mouth to Mask Ventilation" },
                      { key: "maskToStomaVentilation" as const, label: "Mask to Stoma Ventilation" },
                      { key: "ventilatingAdultBVMOpt" as const, label: "Ventilating an Adult Patient with BVM" },
                      { key: "ventilatingAdultBVMTwoRescuer" as const, label: "Ventilating an Adult Patient with BVM (Two-Rescuer)" },
                      { key: "fropvdVentilation" as const, label: "FROPVD Ventilation" },
                      { key: "applicationAutomaticTransportVentilatorOpt" as const, label: "Application of Automatic Transport Ventilator" },
                      { key: "applicationCPAPOpt" as const, label: "Application of CPAP" },
                      { key: "administrationHumidifiedOxygen" as const, label: "Administration of Humidified Oxygen" },
                      { key: "administeringOxygenNasalCannulaOpt" as const, label: "Administering Oxygen by Nasal Cannula" },
                      { key: "administeringOxygenNonRebreatherOpt" as const, label: "Administering Oxygen by Non-Rebreather" },
                      { key: "administeringOxygenPartialRebreather" as const, label: "Administering Oxygen by Partial-Rebreather" },
                      { key: "administeringOxygenVenturiMask" as const, label: "Administering Oxygen by Venturi Mask" },
                      { key: "assessmentBreathingBreathSounds" as const, label: "Assessment of Breathing and Breath Sounds" },
                      { key: "assessmentPulses" as const, label: "Assessment of Pulses" },
                      { key: "assessmentSkinSigns" as const, label: "Assessment of Skin Signs" },
                      { key: "assessmentCapillaryRefill" as const, label: "Assessment of Capillary Refill" },
                      { key: "applicationCardiacMonitor" as const, label: "Application of Cardiac Monitor" },
                      { key: "cardiacMonitoring12LeadOpt" as const, label: "Cardiac Monitoring: 12-lead ECG Acquisition and Transmission" },
                      { key: "assessmentPulseOximetry" as const, label: "Assessment of Pulse Oximetry" },
                      { key: "assessmentPupillaryStatus" as const, label: "Assessment of Pupillary Status" },
                      { key: "assessingBloodPressureAuscultation" as const, label: "Assessing Blood Pressure by Auscultation" },
                      { key: "assessingBloodPressurePalpation" as const, label: "Assessing Blood Pressure by Palpation" },
                      { key: "assessmentBloodGlucoseLevels" as const, label: "Assessment of Blood Glucose Levels" },
                      { key: "rapidPrimaryAssessment" as const, label: "Rapid Primary Assessment" },
                      { key: "adultGeriatricMedicalPatientAssessment" as const, label: "Adult/Geriatric Medical Patient Assessment" },
                      { key: "adultGeriatricTraumaPatientAssessment" as const, label: "Adult/Geriatric Trauma Patient Assessment" },
                      { key: "performingComprehensivePhysicalAssessmentOpt" as const, label: "Performing a Comprehensive Physical Assessment (Vitals, SPO2, Glucose)" },
                      { key: "radioTransmission" as const, label: "Radio Transmission" },
                      { key: "administeringSublingualMucosalMedication" as const, label: "Administering Sublingual/Mucosal Medication" },
                      { key: "administeringMedicationMeteredDoseInhaler" as const, label: "Administering Medication Via Metered-Dose Inhaler" },
                      { key: "administeringMedicationMeteredDoseInhalerSpacer" as const, label: "Administering Medication Via Metered-Dose Inhaler With a Spacer" },
                      { key: "administeringNebulizedMedications" as const, label: "Administering Nebulized Medications" },
                      { key: "administeringApprovedOTCMedications" as const, label: "Administering Approved OTC Medications" },
                      { key: "administeringOralGlucose" as const, label: "Administering Oral Glucose" },
                      { key: "administeringEpiPen" as const, label: "Administering EpiPen" },
                      { key: "administeringPrefilledIntranasalMedication" as const, label: "Administering Prefilled Intranasal Medication" },
                      { key: "administeringNaloxone" as const, label: "Administering Naloxone" },
                      { key: "managementDifficultyBreathing" as const, label: "Management of Difficulty Breathing" },
                      { key: "managingAllergicReaction" as const, label: "Managing an Allergic Reaction" },
                      { key: "managingChestPain" as const, label: "Managing Chest Pain" },
                      { key: "performingCPRAdultOpt" as const, label: "Performing CPR: Adult" },
                      { key: "mechanicalCPRDeviceOpt" as const, label: "Mechanical CPR Device" },
                      { key: "defibrillationAutomatedOpt" as const, label: "Defibrillation: Automated or Semi-Automated" },
                      { key: "managementDiabeticEmergency" as const, label: "Management of Diabetic Emergency" },
                      { key: "mechanicalPatientRestraintOpt" as const, label: "Mechanical Patient Restraint" },
                      { key: "performingComplicatedDeliveryOpt" as const, label: "Performing Complicated/Uncomplicated Childbirth" },
                      { key: "ventilatingPediatricBVMOpt" as const, label: "Ventilating a Pediatric Patient with a BVM" },
                      { key: "ventilatingNeonateBVMOpt" as const, label: "Ventilating a Neonate Patient with a BVM" },
                      { key: "performingCPRPediatricOpt" as const, label: "Performing CPR: Pediatric" },
                      { key: "performingCPRNeonateOpt" as const, label: "Performing CPR: Neonate" },
                      { key: "performingFBAOInfantOpt" as const, label: "Performing FBAO: Infant" },
                      { key: "pediatricTraumaAssessment" as const, label: "Pediatric Trauma Assessment" },
                      { key: "pediatricMedicalAssessment" as const, label: "Pediatric Medical Assessment" },
                      { key: "pediatricPatientInsertingOPA" as const, label: "Pediatric Patient: Inserting an OPA" },
                      { key: "pediatricPatientInsertingNPA" as const, label: "Pediatric Patient: Inserting an NPA" },
                      { key: "pediatricRespiratoryCompromise" as const, label: "Pediatric Respiratory Compromise" },
                      { key: "pediatricVentilatoryManagement" as const, label: "Pediatric Ventilatory Management" },
                      { key: "pediatricRestrainingSystemStretcher" as const, label: "Pediatric Restraining System for Stretcher" },
                      { key: "applyingCervicalCollarLSBOpt" as const, label: "Applying a Cervical Collar & LSB" },
                      { key: "performingSpinalMotionRestrictionOpt" as const, label: "Performing Spinal Motion Restriction" },
                      { key: "immobilizationSeatedPatientKED" as const, label: "Immobilization of a Seated Patient with a KED" },
                      { key: "immobilizingStandingPatientThreeRescuer" as const, label: "Immobilizing a Standing Patient-3 Rescuer" },
                      { key: "rapidExtrication" as const, label: "Rapid Extrication" },
                      { key: "selectiveSpinalImmobilizationOpt" as const, label: "Selective Spinal Immobilization" },
                      { key: "hemorrhageControlShockManagementOpt" as const, label: "Hemorrhage Control and Shock Management" },
                      { key: "dressingBandagingSoftTissueInjuryOpt" as const, label: "Dressing and Bandaging a Soft Tissue Injury" },
                      { key: "packingBleedingWoundOpt" as const, label: "Packing a Bleeding Wound" },
                      { key: "managingBurnsOpt" as const, label: "Managing Burns" },
                      { key: "electricalBurnsLightningInjuriesOpt" as const, label: "Electrical Burns and Lightning Injuries" },
                      { key: "applyingDressingAbdominalEviscerationOpt" as const, label: "Applying a Dressing to an Abdominal Evisceration" },
                      { key: "applyingOcclusiveDressingThoraxOpt" as const, label: "Applying an Occlusive Dressing to an Open Wound to the Thorax" },
                      { key: "stabilizingImpaledObjectOpt" as const, label: "Stabilizing an Impaled Object" },
                      { key: "impaledObjectEyeOpt" as const, label: "Impaled Object in the Eye" },
                      { key: "eyeIrrigationOpt" as const, label: "Eye Irrigation" },
                      { key: "splintingLongBoneInjuryOpt" as const, label: "Splinting a Suspected Long Bone Injury" },
                      { key: "splintingJointInjuryOpt" as const, label: "Splinting a Suspected Joint Injury" },
                      { key: "immobilizedKneeInjuryStraightPositionOpt" as const, label: "Immobilized Knee injury in Straight Position" },
                      { key: "rigidSplintHipInjuryOpt" as const, label: "Rigid Splint for Hip Injury" },
                      { key: "applicationTractionSplintOpt" as const, label: "Application of a Traction Splint" },
                      { key: "partialFaceHelmetRemovalOpt" as const, label: "Partial Face Helmet Removal" },
                      { key: "fullFaceHelmetRemovalOpt" as const, label: "Full Face Helmet Removal" }
                    ].map(item => (
                      <div key={item.key} className="bg-white p-3 rounded border border-green-200 space-y-2">
                        <Label htmlFor={item.key} className="text-xs font-medium text-green-700 leading-tight">{item.label}</Label>
                        <Input
                          id={item.key}
                          type="number"
                          min="0"
                          value={labTotals[item.key]}
                          onChange={(e) => updateLabTotal(item.key, e.target.value)}
                          className="w-full text-center font-mono text-sm"
                          placeholder="0"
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