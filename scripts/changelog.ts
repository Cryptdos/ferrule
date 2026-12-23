/**
 * A release's change log, read from the list (see `changelog-lib.ts`).
 *
 *   bun scripts/changelog.ts v0.8.243          # since that release, to HEAD
 *   bun scripts/changelog.ts v0.8.243 > log.md
 *
 * The publish job runs it with the last release's tag and puts what it
 * prints under the release notes' first line. Needs the history back to
 * that tag (the job checks out with `fetch-depth: 0`).
 */
import { existsSync, readFileSync } from "node:fs";
import { archiveOf, builtEntries, changeLog, listOf, parked, prsInLog } from "./changelog-lib";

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
const claude = readFileSync("CLAUDE.md", "utf8");
// The list and the plan being built are the ones CLAUDE.md names (v0.9 step 0: no version written here).
// The list's archive beside it is read too (v0.9 E381): an entry built since the last release is in one or the other.
const listPath = listOf(claude);
const archive = existsSync(archiveOf(listPath)) ? readFileSync(archiveOf(listPath), "utf8") : "";
const list = `${archive}\n${readFileSync(listPath, "utf8")}`;
const named = /The plan being built is `(docs\/design-[^`]+\.md)`/.exec(claude);
const plan = named ? readFileSync(named[1], "utf8") : "";
const log = changeLog(builtEntries(list, prs), parked(plan));
console.log(log || "No entries were built since the last release.");
