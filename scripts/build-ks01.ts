/**
 * Writes the KS-01 fixture (src/bench/ks01.ts) to a file, e.g.
 *
 *   bun scripts/build-ks01.ts projects/ks-01.ferrule
 */
import { buildKs01 } from "../src/bench/ks01";
import { loadServerAvoid } from "../src/server/avoid";

const out = process.argv[2] ?? "ks-01.ferrule";
const { project } = buildKs01(await loadServerAvoid());
await Bun.write(out, JSON.stringify(project, null, 1));
console.log(`Wrote ${out}: ${project.pages.length} sheets`);
