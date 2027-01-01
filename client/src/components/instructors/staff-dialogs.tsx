import { useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Edit, UserCheck } from "lucide-react";
import { STAFF_KINDS, type StaffKind, type StaffMember } from "@shared/staff";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const LEVELS = ["EMR", "EMT", "AEMT", "Paramedic"] as const;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface Details {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  certificationLevel: string;
  notes: string;
}

const refreshStaff = (queryClient: ReturnType<typeof useQueryClient>) => Promise.all([
  queryClient.invalidateQueries({ queryKey: ["/api/instructors"] }),
  queryClient.invalidateQueries({ queryKey: ["/api/users"] }),
]);

function Field({ label, htmlFor, hint, error, children }: { label: string; htmlFor?: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? <p className="text-xs font-medium text-red-600">{error}</p> : hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Full-time faculty or adjunct, as two cards to pick from */
function KindPicker({ value, onChange, disabled }: { value: StaffKind | null; onChange: (kind: StaffKind) => void; disabled?: boolean }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Type">
      {STAFF_KINDS.map(kind => (
        <button
          key={kind.value}
          type="button"
          role="radio"
          aria-checked={value === kind.value}
          disabled={disabled}
          onClick={() => onChange(kind.value)}
          className={cn(
            "rounded-lg border-2 p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60",
            value === kind.value ? "border-navy-800 bg-slate-100" : "border-slate-200 bg-white hover:border-slate-400",
          )}
        >
          <p className="font-semibold text-slate-900">{kind.label}</p>
          <p className="mt-0.5 text-xs text-slate-600">{kind.detail}</p>
        </button>
      ))}
    </div>
  );
}

/** Name, contact and certification, shared by adding and editing */
function DetailFields({ details, set, errors }: { details: Details; set: (change: Partial<Details>) => void; errors: Partial<Record<keyof Details, string>> }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First Name" htmlFor="staff-first" error={errors.firstName}>
          <Input id="staff-first" value={details.firstName} onChange={e => set({ firstName: e.target.value })} />
        </Field>
        <Field label="Last Name" htmlFor="staff-last" error={errors.lastName}>
          <Input id="staff-last" value={details.lastName} onChange={e => set({ lastName: e.target.value })} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email" htmlFor="staff-email" hint="They sign in with this" error={errors.email}>
          <Input id="staff-email" type="email" value={details.email} onChange={e => set({ email: e.target.value })} />
        </Field>
        <Field label="Phone (optional)" htmlFor="staff-phone">
          <Input id="staff-phone" type="tel" value={details.phone} onChange={e => set({ phone: e.target.value })} />
        </Field>
      </div>
      <Field label="Certification Level">
        <Select value={details.certificationLevel} onValueChange={value => set({ certificationLevel: value })}>
          <SelectTrigger aria-label="Certification Level"><SelectValue /></SelectTrigger>
          <SelectContent>
            {LEVELS.map(level => <SelectItem key={level} value={level}>{level}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
      <Field label="Notes (optional)" htmlFor="staff-notes">
        <Textarea id="staff-notes" rows={2} className="resize-none" value={details.notes} onChange={e => set({ notes: e.target.value })} />
      </Field>
    </>
  );
}

const detailErrors = (details: Details) => ({
  ...(!details.firstName.trim() && { firstName: "Enter a first name" }),
  ...(!details.lastName.trim() && { lastName: "Enter a last name" }),
  ...(!EMAIL.test(details.email.trim()) && { email: "Enter a valid email" }),
});

export function AddStaffDialog({ onClose }: { onClose: () => void }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<StaffKind | null>(null);
  const [details, setDetails] = useState<Details>({ firstName: "", lastName: "", email: "", phone: "", certificationLevel: "Paramedic", notes: "" });
  const [password, setPassword] = useState("");
  const [tried, setTried] = useState(false);

  const errors: Record<string, string> = {
    ...detailErrors(details),
    ...(!kind && { kind: "Choose faculty or adjunct" }),
    ...(password.length < 8 && { password: "At least 8 characters" }),
  };
  const shown = tried ? errors : {};

  const create = useMutation({
    mutationFn: () => apiRequest("POST", "/api/instructors", { ...details, kind, password }),
    onSuccess: async () => {
      await refreshStaff(queryClient);
      toast({
        title: kind === "faculty" ? "Faculty Added" : "Adjunct Added",
        description: `${details.firstName.trim()} signs in with ${details.email.trim().toLowerCase()} and the starting password you chose.`,
      });
      onClose();
    },
    onError: (error: Error) => toast({ title: "Not Added", description: errorMessage(error), variant: "destructive" }),
  });

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><UserCheck className="h-5 w-5" />Add Instructor</DialogTitle>
          <DialogDescription>Full-time faculty get admin access. Adjuncts only see the labs they sign up for.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={event => {
            event.preventDefault();
            setTried(true);
            if (Object.keys(errors).length === 0) create.mutate();
          }}
        >
          <Field label="Type" error={shown.kind}>
            <KindPicker value={kind} onChange={setKind} />
          </Field>
          <DetailFields details={details} set={change => setDetails({ ...details, ...change })} errors={shown} />
          <Field
            label="Starting Password"
            htmlFor="staff-password"
            hint="At least 8 characters. Give it to them, since it can't be looked up later."
            error={shown.password}
          >
            <Input id="staff-password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={create.isPending}>{create.isPending ? "Adding..." : "Add Instructor"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function EditStaffDialog({ member, onClose }: { member: StaffMember; onClose: () => void }) {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isMe = !!member.userId && member.userId === user?.id;
  const [kind, setKind] = useState<StaffKind>(member.kind);
  const [canSignIn, setCanSignIn] = useState(member.canSignIn);
  const [password, setPassword] = useState("");
  const [details, setDetails] = useState<Details>({
    firstName: member.firstName,
    lastName: member.lastName,
    email: member.email,
    phone: member.phone ?? "",
    certificationLevel: member.certificationLevel,
    notes: member.notes ?? "",
  });
  const [tried, setTried] = useState(false);
  const needsLogin = !member.userId && canSignIn;

  const errors: Record<string, string> = {
    ...detailErrors(details),
    ...(needsLogin && password.length < 8 && { password: "At least 8 characters" }),
  };
  const shown = tried ? errors : {};

  const save = useMutation({
    mutationFn: async () => {
      await apiRequest("PUT", `/api/instructors/${member.id}`, { ...details, notes: details.notes || null });
      const email = details.email.trim().toLowerCase();
      const login = {
        ...(kind !== member.kind && { kind }),
        ...(canSignIn !== member.canSignIn && { hasLoginAccess: canSignIn ? "true" : "false" }),
        // They sign in with their email, so a new email is their new sign-in
        ...((needsLogin || (member.userId && email !== member.email.trim().toLowerCase())) && { username: email }),
        ...(needsLogin && { password, kind }),
      };
      if (Object.keys(login).length) await apiRequest("PUT", `/api/instructors/${member.id}/login`, login);
    },
    onSuccess: async () => {
      await refreshStaff(queryClient);
      toast({ title: "Saved", description: `${details.firstName.trim()} ${details.lastName.trim()} was updated.` });
      onClose();
    },
    onError: (error: Error) => toast({ title: "Not Saved", description: errorMessage(error), variant: "destructive" }),
  });

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Edit className="h-5 w-5" />Edit Instructor</DialogTitle>
          <DialogDescription>
            {member.userId ? `Signs in with ${member.username}.` : "Doesn't have a login yet."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={event => {
            event.preventDefault();
            setTried(true);
            if (Object.keys(errors).length === 0) save.mutate();
          }}
        >
          <Field label="Type" hint={isMe ? "You can't change your own access." : undefined}>
            <KindPicker value={kind} onChange={setKind} disabled={isMe} />
          </Field>
          <DetailFields details={details} set={change => setDetails({ ...details, ...change })} errors={shown} />
          <label className={cn("flex items-start gap-3 rounded-lg border border-slate-200 p-3", isMe && "opacity-60")}>
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4"
              checked={canSignIn}
              disabled={isMe}
              onChange={e => setCanSignIn(e.target.checked)}
            />
            <span>
              <span className="block text-sm font-medium text-slate-900">Can sign in</span>
              <span className="block text-xs text-muted-foreground">Uncheck when they leave the program. Their past evaluations stay.</span>
            </span>
          </label>
          {needsLogin && (
            <Field label="Starting Password" htmlFor="staff-password" hint="At least 8 characters. Give it to them." error={shown.password}>
              <Input id="staff-password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} />
            </Field>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving..." : "Save Changes"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
