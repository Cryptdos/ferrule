/**
 * One ladder of heights for the interface (v0.9 E64). A window is raised each time it's brought to the front, and before
 * E64 its height went up by one each time with no end, so once windows had been brought forward a score of times a list
 * put on the page's body at a fixed height (a colour list at 60) opened behind the window it came from. Now:
 *
 * - tiles, panels and their own lists keep their small heights inside their own stacking (1 to 30);
 * - windows take the band from `window` up, renumbered back into it in their order whenever raising one would pass
 *   `windowTop`, so a window never climbs past it however often windows are brought forward;
 * - what opens from a window or the canvas and is put on the page's body (a list, a menu, a tip) is at `popup`, over
 *   every window;
 * - the dock's guides and pickers over everything at `overlay`, a question that must be answered at `ask`.
 */
export const Z = { window: 40, windowTop: 800, popup: 900, overlay: 1000, ask: 10000 } as const;

/** The heights to give windows, kept in their order, when they're renumbered into their band. */
export function renumber(heights: number[]): number[] {
  const order = heights.map((h, i) => [h, i] as const).sort((a, b) => a[0] - b[0]);
  const out = new Array<number>(heights.length);
  order.forEach(([, i], k) => (out[i] = Z.window + 1 + k));
  return out;
}

/** The height a window raised to the front takes: one over the highest, renumbering first where that would pass the band. */
export function raiseHeight(mine: number, all: number[], top: number): { z: number; top: number; renumbered?: number[] } {
  if (mine === top) return { z: mine, top };
  if (top + 1 < Z.windowTop) return { z: top + 1, top: top + 1 };
  const again = renumber(all);
  const next = Z.window + 1 + all.length;
  return { z: next, top: next, renumbered: again };
}
