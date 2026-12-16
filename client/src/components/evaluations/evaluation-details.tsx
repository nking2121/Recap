import { CheckCircle, Minus, XCircle } from "lucide-react";
import { CLINICAL_AREAS, CLINICAL_RATINGS, CONDUCT_AREAS, PUNCTUALITY_STATEMENT } from "@shared/preceptorEvaluation";

const RATING_COLORS: Record<number, string> = {
  1: "bg-gray-100 text-gray-700",
  2: "bg-amber-100 text-amber-800",
  3: "bg-green-100 text-green-800",
};

function Statement({ label, value }: { label: string; value: boolean | null }) {
  return (
    <div className="flex items-start gap-2 text-sm">
      {value === true ? <CheckCircle className="h-4 w-4 mt-0.5 text-green-600 shrink-0" />
        : value === false ? <XCircle className="h-4 w-4 mt-0.5 text-red-500 shrink-0" />
        : <Minus className="h-4 w-4 mt-0.5 text-gray-400 shrink-0" />}
      <span className="flex-1">{label}</span>
      <span className="text-muted-foreground">{value === true ? "True" : value === false ? "False" : "Not answered"}</span>
    </div>
  );
}

const heading = "text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2";

/** A preceptor's answers, as shown to admins and, once reviewed, to the student */
export function EvaluationDetails({ evaluation }: { evaluation: any }) {
  const comments = [
    ["Strengths", evaluation.strengths],
    ["Areas for Improvement", evaluation.areasForImprovement],
    ["Additional Comments", evaluation.additionalComments],
  ].filter(([, text]) => text);

  return (
    <div className="space-y-5">
      <div>
        <h4 className={heading}>Punctuality</h4>
        <Statement label={PUNCTUALITY_STATEMENT} value={evaluation.punctualityComplete} />
      </div>
      <div>
        <h4 className={heading}>Clinical Performance</h4>
        <div className="space-y-2">
          {CLINICAL_AREAS.map(area => {
            const rating = CLINICAL_RATINGS.find(r => r.value === evaluation[area.name]);
            return (
              <div key={area.name} className="flex items-center justify-between gap-3 text-sm">
                <span>{area.label}</span>
                <span className={`px-2 py-0.5 rounded text-xs font-medium whitespace-nowrap ${rating ? RATING_COLORS[rating.value] : "text-muted-foreground"}`}>
                  {rating?.label ?? "Not answered"}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <div>
        <h4 className={heading}>Professional Conduct</h4>
        <div className="space-y-2">
          {CONDUCT_AREAS.map(area => <Statement key={area.name} label={area.label} value={evaluation[area.name]} />)}
        </div>
      </div>
      {comments.map(([title, text]) => (
        <div key={title}>
          <h4 className={heading}>{title}</h4>
          <p className="text-sm whitespace-pre-wrap bg-muted rounded p-3">{text}</p>
        </div>
      ))}
    </div>
  );
}
