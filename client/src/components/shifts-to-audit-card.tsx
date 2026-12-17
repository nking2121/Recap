import { useQuery } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatShiftDate } from "@/lib/shift-dates";
import type { ShiftToAudit } from "@shared/shiftPolicies";
import { formatMoment } from "@shared/shiftTimes";

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;

/** Finished shifts whose documentation no admin has marked as audited */
export function ShiftsToAuditCard() {
  const { data: shifts, isError } = useQuery<ShiftToAudit[]>({
    queryKey: ["/api/admin/shifts-to-audit"],
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center">
            <FileText className="w-5 h-5 mr-2 text-orange-600" />
            Completed Student Shifts
          </span>
          {shifts && <Badge variant="secondary" className="text-orange-600">{shifts.length} Need Audit</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isError && <p className="text-sm text-destructive">Completed shifts could not be loaded.</p>}
        {shifts?.length === 0 && <p className="text-sm text-muted-foreground">Every finished shift has been audited</p>}
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {shifts?.map(shift => (
            <div key={shift.scheduledShiftId} className="flex items-center justify-between gap-3 p-3 border-l-4 border-orange-500 bg-orange-50 rounded">
              <div className="min-w-0">
                <p className="text-sm font-medium">{shift.studentName}</p>
                <p className="text-xs text-muted-foreground">{formatShiftDate(shift.shiftDate)} • {shift.shiftTitle}{shift.site !== shift.shiftTitle && ` • ${shift.site}`}</p>
                <p className="text-xs text-muted-foreground">
                  {plural(shift.pcrCount, "PCR")} • {plural(shift.isolatedSkillCount, "isolated skill")}
                </p>
                {shift.documentationOpen && (
                  <p className="text-xs text-orange-700">
                    Student can still add documentation{shift.deadline && ` until ${formatMoment(shift.deadline)}`}
                  </p>
                )}
              </div>
              <Button size="sm" variant="outline" className="text-orange-600 border-orange-600 hover:bg-orange-50" asChild>
                <Link href={`/admin/student/${shift.studentId}?shift=${shift.scheduledShiftId}`}>Review</Link>
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
