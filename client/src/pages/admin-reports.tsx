import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, FileDown, Filter, Table2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ColorPage } from "@/components/layout/color-page";
import { CountTag, NavySection } from "@/components/layout/navy-theme";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ENTRY_REPORTS, isEntryReport, type EntryReport } from "@shared/entryReports";

const REPORT_TYPES = [...ENTRY_REPORTS, { value: "state-file-review", label: "State File Review" }];

/** Saves a file the server sent, or explains why it didn't */
async function download(url: string, fallbackName: string) {
  const response = await fetch(url, { credentials: "include" });
  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: "Please try again." }));
    throw new Error(body.error);
  }
  const blob = await response.blob();
  const name = response.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1] ?? fallbackName;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

export default function AdminReports() {
  const { toast } = useToast();
  const [scope, setScope] = useState("cohort");
  const [reportType, setReportType] = useState("");
  const [cohortId, setCohortId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [begin, setBegin] = useState("");
  const [end, setEnd] = useState("");
  const [report, setReport] = useState<EntryReport | null>(null);
  const [running, setRunning] = useState(false);

  const { data: cohorts = [] } = useQuery<{ id: string; name: string }[]>({ queryKey: ["/api/cohorts"] });
  const { data: students = [] } = useQuery<{ id: string; name: string }[]>({
    queryKey: [`/api/cohorts/${cohortId}/students`],
    enabled: !!cohortId && scope === "individual",
  });

  const individual = scope === "individual";
  const stateReview = reportType === "state-file-review";
  const ready = !!reportType && !!cohortId && (!individual || !!studentId);

  const params = (extra: Record<string, string> = {}) => new URLSearchParams({
    cohortId,
    ...(individual && studentId ? { studentId } : {}),
    ...(begin ? { begin } : {}),
    ...(end ? { end } : {}),
    ...extra,
  }).toString();

  // Any change to the filters means the table on screen no longer matches them
  const change = (set: (value: string) => void) => (value: string) => { set(value); setReport(null); };

  const run = async () => {
    setRunning(true);
    try {
      if (stateReview) {
        await download(`/api/reports/state-file-review?${params({ scope })}`, "StateFileReview.xlsx");
      } else if (isEntryReport(reportType)) {
        const response = await fetch(`/api/reports/entries?${params({ type: reportType })}`, { credentials: "include" });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error);
        setReport(body);
      }
    } catch (error) {
      toast({ title: "Report Not Created", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    }
    setRunning(false);
  };

  const exportExcel = async () => {
    try {
      await download(`/api/reports/entries?${params({ type: reportType, format: "xlsx" })}`, "report.xlsx");
    } catch (error) {
      toast({ title: "Excel File Not Created", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    }
  };

  return (
    <ColorPage dashboard title="Reports" description="Run reports on your students' documentation">
      <NavySection icon={Filter} title="Report Filters">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-2">
            <Label>Report Type</Label>
            <Select value={reportType} onValueChange={change(setReportType)}>
              <SelectTrigger aria-label="Report Type"><SelectValue placeholder="Choose report type" /></SelectTrigger>
              <SelectContent>
                {REPORT_TYPES.map(type => <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Cohort</Label>
            <Select value={cohortId} onValueChange={value => { change(setCohortId)(value); setStudentId(""); }}>
              <SelectTrigger aria-label="Cohort"><SelectValue placeholder="Choose cohort" /></SelectTrigger>
              <SelectContent>
                {cohorts.map(cohort => <SelectItem key={cohort.id} value={cohort.id}>{cohort.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Students</Label>
            <Select value={scope} onValueChange={value => { change(setScope)(value); setStudentId(""); }}>
              <SelectTrigger aria-label="Students"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="cohort">Whole cohort</SelectItem>
                <SelectItem value="individual">One student</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {individual && (
            <div className="space-y-2">
              <Label>Student</Label>
              <Select value={studentId} onValueChange={change(setStudentId)} disabled={!cohortId}>
                <SelectTrigger aria-label="Student"><SelectValue placeholder={cohortId ? "Choose student" : "Choose a cohort first"} /></SelectTrigger>
                <SelectContent>
                  {students.map(student => <SelectItem key={student.id} value={student.id}>{student.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
          {!stateReview && (
            <>
              <div className="space-y-2">
                <Label htmlFor="begin-date">Begin Date (optional)</Label>
                <Input id="begin-date" type="date" value={begin} onChange={event => change(setBegin)(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="end-date">End Date (optional)</Label>
                <Input id="end-date" type="date" value={end} onChange={event => change(setEnd)(event.target.value)} />
              </div>
            </>
          )}
        </div>
        {stateReview && (
          <p className="mt-4 text-sm text-slate-500">
            Downloads the state's official file review form, filled in. A whole cohort downloads as a zip with one form per student.
          </p>
        )}
        <Button className="mt-6" onClick={run} disabled={!ready || running}>
          {stateReview ? <FileDown className="mr-2 h-4 w-4" /> : <BarChart3 className="mr-2 h-4 w-4" />}
          {running ? "Running Report..." : stateReview ? "Download Form" : "Run Report"}
        </Button>
      </NavySection>

      {report && (
        <NavySection
          icon={Table2}
          title={report.title}
          badge={<div className="flex items-center gap-3">
            <CountTag>{report.rows.length} {report.rows.length === 1 ? "record" : "records"}</CountTag>
            {report.rows.length > 0 && (
              <Button size="sm" variant="outline" onClick={exportExcel}><FileDown className="mr-2 h-4 w-4" />Download Excel</Button>
            )}
          </div>}
        >
          {report.rows.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No records match these filters.</p>
          ) : (
            <div className="max-h-[40rem] overflow-auto rounded-lg border border-slate-200">
              <Table>
                <TableHeader className="sticky top-0 bg-slate-100">
                  <TableRow>
                    {report.columns.map(column => <TableHead key={column} className="whitespace-nowrap text-slate-700">{column}</TableHead>)}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.rows.map((row, index) => (
                    <TableRow key={index}>
                      {row.map((cell, column) => <TableCell key={column} className="align-top text-sm">{cell}</TableCell>)}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </NavySection>
      )}
    </ColorPage>
  );
}
