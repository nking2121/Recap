import { useState, type ReactNode } from "react";
import { CheckCircle2, ChevronDown, type LucideIcon } from "lucide-react";
import { Link } from "wouter";

/** The navy of the stat cards and section headings */
export const NAVY = "#13294b";

/** One card of the page: a gray header with the title on a navy tab */
export function NavySection({ id, icon: Icon, title, hint, badge, required, collapsible, defaultOpen = true, className = "", children }: {
  id?: string;
  /** Click the header to show or hide the section */
  collapsible?: boolean;
  /** Whether a collapsible section starts open */
  defaultOpen?: boolean;
  icon: LucideIcon;
  title: string;
  hint?: ReactNode;
  /** Marks a section the form can't be sent without */
  required?: boolean;
  /** Shown at the right of the header */
  badge?: ReactNode;
  /** For the part under the header */
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const showing = !collapsible || open;
  return (
    <section id={id} className="h-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-md">
      <div
        className={`flex items-center gap-4 bg-slate-100 pr-4 ${showing ? "border-b border-slate-200" : ""} ${collapsible ? "cursor-pointer select-none hover:bg-slate-200" : ""}`}
        {...(collapsible && {
          role: "button",
          tabIndex: 0,
          "aria-expanded": open,
          onClick: () => setOpen(!open),
          onKeyDown: (event: React.KeyboardEvent) => {
            if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setOpen(!open); }
          },
        })}
      >
        <div
          className="flex items-center gap-2.5 py-2.5 pl-5 pr-10 text-white [clip-path:polygon(0_0,100%_0,calc(100%_-_1.25rem)_100%,0_100%)]"
          style={{ backgroundColor: NAVY }}
        >
          <Icon className="h-5 w-5 shrink-0" />
          <h2 className="text-base font-bold uppercase leading-tight tracking-wide">
            {title}{required && <span className="text-red-400"> *</span>}
          </h2>
        </div>
        <div className="flex-1" />
        {badge}
        {collapsible && <ChevronDown className={`h-5 w-5 shrink-0 text-slate-600 transition-transform ${open ? "rotate-180" : ""}`} />}
      </div>
      {showing && (
        <div className={`p-5 ${className}`}>
          {hint && <p className="text-sm text-slate-500">{hint}</p>}
          {children}
        </div>
      )}
    </section>
  );
}

/** The "5 of 10 met" tag at the right of a section header */
export function CountTag({ children }: { children: ReactNode }) {
  return (
    <span className="shrink-0 rounded-md border-2 bg-white px-2.5 py-0.5 text-xs font-bold" style={{ borderColor: NAVY, color: NAVY }}>
      {children}
    </span>
  );
}

/** One large number on a dashboard, on a navy card; with href the whole card is a link */
export function NavyStatCard({ icon: Icon, label, value, href, children }: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  href?: string;
  children?: ReactNode;
}) {
  const card = (
    <div
      className={`h-full rounded-xl p-5 text-white shadow-lg ${href ? "transition hover:-translate-y-0.5 hover:shadow-xl hover:brightness-125" : ""}`}
      style={{ backgroundColor: NAVY }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-300">{label}</p>
          <p className="text-4xl font-bold">{value}</p>
        </div>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10">
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {children}
    </div>
  );
  return href ? <Link href={href} className="block h-full">{card}</Link> : card;
}

/** Progress toward a requirement */
export function RequirementBar({ done, required }: { done: number; required: number }) {
  const percent = required > 0 ? Math.min(100, (done / required) * 100) : 0;
  return (
    <div
      className="h-2 overflow-hidden rounded-full bg-slate-200"
      role="progressbar" aria-valuemin={0} aria-valuemax={required} aria-valuenow={done}
    >
      <div className="h-full rounded-full" style={{ width: `${percent}%`, backgroundColor: NAVY }} />
    </div>
  );
}

/** The green check shown before a met requirement */
export function MetCheck() {
  return <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" aria-label="Met" />;
}

/** Tabs on a white bar; the open one is underlined in red */
export const NAVY_TABS_LIST = "flex h-auto w-full flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1.5 shadow-md";
export const NAVY_TAB = "min-w-[9rem] flex-1 gap-2 rounded-none border-b-[3px] border-transparent bg-transparent py-2.5 text-slate-600 hover:text-slate-900 data-[state=active]:border-red-600 data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-slate-900 data-[state=active]:shadow-none";

/** The main button of a form on the dark form background, where navy would disappear */
export const SUBMIT_ON_DARK = "bg-green-600 text-white shadow-lg hover:bg-green-700";
