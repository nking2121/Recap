// Compares every list in shared/stateForms.ts, item by item and in order, with the state's own Excel files.
// The state's typos (and a few wording choices) below are changed in RECAP on purpose.
// Run: npx tsx scripts/check-state-forms.ts
import { readFileSync } from "fs";
import JSZip from "jszip";
import { getStateForm, type SectionId } from "../shared/stateForms";
import { COURSE_TYPES } from "../shared/schema";

type CourseType = (typeof COURSE_TYPES)[number];
/** tab, columns that can hold the label (first one filled wins), first and last row */
type Range = [tab: string, columns: string, first: number, last: number];

const paramedic = (labs: string, lastSkill: number, lab: [number, number], sims: number, extra: [number, number]): Partial<Record<SectionId, Range[]>> => ({
  hours: [["PMDC File Review", "A", 21, 25]],
  teamLeads: [["PMDC File Review", "A", 32, 32]],
  ages: [["PMDC File Review", "BA", 39, 48]],
  pathology: [["PMDC File Review", "A", 54, 63]],
  skills: [["PMDC File Review", "K", 21, lastSkill]],
  labSkills: [[labs, "B", ...lab]],
  simulations: [[labs, "B", sims, sims + 17]],
  additional: [[labs, "B", ...extra]],
});
const aemt = (tab: string, skills: [number, number], scenarios: [string, number]): Partial<Record<SectionId, Range[]>> => ({
  hours: [[tab, "A", 20, 24]],
  ages: [[tab, "A", 34, 37]],
  pathology: [[tab, "A", 43, 51]],
  skills: [[tab, "K", ...skills]],
  labSkills: [["AEMT Required Labs", "B", 23, 34]],
  simulations: [[tab, scenarios[0], scenarios[1], scenarios[1] + 8]],
  additional: [["AEMT Required Labs", "B", 47, 63]],
});
const combo = aemt("EMT & AEMT File Review", [20, 38], ["B", 57]);

const FORMS: Record<CourseType, { file: string; sections: Partial<Record<SectionId, Range[]>> }> = {
  "2023 EMT": {
    file: "2023-emt.xlsx",
    sections: {
      hours: [["EMT File Review", "A", 21, 24]],
      ages: [["EMT File Review", "A", 32, 35]],
      skills: [["EMT File Review", "J", 21, 23]],
      labSkills: [["EMT Required Labs", "A", 23, 57]],
      simulations: [["EMT File Review", "K", 29, 37]],
      optional: [["EMT Optional Labs", "B", 20, 117]],
    },
  },
  "2023 AEMT": { file: "2023-aemt.xlsx", sections: aemt("AEMT File Review", [20, 36], ["L", 47]) },
  "2024 EMT/AEMT Combo": {
    file: "2024-emt-aemt.xlsx",
    sections: { ...combo, labSkills: [["EMT Required Labs", "A", 23, 57], ...combo.labSkills!] },
  },
  "2023 Paramedic": { file: "2023-paramedic.xlsx", sections: paramedic("PMCD Required Labs", 37, [23, 37], 48, [75, 90]) },
  "2024 AEMT/Paramedic Combo": {
    file: "2024-aemt-paramedic.xlsx",
    sections: paramedic("PMCD & AEMT Required Labs", 42, [23, 43], 54, [81, 102]),
  },
};

const decode = (xml: string) => xml.replace(/<[^>]+>/g, "")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

async function readLabels(file: string) {
  const zip = await JSZip.loadAsync(readFileSync(`server/templates/state-forms/${file}`));
  const read = (path: string) => zip.file(path)!.async("string");
  const strings = Array.from((await read("xl/sharedStrings.xml")).matchAll(/<si>([\s\S]*?)<\/si>/g), m => decode(m[1]));
  const links = await read("xl/_rels/workbook.xml.rels");
  const tabs = new Map<string, Map<string, string>>();
  for (const [tag] of Array.from((await read("xl/workbook.xml")).matchAll(/<sheet [^>]*>/g))) {
    const link = links.match(new RegExp(`<Relationship [^>]*Id="${tag.match(/r:id="([^"]*)"/)![1]}"[^>]*>`))![0];
    const xml = await read(`xl/${link.match(/Target="([^"]*)"/)![1].replace(/^\/xl\//, "")}`);
    const cells = new Map<string, string>();
    for (const [, ref, index] of Array.from(xml.matchAll(/<c r="([A-Z]+\d+)"[^>]*t="s"[^>]*><v>(\d+)<\/v>/g))) {
      cells.set(ref, strings[Number(index)]);
    }
    tabs.set(decode(tag.match(/name="([^"]*)"/)![1]), cells);
  }
  return tabs;
}

const CORRECTIONS: [printed: string, corrected: string][] = [
  ["Physicial", "Physical"],
  ["Acquistion", "Acquisition"],
  ["Nalaxone", "Naloxone"],
  ["Inserting a NPA", "Inserting an NPA"],
  ["1month", "1 month"],
  // Wording choices rather than typos
  ["Medical Neuro Patho/Complaint", "Neuro Patho/Complaint"],
];
const corrected = (label: string) => CORRECTIONS.reduce((text, [from, to]) => text.replace(from, to), label);

// Footnote markers such as "(2)(5)" and a trailing "*" point at notes printed elsewhere on the form
const withoutFootnotes = (label: string) =>
  label.replace(/\s+/g, " ").trim().replace(/(\s*\(\d\))+$/, "").replace(/\s*\*$/, "");

async function main() {
  let checked = 0;
  let problems = 0;
  for (const courseType of COURSE_TYPES) {
    const { file, sections } = FORMS[courseType];
    const tabs = await readLabels(file);
    const form = getStateForm({ type: "", courseType });
    for (const section of form.sections) {
      const printed = (sections[section.id] ?? []).flatMap(([tab, columns, first, last]) =>
        Array.from({ length: last - first + 1 }, (_, i) => {
          const column = columns.split("").find(c => tabs.get(tab)!.has(`${c}${first + i}`));
          return column ? corrected(withoutFootnotes(tabs.get(tab)!.get(`${column}${first + i}`)!)) : "(blank)";
        }));
      const ours = section.items.filter(item => !item.program && !item.printedIn).map(item => item.label);
      // Items RECAP shows in another section must still be printed here; the rest are compared in order
      for (const moved of form.sections.flatMap(other => other.items).filter(item => item.printedIn === section.id)) {
        checked++;
        const at = printed.indexOf(moved.label);
        if (at < 0) {
          problems++;
          console.log(`${courseType}, ${section.title}: RECAP shows "${moved.label}" elsewhere, but the form doesn't print it here`);
        } else {
          printed.splice(at, 1);
        }
      }
      for (let i = 0; i < Math.max(printed.length, ours.length); i++) {
        checked++;
        if (printed[i] !== ours[i]) {
          problems++;
          console.log(`${courseType}, ${section.title}: the form says "${printed[i]}", RECAP says "${ours[i]}"`);
        }
      }
    }
  }
  console.log(`${checked} items checked, ${problems} different`);
  process.exit(problems ? 1 : 0);
}

main();
