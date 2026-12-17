import { useState } from "react";
import { CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { findShiftSkill, type PcrIntervention, type ShiftSkill } from "@shared/shiftSkills";
import { OutcomeChoice } from "./outcome-choice";
import { SkillPicker } from "./skill-picker";

export type AddedIntervention = PcrIntervention & { id: string };

/** The details a student filled in, with their labels. Older PCRs may hold some the form no longer asks for. */
const describeDetails = ({ type, details }: PcrIntervention) =>
  Object.entries(details).filter(([, value]) => value).map(([key, value]) => {
    const label = findShiftSkill(type)?.fields.find(field => field.key === key)?.label
      ?? key.replace(/-/g, " ").replace(/^./, letter => letter.toUpperCase());
    return `${label}: ${value}`;
  }).join(" • ");

/** The skills done on a PCR's patient. Each attempt is added on its own, so a skill done twice is listed twice. */
export function InterventionsCard({ isAdding, interventions, onChange }: {
  /** Whether the skill buttons are showing. What has been added always shows. */
  isAdding: boolean;
  interventions: AddedIntervention[];
  onChange: (interventions: AddedIntervention[]) => void;
}) {
  const [open, setOpen] = useState<{ skill: ShiftSkill; editing?: AddedIntervention } | null>(null);
  const counts: Record<string, number> = {};
  for (const { type } of interventions) counts[type] = (counts[type] ?? 0) + 1;

  const save = (details: Record<string, string>, successful: boolean) => {
    if (!open) return;
    const { skill, editing } = open;
    onChange(editing
      ? interventions.map(item => item.id === editing.id ? { ...item, details, successful } : item)
      : [...interventions, { id: `${skill.value}-${Date.now()}`, category: skill.group, type: skill.label, details, successful }]);
    setOpen(null);
  };

  return (
    <>
      {isAdding && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Add Interventions</CardTitle>
            <CardDescription>Tap each skill you did. If you did one twice, add it twice.</CardDescription>
          </CardHeader>
          <CardContent>
            <SkillPicker counts={counts} onPick={skill => setOpen({ skill })} />
          </CardContent>
        </Card>
      )}

      {interventions.length > 0 && (
        <div className="mt-6 space-y-3 rounded-lg border border-green-200 bg-green-50 p-4">
          <h3 className="text-lg font-medium text-green-800">Performed on this patient ({interventions.length})</h3>
          {interventions.map(item => {
            const skill = findShiftSkill(item.type);
            const failed = item.successful === false;
            const Icon = failed ? XCircle : CheckCircle;
            return (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-white p-3">
                <div className="flex min-w-0 items-start gap-2">
                  <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${failed ? "text-red-600" : "text-green-600"}`} />
                  <div className="min-w-0 break-words text-sm">
                    <span className="font-medium">{item.type}</span>
                    {failed && <span className="ml-2 text-red-600">Unsuccessful</span>}
                    <p className="text-muted-foreground">{describeDetails(item)}</p>
                  </div>
                </div>
                <div className="ml-auto flex gap-1">
                  {skill && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => setOpen({ skill, editing: item })}>Edit</Button>
                  )}
                  <Button
                    type="button" variant="ghost" size="sm"
                    className="text-red-600 hover:bg-red-100 hover:text-red-800"
                    onClick={() => onChange(interventions.filter(other => other.id !== item.id))}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {open && <InterventionDialog skill={open.skill} editing={open.editing} onSave={save} onClose={() => setOpen(null)} />}
    </>
  );
}

function InterventionDialog({ skill, editing, onSave, onClose }: {
  skill: ShiftSkill;
  editing?: AddedIntervention;
  onSave: (details: Record<string, string>, successful: boolean) => void;
  onClose: () => void;
}) {
  const [details, setDetails] = useState<Record<string, string>>(
    { ...Object.fromEntries(skill.fields.map(field => [field.key, ""])), ...editing?.details },
  );
  // PCRs from before the question was asked count as successful
  const [successful, setSuccessful] = useState<boolean | undefined>(editing ? editing.successful ?? true : undefined);
  const save = () => { if (successful !== undefined) onSave(details, successful); };

  return (
    <Dialog open onOpenChange={isOpen => { if (!isOpen) onClose(); }}>
      {/* A stray tap outside shouldn't throw away what was typed */}
      <DialogContent className="max-h-[90vh] overflow-y-auto" onInteractOutside={event => event.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{skill.label}</DialogTitle>
          <DialogDescription>{editing ? "Change what you recorded" : "Record one attempt"}</DialogDescription>
        </DialogHeader>
        {skill.fields.map(field => (
          <div key={field.key} className="space-y-1">
            <Label htmlFor={`skill-${field.key}`}>{field.label}</Label>
            <Input
              id={`skill-${field.key}`}
              autoComplete="off"
              placeholder={field.placeholder}
              value={details[field.key] ?? ""}
              onChange={event => setDetails({ ...details, [field.key]: event.target.value })}
              onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); save(); } }}
            />
          </div>
        ))}
        <div className="space-y-1">
          <Label>Was it successful? <span className="text-destructive">*</span></Label>
          <OutcomeChoice value={successful} onChange={setSuccessful} />
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="button" disabled={successful === undefined} onClick={save}>{editing ? "Save Changes" : "Add"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
