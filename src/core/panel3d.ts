/**
 * The panel in 3D (v0.9 E18), to look at: each part a block of its size and its depth on its surface, in the
 * enclosure's mm (x across from its left, y down from its top, z out from the back, the door's face at its depth).
 * Nothing is stored and nothing is edited: it's read from the surfaces as they are.
 */
import { boxOf, depthOf, doorDevicePart, doorMapping, gaItemName, isWallView, panelPlates, panelWall, plateCell, plateRect, wallBox } from "./ga";
import type { GaItem, Page, PanelWall, Project } from "./model";

/** What a block is, for its colour. */
export type BlockKind = "device" | "rail" | "trunking" | "earthbar" | "label" | "handle" | "shaft" | "assembly";

export interface Block3d {
  id: string;
  kind: BlockKind;
  /** Its name, for the hover: a part's tag and name, or what it is. */
  name: string;
  x: [number, number];
  y: [number, number];
  z: [number, number];
  /** On the door (moved with it when it's open). */
  door?: true;
  /** Its depth isn't known: drawn at a stand-in depth, dashed (v0.9 E18). */
  guessed?: true;
}

export interface Panel3d {
  /** The enclosure: its width, height and depth; `depthSet` false where none is set (drawn at a stand-in, said so). */
  w: number;
  h: number;
  d: number;
  depthSet: boolean;
  /** The backplates' rectangles in the enclosure (v0.9 E85): one, or one a compartment. */
  plates: { x: number; y: number; w: number; h: number }[];
  /** Its internal walls (v0.9 E150). */
  walls: PanelWall[];
  /** The door: its width and height in the enclosure's place, and which side it's hinged on; none with no door. */
  door: { x: number; y: number; w: number; h: number; hinge: "left" | "right" } | null;
  blocks: Block3d[];
}

/** A stand-in depth where none is set, mm: drawn dashed, never checked against (v0.9 E18). */
export const GUESS_DEPTH = { device: 40, trunking: 60, enclosure: 250 } as const;
/** An earth bar's and a label plate's depth, mm, as they're fitted: a bar on its stand-offs, a plate's thickness. */
const EARTHBAR_DEPTH = 15;
/** A top hat rail's depth, mm. */
const RAIL_DEPTH = 7.5;
const LABEL_DEPTH = 1.5;
/** A pan assembly's plate, with its rails on it, mm. */
const PAN_PLATE = 12;
/** How far a door device's head stands out from what's under it, its label plate or the door's face (v0.9 E72). */
export const DOOR_HEAD = 3;
/** A handle's grip out from the door's face, and its shaft's section, mm. */
const HANDLE_DEPTH = 25;
const SHAFT = 8;

function kindOf(it: GaItem): BlockKind | null {
  if (it.kind === "device") return it.part === "handle" ? "handle" : "device";
  if (it.kind === "rail" || it.kind === "trunking" || it.kind === "earthbar" || it.kind === "label" || it.kind === "assembly") return it.kind;
  return null;
}

/** A part's depth and whether it's known: its own, or a stand-in by what it is. */
function depthFor(project: Project, it: GaItem): { d: number; guessed: boolean } {
  // A pan assembly's plate (v0.9 E153): its overall depth is with its devices on it, each a block of its own.
  if (it.kind === "assembly") return { d: PAN_PLATE, guessed: false };
  const own = depthOf(project, it);
  if (own) return { d: own, guessed: false };
  if (it.kind === "rail") return { d: RAIL_DEPTH, guessed: false };
  if (it.kind === "earthbar") return { d: EARTHBAR_DEPTH, guessed: false };
  if (it.kind === "label") return { d: LABEL_DEPTH, guessed: false };
  if (it.kind === "trunking") return { d: GUESS_DEPTH.trunking, guessed: true };
  return { d: GUESS_DEPTH.device, guessed: true };
}

const nameOf = (project: Project, it: GaItem): string => gaItemName(project, it) || (it.kind === "rail" ? "DIN rail" : it.kind === "trunking" ? "Trunking" : it.kind === "earthbar" ? "Earth bar" : it.kind === "label" ? "Label plate" : "Part");

/**
 * The panel in blocks (v0.9 E18): the backplates' parts from the plate out; each wall's from its face inward (its
 * sides', its top's and bottom's, its internal walls'); the door's from its inside face in (a lamp's or button's body
 * behind the door), its label plates and a handle's grip on its face, and a handle's shaft back to its isolator's body
 * where it's on a plate. A part with no depth is drawn at a stand-in, dashed. Null with no backplate. `at`: of a project
 * held by itself with no panel, the backplate it's of.
 */
export function panel3d(project: Project, at?: Page): Panel3d | null {
  const box = boxOf(project, at);
  const pages = project.panel || !at ? panelPlates(project) : [at];
  if (!box || !pages.length) return null;
  const { w: W, h: H } = box;
  const depthSet = box.d > 0;
  const D = depthSet ? box.d : GUESS_DEPTH.enclosure;
  const whole = { ...box, d: D };
  const blocks: Block3d[] = [];
  const add = (b: Block3d) => blocks.push(b);
  const plates = pages.map((page) => {
    const c = plateCell(page);
    const r = plateRect(page.ga!);
    return { page, x: c.x + r.x, y: c.y + r.y, w: r.w, h: r.h };
  });
  for (const pr of plates)
    for (const it of pr.page.gaItems ?? []) {
      const kind = kindOf(it);
      if (!kind) continue;
      const { d, guessed } = depthFor(project, it);
      add({ id: it.id, kind, name: nameOf(project, it), x: [pr.x + it.x, pr.x + it.x + it.w], y: [pr.y + it.y, pr.y + it.y + it.h], z: [0, Math.min(d, D)], ...(guessed ? { guessed: true as const } : {}) });
    }
  for (const side of project.pages.filter((p) => isWallView(p.ga?.view)))
    for (const it of side.gaItems ?? []) {
      const kind = kindOf(it);
      if (!kind) continue;
      const { d, guessed } = depthFor(project, it);
      add({ id: it.id, kind, name: nameOf(project, it), ...wallBox(whole, side, panelWall(project, side.ga!.wall?.id), it, d), ...(guessed ? { guessed: true as const } : {}) });
    }
  const { front, toEncl } = doorMapping(project, at);
  let door: Panel3d["door"] = null;
  if (front) {
    const fe = front.ga!.enclosure;
    const [dx, dy] = toEncl(0, 0);
    door = { x: dx, y: dy, w: fe.w, h: fe.h, hinge: front.ga!.leaves?.[0]?.hinge ?? "left" };
    const fw = fe.w;
    const faces = [front, ...project.pages.filter((p) => p.ga?.view === "door-back" && p.ga.of === front.id)];
    for (const face of faces) {
      const back = face.ga!.view === "door-back";
      for (const it of face.gaItems ?? []) {
        const kind = kindOf(it);
        if (!kind) continue;
        // Inside the door, from inside: its x mirrored to the front's.
        const fx = back ? fw - it.x - it.w : it.x;
        const [x, y] = toEncl(fx, it.y);
        const box = { x: [x, x + it.w] as [number, number], y: [y, y + it.h] as [number, number] };
        if (kind === "label" && !back) {
          add({ id: it.id, kind, name: nameOf(project, it), ...box, z: [D, D + LABEL_DEPTH], door: true });
          continue;
        }
        if (kind === "handle") {
          add({ id: it.id, kind, name: nameOf(project, it), ...box, z: [D, D + HANDLE_DEPTH], door: true });
          // Its shaft back to its isolator's body on this plate, where it's there.
          const body = plates.flatMap((p) => p.page.gaItems ?? []).find((b) => b.kind === "device" && !b.part && b.refs?.[0] && b.refs[0] === it.refs?.[0]);
          const cx = x + it.w / 2;
          const cy = y + it.h / 2;
          const from = body ? Math.min(depthFor(project, body).d, D) : D - GUESS_DEPTH.device;
          add({ id: `${it.id}#shaft`, kind: "shaft", name: `${nameOf(project, it)}: its shaft`, x: [cx - SHAFT / 2, cx + SHAFT / 2], y: [cy - SHAFT / 2, cy + SHAFT / 2], z: [from, D], ...(body ? {} : { guessed: true as const }) });
          continue;
        }
        // A door device's body behind the door (its device's depth), or what's fitted inside it, from its face in.
        const { d, guessed } = depthFor(project, it);
        const through = !back && !!doorDevicePart(project, it);
        // Its head stands out from what's under it (v0.9 E72): a label plate on the door's front where one lies under
        // it, else the door's face.
        const onPlate = through && (front.gaItems ?? []).some((l) => l.id !== it.id && kindOf(l) === "label" && l.x < it.x + it.w && it.x < l.x + l.w && l.y < it.y + it.h && it.y < l.y + l.h);
        const head = (onPlate ? D + LABEL_DEPTH : D) + DOOR_HEAD;
        add({ id: it.id, kind, name: nameOf(project, it), ...box, z: [D - Math.min(d, D), through ? head : D], door: true, ...(guessed ? { guessed: true as const } : {}) });
      }
    }
  }
  return { w: W, h: H, d: D, depthSet, plates: plates.map(({ x, y, w, h }) => ({ x, y, w, h })), walls: project.panel?.walls ?? [], door, blocks };
}
