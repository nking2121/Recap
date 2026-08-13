import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { ArrowLeft, Save, RotateCcw } from "lucide-react";
import { Link } from "wouter";

const ABBREV: Record<string, string> = { icu: 'ICU', als: 'ALS', bvm: 'BVM', cpr: 'CPR', aed: 'AED', iv: 'IV', io: 'IO', ecg: 'ECG', pcr: 'PCR', ppv: 'PPV', co2: 'CO2' };
const CUSTOM_LABELS: Record<string, string> = {
  clinical_other: 'Clinical - Other',
  // Shared skill labels
  iv_access: 'IV Access',
  io_access: 'IO Access',
  iv_infusion_medication: 'IV Infusion Medication',
  iv_bolus_medication: 'IV Bolus Medication',
  im_injection: 'IM Injection',
  ppv_with_bvm: 'PPV with BVM',
  endotracheal_intubation: 'Endotracheal Intubation',
  endotracheal_suctioning: 'Performing Endotracheal Suctioning',
  supraglottic_airway: 'Supraglottic Airway',
  fbao_removal_magill_forceps: 'FBAO Removal with Magill Forceps',
  cricothyrotomy: 'Cricothyrotomy',
  needle_decompression: 'Needle Decompression',
  defibrillation: 'Defibrillation',
  synchronized_cardioversion: 'Synchronized Cardioversion',
  transcutaneous_pacing: 'Transcutaneous Pacing',
  chest_compressions: 'Chest Compressions',
  etco2: 'Waveform Capnography (EtCO2)',
  intranasal_medication: 'Intranasal Medication',
  intraosseous_medication: 'Intraosseous Medication',
  other_med_admin: 'Other Med Administration (PO/SL/TD/Etc)',
  venous_blood_sampling: 'Venous Blood Sampling (Labs)',
  gemsis_elite_pcrs_capstones: 'GEMSIS Elite PCRs (Capstones)',
  // Lab-only
  iv_fluid_admin_set: 'Setting up an IV Fluid Administration Set and Drip Rate',
  assembling_preloads: 'Assembling Preloads',
  draw_from_ampule_vial: 'Draw from an Ampule or Vial',
  sq_injection: 'Administering SQ Injections',
  skills_completed: 'Skills Completed',
  // Simulations
  trauma_simulation_peds: 'Trauma Simulation (Peds)',
  trauma_simulation_adult: 'Trauma Simulation (Adult)',
  psychiatric_simulation: 'Psychiatric Simulation',
  complicated_ob_prolapsed_cord: 'Complicated OB Delivery-Prolapsed Cord',
  complicated_ob_breech_delivery: 'Complicated OB Delivery-Breech Delivery',
  distressed_neonate_simulation: 'Distressed Neonate Simulation',
  cardiac_complaint_simulation: 'Cardiac Complaint Simulation',
  cardiac_arrest_simulation: 'Cardiac Arrest Simulation',
  stroke_simulation_geriatric: 'Stroke Simulation (Geriatric)',
  respiratory_simulation_peds: 'Respiratory Simulation (Peds)',
  respiratory_simulation_geriatric: 'Respiratory Simulation (Geriatric)',
  sepsis_simulation_geriatric: 'Sepsis Simulation (Geriatric)',
  behavioral_simulation: 'Behavioral Simulation',
  uncomplicated_ob_delivery: 'Uncomplicated OB Delivery',
  cardiac_dysrhythmia_simulation: 'Cardiac Dysrhythmia Simulation',
  neurological_simulation: 'Neurological Simulation',
  respiratory_simulation: 'Respiratory Simulation',
  other_medical_simulation: 'Other Medical Simulation',
  ob_delivery_normal_abnormal: 'OB Delivery Normal/Abnormal',
};
const toLabel = (s: string) => CUSTOM_LABELS[s] ?? s.replace(/_/g, ' ').replace(/\b\w+/g, w => ABBREV[w.toLowerCase()] ?? (w.charAt(0).toUpperCase() + w.slice(1)));

function ReqCard({ req, isOverrideMode, onUpdate }: { req: any; isOverrideMode: boolean; onUpdate: (id: string, field: string, value: any) => void }) {
  const nssLocked = !isOverrideMode && req.isNss;
  const label = toLabel(req.subcategory);
  const [localValue, setLocalValue] = useState(String(req.requiredTotal ?? 0));
  useEffect(() => { setLocalValue(String(req.requiredTotal ?? 0)); }, [req.requiredTotal]);
  return (
    <div className="space-y-2">
      <Label className={nssLocked ? 'text-gray-400' : ''}>
        {label}
        {req.isNss && <span className="ml-2 text-xs font-normal bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">NSS</span>}
      </Label>
      <Input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value.replace(/[^0-9]/g, ''))}
        onBlur={() => {
          const num = parseInt(localValue) || 0;
          setLocalValue(String(num));
          onUpdate(req.id, 'requiredTotal', num);
        }}
        onFocus={(e) => e.target.select()}
        className={`w-full ${nssLocked ? 'bg-gray-50 text-gray-400 cursor-not-allowed' : ''}`}
        disabled={nssLocked}
      />
    </div>
  );
}

function ReadOnlyTotal({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-2">
      <Label className="text-gray-700 font-medium">{label}</Label>
      <Input type="number" value={value} readOnly className="w-full bg-gray-50 font-semibold cursor-not-allowed" />
    </div>
  );
}

export default function ManageParamedicRequirements() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const urlParams = new URLSearchParams(window.location.search);
  const cohortId = urlParams.get('cohortId');
  const cohortName = urlParams.get('cohortName') ?? '';
  const isOverrideMode = !!cohortId;

  // Fetch requirements — cohort-specific overrides in custom mode, global defaults otherwise
  const queryKey = isOverrideMode
    ? [`/api/cohorts/${cohortId}/requirements-with-defaults?certificationLevel=paramedic`]
    : ['/api/paramedic-requirements'];
  const { data: dbRequirements, isLoading } = useQuery({ queryKey });

  // State for editing requirements
  const [editingRequirements, setEditingRequirements] = useState<any[]>([]);
  const [isEditing, setIsEditing] = useState(false);

  // Initialize editing state when requirements are loaded
  useEffect(() => {
    if (dbRequirements) {
      setEditingRequirements([...dbRequirements]);
    }
  }, [dbRequirements]);

  // Handle requirement updates
  const handleRequirementUpdate = (id: string, field: string, value: any) => {
    setEditingRequirements(prev => 
      prev.map(req => 
        req.id === id ? { ...req, [field]: value } : req
      )
    );
  };

  // Save all changes
  const saveChanges = async () => {
    try {
      if (isOverrideMode) {
        const payload = editingRequirements.map((req: any) => ({
          category: req.category,
          subcategory: req.subcategory,
          requiredTotal: req.requiredTotal,
        }));
        await apiRequest('POST', `/api/cohorts/${cohortId}/requirements/bulk`, payload);
        queryClient.invalidateQueries({ queryKey: [`/api/cohorts/${cohortId}/requirements-with-defaults?certificationLevel=paramedic`] });
        toast({ title: "Success", description: `Custom requirements saved for ${cohortName}.` });
      } else {
        await apiRequest('POST', '/api/paramedic-requirements/bulk', editingRequirements);
        queryClient.invalidateQueries({ queryKey: ['/api/paramedic-requirements'] });
        toast({ title: "Success", description: "Requirements updated successfully" });
      }
      setIsEditing(false);
    } catch (error) {
      toast({ title: "Error", description: "Failed to save requirements", variant: "destructive" });
    }
  };

  // Reset to original values
  const resetChanges = () => {
    setEditingRequirements([...dbRequirements]);
    setIsEditing(false);
  };

  // Seed OEMS requirements (for admin use)
  const seedOemsRequirements = async () => {
    try {
      await apiRequest('POST', '/api/paramedic-requirements/seed-oems');
      queryClient.invalidateQueries({ queryKey: ['/api/paramedic-requirements'] });
      toast({ title: "Success", description: "OEMS requirements seeded successfully" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to seed OEMS requirements", variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading requirements...</p>
        </div>
      </div>
    );
  }

  const reqsByCategory = (editingRequirements ?? []).reduce((acc: Record<string, any[]>, req: any) => {
    if (!acc[req.category]) acc[req.category] = [];
    acc[req.category].push(req);
    return acc;
  }, {});

  const findReq = (subcategory: string) =>
    (editingRequirements ?? []).find((r: any) => r.subcategory === subcategory);

  const fieldSubcats = ['field_ambulance', 'field_med_first_responder'];
  const clinicalSubcats = ['emergency_department', 'clinical_other', 'labor_and_delivery', 'icu', 'psychiatric', 'cath_lab', 'operating_room', 'pediatrics_clinical'];
  const totalField = fieldSubcats.reduce((sum, k) => sum + (findReq(k)?.requiredTotal ?? 0), 0);
  const totalClinical = clinicalSubcats.reduce((sum, k) => sum + (findReq(k)?.requiredTotal ?? 0), 0);

  const renderReq = (req: any) => (
    <ReqCard key={req.id} req={req} isOverrideMode={isOverrideMode} onUpdate={handleRequirementUpdate} />
  );

  const CategoryGrid = ({ categories }: { categories: string[] }) => {
    const reqs = categories.flatMap(cat => reqsByCategory[cat] ?? []);
    if (reqs.length === 0) return <p className="text-sm text-gray-500 italic">No requirements found.</p>;
    return (
      <div className="grid grid-cols-2 gap-4">
        {reqs.map(renderReq)}
      </div>
    );
  };

  const orderedClinicalField = [
    'field_ambulance', 'field_med_first_responder',
    'emergency_department', 'clinical_other',
    'labor_and_delivery', 'icu', 'psychiatric', 'cath_lab',
    'operating_room', 'pediatrics_clinical',
  ];

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/manage-program?tab=requirements">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Program
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {isOverrideMode ? `Custom Requirements — ${cohortName}` : 'Manage Paramedic Requirements'}
            </h1>
            <p className="text-gray-600 mt-1">
              {isOverrideMode
                ? 'Set cohort-specific overrides. All fields including NSS are editable.'
                : 'Set required totals for Paramedic certification tracking'}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={resetChanges}>
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset to Defaults
          </Button>
          <Button onClick={saveChanges} disabled={isEditing}>
            <Save className="w-4 h-4 mr-2" />
            {isEditing ? "Saving..." : "Save Requirements"}
          </Button>
        </div>
      </div>

      {!isOverrideMode && (
        <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200 flex items-center justify-between">
          <div>
            <p className="font-semibold text-yellow-900 text-sm">Admin Actions</p>
            <p className="text-yellow-700 text-xs">Reset to OEMS defaults or seed fresh requirements</p>
          </div>
          <Button variant="outline" onClick={seedOemsRequirements} className="border-yellow-300 text-yellow-700 hover:bg-yellow-100 text-sm">
            Seed OEMS Requirements
          </Button>
        </div>
      )}

      <Tabs defaultValue="field-clinical" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="field-clinical">Field / Clinical</TabsTrigger>
          <TabsTrigger value="assessment">Patient Assessment</TabsTrigger>
          <TabsTrigger value="skills">Skills</TabsTrigger>
          <TabsTrigger value="lab">Lab</TabsTrigger>
        </TabsList>

        <TabsContent value="field-clinical" className="space-y-6 mt-6">
          <h4 className="text-base font-semibold text-gray-800">Clinical &amp; Field Hours</h4>
          <div className="grid grid-cols-2 gap-4">
            {orderedClinicalField.map(subcat => {
              const req = findReq(subcat);
              if (!req) return null;
              return renderReq(req);
            })}
            <ReadOnlyTotal label="Total Clinical (Read Only)" value={totalClinical} />
            <ReadOnlyTotal label="Total Field (Read Only)" value={totalField} />
          </div>
          <div className="pt-4 border-t">
            <h4 className="text-base font-semibold text-gray-800 mb-4">Capstone</h4>
            <div className="grid grid-cols-2 gap-4">
              {[...(reqsByCategory['clinical_field_hours'] ?? []).filter((r: any) => r.subcategory === 'capstone_field_internship'),
                ...(reqsByCategory['capstone'] ?? [])
              ].map(renderReq)}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="assessment" className="space-y-6 mt-6">
          <div>
            <h4 className="text-base font-semibold text-gray-800 mb-4">Patient Assessment by Age</h4>
            <div className="grid grid-cols-2 gap-4">
              {[
                'neonate_0_30_days', 'infant_1month_1year', 'toddler_1_2_years',
                'preschool_3_5_years', 'school_aged_6_12_years', 'adolescent_13_18_years',
                'adult_19_64_years', 'geriatric_65_plus', 'total_pediatric', 'total_patients',
              ].map(subcat => {
                const req = findReq(subcat);
                return req ? renderReq(req) : null;
              })}
            </div>
          </div>
          <div className="pt-4 border-t">
            <h4 className="text-base font-semibold text-gray-800 mb-4">Patient Assessment by Pathology</h4>
            <CategoryGrid categories={['patient_assessment_pathology']} />
          </div>
        </TabsContent>

        <TabsContent value="skills" className="space-y-4 mt-6">
          <h4 className="text-base font-semibold text-gray-800">Skills Completed on Field &amp; Clinical Shifts</h4>
          <div className="grid grid-cols-2 gap-4">
            {[
              'defibrillation', 'synchronized_cardioversion', 'transcutaneous_pacing',
              'ppv_with_bvm', 'chest_compressions', 'endotracheal_intubation',
              'supraglottic_airway', 'endotracheal_suctioning', 'fbao_removal_magill_forceps',
              'cricothyrotomy', 'needle_decompression', 'iv_access',
              'io_access', 'iv_bolus_medication', 'iv_infusion_medication',
              'im_injection', 'intranasal_medication', 'intraosseous_medication',
              'other_med_admin', 'venous_blood_sampling', 'etco2', 'gemsis_elite_pcrs_capstones',
            ].map(subcat => {
              const req = (editingRequirements ?? []).find((r: any) => r.category === 'skills' && r.subcategory === subcat);
              return req ? renderReq(req) : null;
            })}
          </div>
        </TabsContent>

        <TabsContent value="lab" className="space-y-4 mt-6">
          <Tabs defaultValue="lab-isolated" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="lab-isolated">Lab: Isolated Skills</TabsTrigger>
              <TabsTrigger value="lab-simulations">Lab: Simulations</TabsTrigger>
            </TabsList>
            <TabsContent value="lab-isolated" className="space-y-4 mt-6">
              <h4 className="text-base font-semibold text-gray-800">Lab: Isolated Skills Requirements</h4>
              <div className="grid grid-cols-2 gap-4">
                {[
                  'iv_access', 'iv_infusion_medication', 'iv_bolus_medication', 'im_injection',
                  'io_access', 'ppv_with_bvm', 'endotracheal_suctioning', 'fbao_removal_magill_forceps',
                  'cricothyrotomy', 'supraglottic_airway', 'needle_decompression', 'synchronized_cardioversion',
                  'defibrillation', 'transcutaneous_pacing', 'chest_compressions', 'etco2',
                  'iv_fluid_admin_set', 'assembling_preloads', 'draw_from_ampule_vial',
                  'intranasal_medication', 'sq_injection',
                ].map(subcat => {
                  const req = (editingRequirements ?? []).find((r: any) => r.category === 'lab_isolated_skills' && r.subcategory === subcat);
                  return req ? renderReq(req) : null;
                })}
              </div>
            </TabsContent>
            <TabsContent value="lab-simulations" className="space-y-6 mt-6">
              <div>
                <h4 className="text-base font-semibold text-gray-800 mb-4">Lab: Simulations</h4>
                <CategoryGrid categories={['lab_simulations']} />
              </div>
              <div className="pt-4 border-t">
                <h4 className="text-base font-semibold text-gray-800 mb-4">Lab: Simulation Skills</h4>
                <CategoryGrid categories={['simulation_skills']} />
              </div>
            </TabsContent>
          </Tabs>
        </TabsContent>
      </Tabs>
    </div>
  );
}