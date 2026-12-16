// Credits every PCR and isolated skill already documented, the way new ones are credited.
// Run once per database, after migration 041: npx tsx scripts/credit-shift-documentation.ts
// Running it again changes nothing.
import { pool } from "../server/db";
import { storage } from "../server/storage";

async function totals() {
  const { rows } = await pool.query(`
    SELECT u.name, c.category, c.subcategory, SUM(c.quantity)::int AS total
    FROM student_completions c JOIN users u ON u.id = c.student_id
    WHERE c.status = 'completed' GROUP BY 1, 2, 3`);
  return new Map<string, number>(rows.map(r => [`${r.name}: ${r.category} / ${r.subcategory}`, r.total]));
}

const before = await totals();
await storage.recreditShiftDocumentation();
const after = await totals();
for (const key of Array.from(new Set([...before.keys(), ...after.keys()])).sort()) {
  const [was, is] = [before.get(key) ?? 0, after.get(key) ?? 0];
  if (was !== is) console.log(`${key}: ${was} -> ${is}`);
}
console.log("Done");
await pool.end();
