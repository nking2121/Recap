import { format } from "date-fns";
import { NAVY } from "@/components/layout/navy-theme";

/** The "DEC / 22" block that starts a shift card */
export function ShiftDateBlock({ date }: { date: Date | null }) {
  return (
    <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-lg bg-slate-100">
      <span className="text-xs font-bold uppercase tracking-wide text-slate-600">{date ? format(date, "MMM") : "—"}</span>
      <span className="text-2xl font-bold leading-none" style={{ color: NAVY }}>{date ? format(date, "d") : ""}</span>
    </div>
  );
}
