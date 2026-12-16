import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { parseISO } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, errorMessage } from "@/lib/queryClient";

export interface LabSession {
  id: string;
  cohortId: string | null;
  cohortName: string | null;
  title: string;
  certificationLevel: string;
  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  instructors: { id: string; name: string }[];
}

export function useLabSessions() {
  return useQuery<LabSession[]>({
    queryKey: ["/api/lab-sessions"],
    // Other people schedule labs and sign up for them, so always load the latest
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });
}

export const isPastLab = (session: LabSession) => {
  const end = parseISO(`${session.date}T${session.endTime}`);
  if (session.endTime <= session.startTime) end.setDate(end.getDate() + 1);
  return end < new Date();
};

/** Lets the logged-in instructor sign up for a lab or drop it */
export function useLabSignup(onDone?: () => void) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const instructorId = user?.id;

  const useSignupMutation = (method: "POST" | "DELETE", title: string, failed: string) =>
    useMutation({
      mutationFn: (sessionId: string) =>
        apiRequest(method, `/api/lab-sessions/${sessionId}/instructor-signup`, { instructorId }),
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: ["/api/lab-sessions"] });
        toast({ title });
        onDone?.();
      },
      onError: (error: Error) => toast({ title: failed, description: errorMessage(error), variant: "destructive" }),
    });

  return {
    isMine: (session: LabSession) => session.instructors.some(i => i.id === instructorId),
    signUp: useSignupMutation("POST", "You're signed up to teach this lab", "Signup Failed"),
    drop: useSignupMutation("DELETE", "You've been removed from this lab", "Drop Failed"),
  };
}
