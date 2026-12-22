import { useState, type ReactNode } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { ClipboardCheck, Clock, FlaskConical } from "lucide-react";
import { canEnterLabAssessments } from "@shared/shiftPolicies";
import { useAuth } from "@/contexts/AuthContext";
import { useLabPolicy } from "@/hooks/use-lab-policy";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ColorPage } from "@/components/layout/color-page";
import { CountTag, NavySection } from "@/components/layout/navy-theme";

interface StudentLabAssessments {
  labs: { id: string; title: string; date: string; startTime: string; endTime: string }[];
  assessments: {
    id: string;
    name: string;
    result: string;
    reviewStatus: "approved" | "pending" | "declined";
    notes: string | null;
    completedAt: string;
    instructorName: string | null;
  }[];
}

export default function StudentLabAssessments() {
  const { user } = useAuth();
  const policy = useLabPolicy();
  const { data } = useQuery<StudentLabAssessments>({
    queryKey: ["/api/students", user?.id, "lab-assessments"],
    enabled: !!user?.id,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });

  const [showAllLabs, setShowAllLabs] = useState(false);
  const [showAllAssessments, setShowAllAssessments] = useState(false);

  const page = (body: ReactNode) => (
    <ColorPage dashboard title="Lab Assessments" description="Enter the skills and simulations you did in lab, and see how they went">
      {body}
    </ColorPage>
  );
  if (!policy || !data) return page(<p className="text-slate-600">Loading...</p>);
  if (!policy.enabled) return page(<p className="text-slate-600">Your program isn't using lab assessments.</p>);

  const labs = showAllLabs ? data.labs : data.labs.slice(0, SHOWN);
  const newestFirst = [...data.assessments].sort((a, b) => String(b.completedAt).localeCompare(String(a.completedAt)));
  const assessments = showAllAssessments ? newestFirst : newestFirst.slice(0, SHOWN);
  const more = (total: number, showingAll: boolean, toggle: () => void) => total > SHOWN && (
    <Button variant="ghost" size="sm" className="w-full text-navy-800" onClick={toggle}>
      {showingAll ? "Show fewer" : `Show all ${total}`}
    </Button>
  );

  return page(
    <div className="grid items-start gap-6 lg:grid-cols-2">
      {canEnterLabAssessments(policy, "student") && (
        <NavySection icon={FlaskConical} title="Enter an Assessment" hint="Choose the lab you did it in. It counts toward your progress once an instructor approves it." className="space-y-3">
          {data.labs.length === 0 && <p className="pt-2 text-sm text-slate-500">Your cohort hasn't had a lab yet.</p>}
          <div className="space-y-2 pt-1">
            {labs.map(lab => (
              <div key={lab.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <DateBlock date={parseISO(lab.date)} />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">{lab.title}</p>
                    <p className="flex items-center gap-1 text-sm text-slate-500">
                      <Clock className="h-3.5 w-3.5" />{format(parseISO(lab.date), "EEEE")} • {lab.startTime} - {lab.endTime}
                    </p>
                  </div>
                </div>
                <Button asChild size="sm" className="shrink-0">
                  <Link href={`/lab-assessment-form?session=${lab.id}`}>Enter Assessment</Link>
                </Button>
              </div>
            ))}
          </div>
          {more(data.labs.length, showAllLabs, () => setShowAllLabs(!showAllLabs))}
        </NavySection>
      )}

      <NavySection icon={ClipboardCheck} title="My Assessments" badge={<CountTag>{data.assessments.length}</CountTag>} className="space-y-3">
        {data.assessments.length === 0 && <p className="text-sm text-slate-500">No assessments yet.</p>}
        <div className="space-y-2">
          {assessments.map(assessment => (
            <div key={assessment.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
              <div className="flex min-w-0 items-center gap-3">
                <DateBlock date={new Date(assessment.completedAt)} />
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">{assessment.name}</p>
                  {assessment.instructorName && <p className="text-sm text-slate-500">{assessment.instructorName}</p>}
                  {assessment.notes && <p className="mt-1 text-sm text-slate-700">{assessment.notes}</p>}
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <Badge variant={assessment.result === "successful" ? "default" : "destructive"} className={`capitalize ${assessment.result === "successful" ? "bg-green-600 hover:bg-green-600" : ""}`}>
                  {assessment.result}
                </Badge>
                {assessment.reviewStatus === "pending" && <Badge variant="secondary">Awaiting review</Badge>}
                {assessment.reviewStatus === "declined" && <Badge variant="outline">Not approved</Badge>}
              </div>
            </div>
          ))}
        </div>
        {more(data.assessments.length, showAllAssessments, () => setShowAllAssessments(!showAllAssessments))}
      </NavySection>
    </div>
  );
}

/** Newest items first; older ones wait behind "Show all" */
const SHOWN = 6;

function DateBlock({ date }: { date: Date }) {
  return (
    <div className="w-12 shrink-0 rounded-md bg-slate-50 py-1 text-center ring-1 ring-slate-200">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{format(date, "MMM")}</p>
      <p className="text-lg font-bold leading-tight text-slate-900">{format(date, "d")}</p>
    </div>
  );
}
