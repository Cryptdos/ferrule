/**
 * A release's change log (ruled 12 Dec 2026, built at v0.8.x16's step 0):
 * read from the list, never typed. Pure functions, tested without git.
 *
 * An entry goes in when it's ticked *Built: PR n.* with n one of the PRs
 * merged since the last release. It's filed by its kind: Feature or Missing
 * under Features, Tweak under Tweaks, Fix, Bug or Docs under Fixes
 * (the first word decides: *Fix and tweak* is a Fix); anything else, a
 * fixture or a test case, under Tweaks. A line an
 * entry: its number, its title, its PR. Titles only: no remarks, no names.
 * The plan's §6 adds what was parked (a bullet starting `**Parked`), and an
 * entry that says it turns a rule round (`Turns round R33`) adds the rule.
 */

export interface BuiltEntry {
  id: string; // "E371"
  title: string;
  /** The PRs that built it: one, or several where a step was split (*Built: PRs 422, 423.*). */
  prs: number[];
  kind: "Features" | "Tweaks" | "Fixes";
  rules: string[]; // rules it turns round, e.g. ["R33"]
}

const KINDS: Record<string, BuiltEntry["kind"]> = {
  Feature: "Features",
  Missing: "Features",
  Tweak: "Tweaks",
  Fix: "Fixes",
  Bug: "Fixes",
  Docs: "Fixes",
};

/**
 * The list being built, as CLAUDE.md names it (*The list:** `docs/enhancements-v0.9.md`*), so a new
 * version's list is read without the script changing (v0.9 step 0).
 */
export function listOf(claudeMd: string): string {
  const m = /\*\*The list:\*\* `(docs\/enhancements-[^`]+\.md)`/.exec(claudeMd);
  if (!m) throw new Error("CLAUDE.md names no list (*The list:* `docs/enhancements-….md`)");
  return m[1]!;
}

/**
 * The list's archive (v0.9 E381): its built entries moved word for word to a file beside it,
 * `docs/enhancements-v0.9.md` → `docs/enhancements-v0.9-built.md`. The change log reads both.
 */
export function archiveOf(listPath: string): string {
  return listPath.replace(/\.md$/, "-built.md");
}

/**
 * Every entry a list file holds, by number (v0.9 E381): open, ticked or struck through, each
 * once. An archive's pointer to an entry kept open in the list (`- **E35. …** *Open: in the live
 * list …*`) isn't the entry, so it's counted apart.
 */
export function entryNumbers(text: string): { entries: number[]; pointers: number[] } {
  const entries: number[] = [];
  const pointers: number[] = [];
  for (const line of text.split("\n")) {
    const m = /^- (?:\[[ x]\] )?(~~)?\*\*E(\d+)\./.exec(line);
    if (!m) continue;
    if (!/^- \[/.test(line) && !m[1] && /\*Open: in the live list/.test(line)) pointers.push(Number(m[2]));
    else entries.push(Number(m[2]));
  }
  return { entries, pointers };
}

/**
 * The PR numbers merged commits name in their subjects: a squash's `… (#408)`,
 * or a merge commit's `Merge pull request #552 from …` (v0.9 E212: a PR of
 * several entries keeps each one's commit).
 */
export function prsInLog(subjects: string): number[] {
  const out = new Set<number>();
  for (const line of subjects.split("\n")) {
    const m = /\(#(\d+)\)\s*$/.exec(line.trim()) ?? /^Merge pull request #(\d+)\b/.exec(line.trim());
    if (m) out.add(Number(m[1]));
  }
  return [...out].sort((a, b) => a - b);
}

/** Every ticked entry built in one of `prs`, in the list's order. */
export function builtEntries(list: string, prs: number[]): BuiltEntry[] {
  const want = new Set(prs);
  const out: BuiltEntry[] = [];
  for (const line of list.split("\n")) {
    const m = /^- \[x\] \*\*(E\d+)\. (.+?)\*\*(.*)$/.exec(line);
    if (!m) continue;
    // One PR, or several where a step was split (*Built: PRs 422, 423.*, *… 422 and 423.*): each read.
    const built = /\*Built: PRs? ([\d, and]+?)\.?\*/.exec(m[3]);
    const prs = built ? [...built[1]!.matchAll(/\d+/g)].map((x) => Number(x[0])) : [];
    if (!prs.some((n) => want.has(n))) continue;
    // The kind is the first word after the tick (`*Fix and tweak.*` is a Fix).
    const kind = /\*Built: PRs? [\d, and]+?\.?\*\s*\*(\w+)[ .,]/.exec(m[3]);
    const rules = [...m[3].matchAll(/Turns? round (R\d+)\b/g)].map((r) => r[1]);
    out.push({
      id: m[1],
      title: m[2].replace(/\s+$/, ""),
      prs,
      kind: KINDS[kind?.[1] ?? ""] ?? "Tweaks",
      rules: [...new Set(rules)],
    });
  }
  return out;
}

/** The bullets under the plan's §6 that say an entry was parked. */
export function parked(plan: string): string[] {
  const at = plan.search(/^## 6\./m);
  if (at < 0) return [];
  const rest = plan.slice(at).split("\n").slice(1);
  const end = rest.findIndex((l) => /^## /.test(l));
  return rest
    .slice(0, end < 0 ? undefined : end)
    .filter((l) => /^- \*\*Parked/.test(l))
    .map((l) => l.replace(/^- /, "").trim());
}

export function changeLog(entries: BuiltEntry[], parkedLines: string[]): string {
  const out: string[] = [];
  for (const kind of ["Features", "Tweaks", "Fixes"] as const) {
    const these = entries.filter((e) => e.kind === kind);
    if (!these.length) continue;
    out.push(`### ${kind}`, "", ...these.map((e) => `- ${e.id}: ${e.title} (${e.prs.map((n) => `#${n}`).join(", ")})`), "");
  }
  if (parkedLines.length) out.push("### Parked", "", ...parkedLines.map((l) => `- ${l}`), "");
  const rules = entries.flatMap((e) => e.rules.map((r) => `- ${r}, by ${e.id}`));
  if (rules.length) out.push("### Rules turned round", "", ...rules, "");
  return out.join("\n").trimEnd();
}
