import { useState, type ReactNode } from "react";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { RecapLogo } from "@/components/recap-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import { SECTION_COLORS } from "@/components/shifts/section-bar";
import {
  ArrowLeft, Building2, CalendarDays, Check, CheckCircle2, ClipboardCheck, FileText,
  Clock, FlaskConical, LayoutGrid, Lock, Mail, MapPin, Phone, Send, ShieldCheck, UserRound,
} from "lucide-react";
import {
  CERTIFICATION_LEVELS, PROGRAM_FEATURES, PROGRAM_TYPES, programRegistrationSchema,
  type ProgramRegistration, type ProgramRegistrationInput,
} from "@shared/programRegistration";

const SELLING_POINTS = [
  { icon: ClipboardCheck, title: "Built specifically for Georgia EMS programs, by Georgia instructors", text: "Aligned with Georgia OEMS and CoAEMSP standards, so every PCR, skill and lab counts toward what your EMR, EMT, AEMT and Paramedic students need." },
  { icon: FileText, title: "Clinical & field documentation", text: "PCRs, preceptor evaluations by QR code, isolated skills and narrative feedback." },
  { icon: FlaskConical, title: "Labs & simulations", text: "Instructor skill sign-offs, group skills and simulation tracking." },
  { icon: CalendarDays, title: "Shift scheduling", text: "Site calendars, student sign-ups and documentation deadlines." },
];

const FEATURE_ICONS: Record<string, typeof FileText> = { clinical: FileText, labs: FlaskConical, scheduling: CalendarDays };

/** A numbered part of the form */
function Step({ n, icon: Icon, title, hint, color, children }: {
  n: number; icon: typeof FileText; title: string; hint?: string; color: keyof typeof SECTION_COLORS; children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl bg-slate-100 shadow-lg">
      <div className={cn("flex items-center gap-3 border-l-8 px-5 py-3", SECTION_COLORS[color])}>
        <Icon className="h-6 w-6 shrink-0" />
        <div className="flex-1">
          <h2 className="text-lg font-semibold leading-tight">{title}</h2>
          {hint && <p className="text-sm opacity-80">{hint}</p>}
        </div>
        <span className="text-xs font-semibold uppercase tracking-wider opacity-70">Step {n} of 4</span>
      </div>
      <div className="space-y-5 p-5 sm:p-6">{children}</div>
    </section>
  );
}

/** A choice that looks like what it is: a box to tick */
function TickBox({ on }: { on: boolean }) {
  return (
    <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 transition-colors",
      on ? "border-white bg-white text-blue-600" : "border-slate-400 bg-white")}>
      {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
    </span>
  );
}

export default function ProgramRegistration() {
  const { toast } = useToast();
  const [sentTo, setSentTo] = useState<{ program: string; email: string } | null>(null);

  const form = useForm<ProgramRegistrationInput, unknown, ProgramRegistration>({
    resolver: zodResolver(programRegistrationSchema),
    defaultValues: {
      institutionName: "",
      programType: "",
      certificationLevels: [],
      studentsPerYear: "",
      contactName: "",
      contactTitle: "",
      contactEmail: "",
      contactPhone: "",
      streetAddress: "",
      city: "",
      state: "GA",
      zipCode: "",
      features: ["clinical"],
      notes: "",
      website: "",
    },
  });

  const submit = useMutation({
    mutationFn: async (data: ProgramRegistration) => (await apiRequest("POST", "/api/program-registration", data)).json(),
    onSuccess: (_result, data) => {
      setSentTo({ program: data.institutionName, email: data.contactEmail });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    onError: (error: Error) => toast({ title: "Registration not sent", description: errorMessage(error), variant: "destructive" }),
  });

  const toggle = (list: string[] | undefined, value: string) =>
    list?.includes(value) ? list.filter(v => v !== value) : [...(list ?? []), value];

  return (
    <div className="min-h-screen bg-slate-800">
      {/* Top bar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Link href="/" aria-label="RECAP sign in"><RecapLogo className="w-40" /></Link>
        <Link href="/">
          <Button variant="ghost" className="text-slate-200 hover:bg-slate-700 hover:text-white">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Sign In
          </Button>
        </Link>
      </header>

      <main className="mx-auto grid max-w-6xl gap-10 px-6 pb-16 lg:grid-cols-5">
        {/* The pitch */}
        <aside className="space-y-8 lg:col-span-2 lg:sticky lg:top-8 lg:self-start">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-red-400">For Georgia EMS programs</p>
            <h1 className="mt-2 text-3xl font-bold leading-tight text-white sm:text-4xl">Bring RECAP to your program</h1>
            <p className="mt-3 text-lg text-slate-300">
              One place for your students' clinical, field and lab records, measured against the Georgia state forms.
            </p>
          </div>
          <ul className="space-y-5">
            {SELLING_POINTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-700 text-blue-300">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold text-white">{title}</p>
                  <p className="text-sm text-slate-400">{text}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="rounded-xl border border-slate-600 bg-slate-700/50 p-5">
            <p className="flex items-center gap-2 font-semibold text-white"><ShieldCheck className="h-4 w-4 text-green-400" /> What happens next</p>
            <ol className="mt-3 space-y-2 text-sm text-slate-300">
              <li><span className="font-semibold text-white">1.</span> Send this request.</li>
              <li><span className="font-semibold text-white">2.</span> We contact you to walk through RECAP and answer questions.</li>
              <li><span className="font-semibold text-white">3.</span> We set up your program and your admin login.</li>
              <li><span className="font-semibold text-white">4.</span> Your admin adds your cohorts, clinical sites, instructors and students, with our support team answering questions within 24 hours.</li>
            </ol>
          </div>
        </aside>

        {/* The form, or the confirmation once it is sent */}
        <div className="lg:col-span-3">
          {sentTo ? (
            <div className="rounded-2xl bg-white p-8 text-center shadow-xl sm:p-12">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                <CheckCircle2 className="h-9 w-9 text-green-600" />
              </div>
              <h2 className="mt-5 text-2xl font-bold text-slate-900">Request received</h2>
              <p className="mt-2 text-slate-600">
                Thank you. We have your request for <span className="font-semibold text-slate-900">{sentTo.program}</span> and
                will contact you at <span className="font-semibold text-slate-900">{sentTo.email}</span>.
              </p>
              <Link href="/">
                <Button className="mt-8 bg-blue-600 hover:bg-blue-700">Back to Sign In</Button>
              </Link>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(data => submit.mutate(data))} noValidate
                className={cn("space-y-6",
                  // Roomier white fields on the gray cards
                  "[&_input]:h-11 [&_input]:border-slate-300 [&_input]:bg-white [&_textarea]:border-slate-300 [&_textarea]:bg-white [&_button[role=combobox]]:h-11 [&_button[role=combobox]]:border-slate-300 [&_button[role=combobox]]:bg-white")}>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-bold text-white">Program Registration</h2>
                    <p className="mt-1 text-slate-300">Tell us about your program and we'll be in touch.</p>
                  </div>
                  <span className="flex items-center gap-1.5 rounded-full bg-slate-700 px-3 py-1 text-xs font-medium text-slate-200">
                    <Clock className="h-3.5 w-3.5" /> About 2 minutes
                  </span>
                </div>

                <div className="space-y-6">
                <Step n={1} icon={Building2} title="Your Program" color="blue">
                  <FormField control={form.control} name="institutionName" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Program or school name</FormLabel>
                      <div className="relative">
                          <Building2 className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <FormControl><Input {...field} placeholder="e.g., North Georgia Technical College" autoComplete="organization" className="pl-10" /></FormControl>
                        </div>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField control={form.control} name="programType" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Program type</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Choose one" /></SelectTrigger></FormControl>
                          <SelectContent>
                            {PROGRAM_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="studentsPerYear" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Students per year <span className="font-normal text-slate-400">(about)</span></FormLabel>
                        <FormControl><Input {...field} inputMode="numeric" placeholder="e.g., 40" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="certificationLevels" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Levels you teach <span className="font-normal text-slate-500">— select all that apply</span></FormLabel>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" role="group" aria-label="Levels you teach">
                        {CERTIFICATION_LEVELS.map(level => {
                          const on = field.value?.includes(level.value);
                          return (
                            <button key={level.value} type="button" aria-pressed={on}
                              onClick={() => field.onChange(toggle(field.value, level.value))}
                              className={cn("flex cursor-pointer items-start gap-3 rounded-lg border-2 px-3 py-3 text-left shadow-sm transition-all",
                                on ? "border-blue-600 bg-blue-600 text-white shadow-md"
                                   : "border-slate-300 bg-white text-slate-900 hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md")}>
                              <span className="mt-0.5"><TickBox on={!!on} /></span>
                              <span>
                                <span className="block font-semibold">{level.label}</span>
                                <span className={cn("block text-xs", on ? "text-blue-100" : "text-slate-500")}>{level.detail}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )} />
                </Step>

                <Step n={2} icon={LayoutGrid} title="What You Need" hint="Select all that apply. Use all of RECAP, or only the parts you need." color="purple">
                  <FormField control={form.control} name="features" render={({ field }) => (
                    <FormItem>
                      <div className="space-y-3">
                        {PROGRAM_FEATURES.map(feature => {
                          const Icon = FEATURE_ICONS[feature.value] ?? FileText;
                          const on = feature.included || field.value?.includes(feature.value);
                          return (
                            <button key={feature.value} type="button" aria-pressed={on} disabled={feature.included}
                              onClick={() => field.onChange(toggle(field.value, feature.value))}
                              className={cn("flex w-full items-center gap-4 rounded-lg border-2 p-4 text-left shadow-sm transition-all",
                                on ? "border-blue-600 bg-blue-600 text-white shadow-md"
                                   : "border-slate-300 bg-white text-slate-900 hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md",
                                feature.included ? "cursor-default" : "cursor-pointer")}>
                              <TickBox on={!!on} />
                              <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                                on ? "bg-white/15 text-white" : "bg-slate-100 text-slate-500")}>
                                <Icon className="h-5 w-5" />
                              </span>
                              <span className="flex-1">
                                <span className="flex flex-wrap items-center gap-2 font-semibold">
                                  {feature.label}
                                  {feature.included && <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs font-medium">Always included</span>}
                                </span>
                                <span className={cn("block text-sm", on ? "text-blue-100" : "text-slate-500")}>{feature.detail}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </FormItem>
                  )} />
                </Step>

                <Step n={3} icon={UserRound} title="Your Contact Information" color="green">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField control={form.control} name="contactName" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Your name</FormLabel>
                        <div className="relative">
                          <UserRound className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <FormControl><Input {...field} autoComplete="name" className="pl-10" /></FormControl>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="contactTitle" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title</FormLabel>
                        <FormControl><Input {...field} placeholder="e.g., Program Director" autoComplete="organization-title" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="contactEmail" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <FormControl><Input {...field} type="email" autoComplete="email" className="pl-10" /></FormControl>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="contactPhone" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone</FormLabel>
                        <div className="relative">
                          <Phone className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <FormControl><Input {...field} type="tel" placeholder="(770) 555-0123" autoComplete="tel" className="pl-10" /></FormControl>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </Step>

                <Step n={4} icon={MapPin} title="Program Location" color="orange">
                  <FormField control={form.control} name="streetAddress" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Street address</FormLabel>
                      <FormControl><Input {...field} autoComplete="street-address" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid gap-4 sm:grid-cols-6">
                    <FormField control={form.control} name="city" render={({ field }) => (
                      <FormItem className="sm:col-span-3">
                        <FormLabel>City</FormLabel>
                        <FormControl><Input {...field} autoComplete="address-level2" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="state" render={({ field }) => (
                      <FormItem className="sm:col-span-1">
                        <FormLabel>State</FormLabel>
                        <FormControl><Input {...field} maxLength={2} className="uppercase" autoComplete="address-level1" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="zipCode" render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>ZIP code</FormLabel>
                        <FormControl><Input {...field} inputMode="numeric" autoComplete="postal-code" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="notes" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Anything else we should know? <span className="font-normal text-slate-400">(optional)</span></FormLabel>
                      <FormControl><Textarea {...field} rows={3} placeholder="Start dates, the system you use today, questions..." /></FormControl>
                      <FormDescription>For example, when your next cohort starts.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )} />
                  {/* Hidden from people; bots that fill it in are ignored */}
                  <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" {...form.register("website")} />
                </Step>

                </div>

                <div className="flex flex-col-reverse gap-4 rounded-xl bg-slate-700/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="flex items-center justify-center gap-2 text-sm text-slate-300 sm:justify-start">
                    <Lock className="h-3.5 w-3.5" /> We only use this to contact you about RECAP.
                  </p>
                  <div className="flex flex-col-reverse items-center gap-3 sm:flex-row">
                  <Link href="/" className="text-sm text-slate-300 hover:text-white">Cancel</Link>
                  <Button type="submit" size="lg" disabled={submit.isPending} className="h-11 w-full bg-blue-600 px-8 font-semibold hover:bg-blue-700 sm:w-auto">
                    <Send className="mr-2 h-4 w-4" />
                    {submit.isPending ? "Sending..." : "Send Registration"}
                  </Button>
                  </div>
                </div>
              </form>
            </Form>
          )}
        </div>
      </main>
    </div>
  );
}
