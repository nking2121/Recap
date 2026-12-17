import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export const SECTION_COLORS = {
  green: "border-green-600 bg-green-100 text-green-900",
  blue: "border-blue-600 bg-blue-100 text-blue-900",
  purple: "border-purple-600 bg-purple-100 text-purple-900",
  orange: "border-orange-600 bg-orange-100 text-orange-900",
};

/** The colored bar that starts each section of a shift, with the section's button on its right */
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
