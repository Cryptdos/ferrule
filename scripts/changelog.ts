/**
 * A release's change log, read from the list (see `changelog-lib.ts`).
 *
 *   bun scripts/changelog.ts v0.8.211          # since that release, to HEAD
 *   bun scripts/changelog.ts v0.8.211 > log.md
 *
 * The publish job runs it with the last release's tag and puts what it
 * prints under the release notes' first line. Needs the history back to
 * that tag (the job checks out with `fetch-depth: 0`).
 */
import { readFileSync } from "node:fs";
import { builtEntries, changeLog, parked, prsInLog } from "./changelog-lib";

const since = process.argv[2];
if (!since) {
  console.error("Usage: bun scripts/changelog.ts <the last release's tag>");
  process.exit(2);
}
const git = Bun.spawnSync(["git", "log", "--format=%s", `${since}..HEAD`]);
if (git.exitCode !== 0) {
  console.error(git.stderr.toString().trim() || `git log ${since}..HEAD failed`);
  process.exit(1);
}
const prs = prsInLog(git.stdout.toString());
const list = readFileSync("docs/enhancements-v0.8.md", "utf8");
// The plan being built is the one CLAUDE.md names.
const named = /The plan being built is `(docs\/design-[^`]+\.md)`/.exec(readFileSync("CLAUDE.md", "utf8"));
const plan = named ? readFileSync(named[1], "utf8") : "";
const log = changeLog(builtEntries(list, prs), parked(plan));
console.log(log || "No entries were built since the last release.");
