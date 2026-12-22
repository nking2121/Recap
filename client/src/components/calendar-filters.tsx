import { useId, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { LabSession } from "@/hooks/use-lab-sessions";

interface FilterOption { value: string; label: string }

export interface CalendarFilter<T> {
  label: string;
  /** The choice that leaves this filter off, e.g. "All Sites" */
  all: string;
  options: FilterOption[];
  matches: (item: T, value: string) => boolean;
}

/** One option for each different thing found on a calendar, in alphabetical order */
export function optionsFrom<T>(items: T[], optionOf: (item: T) => FilterOption | null): FilterOption[] {
  const labels = new Map<string, string>();
  for (const item of items) {
    const option = optionOf(item);
    if (option) labels.set(option.value, option.label);
  }
  return Array.from(labels, ([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
}

const SHIFT_TYPES: FilterOption[] = [
  { value: "field", label: "Field" },
  { value: "clinical", label: "Clinical" },
  { value: "capstone", label: "Capstone" },
  { value: "lab", label: "Lab" },
];

/** Finds shifts by where they are and what kind they are */
export const shiftFilters = (shifts: { site: string; shiftType: string }[]): CalendarFilter<any>[] => [
  {
    label: "Site", all: "All Sites",
    options: optionsFrom(shifts, ({ site }) => site ? { value: site, label: site } : null),
    matches: (shift, site) => shift.site === site,
  },
  {
    label: "Shift Type", all: "All Types",
    // Field and clinical are always offered; the rest only when there are some
    options: SHIFT_TYPES.filter(({ value }) => ["field", "clinical"].includes(value) || shifts.some(shift => shift.shiftType === value)),
    matches: (shift, type) => shift.shiftType === type,
  },
];

const NO_INSTRUCTOR = "none";

/** Finds labs by whose lab it is and who is teaching it */
export const labFilters = (labs: LabSession[]): CalendarFilter<LabSession>[] => [
  {
    label: "Cohort", all: "All Cohorts",
    options: optionsFrom(labs, ({ cohortId, cohortName }) => cohortId ? { value: cohortId, label: cohortName ?? "Unnamed cohort" } : null),
    matches: (lab, cohortId) => lab.cohortId === cohortId,
  },
  {
    label: "Instructor", all: "All Instructors",
    options: [
      { value: NO_INSTRUCTOR, label: "Needs an instructor" },
      ...optionsFrom(labs.flatMap(lab => lab.instructors), ({ id, name }) => ({ value: id, label: name })),
    ],
    matches: (lab, instructorId) => instructorId === NO_INSTRUCTOR
      ? lab.instructors.length === 0
      : lab.instructors.some(({ id }) => id === instructorId),
  },
];

/** Keeps what was chosen. Pass the result's `bar` to CalendarFilterBar and keep the items that `matches` accepts. */
export function useCalendarFilters<T>(filters: CalendarFilter<T>[]) {
  const [chosen, setChosen] = useState<Record<string, string>>({});
  // A choice whose last shift was removed no longer counts, or the calendar would be empty for no visible reason
  const active = filters.flatMap(filter => {
    const value = chosen[filter.label];
    return filter.options.some(option => option.value === value) ? [{ filter, value }] : [];
  });
  return {
    matches: (item: T) => active.every(({ filter, value }) => filter.matches(item, value)),
    bar: {
      filters: filters as CalendarFilter<any>[],
      valueOf: (label: string) => active.find(({ filter }) => filter.label === label)?.value,
      onChoose: (label: string, value: string) => setChosen({ ...chosen, [label]: value }),
      onClear: () => setChosen({}),
      isFiltering: active.length > 0,
    },
  };
}

const ALL = "all";

/** The row of filters above a calendar */
export function CalendarFilterBar({ bar, shown, total, noun, month }: {
  bar: ReturnType<typeof useCalendarFilters>["bar"];
  /** How many are on the month in view, with and without the filters */
  shown: number;
  total: number;
  noun: string;
  month: string;
}) {
  const id = useId();
  return (
    <div className="flex flex-wrap items-end gap-4 rounded-lg border bg-white p-4">
      {bar.filters.map(({ label, all, options }, index) => {
        const value = bar.valueOf(label);
        return (
          <div key={label} className="w-full space-y-1 sm:w-52">
            <Label htmlFor={`${id}-${index}`}>{label}</Label>
            <Select value={value ?? ALL} onValueChange={choice => bar.onChoose(label, choice)}>
              <SelectTrigger id={`${id}-${index}`} className={value ? "border-navy-600 bg-slate-50 text-navy-950" : ""}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{all}</SelectItem>
                {options.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        );
      })}
      {bar.isFiltering && (
        <>
          <Button type="button" variant="ghost" onClick={bar.onClear}><X className="mr-1 h-4 w-4" />Clear Filters</Button>
          <p role="status" className="py-2 text-sm text-muted-foreground sm:ml-auto">
            {shown === 0 && total > 0 ? `No matching ${noun} in ${month}` : `Showing ${shown} of ${total} ${noun} in ${month}`}
          </p>
        </>
      )}
    </div>
  );
}
