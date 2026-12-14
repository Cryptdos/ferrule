/**
 * A plant's tag by its family (v0.8 E348, *Tag*: its prefix and letters, the number the next free): the project's tags
 * written `FAMILY-NN-LETTERS` (*AHU-01-SF*) give their families (*AHU*); a family and letters give the first tag of
 * that shape that's free, its number counted from the family's own numbers and as wide as theirs.
 */
import type { Project } from "../core/model";

const SHAPE = /^([A-Za-z]+)-(\d+)-(.+)$/;

/** The families the project's plant tags are in, in the order first met; `except` a plant's own isn't counted. */
export function tagFamilies(project: Project, except?: string): string[] {
  const out: string[] = [];
  for (const p of project.plant) {
    if (p.id === except || p.module) continue;
    const m = SHAPE.exec(p.tag ?? "");
    if (m && !out.includes(m[1]!)) out.push(m[1]!);
  }
  return out;
}

/** A tag's family and letters, where it's of the shape and its family is one of `families`. */
export function familyOf(tag: string, families: string[]): { family: string; number: string; letters: string } | undefined {
  const m = SHAPE.exec(tag);
  return m && families.includes(m[1]!) ? { family: m[1]!, number: m[2]!, letters: m[3]! } : undefined;
}

/** Another plant has this tag already. */
export function tagTaken(project: Project, tag: string, except?: string): boolean {
  const t = tag.trim().toLowerCase();
  return !!t && project.plant.some((p) => p.id !== except && (p.tag ?? "").trim().toLowerCase() === t);
}

/** The first free tag of a family with these letters: the family's numbers in order, then the next after them. */
export function freeTag(project: Project, family: string, letters: string, except?: string): string {
  const nums: string[] = [];
  for (const p of project.plant) {
    if (p.id === except) continue;
    const m = SHAPE.exec(p.tag ?? "");
    if (m && m[1] === family && !nums.includes(m[2]!)) nums.push(m[2]!);
  }
  nums.sort((a, b) => Number(a) - Number(b));
  const width = nums[0]?.length ?? 2;
  for (const n of nums) {
    const t = `${family}-${n}-${letters}`;
    if (!tagTaken(project, t, except)) return t;
  }
  const next = String((nums.length ? Number(nums[nums.length - 1]) : 0) + 1).padStart(width, "0");
  return `${family}-${next}-${letters}`;
}
