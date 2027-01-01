import { format } from "date-fns";

/** A small calendar-page date: the month over the day */
export function DateBlock({ date }: { date: Date }) {
  return (
    <div className="w-12 shrink-0 rounded-md bg-slate-50 py-1 text-center ring-1 ring-slate-200">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{format(date, "MMM")}</p>
      <p className="text-lg font-bold leading-tight text-slate-900">{format(date, "d")}</p>
    </div>
  );
}
