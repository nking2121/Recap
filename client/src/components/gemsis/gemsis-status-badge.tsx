import { Badge } from "@/components/ui/badge";

/** A GEMSIS report PDF as the server sends it */
export interface GemsisReport {
  id: string;
  studentId: string;
  studentName: string;
  cohortId: string | null;
  cohortName: string | null;
  fileName: string;
  fileSize: number | null;
  uploadedAt: string;
  status: "pending" | "approved" | "declined";
  notes: string | null;
  reviewerName: string | null;
  reviewedAt: string | null;
}

/** Amber while it waits, green once approved, red if declined */
export function GemsisStatusBadge({ status }: { status: GemsisReport["status"] }) {
  if (status === "approved") return <Badge className="bg-green-600 hover:bg-green-600">Approved</Badge>;
  if (status === "declined") return <Badge variant="destructive">Declined</Badge>;
  return <Badge variant="outline" className="border-amber-500 text-amber-700">Waiting for Review</Badge>;
}
