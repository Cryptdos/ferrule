/**
 * The generic part (v0.9 E226, R52): what's purely physical and on no schematic (a grommet, a tray, a bracket, a drawing pocket, a
 * louvre; never an operator screen, which is plant, v0.9 E373), mocked up on the panel with its size, its depth and its cut-out. It's never a part or a device of its
 * own. One on a backplate can have another part standing on it (a tray with a UPS, v0.9 E196): the part's foot is on its
 * top edge, it goes with it, and the pack doesn't mark it out as screwed down.
 *
 * Kept to itself (it reads the model only), so whatever needs it can read it.
 */
import type { GaItem, Page } from "./model";

/** Is a thing on a layout the generic part: a device on no schematic. */
export const isGeneric = (it: Pick<GaItem, "kind" | "refs" | "module" | "part" | "strip">): boolean => it.kind === "device" && !it.refs?.length && !it.module && !it.part && !it.strip;

/** The parts something can stand on, on a backplate: its generic parts, but one that stands on something itself. */
export const standsFor = (page: Page, it?: GaItem): GaItem[] => (page.ga?.view === "backplate" ? (page.gaItems ?? []).filter((o) => isGeneric(o) && o.id !== it?.id && !o.stands) : []);
/** What a part's set to stand on, where it's still there. */
export const standUnder = (page: Page, it: GaItem): GaItem | undefined => (it.stands ? (page.gaItems ?? []).find((o) => o.id === it.stands && isGeneric(o)) : undefined);
/** What stands on a part, left to right. */
export const standingOn = (page: Page, under: GaItem): GaItem[] => (page.gaItems ?? []).filter((it) => it.stands === under.id).sort((a, b) => a.x - b.x);
/** Whether a part could be set to stand on one: not a handle, a terminal strip or a part something stands on already. */
export const canStand = (page: Page, it: GaItem): boolean => it.kind === "device" && !it.part && !it.strip && !standingOn(page, it).length && standsFor(page, it).length > 0;

/** How far a part's foot is dragged from what it stands on, mm, before it's off it. */
const OFF = 40;
const r2 = (v: number) => Math.round(v * 100) / 100;
/** Where a part stands on another: its foot on its top edge, its middle over it. */
export function standAt(under: GaItem, it: Pick<GaItem, "x" | "w" | "h">): { x: number; y: number } {
  const mid = Math.max(under.x, Math.min(under.x + under.w, it.x + it.w / 2));
  return { x: r2(mid - it.w / 2), y: r2(under.y - it.h) };
}
/** Whether a part's been dragged clear of what it stood on: its foot well off it, or its middle past an end. */
export function offStand(under: GaItem, it: GaItem): boolean {
  const mid = it.x + it.w / 2;
  return Math.abs(it.y + it.h - under.y) > OFF || mid < under.x || mid > under.x + under.w;
}
/** Each part set to stand on another put on its top edge, as either is moved or sized; one whose stand has gone, let go. */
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
