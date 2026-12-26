/**
 * The panel's layouts exported (v0.9 E13; E1's was a surface a page, from the surfaces as drawn): generated as an
 * orthographic set from the panel's canvas, split across pages as they need, each page at a stated scale, and the
 * panel data and build notes on a page of their own.
 */
import { panelSet } from "./annotations";
import { GA_ORIGIN, GA_SCALES, panelFront, panelPlates, viewRect } from "./ga";
import { UNIT_MM } from "./geometry";
import type { Element, GaItem, Page, Project } from "./model";
import { doorInside } from "./panelview";
import { localGeometry } from "./symbols";
import { elementTexts } from "./tags";

/** The gap between two views on a page, paper mm, and the room each takes beside it for its title and size. */
const LAYOUT_VIEW_GAP = 10;
const SIDE_ROOM = 12;
const HEAD_ROOM = 16;

/** Whether anything is laid out on a surface itself: a part, a rail, a plate, a dimension, a note. */
const laidOut = (s: Page): boolean => !!(s.gaItems?.length || s.elements.length);

/**
 * The views the set is drawn from (v0.9 E13), in their order: the panel's front elevation (the door, with the left side
 * to its left and the right side to its right, as seen from outside), then each backplate, the door's inside, the top
 * and the bottom, and each internal wall's faces (v0.9 E150). The door and the backplates are always there; any other
 * only where something's laid out on it. Then any surface that's none of the panel's, by itself.
 */
export function layoutGroups(project: Project): Page[][] {
  const surfaces = project.pages.filter((p) => p.surface && p.ga);
  const used = new Set<string>();
  const out: Page[][] = [];
  const take = (pages: (Page | null | undefined)[]) => {
    const g = pages.filter((p): p is Page => !!p && !used.has(p.id));
    for (const p of g) used.add(p.id);
    if (g.length) out.push(g);
  };
  const of = (view: string) => surfaces.filter((s) => s.ga!.view === view);
  const some = (view: string) => of(view).filter(laidOut);
  const front = panelFront(project);
  const door = front?.surface ? front : null;
  take([some("side-left")[0], door, some("side-right")[0]]);
  for (const plate of panelPlates(project)) if (plate.surface) take([plate]);
  const inside = door ? doorInside(project, door) : null;
  take([inside && laidOut(inside) ? inside : null]);
  take([...some("top"), ...some("bottom")]);
  const faces = some("wall");
  for (const id of new Set(faces.map((f) => f.ga!.wall?.id))) take(faces.filter((f) => f.ga!.wall?.id === id));
  for (const s of surfaces) if (!used.has(s.id) && !["side-left", "side-right", "door-back", "top", "bottom", "wall"].includes(s.ga!.view)) take([s]);
  return out;
}

/**
 * A view's width in the panel's mm (v0.9 E13): its surface's, or with its notes as far as they reach to its right
 * (they're laid out beside it at its own scale, and drawn with the view at the view's), so the next view clears them.
 */
function viewWidth(project: Project, s: Page, withNotes: boolean): number {
  const r = viewRect(project, s);
  if (!withNotes || !s.elements.length) return r.w;
  const right = Math.max(...s.elements.map((el) => {
    const b = localGeometry(el, elementTexts(el, project)).bbox;
    return el.pos[0] + b.x + b.w;
  }));
  return Math.max(r.w, (right - GA_ORIGIN[0]) * UNIT_MM * s.ga!.scale);
}

/** The largest layout scale (1:n) at which `views` fit across one page side by side, and whether any does. */
function rowScale(project: Project, views: Page[], room: { w: number; h: number }, withNotes: boolean): { n: number; fits: boolean } {
  const rs = views.map((s) => ({ w: viewWidth(project, s, withNotes), h: viewRect(project, s).h }));
  const n = GA_SCALES.find((k) => rs.reduce((a, r) => a + r.w / k + SIDE_ROOM, 0) + LAYOUT_VIEW_GAP * (rs.length - 1) <= room.w && Math.max(...rs.map((r) => r.h / k)) + HEAD_ROOM <= room.h);
  return n === undefined ? { n: GA_SCALES[GA_SCALES.length - 1]!, fits: false } : { n, fits: true };
}

/** A page of the export (a layout sheet that isn't in the set), its views in a row at 1:n, tops level. */
function layoutPage(project: Project, id: string, title: string, views: Page[], n: number, withNotes: boolean): Page {
  const k = 1 / n;
  let x = 0;
  const items: GaItem[] = views.map((s) => {
    const r = viewRect(project, s);
    const it: GaItem = { id: `${s.id}#export`, kind: "frame", surface: s.id, x, y: 0, w: r.w * k, h: r.h * k, zoom: k, ...(withNotes ? {} : { plain: true as const }) };
    x += viewWidth(project, s, withNotes) * k + SIDE_ROOM + LAYOUT_VIEW_GAP;
    return it;
  });
  return { id, number: 0, title, boundaryY: null, sections: [], elements: [], segments: [], ga: { scale: 1, enclosure: { w: 1, h: 1 }, view: "detail" as const }, gaItems: items };
}

/**
 * The export's pages (v0.9 E13): the views of `layoutGroups`, a group's views always together, at the largest layout
 * scale that fits; a group shares a page with the one before only where that costs neither of them a smaller scale
 * (each page says its scale). A group too big for a page at the smallest scale is a page of its own at it. Then the
 * panel data and build notes on a page of their own, where either has a row ticked with a value.
 */
export function layoutsToExport(project: Project, withNotes: boolean, room: { w: number; h: number }): Page[] {
  const pages: Page[] = [];
  let row: Page[][] = [];
  const flush = () => {
    if (!row.length) return;
    const views = row.flat();
    const n = rowScale(project, views, room, withNotes).n;
    pages.push(layoutPage(project, `${views[0]!.id}#layout`, views.map((v) => v.title || "Surface").join(" · "), views, n, withNotes));
    row = [];
  };
  for (const g of layoutGroups(project)) {
    if (row.length) {
      const together = rowScale(project, [...row.flat(), ...g], room, withNotes);
      const apart = Math.max(...[...row, g].map((x) => rowScale(project, x, room, withNotes).n));
      if (!together.fits || together.n > apart) flush();
    }
    row.push(g);
  }
  flush();
  // The panel data and build notes (v0.9 E14), on a page of their own, where something's typed in them: a row that's one
  // of the panel's settings (v0.9 E457) always has the panel's to print, so it doesn't bring the page by itself.
  const shown = (["panel", "build"] as const).filter((w) => panelSet(project, w).some((r) => r.on && r.value.trim()));
  if (shown.length) {
    const table = (which: "panel" | "build", x: number): Element => ({ id: `layouts#${which}`, symbol: "paneldata", tag: "", label: "", pos: [x, 4], rot: 0, zone: "internal", params: { which }, links: [] });
    const page = layoutPage(project, "layouts#notes", "Panel data and build notes", [], 1, withNotes);
    page.gaItems = [];
    page.elements = shown.map((w, i) => table(w, 6 + i * 74));
    pages.push(page);
  }
  return pages;
}
