import { useQuery } from "@tanstack/react-query";
import type { FormItem, FormSection } from "@shared/stateForms";

export interface RequiredItem extends FormItem {
  requiredTotal: number;
  /** Set when the cohort's requirement set (or the set being edited) has its own total instead of the program default */
  overrideId?: string;
}

export interface RequiredForm {
  name: string;
  level: string;
  sections: FormSection<RequiredItem>[];
}

/** The state form for a requirement set, a cohort, or a Course Type, with the required total that applies to each item */
export function useStateForm(params: { cohortId?: string | null; courseType?: string; setId?: string | null }) {
  const query = params.setId
    ? `setId=${encodeURIComponent(params.setId)}`
    : params.cohortId
      ? `cohortId=${encodeURIComponent(params.cohortId)}`
      : `courseType=${encodeURIComponent(params.courseType ?? "")}`;
  return useQuery<RequiredForm>({
    queryKey: [`/api/state-form?${query}`],
    enabled: !!(params.setId || params.cohortId || params.courseType),
    staleTime: 0, // a cohort's Course Type or totals may have changed
  });
}

/** Matches every useStateForm query, for refreshing them after a change */
export const isStateFormQuery = (query: { queryKey: readonly unknown[] }) =>
  String(query.queryKey[0]).startsWith("/api/state-form");

/** Completed amount for an item, or null when RECAP does not track it */
export const completedTotal = (item: FormItem, progress: Record<string, unknown>): number | null =>
  item.progress.length === 0 ? null : item.progress.reduce((sum, key) => sum + (Number(progress[key]) || 0), 0);
