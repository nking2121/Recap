import JSZip from "jszip";

// Fills an official Excel form without disturbing anything else in it. The XML is edited directly
// because spreadsheet libraries drop the forms' charts when they save.

export type CellValue = string | number | null;
export type Cells = Record<string, CellValue>;
/** Values to write, by tab name. null and "" leave the form's cell alone. */
export type FormInputs = Record<string, Cells>;

const DIV0 = "#DIV/0!";
const CELL = /<c r="([A-Z]+)(\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;

const escapeXml = (s: string) =>
  s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const unescapeXml = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const styleOf = (attrs: string) => attrs.match(/ s="\d+"/)?.[0] ?? "";

const columnNumber = (letters: string) =>
  letters.split("").reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0);
function columnLetters(column: number): string {
  let letters = "";
  for (; column > 0; column = Math.floor((column - 1) / 26)) letters = String.fromCharCode(65 + ((column - 1) % 26)) + letters;
  return letters;
}

/** Writes one cell, keeping its style. Throws if the cell is missing or holds one of the form's formulas. */
function writeCell(xml: string, ref: string, value: CellValue): string {
  let found = false;
  const result = xml.replace(
    new RegExp(`<c r="${ref}"([^>]*?)(?:/>|>([\\s\\S]*?)</c>)`),
    (_match, attrs: string, body = "") => {
      found = true;
      if (body.includes("<f")) throw new Error(`State form cell ${ref} is a formula`);
      const style = styleOf(attrs);
      if (value === null) return `<c r="${ref}"${style}/>`;
      return typeof value === "number"
        ? `<c r="${ref}"${style}><v>${value}</v></c>`
        : `<c r="${ref}"${style} t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
    },
  );
  if (!found) throw new Error(`State form has no cell ${ref}`);
  return result;
}

/** Works out the formulas these forms use: SUM, MIN, division and references to other cells. */
class FormCalculator {
  private values = new Map<string, CellValue>();
  private formulas = new Map<string, string>();

  constructor(sheets: Map<string, string>) {
    sheets.forEach((xml, sheet) => {
      const shared = new Map<string, { formula: string; column: number; row: number }>();
      for (const [, column, row, attrs, body = ""] of Array.from(xml.matchAll(CELL))) {
        const key = `${sheet}!${column}${row}`;
        const f = body.match(/<f([^>]*?)(?:\/>|>([\s\S]*?)<\/f>)/);
        if (f) {
          const index = f[1].match(/ si="(\d+)"/)?.[1];
          if (f[2]) {
            const formula = unescapeXml(f[2]);
            this.formulas.set(key, formula);
            if (index) shared.set(index, { formula, column: columnNumber(column), row: Number(row) });
          } else {
            // A shared formula is stored once and shifts with the cell that uses it
            const source = index && shared.get(index);
            if (!source) throw new Error(`Cannot read the state form formula in ${key}`);
            this.formulas.set(key, source.formula.replace(/('[^']*'!)?\b([A-Z]{1,2})(\d+)\b/g, (_m, tab = "", c, r) =>
              `${tab}${columnLetters(columnNumber(c) + columnNumber(column) - source.column)}${Number(r) + Number(row) - source.row}`));
          }
        } else if (attrs.includes('t="inlineStr"')) {
          this.values.set(key, unescapeXml(body.match(/<t[^>]*>([\s\S]*?)<\/t>/)?.[1] ?? ""));
        } else if (!/ t="(s|str|b|e)"/.test(attrs)) {
          const v = body.match(/<v>([\s\S]*?)<\/v>/)?.[1];
          if (v) this.values.set(key, Number(v));
        }
      }
    });
  }

  cell(sheet: string, ref: string): CellValue {
    const key = `${sheet}!${ref}`;
    const formula = this.formulas.get(key);
    if (formula !== undefined && !this.values.has(key)) {
      this.values.set(key, this.evaluate(formula, sheet) ?? 0); // Excel shows a reference to a blank cell as 0
    }
    return this.values.get(key) ?? null;
  }

  range(sheet: string, first: string, last = first): CellValue[] {
    const [, c1, r1] = first.match(/^([A-Z]+)(\d+)$/)!;
    const [, c2, r2] = last.match(/^([A-Z]+)(\d+)$/)!;
    const result: CellValue[] = [];
    for (let row = Number(r1); row <= Number(r2); row++) {
      for (let column = columnNumber(c1); column <= columnNumber(c2); column++) {
        result.push(this.cell(sheet, `${columnLetters(column)}${row}`));
      }
    }
    return result;
  }

  private evaluate(formula: string, sheet: string): CellValue {
    let rest = formula.replace(/\$/g, "");
    const take = (pattern: RegExp) => {
      const match = rest.match(pattern);
      if (match) rest = rest.slice(match[0].length);
      return match;
    };
    const expect = (pattern: RegExp) => {
      const match = take(pattern);
      if (!match) throw new Error(`Cannot work out the state form formula "${formula}"`);
      return match;
    };
    const term = (): CellValue[] => {
      take(/^\+/);
      const call = take(/^(SUM|MIN)\(/);
      if (call) {
        const args = division();
        while (take(/^,/)) args.push(...division());
        expect(/^\)/);
        if (args.includes(DIV0)) return [DIV0];
        const numbers = args.filter((v): v is number => typeof v === "number");
        return [call[1] === "SUM" ? numbers.reduce((a, b) => a + b, 0) : Math.min(...numbers)];
      }
      if (take(/^\(/)) {
        const inner = division();
        expect(/^\)/);
        return inner;
      }
      const number = take(/^\d+(\.\d+)?/);
      if (number) return [Number(number[0])];
      const [, tab, first, last] = expect(/^(?:'([^']*)'!)?([A-Z]+\d+)(?::([A-Z]+\d+))?/);
      return this.range(tab ?? sheet, first, last);
    };
    const division = (): CellValue[] => {
      let result = term();
      while (take(/^\//)) {
        const divisor = Number(term()[0] ?? 0);
        result = [divisor ? Number(result[0] ?? 0) / divisor : DIV0];
      }
      return result;
    };
    const [value] = division();
    if (rest) throw new Error(`Cannot work out the state form formula "${formula}"`);
    return value;
  }
}

/**
 * Returns a copy of the form with the inputs filled in. Formula results and chart values are saved too:
 * Excel recalculates once editing is enabled, but Protected View and previews only show what is saved.
 * @param clear cells holding leftover sample entries that must not reach a student's form
 */
export async function fillOfficialForm(template: Buffer, inputs: FormInputs, clear: Record<string, string[]> = {}): Promise<Buffer> {
  const zip = await JSZip.loadAsync(template);
  const read = async (file: string) => {
    const entry = zip.file(file);
    if (!entry) throw new Error(`State form is missing ${file}`);
    return entry.async("string");
  };

  const workbook = await read("xl/workbook.xml");
  const relationships = await read("xl/_rels/workbook.xml.rels");
  const files = new Map<string, string>();
  const sheets = new Map<string, string>();
  for (const [tag] of Array.from(workbook.matchAll(/<sheet [^>]*>/g))) {
    const name = unescapeXml(tag.match(/ name="([^"]*)"/)![1]);
    const id = tag.match(/ r:id="([^"]*)"/)![1];
    const relationship = Array.from(relationships.matchAll(/<Relationship [^>]*>/g)).find(([r]) => r.includes(` Id="${id}"`))![0];
    const file = `xl/${relationship.match(/ Target="(?:\/xl\/)?([^"]*)"/)![1]}`;
    files.set(name, file);
    sheets.set(name, await read(file));
  }

  const sheetXml = (tab: string) => {
    const xml = sheets.get(tab);
    if (xml === undefined) throw new Error(`State form has no tab named ${tab}`);
    return xml;
  };
  for (const [tab, refs] of Object.entries(clear)) {
    for (const ref of refs) sheets.set(tab, writeCell(sheetXml(tab), ref, null));
  }
  for (const [tab, cells] of Object.entries(inputs)) {
    for (const [ref, value] of Object.entries(cells)) {
      if (value !== null && value !== "") sheets.set(tab, writeCell(sheetXml(tab), ref, value));
    }
  }

  const calculator = new FormCalculator(sheets);
  sheets.forEach((xml, tab) => {
    zip.file(files.get(tab)!, xml.replace(CELL, (cell, column, row, attrs, body = "") => {
      const formula = body.match(/<f[^>]*\/>|<f[\s\S]*?<\/f>/)?.[0];
      if (!formula) return cell;
      const value = calculator.cell(tab, `${column}${row}`)!;
      const type = value === DIV0 ? ' t="e"' : typeof value === "string" ? ' t="str"' : "";
      const saved = typeof value === "string" ? escapeXml(value) : value;
      return `<c r="${column}${row}"${styleOf(attrs)}${type}>${formula}<v>${saved}</v></c>`;
    }));
  });

  for (const file of Object.keys(zip.files).filter(f => /^xl\/charts\/chart\d+\.xml$/.test(f))) {
    const xml = await read(file);
    zip.file(file, xml.replace(
      /<c:f>([^<]*)<\/c:f>\s*<c:numCache(?:\/>|>[\s\S]*?<\/c:numCache>)/g,
      (_match, reference: string) => {
        const [, tab, first, last] = unescapeXml(reference).replace(/\$/g, "").match(/^'?(.*?)'?!([A-Z]+\d+)(?::([A-Z]+\d+))?$/)!;
        const values = calculator.range(tab, first, last);
        const points = values.map((v, i) => typeof v === "number" ? `<c:pt idx="${i}"><c:v>${v}</c:v></c:pt>` : "").join("");
        return `<c:f>${reference}</c:f><c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="${values.length}"/>${points}</c:numCache>`;
      }));
  }

  zip.file("xl/workbook.xml", workbook.replace(/<calcPr([^>]*?)\/>/, '<calcPr$1 fullCalcOnLoad="1"/>'));
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}
