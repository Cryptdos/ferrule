/**
 * Writes the DB-01 fixture (src/bench/db01.ts) to a file, e.g.
 *
 *   bun scripts/build-db01.ts projects/db-01.ferrule
 */
import { buildDb01 } from "../src/bench/db01";
import { loadServerAvoid } from "../src/server/avoid";

const out = process.argv[2] ?? "db-01.ferrule";
const { project } = buildDb01(await loadServerAvoid());
await Bun.write(out, JSON.stringify(project, null, 1));
console.log(`Wrote ${out}: ${project.pages.length} sheets`);
