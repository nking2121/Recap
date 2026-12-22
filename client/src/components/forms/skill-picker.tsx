import { useState } from "react";
import { Check, Droplet, HeartPulse, Pill, Plus, Search, Wind, type LucideIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { SHIFT_SKILL_GROUPS, SHIFT_SKILLS, type ShiftSkill, type ShiftSkillGroup } from "@shared/shiftSkills";

const GROUP_STYLES: Record<ShiftSkillGroup, { icon: LucideIcon; tint: string; open: string; hover: string }> = {
  "Cardiac Skills": { icon: HeartPulse, tint: "bg-rose-100 text-rose-600", open: "border-rose-300 bg-rose-50 text-rose-900", hover: "hover:border-rose-300" },
  "Airway Skills": { icon: Wind, tint: "bg-slate-100 text-navy-800", open: "border-slate-300 bg-slate-50 text-navy-950", hover: "hover:border-slate-300" },
  "IV/IO/Blood Draw Skills": { icon: Droplet, tint: "bg-slate-100 text-navy-800", open: "border-slate-300 bg-slate-50 text-navy-950", hover: "hover:border-slate-300" },
  "Medications": { icon: Pill, tint: "bg-amber-100 text-amber-600", open: "border-amber-300 bg-amber-50 text-amber-900", hover: "hover:border-amber-300" },
};

/** Every shift skill as a button, one category at a time or by searching all of them */
export function SkillPicker({ onPick, selected, counts = {} }: {
  onPick: (skill: ShiftSkill) => void;
  /** Value of the chosen skill, where only one can be */
  selected?: string;
  /** How many times each skill has been added, by its label */
  counts?: Record<string, number>;
}) {
  const [group, setGroup] = useState<ShiftSkillGroup>(
    SHIFT_SKILLS.find(skill => skill.value === selected)?.group ?? SHIFT_SKILL_GROUPS[0],
  );
  const [search, setSearch] = useState("");
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const isSearching = words.length > 0;
  const shown = SHIFT_SKILLS.filter(skill => isSearching
    ? words.every(word => `${skill.label} ${skill.group}`.toLowerCase().includes(word))
    : skill.group === group);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SHIFT_SKILL_GROUPS.map(name => {
          const { icon: Icon, tint, open, hover } = GROUP_STYLES[name];
          const isOpen = !isSearching && name === group;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={isOpen}
              onClick={() => { setGroup(name); setSearch(""); }}
              className={`flex flex-col items-center gap-2 rounded-xl border px-2 py-3 text-sm font-medium transition-all ${
                isOpen ? `${open} shadow-sm` : `border-gray-200 bg-white text-gray-600 ${hover}`
              }`}
            >
              <span className={`flex h-10 w-10 items-center justify-center rounded-full ${tint}`}><Icon className="h-5 w-5" /></span>
              {name.replace(" Skills", "")}
            </button>
          );
        })}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Search skills"
          className="rounded-full bg-white pl-9"
          placeholder="Search all skills..."
          value={search}
          onChange={event => setSearch(event.target.value)}
          // Enter would otherwise submit the whole form
          onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }}
        />
      </div>

      {shown.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No skills match "{search}"</p>}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {shown.map(skill => {
          const { tint, hover } = GROUP_STYLES[skill.group];
          const count = counts[skill.label] ?? 0;
          const isOn = count > 0 || selected === skill.value;
          const Icon = isOn ? Check : Plus;
          return (
            <button
              key={skill.value}
              type="button"
              aria-pressed={selected === undefined ? undefined : selected === skill.value}
              onClick={() => onPick(skill)}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition-all hover:shadow-sm ${
                isOn ? "border-green-300 bg-green-50 text-green-900" : `border-gray-200 bg-white text-gray-800 ${hover}`
              }`}
            >
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${isOn ? "bg-green-600 text-white" : tint}`}>
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">{skill.label}</span>
              {count > 0 && <span className="shrink-0 text-xs text-green-700">{count} added</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
