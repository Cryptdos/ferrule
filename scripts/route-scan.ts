/**
 * The route scan (v0.8 E74) over the five fixtures: for each, the wires along
 * or turning on a rail they aren't wired to, the wires through a part's text
 * or a contact table, and the crossings; by sheet with `--sheets`.
 *
 *   bun scripts/route-scan.ts [--sheets] [--json out.json]
 */
import { buildBms01 } from "../src/bench/bms01";
import { buildCp01 } from "../src/bench/cp01";
import { buildCp02 } from "../src/bench/cp02";
import { buildDb01 } from "../src/bench/db01";
import { buildKs01 } from "../src/bench/ks01";
import { routeScan } from "../src/core/routescan";
import { loadServerAvoid } from "../src/server/avoid";

const avoid = await loadServerAvoid();
const bySheet = process.argv.includes("--sheets");
const jsonAt = process.argv.indexOf("--json");
const all: Record<string, unknown> = {};
for (const [name, build] of [
  ["CP-01", buildCp01],
  ["DB-01", buildDb01],
  ["CP-02", buildCp02],
  ["BMS-01", buildBms01],
  ["KS-01", buildKs01],
] as const) {
  const { project } = (build as (a: typeof avoid) => { project: import("../src/core/model").Project })(avoid);
  const scan = routeScan(project);
  console.log(`${name}: along a rail ${scan.total.rail}, through text ${scan.total.text}, crossings ${scan.total.crossings}`);
  if (bySheet) for (const [n, f] of scan.sheets) if (f.rail || f.text || f.crossings) console.log(`  sheet ${n}: rail ${f.rail}, text ${f.text}, crossings ${f.crossings}`);
  all[name] = { total: scan.total, sheets: Object.fromEntries([...scan.sheets].map(([n, f]) => [n, { rail: f.rail, text: f.text, crossings: f.crossings }])) };
}
if (jsonAt > 0) await Bun.write(process.argv[jsonAt + 1]!, JSON.stringify(all, null, 1));
