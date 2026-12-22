import { Link } from "wouter";
import { PAGE, PAGE_HINT, PAGE_TITLE } from "@/components/layout/color-page";
import { format, parseISO } from "date-fns";
import { Calendar, CheckCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLabPolicy } from "@/hooks/use-lab-policy";
import { canEnterLabAssessments } from "@shared/shiftPolicies";
import { isPastLab, useLabSessions, useLabSignup, type LabSession } from "@/hooks/use-lab-sessions";

export default function InstructorMyLabShifts() {
  const { data: labSessions = [], isLoading } = useLabSessions();
  const { isMine, drop } = useLabSignup();
  const policy = useLabPolicy();

  const mySessions = labSessions.filter(isMine);
  const upcoming = mySessions.filter(session => !isPastLab(session));
  const past = mySessions.filter(isPastLab).reverse();

  const sessionCard = (session: LabSession, canDrop: boolean) => (
    <Card key={session.id}>
      <CardContent className="p-4 flex items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-semibold">{session.cohortName ?? session.title}</h3>
          <p className="text-sm text-muted-foreground flex items-center gap-1">
            <Clock className="h-4 w-4" />
            {format(parseISO(session.date), "EEEE, MMM d, yyyy")} • {session.startTime} - {session.endTime}
          </p>
          <p className="text-sm text-muted-foreground">
            Instructors: {session.instructors.map(i => i.name).join(", ")}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
        {policy?.enabled && session.date <= format(new Date(), "yyyy-MM-dd") && (
          <Button asChild>
            <Link href={`/instructor-lab-form?session=${session.id}`}>
              {canEnterLabAssessments(policy, "instructor") ? "Evaluate Students" : "Review Assessments"}
            </Link>
          </Button>
        )}
        {canDrop && (
          <Button
            variant="outline"
            disabled={drop.isPending}
            onClick={() => {
              if (window.confirm("Drop this lab?")) drop.mutate(session.id);
            }}
          >
            Drop
          </Button>
        )}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className={PAGE}>
      <div>
        <h1 className={PAGE_TITLE}>My Lab Shifts</h1>
        <p className={PAGE_HINT}>Labs you signed up for or were assigned to teach</p>
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Calendar className="h-5 w-5 text-navy-800" />
          Upcoming ({upcoming.length})
        </h2>
        {upcoming.map(session => sessionCard(session, true))}
        {!isLoading && upcoming.length === 0 && (
          <p className="text-muted-foreground">
            No upcoming labs.{" "}
            <Link href="/instructor-shift-signup" className="text-navy-800 hover:underline">
              See the lab schedule
            </Link>{" "}
            to sign up.
          </p>
        )}
      </section>

      {past.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-navy-800" />
            Past ({past.length})
          </h2>
          {past.map(session => sessionCard(session, false))}
        </section>
      )}
    </div>
  );
}
