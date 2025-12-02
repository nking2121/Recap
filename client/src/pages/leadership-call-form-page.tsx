import { useLocation } from "wouter";
import { LeadershipCallForm } from "@/components/forms/leadership-call-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, ClipboardCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LeadershipCallFormPage() {
  const [, setLocation] = useLocation();

  const handleFormSubmit = () => {
    // Redirect back to student portal or shift details
    setLocation("/student");
  };

  const handleCancel = () => {
    setLocation("/student");
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto py-8 px-4">
        {/* Header */}
        <Card className="mb-6">
          <CardHeader className="bg-blue-600 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ClipboardCheck className="w-8 h-8" />
                <div>
                  <CardTitle className="text-2xl">Leadership Call Evaluation</CardTitle>
                  <p className="text-blue-100">
                    CoAEMSP Leadership Competency Assessment for Paramedic Students
                  </p>
                </div>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setLocation("/student")}
                className="text-white hover:bg-blue-700"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </div>
          </CardHeader>
        </Card>

        {/* Leadership Call Form */}
        <LeadershipCallForm
          onSubmit={handleFormSubmit}
          onCancel={handleCancel}
        />
      </div>
    </div>
  );
}