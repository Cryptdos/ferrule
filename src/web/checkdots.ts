/**
 * Check's dot on a list's things (v0.8 E348): each thing Check flags, by its worst finding, an error or a warning
 * (info isn't flagged). A plant or a module is flagged by a finding about it in Design (`design.plant`) or one that
 * picks one of its views on a sheet; a part by one that picks it.
 */
import type { Finding } from "../core/checks";
import { viewsOf } from "../core/modules";
import type { Project } from "../core/model";

export type Flag = "error" | "warning";

const worse = (a: Flag | undefined, b: Flag): Flag => (a === "error" || b === "error" ? "error" : "warning");

/** Each flagged plant item's (and module's) worst, and how many findings flag it, by its id. */
export function plantFlags(project: Project, findings: Finding[]): Map<string, { level: Flag; n: number; said: string }> {
  const out = new Map<string, { level: Flag; n: number; said: string }>();
  const viewOwner = new Map<string, string>();
  for (const it of project.plant) for (const v of viewsOf(project, it.id)) viewOwner.set(v.el.id, it.id);
  for (const f of findings) {
    if (f.level === "info") continue;
    const ids = new Set<string>();
    if (f.design?.plant) ids.add(f.design.plant);
    // A point's finding marks the module whose channel it's on too (v0.9 E63): its trail down from Controller's list.
    const on = onChannel(project, f);
    if (on) ids.add(on.module);
    for (const id of f.ids ?? []) if (viewOwner.has(id)) ids.add(viewOwner.get(id)!);
    for (const id of ids) {
      const was = out.get(id);
      out.set(id, { level: worse(was?.level, f.level), n: (was?.n ?? 0) + 1, said: [was?.said, f.message].filter(Boolean).join("\n") });
    }
  }
  return out;
}

/** Each flagged drawn part's worst, by its element id (the Parts list's rows). */
export function elementFlags(findings: Finding[]): Map<string, Flag> {
  const out = new Map<string, Flag>();
  for (const f of findings) {
    if (f.level === "info") continue;
    for (const id of f.ids ?? []) out.set(id, worse(out.get(id), f.level));
  }
  return out;
}

/** The channel a finding's point is on, if it's a plant's point given one (v0.9 E63). */
function onChannel(project: Project, f: Finding): { module: string; point: string } | undefined {
  if (!f.design?.point) return undefined;
  const p = project.plant.find((x) => x.id === f.design!.plant);
  if (!p || p.module) return undefined;
  return p.points?.find((q) => q.name === f.design!.point)?.channel;
}

/**
 * A channel's mark (v0.9 E63): its own findings (about the module and the channel in Design) and those about the point
 * on it, its worst and their words, so a warning on a plant's point is followed down from Controller as from Equipment.
 */
export function channelFlags(project: Project, findings: Finding[]): Map<string, { level: Flag; n: number; said: string }> {
  const out = new Map<string, { level: Flag; n: number; said: string }>();
  for (const f of findings) {
    if (f.level === "info" || f.expectation) continue;
    const own = f.design?.point && project.plant.find((x) => x.id === f.design!.plant)?.module ? { module: f.design.plant, point: f.design.point } : undefined;
    const at = own ?? onChannel(project, f);
    if (!at) continue;
    const key = `${at.module}:${at.point}`;
    const was = out.get(key);
    out.set(key, { level: worse(was?.level, f.level), n: (was?.n ?? 0) + 1, said: [was?.said, f.message].filter(Boolean).join("\n") });
  }
  return out;
}

/** A point's *Set up* mark (v0.9 E63): Check's findings about it that aren't an expectation's (those are *Exp*'s dot). */
export function setUpFlag(findings: Finding[], plant: string, point: string): { level: Flag; said: string } | undefined {
  const fs = findings.filter((f) => f.level !== "info" && !f.expectation && f.design?.plant === plant && f.design.point === point);
  if (!fs.length) return undefined;
  return { level: fs.some((f) => f.level === "error") ? "error" : "warning", said: fs.map((f) => f.message).join("\n") };
}

/** A mark on a row, a card or a button: what's in it, its colour, and what its hover says. */
export type Mark = { text: string; level: Flag; said: string };

/**
 * What's still to set, for a mark's hover (v0.9 E130): its first line naming what it's on and how many (*FCU-04-N-001-TT
 * Value: 2 still to set*), then a line a step (v0.9 E599: they shared one line).
 */
export const leftSaid = (names: string[], who?: string): string => [`${who ? `${who}: ` : ""}${names.length} still to set`, ...names].join("\n");

/**
 * The one mark wherever one sits (v0.9 E68, and by E131 on the lists' rows and the module cards too): the steps left to
 * set come first and show as their count, in Check's colour where Check flags the thing (red for an error, amber
 * otherwise); a *!* where a finding is all that's left; none where there's neither. `said` lists each step left and
 * each finding.
 */
export function markOf(left: number, lines: string[], flag?: { level: Flag; said: string }): Mark | undefined {
  if (!left && !flag) return undefined;
  return {
    text: left ? String(left) : "!",
    level: flag?.level ?? "warning",
    said: [...lines, ...(flag ? flag.said.split("\n").map((x) => `Check: ${x}`) : [])].join("\n"),
  };
}

/** A point's *Set up* button's mark (v0.9 E68): `names` the steps left, `flag` Check's on the point, `who` the point named. */
export const setUpMark = (names: string[], flag?: { level: Flag; said: string }, who?: string): Mark | undefined => markOf(names.length, names.length ? [leftSaid(names, who)] : [], flag);

/**
 * A finding's words cut to a row's room (v0.9 E63): its reason, after the point's own name (the words after the first
 * *;*, where there's one), then cut at a word with *…*.
 */
export function shortWords(text: string, max = 48): string {
  const i = text.indexOf("; ");
  const why = (i > 0 ? text.slice(i + 2) : text).trim();
  if (why.length <= max) return why;
  const cut = why.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 12)).trim()}…`;
}
