import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { SECTION_COLORS } from "@/components/shifts/section-bar";
import { NavySection, NavyStatCard } from "@/components/layout/navy-theme";

/** For pages laid out by hand: the same background, width and title as a ColorPage dashboard */
export const PAGE = "min-h-screen space-y-6 bg-slate-300 px-4 py-8 [&>*]:mx-auto [&>*]:max-w-7xl";
export const PAGE_TITLE = "text-2xl font-bold text-slate-900";
export const PAGE_HINT = "text-slate-700";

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

/** One card of the page: a gray header with the title on a navy tab. The color is no longer used. */
export function PageSection({ color: _color, ...props }: {
  id?: string;
  icon: LucideIcon;
  title: string;
  hint?: string;
  /** Shown at the right of the header */
  badge?: ReactNode;
  required?: boolean;
  color?: keyof typeof SECTION_COLORS;
  /** For the part under the header */
  className?: string;
  children: ReactNode;
}) {
  return <NavySection {...props} />;
}

/** One large number on a dashboard, on a navy card. The color is no longer used. */
export function StatCard({ color: _color, ...props }: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  color?: string;
  href?: string;
  children?: ReactNode;
}) {
  return <NavyStatCard {...props} />;
}
