import { useQuery } from "@tanstack/react-query";
import { Activity, BookOpen, CheckCircle2, Clock, Droplet, History, Pill, Stethoscope, Syringe, Target, Trophy, Users, type LucideIcon } from "lucide-react";
import { useLocation } from "wouter";
import { itemName, type SectionId } from "@shared/stateForms";
import { useAuth } from "@/contexts/AuthContext";
import { completedTotal, useStateForm, type RequiredItem } from "@/hooks/use-state-form";
import { ColorPage, PageSection, StatCard } from "@/components/layout/color-page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface StudentCompletion {
  id: string;
  category: string;
  subcategory: string;
  completedAt: string;
  status: string;
}

type Color = "green" | "blue" | "purple" | "orange";

interface Place { total: number; rank: number; tied: boolean }
type RankedTotal = "hours" | "patientContacts" | "ivs" | "medications";
type Rankings = { cohortSize: number } & Record<RankedTotal, Place>;

const MEDICATION_KEYS = ["imInjection", "intranasalMedication", "intraosseousMedication", "ivBolusMedication", "otherMedicationAdmin"];

/** 1 → "1st", 2 → "2nd", 11 → "11th" */
function ordinal(n: number): string {
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return n + suffix;
}

const TABS: { id: string; title: string; icon: LucideIcon; color: Color; sections: SectionId[] }[] = [
  { id: "hours", title: "Hours", icon: Clock, color: "blue", sections: ["hours", "teamLeads"] },
  { id: "assessments", title: "Patient Assessments", icon: Users, color: "purple", sections: ["ages", "pathology"] },
  { id: "skills", title: "Skills Completed", icon: Syringe, color: "green", sections: ["skills"] },
  { id: "lab", title: "Lab Skills", icon: Target, color: "green", sections: ["labSkills", "optional"] },
  { id: "simulations", title: "Simulations", icon: Activity, color: "orange", sections: ["simulations", "additional"] },
];

// The selected tab takes its section's color
const TAB_COLORS: Record<Color, string> = {
  green: "data-[state=active]:bg-green-600", blue: "data-[state=active]:bg-blue-600",
  purple: "data-[state=active]:bg-purple-600", orange: "data-[state=active]:bg-orange-500",
};
const TAB_STYLE = "min-w-[9.5rem] flex-1 gap-2 py-2.5 text-slate-200 hover:bg-slate-700 hover:text-white data-[state=active]:text-white data-[state=active]:shadow-md";

const BAR_COLORS: Record<Color, string> = {
  green: "bg-green-600", blue: "bg-blue-600", purple: "bg-purple-600", orange: "bg-orange-500",
};

/** A progress bar in the section's color, turning green once the requirement is met */
function Bar({ value, color }: { value: number; color: Color }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-slate-200">
      <div className={`h-full rounded-full ${value >= 100 ? "bg-green-600" : BAR_COLORS[color]}`} style={{ width: `${Math.min(100, value)}%` }} />
    </div>
  );
}

export default function StudentProgress() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const studentId = user?.id;

  const { data: studentCohorts = [], isLoading: cohortsLoading } = useQuery<any[]>({
    queryKey: ["/api/cohort-students/student", studentId],
    queryFn: async () => {
      const res = await fetch(`/api/cohort-students/student/${studentId}`);
      if (res.ok) return res.json();
      const res2 = await fetch(`/api/current-enrollments/student/${studentId}`);
      return res2.ok ? res2.json() : [];
    },
    enabled: !!studentId,
  });
  const cohortId: string | undefined = studentCohorts[0]?.cohortId || studentCohorts[0]?.id;
  const cohortName: string | undefined = studentCohorts[0]?.cohortName;

  const { data: form } = useStateForm({ cohortId });
  const { data: progress } = useQuery<Record<string, unknown>>({
    queryKey: [`/api/students/${studentId}/progress?cohortId=${cohortId}`],
    enabled: !!studentId && !!cohortId,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });
  const { data: rankings } = useQuery<Rankings>({
    queryKey: [`/api/students/${studentId}/rankings?cohortId=${cohortId}`],
    enabled: !!studentId && !!cohortId,
    refetchOnMount: "always",
  });
  const { data: completionsData } = useQuery<{ completions: StudentCompletion[] }>({
    queryKey: [`/api/students/${studentId}/completions?cohortId=${cohortId}`],
    enabled: !!studentId && !!cohortId,
    refetchOnMount: "always",
  });

  if (studentId && !cohortsLoading && !cohortId) {
    return <ColorPage dashboard title="My Progress" description="You aren't in a cohort yet" />;
  }
  if (!form || !progress) {
    return <ColorPage dashboard title="My Progress" description="Loading your progress..." />;
  }

  // Only what the program requires: an item with no required number, like Cath Lab hours, is left off
  const isRequired = (item: RequiredItem) => item.requiredTotal > 0;
  const itemsIn = (id: SectionId) => form.sections.find(section => section.id === id)?.items ?? [];
  const totalFor = (key: string) =>
    form.sections.flatMap(section => section.items).find(item => item.progress.length === 1 && item.progress[0] === key);
  const done = (item: RequiredItem) => completedTotal(item, progress) ?? 0;
  // Field and clinical skills only; lab simulations have their own IV line
  const fieldItems = form.sections.filter(section => !["labSkills", "optional", "simulations", "additional"].includes(section.id))
    .flatMap(section => section.items);
  const cards: { title: string; icon: LucideIcon; color: Color; ranked: RankedTotal; item?: RequiredItem }[] = [
    { title: "Hours", icon: Clock, color: "blue", ranked: "hours", item: totalFor("totalHours") },
    { title: "Patient Contacts", icon: Stethoscope, color: "purple", ranked: "patientContacts", item: totalFor("totalPatientContacts") },
    { title: "IVs", icon: Droplet, color: "green", ranked: "ivs", item: fieldItems.find(item => item.progress.length === 1 && item.progress[0] === "ivAccess") },
    { title: "Med Administrations", icon: Pill, color: "orange", ranked: "medications",
      item: fieldItems.find(item => MEDICATION_KEYS.every(key => item.progress.includes(key))) },
  ];

  const tabs = TABS.map(tab => ({
    ...tab,
    sections: form.sections
      .filter(section => tab.sections.includes(section.id))
      .map(section => ({ ...section, items: section.items.filter(isRequired) }))
      .filter(section => section.items.length > 0),
  })).filter(tab => tab.sections.length > 0);

  const isLab = (completion: StudentCompletion) => ["labIsolatedSkills", "labSimulations"].includes(completion.category);
  const completionName = (completion: StudentCompletion) => {
    const items = isLab(completion)
      ? ["labSkills", "optional", "simulations", "additional"].flatMap(id => itemsIn(id as SectionId))
      : [...itemsIn("skills"), ...itemsIn("ages"), ...itemsIn("pathology")];
    const item = items.find(item => isLab(completion)
      ? item.progress.includes(completion.subcategory)
      : item.category === completion.category && item.subcategory.startsWith(completion.subcategory));
    return item ? itemName(item) : completion.subcategory.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2");
  };
  const completions = completionsData?.completions ?? [];

  return (
    <ColorPage
      dashboard
      title="My Progress"
      description={
        <>
          {cohortName && <p className="font-medium">{cohortName}</p>}
          <p className="text-sm">Your program's requirements, on the state's {form.name} file review form</p>
        </>
      }
      action={<Button variant="outline" className="bg-white" onClick={() => setLocation("/student-my-shifts")}>View My Shifts</Button>}
    >
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ title, icon, color, ranked, item }) => {
          const place = rankings?.[ranked];
          const total = place?.total ?? (item ? done(item) : 0);
          const required = item?.requiredTotal ?? 0;
          return (
            <StatCard key={title} icon={icon} label={title} value={+total.toFixed(1)} color={color}>
              {required > 0 && <div className="mt-2 w-36"><Bar value={(total / required) * 100} color={color} /></div>}
              <p className="mt-1 text-xs text-muted-foreground">{required > 0 ? `of ${required} required` : "No total set"}</p>
              {rankings && place && (
                <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                  <Trophy className={`h-4 w-4 ${place.rank === 1 && place.total > 0 ? "text-amber-500" : "text-slate-400"}`} />
                  {place.total === 0 ? "Not ranked yet"
                    : `${place.tied ? "Tied for" : "Ranked"} ${ordinal(place.rank)} of ${rankings.cohortSize}`}
                </p>
              )}
            </StatCard>
          );
        })}
      </div>

      <Tabs defaultValue={tabs[0]?.id ?? "completions"} className="space-y-6">
        <TabsList className="flex h-auto w-full flex-wrap gap-1.5 bg-slate-800 p-1.5 shadow-lg">
          {tabs.map(tab => (
            <TabsTrigger key={tab.id} value={tab.id} className={`${TAB_STYLE} ${TAB_COLORS[tab.color]}`}>
              <tab.icon className="h-4 w-4" />{tab.title}
            </TabsTrigger>
          ))}
          <TabsTrigger value="completions" className={`${TAB_STYLE} ${TAB_COLORS.blue}`}>
            <History className="h-4 w-4" />Recent Completions
          </TabsTrigger>
        </TabsList>

        {tabs.map(tab => (
          <TabsContent key={tab.id} value={tab.id} className="space-y-6">
            {tab.sections.map(section => {
              const met = section.items.filter(item => completedTotal(item, progress) !== null && done(item) >= item.requiredTotal).length;
              // Items the form prints under a heading, kept together
              const groups: { group?: string; items: RequiredItem[] }[] = [];
              for (const item of section.items) {
                const last = groups[groups.length - 1];
                if (last && last.group === item.group) last.items.push(item);
                else groups.push({ group: item.group, items: [item] });
              }
              return (
                <PageSection key={section.id} icon={tab.icon} color={tab.color} title={section.title} className="space-y-5"
                  badge={<Badge variant="outline" className="shrink-0 border-current bg-white/70">{met} of {section.items.length} met</Badge>}>
                  {groups.map(({ group, items }, groupIndex) => (
                    <div key={`${group ?? ""}${groupIndex}`} className="space-y-3">
                      {group && <h4 className="border-b pb-1 text-sm font-semibold uppercase tracking-wide text-slate-500">{group}</h4>}
                      <div className="grid gap-x-10 gap-y-4 md:grid-cols-2">
                        {items.map(item => {
                          const completed = completedTotal(item, progress);
                          const isMet = completed !== null && completed >= item.requiredTotal;
                          return (
                            <div key={`${item.category}:${item.subcategory}`} className="space-y-1.5">
                              <div className="flex items-center justify-between gap-4 text-sm">
                                <span className={`flex items-center gap-1.5 ${isMet ? "font-medium text-green-700" : ""}`}>
                                  {isMet && <CheckCircle2 className="h-4 w-4 shrink-0" />}{item.label}
                                </span>
                                <span className="shrink-0 tabular-nums">
                                  {completed === null
                                    ? <span className="text-xs text-muted-foreground">Not tracked in RECAP</span>
                                    : <><span className="font-semibold">{+completed.toFixed(1)}</span><span className="text-muted-foreground"> / {item.requiredTotal}</span></>}
                                </span>
                              </div>
                              {completed !== null && <Bar value={(completed / item.requiredTotal) * 100} color={tab.color} />}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </PageSection>
              );
            })}
          </TabsContent>
        ))}

        <TabsContent value="completions">
          <PageSection icon={History} color="blue" title="Recent Completions" hint="Your 10 most recent" className="space-y-3">
            {completions.length === 0 && (
              <div className="py-8 text-center text-muted-foreground">
                <BookOpen className="mx-auto mb-4 h-12 w-12 opacity-40" />
                <p>No completions yet</p>
              </div>
            )}
            {completions.slice(0, 10).map(completion => (
              <div key={completion.id} className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="font-medium">{completionName(completion)}</p>
                  <p className="text-xs text-muted-foreground">
                    {isLab(completion) ? "Lab" : "Field/Clinical"} • {new Date(completion.completedAt).toLocaleDateString()}
                  </p>
                </div>
                <Badge variant={completion.status === "completed" ? "default" : "secondary"} className="capitalize">{completion.status}</Badge>
              </div>
            ))}
          </PageSection>
        </TabsContent>
      </Tabs>
    </ColorPage>
  );
}
