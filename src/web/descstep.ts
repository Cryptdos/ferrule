/**
 * A plant's *Description* step as it's read (v0.9 E296's board 5, the description generator's board of 28 Dec 2026,
 * ruled 23:58): what its step and its row say of its description, worked out from the project, apart from the
 * component that draws it, so its words are tested here.
 */
import { descGaps, descState, fits, patternOf, reviewOf, shapeKey, shapeName, tagParts, workOut } from "../core/descfromtag";
import type { PlantItem, Project, TagPattern } from "../core/model";

/**
 * Its row's state in Equipment's list (v0.9 E620, as on the board: E614 puts it right of its description): *teaches* in
 * the AO badge's colours, *inferred* green, *manual* plain ink, *to review* amber; shown only where its shape has a
 * pattern or a reading to review, where the generator's at work. A plant with none (a one-off, its words typed) shows
 * its words alone, as before.
 */
export interface RowState {
  text: string;
  kind: "teaches" | "toreview" | "toset" | "inferred" | "manual";
  title: string;
}
export function rowState(project: Project, plant: PlantItem): RowState | undefined {
  const key = shapeKey(plant.tag);
  if (!key || plant.module || (!project.tagPatterns?.[key] && !project.tagReview?.[key])) return undefined;
  const name = shapeName(key);
  const st = descState(project, plant);
  if (st === "to review") return { text: "to review", kind: "toreview", title: `A pattern for ${name} is read from its description: to review in its Description step, then save` };
  if (st === "teaches") return { text: "teaches", kind: "teaches", title: `Its description taught ${name}'s pattern: every one inferred from it follows it` };
  // A code still to answer (v0.9 E614): *2 to set*, amber, its hover naming each.
  const gaps = descGaps(project, plant);
  if (gaps.length) return { text: `${gaps.length} to set`, kind: "toset", title: `Inferred, but not set: ${gaps.join("; ")}` };
  if (st === "inferred") return { text: "inferred", kind: "inferred", title: "Inferred from its pattern, and following it" };
  if (st === "manual") return { text: "manual", kind: "manual", title: "Typed: its own, the pattern leaves it alone" };
  return undefined;
}

/** The step's hint (`PlantSetUp.svelte`'s *Description*, the board's 09:58): by what its description is. */
export function stepHint(project: Project, plant: PlantItem): string {
  const st = descState(project, plant);
  const key = shapeKey(plant.tag);
  // A reading to review (v0.9 E623): on the plant it was read from, and on the rest of its shape.
  if (st === "to review") return "its description taught a pattern: to review below";
  if (st === "teaches") return "its description taught its pattern";
  // Its tag outside its shape's pattern (v0.9 E630): it doesn't follow it.
  const pat = patternOf(project, plant.tag);
  if (pat && !fits(pat, plant.tag)) return "its tag falls outside its pattern: typed, it's yours";
  if (st !== "inferred" && key && project.tagReview?.[key]) return "its shape's pattern is to review";
  if (st === "inferred") return "inferred from its pattern; typed, it's yours";
  if (patternOf(project, plant.tag)) return plant.description ? "typed: its pattern leaves it alone" : "inferred from its pattern; typed, it's yours";
  // A pattern only if it's asked for (v0.9 E628): nothing's taught by itself.
  return "typed, it's yours: a pattern only if you teach one";
}

/** Its description band's rule (v0.9 E616, as on the board): grey with none, green the system's, ink manual, amber to set. */
export function descTone(project: Project, plant: PlantItem): "empty" | "set" | "manual" | "toset" {
  if (!plant.description) return "empty";
  if (reviewOf(project, plant)) return "set";
  if (descGaps(project, plant).length) return "toset";
  return descState(project, plant) === "manual" ? "manual" : "set";
}
/** What its description band's head says it is (v0.9 E616), so nothing under it says it again. */
export function bandSaid(project: Project, plant: PlantItem): string {
  const st = descState(project, plant);
  const key = shapeKey(plant.tag);
  if (st === "none") return key && project.tagReview?.[key] ? "none yet: inferred once its pattern's saved" : "none yet";
  if (st === "to review") return "typed by you: a pattern's read from it, to review below";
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

/**
 * What saving a reading does to the rest of its shape (v0.9 E623's footnote, 10:44): how many it infers (with no
 * description, or following the pattern it replaces); the plants with typed words are never counted.
 */
/** A tag's parts a pattern doesn't read (v0.9 E630, E625): nothing in its description says them. */
export function unreadOf(pat: TagPattern | undefined, tag: string): { place: string; text: string }[] {
  if (!pat) return [];
  const read = new Set(pat.segs.flatMap((s) => ("t" in s ? [] : [s.place])));
  return (tagParts(tag) ?? []).filter((x) => !read.has(x.place));
}
/** How many of a shape fall outside a reading to review (v0.9 E630, its footnote's *31 fall outside it*). */
export function reviewOutside(project: Project, key: string): number {
  const rv = project.tagReview?.[key];
  if (!rv) return 0;
  return project.plant.filter((x) => !x.module && x.id !== rv.from && shapeKey(x.tag) === key && !fits(rv, x.tag)).length;
}
/**
 * The manual ones *Fill them* can take once a reading's saved (v0.9 E622, 11:09): typed, fitting it, where its shape
 * has no pattern yet (where it has, they're manual against it already, and stay so).
 */
export function reviewFillable(project: Project, key: string): number {
  const rv = project.tagReview?.[key];
  if (!rv || project.tagPatterns?.[key]) return 0;
  return project.plant.filter((x) => !x.module && x.id !== rv.from && shapeKey(x.tag) === key && fits(rv, x.tag) && !!x.description && !x.descByTag).length;
}
export function reviewInfers(project: Project, key: string): number {
  const rv = project.tagReview?.[key];
  if (!rv) return 0;
  const had = !!project.tagPatterns?.[key];
  return project.plant.filter((x) => !x.module && x.id !== rv.from && shapeKey(x.tag) === key && fits(rv, x.tag) && (!x.description || (had && !!x.descByTag))).length;
}
