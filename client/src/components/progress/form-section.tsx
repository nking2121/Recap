import { GROUP_NOTES, type FormSection } from "@shared/stateForms";
import { completedTotal, type RequiredItem } from "@/hooks/use-state-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

/** A student's progress on one section of their state form, in the form's own words and order */
export function FormSectionCard({ section, progress }: {
  section: FormSection<RequiredItem>;
  progress: Record<string, unknown>;
}) {
  // Optional skills only matter once the program sets a minimum or the student completes one
  const items = section.id !== "optional" ? section.items : section.items.filter(item =>
    item.requiredTotal > 0 || (!item.copied && completedTotal(item, progress)));
  if (items.length === 0) return null;

  return (
    <Card>
      <CardHeader><CardTitle className="text-base">{section.title}</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {items.map((item, index) => {
          const completed = completedTotal(item, progress);
          const startsGroup = item.group && item.group !== items[index - 1]?.group;
          return (
            <div key={`${item.category}:${item.subcategory}`} className="space-y-1">
              {startsGroup && <h4 className="pt-2 text-sm font-semibold text-muted-foreground">{item.group}</h4>}
              {startsGroup && GROUP_NOTES[item.group!] && <p className="text-xs font-medium italic text-red-600">{GROUP_NOTES[item.group!]}</p>}
              <div className="flex justify-between gap-4 text-sm">
                <span>{item.label}</span>
                <span className="shrink-0 text-muted-foreground">
                  {completed === null ? "Not tracked yet" : +completed.toFixed(1)}
                  {item.requiredTotal > 0 && ` / ${item.requiredTotal}`}
                </span>
              </div>
              {completed !== null && item.requiredTotal > 0 && (
                <Progress value={Math.min(100, (completed / item.requiredTotal) * 100)} className="h-1.5" />
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
