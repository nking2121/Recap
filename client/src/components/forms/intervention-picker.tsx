import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SHIFT_SKILL_GROUPS, SHIFT_SKILLS, type PcrIntervention, type ShiftSkill } from "@shared/shiftSkills";
import { OutcomeChoice } from "./outcome-choice";

/** Skills that are ticked but not yet added to the PCR, by skill value */
export type InterventionDrafts = Record<string, { details: Record<string, string>; successful?: boolean }>;

/** Adds skills to a PCR one attempt at a time, so a skill done twice is added twice */
export function InterventionPicker({ drafts, onDraftsChange, onAdd }: {
  drafts: InterventionDrafts;
  onDraftsChange: (drafts: InterventionDrafts) => void;
  onAdd: (skill: ShiftSkill, intervention: PcrIntervention) => void;
}) {
  const without = (value: string) => {
    const { [value]: _removed, ...rest } = drafts;
    return rest;
  };

  return (
    <div className="space-y-6 mt-6 p-4 border rounded-lg bg-gray-50">
      <div>
        <h4 className="text-lg font-semibold text-gray-900">Add Interventions</h4>
        <p className="text-sm text-muted-foreground">Add each attempt separately. If you did a skill twice, add it twice.</p>
      </div>
      {SHIFT_SKILL_GROUPS.map(group => (
        <div key={group} className="space-y-3">
          <h5 className="text-md font-medium text-gray-800">{group}</h5>
          {SHIFT_SKILLS.filter(skill => skill.group === group).map(skill => {
            const draft = drafts[skill.value];
            const update = (changes: Partial<InterventionDrafts[string]>) =>
              onDraftsChange({ ...drafts, [skill.value]: { ...draft, ...changes } });
            const id = `intervention-${skill.value}`;
            return (
              <div key={skill.value} className="space-y-2">
                <div className="flex items-center gap-3">
                  <Checkbox
                    id={id}
                    checked={!!draft}
                    onCheckedChange={checked => onDraftsChange(checked ? { ...drafts, [skill.value]: { details: {} } } : without(skill.value))}
                  />
                  <Label htmlFor={id} className="text-sm font-normal cursor-pointer">{skill.label}</Label>
                </div>
                {draft && (
                  <div className="ml-6 p-3 bg-white border rounded-lg space-y-3">
                    {skill.fields.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {skill.fields.map(field => (
                          <div key={field.key} className="space-y-1">
                            <Label htmlFor={`${id}-${field.key}`} className="text-xs">{field.label}</Label>
                            <Input
                              id={`${id}-${field.key}`}
                              className="text-xs"
                              placeholder={field.placeholder}
                              value={draft.details[field.key] ?? ""}
                              onChange={e => update({ details: { ...draft.details, [field.key]: e.target.value } })}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                    <OutcomeChoice value={draft.successful} onChange={successful => update({ successful })} />
                    <div className="flex items-center justify-end gap-3">
                      {draft.successful === undefined && (
                        <span className="text-xs text-muted-foreground">Choose whether it was successful</span>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        disabled={draft.successful === undefined}
                        onClick={() => {
                          const details = Object.fromEntries(skill.fields.map(f => [f.key, draft.details[f.key] ?? ""]));
                          onAdd(skill, { category: group, type: skill.label, details, successful: draft.successful });
                          onDraftsChange(without(skill.value));
                        }}
                      >
                        Add Intervention
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
