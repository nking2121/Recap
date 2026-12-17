import { useLocation } from "wouter";
import { LeadershipCallForm } from "@/components/forms/leadership-call-form";
import { ColorPage } from "@/components/layout/color-page";
import { ArrowLeft } from "lucide-react";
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
    <ColorPage
      title="Leadership Call Evaluation"
      description="CoAEMSP Leadership Competency Assessment for Paramedic Students"
      action={
        <Button variant="outline" onClick={handleCancel}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>
      }
    >
      <LeadershipCallForm onSubmit={handleFormSubmit} onCancel={handleCancel} />
    </ColorPage>
  );
}
