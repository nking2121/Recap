import { CheckCircle, XCircle } from "lucide-react";

const OUTCOMES = [
  { successful: true, label: "Successful", icon: CheckCircle, chosen: "border-green-500 bg-green-50 text-green-700" },
  { successful: false, label: "Unsuccessful", icon: XCircle, chosen: "border-red-500 bg-red-50 text-red-700" },
];

/** Whether an attempt at a skill was successful. Only successful attempts count toward a student's totals. */
export function OutcomeChoice({ value, onChange }: { value: boolean | undefined; onChange: (successful: boolean) => void }) {
  return (
    <div className="flex gap-3" role="radiogroup" aria-label="Outcome">
      {OUTCOMES.map(({ successful, label, icon: Icon, chosen }) => (
        <button
          key={label}
          type="button"
          role="radio"
          aria-checked={value === successful}
          onClick={() => onChange(successful)}
          className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg border-2 font-medium transition-colors ${
            value === successful ? chosen : "border-gray-200 hover:border-gray-300"
          }`}
        >
          <Icon className="h-5 w-5" />
          {label}
        </button>
      ))}
    </div>
  );
}
