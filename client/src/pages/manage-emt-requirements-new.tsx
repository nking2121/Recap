import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Save, RotateCcw, Clock, User, Activity, Heart, Wind, Syringe, FlaskConical, Users } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function ManageEMTRequirements() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Fetch requirements from the database
  const { data: dbRequirements, isLoading } = useQuery({
    queryKey: ['/api/emt-requirements'],
  });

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
    
    // Cardiac Skills (done during shifts)
    performingCPRAdult: 5,
    mechanicalCPRDevice: 3,
    defibrillationAutomated: 5,
    
    // Airway Skills (done during shifts)
    ventilatingAdultBVM: 10,
    performingOralSuctioning: 5,
    administeringOxygenNasalCannula: 5,
    administeringOxygenNonRebreather: 5,
    
    // IV & Medication Skills (done during shifts)
    medicationAdministration: 15,
    cardiacMonitoring12Lead: 10,
  });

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
    defibrillationAutomatedOrSemiAutomated: 5,
    mechanicalPatientRestraint: 3,
    performingComplicatedUncomplicatedDelivery: 5,
    ventilatingPediatricPatientWithBVM: 5,
    ventilatingNeonatePatientWithBVM: 3,
    performingCPRPediatric: 3,
    performingCPRNeonate: 3,
    performingFBAOInfant: 3,
    pediatricRestraintDeviceForStretcher: 3,
    applyingCervicalCollarAndLSB: 10,
    performingSpinalMotionRestriction: 10,
    hemorrhageControlAndShockManagement: 10,
    dressingAndBandagingSoftTissueInjury: 10,
    packingBleedingWound: 5,
    applyingOcclusiveDressingToOpenWoundToThorax: 5,
    stabilizingImpaledObject: 5,
    eyeIrrigation: 3,
    splintingSuspectedLongBoneInjury: 10,
    splintingSuspectedJointInjury: 10,
    applicationOfTractionSplint: 5,
    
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
  });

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
      performingCPRAdult: 5,
      mechanicalCPRDevice: 3,
      defibrillationAutomated: 5,
      ventilatingAdultBVM: 10,
      performingOralSuctioning: 5,
      administeringOxygenNasalCannula: 5,
      administeringOxygenNonRebreather: 5,
      medicationAdministration: 15,
      cardiacMonitoring12Lead: 10,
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
      defibrillationAutomatedOrSemiAutomated: 5,
      mechanicalPatientRestraint: 3,
      performingComplicatedUncomplicatedDelivery: 5,
      ventilatingPediatricPatientWithBVM: 5,
      ventilatingNeonatePatientWithBVM: 3,
      performingCPRPediatric: 3,
      performingCPRNeonate: 3,
      performingFBAOInfant: 3,
      pediatricRestraintDeviceForStretcher: 3,
      applyingCervicalCollarAndLSB: 10,
      performingSpinalMotionRestriction: 10,
      hemorrhageControlAndShockManagement: 10,
      dressingAndBandagingSoftTissueInjury: 10,
      packingBleedingWound: 5,
      applyingOcclusiveDressingToOpenWoundToThorax: 5,
      stabilizingImpaledObject: 5,
      eyeIrrigation: 3,
      splintingSuspectedLongBoneInjury: 10,
      splintingSuspectedJointInjury: 10,
      applicationOfTractionSplint: 5,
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
    });
    
    toast({
      title: "Reset Complete",
      description: "All EMT requirements have been reset to default values.",
    });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const requirements: any[] = [];

      // Field/Clinical requirements
      Object.entries(fieldClinicalTotals).forEach(([key, value]) => {
        let category = 'hours';
        let subcategory = key;
        
        if (['pediatric', 'adult', 'geriatric', 'totalAssessments'].includes(key)) {
          category = 'age';
        } else if (['vitalSigns', 'transports', 'gemsisPCRs'].includes(key)) {
          category = 'pathology';
        } else if (['performingCPRAdult', 'mechanicalCPRDevice', 'defibrillationAutomated'].includes(key)) {
          category = 'cardiac';
        } else if (['ventilatingAdultBVM', 'performingOralSuctioning', 'administeringOxygenNasalCannula', 'administeringOxygenNonRebreather'].includes(key)) {
          category = 'airway';
        } else if (['medicationAdministration', 'cardiacMonitoring12Lead'].includes(key)) {
          category = 'medication';
        }
        
        requirements.push({ category, subcategory, requiredTotal: value });
      });

      // Lab requirements
      Object.entries(labTotals).forEach(([key, value]) => {
        let category = 'labIsolatedSkills';
        if (key.includes('cardiac') || key.includes('respiratory') || key.includes('trauma') || key.includes('medical') || key.includes('obstetric') || key.includes('neonatal') || key.includes('overdose') || key.includes('behavioral') || key.includes('stroke') || key.includes('multiPatient') || key.includes('hazmat')) {
          category = 'labSimulations';
        }
        requirements.push({ category, subcategory: key, requiredTotal: value });
      });

      return apiRequest('POST', '/api/emt-requirements/bulk', requirements);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/emt-requirements'] });
      toast({
        title: "Requirements Saved",
        description: "EMT requirements have been successfully updated.",
      });
    },
    onError: (error) => {
      toast({
        title: "Save Failed",
        description: "Failed to save EMT requirements. Please try again.",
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
          <div className="text-lg">Loading EMT requirements...</div>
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
            <h1 className="text-3xl font-bold text-gray-900">Manage EMT Requirements</h1>
            <p className="text-gray-600 mt-1">Set required totals for Emergency Medical Technician certification tracking</p>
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
            <TabsTrigger value="lab" className="bg-green-50 data-[state=active]:bg-green-600 data-[state=active]:text-white">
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
                <TabsList className="grid w-full grid-cols-6 bg-slate-100 dark:bg-navy-950">
                  <TabsTrigger value="hours" className="data-[state=active]:bg-navy-800 data-[state=active]:text-white">Hours</TabsTrigger>
                  <TabsTrigger value="age" className="data-[state=active]:bg-navy-800 data-[state=active]:text-white">By Age</TabsTrigger>
                  <TabsTrigger value="pathology" className="data-[state=active]:bg-navy-800 data-[state=active]:text-white">By Pathology</TabsTrigger>
                  <TabsTrigger value="skills" className="data-[state=active]:bg-navy-800 data-[state=active]:text-white">Skills</TabsTrigger>
                  <TabsTrigger value="cardiac" className="data-[state=active]:bg-navy-800 data-[state=active]:text-white">Cardiac</TabsTrigger>
                  <TabsTrigger value="airway" className="data-[state=active]:bg-navy-800 data-[state=active]:text-white">Airway</TabsTrigger>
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
                      <div key={item.key} className="space-y-2">
                        <Label htmlFor={item.key}>{item.label}</Label>
                        <Input
                          id={item.key}
                          type="number"
                          min="0"
                          value={fieldClinicalTotals[item.key]}
                          onChange={(e) => updateFieldClinicalTotal(item.key, e.target.value)}
                          className="w-full"
                        />
                      </div>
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
                      <div key={item.key} className="space-y-2">
                        <Label htmlFor={item.key}>{item.label}</Label>
                        <Input
                          id={item.key}
                          type="number"
                          min="0"
                          value={fieldClinicalTotals[item.key]}
                          onChange={(e) => updateFieldClinicalTotal(item.key, e.target.value)}
                          className="w-full"
                        />
                      </div>
                    ))}
                  </div>
                </TabsContent>
                
                <TabsContent value="pathology" className="space-y-4 mt-6">
                  <h4 className="text-lg font-medium text-navy-950 dark:text-slate-100">Patient Assessment by Pathology Requirements</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { key: "vitalSigns" as const, label: "Vital Signs (B/P, Pulse, Respirations)" },
                      { key: "transports" as const, label: "Transports" },
                      { key: "gemsisPCRs" as const, label: "GEMSIS Elite PCRs" }
                    ].map(item => (
                      <div key={item.key} className="space-y-2">
                        <Label htmlFor={item.key}>{item.label}</Label>
                        <Input
                          id={item.key}
                          type="number"
                          min="0"
                          value={fieldClinicalTotals[item.key]}
                          onChange={(e) => updateFieldClinicalTotal(item.key, e.target.value)}
                          className="w-full"
                        />
                      </div>
                    ))}
                  </div>
                </TabsContent>
                
                <TabsContent value="skills" className="space-y-4 mt-6">
                  <h4 className="text-lg font-medium text-navy-950 dark:text-slate-100">EMT Skills (Field/Clinical)</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { key: "medicationAdministration" as const, label: "Medication Administration" },
                      { key: "cardiacMonitoring12Lead" as const, label: "Cardiac Monitoring: 12-Lead" }
                    ].map(item => (
                      <div key={item.key} className="space-y-2">
                        <Label htmlFor={item.key}>{item.label}</Label>
                        <Input
                          id={item.key}
                          type="number"
                          min="0"
                          value={fieldClinicalTotals[item.key]}
                          onChange={(e) => updateFieldClinicalTotal(item.key, e.target.value)}
                          className="w-full"
                        />
                      </div>
                    ))}
                  </div>
                </TabsContent>
                
                <TabsContent value="cardiac" className="space-y-4 mt-6">
                  <h4 className="text-lg font-medium text-navy-950 dark:text-slate-100">Cardiac Skills (Field/Clinical)</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { key: "performingCPRAdult" as const, label: "Performing CPR: Adult" },
                      { key: "mechanicalCPRDevice" as const, label: "Mechanical CPR Device" },
                      { key: "defibrillationAutomated" as const, label: "Defibrillation: Automated" }
                    ].map(item => (
                      <div key={item.key} className="space-y-2">
                        <Label htmlFor={item.key}>{item.label}</Label>
                        <Input
                          id={item.key}
                          type="number"
                          min="0"
                          value={fieldClinicalTotals[item.key]}
                          onChange={(e) => updateFieldClinicalTotal(item.key, e.target.value)}
                          className="w-full"
                        />
                      </div>
                    ))}
                  </div>
                </TabsContent>
                
                <TabsContent value="airway" className="space-y-4 mt-6">
                  <h4 className="text-lg font-medium text-navy-950 dark:text-slate-100">Airway Skills (Field/Clinical)</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { key: "ventilatingAdultBVM" as const, label: "Ventilating Adult with BVM" },
                      { key: "performingOralSuctioning" as const, label: "Performing Oral Suctioning" },
                      { key: "administeringOxygenNasalCannula" as const, label: "Administering Oxygen by Nasal Cannula" },
                      { key: "administeringOxygenNonRebreather" as const, label: "Administering Oxygen by Non-Rebreather" }
                    ].map(item => (
                      <div key={item.key} className="space-y-2">
                        <Label htmlFor={item.key}>{item.label}</Label>
                        <Input
                          id={item.key}
                          type="number"
                          min="0"
                          value={fieldClinicalTotals[item.key]}
                          onChange={(e) => updateFieldClinicalTotal(item.key, e.target.value)}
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
                <TabsList className="grid w-full grid-cols-2 bg-green-100 dark:bg-green-900">
                  <TabsTrigger value="lab-isolated" className="data-[state=active]:bg-green-600 data-[state=active]:text-white">Lab: Skills</TabsTrigger>
                  <TabsTrigger value="lab-simulations" className="data-[state=active]:bg-green-600 data-[state=active]:text-white">Lab: Simulations</TabsTrigger>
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
                      <div key={item.key} className="space-y-2">
                        <Label htmlFor={item.key}>{item.label}</Label>
                        <Input
                          id={item.key}
                          type="number"
                          min="0"
                          value={labTotals[item.key]}
                          onChange={(e) => updateLabTotal(item.key, e.target.value)}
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