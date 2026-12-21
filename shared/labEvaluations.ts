/** A lab evaluation an instructor entered, or approved or declined after a student entered it */
export interface RecentLabEvaluation {
  id: string;
  studentName: string;
  /** The skill or simulation */
  name: string;
  type: "skill" | "simulation";
  result: "successful" | "unsuccessful";
  reviewStatus: "approved" | "declined";
  cohortName: string;
  /** The day of the lab, YYYY-MM-DD */
  labDate: string | null;
  labSessionId: string | null;
}
