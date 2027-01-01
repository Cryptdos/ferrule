/**
 * The generic part (v0.9 E226, R52): what's purely physical and on no schematic (a grommet, a tray, a bracket, a drawing pocket, a
 * louvre; never an operator screen, which is plant, v0.9 E373), mocked up on the panel with its size, its depth and its cut-out. It's never a part or a device of its
 * own. One on a backplate can have another part standing on it (a tray with a UPS, v0.9 E196): the part's foot is on its
 * top edge, or on a shelf's floor (v0.9 E931), it goes with it, and the pack doesn't mark it out as screwed down.
 *
 * Kept to itself (it reads the model only), so whatever needs it can read it.
 */
import type { GaItem, Page } from "./model";

/** Is a thing on a layout the generic part: a device on no schematic. */
export const isGeneric = (it: Pick<GaItem, "kind" | "refs" | "module" | "part">): boolean => it.kind === "device" && !it.refs?.length && !it.module && !it.part;

/** The parts something can stand on, on a backplate: its generic parts, but one that stands on something itself. */
export const standsFor = (page: Page, it?: GaItem): GaItem[] => (page.ga?.view === "backplate" ? (page.gaItems ?? []).filter((o) => isGeneric(o) && o.id !== it?.id && !o.stands) : []);
/** What a part's set to stand on, where it's still there. */
export const standUnder = (page: Page, it: GaItem): GaItem | undefined => (it.stands ? (page.gaItems ?? []).find((o) => o.id === it.stands && isGeneric(o)) : undefined);
/** What stands on a part, left to right. */
export const standingOn = (page: Page, under: GaItem): GaItem[] => (page.gaItems ?? []).filter((it) => it.stands === under.id).sort((a, b) => a.x - b.x);
/** Whether a part could be set to stand on one: not a handle or a part something stands on already. */
export const canStand = (page: Page, it: GaItem): boolean => it.kind === "device" && !it.part && !standingOn(page, it).length && standsFor(page, it).length > 0;

/**
 * A shelf (v0.9 E931, ruled 1 Jan 2027, 20:22): a generic part drawn at its full size from the front, its outline its back,
 * which is what's marked out and screwed down; its floor along its foot, its sides sloping from its back's top down to a
 * lip along its front. Its steel's thickness and its lip's height, mm.
 */
export const SHELF = { t: 2, lip: 15 } as const;
export const isShelf = (it: Pick<GaItem, "shape">): boolean => it.shape === "shelf";

/** How far a part's foot is dragged from what it stands on, mm, before it's off it. */
const OFF = 40;
const r2 = (v: number) => Math.round(v * 100) / 100;
/** How far down what's stood on a part's foot is: its top edge, or a shelf's floor. */
const footOn = (under: GaItem): number => (isShelf(under) ? under.y + under.h - SHELF.t : under.y);
/** Where a part stands on another: its foot on its top edge, its middle over it; on a shelf's floor, between its sides where it fits. */
function standAt(under: GaItem, it: Pick<GaItem, "x" | "w" | "h">): { x: number; y: number } {
  if (isShelf(under)) {
    const [lo, hi] = [under.x + SHELF.t, under.x + under.w - SHELF.t - it.w];
    return { x: r2(lo <= hi ? Math.max(lo, Math.min(hi, it.x)) : under.x + (under.w - it.w) / 2), y: r2(footOn(under) - it.h) };
  }
  const mid = Math.max(under.x, Math.min(under.x + under.w, it.x + it.w / 2));
  return { x: r2(mid - it.w / 2), y: r2(under.y - it.h) };
}
/** Whether a part's been dragged clear of what it stood on: its foot well off it, or its middle past an end. */
export function offStand(under: GaItem, it: GaItem): boolean {
  const mid = it.x + it.w / 2;
  return Math.abs(it.y + it.h - footOn(under)) > OFF || mid < under.x || mid > under.x + under.w;
}
/** Each part set to stand on another put on it, as either is moved or sized; one whose stand has gone, let go. */
export function seatStanding(page: Page): boolean {
  let changed = false;
  for (const it of page.gaItems ?? []) {
    if (!it.stands) continue;
    const under = standUnder(page, it);
    if (!under) {
      delete it.stands;
      changed = true;
      continue;
    }
    const at = standAt(under, it);
    if (it.x === at.x && it.y === at.y) continue;
    Object.assign(it, at);
    changed = true;
  }
  return changed;
}
