import { ListChecks } from "lucide-react";
import { GROUP_NOTES, type FormSection } from "@shared/stateForms";
import { completedTotal, type RequiredItem } from "@/hooks/use-state-form";
import { CountTag, MetCheck, NavySection, RequirementBar } from "@/components/layout/navy-theme";

/** A student's progress on one section of their state form, in the form's own words and order */
export function FormSectionCard({ section, progress }: {
  section: FormSection<RequiredItem>;
  progress: Record<string, unknown>;
}) {
  // Optional skills only matter once the program sets a minimum or the student completes one
  const items = section.id !== "optional" ? section.items : section.items.filter(item =>
    item.requiredTotal > 0 || (!item.copied && completedTotal(item, progress)));
  if (items.length === 0) return null;

  const required = items.filter(item => item.requiredTotal > 0);
  const isMet = (item: RequiredItem) => {
    const completed = completedTotal(item, progress);
    return item.requiredTotal > 0 && completed !== null && completed >= item.requiredTotal;
  };

  return (
    <NavySection
      icon={ListChecks}
      title={section.title}
      className="space-y-3"
      collapsible
      defaultOpen={false}
      badge={required.length > 0 && <CountTag>{required.filter(isMet).length} of {required.length} met</CountTag>}
    >
      {items.map((item, index) => {
        const completed = completedTotal(item, progress);
        const startsGroup = item.group && item.group !== items[index - 1]?.group;
        return (
          <div key={`${item.category}:${item.subcategory}`} className="space-y-1.5">
            {startsGroup && <h4 className="border-b pb-1 pt-2 text-sm font-semibold uppercase tracking-wide text-slate-500">{item.group}</h4>}
            {startsGroup && GROUP_NOTES[item.group!] && <p className="text-xs font-medium italic text-red-600">{GROUP_NOTES[item.group!]}</p>}
            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="flex items-center gap-1.5 text-slate-800">{isMet(item) && <MetCheck />}{item.label}</span>
              <span className="shrink-0 tabular-nums">
                {completed === null
                  ? <span className="text-xs text-muted-foreground">Not tracked yet</span>
                  : <><span className="font-semibold">{+completed.toFixed(1)}</span>
                    {item.requiredTotal > 0 && <span className="text-muted-foreground"> / {item.requiredTotal}</span>}</>}
              </span>
            </div>
            {completed !== null && item.requiredTotal > 0 && <RequirementBar done={completed} required={item.requiredTotal} />}
          </div>
        );
      })}
    </NavySection>
  );
}
