import { useState } from "react";
import { Link } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, RotateCcw, Save } from "lucide-react";
import { itemName, type CourseType, type FormItem } from "@shared/stateForms";
import { useToast } from "@/hooks/use-toast";
import { isStateFormQuery, useStateForm, type RequiredItem } from "@/hooks/use-state-form";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const keyOf = (item: FormItem) => `${item.category}:${item.subcategory}`;

/**
 * Required totals for every item on a state form. The items are the state's; the totals are the admin's.
 * With ?cohortId= it edits that cohort's own totals, otherwise the program defaults.
 */
function ManageRequirements({ title, courseTypes }: { title: string; courseTypes: CourseType[] }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const urlParams = new URLSearchParams(window.location.search);
  const cohortId = urlParams.get("cohortId");
  const cohortName = urlParams.get("cohortName") ?? "";

  const [courseType, setCourseType] = useState<CourseType>(courseTypes[0]);
  const { data: form, isError } = useStateForm({ cohortId, courseType });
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
        ...(cohortId ? { cohortId } : { courseType }),
        items: changed.map(item => ({
          category: item.category, subcategory: item.subcategory, requiredTotal: totalOf(item),
        })),
      });
      await Promise.all([
        queryClient.invalidateQueries({ predicate: isStateFormQuery }),
        queryClient.invalidateQueries({ queryKey: [`/api/cohorts/${cohortId}/requirements`] }),
      ]);
    },
    onSuccess: () => {
      setEdits({});
      toast({ title: "Requirements Saved", description: cohortId ? `Saved for ${cohortName}.` : "Program defaults updated." });
    },
    onError: (error: Error) =>
      toast({ title: "Requirements Not Saved", description: errorMessage(error), variant: "destructive" }),
  });

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/manage-program?tab=requirements">
            <Button variant="outline" size="sm"><ArrowLeft className="h-4 w-4 mr-2" />Back to Program</Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">{cohortId ? `Custom Requirements — ${cohortName}` : title}</h1>
            <p className="text-muted-foreground mt-1">
              {form && `Items from the state's ${form.name} file review form. `}You set the totals.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" disabled={changed.length === 0} onClick={() => setEdits({})}>
            <RotateCcw className="h-4 w-4 mr-2" />Undo Changes
          </Button>
          <Button disabled={changed.length === 0 || saveMutation.isPending} onClick={() => saveMutation.mutate()}>
            <Save className="h-4 w-4 mr-2" />{saveMutation.isPending ? "Saving..." : "Save Requirements"}
          </Button>
        </div>
      </div>

      {!cohortId && (
        <div className="max-w-sm space-y-2">
          <Label>State Form</Label>
          <Select value={courseType} onValueChange={value => { setCourseType(value as CourseType); setEdits({}); }}>
            <SelectTrigger aria-label="State Form"><SelectValue /></SelectTrigger>
            <SelectContent>
              {courseTypes.map(type => <SelectItem key={type} value={type}>{type}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      )}

      {!form ? (
        <p className="text-muted-foreground">{isError ? "The requirements could not be loaded." : "Loading requirements..."}</p>
      ) : (
        <Tabs key={form.name} defaultValue={form.sections[0].id}>
          <TabsList className="flex h-auto flex-wrap justify-start">
            {form.sections.map(section => <TabsTrigger key={section.id} value={section.id}>{section.title}</TabsTrigger>)}
          </TabsList>
          {form.sections.map(section => (
            <TabsContent key={section.id} value={section.id} className="mt-6">
              {section.id === "optional" && (
                <p className="mb-4 text-sm text-muted-foreground">
                  The state doesn't require these skills. Enter a minimum only for the ones your program wants to require.
                </p>
              )}
              <div className="grid gap-4 md:grid-cols-2">
                {section.items.map((item, index) => {
                  const id = keyOf(item);
                  const value = item.sum
                    ? String(section.items.filter(other => !other.sum).reduce((sum, other) => sum + totalOf(other), 0))
                    : edits[id] ?? (section.id === "optional" && !item.requiredTotal ? "" : String(item.requiredTotal));
                  return [
                    item.group && item.group !== section.items[index - 1]?.group && (
                      <h3 key={`${id}-group`} className="col-span-full border-b pb-1 font-semibold">{item.group}</h3>
                    ),
                    <div key={id} className="flex flex-col justify-end space-y-2 rounded-md border p-4">
                      <Label htmlFor={id}>{item.label}</Label>
                      <Input
                        id={id}
                        aria-label={itemName(item)}
                        inputMode="numeric"
                        value={value}
                        placeholder={section.id === "optional" ? "No minimum" : undefined}
                        readOnly={item.sum}
                        className={item.sum ? "bg-muted" : ""}
                        onFocus={e => e.target.select()}
                        onChange={e => setEdits(current => ({ ...current, [id]: e.target.value.replace(/\D/g, "").slice(0, 5) }))}
                      />
                      <p className="text-xs text-muted-foreground">
                        {item.sum && "Adds up automatically. "}
                        {section.id === "optional" ? "Optional" : item.program ? "Program breakdown, not on the state form"
                          : `State minimum: ${item.minimum ?? "NSS (not state specified)"}`}
                      </p>
                    </div>,
                  ];
                })}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  );
}

export const ManageEmtRequirements = () =>
  <ManageRequirements title="Manage EMT Requirements" courseTypes={["2023 EMT", "2024 EMT/AEMT Combo"]} />;
export const ManageAemtRequirements = () =>
  <ManageRequirements title="Manage AEMT Requirements" courseTypes={["2023 AEMT", "2024 EMT/AEMT Combo"]} />;
export const ManageParamedicRequirements = () =>
  <ManageRequirements title="Manage Paramedic Requirements" courseTypes={["2023 Paramedic", "2024 AEMT/Paramedic Combo"]} />;
