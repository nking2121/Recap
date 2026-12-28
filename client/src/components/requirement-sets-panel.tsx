import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Copy, GraduationCap, Layers, Pencil, Plus, Settings, Trash2 } from "lucide-react";
import { getStateForm, STATE_FORM_NAMES } from "@shared/stateForms";
import { isStateFormQuery } from "@/hooks/use-state-form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface RequirementSet {
  id: string;
  name: string;
  formName: string;
  description: string | null;
  itemCount: number;
  cohorts: { id: string; name: string }[];
}

interface CohortRow {
  id: string;
  name: string;
  type: string;
  courseType?: string | null;
  status: string;
  requirementSetId?: string | null;
}

const DEFAULT_LINKS = [
  { label: "Paramedic", href: "/manage-paramedic-requirements" },
  { label: "AEMT", href: "/manage-aemt-requirements" },
  { label: "EMT", href: "/manage-emt-requirements" },
  { label: "EMR", href: "/manage-emr-requirements" },
];

const setLink = (id: string) => `/manage-requirement-set?setId=${encodeURIComponent(id)}`;

/** The Requirements tab: program defaults, named requirement sets, and which one each cohort uses */
export function RequirementSetsPanel() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState<RequirementSet | null>(null);
  const [deleting, setDeleting] = useState<RequirementSet | null>(null);

  const sets = useQuery<RequirementSet[]>({ queryKey: ["/api/requirement-sets"] });
  const cohorts = useQuery<CohortRow[]>({ queryKey: ["/api/cohorts"] });

  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ["/api/requirement-sets"] }),
    queryClient.invalidateQueries({ queryKey: ["/api/cohorts"] }),
    queryClient.invalidateQueries({ predicate: isStateFormQuery }),
  ]);

  const assign = useMutation({
    mutationFn: ({ cohort, setId }: { cohort: CohortRow; setId: string | null }) =>
      apiRequest("PUT", `/api/cohorts/${cohort.id}/requirement-set`, { setId }),
    onSuccess: async (_data, { cohort, setId }) => {
      await refresh();
      const name = sets.data?.find(s => s.id === setId)?.name;
      toast({ title: "Requirements Updated", description: `${cohort.name} now uses ${name ? `"${name}"` : "the program defaults"}.` });
    },
    onError: (error: Error) => toast({ title: "Not Saved", description: errorMessage(error), variant: "destructive" }),
  });

  // A cohort on the program defaults gets its own set, named after it and made for its form, then opens to set the totals
  const ownTotals = useMutation({
    mutationFn: async (cohort: CohortRow) => {
      const taken = new Set((sets.data ?? []).map(set => set.name));
      let name = cohort.name;
      for (let n = 2; taken.has(name); n++) name = `${cohort.name} (${n})`;
      const res = await apiRequest("POST", "/api/requirement-sets", { name, formName: getStateForm(cohort).name, copyFromSetId: null });
      const set = await res.json() as { id: string };
      await apiRequest("PUT", `/api/cohorts/${cohort.id}/requirement-set`, { setId: set.id });
      return set;
    },
    onSuccess: async (set, cohort) => {
      await refresh();
      toast({ title: "Set Created", description: `Now set the totals for ${cohort.name}.` });
      setLocation(setLink(set.id));
    },
    onError: (error: Error) => toast({ title: "Not Created", description: errorMessage(error), variant: "destructive" }),
  });

  const remove = useMutation({
    mutationFn: (set: RequirementSet) => apiRequest("DELETE", `/api/requirement-sets/${set.id}`),
    onSuccess: async (_data, set) => {
      await refresh();
      setDeleting(null);
      toast({ title: "Set Deleted", description: `"${set.name}" was deleted.` });
    },
    onError: (error: Error) => toast({ title: "Not Deleted", description: errorMessage(error), variant: "destructive" }),
  });

  const sortedCohorts = (cohorts.data ?? []).slice().sort((a, b) =>
    Number(b.status === "active") - Number(a.status === "active") || a.name.localeCompare(b.name));

  return (
    <div className="space-y-8">
      {/* Program defaults */}
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h3 className="flex items-center gap-2 font-semibold text-amber-900"><Settings className="h-4 w-4" />Program Defaults</h3>
            <p className="mt-1 text-sm text-amber-800">
              Every cohort without a requirement set uses these totals. They start at the Georgia OEMS minimums.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {DEFAULT_LINKS.map(link => (
              <Button key={link.href} size="sm" variant="outline" className="border-amber-300 bg-white text-amber-900 hover:bg-amber-100" asChild>
                <Link href={link.href}>{link.label}</Link>
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Named sets */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-900"><Layers className="h-5 w-5 text-orange-600" />Requirement Sets</h3>
            <p className="text-sm text-muted-foreground">Named totals your cohorts can share. Changing a set changes it for every cohort that uses it.</p>
          </div>
          <Button onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4 mr-2" />New Set
          </Button>
        </div>

        {sets.isLoading ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Loading sets...</p>
        ) : !sets.data?.length ? (
          <div className="rounded-xl border-2 border-dashed border-slate-200 px-4 py-10 text-center">
            <Layers className="mx-auto mb-3 h-10 w-10 text-slate-300" />
            <h4 className="font-semibold text-slate-700">No requirement sets yet</h4>
            <p className="mt-1 text-sm text-muted-foreground">Make one when a cohort needs different totals than the program defaults.</p>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {sets.data.map(set => (
              <div key={set.id} className="flex flex-col rounded-xl border border-l-[6px] border-slate-200 border-l-orange-500 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="truncate text-base font-semibold text-slate-900">{set.name}</h4>
                    <span className="mt-1 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-700">{set.formName} form</span>
                  </div>
                  <span className="shrink-0 rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-semibold text-orange-800">
                    {set.itemCount} custom total{set.itemCount === 1 ? "" : "s"}
                  </span>
                </div>
                {set.description && <p className="mt-2 text-sm text-slate-600">{set.description}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-medium text-slate-500">Used by:</span>
                  {set.cohorts.length ? set.cohorts.map(c => (
                    <span key={c.id} className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 font-medium text-green-800">
                      <GraduationCap className="h-3 w-3" />{c.name}
                    </span>
                  )) : <span className="italic text-slate-400">no cohorts yet</span>}
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  <Button size="sm" asChild>
                    <Link href={setLink(set.id)}><BookOpen className="h-4 w-4 mr-2" />Edit Totals</Link>
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setRenaming(set)}><Pencil className="h-4 w-4 mr-2" />Rename</Button>
                  <Button size="sm" variant="ghost" className="ml-auto text-red-700 hover:bg-red-50 hover:text-red-800" onClick={() => setDeleting(set)}>
                    <Trash2 className="h-4 w-4 mr-2" />Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Which requirements each cohort uses */}
      <div className="space-y-3">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-900"><GraduationCap className="h-5 w-5 text-green-600" />Cohorts</h3>
          <p className="text-sm text-muted-foreground">
            Pick the requirements each cohort is measured against, or click Set Totals to give a cohort its own. A cohort can use any set made for its state form.
          </p>
        </div>
        <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {sortedCohorts.map(cohort => {
            const formName = getStateForm(cohort).name;
            const options = (sets.data ?? []).filter(set => set.formName === formName);
            return (
              <div key={cohort.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">
                    {cohort.name}
                    {cohort.status === "active" && <span className="ml-2 rounded-full bg-navy-800 px-2 py-0.5 text-[10px] font-semibold uppercase text-white">Active</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formName} form{options.length === 0 && " • no sets for this form yet"}
                  </p>
                </div>
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                  <Select
                    value={cohort.requirementSetId ?? "defaults"}
                    disabled={assign.isPending}
                    onValueChange={value => assign.mutate({ cohort, setId: value === "defaults" ? null : value })}
                  >
                    <SelectTrigger className="w-full sm:w-72" aria-label={`Requirements for ${cohort.name}`}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="defaults">Program defaults</SelectItem>
                      {options.map(set => <SelectItem key={set.id} value={set.id}>{set.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  {cohort.requirementSetId ? (
                    <Button size="sm" variant="outline" className="sm:w-32" asChild>
                      <Link href={setLink(cohort.requirementSetId)}><BookOpen className="h-4 w-4 mr-2" />Edit Totals</Link>
                    </Button>
                  ) : (
                    <Button size="sm" variant="outline" className="sm:w-32" disabled={ownTotals.isPending} onClick={() => ownTotals.mutate(cohort)}>
                      <Plus className="h-4 w-4 mr-2" />Set Totals
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {creating && <NewSetDialog sets={sets.data ?? []} cohorts={sortedCohorts} onClose={() => setCreating(false)} />}
      {renaming && <RenameSetDialog set={renaming} onClose={() => setRenaming(null)} />}

      <AlertDialog open={!!deleting} onOpenChange={open => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{deleting?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.cohorts.length
                ? `${deleting.cohorts.map(c => c.name).join(", ")} will go back to the program defaults.`
                : "No cohorts use this set."} This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={e => { e.preventDefault(); deleting && remove.mutate(deleting); }}>
              {remove.isPending ? "Deleting..." : "Delete Set"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function NewSetDialog({ sets, cohorts, onClose }: { sets: RequirementSet[]; cohorts: CohortRow[]; onClose: () => void }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [name, setName] = useState("");
  const [formName, setFormName] = useState<string>("");
  const [copyFrom, setCopyFrom] = useState("defaults");
  const [description, setDescription] = useState("");
  const sameForm = sets.filter(set => set.formName === formName);

  const create = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/requirement-sets", {
        name, formName, description: description || null, copyFromSetId: copyFrom === "defaults" ? null : copyFrom,
      });
      return res.json() as Promise<{ id: string }>;
    },
    onSuccess: async set => {
      await queryClient.invalidateQueries({ queryKey: ["/api/requirement-sets"] });
      toast({ title: "Set Created", description: `Now set the totals for "${name.trim()}".` });
      setLocation(setLink(set.id));
    },
    onError: (error: Error) => toast({ title: "Not Created", description: errorMessage(error), variant: "destructive" }),
  });

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New Requirement Set</DialogTitle>
          <DialogDescription>Name it so you'll recognize it later, like "Paramedic – Hospital Heavy".</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="set-name">Name</Label>
            <Input id="set-name" value={name} maxLength={100} onChange={e => setName(e.target.value)} placeholder="Paramedic – Standard" />
          </div>
          <div className="space-y-2">
            <Label>State Form</Label>
            <Select value={formName} onValueChange={value => { setFormName(value); setCopyFrom("defaults"); }}>
              <SelectTrigger aria-label="State Form"><SelectValue placeholder="Which form is this set for?" /></SelectTrigger>
              <SelectContent>
                {STATE_FORM_NAMES.map(form => {
                  const onForm = cohorts.filter(cohort => getStateForm(cohort).name === form);
                  return (
                    <SelectItem key={form} value={form}>
                      {form}
                      {onForm.length > 0 && <span className="text-muted-foreground"> • {onForm.map(cohort => cohort.name).join(", ")}</span>}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">Next to each form are the cohorts on it. A set only works for cohorts on its form.</p>
          </div>
          <div className="space-y-2">
            <Label>Start From</Label>
            <Select value={copyFrom} onValueChange={setCopyFrom} disabled={!formName}>
              <SelectTrigger aria-label="Start From"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="defaults">The program defaults</SelectItem>
                {sameForm.map(set => <SelectItem key={set.id} value={set.id}>A copy of "{set.name}"</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="set-description">Description <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Textarea id="set-description" rows={2} maxLength={500} value={description} onChange={e => setDescription(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled={!name.trim() || !formName || create.isPending} onClick={() => create.mutate()}>
            {copyFrom === "defaults" ? <Plus className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
            {create.isPending ? "Creating..." : "Create and Set Totals"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RenameSetDialog({ set, onClose }: { set: RequirementSet; onClose: () => void }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [name, setName] = useState(set.name);
  const [description, setDescription] = useState(set.description ?? "");

  const save = useMutation({
    mutationFn: () => apiRequest("PATCH", `/api/requirement-sets/${set.id}`, { name, description: description || null }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/requirement-sets"] });
      toast({ title: "Set Renamed" });
      onClose();
    },
    onError: (error: Error) => toast({ title: "Not Saved", description: errorMessage(error), variant: "destructive" }),
  });

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename Requirement Set</DialogTitle>
          <DialogDescription>For the {set.formName} form.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="rename-set">Name</Label>
            <Input id="rename-set" value={name} maxLength={100} onChange={e => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rename-description">Description <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Textarea id="rename-description" rows={2} maxLength={500} value={description} onChange={e => setDescription(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled={!name.trim() || save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
