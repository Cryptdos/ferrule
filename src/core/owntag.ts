/**
 * A description that says its own tag (E759, from the timed run of 30 Dec 2026: 32 sensors filled down with the first's
 * *FCU-02-N-01 supply air temperature*). Copied to another plant, filled down, or kept as its tag's changed, it says that
 * plant's tag in its place. Words only: no pattern is made or taught by it, and one that follows its pattern is its pattern's.
 */
import { projectMemo, worksKept } from "./elementindex";
import type { PlantItem, Project } from "./model";

const escaped = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The words as a tag of their own, not the start or the middle of a longer one. */
const asTag = (front: string) => new RegExp(`(?<![A-Za-z0-9-])${escaped(front)}(?![A-Za-z0-9]|-[A-Za-z0-9])`, "g");
const partsOf = (tag: string) => tag.split("-");

/** The front of a tag its description says, two parts of it at least and a number in it: *FCU-02-N-01* of FCU-02-N-01-TT. */
export function saidFront(tag: string, description: string): string | undefined {
  const parts = partsOf(tag);
  for (let n = parts.length; n >= 2; n--) {
    const front = parts.slice(0, n).join("-");
    if (/\d/.test(front) && asTag(front).test(description)) return front;
  }
  return undefined;
}
/** A description as it reads on another tag: the front of its own that it says, that tag's. As it was where it says none. */
export function onTag(description: string, was: string, now: string): string {
  const front = was && now && was !== now ? saidFront(was, description) : undefined;
  if (!front) return description;
  const to = partsOf(now);
  const n = partsOf(front).length;
  return to.length < n ? description : description.replace(asTag(front), to.slice(0, n).join("-"));
}
/** The plant whose words these are, its own tag in them, where they'd be on a plant of another: a copy not put right. */
export function wordsOf(project: Project, item: Pick<PlantItem, "id" | "tag">, description: string): PlantItem | undefined {
  // The front of a tag is two parts of it at least, with a number: words with none of that say no tag, whoever's they are.
  if (!item.tag || !/[A-Za-z0-9]-[A-Za-z0-9]/.test(description) || !/\d/.test(description) || saidFront(item.tag, description)) return undefined;
  const n = partsOf(item.tag).length;
  const its = (q: PlantItem) => !q.module && q.description === description && !!saidFront(q.tag, description);
  const them = worksKept(project) ? sayingTheirOwn(project).get(description) : project.plant.filter((q) => q.description === description && its(q));
  return them?.find((q) => q.id !== item.id && partsOf(q.tag).length === n);
}
/** Each description that says the tag of the plant it's on, with every such plant in the project's order. */
const sayingTheirOwn = (project: Project): Map<string, PlantItem[]> =>
  projectMemo(project, project, "sayingTheirOwn", () => {
    const out = new Map<string, PlantItem[]>();
    for (const q of project.plant) if (!q.module && q.description && saidFront(q.tag, q.description)) out.set(q.description, [...(out.get(q.description) ?? []), q]);
    return out;
  });
/** A description filled, pasted or copied on to a plant: another's words say this one's tag. */
export function ownWords(project: Project, item: Pick<PlantItem, "id" | "tag">, description: string): string {
  const from = wordsOf(project, item, description);
  return from ? onTag(description, from.tag, item.tag) : description;
}
