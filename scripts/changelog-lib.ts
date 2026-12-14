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
  pr: number;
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

/** The PR numbers squash-merged commits name in their subjects: `… (#408)`. */
export function prsInLog(subjects: string): number[] {
  const out = new Set<number>();
  for (const line of subjects.split("\n")) {
    const m = /\(#(\d+)\)\s*$/.exec(line.trim());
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
    const pr = /\*Built: PR (\d+)\.?\*/.exec(m[3]);
    if (!pr || !want.has(Number(pr[1]))) continue;
    // The kind is the first word after the tick (`*Fix and tweak.*` is a Fix).
    const kind = /\*Built: PR \d+\.?\*\s*\*(\w+)[ .,]/.exec(m[3]);
    const rules = [...m[3].matchAll(/Turns? round (R\d+)\b/g)].map((r) => r[1]);
    out.push({
      id: m[1],
      title: m[2].replace(/\s+$/, ""),
      pr: Number(pr[1]),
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
    out.push(`### ${kind}`, "", ...these.map((e) => `- ${e.id}: ${e.title} (#${e.pr})`), "");
  }
  if (parkedLines.length) out.push("### Parked", "", ...parkedLines.map((l) => `- ${l}`), "");
  const rules = entries.flatMap((e) => e.rules.map((r) => `- ${r}, by ${e.id}`));
  if (rules.length) out.push("### Rules turned round", "", ...rules, "");
  return out.join("\n").trimEnd();
}
