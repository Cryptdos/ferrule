/**
 * A plant's tag by its family (v0.8 E348, *Tag*: its prefix and letters, the number the next free): the project's tags
 * typed give their families; a family and letters give the first tag of that shape that's free, its number counted from
 * the family's own numbers and as wide as theirs.
 *
 * A family is everything up to the tag's unit number (v0.9 E295): the unit is the tag's last number, letters after it
 * included, and what follows it is kept. *FCU-04-N-08B-TT* is family *FCU-04-N*, unit *08B*, then *TT*; *AHU-01-SF* is
 * *AHU*, *01*, *SF*, as before. Before E295 a family was letters alone, so the number counted on was the first (*04*).
 */
import type { PlantItem, Project } from "../core/model";

/** A tag read as its family, its unit number and what follows it (v0.9 E295); none where it has no unit number. */
export function tagShape(tag: string): { family: string; number: string; letters: string } | undefined {
  const segs = tag.split("-");
  for (let i = segs.length - 1; i >= 1; i--) {
    if (!/^\d+[A-Za-z]*$/.test(segs[i]!)) continue;
    const head = segs.slice(0, i);
    // A family starts with a letter and has no empty part.
    if (!/^[A-Za-z]/.test(head[0]!) || head.some((s) => !s)) return undefined;
    return { family: head.join("-"), number: segs[i]!, letters: segs.slice(i + 1).join("-") };
  }
  return undefined;
}

/**
 * A tag that makes a family: one typed (the site's name, or a family's next free), not one Renumber gave from its
 * letters and where it's drawn (*SEF-3-13*, *B3-13*), which would otherwise read as a family *SEF-3* or *B3* (v0.9 E295).
 */
const typed = (p: PlantItem, except?: string) => p.id !== except && !p.module && p.locked === true && !!p.tag;

/** The families the project's plant tags are in, in the order first met; `except` a plant's own isn't counted. */
export function tagFamilies(project: Project, except?: string): string[] {
  const out: string[] = [];
  for (const p of project.plant) {
    if (!typed(p, except)) continue;
    const s = tagShape(p.tag);
    if (s && !out.includes(s.family)) out.push(s.family);
  }
  return out;
}

/** A tag's family, unit number and letters, where it's of the shape and its family is one of `families`. */
export function familyOf(tag: string, families: string[]): { family: string; number: string; letters: string } | undefined {
  const s = tagShape(tag);
  return s && families.includes(s.family) ? s : undefined;
}

/** Another plant has this tag already. */
export function tagTaken(project: Project, tag: string, except?: string): boolean {
  const t = tag.trim().toLowerCase();
  return !!t && project.plant.some((p) => p.id !== except && (p.tag ?? "").trim().toLowerCase() === t);
}

/** A unit number's count (*08B* is 8), and its digits. */
const count = (n: string): number => Number(/^\d+/.exec(n)?.[0] ?? 0);
const digits = (n: string): string => /^\d+/.exec(n)?.[0] ?? "";
const join = (family: string, n: string, letters: string) => `${family}-${n}${letters ? `-${letters}` : ""}`;

/** The family's unit numbers, in order (v0.9 E295): by their count, then their letters. */
function unitsOf(project: Project, family: string, except?: string): string[] {
  const nums: string[] = [];
  for (const p of project.plant) {
    if (!typed(p, except)) continue;
    const s = tagShape(p.tag);
    if (s && s.family === family && !nums.includes(s.number)) nums.push(s.number);
  }
  return nums.sort((a, b) => count(a) - count(b) || a.localeCompare(b));
}

/** Whether a family's tags end at their unit number (*FCU-04-N-01*): its next free is offered with no letters typed. */
export function familyBare(project: Project, family: string, except?: string): boolean {
  return project.plant.some((p) => typed(p, except) && tagShape(p.tag)?.family === family && !tagShape(p.tag)!.letters);
}

/**
 * The first free tag of a family with these letters: the family's units in order, then the next after them, counted on
 * the unit number and as wide as the family's (v0.9 E295: *FCU-04-N-15-TT* after *FCU-04-N-14-TT*).
 */
export function freeTag(project: Project, family: string, letters: string, except?: string): string {
  const units = unitsOf(project, family, except);
  for (const n of units) {
    const t = join(family, n, letters);
    if (!tagTaken(project, t, except)) return t;
  }
  const width = units.length ? digits(units[0]!).length || 2 : 2;
  const next = String((units.length ? Math.max(...units.map(count)) : 0) + 1).padStart(width, "0");
  return join(family, next, letters);
}
