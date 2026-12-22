import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

// Every section bar is the same gray with a navy edge; the names stay so callers needn't change
const NAVY_BAR = "border-[#13294b] bg-slate-100 text-[#13294b]";
export const SECTION_COLORS = { green: NAVY_BAR, blue: NAVY_BAR, purple: NAVY_BAR, orange: NAVY_BAR };

/** The bar that starts each section of a shift, with the section's button on its right */
export function SectionBar({ icon: Icon, title, color, children }: {
  icon: LucideIcon;
  title: string;
  color: keyof typeof SECTION_COLORS;
  children?: ReactNode;
}) {
  return (
    <div className={`mb-3 flex min-h-[3.25rem] flex-wrap items-center justify-between gap-2 rounded-lg border-l-4 px-4 py-2 ${SECTION_COLORS[color]}`}>
      <h4 className="flex items-center gap-2 font-semibold"><Icon className="h-5 w-5 shrink-0" />{title}</h4>
      {children}
    </div>
  );
}
