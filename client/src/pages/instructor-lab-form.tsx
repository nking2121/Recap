import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { CheckCircle, ClipboardCheck, Users, User, BookOpen, Target, AlertCircle, FlaskConical } from "lucide-react";

// Form schema for instructor lab completion
const instructorLabFormSchema = z.object({
  studentId: z.string().min(1, "Student selection is required"),
  cohortId: z.string().min(1, "Cohort selection is required"),
  certificationLevel: z.enum(["emr", "emt", "aemt", "paramedic"], {
    required_error: "Certification level is required",
  }),
  category: z.string().min(1, "Category is required"),
  subcategory: z.string().min(1, "Skill/requirement is required"),
  completionType: z.enum(["skill", "simulation", "scenario"], {
    required_error: "Completion type is required",
  }),
  competencyLevel: z.enum(["successful", "unsuccessful"]).optional(),
  groupMembers: z.array(z.string()).optional(),
  scenarioSkills: z.array(z.string()).optional(),
  studentSkillAssignments: z.record(z.array(z.string())).optional(), // studentId -> skills array
  notes: z.string().optional(),
});

type InstructorLabFormData = z.infer<typeof instructorLabFormSchema>;

// Interactive Skill Steps Checklist Component
function SkillStepsChecklist({ skillName }: { skillName: string }) {
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());
  
  const steps = SKILL_STEPS_DATA[skillName] || [];
  
  const toggleStep = (stepId: string) => {
    const newCompleted = new Set(completedSteps);
    if (newCompleted.has(stepId)) {
      newCompleted.delete(stepId);
    } else {
      newCompleted.add(stepId);
    }
    setCompletedSteps(newCompleted);
  };
  
  const completedCount = completedSteps.size;
  const totalSteps = steps.length;
  const completionPercentage = totalSteps > 0 ? (completedCount / totalSteps) * 100 : 0;
  
  return (
    <div className="space-y-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
      <div className="flex items-center space-x-2">
        <FlaskConical className="h-5 w-5 text-blue-600" />
        <h3 className="font-semibold text-blue-900">Georgia State Skill Manual - Interactive Checklist</h3>
      </div>
      <p className="text-sm text-blue-700">
        Check each step as the student completes it correctly. This is for evaluation tracking only - data is not saved.
      </p>
      
      <div className="space-y-3">
        {steps.map((step, index) => (
          <div key={step.id} className="flex items-start space-x-3">
            <div className="flex items-center space-x-2 min-w-0 flex-1">
              <input
                type="checkbox"
                id={step.id}
                checked={completedSteps.has(step.id)}
                onChange={() => toggleStep(step.id)}
                className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <label
                htmlFor={step.id}
                className={`text-sm font-medium cursor-pointer ${
                  completedSteps.has(step.id) 
                    ? 'text-green-700 line-through' 
                    : 'text-gray-900'
                }`}
              >
                <span className="font-semibold text-blue-600 mr-2">
                  Step {index + 1}:
                </span>
                {step.description}
              </label>
            </div>
          </div>
        ))}
      </div>
      
      <div className="mt-4 p-3 bg-white rounded border">
        <p className="text-sm font-medium text-gray-700 mb-2">
          Progress: {completedCount} of {totalSteps} steps completed
        </p>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-green-600 h-2 rounded-full transition-all duration-300" 
            style={{ width: `${completionPercentage}%` }}
          ></div>
        </div>
        <p className="text-xs text-gray-600 mt-2 italic">
          Checklist for session use only - progress is not saved to database.
        </p>
      </div>
    </div>
  );
}

// Simulation Evaluation Form Component
function SimulationEvaluationForm() {
  const [evaluationResponses, setEvaluationResponses] = useState<Record<string, string>>({});
  const [debriefingNotes, setDebriefingNotes] = useState<Record<string, string>>({});

  const assessmentCriteria = [
    { id: "env-hazards", category: "ASSESSMENT", text: "Assesses the environment and identifies hazards" },
    { id: "primary-assessment", category: "ASSESSMENT", text: "Performs complete primary assessment (LOC & ABCs)" },
    { id: "secondary-assessment", category: "ASSESSMENT", text: "Performs complete secondary assessment" },
    { id: "reassess-patient", category: "ASSESSMENT", text: "Reassess patient appropriately" },
    { id: "team-communication", category: "COMMUNICATION", text: "Communicates effectively with team members" },
    { id: "patient-communication", category: "COMMUNICATION", text: "Communicates effectively with patient and family members (verbal and nonverbal)" },
    { id: "abnormal-findings", category: "COMMUNICATION", text: "Responds appropriately to abnormal findings" },
    { id: "handoff-report", category: "COMMUNICATION", text: "Delivers complete, accurate hand off report to receiving staff" },
    { id: "professionalism", category: "COMMUNICATION", text: "Promotes professionalism" },
    { id: "vital-signs", category: "CLINICAL JUDGEMENT", text: "Interprets vital signs" },
    { id: "subjective-objective", category: "CLINICAL JUDGEMENT", text: "Interprets subjective/objective data (recognizes what is relevant and irrelevant)" },
    { id: "prioritizes-patient", category: "CLINICAL JUDGEMENT", text: "Properly prioritizes patient" },
    { id: "appropriate-interventions", category: "CLINICAL JUDGEMENT", text: "Performs appropriate interventions" },
    { id: "intervention-rationale", category: "CLINICAL JUDGEMENT", text: "Provides rationale for interventions" },
    { id: "evaluates-interventions", category: "CLINICAL JUDGEMENT", text: "Evaluates interventions and outcomes" },
    { id: "field-impression", category: "CLINICAL JUDGEMENT", text: "Identifies appropriate field impression" },
    { id: "delegates-tasks", category: "CLINICAL JUDGEMENT", text: "Delegates tasks appropriately" },
    { id: "standard-precautions", category: "PATIENT SAFETY", text: "Utilizes standard precautions and PPE/BSI" },
    { id: "technology-equipment", category: "PATIENT SAFETY", text: "Manages technology and equipment appropriately" },
    { id: "procedures-correctly", category: "PATIENT SAFETY", text: "Performs procedures correctly" }
  ];

  const debriefingQuestions = [
    { id: "supposed-to-happen", text: "What was suppose to happen? (desired outcomes, patient care goals)" },
    { id: "actually-happened", text: "What actually happened? (discussion and discovery, chronological description of events)" },
    { id: "differences", text: "Were there differences? (compare desired outcomes vs actual outcomes, successes and failures)" },
    { id: "lessons-learned", text: "What can be learned? (key takeaways)" }
  ];

  const handleResponseChange = (criteriaId: string, value: string) => {
    setEvaluationResponses(prev => ({ ...prev, [criteriaId]: value }));
  };

  const handleDebriefingChange = (questionId: string, value: string) => {
    setDebriefingNotes(prev => ({ ...prev, [questionId]: value }));
  };

  const handleCheckAll = (checked: boolean) => {
    if (checked) {
      // Check all assessment criteria
      const allChecked = assessmentCriteria.reduce((acc, criteria) => {
        acc[criteria.id] = "yes";
        return acc;
      }, {} as Record<string, string>);
      setEvaluationResponses(allChecked);
      
      // Check all debriefing questions
      const allDebriefingChecked = debriefingQuestions.reduce((acc, question) => {
        acc[question.id] = "true";
        return acc;
      }, {} as Record<string, string>);
      setDebriefingNotes(allDebriefingChecked);
    } else {
      // Uncheck all
      setEvaluationResponses({});
      setDebriefingNotes({});
    }
  };

  const isAllChecked = () => {
    const allCriteriaChecked = assessmentCriteria.every(criteria => evaluationResponses[criteria.id] === "yes");
    const allDebriefingChecked = debriefingQuestions.every(question => debriefingNotes[question.id] === "true");
    return allCriteriaChecked && allDebriefingChecked;
  };

  const groupedCriteria = assessmentCriteria.reduce((acc, criteria) => {
    if (!acc[criteria.category]) {
      acc[criteria.category] = [];
    }
    acc[criteria.category].push(criteria);
    return acc;
  }, {} as Record<string, typeof assessmentCriteria>);

  return (
    <div className="space-y-6 p-6 bg-slate-50 rounded-lg border border-slate-200">
      <div className="flex items-center space-x-2">
        <Target className="h-5 w-5 text-blue-600" />
        <h3 className="font-semibold text-slate-800">Simulation Evaluation Form</h3>
      </div>
      <p className="text-sm text-slate-600">
        Evaluate the student's performance during the simulation.
      </p>

      {Object.entries(groupedCriteria).map(([category, criteria]) => (
        <div key={category} className="space-y-3 bg-white p-4 rounded-md border border-slate-200">
          <h4 className="font-semibold text-slate-700 border-b border-slate-300 pb-2">{category}</h4>
          {criteria.map((item, index) => (
            <div key={item.id} className="flex items-start space-x-3">
              <Checkbox 
                id={`${item.id}-checkbox`}
                checked={evaluationResponses[item.id] === "yes"}
                onCheckedChange={(checked) => handleResponseChange(item.id, checked ? "yes" : "")}
                className="mt-1"
              />
              <label htmlFor={`${item.id}-checkbox`} className="text-sm font-medium text-slate-700 flex-1 cursor-pointer">
                {item.text}
              </label>
            </div>
          ))}
        </div>
      ))}

      <Separator className="my-6" />

      <div className="space-y-4">
        <h4 className="font-semibold text-green-800 border-b border-green-300 pb-1">POST SIMULATION DEBRIEFING (Discussed)</h4>
        <div className="space-y-3">
          {debriefingQuestions.map((question, index) => (
            <div key={question.id} className="flex items-start space-x-3">
              <input
                type="checkbox"
                id={`debriefing-${question.id}`}
                checked={debriefingNotes[question.id] === "true"}
                onChange={(e) => handleDebriefingChange(question.id, e.target.checked ? "true" : "false")}
                className="h-4 w-4 text-green-600 border-gray-300 rounded focus:ring-green-500 mt-1"
              />
              <label htmlFor={`debriefing-${question.id}`} className="text-sm text-gray-700 flex-1 cursor-pointer">
                <span className="font-semibold text-green-600 mr-2">{index + 1}.</span>
                {question.text}
              </label>
            </div>
          ))}
        </div>
      </div>

      <Separator className="my-6" />

      {/* Check All Section */}
      <div className="bg-blue-50 p-4 rounded-md border border-blue-200">
        <div className="flex items-center space-x-3">
          <Checkbox 
            id="check-all"
            checked={isAllChecked()}
            onCheckedChange={handleCheckAll}
            className="h-5 w-5"
          />
          <label htmlFor="check-all" className="text-sm font-semibold text-blue-800 cursor-pointer">
            Check All Items
          </label>
        </div>
        <p className="text-xs text-blue-600 mt-2">
          Click to select or deselect all evaluation criteria and debriefing questions at once.
        </p>
      </div>
    </div>
  );
}

// Georgia State Skill Manual Steps for EMT Skills
const SKILL_STEPS_DATA: Record<string, Array<{id: string, description: string}>> = {
  "Lifting and Transferring a Patient to a Stretcher": [
    { id: "lift-1", description: "Apply appropriate PPE" },
    { id: "lift-2", description: "Position the stretcher and lower to the proper height of the transfer" },
    { id: "lift-3", description: "Ensure the stretcher is stable and wheels are locked" },
    { id: "lift-4", description: "Obtain appropriate tools to assist with lift and transfer" },
    { id: "lift-5", description: "Communicate lifting plan with other personnel to ensure smooth movements" },
    { id: "lift-6", description: "Ensure that patient is supported appropriately" },
    { id: "lift-7", description: "Using proper lifting techniques, lift the patient onto the stretcher" },
    { id: "lift-8", description: "Ensure the patients head is at the top and feet at the bottom of the stretcher" },
    { id: "lift-9", description: "Secure the patient to the stretcher using patient straps, ensuring they are snug but not too tight" },
    { id: "lift-10", description: "Check patient's comfort and stability adjusting when necessary" }
  ],
  "Inserting an OPA": [
    { id: "opa-1", description: "Apply appropriate PPE" },
    { id: "opa-2", description: "Select appropriately sized airway" },
    { id: "opa-3", description: "Measure airway" },
    { id: "opa-4", description: "Insert the airway without pushing the tongue posteriorly" },
    { id: "opa-5", description: "Evaluator advises \"the patient is gagging and becoming conscious\"" },
    { id: "opa-6", description: "Remove the oropharyngeal airway" }
  ],
  "Inserting a NPA": [
    { id: "npa-1", description: "Apply appropriate PPE" },
    { id: "npa-2", description: "Select appropriately sized airway" },
    { id: "npa-3", description: "Measure airway" },
    { id: "npa-4", description: "Lubricate the distal tip and sides of the device with water soluble lubricant" },
    { id: "npa-5", description: "Insert the airway with the bevel pointing toward the septum" },
    { id: "npa-6", description: "Insert the airway until the flange rests against the nostril" },
    { id: "npa-7", description: "Check for proper airway placement" }
  ],
  "Performing Oral Suctioning": [
    { id: "oral-suction-1", description: "Apply appropriate PPE" },
    { id: "oral-suction-2", description: "Turn on/prepare suction device" },
    { id: "oral-suction-3", description: "Assure adequate suction (300mmHg minimum)" },
    { id: "oral-suction-4", description: "Test suction and recheck" },
    { id: "oral-suction-5", description: "Insert suction tip without suction" },
    { id: "oral-suction-6", description: "Apply suction on the way out" },
    { id: "oral-suction-7", description: "Suction for no more than 15 seconds" },
    { id: "oral-suction-8", description: "Rinse catheter and tubing as necessary" }
  ],
  "Performing FBAO: Adult": [
    { id: "fbao-1", description: "Apply appropriate PPE" },
    { id: "fbao-2", description: "Determine if patient can speak or cough effectively" },
    { id: "fbao-3", description: "Encourage patient to cough" },
    { id: "fbao-4", description: "Position behind patient and locate landmark" },
    { id: "fbao-5", description: "Place thumb side of fist against patient's abdomen above navel and well below the sternum" },
    { id: "fbao-6", description: "Grasp fist with other hand" },
    { id: "fbao-7", description: "Press fist into patient's abdomen with quick inward and upward thrusts" },
    { id: "fbao-8", description: "Repeat until object is expelled or patient becomes unresponsive" },
    { id: "fbao-9", description: "If object comes out, encourage patient to cough and clear airway" }
  ],
  "Ventilating an Adult Patient with a BVM": [
    { id: "bvm-1", description: "Apply appropriate PPE" },
    { id: "bvm-2", description: "Position patient with head in sniffing position" },
    { id: "bvm-3", description: "Insert oropharyngeal or nasopharyngeal airway" },
    { id: "bvm-4", description: "Select appropriately sized mask" },
    { id: "bvm-5", description: "Position thumbs over top half of mask" },
    { id: "bvm-6", description: "Position remaining fingers under angle of jaw" },
    { id: "bvm-7", description: "Combine jaw thrust with mask seal (EC clamp technique)" },
    { id: "bvm-8", description: "Connect reservoir to bag-mask device" },
    { id: "bvm-9", description: "Connect bag-mask device to high flow oxygen" },
    { id: "bvm-10", description: "Ventilate at proper rate and volume" },
    { id: "bvm-11", description: "Observe chest rise and fall" },
    { id: "bvm-12", description: "Check pulse rate and rhythm" }
  ],
  "Application of Automatic Transport Ventilator": [
    { id: "atv-1", description: "Apply appropriate PPE" },
    { id: "atv-2", description: "Assemble the ventilator" },
    { id: "atv-3", description: "Test the ventilator before use" },
    { id: "atv-4", description: "Connect ventilator to oxygen source" },
    { id: "atv-5", description: "Connect ventilator to patient airway" },
    { id: "atv-6", description: "Set appropriate ventilatory rate" },
    { id: "atv-7", description: "Set appropriate tidal volume" },
    { id: "atv-8", description: "Monitor chest rise and fall" },
    { id: "atv-9", description: "Monitor patient's color and pulse oximetry" },
    { id: "atv-10", description: "Adjust settings as needed" }
  ],
  "Application of CPAP": [
    { id: "cpap-1", description: "Apply appropriate PPE" },
    { id: "cpap-2", description: "Explain procedure to patient" },
    { id: "cpap-3", description: "Place patient in sitting position" },
    { id: "cpap-4", description: "Assemble CPAP device per manufacturer's instructions" },
    { id: "cpap-5", description: "Connect to oxygen source at prescribed flow rate" },
    { id: "cpap-6", description: "Apply mask to patient's face" },
    { id: "cpap-7", description: "Secure mask with head strap" },
    { id: "cpap-8", description: "Monitor patient response" },
    { id: "cpap-9", description: "Check for mask leaks" },
    { id: "cpap-10", description: "Reassess patient's respiratory effort and vital signs" }
  ],
  "Administering Oxygen by Nasal Cannula": [
    { id: "nc-1", description: "Apply appropriate PPE" },
    { id: "nc-2", description: "Gather appropriate equipment" },
    { id: "nc-3", description: "Explain procedure to patient" },
    { id: "nc-4", description: "Connect nasal cannula to oxygen regulator/flowmeter" },
    { id: "nc-5", description: "Set flow rate as ordered (1-6 LPM)" },
    { id: "nc-6", description: "Check for oxygen flow through nasal cannula" },
    { id: "nc-7", description: "Place nasal cannula on patient with prongs in nares" },
    { id: "nc-8", description: "Adjust head strap for comfort" },
    { id: "nc-9", description: "Monitor patient response to oxygen therapy" }
  ],
  "Administering Oxygen by Non-Rebreather": [
    { id: "nrb-1", description: "Apply appropriate PPE" },
    { id: "nrb-2", description: "Gather appropriate equipment" },
    { id: "nrb-3", description: "Explain procedure to patient" },
    { id: "nrb-4", description: "Connect non-rebreather mask to oxygen regulator/flowmeter" },
    { id: "nrb-5", description: "Set flow rate to 10-15 LPM" },
    { id: "nrb-6", description: "Allow reservoir bag to inflate completely" },
    { id: "nrb-7", description: "Place mask over patient's nose and mouth" },
    { id: "nrb-8", description: "Adjust head strap for comfort and seal" },
    { id: "nrb-9", description: "Ensure reservoir bag does not completely deflate during inspiration" },
    { id: "nrb-10", description: "Monitor patient response to oxygen therapy" }
  ],
  "Cardiac Monitoring: 12-lead ECG Acquisition and Transmission": [
    { id: "ecg-1", description: "Apply appropriate PPE" },
    { id: "ecg-2", description: "Explain procedure to patient" },
    { id: "ecg-3", description: "Position patient supine" },
    { id: "ecg-4", description: "Expose patient's chest appropriately" },
    { id: "ecg-5", description: "Clean electrode sites as needed" },
    { id: "ecg-6", description: "Apply electrodes to chest in proper positions" },
    { id: "ecg-7", description: "Apply limb electrodes to extremities" },
    { id: "ecg-8", description: "Connect lead wires to electrodes" },
    { id: "ecg-9", description: "Turn on ECG machine and select 12-lead mode" },
    { id: "ecg-10", description: "Ensure good signal quality and minimal artifact" },
    { id: "ecg-11", description: "Acquire and print 12-lead ECG" },
    { id: "ecg-12", description: "Transmit ECG to receiving facility if required" }
  ],
  "Performing a Comprehensive Physical Assessment (Vitals, SPO2, Glucose)": [
    { id: "assessment-1", description: "Apply appropriate PPE" },
    { id: "assessment-2", description: "Introduce yourself and explain procedure" },
    { id: "assessment-3", description: "Obtain patient's blood pressure" },
    { id: "assessment-4", description: "Obtain patient's pulse rate and quality" },
    { id: "assessment-5", description: "Obtain patient's respiratory rate and quality" },
    { id: "assessment-6", description: "Obtain patient's temperature" },
    { id: "assessment-7", description: "Apply pulse oximeter and obtain SPO2" },
    { id: "assessment-8", description: "Perform blood glucose test if indicated" },
    { id: "assessment-9", description: "Assess skin color, temperature, and condition" },
    { id: "assessment-10", description: "Document all findings accurately" }
  ],
  "Performing CPR: Adult": [
    { id: "cpr-adult-1", description: "Apply appropriate PPE" },
    { id: "cpr-adult-2", description: "Check for responsiveness and breathing" },
    { id: "cpr-adult-3", description: "Call for help and request AED" },
    { id: "cpr-adult-4", description: "Position patient on firm, flat surface" },
    { id: "cpr-adult-5", description: "Position hands correctly on lower half of breastbone" },
    { id: "cpr-adult-6", description: "Begin chest compressions at least 2 inches deep" },
    { id: "cpr-adult-7", description: "Compress at rate of 100-120 per minute" },
    { id: "cpr-adult-8", description: "Allow complete chest recoil between compressions" },
    { id: "cpr-adult-9", description: "Provide 30 compressions followed by 2 breaths" },
    { id: "cpr-adult-10", description: "Continue cycles until help arrives or patient responds" }
  ],
  "Defibrillation: Automated or Semi-Automated": [
    { id: "aed-1", description: "Apply appropriate PPE" },
    { id: "aed-2", description: "Turn on AED and follow voice prompts" },
    { id: "aed-3", description: "Expose patient's chest and ensure it is dry" },
    { id: "aed-4", description: "Apply AED pads as shown in diagram" },
    { id: "aed-5", description: "Ensure all personnel are clear of patient" },
    { id: "aed-6", description: "Press analyze button when prompted" },
    { id: "aed-7", description: "If shock advised, ensure all are clear" },
    { id: "aed-8", description: "Press shock button when prompted" },
    { id: "aed-9", description: "Resume CPR immediately after shock" },
    { id: "aed-10", description: "Continue following AED prompts" }
  ],
  "Ventilating a Pediatric Patient with a BVM": [
    { id: "ped-bvm-1", description: "Apply appropriate PPE" },
    { id :"ped-bvm-2", description: "Select appropriately sized pediatric mask" },
    { id: "ped-bvm-3", description: "Position infant/child with head in neutral position" },
    { id: "ped-bvm-4", description: "Insert appropriately sized airway adjunct if needed" },
    { id: "ped-bvm-5", description: "Create seal using EC clamp technique" },
    { id: "ped-bvm-6", description: "Ventilate at appropriate pediatric rate" },
    { id: "ped-bvm-7", description: "Use just enough volume to make chest rise" },
    { id: "ped-bvm-8", description: "Observe for adequate chest rise and fall" },
    { id: "ped-bvm-9", description: "Monitor heart rate and color" }
  ],
  "Performing CPR: Pediatric": [
    { id: "cpr-ped-1", description: "Apply appropriate PPE" },
    { id: "cpr-ped-2", description: "Check for responsiveness and breathing" },
    { id: "cpr-ped-3", description: "Call for help and request pediatric AED" },
    { id: "cpr-ped-4", description: "Position child on firm, flat surface" },
    { id: "cpr-ped-5", description: "Use heel of one or two hands for compressions" },
    { id: "cpr-ped-6", description: "Compress at least 1/3 the depth of chest" },
    { id: "cpr-ped-7", description: "Compress at rate of 100-120 per minute" },
    { id: "cpr-ped-8", description: "Allow complete chest recoil" },
    { id: "cpr-ped-9", description: "Provide 30 compressions followed by 2 breaths" },
    { id: "cpr-ped-10", description: "Continue cycles until help arrives" }
  ],
  "Applying a Cervical Collar & LSB": [
    { id: "ccollar-1", description: "Apply appropriate PPE" },
    { id: "ccollar-2", description: "Maintain manual cervical spine stabilization" },
    { id: "ccollar-3", description: "Assess neck for injury, deformity, or tenderness" },
    { id: "ccollar-4", description: "Select appropriately sized cervical collar" },
    { id: "ccollar-5", description: "Apply collar without moving patient's head" },
    { id: "ccollar-6", description: "Secure collar properly" },
    { id: "ccollar-7", description: "Continue manual stabilization" },
    { id: "ccollar-8", description: "Log roll patient onto long spine board" },
    { id: "ccollar-9", description: "Secure patient to board with straps" },
    { id: "ccollar-10", description: "Immobilize head with head blocks and tape" }
  ],
  "Hemorrhage Control and Shock Management": [
    { id: "hemorrhage-1", description: "Apply appropriate PPE" },
    { id: "hemorrhage-2", description: "Identify source of bleeding" },
    { id: "hemorrhage-3", description: "Apply direct pressure to bleeding site" },
    { id: "hemorrhage-4", description: "Elevate extremity if no fracture suspected" },
    { id: "hemorrhage-5", description: "Apply pressure bandage over direct pressure" },
    { id: "hemorrhage-6", description: "If bleeding continues, apply tourniquet if indicated" },
    { id: "hemorrhage-7", description: "Treat for shock - position patient appropriately" },
    { id: "hemorrhage-8", description: "Maintain body temperature" },
    { id: "hemorrhage-9", description: "Monitor vital signs" },
    { id: "hemorrhage-10", description: "Provide high-flow oxygen" }
  ],
  "Splinting a Suspected Long Bone Injury": [
    { id: "splint-1", description: "Apply appropriate PPE" },
    { id: "splint-2", description: "Assess distal pulse, motor, and sensation" },
    { id: "splint-3", description: "Control any bleeding at injury site" },
    { id: "splint-4", description: "Select appropriately sized splinting material" },
    { id: "splint-5", description: "Pad splint appropriately to prevent pressure points" },
    { id: "splint-6", description: "Immobilize joint above and below injury" },
    { id: "splint-7", description: "Apply splint without causing additional pain" },
    { id: "splint-8", description: "Secure splint with ties or straps" },
    { id: "splint-9", description: "Reassess distal pulse, motor, and sensation" },
    { id: "splint-10", description: "Monitor for changes in circulation" }
  ],
  "Application of a Traction Splint": [
    { id: "traction-1", description: "Apply appropriate PPE" },
    { id: "traction-2", description: "Assess distal pulse, motor, and sensation" },
    { id: "traction-3", description: "Measure splint against uninjured leg" },
    { id: "traction-4", description: "Apply ankle hitch to injured leg" },
    { id: "traction-5", description: "Apply manual traction" },
    { id: "traction-6", description: "Position splint under injured leg" },
    { id: "traction-7", description: "Apply ischial strap" },
    { id: "traction-8", description: "Connect ankle hitch to splint" },
    { id: "traction-9", description: "Apply mechanical traction gradually" },
    { id: "traction-10", description: "Secure leg to splint with Velcro straps" },
    { id: "traction-11", description: "Reassess distal pulse, motor, and sensation" }
  ],
  "Establishing Intravenous Access": [
    { id: "iv-1", description: "Apply appropriate PPE" },
    { id: "iv-2", description: "Check selected IV fluid for correct IV fluid, expiration date, and clarity" },
    { id: "iv-3", description: "Select appropriately sized catheter" },
    { id: "iv-4", description: "Select appropriate IV administration set" },
    { id: "iv-5", description: "Correctly prepare IV administration set" },
    { id: "iv-6", description: "Cut or tear tape/op site prior to venipuncture" },
    { id: "iv-7", description: "Apply constricting band (tourniquet) and check for a distal pulse" },
    { id: "iv-8", description: "Palpate suitable vein and cleanse site using aseptic technique" },
    { id: "iv-9", description: "State \"Open Sharp\" when catheter is removed from package container" },
    { id: "iv-10", description: "Apply traction using non-dominant hand to secure the vein at the insertion site" },
    { id: "iv-11", description: "Advise patient of stick prior to inserting needle" },
    { id: "iv-12", description: "Insert needle at proper angle and notes flashback" },
    { id: "iv-13", description: "Lower angle of needle and insert another 2-3 mm" },
    { id: "iv-14", description: "Advance catheter while maintaining position of the needle" },
    { id: "iv-15", description: "Take care not to touch/contaminate the catheter during cannulation" },
    { id: "iv-16", description: "Release tourniquet and occludes vein proximal to the catheter to minimize blood loss from the hub" },
    { id: "iv-17", description: "Remove needle and dispose needle in sharps container" },
    { id: "iv-18", description: "Connect IV tubing to catheter and opens roller clamp for a brief period to assure patency" },
    { id: "iv-19", description: "Secure catheter and IV line" },
    { id: "iv-20", description: "Check IV site for edema, redness, and pain" },
    { id: "iv-21", description: "Adjust flow rate as appropriate" }
  ],
  "Administering IV Infusion": [
    { id: "iv-infusion-1", description: "Apply appropriate PPE" },
    { id: "iv-infusion-2", description: "Flush the IV to ensure proper placement and patency" },
    { id: "iv-infusion-3", description: "Obtain patients allergy and medication information" },
    { id: "iv-infusion-4", description: "Verify 6 Rights of medication administration" },
    { id: "iv-infusion-5", description: "Explain the procedure to the patient" },
    { id: "iv-infusion-6", description: "Select the correct medication" },
    { id: "iv-infusion-7", description: "Check selected medication for concentration, discoloration, and expiration date" },
    { id: "iv-infusion-8", description: "Properly label the medication with name, date, dose and time" },
    { id: "iv-infusion-9", description: "Prepare infusion the proper rate using an infusion pump or gravity system" },
    { id: "iv-infusion-10", description: "Verbalize a 2nd check of medication for proper medication, concentration, discoloration, and expiration date" },
    { id: "iv-infusion-11", description: "Monitor the patient's vital signs and for any adverse reactions" },
    { id: "iv-infusion-12", description: "Throughout infusion, ensure line is free of kinks or obstructions" },
    { id: "iv-infusion-13", description: "Once the infusion if complete, flush the catheter to ensure all medication is administered" }
  ],
  "Administering IV Bolus": [
    { id: "iv-bolus-1", description: "Apply appropriate PPE" },
    { id: "iv-bolus-2", description: "Ensure IV is flowing with no signs of infiltration" },
    { id: "iv-bolus-3", description: "Obtain patients allergy and medication information" },
    { id: "iv-bolus-4", description: "Verify 6 Rights of medication administration" },
    { id: "iv-bolus-5", description: "Explain the procedure to the patient" },
    { id: "iv-bolus-6", description: "Select the correct medication" },
    { id: "iv-bolus-7", description: "Check selected medication for concentration, discoloration, and expiration date" },
    { id: "iv-bolus-8", description: "Calculate the correct amount of volume to be administered" },
    { id: "iv-bolus-9", description: "Prepare medication from vial, ampule, or preload appropriately" },
    { id: "iv-bolus-10", description: "Assure air is expelled from syringe and correct dose is drawn up" },
    { id: "iv-bolus-11", description: "Verbalize a 2nd check of medication for proper medication, concentration, discoloration, and expiration date" },
    { id: "iv-bolus-12", description: "Assure aseptic technique when connecting syringe to IV line" },
    { id: "iv-bolus-13", description: "Stop IV flow (either by using slide clamp, roller clamp, or by pinching IV tubing proximal to the syringe)" },
    { id: "iv-bolus-14", description: "Administer medication at appropriate push rate" },
    { id: "iv-bolus-15", description: "Dispose of syringe in proper container" },
    { id: "iv-bolus-16", description: "Flushes tubing for short period of time to assure medication has cleared IV line" },
    { id: "iv-bolus-17", description: "Adjust flow rate as appropriate" },
    { id: "iv-bolus-18", description: "Monitor patient for effects of medication and adverse reaction" }
  ],
  "Administering IM Injection": [
    { id: "im-1", description: "Apply appropriate PPE" },
    { id: "im-2", description: "Obtain patient allergy and medication information" },
    { id: "im-3", description: "Verify 6 Rights of medication administration" },
    { id: "im-4", description: "Explain the procedure to the patient" },
    { id: "im-5", description: "Select the correct medication" },
    { id: "im-6", description: "Check the medication for concentration, expiration date, clarity, and discoloration" },
    { id: "im-7", description: "Select proper needle and syringe (19-22 ga, 1-2 in long needle)" },
    { id: "im-8", description: "Prepare correct amount of medication" },
    { id: "im-9", description: "State \"Open Sharps\" whenever needle is uncapped" },
    { id: "im-10", description: "Choose and cleanse injection site appropriately" },
    { id: "im-11", description: "Confirm correct drug and dose at least twice" },
    { id: "im-12", description: "Stretch skin for injection" },
    { id: "im-13", description: "Insert needle at 90 degrees" },
    { id: "im-14", description: "Aspirate for blood, and if no blood injects medication properly" },
    { id: "im-15", description: "Remove needle and dispose in sharps container" },
    { id: "im-16", description: "Cover the site of the injection properly" },
    { id: "im-17", description: "Monitor patient for effects of medication and adverse reaction" }
  ],
  "Establishing IO Access": [
    { id: "io-1", description: "Apply appropriate PPE" },
    { id: "io-2", description: "Explain procedure to patient, if appropriate" },
    { id: "io-3", description: "Check IV fluid for proper fluid, clarity, and expiration date" },
    { id: "io-4", description: "Select appropriate administration set, IO device, syringe, and other equipment" },
    { id: "io-5", description: "Prepare syringe and extension tubing" },
    { id: "io-6", description: "Cut or tear tape (prior to IO insertion)" },
    { id: "io-7", description: "Identify proper site for IO insertion" },
    { id: "io-8", description: "Use aseptic technique to properly cleanse insertion site" },
    { id: "io-9", description: "Stabilize site, for tibial site ensure stabilization without cupping" },
    { id: "io-10", description: "Insert IO needle at 90-degree angle" },
    { id: "io-11", description: "Unscrew and remove stylet from needle" },
    { id: "io-12", description: "Dispose of needle in sharps container" },
    { id: "io-13", description: "Attach extension set to IO needle and administer approximately 1 mL of saline then aspirate to ensure proper placement" },
    { id: "io-14", description: "Slowly injects saline to verify proper placement of needle" },
    { id: "io-15", description: "Adjust flow rate as appropriate" },
    { id: "io-16", description: "Secure needle with tape and bulky dressing or commercial IO device" }
  ],
  "Performing PPV BVM": [
    { id: "ppv-1", description: "Apply appropriate PPE" },
    { id: "ppv-2", description: "Assess ventilatory status" },
    { id: "ppv-3", description: "Manually opens the airway" },
    { id: "ppv-4", description: "Inspect mouth for foreign material" },
    { id: "ppv-5", description: "Properly insert basic airway adjunct" },
    { id: "ppv-6", description: "Fit appropriately sized mask to appropriately sized BVM" },
    { id: "ppv-7", description: "Create a tight mask to face seal without closing the airway" },
    { id: "ppv-8", description: "Obtain adequate ventilation within 30 seconds" },
    { id: "ppv-9", description: "Observe for chest rise/fall and evaluates compliance" },
    { id: "ppv-10", description: "Connect oxygen at appropriate rate to fill reservoir" },
    { id: "ppv-11", description: "Provide ventilations with adequate minute & tidal volume" },
    { id: "ppv-12", description: "Assess lung sounds" },
    { id: "ppv-13", description: "Reassess & monitor patient's response to ventilations" }
  ],
  "Performing Oral/ET Suctioning": [
    { id: "suction-1", description: "Apply appropriate PPE" },
    { id: "suction-2", description: "Explain procedure to the patient, if appropriate" },
    { id: "suction-3", description: "Correctly assembles and test suction equipment" },
    { id: "suction-4", description: "Obtain sterile water" },
    { id: "suction-5", description: "Have assistant preoxygenate the patient" },
    { id: "suction-6", description: "Correctly measures suction catheter" },
    { id: "suction-7", description: "Lubricate suction catheter" },
    { id: "suction-8", description: "Insert catheter into endotracheal tube" },
    { id: "suction-9", description: "Stop at measured stop on catheter or when coughing or vagal response is observed" },
    { id: "suction-10", description: "Apply suction on the way out while gently twisting catheter" },
    { id: "suction-11", description: "Assess effectiveness of suction" }
  ],
  "Performing FBAO Removal": [
    { id: "fbao-1", description: "Apply appropriate PPE" },
    { id: "fbao-2", description: "Ensure patient is on lying on their back on a firm surface" },
    { id: "fbao-3", description: "Open the patient's mouth and inspect for any visible foreign object" },
    { id: "fbao-4", description: "As necessary, use the suction to clear any secretions or fluids" },
    { id: "fbao-5", description: "If foreign object is visible, remove with Magill forceps" },
    { id: "fbao-6", description: "If foreign object is not visible, use laryngoscope to improve visualization" },
    { id: "fbao-7", description: "If foreign object is now visible, navigate forceps ensuring no contact with the teeth or soft tissues" },
    { id: "fbao-8", description: "Once the object is grasped, slowly remove it from the patient's mouth using a curved motion" },
    { id: "fbao-9", description: "Provide supplemental oxygen with a BVM" },
    { id: "fbao-10", description: "Monitor the patient's respiratory status and vital signs" }
  ],
  "Performing Cricothyrotomy": [
    { id: "cric-1", description: "Select and assembles appropriate equipment" },
    { id: "cric-2", description: "Apply appropriate PPE" },
    { id: "cric-3", description: "Place patient supine and hyperextends the head/neck" },
    { id: "cric-4", description: "Manage airway with basic maneuvers and supplemental oxygen" },
    { id: "cric-5", description: "Palpate neck locating the cricothyroid membrane" },
    { id: "cric-6", description: "Cleanse the insertion site with appropriate solution" },
    { id: "cric-7", description: "Stabilize site and insert needle through cricothyroid membrane at midline directing at a 45-degree angle caudally" },
    { id: "cric-8", description: "Aspirate syringes to confirm proper placement in trachea" },
    { id: "cric-9", description: "Advance catheter while stabilizing needle" },
    { id: "cric-10", description: "Remove needle and immediately dispose in sharps container" },
    { id: "cric-11", description: "Attached ventilation device and begins ventilation" },
    { id: "cric-12", description: "Secure catheter" },
    { id: "cric-13", description: "Observe chest rise and auscultates lungs to assess adequacy of ventilation" },
    { id: "cric-14", description: "Continues ventilation while observing for possible complications" }
  ],
  "Inserting Supraglottic Airway": [
    { id: "sga-1", description: "Apply appropriate PPE" },
    { id: "sga-2", description: "Direct ventilation of patient with BVM & basic airway adjunct" },
    { id: "sga-3", description: "Select appropriately sized supraglottic airway device and necessary equipment" },
    { id: "sga-4", description: "Check distal and pharyngeal cuffs and prepare device with appropriate lubricant" },
    { id: "sga-5", description: "Position head properly and remove basic airway adjunct" },
    { id: "sga-6", description: "Insert device gently down the oral cavity stopping when the appropriate depth is reached" },
    { id: "sga-7", description: "Inflate cuffs to recommended volume" },
    { id: "sga-8", description: "Ventilate with BVM while observing chest rise and auscultating breath sounds and epigastric sounds" },
    { id: "sga-9", description: "Secure device after proper placement is confirmed" },
    { id: "sga-10", description: "Ventilate patient at appropriate rate/depth depending on patient age" },
    { id: "sga-11", description: "Reassess patient's skin color, pulse oximetry, ETCO2 & cardiac rhythm (if permitted)" }
  ],
  "Performing Needle Decompression": [
    { id: "needle-1", description: "Apply appropriate PPE" },
    { id: "needle-2", description: "Manage the patient's airway with basic maneuvers and supplemental oxygen" },
    { id: "needle-3", description: "Recognized signs of tension pneumothorax" },
    { id: "needle-4", description: "Select and assembles appropriate equipment" },
    { id: "needle-5", description: "Palpate the chest locating the appropriate insertion site" },
    { id: "needle-6", description: "Properly cleanse the insertion site with appropriate solution" },
    { id: "needle-7", description: "Reconfirm the site of insertion and direct the needle over the top of the rib on the midclavicular line" },
    { id: "needle-8", description: "Listen for a rush of air or watches for plunger in syringe to withdraw and aspirate air" },
    { id: "needle-9", description: "Remove needle/syringe leaving only the catheter in place" },
    { id: "needle-10", description: "Dispose of the needle in proper container" },
    { id: "needle-11", description: "Stabilize the catheter hub with 4x4s and tape" },
    { id: "needle-12", description: "Reassess adequacy of ventilation, lung sounds, blood pressure and pulse for improvement in patient condition" }
  ],
  "Performing Synchronized Cardioversion": [
    { id: "cardio-1", description: "Assure adequate oxygenation and patent IV established" },
    { id: "cardio-2", description: "Correctly identify arrhythmia and condition that requires synchronized cardioversion" },
    { id: "cardio-3", description: "Apply appropriate PPE" },
    { id: "cardio-4", description: "Assess patient condition and include pulse and BP" },
    { id: "cardio-5", description: "Ask patient or determines known allergies" },
    { id: "cardio-6", description: "Consider appropriate medication to sedate patient" },
    { id: "cardio-7", description: "Attach defibrillation pads" },
    { id: "cardio-8", description: "Assure safe environment – evaluates the risk of sparks, combustibles, oxygen enriched atmosphere" },
    { id: "cardio-9", description: "Set cardioverter to appropriate energy setting" },
    { id: "cardio-10", description: "Activate synchronizer mode" },
    { id: "cardio-11", description: "Note marker on ECG screen and adjusts amplitude until machine appropriately reads QRS complexes" },
    { id: "cardio-12", description: "Verbalize \"all clear\" and visually ensure that all individuals are clear of the patient" },
    { id: "cardio-13", description: "Deliver shock" },
    { id: "cardio-14", description: "Reassess rhythm" },
    { id: "cardio-15", description: "Reassess patient condition to include pulse and BP" },
    { id: "cardio-16", description: "Verbalize need to observe patient for desired effect and adverse side effects" }
  ],
  "Performing Defibrillation": [
    { id: "defib-1", description: "Apply appropriate PPE" },
    { id: "defib-2", description: "Determine the scene/situation is safe" },
    { id: "defib-3", description: "Attempt to question bystanders about arrest events" },
    { id: "defib-4", description: "Check responsiveness" },
    { id: "defib-5", description: "Request additional resources" },
    { id: "defib-6", description: "Simultaneously check for a breathing and a pulse for at least 5 seconds and no more than 10 seconds" },
    { id: "defib-7", description: "Immediately begin chest compressions" },
    { id: "defib-8", description: "Attach defibrillator" },
    { id: "defib-9", description: "Assure safe environment – evaluates the risk of sparks, combustibles, oxygen-enriched atmosphere" },
    { id: "defib-10", description: "Stop CPR and observe rhythm" },
    { id: "defib-11", description: "Verbalize \"all clear\" and visually ensure that all individuals are clear of the patient" },
    { id: "defib-12", description: "Deliver shock" },
    { id: "defib-13", description: "Immediately resume chest compressions" }
  ],
  "Performing Transcutaneous Pacing": [
    { id: "pacing-1", description: "Identify arrhythmia and condition that requires transcutaneous pacing" },
    { id: "pacing-2", description: "Take or verbalize appropriate PPE precautions" },
    { id: "pacing-3", description: "Assess patient condition to include pulse and BP" },
    { id: "pacing-4", description: "Administer appropriate oxygen therapy" },
    { id: "pacing-5", description: "Attach pacing pads" },
    { id: "pacing-6", description: "Assure safe environment – evaluate the risk of sparks, combustibles, oxygen enriched atmosphere" },
    { id: "pacing-7", description: "Activate pacemaker function of device" },
    { id: "pacing-8", description: "Note marker on ECG screen and adjusts amplitude until machine appropriately reads QRS complexes" },
    { id: "pacing-9", description: "Set appropriate pacer rate" },
    { id: "pacing-10", description: "Set current to be delivered to the minimum setting" },
    { id: "pacing-11", description: "Gradually increase delivered current until capture is achieved" },
    { id: "pacing-12", description: "Reassess patient condition to include pulse and BP" },
    { id: "pacing-13", description: "Ask patient or determine known allergies" },
    { id: "pacing-14", description: "Administer appropriate medication to reduce pain or sedate patient, if necessary" },
    { id: "pacing-15", description: "Verbalize need to continuously monitor the patient's condition" }
  ],
  "Performing Chest Compressions": [
    { id: "compressions-1", description: "Apply appropriate PPE" },
    { id: "compressions-2", description: "Check responsiveness" },
    { id: "compressions-3", description: "Examiner states, \"patient is not moving and does not respond\"" },
    { id: "compressions-4", description: "Perform visual survey while opening the airway" },
    { id: "compressions-5", description: "Simultaneously check for a breathing and a pulse for at least 5 seconds and no more than 10 seconds" },
    { id: "compressions-6", description: "Examiner states, \"patient is pulseless and apneic\"" },
    { id: "compressions-7", description: "Request an AED" },
    { id: "compressions-8", description: "If applicable, move the patient to a firm, flat surface" },
    { id: "compressions-9", description: "Immediately begins chest compressions at 30:2, ensure proper hand placement and body position" },
    { id: "compressions-10", description: "Compress the chest to a depth of at least 2 inches (5cm) at a rate of 100 to 120 compressions per minute" },
    { id: "compressions-11", description: "Allow the chest to fully recoil after each compression" },
    { id: "compressions-12", description: "Direct partner to provide two ventilations with a BVM" },
    { id: "compressions-13", description: "Resume compressions at 30:2 ratio for 5 cycles" },
    { id: "compressions-14", description: "Recheck pulse for at least 5 seconds and no more than 10 seconds" },
    { id: "compressions-15", description: "Evaluator asks: When should rescuers \"switch\" places?" },
    { id: "compressions-16", description: "Evaluator asks: When should CPR discontinue?" },
    { id: "compressions-17", description: "Evaluator asks: When should the AED be placed on the patient?" }
  ],
  "Supraglottic Airway Insertion & Removal": [
    { id: "supra-1", description: "Apply appropriate PPE" },
    { id: "supra-2", description: "Direct ventilation of patient with BVM & basic airway adjunct" },
    { id: "supra-3", description: "Select appropriately sized supraglottic airway device and necessary equipment" },
    { id: "supra-4", description: "Check distal and pharyngeal cuffs and prepares device with appropriate lubricant" },
    { id: "supra-5", description: "Position head properly and remove basic airway adjunct" },
    { id: "supra-6", description: "Insert device gently down the oral cavity stopping when the appropriate depth is reached" },
    { id: "supra-7", description: "Inflate cuffs to recommended volume" },
    { id: "supra-8", description: "Ventilate with BVM while observing chest rise and auscultating breath sounds and epigastric sounds" },
    { id: "supra-9", description: "Secure device after proper placement is confirmed" },
    { id: "supra-10", description: "Ventilate patient at appropriate rate/depth depending on patient age" },
    { id: "supra-11", description: "Reassess patients skin color, pulse oximetry, ETCO2 & cardiac rhythm (if permitted)" },
    { id: "supra-12", description: "Examiner states, \"Patient begins to wake up.\"" },
    { id: "supra-13", description: "Identify need for removal and explain procedure to the patient, if needed" },
    { id: "supra-14", description: "Ensure suction is available to collect/control vomiting" },
    { id: "supra-15", description: "Turn patient to the lateral recumbent position" },
    { id: "supra-16", description: "Completely deflates cuffs and remove tube holder" },
    { id: "supra-17", description: "Pull tube in a gentle-steady fashion" },
    { id: "supra-18", description: "Maintain airway protection while administering high concentration oxygen" },
    { id: "supra-19", description: "Reassess patient's respiratory status/effort, skin color, pulse oximetry, ETCO2 & cardiac rhythm (if permitted)" },
    { id: "supra-20", description: "Adjust oxygen therapy as appropriate" }
  ],
  "Performing Tracheal Suctioning": [
    { id: "tracheal-1", description: "Apply appropriate PPE" },
    { id: "tracheal-2", description: "Explain procedure to the patient, if appropriate" },
    { id: "tracheal-3", description: "Correctly assembles and test suction equipment" },
    { id: "tracheal-4", description: "Obtain sterile water" },
    { id: "tracheal-5", description: "Have assistant preoxygenate the patient" },
    { id: "tracheal-6", description: "Correctly measures suction catheter" },
    { id: "tracheal-7", description: "Lubricate suction catheter" },
    { id: "tracheal-8", description: "Insert catheter into tracheal tube" },
    { id: "tracheal-9", description: "Stops at measured stop on catheter or when coughing or vagal response is observed" },
    { id: "tracheal-10", description: "Apply suction on the way out while gently twisting catheter" },
    { id: "tracheal-11", description: "Assess effectiveness of suction" }
  ],
  "Performing End Tidal CO2 Waveform Capnography": [
    { id: "etco2-1", description: "Apply appropriate PPE" },
    { id: "etco2-2", description: "Obtain the necessary equipment" },
    { id: "etco2-3", description: "Explain the procedure to the patient, if appropriate" },
    { id: "etco2-4", description: "Prepare disposable sensor and check end tidal detector" },
    { id: "etco2-5", description: "Connect tubing to the device and turn on monitor or attaches end tidal CO2 detection device" },
    { id: "etco2-6", description: "Grasp airway tube to stabilize and remove BVM" },
    { id: "etco2-7", description: "Insert end tidal CO2 device and reattaches BVM" },
    { id: "etco2-8", description: "Monitor readings for correct tube placement and trends" },
    { id: "etco2-9", description: "Evaluate patient's condition and correlation to readings" },
    { id: "etco2-10", description: "Adjust interventions based on reassessment" }
  ],
  "Setting Up an IV Fluid Administration Set and Setting the Drip Rate": [
    { id: "iv-set-1", description: "Apply appropriate PPE" },
    { id: "iv-set-2", description: "Remove fluid bag from the protective wrapping" },
    { id: "iv-set-3", description: "Inspect the bag; evaluates name of fluid and expiration date, Check for leaks" },
    { id: "iv-set-4", description: "Inspect fluid for clarity" },
    { id: "iv-set-5", description: "Select proper administration set" },
    { id: "iv-set-6", description: "Uncoil tubing and ensure that flow regulator is closed" },
    { id: "iv-set-7", description: "Remove protective coverings from the fluid bag port and the spike" },
    { id: "iv-set-8", description: "Properly insert spike into the fluid bag port" },
    { id: "iv-set-9", description: "Fill the drip chamber to the appropriate level" },
    { id: "iv-set-10", description: "Open the flow regulator and properly flushes the line" },
    { id: "iv-set-11", description: "Turn off the flow and verbalizes that the set is ready" },
    { id: "iv-set-12", description: "Calculate the drip rate based on the orders" },
    { id: "iv-set-13", description: "Adjust the roller clamp to the calculated drip rate" },
    { id: "iv-set-14", description: "Complete all steps without compromising the sterility of any components" }
  ],
  "Assembling Preloads": [
    { id: "preload-1", description: "Apply appropriate PPE" },
    { id: "preload-2", description: "Select correct medication" },
    { id: "preload-3", description: "Open medication box on the \"OPEN HERE\" end" },
    { id: "preload-4", description: "Verify medication is clear, appropriate color, and of proper expiration date" },
    { id: "preload-5", description: "Remove protective caps from both the syringe and preloaded vial" },
    { id: "preload-6", description: "Secure the two parts together by screwing the vial onto the syringe making sure not to expel any medication" },
    { id: "preload-7", description: "Recheck medication and amount expelling any excess air" }
  ],
  "Draw from Ampule or Vial": [
    { id: "ampule-1", description: "AMPULE: Apply appropriate PPE" },
    { id: "ampule-2", description: "AMPULE: Select filter needle and appropriately sized syringe for type of administration/medication" },
    { id: "ampule-3", description: "AMPULE: Select the correct medication ampule and Check for concentration, dose, discoloration, and expiration date" },
    { id: "ampule-4", description: "AMPULE: Hold ampule with gauze pad, flicks ampule to send fluid to the base, and breaks ampule upright and away from self" },
    { id: "ampule-5", description: "AMPULE: Remove needle cap and insert needle so fluid covers bevel" },
    { id: "ampule-6", description: "AMPULE: Pull back on plunger and withdraws the correct amount of medication" },
    { id: "ampule-7", description: "AMPULE: Recheck medication and amount expelling any excess air or medication" },
    { id: "ampule-8", description: "AMPULE: Remove filter needle and disposes into appropriate sharps container" },
    { id: "ampule-9", description: "AMPULE: Select appropriate needle for medication administration and secure to syringe, expel air" },
    { id: "vial-1", description: "VIAL: Apply appropriate PPE" },
    { id: "vial-2", description: "VIAL: Select and prepares appropriate needle and syringe for type of administration/medication" },
    { id: "vial-3", description: "VIAL: Select the correct medication vial and Check concentration, dose, discoloration, humidity damage, and expiration date" },
    { id: "vial-4", description: "VIAL: Remove protective cap from vial, if present, and cleanses stopper" },
    { id: "vial-5", description: "VIAL: Remove needle cap and Pull plunger back to same volume to be withdrawn from the vial" },
    { id: "vial-6", description: "VIAL: Inject the needle through the center of the stopper and insert all the air into the vial" },
    { id: "vial-7", description: "VIAL: Invert vial so fluid covers the bevel and pull back on the plunger to withdraw the correct amount of medication" },
    { id: "vial-8", description: "VIAL: Recheck the medication and amount expelling any excess air or medication" },
    { id: "vial-9", description: "VIAL: Remove current needle and disposes into appropriate sharps container" },
    { id: "vial-10", description: "VIAL: Secure appropriate needle for medication administration and secure to syringe, expel air" }
  ],
  "Administering Intranasal Medication": [
    { id: "intranasal-1", description: "Apply appropriate PPE" },
    { id: "intranasal-2", description: "Obtain patient allergy and medication information" },
    { id: "intranasal-3", description: "Verify 6 Rights of medication administration" },
    { id: "intranasal-4", description: "Explain the procedure to the patient" },
    { id: "intranasal-5", description: "Select the correct medication" },
    { id: "intranasal-6", description: "Check the medication for concentration, expiration date, clarity, and discoloration" },
    { id: "intranasal-7", description: "Select proper needle and syringe (19-22 ga, 1-2 in long needle)" },
    { id: "intranasal-8", description: "Prepare correct amount of medication" },
    { id: "intranasal-9", description: "Dispose of the needle in sharps container" },
    { id: "intranasal-10", description: "Prepare the atomizer device according to the manufacturer's guidelines" },
    { id: "intranasal-11", description: "Insert the tip of the atomizer into the patient's nostril, directing it towards the septum" },
    { id: "intranasal-12", description: "Ensure a slow and steady administration, administer the medication" },
    { id: "intranasal-13", description: "If necessary, assist the patient with proper breathing" },
    { id: "intranasal-14", description: "Monitor the patient for effects of the medication and adverse reactions" }
  ],
  "Administering Subcutaneous Injection": [
    { id: "subq-1", description: "Apply appropriate PPE" },
    { id: "subq-2", description: "Obtain patient allergy and medication information" },
    { id: "subq-3", description: "Verify 6 Rights of medication administration" },
    { id: "subq-4", description: "Explain the procedure to the patient" },
    { id: "subq-5", description: "Select the correct medication" },
    { id: "subq-6", description: "Check the medication for concentration, expiration date, clarity, and discoloration" },
    { id: "subq-7", description: "Select proper needle and syringe (23-26 ga, 5/8in long needle)" },
    { id: "subq-8", description: "Prepare correct amount of medication" },
    { id: "subq-9", description: "State \"Open Sharps\" whenever needle is uncapped" },
    { id: "subq-10", description: "Choose and cleanses injection site appropriately" },
    { id: "subq-11", description: "Confirm correct drug and dose at least twice" },
    { id: "subq-12", description: "Pinch skin for injection" },
    { id: "subq-13", description: "Insert needle at 45 degrees" },
    { id: "subq-14", description: "Aspirate for blood, and if no blood injects medication properly" },
    { id: "subq-15", description: "Remove needle and disposes in sharps container" },
    { id: "subq-16", description: "Cover the site of the injection properly" },
    { id: "subq-17", description: "Monitor patient for effects of medication and adverse reaction" }
  ]
};

export default function InstructorLabForm() {
  const [selectedLevel, setSelectedLevel] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [skillDialogOpen, setSkillDialogOpen] = useState(false);
  const [selectedSkillToAdd, setSelectedSkillToAdd] = useState("");
  const [selectedStudentToAssign, setSelectedStudentToAssign] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<InstructorLabFormData>({
    resolver: zodResolver(instructorLabFormSchema),
    defaultValues: {
      studentId: "",
      cohortId: "",
      certificationLevel: "emt",
      category: "",
      subcategory: "",
      completionType: "skill",
      competencyLevel: undefined,
      groupMembers: [],
      scenarioSkills: [],
      studentSkillAssignments: {},
      notes: "",
    },
  });

  // Sample data - in real app, this would come from API
  const cohorts = [
    { id: "cohort-1", name: "EMS Training Cohort A - 2025", type: "emt" },
    { id: "cohort-2", name: "Advanced EMT Cohort B - 2025", type: "aemt" },
    { id: "cohort-3", name: "Paramedic Training Cohort C - 2025", type: "paramedic" },
    { id: "cohort-4", name: "EMR Training Cohort D - 2025", type: "emr" }
  ];

  const students = [
    { id: "student-1", name: "John Smith", cohortId: "cohort-1", level: "EMT" },
    { id: "student-2", name: "Sarah Johnson", cohortId: "cohort-1", level: "EMT" },
    { id: "student-3", name: "Mike Davis", cohortId: "cohort-2", level: "AEMT" },
    { id: "student-4", name: "Lisa Chen", cohortId: "cohort-3", level: "Paramedic" },
    { id: "student-5", name: "David Wilson", cohortId: "cohort-4", level: "EMR" },
    { id: "student-6", name: "Marcus Rodriguez", cohortId: "cohort-3", level: "Paramedic" },
    { id: "student-7", name: "Jennifer Adams", cohortId: "cohort-3", level: "Paramedic" },
    { id: "student-8", name: "Kevin Thompson", cohortId: "cohort-3", level: "Paramedic" }
  ];

  // Lab requirements by certification level - matching the actual database schema
  const labRequirements = {
    emr: {
      "Isolated Skills": [
        "Establishing Intravenous Access", "Stretcher Operations Manual/Automatic", "Lifting/Transferring Patient Stretcher", "Basic Airway Maneuvers",
        "Inserting OPA", "Performing Oral Suctioning", "Performing FBAO Adult", "Mouth-to-Mask Ventilation",
        "Mask-to-Stoma Ventilation", "Ventilating Adult BVM", "Ventilating Adult BVM Two Rescuer",
        "Administering Oxygen Nasal Cannula", "Administering Oxygen Non-Rebreather", "Assessment Breathing/Breath Sounds",
        "Assessment Pulses", "Assessment Skin Signs", "Assessment Capillary Refill", "Assessment Pulse Oximetry",
        "Assessment Pupillary Status", "Assessing Blood Pressure Auscultation", "Assessing Blood Pressure Palpation",
        "Assessment Blood Glucose Levels", "Rapid Primary Assessment", "Adult/Geriatric Medical Patient Assessment",
        "Adult/Geriatric Trauma Patient Assessment", "Performing Simple Physical Assessment", "Radio Transmission",
        "Assist Administering EpiPen", "Assist Administering Naloxone", "Performing CPR/AED", "Performing Uncomplicated Childbirth",
        "Ventilating Pediatric BVM", "Ventilating Neonate BVM", "Performing CPR Pediatric", "Performing CPR Neonate",
        "Performing FBAO Infant", "Pediatric Trauma Assessment", "Pediatric Medical Assessment", "Pediatric Patient OPA",
        "Pediatric Restraining System", "Applying Cervical Collar/LSB", "Immobilization Seated Patient KED",
        "Immobilizing Standing Patient 3-Rescuer", "Rapid Extrication", "Hemorrhage Control/Shock Management",
        "Dressing/Bandaging Soft Tissue", "Packing Bleeding Wound", "Managing Burns", "Electrical Burns/Lightning Injuries",
        "Applying Dressing Abdominal Evisceration", "Applying Occlusive Dressing Thorax", "Stabilizing Impaled Object",
        "Impaled Object Eye", "Eye Irrigation", "Splinting Long Bone Injury", "Splinting Joint Injury",
        "Immobilized Knee Injury Straight", "Rigid Splint Hip Injury"
      ],
      "Simulations": [
        "Cardiac Arrest Adult", "Respiratory Failure Adult", "Shock Adult", "Cardiac Arrest Pediatric",
        "Respiratory Failure Pediatric", "Shock Pediatric", "Major Trauma Adult", "Major Trauma Pediatric",
        "Stroke/CVA Adult"
      ],
      "Optional Skills": [
        "Alternative Airway Management", "Advanced Bleeding Control", "Environmental Emergencies",
        "Behavioral Emergencies", "Obstetric Emergencies", "Geriatric Specific Care", "Documentation Skills",
        "Communication Techniques", "Team Leadership", "Quality Improvement", "Cultural Competency",
        "Ethics in Emergency Care", "Legal Issues", "Infection Control", "Personal Safety",
        "Vehicle Operations", "Equipment Maintenance", "Public Education", "Disaster Preparedness",
        "Mass Casualty Incidents", "Hazardous Materials", "Terrorism Response", "Community Resources",
        "Stress Management", "Critical Incident Stress", "Wellness Programs", "Professional Development",
        "Research Methods", "Evidence-Based Practice", "Technology Integration", "Electronic Documentation",
        "Mobile Integrated Healthcare", "Community Paramedicine", "Quality Assurance", "Performance Improvement",
        "Patient Advocacy", "Cultural Sensitivity", "Special Populations", "Pediatric Considerations",
        "Geriatric Considerations", "Bariatric Patients", "Mental Health", "Substance Abuse",
        "Domestic Violence", "Elder Abuse", "Child Abuse", "Sexual Assault", "Human Trafficking",
        "Homelessness", "Poverty", "Language Barriers", "Disability Awareness", "LGBTQ+ Sensitivity",
        "Religious Considerations", "End-of-Life Care", "Palliative Care", "Hospice Care", "Organ Donation"
      ]
    },
    emt: {
      "Isolated Skills": [
        "Lifting and Transferring a Patient to a Stretcher", "Inserting an OPA", "Inserting a NPA", "Performing Oral Suctioning",
        "Performing FBAO: Adult", "Ventilating an Adult Patient with a BVM", "Application of Automatic Transport Ventilator",
        "Application of CPAP", "Administering Oxygen by Nasal Cannula", "Administering Oxygen by Non-Rebreather",
        "Cardiac Monitoring: 12-lead ECG Acquisition and Transmission", "Performing a Comprehensive Physical Assessment (Vitals, SPO2, Glucose)",
        "Medication Administration (Aerosol/Nebulized, Inhaled, IM, IN, SL, Oral)", "Performing CPR: Adult", "Mechanical CPR Device",
        "Defibrillation: Automated or Semi-Automated", "Mechanical Patient Restraint", "Performing Complicated/Uncomplicated Delivery",
        "Ventilating a Pediatric Patient with a BVM", "Ventilating a Neonate Patient with a BVM", "Performing CPR: Pediatric",
        "Performing CPR: Neonate", "Performing FBAO: Infant", "Pediatric Restraint Device for Stretcher", "Applying a Cervical Collar & LSB",
        "Performing Spinal Motion Restriction", "Hemorrhage Control and Shock Management", "Dressing and Bandaging a Soft Tissue Injury",
        "Packing a Bleeding Wound", "Applying an Occlusive Dressing to an Open Wound to the Thorax", "Stabilizing an Impaled Object",
        "Eye Irrigation", "Splinting a Suspected Long Bone Injury", "Splinting a Suspected Joint Injury", "Application of a Traction Splint"
      ],
      "Simulations": [
        "Cardiac Arrest Adult", "Respiratory Failure Adult", "Shock Adult", "Cardiac Arrest Pediatric",
        "Respiratory Failure Pediatric", "Shock Pediatric", "Major Trauma Adult", "Major Trauma Pediatric",
        "Stroke/CVA Adult", "Overdose/Poisoning Adult", "Behavioral Emergency Adult", "Obstetric Emergency",
        "Neonatal Resuscitation", "Multi-Patient Incident", "Hazmat Response"
      ],
      "Optional Skills": [
        "Advanced Cardiac Monitoring", "Medication Calculations", "IV Fluid Therapy", "Blood Glucose Monitoring",
        "Peak Flow Measurement", "Temperature Assessment", "Pain Assessment", "Neurological Assessment",
        "Musculoskeletal Assessment", "Skin Assessment", "Wound Care", "Burn Management", "Cold Injuries",
        "Heat Emergencies", "Drowning/Near Drowning", "Electrocution", "Lightning Strike", "Snake Bite",
        "Insect Sting", "Animal Bite", "Rabies Exposure", "Communicable Disease", "Infection Control",
        "Personal Protective Equipment", "Decontamination", "Isolation Precautions", "Sharps Safety",
        "Body Mechanics", "Lifting Techniques", "Patient Positioning", "Transfer Techniques", "Mobility Aids",
        "Assistive Devices", "Home Safety", "Fall Prevention", "Medication Safety", "Poison Prevention",
        "Fire Safety", "Water Safety", "Vehicle Safety", "Workplace Safety", "School Safety",
        "Public Safety", "Event Medical Coverage", "Sports Medicine", "Wilderness Medicine", "Tactical Medicine"
      ]
    },
    aemt: {
      "Isolated Skills": [
        "Supraglottic Airway Insertion & Removal",
        "Tracheal Suctioning",
        "End-Tidal CO2 Waveform Capnography (Side-stream and In-line)",
        "Setting up an IV Fluid Administration Set and Setting the Drip Rate",
        "Establishing Intravenous Access",
        "Establishing Intraosseous Access",
        "Assembling Preloads",
        "Draw from Ampule or Vial",
        "Administering Intranasal Medication",
        "Administering IM Injection",
        "Administering SQ Injection",
        "IV Bolus Medication Administration"
      ],
      "Simulations": [
        "Pediatric: Respiratory/Cardiac",
        "Pediatric: Medical",
        "Pediatric: Trauma",
        "Adult: Cardiac",
        "Adult: Medical",
        "Adult: Trauma",
        "Geriatric: Cardiac",
        "Geriatric: Medical",
        "Geriatric: Trauma",
        "Cardiac Arrest",
        "Distressed Neonate",
        "OB Delivery Normal/Abnormal"
      ],
      "Optional Skills": [
        "Research Methodology", "Quality Improvement", "Evidence-Based Practice", "Leadership Skills",
        "Teaching Skills", "Mentoring", "Precepting", "Community Education", "Public Health",
        "Epidemiology", "Biostatistics", "Health Promotion", "Disease Prevention", "Injury Prevention",
        "Violence Prevention", "Substance Abuse Prevention", "Mental Health Promotion", "Cultural Competency",
        "Ethics", "Legal Issues", "Professional Development", "Continuing Education", "Certification Maintenance"
      ]
    },
    paramedic: {
      "Isolated Skills": [
        "Establishing Intravenous Access", "Establishing IV Access", "Administering IV Infusion", "Administering IV Bolus", "Administering IM Injection",
        "Establishing IO Access", "Performing PPV BVM", "Performing Oral/ET Suctioning", "Performing FBAO Removal",
        "Performing Cricothyrotomy", "Inserting Supraglottic Airway", "Performing Needle Decompression",
        "Performing Synchronized Cardioversion", "Performing Defibrillation", "Performing Transcutaneous Pacing",
        "Performing Chest Compressions", "End-Tidal CO2 Waveform", "Setting Up IV Fluid Admin", "Assembling Preloads",
        "Draw from Ampule/Vial", "Administering Intranasal Med", "Administering SQ Injections", "Endotracheal Intubation",
        "Advanced ECG Interpretation", "Hemodynamic Monitoring", "Ventilator Management", "Blood Gas Analysis",
        "Advanced Pharmacology", "Pain Management", "Sedation/Analgesia", "Rapid Sequence Intubation"
      ],
      "Simulations": [
        "Trauma Simulation (Peds)", "Trauma Simulation (Adult)", "Psychiatric Simulation", "Complicated OB Delivery-Prolapsed Cord",
        "Complicated OB Delivery-Breech Delivery", "Distressed Neonate Simulation", "Cardiac Complaint Simulation",
        "Cardiac Arrest Simulation", "Stroke Simulation (Geriatric)", "Respiratory Simulation (Peds)",
        "Respiratory Simulation (Geriatric)", "Sepsis Simulation (Geriatric)", "Behavioral Simulation",
        "Uncomplicated OB Delivery", "Cardiac Dysrhythmia Simulation", "Neurological Simulation",
        "Respiratory Simulation", "Other Medical Simulation", "Cardiac Arrest", "Distressed Neonate",
        "OB Delivery Normal/Abnormal"
      ],
      "Optional Skills": [
        "Research Design", "Statistical Analysis", "Grant Writing", "Publication", "Presentation Skills",
        "Leadership Development", "Management Skills", "Budget Management", "Personnel Management",
        "Program Development", "Policy Development", "Regulation Compliance", "Accreditation", "Licensure",
        "Certification", "Continuing Education", "Professional Development", "Career Planning", "Networking",
        "Mentoring", "Coaching", "Teaching", "Curriculum Development", "Assessment", "Evaluation"
      ]
    }
  };

  // Get actual lab scenario skills based on certification level
  const getLabScenarioSkills = (certLevel: string) => {
    const labScenarioSkills = {
      paramedic: {
        cardiac: [
          "Defibrillation",
          "Synchronized Cardioversion", 
          "Transcutaneous Pacing",
          "Performing Chest Compressions"
        ],
        respiratory: [
          "Performing PPV with BVM",
          "Endotracheal Intubation",
          "Supraglottic Airway",
          "Performing Endotracheal Suctioning",
          "FBAO removal with Magill Forceps",
          "Cricothyrotomy",
          "Needle Decompression",
          "End-tidal CO2 Monitoring & Interpretation of Waveform Capnography"
        ],
        ivMed: [
          "Establishing IO Access",
          "IV Infusion Medication",
          "IM Injection",
          "Intranasal Medication",
          "Intraosseous Medication",
          "Other Med. Administration (PO/SL/TD/Etc.)",
          "Venous Blood Sampling (Labs)"
        ],
        other: []
      },
      aemt: {
        cardiac: [
          "Defibrillation: Automated or Semi-automated",
          "Performing Chest Compressions"
        ],
        respiratory: [
          "Performing PPV with BVM",
          "Performing Endotracheal Suctioning",
          "Inserting a Supraglottic Airway"
        ],
        ivMed: [
          "Administering IM Injection",
          "Intranasal Medication",
          "Intraosseous Medication",
          "Administering IV Bolus Medication",
          "Other Med. Administration (PO/SL/TD)",
          "Establishing IV Access",
          "Establishing IO Access"
        ],
        other: [
          "Venous Blood Sampling (Labs)",
          "End-tidal CO2 Monitoring & Interpretation of Waveform Capnography"
        ]
      },
      emt: {
        cardiac: [
          "Defibrillation: Automated or Semi-automated",
          "Performing CPR/AED"
        ],
        respiratory: [
          "Management Difficulty Breathing",
          "Performing PPV with BVM"
        ],
        ivMed: [
          "Administering Sublingual",
          "Administering MDI",
          "Administering Nebulized Medications",
          "Administering Oral Glucose",
          "Administering EpiPen",
          "Administering Naloxone"
        ],
        other: [
          "Managing Allergic Reaction",
          "Managing Chest Pain",
          "Management Diabetic Emergency"
        ]
      },
      emr: {
        cardiac: [
          "Performing CPR/AED"
        ],
        respiratory: [
          "Assist Administering EpiPen",
          "Ventilating Pediatric BVM",
          "Ventilating Neonate BVM"
        ],
        ivMed: [
          "Assist Administering Naloxone"
        ],
        other: [
          "Performing Uncomplicated Childbirth",
          "Performing CPR Pediatric",
          "Performing CPR Neonate",
          "Performing FBAO Infant"
        ]
      }
    };

    const skills = labScenarioSkills[certLevel as keyof typeof labScenarioSkills] || labScenarioSkills.paramedic;
    return {
      cardiac: skills.cardiac,
      respiratory: skills.respiratory,
      ivMed: skills.ivMed,
      other: skills.other,
      all: [...skills.cardiac, ...skills.respiratory, ...skills.ivMed, ...skills.other]
    };
  };

  const labScenarioSkills = getLabScenarioSkills(form.watch("certificationLevel") || "emt");

  const selectedCohort = cohorts.find(c => c.id === form.watch("cohortId"));
  const filteredStudents = students.filter(s => s.cohortId === form.watch("cohortId"));
  const availableCategories = selectedLevel ? Object.keys(labRequirements[selectedLevel as keyof typeof labRequirements] || {}) : [];
  
  // For simulations, handle different certification levels appropriately
  const availableSkills = selectedLevel && selectedCategory 
    ? selectedCategory === "Simulations" 
      ? selectedLevel === "paramedic"
        ? (labRequirements[selectedLevel as keyof typeof labRequirements] as any)?.[selectedCategory] || []  // Show simulation scenarios for paramedic
        : getLabScenarioSkills(selectedLevel).all  // Show actual skills for other levels
      : (labRequirements[selectedLevel as keyof typeof labRequirements] as any)?.[selectedCategory] || []
    : [];

  // For group member skills dialog, always show the actual performable skills during simulations
  const groupMemberSkills = selectedLevel && selectedCategory === "Simulations" 
    ? getLabScenarioSkills(selectedLevel).all  // Always show actual skills for group members
    : availableSkills;  // Use the same list for non-simulation categories

  // Mutation for creating lab completion
  const createCompletionMutation = useMutation({
    mutationFn: async (completion: InstructorLabFormData) => {
      const response = await fetch('/api/student-lab-completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...completion,
          instructorId: "instructor-1" // In real app, this would come from auth
        }),
      });
      if (!response.ok) {
        throw new Error('Failed to create lab completion');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Lab Completion Recorded",
        description: "Student's lab requirement has been successfully recorded.",
      });
      form.reset();
      setSelectedLevel("");
      setSelectedCategory("");
      queryClient.invalidateQueries({ queryKey: ['/api/student-lab-completions'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error Recording Completion",
        description: error.message || "Failed to record lab completion. Please try again.",
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: InstructorLabFormData) => {
    createCompletionMutation.mutate(data);
  };

  const getCompetencyColor = (level: string) => {
    switch (level) {
      case "successful": return "bg-green-100 text-green-800 border-green-200";
      case "unsuccessful": return "bg-red-100 text-red-800 border-red-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Instructor Lab Assessment</h1>
          <p className="text-gray-600">Record student lab requirement completions and competency levels</p>
        </div>
        <div className="flex items-center space-x-2">
          <ClipboardCheck className="w-6 h-6 text-blue-600" />
          <Badge variant="secondary">Assessment Form</Badge>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <BookOpen className="w-5 h-5 text-blue-600" />
            <span>Lab Requirement Assessment</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Student and Cohort Selection */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="cohortId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center space-x-2">
                        <Users className="w-4 h-4" />
                        <span>Select Cohort *</span>
                      </FormLabel>
                      <Select onValueChange={(value) => {
                        field.onChange(value);
                        form.setValue("studentId", "");
                        const cohort = cohorts.find(c => c.id === value);
                        if (cohort) {
                          form.setValue("certificationLevel", cohort.type as any);
                          setSelectedLevel(cohort.type);
                        }
                      }} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Choose a cohort" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {cohorts.map((cohort) => (
                            <SelectItem key={cohort.id} value={cohort.id}>
                              {cohort.name} ({cohort.type.toUpperCase()})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="studentId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center space-x-2">
                        <User className="w-4 h-4" />
                        <span>Select Student *</span>
                      </FormLabel>
                      <Select onValueChange={field.onChange} value={field.value} disabled={!form.watch("cohortId")}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={form.watch("cohortId") ? "Choose a student" : "Select cohort first"} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {filteredStudents.map((student) => (
                            <SelectItem key={student.id} value={student.id}>
                              {student.name} - {student.level}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <Separator />

              {/* Requirement Selection */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Lab Category *</FormLabel>
                      <Select onValueChange={(value) => {
                        field.onChange(value);
                        setSelectedCategory(value);
                        form.setValue("subcategory", "");
                      }} value={field.value} disabled={!selectedLevel}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={selectedLevel ? "Select category" : "Select cohort first"} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {availableCategories.map((category) => (
                            <SelectItem key={category} value={category}>
                              {category}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="subcategory"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Specific Skill/Requirement *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value} disabled={!selectedCategory}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={selectedCategory ? "Select skill" : "Select category first"} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {availableSkills.map((skill: string) => (
                            <SelectItem key={skill} value={skill}>
                              {skill}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />


              </div>

              {/* Group Skills Section - Only show when "Simulations" are selected */}
              {form.watch("category") === "Simulations" && (
              <div>
                <FormField
                  control={form.control}
                  name="studentSkillAssignments"
                  render={({ field }) => {
                    const selectedCohort = form.watch("cohortId");
                    const groupStudents = selectedCohort ? students.filter(s => s.cohortId === selectedCohort) : [];
                    const currentAssignments = field.value || {};
                    
                    // Get all assigned skills as an array for display
                    const assignedSkills: Array<{id: string, skill: string, studentId: string, studentName: string}> = [];
                    Object.entries(currentAssignments).forEach(([studentId, skills]) => {
                      const student = students.find(s => s.id === studentId);
                      if (student && Array.isArray(skills)) {
                        skills.forEach((skill, index) => {
                          assignedSkills.push({
                            id: `${studentId}-${skill}-${index}`,
                            skill,
                            studentId,
                            studentName: student.name
                          });
                        });
                      }
                    });

                    const addSkillAssignment = (skill: string, studentId: string) => {
                      const currentSkills = currentAssignments[studentId] || [];
                      field.onChange({
                        ...currentAssignments,
                        [studentId]: [...currentSkills, skill]
                      });
                    };

                    const removeSkillAssignment = (skill: string, studentId: string) => {
                      const currentSkills = currentAssignments[studentId] || [];
                      const updatedSkills = currentSkills.filter((s, index) => 
                        !(s === skill && currentSkills.indexOf(s) === index)
                      );
                      field.onChange({
                        ...currentAssignments,
                        [studentId]: updatedSkills
                      });
                    };

                    return (
                      <FormItem>
                        <FormLabel className="flex items-center space-x-2">
                          <BookOpen className="w-4 h-4" />
                          <span>Skills Performed by Group Members (Optional)</span>
                        </FormLabel>
                        
                        <div className="space-y-4">
                          <Dialog open={skillDialogOpen} onOpenChange={setSkillDialogOpen}>
                            <DialogTrigger asChild>
                              <Button type="button" variant="outline" className="w-full">
                                Add Skill Performed by Group Member
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-md">
                              <DialogHeader>
                                <DialogTitle>Add Skill Performed by Group Member</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div>
                                  <Label htmlFor="skill-select">Select Skill</Label>
                                  <Select value={selectedSkillToAdd} onValueChange={setSelectedSkillToAdd}>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Choose a skill..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {groupMemberSkills.map((skill: string) => (
                                        <SelectItem key={skill} value={skill}>
                                          {skill}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>

                                <div>
                                  <Label htmlFor="student-select">Performed by Student</Label>
                                  <Select value={selectedStudentToAssign} onValueChange={setSelectedStudentToAssign}>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Choose a student..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {groupStudents.map(student => (
                                        <SelectItem key={student.id} value={student.id}>
                                          {student.name}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>

                                <div className="flex space-x-2">
                                  <Button 
                                    type="button" 
                                    onClick={() => {
                                      if (selectedSkillToAdd && selectedStudentToAssign) {
                                        addSkillAssignment(selectedSkillToAdd, selectedStudentToAssign);
                                        setSelectedSkillToAdd("");
                                        setSelectedStudentToAssign("");
                                        setSkillDialogOpen(false);
                                      }
                                    }}
                                    disabled={!selectedSkillToAdd || !selectedStudentToAssign}
                                    className="flex-1"
                                  >
                                    Add Skill
                                  </Button>
                                  <Button 
                                    type="button" 
                                    variant="outline" 
                                    onClick={() => {
                                      setSelectedSkillToAdd("");
                                      setSelectedStudentToAssign("");
                                      setSkillDialogOpen(false);
                                    }}
                                    className="flex-1"
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>

                          {/* Display assigned skills */}
                          {assignedSkills.length > 0 && (
                            <div className="space-y-2">
                              <h4 className="font-medium text-gray-900">Skills Performed by Group Members:</h4>
                              <div className="space-y-1">
                                {assignedSkills.map((assignment) => (
                                  <div key={assignment.id} className="flex items-center justify-between bg-gray-50 p-3 rounded border">
                                    <div className="flex items-center space-x-2">
                                      <span className="font-medium">{assignment.skill}</span>
                                      <span className="text-gray-500">performed by</span>
                                      <span className="text-blue-600 font-medium">{assignment.studentName}</span>
                                    </div>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => removeSkillAssignment(assignment.skill, assignment.studentId)}
                                      className="text-red-600 hover:text-red-800"
                                    >
                                      Remove
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />
              </div>
              )}

              {/* Step-by-Step Skill Evaluation for "Establishing Intravenous Access" */}
              {/* Georgia State Skill Manual Interactive Checklist */}
              {(form.watch("subcategory") === "Establishing Intravenous Access" || 
                form.watch("subcategory") === "Administering IV Infusion" ||
                form.watch("subcategory") === "Administering IV Bolus" ||
                form.watch("subcategory") === "Administering IM Injection" ||
                form.watch("subcategory") === "Establishing IO Access" ||
                form.watch("subcategory") === "Performing PPV BVM" ||
                form.watch("subcategory") === "Performing Oral/ET Suctioning" ||
                form.watch("subcategory") === "Performing FBAO Removal" ||
                form.watch("subcategory") === "Performing Cricothyrotomy" ||
                form.watch("subcategory") === "Inserting Supraglottic Airway" ||
                form.watch("subcategory") === "Performing Needle Decompression" ||
                form.watch("subcategory") === "Performing Synchronized Cardioversion" ||
                form.watch("subcategory") === "Performing Defibrillation" ||
                form.watch("subcategory") === "Performing Transcutaneous Pacing" ||
                form.watch("subcategory") === "Performing Chest Compressions" ||
                form.watch("subcategory") === "Supraglottic Airway Insertion & Removal" ||
                form.watch("subcategory") === "Performing Tracheal Suctioning" ||
                form.watch("subcategory") === "Performing End Tidal CO2 Waveform Capnography" ||
                form.watch("subcategory") === "Setting Up an IV Fluid Administration Set and Setting the Drip Rate" ||
                form.watch("subcategory") === "Assembling Preloads" ||
                form.watch("subcategory") === "Draw from Ampule or Vial" ||
                form.watch("subcategory") === "Administering Intranasal Medication" ||
                form.watch("subcategory") === "Administering Subcutaneous Injection") && (
                <SkillStepsChecklist skillName={form.watch("subcategory")} />
              )}

              {/* Simulation Evaluation Form - For all simulations */}
              {form.watch("category") === "Simulations" && (
                <SimulationEvaluationForm />
              )}

              {/* Competency Assessment - Moved below step-by-step instructions */}
              <div>
                <FormField
                  control={form.control}
                  name="competencyLevel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center space-x-2">
                        <Target className="w-4 h-4" />
                        <span>Competency Level *</span>
                      </FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select competency level" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="successful">
                            <div className="flex items-center space-x-2">
                              <CheckCircle className="w-4 h-4 text-green-600" />
                              <span>Successful</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="unsuccessful">
                            <div className="flex items-center space-x-2">
                              <AlertCircle className="w-4 h-4 text-red-600" />
                              <span>Unsuccessful</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Notes */}
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assessment Notes (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Add specific observations, areas for improvement, or additional comments..."
                        className="min-h-[100px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Assessment Preview */}
              {form.watch("subcategory") && (
                <div className="p-4 bg-gray-50 rounded-lg border">
                  <h3 className="font-semibold text-gray-900 mb-3">Assessment Preview</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-gray-700">Student:</span>
                      <span className="ml-2">{students.find(s => s.id === form.watch("studentId"))?.name || "Not selected"}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Skill:</span>
                      <span className="ml-2">{form.watch("subcategory")}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Level:</span>
                      <span className="ml-2">{form.watch("certificationLevel")?.toUpperCase()}</span>
                    </div>
                    <div className="flex items-center">
                      <span className="font-medium text-gray-700">Competency:</span>
                      <Badge className={`ml-2 ${getCompetencyColor(form.watch("competencyLevel") || "")}`}>
                        {form.watch("competencyLevel") || "Not set"}
                      </Badge>
                    </div>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={createCompletionMutation.isPending}
                  className="min-w-[150px]"
                >
                  {createCompletionMutation.isPending ? "Recording..." : "Record Completion"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}