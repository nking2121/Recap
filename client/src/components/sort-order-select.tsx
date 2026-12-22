import { ArrowDownUp } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type SortOrder = "newest" | "oldest";

/** Compares two dates (ISO strings) in the chosen order */
export const byDate = (order: SortOrder) => (a: string, b: string) =>
  order === "newest" ? b.localeCompare(a) : a.localeCompare(b);

/** A small "Newest first / Oldest first" picker for lists an admin works through */
export function SortOrderSelect({ value, onChange, className }: { value: SortOrder; onChange: (order: SortOrder) => void; className?: string }) {
  return (
    <Select value={value} onValueChange={v => onChange(v as SortOrder)}>
      <SelectTrigger className={cn("w-full bg-white sm:w-44", className)} aria-label="Sort by date">
        <ArrowDownUp className="mr-2 h-4 w-4 shrink-0 text-slate-500" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="newest">Newest first</SelectItem>
        <SelectItem value="oldest">Oldest first</SelectItem>
      </SelectContent>
    </Select>
  );
}
