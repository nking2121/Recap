import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Check, Eye, FileText, FolderOpen, X } from "lucide-react";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { CountTag, NavySection } from "@/components/layout/navy-theme";
import type { GemsisReport } from "@/components/gemsis/gemsis-status-badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SortOrderSelect, byDate, type SortOrder } from "@/components/sort-order-select";

const PENDING_KEY = ["/api/gemsis-reports?status=pending"];

/** GEMSIS report PDFs students have uploaded, for an admin to open and approve or decline */
export function GemsisReviewCard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: reports = [], isLoading } = useQuery<GemsisReport[]>({ queryKey: PENDING_KEY, refetchOnMount: "always" });
  // The report being declined, and the note going back to the student
  const [declining, setDeclining] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [order, setOrder] = useState<SortOrder>("newest");

  const review = useMutation({
    mutationFn: ({ id, approved, notes }: { id: string; approved: boolean; notes?: string }) =>
      apiRequest("POST", `/api/gemsis-reports/${id}/review`, { approved, notes }),
    onSuccess: (_data, { approved }) => {
      queryClient.invalidateQueries({ predicate: query => String(query.queryKey[0]).startsWith("/api/gemsis-reports") });
      setDeclining(null);
      setNote("");
      toast(approved
        ? { title: "Report Approved", description: "It now counts toward the student's GEMSIS reports" }
        : { title: "Report Declined", description: "The student can see your note" });
    },
    onError: (error: Error) => toast({ title: "Review Not Saved", description: errorMessage(error), variant: "destructive" }),
  });

  // Each student's reports together, by upload date, newest or oldest first
  const byStudent = new Map<string, GemsisReport[]>();
  const sorted = [...reports].sort((a, b) => byDate(order)(new Date(a.uploadedAt).toISOString(), new Date(b.uploadedAt).toISOString()));
  for (const report of sorted) {
    byStudent.set(report.studentId, [...(byStudent.get(report.studentId) ?? []), report]);
  }

  return (
    <NavySection
      icon={FolderOpen}
      title="GEMSIS Reports to Review"
      badge={!isLoading && <CountTag>{reports.length} waiting</CountTag>}
      className="space-y-4"
    >
      {reports.length > 1 && (
        <div className="flex justify-end"><SortOrderSelect value={order} onChange={setOrder} /></div>
      )}
      {isLoading && <p className="py-4 text-center text-sm text-slate-500">Loading...</p>}
      {!isLoading && reports.length === 0 && (
        <p className="py-4 text-center text-sm text-slate-500">No GEMSIS reports waiting for review</p>
      )}
      {Array.from(byStudent.values()).map(studentReports => (
        <div key={studentReports[0].studentId} className="overflow-hidden rounded-lg border border-slate-200">
          <div className="flex items-center justify-between bg-slate-100 px-4 py-2">
            <p className="font-semibold text-navy-800">{studentReports[0].studentName}</p>
            <p className="text-xs text-slate-500">
              {studentReports[0].cohortName ? `${studentReports[0].cohortName} • ` : ""}{studentReports.length} waiting
            </p>
          </div>
          {studentReports.map(report => (
            <div key={report.id} className="space-y-3 border-t border-slate-200 p-3 first:border-t-0">
              <div className="flex flex-wrap items-center gap-3">
                <FileText className="h-5 w-5 shrink-0 text-navy-800" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-slate-800">{report.fileName}</p>
                  <p className="text-xs text-slate-500">Uploaded {format(new Date(report.uploadedAt), "MMM d, yyyy h:mm a")}</p>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <a href={`/api/gemsis-reports/${report.id}/file`} target="_blank" rel="noopener noreferrer"><Eye className="mr-1.5 h-4 w-4" />Open PDF</a>
                </Button>
                <Button size="sm" disabled={review.isPending} onClick={() => review.mutate({ id: report.id, approved: true })}>
                  <Check className="mr-1.5 h-4 w-4" />Approve
                </Button>
                <Button
                  variant="outline" size="sm" className="border-red-300 text-red-700 hover:bg-red-50"
                  disabled={review.isPending}
                  onClick={() => { setDeclining(declining === report.id ? null : report.id); setNote(""); }}
                >
                  <X className="mr-1.5 h-4 w-4" />Decline
                </Button>
              </div>
              {declining === report.id && (
                <div className="space-y-2 rounded-lg bg-red-50 p-3">
                  <Textarea
                    value={note}
                    onChange={event => setNote(event.target.value)}
                    placeholder="Tell the student why, such as a missing narrative or the wrong report"
                    aria-label={`Reason for declining ${report.fileName}`}
                  />
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setDeclining(null)}>Cancel</Button>
                    <Button
                      size="sm" variant="destructive"
                      disabled={!note.trim() || review.isPending}
                      onClick={() => review.mutate({ id: report.id, approved: false, notes: note.trim() })}
                    >
                      Decline Report
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ))}
    </NavySection>
  );
}
