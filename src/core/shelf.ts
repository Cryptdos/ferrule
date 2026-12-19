/**
 * A metal shelf (v0.9 E196): a sheet bent to an L, its upright screwed to the backplate and its tray out from the
 * upright's foot, for a part that only stands (a UPS). On a layout it's one item (`kind: "shelf"`), the upright as it's
 * seen: its width, and its upright's height; how far its tray comes out is its device's depth. Someone makes it and drills
 * for it, so it's on the bill and marked out as anything screwed down is. A part is set to stand on it (`GaItem.stands`),
 * and from then its foot is on the tray and it goes with the shelf.
 *
 * Kept to itself (it reads the model only), so whatever needs it can read it.
 */
import type { GaItem, Page } from "./model";

/** One to start, mm: its width, its upright's height and how far its tray comes out. */
export const SHELF_START = { w: 250, h: 60, d: 150 } as const;
/** Its sheet's thickness, mm: what a part stands above its foot by, and in front of its upright. */
export const SHELF_SHEET = 2;
/** How far a part's foot is dragged from the tray, mm, before it's off the shelf. */
const OFF = 40;

export const shelfName = (it: GaItem | undefined): string => it?.tag?.trim() || "Shelf";
/** Its three sizes said: *250 wide, 60 up the plate, 150 out*. */
export const shelfSays = (s: { w: number; h: number; d: number }): string => `${s.w} wide, ${s.h} up the plate, ${s.d} out`;
export const shelvesOf = (page: Page): GaItem[] => (page.gaItems ?? []).filter((it) => it.kind === "shelf");
/** The shelf a part's set to stand on, where it's still there. */
export const shelfUnder = (page: Page, it: GaItem): GaItem | undefined => (it.stands ? (page.gaItems ?? []).find((o) => o.id === it.stands && o.kind === "shelf") : undefined);
/** What stands on a shelf, left to right. */
export const onShelf = (page: Page, shelf: GaItem): GaItem[] => (page.gaItems ?? []).filter((it) => it.stands === shelf.id).sort((a, b) => a.x - b.x);
/** Whether a part could be set to stand on one: a device that isn't a handle or a terminal strip, on a layout with a shelf. */
export const canStand = (page: Page, it: GaItem): boolean => it.kind === "device" && !it.part && !it.strip && shelvesOf(page).length > 0;

const r2 = (v: number) => Math.round(v * 100) / 100;
/** Where a part stands on a shelf: its foot on the tray, its middle over it. */
export function standAt(shelf: GaItem, it: Pick<GaItem, "x" | "w" | "h">): { x: number; y: number } {
  const mid = Math.max(shelf.x, Math.min(shelf.x + shelf.w, it.x + it.w / 2));
  return { x: r2(mid - it.w / 2), y: r2(shelf.y + shelf.h - SHELF_SHEET - it.h) };
}
/** Whether a part's been dragged clear of its shelf: its foot well off the tray, or its middle past an end. */
export function offShelf(shelf: GaItem, it: GaItem): boolean {
  const mid = it.x + it.w / 2;
  return Math.abs(it.y + it.h - (shelf.y + shelf.h - SHELF_SHEET)) > OFF || mid < shelf.x || mid > shelf.x + shelf.w;
}
/** Each part set to stand on a shelf put on its tray, as either is moved or sized; one whose shelf has gone, let go. */
export function seatOnShelves(page: Page): boolean {
  let changed = false;
  for (const it of page.gaItems ?? []) {
    if (!it.stands) continue;
    const shelf = shelfUnder(page, it);
    if (!shelf) {
      delete it.stands;
      changed = true;
      continue;
    }
    const at = standAt(shelf, it);
    if (it.x === at.x && it.y === at.y) continue;
    Object.assign(it, at);
    changed = true;
  }
  return changed;
}
