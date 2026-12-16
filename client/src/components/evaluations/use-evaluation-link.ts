import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

/** The address a preceptor opens to evaluate this student's shift. Asking again returns the same one. */
export function useEvaluationLink(scheduledShiftId: string) {
  const { data: token, isError } = useQuery<string>({
    queryKey: ["evaluation-link", scheduledShiftId],
    queryFn: async () =>
      (await (await apiRequest("POST", `/api/scheduled-shifts/${scheduledShiftId}/evaluation-link`)).json()).token,
  });
  return { token, link: token && `${window.location.origin}/evaluate/${token}`, isError };
}
