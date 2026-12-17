import { ColorPage } from "@/components/layout/color-page";
import SiteEvaluationForm from "@/components/forms/site-evaluation-form";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function SiteEvaluation() {
  return (
    <ColorPage
      title="Site Evaluation"
      description="Help us improve clinical sites by giving honest feedback about your experience"
      action={
        <Link href="/">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>
      }
    >
      <SiteEvaluationForm />
    </ColorPage>
  );
}