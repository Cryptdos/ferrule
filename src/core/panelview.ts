/**
 * The panel on one canvas (v0.9 E12; it was seen whole by v0.9 E8's three views): every surface at 1 to 1, each where
 * it's placed (its `place`), or with none where *Arrange as net* puts it: the backplate, each side off its edge, the
 * door beyond its hinged edge and its inside beyond that. Each surface keeps its own datum: its place says only where
 * its picture sits on the canvas, in mm, so the surfaces line up.
 */
import { doorLeaves, doorOwner, gaFrame, isSideView, plateOffset, plateRect, platesOf, sideOwner } from "./ga";
import type { GaItem, Page, Project } from "./model";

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
 * A backplate's net (v0.9 E12, E8's *Unfolded*): it at the origin, each side off its edge, its door beyond the door's
 * hinged edge and the door's inside beyond that; in the canvas's mm.
 */
function netOf(project: Project, plate: Page): PlacedSurface[] {
  const W = plate.ga!.enclosure.w;
  const H = plate.ga!.enclosure.h;
  const out: PlacedSurface[] = [{ page: plate, x: 0, y: 0, w: W, h: H }];
  const sides = project.pages.filter((p) => p.surface && isSideView(p.ga?.view) && p.ga!.of === plate.id);
  const left = sides.find((s) => s.ga!.view === "side-left");
  const right = sides.find((s) => s.ga!.view === "side-right");
  const d = plate.ga!.enclosure.d ?? 0;
  let lx = 0;
  let rx = W;
  if (left) out.push({ page: left, x: (lx = -PANEL_GAP - d), y: 0, w: d, h: H });
  if (right) {
    out.push({ page: right, x: W + PANEL_GAP, y: 0, w: d, h: H });
    rx = W + PANEL_GAP + d;
  }
  const front = panelDoor(project, plate);
  if (front?.surface) {
    // Level with the plate as it hangs in front of it (by where the plate is behind it); a door of its own, centred.
    const off = plateOffset(project, plate);
    const pr = plateRect(plate.ga!);
    const fe = front.ga!.enclosure;
    const dy = off ? pr.y - off.dy : (H - fe.h) / 2;
    const hinge = doorLeaves(front)[0]?.hinge ?? "left";
    // Beyond its hinged edge, as it opens (a modular door's columns with it, as one surface); its inside beyond it.
    for (const face of [front, doorInside(project, front)]) {
      if (!face) continue;
      const f = gaFrame(project, face);
      const y = dy + (f.y0 ?? 0);
      if (hinge === "left") {
        lx = lx - PANEL_GAP - f.w;
        out.push({ page: face, x: lx, y, w: f.w, h: f.h });
      } else {
        out.push({ page: face, x: rx + PANEL_GAP, y, w: f.w, h: f.h });
        rx = rx + PANEL_GAP + f.w;
      }
    }
  }
  return out;
}

/**
 * Every surface's place in the net (v0.9 E12): each backplate's net, side by side left to right, then each surface in
 * none (a door with no backplate, its inside beside it), each beside the last. The surfaces' top edges are at 0, but
 * where a net hangs a door level with its plate.
 */
export function netPlaces(project: Project): Map<string, { x: number; y: number }> {
  const out = new Map<string, { x: number; y: number }>();
  const surfaces = project.pages.filter((p) => p.surface && p.ga);
  let cursor = 0;
  const lay = (group: PlacedSurface[]) => {
    if (!group.length) return;
    const x0 = Math.min(...group.map((s) => s.x));
    const x1 = Math.max(...group.map((s) => s.x + s.w));
    for (const s of group) out.set(s.page.id, { x: s.x - x0 + cursor, y: s.y });
    cursor += x1 - x0 + 2 * PANEL_GAP;
  };
  const one = (s: Page, x: number): PlacedSurface => {
    const f = gaFrame(project, s);
    return { page: s, x, y: f.y0 ?? 0, w: f.w, h: f.h };
  };
  for (const plate of surfaces.filter((p) => p.ga!.view === "backplate")) lay(netOf(project, plate).filter((s) => !out.has(s.page.id)));
  for (const s of surfaces) {
    // A door's inside goes with its front.
    if (out.has(s.id) || (s.ga!.view === "door-back" && s.ga!.of && surfaces.some((f) => f.id === s.ga!.of))) continue;
    const group = [one(s, 0)];
    const inside = s.ga!.view === "door-front" ? doorInside(project, s) : null;
    if (inside && !out.has(inside.id)) group.push(one(inside, group[0]!.w + PANEL_GAP));
    lay(group);
  }
  for (const s of surfaces) if (!out.has(s.id)) lay([one(s, 0)]);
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

/** The canvas round `active` (v0.9 E12): every surface, `active` among them; null on a sheet. */
export function panelPicture(project: Project, active: Page): PlacedSurface[] | null {
  if (!active.surface || !active.ga) return null;
  const all = panelCanvas(project);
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
