import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { SECTION_COLORS } from "@/components/shifts/section-bar";

/** The colored page behind every form (dark) and dashboard (soft blue-gray). It shows at the sides and between the sections. */
export function ColorPage({ title, description, media, action, dashboard, children }: {
  title: ReactNode;
  description?: ReactNode;
  /** A picture shown before the title */
  media?: ReactNode;
  /** A button shown across from the title */
  action?: ReactNode;
  /** Dashboards are softer and use the whole width. Forms are dark, and narrower so they are easier to read. */
  dashboard?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={`min-h-screen px-4 py-8 ${dashboard ? "bg-slate-300" : "bg-slate-800"}`}>
      <div className={`mx-auto space-y-6 ${dashboard ? "max-w-7xl" : "max-w-4xl"}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            {media}
            <div>
              <h1 className={`text-2xl font-bold ${dashboard ? "text-slate-900" : "text-white"}`}>{title}</h1>
              {description && <div className={dashboard ? "text-slate-700" : "text-slate-300"}>{description}</div>}
            </div>
          </div>
          {action}
        </div>
        {children}
      </div>
    </div>
  );
}

/** One card of the page, with a colored header */
export function PageSection({ id, icon: Icon, title, hint, badge, required, color, className = "", children }: {
  id?: string;
  icon: LucideIcon;
  title: string;
  hint?: string;
  /** Shown at the right of the header */
  badge?: ReactNode;
  required?: boolean;
  color: keyof typeof SECTION_COLORS;
  /** For the part under the header */
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="h-full overflow-hidden rounded-xl bg-card shadow-lg">
      <div className={`flex items-center gap-3 border-l-8 px-5 py-3 ${SECTION_COLORS[color]}`}>
        <Icon className="h-6 w-6 shrink-0" />
        <div className="flex-1">
          <h2 className="text-lg font-semibold leading-tight">
            {title}{required && <span className="text-destructive"> *</span>}
          </h2>
          {hint && <p className="text-sm opacity-80">{hint}</p>}
        </div>
        {badge}
      </div>
      <div className={`p-5 ${className}`}>{children}</div>
    </section>
  );
}

const STAT_COLORS = {
  green: { edge: "border-green-600", icon: "bg-green-100 text-green-600" },
  blue: { edge: "border-blue-600", icon: "bg-blue-100 text-blue-600" },
  purple: { edge: "border-purple-600", icon: "bg-purple-100 text-purple-600" },
  orange: { edge: "border-orange-600", icon: "bg-orange-100 text-orange-600" },
};

/** One large number on a dashboard */
export function StatCard({ icon: Icon, label, value, color, children }: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  color: keyof typeof STAT_COLORS;
  children?: ReactNode;
}) {
  return (
    <div className={`flex items-start justify-between gap-3 rounded-xl border-l-8 bg-card p-5 shadow-lg ${STAT_COLORS[color].edge}`}>
      <div>
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <p className="text-4xl font-bold">{value}</p>
        {children}
      </div>
      <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${STAT_COLORS[color].icon}`}><Icon className="h-6 w-6" /></div>
    </div>
  );
}
