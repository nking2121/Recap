/** Shift dates and times are entered as Georgia clock times, wherever the server or browser happens to be */
const PROGRAM_TIME_ZONE = "America/New_York";

/** How far ahead of UTC the program's clock is at a moment, in milliseconds */
function clockOffset(moment: number): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: PROGRAM_TIME_ZONE, hourCycle: "h23",
      year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
    }).formatToParts(moment).map(part => [part.type, Number(part.value)]),
  );
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - moment;
}

export interface ShiftTimes {
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string;
}

function momentOf(date: string, time: string, addDays = 0): Date {
  const [year, month, day] = date.slice(0, 10).split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  const clock = Date.UTC(year, month - 1, day + addDays, hours, minutes);
  const guess = clock - clockOffset(clock);
  return new Date(clock - clockOffset(guess));
}

export const shiftStart = (shift: ShiftTimes) => momentOf(shift.date, shift.startTime);

// Overnight shifts end the next day
export const shiftEnd = (shift: ShiftTimes) =>
  momentOf(shift.date, shift.endTime, shift.endTime <= shift.startTime ? 1 : 0);

/** A moment as people in the program would say it, e.g. "Jan 5 at 9:00 AM" */
export function formatMoment(moment: Date | string): string {
  const date = new Date(moment);
  const day = date.toLocaleDateString("en-US", { timeZone: PROGRAM_TIME_ZONE, month: "short", day: "numeric" });
  const time = date.toLocaleTimeString("en-US", { timeZone: PROGRAM_TIME_ZONE, hour: "numeric", minute: "2-digit" });
  return `${day} at ${time}`;
}
