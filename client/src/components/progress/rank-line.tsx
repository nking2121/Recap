import { useQuery } from "@tanstack/react-query";
import { Trophy } from "lucide-react";

interface Place { total: number; rank: number; tied: boolean }
export type RankedTotal = "hours" | "patientContacts" | "ivs" | "medications";
export type Rankings = { cohortSize: number } & Record<RankedTotal, Place>;

/** Where the student stands in their cohort on each ranked total */
export function useRankings(studentId?: string, cohortId?: string) {
  return useQuery<Rankings>({
    queryKey: [`/api/students/${studentId}/rankings?cohortId=${cohortId}`],
    enabled: !!studentId && !!cohortId,
    refetchOnMount: "always",
  });
}

/** 1 → "1st", 2 → "2nd", 11 → "11th" */
function ordinal(n: number): string {
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return n + suffix;
}

/** "Ranked 1st of 12" under a navy stat card's number */
export function RankLine({ rankings, ranked }: { rankings?: Rankings; ranked: RankedTotal }) {
  const place = rankings?.[ranked];
  if (!rankings || !place) return null;
  return (
    <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold">
      <Trophy className={`h-4 w-4 ${place.rank === 1 && place.total > 0 ? "text-amber-400" : "text-slate-400"}`} />
      {place.total === 0 ? "Not ranked yet"
        : `${place.tied ? "Tied for" : "Ranked"} ${ordinal(place.rank)} of ${rankings.cohortSize}`}
    </p>
  );
}
