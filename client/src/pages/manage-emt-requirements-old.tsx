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

export default function ManageEmtRequirements() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Fetch requirements from the database
  const { data: dbRequirements, isLoading } = useQuery({
    queryKey: ['/api/emt-requirements'],
  });

  const [requiredTotals, setRequiredTotals] = useState({
    // Hours
    fieldAmbulance: 10,
    fieldMFR: 10,
    clinical: 10,
    totalHours: 30,
    
    // Patient Assessment by Age
    pediatric: 10, // 0-18 years
    adult: 20, // 19-64 years 
    geriatric: 10, // 65+ years
    totalAssessments: 40,
    
    // Patient Assessment by Pathology
    vitalSigns: 10,
    transports: 10,
    gemsisPCRs: 10,
    
    // Skills (Primary EMT Skills from the list)
    insertingOPA: 5,
    insertingNPA: 5,
    performingOralSuctioning: 5,
    performingFBAOAdult: 3,
    ventilatingAdultBVM: 8,
    applicationAutomaticTransportVentilator: 3,
    applicationCPAP: 3,
    administeringOxygenNasalCannula: 5,
    administeringOxygenNonRebreather: 5,
    cardiacMonitoring12Lead: 5,
    performingComprehensiveAssessment: 10,
    medicationAdministration: 8,
    performingCPRAdult: 5,
    mechanicalCPRDevice: 3,
    defibrillationAuto: 5,
    mechanicalPatientRestraint: 3,
    performingComplicatedDelivery: 2,
    ventilatingPediatricBVM: 5,
    ventilatingNeonateBVM: 3,
    performingCPRPediatric: 3,
    performingCPRNeonate: 2,
    performingFBAOInfant: 3,
    pediatricRestraintDevice: 2,
    applyingCervicalCollarLSB: 8,
    performingSpinalMotionRestriction: 8,
    hemorrhageControlShockManagement: 8,
    dressingBandagingSoftTissue: 8,
    packingBleedingWound: 5,
    applyingOcclusiveDressingThorax: 5,
    stabilizingImpaledObject: 5,
    eyeIrrigation: 3,
    splintingLongBoneInjury: 8,
    splintingJointInjury: 8,
    applicationTractionSplint: 5,
    
    // Lab: Isolated Skills (Basic EMT Lab Skills)
    liftingTransferringPatientStretcher: 5,
    insertingOPALab: 5,
    insertingNPALab: 5,
    performingOralSuctioningLab: 5,
    performingNasalSuctioning: 3,
    performingFBAOAdultLab: 3,
    mouthToMaskVentilation: 3,
    maskToStomaVentilation: 2,
    ventilatingAdultBVMLab: 5,
    ventilatingAdultBVMTwoRescuer: 5,
    fropvdVentilation: 3,
    applicationAutomaticTransportVentilatorLab: 3,
    applicationCPAPLab: 3,
    administrationHumidifiedOxygen: 3,
    administeringOxygenNasalCanlulaLab: 3,
    administeringOxygenNonRebreatherLab: 3,
    administeringOxygenPartialRebreather: 3,
    administeringOxygenVenturiMask: 3,
    assessmentBreathingBreathSounds: 5,
    assessmentPulses: 5,
    assessmentSkinSigns: 5,
    assessmentCapillaryRefill: 5,
    applicationCardiacMonitor: 5,
    cardiacMonitoring12LeadLab: 5,
    assessmentPulseOximetry: 5,
    assessmentPupillaryStatus: 5,
    assessingBloodPressureAuscultation: 8,
    assessingBloodPressurePalpation: 8,
    assessmentBloodGlucoseLevels: 5,
    rapidPrimaryAssessment: 10,
    adultGeriatricMedicalPatientAssessment: 8,
    adultGeriatricTraumaPatientAssessment: 8,
    performingComprehensiveAssessmentLab: 10,
    radioTransmission: 5,
    administeringSublingual: 5,
    administeringMDI: 5,
    administeringMDISpacer: 5,
    administeringNebulized: 5,
    administeringOTCMedications: 5,
    administeringOralGlucose: 3,
    administeringEpiPen: 3,
    administeringIntranasal: 5,
    administeringNaloxone: 3,
    managementDifficultyBreathing: 5,
    managingAllergicReaction: 3,
    managingChestPain: 5,
    performingCPRAdultLab: 5,
    mechanicalCPRDeviceLab: 3,
    defibrillationAutoLab: 5,
    managementDiabeticEmergency: 3,
    mechanicalPatientRestraintLab: 3,
    performingComplicatedChildbirth: 2,
    ventilatingPediatricBVMLab: 5,
    ventilatingNeonateBVMLab: 3,
    performingCPRPediatricLab: 3,
    performingCPRNeonateLab: 2,
    performingFBAOInfantLab: 3,
    pediatricTraumaAssessment: 5,
    pediatricMedicalAssessment: 5,
    pediatricPatientOPA: 3,
    pediatricPatientNPA: 3,
    pediatricRespiratoryCompromise: 5,
    pediatricVentilatoryManagement: 5,
    pediatricRestrainingSystem: 2,
    applyingCervicalCollarLSBLab: 8,
    performingSpinalMotionRestrictionLab: 8,
    immobilizationSeatedPatientKED: 5,
    immobilizingStandingPatient3Rescuer: 5,
    rapidExtrication: 5,
    selectiveSpinalImmobilization: 5,
    hemorrhageControlShockManagementLab: 8,
    dressingBandagingSoftTissueLab: 8,
    packingBleedingWoundLab: 5,
    managingBurns: 5,
    electricalBurnsLightningInjuries: 3,
    applyingDressingAbdominalEvisceration: 3,
    applyingOcclusiveDressingThoraxLab: 5,
    stabilizingImpaledObjectLab: 5,
    impaledObjectEye: 2,
    eyeIrrigationLab: 3,
    splintingLongBoneInjuryLab: 8,
    splintingJointInjuryLab: 8,
    immobilizedKneeInjuryStraight: 5,
    rigidSplintHipInjury: 3,
    applicationTractionSplintLab: 5,
    partialFaceHelmetRemoval: 2,
    fullFaceHelmetRemoval: 2,
    
    // Lab: Required Simulations
    pediatricRespiratory: 2,
    pediatricMedical: 2,
    pediatricTrauma: 2,
    adultCardiac: 3,
    adultMedical: 3,
    adultTrauma: 3,
    geriatricCardiac: 2,
    geriatricMedical: 2,
    geriatricTrauma: 2,
    
    // Lab: Optional Skills (Advanced/Supplementary Skills)
    donningDoffingPPE: 10,
    longSpineBoardDiamondCarry: 5,
    directGroundLift: 5,
    scoopStretcher: 5,
    stairChair: 5,
    stretcherOperationsManualAutomatic: 5,
    liftingTransferringPatientStretcherOpt: 5,
    powerlift: 3,
    movingPatientDrawsheetMethod: 5,
    transferPatientHospitalStretcher: 5,
    positioningPatientProneSupine: 3,
    basicAirwayManeuvers: 8,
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
      skills: {
        'inserting an opa': 'insertingOPA',
        'inserting a npa': 'insertingNPA',
        'performing oral suctioning': 'performingOralSuctioning',
        'performing fbao adult': 'performingFBAOAdult',
        'ventilating an adult patient with a bvm': 'ventilatingAdultBVM',
        'application of automatic transport ventilator': 'applicationAutomaticTransportVentilator',
        'application of cpap': 'applicationCPAP',
        'administering oxygen by nasal cannula': 'administeringOxygenNasalCannula',
        'administering oxygen by non-rebreather': 'administeringOxygenNonRebreather',
        'cardiac monitoring 12-lead ecg acquisition and transmission': 'cardiacMonitoring12Lead',
        'performing a comprehensive physicial assessment': 'performingComprehensiveAssessment',
        'medication administration': 'medicationAdministration',
        'performing cpr adult': 'performingCPRAdult',
        'mechanical cpr device': 'mechanicalCPRDevice',
        'defibrillation automated or semi-automated': 'defibrillationAuto',
        'mechanical patient restraint': 'mechanicalPatientRestraint',
        'performing complicated uncomplicated delivery': 'performingComplicatedDelivery',
        'ventilating a pediatric patient with a bvm': 'ventilatingPediatricBVM',
        'ventilating a neonate patient with a bvm': 'ventilatingNeonateBVM',
        'performing cpr pediatric': 'performingCPRPediatric',
        'performing cpr neonate': 'performingCPRNeonate',
        'performing fbao infant': 'performingFBAOInfant',
        'pediatric restraint device for stretcher': 'pediatricRestraintDevice',
        'applying a cervical collar lsb': 'applyingCervicalCollarLSB',
        'performing spinal motion restriction': 'performingSpinalMotionRestriction',
        'hemorrhage control and shock management': 'hemorrhageControlShockManagement',
        'dressing and bandaging a soft tissue injury': 'dressingBandagingSoftTissue',
        'packing a bleeding wound': 'packingBleedingWound',
        'applying an occlusive dressing to an open wound to the thorax': 'applyingOcclusiveDressingThorax',
        'stabilizing an impaled object': 'stabilizingImpaledObject',
        'eye irrigation': 'eyeIrrigation',
        'splinting a suspected long bone injury': 'splintingLongBoneInjury',
        'splinting a suspected joint injury': 'splintingJointInjury',
        'application of a traction splint': 'applicationTractionSplint',
      },
      labIsolatedSkills: {
        'lifting and transferring a patient to a stretcher': 'liftingTransferringPatientStretcher',
        'inserting an opa': 'insertingOPALab',
        'inserting a npa': 'insertingNPALab',
        'performing oral suctioning': 'performingOralSuctioningLab',
        'performing nasal suctioning': 'performingNasalSuctioning',
        'performing fbao adult': 'performingFBAOAdultLab',
        'mouth to mask ventilation': 'mouthToMaskVentilation',
        'mask to stoma ventilation': 'maskToStomaVentilation',
        'ventilating an adult patient with bvm': 'ventilatingAdultBVMLab',
        'ventilating an adult patient with bvm two-rescuer': 'ventilatingAdultBVMTwoRescuer',
        'fropvd ventilation': 'fropvdVentilation',
        'application of automatic transport ventilator': 'applicationAutomaticTransportVentilatorLab',
        'application of cpap': 'applicationCPAPLab',
        'administration of humidified oxygen': 'administrationHumidifiedOxygen',
        'administering oxygen by nasal cannula': 'administeringOxygenNasalCanlulaLab',
        'administering oxygen by non-rebreather': 'administeringOxygenNonRebreatherLab',
        'administering oxygen by partial-rebreather': 'administeringOxygenPartialRebreather',
        'administering oxygen by venturi mask': 'administeringOxygenVenturiMask',
        'assessment of breathing and breath sounds': 'assessmentBreathingBreathSounds',
        'assessment of pulses': 'assessmentPulses',
        'assessment of skin signs': 'assessmentSkinSigns',
        'assessment of capillary refill': 'assessmentCapillaryRefill',
        'application of cardiac monitor': 'applicationCardiacMonitor',
        'cardiac monitoring 12-lead ecg acquistion and transmission': 'cardiacMonitoring12LeadLab',
        'assessment of pulse oximetry': 'assessmentPulseOximetry',
        'assessment of pupillary status': 'assessmentPupillaryStatus',
        'assessing blood pressure by auscultation': 'assessingBloodPressureAuscultation',
        'assessing blood pressure by palpation': 'assessingBloodPressurePalpation',
        'assessment of blood glucose levels': 'assessmentBloodGlucoseLevels',
        'rapid primary assessment': 'rapidPrimaryAssessment',
        'adult geriatric medical patient assessment': 'adultGeriatricMedicalPatientAssessment',
        'adult geriatric trauma patient assessment': 'adultGeriatricTraumaPatientAssessment',
        'performing a comprehensive physicial assessment': 'performingComprehensiveAssessmentLab',
        'radio transmission': 'radioTransmission',
        'administering sublingual mucosal medication': 'administeringSublingual',
        'administering medication via metered-dose inhaler': 'administeringMDI',
        'administering medication via metered-dose inhaler with a spacer': 'administeringMDISpacer',
        'administering nebulized medications': 'administeringNebulized',
        'administering approved otc medications': 'administeringOTCMedications',
        'administering oral glucose': 'administeringOralGlucose',
        'administering epipen': 'administeringEpiPen',
        'administering prefilled intranasal medication': 'administeringIntranasal',
        'administering nalaxone': 'administeringNaloxone',
        'management of difficulty breathing': 'managementDifficultyBreathing',
        'managing an allergic reaction': 'managingAllergicReaction',
        'managing chest pain': 'managingChestPain',
        'performing cpr adult': 'performingCPRAdultLab',
        'mechanical cpr device': 'mechanicalCPRDeviceLab',
        'defibrillation automated or semi-automated': 'defibrillationAutoLab',
        'management of diabetic emergency': 'managementDiabeticEmergency',
        'mechanical patient restraint': 'mechanicalPatientRestraintLab',
        'performing complicated uncomplicated childbirth': 'performingComplicatedChildbirth',
        'ventilating a pediatric patient with a bvm': 'ventilatingPediatricBVMLab',
        'ventilating a neonate patient with a bvm': 'ventilatingNeonateBVMLab',
        'performing cpr pediatric': 'performingCPRPediatricLab',
        'performing cpr neonate': 'performingCPRNeonateLab',
        'performing fbao infant': 'performingFBAOInfantLab',
        'pediatric trauma assessment': 'pediatricTraumaAssessment',
        'pediatric medical assessment': 'pediatricMedicalAssessment',
        'pediatric patient inserting an opa': 'pediatricPatientOPA',
        'pediatric patient inserting an npa': 'pediatricPatientNPA',
        'pediatric respiratory compromise': 'pediatricRespiratoryCompromise',
        'pediatric ventilatory management': 'pediatricVentilatoryManagement',
        'pediatric restraining system for stretcher': 'pediatricRestrainingSystem',
        'applying a cervical collar lsb': 'applyingCervicalCollarLSBLab',
        'performing spinal motion restriction': 'performingSpinalMotionRestrictionLab',
        'immobilization of a seated patient with a ked': 'immobilizationSeatedPatientKED',
        'immobilizing a standing patient-3 rescuer': 'immobilizingStandingPatient3Rescuer',
        'rapid extrication': 'rapidExtrication',
        'selective spinal immobilization': 'selectiveSpinalImmobilization',
        'hemorrhage control and shock management': 'hemorrhageControlShockManagementLab',
        'dressing and bandaging a soft tissue injury': 'dressingBandagingSoftTissueLab',
        'packing a bleeding wound': 'packingBleedingWoundLab',
        'managing burns': 'managingBurns',
        'electrical burns and lightning injuries': 'electricalBurnsLightningInjuries',
        'applying a dressing to an abdominal evisceration': 'applyingDressingAbdominalEvisceration',
        'applying an occlusive dressing to an open wound to the thorax': 'applyingOcclusiveDressingThoraxLab',
        'stabilizing an impaled object': 'stabilizingImpaledObjectLab',
        'impaled object in the eye': 'impaledObjectEye',
        'eye irrigation': 'eyeIrrigationLab',
        'splinting a suspected long bone injury': 'splintingLongBoneInjuryLab',
        'splinting a suspected joint injury': 'splintingJointInjuryLab',
        'immobilized knee injury in straight position': 'immobilizedKneeInjuryStraight',
        'rigid splint for hip injury': 'rigidSplintHipInjury',
        'application of a traction splint': 'applicationTractionSplintLab',
        'partial face helmet removal': 'partialFaceHelmetRemoval',
        'full face helmet removal': 'fullFaceHelmetRemoval',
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
      },
      labOptionalSkills: {
        'donning doffing of ppe gown gloves mask goggles face shield': 'donningDoffingPPE',
        'long spine board diamond carry': 'longSpineBoardDiamondCarry',
        'direct ground lift': 'directGroundLift',
        'scoop stretcher': 'scoopStretcher',
        'stair chair': 'stairChair',
        'stretcher operations manual automatic': 'stretcherOperationsManualAutomatic',
        'lifting and transferring a patient to a stretcher': 'liftingTransferringPatientStretcherOpt',
        'powerlift': 'powerlift',
        'moving a patient using the drawsheet method': 'movingPatientDrawsheetMethod',
        'transfer a patient to a hospital stretcher': 'transferPatientHospitalStretcher',
        'positioning patient from prone to supine': 'positioningPatientProneSupine',
        'basic airway maneuvers head-tilt chin-lift and jaw-thrust': 'basicAirwayManeuvers',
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
      fieldAmbulance: 10,
      fieldMFR: 10,
      clinical: 10,
      totalHours: 30,
      pediatric: 10,
      adult: 20,
      geriatric: 10,
      totalAssessments: 40,
      vitalSigns: 10,
      transports: 10,
      gemsisPCRs: 10,
      insertingOPA: 5,
      insertingNPA: 5,
      performingOralSuctioning: 5,
      performingFBAOAdult: 3,
      ventilatingAdultBVM: 8,
      applicationAutomaticTransportVentilator: 3,
      applicationCPAP: 3,
      administeringOxygenNasalCannula: 5,
      administeringOxygenNonRebreather: 5,
      cardiacMonitoring12Lead: 5,
      performingComprehensiveAssessment: 10,
      medicationAdministration: 8,
      performingCPRAdult: 5,
      mechanicalCPRDevice: 3,
      defibrillationAuto: 5,
      mechanicalPatientRestraint: 3,
      performingComplicatedDelivery: 2,
      ventilatingPediatricBVM: 5,
      ventilatingNeonateBVM: 3,
      performingCPRPediatric: 3,
      performingCPRNeonate: 2,
      performingFBAOInfant: 3,
      pediatricRestraintDevice: 2,
      applyingCervicalCollarLSB: 8,
      performingSpinalMotionRestriction: 8,
      hemorrhageControlShockManagement: 8,
      dressingBandagingSoftTissue: 8,
      packingBleedingWound: 5,
      applyingOcclusiveDressingThorax: 5,
      stabilizingImpaledObject: 5,
      eyeIrrigation: 3,
      splintingLongBoneInjury: 8,
      splintingJointInjury: 8,
      applicationTractionSplint: 5,
      // Continue with all default values...
      liftingTransferringPatientStretcher: 5,
      insertingOPALab: 5,
      insertingNPALab: 5,
      performingOralSuctioningLab: 5,
      performingNasalSuctioning: 3,
      performingFBAOAdultLab: 3,
      mouthToMaskVentilation: 3,
      maskToStomaVentilation: 2,
      ventilatingAdultBVMLab: 5,
      ventilatingAdultBVMTwoRescuer: 5,
      fropvdVentilation: 3,
      applicationAutomaticTransportVentilatorLab: 3,
      applicationCPAPLab: 3,
      administrationHumidifiedOxygen: 3,
      administeringOxygenNasalCanlulaLab: 3,
      administeringOxygenNonRebreatherLab: 3,
      administeringOxygenPartialRebreather: 3,
      administeringOxygenVenturiMask: 3,
      assessmentBreathingBreathSounds: 5,
      assessmentPulses: 5,
      assessmentSkinSigns: 5,
      assessmentCapillaryRefill: 5,
      applicationCardiacMonitor: 5,
      cardiacMonitoring12LeadLab: 5,
      assessmentPulseOximetry: 5,
      assessmentPupillaryStatus: 5,
      assessingBloodPressureAuscultation: 8,
      assessingBloodPressurePalpation: 8,
      assessmentBloodGlucoseLevels: 5,
      rapidPrimaryAssessment: 10,
      adultGeriatricMedicalPatientAssessment: 8,
      adultGeriatricTraumaPatientAssessment: 8,
      performingComprehensiveAssessmentLab: 10,
      radioTransmission: 5,
      administeringSublingual: 5,
      administeringMDI: 5,
      administeringMDISpacer: 5,
      administeringNebulized: 5,
      administeringOTCMedications: 5,
      administeringOralGlucose: 3,
      administeringEpiPen: 3,
      administeringIntranasal: 5,
      administeringNaloxone: 3,
      managementDifficultyBreathing: 5,
      managingAllergicReaction: 3,
      managingChestPain: 5,
      performingCPRAdultLab: 5,
      mechanicalCPRDeviceLab: 3,
      defibrillationAutoLab: 5,
      managementDiabeticEmergency: 3,
      mechanicalPatientRestraintLab: 3,
      performingComplicatedChildbirth: 2,
      ventilatingPediatricBVMLab: 5,
      ventilatingNeonateBVMLab: 3,
      performingCPRPediatricLab: 3,
      performingCPRNeonateLab: 2,
      performingFBAOInfantLab: 3,
      pediatricTraumaAssessment: 5,
      pediatricMedicalAssessment: 5,
      pediatricPatientOPA: 3,
      pediatricPatientNPA: 3,
      pediatricRespiratoryCompromise: 5,
      pediatricVentilatoryManagement: 5,
      pediatricRestrainingSystem: 2,
      applyingCervicalCollarLSBLab: 8,
      performingSpinalMotionRestrictionLab: 8,
      immobilizationSeatedPatientKED: 5,
      immobilizingStandingPatient3Rescuer: 5,
      rapidExtrication: 5,
      selectiveSpinalImmobilization: 5,
      hemorrhageControlShockManagementLab: 8,
      dressingBandagingSoftTissueLab: 8,
      packingBleedingWoundLab: 5,
      managingBurns: 5,
      electricalBurnsLightningInjuries: 3,
      applyingDressingAbdominalEvisceration: 3,
      applyingOcclusiveDressingThoraxLab: 5,
      stabilizingImpaledObjectLab: 5,
      impaledObjectEye: 2,
      eyeIrrigationLab: 3,
      splintingLongBoneInjuryLab: 8,
      splintingJointInjuryLab: 8,
      immobilizedKneeInjuryStraight: 5,
      rigidSplintHipInjury: 3,
      applicationTractionSplintLab: 5,
      partialFaceHelmetRemoval: 2,
      fullFaceHelmetRemoval: 2,
      pediatricRespiratory: 2,
      pediatricMedical: 2,
      pediatricTrauma: 2,
      adultCardiac: 3,
      adultMedical: 3,
      adultTrauma: 3,
      geriatricCardiac: 2,
      geriatricMedical: 2,
      geriatricTrauma: 2,
      donningDoffingPPE: 10,
      longSpineBoardDiamondCarry: 5,
      directGroundLift: 5,
      scoopStretcher: 5,
      stairChair: 5,
      stretcherOperationsManualAutomatic: 5,
      liftingTransferringPatientStretcherOpt: 5,
      powerlift: 3,
      movingPatientDrawsheetMethod: 5,
      transferPatientHospitalStretcher: 5,
      positioningPatientProneSupine: 3,
      basicAirwayManeuvers: 8,
    });
    
    toast({
      title: "Reset Complete",
      description: "All EMT requirements have been reset to default values.",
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
        { category: 'pathology', subcategory: 'vital signs', requiredTotal: requiredTotals.vitalSigns },
        { category: 'pathology', subcategory: 'transports', requiredTotal: requiredTotals.transports },
        { category: 'pathology', subcategory: 'gemsis elite pcrs', requiredTotal: requiredTotals.gemsisPCRs }
      );

      // Skills (Primary EMT Skills)
      requirements.push(
        { category: 'skills', subcategory: 'inserting an opa', requiredTotal: requiredTotals.insertingOPA },
        { category: 'skills', subcategory: 'inserting a npa', requiredTotal: requiredTotals.insertingNPA },
        { category: 'skills', subcategory: 'performing oral suctioning', requiredTotal: requiredTotals.performingOralSuctioning },
        { category: 'skills', subcategory: 'performing fbao adult', requiredTotal: requiredTotals.performingFBAOAdult },
        { category: 'skills', subcategory: 'ventilating an adult patient with a bvm', requiredTotal: requiredTotals.ventilatingAdultBVM },
        { category: 'skills', subcategory: 'application of automatic transport ventilator', requiredTotal: requiredTotals.applicationAutomaticTransportVentilator },
        { category: 'skills', subcategory: 'application of cpap', requiredTotal: requiredTotals.applicationCPAP },
        { category: 'skills', subcategory: 'administering oxygen by nasal cannula', requiredTotal: requiredTotals.administeringOxygenNasalCannula },
        { category: 'skills', subcategory: 'administering oxygen by non-rebreather', requiredTotal: requiredTotals.administeringOxygenNonRebreather },
        { category: 'skills', subcategory: 'cardiac monitoring 12-lead ecg acquisition and transmission', requiredTotal: requiredTotals.cardiacMonitoring12Lead },
        { category: 'skills', subcategory: 'performing a comprehensive physicial assessment', requiredTotal: requiredTotals.performingComprehensiveAssessment },
        { category: 'skills', subcategory: 'medication administration', requiredTotal: requiredTotals.medicationAdministration },
        { category: 'skills', subcategory: 'performing cpr adult', requiredTotal: requiredTotals.performingCPRAdult },
        { category: 'skills', subcategory: 'mechanical cpr device', requiredTotal: requiredTotals.mechanicalCPRDevice },
        { category: 'skills', subcategory: 'defibrillation automated or semi-automated', requiredTotal: requiredTotals.defibrillationAuto },
        { category: 'skills', subcategory: 'mechanical patient restraint', requiredTotal: requiredTotals.mechanicalPatientRestraint },
        { category: 'skills', subcategory: 'performing complicated uncomplicated delivery', requiredTotal: requiredTotals.performingComplicatedDelivery },
        { category: 'skills', subcategory: 'ventilating a pediatric patient with a bvm', requiredTotal: requiredTotals.ventilatingPediatricBVM },
        { category: 'skills', subcategory: 'ventilating a neonate patient with a bvm', requiredTotal: requiredTotals.ventilatingNeonateBVM },
        { category: 'skills', subcategory: 'performing cpr pediatric', requiredTotal: requiredTotals.performingCPRPediatric },
        { category: 'skills', subcategory: 'performing cpr neonate', requiredTotal: requiredTotals.performingCPRNeonate },
        { category: 'skills', subcategory: 'performing fbao infant', requiredTotal: requiredTotals.performingFBAOInfant },
        { category: 'skills', subcategory: 'pediatric restraint device for stretcher', requiredTotal: requiredTotals.pediatricRestraintDevice },
        { category: 'skills', subcategory: 'applying a cervical collar lsb', requiredTotal: requiredTotals.applyingCervicalCollarLSB },
        { category: 'skills', subcategory: 'performing spinal motion restriction', requiredTotal: requiredTotals.performingSpinalMotionRestriction },
        { category: 'skills', subcategory: 'hemorrhage control and shock management', requiredTotal: requiredTotals.hemorrhageControlShockManagement },
        { category: 'skills', subcategory: 'dressing and bandaging a soft tissue injury', requiredTotal: requiredTotals.dressingBandagingSoftTissue },
        { category: 'skills', subcategory: 'packing a bleeding wound', requiredTotal: requiredTotals.packingBleedingWound },
        { category: 'skills', subcategory: 'applying an occlusive dressing to an open wound to the thorax', requiredTotal: requiredTotals.applyingOcclusiveDressingThorax },
        { category: 'skills', subcategory: 'stabilizing an impaled object', requiredTotal: requiredTotals.stabilizingImpaledObject },
        { category: 'skills', subcategory: 'eye irrigation', requiredTotal: requiredTotals.eyeIrrigation },
        { category: 'skills', subcategory: 'splinting a suspected long bone injury', requiredTotal: requiredTotals.splintingLongBoneInjury },
        { category: 'skills', subcategory: 'splinting a suspected joint injury', requiredTotal: requiredTotals.splintingJointInjury },
        { category: 'skills', subcategory: 'application of a traction splint', requiredTotal: requiredTotals.applicationTractionSplint }
      );

      // Lab: Isolated Skills
      Object.entries({
        'lifting and transferring a patient to a stretcher': requiredTotals.liftingTransferringPatientStretcher,
        'inserting an opa': requiredTotals.insertingOPALab,
        'inserting a npa': requiredTotals.insertingNPALab,
        'performing oral suctioning': requiredTotals.performingOralSuctioningLab,
        'performing nasal suctioning': requiredTotals.performingNasalSuctioning,
        'performing fbao adult': requiredTotals.performingFBAOAdultLab,
        'mouth to mask ventilation': requiredTotals.mouthToMaskVentilation,
        'mask to stoma ventilation': requiredTotals.maskToStomaVentilation,
        'ventilating an adult patient with bvm': requiredTotals.ventilatingAdultBVMLab,
        'ventilating an adult patient with bvm two-rescuer': requiredTotals.ventilatingAdultBVMTwoRescuer,
        'fropvd ventilation': requiredTotals.fropvdVentilation,
        'application of automatic transport ventilator': requiredTotals.applicationAutomaticTransportVentilatorLab,
        'application of cpap': requiredTotals.applicationCPAPLab,
        'administration of humidified oxygen': requiredTotals.administrationHumidifiedOxygen,
        'administering oxygen by nasal cannula': requiredTotals.administeringOxygenNasalCanlulaLab,
        'administering oxygen by non-rebreather': requiredTotals.administeringOxygenNonRebreatherLab,
        'administering oxygen by partial-rebreather': requiredTotals.administeringOxygenPartialRebreather,
        'administering oxygen by venturi mask': requiredTotals.administeringOxygenVenturiMask,
        'assessment of breathing and breath sounds': requiredTotals.assessmentBreathingBreathSounds,
        'assessment of pulses': requiredTotals.assessmentPulses,
        'assessment of skin signs': requiredTotals.assessmentSkinSigns,
        'assessment of capillary refill': requiredTotals.assessmentCapillaryRefill,
        'application of cardiac monitor': requiredTotals.applicationCardiacMonitor,
        'cardiac monitoring 12-lead ecg acquistion and transmission': requiredTotals.cardiacMonitoring12LeadLab,
        'assessment of pulse oximetry': requiredTotals.assessmentPulseOximetry,
        'assessment of pupillary status': requiredTotals.assessmentPupillaryStatus,
        'assessing blood pressure by auscultation': requiredTotals.assessingBloodPressureAuscultation,
        'assessing blood pressure by palpation': requiredTotals.assessingBloodPressurePalpation,
        'assessment of blood glucose levels': requiredTotals.assessmentBloodGlucoseLevels,
        'rapid primary assessment': requiredTotals.rapidPrimaryAssessment,
        'adult geriatric medical patient assessment': requiredTotals.adultGeriatricMedicalPatientAssessment,
        'adult geriatric trauma patient assessment': requiredTotals.adultGeriatricTraumaPatientAssessment,
        'performing a comprehensive physicial assessment': requiredTotals.performingComprehensiveAssessmentLab,
        'radio transmission': requiredTotals.radioTransmission,
        'administering sublingual mucosal medication': requiredTotals.administeringSublingual,
        'administering medication via metered-dose inhaler': requiredTotals.administeringMDI,
        'administering medication via metered-dose inhaler with a spacer': requiredTotals.administeringMDISpacer,
        'administering nebulized medications': requiredTotals.administeringNebulized,
        'administering approved otc medications': requiredTotals.administeringOTCMedications,
        'administering oral glucose': requiredTotals.administeringOralGlucose,
        'administering epipen': requiredTotals.administeringEpiPen,
        'administering prefilled intranasal medication': requiredTotals.administeringIntranasal,
        'administering nalaxone': requiredTotals.administeringNaloxone,
        'management of difficulty breathing': requiredTotals.managementDifficultyBreathing,
        'managing an allergic reaction': requiredTotals.managingAllergicReaction,
        'managing chest pain': requiredTotals.managingChestPain,
        'performing cpr adult': requiredTotals.performingCPRAdultLab,
        'mechanical cpr device': requiredTotals.mechanicalCPRDeviceLab,
        'defibrillation automated or semi-automated': requiredTotals.defibrillationAutoLab,
        'management of diabetic emergency': requiredTotals.managementDiabeticEmergency,
        'mechanical patient restraint': requiredTotals.mechanicalPatientRestraintLab,
        'performing complicated uncomplicated childbirth': requiredTotals.performingComplicatedChildbirth,
        'ventilating a pediatric patient with a bvm': requiredTotals.ventilatingPediatricBVMLab,
        'ventilating a neonate patient with a bvm': requiredTotals.ventilatingNeonateBVMLab,
        'performing cpr pediatric': requiredTotals.performingCPRPediatricLab,
        'performing cpr neonate': requiredTotals.performingCPRNeonateLab,
        'performing fbao infant': requiredTotals.performingFBAOInfantLab,
        'pediatric trauma assessment': requiredTotals.pediatricTraumaAssessment,
        'pediatric medical assessment': requiredTotals.pediatricMedicalAssessment,
        'pediatric patient inserting an opa': requiredTotals.pediatricPatientOPA,
        'pediatric patient inserting an npa': requiredTotals.pediatricPatientNPA,
        'pediatric respiratory compromise': requiredTotals.pediatricRespiratoryCompromise,
        'pediatric ventilatory management': requiredTotals.pediatricVentilatoryManagement,
        'pediatric restraining system for stretcher': requiredTotals.pediatricRestrainingSystem,
        'applying a cervical collar lsb': requiredTotals.applyingCervicalCollarLSBLab,
        'performing spinal motion restriction': requiredTotals.performingSpinalMotionRestrictionLab,
        'immobilization of a seated patient with a ked': requiredTotals.immobilizationSeatedPatientKED,
        'immobilizing a standing patient-3 rescuer': requiredTotals.immobilizingStandingPatient3Rescuer,
        'rapid extrication': requiredTotals.rapidExtrication,
        'selective spinal immobilization': requiredTotals.selectiveSpinalImmobilization,
        'hemorrhage control and shock management': requiredTotals.hemorrhageControlShockManagementLab,
        'dressing and bandaging a soft tissue injury': requiredTotals.dressingBandagingSoftTissueLab,
        'packing a bleeding wound': requiredTotals.packingBleedingWoundLab,
        'managing burns': requiredTotals.managingBurns,
        'electrical burns and lightning injuries': requiredTotals.electricalBurnsLightningInjuries,
        'applying a dressing to an abdominal evisceration': requiredTotals.applyingDressingAbdominalEvisceration,
        'applying an occlusive dressing to an open wound to the thorax': requiredTotals.applyingOcclusiveDressingThoraxLab,
        'stabilizing an impaled object': requiredTotals.stabilizingImpaledObjectLab,
        'impaled object in the eye': requiredTotals.impaledObjectEye,
        'eye irrigation': requiredTotals.eyeIrrigationLab,
        'splinting a suspected long bone injury': requiredTotals.splintingLongBoneInjuryLab,
        'splinting a suspected joint injury': requiredTotals.splintingJointInjuryLab,
        'immobilized knee injury in straight position': requiredTotals.immobilizedKneeInjuryStraight,
        'rigid splint for hip injury': requiredTotals.rigidSplintHipInjury,
        'application of a traction splint': requiredTotals.applicationTractionSplintLab,
        'partial face helmet removal': requiredTotals.partialFaceHelmetRemoval,
        'full face helmet removal': requiredTotals.fullFaceHelmetRemoval,
      }).forEach(([subcategory, total]) => {
        requirements.push({ category: 'labIsolatedSkills', subcategory, requiredTotal: total });
      });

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
        { category: 'labSimulations', subcategory: 'geriatric trauma', requiredTotal: requiredTotals.geriatricTrauma }
      );

      // Lab: Optional Skills
      requirements.push(
        { category: 'labOptionalSkills', subcategory: 'donning doffing of ppe gown gloves mask goggles face shield', requiredTotal: requiredTotals.donningDoffingPPE },
        { category: 'labOptionalSkills', subcategory: 'long spine board diamond carry', requiredTotal: requiredTotals.longSpineBoardDiamondCarry },
        { category: 'labOptionalSkills', subcategory: 'direct ground lift', requiredTotal: requiredTotals.directGroundLift },
        { category: 'labOptionalSkills', subcategory: 'scoop stretcher', requiredTotal: requiredTotals.scoopStretcher },
        { category: 'labOptionalSkills', subcategory: 'stair chair', requiredTotal: requiredTotals.stairChair },
        { category: 'labOptionalSkills', subcategory: 'stretcher operations manual automatic', requiredTotal: requiredTotals.stretcherOperationsManualAutomatic },
        { category: 'labOptionalSkills', subcategory: 'lifting and transferring a patient to a stretcher', requiredTotal: requiredTotals.liftingTransferringPatientStretcherOpt },
        { category: 'labOptionalSkills', subcategory: 'powerlift', requiredTotal: requiredTotals.powerlift },
        { category: 'labOptionalSkills', subcategory: 'moving a patient using the drawsheet method', requiredTotal: requiredTotals.movingPatientDrawsheetMethod },
        { category: 'labOptionalSkills', subcategory: 'transfer a patient to a hospital stretcher', requiredTotal: requiredTotals.transferPatientHospitalStretcher },
        { category: 'labOptionalSkills', subcategory: 'positioning patient from prone to supine', requiredTotal: requiredTotals.positioningPatientProneSupine },
        { category: 'labOptionalSkills', subcategory: 'basic airway maneuvers head-tilt chin-lift and jaw-thrust', requiredTotal: requiredTotals.basicAirwayManeuvers }
      );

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

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            EMT Clinical and Lab Requirements Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="hours" className="w-full">
            <TabsList className="grid w-full grid-cols-7">
              <TabsTrigger value="hours">Hours</TabsTrigger>
              <TabsTrigger value="age">By Age</TabsTrigger>
              <TabsTrigger value="pathology">By Pathology</TabsTrigger>
              <TabsTrigger value="skills">Skills</TabsTrigger>
              <TabsTrigger value="labSkills">Lab Skills</TabsTrigger>
              <TabsTrigger value="labSims">Lab Sims</TabsTrigger>
              <TabsTrigger value="optionalSkills">Optional Skills</TabsTrigger>
            </TabsList>
            
            <TabsContent value="hours" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-gray-900">Clinical Hours Requirements</h4>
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
                      value={requiredTotals[item.key]}
                      onChange={(e) => updateRequiredTotal(item.key, e.target.value)}
                      className="w-full"
                    />
                  </div>
                ))}
              </div>
            </TabsContent>
            
            <TabsContent value="skills" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-gray-900">Core EMT Skills Requirements</h4>
              <div className="grid grid-cols-2 gap-4 max-h-96 overflow-y-auto">
                {[
                  { key: "insertingOPA" as const, label: "Inserting an OPA" },
                  { key: "insertingNPA" as const, label: "Inserting a NPA" },
                  { key: "performingOralSuctioning" as const, label: "Performing Oral Suctioning" },
                  { key: "performingFBAOAdult" as const, label: "Performing FBAO: Adult" },
                  { key: "ventilatingAdultBVM" as const, label: "Ventilating an Adult Patient with a BVM" },
                  { key: "applicationAutomaticTransportVentilator" as const, label: "Application of Automatic Transport Ventilator" },
                  { key: "applicationCPAP" as const, label: "Application of CPAP" },
                  { key: "administeringOxygenNasalCannula" as const, label: "Administering Oxygen by Nasal Cannula" },
                  { key: "administeringOxygenNonRebreather" as const, label: "Administering Oxygen by Non-Rebreather" },
                  { key: "cardiacMonitoring12Lead" as const, label: "Cardiac Monitoring: 12-lead ECG Acquisition and Transmission" },
                  { key: "performingComprehensiveAssessment" as const, label: "Performing a Comprehensive Physical Assessment" },
                  { key: "medicationAdministration" as const, label: "Medication Administration (Aerosol/Nebulized, Inhaled, IM, IN, SL, Oral)" },
                  { key: "performingCPRAdult" as const, label: "Performing CPR: Adult" },
                  { key: "mechanicalCPRDevice" as const, label: "Mechanical CPR Device" },
                  { key: "defibrillationAuto" as const, label: "Defibrillation: Automated or Semi-Automated" },
                  { key: "mechanicalPatientRestraint" as const, label: "Mechanical Patient Restraint" },
                  { key: "performingComplicatedDelivery" as const, label: "Performing Complicated/Uncomplicated Delivery" },
                  { key: "ventilatingPediatricBVM" as const, label: "Ventilating a Pediatric Patient with a BVM" },
                  { key: "ventilatingNeonateBVM" as const, label: "Ventilating a Neonate Patient with a BVM" },
                  { key: "performingCPRPediatric" as const, label: "Performing CPR: Pediatric" },
                  { key: "performingCPRNeonate" as const, label: "Performing CPR: Neonate" },
                  { key: "performingFBAOInfant" as const, label: "Performing FBAO: Infant" },
                  { key: "pediatricRestraintDevice" as const, label: "Pediatric Restraint Device for Stretcher" },
                  { key: "applyingCervicalCollarLSB" as const, label: "Applying a Cervical Collar & LSB" },
                  { key: "performingSpinalMotionRestriction" as const, label: "Performing Spinal Motion Restriction" },
                  { key: "hemorrhageControlShockManagement" as const, label: "Hemorrhage Control and Shock Management" },
                  { key: "dressingBandagingSoftTissue" as const, label: "Dressing and Bandaging a Soft Tissue Injury" },
                  { key: "packingBleedingWound" as const, label: "Packing a Bleeding Wound" },
                  { key: "applyingOcclusiveDressingThorax" as const, label: "Applying an Occlusive Dressing to an Open Wound to the Thorax" },
                  { key: "stabilizingImpaledObject" as const, label: "Stabilizing an Impaled Object" },
                  { key: "eyeIrrigation" as const, label: "Eye Irrigation" },
                  { key: "splintingLongBoneInjury" as const, label: "Splinting a Suspected Long Bone Injury" },
                  { key: "splintingJointInjury" as const, label: "Splinting a Suspected Joint Injury" },
                  { key: "applicationTractionSplint" as const, label: "Application of a Traction Splint" }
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
              <div className="text-sm text-gray-600 mb-4">Comprehensive EMT laboratory skills training requirements</div>
              <div className="grid grid-cols-2 gap-4 max-h-96 overflow-y-auto">
                {[
                  { key: "liftingTransferringPatientStretcher" as const, label: "Lifting and Transferring a Patient to a Stretcher" },
                  { key: "insertingOPALab" as const, label: "Inserting an OPA" },
                  { key: "insertingNPALab" as const, label: "Inserting an NPA" },
                  { key: "performingOralSuctioningLab" as const, label: "Performing Oral Suctioning" },
                  { key: "performingNasalSuctioning" as const, label: "Performing Nasal Suctioning" },
                  { key: "performingFBAOAdultLab" as const, label: "Performing FBAO: Adult" },
                  { key: "mouthToMaskVentilation" as const, label: "Mouth to Mask Ventilation" },
                  { key: "maskToStomaVentilation" as const, label: "Mask to Stoma Ventilation" },
                  { key: "ventilatingAdultBVMLab" as const, label: "Ventilating an Adult Patient with BVM" },
                  { key: "ventilatingAdultBVMTwoRescuer" as const, label: "Ventilating an Adult Patient with BVM (Two-Rescuer)" },
                  { key: "fropvdVentilation" as const, label: "FROPVD Ventilation" },
                  { key: "applicationAutomaticTransportVentilatorLab" as const, label: "Application of Automatic Transport Ventilator" },
                  { key: "applicationCPAPLab" as const, label: "Application of CPAP" },
                  { key: "administrationHumidifiedOxygen" as const, label: "Administration of Humidified Oxygen" },
                  { key: "administeringOxygenNasalCanlulaLab" as const, label: "Administering Oxygen by Nasal Cannula" },
                  { key: "administeringOxygenNonRebreatherLab" as const, label: "Administering Oxygen by Non-Rebreather" },
                  { key: "administeringOxygenPartialRebreather" as const, label: "Administering Oxygen by Partial-Rebreather" },
                  { key: "administeringOxygenVenturiMask" as const, label: "Administering Oxygen by Venturi Mask" },
                  { key: "assessmentBreathingBreathSounds" as const, label: "Assessment of Breathing and Breath Sounds" },
                  { key: "assessmentPulses" as const, label: "Assessment of Pulses" },
                  { key: "assessmentSkinSigns" as const, label: "Assessment of Skin Signs" },
                  { key: "assessmentCapillaryRefill" as const, label: "Assessment of Capillary Refill" },
                  { key: "applicationCardiacMonitor" as const, label: "Application of Cardiac Monitor" },
                  { key: "cardiacMonitoring12LeadLab" as const, label: "Cardiac Monitoring: 12-lead ECG Acquisition and Transmission" },
                  { key: "assessmentPulseOximetry" as const, label: "Assessment of Pulse Oximetry" },
                  { key: "assessmentPupillaryStatus" as const, label: "Assessment of Pupillary Status" },
                  { key: "assessingBloodPressureAuscultation" as const, label: "Assessing Blood Pressure by Auscultation" },
                  { key: "assessingBloodPressurePalpation" as const, label: "Assessing Blood Pressure by Palpation" },
                  { key: "assessmentBloodGlucoseLevels" as const, label: "Assessment of Blood Glucose Levels" },
                  { key: "rapidPrimaryAssessment" as const, label: "Rapid Primary Assessment" },
                  { key: "adultGeriatricMedicalPatientAssessment" as const, label: "Adult/Geriatric Medical Patient Assessment" },
                  { key: "adultGeriatricTraumaPatientAssessment" as const, label: "Adult/Geriatric Trauma Patient Assessment" },
                  { key: "performingComprehensiveAssessmentLab" as const, label: "Performing a Comprehensive Physical Assessment (Vitals, SPO2, Glucose)" },
                  { key: "radioTransmission" as const, label: "Radio Transmission" }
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
                  { key: "geriatricTrauma" as const, label: "Geriatric: Trauma" }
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
            
            <TabsContent value="optionalSkills" className="space-y-4 mt-6">
              <h4 className="text-lg font-medium text-gray-900">Lab: Optional Skills Requirements</h4>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "donningDoffingPPE" as const, label: "Donning & Doffing of PPE (Gown, Gloves, Mask & Goggles/Face Shield)" },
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
                  { key: "basicAirwayManeuvers" as const, label: "Basic Airway Maneuvers (Head-Tilt, Chin-Lift and Jaw-Thrust)" }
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