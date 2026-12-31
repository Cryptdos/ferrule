/**
 * A description that says its own tag (E759, from the timed run of 30 Dec 2026: 32 sensors filled down with the first's
 * *FCU-02-N-01 supply air temperature*). Copied to another plant, filled down, or kept as its tag's changed, it says that
 * plant's tag in its place. Words only: no pattern is made or taught by it, and one that follows its pattern is its pattern's.
 */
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
  if (!description || !item.tag || saidFront(item.tag, description)) return undefined;
  const n = partsOf(item.tag).length;
  return project.plant.find((q) => q.id !== item.id && !q.module && q.description === description && partsOf(q.tag).length === n && !!saidFront(q.tag, description));
}
/** A description filled, pasted or copied on to a plant: another's words say this one's tag. */
export function ownWords(project: Project, item: Pick<PlantItem, "id" | "tag">, description: string): string {
  const from = wordsOf(project, item, description);
  return from ? onTag(description, from.tag, item.tag) : description;
}
/** The plant whose descriptions say another's tag, by the one they're copied from (Check's). */
export function copiedWords(project: Project): { from: PlantItem; items: PlantItem[] }[] {
  const by = new Map<string, { from: PlantItem; items: PlantItem[] }>();
  for (const it of project.plant) {
    if (it.module || it.descByTag) continue;
    const from = wordsOf(project, it, it.description);
    if (from) by.set(from.id, { from, items: [...(by.get(from.id)?.items ?? []), it] });
  }
  return [...by.values()];
}
/** Each its own tag in its words (Check's *Use their own*). How many. */
export function useOwnTags(project: Project, fromId: string): number {
  const found = copiedWords(project).find((x) => x.from.id === fromId);
  for (const it of found?.items ?? []) it.description = onTag(it.description, found!.from.tag, it.tag);
  return found?.items.length ?? 0;
}
