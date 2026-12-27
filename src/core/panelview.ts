/**
 * The panel on one canvas (v0.9 E12; it was seen whole by v0.9 E8's three views): every surface at 1 to 1, each where
 * it's placed (its `place`), or with none where *Arrange as net* puts it (v0.9 E85): in a row, the door's inside, the
 * door, the left side, the backplates where they are in the panel, the right side and each internal wall's faces; the
 * top above the backplate and the bottom below it. Each surface keeps its own datum: its place says only where its
 * picture sits on the canvas, in mm, so the surfaces line up.
 */
import { doorOwner, gaFrame, panelFront, panelPlates, panelWall, plateCell, railNumber, sideOwner } from "./ga";
import type { GaItem, GaView, Page, Project } from "./model";
import type { DropRail } from "./strips";

/** The gap between two surfaces laid side by side, mm. */
export const PANEL_GAP = 100;

/** Where a surface's picture is (v0.9 E8): its drawn area's top left (its frame's corner) in the panel's mm, and its size. */
export interface PlacedSurface {
  page: Page;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The backplate a surface belongs to (v0.9 E8): itself, or the panel's first. */
export function panelPlate(project: Project, page: Page): Page | null {
  if (page.ga?.view === "backplate") return page;
  if (doorOwner(project, page) || page.ga) return sideOwner(project, page) ?? panelPlates(project)[0] ?? null;
  return null;
}

/** A door's inside, where it's laid out as a surface (v0.9 E8). */
export function doorInside(project: Project, front: Page): Page | null {
  return project.pages.find((p) => p.ga?.view === "door-back" && p.ga.of === front.id && p.surface) ?? null;
}

/**
 * Every surface's place in the net (v0.9 E12, E85), in the canvas's mm: the row's tops level at 0, no two over each
 * other (v0.9 E86). A surface that's none of the panel's goes beyond the rest, beside the last.
 */
export function netPlaces(project: Project): Map<string, { x: number; y: number }> {
  const out = new Map<string, { x: number; y: number }>();
  const surfaces = project.pages.filter((p) => p.surface && p.ga);
  const size = (p: Page) => gaFrame(project, p);
  const of = (view: string) => surfaces.filter((p) => p.ga!.view === view);
  let x = 0;
  const next = (p: Page | null | undefined, y = 0) => {
    if (!p || out.has(p.id)) return;
    out.set(p.id, { x, y });
    x += size(p).w + PANEL_GAP;
  };
  const front = panelFront(project);
  const door = front?.surface ? front : null;
  next(door ? doorInside(project, door) : null);
  next(door);
  next(of("side-left")[0]);
  // The backplates where they are in the panel, side by side as they are in it, the top over them and the bottom under.
  const plates = panelPlates(project).filter((p) => p.surface);
  const whole = project.panel ?? { w: Math.max(0, ...plates.map((p) => plateCell(p).x + plateCell(p).w)), h: Math.max(0, ...plates.map((p) => plateCell(p).y + plateCell(p).h)) };
  const [top, bottom] = [of("top")[0], of("bottom")[0]];
  if (project.panel || plates.length === 1) {
    for (const p of plates) out.set(p.id, { x: x + plateCell(p).x, y: plateCell(p).y });
    if (top) out.set(top.id, { x, y: -PANEL_GAP - size(top).h });
    if (bottom) out.set(bottom.id, { x, y: whole.h + PANEL_GAP });
    if (plates.length || top || bottom) x += whole.w + PANEL_GAP;
  }
  next(of("side-right")[0]);
  for (const w of of("wall")) {
    const wall = panelWall(project, w.ga!.wall?.id);
    next(w, wall?.upright ? wall.from : 0);
  }
  for (const s of surfaces) next(s);
  return out;
}

/** Where a surface sits on the canvas (v0.9 E12): its place, or where the net puts it. */
export function surfacePlace(project: Project, page: Page, net?: Map<string, { x: number; y: number }>): { x: number; y: number } {
  return page.place ?? (net ?? netPlaces(project)).get(page.id) ?? { x: 0, y: 0 };
}

/** The panel's canvas (v0.9 E12): every surface where it sits, at 1 to 1. */
export function panelCanvas(project: Project): PlacedSurface[] {
  const net = netPlaces(project);
  return project.pages
    .filter((p) => p.surface && p.ga)
    .map((p) => {
      const f = gaFrame(project, p);
      return { page: p, ...surfacePlace(project, p, net), w: f.w, h: f.h };
    });
}

/**
 * The panel's views (v0.9 E116): the *Net*, every surface where it's placed, the one laid out on; and three presets of
 * it, each showing only its own surfaces together. Nothing's copied: an edit in one is an edit on the net.
 */
export type PanelView = "net" | "door" | "backplate" | "field";
export const PANEL_VIEWS: { view: PanelView; name: string; title: string }[] = [
  { view: "net", name: "Net", title: "Every surface of the panel, where it's placed: the panel unfolded" },
  { view: "door", name: "Door", title: "The door and its inside alone, side by side" },
  { view: "backplate", name: "Backplate", title: "The backplates alone, and the internal walls' faces beside them" },
  { view: "field", name: "Field", title: "The door beside the backplates, as you'd stand at the open panel" },
];
const SHOWS: Record<Exclude<PanelView, "net">, GaView[]> = {
  door: ["door-front", "door-back"],
  backplate: ["backplate", "wall"],
  field: ["door-front", "backplate"],
};

/** Whether a view of the panel shows a surface. */
export const inView = (view: PanelView, page: Pick<Page, "ga">): boolean => view === "net" || (!!page.ga && SHOWS[view].includes(page.ga.view));

/** A preset's surfaces (v0.9 E116), tops level, left to right as `SHOWS` has them; the backplates where they are in the panel. */
function presetPicture(project: Project, view: Exclude<PanelView, "net">): PlacedSurface[] {
  const out: PlacedSurface[] = [];
  const surfaces = project.pages.filter((p) => p.surface && p.ga);
  let x = 0;
  for (const kind of SHOWS[view]) {
    const own = surfaces.filter((p) => p.ga!.view === kind);
    if (kind === "backplate" && own.length) {
      const cells = own.map((p) => ({ p, c: plateCell(p) }));
      for (const { p, c } of cells) out.push({ page: p, x: x + c.x, y: c.y, w: gaFrame(project, p).w, h: gaFrame(project, p).h });
      x += Math.max(...cells.map(({ c }) => c.x + c.w)) + PANEL_GAP;
    } else
      for (const p of own) {
        const f = gaFrame(project, p);
        out.push({ page: p, x, y: 0, w: f.w, h: f.h });
        x += f.w + PANEL_GAP;
      }
  }
  return out;
}

/**
 * The canvas round `active` (v0.9 E12): every surface, or in a preset its own (v0.9 E116), `active` among them; null on
 * a sheet. A surface the preset doesn't show is shown on the net.
 */
export function panelPicture(project: Project, active: Page, view: PanelView = "net"): PlacedSurface[] | null {
  if (!active.surface || !active.ga) return null;
  const all = view !== "net" && inView(view, active) ? presetPicture(project, view) : panelCanvas(project);
  return all.some((s) => s.page.id === active.id) ? all : null;
}

/** An item's middle in the panel's mm (v0.9 E8), as its surface's picture is placed. */
export function inPanel(s: PlacedSurface, it: Pick<GaItem, "x" | "y" | "w" | "h">, project: Project): [number, number] {
  const f = gaFrame(project, s.page);
  return [s.x + (it.x + it.w / 2 - f.x0), s.y + (it.y + it.h / 2 - (f.y0 ?? 0))];
}

/**
 * The guide across two surfaces (v0.9 E8): parts on the other surfaces whose middle is level with the one being moved
 * (within `tol` mm), in the panel's mm. Offered, never moved to (R31).
 */
export function levelAcross(project: Project, picture: PlacedSurface[], activeId: string, moving: Pick<GaItem, "x" | "y" | "w" | "h">, tol = 0.5): { y: number; x0: number; x1: number; ids: string[] } | null {
  const me = picture.find((s) => s.page.id === activeId);
  if (!me) return null;
  const [mx, my] = inPanel(me, moving, project);
  const hits: { id: string; x: number }[] = [];
  for (const s of picture) {
    if (s.page.id === activeId) continue;
    for (const it of s.page.gaItems ?? []) {
      if (it.kind !== "device") continue;
      const [x, y] = inPanel(s, it, project);
      if (Math.abs(y - my) <= tol) hits.push({ id: it.id, x });
    }
  }
  if (!hits.length) return null;
  const xs = [mx, ...hits.map((h) => h.x)];
  return { y: my, x0: Math.min(...xs), x1: Math.max(...xs), ids: hits.map((h) => h.id) };
}

/**
 * The rails a strip dragged on Panel's canvas may go onto (v0.9 E461; v0.9 E546): its surface's other rails, then those
 * of every other surface on the canvas, each with what takes the dragged strip's surface's mm to its own (its picture's
 * place less this one's, each from its own datum), named *rail 2*, or *rail 1 on Backplate C2*. Its surface's alone
 * were offered (v0.9 E461), so a strip on a backplate with one rail could go to no other.
 */
export function dropRails(project: Project, page: Page, picture: PlacedSurface[] | null, not: string): DropRail[] {
  const rails = (pg: Page) => (pg.gaItems ?? []).filter((r) => r.kind === "rail" && r.id !== not);
  const out: DropRail[] = rails(page).map((rail) => ({ page: page.id, rail, off: [0, 0], name: `rail ${railNumber(page, rail)}` }));
  const here = picture?.find((s) => s.page.id === page.id);
  if (!picture || !here) return out;
  const fh = gaFrame(project, page);
  for (const s of picture) {
    if (s.page.id === page.id) continue;
    const fs = gaFrame(project, s.page);
    const off: [number, number] = [here.x - fh.x0 - (s.x - fs.x0), here.y - (fh.y0 ?? 0) - (s.y - (fs.y0 ?? 0))];
    for (const rail of rails(s.page)) out.push({ page: s.page.id, rail, off, name: `rail ${railNumber(s.page, rail)} on ${s.page.title}` });
  }
  return out;
}
