import { useRef, useState, type DragEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Eye, FileText, FolderOpen, Info, Trash2, Upload } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useStateForm } from "@/hooks/use-state-form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { ColorPage } from "@/components/layout/color-page";
import { CountTag, MetCheck, NavySection, RequirementBar } from "@/components/layout/navy-theme";
import { GemsisStatusBadge, type GemsisReport } from "@/components/gemsis/gemsis-status-badge";
import { Button } from "@/components/ui/button";

const LIST_KEY = ["/api/gemsis-reports"];

/** Sends one PDF; the server answers with a reason when it turns one away */
async function uploadPdf(file: File) {
  const response = await fetch(`/api/gemsis-reports?fileName=${encodeURIComponent(file.name)}`, {
    method: "POST",
    headers: { "Content-Type": "application/pdf" },
    body: file,
    credentials: "include",
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message ?? (response.status === 413 ? "That PDF is larger than 15 MB" : "It could not be uploaded"));
  }
}

/** Students drop in the PDF of each GEMSIS Elite report they finish in ImageTrend, for their program to review */
export default function StudentGemsisReports() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(0);

  const { data: enrollments = [], isLoading: enrollmentsLoading } = useQuery<{ cohortId: string; status: string }[]>({
    queryKey: ["/api/cohort-students/student", user?.id],
    queryFn: async () => {
      const res = await fetch(`/api/cohort-students/student/${user?.id}`);
      return res.ok ? res.json() : [];
    },
    enabled: !!user?.id,
  });
  const cohortId = enrollments[0]?.cohortId;
  const { data: form } = useStateForm({ cohortId });
  const requirement = form?.sections.flatMap(section => section.items).find(item => item.progress.includes("gemsisPcrs"));

  const { data: reports = [], isLoading } = useQuery<GemsisReport[]>({ queryKey: LIST_KEY, refetchOnMount: "always" });
  const approved = reports.filter(report => report.status === "approved").length;
  const waiting = reports.filter(report => report.status === "pending").length;

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: LIST_KEY });
    queryClient.invalidateQueries({ predicate: query => String(query.queryKey[0]).includes("/progress") });
  };

  const sendFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setUploading(files.length);
    const problems: string[] = [];
    let sent = 0;
    for (const file of files) {
      try {
        await uploadPdf(file);
        sent++;
      } catch (error) {
        problems.push(`${file.name}: ${errorMessage(error as Error)}`);
      }
      setUploading(count => count - 1);
    }
    refresh();
    if (sent > 0) {
      toast({ title: sent === 1 ? "Report Uploaded" : `${sent} Reports Uploaded`, description: "Your program will review them" });
    }
    if (problems.length > 0) {
      toast({ title: problems.length === 1 ? "A File Wasn't Uploaded" : `${problems.length} Files Weren't Uploaded`, description: problems.join("\n"), variant: "destructive" });
    }
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    sendFiles(Array.from(event.dataTransfer.files));
  };

  const remove = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/gemsis-reports/${id}`),
    onSuccess: () => { refresh(); toast({ title: "Report Removed" }); },
    onError: (error: Error) => toast({ title: "Report Not Removed", description: errorMessage(error), variant: "destructive" }),
  });

  if (!enrollmentsLoading && !cohortId) {
    return <ColorPage dashboard title="GEMSIS Reports" description="You aren't in a cohort yet" />;
  }
  if (form && !requirement) {
    return <ColorPage dashboard title="GEMSIS Reports" description="Your program's file review form doesn't include GEMSIS reports" />;
  }

  return (
    <ColorPage
      dashboard
      title="GEMSIS Reports"
      description="Upload the PDF of each GEMSIS Elite report you complete in ImageTrend"
    >
      <NavySection
        icon={FolderOpen}
        title={requirement?.label ?? "GEMSIS Elite PCRs"}
        badge={requirement && requirement.requiredTotal > 0 && <CountTag>{approved} of {requirement.requiredTotal} approved</CountTag>}
        className="space-y-5"
      >
        {requirement && requirement.requiredTotal > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-1.5 font-medium text-slate-800">
                {approved >= requirement.requiredTotal && <MetCheck />}Approved reports
              </span>
              <span className="tabular-nums">
                <span className="font-semibold">{approved}</span><span className="text-muted-foreground"> / {requirement.requiredTotal}</span>
                {waiting > 0 && <span className="ml-2 text-amber-700">({waiting} waiting for review)</span>}
              </span>
            </div>
            <RequirementBar done={approved} required={requirement.requiredTotal} />
          </div>
        )}

        <div className="flex gap-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-navy-800" />
          <ol className="list-decimal space-y-1 pl-4">
            <li>Finish the report in ImageTrend Elite.</li>
            <li>Download or print it as a PDF.</li>
            <li>Drop the PDF below, one file per report. Each one counts once your program approves it.</li>
          </ol>
        </div>

        <div
          onDragOver={event => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex flex-col items-center gap-3 rounded-xl border-2 border-dashed p-8 text-center transition-colors ${dragging ? "border-navy-800 bg-navy-50" : "border-slate-300 bg-white"}`}
        >
          <Upload className="h-10 w-10 text-slate-400" />
          <div>
            <p className="font-semibold text-slate-800">{uploading > 0 ? `Uploading ${uploading}...` : "Drag your report PDFs here"}</p>
            <p className="text-sm text-slate-500">PDF files up to 15 MB each</p>
          </div>
          <Button type="button" disabled={uploading > 0} onClick={() => fileInput.current?.click()}>
            <FileText className="mr-2 h-4 w-4" />Choose PDFs
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            className="hidden"
            aria-label="Choose report PDFs"
            onChange={event => { sendFiles(Array.from(event.target.files ?? [])); event.target.value = ""; }}
          />
        </div>

        <div className="space-y-2">
          <h3 className="border-b pb-1 text-sm font-semibold uppercase tracking-wide text-slate-500">Your Reports ({reports.length})</h3>
          {isLoading && <p className="py-4 text-center text-sm text-slate-500">Loading...</p>}
          {!isLoading && reports.length === 0 && (
            <p className="py-4 text-center text-sm text-slate-500">No reports uploaded yet</p>
          )}
          {reports.map(report => (
            <div key={report.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 p-3">
              <FileText className="h-5 w-5 shrink-0 text-navy-800" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-800">{report.fileName}</p>
                <p className="text-xs text-slate-500">Uploaded {format(new Date(report.uploadedAt), "MMM d, yyyy")}</p>
                {report.status === "declined" && report.notes && (
                  <p className="mt-1 text-sm text-red-700">Declined: {report.notes}</p>
                )}
                {report.status === "approved" && report.notes && (
                  <p className="mt-1 text-sm text-slate-600">Note: {report.notes}</p>
                )}
              </div>
              <GemsisStatusBadge status={report.status} />
              <Button variant="outline" size="sm" asChild>
                <a href={`/api/gemsis-reports/${report.id}/file`} target="_blank" rel="noopener noreferrer"><Eye className="mr-1.5 h-4 w-4" />View</a>
              </Button>
              {report.status !== "approved" && (
                <Button
                  variant="ghost" size="sm" className="text-red-700 hover:bg-red-50 hover:text-red-800"
                  aria-label={`Remove ${report.fileName}`}
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(report.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
        </div>
      </NavySection>
    </ColorPage>
  );
}
