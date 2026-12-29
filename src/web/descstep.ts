/**
 * A plant's *Description* step as it's read (v0.9 E296's board 5, the description generator's board of 28 Dec 2026,
 * ruled 23:58): what its step and its row say of its description, worked out from the project, apart from the
 * component that draws it, so its words are tested here.
 */
import { descState, patternOf, shapeKey, shapeName, workOut } from "../core/descfromtag";
import type { PlantItem, Project, TagPattern } from "../core/model";

/**
 * Its row's state in Equipment's list (v0.9 E620, as on the board: E614 puts it right of its description): *teaches* in
 * the AO badge's colours, *inferred* green, *manual* plain ink, *to review* amber; shown only where its shape has a
 * pattern or a reading to review, where the generator's at work. A plant with none (a one-off, its words typed) shows
 * its words alone, as before.
 */
export interface RowState {
  text: string;
  kind: "teaches" | "toreview" | "inferred" | "manual";
  title: string;
}
export function rowState(project: Project, plant: PlantItem): RowState | undefined {
  const key = shapeKey(plant.tag);
  if (!key || plant.module || (!project.tagPatterns?.[key] && !project.tagReview?.[key])) return undefined;
  const name = shapeName(key);
  const st = descState(project, plant);
  if (st === "to review") return { text: "to review", kind: "toreview", title: `A pattern for ${name} is read from its description: to review in its Description step, then save` };
  if (st === "teaches") return { text: "teaches", kind: "teaches", title: `Its description taught ${name}'s pattern: every one inferred from it follows it` };
  if (st === "inferred") return { text: "inferred", kind: "inferred", title: "Inferred from its pattern, and following it" };
  if (st === "manual") return { text: "manual", kind: "manual", title: "Typed: its own, the pattern leaves it alone" };
  return undefined;
}

/** The step's hint (`PlantSetUp.svelte`'s *Description*, the board's 09:58): by what its description is. */
export function stepHint(project: Project, plant: PlantItem): string {
  const st = descState(project, plant);
  if (st === "teaches") return "its description taught its pattern";
  if (st === "inferred") return "inferred from its pattern; typed, it's yours";
  if (patternOf(project, plant.tag)) return plant.description ? "typed: its pattern leaves it alone" : "inferred from its pattern; typed, it's yours";
  return "typed: the first teaches its tag's shape";
}

/** Its description band's rule (v0.9 E616, as on the board): grey with none, green the system's, ink manual, amber to set. */
export function descTone(project: Project, plant: PlantItem): "empty" | "set" | "manual" | "toset" {
  if (!plant.description) return "empty";
  const pat = plant.descByTag ? patternOf(project, plant.tag) : undefined;
  if (pat && workOut(pat, plant.tag).gaps.some((g) => g.gap === "new")) return "toset";
  return descState(project, plant) === "manual" ? "manual" : "set";
}
/** What its description band's head says it is (v0.9 E616), so nothing under it says it again. */
export function bandSaid(project: Project, plant: PlantItem): string {
  const st = descState(project, plant);
  if (st === "none") return "none yet";
  if (st === "inferred") return "inferred from its pattern, and following it";
  if (st === "teaches") return "typed by you, and it teaches its pattern";
  return patternOf(project, plant.tag) ? "manual: typed by you, its pattern leaves it alone" : "manual: typed by you";
}

/** The colours a tag's parts are drawn in, in order (R47's palette). */
export const PART_COLOURS = ["accent", "good", "violet", "warn"] as const;
/** A part's place in its tag, in order: its family's parts, its unit, its qualifiers, its ending. */
export const partRank = (place: string): number => (place === "unit" ? 900 : place === "end" ? 1000 : /^end\d+$/.test(place) ? 1001 - Number(place.slice(3)) : Number(place.slice(1)));
/**
 * Each part's colour (v0.9 E615, as on the board): by its place in its pattern (its family's parts, its unit, its
 * ending), so every tag the pattern matches draws a part in the same colour, one short of a part too; by its own parts
 * where its shape has no pattern.
 */
export function partColours(patterns: (TagPattern | undefined)[], parts: { place: string }[]): (place: string | undefined) => string {
  const places = [...new Set([...patterns.flatMap((q) => (q ? q.segs.flatMap((s) => ("t" in s ? [] : [s.place])) : [])), ...parts.map((x) => x.place)])].sort((a, b) => partRank(a) - partRank(b));
  return (place) => {
    const i = place ? places.indexOf(place) : -1;
    return i < 0 ? "accent" : PART_COLOURS[i % PART_COLOURS.length]!;
  };
}
