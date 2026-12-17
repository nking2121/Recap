import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { SECTION_COLORS } from "@/components/shifts/section-bar";

/** The dark page behind every form. Its sections are white cards, so the dark shows at the sides and between them. */
export function FormPage({ title, description, action, children }: {
  title: ReactNode;
  description?: ReactNode;
  /** A button shown across from the title */
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-800 px-4 py-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white">{title}</h1>
            {description && <div className="text-slate-300">{description}</div>}
          </div>
          {action}
        </div>
        {children}
      </div>
    </div>
  );
}

/** One white card of a form, with a colored header */
export function FormSection({ id, icon: Icon, title, hint, required, color, className = "", children }: {
  id?: string;
  icon: LucideIcon;
  title: string;
  hint?: string;
  required?: boolean;
  color: keyof typeof SECTION_COLORS;
  /** For the part under the header */
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="overflow-hidden rounded-xl bg-card shadow-lg">
      <div className={`flex items-center gap-3 border-l-8 px-5 py-3 ${SECTION_COLORS[color]}`}>
        <Icon className="h-6 w-6 shrink-0" />
        <div>
          <h2 className="text-lg font-semibold leading-tight">
            {title}{required && <span className="text-destructive"> *</span>}
          </h2>
          {hint && <p className="text-sm opacity-80">{hint}</p>}
        </div>
      </div>
      <div className={`p-5 ${className}`}>{children}</div>
    </section>
  );
}
