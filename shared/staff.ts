import type { Instructor } from "./schema";

/**
 * The two kinds of people who teach in a program.
 * Full-time faculty sign in as admins: they audit shifts, build schedules, and evaluate students in any lab.
 * Adjunct instructors sign in to the instructor portal: they sign up for lab shifts and evaluate students in those labs.
 */
export const STAFF_KINDS = [
  {
    value: "faculty",
    label: "Full-time faculty",
    role: "admin",
    short: "Faculty • Admin",
    detail: "Admin access: audits shifts, builds schedules, and evaluates students in any lab.",
  },
  {
    value: "adjunct",
    label: "Adjunct instructor",
    role: "instructor",
    short: "Adjunct • Lab only",
    detail: "Signs up for lab shifts and evaluates students in the labs they teach.",
  },
] as const;

export type StaffKind = typeof STAFF_KINDS[number]["value"];
export type StaffRole = typeof STAFF_KINDS[number]["role"];

export const STAFF_ROLES: StaffRole[] = STAFF_KINDS.map(kind => kind.role);
export const roleOfKind = (kind: StaffKind): StaffRole => STAFF_KINDS.find(k => k.value === kind)!.role;
export const kindOfRole = (role: string | null | undefined): StaffKind => role === "admin" ? "faculty" : "adjunct";
export const staffKind = (kind: StaffKind) => STAFF_KINDS.find(k => k.value === kind)!;

/** A faculty member or adjunct as the Instructors tab shows them (never with a password) */
export type StaffMember = Omit<Instructor, "password"> & {
  kind: StaffKind;
  /** Their login, when they have one */
  userId: string | null;
  canSignIn: boolean;
};
