/**
 * The panel seen whole (v0.9 E8): one surface, the door beside its backplate, or unfolded (the backplate in the middle,
 * each side off its edge, the door beyond its hinged edge). Each surface keeps its own datum: this says only where its
 * picture sits in the panel's, in the panel's mm, so the surfaces line up. Nothing is stored; it's the screen's.
 */
import { doorLeaves, doorOwner, gaFrame, isSideView, plateOffset, plateRect, platesOf, sideOwner } from "./ga";
import type { GaItem, Page, Project } from "./model";

export type PanelView = "one" | "side" | "unfolded";
export const PANEL_VIEWS: { v: PanelView; name: string }[] = [
  { v: "one", name: "One surface" },
  { v: "side", name: "Side by side" },
  { v: "unfolded", name: "Unfolded" },
];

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

/** The backplate a surface belongs to (v0.9 E8): itself, the plate a side is of, or the plate behind a door. */
export function panelPlate(project: Project, page: Page): Page | null {
  const v = page.ga?.view;
  if (v === "backplate") return page;
  if (isSideView(v)) return sideOwner(project, page);
  if (v === "door-front" || v === "door-back") {
    const front = doorOwner(project, page);
    if (!front) return null;
    const behind = [...platesOf(project, front).values()];
    if (behind.length) return behind[0]!;
    const plates = project.pages.filter((p) => p.ga?.view === "backplate" && !p.ga.behind);
    const fronts = project.pages.filter((p) => p.ga?.view === "door-front" && !p.ga.of);
    return plates.length === 1 && fronts.length === 1 ? plates[0]! : null;
  }
  return null;
}

/** The door in front of a backplate (v0.9 E8): the door it's behind, or the panel's one door; its front's page. */
export function panelDoor(project: Project, plate: Page): Page | null {
  const off = plateOffset(project, plate);
  if (off) return off.front;
  if (plate.ga?.behind) return null;
  const plates = project.pages.filter((p) => p.ga?.view === "backplate" && !p.ga.behind);
  const fronts = project.pages.filter((p) => p.ga?.view === "door-front" && !p.ga.of && p.surface);
  return plates.length === 1 && fronts.length === 1 && !platesOf(project, fronts[0]!).size ? fronts[0]! : null;
}

/** A door's inside, where it's laid out as a surface (v0.9 E8). */
export function doorInside(project: Project, front: Page): Page | null {
  return project.pages.find((p) => p.ga?.view === "door-back" && p.ga.of === front.id && p.surface) ?? null;
}

/**
 * The surfaces drawn round `active` in a view (v0.9 E8), each placed in the panel's mm, the active one among them.
 * `inside` shows the door from inside rather than its front. Null where there's nothing to draw beside it (a layout
 * sheet, a surface with no backplate) or the view is *One surface*.
 */
export function panelPicture(project: Project, active: Page, view: PanelView, inside = false): PlacedSurface[] | null {
  if (view === "one" || !active.surface || !active.ga) return null;
  const plate = panelPlate(project, active);
  if (!plate?.ga) return null;
  const W = plate.ga.enclosure.w;
  const H = plate.ga.enclosure.h;
  const out: PlacedSurface[] = [{ page: plate, x: 0, y: 0, w: W, h: H }];
  // The door: level with the plate as it hangs in front of it (by where the plate is behind it).
  const front = panelDoor(project, plate);
  const back = front ? doorInside(project, front) : null;
  // The face asked for, or the one that's open when it's the active surface.
  const face = active.ga.view === "door-back" && back ? back : active.ga.view === "door-front" ? front : inside && back ? back : front;
  let door: PlacedSurface | null = null;
  if (front && face) {
    const f = gaFrame(project, face);
    const off = plateOffset(project, plate);
    const pr = plateRect(plate.ga);
    const fe = front.ga!.enclosure;
    // A door point (fx, fy) is in the enclosure at (fx - dx + pr.x, fy - dy + pr.y); a door of its own, centred.
    const dy = off ? pr.y - off.dy : (H - fe.h) / 2;
    door = { page: face, x: 0, y: dy + (f.y0 ?? 0), w: f.w, h: f.h };
  }
  if (view === "side") {
    if (door) out.push({ ...door, x: W + PANEL_GAP });
  } else {
    const sides = project.pages.filter((p) => isSideView(p.ga?.view) && p.ga!.of === plate.id);
    const left = sides.find((s) => s.ga!.view === "side-left");
    const right = sides.find((s) => s.ga!.view === "side-right");
    const d = plate.ga.enclosure.d ?? 0;
    let lx = 0;
    let rx = W;
    if (left) out.push({ page: left, x: (lx = -PANEL_GAP - d), y: 0, w: d, h: H });
    if (right) {
      out.push({ page: right, x: W + PANEL_GAP, y: 0, w: d, h: H });
      rx = W + PANEL_GAP + d;
    }
    if (door) {
      // Beyond its hinged edge, as it opens (a modular door's columns with it, as one surface).
      const hinge = doorLeaves(front!)[0]?.hinge ?? "left";
      out.push(hinge === "left" ? { ...door, x: lx - PANEL_GAP - door.w } : { ...door, x: rx + PANEL_GAP });
    }
  }
  return out.some((s) => s.page.id === active.id) ? out : null;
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
