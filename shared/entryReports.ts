/** The record lists an admin can run from Reports, besides the state file review */
export const ENTRY_REPORTS = [
  { value: "student-pcr", label: "Student PCR Report" },
  { value: "student-isolated-skills", label: "Student Isolated Skills Report" },
  { value: "student-lab-scenario", label: "Student Lab: Simulation Report" },
  { value: "student-lab-isolated", label: "Student Lab: Isolated Skills Report" },
] as const;

export type EntryReportType = typeof ENTRY_REPORTS[number]["value"];

export const isEntryReport = (value: string): value is EntryReportType =>
  ENTRY_REPORTS.some(report => report.value === value);

/** A finished report: column titles, then one row of text per record */
export interface EntryReport {
  title: string;
  columns: string[];
  rows: string[][];
}
