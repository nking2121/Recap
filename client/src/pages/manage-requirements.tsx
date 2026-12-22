import { useState } from "react";
import { Link } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ClipboardList, ListChecks, RotateCcw, Save } from "lucide-react";
import { GROUP_NOTES, itemName, type CourseType, type FormItem } from "@shared/stateForms";
import { useToast } from "@/hooks/use-toast";
import { isStateFormQuery, useStateForm, type RequiredItem } from "@/hooks/use-state-form";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import { PageSection } from "@/components/layout/color-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const keyOf = (item: FormItem) => `${item.category}:${item.subcategory}`;

interface RequirementSetSummary {
  id: string;
  name: string;
  formName: string;
  description: string | null;
  cohorts: { id: string; name: string }[];
}

/**
 * Required totals for every item on a state form. The items are the state's; the totals are the admin's.
 * With ?setId= it edits a named requirement set, with ?cohortId= that cohort's set, otherwise the program defaults.
 */
function ManageRequirements({ level, courseTypes }: { level: string; courseTypes: CourseType[] }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const urlParams = new URLSearchParams(window.location.search);
  const setId = urlParams.get("setId");
  const cohortId = setId ? null : urlParams.get("cohortId");
  const cohortName = urlParams.get("cohortName") ?? "";

  const [courseType, setCourseType] = useState<CourseType>(courseTypes[0]);
  const { data: form, isError } = useStateForm({ setId, cohortId, courseType });
  const { data: sets } = useQuery<RequirementSetSummary[]>({ queryKey: ["/api/requirement-sets"], enabled: !!setId });
  const set = sets?.find(s => s.id === setId);
  // Only what has been typed since the last save
  const [edits, setEdits] = useState<Record<string, string>>({});

  const totalOf = (item: RequiredItem) => {
    const edit = edits[keyOf(item)];
    return edit === undefined ? item.requiredTotal : Number(edit) || 0;
  };
  const changed = (form?.sections ?? []).flatMap(section => section.items)
    .filter(item => !item.sum && totalOf(item) !== item.requiredTotal);

  const saveMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PUT", "/api/state-form", {
        ...(setId ? { setId } : cohortId ? { cohortId } : { courseType }),
        items: changed.map(item => ({
          category: item.category, subcategory: item.subcategory, requiredTotal: totalOf(item),
        })),
      });
      await Promise.all([
        queryClient.invalidateQueries({ predicate: isStateFormQuery }),
        queryClient.invalidateQueries({ queryKey: ["/api/requirement-sets"] }),
        cohortId && queryClient.invalidateQueries({ queryKey: [`/api/cohorts/${cohortId}/requirements`] }),
      ]);
    },
    onSuccess: () => {
      setEdits({});
      toast({
        title: "Requirements Saved",
        description: setId ? `Saved to ${set?.name ?? "the set"}${set?.cohorts.length ? ` (used by ${set.cohorts.map(c => c.name).join(", ")})` : ""}.`
          : cohortId ? `Saved for ${cohortName}.` : "Program defaults updated.",
      });
    },
    onError: (error: Error) =>
      toast({ title: "Requirements Not Saved", description: errorMessage(error), variant: "destructive" }),
  });

  const kind = setId ? "Requirement Set" : cohortId ? "Cohort Requirements" : "Program Defaults";
  const title = setId ? set?.name ?? "Requirement Set" : cohortId ? cohortName : `${level} Requirements`;
  const subtitle = setId
    ? set && `For the ${set.formName} state form • ${set.cohorts.length ? `Used by ${set.cohorts.map(c => c.name).join(", ")}` : "Not used by any cohort yet"}`
    : cohortId ? form && `Items from the state's ${form.name} file review form`
      : `Used by every ${level} cohort that doesn't have a requirement set`;

  return (
    <div className="min-h-screen bg-slate-300 px-4 py-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <Link href="/manage-program?tab=requirements" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" />Back to Requirements
        </Link>

        {/* Stays in view while scrolling, so Save is always at hand */}
        <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 rounded-xl border-l-8 border-orange-600 bg-white p-5 shadow-lg">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
              <ClipboardList className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-orange-700">{kind}</p>
              <h1 className="truncate text-2xl font-bold text-slate-900">{title}</h1>
              {subtitle && <p className="text-sm text-slate-600">{subtitle}. You set the totals.</p>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {changed.length > 0 && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                {changed.length} unsaved change{changed.length === 1 ? "" : "s"}
              </span>
            )}
            <Button variant="outline" disabled={changed.length === 0} onClick={() => setEdits({})}>
              <RotateCcw className="h-4 w-4 mr-2" />Undo Changes
            </Button>
            <Button className="bg-orange-600 hover:bg-orange-700" disabled={changed.length === 0 || saveMutation.isPending} onClick={() => saveMutation.mutate()}>
              <Save className="h-4 w-4 mr-2" />{saveMutation.isPending ? "Saving..." : "Save Requirements"}
            </Button>
          </div>
        </div>

        {!setId && !cohortId && courseTypes.length > 1 && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-white px-5 py-3 shadow-lg">
            <Label htmlFor="state-form" className="font-semibold text-slate-700">State Form</Label>
            <Select value={courseType} onValueChange={value => { setCourseType(value as CourseType); setEdits({}); }}>
              <SelectTrigger id="state-form" aria-label="State Form" className="w-64"><SelectValue /></SelectTrigger>
              <SelectContent>
                {courseTypes.map(type => <SelectItem key={type} value={type}>{type}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}

        {!form ? (
          <p className="rounded-xl bg-white p-6 text-muted-foreground shadow-lg">
            {isError ? "The requirements could not be loaded." : "Loading requirements..."}
          </p>
        ) : (
          <Tabs key={form.name} defaultValue={form.sections[0].id} className="space-y-5">
            {/* One card per section, in rows of equal length so the grid stays balanced */}
            <TabsList
              className="grid h-auto grid-cols-2 gap-3 bg-transparent p-0 md:[grid-template-columns:repeat(var(--columns),minmax(0,1fr))]"
              style={{ "--columns": form.sections.length <= 4 ? form.sections.length : Math.ceil(form.sections.length / 2) } as React.CSSProperties}
            >
              {form.sections.map(section => {
                const edited = section.items.filter(item => changed.includes(item)).length;
                const count = section.items.filter(item => !item.sum).length;
                return (
                  <TabsTrigger
                    key={section.id} value={section.id}
                    className="group flex h-full flex-col items-start justify-between gap-2 whitespace-normal rounded-xl border border-slate-200 bg-white p-4 text-left text-slate-800 shadow-md transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-lg data-[state=active]:border-orange-600 data-[state=active]:bg-orange-600 data-[state=active]:text-white data-[state=active]:shadow-lg"
                  >
                    <span className="text-sm font-semibold leading-snug">{section.title}</span>
                    <span className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 group-data-[state=active]:text-orange-100">
                      {count} item{count === 1 ? "" : "s"}
                      {edited > 0 && (
                        <span className="rounded-full bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800">{edited} unsaved</span>
                      )}
                    </span>
                  </TabsTrigger>
                );
              })}
            </TabsList>
            {form.sections.map(section => (
              <TabsContent key={section.id} value={section.id} className="mt-0">
                <PageSection
                  icon={ListChecks} color="orange" title={section.title}
                  hint={section.id === "optional"
                    ? "The state doesn't require these. Enter a minimum only for the ones your program wants to require."
                    : `${section.items.length} item${section.items.length === 1 ? "" : "s"}`}
                >
                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {section.items.map((item, index) => {
                      const id = keyOf(item);
                      const value = item.sum
                        ? String(section.items.filter(other => !other.sum).reduce((sum, other) => sum + totalOf(other), 0))
                        : edits[id] ?? (section.id === "optional" && !item.requiredTotal ? "" : String(item.requiredTotal));
                      const dirty = changed.includes(item);
                      const hint = item.sum ? "Adds up automatically"
                        : section.id === "optional" ? "Optional"
                          : item.program ? "Program breakdown, not on the state form"
                            : `State minimum: ${item.minimum ?? "NSS (not state specified)"}`;
                      return [
                        item.group && item.group !== section.items[index - 1]?.group && (
                          <div key={`${id}-group`} className="col-span-full mt-2 border-b border-slate-200 pb-1 first:mt-0">
                            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{item.group}</h3>
                            {GROUP_NOTES[item.group] && <p className="mt-0.5 text-xs font-medium italic text-red-600">{GROUP_NOTES[item.group]}</p>}
                          </div>
                        ),
                        <div
                          key={id}
                          className={cn("flex items-center justify-between gap-4 rounded-lg border p-3 transition-colors",
                            dirty ? "border-amber-400 bg-amber-50 ring-1 ring-amber-300"
                              : item.sum ? "border-slate-200 bg-slate-50" : "border-slate-200 bg-white hover:border-orange-300")}
                        >
                          <div className="min-w-0">
                            <Label htmlFor={id} className="font-medium leading-snug text-slate-900">{item.label}</Label>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {dirty ? `Was ${item.requiredTotal} • ${hint}` : hint}
                            </p>
                            {(setId || cohortId) && item.overrideId && !dirty && (
                              <span className="mt-1 inline-block rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-orange-800">
                                Custom total
                              </span>
                            )}
                          </div>
                          <Input
                            id={id}
                            aria-label={itemName(item)}
                            inputMode="numeric"
                            value={value}
                            placeholder={section.id === "optional" ? "—" : undefined}
                            readOnly={item.sum}
                            className={cn("h-10 w-20 shrink-0 text-center text-base font-semibold", item.sum && "bg-slate-100 text-slate-600")}
                            onFocus={e => e.target.select()}
                            onChange={e => setEdits(current => ({ ...current, [id]: e.target.value.replace(/\D/g, "").slice(0, 5) }))}
                          />
                        </div>,
                      ];
                    })}
                  </div>
                </PageSection>
              </TabsContent>
            ))}
          </Tabs>
        )}
      </div>
    </div>
  );
}

export const ManageEmtRequirements = () =>
  <ManageRequirements level="EMT" courseTypes={["2023 EMT", "2024 EMT/AEMT Combo"]} />;
export const ManageAemtRequirements = () =>
  <ManageRequirements level="AEMT" courseTypes={["2023 AEMT", "2024 EMT/AEMT Combo"]} />;
export const ManageParamedicRequirements = () =>
  <ManageRequirements level="Paramedic" courseTypes={["2023 Paramedic", "2024 AEMT/Paramedic Combo"]} />;
/** A named requirement set, from ?setId= */
export const ManageRequirementSet = () =>
  <ManageRequirements level="" courseTypes={[]} />;
