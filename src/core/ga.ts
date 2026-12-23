/**
 * General arrangement (GA) drawings: the panel's layout at true scale, a
 * view of the backplate or the door. Items are DIN rails, trunking, notes
 * and the devices from the schematic, each sized from a library of generic
 * sizes the project can change. A device on the GA refers to its schematic
 * element, so the GA shows its tag and the schematic can say what's not
 * yet placed.
 *
 * GA items are kept in real millimetres, measured from the enclosure's
 * top-left corner; they're drawn at the sheet's scale.
 */
import { isCommando, isSocket, socketSize, socketWords } from "./sockets";
import { BACKPLATE_OFF, EARTH_BAR, plantLabel } from "./model";
import { AREA_UNITS, UNIT_MM, type Vec } from "./geometry";
import { gridNames } from "./tiling";
import type { DoorCell, DoorLeaf, Element, GaDimPoint, GaItem, GaSettings, GaView, Page, PanelBox, PanelWall, PlantItem, Project, TextPlace } from "./model";
import { SURFACE_TITLES, sheetName } from "./panel";
import { isMccb, type Mounting, type ProjectDevice } from "./devices";
import { LAMP_COLOURS, OPERATOR_NAMES, contactKind, contactOperator, getSymbol, isTimerCoil, isProtective, selectorPoles, selectorPositions } from "./symbols";
import { controllerName, modulesOf, viewsOf } from "./modules";
import { buttonOf, isSlave, lampIn, slavesOf } from "./xref";
import { PAN_START, onPan, panName, panOf, panSeats, panSize, seatOf } from "./pan";
import { isGeneric, seatStanding, standingOn } from "./stands";
import { resolveFields } from "./fields";
import { overCut } from "./plateshape";
import { displayTag } from "./tags";
import { CAP_HEIGHT, textWidth } from "./textwidth";
import { STRIP_PART_W, TERMINAL_KINDS, TERMINAL_NAMES, stripExtent, stripPieces, terminalSuits, type StripPiece } from "./strips";

/** Where the enclosure's top-left corner sits on the sheet, in grid units. */
export const GA_ORIGIN: Vec = [8, 9];

/** Scales offered, as 1:n. */
export const GA_SCALES = [1, 2, 2.5, 5, 10, 15, 20];

/** Real millimetres to grid units on a GA sheet. */
export function mmToUnits(ga: Pick<GaSettings, "scale">, mm: number): number {
  return mm / ga.scale / UNIT_MM;
}

/**
 * What part of the panel a sheet shows, in the sheet's own mm: from x0
 * across w (one leaf of a door, or all of it), h high. A position x mm on the
 * panel is drawn at x - x0.
 */
export interface GaFrame {
  scale: number;
  x0: number;
  /** From the top: one door of a modular door starts lower down (v0.4.x M13). Unset: 0. */
  y0?: number;
  w: number;
  h: number;
}

/** A real position on the panel (mm from the enclosure's corner, or a backplate's) to grid units on the sheet. */
export function gaToSheet(ga: Pick<GaFrame, "scale"> & { x0?: number; y0?: number }, p: Vec): Vec {
  return [GA_ORIGIN[0] + mmToUnits(ga, p[0] - (ga.x0 ?? 0)), GA_ORIGIN[1] + mmToUnits(ga, p[1] - (ga.y0 ?? 0))];
}

/** The other way: a point on the sheet to real mm on the panel. */
export function sheetToGa(ga: Pick<GaFrame, "scale"> & { x0?: number; y0?: number }, p: Vec): Vec {
  return [(p[0] - GA_ORIGIN[0]) * UNIT_MM * ga.scale + (ga.x0 ?? 0), (p[1] - GA_ORIGIN[1]) * UNIT_MM * ga.scale + (ga.y0 ?? 0)];
}

// ---------------------------------------------------------------------------
// Doors: front and back views, one or two leaves

export const VIEW_NAMES: Record<GaView, string> = { backplate: "Backplate", "door-front": "Door front", "door-back": "Door back", "side-left": "Left side", "side-right": "Right side", top: "Top", bottom: "Bottom", wall: "Internal wall", detail: "Detail" };
export const isDoorView = (v: GaView | undefined) => v === "door-front" || v === "door-back";
/** A side of the enclosure (v0.9 E4), left or right, seen from outside. */
export const isSideView = (v: GaView | undefined) => v === "side-left" || v === "side-right";
/** A wall of the panel (v0.9 E150): a side, its top, its bottom, or a face of an internal wall. */
export const isWallView = (v: GaView | undefined) => isSideView(v) || v === "top" || v === "bottom" || v === "wall";

/** The panel's backplate a side is worked out from (v0.9 E4): the first there is. */
export function sideOwner(project: Project, page: Page): Page | null {
  if (!page.ga || !isSideView(page.ga.view)) return null;
  return project.pages.find((p) => p.ga?.view === "backplate") ?? null;
}

/** An internal wall by its id (v0.9 E150). */
export const panelWall = (project: Pick<Project, "panel">, id: string | undefined): PanelWall | undefined => project.panel?.walls?.find((w) => w.id === id);

/**
 * A wall surface's size as drawn (v0.9 E4, E150), from the panel's: a side its depth by its height, the top and the
 * bottom its width by its depth, an internal wall's face its depth by its length upright, or its length by its depth
 * where it's level.
 */
export function wallSize(box: PanelBox, view: GaView, wall?: PanelWall): { w: number; h: number } {
  if (view === "top" || view === "bottom") return { w: box.w, h: box.d };
  if (view === "wall" && wall) return wall.upright ? { w: box.d, h: wall.to - wall.from } : { w: wall.to - wall.from, h: box.d };
  return { w: box.d, h: box.h };
}

/**
 * Where a thing on a wall is in the panel (v0.9 E4, E150): its box, `d` deep from the wall's face inward; x across from
 * the left and y down as seen from the front, z forward from the back. A side is seen from outside, so the right
 * side's front is at its left and the left side's at its right; the top from above, its front edge at its foot; the
 * bottom from below, its front edge at its head; an internal wall's face from the compartment it faces.
 */
export function wallBox(box: PanelBox, page: Page, wall: PanelWall | undefined, it: Pick<GaItem, "x" | "y" | "w" | "h">, d: number, inset = 0): { x: [number, number]; y: [number, number]; z: [number, number] } {
  // `inset`: where it stands off the side or the roof, on a mounting frame's face (v0.9 E267, `FRAME_FACE`).
  const across = (from = 0): [number, number] => [from + it.x, from + it.x + it.w];
  const down = (from = 0): [number, number] => [from + it.y, from + it.y + it.h];
  // Its front at the left of what's drawn, or at its right; at its foot, or at its head.
  const frontLeft: [number, number] = [box.d - it.x - it.w, box.d - it.x];
  const frontHead: [number, number] = [box.d - it.y - it.h, box.d - it.y];
  switch (page.ga!.view) {
    case "side-right":
      return { x: [box.w - inset - d, box.w - inset], y: down(), z: frontLeft };
    case "top":
      return { x: across(), y: [inset, inset + d], z: down() };
    case "bottom":
      return { x: across(), y: [box.h - d, box.h], z: frontHead };
    case "wall": {
      const at = wall?.at ?? 0;
      const face = page.ga!.wall?.face;
      if (wall && !wall.upright) return { x: across(wall.from), y: face === "below" ? [at, at + d] : [at - d, at], z: face === "below" ? frontHead : down() };
      return { x: face === "right" ? [at, at + d] : [at - d, at], y: down(wall?.from ?? 0), z: face === "right" ? frontLeft : across() };
    }
    default:
      return { x: [inset, inset + d], y: down(), z: across() };
  }
}

/** A side's size (v0.9 E4): its enclosure's depth across, its height up. Its own where its backplate or depth is gone. */
export function sideSize(owner: Page | null, page: Page): { w: number; h: number } {
  const e = owner?.ga?.enclosure;
  return e?.d ? { w: e.d, h: e.h } : { w: page.ga!.enclosure.w, h: page.ga!.enclosure.h };
}

/** The door-front sheet that owns the door a sheet shows: itself, or the sheet it's a view of. Null for a backplate. */
export function doorOwner(project: Project, page: Page): Page | null {
  if (!page.ga || !isDoorView(page.ga.view)) return null;
  if (page.ga.of) {
    const o = project.pages.find((p) => p.id === page.ga!.of);
    if (o?.ga?.view === "door-front" && !o.ga.of) return o;
  }
  return page.ga.view === "door-front" ? page : null;
}

/** The size a GA sheet draws: its enclosure, or the door it's a view of; a wall's, worked out from the panel's (v0.9 E150). */
export function gaSize(project: Project, page: Page): { w: number; h: number } {
  if (isWallView(page.ga?.view)) return project.panel ? wallSize(project.panel, page.ga!.view, panelWall(project, page.ga!.wall?.id)) : sideSize(sideOwner(project, page), page);
  const owner = doorOwner(project, page);
  const e = (owner ?? page).ga!.enclosure;
  return { w: e.w, h: e.h };
}

/** A door's leaves, left to right from the front. One leaf hinged left unless set. */
export function doorLeaves(owner: Page): DoorLeaf[] {
  const ga = owner.ga!;
  const leaves = ga.leaves?.length ? ga.leaves.slice(0, 2) : [{ w: ga.enclosure.w, hinge: "left" as const }];
  if (leaves.length === 1) return [{ w: ga.enclosure.w, hinge: leaves[0]!.hinge }];
  // Two leaves share the door's width: the second takes what the first leaves.
  const a = Math.min(Math.max(1, leaves[0]!.w), ga.enclosure.w - 1);
  return [
    { w: a, hinge: leaves[0]!.hinge },
    { w: ga.enclosure.w - a, hinge: leaves[1]!.hinge },
  ];
}

/** Leaves as a sheet sees them, left to right: mirrored on the door back (the front's left leaf is on the right). */
export function sheetLeaves(project: Project, page: Page): { x: number; w: number; hinge: "left" | "right"; index: 0 | 1 }[] {
  const owner = doorOwner(project, page);
  if (!owner) return [];
  const leaves = doorLeaves(owner);
  const W = owner.ga!.enclosure.w;
  let x = 0;
  const out = leaves.map((l, i) => {
    const r = { x, w: l.w, hinge: l.hinge, index: i as 0 | 1 };
    x += l.w;
    return r;
  });
  if (page.ga!.view !== "door-back") return out;
  return out.map((l) => ({ ...l, x: W - l.x - l.w, hinge: l.hinge === "left" ? ("right" as const) : ("left" as const) })).sort((a, b) => a.x - b.x);
}

// ---------------------------------------------------------------------------
// Modular doors (v0.4.x M13): doors filling the panel's front, set out in the Panel window (v0.9 E90)

/** One door of a door, where it is (mm from the front's top-left), its hinge and name. */
export interface Pane extends DoorCell {
  /** Its column, and which of the doors starting in that column it is, from the top: how a sheet says which it shows. */
  col: number;
  row: number;
  /** Where it is, by column and row: *C2*, *C1:R1* (v0.9 E91). */
  label: string;
}

/** A door's doors as they're held: its own (v0.9 E90), or its leaves, each a door the full height. */
export function doorCells(owner: Page): DoorCell[] {
  const ga = owner.ga!;
  if (ga.doors?.length) return ga.doors.map((d) => ({ ...d }));
  let x = 0;
  return doorLeaves(owner).map((l) => {
    const d: DoorCell = { x, y: 0, w: l.w, h: ga.enclosure.h, hinge: l.hinge };
    x += l.w;
    return d;
  });
}

/** Every door of a door, from the front: left to right, top to bottom. */
export function doorPanes(owner: Page): Pane[] {
  const cells = doorCells(owner).sort((a, b) => a.x - b.x || a.y - b.y);
  const names = gridNames(cells);
  const seen = new Map<number, number>();
  return cells.map((c, i) => {
    const col = names[i]!.cols[0]! - 1;
    const row = seen.get(col) ?? 0;
    seen.set(col, row + 1);
    return { ...c, col, row, label: names[i]!.name };
  });
}

/**
 * A door's two-leaf doors (v0.9 E280): two side by side the same height, hinged on their outer edges and meeting between,
 * as `[left, right]` places among its doors.
 */
export function leafPairs(panes: readonly DoorCell[]): [number, number][] {
  const out: [number, number][] = [];
  panes.forEach((l, i) => {
    if (l.hinge !== "left") return;
    const j = panes.findIndex((r) => r.hinge === "right" && Math.abs(l.x + l.w - r.x) < 0.5 && Math.abs(l.y - r.y) < 0.5 && Math.abs(l.h - r.h) < 0.5);
    if (j >= 0) out.push([i, j]);
  });
  return out;
}
/**
 * The leaves of a door that shut first (v0.9 E280), by their places among its doors: of each two-leaf door, the one
 * without the lock, the left to start, or the right where the door says its lock's on the left.
 */
export function passiveLeaves(owner: Page): Set<number> {
  const right = owner.ga?.lockLeaf !== "left";
  return new Set(leafPairs(doorPanes(owner)).map(([l, r]) => (right ? l : r)));
}

/** The doors as a sheet sees them: mirrored left to right on the door back, hinges with them. */
export function sheetPanes(project: Project, page: Page): Pane[] {
  const owner = doorOwner(project, page);
  if (!owner) return [];
  const panes = doorPanes(owner);
  if (page.ga!.view !== "door-back") return panes;
  const W = owner.ga!.enclosure.w;
  return panes.map((p) => ({ ...p, x: W - p.x - p.w, hinge: p.hinge === "left" ? ("right" as const) : ("left" as const) }));
}

/** The door a sheet shows on its own: its `pane`, or with `leaf` that column's only door. */
export function shownPane(project: Project, page: Page): Pane | undefined {
  const ga = page.ga!;
  const panes = sheetPanes(project, page);
  if (panes.length < 2) return undefined;
  if (ga.pane) return panes.find((p) => p.col === ga.pane![0] && p.row === ga.pane![1]);
  if (ga.leaf !== undefined) {
    const col = panes.filter((p) => p.col === ga.leaf);
    return col.length === 1 ? col[0] : undefined;
  }
  return undefined;
}

/** A door's printed name (v0.9 E91): its own, or its column, and its row where that has more than one (*C2*, *C1:R1*). */
export const paneName = (p: Pick<Pane, "label" | "name">) => p.name || p.label;

/** The door (from the front) an item on a door front belongs to: the one its centre is on. */
export function paneOf(owner: Page, it: Pick<GaItem, "x" | "y" | "w" | "h">): Pane | undefined {
  const cx = it.x + it.w / 2;
  const cy = it.y + it.h / 2;
  return doorPanes(owner).find((p) => cx >= p.x - 0.01 && cx <= p.x + p.w + 0.01 && cy >= p.y - 0.01 && cy <= p.y + p.h + 0.01);
}

/** The doors an item on a door front lies across (more than one: it's across a joint). */
export function panesUnder(owner: Page, it: Pick<GaItem, "x" | "y" | "w" | "h">): Pane[] {
  const e = 0.5;
  return doorPanes(owner).filter((p) => it.x < p.x + p.w - e && it.x + it.w > p.x + e && it.y < p.y + p.h - e && it.y + it.h > p.y + e);
}

// ---------------------------------------------------------------------------
// The panel's compartments: its backplates where they are in it (v0.9 E85, E90)

/** The margin a plate starts with inside its compartment, all round, mm. */
export const PLATE_MARGIN = 25;

/** The panel's door (v0.9 E85): the front it's laid out on. None where a project held by itself has more than one, with no panel. */
export function panelFront(project: Project): Page | null {
  const fronts = project.pages.filter((p) => p.ga?.view === "door-front" && !p.ga.of);
  return project.panel || fronts.length === 1 ? (fronts[0] ?? null) : null;
}

/** A backplate's compartment in the panel (v0.9 E85): where it is and its size, mm, as seen from the front. */
export function plateCell(page: Page): { x: number; y: number; w: number; h: number } {
  const ga = page.ga!;
  return { x: ga.at?.[0] ?? 0, y: ga.at?.[1] ?? 0, w: ga.enclosure.w, h: ga.enclosure.h };
}

/** The panel's backplates (v0.9 E85), from the top left: column by column, down each. */
export const panelPlates = (project: Project): Page[] =>
  project.pages.filter((p) => p.ga?.view === "backplate").sort((a, b) => plateCell(a).x - plateCell(b).x || plateCell(a).y - plateCell(b).y);

/** The doors in front of a backplate (v0.9 E90): each whose opening its compartment meets. */
export function doorsOver(project: Project, page: Page): Pane[] {
  const front = panelFront(project);
  if (!front) return [];
  const c = plateCell(page);
  const e = 0.5;
  return doorPanes(front).filter((p) => p.x < c.x + c.w - e && c.x < p.x + p.w - e && p.y < c.y + c.h - e && c.y < p.y + p.h - e);
}

/**
 * The panel's compartments by name (v0.9 E91): a lone backplate has none. Where there's more than one, its column and,
 * where its column is split, its row: *C1:R1*, *C2*, *C2+3* for one across two columns. The columns are the doors' and
 * the backplates' edges together, so a backplate behind a door has its door's name.
 */
export function plateNames(project: Project): Map<string, string> {
  const plates = panelPlates(project);
  if (plates.length < 2) return new Map(plates.map((p) => [p.id, ""]));
  const front = panelFront(project);
  const names = gridNames(plates.map(plateCell), front ? doorCells(front) : []);
  return new Map(plates.map((p, i) => [p.id, names[i]!.name]));
}

/** An internal wall's name (v0.9 E150): the compartments either side of its line, *Wall C1|C2*, or *Wall R1|R2* for a level one. */
export function wallName(project: Project, wall: PanelWall): string {
  const front = panelFront(project);
  const lines = (get: (r: { x: number; y: number; w: number; h: number }) => number[]) =>
    [...new Set([...(front ? doorPanes(front) : []), ...panelPlates(project).map(plateCell)].flatMap(get).map((v) => Math.round(v)))].sort((a, b) => a - b);
  const vs = wall.upright ? lines((r) => [r.x, r.x + r.w]) : lines((r) => [r.y, r.y + r.h]);
  const n = Math.max(1, vs.findIndex((v) => Math.abs(v - wall.at) <= 1));
  const k = wall.upright ? "C" : "R";
  // Two on one line, one above the other or side by side: numbered along it.
  const line = (project.panel?.walls ?? []).filter((w) => w.upright === wall.upright && Math.abs(w.at - wall.at) <= 1).sort((a, b) => a.from - b.from);
  const i = line.indexOf(wall);
  return `Wall ${k}${n}|${k}${n + 1}${i > 0 ? ` (${i + 1})` : ""}`;
}

/** A surface's name (v0.9 E85, E91): what it is, with its compartment only where there's more than one of it. */
export function surfaceName(project: Project, page: Page, plates = plateNames(project)): string {
  const v = page.ga!.view as keyof typeof SURFACE_TITLES;
  if (v === "backplate") return [SURFACE_TITLES.backplate, plates.get(page.id)].filter(Boolean).join(" ");
  if (v === "wall") {
    const w = panelWall(project, page.ga!.wall?.id);
    return w ? `${wallName(project, w)}: ${page.ga!.wall!.face === "left" || page.ga!.wall!.face === "right" ? `${page.ga!.wall!.face} face` : page.ga!.wall!.face}` : SURFACE_TITLES.wall;
  }
  return SURFACE_TITLES[v] ?? page.title;
}

/**
 * What a mounting frame takes round a backplate, mm (v0.9 E190): its posts each side, its cross members above and below.
 * 53 each way since v0.9 E266, a plate 106 mm smaller each way, as the make gone by has at every size looked at (it was
 * 50 and 56, another make's).
 */
export const FRAME_ROOM = { side: 53, end: 53 } as const;
/** How far in from a door's edges the frame inside it comes, mm (v0.9 E190): what's nearer is on it. */
export const DOOR_FRAME = { side: 72, end: 89 } as const;

/**
 * A backplate sheet's plate, in its compartment's mm (v0.5 A58): typed over, or 25 mm in from each edge, and from an edge
 * the panel's frame runs along, inside the frame (v0.9 E190); in the middle of what's left either way. `panel`, the box
 * it's in, says whether it has a frame and which of the compartment's edges are its own.
 */
export function plateRect(ga: Pick<GaSettings, "enclosure" | "plate" | "at">, panel: PanelBox | undefined): { x: number; y: number; w: number; h: number } {
  const e = ga.enclosure;
  const [ax, ay] = ga.at ?? [0, 0];
  const room = (framed: boolean, frame: number) => (panel?.frame && framed ? frame : PLATE_MARGIN);
  const l = room(ax < 0.5, FRAME_ROOM.side);
  const r = room(!!panel && ax + e.w > panel.w - 0.5, FRAME_ROOM.side);
  const t = room(ay < 0.5, FRAME_ROOM.end);
  const b = room(!!panel && ay + e.h > panel.h - 0.5, FRAME_ROOM.end);
  const w = ga.plate?.w ?? Math.max(10, e.w - l - r);
  const h = ga.plate?.h ?? Math.max(10, e.h - t - b);
  return { x: l + (e.w - l - r - w) / 2, y: t + (e.h - t - b - h) / 2, w, h };
}

/**
 * What the sheet shows: all of it, one leaf of a door, or one door of a
 * modular door. A backplate sheet shows its enclosure, its positions measured
 * from the plate's corner inside it (v0.5 A58).
 */
export function gaFrame(project: Project, page: Page): GaFrame {
  const ga = page.ga!;
  const size = gaSize(project, page);
  if (ga.view === "backplate") {
    const p = plateRect(ga, project.panel);
    return { scale: ga.scale, x0: -p.x, y0: -p.y, w: size.w, h: size.h };
  }
  if (isDoorView(ga.view) && (ga.pane || ga.doors?.length || doorOwner(project, page)?.ga?.doors?.length)) {
    const p = shownPane(project, page);
    if (p) return { scale: ga.scale, x0: p.x, ...(p.y ? { y0: p.y } : {}), w: p.w, h: p.h };
    return { scale: ga.scale, x0: 0, w: size.w, h: size.h };
  }
  const leaf = ga.leaf !== undefined ? sheetLeaves(project, page).find((l) => l.index === ga.leaf) : undefined;
  return leaf && sheetLeaves(project, page).length > 1 ? { scale: ga.scale, x0: leaf.x, w: leaf.w, h: size.h } : { scale: ga.scale, x0: 0, w: size.w, h: size.h };
}

/** An earth bar's measures (v0.8 E149, E254): its length along it, its width across, its ways and their thread. */
export function earthBarSize(it: GaItem): { length: number; width: number; points: number; hole: string } {
  return { length: Math.max(it.w, it.h), width: Math.min(it.w, it.h), points: it.points ?? EARTH_BAR.points, hole: it.hole ?? EARTH_BAR.hole };
}

/** An earth bar's thread (v0.8 E149): M5 is 5 mm; 5 where its size doesn't say. */
export function earthBarThread(hole: string): number {
  const d = Number(/^M\s*(\d+(?:\.\d+)?)$/i.exec(hole.trim())?.[1] ?? 5);
  return d > 0 ? d : 5;
}
/** An earth bar's pitch (v0.8 E254): three times its thread and 7 mm (M4: 19 mm, v0.9 E343; M5: 22, M6: 25, M8: 31, M10: 37). */
export const earthBarPitch = (hole: string) => 3 * earthBarThread(hole) + 7;
/** An earth bar's width (v0.8 E254): three times its thread, up to the next 5 mm (M4: 15, v0.9 E343; M5: 15, M6: 20, M8: 25, M10: 30). */
export const earthBarWidth = (hole: string) => Math.ceil((3 * earthBarThread(hole)) / 5 - 1e-9) * 5;
/**
 * An earth bar's length (v0.8 E254): a pitch for each way and one at each end, which takes the fixing slot, up to the
 * next 10 mm. 10 ways at M5 is 270 mm. Cut to length; no stock lengths.
 */
export const earthBarLength = (points: number, hole: string) => Math.ceil(((points + 2) * earthBarPitch(hole)) / 10 - 1e-9) * 10;
/**
 * An earth bar's size set from its thread and its ways (v0.8 E254), whichever way it lies, its start kept. Every op that
 * makes or changes a bar, and a file read, end with this. Nothing is sized by hand. One given a device, a bar of a size
 * of its own, is its device's length and width (v0.9 E213, R46).
 */
export function fitEarthBar(it: GaItem, dev?: Pick<ProjectDevice, "w" | "h">): void {
  if (it.kind !== "earthbar") return;
  const z = earthBarSize(it);
  const L = dev ? Math.max(dev.w, dev.h) : earthBarLength(z.points, z.hole);
  const W = dev ? Math.min(dev.w, dev.h) : earthBarWidth(z.hole);
  if (it.h > it.w) {
    it.h = L;
    it.w = W;
  } else {
    it.w = L;
    it.h = W;
  }
}

/**
 * Where an earth bar's holes are (v0.8 E149, E254), in mm from its top-left corner: its ways at the pitch, centred along
 * the bar, and a fixing slot at each end, midway between the end and the first hole. `d` is a hole's size, its thread's
 * (M5: 5 mm); a slot is `slot` long along the bar and `d` + 1 mm across.
 */
export function earthBarHoles(it: GaItem): { slots: [number, number][]; points: [number, number][]; d: number; slot: number } {
  const z = earthBarSize(it);
  const along = it.w >= it.h;
  // Closer together on a device's bar shorter than its ways would make it (v0.9 E213).
  const p = Math.min(earthBarPitch(z.hole), z.length / (z.points + 1));
  const at = (s: number): [number, number] => (along ? [s, it.h / 2] : [it.w / 2, s]);
  const first = (z.length - (z.points - 1) * p) / 2;
  const pts = Array.from({ length: z.points }, (_, i) => first + i * p);
  const d = earthBarThread(z.hole);
  return { slots: [at(first / 2), at(z.length - first / 2)], points: pts.map(at), d, slot: Math.min(2 * d, first * 0.6) };
}

/** Which kinds of GA item go on a view. */
export function viewTakes(view: GaView, kind: GaItem["kind"]): boolean {
  // A detail sheet holds frames, and nothing else; a detail rectangle goes on any other GA sheet (design-v0.3 §6).
  if (view === "detail") return kind === "frame" || kind === "dim";
  if (kind === "frame") return false;
  if (kind === "detail") return true;
  if (kind === "dim") return true;
  // A label plate on a door front, and inside the door or on a backplate too (v0.8 E23; LA-10 had door fronts only).
  if (kind === "label") return view === "door-front" || view === "door-back" || view === "backplate";
  // Rail and trunking inside the door, on a backplate, and on every wall: the top, the bottom and an internal wall (v0.9
  // E150), and the sides (v0.9 E88), which took only what's put through them.
  if (kind === "rail" || kind === "trunking") return view !== "door-front";
  // An earth bar (v0.8 E149) goes on a backplate, as the copper bars on one do.
  if (kind === "earthbar") return view === "backplate";
  // A pan assembly (v0.9 E153) is screwed to a backplate.
  if (kind === "assembly") return view === "backplate";
  return true;
}

/** What can be laid out on this sheet: a view of another sheet's door front takes dimensions only (its devices are on that sheet). */
export function sheetTakes(project: Project, page: Page, kind: GaItem["kind"]): boolean {
  if (!page.ga) return false;
  if (page.ga.view === "door-front" && doorOwner(project, page) !== page) return kind === "dim" || kind === "detail";
  return viewTakes(page.ga.view, kind);
}

export interface DrawnGaItem {
  it: GaItem;
  /** On this sheet (editable), rather than the door's front drawn here (from its own sheet). */
  own: boolean;
  /** Seen from inside the door: drawn as what's behind it. */
  back: boolean;
}

/**
 * Everything drawn on a GA sheet, in the sheet's own mm: its items, and on a
 * door view of another sheet's door the devices and label plates laid out
 * there (mirrored on the door back). Only what falls in the sheet's frame.
 */
export function drawnGaItems(project: Project, page: Page): DrawnGaItem[] {
  const out: DrawnGaItem[] = [];
  const frame = gaFrame(project, page);
  const y0 = frame.y0 ?? 0;
  const inFrame = (it: GaItem) =>
    it.kind === "dim" ||
    page.ga!.view === "detail" ||
    (it.x + it.w / 2 >= frame.x0 - 0.01 && it.x + it.w / 2 <= frame.x0 + frame.w + 0.01 && it.y + it.h / 2 >= y0 - 0.01 && it.y + it.h / 2 <= y0 + frame.h + 0.01);
  const owner = doorOwner(project, page);
  if (owner && owner !== page) {
    const back = page.ga!.view === "door-back";
    const W = owner.ga!.enclosure.w;
    for (const it of owner.gaItems ?? []) {
      if (it.kind !== "device" && it.kind !== "label") continue;
      // Seen from inside, mirrored: a legend at the left of the front is at the right of the back (v0.8 E5).
      const legend: GaItem["legend"] = it.legend === "left" ? "right" : it.legend === "right" ? "left" : it.legend;
      const m: GaItem = back ? { ...it, x: W - it.x - it.w, ...(legend ? { legend } : {}) } : it;
      if (inFrame(m)) out.push({ it: m, own: false, back });
    }
  }
  // A sheet's own items are drawn wherever they are, on its plate, half off it or right off it (v0.8 E186): nothing
  // is hidden by being dragged off; Check says what's off.
  for (const it of page.gaItems ?? []) out.push({ it, own: true, back: false });
  // A set order whatever was added first (v0.8 E252): label plates under everything (E183), door devices mounted
  // through them; then trunking, rails and earth bars; then devices and strips; then details, frames and dimensions.
  // A plate's words are drawn again last, over what's on it (GaLayer).
  const rank = (it: GaItem) => (it.kind === "label" ? 0 : it.kind === "trunking" || it.kind === "rail" || it.kind === "earthbar" || it.kind === "assembly" ? 1 : it.kind === "device" ? 2 : 3);
  return out.map((d, i) => ({ d, i })).sort((a, b) => rank(a.d.it) - rank(b.d.it) || a.i - b.i).map((x) => x.d);
}

/**
 * A layout's items in the order a click tries them (v0.9 E95): what's drawn on top first. Dimensions, then devices and
 * frames, then label plates under them (v0.8 E183), then earth bars, rails and trunking, then a detail's outline; of two
 * alike, the later one, as it's drawn over the other (a lamp over an isolator's handle couldn't be picked).
 */
export function pickOrder(items: GaItem[]): GaItem[] {
  const rank = (it: GaItem) => (it.kind === "dim" ? 0 : it.kind === "device" || it.kind === "frame" ? 1 : it.kind === "label" ? 2 : it.kind === "earthbar" || it.kind === "assembly" ? 3 : it.kind === "detail" ? 5 : 4);
  return items.map((it, i) => ({ it, i })).sort((a, b) => rank(a.it) - rank(b.it) || b.i - a.i).map((x) => x.it);
}

/**
 * The largest drawing of an enclosure that fits the sheet beside its
 * dimensions (v0.5 A60): any scale, to one decimal place (1:5.5), never
 * larger than 1:1. A sheet already made keeps its scale until *Fit* is pressed.
 */
export function fitScale(w: number, h: number): number {
  // Room to the right and below for the dimensions.
  const room = { w: (AREA_UNITS.w - GA_ORIGIN[0]) * UNIT_MM - 20, h: (AREA_UNITS.h - GA_ORIGIN[1]) * UNIT_MM - 18 };
  const need = Math.max(w / room.w, h / room.h);
  return Math.max(1, Math.ceil(need * 10 - 1e-6) / 10);
}

/** A scale as it's written: 1:7.5, 1:12. */
export const scaleText = (n: number) => `1:${Number.isInteger(n) ? n : n.toFixed(1).replace(/\.0$/, "")}`;

// ---------------------------------------------------------------------------
// Device sizes

export interface GaSize {
  w: number;
  h: number;
  label: string;
  /** Width per pole (MCBs, fuses): w is then per pole. */
  perPole?: boolean;
}

/** Generic sizes (mm, width × height on the backplate or door). Close to typical DIN-rail parts. */
export const GA_SIZES: Record<string, GaSize> = {
  relay: { w: 16, h: 80, label: "Plug-in relay with base" },
  contactor: { w: 45, h: 85, label: "Contactor (up to 3 poles + aux)" },
  timer: { w: 22.5, h: 90, label: "Timer relay" },
  mcb: { w: 18, h: 90, label: "MCB / breaker, per pole", perPole: true },
  isolator: { w: 18, h: 90, label: "DIN isolator, per pole", perPole: true },
  fuse: { w: 18, h: 81, label: "Fuse carrier, per pole", perPole: true },
  terminal: { w: 5.2, h: 45, label: "Terminal (each)" },
  fuseTerminal: { w: 8.2, h: 65, label: "Fused terminal (each)" },
  disconnectTerminal: { w: 6.2, h: 60, label: "Disconnect terminal (each)" },
  transformer: { w: 80, h: 75, label: "Control transformer" },
  block: { w: 60, h: 50, label: "Distribution block" },
  // A door device alone (v0.8 E189): its legend is drawn outside it and is no part of its size.
  door: { w: 22, h: 22, label: "Door device (22 mm)" },
  handle: { w: 65, h: 65, label: "Door handle (isolator worked through the door)" },
  ctrlPsu: { w: 36, h: 90, label: "Controller power supply" },
  ctrlHost: { w: 90, h: 100, label: "Controller host" },
  ctrlAdapter: { w: 22.5, h: 90, label: "Controller adapter" },
  ctrlIo: { w: 9, h: 100, label: "Controller IO module, per 2 channels", perPole: true },
  panelPlant: { w: 50, h: 90, label: "Panel device (power supply, UPS, battery)" },
  connBlock: { w: 6, h: 45, label: "Earth block, per row of terminals", perPole: true },
  plugSocket: { w: 20, h: 40, label: "Connector (plug and socket)" },
  // A switch in the panel worked by a quantity (v0.7 E25): a panel thermostat, a door switch.
  panelSwitch: { w: 35, h: 60, label: "Panel switch (thermostat, pressure, level…)" },
};

/** A controller module's size on the GA: its device from the table, else a generic one by type and channels. */
export function moduleGaSize(project: Project, item: PlantItem): { w: number; h: number } {
  const m = item.module;
  const dev = deviceById(project, item.device);
  if (dev) return { w: dev.w, h: dev.h };
  const sizes = gaSizes(project);
  // Plant in the panel (v0.4.x T3): one size for all, until a device is picked.
  if (!m) return { w: sizes.panelPlant!.w, h: sizes.panelPlant!.h };
  if (m?.type === "psu") return { w: sizes.ctrlPsu!.w, h: sizes.ctrlPsu!.h };
  if (m.type === "adapter") return { w: sizes.ctrlAdapter!.w, h: sizes.ctrlAdapter!.h };
  if (m.type === "host") return { w: sizes.ctrlHost!.w, h: sizes.ctrlHost!.h };
  const io = sizes.ctrlIo!;
  return { w: Math.round(io.w * Math.ceil(Math.max(4, m.channels ?? 8) / 2) * 10) / 10, h: io.h };
}

/** Sizes for this project: the generic ones with any the project has changed. */
export function gaSizes(project: Project): Record<string, GaSize> {
  const out: Record<string, GaSize> = {};
  for (const [k, v] of Object.entries(GA_SIZES)) out[k] = { ...v, ...(project.gaSizes?.[k] ?? {}) };
  return out;
}

/** Which size a schematic element takes on a GA, and how many poles; null if it isn't a panel device. */
export function sizeKey(project: Project, el: Element): { key: string; poles: number } | null {
  if (el.zone === "external") return null;
  const poles = typeof el.params.poles === "number" ? el.params.poles : 1;
  switch (el.symbol) {
    case "coil":
      if (isTimerCoil(el)) return { key: "timer", poles: 1 };
      // A coil working contactor main contacts is a contactor; otherwise a relay.
      return slavesOf(project, el).some((s) => s.el.symbol === "isolator") ? { key: "contactor", poles: 1 } : { key: "relay", poles: 1 };
    case "isolator":
      if (el.params.function === "contactor") return isSlave(el) && el.links.length ? null : { key: "contactor", poles: 1 };
      return { key: isProtective(el) ? "mcb" : "isolator", poles: poles + (Number(el.params.aux) || 0) * 0.5 };
    case "fuse":
      return { key: "fuse", poles };
    case "terminal":
      return { key: "terminal", poles: 1 };
    case "transformer":
      return { key: "transformer", poles: 1 };
    // A commando one is field equipment (v0.9 E217): never on the panel, whichever side of the boundary it's drawn.
    case "socket":
      return isCommando(el) ? null : { key: "socket", poles: 1 };
    case "plug-socket":
      return { key: "plugSocket", poles: 1 };
    case "connector-block":
      // Its length follows its terminal count (v0.4.x M9).
      // Its length from its rows (v0.6 E2): half its terminals on a double strip, all of them on a single.
      return { key: "connBlock", poles: el.params.strip === "single" ? Number(el.params.terminals) || 2 : Math.ceil((Number(el.params.terminals) || 2) / 2) };
    case "busbar":
      return { key: "block", poles: 1 };
    // An illuminated push button's lamp is in its button (v0.9 E156): no part of its own.
    case "lamp":
      return buttonOf(project, el) ? null : { key: "door", poles: 1 };
    case "pushbutton":
    case "selector":
      return { key: "door", poles: 1 };
    // A contact is part of its relay, unless a quantity works it: then it's a part of its own (v0.7 E25).
    case "contact":
      return contactOperator(el) ? { key: "panelSwitch", poles: 1 } : null;
    default:
      return null;
  }
}

/**
 * What a device in the device table suits: the schematic parts you draw
 * (design-v0.2 §8), not the GA's size groups. Keys from before (the size
 * groups) mostly carry on; "door" became lamp, push button and selector.
 */
export const SUITS: { key: string; label: string }[] = [
  { key: "relay", label: "Relay coil (plug-in relay)" },
  { key: "contactor", label: "Contactor" },
  { key: "timer", label: "Timer coil (timer relay)" },
  { key: "mcb", label: "Circuit breaker / MCB" },
  { key: "isolator", label: "Isolator / switch-disconnector" },
  { key: "fuse", label: "Fuse" },
  { key: "terminal", label: "Terminal" },
  { key: "fuseTerminal", label: "Fused terminal" },
  { key: "disconnectTerminal", label: "Disconnect terminal" },
  { key: "earthTerminal", label: "Earth terminal" },
  // Round a terminal strip (v0.8 E316): each has a width; none is drawn on a sheet.
  { key: "endPlate", label: "End plate" },
  { key: "endClamp", label: "End clamp" },
  { key: "markerCarrier", label: "Marker carrier" },
  // A jumper across neighbouring terminals (v0.9 E75): its ways set; on the bill with its strip.
  { key: "jumper", label: "Jumper" },
  { key: "transformer", label: "Transformer" },
  { key: "connBlock", label: "Earth block" },
  { key: "plugSocket", label: "Connector (plug and socket)" },
  { key: "block", label: "Distribution block" },
  { key: "lamp", label: "Indicator lamp" },
  { key: "pushbutton", label: "Push button" },
  { key: "selector", label: "Selector / keyswitch" },
  { key: "panelSwitch", label: "Panel switch worked by a quantity" },
  { key: "module", label: "Controller module" },
  // Network equipment (v0.8 E324): a switch, a gateway, a level converter, a patch point.
  { key: "netEquipment", label: "Network equipment" },
  { key: "plant", label: "Plant (a motor, drive, sensor, actuator, supply…)" },
  // An earth bar on the layout (v0.8 E149): a part of its own, with no tag.
  { key: "earthBar", label: "Earth bar" },
  // A pan assembly on the layout (v0.9 E153): one piece, with a tag.
  { key: "assembly", label: "Pan assembly" },
];

/**
 * The kinds' headings (v0.9 E45): a device's *Suits* list and the Devices window's kind filter, each kind under its
 * heading, alphabetical within it. Before E45 *Suits* ran in the order kinds were added.
 */
export const SUIT_GROUPS = ["Coils and relays", "Protection and switching", "Terminals and strip parts", "Power", "On the door", "Other"] as const;
const SUIT_GROUP: Record<string, (typeof SUIT_GROUPS)[number]> = {
  relay: "Coils and relays",
  contactor: "Coils and relays",
  timer: "Coils and relays",
  mcb: "Protection and switching",
  assembly: "Protection and switching",
  isolator: "Protection and switching",
  fuse: "Protection and switching",
  panelSwitch: "Protection and switching",
  terminal: "Terminals and strip parts",
  fuseTerminal: "Terminals and strip parts",
  disconnectTerminal: "Terminals and strip parts",
  earthTerminal: "Terminals and strip parts",
  endPlate: "Terminals and strip parts",
  endClamp: "Terminals and strip parts",
  markerCarrier: "Terminals and strip parts",
  jumper: "Terminals and strip parts",
  connBlock: "Terminals and strip parts",
  transformer: "Power",
  block: "Power",
  earthBar: "Power",
  lamp: "On the door",
  pushbutton: "On the door",
  selector: "On the door",
  module: "Other",
  netEquipment: "Other",
  plant: "Other",
  plugSocket: "Other",
};
/**
 * The Devices window's category for a kind (v0.9 E141): every terminal device (feed-through, fused, disconnect, earth,
 * one of levels) is under *Terminals*; any other kind is its own. A device's *Suits* still says which terminal it is.
 */
export const deviceCategory = (kind: string): string => (TERMINAL_KINDS.includes(kind) ? "terminal" : kind);
/** A kind's heading (v0.9 E45); one not listed is *Other*. */
export const suitGroup = (key: string): (typeof SUIT_GROUPS)[number] => SUIT_GROUP[key] ?? "Other";

/**
 * The kinds under their headings, in order, each alphabetical (v0.9 E45): every kind, or those given (the Devices
 * window's filter offers the kinds its devices have). `label` names a kind not in SUITS.
 */
export function suitsGrouped(keys?: string[], label: (k: string) => string = (k) => SUITS.find((x) => x.key === k)?.label ?? k): { group: string; kinds: { key: string; label: string }[] }[] {
  const list = (keys ?? SUITS.map((k) => k.key)).filter((k) => !SUITS_FIRST.includes(k)).map((key) => ({ key, label: label(key) }));
  return SUIT_GROUPS.map((group) => ({ group, kinds: list.filter((k) => suitGroup(k.key) === group).sort((a, b) => a.label.localeCompare(b.label)) })).filter((g) => g.kinds.length);
}

/**
 * What *Suits* lists first, after *Anything* and before the headings (v0.9 E303): *Plant*, what many devices end up as
 * and fitting none of the other kinds. The Devices window's filter follows it, as it follows the rest.
 */
export const SUITS_FIRST: readonly string[] = ["plant"];
export function suitsFirst(keys?: string[], label: (k: string) => string = (k) => SUITS.find((x) => x.key === k)?.label ?? k): { key: string; label: string }[] {
  return SUITS_FIRST.filter((k) => !keys || keys.includes(k)).map((key) => ({ key, label: label(key) }));
}

// ---------------------------------------------------------------------------
// Which device a thing is (v0.5 A70): picked in Design for a drawn part, a
// terminal strip or a plant item. What's placed on a GA is what was picked.

/** A device in the project's table, by id. */
export const deviceById = (project: Project, id: string | undefined): ProjectDevice | undefined => (id ? project.devices?.find((d) => d.id === id) : undefined);
/**
 * A lamp's colour (v0.8 E264, R46): its device's where the device sets one, else its own as Draft set it, which is
 * kept under the device's and back if that's cleared or the device changed. White where neither says.
 */
export function lampColourOf(project: Project, el: Pick<Element, "symbol" | "params" | "device">): string {
  const dev = el.symbol === "lamp" ? deviceById(project, el.device)?.colour : undefined;
  return dev || String(el.params.colour ?? "") || "Wh";
}

/** A drawn part's device; a terminal's its own (v0.8 E316). */
export function elementDevice(project: Project, el: Element): ProjectDevice | undefined {
  return deviceById(project, el.device);
}

/** The device of what a GA item places: its part, its strip, or its plant item. A door handle has none. */
export function gaItemDevice(project: Project, it: GaItem): ProjectDevice | undefined {
  if (it.kind === "earthbar" || it.kind === "assembly") return deviceById(project, it.device);
  if (it.kind !== "device" || it.part) return undefined;
  if (it.module) return deviceById(project, project.plant.find((x) => x.id === it.module)?.device);
  const strip = itemStrip(project, it);
  if (strip) return stripCommonDevice(project, it.refs ?? []);
  const id = it.refs?.[0];
  for (const pg of project.pages) {
    const el = id ? pg.elements.find((e) => e.id === id) : undefined;
    if (el) return deviceById(project, el.device);
  }
  return undefined;
}

/** Which entry of SUITS a schematic part is, or "" if it isn't a panel device. */
export function suitsKey(project: Project, el: Element): string {
  const k = sizeKey(project, el)?.key ?? "";
  // A socket outlet goes on the panel and never has a device (v0.9 E219).
  if (k === "socket") return "";
  if (k === "door") return el.symbol;
  if (k === "terminal") {
    const fn = el.params.function;
    return fn === "fuse" ? "fuseTerminal" : fn === "disconnect" ? "disconnectTerminal" : fn === "earth" ? "earthTerminal" : "terminal";
  }
  return k;
}

/** A device's size on the GA, mm. */
export function deviceSize(project: Project, el: Element): { w: number; h: number } {
  const dev = el.symbol === "terminal" ? undefined : deviceById(project, el.device);
  if (dev) return { w: dev.w, h: dev.h };
  // A socket outlet's plate, by its gangs (v0.9 E219).
  if (el.symbol === "socket") return { w: socketSize(el).w, h: socketSize(el).h };
  const k = sizeKey(project, el);
  const sizes = gaSizes(project);
  if (!k) return { w: 20, h: 40 };
  const s = sizes[k.key]!;
  return { w: Math.round((s.perPole ? s.w * k.poles : s.w) * 10) / 10, h: s.h };
}

/**
 * Where Place parts offers a part (v0.9 E3, E4): on a door, a lamp, push button or selector, or a part whose device ticks
 * *Door*; on a side, one ticked *Side*; on the backplate, everything else, and one of these too where its device also
 * ticks a DIN rail or the backplate.
 */
function placesFor(ticks: readonly string[], doorPart: boolean): { door: boolean; side?: true; plate?: true } {
  const door = doorPart || ticks.includes("door");
  const side = ticks.includes("side");
  const plate = !doorPart && (door || side) && ticks.some((m) => m === "din" || m === "backplate");
  return { door, ...(side ? { side: true as const } : {}), ...(plate ? { plate: true as const } : {}) };
}
function doorAndPlate(project: Project, el: Element): { door: boolean; side?: true; plate?: true } {
  return placesFor(elementDevice(project, el)?.mounting ?? [], isDoorDevice(project, el));
}
/** Whether a candidate goes on a layout of this kind (v0.9 E3, E4). */
export function candidateFits(c: Pick<GaCandidate, "door" | "side" | "plate">, view: GaView): boolean {
  if (view === "door-front") return c.door;
  // A wall (v0.9 E150, its sides too since E88): anything but what goes on the door alone.
  if (isWallView(view)) return !c.door || !!c.side || !!c.plate;
  if (view === "backplate") return (!c.door && !c.side) || !!c.plate;
  return false;
}

export function isDoorDevice(project: Project, el: Element): boolean {
  return sizeKey(project, el)?.key === "door";
}

/** An isolator worked through the door has its handle on the door as well as its body on the backplate. */
export const hasDoorHandle = (el: Element) => el.symbol === "isolator" && el.params.operator === "door" && el.zone !== "external";

/** How a placed element is known: its id, or id#handle for its door handle. */
export const placeKey = (ref: string, part?: string) => (part ? `${ref}#${part}` : ref);

/** Every element (and door handle) already on some GA sheet. */
export function placedOnGa(project: Project): Set<string> {
  const out = new Set<string>();
  for (const pg of project.pages)
    for (const it of pg.gaItems ?? []) {
      for (const r of it.refs ?? []) out.add(placeKey(r, it.part));
      if (it.module) out.add(it.module);
    }
  return out;
}

export interface GaCandidate {
  /** One element, or a whole terminal strip on a sheet. */
  refs: string[];
  /** A controller: its modules still to place, in rail order, each with its size. */
  modules?: { id: string; w: number; h: number }[];
  /** Its door handle rather than its body. */
  part?: "handle";
  label: string;
  /** What it is (v0.8 E181): *Lamp*, *Push button*, *Relay*, *Terminal strip*, *Module*… */
  kind: string;
  /** Its part's label from the schematic, where it has one. */
  text?: string;
  /** Its colour code (v0.8 E141): a lamp's, or a push button's device's. */
  code?: string;
  /** For sorting and showing where it is. */
  sheet: number;
  door: boolean;
  /** Offered on a side (v0.9 E4): its device ticks *Side*. */
  side?: true;
  /** Offered on a backplate too (v0.9 E3): a door or side device whose device also ticks a DIN rail or the backplate. */
  plate?: true;
  w: number;
  h: number;
}

const KIND_NAMES: Record<string, string> = {
  timer: "Timer relay",
  contactor: "Contactor",
  relay: "Relay",
  isolator: "Isolator",
  fuse: "Fuse",
  transformer: "Transformer",
  socket: "Socket outlet",
  plugSocket: "Plug and socket",
  connBlock: "Earth block",
  block: "Distribution block",
};
/** A protective switch by its function (v0.9 E224): never a breaker for an RCBO. */
const GUARD_NAMES: Record<string, string> = { breaker: "Circuit breaker", rcd: "RCD / RCBO", overload: "Overload relay", mpcb: "Motor protection breaker" };
/**
 * What a schematic part is, in a word or two (v0.8 E181, v0.9 E224): the one name for it, in *Place parts…*, Design's
 * *Parts*, the bill of materials and the pack (`partSays`, which adds its poles, rating and the like).
 */
export function partKind(project: Project, el: Element): string {
  if (el.symbol === "lamp") return "Indicator lamp";
  if (el.symbol === "pushbutton") return el.params.head === "estop" ? "Emergency stop" : el.params.head === "key" ? "Key switch" : "Push button";
  if (el.symbol === "selector") return "Selector";
  if (el.symbol === "terminal") return TERMINAL_NAMES[terminalSuits(el)]!;
  if (isProtective(el)) return GUARD_NAMES[String(el.params.function)]!;
  if (el.symbol === "isolator" && el.params.function === "contactor") return "Contactor";
  const op = contactOperator(el);
  if (op) return `${OPERATOR_NAMES[op]} switch`;
  const k = sizeKey(project, el)?.key;
  return (k && KIND_NAMES[k]) || getSymbol(el.symbol)?.name || el.symbol;
}
/**
 * What a part with no device is, as it's drawn (v0.9 E224): its kind, then its poles and typed rating, its colour, its
 * contacts or its positions. *RCD / RCBO, 1 pole, C32A 30mA*; *Indicator lamp, green*; *Push button, NO*.
 */
export function partSays(project: Project, el: Element): string {
  if (isSocket(el)) return socketWords(el);
  const p = el.params;
  const n = (k: string, d = 1) => Number(p[k]) || d;
  const poles = (c: number) => `${c} pole`;
  const colour = (l: Element) => LAMP_COLOURS.find((c) => c.code === lampColourOf(project, l))?.name ?? "";
  const rating = String(p.rating ?? "").trim();
  const more = (): string[] => {
    switch (el.symbol) {
      case "lamp":
        return [colour(el)];
      case "pushbutton": {
        const made = Array.from({ length: n("poles") }, (_, i) => String(p[`pole${i + 1}`] ?? (i % 2 ? "nc" : "no")).toUpperCase());
        const each = [...new Set(made)].map((m) => ({ m, c: made.filter((x) => x === m).length }));
        const lamp = lampIn(project, el)?.el;
        return [each.map(({ m, c }) => (c > 1 ? `${c} ${m}` : m)).join(" + "), lamp ? `illuminated ${colour(lamp)}`.trim() : ""];
      }
      case "selector":
        return [`${selectorPositions(el)} position`, p.head === "key" ? "key" : ""];
      case "contact": {
        const c = contactKind(el);
        return [c === "co" ? "changeover" : c.toUpperCase()];
      }
      // A contactor by the most its main contacts have, wherever they're drawn.
      case "coil": {
        const mains = slavesOf(project, el).map((x) => x.el).filter((x) => x.symbol === "isolator");
        return mains.length ? [poles(Math.max(...mains.map((m) => Number(m.params.poles) || 1))), String(mains.find((m) => m.params.rating)?.params.rating ?? "").trim()] : [];
      }
      case "isolator":
        return [poles(n("poles")), rating];
      case "fuse":
        return [n("poles") > 1 ? poles(n("poles")) : "", rating];
      case "plug-socket":
        return [`${n("ways", 2)} way`];
      case "connector-block":
        return [`${n("terminals", 2)} terminals`];
      case "transformer":
        return [rating];
      default:
        return [];
    }
  };
  return [partKind(project, el), ...more().filter(Boolean)].join(", ");
}
/** A kind's chip in *Place parts* (v0.8 E181): *Lamps*, *Switches*, *Plugs and sockets*. */
export function kindPlural(kind: string): string {
  if (kind === "Plant") return kind;
  if (kind === "Plug and socket") return "Plugs and sockets";
  if (kind === "RCD / RCBO") return "RCDs and RCBOs";
  if (/(ch|sh|s|x)$/.test(kind)) return `${kind}es`;
  return `${kind}s`;
}

/**
 * Panel devices from the schematic that aren't on a GA yet. Terminals come
 * as whole strips (all of X1 together), as they'd be fitted.
 */
export function gaCandidates(project: Project, tagOf: (el: Element) => string): GaCandidate[] {
  const placed = placedOnGa(project);
  const out: GaCandidate[] = [];
  const strips = new Map<string, { refs: string[]; sheet: number }>();
  for (const pg of project.pages) {
    if (pg.ga) continue;
    // Left to right across the sheet, so a strip's terminals are in the order they're built in (v0.3 §2).
    const across = [...pg.elements].sort((a, b) => a.pos[0] - b.pos[0] || a.pos[1] - b.pos[1]);
    for (const el of across) {
      if (placed.has(el.id) || !sizeKey(project, el)) continue;
      if (el.symbol === "terminal") {
        const strip = String(el.params.strip ?? "X1");
        const s = strips.get(strip) ?? { refs: [], sheet: pg.number };
        s.refs.push(el.id);
        strips.set(strip, s);
        continue;
      }
      const size = deviceSize(project, el);
      const code = el.symbol === "lamp" ? lampColourOf(project, el) : el.symbol === "pushbutton" && el.params.head !== "estop" ? buttonColourOf(project, el) : undefined;
      out.push({ refs: [el.id], label: tagOf(el) || getSymbol(el.symbol)?.name || el.symbol, kind: partKind(project, el), ...(el.label?.trim() ? { text: el.label.trim() } : {}), ...(code ? { code } : {}), sheet: pg.number, ...doorAndPlate(project, el), ...size });
    }
    for (const el of pg.elements) {
      if (!hasDoorHandle(el) || placed.has(placeKey(el.id, "handle"))) continue;
      const s = handleSize(project, el);
      out.push({ refs: [el.id], part: "handle", label: `${tagOf(el) || "Isolator"} handle`, kind: "Isolator handle", ...(el.label?.trim() ? { text: el.label.trim() } : {}), sheet: pg.number, door: true, w: s.w, h: s.h });
    }
  }
  for (const [strip, s] of strips) {
    const { w, h } = stripSize(project, s.refs);
    out.push({ refs: s.refs, label: `${strip} (${s.refs.length} terminals)`, kind: "Terminal strip", sheet: s.sheet, door: false, w, h });
  }
  // Plant in the panel (v0.4.x T3), once drawn: one item each, like any panel part.
  for (const it of project.plant) {
    if (!it.inPanel || it.module || placed.has(it.id)) continue;
    const views = viewsOf(project, it.id);
    if (!views.length) continue;
    const size = moduleGaSize(project, it);
    // Placed as a controller's module is: a GA item naming the plant item (its `module`).
    out.push({ refs: [], modules: [{ id: it.id, ...size }], label: `${plantLabel(it)} ${it.description}`.trim(), kind: "Plant", sheet: views[0]!.page.number, ...placesFor(deviceById(project, it.device)?.mounting ?? [], false), ...size });
  }
  // A controller is one item: its modules side by side on a rail, in rail order (controller.md §8).
  for (const c of project.controllers ?? []) {
    const mods = modulesOf(project, c).filter((m) => !placed.has(m.id));
    if (!mods.length) continue;
    const sized = mods.map((m) => ({ id: m.id, ...moduleGaSize(project, m) }));
    const sheet = Math.min(...mods.map((m) => viewsOf(project, m.id)[0]?.page.number ?? Infinity));
    out.push({
      refs: [],
      modules: sized,
      label: `${controllerName(project, c)} (${mods.length} module${mods.length === 1 ? "" : "s"})`,
      kind: "Module",
      sheet: Number.isFinite(sheet) ? sheet : 0,
      door: false,
      w: Math.round(sized.reduce((a, m) => a + m.w, 0) * 10) / 10,
      h: Math.max(...sized.map((m) => m.h)),
    });
  }
  return out.sort((a, b) => a.sheet - b.sheet || a.label.localeCompare(b.label, undefined, { numeric: true }));
}

/** A terminal's size with no device: the built-in one for what it is (fused and disconnect ones are wider). */
export function bareTerminalSize(project: Project, el: Pick<Element, "params">): { w: number; h: number } {
  const sizes = gaSizes(project);
  const fn = el.params.function;
  const t = (fn === "fuse" ? sizes.fuseTerminal : fn === "disconnect" ? sizes.disconnectTerminal : sizes.terminal)!;
  return { w: t.w, h: t.h };
}

/** A strip's (or a part's) pieces as built (v0.8 E316), from the terminals it places. */
export function stripPartPieces(project: Project, refs: string[]): StripPiece[] {
  const byId = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  const terms = refs.map((r) => byId.get(r)).filter((e): e is Element => !!e && e.symbol === "terminal");
  if (!terms.length) return [];
  return stripPieces(project, String(terms[0]!.params.strip ?? "X1"), (el) => bareTerminalSize(project, el), terms);
}

/**
 * A strip's length on the rail (v0.8 E316): the sum of what it's built of, left to right (its terminals, each by its
 * own device or the built-in size for its kind, a block of levels once; its ticked clamps, carriers and plates), and
 * its tallest.
 */
export function stripSize(project: Project, refs: string[]): { w: number; h: number } {
  const ext = stripExtent(stripPartPieces(project, refs));
  return { w: ext.w, h: ext.h || gaSizes(project).terminal!.h };
}

/** The one device every terminal placed shares, or none where they differ or have none. */
export function stripCommonDevice(project: Project, refs: string[]): ProjectDevice | undefined {
  const byId = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  const ids = new Set(refs.map((r) => byId.get(r)?.device));
  return ids.size === 1 ? deviceById(project, [...ids][0]) : undefined;
}

/** Snap a device onto the nearest DIN rail it's dropped near: centred on the rail's line. */
export function snapToRail(page: Page, item: Pick<GaItem, "x" | "y" | "w" | "h">): number | null {
  let best: { y: number; d: number } | null = null;
  for (const r of page.gaItems ?? []) {
    if (r.kind !== "rail" || runsUp(r)) continue; // level rails only, by their own way (v0.8 E286)
    const centre = r.y + r.h / 2;
    const d = Math.abs(item.y + item.h / 2 - centre);
    const along = item.x + item.w > r.x && item.x < r.x + r.w;
    if (along && d < 30 && (!best || d < best.d)) best = { y: centre - item.h / 2, d };
  }
  return best ? best.y : null;
}

// ---------------------------------------------------------------------------
// Placing on a rail (v0.8 E195, E196) and at a pitch (E197)

/** The level rail an item would snap onto, as `snapToRail` finds it. */
export function railUnder(page: Page, item: Pick<GaItem, "x" | "y" | "w" | "h">): GaItem | null {
  let best: { r: GaItem; d: number } | null = null;
  for (const r of page.gaItems ?? []) {
    if (r.kind !== "rail" || runsUp(r)) continue;
    const d = Math.abs(item.y + item.h / 2 - (r.y + r.h / 2));
    const along = item.x + item.w > r.x && item.x < r.x + r.w;
    if (along && d < 30 && (!best || d < best.d)) best = { r, d };
  }
  return best?.r ?? null;
}

/** The upright rail an item would go on (v0.8 E378): its middle near the rail's, along it. */
export function uprightRailUnder(page: Page, item: Pick<GaItem, "x" | "y" | "w" | "h">): GaItem | null {
  let best: { r: GaItem; d: number } | null = null;
  for (const r of page.gaItems ?? []) {
    if (r.kind !== "rail" || !runsUp(r)) continue;
    const d = Math.abs(item.x + item.w / 2 - (r.x + r.w / 2));
    const along = item.y + item.h > r.y && item.y < r.y + r.h;
    if (along && d < 30 && (!best || d < best.d)) best = { r, d };
  }
  return best?.r ?? null;
}

/** A box turned about its diagonal: x for y, w for h (v0.8 E378, placing on an upright rail as on a level one). */
const turnBox = <T extends { x: number; y: number; w: number; h: number }>(b: T): T => ({ ...b, x: b.y, y: b.x, w: b.h, h: b.w });

/**
 * Where a device goes (v0.8 E195, E378): on a level rail as `railPlacement` has it, along its width; on an upright
 * one turned a quarter, its sizes changed over, worked out as on a level rail with the sheet turned about its diagonal.
 * `item` is the device as it stands on a level rail (its width along it). `turned`: it's to be drawn turned. A device
 * screwed to the backplate (`backplate`) goes where it's put.
 */
export function placeOnRail(
  page: Page,
  item: Pick<GaItem, "x" | "y" | "w" | "h">,
  opts: { ignore?: string[]; free?: boolean; typed?: boolean; backplate?: boolean } = {},
): { x: number; y: number; w: number; h: number; turned: boolean; pushes: { id: string; dx: number; dy: number }[] } | { error: string } {
  if (opts.backplate) return { ...item, turned: false, pushes: [] };
  const level = railUnder(page, item);
  const turnedItem = { x: item.x + item.w / 2 - item.h / 2, y: item.y + item.h / 2 - item.w / 2, w: item.h, h: item.w };
  const up = level ? null : uprightRailUnder(page, turnedItem);
  if (!up) {
    const at = railPlacement(page, item, opts);
    if ("error" in at) return at;
    return { x: at.x, y: at.y, w: item.w, h: item.h, turned: false, pushes: at.pushes.map((p) => ({ id: p.id, dx: p.dx, dy: 0 })) };
  }
  // The sheet turned about its diagonal: the upright rail level, its devices level on it.
  const turnedPage = { ...page, gaItems: (page.gaItems ?? []).filter((it) => it.kind !== "rail" || it.id === up.id).map((it) => (it.id === up.id ? { ...turnBox(it), upright: undefined } : turnBox(it))) } as Page;
  const at = railPlacement(turnedPage, turnBox(turnedItem), opts);
  if ("error" in at) return at;
  return { x: at.y, y: at.x, w: item.h, h: item.w, turned: true, pushes: at.pushes.map((p) => ({ id: p.id, dx: 0, dy: p.dx })) };
}

/** The devices on a rail, left to right: centred on it and along it. */
export function railRow(page: Page, rail: GaItem, ignore: string[] = []): GaItem[] {
  const c = rail.y + rail.h / 2;
  return (page.gaItems ?? [])
    .filter((it) => it.kind === "device" && !ignore.includes(it.id) && Math.abs(it.y + it.h / 2 - c) < 1 && it.x + it.w > rail.x && it.x < rail.x + rail.w)
    .sort((a, b) => a.x - b.x);
}

/**
 * Where a device dropped on a rail goes (v0.8 E195): against its neighbour where it's dropped beside one (within its
 * own width, or 10 mm), between two that touch with the ones after it pushed along by what it needs; with `free`
 * (Alt), where it's dropped. Off a rail, where it's dropped. Refused where what it pushes would run off the rail's end.
 * `typed` (v0.8 E314: a distance typed for it): exactly where the figure puts it and it stays, never put against a
 * neighbour; refused, with why, where it would sit over a neighbour or run off the rail.
 */
export function railPlacement(
  page: Page,
  item: Pick<GaItem, "x" | "y" | "w" | "h">,
  opts: { ignore?: string[]; free?: boolean; typed?: boolean } = {},
): { x: number; y: number; rail: GaItem | null; pushes: { id: string; dx: number }[] } | { error: string } {
  const rail = railUnder(page, item);
  if (!rail) return { x: item.x, y: item.y, rail: null, pushes: [] };
  const y = rail.y + rail.h / 2 - item.h / 2;
  if (opts.free) return { x: item.x, y, rail, pushes: [] };
  const row = railRow(page, rail, opts.ignore);
  if (opts.typed) {
    if (item.x < rail.x - 0.01 || item.x + item.w > rail.x + rail.w + 0.01) return { error: "That would run it off the rail's end: nothing moved" };
    const over = row.find((d) => d.x < item.x + item.w - 0.01 && d.x + d.w > item.x + 0.01);
    if (over) return { error: "That would put it over its neighbour: nothing moved" };
    return { x: item.x, y, rail, pushes: [] };
  }
  const cx = item.x + item.w / 2;
  let i = row.findIndex((d) => d.x + d.w / 2 > cx);
  if (i < 0) i = row.length;
  const L = row[i - 1];
  const R = row[i];
  const near = Math.max(10, item.w);
  let x = item.x;
  if (L && item.x - (L.x + L.w) < near) x = L.x + L.w;
  else if (R && R.x - (item.x + item.w) < near) x = R.x - item.w;
  const r = (v: number) => Math.round(v * 2) / 2;
  x = r(x);
  const pushes: { id: string; dx: number }[] = [];
  let end = x + item.w;
  for (let j = i; j < row.length; j++) {
    const d = row[j]!;
    if (d.x >= end - 0.01) break;
    const dx = r(end - d.x);
    pushes.push({ id: d.id, dx });
    end = d.x + dx + d.w;
  }
  if (pushes.length && end > rail.x + rail.w + 0.01) return { error: `No room on the rail: the ${pushes.length === 1 ? "part" : `${pushes.length} parts`} after it would run off its end` };
  return { x, y, rail, pushes };
}

/**
 * The gap a device leaves in a row when it's deleted or lifted out (v0.8 E195): where a device on its rail touched its
 * right side, the gap it leaves, for *Close up*. None at a row's end.
 */
export function rowGap(page: Page, it: GaItem): { rail: string; x: number; w: number } | null {
  if (it.kind !== "device") return null;
  const rail = railUnder(page, it);
  if (!rail || Math.abs(it.y + it.h / 2 - (rail.y + rail.h / 2)) > 1) return null;
  const row = railRow(page, rail, [it.id]);
  return row.some((d) => Math.abs(d.x - (it.x + it.w)) < 0.6) ? { rail: rail.id, x: it.x, w: it.w } : null;
}

/** The next place along a rail after a device, for the next part to go against it (v0.8 E196); none past its end. */
export function nextOnRail(page: Page, last: GaItem, next: { w: number; h: number }): { x: number; y: number } | { full: true } | null {
  const rail = railUnder(page, last);
  if (!rail || Math.abs(last.y + last.h / 2 - (rail.y + rail.h / 2)) > 1) return null;
  const x = last.x + last.w;
  const after = railRow(page, rail).find((d) => d.x >= x - 0.01 && d.id !== last.id);
  if (x + next.w > rail.x + rail.w + 0.01 || (after && after.x < x + next.w - 0.01)) return { full: true };
  return { x, y: rail.y + rail.h / 2 - next.h / 2 };
}

/**
 * Door devices placed one after the other at a pitch (v0.8 E197): the last two, level or one above the other, give the
 * next centre at the same spacing on; none otherwise.
 */
export function nextAtPitch(a: Pick<GaItem, "x" | "y" | "w" | "h">, b: Pick<GaItem, "x" | "y" | "w" | "h">): { cx: number; cy: number; pitch: number; axis: "x" | "y" } | null {
  const ac = [a.x + a.w / 2, a.y + a.h / 2];
  const bc = [b.x + b.w / 2, b.y + b.h / 2];
  if (Math.abs(ac[1]! - bc[1]!) < 0.6 && Math.abs(bc[0]! - ac[0]!) >= 1) return { cx: bc[0]! * 2 - ac[0]!, cy: bc[1]!, pitch: Math.abs(bc[0]! - ac[0]!), axis: "x" };
  if (Math.abs(ac[0]! - bc[0]!) < 0.6 && Math.abs(bc[1]! - ac[1]!) >= 1) return { cx: bc[0]!, cy: bc[1]! * 2 - ac[1]!, pitch: Math.abs(bc[1]! - ac[1]!), axis: "y" };
  return null;
}

// ---------------------------------------------------------------------------
// Trunking by two clicks (v0.8 E194) and a rail midway (E201)

type Box = { x: number; y: number; w: number; h: number };
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01 && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01;

/**
 * A run of trunking from one click to the next (v0.8 E194), at `width`: across or up and down, whichever the second
 * click is further along. Its ends and sides snap within `reach` to the area's edges and other runs' sides and ends, and
 * it's kept inside the area; where it meets another run it butts up to it, at a corner or a tee, never over it.
 */
export function trunkingRun(page: Page, a: Vec, b: Vec, width: number, area: { w: number; h: number }, reach: number): Box & { upright: boolean } {
  const upright = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]);
  const runs = (page.gaItems ?? []).filter((i) => i.kind === "trunking");
  // Along it (u) and across it (v), as if it lay across.
  const U = upright ? 1 : 0;
  const V = upright ? 0 : 1;
  const stops = (k: 0 | 1) => [0, k === 0 ? area.w : area.h, ...runs.flatMap((r) => (k === 0 ? [r.x, r.x + r.w] : [r.y, r.y + r.h]))];
  const snap = (v: number, k: 0 | 1) => {
    let best = v;
    let d = reach;
    for (const s of stops(k)) if (Math.abs(s - v) <= d) [best, d] = [s, Math.abs(s - v)];
    return best;
  };
  const lim = (k: 0 | 1) => (k === 0 ? area.w : area.h);
  let u0 = Math.max(0, Math.min(snap(Math.min(a[U]!, b[U]!), U as 0 | 1), lim(U as 0 | 1)));
  let u1 = Math.max(0, Math.min(snap(Math.max(a[U]!, b[U]!), U as 0 | 1), lim(U as 0 | 1)));
  // Across: its edge nearest a stop snaps to it; kept inside.
  let v0 = a[V]! - width / 2;
  const lo = snap(v0, V as 0 | 1);
  const hi = snap(v0 + width, V as 0 | 1);
  if (lo !== v0 && (hi === v0 + width || Math.abs(lo - v0) <= Math.abs(hi - v0 - width))) v0 = lo;
  else if (hi !== v0 + width) v0 = hi - width;
  v0 = Math.max(0, Math.min(v0, lim(V as 0 | 1) - width));
  const box = (p: number, q: number): Box => (upright ? { x: v0, y: p, w: width, h: q - p } : { x: p, y: v0, w: q - p, h: width });
  // Butted up to what it meets: each run it would lie over cuts it back to that run's side, from the end nearer it.
  for (const r of runs) {
    if (!overlaps(box(u0, u1), r)) continue;
    const r0 = upright ? r.y : r.x;
    const r1 = upright ? r.y + r.h : r.x + r.w;
    if ((r0 + r1) / 2 - u0 < u1 - (r0 + r1) / 2) u0 = Math.max(u0, r1);
    else u1 = Math.min(u1, r0);
  }
  const r2 = (v: number) => Math.round(v * 2) / 2;
  const out = box(r2(u0), r2(Math.max(u1, u0 + 1)));
  return { x: r2(out.x), y: r2(out.y), w: out.w, h: out.h, upright };
}

/**
 * A rail midway (v0.8 E201): drawn or dragged between two runs of trunking that face each other, or a run and the
 * area's edge, its centre line snaps to the line midway, within `reach`. Gives the move across it, and the two gaps.
 * With an earth bar alongside it in the channel (v0.8 E208), it's the pair's outline that's held midway (`pair`): `lo`
 * and `hi` are the outline's edges across, the rail's own where there's no bar.
 */
export function railMidway(page: Page, rail: Box & { upright?: true }, area: { w: number; h: number }, reach: number, ignore: string[] = []): { d: number; gap: number; axis: "x" | "y"; a: number; b: number; at: number; lo: number; hi: number; pair?: true } | null {
  // The rail's own way (v0.8 E286), not its shape.
  const upright = !!rail.upright;
  const runs = (page.gaItems ?? []).filter((i) => i.kind === "trunking" && !ignore.includes(i.id));
  // Across the rail (c) and along it (span).
  const c = upright ? rail.x + rail.w / 2 : rail.y + rail.h / 2;
  const [s0, s1] = upright ? [rail.y, rail.y + rail.h] : [rail.x, rail.x + rail.w];
  let before: { edge: number; run: boolean } = { edge: 0, run: false };
  let after: { edge: number; run: boolean } = { edge: upright ? area.w : area.h, run: false };
  for (const r of runs) {
    const [r0, r1, q0, q1] = upright ? [r.x, r.x + r.w, r.y, r.y + r.h] : [r.y, r.y + r.h, r.x, r.x + r.w];
    if (q1 <= s0 || q0 >= s1) continue;
    if (r1 <= c && r1 >= before.edge) before = { edge: r1, run: true };
    if (r0 >= c && r0 <= after.edge) after = { edge: r0, run: true };
  }
  if (!before.run && !after.run) return null;
  const half = (upright ? rail.w : rail.h) / 2;
  const mid = (before.edge + after.edge) / 2;
  // An earth bar alongside it (v0.8 E208): lying the same way, in the same channel, along the rail. It's the pair's
  // outline that's held midway, the bar staying where it is and the rail moving.
  const across = (b: Box): [number, number] => (upright ? [b.x, b.x + b.w] : [b.y, b.y + b.h]);
  const bars = (page.gaItems ?? [])
    .filter((b) => b.kind === "earthbar" && !ignore.includes(b.id) && b.h > b.w === upright)
    .filter((b) => {
      const [b0, b1] = across(b);
      const [q0, q1] = upright ? [b.y, b.y + b.h] : [b.x, b.x + b.w];
      return b0 >= before.edge - 0.01 && b1 <= after.edge + 0.01 && q1 > s0 && q0 < s1;
    })
    .sort((p, q) => Math.abs((across(p)[0] + across(p)[1]) / 2 - c) - Math.abs((across(q)[0] + across(q)[1]) / 2 - c));
  const bar = bars[0] ? across(bars[0]) : null;
  // The rail's middle that puts the pair's (or the rail's own) outline midway, on whichever side of the bar it is.
  const railBefore = bar ? c < (bar[0] + bar[1]) / 2 : false;
  const want = !bar ? mid : railBefore ? Math.min(2 * mid - bar[1] + half, bar[0] - half) : Math.max(2 * mid - bar[0] - half, bar[1] + half);
  if (Math.abs(want - c) > reach) return null;
  const at = Math.round(want * 2) / 2;
  const lo = bar && !railBefore ? bar[0] : at - half;
  const hi = bar && railBefore ? bar[1] : at + half;
  return { d: at - c, gap: Math.round((lo - before.edge) * 10) / 10, axis: upright ? "x" : "y", a: before.edge, b: after.edge, at, lo, hi, ...(bar ? { pair: true } : {}) };
}

/**
 * A layout item's typed distance (v0.8 E216): the move along a distance's line (as `dragGaps` gives it, `from` on the
 * item) that makes the gap `want` mm.
 */
export function gapMove(q: { from: Vec; to: Vec; gap: number }, want: number): Vec {
  const along = q.from[0] !== q.to[0] ? 0 : 1;
  const move = Math.sign(q.to[along]! - q.from[along]!) * (q.gap - want) || 0;
  return along === 0 ? [move, 0] : [0, move];
}

/**
 * Distances while a layout item is dragged (v0.8 E198): the gap from the dragged outline to the nearest item each way
 * (left, right, above, below) that lies across from it, or to the area's edge where nothing is nearer; one each way at
 * most, only within `reach`. Each a measuring line, `from` the dragged outline `to` what it measures to.
 */
export function dragGaps(moving: Box, others: Box[], area: { x0: number; y0: number; w: number; h: number }, reach: number): { from: Vec; to: Vec; gap: number }[] {
  const out: { from: Vec; to: Vec; gap: number }[] = [];
  const r1 = (v: number) => Math.round(v * 10) / 10;
  const mx = moving.x + moving.w / 2;
  const my = moving.y + moving.h / 2;
  const acrossY = (o: Box) => o.y < moving.y + moving.h && o.y + o.h > moving.y;
  const acrossX = (o: Box) => o.x < moving.x + moving.w && o.x + o.w > moving.x;
  // Where the line runs: the middle of what both share, across.
  const midY = (o: Box) => (Math.max(o.y, moving.y) + Math.min(o.y + o.h, moving.y + moving.h)) / 2;
  const midX = (o: Box) => (Math.max(o.x, moving.x) + Math.min(o.x + o.w, moving.x + moving.w)) / 2;
  const pick = (cands: { gap: number; from: Vec; to: Vec }[], edge: { gap: number; from: Vec; to: Vec }) => {
    const best = cands.filter((c) => c.gap >= 0).sort((a, b) => a.gap - b.gap)[0];
    const c = best && best.gap <= edge.gap ? best : edge;
    if (c.gap >= 0 && c.gap <= reach) out.push({ ...c, gap: r1(c.gap) });
  };
  pick(
    others.filter(acrossY).filter((o) => o.x + o.w <= moving.x + 0.01).map((o) => ({ gap: moving.x - (o.x + o.w), from: [moving.x, midY(o)] as Vec, to: [o.x + o.w, midY(o)] as Vec })),
    { gap: moving.x - area.x0, from: [moving.x, my], to: [area.x0, my] },
  );
  pick(
    others.filter(acrossY).filter((o) => o.x >= moving.x + moving.w - 0.01).map((o) => ({ gap: o.x - (moving.x + moving.w), from: [moving.x + moving.w, midY(o)] as Vec, to: [o.x, midY(o)] as Vec })),
    { gap: area.x0 + area.w - (moving.x + moving.w), from: [moving.x + moving.w, my], to: [area.x0 + area.w, my] },
  );
  pick(
    others.filter(acrossX).filter((o) => o.y + o.h <= moving.y + 0.01).map((o) => ({ gap: moving.y - (o.y + o.h), from: [midX(o), moving.y] as Vec, to: [midX(o), o.y + o.h] as Vec })),
    { gap: moving.y - area.y0, from: [mx, moving.y], to: [mx, area.y0] },
  );
  pick(
    others.filter(acrossX).filter((o) => o.y >= moving.y + moving.h - 0.01).map((o) => ({ gap: o.y - (moving.y + moving.h), from: [midX(o), moving.y + moving.h] as Vec, to: [midX(o), o.y] as Vec })),
    { gap: area.y0 + area.h - (moving.y + moving.h), from: [mx, moving.y + moving.h], to: [mx, area.y0 + area.h] },
  );
  return out;
}

// ---------------------------------------------------------------------------
// Terminal strips keep up with the schematic (note 45)

/** A GA item's strip name: set, or (an item from before) its first terminal's strip. */
export function itemStrip(project: Project, it: GaItem): string | null {
  if (it.kind !== "device" || !it.refs?.length) return null;
  if (it.strip) return it.strip;
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  const first = it.refs.map((r) => els.get(r)).find((e) => !!e);
  return first?.symbol === "terminal" ? String(first.params.strip ?? "X1") : null;
}

/**
 * Bring every placed terminal strip up to date: terminals added to the
 * strip in the schematic join it (and the strip grows on the GA), deleted
 * or moved ones leave it. Its length is its blocks' (v0.9 E123), worked out again each time: it isn't sized by hand.
 * Returns whether anything changed.
 */
export function syncGaStrips(project: Project): boolean {
  let changed = false;
  const placedElsewhere = new Set<string>();
  const stripItems: { it: GaItem; strip: string }[] = [];
  for (const pg of project.pages)
    for (const it of pg.gaItems ?? []) {
      const strip = itemStrip(project, it);
      if (strip) stripItems.push({ it, strip });
      else for (const r of it.refs ?? []) placedElsewhere.add(r);
    }
  if (!stripItems.length) return false;
  // Every panel terminal on the schematic, by strip, in sheet order then across the sheet.
  const byStrip = new Map<string, string[]>();
  for (const pg of project.pages) {
    if (pg.ga) continue;
    const terms = pg.elements.filter((e) => e.symbol === "terminal" && e.zone !== "external" && !placedElsewhere.has(e.id));
    terms.sort((a, b) => a.pos[0] - b.pos[0] || a.pos[1] - b.pos[1]);
    for (const t of terms) {
      const s = String(t.params.strip ?? "X1");
      byStrip.set(s, [...(byStrip.get(s) ?? []), t.id]);
    }
  }
  // A strip split on the GA (v0.4.x T4) is in parts, in order along it: each
  // part runs from the first of its terminals still on the strip to the next
  // part's; the first part from the start, the last to the end. Deleting a
  // part gives its terminals back to the one before.
  const parts = new Map<GaItem, string[]>();
  const byName = new Map<string, GaItem[]>();
  for (const { it, strip } of stripItems) byName.set(strip, [...(byName.get(strip) ?? []), it]);
  for (const [strip, items] of byName) {
    const list = byStrip.get(strip) ?? [];
    const startOf = (it: GaItem) => {
      const at = (it.refs ?? []).map((r) => list.indexOf(r)).filter((i) => i >= 0);
      return at.length ? Math.min(...at) : Infinity;
    };
    const sorted = items.map((it) => ({ it, start: startOf(it) })).sort((a, b) => a.start - b.start);
    sorted.forEach((p, i) => {
      const from = i === 0 ? 0 : p.start;
      const to = sorted[i + 1]?.start ?? list.length;
      parts.set(p.it, Number.isFinite(from) ? list.slice(from, Math.min(to, list.length)) : []);
    });
  }
  const taken = new Set<string>();
  for (const { it, strip } of stripItems) {
    const now = (parts.get(it) ?? byStrip.get(strip) ?? []).filter((id) => !taken.has(id));
    now.forEach((id) => taken.add(id));
    // By sheet, then left to right along the boundary: always the order it's built in (v0.3 §2, 28).
    const refs = now;
    if (!it.strip) {
      it.strip = strip;
      changed = true;
    }
    if (!it.seen) it.seen = [...(it.refs ?? [])];
    if (refs.join(",") !== (it.refs ?? []).join(",")) {
      it.refs = refs;
      changed = true;
    }
    if (!refs.length) continue;
    // Along its rail, whichever way that runs: its own `upright`, never its longer side (v0.9 E122).
    const { w, h } = stripSize(project, refs);
    const [bw, bh] = it.upright ? [h, w] : [w, h];
    if (Math.abs(it.w - bw) > 0.01 || Math.abs(it.h - bh) > 0.01) {
      // Its middle stays on the rail.
      if (it.upright) it.x += (it.w - bw) / 2;
      else it.y += (it.h - bh) / 2;
      it.w = bw;
      it.h = bh;
      changed = true;
    }
  }
  return changed;
}

/** The GA items a strip is placed as: one, or its parts once split (v0.4.x T4). */
export function stripParts(project: Project, strip: string): GaItem[] {
  return project.pages.flatMap((pg) => (pg.gaItems ?? []).filter((it) => itemStrip(project, it) === strip));
}

/**
 * What a placed strip prints: its name, and once it's split, the range of
 * terminals in each part (X1: 1–48).
 */
export function stripLabel(project: Project, it: GaItem): string | null {
  const strip = itemStrip(project, it);
  if (!strip) return null;
  if (stripParts(project, strip).length < 2) return strip;
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  const tags = (it.refs ?? []).map((r) => els.get(r)?.tag || "?");
  if (!tags.length) return strip;
  return tags.length === 1 ? `${strip}: ${tags[0]}` : `${strip}: ${tags[0]}\u2013${tags[tags.length - 1]}`;
}

/**
 * Where a label plate's lines go (v0.4.x T12): each line's middle height,
 * and where they start across (x, with its text anchor). The text keeps
 * `pad` clear of the plate's edges at the sides, top and bottom; at the
 * middle it's centred, as before.
 */
export function plateTextLayout(
  at: TextPlace | undefined,
  box: { x: number; y: number; w: number; h: number },
  size: number,
  lines: number,
  pad: number,
): { x: number; anchor: "start" | "middle" | "end"; ys: number[] } {
  const p = at ?? "";
  const anchor = p.endsWith("left") ? "start" : p.endsWith("right") ? "end" : "middle";
  const x = anchor === "start" ? box.x + pad : anchor === "end" ? box.x + box.w - pad : box.x + box.w / 2;
  const step = size * 1.25;
  const block = (lines - 1) * step;
  const first = p.startsWith("top") ? box.y + pad + size / 2 : p.startsWith("bottom") ? box.y + box.h - pad - size / 2 - block : box.y + box.h / 2 - block / 2;
  return { x, anchor, ys: Array.from({ length: lines }, (_, i) => first + i * step) };
}

/** Placed strips whose terminals changed since their GA sheet was last open. */
export function changedGaStrips(project: Project): { page: Page; it: GaItem; added: number; removed: number }[] {
  const out: { page: Page; it: GaItem; added: number; removed: number }[] = [];
  for (const page of project.pages)
    for (const it of page.gaItems ?? []) {
      if (!it.strip || !it.seen) continue;
      const added = (it.refs ?? []).filter((r) => !it.seen!.includes(r)).length;
      const removed = it.seen.filter((r) => !(it.refs ?? []).includes(r)).length;
      if (added || removed) out.push({ page, it, added, removed });
    }
  return out;
}

/** Opening a GA sheet: its strips are as seen now. Returns whether anything changed. */
export function markGaSeen(page: Page): boolean {
  let changed = false;
  for (const it of page.gaItems ?? []) {
    if (!it.strip) continue;
    if ((it.seen ?? []).join(",") !== (it.refs ?? []).join(",")) {
      it.seen = [...(it.refs ?? [])];
      changed = true;
    }
  }
  return changed;
}

// ---------------------------------------------------------------------------
// Dimensions (chain and baseline), attached to what they measure

export const ENCL = "@encl";

/** An item's start, middle and end along an axis. */
const along = (it: Pick<GaItem, "x" | "y" | "w" | "h">, axis: "h" | "v") => (axis === "h" ? { a: it.x, len: it.w } : { a: it.y, len: it.h });

/**
 * Where a dimension point is along its axis now: on the item it's attached to, or where it was put.
 * A door device's middle is its hole's centre (v0.8 E5), whichever side its legend is: `holes` names them.
 */
export function dimValue(p: GaDimPoint, axis: "h" | "v", items: Map<string, Pick<GaItem, "x" | "y" | "w" | "h" | "legend">>, size: { w: number; h: number; x0?: number; y0?: number }, holes?: Set<string>): number {
  const k = p.edge === "mid" ? 0.5 : p.edge === "end" ? 1 : 0;
  if (p.item === ENCL) return axis === "h" ? (size.x0 ?? 0) + size.w * k : (size.y0 ?? 0) + size.h * k;
  const it = p.item ? items.get(p.item) : undefined;
  if (!it) return p.v;
  if (p.edge === "mid" && holes?.has(p.item!)) return doorHoleCentre(it)[axis === "h" ? 0 : 1];
  const { a, len } = along(it, axis);
  return a + len * k;
}

/** The door devices drawn round a hole (a lamp, push button or selector on a door, v0.8 E5): their middle is the hole's centre. */
export function doorHoles(project: Project, drawn: DrawnGaItem[]): Set<string> {
  const els = new Map(project.pages.flatMap((pg) => pg.elements).map((e) => [e.id, e]));
  const out = new Set<string>();
  for (const { it } of drawn) {
    if (it.kind !== "device" || it.part || it.refs?.length !== 1) continue;
    const s = els.get(it.refs[0]!)?.symbol;
    if (s === "lamp" || s === "pushbutton" || s === "selector") out.add(it.id);
  }
  return out;
}

export interface DimTarget {
  v: number;
  item: string;
  edge: "start" | "mid" | "end";
  /** Its extent across the axis, so the extension line can stop short of it. */
  cross: [number, number];
}

/** A door of a modular door as a dimension's target: `@pane:col:row` (v0.4.x M13). */
export const paneRef = (p: Pick<Pane, "col" | "row">) => `@pane:${p.col}:${p.row}`;

/**
 * What a sheet's dimensions measure from as "the enclosure": the part it
 * shows (a leaf, or one door of a modular door, by its own edges) or all of
 * it; and, on a door view, each door's own rectangle by `paneRef`.
 */
export function dimFrame(project: Project, page: Page): { size: { w: number; h: number; x0: number; y0: number }; panes: { id: string; x: number; y: number; w: number; h: number }[] } {
  // A backplate is measured from its plate, never from the enclosure round it (v0.5 A58).
  if (page.ga?.view === "backplate") {
    const p = plateRect(page.ga, project.panel);
    return { size: { w: p.w, h: p.h, x0: 0, y0: 0 }, panes: [] };
  }
  const f = gaFrame(project, page);
  const panes = sheetPanes(project, page);
  return {
    size: { w: f.w, h: f.h, x0: f.x0, y0: f.y0 ?? 0 },
    panes: panes.length > 1 ? panes.map((p) => ({ id: paneRef(p), x: p.x, y: p.y, w: p.w, h: p.h })) : [],
  };
}

/** What a dimension can snap to along an axis: the enclosure's edges (or the part shown), each door's, each item's edges and middle. */
export function dimTargets(
  drawn: DrawnGaItem[],
  size: { w: number; h: number; x0?: number; y0?: number },
  axis: "h" | "v",
  panes: { id: string; x: number; y: number; w: number; h: number }[] = [],
  holes?: Set<string>,
): DimTarget[] {
  const out: DimTarget[] = [];
  const [x0, y0] = [size.x0 ?? 0, size.y0 ?? 0];
  const crossAll: [number, number] = axis === "h" ? [y0, y0 + size.h] : [x0, x0 + size.w];
  const start = axis === "h" ? x0 : y0;
  const full = axis === "h" ? size.w : size.h;
  out.push(
    { v: start, item: ENCL, edge: "start", cross: crossAll },
    { v: start + full / 2, item: ENCL, edge: "mid", cross: crossAll },
    { v: start + full, item: ENCL, edge: "end", cross: crossAll },
  );
  for (const p of panes) {
    const { a, len } = along(p, axis);
    const cross: [number, number] = axis === "h" ? [p.y, p.y + p.h] : [p.x, p.x + p.w];
    out.push({ v: a, item: p.id, edge: "start", cross }, { v: a + len, item: p.id, edge: "end", cross });
  }
  for (const { it } of drawn) {
    if (it.kind === "dim" || it.kind === "detail") continue;
    const { a, len } = along(it, axis);
    const c = axis === "h" ? [it.y, it.y + it.h] : [it.x, it.x + it.w];
    const cross = c as [number, number];
    // A door device's middle is its hole's centre (v0.8 E5).
    const mid = holes?.has(it.id) ? doorHoleCentre(it)[axis === "h" ? 0 : 1] : a + len / 2;
    out.push({ v: a, item: it.id, edge: "start", cross }, { v: mid, item: it.id, edge: "mid", cross }, { v: a + len, item: it.id, edge: "end", cross });
  }
  return out;
}

/** The nearest snap target to a point, within reach (mm), on either axis's terms. */
export function nearestDimTarget(targets: DimTarget[], v: number, across: number, reach: number): DimTarget | null {
  let best: { t: DimTarget; d: number } | null = null;
  for (const t of targets) {
    const d = Math.abs(t.v - v);
    // Prefer what's near the pointer across the axis too (the item under it).
    const off = across < t.cross[0] ? t.cross[0] - across : across > t.cross[1] ? across - t.cross[1] : 0;
    const score = d + off * 0.05;
    if (d <= reach && (!best || score < best.d)) best = { t, d: score };
  }
  return best?.t ?? null;
}

/** How a number of mm is written on a dimension: whole mm (v0.9 E2; it was to 0.5 mm). */
export const dimText = (mm: number) => String(Math.round(Math.abs(mm)));

/** Baseline dimension lines are stacked this far apart (sheet units), away from the panel. */
export const DIM_STEP_UNITS = 4;

// ---------------------------------------------------------------------------
// Rail fill (Check, and the rail's properties)

export interface RailFill {
  rail: GaItem;
  /** Rail length, mm. */
  length: number;
  /** Taken by devices on it, mm (clipped to the rail). */
  used: number;
  /** Devices on it, along it. */
  devices: GaItem[];
  /** Devices on it that overlap each other. */
  overlaps: [GaItem, GaItem][];
  /** Devices that run off its ends. */
  overhang: GaItem[];
}

/** How full each DIN rail on a sheet is: the devices sitting across its line, in mm and as a share of it. */
export function railFill(page: Page): RailFill[] {
  const items = page.gaItems ?? [];
  const out: RailFill[] = [];
  for (const rail of items) {
    if (rail.kind !== "rail") continue;
    const horiz = !runsUp(rail);
    const line = horiz ? rail.y + rail.h / 2 : rail.x + rail.w / 2;
    const r0 = horiz ? rail.x : rail.y;
    const r1 = r0 + (horiz ? rail.w : rail.h);
    const on = items
      .filter((d) => d.kind === "device")
      .filter((d) => {
        const c0 = horiz ? d.y : d.x;
        const c1 = c0 + (horiz ? d.h : d.w);
        const a0 = horiz ? d.x : d.y;
        const a1 = a0 + (horiz ? d.w : d.h);
        return c0 < line && c1 > line && a1 > r0 && a0 < r1;
      })
      .sort((a, b) => (horiz ? a.x - b.x : a.y - b.y));
    const span = (d: GaItem): [number, number] => (horiz ? [d.x, d.x + d.w] : [d.y, d.y + d.h]);
    let used = 0;
    const overlaps: [GaItem, GaItem][] = [];
    const overhang: GaItem[] = [];
    on.forEach((d, i) => {
      const [a, b] = span(d);
      used += Math.max(0, Math.min(b, r1) - Math.max(a, r0));
      if (a < r0 - 0.01 || b > r1 + 0.01) overhang.push(d);
      for (const e of on.slice(i + 1)) {
        const [c, f] = span(e);
        if (Math.min(b, f) - Math.max(a, c) > 0.5) overlaps.push([d, e]);
      }
    });
    out.push({ rail, length: r1 - r0, used: Math.round(used * 10) / 10, devices: on, overlaps, overhang });
  }
  return out;
}

/** Rails on a sheet are numbered top to bottom, then left to right, for Check and the bill of materials. */
export function railNumber(page: Page, rail: GaItem): number {
  const rails = (page.gaItems ?? []).filter((r) => r.kind === "rail").sort((a, b) => a.y - b.y || a.x - b.x);
  return rails.findIndex((r) => r.id === rail.id) + 1;
}

export interface DimLayout {
  /** Lines in sheet units: dimension lines, extension lines and ticks. */
  lines: [number, number, number, number][];
  texts: { at: Vec; text: string; vertical: boolean }[];
  /** Its extent on the sheet, for picking. */
  box: { x: number; y: number; w: number; h: number };
}

/**
 * How a dimension is drawn on its sheet: each gap (chain) or each distance
 * from the first point (baseline, stacked away from the panel), with
 * extension lines back to what's measured and oblique ticks at the ends.
 */
export function dimLayout(project: Project, page: Page, it: GaItem, drawn = drawnGaItems(project, page)): DimLayout {
  const d = it.dim!;
  const frame = gaFrame(project, page);
  const { size, panes } = dimFrame(project, page);
  const items = new Map<string, Pick<GaItem, "x" | "y" | "w" | "h">>([...drawn.map((x) => [x.it.id, x.it] as const), ...panes.map((p) => [p.id, p] as const)]);
  const holes = isDoorView(page.ga?.view) ? doorHoles(project, drawn) : undefined;
  const vals = d.points.map((p) => dimValue(p, d.axis, items, size, holes));
  const crossOf = (i: number): [number, number] | null => {
    const p = d.points[i]!;
    if (p.item === ENCL) return d.axis === "h" ? [size.y0, size.y0 + size.h] : [size.x0, size.x0 + size.w];
    const t = p.item ? items.get(p.item) : undefined;
    if (!t) return null;
    return d.axis === "h" ? [t.y, t.y + t.h] : [t.x, t.x + t.w];
  };
  const S = (mm: Vec): Vec => gaToSheet(frame, mm);
  const stepMm = DIM_STEP_UNITS * UNIT_MM * frame.scale;
  const mid = d.axis === "h" ? size.y0 + size.h / 2 : size.x0 + size.w / 2;
  const away = d.at < mid ? -1 : 1;
  const lineAt = (k: number) => (d.style === "baseline" ? d.at + away * k * stepMm : d.at);
  const lines: DimLayout["lines"] = [];
  const texts: DimLayout["texts"] = [];
  // A point on the axis and across it, to sheet units.
  const P = (v: number, c: number): Vec => (d.axis === "h" ? S([v, c]) : S([c, v]));
  const tick = 0.5;
  const pairs = d.style === "baseline" ? vals.slice(1).map((v, i) => [0, i + 1, i] as const) : vals.slice(1).map((_, i) => [i, i + 1, 0] as const);
  const gap = 0.5;
  // Extension lines: from just short of what's measured to just past the farthest line.
  const farthest = lineAt(d.style === "baseline" ? Math.max(0, vals.length - 2) : 0);
  vals.forEach((v, i) => {
    const c = crossOf(i);
    const tip = P(v, farthest);
    const beyond = away * 0.8;
    let from: Vec;
    if (c && (d.at < c[0] || d.at > c[1])) {
      const near = d.at < c[0] ? c[0] : c[1];
      from = P(v, near);
      // Leave a small gap at the feature.
      const s = d.at < c[0] ? -1 : 1;
      from = d.axis === "h" ? [from[0], from[1] + s * gap] : [from[0] + s * gap, from[1]];
    } else from = d.axis === "h" ? [tip[0], tip[1] - beyond * 2] : [tip[0] - beyond * 2, tip[1]];
    const to: Vec = d.axis === "h" ? [tip[0], tip[1] + beyond] : [tip[0] + beyond, tip[1]];
    lines.push([from[0], from[1], to[0], to[1]]);
  });
  for (const [a, b, k] of pairs) {
    const at = lineAt(k);
    const p = P(vals[a]!, at);
    const q = P(vals[b]!, at);
    lines.push([p[0], p[1], q[0], q[1]]);
    for (const e of [p, q]) lines.push([e[0] - tick, e[1] + tick, e[0] + tick, e[1] - tick]);
    const text = dimText(vals[b]! - vals[a]!);
    const m: Vec = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    // Above a horizontal line; left of a vertical one, reading up.
    texts.push(d.axis === "h" ? { at: [m[0], m[1] - 0.45], text, vertical: false } : { at: [m[0] - 0.45, m[1]], text, vertical: true });
  }
  const xs = lines.flatMap((l) => [l[0], l[2]]);
  const ys = lines.flatMap((l) => [l[1], l[3]]);
  const pad = 1.6;
  const box = {
    x: Math.min(...xs) - (d.axis === "v" ? pad : 0),
    y: Math.min(...ys) - (d.axis === "h" ? pad : 0),
    w: Math.max(...xs) - Math.min(...xs) + (d.axis === "v" ? pad : 0),
    h: Math.max(...ys) - Math.min(...ys) + (d.axis === "h" ? pad : 0),
  };
  return { lines, texts, box };
}

/** A cut-out as written: round ("22.3", "Ø22.3") or rectangular ("92 x 92"), mm. */
export function parseCutout(s: string | undefined): Cutout | null {
  if (!s) return null;
  const nums = s.replace(/,/g, ".").match(/\d+(\.\d+)?/g)?.map(Number) ?? [];
  // An oval (v0.9 E279): its width by its height, its ends round, *120 x 40 oval*.
  if (nums.length >= 2 && /oval/i.test(s)) return { w: nums[0]!, h: nums[1]!, oval: true };
  if (nums.length >= 2 && /[x×*]/i.test(s)) return { w: nums[0]!, h: nums[1]! };
  if (nums.length >= 1) return { d: nums[0]! };
  return null;
}

/** A cut-out as it's printed on the door back: Ø22.3, 92 × 92, 120 × 40 oval (v0.9 E279). */
export function cutoutText(s: string | undefined): string {
  const c = parseCutout(s);
  if (!c) return "";
  // Cut-outs are given to a tenth of a millimetre (22.3), not rounded like dimensions.
  const t = (n: number) => String(Math.round(n * 10) / 10);
  return "d" in c ? `Ø${t(c.d)}` : `${t(c.w)} × ${t(c.h)}${c.oval ? " oval" : ""}`;
}
/** How a cut-out's kept, as typed: *22.3*, *92x92*, *120x40 oval*. */
export const cutoutString = (c: Cutout): string => ("d" in c ? String(c.d) : `${c.w}x${c.h}${c.oval ? " oval" : ""}`);
/**
 * An oval cut-out's two end centres and its width (v0.9 E279), mm from its top left: across where it's wider than high,
 * else down; its ends round, as wide as it is.
 */
export function ovalEnds(w: number, h: number): { a: [number, number]; b: [number, number]; width: number } {
  if (w >= h) return { a: [h / 2, h / 2], b: [w - h / 2, h / 2], width: h };
  return { a: [w / 2, w / 2], b: [w / 2, h - w / 2], width: w };
}
/** The length round an oval (v0.9 E279), mm: its straight sides and its two half rounds; a grommet strip's length. */
export const ovalRound = (w: number, h: number): number => 2 * Math.abs(w - h) + Math.PI * Math.min(w, h);

// ---------------------------------------------------------------------------
// Detail sheets (design-v0.3 §6)

/** The scales a frame can be: paper mm per real mm (2:1, 1:1, 1:1.5, 1:2, 1:5; 1:1.5 v0.8 E227). */
export const DETAIL_ZOOMS = [2, 1, 1 / 1.5, 0.5, 0.2];

/** A frame's scale as it's written: 2:1, 1:1, 1:5. */
export const zoomText = (k: number) => (k >= 1 ? `${Number(k.toFixed(2))}:1` : `1:${Number((1 / k).toFixed(2))}`);

/** Room under a frame for its caption, paper mm. */
export const CAPTION_MM = 7;

/**
 * A detail sheet's usable space for frames, in its own mm (paper mm, with
 * the sheet's GA origin at 0): the drawing area inside the border, above
 * the title block.
 */
export function detailSpace(): { x: number; y: number; w: number; h: number } {
  const x = -GA_ORIGIN[0] * UNIT_MM;
  const y = -GA_ORIGIN[1] * UNIT_MM;
  return { x, y, w: AREA_UNITS.w * UNIT_MM, h: AREA_UNITS.h * UNIT_MM };
}

/** The largest frame scale that fits a detail of this size on a detail sheet; the smallest if none does. */
export function fitZoom(w: number, h: number): number {
  const s = detailSpace();
  return DETAIL_ZOOMS.find((k) => w * k <= s.w - 10 && h * k + CAPTION_MM <= s.h - 10) ?? DETAIL_ZOOMS[DETAIL_ZOOMS.length - 1]!;
}

/** Every detail rectangle in the project, with its sheet. */
export function allDetails(project: Project): { page: Page; it: GaItem }[] {
  return project.pages.flatMap((page) => (page.gaItems ?? []).filter((it) => it.kind === "detail").map((it) => ({ page, it })));
}

/** Every frame in the project, with its sheet. */
export function allFrames(project: Project): { page: Page; it: GaItem }[] {
  return project.pages.flatMap((page) => (page.gaItems ?? []).filter((it) => it.kind === "frame").map((it) => ({ page, it })));
}

/** The next free detail letter: A…Z, then AA, AB… */
export function nextDetailLetter(project: Project): string {
  const taken = new Set(allDetails(project).map((d) => d.it.letter));
  const name = (n: number): string => (n < 26 ? String.fromCharCode(65 + n) : name(Math.floor(n / 26) - 1) + String.fromCharCode(65 + (n % 26)));
  for (let n = 0; ; n++) if (!taken.has(name(n))) return name(n);
}

/** Where a detail is shown: its frame and that frame's sheet, if it's placed. */
export function frameOf(project: Project, detailId: string): { page: Page; it: GaItem } | null {
  return allFrames(project).find((f) => f.it.detail === detailId) ?? null;
}

/**
 * The detail a frame shows, and its sheet. A view (v0.9 E1) shows the whole of its surface: its detail is the surface
 * itself, the box its own page draws (`viewRect`), standing for no item.
 */
export function detailOf(project: Project, frame: GaItem): { page: Page; it: GaItem } | null {
  if (frame.surface) {
    const page = project.pages.find((p) => p.id === frame.surface && p.surface && p.ga);
    return page ? { page, it: { id: `${frame.id}#whole`, kind: "detail", ...viewRect(project, page) } } : null;
  }
  return allDetails(project).find((d) => d.it.id === frame.detail) ?? null;
}


/** The rail a part's box lies over, centred on it or not (v0.9 E3: *put on a rail*), the first there is. */
export function overRail(page: Page, it: Pick<GaItem, "x" | "y" | "w" | "h">): GaItem | null {
  return (page.gaItems ?? []).find((r) => r.kind === "rail" && r.x < it.x + it.w - 0.01 && it.x < r.x + r.w - 0.01 && r.y < it.y + it.h - 0.01 && it.y < r.y + r.h - 0.01) ?? null;
}

/** Where a placed part is, by itself (v0.9 E3): on a door; set by hand; on a rail where it's over one; else screwed down. */
export function placedAs(project: Project, page: Page, it: GaItem): Mounting {
  if (isWallView(page.ga?.view) && throughPage(project, page, it)) return "side";
  // A moulded-case breaker (v0.9 E268) is screwed down, never on a rail: to the backplate, or to a pan in its slot.
  if (isMccb(gaItemDevice(project, it))) return "backplate";
  // On a pan assembly's way or in its slot (v0.9 E153): on its rail; a block's place is screwed to (v0.9 E187).
  const seat = seatOf(project, page, it);
  if (seat) return seat.slot && panOf(project, seat.asm).incomer === "block" ? "backplate" : "din";
  if (doorDevicePart(project, it) || (page.ga && isDoorView(page.ga.view))) return "door";
  // Set by hand only where its device ticks both a rail and the backplate: else it's left where it's placed.
  const ticks = gaItemDevice(project, it)?.mounting ?? [];
  if (it.mount && ticks.includes("din") && ticks.includes("backplate")) return it.mount;
  return overRail(page, it) ? "din" : "backplate";
}

/**
 * Whether a part's screwed down to the surface it's on (v0.9 E222): by where it is, never by its device's ticks, which
 * only Check compares. Not through it, not on a rail nor a pan assembly, not standing on another part, nor a door's.
 */
export function screwedHere(project: Project, page: Page, it: GaItem): boolean {
  if (it.kind !== "device" || it.stands || !page.ga || doorDevicePart(project, it) || seatOf(project, page, it)) return false;
  // Fixed to a mounting frame (v0.9 E267): to its own holes, not screwed through the side.
  if (onFrame(project, page, it)) return false;
  if (page.ga.view !== "door-back" && throughPage(project, page, it)) return false;
  return !overRail(page, it) || placedAs(project, page, it) === "backplate";
}
/** A surface as something's said to be on it (v0.9 E222): *the top*, *an internal wall*. */
export const surfaceIn = (view: GaView | undefined): string =>
  view === "door-front" ? "a door" : view === "door-back" ? "the door's inside" : view === "wall" ? "an internal wall" : view === "side-left" ? "the left side" : view === "side-right" ? "the right side" : view === "top" || view === "bottom" ? `the ${view}` : "the backplate";

/** A view (v0.9 E1): a frame showing a whole surface. */
export const isView = (it: Pick<GaItem, "kind" | "surface">): boolean => it.kind === "frame" && !!it.surface;

/** The whole of a surface as its own page draws it (v0.9 E1), in its mm: what a view of it shows. */
export function viewRect(project: Project, surface: Page): { x: number; y: number; w: number; h: number } {
  const f = gaFrame(project, surface);
  return { x: f.x0, y: f.y0 ?? 0, w: f.w, h: f.h };
}

/** The scales a view can be picked at (v0.9 E1): the layout scales, and its surface's own where that isn't one. */
export function viewScales(surface: Pick<Page, "ga">): number[] {
  const own = surface.ga?.scale;
  return [...new Set([...(own ? [own] : []), ...GA_SCALES])].sort((a, b) => a - b);
}

/** A frame's caption: DETAIL A: SAFETY EXTRACT FAN, 1:1 (8), the bracket being the sheet the detail is drawn on. */
export function frameCaption(project: Project, frame: GaItem): string {
  // A view's is its surface and its scale (v0.9 E1): DOOR, 1:5.
  if (frame.surface) {
    const s = project.pages.find((p) => p.id === frame.surface);
    return s ? `${gaWords(project, s.title).toUpperCase()}, ${zoomText(frame.zoom ?? 1)}` : "VIEW (deleted)";
  }
  const d = detailOf(project, frame);
  if (!d) return "DETAIL (deleted)";
  const title = gaWords(project, d.it.text).trim();
  // The bracket is where it's drawn: a sheet's number, or a surface by its name (v0.9 E1).
  return `DETAIL ${d.it.letter ?? "?"}${title ? `: ${title.toUpperCase()}` : ""}, ${zoomText(frame.zoom ?? 1)} (${d.page.surface ? d.page.title.toUpperCase() : d.page.number})`;
}

/** A detail rectangle's label on its own sheet: A (12), the bracket being where it's shown. */
export function detailLabel(project: Project, detail: GaItem): string {
  const f = frameOf(project, detail.id);
  return `${detail.letter ?? "?"}${f ? ` (${f.page.number})` : ""}`;
}

/** Frames keep the size of their detail at their scale. Returns whether anything changed. */
export function syncDetailFrames(project: Project): boolean {
  let changed = false;
  // A detail made on an item keeps its margin round it as it moves or changes size (v0.8 E376); its item gone, it's
  // its own.
  for (const pg of project.pages)
    for (const it of pg.gaItems ?? []) {
      if (it.kind !== "detail" || !it.around) continue;
      const of = pg.gaItems!.find((x) => x.id === it.around);
      const r = of ? detailAround(project, pg, of) : null;
      if (!r) {
        delete it.around;
        changed = true;
        continue;
      }
      if (r.x !== it.x || r.y !== it.y || r.w !== it.w || r.h !== it.h) {
        Object.assign(it, r);
        changed = true;
      }
    }
  for (const { it } of allFrames(project)) {
    const d = detailOf(project, it);
    if (!d) continue;
    const k = it.zoom ?? 1;
    // Turned a quarter turn (v0.8 E187): its detail's size turned.
    const [dw, dh] = it.turned ? [d.it.h, d.it.w] : [d.it.w, d.it.h];
    const w = Math.round(dw * k * 2) / 2;
    const h = Math.round(dh * k * 2) / 2;
    if (w !== it.w || h !== it.h) {
      it.w = w;
      it.h = h;
      changed = true;
    }
  }
  return changed;
}

/**
 * How a frame draws its detail's sheet (design-v0.3 §6): that sheet at the
 * frame's scale (`src`, a copy with its scale changed), and the shift, in
 * sheet units, that puts the detail's corner on the frame's. Also maps
 * points between the detail sheet's mm and the source sheet's.
 */
export interface FrameView {
  frame: GaItem;
  det: GaItem;
  /** The source sheet as it is in the project. */
  page: Page;
  /** The source sheet drawn at the frame's scale. */
  src: Page;
  k: number;
  /** Add to the zoomed source sheet's units to get the detail sheet's (before a turned frame's turn). */
  dx: number;
  dy: number;
  /** Turned a quarter turn clockwise about the frame's middle, `turn`'s centre in the detail sheet's units (v0.8 E187). */
  turn?: [number, number];
}

export function frameView(project: Project, frame: GaItem): FrameView | null {
  const d = detailOf(project, frame);
  if (!d?.page.ga) return null;
  const k = frame.zoom ?? 1;
  const src: Page = { ...d.page, ga: { ...d.page.ga, scale: 1 / k } };
  const f = gaFrame(project, src);
  const qx = GA_ORIGIN[0] + ((d.it.x - f.x0) * k) / UNIT_MM;
  const qy = GA_ORIGIN[1] + ((d.it.y - (f.y0 ?? 0)) * k) / UNIT_MM;
  // Turned (v0.8 E187): drawn as if unturned, about the frame's middle, then turned a quarter turn about it.
  const W0 = d.it.w * k;
  const H0 = d.it.h * k;
  const ox = frame.turned ? frame.x + frame.w / 2 - W0 / 2 : frame.x;
  const oy = frame.turned ? frame.y + frame.h / 2 - H0 / 2 : frame.y;
  const fx = GA_ORIGIN[0] + ox / UNIT_MM;
  const fy = GA_ORIGIN[1] + oy / UNIT_MM;
  const turn: [number, number] | undefined = frame.turned ? [GA_ORIGIN[0] + (frame.x + frame.w / 2) / UNIT_MM, GA_ORIGIN[1] + (frame.y + frame.h / 2) / UNIT_MM] : undefined;
  return { frame, det: d.it, page: d.page, src, k, dx: fx - qx, dy: fy - qy, ...(turn ? { turn } : {}) };
}

/** Trunking's standard widths, mm (v0.8 E190): picked from these, never typed or dragged. */
export const TRUNKING_WIDTHS = [15, 25, 40, 60, 80, 100, 120, 150];
/** A run of trunking's width across it and its length along it, whichever way it lies (v0.8 E190). */
export function trunkingSize(it: Pick<GaItem, "w" | "h" | "upright">): { width: number; length: number } {
  return it.upright ? { width: it.w, length: it.h } : { width: it.h, length: it.w };
}
/** What Ctrl+D copies on a layout (v0.8 E191): what isn't a part of the schematic, nor a detail or its frame. */
export const duplicable = (it: Pick<GaItem, "kind">) => it.kind === "rail" || it.kind === "trunking" || it.kind === "label" || it.kind === "dim" || it.kind === "earthbar";

/** The Detail tool's click on a layout item (v0.8 E185): a detail round it as drawn (a door device with its legend, a
 *  selector with its plate), 5 mm clear each side; none round a dimension, a detail or a frame. */
export const DETAIL_MARGIN_MM = 5;
export function detailAround(project: Project, page: Page, it: GaItem): { x: number; y: number; w: number; h: number } | null {
  if (it.kind === "dim" || it.kind === "detail" || it.kind === "frame") return null;
  const m = DETAIL_MARGIN_MM;
  const lg = it.kind === "device" && page.ga ? doorLegendBox(project, it, page.ga.scale, page) : null;
  const x0 = Math.min(it.x, lg?.x ?? Infinity);
  const y0 = Math.min(it.y, lg?.y ?? Infinity);
  const x1 = Math.max(it.x + it.w, lg ? lg.x + lg.w : -Infinity);
  const y1 = Math.max(it.y + it.h, lg ? lg.y + lg.h : -Infinity);
  // To the half mm, as items move.
  const r = (v: number) => Math.round(v * 2) / 2;
  return { x: r(x0 - m), y: r(y0 - m), w: r(x1 - x0 + 2 * m), h: r(y1 - y0 + 2 * m) };
}

/** A point on a detail sheet (its mm) to the source sheet's mm, through a frame; a turned one turned back (v0.8 E187). */
export const toSourceMm = (v: FrameView, mm: Vec): Vec => {
  const fx = mm[0] - v.frame.x;
  const fy = mm[1] - v.frame.y;
  if (v.frame.turned) return [v.det.x + fy / v.k, v.det.y + v.det.h - fx / v.k];
  return [v.det.x + fx / v.k, v.det.y + fy / v.k];
};
/** A rectangle on the source sheet (mm) to the detail sheet's mm; through a turned frame, turned. */
export const toFrameMm = (v: FrameView, r: { x: number; y: number; w: number; h: number }) =>
  v.frame.turned
    ? { x: v.frame.x + (v.det.y + v.det.h - (r.y + r.h)) * v.k, y: v.frame.y + (r.x - v.det.x) * v.k, w: r.h * v.k, h: r.w * v.k }
    : { x: v.frame.x + (r.x - v.det.x) * v.k, y: v.frame.y + (r.y - v.det.y) * v.k, w: r.w * v.k, h: r.h * v.k };

// ---------------------------------------------------------------------------
// Label plates' tags (v0.8 E1) and door devices' legends (v0.8 E5)

/** A label plate's tag: LP1, LP2… (v0.8 E1). */
export const plateTag = (it: Pick<GaItem, "plateNo">): string => (it.plateNo ? `LP${it.plateNo}` : "LP?");

/**
 * Whether a plate's words are drawn on a view (v0.8 E1): at their engraved
 * height on the view, never under the smallest that prints (1.8 mm), they
 * must fit inside the plate; where they don't, its tag is printed in their
 * place. Sizes in the view's own units; `width(text, size)` measures a line.
 */
export function plateShowsText(lines: string[], size: number, w: number, h: number, width: (s: string, size: number) => number): boolean {
  const n = Math.max(1, lines.length);
  return Math.max(0, ...lines.map((l) => width(l, size))) <= w * 0.92 && n * size * 1.25 <= h * 0.92;
}

/** A door device's legend's engraved text, mm (v0.8 E184): drawn never under 1.8 mm on paper. */
export const LEGEND_TEXT_MM = 5;
/** Between a door device and its legend, and round the legend's text, mm. */
const LEGEND_GAP = 1;
const LEGEND_PAD = 1.5;
/** Round a legend's text, mm: a quarter of its height, 1.5 mm at least. */
export const legendPad = (textMm: number): number => Math.max(LEGEND_PAD, textMm * 0.25);

/** The schematic part a door device is drawn from (v0.8 E189): a lamp, push button or selector, or an isolator's handle. */
export function doorDevicePart(project: Project, it: Pick<GaItem, "kind" | "refs" | "part">): { el: Element; kind: "lamp" | "pushbutton" | "selector" | "handle" } | null {
  if (it.kind !== "device" || it.refs?.length !== 1) return null;
  let el: Element | undefined;
  for (const pg of project.pages) {
    el = pg.elements.find((e) => e.id === it.refs![0]);
    if (el) break;
  }
  if (!el) return null;
  if (it.part === "handle") return { el, kind: "handle" };
  return el.symbol === "lamp" || el.symbol === "pushbutton" || el.symbol === "selector" ? { el, kind: el.symbol } : null;
}

/**
 * A door isolator's handle's size (v0.9 E93): its device's own, apart from its body's behind the door; with none set, the
 * generic handle's.
 */
export function handleSize(project: Project, el: Element): { w: number; h: number; from: "device" | "default" } {
  const dev = deviceById(project, el.device);
  const s = gaSizes(project).handle!;
  return { w: dev?.handleW ?? s.w, h: dev?.handleH ?? s.h, from: dev?.handleW || dev?.handleH ? "device" : "default" };
}

/** A panel meter's front to start (v0.9 E157): a square face in a square hole. */
export const METER_FRONT = { w: 96, h: 96, cutout: "92 x 92" } as const;
/** An energy meter on a door front (v0.9 E157): drawn by its front, its display and its buttons. */
export const isDoorMeter = (project: Project, page: Page, it: GaItem): boolean =>
  it.kind === "device" && !!it.module && page.ga?.view === "door-front" && project.plant.find((x) => x.id === it.module)?.mark === "meter";

/**
 * The size a placed part takes from its device (v0.9 E92), the way it's turned: null where it has none (its own size, as
 * typed), and for what's sized another way, a door device (`doorDeviceSize`) or a terminal strip (its blocks).
 */
export function partDeviceSize(project: Project, it: GaItem): { w: number; h: number; d: number } | null {
  if (it.kind === "assembly") {
    const dev = gaItemDevice(project, it);
    return dev ? { w: dev.w, h: dev.h, d: dev.d } : panSize(PAN_START);
  }
  if (it.kind !== "device" || it.part || doorDevicePart(project, it) || itemStrip(project, it)) return null;
  const dev = gaItemDevice(project, it);
  if (!dev) return null;
  // Turned on its side (R), or onto an upright rail: its width and height changed over.
  const turned = it.w === dev.w && it.h === dev.h ? false : (it.w === dev.h && it.h === dev.w) || !!it.upright;
  return turned ? { w: dev.h, h: dev.w, d: dev.d } : { w: dev.w, h: dev.h, d: dev.d };
}

/** Whether a push button lights up (v0.9 E156): its device says so, or with none yet it has a lamp drawn. */
export const isLitButton = (project: Project, el: Element): boolean => {
  if (el.symbol !== "pushbutton") return false;
  const dev = deviceById(project, el.device);
  return dev ? dev.illuminated === true : !!lampIn(project, el);
};
/** A push button's colour on the door: its device's, else black; an illuminated one's its lamp's (v0.9 E156). */
export function buttonColourOf(project: Project, el: Element): string {
  const own = deviceById(project, el.device)?.colour;
  if (!isLitButton(project, el)) return own ?? "Bk";
  return own ?? (String(lampIn(project, el)?.el.params.colour ?? "") || "Wh");
}

/**
 * An illuminated push button's lamp has its button's device (v0.9 E156), kept up after every edit, so its colour, its
 * voltage and its draw are read as any lamp's are; one let go from its button isn't left with a push button's. Till its
 * button has an illuminated device, the lamp keeps its own device and its own tag (v0.9 E200), as nothing takes their
 * place and it might be taken out again.
 */
export function syncButtonLamps(project: Project): boolean {
  let changed = false;
  for (const pg of project.pages)
    for (const el of pg.elements) {
      if (el.symbol !== "lamp" || (!el.device && !el.links.length)) continue;
      const b = buttonOf(project, el)?.el;
      const lit = !!b && deviceById(project, b.device)?.illuminated === true;
      if (lit && (el.tag || el.params.locked !== undefined)) {
        el.tag = "";
        delete el.params.locked;
        changed = true;
      }
      const want = lit ? b.device : deviceById(project, el.device)?.kind === "pushbutton" ? undefined : el.device;
      if (want === el.device) continue;
      if (want) el.device = want;
      else delete el.device;
      changed = true;
    }
  return changed;
}

/** A door device's size (v0.8 E189): its device's, or the default for its kind; a handle's, `handleSize`. */
export function doorDeviceSize(project: Project, it: Pick<GaItem, "kind" | "refs" | "part">): { w: number; h: number; from: "device" | "default" } | null {
  const dp = doorDevicePart(project, it);
  if (!dp) return null;
  if (dp.kind === "handle") return handleSize(project, dp.el);
  const dev = deviceById(project, dp.el.device);
  // A cam switch's front plate (v0.9 E93, E151), where its device gives it a size of its own.
  // A cam switch's front plate (v0.9 E378): the 48 mm size's where its own isn't typed; its W × H are its body's.
  if (dev?.style === "cam") return { w: dev.handleW || 48, h: dev.handleH || 48, from: "device" };
  if (dev) return { w: dev.w, h: dev.h, from: "device" };
  const s = gaSizes(project).door!;
  return { w: s.w, h: s.h, from: "default" };
}

/**
 * Every door device at its size (v0.8 E189), about its centre, with no text of its own (E184), and a selector's or
 * handle's legend side dropped (its plate goes round it, E192). Run after every edit, as strips are kept up with.
 */
export function syncDoorDevices(project: Project): boolean {
  let changed = syncButtonLamps(project);
  for (const pg of project.pages) {
    for (const it of pg.gaItems ?? []) {
      const dp = doorDevicePart(project, it);
      // Any other part with a device is its device's size too (v0.9 E92), about its middle.
      const ds = dp ? null : partDeviceSize(project, it);
      if (ds && (it.w !== ds.w || it.h !== ds.h)) {
        it.x = Math.round((it.x + it.w / 2 - ds.w / 2) * 100) / 100;
        // A pan assembly keeps its top edge (v0.9 E153): its ways are measured from it, so what's on them stays on them.
        if (it.kind !== "assembly") it.y = Math.round((it.y + it.h / 2 - ds.h / 2) * 100) / 100;
        it.w = ds.w;
        it.h = ds.h;
        changed = true;
      }
      if (!dp) continue;
      const s = doorDeviceSize(project, it)!;
      if (it.w !== s.w || it.h !== s.h) {
        const cx = it.x + it.w / 2;
        const cy = it.y + it.h / 2;
        it.w = s.w;
        it.h = s.h;
        it.x = Math.round((cx - s.w / 2) * 100) / 100;
        it.y = Math.round((cy - s.h / 2) * 100) / 100;
        changed = true;
      }
      if (it.text !== undefined) {
        delete it.text;
        changed = true;
      }
      if ((dp.kind === "selector" || dp.kind === "handle") && it.legend) {
        delete it.legend;
        changed = true;
      }
    }
    // What stands on a generic part is on its top edge (v0.9 E226), after whatever either's size is now.
    if (seatStanding(pg)) changed = true;
  }
  // What's on a pan assembly stays on its seat (v0.9 E153), to the hundredth, as its assembly or its device is changed:
  // where Draft puts it (v0.9 E277), at the size it is now.
  for (const { it, seat } of panSeats(project)) {
    const [x, y] = [Math.round(seat.at.x * 100) / 100, Math.round(seat.at.y * 100) / 100];
    const up = !seat.slot;
    if (it.x === x && it.y === y && it.w === seat.at.w && it.h === seat.at.h && !!it.upright === up) continue;
    Object.assign(it, { x, y, w: seat.at.w, h: seat.at.h });
    if (up) it.upright = true;
    else delete it.upright;
    changed = true;
  }
  return changed;
}

/**
 * What a door device's legend says (v0.8 E184, E375): its part's *Legend* where one is typed, else its label from the
 * schematic, one line, else its tag.
 */
/**
 * A layout item's own words as they're drawn and listed (v0.9 E36): a device's *Tag (printed on it)* or *Name*, a
 * detail's title, with their short codes filled in (*{project:panelName}* its panel's name), as a plate's words are.
 */
export const gaWords = (project: Project, text: string | undefined, page?: Page): string =>
  text ? resolveFields(text, project, page ? { page } : undefined) : "";

export function doorLegendText(project: Project, el: Element): string {
  const own = typeof el.params.legend === "string" ? el.params.legend.trim() : "";
  const l = own || el.label?.trim();
  return l ? resolveFields(l, project).replace(/\s*\n\s*/g, " ") : displayTag(el, project);
}

/**
 * A legend's text size, mm on the door, and whether its words are written (v0.9 E37, the one rule for text at a scale):
 * what's on the panel is drawn to scale everywhere, its engraving, the same on the canvas and in any view or export at
 * any scale, never fitted again or wrapped differently. At a small scale it's small; a *Detail* at a larger scale shows
 * it legibly. (v0.8 E184 raised it to 1.8 mm on paper, so a view at another scale wrapped it differently.) `scale` is
 * kept for its callers: it no longer changes anything.
 */
export function legendText(_scale: number, base = LEGEND_TEXT_MM): { mm: number; words: boolean } {
  return { mm: base, words: true };
}
export const legendTextMm = (scale: number, base = LEGEND_TEXT_MM): number => legendText(scale, base).mm;
/** A legend's engraved text height (v0.9 E27): its legend plate's, as a label plate's is typed, else 5 mm. */
export const legendMm = (it: Pick<GaItem, "legendPlate">): number => (it.legendPlate?.textMm && it.legendPlate.textMm > 0 ? it.legendPlate.textMm : LEGEND_TEXT_MM);
/**
 * Each of a legend's lines' heights at `mm` for its first (v0.9 E27, as a label plate's): its second line at its own
 * typed height, scaled with the first, the rest at the first's.
 */
export function legendSizes(it: Pick<GaItem, "legendPlate">, lines: number, mm: number): number[] {
  const t2 = it.legendPlate?.text2Mm;
  return Array.from({ length: Math.max(1, lines) }, (_v, i) => (i === 1 && t2 && t2 > 0 ? (t2 * mm) / legendMm(it) : mm));
}
/** The room a legend's symbol takes at its left (v0.9 E27): its square, two thirds of the legend's height, a sixth each side. */
export const legendSymbolRoom = (it: Pick<GaItem, "legendPlate">, h: number): number => (it.legendPlate?.symbol ? h * (2 / 3 + 1 / 3) : 0);

/** A legend's lines (v0.8 E184): words onto more lines past its widest, which is the device's width or 36 mm. */
export function legendLines(text: string, deviceW: number, textMm: number): string[] {
  const max = Math.max(36, deviceW) - legendPad(textMm) * 2;
  const words = text.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  for (const w of words) {
    const last = out[out.length - 1];
    if (last !== undefined && textWidth(`${last} ${w}`, textMm) <= max) out[out.length - 1] = `${last} ${w}`;
    else out.push(w);
  }
  return out.length ? out : [""];
}

/**
 * A door device and its legend (v0.8 E5, E184, E189), in the item's units (mm on the door): the device is the item's
 * box, its hole's centre the box's; the legend outside it, above (the start, E180), below, left or right, sized to
 * its text. A handle and a selector have none here (a selector's plate is `selectorPlate`).
 */
export function doorDeviceLayout(it: Pick<GaItem, "x" | "y" | "w" | "h" | "legend"> & Partial<Pick<GaItem, "legendPlate">>, lines: string[] = [], textMm = LEGEND_TEXT_MM): { hole: { x: number; y: number; w: number; h: number }; legend: { x: number; y: number; w: number; h: number } } {
  const { x, y, w, h } = it;
  const hole = { x, y, w, h };
  const pad = legendPad(textMm);
  // Each line at its own height (v0.9 E27: a legend plate's second line), and its symbol's room at its left.
  const sizes = legendSizes(it, lines.length, textMm);
  const lh = sizes.reduce((a, s) => a + s * 1.3, 0) - (sizes.at(-1) ?? textMm) * 0.3 + pad * 2;
  const lw = Math.max(w, ...lines.map((l, i) => textWidth(l, sizes[i] ?? textMm) + pad * 2 + legendSymbolRoom(it, lh)));
  const side = it.legend ?? "above";
  if (side === "left") return { hole, legend: { x: x - LEGEND_GAP - lw, y: y + h / 2 - lh / 2, w: lw, h: lh } };
  if (side === "right") return { hole, legend: { x: x + w + LEGEND_GAP, y: y + h / 2 - lh / 2, w: lw, h: lh } };
  if (side === "below") return { hole, legend: { x: x + w / 2 - lw / 2, y: y + h + LEGEND_GAP, w: lw, h: lh } };
  return { hole, legend: { x: x + w / 2 - lw / 2, y: y - LEGEND_GAP - lh, w: lw, h: lh } };
}

/** The gap between a push button's two lines (PB over its colour), as a share of the code's size (v0.8 E224, E231). */
export const DOOR_CODE_GAP = 0.4;

/**
 * What's written inside a door device (v0.8 E231, E224): a lamp's code, PB over a push button's colour, ES. As large
 * as fits a circle of `radius` (its lens or its cap), its lines' capitals centred in it; null where it won't fit at
 * `smallest`, so the device is drawn empty and a detail reads it (E184). `baselines` are each line's offset from the
 * centre, down, to its baseline: placed by the capitals' height, not the font's middle line, so the code sits in the
 * middle of the circle (E224).
 */
export function doorCode(lines: string[], radius: number, smallest: number, largest = Infinity): { size: number; baselines: number[] } | null {
  const n = lines.length;
  if (!n || radius <= 0) return null;
  // At size 1: the widest line, and the block's height from the top of the first capitals to the last baseline.
  const w1 = Math.max(...lines.map((l) => textWidth(l, 1)));
  const h1 = n * CAP_HEIGHT + (n - 1) * DOOR_CODE_GAP;
  // Its corners kept a little in from the circle; at the smallest size they may reach it, as before (E141).
  const k = Math.hypot(w1 / 2, h1 / 2);
  const size = Math.min(largest, Math.max((radius * 0.86) / k, Math.min(smallest, radius / k)));
  if (size < smallest) return null;
  const top = (-h1 * size) / 2;
  return { size, baselines: lines.map((_, i) => top + size * (CAP_HEIGHT + i * (CAP_HEIGHT + DOOR_CODE_GAP))) };
}

/** The centre of a door device's hole: the middle of the device itself, wherever its legend is (v0.8 E5, E189). */
export function doorHoleCentre(it: Pick<GaItem, "x" | "y" | "w" | "h" | "legend">): [number, number] {
  return [it.x + it.w / 2, it.y + it.h / 2];
}

/**
 * Whole millimetres where a builder measures (v0.9 E2): a device through a door by its cut-out's centre; a rail, a run
 * of trunking, a label plate, an earth bar and anything screwed down by its corner, a rail's and trunking's length
 * whole too. A device keeps its real size, and a part clipped to a rail isn't touched: it isn't marked out. A
 * dimension, a detail and a frame are paper, not panel, and aren't either.
 */
export function wholeMm(project: Project, page: Page, it: GaItem): void {
  if (it.dim || it.kind === "dim" || it.kind === "detail" || it.kind === "frame") return;
  if (it.kind === "device" && (railUnder(page, it) || uprightRailUnder(page, it) || seatOf(project, page, it))) return;
  if (it.kind === "device" && doorDevicePart(project, it)) {
    const [cx, cy] = doorHoleCentre(it);
    it.x = Math.round(cx) - it.w / 2;
    it.y = Math.round(cy) - it.h / 2;
    return;
  }
  // On a mounting frame (v0.9 E267) it's measured by its middle, at a hole: that's what's whole.
  if (onFrame(project, page, it)) {
    it.x = Math.round(it.x + it.w / 2) - it.w / 2;
    it.y = Math.round(it.y + it.h / 2) - it.h / 2;
    return;
  }
  it.x = Math.round(it.x);
  it.y = Math.round(it.y);
  if (it.kind === "rail" || it.kind === "trunking") {
    if (it.upright) it.h = Math.max(1, Math.round(it.h));
    else it.w = Math.max(1, Math.round(it.w));
  }
}

/** Put a door device's legend on another side (v0.8 E5): only the legend moves; the device stays (E189). Above is the start (E180). */
export function setDoorLegend(it: GaItem, side: "below" | "above" | "left" | "right"): void {
  if (side === "above") delete it.legend;
  else it.legend = side;
}

/** A selector's positions round the top of it, left to right (v0.8 E192): 0 and I; I, 0 and II; 1 to 4. */
export function selectorWords(el: Element): string[] {
  const p = (k: string) => String(el.params[k] ?? "").trim();
  const n = el.params.positions === "3" ? 3 : el.params.positions === "4" ? 4 : 2;
  return n === 2 ? [p("pos0"), p("pos1")] : n === 3 ? [p("pos1"), p("pos0"), p("pos2")] : [p("pos1"), p("pos2"), p("pos3"), p("pos4")];
}

/** Each position's direction, degrees from straight up, spread over the top (v0.8 E192): the defaults (v0.9 E26). */
export const SELECTOR_ANGLES: Record<number, number[]> = { 2: [-45, 45], 3: [-45, 0, 45], 4: [-67.5, -22.5, 22.5, 67.5] };
/** A rotary isolator handle's 0 and I (v0.8 E173, E7): 0 straight up, I at 3 o'clock; the defaults (v0.9 E26). */
export const HANDLE_ANGLES = [0, 90];
/** A lever's (v0.9 E189): 0 at the top of its plate, I at its left. Its arm points away from each. */
export const LEVER_ANGLES = [0, -90];
/** A handle's usual 0 and I, by its device's *Handle*. */
export const usualHandleAngles = (dev: { handle?: string } | undefined): number[] => (dev?.handle === "lever" ? LEVER_ANGLES : HANDLE_ANGLES);
/** A position's angle is set in steps of 7.5° (v0.9 E26, ruled 15 Dec 2026), from −180° to +180°, straight up 0. */
export const ANGLE_STEP = 7.5;
/** Whether a list of angles is one a device can hold (v0.9 E26): each on a step, −180 to 180. */
export const isAngle = (a: unknown): a is number => typeof a === "number" && Number.isFinite(a) && a >= -180 && a <= 180 && Math.abs(a / ANGLE_STEP - Math.round(a / ANGLE_STEP)) < 1e-9;
/** An angle as a clock face says it (v0.9 E26): −45° *about 10:30*, 90° *3*, 180° *6*. */
export function clockText(a: number): string {
  const h = (((a / 30) % 12) + 12) % 12;
  const hr = Math.floor(h + 1e-9);
  const min = Math.round((h - hr) * 60);
  const hh = hr === 0 ? 12 : hr;
  return min ? `about ${hh}:${String(min).padStart(2, "0")}` : String(hh);
}

/** A selector's positions on its part (v0.8 E192): 2, 3 or 4. */
const selectorCount = (el: Element) => (el.params.positions === "3" ? 3 : el.params.positions === "4" ? 4 : 2);

/**
 * A selector's positions' angles, left to right as `selectorWords` lists them (v0.9 E26): its device's where it holds
 * one for each of the part's positions, else the defaults by how many it has.
 */
export function selectorAngles(project: Project | undefined, el: Element): number[] {
  const n = selectorCount(el);
  const dev = project ? elementDevice(project, el) : undefined;
  return dev?.angles?.length === n ? dev.angles : (SELECTOR_ANGLES[n] ?? SELECTOR_ANGLES[2]!);
}

/** Where a door handle's 0 and I marks are (v0.9 E26): its isolator's device's where it holds two, else 0 at 12 and I at 3; a lever's I at 9 (v0.9 E189). */
export function handleAngles(project: Project | undefined, el: Element): [number, number] {
  const dev = project ? elementDevice(project, el) : undefined;
  const [off, on] = dev?.angles?.length === 2 ? dev.angles : usualHandleAngles(dev);
  return [off!, on!];
}
/**
 * Where a door handle itself points when it's off and when it's on, degrees from straight up: a rotary's grip at its mark;
 * a lever's arm opposite it (v0.9 E189), so it hangs down when it's off and points right when it's on. The one swing the
 * drawing, Check, Simulate and the 3D view read.
 */
export function handlePoints(project: Project | undefined, el: Element): [number, number] {
  const [off, on] = handleAngles(project, el);
  const turn = project && elementDevice(project, el)?.handle === "lever" ? 180 : 0;
  return [off + turn, on + turn];
}

/**
 * The direction a selector's knob points in Simulate (v0.8 E255): its position's, degrees from straight up, by its
 * device's angles (v0.9 E26) or E192's. `pos` is Simulate's: 0 off (or the first of two), 1 to 4 the numbered positions.
 */
export function selectorAngle(el: Element, pos: number, project?: Project): number {
  const n = selectorCount(el);
  const i = n === 2 ? (pos ? 1 : 0) : n === 3 ? (pos === 1 ? 0 : pos === 2 ? 2 : 1) : Math.max(0, Math.min(3, pos - 1));
  return selectorAngles(project, el)[i]!;
}

/**
 * Whether a selector is on where it stands (v0.9 E114): every position but OFF. OFF is the one whose word says so
 * (*OFF* or *0*); with none, its 0, which a switch of four positions doesn't have.
 */
export function selectorOn(el: Element, pos: number): boolean {
  const off = (k: number) => /^(off|0)$/i.test(String(el.params[`pos${k}`] ?? "").trim());
  const named = [0, 1, 2, 3, 4].filter((k) => (selectorCount(el) === 4 ? k > 0 : k < selectorCount(el)) && off(k));
  return named.length ? !named.includes(pos) : pos !== 0;
}

/** The label plate a door device sits on, if any: the one its middle is on. */
export function plateUnder(page: Page, it: Pick<GaItem, "x" | "y" | "w" | "h">, legend?: { x: number; y: number; w: number; h: number } | null): GaItem | undefined {
  // Wholly on it (v0.8 E243): the device's outline, and its legend's where it has one, both inside the plate. A plate
  // that covers only part of them isn't where its legend is printed, so the legend keeps its own box.
  const inside = (r: { x: number; y: number; w: number; h: number }, p: GaItem) => r.x >= p.x - 0.01 && r.y >= p.y - 0.01 && r.x + r.w <= p.x + p.w + 0.01 && r.y + r.h <= p.y + p.h + 0.01;
  return (page.gaItems ?? []).find((p) => p.kind === "label" && inside(it, p) && (!legend || inside(legend, p)));
}

/**
 * The cut-outs through a label plate, top to bottom (v0.9 E287): the top of the highest and the foot of the lowest, mm down
 * from the plate's top, of every part through the door on it; null with none, so *Split* text goes at its top and its foot.
 */
export function plateCutBand(project: Project, page: Page, pl: GaItem): { top: number; bottom: number } | null {
  if (pl.kind !== "label" || page.ga?.view !== "door-front") return null;
  let [top, bottom] = [Infinity, -Infinity];
  for (const it of page.gaItems ?? []) {
    if (it.kind !== "device" || it.part === "handle" || plateUnder(page, it) !== pl) continue;
    const c = doorCutout(project, it);
    if (!c) continue;
    const cy = doorHoleCentre(it)[1] - pl.y;
    const half = "d" in c ? c.d / 2 : c.h / 2;
    [top, bottom] = [Math.min(top, cy - half), Math.max(bottom, cy + half)];
  }
  return top <= bottom ? { top, bottom } : null;
}

/**
 * A selector's legend plate on the door (v0.8 E192), mm: a square the switch goes through, a word at each position
 * round its top, each with a tick along its direction, the words level (v0.8 E310), and the switch's label under it. Sized from the switch
 * and its longest word, no part of the switch's own size (E189). `onPlate`: it sits on a label plate, so no plate of
 * its own is drawn and the words are engraved on that one.
 */
export function selectorPlate(project: Project, page: Page, it: GaItem, engraveMm?: number): { x: number; y: number; w: number; h: number; words: { text: string; angle: number; at: [number, number] }[]; labels: string[]; labelAt: [number, number]; textMm: number; shown: boolean; onPlate: boolean; ticks: { angle: number }[] } | null {
  const dp = doorDevicePart(project, it);
  if (!dp || dp.kind !== "selector") return null;
  // At the sheet's legend size, or at a size to engrave (v0.8 E4: its real plate, for the export).
  const { mm: tm, words: shown } = engraveMm ? { mm: engraveMm, words: true } : legendText(page.ga?.scale ?? 1);
  const names = selectorWords(dp.el);
  // Its device's angles, or the defaults (v0.9 E26).
  const angles = selectorAngles(project, dp.el);
  const cx = it.x + it.w / 2;
  const cy = it.y + it.h / 2;
  // Round its knob, at its cut-out's size where its face is larger (v0.8 E377): a 30 mm knob on a 64 mm face.
  const cut = doorCutout(project, it) ?? { w: it.w, h: it.h };
  const knob = Math.min(it.w, it.h, "d" in cut ? cut.d : Math.min(cut.w, cut.h));
  // Each position's word level (v0.8 E310, in place of along its direction), centred out along its direction just far
  // enough that it clears the switch and its neighbours. A word too long to sit beside the next goes onto two lines
  // before the plate grows. Its tick stays on the collar, along its direction.
  const rr = knob / 2 + LEGEND_GAP;
  const pad = legendPad(tm);
  const place = (blocks: string[][]) => {
    const size = blocks.map((ls) => ({ w: Math.max(...ls.map((l) => textWidth(l, tm))), h: ls.length * tm * 1.3 - tm * 0.3 }));
    const boxAt = (i: number, R: number) => {
      const a = (angles[i]! * Math.PI) / 180;
      const mx = cx + R * Math.sin(a);
      const my = cy - R * Math.cos(a);
      return { x: mx - size[i]!.w / 2, y: my - size[i]!.h / 2, w: size[i]!.w, h: size[i]!.h, mx, my };
    };
    const clearOfSwitch = (b: { x: number; y: number; w: number; h: number }) => Math.hypot(Math.max(b.x - cx, 0, cx - b.x - b.w), Math.max(b.y - cy, 0, cy - b.y - b.h)) >= rr;
    const apart = (p: { x: number; y: number; w: number; h: number }, q: { x: number; y: number; w: number; h: number }) => p.x + p.w + tm * 0.4 <= q.x || q.x + q.w + tm * 0.4 <= p.x || p.y + p.h + tm * 0.2 <= q.y || q.y + q.h + tm * 0.2 <= p.y;
    let R = rr + tm * 0.6;
    for (let n = 0; n < 400; n++, R += 0.25) {
      const bs = blocks.map((_b, i) => boxAt(i, R));
      if (bs.every(clearOfSwitch) && bs.every((b, i) => i === 0 || apart(bs[i - 1]!, b))) break;
    }
    return { R, boxes: blocks.map((_b, i) => boxAt(i, R)) };
  };
  // How far a layout reaches across from the switch's middle: what sets the plate's width.
  const reach = (l: ReturnType<typeof place>) => Math.max(...l.boxes.map((b) => Math.max(cx - b.x, b.x + b.w - cx)));
  let blocks = names.map((n) => [n]);
  let laid = place(blocks);
  if (names.some((n) => n.includes(" "))) {
    // At the space nearest its middle, so the two lines are as even as they can be.
    const halves = (n: string): string[] => {
      const sp = [...n.matchAll(/ /g)].map((m) => m.index!);
      if (!sp.length) return [n];
      const at = sp.reduce((a, b) => (Math.abs(b - n.length / 2) < Math.abs(a - n.length / 2) ? b : a));
      return [n.slice(0, at), n.slice(at + 1)];
    };
    const two = names.map(halves);
    const tried = place(two);
    if (reach(tried) < reach(laid) - 0.01) {
      blocks = two;
      laid = tried;
    }
  }
  const words = blocks.flatMap((ls, i) => {
    const b = laid.boxes[i]!;
    return ls.map((text, j) => ({ text, angle: 0, at: [b.mx, b.my + (j - (ls.length - 1) / 2) * tm * 1.3] as [number, number] }));
  });
  // How far the words reach: each its width along its direction's tangent, its height along it.
  let half = it.w / 2 + pad;
  let top = it.h / 2 + pad;
  for (const w of words) {
    const tw = textWidth(w.text, tm) / 2;
    half = Math.max(half, Math.abs(w.at[0] - cx) + tw + pad);
    top = Math.max(top, cy - w.at[1] + tm / 2 + pad);
  }
  // Its label under it, onto more lines past the words' width (or 36 mm), as a legend's.
  const labels = legendLines(doorLegendText(project, dp.el), Math.max(it.w, 2 * (half - pad)), tm);
  half = Math.max(half, ...labels.map((l) => textWidth(l, tm) / 2 + pad));
  const bottom = knob / 2 + LEGEND_GAP + tm * (labels.length * 1.3 - 0.1) + pad;
  const side = Math.max(half * 2, top + bottom);
  const y = cy - top - (side - top - bottom) / 2;
  const box = { x: cx - side / 2, y, w: side, h: side };
  return { ...box, words, labels, labelAt: [cx, cy + knob / 2 + LEGEND_GAP + tm * 0.6], textMm: tm, shown, onPlate: !!plateUnder(page, it, box), ticks: angles.map((angle) => ({ angle })) };
}

/** A door device's legend box on the door, mm, as drawn on its sheet at `scale` (v0.8 E184); a selector's its plate (E192); none for a handle. */
export function doorLegendBox(project: Project, it: GaItem, scale: number, page?: Page): { x: number; y: number; w: number; h: number } | null {
  const dp = doorDevicePart(project, it);
  // With its own legend plate (v0.8 E377) nothing is added round it: its words are on its face.
  if (dp && dp.kind !== "handle" && deviceById(project, dp.el.device)?.ownPlate === true) return null;
  if (dp?.kind === "selector" && page) {
    const sp = selectorPlate(project, page, it);
    return sp && !sp.onPlate ? { x: sp.x, y: sp.y, w: sp.w, h: sp.h } : null;
  }
  if (!dp || dp.kind === "handle" || dp.kind === "selector") return null;
  // At its legend plate's text height (v0.9 E27).
  const tm = legendTextMm(scale, legendMm(it));
  const legend = doorDeviceLayout(it, legendLines(doorLegendText(project, dp.el), it.w, tm), tm).legend;
  // Through its plate (v0.8 E296), off a label plate: the plate round the device and its legend is what it takes up.
  if (it.through && !(page && plateUnder(page, it, legend))) return throughPlate(it, legend, legendPad(tm));
  return legend;
}

/**
 * A lamp's or push button's plate it goes through (v0.8 E296): round the device and its legend on its side, `clear`
 * past both, as a selector's plate goes round it (E192). The device's hole stays where it is.
 */
export function throughPlate(it: Pick<GaItem, "x" | "y" | "w" | "h">, legend: { x: number; y: number; w: number; h: number }, clear: number): { x: number; y: number; w: number; h: number } {
  const x0 = Math.min(it.x, legend.x) - clear;
  const y0 = Math.min(it.y, legend.y) - clear;
  const x1 = Math.max(it.x + it.w, legend.x + legend.w) + clear;
  const y1 = Math.max(it.y + it.h, legend.y + legend.h) + clear;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

// ---------------------------------------------------------------------------
// An isolator worked through the door (v0.8 E115): its body and its handle in line

/**
 * Where a backplate's positions are on the panel's door (v0.9 E85): front = plate + (dx, dy), by its compartment. Null
 * with no panel (a project held by itself), where nothing says the plate is behind that door.
 */
export function plateOffset(project: Project, plate: Page): { front: Page; dx: number; dy: number } | null {
  const front = panelFront(project);
  if (!front || plate.ga?.view !== "backplate" || (!project.panel && !plate.ga.at)) return null;
  const c = plateCell(plate);
  const r = plateRect(plate.ga, project.panel);
  return { front, dx: c.x + r.x, dy: c.y + r.y };
}

/** The backplate behind a point on the panel's door (v0.9 E85), by the compartment it's in front of. */
export function plateBehind(project: Project, x: number, y: number): Page | null {
  return panelPlates(project).find((p) => {
    const c = plateCell(p);
    return x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h;
  }) ?? null;
}

/** One placed GA item and its sheet. */
export interface PlacedItem {
  page: Page;
  it: GaItem;
}

/** Where an isolator's body and its door handle are placed, if they are. */
export function placedParts(project: Project, elId: string): { body?: PlacedItem; handle?: PlacedItem } {
  const out: { body?: PlacedItem; handle?: PlacedItem } = {};
  for (const page of project.pages)
    for (const it of page.gaItems ?? []) {
      if (!it.refs?.includes(elId) || it.kind !== "device") continue;
      if (it.part === "handle") out.handle ??= { page, it };
      else if (it.refs.length === 1) out.body ??= { page, it };
    }
  return out;
}

const centreOf = (it: Pick<GaItem, "x" | "y" | "w" | "h">): [number, number] => [it.x + it.w / 2, it.y + it.h / 2];

/**
 * A body and its handle kept in line (v0.8 E115): both placed, the handle not freed, the body on a backplate
 * behind the door the handle is on. With the offset between the two sheets.
 */
export function handleTie(project: Project, elId: string): { body: PlacedItem; handle: PlacedItem; dx: number; dy: number } | null {
  const { body, handle } = placedParts(project, elId);
  if (!body || !handle || handle.it.free) return null;
  const off = plateOffset(project, body.page);
  if (!off || off.front !== handle.page) return null;
  return { body, handle, dx: off.dx, dy: off.dy };
}

/** Is a handle in line with its body: its centre straight in front of the body's (within half a millimetre)? */
export function handleInLine(t: { body: PlacedItem; handle: PlacedItem; dx: number; dy: number }): boolean {
  const [bx, by] = centreOf(t.body.it);
  const [hx, hy] = centreOf(t.handle.it);
  return Math.abs(bx + t.dx - hx) <= 0.5 && Math.abs(by + t.dy - hy) <= 0.5;
}

/** Why a part can't go at `r` on its sheet: off its plate, off its door, or onto another device; null when it can. */
export function wontGo(project: Project, page: Page, r: Pick<GaItem, "x" | "y" | "w" | "h">, ignore: string[] = []): string | null {
  const e = 0.01;
  if (page.ga?.view === "backplate") {
    const p = plateRect(page.ga, project.panel);
    if (r.x < -e || r.y < -e || r.x + r.w > p.w + e || r.y + r.h > p.h + e || overCut(p, r)) return "off the plate";
  } else if (isWallView(page.ga?.view)) {
    const s = gaSize(project, page);
    if (r.x < -e || r.y < -e || r.x + r.w > s.w + e || r.y + r.h > s.h + e) return isSideView(page.ga!.view) ? "off the side" : `off ${sheetName(page)}`;
  } else if (page.ga?.view === "door-front") {
    const panes = doorPanes(page);
    const inside = panes.some((p) => r.x >= p.x - e && r.y >= p.y - e && r.x + r.w <= p.x + p.w + e && r.y + r.h <= p.y + p.h + e);
    if (panes.length && !inside) return "off the door";
  }
  const hit = (page.gaItems ?? []).find((o) => o.kind === "device" && !ignore.includes(o.id) && r.x < o.x + o.w - e && o.x < r.x + r.w - e && r.y < o.y + o.h - e && o.y < r.y + r.h - e);
  return hit ? "onto another part" : null;
}

/** Ties already out of line (a file saved before E115, or placed by hand apart) read as freed: nothing moves by itself. */
export function freeHandlesOutOfLine(project: Project): void {
  for (const page of project.pages)
    for (const it of page.gaItems ?? []) {
      if (it.part !== "handle" || it.free || !it.refs?.[0]) continue;
      const t = handleTie(project, it.refs[0]);
      if (t && !handleInLine(t)) it.free = true;
    }
}

/**
 * What a layout sheet works in Simulate (v0.8 E259): the schematic parts its door devices are, and those of the door
 * devices a detail on it shows, lamps included, so *This sheet* lists the door as a panel of its own. None where the
 * sheet isn't a layout sheet.
 */
export function doorSheetParts(project: Project, page: Page): Set<string> | null {
  if (!page.ga) return null;
  const out = new Set<string>();
  const take = (it: GaItem) => {
    const dp = it.kind === "device" ? doorDevicePart(project, it) : null;
    if (dp) out.add(dp.el.id);
  };
  if (page.ga.view === "door-front") for (const it of page.gaItems ?? []) take(it);
  // A backplate, a side, inside the door (v0.9 E11): every part laid out on it, its schematic part, as *This sheet*.
  if (page.ga.view === "backplate" || page.ga.view === "door-back" || isWallView(page.ga.view))
    for (const it of page.gaItems ?? []) if (it.kind === "device" && !it.part) for (const r of it.refs ?? []) out.add(r);
  for (const f of page.gaItems ?? []) {
    if (f.kind !== "frame") continue;
    const v = frameView(project, f);
    if (v?.page.ga?.view !== "door-front") continue;
    for (const it of v.page.gaItems ?? []) if (it.x < v.det.x + v.det.w && it.x + it.w > v.det.x && it.y < v.det.y + v.det.h && it.y + it.h > v.det.y) take(it);
  }
  return out;
}

/** A DIN rail's width across, mm (v0.8 E251): all DIN rail is 35 mm. */
export const DIN_RAIL_MM = 35;

/**
 * Whether a run of trunking or a DIN rail runs up and down (v0.8 E190, E286): its own `upright`, never worked out from
 * its longer side, so a rail shorter than its 35 mm still runs the way it was drawn. Anything else: by its shape.
 */
export function runsUp(it: { kind?: string; upright?: true; w: number; h: number }): boolean {
  return it.kind === "rail" || it.kind === "trunking" ? !!it.upright : it.h > it.w;
}

/**
 * What sits on trunking on a layout sheet (v0.8 E287): each device or earth bar whose outline overlaps a run of trunking's
 * on the same plate, with the run. Trunking over trunking is allowed (runs meet and cross), and a device on its rail is
 * where it lives: neither is here. Boxes are a whisker short of touching, so butting up against trunking is fine.
 */
export function onTrunking(page: Page, items: GaItem[] = page.gaItems ?? []): { item: GaItem; run: GaItem }[] {
  const runs = items.filter((i) => i.kind === "trunking");
  if (!runs.length) return [];
  const out: { item: GaItem; run: GaItem }[] = [];
  for (const it of items) {
    if (it.kind !== "device" && it.kind !== "earthbar" && it.kind !== "assembly") continue;
    for (const run of runs) if (overlaps(it, run)) out.push({ item: it, run });
  }
  return out;
}

/** A device's or earth bar's name on a layout, for a message: its part's tag, else what it is. */
export function gaItemName(project: Project, it: GaItem): string {
  if (it.kind === "earthbar") return "An earth bar";
  if (it.kind === "assembly") return panName(it);
  if (it.module) {
    const m = project.plant.find((x) => x.id === it.module);
    if (m?.tag) return m.tag;
  }
  const ref = it.refs?.[0];
  if (ref) for (const pg of project.pages) {
    const el = pg.elements.find((e) => e.id === ref);
    if (el) return el.tag || getSymbol(el.symbol)?.name || "A device";
  }
  return gaWords(project, it.tag) || gaWords(project, it.text) || "A device";
}

/** A perforated 35 mm DIN rail's slots (v0.8 E286, ruled 10 Dec 2026): 18 × 6.3 mm, round ended, every 25 mm. */
export const RAIL_SLOT = { length: 18, width: 6.3, pitch: 25, lip: 4 } as const;
/** Under these a rail has no slot (v0.8 E313): a whole slot and its 4 mm lip each end long; a slot and 3 mm of metal each side wide. */
export const RAIL_SOLID_UNDER = { length: RAIL_SLOT.length + 2 * RAIL_SLOT.lip, width: RAIL_SLOT.width + 6 } as const;

/**
 * How a DIN rail is drawn (v0.8 E286): along its own way, a thin line `lip` in from each long edge for the hat's lips,
 * and its slots along its centre line, centred on its length, every `pitch`. A slot is always its one size, never
 * shortened or scaled (v0.8 E313): a rail too short for one whole slot with its lip each end, or too narrow for a slot
 * with 3 mm of metal each side, has none, drawn solid. `along` is mm from the rail's start along its way.
 */
export function railSlots(it: { w: number; h: number; upright?: true; kind?: string }): { length: number; slots: { along: number; length: number }[] } {
  const up = runsUp({ ...it, kind: "rail" });
  const L = up ? it.h : it.w;
  const across = up ? it.w : it.h;
  const { length, pitch } = RAIL_SLOT;
  if (L < RAIL_SOLID_UNDER.length || across < RAIL_SOLID_UNDER.width) return { length: L, slots: [] };
  const n = Math.floor((L - length) / pitch) + 1;
  const first = L / 2 - ((n - 1) * pitch) / 2;
  return { length: L, slots: Array.from({ length: n }, (_, i) => ({ along: first + i * pitch, length })) };
}

/**
 * The items to move with a rail (v0.8 E253): the ones given, and every device and strip on any rail among them, as
 * its fill reads them on it. Alt and a drag moves a rail alone.
 */
export function withRailKit(page: Page, ids0: string[], project?: Project): string[] {
  // A pan assembly goes with what's on its ways and in its slot (v0.9 E153).
  const pans = project ? (page.gaItems ?? []).filter((i) => i.kind === "assembly" && ids0.includes(i.id)) : [];
  // What something stands on goes with it (v0.9 E226).
  const under = (page.gaItems ?? []).filter((i) => isGeneric(i) && ids0.includes(i.id) && standingOn(page, i).length);
  const ids = pans.length || under.length ? [...new Set([...ids0, ...pans.flatMap((a) => onPan(project!, page, a).map((i) => i.id)), ...under.flatMap((s) => standingOn(page, s).map((i) => i.id))])] : ids0;
  const rails = new Set((page.gaItems ?? []).filter((i) => i.kind === "rail" && ids.includes(i.id)).map((i) => i.id));
  if (!rails.size) return ids;
  const out = new Set(ids);
  for (const f of railFill(page)) if (rails.has(f.rail.id)) for (const d of f.devices) out.add(d.id);
  return [...out];
}

/**
 * A door device's cut-out, mm (v0.8 E23, E4, E297): its device's where its device gives one (one change to the device
 * changes every copy); else as typed on it; else 22.3 round for a lamp, push button or selector drawn from its part (a
 * 22 mm modular device); else its outline. Round with its diameter, or a rectangle. A handle's is its outline.
 */
export function doorCutout(project: Project, it: GaItem): Cutout | null {
  const fromDevice = deviceCutout(project, it);
  if (fromDevice) return parseCutout(fromDevice)!;
  // A part with a device takes its cut-out from it only (v0.9 E34): one typed on the part is used only where it has none.
  const typed = partDevice(project, it) ? null : parseCutout(it.cutout);
  if (typed) return typed;
  const dp = doorDevicePart(project, it);
  if (dp && dp.kind !== "handle") return { d: 22.3 };
  // None set (v0.9 E5, E6): no hole the size of its face is taken. Check says so; the pack marks *cut-out not set*.
  return null;
}

/**
 * The device a placed part is worked out from (v0.9 E33, E34): a lamp's, push button's or selector's its part's, a door
 * handle's its isolator's (which `gaItemDevice` leaves out, a handle being no thing of its own on the bill), else what
 * the item places. A part's *Devices →* goes to it, and a part with one takes its cut-out from it alone.
 */
export function partDevice(project: Project, it: GaItem): ProjectDevice | undefined {
  const dp = doorDevicePart(project, it);
  return dp ? elementDevice(project, dp.el) : gaItemDevice(project, it);
}

/** A cut-out: round, or a width by a height, mm, oval where its ends are round (v0.9 E279). */
export type Cutout = { d: number } | { w: number; h: number; oval?: true };

/**
 * The cut-out a part through a door or a side takes from its device (v0.8 E297, widened by v0.9 E5, E6): as typed on
 * its device, any device's, a meter's or a fan's as a lamp's; a handle's is its isolator's device's. None where it says none.
 */
export function deviceCutout(project: Project, it: GaItem): string | undefined {
  if (it.kind !== "device") return undefined;
  const dp = doorDevicePart(project, it);
  const c = dp ? elementDevice(project, dp.el)?.cutout : it.part ? undefined : gaItemDevice(project, it)?.cutout;
  return c && parseCutout(c) ? c : undefined;
}

/**
 * A layout a part goes through (v0.9 E5): a door laid out on it, or a side, but for what's on a side's rail (v0.9 E88).
 * Through the top, the bottom or an internal wall (v0.9 E150) only the part with a cut-out goes: the rest stand on it,
 * or are on its rail. A door's switch and an enclosure light stand on a side too (v0.9 E209).
 */
export const throughPage = (project: Project, page: Page, it?: GaItem): boolean =>
  !!page.ga && ((page.ga.view === "door-front" && doorOwner(project, page) === page) || (isSideView(page.ga.view) && !(it && (overRail(page, it) || standsOnSide(project, it)) && !doorCutout(project, it))) || (isWallView(page.ga.view) && !!it && !!doorCutout(project, it)));

/** The socket outlet a thing on the panel is, if it's one (v0.9 E219). */
export function socketIn(project: Project, it: GaItem): Element | undefined {
  if (it.kind !== "device" || it.part || it.refs?.length !== 1) return undefined;
  const id = it.refs[0]!;
  for (const pg of project.pages) {
    const el = pg.elements.find((e) => e.id === id);
    if (el) return isSocket(el) ? el : undefined;
  }
  return undefined;
}

/**
 * What can be fixed to a mounting frame (v0.9 E267): a door switch (a contact worked by position), an enclosure light (a
 * plant whose device is drawn as a light) and a generic part. Nothing else: rail across the frame stays out (E207).
 */
export function framesTo(project: Project, it: GaItem): "door switch" | "light" | "generic" | undefined {
  // One with a cut-out goes through the side, not on it.
  if (doorCutout(project, it)) return undefined;
  if (isGeneric(it)) return "generic";
  if (it.kind !== "device" || it.part) return undefined;
  if (it.module) return gaItemDevice(project, it)?.model3d === "light" ? "light" : undefined;
  const id = it.refs?.[0];
  return id && project.pages.some((pg) => pg.elements.some((e) => e.id === id && e.symbol === "contact" && contactOperator(e) === "position")) ? "door switch" : undefined;
}

/** Its face, in from the enclosure's side or down from its roof, mm (v0.9 E267): where what's fixed to it stands. */
export const FRAME_FACE = 45;
/** Its holes' spacing along a post or a rail, mm (v0.9 E267): both makes looked at. */
export const FRAME_PITCH = 25;

/**
 * Where a mounting frame's members are (v0.9 E265), front to back in the enclosure's mm out of its back: the 3D view
 * draws them (`frameModel()`) and the sides and the top show them (`frameMembers()`). A post of folded channel in each
 * corner, its inside face `FRAME_FACE` in from the side and 45 mm front to back, the back ones' front about 50 mm off the
 * enclosure's back (level with a backplate fully back, at 51); the front ones' front 12 mm short of the enclosure's. A
 * rail front to back along the top and the foot of each side, between the posts, `FRAME_FACE` tall; one across the top at
 * the back and at the front, 25 mm thick. Nothing halfway up.
 */
export interface FrameLayout {
  back: [number, number];
  front: [number, number];
  /** The sides' rails, between the posts. */
  between: [number, number];
  /** The rails across the top. */
  crossBack: [number, number];
  crossFront: [number, number];
}
export const FRAME_POST = { deep: 45, backFront: 50, cross: 25 } as const;
export function frameLayout(d: number): FrameLayout {
  const { deep, backFront, cross } = FRAME_POST;
  const back: [number, number] = [backFront - deep, backFront];
  const fz = Math.max(backFront + 2 * deep, d - 12);
  const front: [number, number] = [fz - deep, fz];
  return { back, front, between: [back[1], front[0]], crossBack: [back[0], back[0] + cross], crossFront: [fz - cross, fz] };
}

/**
 * A mounting frame's post or rail as a side or the top shows it (v0.9 E267), in that surface's mm, as the 3D view draws
 * it (`frameModel()`): `along` is how a place on it is measured, *up* from the bottom on a post, *back* from the front on
 * a side's rail, *in* from the left on a rail across the front or the back; a post's end, seen on the top, is drawn only.
 */
export interface FrameMember {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  along: "up" | "back" | "in" | "none";
}
export function frameMembers(project: Project, page: Page): FrameMember[] {
  const box = project.panel?.frame ? boxOf(project) : null;
  const view = page.ga?.view;
  if (!box?.d || (view !== "side-left" && view !== "side-right" && view !== "top")) return [];
  const { w: W, h: H, d: D } = box;
  // As the 3D frame (v0.9 E265): from 1 mm off the sides and the roof to its face, `FRAME_FACE` in.
  const { back, front, between, crossBack, crossFront } = frameLayout(D);
  const m = (name: string, x: [number, number], y: [number, number], along: FrameMember["along"]): FrameMember => ({ name, x: x[0], y: y[0], w: x[1] - x[0], h: y[1] - y[0], along });
  const tall: [number, number] = [1, H - 1];
  const topRail: [number, number] = [1, FRAME_FACE];
  const footRail: [number, number] = [H - FRAME_FACE, H - 1];
  if (view === "side-left") {
    // Its back at the drawing's left, its front at its right.
    return [m("back left post", back, tall, "up"), m("front left post", front, tall, "up"), m("left side's top rail", between, topRail, "back"), m("left side's bottom rail", between, footRail, "back")];
  }
  if (view === "side-right") {
    const flip = (z: [number, number]): [number, number] => [D - z[1], D - z[0]];
    return [m("front right post", flip(front), tall, "up"), m("back right post", flip(back), tall, "up"), m("right side's top rail", flip(between), topRail, "back"), m("right side's bottom rail", flip(between), footRail, "back")];
  }
  // The top, seen from inside: its back at the drawing's head, its front at its foot.
  const across: [number, number] = [FRAME_FACE, W - FRAME_FACE];
  const left: [number, number] = [1, FRAME_FACE];
  const right: [number, number] = [W - FRAME_FACE, W - 1];
  return [
    m("back top rail", across, crossBack, "in"),
    m("front top rail", across, crossFront, "in"),
    m("left side's top rail", left, between, "back"),
    m("right side's top rail", right, between, "back"),
    ...[left, right].flatMap((x) => [back, front].map((y) => m("a post's end", x, y, "none"))),
  ];
}

/**
 * Where a part is on a mounting frame (v0.9 E267): over a post or a rail (its middle, as E286 has a device under a run),
 * on a side or the top of a framed panel, one of the three a frame takes (`framesTo()`); anywhere else it's on the
 * panel's side, as before. `at` is how far along, mm, as its member measures it.
 */
export function onFrame(project: Project, page: Page, it: GaItem): { member: FrameMember; at: number } | undefined {
  if (!framesTo(project, it)) return undefined;
  const cx = it.x + it.w / 2;
  const cy = it.y + it.h / 2;
  const member = frameMembers(project, page).find((m) => m.along !== "none" && cx >= m.x - 0.01 && cx <= m.x + m.w + 0.01 && cy >= m.y - 0.01 && cy <= m.y + m.h + 0.01);
  if (!member) return undefined;
  const box = boxOf(project)!;
  const front = page.ga!.view === "side-left" ? box.d - cx : page.ga!.view === "side-right" ? cx : box.d - cy;
  const at = member.along === "up" ? box.h - cy : member.along === "back" ? front : cx;
  return { member, at: Math.round(at) };
}

/**
 * Where a part placed over a post or a rail goes (v0.9 E267): on its middle line, and along it at its holes' 25 mm steps.
 * `moved`, how it was just moved: a move along it short of half a step (an arrow key's) goes on to the next hole that way,
 * never back to the one it was at.
 */
export function frameSnapped(project: Project, page: Page, it: GaItem, moved?: [number, number]): { x: number; y: number } | undefined {
  const on = onFrame(project, page, it);
  if (!on) return undefined;
  const { member: m } = on;
  const box = boxOf(project)!;
  let [cx, cy] = [it.x + it.w / 2, it.y + it.h / 2];
  // Along its member, as a number that grows one way: the drawing's x across, its y down.
  const acrossIt = m.along === "in" || (m.along === "back" && page.ga!.view !== "top");
  const step = (v: number, was?: number) => {
    const to = Math.round(v / FRAME_PITCH) * FRAME_PITCH;
    if (was === undefined || Math.abs(v - was) < 0.01) return to;
    const from = Math.round(was / FRAME_PITCH) * FRAME_PITCH;
    return to !== from ? to : from + Math.sign(v - was) * FRAME_PITCH;
  };
  const was = moved ? (acrossIt ? cx - moved[0] : cy - moved[1]) : undefined;
  // Its middle line to the whole mm, as a part on the frame is measured by its middle (v0.9 E265: a member 45 mm across).
  const [mx, my] = [Math.round(m.x + m.w / 2), Math.round(m.y + m.h / 2)];
  if (m.along === "up") [cx, cy] = [mx, box.h - step(box.h - cy, was === undefined ? undefined : box.h - was)];
  else if (m.along === "in") [cx, cy] = [step(cx, was), my];
  else if (page.ga!.view === "top") [cx, cy] = [mx, box.d - step(box.d - cy, was === undefined ? undefined : box.d - was)];
  else if (page.ga!.view === "side-left") [cx, cy] = [box.d - step(box.d - cx, was === undefined ? undefined : box.d - was), my];
  else [cx, cy] = [step(cx, was), my];
  // Kept on its member: a step past either end is brought back to its last hole.
  const keep = (v: number, a: number, len: number) => Math.min(a + len, Math.max(a, v));
  [cx, cy] = [keep(cx, m.x, m.w), keep(cy, m.y, m.h)];
  return { x: Math.round((cx - it.w / 2) * 100) / 100, y: Math.round((cy - it.h / 2) * 100) / 100 };
}

/** Its frame's place said (v0.9 E267), as its Properties and the build pack have it: *front left post, 1050 mm up from the bottom*. */
export function frameSaid(on: { member: FrameMember; at: number }): string {
  const m = on.member;
  return `${m.name}, ${on.at} mm ${m.along === "up" ? "up from the bottom" : m.along === "back" ? "back from the front" : "in from the left"}`;
}

/** A part that's never put through a side (v0.9 E209): a contact worked by position, a plant whose device is drawn as a light, a socket outlet (v0.9 E219), or a generic part (v0.9 E226). */
function standsOnSide(project: Project, it: GaItem): boolean {
  if (isGeneric(it)) return true;
  if (it.kind !== "device" || it.part) return false;
  if (it.module) return gaItemDevice(project, it)?.model3d === "light";
  const id = it.refs?.[0];
  return !!id && project.pages.some((pg) => pg.elements.some((e) => e.id === id && (isSocket(e) || (e.symbol === "contact" && contactOperator(e) === "position"))));
}

/** A cut-out as a box round its centre, mm. */
export function cutoutBox(c: { d: number } | { w: number; h: number }, at: [number, number]): { x: number; y: number; w: number; h: number } {
  const [w, h] = "d" in c ? [c.d, c.d] : [c.w, c.h];
  return { x: at[0] - w / 2, y: at[1] - h / 2, w, h };
}

// ---------------------------------------------------------------------------
// A panel's sides and its depth (v0.9 E4)

/** A part as a box inside its enclosure (v0.9 E4): x across from the left and y down, as seen from the front; z forward from the back. */
export interface DepthBox {
  page: Page;
  it: GaItem;
  /** Its device's depth, mm. */
  d: number;
  x: [number, number];
  y: [number, number];
  z: [number, number];
}

/** What a part's depth is (v0.9 E4): its device's, or trunking's own (v0.9 E18) or a generic part's (v0.9 E226), where it's set. None is passed over, never guessed. */
export function depthOf(project: Project, it: GaItem): number | null {
  if (it.kind === "trunking" || isGeneric(it)) return it.depth && it.depth > 0 ? it.depth : null;
  if (it.kind !== "device") return null;
  // A socket outlet's box (v0.9 E219): it has no device to say it.
  const socket = socketIn(project, it);
  if (socket) return socketSize(socket).d;
  const dev = gaItemDevice(project, it);
  const d = dev?.d;
  // A contactor's added contact block stands proud of it (v0.9 E276, ruled 22 Dec 2026): counted in its depth.
  if (d && d > 0) return d + (contactorBlock(project, it)?.proud ?? 0);
  // A cam switch with no depth typed (v0.9 E378): the 48 mm size's, 33.5 mm with one stage and 9.5 more a stage after it.
  const cam = camSize(project, it);
  return cam ? cam.d : null;
}

/** How far a contactor's added contact block stands proud where its device says nothing (v0.9 E276), mm. */
export const AUX_BLOCK_D = 34;
/**
 * A contactor's added contact block (v0.9 E276, ruled 22 Dec 2026), where it has one: its contacts drawn on the schematic
 * past those built into its device, how far it stands proud and its part. Null where none's past them.
 */
export function contactorBlock(project: Project, it: GaItem): { n: number; proud: number; part: string } | null {
  const dev = gaItemDevice(project, it);
  if (dev?.kind !== "contactor") return null;
  const coil = (it.refs ?? []).map((r) => project.pages.flatMap((pg) => pg.elements).find((e) => e.id === r)).find((e) => e && !isSlave(e));
  if (!coil) return null;
  const drawn = slavesOf(project, coil).map((q) => q.el).filter((e) => e.symbol === "contact");
  let no = drawn.filter((e) => contactKind(e) !== "nc").length;
  let nc = drawn.length - no;
  const b = dev.builtInAux;
  if (b === "no" || b === "nonc") no = Math.max(0, no - 1);
  if (b === "nc" || b === "nonc") nc = Math.max(0, nc - 1);
  const n = Math.min(4, no + nc);
  return n ? { n, proud: dev.auxBlockD ?? AUX_BLOCK_D, part: dev.auxBlockPart ?? "" } : null;
}

/** A cam switch's stages (v0.9 E378): two contacts a stage, so 1 to 4 poles take 1 or 2. */
export const camStages = (poles: number): number => Math.max(1, Math.ceil(poles / 2));
/**
 * A cam switch's body behind the door (v0.9 E378), mm: square, its device's *W* × *H* where they're typed, else the 48 mm
 * size's 43 × 43; its depth its *D*, else 33.5 with one stage and 9.5 more a stage after the first. Null for anything else.
 */
export function camSize(project: Project, it: GaItem): { w: number; h: number; d: number; stages: number } | null {
  const dp = doorDevicePart(project, it);
  const dev = dp?.kind === "selector" ? deviceById(project, dp.el.device) : undefined;
  if (!dp || dev?.style !== "cam") return null;
  const stages = camStages(selectorPoles(dp.el).length);
  return { w: dev.w > 0 ? dev.w : 43, h: dev.h > 0 ? dev.h : 43, d: dev.d && dev.d > 0 ? dev.d : 33.5 + 9.5 * (stages - 1), stages };
}

/** The panel's box (v0.9 E85), or, of a project held by itself with none, a backplate's enclosure; its depth 0 where none's set. */
export function boxOf(project: Project, plate?: Page): PanelBox | null {
  if (project.panel) return project.panel;
  const e = (plate ?? project.pages.find((p) => p.ga?.view === "backplate"))?.ga?.enclosure;
  return e ? { w: e.w, h: e.h, d: e.d ?? 0 } : null;
}

/** Where a point on the panel's door is in its enclosure: the same place (v0.9 E85); with no panel, the door centred on `plate`. */
export function doorMapping(project: Project, plate?: Page): { front: Page | null; toEncl: (fx: number, fy: number) => [number, number] } {
  const front = panelFront(project);
  const own = !project.panel && project.pages.filter((p) => p.ga?.view === "backplate").length > 1 ? null : front;
  const box = boxOf(project, plate);
  const fe = own?.ga?.enclosure;
  const [ox, oy] = fe && box && !project.panel ? [(fe.w - box.w) / 2, (fe.h - box.h) / 2] : [0, 0];
  return { front: own, toEncl: (fx, fy) => [fx - ox, fy - oy] };
}

/** How far the panel's backplates' faces stand off its back, mm (v0.9 E203); a plate in no panel, none. */
export const plateOff = (project: Project): number => (project.panel ? (project.panel.standoff ?? BACKPLATE_OFF) : 0);

/**
 * Every part with a depth in the panel (v0.9 E4), by the surface it's on: the backplates' (from their face, as far off the
 * enclosure's back as the panel says, v0.9 E203), its walls' (its sides', its top's and bottom's, its internal walls'), and its door's, front and inside (hung from the
 * door's inside face). Null with no depth.
 */
export function enclosureBoxes(project: Project, plate?: Page): { backplate: DepthBox[]; sides: DepthBox[]; door: DepthBox[] } | null {
  const box = boxOf(project, plate);
  if (!box?.d) return null;
  const D = box.d;
  const off = plateOff(project);
  const out = { backplate: [] as DepthBox[], sides: [] as DepthBox[], door: [] as DepthBox[] };
  for (const pl of project.panel || !plate ? panelPlates(project) : [plate]) {
    const c = plateCell(pl);
    const r = plateRect(pl.ga!, project.panel);
    const [ox, oy] = [c.x + r.x, c.y + r.y];
    for (const it of pl.gaItems ?? []) {
      const d = depthOf(project, it);
      if (d) out.backplate.push({ page: pl, it, d, x: [ox + it.x, ox + it.x + it.w], y: [oy + it.y, oy + it.y + it.h], z: [off, off + d] });
    }
  }
  for (const side of project.pages.filter((p) => isWallView(p.ga?.view)))
    for (const it of side.gaItems ?? []) {
      const d = depthOf(project, it);
      // On a mounting frame it stands on the frame's face (v0.9 E267), and what meets what is measured from there.
      if (d) out.sides.push({ page: side, it, d, ...wallBox(box, side, panelWall(project, side.ga!.wall?.id), it, d, onFrame(project, side, it) ? FRAME_FACE : 0) });
    }
  const { front, toEncl } = doorMapping(project, plate);
  if (front) {
    const fw = front.ga!.enclosure.w;
    for (const face of [front, ...project.pages.filter((p) => p.ga?.view === "door-back" && p.ga.of === front.id)]) {
      const back = face.ga!.view === "door-back";
      for (const it of face.gaItems ?? []) {
        const d = depthOf(project, it);
        if (!d) continue;
        // Inside the door, from inside: its x mirrored to the front's.
        const [x, y] = toEncl(back ? fw - it.x - it.w : it.x, it.y);
        out.door.push({ page: face, it, d, x: [x, x + it.w], y: [y, y + it.h], z: [D - d, D] });
      }
    }
  }
  return out;
}

/**
 * Parts that meet inside the enclosure by their depths (v0.9 E4): a side's part against the backplate's and the
 * door's, a door's part against the backplate's. Only where the enclosure's depth and both parts' are set.
 */
export function depthClashes(project: Project): { a: DepthBox; b: DepthBox }[] {
  const out: { a: DepthBox; b: DepthBox }[] = [];
  const e = 0.01;
  const meet = (p: [number, number], q: [number, number]) => p[0] < q[1] - e && q[0] < p[1] - e;
  const clash = (a: DepthBox, b: DepthBox) => meet(a.x, b.x) && meet(a.y, b.y) && meet(a.z, b.z);
  for (const plate of project.panel ? [undefined] : project.pages.filter((p) => p.ga?.view === "backplate")) {
    const boxes = enclosureBoxes(project, plate);
    if (!boxes) continue;
    for (const s of boxes.sides) for (const o of [...boxes.backplate, ...boxes.door]) if (clash(s, o)) out.push({ a: s, b: o });
    for (const dr of boxes.door) for (const o of boxes.backplate) if (clash(dr, o)) out.push({ a: dr, b: o });
  }
  return out;
}

/** An internal wall's sheet, mm: as the 3D view draws it (`SHEET`, `panel3d.ts`). */
const WALL_SHEET = 2;

/**
 * Parts that cross an internal wall's sheet (v0.9 E351): a part on the backplates, a side, the top or bottom, another
 * internal wall or the door whose depth goes through the wall, which runs from the enclosure's back to its front. A
 * part on the wall's own faces stands against it and never crosses it. Only where the enclosure's depth and the part's
 * are set.
 */
export function wallCrossings(project: Project): { it: DepthBox; wall: PanelWall }[] {
  const walls = project.panel?.walls ?? [];
  if (!walls.length) return [];
  const boxes = enclosureBoxes(project);
  const box = boxOf(project);
  if (!boxes || !box?.d) return [];
  const e = 0.01;
  const meet = (p: [number, number], q: [number, number]) => p[0] < q[1] - e && q[0] < p[1] - e;
  const out: { it: DepthBox; wall: PanelWall }[] = [];
  for (const w of walls) {
    const slab = {
      x: (w.upright ? [w.at - WALL_SHEET / 2, w.at + WALL_SHEET / 2] : [w.from, w.to]) as [number, number],
      y: (w.upright ? [w.from, w.to] : [w.at - WALL_SHEET / 2, w.at + WALL_SHEET / 2]) as [number, number],
      z: [0, box.d] as [number, number],
    };
    for (const b of [...boxes.backplate, ...boxes.sides, ...boxes.door]) {
      if (b.page.ga?.view === "wall" && b.page.ga.wall?.id === w.id) continue;
      if (meet(b.x, slab.x) && meet(b.y, slab.y) && meet(b.z, slab.z)) out.push({ it: b, wall: w });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// A door isolator's lever handle (v0.9 E7)

/** A handle's lever (v0.9 E7): its isolator's device says *Lever*, with its length; null for a rotary grip. */
export function leverOf(project: Project, it: GaItem): { length: number } | null {
  if (it.kind !== "device" || it.part !== "handle") return null;
  const dp = doorDevicePart(project, it);
  const dev = dp ? elementDevice(project, dp.el) : undefined;
  if (dev?.handle !== "lever") return null;
  // With no length typed, as long as its handle is wide: it's never guessed past what's drawn.
  return { length: dev.leverLength ?? Math.max(it.w, it.h) / 2 };
}

/** A lever's swing, seen from the front: about its shaft at the handle's centre, out to its length, between where it points off and on. */
export interface LeverSwing {
  cx: number;
  cy: number;
  r: number;
  off: number;
  on: number;
}
/** A handle's lever's swing (v0.9 E7, E189), unless its device sets other angles the quarter below and to the right of its shaft; null for a rotary grip. */
export function leverSwing(project: Project, it: GaItem): LeverSwing | null {
  const lv = leverOf(project, it);
  if (!lv) return null;
  const [off, on] = handlePoints(project, doorDevicePart(project, it)!.el);
  return { cx: it.x + it.w / 2, cy: it.y + it.h / 2, r: lv.length, off, on };
}

/** Whether a box meets a lever's swing. */
export const swingMeets = (s: LeverSwing, b: { x: number; y: number; w: number; h: number }): boolean => sweepMeets(s, s.off, s.on, b);

/**
 * Whether a box meets a sweep (v0.9 E95): the sector out to `r` from its shaft between two angles, degrees from straight
 * up, as it's drawn. Cut into wedges narrow enough to be straight-edged, each clipped to the box: any of it left over
 * is in it.
 */
export function sweepMeets(s: { cx: number; cy: number; r: number }, a0: number, a1: number, b: { x: number; y: number; w: number; h: number }): boolean {
  const at = (a: number): [number, number] => [s.cx + Math.sin((a * Math.PI) / 180) * s.r, s.cy - Math.cos((a * Math.PI) / 180) * s.r];
  const [lo, hi] = [Math.min(a0, a1), Math.max(a0, a1)];
  const n = Math.max(1, Math.ceil((hi - lo) / 5));
  for (let i = 0; i < n; i++) {
    let poly: [number, number][] = [[s.cx, s.cy], at(lo + ((hi - lo) * i) / n), at(lo + ((hi - lo) * (i + 1)) / n)];
    for (const [k, edge, keep] of [[0, b.x, 1], [0, b.x + b.w, -1], [1, b.y, 1], [1, b.y + b.h, -1]] as const) {
      const inside = (p: [number, number]) => (p[k] - edge) * keep >= 0;
      const out: [number, number][] = [];
      poly.forEach((p, j) => {
        const q = poly[(j + 1) % poly.length]!;
        if (inside(p)) out.push(p);
        if (inside(p) !== inside(q)) {
          const f = (edge - p[k]) / (q[k] - p[k]);
          out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]);
        }
      });
      poly = out;
    }
    const area = Math.abs(poly.reduce((a, p, j) => a + p[0] * poly[(j + 1) % poly.length]![1] - poly[(j + 1) % poly.length]![0] * p[1], 0)) / 2;
    if (area > 0.05) return true;
  }
  return false;
}

/**
 * What's on a door handle itself (v0.9 E95), a rotary's or a lever's: another part whose box meets its face, so neither
 * could be fitted. A label plate under it isn't: it's mounted through one. What's in a lever's swing is `leverFouls`'.
 */
export function handleFouls(project: Project, page: Page): { it: GaItem; over: GaItem[] }[] {
  const e = 0.01;
  return (page.gaItems ?? [])
    .filter((it) => it.kind === "device" && it.part === "handle")
    .map((it) => ({ it, over: (page.gaItems ?? []).filter((o) => o.id !== it.id && o.kind === "device" && o.x < it.x + it.w - e && it.x < o.x + o.w - e && o.y < it.y + it.h - e && it.y < o.y + o.h - e) }))
    .filter((f) => f.over.length);
}

/**
 * Nearer a door's edge than the panel's figure (v0.9 E96): each part on a door front with the box it needs there, its own
 * or its legend plate's, and each label plate, wholly on one door. What's across an edge is said already.
 */
export function nearDoorEdge(project: Project, page: Page, room: number): { it: GaItem; gap: number; plate: boolean }[] {
  if (page.ga?.view !== "door-front" || page.ga.of || !(room > 0)) return [];
  const panes = doorPanes(page);
  const out: { it: GaItem; gap: number; plate: boolean }[] = [];
  const e = 0.01;
  for (const it of page.gaItems ?? []) {
    if (it.kind !== "device" && it.kind !== "label") continue;
    const pane = panes.find((p) => it.x >= p.x - e && it.y >= p.y - e && it.x + it.w <= p.x + p.w + e && it.y + it.h <= p.y + p.h + e);
    if (!pane) continue;
    const gapOf = (b: { x: number; y: number; w: number; h: number }) => Math.max(0, Math.min(b.x - pane.x, b.y - pane.y, pane.x + pane.w - b.x - b.w, pane.y + pane.h - b.y - b.h));
    const own = gapOf(it);
    const lg = it.kind === "device" ? doorLegendBox(project, it, page.ga.scale, page) : null;
    const gap = lg ? Math.min(own, gapOf(lg)) : own;
    if (gap < room - e) out.push({ it, gap: Math.round(gap * 10) / 10, plate: gap < own - e });
  }
  return out;
}

/**
 * What's on a door's own frame (v0.9 E190), where the panel has one: each part on a door, its front or its inside, whose
 * body is nearer an edge of its door than the frame's inner edge, with how near and which edge. Its body is its cut-out
 * where it has one, else its outline. A label plate is on the door's face, so it isn't read.
 */
export function onDoorFrame(project: Project, page: Page): { it: GaItem; gap: number; edge: "side" | "end" }[] {
  if (!project.panel?.frame || !isDoorView(page.ga?.view)) return [];
  const back = page.ga!.view === "door-back";
  const front = back ? doorOwner(project, page) : page;
  if (!front?.ga || (page !== front && !back)) return [];
  const panes = doorPanes(front);
  // Half a millimetre is nothing a drill keeps to.
  const e = 0.5;
  const out: { it: GaItem; gap: number; edge: "side" | "end" }[] = [];
  for (const it of page.gaItems ?? []) {
    if (it.kind !== "device" && !(back && (it.kind === "rail" || it.kind === "trunking" || it.kind === "earthbar"))) continue;
    const c = it.kind === "device" && !back ? doorCutout(project, it) : null;
    const b = c ? cutoutBox(c, doorHoleCentre(it)) : { x: it.x, y: it.y, w: it.w, h: it.h };
    const x = back ? front.ga.enclosure.w - b.x - b.w : b.x;
    const pane = panes.find((p) => x + b.w / 2 >= p.x && x + b.w / 2 <= p.x + p.w && b.y + b.h / 2 >= p.y && b.y + b.h / 2 <= p.y + p.h);
    if (!pane) continue;
    const side = Math.max(0, Math.min(x - pane.x, pane.x + pane.w - x - b.w));
    const end = Math.max(0, Math.min(b.y - pane.y, pane.y + pane.h - b.y - b.h));
    if (side >= DOOR_FRAME.side - e && end >= DOOR_FRAME.end - e) continue;
    // Said of the edge it's further onto.
    const edge = DOOR_FRAME.side - side >= DOOR_FRAME.end - end ? "side" : "end";
    out.push({ it, gap: Math.round((edge === "side" ? side : end) * 10) / 10, edge });
  }
  return out;
}

/** What a lever's swing crosses on its door (v0.9 E7): another part, or a label plate, by its box. */
export function leverFouls(project: Project, page: Page): { it: GaItem; over: GaItem[] }[] {
  const out: { it: GaItem; over: GaItem[] }[] = [];
  for (const it of page.gaItems ?? []) {
    // Between where it points at its device's own angles (v0.9 E95, E189).
    const s = leverSwing(project, it);
    if (!s) continue;
    const over = (page.gaItems ?? []).filter((o) => o.id !== it.id && (o.kind === "device" || o.kind === "label") && !(o.refs?.[0] && o.refs[0] === it.refs?.[0]) && swingMeets(s, o));
    if (over.length) out.push({ it, over });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Three rules of thumb (v0.9 E9)

/** The panel's figures (v0.9 E9): room from trunking to a rail's parts, mm, and a rail's spare length, %. */
export const LAYOUT_RULES = { trunkingRoom: 25, spareRail: 20, markSpacing: 15, doorEdge: 25, doorThickness: 2, clampW: STRIP_PART_W.clamp, plateW: STRIP_PART_W.plate, carrierW: STRIP_PART_W.carrier } as const;
export function layoutRules(project: Pick<Project, "layoutRules">): { trunkingRoom: number; spareRail: number; markSpacing: number; doorEdge: number; doorThickness: number; clampW: number; plateW: number; carrierW: number } {
  const r = project.layoutRules ?? {};
  return {
    trunkingRoom: r.trunkingRoom ?? LAYOUT_RULES.trunkingRoom,
    spareRail: r.spareRail ?? LAYOUT_RULES.spareRail,
    markSpacing: r.markSpacing ?? LAYOUT_RULES.markSpacing,
    doorEdge: r.doorEdge ?? LAYOUT_RULES.doorEdge,
    doorThickness: r.doorThickness ?? LAYOUT_RULES.doorThickness,
    clampW: r.clampW ?? LAYOUT_RULES.clampW,
    plateW: r.plateW ?? LAYOUT_RULES.plateW,
    carrierW: r.carrierW ?? LAYOUT_RULES.carrierW,
  };
}

/**
 * Parts on a rail nearer than `room` mm to trunking alongside it (v0.9 E9): a level rail's parts to a run across above or
 * below them, an upright rail's to a run up beside them; the gap between their boxes, where they overlap along it. A
 * device with a clearance of its own on that side (v0.9 E142) is left to it (`inClearance`).
 */
export function nearTrunking(page: Page, room: number, own?: (it: GaItem) => { clearAbove?: number; clearBelow?: number } | undefined): { rail: GaItem; run: GaItem; parts: { it: GaItem; gap: number }[] }[] {
  const out: { rail: GaItem; run: GaItem; parts: { it: GaItem; gap: number }[] }[] = [];
  const items = page.gaItems ?? [];
  const e = 0.01;
  for (const f of railFill(page)) {
    const up = runsUp(f.rail);
    for (const run of items.filter((t) => t.kind === "trunking" && runsUp(t) === up)) {
      const parts: { it: GaItem; gap: number }[] = [];
      for (const it of f.devices) {
        const along = up ? it.y < run.y + run.h - e && run.y < it.y + it.h - e : it.x < run.x + run.w - e && run.x < it.x + it.w - e;
        if (!along) continue;
        // Its top is at its head, or at its left on an upright rail, where it's turned (v0.8 E378).
        const side = (up ? run.x < it.x : run.y < it.y) ? "clearAbove" : "clearBelow";
        if (own?.(it)?.[side] !== undefined) continue;
        const gap = up ? Math.max(run.x - (it.x + it.w), it.x - (run.x + run.w)) : Math.max(run.y - (it.y + it.h), it.y - (run.y + run.h));
        if (gap >= -e && gap < room - e) parts.push({ it, gap: Math.round(Math.max(0, gap) * 10) / 10 });
      }
      if (parts.length) out.push({ rail: f.rail, run, parts });
    }
  }
  return out;
}

/** A device's clearances (v0.9 E9): what's fitted in the room kept clear above and below it, as its device says. */
export function inClearance(project: Project, page: Page): { it: GaItem; where: "above" | "below"; mm: number; over: GaItem[] }[] {
  const out: { it: GaItem; where: "above" | "below"; mm: number; over: GaItem[] }[] = [];
  const items = page.gaItems ?? [];
  const e = 0.01;
  const meets = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) => a.x < b.x + b.w - e && b.x < a.x + a.w - e && a.y < b.y + b.h - e && b.y < a.y + a.h - e;
  for (const it of items) {
    if (it.kind !== "device") continue;
    const dev = gaItemDevice(project, it);
    if (!dev?.clearAbove && !dev?.clearBelow) continue;
    const own = railUnder(page, it) ?? uprightRailUnder(page, it);
    for (const [where, mm] of [["above", dev.clearAbove], ["below", dev.clearBelow]] as const) {
      if (!mm) continue;
      // Turned onto an upright rail (v0.8 E378), its top is at its left.
      const zone = it.upright
        ? where === "above" ? { x: it.x - mm, y: it.y, w: mm, h: it.h } : { x: it.x + it.w, y: it.y, w: mm, h: it.h }
        : where === "above" ? { x: it.x, y: it.y - mm, w: it.w, h: mm } : { x: it.x, y: it.y + it.h, w: it.w, h: mm };
      const over = items.filter((o) => o.id !== it.id && o.id !== own?.id && (o.kind === "device" || o.kind === "trunking" || o.kind === "rail" || o.kind === "earthbar") && meets(zone, o));
      if (over.length) out.push({ it, where, mm, over });
    }
  }
  return out;
}
