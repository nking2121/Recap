import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Save, RotateCcw, FlaskConical, Activity, BookOpen, Clock, Users, Stethoscope, Award, Heart, Truck, Syringe, Wrench, Monitor, Zap, Settings } from "lucide-react";

interface RequirementsManagementProps {
  cohortId: string;
  cohortLevel: string;
  cohortName: string;
}

// Define a comprehensive type for all possible requirement fields
type RequirementTotals = {
  [key: string]: number | undefined;
};

// RequirementItem component for setting requirements
interface RequirementItemProps {
  title: string;
  required: number;
  description: string;
  fieldKey: string;
  onChange: (key: string, value: string) => void;
}

const RequirementItem = ({ 
  title, 
  required, 
  fieldKey, 
  onChange, 
  description,
  disabled = false 
}: { 
  title: string; 
  required: number; 
  fieldKey: string; 
  onChange: (key: string, value: number) => void; 
  description: string;
  disabled?: boolean;
}) => (
  <div className={`space-y-2 ${disabled ? 'opacity-60' : ''}`}>
    <Label htmlFor={fieldKey} className={`text-sm font-medium ${disabled ? 'text-gray-500' : 'text-gray-700'}`}>
      {title}
      {disabled && <span className="ml-2 text-xs text-gray-400">(Read Only)</span>}
    </Label>
    <Input
      id={fieldKey}
      type="number"
      value={required}
      onChange={(e) => onChange(fieldKey, parseInt(e.target.value) || 0)}
      className={`w-full ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}`}
      disabled={disabled}
      title={disabled ? "Enable custom cohort requirements to edit this value" : description}
    />
    <p className={`text-xs ${disabled ? 'text-gray-400' : 'text-gray-500'}`}>{description}</p>
  </div>
);

export default function RequirementsManagement({ 
  cohortId, 
  cohortLevel, 
  cohortName 
}: RequirementsManagementProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // State for cohort-specific requirements
  const [useCustomRequirements, setUseCustomRequirements] = useState(false);
  const [customRequirementsEnabled, setCustomRequirementsEnabled] = useState(false);
  
  // Get the appropriate API endpoint based on cohort level
  const getApiEndpoint = () => {
    if (!cohortLevel) return '/api/paramedic-requirements';
    switch (cohortLevel.toLowerCase()) {
      case 'paramedic': return '/api/paramedic-requirements';
      case 'aemt': return '/api/aemt-requirements';
      case 'emt': return '/api/emt-requirements';
      case 'emr': return '/api/emr-requirements';
      default: return '/api/paramedic-requirements'; // Default fallback
    }
  };

  const apiEndpoint = getApiEndpoint();

  // Initialize requirements based on certification level
  const getInitialRequirements = (): RequirementTotals => {
    if (!cohortLevel) return {};
    switch (cohortLevel.toLowerCase()) {
      case 'paramedic':
        return {
          // Hours (corrected to match form field names)
          clinicalEmergencyDepartment: 70,
          clinicalICU: 50,
          clinicalLaborAndDelivery: 50,
          clinicalOther: 130,
          fieldMedFirstResponder: 150,
          fieldEMS: 300,
          capstoneFieldInternship: 250,
          emergencyDepartment: 70,
          icu: 50,
          laborAndDelivery: 50,
          psych: 0,
          medicalDirector: 0,
          other: 130,
          totalClinical: 300,
          totalField: 700,
          totalHours: 1000,
          
          // Patient Assessment by Age
          neonate: 10,
          infant: 15,
          toddler: 20,
          schoolAged: 25,
          adolescent: 30,
          adult: 100,
          geriatric: 50,
          totalPediatric: 85,
          totalPatients: 200,
          
          // Patient Assessment by Pathology
          cardiacArrest: 25,
          cardiacDysrhythmia: 30,
          cardiacPatho: 40,
          distressedNeonate: 10,
          neuroPatho: 35,
          obDeliveryNormal: 15,
          otherMedicalComplaint: 50,
          psychiatric: 20,
          respiratoryPatho: 45,
          trauma: 60,
          
          // Cardiac Skills
          chestCompressions: 50,
          defibrillation: 25,
          synchronizedCardioversion: 15,
          transcutaneousPacing: 10,
          
          // Airway Skills
          cricothyrotomy: 5,
          endotrachealIntubation: 40,
          endotrachealSuction: 30,
          supraglotticAirway: 25,
          fbaoRemovalMcgill: 15,
          needleDecompression: 10,
          waveformeCapnography: 35,
          ppvWithBvm: 50,
          
          // IV and Medication Admin Skills
          ivAccess: 75,
          ioAccess: 20,
          ivBolusMedication: 40,
          ivInfusionMedication: 30,
          imInjection: 25,
          intranasalMedication: 15,
          intraosseousMedication: 10,
          otherMedicationAdmin: 20,
          venousBloodSampling: 35,
          
          // Capstone
          successfulAlsTeamLeads: 0,
          gemsisElitePCRs: 0,
          
          // Lab: Isolated Skills - 21 Skills as specified
          establishingIntravenousAccess: 0,
          administeringIvInfusionMedication: 0,
          administeringIvBolusMedication: 0,
          administeringImInjection: 0,
          establishingIntraosseousAccess: 0,
          performingPpvWithBvm: 0,
          performingOralEndotrachealSuctioning: 0,
          performingFbaoRemovalUsingMagillForceps: 0,
          performingCricothyrotomy: 0,
          insertingSupraglotticAirway: 0,
          performingNeedleDecompressionOfTheChest: 0,
          performingSynchronizedCardioversion: 0,
          performingDefibrillation: 0,
          performingTranscutaneousPacing: 0,
          performingChestCompressions: 0,
          endTidalCo2WaveformCapnography: 0,
          settingUpAnIvFluidAdministrationSetAndDripRate: 0,
          assemblingPreloads: 0,
          drawFromAnAmpuleOrVial: 0,
          administeringIntranasalMedication: 0,
          administeringSqInjections: 0,
          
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
          obDeliveryNormalAbnormalScenario: 0
        };
      
      case 'aemt':
        return {
          clinicalEmergencyDepartment: 50,
          clinicalICU: 35,
          clinicalLaborAndDelivery: 35,
          clinicalOther: 0,
          fieldEMR: 25,
          fieldEMS: 100,
          capstoneField: 40,
          emergencyDepartment: 50,
          icu: 35,
          laborAndDelivery: 35,
          psych: 0,
          medicalDirector: 0,
          other: 0,
          totalClinical: 120,
          totalField: 165,
          totalHours: 285,
          // Age requirements
          pediatric: 0,
          adult: 0,
          geriatric: 0,
          totalPatients: 0,
          // Pathology requirements (AEMT has these)
          cardiacComplaint: 0,
          respiratoryComplaint: 0,
          trauma: 0,
          medicalComplaint: 0,
          psychiatric: 0,
          obGynComplaint: 0,
          // Skills requirements
          vitalSigns: 0,
          transports: 0,
          gemsisElitePCRs: 0,
          // Capstone requirements
          fieldExperiences: 0,
          patientContacts: 0,
        };
      
      case 'emt':
        return {
          // Hours
          clinicalEmergencyDepartment: 15,
          clinicalICU: 10,
          clinicalLaborAndDelivery: 10,
          clinicalOther: 0,
          fieldEMR: 20,
          fieldEMS: 40,
          emergencyDepartment: 15,
          icu: 10,
          laborAndDelivery: 10,
          other: 0,
          totalClinical: 35,
          totalField: 60,
          totalHours: 95,
          // Age requirements
          pediatric: 0,
          adult: 0,
          geriatric: 0,
          totalPatients: 0,
          // Skills requirements
          vitalSigns: 0,
          transports: 0,
          gemsisElitePCRs: 0,
        };
      
      case 'emr':
        return {
          clinicalEmergencyDepartment: 15,
          clinicalICU: 10,
          clinicalLaborAndDelivery: 10,
          clinicalOther: 0,
          fieldEMS: 40,
          emergencyDepartment: 15,
          icu: 10,
          laborAndDelivery: 10,
          psych: 0,
          medicalDirector: 0,
          other: 0,
          totalClinical: 35,
          totalField: 40,
          totalHours: 75,
          // Age requirements
          pediatric: 0,
          adult: 0,
          geriatric: 0,
          totalPatients: 0,
          // Skills requirements
          vitalSigns: 0,
          transports: 0,
          gemsisElitePCRs: 0,
        };
      
      default:
        return {};
    }
  };

  const [requiredTotals, setRequiredTotals] = useState<RequirementTotals>(getInitialRequirements());

  // Fetch requirements from the database
  const { data: dbRequirements, isLoading } = useQuery({
    queryKey: [apiEndpoint],
  });

  // Fetch cohort-specific requirements
  const { data: cohortRequirements, isLoading: isLoadingCohort } = useQuery({
    queryKey: [`cohort-requirements-${cohortId}`],
    queryFn: () => apiRequest('GET', `/api/cohorts/${cohortId}/requirements`),
    enabled: useCustomRequirements,
  });

  // Fetch cohort requirements with defaults (for comparison)
  const { data: requirementsWithDefaults } = useQuery({
    queryKey: [`cohort-requirements-with-defaults-${cohortId}`],
    queryFn: () => apiRequest('GET', `/api/cohorts/${cohortId}/requirements-with-defaults?certificationLevel=${cohortLevel}`),
    enabled: useCustomRequirements,
  });

  // Early return if cohortLevel is not provided (after all hooks)
  if (!cohortLevel) {
    return (
      <div className="flex justify-center py-8">
        <div className="text-center">
          <p>Unable to load requirements: cohort level not specified</p>
        </div>
      </div>
    );
  }

  // Sync database data with local state
  useEffect(() => {
    if (useCustomRequirements && requirementsWithDefaults && Array.isArray(requirementsWithDefaults)) {
      // Use cohort-specific requirements with defaults
      const updatedTotals: RequirementTotals = { ...requiredTotals };
      
      requirementsWithDefaults.forEach((req: any) => {
        const key = `${req.category}${req.subcategory.charAt(0).toUpperCase() + req.subcategory.slice(1).replace(/\s+/g, '')}`;
        if (key in updatedTotals) {
          updatedTotals[key] = req.requiredTotal;
        }
      });
      
      setRequiredTotals(updatedTotals);
    } else if (dbRequirements && Array.isArray(dbRequirements)) {
      // Use global requirements
      const updatedTotals: RequirementTotals = { ...requiredTotals };
      
      dbRequirements.forEach((req: any) => {
        const key = `${req.category}${req.subcategory.charAt(0).toUpperCase() + req.subcategory.slice(1).replace(/\s+/g, '')}`;
        if (key in updatedTotals) {
          updatedTotals[key] = req.requiredTotal;
        }
      });
      
      setRequiredTotals(updatedTotals);
    }
  }, [dbRequirements, requirementsWithDefaults, useCustomRequirements]);

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async () => {
      const requirements: any[] = [];
      
      // Convert state back to database format based on certification level
      Object.entries(requiredTotals).forEach(([key, value]) => {
        // Extract category and subcategory from camelCase key
        const category = extractCategory(key);
        const subcategory = extractSubcategory(key);
        
        if (category && subcategory) {
          requirements.push({
            category,
            subcategory,
            requiredTotal: value
          });
        }
      });

      if (useCustomRequirements) {
        // Save to cohort requirements
        return apiRequest('POST', `/api/cohorts/${cohortId}/requirements/bulk`, requirements.map(req => ({
          category: req.category,
          subcategory: req.subcategory,
          requiredTotal: req.requiredTotal,
          isOverride: true,
          notes: req.notes || `Custom requirement for ${cohortName}`
        })));
      } else {
        // Save to global requirements
        return apiRequest('POST', `${apiEndpoint}/bulk`, requirements);
      }
    },
    onSuccess: () => {
      toast({
        title: "Requirements saved successfully",
        description: useCustomRequirements 
          ? `Custom requirements saved for ${cohortName}` 
          : "Global requirements updated for all cohorts",
      });
      
      // Invalidate relevant queries
      if (useCustomRequirements) {
        queryClient.invalidateQueries({ queryKey: [`cohort-requirements-${cohortId}`] });
        queryClient.invalidateQueries({ queryKey: [`cohort-requirements-with-defaults-${cohortId}`] });
      } else {
        queryClient.invalidateQueries({ queryKey: [apiEndpoint] });
      }
    },
    onError: (error) => {
      toast({
        title: "Failed to save requirements",
        description: "Please try again or contact support if the problem persists.",
        variant: "destructive",
      });
    },
  });

  // Toggle custom requirements mutation
  const toggleCustomRequirementsMutation = useMutation({
    mutationFn: async (enabled: boolean) => {
      // This would typically update the cohort's useCustomRequirements field
      // For now, we'll just update local state
      return Promise.resolve();
    },
    onSuccess: () => {
      setCustomRequirementsEnabled(!customRequirementsEnabled);
      toast({
        title: "Requirements mode updated",
        description: customRequirementsEnabled 
          ? "Now using global requirements" 
          : "Now using custom cohort requirements",
      });
    },
  });

  // Helper functions to extract category and subcategory from camelCase keys
  const extractCategory = (key: string) => {
    // Implementation depends on specific mapping logic
    if (key.startsWith('clinical') || key.startsWith('field') || key.startsWith('capstone') || key.startsWith('total')) {
      return 'hours';
    }
    if (key.includes('cardiac') && (key.includes('compressions') || key.includes('defibrillation'))) {
      return 'cardiacSkills';
    }
    return 'patientAssessmentByAge'; // Default fallback
  };

  const extractSubcategory = (key: string) => {
    // Convert camelCase to space-separated lowercase
    return key.replace(/([A-Z])/g, ' $1').toLowerCase().trim();
  };

  // Reset to defaults
  const handleReset = () => {
    setRequiredTotals(getInitialRequirements());
    toast({
      title: "Reset",
      description: "Requirements have been reset to default values.",
    });
  };

  const handleInputChange = (key: string, value: number) => {
    setRequiredTotals((prev: RequirementTotals) => ({
      ...prev,
      [key]: value
    }));
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-2"></div>
          <p>Loading {cohortLevel} requirements...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">
            Manage {cohortLevel.toUpperCase()} Requirements
          </h2>
          <p className="text-gray-600">
            Set required totals for {cohortName} ({cohortLevel} level)
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={handleReset}
            disabled={!useCustomRequirements}
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset to Defaults
          </Button>
          <Button 
            onClick={() => saveMutation.mutate()}
            disabled={!useCustomRequirements || saveMutation.isPending}
            variant={!useCustomRequirements ? "outline" : "default"}
          >
            <Save className="h-4 w-4 mr-2" />
            {saveMutation.isPending ? "Saving..." : (!useCustomRequirements ? "Global Mode (Read Only)" : "Save Custom Requirements")}
          </Button>
        </div>
      </div>

      {/* Custom Requirements Toggle */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="custom-requirements" className="text-base font-medium">
                Use Custom Cohort Requirements
              </Label>
              <p className="text-sm text-muted-foreground">
                Enable to set specific requirements for {cohortName} that override global defaults
              </p>
            </div>
            <Switch
              id="custom-requirements"
              checked={useCustomRequirements}
              onCheckedChange={(checked) => {
                setUseCustomRequirements(checked);
                if (checked) {
                  // Load cohort-specific requirements
                  queryClient.invalidateQueries({ queryKey: [`cohort-requirements-${cohortId}`] });
                }
              }}
            />
          </div>
          
          {useCustomRequirements ? (
            <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center gap-2 text-blue-800">
                <Settings className="h-4 w-4" />
                <span className="font-medium">Custom Mode Active</span>
              </div>
              <p className="text-sm text-blue-700 mt-1">
                Changes will only affect {cohortName}. Other cohorts will continue using global requirements.
              </p>
            </div>
          ) : (
            <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <div className="flex items-center gap-2 text-gray-600">
                <BookOpen className="h-4 w-4" />
                <span className="font-medium">Global Mode Active</span>
              </div>
              <p className="text-sm text-gray-600 mt-1">
                All requirement fields are read-only. Toggle the switch above to enable custom requirements for {cohortName}.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Requirements Tabs */}
      <Tabs defaultValue="field-clinical" className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-gray-100 p-1">
          <TabsTrigger 
            value="field-clinical" 
            className="flex items-center gap-2 data-[state=active]:bg-blue-500 data-[state=active]:text-white data-[state=active]:shadow-md transition-all duration-200"
          >
            <Truck className="h-4 w-4" />
            Field & Clinical
          </TabsTrigger>
          {(cohortLevel.toLowerCase() === 'aemt' || cohortLevel.toLowerCase() === 'paramedic') && (
            <TabsTrigger 
              value="lab" 
              className="flex items-center gap-2 data-[state=active]:bg-green-500 data-[state=active]:text-white data-[state=active]:shadow-md transition-all duration-200"
            >
              <FlaskConical className="h-4 w-4" />
              Lab
            </TabsTrigger>
          )}
        </TabsList>

        {/* Field/Clinical/Capstone Tab */}
        <TabsContent value="field-clinical">
          <Card className="bg-blue-100 border-blue-200">
            <CardContent className="pt-6">
              {cohortLevel.toLowerCase() === 'emt' ? (
                <Tabs defaultValue="hours" className="w-full">
                  <TabsList className="grid w-full grid-cols-2 bg-blue-50 p-1">
                    <TabsTrigger 
                      value="hours"
                      className="flex items-center gap-2 data-[state=active]:bg-blue-500 data-[state=active]:text-white data-[state=active]:shadow-md transition-all duration-200"
                    >
                      <Clock className="h-4 w-4" />
                      Field and Clinical Hours
                    </TabsTrigger>
                    <TabsTrigger 
                      value="contacts"
                      className="flex items-center gap-2 data-[state=active]:bg-blue-500 data-[state=active]:text-white data-[state=active]:shadow-md transition-all duration-200"
                    >
                      <Users className="h-4 w-4" />
                      Patient Contacts
                    </TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="hours" className="space-y-4 mt-6">
                    <h4 className="text-lg font-medium text-gray-900">Field and Clinical Hours Requirements</h4>
                    <div className="grid grid-cols-2 gap-4">
                      {[
                        { key: "fieldAmbulance", label: "Field: Ambulance" },
                        { key: "fieldMFR", label: "Field: MFR" },
                        { key: "clinical", label: "Clinical" },
                        { key: "totalHours", label: "Total Hours" }
                      ].map(item => (
                        <RequirementItem 
                          key={item.key} 
                          title={item.label} 
                          required={requiredTotals[item.key] || 0} 
                          fieldKey={item.key} 
                          onChange={handleInputChange} 
                          description={`Required ${item.label.toLowerCase()} hours`}
                          disabled={!useCustomRequirements}
                        />
                      ))}
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="contacts" className="space-y-4 mt-6">
                    <Tabs defaultValue="age" className="w-full">
                      <TabsList className="grid w-full grid-cols-2 bg-blue-50 p-1">
                        <TabsTrigger 
                          value="age"
                          className="flex items-center gap-2 data-[state=active]:bg-blue-500 data-[state=active]:text-white data-[state=active]:shadow-md transition-all duration-200"
                        >
                          <Users className="h-4 w-4" />
                          By Age
                        </TabsTrigger>
                        <TabsTrigger 
                          value="pathology"
                          className="flex items-center gap-2 data-[state=active]:bg-blue-500 data-[state=active]:text-white data-[state=active]:shadow-md transition-all duration-200"
                        >
                          <Heart className="h-4 w-4" />
                          By Pathology
                        </TabsTrigger>
                      </TabsList>
                      
                      <TabsContent value="age" className="space-y-4 mt-6">
                        <h4 className="text-lg font-medium text-gray-900">Patient Assessment by Age</h4>
                        <div className="grid grid-cols-2 gap-4">
                          {[
                            { key: "adult", label: "Adult (18-65)" },
                            { key: "pediatric", label: "Pediatric (2-17)" },
                            { key: "geriatric", label: "Geriatric (65+)" },
                            { key: "infant", label: "Infant (0-2)" }
                          ].map(item => (
                            <RequirementItem 
                              key={item.key} 
                              title={item.label} 
                              required={requiredTotals[item.key] || 0} 
                              fieldKey={item.key} 
                              onChange={handleInputChange} 
                              description={`Patient assessments for ${item.label.toLowerCase()} patients`}
                            />
                          ))}
                        </div>
                      </TabsContent>
                      
                      <TabsContent value="pathology" className="space-y-4 mt-6">
                        <h4 className="text-lg font-medium text-gray-900">Patient Assessment by Pathology</h4>
                        <div className="grid grid-cols-2 gap-4">
                          {[
                            { key: "cardiac", label: "Cardiac" },
                            { key: "respiratory", label: "Respiratory" },
                            { key: "trauma", label: "Trauma" },
                            { key: "medical", label: "Medical" },
                            { key: "behavioral", label: "Behavioral" },
                            { key: "obstetrics", label: "Obstetrics" }
                          ].map(item => (
                            <RequirementItem 
                              key={item.key} 
                              title={item.label} 
                              required={requiredTotals[item.key] || 0} 
                              fieldKey={item.key} 
                              onChange={handleInputChange} 
                              description={`Patient assessments for ${item.label.toLowerCase()} conditions`}
                            />
                          ))}
                        </div>
                      </TabsContent>
                    </Tabs>
                  </TabsContent>

                </Tabs>
              ) : (
                <Tabs defaultValue="hours" className="w-full">
                  <div className="text-blue-600 mb-6">
                    <p className="text-sm">
                      These requirements must be completed during actual field ambulance shifts, clinical rotations, or capstone experiences with real patients.
                    </p>
                  </div>
                  
                  <TabsList className={`grid w-full mb-6 gap-2 bg-transparent h-auto p-0 ${
                    cohortLevel.toLowerCase() === 'paramedic' ? 'grid-cols-6' : 
                    cohortLevel.toLowerCase() === 'aemt' ? 'grid-cols-4' : 'grid-cols-2'
                  }`}>
                    <TabsTrigger 
                      value="hours" 
                      className="flex flex-col items-center gap-1 p-1.5 bg-white rounded-lg border border-gray-200 cursor-pointer hover:shadow-sm transition-all min-h-[65px] data-[state=active]:bg-blue-50 data-[state=active]:border-blue-300"
                  >
                    <Clock className="h-4 w-4 text-gray-600" />
                    <span className="text-[10px] text-center font-medium text-gray-700 leading-tight break-words max-w-full px-1">Field & Clinical Hours</span>
                  </TabsTrigger>
                  {(cohortLevel.toLowerCase() === 'aemt' || cohortLevel.toLowerCase() === 'paramedic') && (
                    <TabsTrigger 
                      value="assessments" 
                      className="flex flex-col items-center gap-1 p-1.5 bg-white rounded-lg border border-gray-200 cursor-pointer hover:shadow-sm transition-all min-h-[65px] data-[state=active]:bg-blue-50 data-[state=active]:border-blue-300"
                    >
                      <Users className="h-4 w-4 text-gray-600" />
                      <span className="text-[10px] text-center font-medium text-gray-700 leading-tight break-words max-w-full px-1">Patient Assessments</span>
                    </TabsTrigger>
                  )}
                  {cohortLevel.toLowerCase() === 'paramedic' && (
                    <>
                      <TabsTrigger 
                        value="cardiac" 
                        className="flex flex-col items-center gap-1 p-1.5 bg-white rounded-lg border border-gray-200 cursor-pointer hover:shadow-sm transition-all min-h-[65px] data-[state=active]:bg-blue-50 data-[state=active]:border-blue-300"
                      >
                        <Activity className="h-4 w-4 text-gray-600" />
                        <span className="text-[10px] text-center font-medium text-gray-700 leading-tight break-words max-w-full px-1">Cardiac Skills</span>
                      </TabsTrigger>
                      <TabsTrigger 
                        value="airway" 
                        className="flex flex-col items-center gap-1 p-1.5 bg-white rounded-lg border border-gray-200 cursor-pointer hover:shadow-sm transition-all min-h-[65px] data-[state=active]:bg-blue-50 data-[state=active]:border-blue-300"
                      >
                        <Stethoscope className="h-4 w-4 text-gray-600" />
                        <span className="text-[10px] text-center font-medium text-gray-700 leading-tight break-words max-w-full px-1">Airway Skills</span>
                      </TabsTrigger>
                      <TabsTrigger 
                        value="iv-medication" 
                        className="flex flex-col items-center gap-1 p-1.5 bg-white rounded-lg border border-gray-200 cursor-pointer hover:shadow-sm transition-all min-h-[65px] data-[state=active]:bg-blue-50 data-[state=active]:border-blue-300"
                      >
                        <Syringe className="h-4 w-4 text-gray-600" />
                        <span className="text-[10px] text-center font-medium text-gray-700 leading-tight break-words max-w-full px-1">IV & Medication Skills</span>
                      </TabsTrigger>
                    </>
                  )}
                  {(cohortLevel.toLowerCase() === 'aemt' || cohortLevel.toLowerCase() === 'paramedic') && (
                    <TabsTrigger 
                      value="capstone" 
                      className="flex flex-col items-center gap-1 p-1.5 bg-white rounded-lg border border-gray-200 cursor-pointer hover:shadow-sm transition-all min-h-[65px] data-[state=active]:bg-blue-50 data-[state=active]:border-blue-300"
                    >
                      <Award className="h-4 w-4 text-gray-600" />
                      <span className="text-[10px] text-center font-medium text-gray-700 leading-tight break-words max-w-full px-1">Capstone</span>
                    </TabsTrigger>
                  )}
                </TabsList>

                {/* EMT-specific tab content */}
                {cohortLevel.toLowerCase() === 'emt' ? (
                  <>
                    <TabsContent value="hours" className="space-y-4 mt-6">
                      <h4 className="text-lg font-medium text-gray-900">Clinical Hours Requirements</h4>
                      <div className="grid grid-cols-2 gap-4">
                        {[
                          { key: "fieldAmbulance", label: "Field: Ambulance" },
                          { key: "fieldMFR", label: "Field: MFR" },
                          { key: "clinical", label: "Clinical" },
                          { key: "totalHours", label: "Total Hours" }
                        ].map(item => (
                          <RequirementItem 
                            key={item.key} 
                            title={item.label} 
                            required={requiredTotals[item.key] || 0} 
                            fieldKey={item.key} 
                            onChange={handleInputChange} 
                            description={`Required ${item.label.toLowerCase()} hours`}
                          />
                        ))}
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="age" className="space-y-4 mt-6">
                      <h4 className="text-lg font-medium text-gray-900">Patient Assessment by Age</h4>
                      <div className="grid grid-cols-2 gap-4">
                        {[
                          { key: "adult", label: "Adult (18-65)" },
                          { key: "pediatric", label: "Pediatric (2-17)" },
                          { key: "geriatric", label: "Geriatric (65+)" },
                          { key: "infant", label: "Infant (0-2)" }
                        ].map(item => (
                          <RequirementItem 
                            key={item.key} 
                            title={item.label} 
                            required={requiredTotals[item.key] || 0} 
                            fieldKey={item.key} 
                            onChange={handleInputChange} 
                            description={`Patient assessments for ${item.label.toLowerCase()} patients`}
                          />
                        ))}
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="pathology" className="space-y-4 mt-6">
                      <h4 className="text-lg font-medium text-gray-900">Patient Assessment by Pathology</h4>
                      <div className="grid grid-cols-2 gap-4">
                        {[
                          { key: "cardiac", label: "Cardiac" },
                          { key: "respiratory", label: "Respiratory" },
                          { key: "trauma", label: "Trauma" },
                          { key: "medical", label: "Medical" },
                          { key: "behavioral", label: "Behavioral" },
                          { key: "obstetrics", label: "Obstetrics" }
                        ].map(item => (
                          <RequirementItem 
                            key={item.key} 
                            title={item.label} 
                            required={requiredTotals[item.key] || 0} 
                            fieldKey={item.key} 
                            onChange={handleInputChange} 
                            description={`Patient assessments for ${item.label.toLowerCase()} conditions`}
                          />
                        ))}
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="skills" className="space-y-4 mt-6">
                      <h4 className="text-lg font-medium text-gray-900">Clinical Skills</h4>
                      <div className="grid grid-cols-2 gap-4">
                        {[
                          { key: "insertingOPA", label: "Inserting OPA" },
                          { key: "insertingNPA", label: "Inserting NPA" },
                          { key: "performingOralSuctioning", label: "Performing Oral Suctioning" },
                          { key: "performingFBAOAdult", label: "Performing FBAO Adult" },
                          { key: "ventilatingAdultBVM", label: "Ventilating Adult with BVM" },
                          { key: "applicationAutomaticTransportVentilator", label: "Application Automatic Transport Ventilator" },
                          { key: "applicationCPAP", label: "Application CPAP" },
                          { key: "administeringOxygenNasalCannula", label: "Administering Oxygen via Nasal Cannula" },
                          { key: "administeringOxygenNonRebreather", label: "Administering Oxygen via Non-Rebreather" },
                          { key: "cardiacMonitoring12Lead", label: "Cardiac Monitoring (12-Lead)" },
                          { key: "performingComprehensiveAssessment", label: "Performing Comprehensive Assessment" },
                          { key: "medicationAdministration", label: "Medication Administration" }
                        ].map(item => (
                          <RequirementItem 
                            key={item.key} 
                            title={item.label} 
                            required={requiredTotals[item.key] || 0} 
                            fieldKey={item.key} 
                            onChange={handleInputChange} 
                            description={`Clinical skill: ${item.label.toLowerCase()}`}
                          />
                        ))}
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="labSkills" className="space-y-4 mt-6">
                      <h4 className="text-lg font-medium text-gray-900">Lab Skills</h4>
                      <div className="grid grid-cols-2 gap-4">
                        {[
                          { key: "insertingOPALab", label: "Inserting OPA (Lab)" },
                          { key: "insertingNPALab", label: "Inserting NPA (Lab)" },
                          { key: "performingOralSuctioningLab", label: "Performing Oral Suctioning (Lab)" },
                          { key: "performingNasalSuctioning", label: "Performing Nasal Suctioning" },
                          { key: "performingFBAOAdultLab", label: "Performing FBAO Adult (Lab)" },
                          { key: "mouthToMaskVentilation", label: "Mouth-to-Mask Ventilation" },
                          { key: "maskToStomaVentilation", label: "Mask-to-Stoma Ventilation" },
                          { key: "ventilatingAdultBVMLab", label: "Ventilating Adult with BVM (Lab)" },
                          { key: "ventilatingAdultBVMTwoRescuer", label: "Ventilating Adult with BVM (Two Rescuer)" },
                          { key: "fropvdVentilation", label: "FROPVD Ventilation" },
                          { key: "applicationAutomaticTransportVentilatorLab", label: "Application Automatic Transport Ventilator (Lab)" },
                          { key: "applicationCPAPLab", label: "Application CPAP (Lab)" }
                        ].map(item => (
                          <RequirementItem 
                            key={item.key} 
                            title={item.label} 
                            required={requiredTotals[item.key] || 0} 
                            fieldKey={item.key} 
                            onChange={handleInputChange} 
                            description={`Lab skill: ${item.label.toLowerCase()}`}
                          />
                        ))}
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="labSims" className="space-y-4 mt-6">
                      <h4 className="text-lg font-medium text-gray-900">Lab Simulations</h4>
                      <div className="grid grid-cols-2 gap-4">
                        {[
                          { key: "rapidPrimaryAssessment", label: "Rapid Primary Assessment" },
                          { key: "adultGeriatricMedicalPatientAssessment", label: "Adult/Geriatric Medical Patient Assessment" },
                          { key: "adultGeriatricTraumaPatientAssessment", label: "Adult/Geriatric Trauma Patient Assessment" },
                          { key: "performingComprehensiveAssessmentLab", label: "Performing Comprehensive Assessment (Lab)" },
                          { key: "radioTransmission", label: "Radio Transmission" },
                          { key: "administeringSublingual", label: "Administering Sublingual" },
                          { key: "administeringMDI", label: "Administering MDI" },
                          { key: "administeringMDISpacer", label: "Administering MDI with Spacer" }
                        ].map(item => (
                          <RequirementItem 
                            key={item.key} 
                            title={item.label} 
                            required={requiredTotals[item.key] || 0} 
                            fieldKey={item.key} 
                            onChange={handleInputChange} 
                            description={`Lab simulation: ${item.label.toLowerCase()}`}
                          />
                        ))}
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="optionalSkills" className="space-y-4 mt-6">
                      <h4 className="text-lg font-medium text-gray-900">Optional Skills</h4>
                      <div className="grid grid-cols-2 gap-4">
                        {[
                          { key: "liftingTransferringPatientStretcher", label: "Lifting & Transferring a Patient (Stretcher)" },
                          { key: "stretcherOperationsManualAmbulatory", label: "Stretcher Operations (Manual/Ambulatory)" },
                          { key: "donningDoffingPPE", label: "Donning/Doffing of PPE" },
                          { key: "handwashing", label: "Handwashing" }
                        ].map(item => (
                          <RequirementItem 
                            key={item.key} 
                            title={item.label} 
                            required={requiredTotals[item.key] || 0} 
                            fieldKey={item.key} 
                            onChange={handleInputChange} 
                            description={`Optional skill: ${item.label.toLowerCase()}`}
                          />
                        ))}
                      </div>
                    </TabsContent>
                  </>
                ) : (
                  <>
                    <TabsContent value="hours" className="space-y-6">
                      
                      {/* Clinical Hours Section */}
                      <div className="space-y-4">
                        <h4 className="font-medium text-gray-700">Clinical Hours</h4>
                        <div className="grid grid-cols-2 gap-4">
                          <RequirementItem title="Emergency Department" required={requiredTotals.emergencyDepartment || 0} fieldKey="emergencyDepartment" onChange={handleInputChange} description="Emergency department hours" disabled={!useCustomRequirements} />
                          {cohortLevel.toLowerCase() === 'paramedic' && (
                            <>
                              <RequirementItem title="ICU" required={requiredTotals.icu || 0} fieldKey="icu" onChange={handleInputChange} description="Intensive Care Unit hours" disabled={!useCustomRequirements} />
                              <RequirementItem title="Labor and Delivery" required={requiredTotals.laborAndDelivery || 0} fieldKey="laborAndDelivery" onChange={handleInputChange} description="Labor and delivery department hours" disabled={!useCustomRequirements} />
                              <RequirementItem title="OR" required={requiredTotals.or || 0} fieldKey="or" onChange={handleInputChange} description="Operating Room hours" disabled={!useCustomRequirements} />
                              <RequirementItem title="Cath Lab" required={requiredTotals.cathLab || 0} fieldKey="cathLab" onChange={handleInputChange} description="Cardiac Catheterization Lab hours" disabled={!useCustomRequirements} />
                              <RequirementItem title="Psych" required={requiredTotals.psych || 0} fieldKey="psych" onChange={handleInputChange} description="Psychiatric department hours" disabled={!useCustomRequirements} />
                              <RequirementItem title="Other Clinical" required={requiredTotals.otherClinical || 0} fieldKey="otherClinical" onChange={handleInputChange} description="Other clinical department hours" disabled={!useCustomRequirements} />
                              <RequirementItem title="Medical Director" required={requiredTotals.medicalDirector || 0} fieldKey="medicalDirector" onChange={handleInputChange} description="Medical director supervision hours" disabled={!useCustomRequirements} />
                            </>
                          )}
                        </div>
                      </div>

                      
                      {/* Other Hours */}
                      <div className="space-y-4">
                        <h4 className="font-medium text-gray-700">Other Hours</h4>
                        <div className="grid grid-cols-1 gap-4">
                          <RequirementItem title="Other" required={requiredTotals.other || 0} fieldKey="other" onChange={handleInputChange} description="Other clinical hours" disabled={!useCustomRequirements} />
                        </div>
                      </div>

                  {/* Field Hours Section */}
                  <div className="space-y-4">
                    <h4 className="font-medium text-gray-700">Field Hours</h4>
                    <div className="grid grid-cols-2 gap-4">
                      {(['emt', 'aemt', 'emr'].includes(cohortLevel.toLowerCase())) && (
                        <RequirementItem 
                          title="Field EMR" 
                          required={requiredTotals.fieldEMR || 0} 
                          fieldKey="fieldEMR" 
                          onChange={handleInputChange} 
                          description="Emergency Medical Responder field hours"
                          disabled={!useCustomRequirements}
                        />
                      )}

                      {cohortLevel.toLowerCase() === 'paramedic' && (
                        <RequirementItem 
                          title="Field Med First Responder" 
                          required={requiredTotals.fieldMedFirstResponder || 0} 
                          fieldKey="fieldMedFirstResponder" 
                          onChange={handleInputChange} 
                          description="Medical First Responder field hours"
                          disabled={!useCustomRequirements}
                        />
                      )}
                      
                      <RequirementItem 
                        title="Field EMS" 
                        required={requiredTotals.fieldEMS || 0} 
                        fieldKey="fieldEMS" 
                        onChange={handleInputChange} 
                        description="Emergency Medical Services field hours"
                        disabled={!useCustomRequirements}
                      />
                      
                      {cohortLevel.toLowerCase() === 'aemt' && (
                        <RequirementItem 
                          title="Capstone Field" 
                          required={requiredTotals.capstoneField || 0} 
                          fieldKey="capstoneField" 
                          onChange={handleInputChange} 
                          description="Advanced EMT capstone field hours"
                          disabled={!useCustomRequirements}
                        />
                      )}
                      
                      {cohortLevel.toLowerCase() === 'paramedic' && (
                        <RequirementItem 
                          title="Capstone Field Internship" 
                          required={requiredTotals.capstoneFieldInternship || 0} 
                          fieldKey="capstoneFieldInternship" 
                          onChange={handleInputChange} 
                          description="Paramedic capstone field internship hours"
                          disabled={!useCustomRequirements}
                        />
                      )}
                    </div>
                  </div>
                  
                  {/* Total Hours */}
                  <div className="mt-6 p-4 bg-blue-50 rounded-lg border-l-4 border-blue-500">
                    <div className="space-y-2">
                      <Label className="text-lg font-semibold">Total Hours</Label>
                      <Input
                        type="number"
                        value={requiredTotals.totalHours || 0}
                        onChange={(e) => handleInputChange('totalHours', parseInt(e.target.value) || 0)}
                        className="w-full max-w-xs bg-white"
                        disabled={!useCustomRequirements}
                        title={!useCustomRequirements ? "Enable custom cohort requirements to edit this value" : "Total hours required"}
                      />
                    </div>
                  </div>
                </TabsContent>

                {/* Patient Assessments Tab Content - AEMT & Paramedic only */}
                {(cohortLevel.toLowerCase() === 'aemt' || cohortLevel.toLowerCase() === 'paramedic') && (
                  <TabsContent value="assessments" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h4 className="font-medium text-gray-900">By Age</h4>
                      <RequirementItem title="Neonate (0-30 days)" required={requiredTotals.neonate || 0} fieldKey="neonate" onChange={handleInputChange} description="Patient contacts with neonatal patients" disabled={!useCustomRequirements} />
                      <RequirementItem title="Infant (1 month - 1 year)" required={requiredTotals.infant || 0} fieldKey="infant" onChange={handleInputChange} description="Infant patient assessments" disabled={!useCustomRequirements} />
                      <RequirementItem title="Toddler (1-2 years)" required={requiredTotals.toddler || 0} fieldKey="toddler" onChange={handleInputChange} description="Toddler patient assessments" disabled={!useCustomRequirements} />
                      <RequirementItem title="School Aged (6-12 years)" required={requiredTotals.schoolAged || 0} fieldKey="schoolAged" onChange={handleInputChange} description="School-aged patient assessments" disabled={!useCustomRequirements} />
                      <RequirementItem title="Adolescent (13-18 years)" required={requiredTotals.adolescent || 0} fieldKey="adolescent" onChange={handleInputChange} description="Adolescent patient assessments" disabled={!useCustomRequirements} />
                      <RequirementItem title="Total Pediatric" required={requiredTotals.totalPediatric || 0} fieldKey="totalPediatric" onChange={handleInputChange} description="Total pediatric patient contacts" disabled={!useCustomRequirements} />
                      <RequirementItem title="Adult" required={requiredTotals.adult || 0} fieldKey="adult" onChange={handleInputChange} description="Adult patient assessments" disabled={!useCustomRequirements} />
                      <RequirementItem title="Geriatric" required={requiredTotals.geriatric || 0} fieldKey="geriatric" onChange={handleInputChange} description="Geriatric patient assessments" disabled={!useCustomRequirements} />
                      <RequirementItem title="Total Patients" required={requiredTotals.totalPatients || 0} fieldKey="totalPatients" onChange={handleInputChange} description="Total patient contacts required" disabled={!useCustomRequirements} />
                    </div>
                    <div className="space-y-4">
                      <h4 className="font-medium text-gray-900">By Pathology</h4>
                      <RequirementItem title="Cardiac Arrest" required={requiredTotals.cardiacArrest || 0} fieldKey="cardiacArrest" onChange={handleInputChange} description="Cardiac arrest patient contacts" disabled={!useCustomRequirements} />
                      <RequirementItem title="Cardiac Dysrhythmia" required={requiredTotals.cardiacDysrhythmia || 0} fieldKey="cardiacDysrhythmia" onChange={handleInputChange} description="Cardiac rhythm disorder patients" disabled={!useCustomRequirements} />
                      <RequirementItem title="Cardiac Patho/Complaint" required={requiredTotals.cardiacPatho || 0} fieldKey="cardiacPatho" onChange={handleInputChange} description="Cardiac pathology complaints" disabled={!useCustomRequirements} />
                      <RequirementItem title="Distressed Neonate" required={requiredTotals.distressedNeonate || 0} fieldKey="distressedNeonate" onChange={handleInputChange} description="Neonatal distress cases" disabled={!useCustomRequirements} />
                      <RequirementItem title="Neuro Patho/Complaint" required={requiredTotals.neuroPatho || 0} fieldKey="neuroPatho" onChange={handleInputChange} description="Neurological pathology cases" disabled={!useCustomRequirements} />
                      <RequirementItem title="OB Delivery Normal/Abnormal" required={requiredTotals.obDelivery || 0} fieldKey="obDelivery" onChange={handleInputChange} description="Obstetric delivery cases" disabled={!useCustomRequirements} />
                      <RequirementItem title="Other Medical Complaint" required={requiredTotals.otherMedical || 0} fieldKey="otherMedical" onChange={handleInputChange} description="Other medical complaints" disabled={!useCustomRequirements} />
                      <RequirementItem title="Psychiatric/Behavior" required={requiredTotals.psychiatric || 0} fieldKey="psychiatric" onChange={handleInputChange} description="Psychiatric and behavioral cases" disabled={!useCustomRequirements} />
                      <RequirementItem title="Respiratory Patho/Complaint" required={requiredTotals.respiratoryPatho || 0} fieldKey="respiratoryPatho" onChange={handleInputChange} description="Respiratory pathology cases" disabled={!useCustomRequirements} />
                      <RequirementItem title="Trauma" required={requiredTotals.trauma || 0} fieldKey="trauma" onChange={handleInputChange} description="Trauma patient contacts" disabled={!useCustomRequirements} />
                    </div>
                  </div>
                  </TabsContent>
                )}

                {/* Cardiac Skills Tab - Paramedic only */}
                {cohortLevel.toLowerCase() === 'paramedic' && (
                <TabsContent value="cardiac" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <RequirementItem title="Chest Compressions" required={requiredTotals.chestCompressions || 0} fieldKey="chestCompressions" onChange={handleInputChange} description="Chest compression procedures" disabled={!useCustomRequirements} />
                    <RequirementItem title="Defibrillation" required={requiredTotals.defibrillation || 0} fieldKey="defibrillation" onChange={handleInputChange} description="Defibrillation procedures" disabled={!useCustomRequirements} />
                    <RequirementItem title="Synchronized Cardioversion" required={requiredTotals.synchronizedCardioversion || 0} fieldKey="synchronizedCardioversion" onChange={handleInputChange} description="Synchronized cardioversion procedures" disabled={!useCustomRequirements} />
                    <RequirementItem title="Transcutaneous Pacing" required={requiredTotals.transcutaneousPacing || 0} fieldKey="transcutaneousPacing" onChange={handleInputChange} description="External cardiac pacing" disabled={!useCustomRequirements} />
                  </div>
                </TabsContent>
                )}

                {/* Airway Skills Tab - Paramedic only */}
                {cohortLevel.toLowerCase() === 'paramedic' && (
                <TabsContent value="airway" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <RequirementItem title="Cricothyrotomy" required={requiredTotals.cricothyrotomy || 0} fieldKey="cricothyrotomy" onChange={handleInputChange} description="Surgical airway procedure" disabled={!useCustomRequirements} />
                    <RequirementItem title="Endotracheal Intubation" required={requiredTotals.endotrachealIntubation || 0} fieldKey="endotrachealIntubation" onChange={handleInputChange} description="Endotracheal tube placement" disabled={!useCustomRequirements} />
                    <RequirementItem title="Endotracheal Suction" required={requiredTotals.endotrachealSuction || 0} fieldKey="endotrachealSuction" onChange={handleInputChange} description="Endotracheal suctioning procedures" disabled={!useCustomRequirements} />
                    <RequirementItem title="Supraglottic Airway" required={requiredTotals.supraglotticAirway || 0} fieldKey="supraglotticAirway" onChange={handleInputChange} description="Supraglottic airway device placement" disabled={!useCustomRequirements} />
                    <RequirementItem title="FBAO Removal with McGill Forceps" required={requiredTotals.fbaoRemovalMcGillForceps || 0} fieldKey="fbaoRemovalMcGillForceps" onChange={handleInputChange} description="Foreign body airway obstruction removal" disabled={!useCustomRequirements} />
                    <RequirementItem title="Needle Decompression" required={requiredTotals.needleDecompression || 0} fieldKey="needleDecompression" onChange={handleInputChange} description="Needle thoracostomy procedure" disabled={!useCustomRequirements} />
                    <RequirementItem title="Waveform Capnography" required={requiredTotals.waveformeCapnography || 0} fieldKey="waveformeCapnography" onChange={handleInputChange} description="End-tidal CO2 monitoring" disabled={!useCustomRequirements} />
                    <RequirementItem title="PPV with BVM" required={requiredTotals.ppvWithBVM || 0} fieldKey="ppvWithBVM" onChange={handleInputChange} description="Positive pressure ventilation with bag-mask" disabled={!useCustomRequirements} />
                  </div>
                </TabsContent>
                )}

                {/* IV & Medication Skills Tab - Paramedic only */}
                {cohortLevel.toLowerCase() === 'paramedic' && (
                <TabsContent value="iv-medication" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <RequirementItem title="IV Access" required={requiredTotals.ivAccess || 0} fieldKey="ivAccess" onChange={handleInputChange} description="Intravenous line establishment" disabled={!useCustomRequirements} />
                    <RequirementItem title="IO Access" required={requiredTotals.ioAccess || 0} fieldKey="ioAccess" onChange={handleInputChange} description="Intraosseous access procedures" disabled={!useCustomRequirements} />
                    <RequirementItem title="IV Bolus Medication" required={requiredTotals.ivBolusMedication || 0} fieldKey="ivBolusMedication" onChange={handleInputChange} description="Intravenous bolus medication administration" disabled={!useCustomRequirements} />
                    <RequirementItem title="IV Infusion Medication" required={requiredTotals.ivInfusionMedication || 0} fieldKey="ivInfusionMedication" onChange={handleInputChange} description="Intravenous infusion medication administration" disabled={!useCustomRequirements} />
                    <RequirementItem title="IM Injection" required={requiredTotals.imInjection || 0} fieldKey="imInjection" onChange={handleInputChange} description="Intramuscular injection procedures" disabled={!useCustomRequirements} />
                    <RequirementItem title="Intranasal Medication" required={requiredTotals.intranasalMedication || 0} fieldKey="intranasalMedication" onChange={handleInputChange} description="Intranasal medication administration" disabled={!useCustomRequirements} />
                    <RequirementItem title="Intraosseous Medication" required={requiredTotals.intraosseousMedication || 0} fieldKey="intraosseousMedication" onChange={handleInputChange} description="Intraosseous medication administration" disabled={!useCustomRequirements} />
                    <RequirementItem title="Other Medication Admin" required={requiredTotals.otherMedicationAdmin || 0} fieldKey="otherMedicationAdmin" onChange={handleInputChange} description="Other medication administration routes" disabled={!useCustomRequirements} />
                    <RequirementItem title="Venous Blood Sampling (Labs)" required={requiredTotals.venousBloodSamplingLabs || 0} fieldKey="venousBloodSamplingLabs" onChange={handleInputChange} description="Venous blood sample collection" disabled={!useCustomRequirements} />
                  </div>
                </TabsContent>
                )}

                  </>
                )}

                {/* Capstone Tab Content - AEMT & Paramedic only */}
                {(cohortLevel.toLowerCase() === 'aemt' || cohortLevel.toLowerCase() === 'paramedic') && (
                  <TabsContent value="capstone" className="space-y-4">
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 gap-4">
                        <RequirementItem 
                          title="Field Internship Hours" 
                          required={requiredTotals.fieldInternshipHours || 0} 
                          fieldKey="fieldInternshipHours" 
                          onChange={handleInputChange} 
                          description="Total hours required for capstone field internship"
                          disabled={!useCustomRequirements}
                        />
                        {cohortLevel.toLowerCase() === 'paramedic' && (
                          <RequirementItem 
                            title="Successfully Led ALS Calls" 
                            required={requiredTotals.successfullyLedALSCalls || 0} 
                            fieldKey="successfullyLedALSCalls" 
                            onChange={handleInputChange} 
                            description="Advanced life support calls led during capstone"
                            disabled={!useCustomRequirements}
                          />
                        )}
                      </div>
                    </div>
                  </TabsContent>
                )}
              </Tabs>
            )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Lab Tab */}
        <TabsContent value="lab">
          <Card className="bg-green-100 border-green-200">
            <CardContent className="pt-6">
              <div className="text-green-600 mb-6">
                <p className="text-sm">
                  These requirements are completed in a controlled laboratory or simulation environment with practice equipment.
                </p>
              </div>

              {cohortLevel.toLowerCase() === 'emt' ? (
                <Tabs defaultValue="labSkills" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="labSkills">Lab: Skills</TabsTrigger>
                    <TabsTrigger value="labSims">Lab: Simulations</TabsTrigger>
                    <TabsTrigger value="optionalSkills">Simulation Skills</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="labSkills" className="space-y-4 mt-6">
                    <h4 className="text-lg font-medium text-gray-900">Lab: Isolated Skills Requirements</h4>
                    <div className="grid grid-cols-2 gap-4">
                      {[
                        { key: "establishingIntravenousAccess", label: "Establishing Intravenous Access" },
                        { key: "administeringIVInfusionMedication", label: "Administering IV Infusion Medication" },
                        { key: "administeringIVBolusMedication", label: "Administering IV Bolus Medication" },
                        { key: "administeringIMInjection", label: "Administering IM Injection" },
                        { key: "establishingIntraosseousAccess", label: "Establishing Intraosseous Access" },
                        { key: "performingPPVWithBVM", label: "Performing PPV with BVM" },
                        { key: "performingOralEndotrachealSuctioning", label: "Performing Oral Endotracheal Suctioning" },
                        { key: "performingFBAORemovalMagillForceps", label: "Performing FBAO removal using Magill Forceps" },
                        { key: "performingCricothyrotomy", label: "Performing Cricothyrotomy" },
                        { key: "insertingSupraglotticAirway", label: "Inserting Supraglottic Airway" },
                        { key: "performingNeedleDecompressionChest", label: "Performing Needle Decompression of the Chest" },
                        { key: "performingSynchronizedCardioversion", label: "Performing Synchronized Cardioversion" },
                        { key: "performingDefibrillation", label: "Performing Defibrillation" },
                        { key: "performingTranscutaneousPacing", label: "Performing Transcutaneous Pacing" },
                        { key: "performingChestCompressions", label: "Performing Chest Compressions" },
                        { key: "endTidalCO2WaveformCapnography", label: "End-tidal CO2 Waveform Capnography" },
                        { key: "settingUpIVFluidAdministrationSet", label: "Setting up an IV Fluid Administration Set and Drip Rate" },
                        { key: "assemblingPreloads", label: "Assembling Preloads" },
                        { key: "drawFromAmpuleOrVial", label: "Draw from an Ampule or Vial" },
                        { key: "administeringIntranasalMedication", label: "Administering Intranasal Medication" },
                        { key: "administeringSQInjections", label: "Administering SQ Injections" }
                      ].map(item => (
                        <RequirementItem 
                          key={item.key} 
                          title={item.label} 
                          required={requiredTotals[item.key] || 0} 
                          fieldKey={item.key} 
                          onChange={handleInputChange} 
                          description={`Lab skill: ${item.label.toLowerCase()}`}
                          disabled={!useCustomRequirements}
                        />
                      ))}
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="labSims" className="space-y-4 mt-6">
                    <h4 className="text-lg font-medium text-gray-900">Lab: Required Simulations</h4>
                    <div className="grid grid-cols-2 gap-4">
                      {[
                        { key: "traumaSimulationPeds", label: "Trauma Simulation (Peds)" },
                        { key: "traumaSimulationAdult", label: "Trauma Simulation (Adult)" },
                        { key: "psychiatricSimulation", label: "Psychiatric Simulation" },
                        { key: "complicatedOBDeliveryProlapsedCord", label: "Complicated OB Delivery-Prolapsed Cord" },
                        { key: "complicatedOBDeliveryBreechDelivery", label: "Complicated OB Delivery-Breech Delivery" },
                        { key: "distressedNeonateSimulation", label: "Distressed Neonate Simulation" },
                        { key: "cardiacComplaintSimulation", label: "Cardiac Complaint Simulation" },
                        { key: "cardiacArrestSimulation", label: "Cardiac Arrest Simulation" },
                        { key: "strokeSimulationGeriatric", label: "Stroke Simulation (Geriatric)" },
                        { key: "respiratorySimulationPeds", label: "Respiratory Simulation (Peds)" },
                        { key: "respiratorySimulationGeriatric", label: "Respiratory Simulation (Geriatric)" },
                        { key: "sepsisSimulationGeriatric", label: "Sepsis Simulation (Geriatric)" },
                        { key: "behavioralSimulation", label: "Behavioral Simulation" },
                        { key: "uncomplicatedOBDelivery", label: "Uncomplicated OB Delivery" },
                        { key: "cardiacDysrhythmiaSimulation", label: "Cardiac Dysrhythmia Simulation" },
                        { key: "neurologicalSimulation", label: "Neurological Simulation" },
                        { key: "respiratorySimulation", label: "Respiratory Simulation" },
                        { key: "otherMedicalSimulation", label: "Other Medical Simulation" },
                        { key: "cardiacArrest", label: "Cardiac Arrest" },
                        { key: "distressedNeonate", label: "Distressed Neonate" },
                        { key: "obDeliveryNormalAbnormal", label: "OB Delivery Normal/Abnormal" }
                      ].map(item => (
                        <RequirementItem 
                          key={item.key} 
                          title={item.label} 
                          required={requiredTotals[item.key] || 0} 
                          fieldKey={item.key} 
                          onChange={handleInputChange} 
                          description={`Lab simulation: ${item.label.toLowerCase()}`}
                          disabled={!useCustomRequirements}
                        />
                      ))}
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="optionalSkills" className="space-y-4 mt-6">
                    <h4 className="text-lg font-medium text-gray-900">Simulation Skills</h4>
                    <div className="grid grid-cols-2 gap-4">
                      {[
                        { key: "defibrillation", label: "Defibrillation" },
                        { key: "synchronizedCardioversion", label: "Synchronized Cardioversion" },
                        { key: "transcutaneousPacing", label: "Transcutaneous Pacing" },
                        { key: "performingPPVWithBVMSim", label: "Performing PPV with BVM" },
                        { key: "performingChestCompressionsSim", label: "Performing Chest Compressions" },
                        { key: "endotrachealIntubation", label: "Endotracheal Intubation" },
                        { key: "supraglotticAirway", label: "Supraglottic Airway" },
                        { key: "performingEndotrachealSuctioning", label: "Performing Endotracheal Suctioning" },
                        { key: "fbaoRemovalMagillForcepts", label: "FBAO removal with Magill Forceps" },
                        { key: "cricothyrotomySim", label: "Cricothyrotomy" },
                        { key: "needleDecompression", label: "Needle Decompression" },
                        { key: "establishingIOAccess", label: "Establishing IO Access" },
                        { key: "ivInfusionMedication", label: "IV Infusion Medication" },
                        { key: "imInjection", label: "IM Injection" },
                        { key: "intranasalMedication", label: "Intranasal Medication" },
                        { key: "intraosseousMedication", label: "Intraosseous Medication" },
                        { key: "otherMedAdministration", label: "Other Med. Administration (PO/SL/TD/Etc.)" },
                        { key: "venousBloodSampling", label: "Venous Blood Sampling (Labs)" },
                        { key: "endTidalCO2MonitoringInterpretation", label: "End-tidal CO2 Monitoring & Interpretation of Waveform Capnography" }
                      ].map(item => (
                        <RequirementItem 
                          key={item.key} 
                          title={item.label} 
                          required={requiredTotals[item.key] || 0} 
                          fieldKey={item.key} 
                          onChange={handleInputChange} 
                          description={`Simulation skill: ${item.label.toLowerCase()}`}
                          disabled={!useCustomRequirements}
                        />
                      ))}
                    </div>
                  </TabsContent>
                </Tabs>
              ) : (
                <Tabs defaultValue="isolated-skills" className="w-full">
                  <TabsList className="grid w-full grid-cols-3 gap-2 bg-transparent h-auto p-0">
                    <TabsTrigger 
                      value="isolated-skills"
                      className="flex flex-col items-center gap-1 p-1.5 bg-white rounded-lg border border-gray-200 cursor-pointer hover:shadow-sm transition-all min-h-[65px] data-[state=active]:bg-green-50 data-[state=active]:border-green-300"
                    >
                      <Wrench className="h-4 w-4 text-gray-600" />
                      <span className="text-[10px] text-center font-medium text-gray-700 leading-tight break-words max-w-full px-1">Isolated Skills</span>
                    </TabsTrigger>
                    <TabsTrigger 
                      value="required-simulations"
                      className="flex flex-col items-center gap-1 p-1.5 bg-white rounded-lg border border-gray-200 cursor-pointer hover:shadow-sm transition-all min-h-[65px] data-[state=active]:bg-green-50 data-[state=active]:border-green-300"
                    >
                      <Monitor className="h-4 w-4 text-gray-600" />
                      <span className="text-[10px] text-center font-medium text-gray-700 leading-tight break-words max-w-full px-1">Simulations</span>
                    </TabsTrigger>
                    <TabsTrigger 
                      value="simulation-skills"
                      className="flex flex-col items-center gap-1 p-1.5 bg-white rounded-lg border border-gray-200 cursor-pointer hover:shadow-sm transition-all min-h-[65px] data-[state=active]:bg-green-50 data-[state=active]:border-green-300"
                    >
                      <Zap className="h-4 w-4 text-gray-600" />
                      <span className="text-[10px] text-center font-medium text-gray-700 leading-tight break-words max-w-full px-1">Simulation Skills</span>
                    </TabsTrigger>
                  </TabsList>

                {/* Lab: Isolated Skills */}
                <TabsContent value="isolated-skills" className="space-y-4 mt-6">
                  <h4 className="text-lg font-medium text-gray-900">Lab: Isolated Skills</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { key: "establishingIntravenousAccess", label: "Establishing Intravenous Access" },
                      { key: "administeringIVInfusionMedication", label: "Administering IV Infusion Medication" },
                      { key: "administeringIVBolusMedication", label: "Administering IV Bolus Medication" },
                      { key: "administeringIMInjection", label: "Administering IM Injection" },
                      { key: "establishingIntraosseousAccess", label: "Establishing Intraosseous Access" },
                      { key: "performingPPVWithBVM", label: "Performing PPV with BVM" },
                      { key: "performingOralEndotrachealSuctioning", label: "Performing Oral Endotracheal Suctioning" },
                      { key: "performingFBAORemovalMagillForceps", label: "Performing FBAO removal using Magill Forceps" },
                      { key: "performingCricothyrotomy", label: "Performing Cricothyrotomy" },
                      { key: "insertingSupraglotticAirway", label: "Inserting Supraglottic Airway" },
                      { key: "performingNeedleDecompressionChest", label: "Performing Needle Decompression of the Chest" },
                      { key: "performingSynchronizedCardioversion", label: "Performing Synchronized Cardioversion" },
                      { key: "performingDefibrillation", label: "Performing Defibrillation" },
                      { key: "performingTranscutaneousPacing", label: "Performing Transcutaneous Pacing" },
                      { key: "performingChestCompressions", label: "Performing Chest Compressions" },
                      { key: "endTidalCO2WaveformCapnography", label: "End-tidal CO2 Waveform Capnography" },
                      { key: "settingUpIVFluidAdministrationSet", label: "Setting up an IV Fluid Administration Set and Drip Rate" },
                      { key: "assemblingPreloads", label: "Assembling Preloads" },
                      { key: "drawFromAmpuleOrVial", label: "Draw from an Ampule or Vial" },
                      { key: "administeringIntranasalMedication", label: "Administering Intranasal Medication" },
                      { key: "administeringSQInjections", label: "Administering SQ Injections" }
                    ].map(item => (
                      <RequirementItem 
                        key={item.key} 
                        title={item.label} 
                        required={requiredTotals[item.key] || 0} 
                        fieldKey={item.key} 
                        onChange={handleInputChange} 
                        description={`Lab skill: ${item.label.toLowerCase()}`}
                        disabled={!useCustomRequirements}
                      />
                    ))}
                  </div>
                </TabsContent>

                {/* Required Simulations */}
                <TabsContent value="required-simulations" className="space-y-4 mt-6">
                  <h4 className="text-lg font-medium text-gray-900">Lab: Required Simulations</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { key: "traumaSimulationPeds", label: "Trauma Simulation (Peds)" },
                      { key: "traumaSimulationAdult", label: "Trauma Simulation (Adult)" },
                      { key: "psychiatricSimulation", label: "Psychiatric Simulation" },
                      { key: "complicatedOBDeliveryProlapsedCord", label: "Complicated OB Delivery-Prolapsed Cord" },
                      { key: "complicatedOBDeliveryBreechDelivery", label: "Complicated OB Delivery-Breech Delivery" },
                      { key: "distressedNeonateSimulation", label: "Distressed Neonate Simulation" },
                      { key: "cardiacComplaintSimulation", label: "Cardiac Complaint Simulation" },
                      { key: "cardiacArrestSimulation", label: "Cardiac Arrest Simulation" },
                      { key: "strokeSimulationGeriatric", label: "Stroke Simulation (Geriatric)" },
                      { key: "respiratorySimulationPeds", label: "Respiratory Simulation (Peds)" },
                      { key: "respiratorySimulationGeriatric", label: "Respiratory Simulation (Geriatric)" },
                      { key: "sepsisSimulationGeriatric", label: "Sepsis Simulation (Geriatric)" },
                      { key: "behavioralSimulation", label: "Behavioral Simulation" },
                      { key: "uncomplicatedOBDelivery", label: "Uncomplicated OB Delivery" },
                      { key: "cardiacDysrhythmiaSimulation", label: "Cardiac Dysrhythmia Simulation" },
                      { key: "neurologicalSimulation", label: "Neurological Simulation" },
                      { key: "respiratorySimulation", label: "Respiratory Simulation" },
                      { key: "otherMedicalSimulation", label: "Other Medical Simulation" },
                      { key: "cardiacArrest", label: "Cardiac Arrest" },
                      { key: "distressedNeonate", label: "Distressed Neonate" },
                      { key: "obDeliveryNormalAbnormal", label: "OB Delivery Normal/Abnormal" }
                    ].map(item => (
                      <RequirementItem 
                        key={item.key} 
                        title={item.label} 
                        required={requiredTotals[item.key] || 0} 
                        fieldKey={item.key} 
                        onChange={handleInputChange} 
                        description={`Lab simulation: ${item.label.toLowerCase()}`}
                        disabled={!useCustomRequirements}
                      />
                    ))}
                  </div>
                </TabsContent>

                {/* Simulation Skills */}
                <TabsContent value="simulation-skills" className="space-y-4 mt-6">
                  <h4 className="text-lg font-medium text-gray-900">Simulation Skills</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { key: "defibrillationSim", label: "Defibrillation" },
                      { key: "synchronizedCardioversionSim", label: "Synchronized Cardioversion" },
                      { key: "transcutaneousPacingSim", label: "Transcutaneous Pacing" },
                      { key: "performingPPVWithBVMSim", label: "Performing PPV with BVM" },
                      { key: "performingChestCompressionsSim", label: "Performing Chest Compressions" },
                      { key: "endotrachealIntubation", label: "Endotracheal Intubation" },
                      { key: "supraglotticAirwaySim", label: "Supraglottic Airway" },
                      { key: "performingEndotrachealSuctioningSim", label: "Performing Endotracheal Suctioning" },
                      { key: "fbaoRemovalMagillForceptsSim", label: "FBAO removal with Magill Forceps" },
                      { key: "cricothyrotomySim", label: "Cricothyrotomy" },
                      { key: "needleDecompressionSim", label: "Needle Decompression" },
                      { key: "establishingIOAccessSim", label: "Establishing IO Access" },
                      { key: "ivInfusionMedicationSim", label: "IV Infusion Medication" },
                      { key: "imInjectionSim", label: "IM Injection" },
                      { key: "intranasalMedicationSim", label: "Intranasal Medication" },
                      { key: "intraosseousMedicationSim", label: "Intraosseous Medication" },
                      { key: "otherMedAdministrationSim", label: "Other Med. Administration (PO/SL/TD/Etc.)" },
                      { key: "venousBloodSamplingSim", label: "Venous Blood Sampling (Labs)" },
                      { key: "endTidalCO2MonitoringInterpretationSim", label: "End-tidal CO2 Monitoring & Interpretation of Waveform Capnography" }
                    ].map(item => (
                      <RequirementItem 
                        key={item.key} 
                        title={item.label} 
                        required={requiredTotals[item.key] || 0} 
                        fieldKey={item.key} 
                        onChange={handleInputChange} 
                        description={`Simulation skill: ${item.label.toLowerCase()}`}
                        disabled={!useCustomRequirements}
                      />
                    ))}
                  </div>
                </TabsContent>
                </Tabs>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};


