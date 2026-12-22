import type { ReactNode } from "react";
import { addMonths, eachDayOfInterval, endOfMonth, format, getDay, isToday, startOfMonth, subMonths } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** The month calendar every page in RECAP uses: weeks run Sunday to Saturday */
export function MonthCalendar({ month, onMonthChange, renderDay, onDayClick, dayClassName, extra }: {
  month: Date;
  onMonthChange: (month: Date) => void;
  /** What goes in a day's box under its number */
  renderDay?: (day: Date) => ReactNode;
  onDayClick?: (day: Date) => void;
  /** Extra classes for one day's box, such as a picked day */
  dayClassName?: (day: Date) => string | false | undefined;
  /** Shown next to the month buttons, such as a count */
  extra?: ReactNode;
}) {
  const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });
  const leading = getDay(startOfMonth(month));
  const trailing = (7 - ((leading + days.length) % 7)) % 7;
  const blank = (key: string) => <div key={key} aria-hidden className="hidden rounded-lg bg-slate-50 sm:block" />;

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
        <h2 className="text-xl font-bold text-slate-900">{format(month, "MMMM yyyy")}</h2>
        <div className="flex flex-wrap items-center gap-3">
          {extra && <div className="text-sm text-slate-600">{extra}</div>}
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" className="h-9 w-9" aria-label="Previous month" onClick={() => onMonthChange(subMonths(month, 1))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" className="h-9" onClick={() => onMonthChange(new Date())}>Today</Button>
            <Button variant="outline" size="icon" className="h-9 w-9" aria-label="Next month" onClick={() => onMonthChange(addMonths(month, 1))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 p-3">
        {WEEKDAYS.map(day => (
          <div key={day} className="pb-1 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">{day}</div>
        ))}
        {Array.from({ length: leading }, (_, index) => blank(`lead-${index}`))}
        {days.map(day => {
          const today = isToday(day);
          return (
            <div
              key={day.toISOString()}
              onClick={onDayClick ? () => onDayClick(day) : undefined}
              className={cn(
                "min-h-[7.5rem] min-w-0 rounded-lg border border-slate-200 bg-white p-1.5",
                onDayClick && "cursor-pointer hover:bg-slate-50",
                dayClassName?.(day),
              )}
            >
              <div className="mb-1 flex">
                <span
                  className={cn(
                    "flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-sm font-medium",
                    today ? "bg-navy-800 text-white" : "text-slate-700",
                  )}
                  aria-current={today ? "date" : undefined}
                >
                  {format(day, "d")}
                </span>
              </div>
              {renderDay?.(day)}
            </div>
          );
        })}
        {Array.from({ length: trailing }, (_, index) => blank(`trail-${index}`))}
      </div>
    </section>
  );
}
