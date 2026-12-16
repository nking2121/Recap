import { useQuery } from "@tanstack/react-query";
import { Activity, BookOpen, Clock, Target, Users } from "lucide-react";
import { useLocation } from "wouter";
import { itemName, type SectionId } from "@shared/stateForms";
import { useAuth } from "@/contexts/AuthContext";
import { completedTotal, useStateForm, type RequiredItem } from "@/hooks/use-state-form";
import { FormSectionCard } from "@/components/progress/form-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface StudentCompletion {
  id: string;
  category: string;
  subcategory: string;
  completedAt: string;
  status: string;
}

const TABS: { id: string; title: string; sections: SectionId[] }[] = [
  { id: "hours", title: "Hours", sections: ["hours", "teamLeads"] },
  { id: "assessments", title: "Patient Assessments", sections: ["ages", "pathology"] },
  { id: "skills", title: "Skills Completed", sections: ["skills"] },
  { id: "lab", title: "Lab Skills", sections: ["labSkills", "optional"] },
  { id: "simulations", title: "Simulations", sections: ["simulations", "additional"] },
];

export default function StudentProgress() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const studentId = user?.id;

  const { data: studentCohorts = [] } = useQuery<any[]>({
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

  const { data: form } = useStateForm({ cohortId });
  const { data: progress } = useQuery<Record<string, unknown>>({
    queryKey: [`/api/students/${studentId}/progress?cohortId=${cohortId}`],
    enabled: !!studentId && !!cohortId,
    refetchOnMount: "always",
  });
  const { data: completionsData } = useQuery<{ completions: StudentCompletion[] }>({
    queryKey: [`/api/students/${studentId}/completions?cohortId=${cohortId}`],
    enabled: !!studentId && !!cohortId,
    refetchOnMount: "always",
  });

  if (!form || !progress) {
    return <div className="container mx-auto p-6 text-muted-foreground">Loading progress data...</div>;
  }

  const itemsIn = (id: SectionId) => form.sections.find(section => section.id === id)?.items ?? [];
  const totalFor = (key: string) =>
    form.sections.flatMap(section => section.items).find(item => item.progress.length === 1 && item.progress[0] === key);
  const sumOf = (items: RequiredItem[]) => {
    const done = items.map(item => completedTotal(item, progress) ?? 0);
    return {
      completed: done.reduce((sum, count) => sum + count, 0),
      required: items.reduce((sum, item) => sum + item.requiredTotal, 0),
      // Extra repetitions of one skill do not make up for another
      towardRequired: items.reduce((sum, item, i) => sum + Math.min(done[i], item.requiredTotal), 0),
    };
  };
  // Optional skills the program chose to require
  const requiredOptional = itemsIn("optional").filter(item => !item.copied && item.requiredTotal > 0);
  const cards = [
    { title: "Total Hours", Icon: Clock, ...sumOf([totalFor("totalHours")].filter(item => !!item)) },
    { title: "Patient Assessments", Icon: Users, ...sumOf([totalFor("totalPatientContacts")].filter(item => !!item)) },
    { title: "Lab Skills", Icon: Target, ...sumOf([...itemsIn("labSkills"), ...requiredOptional]) },
    { title: "Simulations", Icon: Activity, ...sumOf(itemsIn("simulations")) },
  ];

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
    <div className="container mx-auto p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">My Progress</h1>
          <p className="text-muted-foreground mt-2">Requirements from the state's {form.name} file review form</p>
        </div>
        <Button variant="outline" onClick={() => setLocation("/student-my-shifts")}>View My Shifts</Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ title, Icon, completed, required, towardRequired }) => (
          <Card key={title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{title}</CardTitle>
              <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{+completed.toFixed(1)}</div>
              <Progress value={required > 0 ? (towardRequired / required) * 100 : 0} className="mt-2" />
              <p className="text-xs text-muted-foreground mt-1">{required > 0 ? `${required} required` : "No total set"}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="hours" className="space-y-6">
        <TabsList className="grid h-auto w-full grid-cols-3 lg:grid-cols-6">
          {TABS.map(tab => <TabsTrigger key={tab.id} value={tab.id}>{tab.title}</TabsTrigger>)}
          <TabsTrigger value="completions">Recent Completions</TabsTrigger>
        </TabsList>

        {TABS.map(tab => (
          <TabsContent key={tab.id} value={tab.id} className="space-y-6">
            {form.sections.filter(section => tab.sections.includes(section.id)).map(section => (
              <FormSectionCard key={section.id} section={section} progress={progress} />
            ))}
          </TabsContent>
        ))}

        <TabsContent value="completions">
          <Card>
            <CardHeader><CardTitle>Recent Completions</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {completions.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-40" />
                  <p>No completions found</p>
                </div>
              )}
              {completions.slice(0, 10).map(completion => (
                <div key={completion.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">{completionName(completion)}</p>
                    <p className="text-xs text-muted-foreground">
                      {isLab(completion) ? "Lab" : "Field/Clinical"} • {new Date(completion.completedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant={completion.status === "completed" ? "default" : "secondary"}>{completion.status}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
