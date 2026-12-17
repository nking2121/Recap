import { Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { hasReading, sortVitals, VITAL_READINGS, type VitalReadings, type VitalSet } from "@shared/vitalSigns";

/** A set being typed. It has an id when it changes one that was already added. */
export type VitalDraft = VitalReadings & { id?: string; time: string };

export const newVitalDraft = (): VitalDraft => ({
  time: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
});

const describe = (vitals: VitalSet) => {
  const { bp_systolic, bp_diastolic } = vitals;
  return VITAL_READINGS.flatMap(({ key, short, unit }) => {
    if (key === "bp_diastolic") return [];
    if (key === "bp_systolic") {
      return bp_systolic || bp_diastolic ? [`BP: ${bp_systolic || "?"}/${bp_diastolic || "?"} mmHg`] : [];
    }
    return vitals[key] ? [`${short}: ${vitals[key]}${unit && !/^[%°]/.test(unit) ? " " : ""}${unit}`] : [];
  });
};

/** The vital signs taken on a PCR's patient. */
export function VitalSignsCard({ isAdding, vitals, draft, unsavedWarning, onDraftChange, onEdit, onChange, onSaved }: {
  /** Whether the boxes for a new set are showing. What has been added always shows. */
  isAdding: boolean;
  vitals: VitalSet[];
  draft: VitalDraft;
  /** Set when the student tried to submit the PCR with a typed set that hasn't been added. */
  unsavedWarning: boolean;
  onDraftChange: (draft: VitalDraft) => void;
  onEdit: (vitals: VitalSet) => void;
  onChange: (vitals: VitalSet[]) => void;
  onSaved: () => void;
}) {
  const missing = !hasReading(draft) ? "Enter at least one reading." : !draft.time ? "Enter the time." : "";

  const save = () => {
    if (missing) return;
    const set: VitalSet = { ...draft, id: draft.id ?? `vitals-${Date.now()}` };
    for (const { key } of VITAL_READINGS) set[key] = draft[key]?.trim() ?? "";
    onChange(sortVitals([...vitals.filter(({ id }) => id !== set.id), set]));
    onSaved();
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    save();
  };

  return (
    <>
      {isAdding && (
        <Card className="mt-6" id="vital-signs-entry">
          <CardHeader>
            <CardTitle>{draft.id ? "Change Vital Signs" : "Add Vital Signs"}</CardTitle>
            <CardDescription>Fill in what you measured and the time you took it. Add each set on its own.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 items-end gap-4 md:grid-cols-5">
              <div className="space-y-1">
                <Label htmlFor="vital-time">Time Taken <span className="text-destructive">*</span></Label>
                <Input
                  id="vital-time" type="time" value={draft.time} onKeyDown={onKeyDown}
                  onChange={event => onDraftChange({ ...draft, time: event.target.value })}
                />
              </div>
              {VITAL_READINGS.map(({ key, label, unit, example }) => (
                <div key={key} className="space-y-1">
                  <Label htmlFor={`vital-${key}`}>
                    {label} {unit && <span className="font-normal text-muted-foreground">({unit})</span>}
                  </Label>
                  <Input
                    id={`vital-${key}`} autoComplete="off" placeholder={example} value={draft[key] ?? ""} onKeyDown={onKeyDown}
                    onChange={event => onDraftChange({ ...draft, [key]: event.target.value })}
                  />
                </div>
              ))}
            </div>
            {unsavedWarning && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {draft.id
                  ? "Your changes to these vital signs aren't saved yet. Save or cancel them, then submit the PCR."
                  : "These vital signs haven't been added yet. Add or clear them, then submit the PCR."}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-end gap-2">
              {missing && <p className="mr-auto text-sm text-muted-foreground">{missing}</p>}
              {(draft.id || hasReading(draft)) && (
                <Button type="button" variant="outline" onClick={() => onDraftChange(newVitalDraft())}>
                  {draft.id ? "Cancel Changes" : "Clear"}
                </Button>
              )}
              <Button type="button" disabled={!!missing} onClick={save}>{draft.id ? "Save Changes" : "Add Set"}</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {vitals.length > 0 && (
        <div className="mt-6 space-y-3 rounded-lg border border-green-200 bg-green-50 p-4">
          <h3 className="text-lg font-medium text-green-800">Recorded Vital Signs ({vitals.length})</h3>
          {vitals.map(set => (
            <div key={set.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-white p-3">
              <div className="flex min-w-0 items-start gap-2">
                <Activity className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />
                <div className="min-w-0 break-words text-sm">
                  <span className="font-medium">{set.time}</span>
                  <p className="text-muted-foreground">{describe(set).join(" • ") || "No readings"}</p>
                </div>
              </div>
              <div className="ml-auto flex gap-1">
                <Button type="button" variant="ghost" size="sm" onClick={() => onEdit(set)}>Edit</Button>
                <Button
                  type="button" variant="ghost" size="sm"
                  className="text-red-600 hover:bg-red-100 hover:text-red-800"
                  onClick={() => onChange(vitals.filter(({ id }) => id !== set.id))}
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
