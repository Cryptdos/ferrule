/**
 * One list for picking a thing in a condition (v0.8 E172): a point's *Follows*, each line of *+ and/or…*, an
 * interlock's conditions and an expectation's. Each line reads in full, its tag first (*PSU-01, 24 V DC power
 * supply, 24V out*); the lines are grouped by kind, plant first, then parts on the drawing, each group in natural
 * order by tag (2 before 10); a box filters them as you type, on tag, description or point.
 */
import type { Thing } from "./points";

export interface PickLine {
  ref: string;
  kind: "plant" | "part";
  tag: string;
  desc: string;
  point: string;
  /** The line in full: tag, description, point, those it has. */
  text: string;
}

export interface PickGroup {
  kind: "plant" | "part";
  heading: string;
  lines: PickLine[];
}

const natural = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });

/** A thing as a line of the list. */
export function pickLine(t: Thing): PickLine {
  const kind = t.kind ?? (t.form ? "plant" : "part");
  const tag = t.tag ?? t.name;
  const desc = t.desc ?? "";
  const point = t.point ?? "";
  return { ref: t.ref, kind, tag, desc, point, text: [tag, desc, point].filter(Boolean).join(", ") };
}

/** The lines that match what's typed: every word found in the tag, the description or the point. */
export function filterLines(lines: PickLine[], q: string): PickLine[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return lines;
  return lines.filter((l) => {
    const hay = `${l.tag} ${l.desc} ${l.point}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

/** The list, filtered, in its groups: plant, then parts on the drawing, each by tag in natural order, then point. */
export function pickGroups(list: Thing[], q = ""): PickGroup[] {
  const lines = filterLines(list.map(pickLine), q);
  const order = (a: PickLine, b: PickLine) => natural(a.tag, b.tag) || natural(a.point, b.point) || natural(a.desc, b.desc);
  const groups: PickGroup[] = [
    { kind: "plant", heading: "Plant", lines: lines.filter((l) => l.kind === "plant").sort(order) },
    { kind: "part", heading: "Parts on the drawing", lines: lines.filter((l) => l.kind === "part").sort(order) },
  ];
  return groups.filter((g) => g.lines.length);
}
