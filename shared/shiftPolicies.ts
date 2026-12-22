import type { SignupWindow } from "./schema";
import { formatMoment, shiftEnd, shiftStart, type ShiftTimes } from "./shiftTimes";

// The rules behind the admin's Shift Settings page, shared so the screens and the server always agree

export const PCR_TIME_LIMITS = ["24", "48", "72", "no_limit"] as const;
export interface PcrPolicy { enabled: boolean; timeLimit: string }
export const DEFAULT_PCR_POLICY: PcrPolicy = { enabled: true, timeLimit: "48" };

/** When documentation closes for a shift, or null if the program has no time limit */
export function documentationDeadline(policy: PcrPolicy, shift: ShiftTimes): Date | null {
  if (!policy.enabled || policy.timeLimit === "no_limit") return null;
  return new Date(shiftEnd(shift).getTime() + Number(policy.timeLimit) * 60 * 60 * 1000);
}

/** A student's own signup for a shift */
export interface Signup {
  status?: string | null;
  documentationLocked?: boolean | null;
  documentationReopenedAt?: Date | string | null;
}

export type DocumentationState = "awaiting-approval" | "locked" | "upcoming" | "in-progress" | "open" | "closed";

export function documentationStatus(policy: PcrPolicy, shift: ShiftTimes, signup: Signup, now = new Date()): {
  state: DocumentationState;
  deadline: Date | null;
} {
  // Reopening lasts until the shift is locked again
  const deadline = signup.documentationReopenedAt ? null : documentationDeadline(policy, shift);
  const state = signup.status === "pending" ? "awaiting-approval"
    : signup.documentationLocked ? "locked"
    : now < shiftStart(shift) ? "upcoming"
    : now < shiftEnd(shift) ? "in-progress"
    : deadline && now > deadline ? "closed"
    : "open";
  return { state, deadline };
}

/** A finished shift whose documentation no admin has audited yet */
export interface ShiftToAudit {
  scheduledShiftId: string;
  shiftId: string;
  studentId: string;
  studentName: string;
  shiftTitle: string;
  site: string;
  shiftDate: string;
  pcrCount: number;
  isolatedSkillCount: number;
  /** Whether the student can still add to it, and until when if there is a time limit */
  documentationOpen: boolean;
  deadline: Date | string | null;
}

export const LAB_INPUT_METHODS = ["instructor", "student", "both"] as const;
export interface LabPolicy { enabled: boolean; inputMethod: string }
export const DEFAULT_LAB_POLICY: LabPolicy = { enabled: true, inputMethod: "instructor" };

/** Whether instructors or students may enter lab assessments */
export function canEnterLabAssessments(policy: LabPolicy, role: "instructor" | "student"): boolean {
  return policy.enabled && (policy.inputMethod === role || policy.inputMethod === "both");
}

/** On an ambulance each student gets their own unit and start time. Hospital shifts have set times and no unit. */
export const siteAssignsUnits = (shiftType: string) => shiftType === "field" || shiftType === "capstone";

/** What the time at the top of a PCR is called. There is no 911 call on a hospital shift. */
export const callTimeLabel = (shiftType?: string) =>
  !shiftType || siteAssignsUnits(shiftType) ? "Time of Call" : "Time of Patient Contact";

/**
 * PCRs in the order the calls came in. Counting starts two hours before the shift does, so on a night shift
 * 02:00 comes after 23:00, and a student who started early is still in order. PCRs with no time go last.
 */
export function sortByCallTime<T extends { callTime: string | null }>(reports: T[], shiftStart = "00:00"): T[] {
  const minutes = (time: string) => {
    const [hour, minute] = time.split(":").map(Number);
    return hour * 60 + minute || 0;
  };
  const start = minutes(shiftStart) - 120;
  const order = ({ callTime }: T) => callTime ? (minutes(callTime) - start + 1440) % 1440 : Infinity;
  return [...reports].sort((a, b) => order(a) === order(b) ? 0 : order(a) - order(b));
}

/** Whether a shift was set up for a cohort: for it by name, or for its level. Most shifts are open to everyone. */
export function isShiftOpenTo(
  shift: { cohortId?: string | null; certificationLevels?: string[] | null },
  cohort: { id?: string; level?: string | null },
): boolean {
  if (shift.cohortId && shift.cohortId !== cohort.id) return false;
  const levels = shift.certificationLevels ?? [];
  return levels.length === 0 || levels.includes("all") || (!!cohort.level && levels.includes(cohort.level));
}

type WindowRules = Omit<SignupWindow, "windowStart" | "windowEnd"> & { windowStart: Date | string; windowEnd: Date | string };

/**
 * The window a student would sign up through, or why they can't.
 * A cohort with no windows can sign up at any time (window is null).
 */
export function findSignupWindow<W extends WindowRules>(
  windows: W[],
  cohortId: string | undefined,
  shiftDate: string,
  signupsThrough: (windowId: string) => number,
  now = new Date(),
): { window: W | null } | { problem: string } {
  const forCohort = windows.filter(window => cohortId && window.cohortIds.includes(cohortId));
  if (forCohort.length === 0) return { window: null };

  const day = shiftDate.slice(0, 10);
  const forDay = forCohort.filter(w => w.isActive && w.shiftsAvailableFrom <= day && day <= w.shiftsAvailableTo);
  if (forDay.length === 0) return { problem: "Signups aren't open for shifts on this date" };

  const open = forDay.filter(w => new Date(w.windowStart) <= now && now <= new Date(w.windowEnd));
  if (open.length === 0) {
    const next = forDay.map(w => new Date(w.windowStart)).filter(start => start > now).sort((a, b) => a.getTime() - b.getTime())[0];
    return { problem: next ? `Signups for this shift open ${formatMoment(next)}` : "The signup window for this shift has closed" };
  }
  const window = open.find(w => signupsThrough(w.id) < w.maxSignupsPerStudent);
  if (!window) {
    const limit = Math.max(...open.map(w => w.maxSignupsPerStudent));
    return { problem: `You've reached the limit of ${limit} signup${limit === 1 ? "" : "s"} for this window` };
  }
  return { window };
}

/** Why a student can't drop a shift they signed up for, or null if they can */
export function dropProblem(
  shift: ShiftTimes,
  signup: { assignedUnit: string | null; assignedStartTime: string | null },
  window: Pick<WindowRules, "allowModifications" | "isActive" | "windowEnd"> | null | undefined,
  now = new Date(),
): string | null {
  if (now >= shiftStart(shift)) return "This shift has already started";
  if (signup.assignedUnit || signup.assignedStartTime) return "The site has already assigned you for this shift. Contact your clinical coordinator to change it.";
  if (window && !window.allowModifications) return "Signups can't be changed once they're made. Contact your clinical coordinator to change it.";
  if (window && (!window.isActive || now > new Date(window.windowEnd))) return "The signup window has closed. Contact your clinical coordinator to change it.";
  return null;
}
