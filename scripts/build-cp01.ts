/**
 * Writes the CP-01 example project (src/bench/cp01.ts) to a file, e.g.
 *
 *   bun scripts/build-cp01.ts projects/cp-01.ferrule
 */
import { buildCp01 } from "../src/bench/cp01";
import { loadServerAvoid } from "../src/server/avoid";

const out = process.argv[2] ?? "cp-01.ferrule";
const { project } = buildCp01(await loadServerAvoid());
await Bun.write(out, JSON.stringify(project, null, 1));
console.log(`Wrote ${out}: ${project.pages.length} sheets`);
