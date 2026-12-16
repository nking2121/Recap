/** Shift dates are plain days ("2026-12-16"), so they are read as local days and never shift by time zone */
function parseShiftDay(date: string): Date {
  const [year, month, day] = date.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function formatShiftDate(date: string): string {
  return parseShiftDay(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function shiftHasEnded(date: string, startTime: string, endTime: string): boolean {
  const at = (time: string) => {
    const [hours, minutes] = time.split(":").map(Number);
    const moment = parseShiftDay(date);
    moment.setHours(hours, minutes);
    return moment;
  };
  const end = at(endTime);
  // Overnight shifts end the next day
  if (end <= at(startTime)) end.setDate(end.getDate() + 1);
  return end < new Date();
}
