import { useQuery } from "@tanstack/react-query";
import type { LabPolicy } from "@shared/shiftPolicies";

/** Who the admin lets enter lab assessments; undefined until it has loaded */
export function useLabPolicy() {
  return useQuery<LabPolicy>({
    queryKey: ["/api/lab-assessment-settings"],
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  }).data;
}
