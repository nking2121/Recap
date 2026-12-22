import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { ClipboardCheck, Clock } from "lucide-react";
import { canEnterLabAssessments } from "@shared/shiftPolicies";
import { useAuth } from "@/contexts/AuthContext";
import { useLabPolicy } from "@/hooks/use-lab-policy";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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

  if (!policy || !data) return <p className="p-6 text-muted-foreground">Loading...</p>;
  if (!policy.enabled) return <p className="p-6 text-muted-foreground">Your program isn't using lab assessments.</p>;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <ClipboardCheck className="h-6 w-6 text-navy-800" />
        Lab Assessments
      </h1>

      {canEnterLabAssessments(policy, "student") && (
        <Card>
          <CardHeader>
            <CardTitle>Enter an Assessment</CardTitle>
            <p className="text-sm text-muted-foreground">
              Choose the lab you did it in. It counts toward your progress once an instructor approves it.
            </p>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.labs.length === 0 && <p className="text-muted-foreground">Your cohort hasn't had a lab yet.</p>}
            {data.labs.map(lab => (
              <div key={lab.id} className="flex items-center justify-between gap-4 rounded-md border p-3">
                <div>
                  <p className="font-medium">{lab.title}</p>
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    {format(parseISO(lab.date), "EEEE, MMM d, yyyy")} • {lab.startTime} - {lab.endTime}
                  </p>
                </div>
                <Button asChild size="sm">
                  <Link href={`/lab-assessment-form?session=${lab.id}`}>Enter Assessment</Link>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>My Assessments ({data.assessments.length})</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {data.assessments.length === 0 && <p className="text-muted-foreground">No assessments yet.</p>}
          {data.assessments.map(assessment => (
            <div key={assessment.id} className="flex items-center justify-between gap-4 rounded-md border p-3">
              <div>
                <p className="font-medium">{assessment.name}</p>
                <p className="text-sm text-muted-foreground">
                  {format(new Date(assessment.completedAt), "MMM d, yyyy")}
                  {assessment.instructorName && ` • ${assessment.instructorName}`}
                </p>
                {assessment.notes && <p className="text-sm mt-1">{assessment.notes}</p>}
              </div>
              <div className="flex shrink-0 gap-2">
                {assessment.reviewStatus === "pending" && <Badge variant="secondary">Awaiting review</Badge>}
                {assessment.reviewStatus === "declined" && <Badge variant="outline">Not approved</Badge>}
                <Badge variant={assessment.result === "successful" ? "default" : "destructive"} className={`capitalize ${assessment.result === "successful" ? "bg-green-600 hover:bg-green-600" : ""}`}>
                  {assessment.result}
                </Badge>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
