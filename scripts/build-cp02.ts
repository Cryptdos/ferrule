/**
 * Writes the CP-02 fixture (src/bench/cp02.ts) to a file, e.g.
 *
 *   bun scripts/build-cp02.ts projects/cp-02.ferrule
 */
import { buildCp02 } from "../src/bench/cp02";
import { loadServerAvoid } from "../src/server/avoid";

const out = process.argv[2] ?? "cp-02.ferrule";
const { project } = buildCp02(await loadServerAvoid());
await Bun.write(out, JSON.stringify(project, null, 1));
console.log(`Wrote ${out}: ${project.pages.length} sheets`);
