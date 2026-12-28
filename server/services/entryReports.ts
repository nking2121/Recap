import ExcelJS from "exceljs";
import { and, asc, eq, gte, inArray, isNotNull, lte, ne, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { isolatedSkillsReports, labSessions, patientCareReports, shifts, studentLabCompletions, users } from "@shared/schema";
import { ENTRY_REPORTS, type EntryReport, type EntryReportType } from "@shared/entryReports";
import { pathologyLabel } from "@shared/pathologies";
import { findShiftSkill } from "@shared/shiftSkills";
import { db } from "../db";

export interface EntryReportFilters {
  studentIds: string[];
  /** YYYY-MM-DD, in program time; either may be left out */
  begin?: string;
  end?: string;
}

const LAB_TYPES: Record<string, string[]> = {
  "student-lab-scenario": ["simulation", "scenario"],
  "student-lab-isolated": ["skill"],
};

const titleCase = (text: string | null | undefined) =>
  (text ?? "").replace(/[_-]+/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());

const usDate = (isoDate: string | null | undefined) => {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("T")[0].split("-");
  return `${m}/${d}/${y}`;
};

const tidy = (name: string | null | undefined) => (name ?? "").replace(/\s+/g, " ").trim();

const list = (values: unknown) => (Array.isArray(values) ? values.filter(Boolean).join(", ") : "");

/** Every record of one kind for the chosen students and dates, oldest first */
export async function buildEntryReport(type: EntryReportType, filters: EntryReportFilters): Promise<EntryReport> {
  const title = ENTRY_REPORTS.find(report => report.value === type)!.label;
  if (filters.studentIds.length === 0) return { title, columns: [], rows: [] };

  if (type === "student-pcr") {
    const conditions = [inArray(patientCareReports.studentId, filters.studentIds), isNotNull(patientCareReports.submittedAt)];
    if (filters.begin) conditions.push(gte(shifts.date, filters.begin));
    if (filters.end) conditions.push(lte(shifts.date, filters.end));
    const records = await db
      .select({
        date: shifts.date, site: shifts.location, student: users.name, callTime: patientCareReports.callTime,
        age: patientCareReports.patientAge, ageUnit: patientCareReports.patientAgeUnit, gender: patientCareReports.patientGender,
        complaint: patientCareReports.chiefComplaint, complaints: patientCareReports.chiefComplaintArray,
        pathology: patientCareReports.pathologyAssessment, disposition: patientCareReports.patientDisposition,
        destination: patientCareReports.transportDestination, reviewedAt: patientCareReports.reviewedAt,
      })
      .from(patientCareReports)
      .innerJoin(shifts, eq(shifts.id, patientCareReports.shiftId))
      .innerJoin(users, eq(users.id, patientCareReports.studentId))
      .where(and(...conditions))
      .orderBy(asc(shifts.date), asc(users.name), asc(patientCareReports.callTime));
    return {
      title,
      columns: ["Shift Date", "Student", "Site", "Call Time", "Patient Age", "Gender", "Chief Complaint", "Pathology", "Disposition", "Destination", "Reviewed"],
      rows: records.map(r => [
        usDate(r.date), r.student, r.site, r.callTime ?? "",
        r.age == null ? "" : `${r.age} ${r.ageUnit}`, titleCase(r.gender),
        list(r.complaints) || r.complaint, list((r.pathology ?? []).map(pathologyLabel)), titleCase(r.disposition), r.destination ?? "",
        r.reviewedAt ? "Yes" : "No",
      ]),
    };
  }

  if (type === "student-isolated-skills") {
    const conditions = [inArray(isolatedSkillsReports.studentId, filters.studentIds), ne(isolatedSkillsReports.status, "draft")];
    if (filters.begin) conditions.push(gte(shifts.date, filters.begin));
    if (filters.end) conditions.push(lte(shifts.date, filters.end));
    const records = await db
      .select({
        date: shifts.date, site: shifts.location, student: users.name, skill: isolatedSkillsReports.skillName,
        result: isolatedSkillsReports.competencyLevel, supervisor: isolatedSkillsReports.supervisorName,
        status: isolatedSkillsReports.status,
      })
      .from(isolatedSkillsReports)
      .innerJoin(shifts, eq(shifts.id, isolatedSkillsReports.shiftId))
      .innerJoin(users, eq(users.id, isolatedSkillsReports.studentId))
      .where(and(...conditions))
      .orderBy(asc(shifts.date), asc(users.name), asc(isolatedSkillsReports.skillName));
    return {
      title,
      columns: ["Shift Date", "Student", "Site", "Skill", "Result", "Supervisor", "Status"],
      rows: records.map(r => [usDate(r.date), r.student, r.site, findShiftSkill(r.skill)?.label ?? r.skill, titleCase(r.result), r.supervisor ?? "", titleCase(r.status)]),
    };
  }

  // Lab entries are dated by when they were done, in program time
  const evaluator = alias(users, "evaluator");
  const doneOn = sql<string>`to_char(${studentLabCompletions.completedAt} at time zone 'America/New_York', 'YYYY-MM-DD')`;
  const conditions = [
    inArray(studentLabCompletions.studentId, filters.studentIds),
    inArray(studentLabCompletions.completionType, LAB_TYPES[type]),
  ];
  if (filters.begin) conditions.push(gte(doneOn, filters.begin));
  if (filters.end) conditions.push(lte(doneOn, filters.end));
  const records = await db
    .select({
      date: doneOn, student: users.name, lab: labSessions.title, item: studentLabCompletions.subcategory,
      result: studentLabCompletions.competencyLevel, evaluator: evaluator.name, status: studentLabCompletions.reviewStatus,
      scenarioSkills: studentLabCompletions.scenarioSkills,
    })
    .from(studentLabCompletions)
    .innerJoin(users, eq(users.id, studentLabCompletions.studentId))
    .leftJoin(labSessions, eq(labSessions.id, studentLabCompletions.labSessionId))
    .leftJoin(evaluator, eq(evaluator.id, sql`coalesce(${studentLabCompletions.evaluatedBy}, ${studentLabCompletions.instructorId})`))
    .where(and(...conditions))
    .orderBy(asc(studentLabCompletions.completedAt), asc(users.name));

  const scenario = type === "student-lab-scenario";
  return {
    title,
    columns: ["Date", "Student", "Lab", scenario ? "Simulation" : "Skill", ...(scenario ? ["Skills Performed"] : []), "Result", "Evaluated By", "Status"],
    rows: records.map(r => [
      usDate(r.date), r.student, r.lab ?? "", r.item, ...(scenario ? [list(r.scenarioSkills)] : []),
      titleCase(r.result), tidy(r.evaluator), r.status === "pending" ? "Waiting for Review" : titleCase(r.status),
    ]),
  };
}

/** The same report as an Excel file */
export async function entryReportWorkbook(report: EntryReport, subtitle: string): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(report.title.slice(0, 31));
  sheet.addRow([report.title]).font = { bold: true, size: 14 };
  sheet.addRow([subtitle]);
  sheet.addRow([]);
  const header = sheet.addRow(report.columns);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.eachCell(cell => { cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF13294B" } }; });
  report.rows.forEach(row => sheet.addRow(row));
  report.columns.forEach((column, index) => {
    const longest = Math.max(column.length, ...report.rows.map(row => (row[index] ?? "").length));
    sheet.getColumn(index + 1).width = Math.min(Math.max(longest + 2, 10), 50);
  });
  sheet.views = [{ state: "frozen", ySplit: 4 }];
  return Buffer.from(await workbook.xlsx.writeBuffer());
}
