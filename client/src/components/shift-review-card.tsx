import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { ClipboardList, Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageSection } from "@/components/layout/color-page";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EvaluationRequestDialog } from "@/components/evaluations/evaluation-request-dialog";
import { EvaluationReviewDialog } from "@/components/evaluations/evaluation-review-dialog";
import { shiftHasEnded } from "@/lib/shift-dates";
import { cn } from "@/lib/utils";
import { SortOrderSelect, byDate, type SortOrder } from "@/components/sort-order-select";
import type { ShiftToAudit } from "@shared/shiftPolicies";
import type { UnevaluatedShift } from "@shared/preceptorEvaluation";
import { formatMoment } from "@shared/shiftTimes";

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;
const initials = (name: string) => name.split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase();
const dateParts = (date: string) => { const [y, m, d] = date.split("T")[0].split("-").map(Number); return new Date(y, m - 1, d); };
const monthOf = (date: string) => dateParts(date).toLocaleDateString("en-US", { month: "short" });
const dayOf = (date: string) => dateParts(date).getDate();

/** One finished shift, with everything about it an admin still has to do */
interface ShiftRow {
  key: string;
  studentId: string;
  studentName: string;
  shiftDate: string;
  shiftTitle: string;
  site: string;
  audit?: ShiftToAudit;
  evaluationToReview?: any;
  missingEvaluation?: UnevaluatedShift;
}

const FILTERS = [
  { value: "all", label: "All" },
  { value: "audit", label: "Needs Audit" },
  { value: "review", label: "Evaluation to Review" },
  { value: "missing", label: "Missing Evaluation" },
] as const;
type Filter = typeof FILTERS[number]["value"];

const matches = (row: ShiftRow, filter: Filter) =>
  filter === "all" || (filter === "audit" && !!row.audit) || (filter === "review" && !!row.evaluationToReview) || (filter === "missing" && !!row.missingEvaluation);

/** Finished student shifts that still need an audit, an evaluation reviewed, or an evaluation requested */
export function ShiftReviewCard() {
  const [filter, setFilter] = useState<Filter>("all");
  const [cohortId, setCohortId] = useState("all");
  const [order, setOrder] = useState<SortOrder>("newest");
  const [reviewing, setReviewing] = useState<any>(null);
  const [requesting, setRequesting] = useState<UnevaluatedShift | null>(null);

  const audits = useQuery<ShiftToAudit[]>({
    queryKey: ["/api/admin/shifts-to-audit"],
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });
  const evaluations = useQuery<{ toReview: any[]; unevaluated: UnevaluatedShift[] }>({
    queryKey: ["/api/admin/preceptor-evaluations"],
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });

  const cohorts = useQuery<{ id: string; name: string; status: string }[]>({ queryKey: ["/api/cohorts"] });
  const enrollments = useQuery<{ studentId: string; cohortId: string; status: string }[]>({ queryKey: ["/api/enrollments/current"] });

  // Which cohort each student is in now (an active enrollment wins over an old one)
  const cohortOf = useMemo(() => {
    const map = new Map<string, string>();
    for (const e of enrollments.data ?? []) {
      if (e.status === "active" || !map.has(e.studentId)) map.set(e.studentId, e.cohortId);
    }
    return map;
  }, [enrollments.data]);

  const allRows = useMemo(() => {
    const byShift = new Map<string, ShiftRow>();
    const rowFor = (studentId: string, shiftId: string, base: Omit<ShiftRow, "key" | "studentId">) => {
      const key = `${studentId}|${shiftId}`;
      if (!byShift.has(key)) byShift.set(key, { key, studentId, ...base });
      return byShift.get(key)!;
    };
    for (const a of audits.data ?? []) {
      rowFor(a.studentId, a.shiftId, a).audit = a;
    }
    for (const e of evaluations.data?.toReview ?? []) {
      rowFor(e.studentId, e.shiftId, { studentName: e.studentName, shiftDate: e.shiftDate, shiftTitle: e.shiftTitle ?? e.site, site: e.site })
        .evaluationToReview = e;
    }
    for (const m of evaluations.data?.unevaluated ?? []) {
      if (!shiftHasEnded(m.shiftDate, m.startTime, m.endTime)) continue;
      rowFor(m.studentId, m.shiftId, m).missingEvaluation = m;
    }
    // By shift date, newest or oldest first, as the admin picks
    return Array.from(byShift.values()).sort((a, b) =>
      byDate(order)(a.shiftDate, b.shiftDate)
      || a.studentName.localeCompare(b.studentName));
  }, [audits.data, evaluations.data, order]);

  // Cohorts to pick from: active ones, plus any older cohort that still has shifts here
  const cohortOptions = useMemo(() => {
    const shiftCount = new Map<string, number>();
    for (const row of allRows) {
      const id = cohortOf.get(row.studentId);
      if (id) shiftCount.set(id, (shiftCount.get(id) ?? 0) + 1);
    }
    return (cohorts.data ?? [])
      .filter(c => c.status === "active" || shiftCount.has(c.id))
      .map(c => ({ id: c.id, name: c.name, count: shiftCount.get(c.id) ?? 0 }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [allRows, cohorts.data, cohortOf]);

  const rows = cohortId === "all" ? allRows : allRows.filter(r => cohortOf.get(r.studentId) === cohortId);
  const cohortName = cohortOptions.find(c => c.id === cohortId)?.name;

  const count = (f: Filter) => rows.filter(r => matches(r, f)).length;
  const shown = rows.filter(r => matches(r, filter));
  // One group per student, in the order their most pressing shift comes up
  const students = useMemo(() => {
    const groups = new Map<string, { studentId: string; studentName: string; shifts: ShiftRow[] }>();
    for (const row of shown) {
      if (!groups.has(row.studentId)) groups.set(row.studentId, { studentId: row.studentId, studentName: row.studentName, shifts: [] });
      groups.get(row.studentId)!.shifts.push(row);
    }
    return Array.from(groups.values());
  }, [shown]);
  const loading = audits.isLoading || evaluations.isLoading;
  const failed = audits.isError || evaluations.isError;

  return (
    <PageSection
      icon={ClipboardList} color="orange" title="Completed Shifts"
      hint="Audit documentation and handle preceptor evaluations"
      badge={!loading && <Badge className="shrink-0 bg-orange-600 hover:bg-orange-600">{rows.length} Need Attention</Badge>}
    >
      {failed && <p className="mb-3 text-sm text-destructive">Some completed shifts could not be loaded.</p>}

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Show">
          {FILTERS.map(f => (
            <button key={f.value} type="button" role="tab" aria-selected={filter === f.value} onClick={() => setFilter(f.value)}
              className={cn("rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                filter === f.value ? "border-slate-800 bg-slate-800 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100")}>
              {f.label} <span className={filter === f.value ? "text-slate-300" : "text-slate-400"}>{count(f.value)}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
        <SortOrderSelect value={order} onChange={setOrder} />
        <Select value={cohortId} onValueChange={setCohortId}>
          <SelectTrigger className="w-full bg-white lg:w-64" aria-label="Cohort">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All cohorts ({allRows.length})</SelectItem>
            {cohortOptions.map(c => (
              <SelectItem key={c.id} value={c.id}>{c.name} ({c.count})</SelectItem>
            ))}
          </SelectContent>
        </Select>
        </div>
      </div>

      {!loading && shown.length === 0 && (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {filter === "all"
            ? `Every finished shift${cohortName ? ` in ${cohortName}` : ""} is audited and evaluated.`
            : "Nothing here right now."}
        </p>
      )}

      <div className="max-h-[36rem] space-y-4 overflow-y-auto pr-1">
        {students.map(student => (
          <div key={student.studentId} className="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-100 px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-700 text-sm font-semibold text-white">
                  {initials(student.studentName)}
                </span>
                <Link href={`/admin/student/${student.studentId}`} className="truncate font-semibold text-slate-900 hover:underline">
                  {student.studentName}
                </Link>
              </div>
              <span className="shrink-0 text-xs font-medium text-slate-600">{plural(student.shifts.length, "shift")}</span>
            </div>
            <div className="divide-y divide-slate-100">
              {student.shifts.map(row => (
                <div key={row.key} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 gap-3">
                    <div className="w-12 shrink-0 rounded-md bg-slate-50 py-1 text-center ring-1 ring-slate-200">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{monthOf(row.shiftDate)}</p>
                      <p className="text-lg font-bold leading-tight text-slate-900">{dayOf(row.shiftDate)}</p>
                    </div>
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-medium text-slate-900">
                        {row.shiftTitle}{row.site && row.site !== row.shiftTitle && <span className="font-normal text-muted-foreground"> • {row.site}</span>}
                      </p>
                      {row.audit && (
                        <p className="text-xs text-muted-foreground">{plural(row.audit.pcrCount, "PCR")} • {plural(row.audit.isolatedSkillCount, "isolated skill")}</p>
                      )}
                      <div className="flex flex-wrap gap-1.5">
                        {row.audit && <Badge variant="outline" className="border-orange-300 bg-orange-50 text-orange-800">Needs audit</Badge>}
                        {row.evaluationToReview && <Badge variant="outline" className="border-slate-300 bg-slate-50 text-navy-900">Evaluation by {row.evaluationToReview.preceptorName}</Badge>}
                        {row.missingEvaluation && <Badge variant="outline" className="border-red-300 bg-red-50 text-red-800">No evaluation</Badge>}
                        {row.evaluationToReview?.contactCoordinator && (
                          <Badge variant="outline" className="border-red-400 bg-red-100 text-red-800"><Phone className="mr-1 h-3 w-3" />Preceptor asked to be contacted</Badge>
                        )}
                      </div>
                      {row.audit?.documentationOpen && (
                        <p className="text-xs text-orange-700">
                          Student can still add documentation{row.audit.deadline && ` until ${formatMoment(row.audit.deadline)}`}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
                    {row.evaluationToReview && (
                      <Button size="sm" onClick={() => setReviewing(row.evaluationToReview)}>Review Evaluation</Button>
                    )}
                    {row.missingEvaluation && (
                      <Button size="sm" variant="outline" onClick={() => setRequesting(row.missingEvaluation!)}>Request Evaluation</Button>
                    )}
                    {row.audit && (
                      <Button size="sm" variant="outline" className="border-navy-800 text-navy-800 hover:bg-slate-50" asChild>
                        <Link href={`/admin/student/${row.studentId}?shift=${row.audit.scheduledShiftId}`}>Audit</Link>
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {reviewing && <EvaluationReviewDialog evaluation={reviewing} studentName={reviewing.studentName} onClose={() => setReviewing(null)} />}
      {requesting && <EvaluationRequestDialog shift={requesting} onClose={() => setRequesting(null)} />}
    </PageSection>
  );
}
