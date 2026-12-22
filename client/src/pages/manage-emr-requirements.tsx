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

export default function ManageEmrRequirements() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const urlParams = new URLSearchParams(window.location.search);
  const cohortId = urlParams.get('cohortId');
  const cohortName = urlParams.get('cohortName') ?? '';
  const isOverrideMode = !!cohortId;

  // Saved values for this cohort in custom mode, state defaults otherwise
  const requirementsKey = isOverrideMode
    ? [`/api/cohorts/${cohortId}/requirements-with-defaults?certificationLevel=emr`]
    : ['/api/emr-requirements'];
  const { data: dbRequirements, isLoading } = useQuery({
    queryKey: requirementsKey,
  });

  // Field/Clinical requirements state
  const [fieldClinicalTotals, setFieldClinicalTotals] = useState({
    // Hours
    fieldAmbulance: 0,
    fieldMFR: 1,
    clinical: 1,
    totalHours: 2,
    
    // Patient Assessment by Age
    pediatric: 0,
    adult: 0,
    geriatric: 0,
    totalAssessments: 0,
    
    // Skills
    vitalSigns: 0,
    gemsisPCRs: 0,
  });

  // Lab requirements state
  const [labTotals, setLabTotals] = useState({
    // Lab: Core EMR Skills
    stretcherOperationsManualAutomatic: 1,
    liftingTransferringPatientStretcher: 3,
    basicAirwayManeuvers: 3,
    insertingOPA: 3,
    performingOralSuctioning: 3,
    ventilatingAdultBVM: 3,
    administeringOxygenNasalCannula: 3,
    administeringOxygenNonRebreather: 3,
    assessmentBreathingBreathSounds: 5,
    assessmentPulses: 5,
    assessmentPulseOximetry: 5,
    assessmentBloodPressureAuscultation: 5,
    assessmentBloodGlucoseLevels: 5,
    assistAdministeringEpiPen: 1,
    assistAdministeringNaloxone: 1,
    performingCPRAED: 3,
    performingUncomplicatedChildbirth: 1,
    pediatricRestrainingSystem: 1,
    applyingCervicalCollarLSB: 3,
    hemorrhageControlShockManagement: 5,
    dressingBandagingSoftTissue: 5,
    managingBurns: 2,
    stabilizingImpaledObject: 2,
    splintingLongBoneInjury: 5,
    splintingJointInjury: 3,
    
    // Lab: Required Simulations
    pediatricRespiratory: 1,
    pediatricMedical: 1,
    pediatricTrauma: 1,
    adultCardiac: 1,
    adultMedical: 1,
    adultTrauma: 1,
    geriatricCardiac: 1,
    geriatricMedical: 1,
    geriatricTrauma: 1,
    
    // Lab: Optional Skills (66 items from EMR list)
    donningDoffingPPE: 3,
    longSpineBoardDiamondCarry: 2,
    directGroundLift: 3,
    scoopStretcher: 2,
    stairChair: 3,
    stretcherOperationsManualAutomaticOpt: 3,
    liftingTransferringPatientStretcherOpt: 5,
    powerlift: 2,
    movingPatientDrawsheetMethod: 2,
    transferPatientHospitalStretcher: 3,
    positioningPatientProneSupine: 2,
    basicAirwayManeuversOpt: 5,
    insertingOPAOpt: 3,
    performingOralSuctioningOpt: 3,
    performingFBAOAdultOpt: 2,
    mouthToMaskVentilationOpt: 3,
    maskToStomaVentilationOpt: 2,
    ventilatingAdultBVMOpt: 5,
    ventilatingAdultBVMTwoRescuerOpt: 3,
    administeringOxygenNasalCannulaOpt: 3,
    administeringOxygenNonRebreatherOpt: 3,
    assessmentBreathingBreathSoundsOpt: 5,
    assessmentPulsesOpt: 5,
    assessmentSkinSignsOpt: 5,
    assessmentCapillaryRefillOpt: 5,
    assessmentPulseOximetryOpt: 5,
    assessmentPupillaryStatusOpt: 5,
    assessingBloodPressureAuscultationOpt: 5,
    assessingBloodPressurePalpationOpt: 3,
    assessmentBloodGlucoseLevelsOpt: 5,
    rapidPrimaryAssessmentOpt: 10,
    adultGeriatricMedicalPatientAssessmentOpt: 10,
    adultGeriatricTraumaPatientAssessmentOpt: 10,
    performingSimplePhysicalAssessmentOpt: 10,
    radioTransmissionOpt: 5,
    assistAdministeringEpiPenOpt: 1,
    assistAdministeringNaloxoneOpt: 1,
    performingCPRAEDOpt: 3,
    performingUncomplicatedChildbirthOpt: 1,
    ventilatingPediatricBVMOpt: 3,
    ventilatingNeonateBVMOpt: 2,
    performingCPRPediatricOpt: 2,
    performingCPRNeonateOpt: 2,
    performingFBAOInfantOpt: 2,
    pediatricTraumaAssessmentOpt: 5,
    pediatricMedicalAssessmentOpt: 5,
    pediatricPatientInsertingOPAOpt: 2,
    pediatricRestrainingSystemOpt: 1,
    applyingCervicalCollarLSBOpt: 3,
    immobilizationSeatedPatientKEDOpt: 3,
    immobilizingStandingPatient3RescuerOpt: 2,
    rapidExtricationOpt: 3,
    hemorrhageControlShockManagementOpt: 5,
    dressingBandagingSoftTissueInjuryOpt: 5,
    packingBleedingWoundOpt: 2,
    managingBurnsOpt: 2,
    electricalBurnsLightningInjuriesOpt: 2,
    applyingDressingAbdominalEviscerationOpt: 2,
    applyingOcclusiveDressingThoraxOpt: 2,
    stabilizingImpaledObjectOpt: 2,
    impaledObjectEyeOpt: 2,
    eyeIrrigationOpt: 2,
    splintingLongBoneInjuryOpt: 5,
    splintingJointInjuryOpt: 3,
    immobilizedKneeInjuryStraightOpt: 2,
    rigidSplintHipInjuryOpt: 2,
  });

  // GA OEMS 2023 EMR — fields marked "NSS" on the state form
  const nssKeys = new Set([
    'fieldAmbulance', 'fieldMFR', 'clinical', 'totalHours',
    'pediatric', 'adult', 'geriatric', 'totalAssessments',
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
      fieldAmbulance: 0,
      fieldMFR: 1,
      clinical: 1,
      totalHours: 2,
      pediatric: 0,
      adult: 0,
      geriatric: 0,
      totalAssessments: 0,
      vitalSigns: 0,
      gemsisPCRs: 0,
    });

    setLabTotals({
      stretcherOperationsManualAutomatic: 1,
      liftingTransferringPatientStretcher: 3,
      basicAirwayManeuvers: 3,
      insertingOPA: 3,
      performingOralSuctioning: 3,
      ventilatingAdultBVM: 3,
      administeringOxygenNasalCannula: 3,
      administeringOxygenNonRebreather: 3,
      assessmentBreathingBreathSounds: 5,
      assessmentPulses: 5,
      assessmentPulseOximetry: 5,
      assessmentBloodPressureAuscultation: 5,
      assessmentBloodGlucoseLevels: 5,
      assistAdministeringEpiPen: 1,
      assistAdministeringNaloxone: 1,
      performingCPRAED: 3,
      performingUncomplicatedChildbirth: 1,
      pediatricRestrainingSystem: 1,
      applyingCervicalCollarLSB: 3,
      hemorrhageControlShockManagement: 5,
      dressingBandagingSoftTissue: 5,
      managingBurns: 2,
      stabilizingImpaledObject: 2,
      splintingLongBoneInjury: 5,
      splintingJointInjury: 3,
      pediatricRespiratory: 1,
      pediatricMedical: 1,
      pediatricTrauma: 1,
      adultCardiac: 1,
      adultMedical: 1,
      adultTrauma: 1,
      geriatricCardiac: 1,
      geriatricMedical: 1,
      geriatricTrauma: 1,
      donningDoffingPPE: 3,
      longSpineBoardDiamondCarry: 2,
      directGroundLift: 3,
      scoopStretcher: 2,
      stairChair: 3,
      stretcherOperationsManualAutomaticOpt: 3,
      liftingTransferringPatientStretcherOpt: 5,
      powerlift: 2,
      movingPatientDrawsheetMethod: 2,
      transferPatientHospitalStretcher: 3,
      positioningPatientProneSupine: 2,
      basicAirwayManeuversOpt: 5,
      insertingOPAOpt: 3,
      performingOralSuctioningOpt: 3,
      performingFBAOAdultOpt: 2,
      mouthToMaskVentilationOpt: 3,
      maskToStomaVentilationOpt: 2,
      ventilatingAdultBVMOpt: 5,
      ventilatingAdultBVMTwoRescuerOpt: 3,
      administeringOxygenNasalCannulaOpt: 3,
      administeringOxygenNonRebreatherOpt: 3,
      assessmentBreathingBreathSoundsOpt: 5,
      assessmentPulsesOpt: 5,
      assessmentSkinSignsOpt: 5,
      assessmentCapillaryRefillOpt: 5,
      assessmentPulseOximetryOpt: 5,
      assessmentPupillaryStatusOpt: 5,
      assessingBloodPressureAuscultationOpt: 5,
      assessingBloodPressurePalpationOpt: 3,
      assessmentBloodGlucoseLevelsOpt: 5,
      rapidPrimaryAssessmentOpt: 10,
      adultGeriatricMedicalPatientAssessmentOpt: 10,
      adultGeriatricTraumaPatientAssessmentOpt: 10,
      performingSimplePhysicalAssessmentOpt: 10,
      radioTransmissionOpt: 5,
      assistAdministeringEpiPenOpt: 1,
      assistAdministeringNaloxoneOpt: 1,
      performingCPRAEDOpt: 3,
      performingUncomplicatedChildbirthOpt: 1,
      ventilatingPediatricBVMOpt: 3,
      ventilatingNeonateBVMOpt: 2,
      performingCPRPediatricOpt: 2,
      performingCPRNeonateOpt: 2,
      performingFBAOInfantOpt: 2,
      pediatricTraumaAssessmentOpt: 5,
      pediatricMedicalAssessmentOpt: 5,
      pediatricPatientInsertingOPAOpt: 2,
      pediatricRestrainingSystemOpt: 1,
      applyingCervicalCollarLSBOpt: 3,
      immobilizationSeatedPatientKEDOpt: 3,
      immobilizingStandingPatient3RescuerOpt: 2,
      rapidExtricationOpt: 3,
      hemorrhageControlShockManagementOpt: 5,
      dressingBandagingSoftTissueInjuryOpt: 5,
      packingBleedingWoundOpt: 2,
      managingBurnsOpt: 2,
      electricalBurnsLightningInjuriesOpt: 2,
      applyingDressingAbdominalEviscerationOpt: 2,
      applyingOcclusiveDressingThoraxOpt: 2,
      stabilizingImpaledObjectOpt: 2,
      impaledObjectEyeOpt: 2,
      eyeIrrigationOpt: 2,
      splintingLongBoneInjuryOpt: 5,
      splintingJointInjuryOpt: 3,
      immobilizedKneeInjuryStraightOpt: 2,
      rigidSplintHipInjuryOpt: 2,
    });

    toast({
      title: "Reset Complete",
      description: "All EMR requirements have been reset to default values",
    });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const allRequirements = [
        // Field/Clinical requirements
        ...Object.entries(fieldClinicalTotals).map(([key, value]) => {
          const { category, subcategory } = getCategorySubcategoryFromKey(key);
          return {
            certificationLevel: 'EMR',
            category,
            subcategory,
            requiredTotal: value
          };
        }),
        // Lab requirements
        ...Object.entries(labTotals).map(([key, value]) => {
          const { category, subcategory } = getCategorySubcategoryFromKey(key);
          return {
            certificationLevel: 'EMR',
            category,
            subcategory,
            requiredTotal: value
          };
        })
      ];

      if (isOverrideMode) {
        await apiRequest('POST', `/api/cohorts/${cohortId}/requirements/bulk`, allRequirements);
      } else {
        await apiRequest('/api/emr-requirements', {
          method: 'POST',
          body: { requirements: allRequirements }
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: requirementsKey,
      });
      toast({
        title: "Requirements Saved",
        description: isOverrideMode
          ? `Override requirements saved for ${cohortName}.`
          : "EMR requirements have been updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Save Failed",
        description: "Failed to save EMR requirements. Please try again.",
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
          <div className="text-lg">Loading EMR requirements...</div>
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
              {isOverrideMode ? `Custom Requirements — ${cohortName}` : 'Manage EMR Requirements'}
            </h1>
            <p className="text-gray-600 mt-1">
              {isOverrideMode
                ? 'Set cohort-specific overrides. All fields including NSS are editable.'
                : 'Set required totals for Emergency Medical Responder certification tracking'}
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
            <TabsTrigger value="field-clinical" className="bg-slate-50 data-[state=active]:bg-navy-800 data-[state=active]:text-white">
              Field/Clinical
            </TabsTrigger>
            <TabsTrigger value="lab" className="bg-green-50 data-[state=active]:bg-navy-800 data-[state=active]:text-white">
              Lab
            </TabsTrigger>
          </TabsList>
          
          {/* Field/Clinical Tab Content */}
          <TabsContent value="field-clinical" className="space-y-6">
            <div className="bg-slate-50 dark:bg-navy-950 p-6 rounded-lg border border-slate-200 dark:border-navy-900">
              <h3 className="text-xl font-semibold text-navy-950 dark:text-slate-100 mb-4">
                Field/Clinical Requirements
              </h3>
              <p className="text-navy-900 dark:text-slate-300 text-sm mb-6">
                These requirements must be completed during actual field ambulance shifts or clinical rotations with real patients.
              </p>
              
              <Tabs defaultValue="hours" className="w-full">
                <TabsList className="grid w-full grid-cols-3 bg-slate-100 dark:bg-navy-950">
                  <TabsTrigger value="hours" className="data-[state=active]:bg-navy-800 data-[state=active]:text-white">Hours</TabsTrigger>
                  <TabsTrigger value="age" className="data-[state=active]:bg-navy-800 data-[state=active]:text-white">By Age</TabsTrigger>
                  <TabsTrigger value="pathology" className="data-[state=active]:bg-navy-800 data-[state=active]:text-white">Skills</TabsTrigger>
                </TabsList>
                
                <TabsContent value="hours" className="space-y-4 mt-6">
                  <h4 className="text-lg font-medium text-navy-950 dark:text-slate-100">Clinical Hours Requirements</h4>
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
                  <h4 className="text-lg font-medium text-navy-950 dark:text-slate-100">Patient Assessment by Age Requirements</h4>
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
                  <h4 className="text-lg font-medium text-navy-950 dark:text-slate-100">Skills Requirements</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { key: "vitalSigns" as const, label: "Vital Signs (B/P, Pulse, Respirations)" },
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
              
              <Tabs defaultValue="lab-skills" className="w-full">
                <TabsList className="grid w-full grid-cols-3 bg-green-100 dark:bg-green-900">
                  <TabsTrigger value="lab-skills" className="data-[state=active]:bg-navy-800 data-[state=active]:text-white">Lab: Skills</TabsTrigger>
                  <TabsTrigger value="lab-simulations" className="data-[state=active]:bg-navy-800 data-[state=active]:text-white">Lab: Simulations</TabsTrigger>
                  <TabsTrigger value="lab-optional" className="data-[state=active]:bg-navy-800 data-[state=active]:text-white">Lab: Optional Skills</TabsTrigger>
                </TabsList>
                
                <TabsContent value="lab-skills" className="space-y-4 mt-6">
                  <h4 className="text-lg font-medium text-green-900 dark:text-green-100">Lab: Isolated Skill Requirements</h4>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { key: "stretcherOperationsManualAutomatic" as const, label: "Stretcher Operations Manual/Automatic" },
                      { key: "liftingTransferringPatientStretcher" as const, label: "Lifting and Transferring a Patient to a Stretcher" },
                      { key: "basicAirwayManeuvers" as const, label: "Basic Airway Maneuvers (Head-Tilt, Chin-Lift and Jaw-Thrust)" },
                      { key: "insertingOPA" as const, label: "Inserting an OPA" },
                      { key: "performingOralSuctioning" as const, label: "Performing Oral Suctioning" },
                      { key: "ventilatingAdultBVM" as const, label: "Ventilating an Adult Patient with BVM" },
                      { key: "administeringOxygenNasalCannula" as const, label: "Administering Oxygen by Nasal Cannula" },
                      { key: "administeringOxygenNonRebreather" as const, label: "Administering Oxygen by Non-Rebreather" },
                      { key: "assessmentBreathingBreathSounds" as const, label: "Assessment of Breathing and Breath Sounds" },
                      { key: "assessmentPulses" as const, label: "Assessment of Pulses" },
                      { key: "assessmentPulseOximetry" as const, label: "Assessment of Pulse Oximetry" },
                      { key: "assessmentBloodPressureAuscultation" as const, label: "Assessment Blood Pressure by Auscultation" },
                      { key: "assessmentBloodGlucoseLevels" as const, label: "Assessment of Blood Glucose Levels" },
                      { key: "assistAdministeringEpiPen" as const, label: "Assist with Administering EpiPen" },
                      { key: "assistAdministeringNaloxone" as const, label: "Assist with Administering Naloxone Autoinjector (IN Only)" },
                      { key: "performingCPRAED" as const, label: "Performing CPR/AED: Adult" },
                      { key: "performingUncomplicatedChildbirth" as const, label: "Performing Uncomplicated Childbirth" },
                      { key: "pediatricRestrainingSystem" as const, label: "Pediatric Restraining System for Stretcher" },
                      { key: "applyingCervicalCollarLSB" as const, label: "Applying a Cervical Collar & LSB" },
                      { key: "hemorrhageControlShockManagement" as const, label: "Hemorrhage Control and Shock Management" },
                      { key: "dressingBandagingSoftTissue" as const, label: "Dressing and Bandaging a Soft Tissue Injury" },
                      { key: "managingBurns" as const, label: "Managing Burns" },
                      { key: "stabilizingImpaledObject" as const, label: "Stabilizing an Impaled Object" },
                      { key: "splintingLongBoneInjury" as const, label: "Splinting a Suspected Long Bone Injury" },
                      { key: "splintingJointInjury" as const, label: "Splinting a Suspected Joint Injury" }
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
                      { key: "pediatricRespiratory" as const, label: "Pediatric Respiratory/Cardiac" },
                      { key: "pediatricMedical" as const, label: "Pediatric Medical" },
                      { key: "pediatricTrauma" as const, label: "Pediatric Trauma" },
                      { key: "adultCardiac" as const, label: "Adult Cardiac" },
                      { key: "adultMedical" as const, label: "Adult Medical" },
                      { key: "adultTrauma" as const, label: "Adult Trauma" },
                      { key: "geriatricCardiac" as const, label: "Geriatric Cardiac" },
                      { key: "geriatricMedical" as const, label: "Geriatric Medical" },
                      { key: "geriatricTrauma" as const, label: "Geriatric Trauma" }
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
                      { key: "stretcherOperationsManualAutomaticOpt" as const, label: "Stretcher Operations Manual/Automatic" },
                      { key: "liftingTransferringPatientStretcherOpt" as const, label: "Lifting and Transferring a Patient to a Stretcher" },
                      { key: "powerlift" as const, label: "Powerlift" },
                      { key: "movingPatientDrawsheetMethod" as const, label: "Moving a Patient using the Drawsheet Method" },
                      { key: "transferPatientHospitalStretcher" as const, label: "Transfer a Patient to a Hospital Stretcher" },
                      { key: "positioningPatientProneSupine" as const, label: "Positioning Patient from Prone to Supine" },
                      { key: "basicAirwayManeuversOpt" as const, label: "Basic Airway Maneuvers (Head-Tilt, Chin-Lift and Jaw-Thrust)" },
                      { key: "insertingOPAOpt" as const, label: "Inserting an OPA" },
                      { key: "performingOralSuctioningOpt" as const, label: "Performing Oral Suctioning" },
                      { key: "performingFBAOAdultOpt" as const, label: "Performing FBAO: Adult" },
                      { key: "mouthToMaskVentilationOpt" as const, label: "Mouth to Mask Ventilation" },
                      { key: "maskToStomaVentilationOpt" as const, label: "Mask to Stoma Ventilation" },
                      { key: "ventilatingAdultBVMOpt" as const, label: "Ventilating an Adult Patient with BVM" },
                      { key: "ventilatingAdultBVMTwoRescuerOpt" as const, label: "Ventilating an Adult Patient with BVM (Two-Rescuer)" },
                      { key: "administeringOxygenNasalCannulaOpt" as const, label: "Administering Oxygen by Nasal Cannula" },
                      { key: "administeringOxygenNonRebreatherOpt" as const, label: "Administering Oxygen by Non-Rebreather" },
                      { key: "assessmentBreathingBreathSoundsOpt" as const, label: "Assessment of Breathing and Breath Sounds" },
                      { key: "assessmentPulsesOpt" as const, label: "Assessment of Pulses" },
                      { key: "assessmentSkinSignsOpt" as const, label: "Assessment of Skin Signs" },
                      { key: "assessmentCapillaryRefillOpt" as const, label: "Assessment of Capillary Refill" },
                      { key: "assessmentPulseOximetryOpt" as const, label: "Assessment of Pulse Oximetry" },
                      { key: "assessmentPupillaryStatusOpt" as const, label: "Assessment of Pupillary Status" },
                      { key: "assessingBloodPressureAuscultationOpt" as const, label: "Assessing Blood Pressure by Auscultation" },
                      { key: "assessingBloodPressurePalpationOpt" as const, label: "Assessing Blood Pressure by Palpation" },
                      { key: "assessmentBloodGlucoseLevelsOpt" as const, label: "Assessment of Blood Glucose Levels" },
                      { key: "rapidPrimaryAssessmentOpt" as const, label: "Rapid Primary Assessment" },
                      { key: "adultGeriatricMedicalPatientAssessmentOpt" as const, label: "Adult/Geriatric Medical Patient Assessment" },
                      { key: "adultGeriatricTraumaPatientAssessmentOpt" as const, label: "Adult/Geriatric Trauma Patient Assessment" },
                      { key: "performingSimplePhysicalAssessmentOpt" as const, label: "Performing a Simple Physical Assessment (Vitals, SPO2, Glucose)" },
                      { key: "radioTransmissionOpt" as const, label: "Radio Transmission" },
                      { key: "assistAdministeringEpiPenOpt" as const, label: "Assist with Administering EpiPen" },
                      { key: "assistAdministeringNaloxoneOpt" as const, label: "Assist with Administering Naloxone (autoinjector IN only)" },
                      { key: "performingCPRAEDOpt" as const, label: "Performing CPR & AED: Adult" },
                      { key: "performingUncomplicatedChildbirthOpt" as const, label: "Performing Uncomplicated Childbirth" },
                      { key: "ventilatingPediatricBVMOpt" as const, label: "Ventilating a Pediatric Patient with a BVM" },
                      { key: "ventilatingNeonateBVMOpt" as const, label: "Ventilating a Neonate Patient with a BVM" },
                      { key: "performingCPRPediatricOpt" as const, label: "Performing CPR: Pediatric" },
                      { key: "performingCPRNeonateOpt" as const, label: "Performing CPR: Neonate" },
                      { key: "performingFBAOInfantOpt" as const, label: "Performing FBAO: Infant" },
                      { key: "pediatricTraumaAssessmentOpt" as const, label: "Pediatric Trauma Assessment" },
                      { key: "pediatricMedicalAssessmentOpt" as const, label: "Pediatric Medical Assessment" },
                      { key: "pediatricPatientInsertingOPAOpt" as const, label: "Pediatric Patient: Inserting an OPA" },
                      { key: "pediatricRestrainingSystemOpt" as const, label: "Pediatric Restraining System for Stretcher" },
                      { key: "applyingCervicalCollarLSBOpt" as const, label: "Applying a Cervical Collar & LSB" },
                      { key: "immobilizationSeatedPatientKEDOpt" as const, label: "Immobilization of a Seated Patient with a KED" },
                      { key: "immobilizingStandingPatient3RescuerOpt" as const, label: "Immobilizing a Standing Patient-3 Rescuer" },
                      { key: "rapidExtricationOpt" as const, label: "Rapid Extrication" },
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
                      { key: "immobilizedKneeInjuryStraightOpt" as const, label: "Immobilized Knee injury in Straight Position" },
                      { key: "rigidSplintHipInjuryOpt" as const, label: "Rigid Splint for Hip Injury" }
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