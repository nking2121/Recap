import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import PCRForm from "@/components/forms/pcr-form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { useAuth } from "@/contexts/AuthContext";

export default function PCRFormPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  // Get URL parameters
  const urlParams = new URLSearchParams(window.location.search);
  const shiftId = urlParams.get('shiftId');
  const pcrId = urlParams.get('pcrId'); // For editing existing PCRs
  
  const studentId = user?.id;

  // Fetch shift details
  const { data: shift } = useQuery<{ id: string; title: string; location: string; cohortId?: string }>({
    queryKey: ["/api/shifts", shiftId],
    enabled: !!shiftId
  });

  // Fetch existing PCR if editing
  const { data: existingPCR, isLoading: isLoadingPCR } = useQuery<any>({
    queryKey: ["/api/patient-care-reports", pcrId],
    enabled: !!pcrId
  });



  // Create/update mutation
  const submitMutation = useMutation({
    mutationFn: async (data: any) => {
      const payload = {
        ...data,
        studentId,
        shiftId,
      };

      if (pcrId) {
        return apiRequest("PATCH", `/api/patient-care-reports/${pcrId}`, payload);
      } else {
        return apiRequest("POST", "/api/patient-care-reports", payload);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/patient-care-reports"] });
      // Also invalidate the PCRs query for the specific shift
      if (shiftId) {
        queryClient.invalidateQueries({ queryKey: ["/api/pcrs", shiftId, studentId] });
      }
      // Invalidate student completions so dashboard refreshes
      if (studentId) {
        queryClient.invalidateQueries({ queryKey: ["/api/students", studentId, "completions"] });
        // Also invalidate the specific cohort completions query used by dashboard
        queryClient.invalidateQueries({ queryKey: ["/api/students", studentId, "completions", "*"] });
      }
      toast({
        title: "Success",
        description: pcrId ? "PCR updated successfully" : "PCR created successfully",
      });
      // Navigate back to the shift detail modal to show the submitted PCR
      setLocation(`/student-my-shifts?shiftId=${shiftId}&openModal=true`);
    },
    onError: (error: Error) => {
      toast({
        title: "PCR Not Saved",
        description: errorMessage(error),
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: any) => {
    submitMutation.mutate(data);
  };

  const handleCancel = () => {
    // Navigate back to the shift detail modal to maintain context
    setLocation(`/student-my-shifts?shiftId=${shiftId}&openModal=true`);
  };

  if (!user) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600">Authentication Required</h1>
          <p className="text-muted-foreground mt-2">
            Please log in to access the PCR form.
          </p>
          <button 
            onClick={() => setLocation("/login-portal")}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  if (!shiftId) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600">Error</h1>
          <p className="text-muted-foreground mt-2">
            No shift ID provided. Please return to your shifts and try again.
          </p>
          <button 
            onClick={() => setLocation("/student-my-shifts")}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Back to My Shifts
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">
          {pcrId ? "Edit" : "New"} Patient Care Report
        </h1>
        {shift && (
          <p className="text-muted-foreground">
            {shift.title} • {shift.location}
          </p>
        )}
      </div>
      <PCRForm 
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        initialData={existingPCR}
        isSubmitting={submitMutation.isPending}
      />
    </div>
  );
}