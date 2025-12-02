import SiteEvaluationForm from "@/components/forms/site-evaluation-form";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function SiteEvaluation() {
  return (
    <div className="container mx-auto py-6 px-4">
      <div className="mb-6">
        <Link href="/student-portal">
          <Button variant="outline" className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>
        

      </div>

      <SiteEvaluationForm />
    </div>
  );
}