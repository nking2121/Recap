import { useState } from "react";
import { Link } from "wouter";
import { parseISO, format } from "date-fns";
import { CalendarClock, Clock, FlaskConical, History } from "lucide-react";
import { programToday } from "@shared/shiftTimes";
import { canEnterLabAssessments } from "@shared/shiftPolicies";
import { useLabPolicy } from "@/hooks/use-lab-policy";
import { useLabSessions, type LabSession } from "@/hooks/use-lab-sessions";
import { Button } from "@/components/ui/button";
import { ColorPage } from "@/components/layout/color-page";
import { CountTag, NavySection } from "@/components/layout/navy-theme";
import { DateBlock } from "@/components/date-block";

const SHOWN = 8;

/** For full-time faculty, who sign in as admins: open any lab and evaluate its students, without signing up for it */
export default function AdminLabEvaluations() {
  const { data: sessions = [], isLoading } = useLabSessions();
  const policy = useLabPolicy();
  const [showAllPast, setShowAllPast] = useState(false);
  const today = programToday();

  const byTime = (a: LabSession, b: LabSession) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`);
  const todays = sessions.filter(session => session.date === today).sort(byTime);
  const past = sessions.filter(session => session.date < today).sort((a, b) => byTime(b, a));
  const upcoming = sessions.filter(session => session.date > today).sort(byTime).slice(0, SHOWN);
  const evaluateLabel = policy && !canEnterLabAssessments(policy, "instructor") ? "Review Assessments" : "Evaluate Students";

  const row = (session: LabSession, open: boolean) => (
    <div key={session.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
      <div className="flex min-w-0 items-center gap-3">
        <DateBlock date={parseISO(session.date)} />
        <div className="min-w-0">
          <p className="truncate font-medium text-slate-900">{session.title}</p>
          <p className="flex items-center gap-1 text-sm text-slate-500">
            <Clock className="h-3.5 w-3.5" />{format(parseISO(session.date), "EEEE")} • {session.startTime} - {session.endTime}
            {session.cohortName && <> • {session.cohortName}</>}
          </p>
          <p className="text-xs text-slate-500">
            {session.instructors.length ? `Signed up: ${session.instructors.map(i => i.name).join(", ")}` : "No instructors signed up"}
          </p>
        </div>
      </div>
      {open ? (
        <Button asChild size="sm" className="shrink-0">
          <Link href={`/instructor-lab-form?session=${session.id}`}>{evaluateLabel}</Link>
        </Button>
      ) : (
        <Button size="sm" variant="outline" disabled className="shrink-0">Opens that day</Button>
      )}
    </div>
  );

  return (
    <ColorPage dashboard title="Lab Evaluations" description="Open any lab to evaluate its students. Faculty don't need to sign up first.">
      {!isLoading && policy && !policy.enabled && (
        <p className="text-slate-700">Your program isn't using lab assessments. Turn them on in Shift Settings.</p>
      )}

      <NavySection icon={FlaskConical} title="Today" badge={<CountTag>{todays.length}</CountTag>} className="space-y-2">
        {isLoading ? <p className="text-sm text-slate-500">Loading labs...</p>
          : todays.length === 0 ? <p className="text-sm text-slate-500">No labs today.</p>
          : todays.map(session => row(session, true))}
      </NavySection>

      <NavySection icon={History} title="Past Labs" badge={<CountTag>{past.length}</CountTag>} className="space-y-2">
        {past.length === 0 ? <p className="text-sm text-slate-500">No past labs yet.</p>
          : (showAllPast ? past : past.slice(0, SHOWN)).map(session => row(session, true))}
        {past.length > SHOWN && (
          <Button variant="outline" size="sm" onClick={() => setShowAllPast(!showAllPast)}>
            {showAllPast ? "Show fewer" : `Show all ${past.length}`}
          </Button>
        )}
      </NavySection>

      <NavySection icon={CalendarClock} title="Coming Up" badge={<CountTag>{upcoming.length}</CountTag>} className="space-y-2">
        {upcoming.length === 0 ? <p className="text-sm text-slate-500">No labs scheduled yet.</p>
          : upcoming.map(session => row(session, false))}
      </NavySection>
    </ColorPage>
  );
}
