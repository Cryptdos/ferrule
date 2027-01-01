/**
 * Symbol library (DESIGN.md §5). IEC 60617 shapes in our own plain style.
 *
 * Symbols are defined in code: each one turns an element into drawing
 * primitives and terminal positions, in grid units about the element's
 * origin. Terminals always sit on whole grid units so wires line up.
 *
 * Default orientation is vertical, current flowing top to bottom, as in a
 * ladder rung between the CCT and 0V rails.
 */
import { SOCKET_AMPS, SOCKET_BUILT, SOCKET_PHASES, hasIsolator, hasRcd, isCommando, socketAmps, socketBuilt, socketBuiltFor, socketTerminals } from "./sockets";
import { CAP_HEIGHT, textWidth, wrapText } from "./textwidth";
import { isGone } from "./terminals";
import { BUSBAR_COLOUR_OPTIONS } from "./wirecolours";
import { BLOCK_HALF } from "./blocks";
import { blockCore, blockSlot, RUN_KEYS } from "./cores";
import { DRAWN_LENGTH, DRAWN_PARTS, drawPart } from "./drawnparts";
import { bomTable, contentsRowAt, contentsTable, cutTable, legendTable, notesLayout, panelDataTable, revisionTable, wireSizesTable, type LegendEntry } from "./annotations";
import type { DraftDrawing } from "./netdraft";
import {
  type Dir,
  type Rect,
  type Rotation,
  type Vec,
  UNIT_MM,
  lineUnits,
  rotate,
  rotateDir,
  rotateRect,
  textUnits,
  unionRect,
} from "./geometry";
import type { ConductorRole, Element, ParamValue, FibreConnector, PortKind, Project, SupplySystem } from "./model";
import { PORT_KINDS, roleLetter, systemOf } from "./model";
import type { SymbolKind } from "./designations";

// ---------------------------------------------------------------------------
// Primitives

export type Anchor = "start" | "middle" | "end";

/** A primitive; `net` (v0.8 E326) says which network a network diagram's prim is of, read by the Network view's highlight and nothing else. */
export type Prim = (
  | { t: "line"; pts: Vec[]; w?: number; /** In red, not ink: a terminal crossed out (v0.9 E232). */ red?: boolean; /** Dashed; "dashdot": long dash, dot (an earth rail, v0.8 E149). */ dash?: boolean | "dashdot" }
  | { t: "poly"; pts: Vec[]; fill: boolean; /** A translucent marker colour instead of black (highlights). */ tint?: string; /** Left where it is when the part is flipped (v0.6 E5). */ stay?: boolean; /** Paper-white and no outline: what's under it doesn't show (a plant's mark on its edge, v0.7 E6). */ bg?: boolean }
  | { t: "circle"; c: Vec; r: number; fill?: boolean; /** Paper-white inside, to sit over a line. */ bg?: boolean }
  | { t: "arc"; from: Vec; to: Vec; r: number; sweep: 0 | 1 }
  | { t: "ellipse"; c: Vec; rx: number; ry: number; dash?: boolean }
  | {
      t: "text";
      at: Vec;
      text: string;
      size: number;
      anchor: Anchor;
      role: TextRole;
      vertical?: boolean;
      /** Drawn with an outline as well as fill, which reads as bold in the one-weight font. */
      bold?: boolean;
      /** Part of the element's label block, moved with it (v0.4.x T14). Tags and labels are unless this is false. */
      block?: boolean;
      /** Slanted (Markdown italic). */
      italic?: boolean;
      /** Already placed for the element's rotation: left exactly where the symbol put it. */
      placed?: boolean;
      /** A label on several lines grows upwards from here (it sits above something). */
      up?: boolean;
      /** Left where it is when the part is flipped (v0.6 E5): a selector's position names. */
      stay?: boolean;
      /** A rail's or block's name at that end, dragged by itself (v0.7 E13). */
      endName?: "left" | "right";
      /** A part's rating, a block of its own, dragged apart from its label (v0.8 E40). */
      rating?: boolean;
      /** A plant view's words beside a section's break (v0.8 E120): double-clicked, they go to the other view. */
      breakWords?: boolean;
      /** Which of a plant's other pieces it says the place of (E743), in `pieces`' order. */
      piece?: number;
      /** A rail's or block's colour code in its name (v0.8 E132). */
      colourCode?: boolean;
      /** A rail's colour code at that end, slid along the rail by itself (v0.8 E155). */
      codeEnd?: "left" | "right";
      /** A coil's tag in its box (v0.8 E136): a block of its own, dragged by itself (`tagAt`), not with the label. */
      ownTag?: boolean;
    }
) & {
  net?: string;
  /** The tag of the box it's part of in a network diagram (v0.9 E69, E70): the view lights and picks by it; a sheet ignores it. */
  of?: string;
  /** A help to wire by (E771): shown faint in Draft on screen, and nowhere else: not printed, exported or kept clear of. */
  aid?: true;
};

export type TextRole = "tag" | "label" | "term" | "note" | "xref";

export interface TerminalDef {
  name: string;
  at: Vec;
  dir: Dir;
}

/** Where a plant's name goes beside its box (v0.9 E246): the side, the edge it's against, and the middle of it down the box. */
export interface Beside {
  side: "left" | "right";
  x: number;
  y: number;
  /** Its top there, not its middle at `y`: under the boundary's block, where the box is over it. */
  under?: number;
}

export interface Geometry {
  prims: Prim[];
  terminals: TerminalDef[];
  /** Solid part of the symbol: wires are routed around it. */
  body: Rect;
  /** Everything drawn, for selection. */
  bbox: Rect;
  /** How far its name was put from where a drag is measured from (v0.9 E246), where it wasn't dragged. */
  nameShift?: Vec;
  /** How far its rating was put from where a drag is measured from (v0.9 E244), where it wasn't dragged. */
  rateShift?: Vec;
}

export interface ParamDef {
  key: string;
  label: string;
  type: "select" | "number" | "text" | "bool";
  /** Its choices; `says`, what one's for, shown faint after its words (a lamp's colours, v0.9 E608). */
  options?: { value: string; label: string; says?: string }[];
  min?: number;
  max?: number;
  /** A number's step in its field, by how the element is set (v0.8 E56: a double strip goes in twos). */
  step?: (el: Element) => number;
  default: ParamValue;
  /** Only applies when this returns true (otherwise shown greyed out, or not at all with `hideOff`). */
  when?: (el: Element, project?: Project) => boolean;
  /**
   * Not shown at all when it doesn't apply (v0.5 A36, A37), rather than greyed out. A test: not shown where it says so,
   * greyed elsewhere where it doesn't apply (a fused terminal's rating, v0.8 E167: hidden on a plain one, greyed where
   * its device gives it).
   */
  hideOff?: boolean | ((el: Element) => boolean);
  /** The choices that are valid for this element as it's set (v0.5 A41); `options` holds them all. */
  optionsFor?: (el: Element) => { value: string; label: string }[];
  /** What it reads as when it doesn't apply. */
  fixed?: string;
  /** An example of the format to follow, shown greyed in an empty box. */
  placeholder?: string;
  /** What it's in, after its box (a cable's core size, mm²), where it's typed or picked from a list. */
  unit?: string;
  /** What it takes, shown on a "?" beside the box. */
  help?: string;
  /** Kept on the element but not shown for editing. */
  hidden?: boolean;
  /** Its label by how the element is set (v0.8 E107: an overload relay's *Setting*, the rest's *Rating*). */
  labelFor?: (el: Element) => string;
  /** Its example by how the element is set. */
  placeholderFor?: (el: Element) => string;
}

/** What an Incoming supply gives (v0.4.x M11, v0.5 A72): a voltage, and AC or DC beside it. It's the site's supply, not a device. */

export interface SymbolDef {
  id: string;
  name: string;
  /** Palette group. */
  group: "Contacts" | "Operators" | "Coils" | "Protection" | "Loads" | "Connection" | "Drawing" | "Tables";
  /** Shown in the palette. Junctions are created by wiring, not placed. */
  palette: boolean;
  params: ParamDef[];
  /** Designation kind, for the tag prefix. Null: not tagged. */
  kind(el: Element): SymbolKind | null;
  /** Terminal groups that are the same potential (e.g. both sides of a terminal; a plant's *Through* point, v0.7 E26). */
  bridged?(el: Element, project?: Project): string[][];
  /**
   * The workbench it belongs to. Drafting (the default) is the electrical
   * drawing; annotations (text, boxes, label plates, pictures) are added and
   * edited in the Annotate workbench.
   */
  bench?: "draft" | "annotate";
  /** `t` carries what the project says about it, where a symbol needs it (tables, notes with fields). */
  draw(el: Element, t?: GeometryText): { prims: Prim[]; terminals: TerminalDef[]; body: Rect; beside?: Beside };
  /** Its name as set, where a setting changes what it is (v0.5 A56: a motor set to Pump is a Pump). */
  nameFor?(el: Element): string;
  /**
   * It doesn't turn (v0.5 A39, v0.6 E5): current flows from the top of the sheet
   * to the bottom, and a part is turned only where it still reads as easily.
   */
  noRotate?: boolean;
  /**
   * It can be flipped, as it's set now (v0.6 E5): a changeover, to put its
   * common at the bottom; a plant view, to get at its terminals; the incoming
   * supply. Only the symbol turns over. Nothing else flips.
   */
  flips?: (el: Element) => boolean;
  /** It points along its wire (v0.6 E5): its turn comes from the wire, never from R. */
  followsWire?: boolean;
  /**
   * Its text turns with it (v0.5 A29): turned, it reads up the page. It has two
   * ways, level and turned (stored as 270), and R swaps them.
   */
  turnsText?: boolean;
}

// ---------------------------------------------------------------------------
// Drawing helpers

/** How far an Ethernet socket drawn into an edge reaches in from it (`portPrims`, its outline 0.3 to 1.9 in). */
const PORT_FOOT = 1.9;
/** How much lower a LAN's block has its OUT and lines (v0.9 E566): ETH under its socket, as far below its foot as a label is below the block's top. */
const LAN_DROP = PORT_FOOT;
/** A *Networked Devices* block (v0.8 E295, E301): its lines from `t.run`, OUT terminals on its left and RETURN, where its return leg ends in the panel, on its right. */
type RunPart = { line: string } | { head: string; rows: { tag: string }[]; perCol?: number };
/** Between one of a block's terminals and the next, and a listed set's rows a column where it doesn't say (v0.8 E329). */
const RUN_STEP = 3;
const RUN_ROWS = 12;
// Rows a column: its *Rows* (v0.8 E345, in place of E337's *Columns*), twelve where it's empty; the columns follow.
const runPerCol = (p: { rows: unknown[]; perCol?: number }) => p.perCol || RUN_ROWS;
/** A listed set's column, as wide as what's in it (v0.8 E333): the box and its widest tag; no address (v0.9 E678). */
const runColW = (p: { rows: { tag: string }[] }) => 2.7 + Math.max(0, ...p.rows.map((r) => textWidth(r.tag, DETAIL))) + 1.5;
/**
 * How wide a block is: what it says and its terminals, no wider (E771, ruled 30 Dec 2026, 16:27: "the width is far too
 * great"; never under 40 before). Kept on the block (`w`), as where its RETURN is depends on it.
 */
export function blockWidth(parts: readonly RunPart[], cores: number, ret: boolean): number {
  const span = RUN_STEP * (cores - 1);
  const last = parts.length - 1;
  const said = parts.map((p, i) => ("rows" in p ? Math.max(2 + Math.ceil(p.rows.length / runPerCol(p)) * runColW(p), textWidth(p.head, DETAIL) + 3) : textWidth(p.line, i === last ? TAG : DETAIL) + 3));
  const w = Math.max(12, span + 4, ret ? 2 * span + RUN_STEP * 2 + 4 : 0, ...said);
  return 2 * Math.ceil(w / 2);
}
/** A block's cores: a LAN's one Ethernet port; a bus's as its port names them (`cores`), else the usual three. */
function runCores(el: Element, side: "O" | "R" = "O"): { key: string; label: string; /** Nothing's brought to it. */ aid?: true }[] {
  if (bool(el, "lan", false)) return [{ key: "E", label: "ETH" }];
  // Each says the core that's wired to it (E805), and what's left where nothing is.
  const flex = str(el, "flex", "");
  const cores = RUN_KEYS.map((key) => {
    const slot = blockSlot(el.params, side + key);
    return { key: key as string, label: blockCore(el.params, side + key).replace(/-$/, "−"), ...(slot > 1 && !flex.includes(side + (slot === 2 ? "G" : "S")) ? { aid: true as const } : {}) };
  });
  // Its reference where the port has it: before its pair on some.
  cores.splice(num(el, "refAt", 2, 0, 2), 0, ...cores.splice(2, 1));
  return cores;
}
function drawRun(el: Element, t?: GeometryText): { prims: Prim[]; terminals: TerminalDef[]; body: Rect } {
  const lan = bool(el, "lan", false);
  const ret = bool(el, "ret", false) && !lan;
  const lines = t?.run ?? ["Networked Devices"];
  const outs = runCores(el);
  const rets = runCores(el, "R");
  // Terminals along its top, from the panel's boundary terminals above: OUT at its left, its middle or its right (*Its
  // terminals*, E771, 16:27), where they stay: the block's moved under them, so no wire is. RETURN is at its other side,
  // or beside OUT in its middle.
  const STEP = RUN_STEP;
  const side = str(el, "out", "left");
  const span = STEP * (outs.length - 1);
  // A set ticked *List each on its block* (v0.8 E329): a row a device, twelve to a column, more columns inside the
  // block past twelve; the block as wide as its widest set's columns.
  const parts = t?.runParts;
  const perCol = runPerCol;
  const colW = runColW;
  const BW = num(el, "w", 40, 8, 150);
  const both = ret ? 2 * span + STEP * 2 : span;
  const X0 = side === "right" ? 4 + span - BW : side === "mid" ? 2 + both / 2 - BW / 2 : 0;
  const retAt = (i: number) => (side === "right" ? X0 + 2 + STEP * i : side === "mid" ? 2 + span + STEP * 2 + STEP * i : BW - 2 - STEP * (outs.length - 1 - i));
  // On a LAN, ETH under its socket and OUT under ETH (v0.9 E566, ruled 27 Dec 2026, 06:45): the block taller by what they
  // take, its lines that much lower.
  const drop = lan ? LAN_DROP : 0;
  let H = 5 + 2.2 * lines.length + drop;
  const body: Prim[] = [];
  if (parts) {
    let y = 6 + drop;
    const last = parts.length - 1;
    parts.forEach((p, i) => {
      if ("rows" in p) {
        body.push({ ...(text(X0 + 1.5, y, p.head, DETAIL, "start", "note") as Extract<Prim, { t: "text" }>), block: false, bold: true });
        y += 2.2;
        const R = perCol(p);
        const per = Math.min(R, p.rows.length);
        const CW = colW(p);
        p.rows.forEach((r, k) => {
          const cx = X0 + 1 + Math.floor(k / R) * CW;
          const ry = y + (k % R) * 2.2;
          // A box to tick by hand and its tag.
          body.push({ t: "line", pts: [[cx + 0.5, ry - 1.25], [cx + 1.9, ry - 1.25], [cx + 1.9, ry + 0.15], [cx + 0.5, ry + 0.15], [cx + 0.5, ry - 1.25]], w: W });
          body.push({ ...(text(cx + 2.7, ry, r.tag, DETAIL, "start", "note") as Extract<Prim, { t: "text" }>), block: false });
        });
        y += per * 2.2 + 0.4;
      } else {
        body.push({ ...(text(X0 + BW / 2, y, p.line, i === last ? TAG : DETAIL, "middle", i === last ? "tag" : "note") as Extract<Prim, { t: "text" }>), block: false, bold: i === last });
        y += 2.2;
      }
    });
    H = y - 2.2 + 1.2;
  }
  const prims: Prim[] = [{ t: "line", pts: [[X0, 0], [X0 + BW, 0], [X0 + BW, H], [X0, H], [X0, 0]], w: W }];
  const terminals: TerminalDef[] = [];
  const label = (x: number, y: number, s: string): Prim => ({ ...(text(x, y, s, DETAIL, "middle", "note") as Extract<Prim, { t: "text" }>), block: false });
  const named = (at: number, c: (typeof outs)[number]): Prim => ({ ...label(at, 1.6, c.label), ...(c.aid ? { aid: true as const } : {}) });
  outs.forEach((c, i) => {
    const x = 2 + STEP * i;
    terminals.push({ name: `O${c.key}`, at: [x, 0], dir: "up" });
    // On a LAN its out is drawn as an Ethernet port (v0.9 E532, as drafted), where a bus's cores have their terminals: the
    // socket a plant's port is drawn as (v0.8 E146), its latch's step at the top; ETH under it, centred on it (v0.9 E566;
    // beside it before), clear of its foot as a label is of the block's top.
    if (lan) prims.push(...portPrims("ethernet", [x, 0], "up"), label(x, PORT_FOOT + 1.6, c.label));
    else prims.push(named(x, c));
    if (ret) {
      const xr = retAt(i);
      terminals.push({ name: `R${c.key}`, at: [xr, 0], dir: "up" });
      prims.push(named(xr, rets[i]!));
    }
  });
  // OUT under its labels, centred under them: under ETH on a LAN (v0.9 E566).
  const mid = (cs: typeof outs) => {
    const shown = cs.flatMap((c, i) => (c.aid ? [] : [i]));
    return (STEP * (shown[0]! + shown[shown.length - 1]!)) / 2;
  };
  prims.push(label(2 + mid(outs), 3.4 + drop, "OUT"));
  if (ret) prims.push(label(retAt(0) + mid(rets), 3.4, "RETURN"));
  // A line a set, then the network's name and protocol, in bold (v0.8 E301); a listed set's rows (v0.8 E329).
  const last = lines.length - 1;
  if (parts) prims.push(...body);
  else lines.forEach((l, i) => prims.push({ ...(text(X0 + BW / 2, 6 + drop + 2.2 * i, l, i === last ? TAG : DETAIL, "middle", i === last ? "tag" : "note") as Extract<Prim, { t: "text" }>), block: false, bold: i === last }));
  return { prims, terminals, body: { x: X0, y: 0, w: BW, h: H } };
}

/** Between one of the site's uplinks and the next. */
const UPLINK_STEP = 6;
/**
 * The site's LAN on a sheet (E772, ruled 30 Dec 2026, 16:15 to 16:17): a box by others with an Ethernet socket for each of
 * its uplinks, to wire the panel's own to. The sockets stay where they are as it's renamed; its name's beside them, not
 * under, so the box fits in the strip under a patch point (17:14).
 */
function drawSite(el: Element, t?: GeometryText): { prims: Prim[]; terminals: TerminalDef[]; body: Rect } {
  const n = num(el, "up", 1, 1, 24);
  const down = str(el, "edge", "top") === "bottom";
  const lines = t?.run ?? ["Site LAN"];
  const last = lines.length - 1;
  const span = UPLINK_STEP * (n - 1);
  const nameX = 3 + span + (n > 1 ? 3.6 : 3);
  const BW = 2 * Math.ceil((nameX + Math.max(...lines.map((l, i) => textWidth(l, i === last ? TAG : DETAIL))) + 1) / 2);
  // A whole number of units, so a socket along its bottom is on the grid, as one along its top is.
  const H = Math.max(5, Math.ceil(1 + 2 * lines.length));
  const word = (x: number, y: number, s: string, size = DETAIL, bold = false, anchor: Anchor = "middle"): Prim => ({ ...(text(x, y, s, size, anchor, bold ? "tag" : "note") as Extract<Prim, { t: "text" }>), block: false, bold });
  const y = (at: number, high: number) => (down ? H - at + high * CAP_HEIGHT : at);
  const prims: Prim[] = [{ t: "line", pts: [[0, 0], [BW, 0], [BW, H], [0, H], [0, 0]], w: W }];
  const terminals: TerminalDef[] = [];
  for (let i = 0; i < n; i++) {
    const at: Vec = [3 + UPLINK_STEP * i, down ? H : 0];
    terminals.push({ name: `U${i + 1}`, at, dir: down ? "down" : "up" });
    prims.push(...portPrims("ethernet", at, down ? "down" : "up"), word(at[0], y(PORT_FOOT + 1.6, DETAIL), n > 1 ? `UPLINK ${i + 1}` : "UPLINK"));
  }
  // Its name, in bold, then whose it is.
  [lines[last]!, ...lines.slice(0, last)].forEach((l, i) => prims.push(word(nameX, 2.1 + 2 * i, l, i ? DETAIL : TAG, !i, "start")));
  return { prims, terminals, body: { x: 0, y: 0, w: BW, h: H } };
}

// Sizes come from the named styles in geometry.ts (millimetres on paper).
const W = lineUnits("thin");
/**
 * Distribution blocks at the frame's weight, being short; power rails by their
 * supply's voltage: extra-low a touch heavier than a wire, low voltage heavier
 * (v0.5 A23, design-wire-numbering §4b).
 */
const BAR_W = lineUnits("frame");
const RAIL_ELV_W = 0.35 / UNIT_MM;
const RAIL_LV_W = 0.5 / UNIT_MM;
/** An earth rail (v0.8 E149): thinner than any supply's, and dash-dot. */
const RAIL_EARTH_W = 0.25 / UNIT_MM;
/** Part tags, labels and names. */
const TAG = textUnits("tag");
/** Terminal numbers, ratings, functions, colours, cross-references. */
const DETAIL = textUnits("detail");
/** Text styles a user can pick for drawing text. */
const TEXT_SIZES: Record<string, number> = {
  detail: textUnits("detail"),
  note: textUnits("note"),
  heading: textUnits("heading"),
  title: textUnits("title"),
};
const TEXT_SIZE_OPTIONS = [
  { value: "detail", label: "Detail (1.8 mm)" },
  { value: "note", label: "Note (2.5 mm)" },
  { value: "heading", label: "Heading (3.5 mm)" },
  { value: "title", label: "Title (5 mm)" },
];

const line = (...pts: Vec[]): Prim => ({ t: "line", pts });
const dashed = (...pts: Vec[]): Prim => ({ t: "line", pts, dash: true });
const heavy = (w: number, ...pts: Vec[]): Prim => ({ t: "line", pts, w });
/** Room an earth terminal's cell keeps at the top for its earth sign. */
/** Half a terminal block cell's width: a column, so each terminal has its own (v0.3 §2). */
export const CELL_HALF_W = 1;
/**
 * The earth sign (three bars, widest first) hanging down from `at`; `w` is
 * the widest bar.
 */
function earthSign(at: Vec, w: number): Prim[] {
  const [x, y] = at;
  const stem = 0.3;
  const bars = [w, w * 0.62, w * 0.25];
  return [line([x, y], [x, y + stem]), ...bars.map((b, i) => line([x - b / 2, y + stem + i * 0.25], [x + b / 2, y + stem + i * 0.25]))];
}
/** A prim moved by (dx, dy). Lines and polys only. */
function shift(p: Prim, dx: number, dy: number): Prim {
  if (p.t === "line" || p.t === "poly") return { ...p, pts: p.pts.map(([x, y]) => [x + dx, y + dy] as Vec) };
  return p;
}
const rect = (x: number, y: number, w: number, h: number, fill = false): Prim => ({
  t: "poly",
  pts: [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ],
  fill,
});
const circle = (x: number, y: number, r: number, fill = false): Prim => ({ t: "circle", c: [x, y], r, fill });
/**
 * A changeover's pivot (v0.8 E138): a small open circle where its arm roots, about half a millimetre across, the lead
 * running into it, so the arm reads as a switch arm with no numbers or label beside it. On changeovers only.
 */
const pivot = (x: number, y: number): Prim => ({ t: "circle", c: [x, y], r: 0.15, bg: true });
const text = (x: number, y: number, s: string, size: number, anchor: Anchor, role: TextRole): Prim => ({
  t: "text",
  at: [x, y],
  text: s,
  size,
  anchor,
  role,
});
const term = (x: number, y: number, s: string, anchor: Anchor = "start"): Prim =>
  text(x, y, s, DETAIL, anchor, "term");

function str(el: Element, key: string, fallback: string): string {
  const v = el.params[key];
  return typeof v === "string" ? v : fallback;
}
function num(el: Element, key: string, fallback: number, min = -Infinity, max = Infinity): number {
  const v = el.params[key];
  const n = typeof v === "number" && Number.isFinite(v) ? Math.round(v) : fallback;
  return Math.min(max, Math.max(min, n));
}
function bool(el: Element, key: string, fallback: boolean): boolean {
  const v = el.params[key];
  return typeof v === "boolean" ? v : fallback;
}

/**
 * A part's label prints at 1.8 mm under its 2.5 mm tag (v0.8 E41), closed up
 * to suit: it sits this much higher than a 2.5 mm line would, so the gap over
 * it is the same.
 */
const LABEL_CLOSE = (TAG - DETAIL) * CAP_HEIGHT;
/** Where a part's label goes under the tag and cross-reference: the line a 2.5 mm label had, closed up (v0.8 E41). */
const LABEL_Y = 3.0 - LABEL_CLOSE;

/**
 * The coil (v0.8 E136): a box twice as wide as it's high, 8.65 by 4.33 mm, its tag inside at 2.5 mm (wide enough for
 * a sheet-column tag up to R99-99), 4 units from terminal to terminal as every in-line part (E95), A1 and A2 clear of
 * the box. The tag is a block of its own (`ownTag`), dragged by itself (`tagAt`), apart from the label.
 */
const COIL_W = 8.65 / UNIT_MM;
const COIL_H = 4.33 / UNIT_MM;
function coilBox(): Prim[] {
  return [
    line([0, -HALF], [0, -COIL_H / 2]),
    line([0, COIL_H / 2], [0, HALF]),
    rect(-COIL_W / 2, -COIL_H / 2, COIL_W, COIL_H),
    term(0.45, TN_TOP, "A1"),
    term(0.45, TN_BOT, "A2"),
    { ...(text(0, (TAG * CAP_HEIGHT) / 2, "{tag}", TAG, "middle", "tag") as Extract<Prim, { t: "text" }>), ownTag: true },
  ];
}

/**
 * Tag on the left of a vertical symbol, its cross-reference under it, and
 * the label under that, at 1.8 mm (v0.8 E41), each ending against the part.
 * An empty cross-reference closes up.
 */
function tagAndLabel(x: number, el: Element, t?: GeometryText): Prim[] {
  const out: Prim[] = [text(x, 0.5, "{tag}", TAG, "end", "tag"), { ...text(x, 1.75, "{xref}", DETAIL, "end", "xref"), block: true } as Prim];
  // A contactor's main contacts with no label of their own print their coil's (v0.8 E362): `t.label` is it.
  if (el.label || (t?.fromCoil && t.label)) out.push(text(x, LABEL_Y, "{label}", DETAIL, "end", "label"));
  return out;
}

/** Contact terminal markings from the pole number set by renumbering: 1 → 13/14, 2 → 23/24… */
function poleMarks(el: Element, base: [string, string]): [string, string] {
  const pole = num(el, "pole", 0, 0, 9);
  if (!pole) return base;
  return [`${pole}${base[0].slice(-1)}`, `${pole}${base[1].slice(-1)}`];
}

/** A block cell's number: 1.05 units (≈1.5 mm, clear of the cell walls), smaller only if it won't fit up the cell. */

/**
 * In-line parts are 4 units from terminal to terminal (v0.8 E95, was 6): the
 * leads and the blade are shorter; heads, boxes and marks keep their size.
 */
const HALF = 2;
/** The fixed contacts, where a blade starts and meets. */
const FIX = 1;
/** Terminal numbers beside the top and bottom leads (baselines), at 1.8 mm. */
const TN_TOP = -1.3;
const TN_BOT = 2.0;

const vterms = (a: string, b: string, half = HALF): TerminalDef[] => [
  { name: a, at: [0, -half], dir: "up" },
  { name: b, at: [0, half], dir: "down" },
];

// Contact shapes, vertical, terminals at y = ±2 (v0.8 E95). The blade pivots
// at the bottom fixed contact (0, 1).

// Each blade's free end, from its pivot at (0, FIX): at rest, and operated
// (drawn so while simulating, or a part shown operated).
const NO_TIP: Vec = [-1.1, -1.15];
const NO_TIP_OP: Vec = [-0.2, -FIX];
const NC_TIP: Vec = [1.3, -1.25];
const NC_TIP_OP: Vec = [-0.9, -FIX];

// `op`: drawn operated (simulating): a NO closed, an NC open.
function noContact(dx = 0, op = false): Prim[] {
  return [line([dx, -HALF], [dx, -FIX]), line([dx, FIX], [dx, HALF]), line([dx, FIX], [dx + (op ? NO_TIP_OP : NO_TIP)[0], (op ? NO_TIP_OP : NO_TIP)[1]])];
}
function ncContact(dx = 0, op = false): Prim[] {
  return [
    line([dx, -HALF], [dx, -FIX], [dx + 1.1, -FIX]),
    line([dx, FIX], [dx, HALF]),
    line([dx, FIX], [dx + (op ? NC_TIP_OP : NC_TIP)[0], (op ? NC_TIP_OP : NC_TIP)[1]]),
  ];
}
/** Where a blade from (px, FIX) to `tip` (relative to px) crosses height y: its x, relative to px. */
function bladeX(tip: Vec, y = 0): number {
  return (tip[0] * (FIX - y)) / (FIX - tip[1]);
}
/** Is this element drawn operated? Set only while simulating. */
const opOf = (el: Element) => el.params.__op === true;
/** How far a changeover's tag drops, below its NC side's number (closed up with the shorter leads, v0.8 E95). */
const CO_DROP = 0.7;
/** Blade midpoint, where operators and timing marks attach (at rest). */
const NO_MID: Vec = [-0.55, 0];
const NC_MID: Vec = [0.65, -0.1];
/**
 * Where a linkage meets a blade at mid-height, at rest or operated (v0.8 E96):
 * at rest the midpoints above, so nothing at rest moves; operated, the point
 * the operated blade crosses mid-height. One piece of code for every linked part.
 */
const noMidX = (op: boolean): number => (op ? bladeX(NO_TIP_OP) : NO_MID[0]);
const ncMidX = (op: boolean): number => (op ? bladeX(NC_TIP_OP) : NC_MID[0]);
const contactMid = (nc: boolean, op: boolean): Vec => (nc ? (op ? [ncMidX(true), 0] : NC_MID) : [noMidX(op), 0]);

/**
 * Terminal names are fixed (wires refer to them); the printed marks follow
 * the pole number. `names`: the terminal names when the marks differ (a
 * timed contact prints 17/18 on terminals 13/14).
 */
function contactTerms(labels: [string, string], el?: Element, names: [string, string] = labels): { prims: Prim[]; terminals: TerminalDef[] } {
  const marks = el ? poleMarks(el, labels) : labels;
  return {
    prims: [term(0.45, TN_TOP, marks[0]), term(0.45, TN_BOT, marks[1])],
    terminals: vterms(names[0], names[1]),
  };
}

/**
 * The delay mark on a contact timed by its coil (IEC 60617): a double stem
 * from the blade to an arc. On-delay and off-delay arcs face opposite ways;
 * on- and off-delay has both.
 */
function timingMark(mid: Vec, ax: number, fn: string): Prim[] {
  const on = fn !== "off";
  const both = fn === "on-off";
  const end = both ? ax - 0.9 : ax;
  const arc = (x: number, sweep: 0 | 1): Prim => ({ t: "arc", from: [x, -0.6], to: [x, 0.6], r: 0.6, sweep });
  return [
    line([mid[0], mid[1] - 0.15], [end, -0.15]),
    line([mid[0], mid[1] + 0.15], [end, 0.15]),
    arc(ax, on ? 0 : 1),
    ...(both ? [arc(ax - 0.9, 1)] : []),
  ];
}

/**
 * A selector pole: which positions close it. NO poles are open in 0, NC
 * poles closed in 0; a changeover (11 common) makes 11–12 in one position
 * and 11–14 in another (0 and I on a 2 position switch, I and II on a 3).
 */
/** How many positions a selector has (v0.5 A46): 2 (0–I), 3 (I–0–II) or 4 (1–2–3–4, no off). */
export type SelectorPositions = "2" | "3" | "4";
export function selectorPositions(el: Element): SelectorPositions {
  const v = el.params.positions;
  return v === "3" || v === "4" ? v : "2";
}
/** Every pole a changeover (v0.5 A43): ticked on the whole switch, never on a 4 position. */
export function selectorChangeover(_el: Element): boolean {
  // A changeover goes (v0.8 E363): a pole made in each position is set in the positions table.
  return false;
}
/**
 * A selector's settings tidied after a change (v0.5 A41): a pole on a
 * choice its positions don't have goes back to the default, and a 4
 * position selector isn't a changeover.
 */
export function tidySelector(params: Record<string, ParamValue>): void {
  const pos: SelectorPositions = params.positions === "3" || params.positions === "4" ? params.positions : "2";
  delete params.changeover;
  // A pole keeps the positions its switch still has (v0.8 E363); none left, its default.
  if (typeof params.made === "string") params.made = params.made.split(";").map((v, i) => parseMade(v, pos, madeDefault(pos, i + 1)).join(",")).join(";");
}

/** A selector's positions table as its `made` param holds it, a pole each (v0.8 E363): `1;2`. */
export function selectorMade(el: Element): string {
  return selectorPoles(el).map((p) => p.closed.join(",")).join(";");
}


/**
 * A changeover pole's terminals (v0.2.1 note 23). On a 2-position switch,
 * k1 common, k2 made in 0, k4 in I. On a 3-position switch, numbered as
 * makers do: a common in the middle and a contact either side, pole 1 being
 * 3, 2, 1 (common 2) and pole 2 being 7, 6, 5: closed to the I side in I,
 * open in 0, to the II side in II.
 */
export function changeoverTerms(k: number, three: boolean): { com: string; first: string; second: string } {
  if (!three) return { com: `${k}1`, first: `${k}2`, second: `${k}4` };
  const b = 4 * (k - 1);
  return { com: String(b + 2), first: String(b + 3), second: String(b + 1) };
}

/**
 * A selector's position names in the order they're drawn, with the index
 * Simulate uses for each: I, 0, II on a 3-position switch; 0, I on a 2;
 * 1, 2, 3, 4 on a 4 (indexes 0 to 3, named by pos1 to pos4).
 */
export function selectorNames(el: Element): { pos: number; name: string }[] {
  const pos = selectorPositions(el);
  const three = pos === "3";
  const nm = (i: number, d: string) => String(el.params[`pos${i}`] ?? "").trim() || d;
  if (pos === "4") return [1, 2, 3, 4].map((n) => ({ pos: n - 1, name: nm(n, String(n)) }));
  return three
    ? [
        { pos: 1, name: nm(1, "I") },
        { pos: 0, name: nm(0, "0") },
        { pos: 2, name: nm(2, "II") },
      ]
    : [
        { pos: 0, name: nm(0, "0") },
        { pos: 1, name: nm(1, "I") },
      ];
}

export interface SelectorPole {
  kind: "no" | "nc" | "co";
  /** Positions (0, 1 = I, 2 = II; on a 4 position, 0 to 3 for 1 to 4) in which it's closed; for a changeover, those making 11–14. */
  closed: number[];
  /** A changeover's positions making 11–12. */
  closed12?: number[];
}

/** How many positions a selector of a kind has (v0.8 E363): Simulate's indexes 0 to n-1. */
export function positionCount(pos: SelectorPositions): number {
  return pos === "2" ? 2 : pos === "3" ? 3 : 4;
}

/**
 * The positions a pole is made in (v0.8 E363), kept as Simulate's indexes by commas (`0,2`): those its switch has,
 * once each, in order. Empty or none that fit: the default given.
 */
export function parseMade(v: unknown, pos: SelectorPositions, fallback: number[]): number[] {
  const n = positionCount(pos);
  const out = [...new Set(String(v ?? "").split(",").map((x) => x.trim()).filter((x) => /^\d$/.test(x)).map(Number))].filter((x) => x < n).sort((a, b) => a - b);
  return out.length ? out : fallback;
}

/** A pole's default (v0.8 E363): made in I (II for pole 2 of a 3 position), or in position k on a 4. */
export function madeDefault(pos: SelectorPositions, k: number): number[] {
  return pos === "4" ? [Math.min(3, k - 1)] : pos === "3" && k === 2 ? [2] : [1];
}

/** Each position's short code, by Simulate's index (v0.8 E363): 0 and I; I, 0 and II; 1 to 4. */
export function positionCode(pos: SelectorPositions, i: number): string {
  return pos === "4" ? String(i + 1) : ["0", "I", "II"][i] ?? "";
}

/** The code a pole is made in (v0.8 E363): *I*, *II*, *0 + II*. */
export function madeCode(pos: SelectorPositions, made: number[]): string {
  return made.map((i) => positionCode(pos, i)).join(" + ");
}

/** A selector's poles, as set up (v0.8 E363): each made in the positions its table says, normally closed where that's its rest (0, or 1). */
export function selectorPoles(el: Element): SelectorPole[] {
  const pos = selectorPositions(el);
  const n = Math.max(1, Math.min(4, typeof el.params.poles === "number" ? el.params.poles : 1));
  const out: SelectorPole[] = [];
  for (let i = 1; i <= n; i++) {
    const closed = parseMade(String(el.params.made ?? "").split(";")[i - 1], pos, madeDefault(pos, i));
    out.push({ kind: closed.includes(0) ? "nc" : "no", closed });
  }
  return out;
}

/** On a contact linked to a timer coil: switch with the coil itself, not after the delay. */
const instantParam: ParamDef = {
  key: "instant",
  label: "Instantaneous (not delayed by its timer)",
  type: "bool",
  default: false,
  // Only on a timer's contact (A36): anywhere else it isn't shown.
  when: (el, project) => !!project && el.links.some((id) => project.pages.some((pg) => pg.elements.some((m) => m.id === id && isTimerCoil(m)))),
  hideOff: true,
};

/** What works a contact no coil works (v0.7 E25). */
export const CONTACT_OPERATORS = ["pressure", "temperature", "level", "flow", "position"] as const;
export type ContactOperator = (typeof CONTACT_OPERATORS)[number];
export const OPERATOR_NAMES: Record<ContactOperator, string> = { pressure: "Pressure", temperature: "Temperature", level: "Level", flow: "Flow", position: "Position" };
/** What works this contact, if it's a switch worked by a quantity: never a contact linked to a coil. */
export function contactOperator(el: Element): ContactOperator | null {
  if (el.symbol !== "contact" || el.links.length) return null;
  const v = el.params.operatedBy;
  return (CONTACT_OPERATORS as readonly unknown[]).includes(v) ? (v as ContactOperator) : null;
}
/** A contact's name: "Contact NO", or "Pressure switch NO" when a quantity works it. */
export function contactName(el: Element): string {
  const op = contactOperator(el);
  const kind = contactKind(el);
  if (!op) return CONTACT_NAMES[kind];
  return `${OPERATOR_NAMES[op]} switch${kind === "co" ? ", changeover" : ` ${kind.toUpperCase()}`}`;
}

/**
 * A contact worked by a quantity (v0.7 E25), with the IEC 60617 mark for
 * what works it: a mechanical link from the blade to a box with the
 * quantity's letter (p pressure, θ temperature), a float (level), a box with
 * the flow arrow (flow); a position switch has the cam's mark on its blade.
 */
function operatedContact(el: Element, by: ContactOperator): ReturnType<SymbolDef["draw"]> {
  const kind = contactKind(el);
  const op = opOf(el);
  const mid: Vec = kind === "co" ? [noMidX(op), 0] : contactMid(kind === "nc", op);
  // The blade as drafted (v0.8 E171): its tag, label and box are placed from it, whatever state it's drawn in.
  const rest: Vec = kind === "co" ? [noMidX(false), 0] : contactMid(kind === "nc", false);
  const prims: Prim[] = [];
  let terminals: TerminalDef[];
  if (kind === "co") {
    prims.push(
      line([0, -HALF], [0, -FIX]),
      line([-2, -HALF], [-2, -FIX], [-0.9, -FIX]),
      line([0, FIX], [0, HALF]),
      op ? line([0, FIX], [-0.2, -FIX]) : line([0, FIX], [-1.1, -1.2]),
      term(0.45, TN_TOP, poleMarks(el, ["14", "11"])[0]),
      term(-2.45, TN_TOP, poleMarks(el, ["12", "11"])[0], "end"),
      term(0.45, TN_BOT, poleMarks(el, ["14", "11"])[1]),
      pivot(0, FIX),
    );
    terminals = [
      { name: "12", at: [-2, -HALF], dir: "up" },
      { name: "14", at: [0, -HALF], dir: "up" },
      { name: "11", at: [0, HALF], dir: "down" },
    ];
  } else {
    const c = contactTerms(kind === "nc" ? ["21", "22"] : ["13", "14"], el);
    prims.push(...(kind === "nc" ? ncContact(0, op) : noContact(0, op)), ...c.prims);
    terminals = c.terminals;
  }
  // The head, left of the contact; a changeover's NC fixed contact is at x = -2, so its head goes further out.
  const hx = kind === "co" ? -2.9 : -2.4;
  let left: number;
  if (by === "position") {
    // The cam's mark: a small V, its point on the blade.
    prims.push(line([mid[0] - 0.8, mid[1] - 0.5], mid, [mid[0] - 0.8, mid[1] + 0.5]));
    left = Math.min(rest[0] - 0.8, kind === "co" ? -2 : 0);
  } else {
    prims.push(dashed([hx, 0], mid));
    if (by === "level") {
      // The float on the end of the link.
      prims.push(circle(hx - 0.6, 0, 0.6));
      left = hx - 1.2;
    } else {
      const s = 1.6;
      prims.push(rect(hx - s, -s / 2, s, s));
      if (by === "flow") prims.push(line([hx - s + 0.3, 0], [hx - 0.3, 0]), { t: "poly", pts: [[hx - 0.3, 0], [hx - 0.75, -0.3], [hx - 0.75, 0.3]], fill: true });
      else prims.push({ ...text(hx - s / 2, 0.35, by === "pressure" ? "p" : "θ", DETAIL, "middle", "note"), block: true } as Prim);
      left = hx - s;
    }
  }
  // A changeover's tag drops below its 12, unless a head stands it out past it.
  const drop = kind === "co" && by === "position";
  prims.push(...tagAndLabel(left - 0.4, el).map((p) => (drop && p.t === "text" ? { ...p, at: [p.at[0], p.at[1] + CO_DROP] as Vec } : p)));
  return { prims, terminals, body: { x: left, y: -1.3, w: (kind === "nc" ? 1.4 : 0.1) - left, h: 2.3 } };
}

/** A contact's kind (v0.5 A36): one Contact part, normally open, normally closed or changeover. */
export type ContactKind = "no" | "nc" | "co";
export function contactKind(el: Element): ContactKind {
  const v = el.params.contact;
  return v === "nc" || v === "co" ? v : "no";
}
/** A coil's type (v0.5 A37): one Coil part, a relay, a contactor or a timer. */
export type CoilType = "relay" | "contactor" | "timer";
export function coilType(el: Element): CoilType {
  const v = el.params.type;
  return v === "contactor" || v === "timer" ? v : "relay";
}
export const isTimerCoil = (el: Element): boolean => el.symbol === "coil" && coilType(el) === "timer";

/**
 * A contact's printed marks, by terminal (v0.8 E75): the one place they're worked out, for the
 * contact's drawing, its coil's contact table and wherever a terminal is named in words (E83). The
 * terminal names stay 13/14, 21/22 and 11/12/14, whatever is printed. The pole (Renumber, DR-34)
 * gives the first digit; the second goes by its coil's type, as the devices in the field are
 * numbered. On a relay every pole is a changeover: normally open n1/n4, closed n1/n2, changeover
 * n1/n2/n4. On a contactor, dedicated contacts: open n3/n4, closed n1/n2, changeover n1/n2/n4. A
 * timer's timed contacts n5/n8, n5/n6 and n5/n6/n8; its instantaneous ones as a relay's. A contact
 * with no coil, as a contactor's. Unnumbered, a pole is 1, or 2 for a closed contact not timed.
 */
/** Parts whose terminal-role text is what's wired, and so still drawn (v0.8 E151). */
const MARKS_KEPT = new Set(["plant-view", "connector-block", "supply"]);

/**
 * A contact's pole (v0.8 E151): the one its terminals are on, as its marks are numbered (21, 22, 24 are pole 2),
 * set as it is now; unset, 1, or 2 for a normally closed contact not timed.
 */
export function contactPole(el: Element, timed: boolean): number {
  return num(el, "pole", 0, 0, 9) || (contactKind(el) === "nc" && !timed ? 2 : 1);
}

export function contactMarkMap(el: Element, coil: CoilType | undefined, timed: boolean): Record<string, string> {
  const kind = contactKind(el);
  const pole = contactPole(el, timed);
  const [o, c, co] = timed ? [[5, 8], [5, 6], [5, 6, 8]] : coil === "relay" || coil === "timer" ? [[1, 4], [1, 2], [1, 2, 4]] : [[3, 4], [1, 2], [1, 2, 4]];
  const m = (d: number) => `${pole}${d}`;
  if (kind === "nc") return { "21": m(c![0]!), "22": m(c![1]!) };
  if (kind === "co") return { "11": m(co![0]!), "12": m(co![1]!), "14": m(co![2]!) };
  return { "13": m(o![0]!), "14": m(o![1]!) };
}
/** How a contact's kind is named, in the legend and the contact table. */
export const CONTACT_NAMES: Record<ContactKind, string> = { no: "Contact NO", nc: "Contact NC", co: "Changeover contact" };
export const COIL_NAMES: Record<CoilType, string> = { relay: "Relay coil", contactor: "Contactor coil", timer: "Timer coil" };

/** A push button's poles, in order: true for NC. Files from before (`contact`: no, nc, both) are read the same way. */
export function pushPoles(el: Element): boolean[] {
  const n = Math.max(1, Math.min(4, typeof el.params.poles === "number" ? el.params.poles : 1));
  return Array.from({ length: n }, (_, i) => String(el.params[`pole${i + 1}`] ?? ((i + 1) % 2 ? "no" : "nc")) === "nc");
}

/** The positions a switch's pole is made in, by their code, beside it (v0.8 E363): where a terminal number would be. */
function poleCode(x: number, code: string, nc = false): Prim {
  // Clear of a closed contact's fixed contact, which reaches right at its top.
  return { ...text(x + (nc ? 1.35 : 0.45), TN_TOP - 0.2, code, DETAIL, "start", "xref"), stay: true } as Prim;
}

/** Push-button head on the left at x = hx. */
function pushHead(hx: number): Prim[] {
  return [line([hx - 0.4, -0.8], [hx, -0.8], [hx, 0.8], [hx - 0.4, 0.8])];
}
/** Turn (selector) head. */
function turnHead(hx: number): Prim[] {
  return [line([hx - 0.45, -0.8], [hx, -0.8], [hx, 0.8], [hx + 0.45, 0.8])];
}
/**
 * Emergency stop head (v0.7 E24): the mushroom, a half disc on the end of
 * its stem, and the latch's notch on the stem, as it stays in when pressed.
 */
function estopHead(hx: number): Prim[] {
  return [
    { t: "arc", from: [hx - 0.35, 1.1], to: [hx - 0.35, -1.1], r: 1.1, sweep: 1 },
    line([hx - 0.35, -1.1], [hx - 0.35, 1.1]),
    line([hx + 0.25, -0.35], [hx + 0.55, 0], [hx + 0.25, 0.35]),
  ];
}
/** Key head: a small key bow and bit. */
function keyHead(hx: number): Prim[] {
  return [circle(hx - 0.55, 0, 0.45), line([hx - 0.1, 0], [hx, 0])];
}


/** What a timer does. `wave` is a small sketch of its output for the coil's function box. */
export interface TimerFunction {
  value: string;
  label: string;
  short: string;
  wave?: Vec[];
}

export const TIMER_FUNCTIONS: TimerFunction[] = [
  // Names and shorthand as IEC 61131-3 where it has them (TON, TOF, TP).
  { value: "on", label: "TON: on-delay", short: "TON" },
  { value: "off", label: "TOF: off-delay", short: "TOF" },
  { value: "on-off", label: "TON+TOF: on- and off-delay", short: "TON/TOF" },
  {
    value: "interval",
    label: "TP: pulse / interval (on for the time when energised)",
    short: "TP",
    wave: [[0, 0.8], [0.25, 0.8], [0.25, -0.8], [0.75, -0.8], [0.75, 0.8], [1, 0.8]],
  },
  {
    value: "flash-on",
    label: "Flasher, ON first (cyclic)",
    short: "FLASH",
    wave: [[0, 0.8], [0, -0.8], [0.33, -0.8], [0.33, 0.8], [0.67, 0.8], [0.67, -0.8], [1, -0.8]],
  },
  {
    value: "flash-off",
    label: "Flasher, OFF first (cyclic)",
    short: "FLASH OFF-1st",
    wave: [[0, 0.8], [0.33, 0.8], [0.33, -0.8], [0.67, -0.8], [0.67, 0.8], [1, 0.8]],
  },
];

export function timerFunction(el: Element): TimerFunction {
  const v = str(el, "mode", "on");
  return TIMER_FUNCTIONS.find((f) => f.value === v) ?? TIMER_FUNCTIONS[0]!;
}

/**
 * Indicator colours: IEC 60757 two-letter codes, first letter capital; least severe first, the most used, each with what
 * it's for (v0.9 E608, ruled 29 Dec 2026, 01:18: red first before), shown faint after its name.
 */
export const LAMP_COLOURS = [
  { code: "Wh", name: "white", use: "neutral, general information" },
  { code: "Gn", name: "green", use: "normal, safe" },
  { code: "Bu", name: "blue", use: "mandatory action" },
  { code: "Ye", name: "yellow", use: "warning, abnormal" },
  { code: "Rd", name: "red", use: "danger, emergency" },
];
/** What a lamp's colours are for, in their order (v0.9 E608): a lamp's *Colour* row's hint, and a lamp device's. */
export const LAMP_COLOUR_USES = `Least severe first: ${LAMP_COLOURS.map((c) => `${c.name}, ${c.use}`).join("; ")}.`;

/** Marker colours for highlights: translucent, so the drawing under them still reads (and prints). */
export const HIGHLIGHT_COLOURS = [
  { value: "yellow", label: "Yellow", css: "rgba(255, 221, 0, 0.45)" },
  { value: "green", label: "Green", css: "rgba(80, 210, 90, 0.38)" },
  { value: "pink", label: "Pink", css: "rgba(255, 105, 180, 0.35)" },
  { value: "blue", label: "Blue", css: "rgba(80, 170, 255, 0.35)" },
];

/** Points kept in a part's params ("x,y x,y"), relative to its origin. */
export function parsePoints(s: string): Vec[] {
  const out: Vec[] = [];
  for (const bit of s.trim().split(/\s+/)) {
    const [a, b] = bit.split(",").map(Number);
    if (Number.isFinite(a) && Number.isFinite(b)) out.push([a!, b!]);
  }
  return out;
}

export const formatPoints = (pts: Vec[]) => pts.map((p) => `${Math.round(p[0] * 2) / 2},${Math.round(p[1] * 2) / 2}`).join(" ");

/** Parts drawn through points (arrow, polygon): their corners on the sheet, the origin first. */
export function partPoints(el: Pick<Element, "symbol" | "pos" | "params">): Vec[] | null {
  if (el.symbol !== "arrow" && el.symbol !== "polygon") return null;
  const rel = parsePoints(typeof el.params.pts === "string" ? el.params.pts : "");
  return [[...el.pos] as Vec, ...(el.symbol === "arrow" ? rel.slice(0, 1) : rel).map((p): Vec => [el.pos[0] + p[0], el.pos[1] + p[1]])];
}

// ---------------------------------------------------------------------------
// The library

const SYMBOLS: SymbolDef[] = [
  {
    id: "contact",
    flips: (el) => contactKind(el) === "co",
    name: "Contact",
    group: "Contacts",
    palette: true,
    noRotate: true,
    params: [
      {
        key: "contact",
        label: "Contact",
        type: "select",
        options: [
          { value: "no", label: "Normally open (13-14)" },
          { value: "nc", label: "Normally closed (21-22)" },
          { value: "co", label: "Changeover (11-12/14)" },
        ],
        default: "no",
        // Driven by a selector, its positions say it (v0.8 E363): *Made in* sets it.
        hideOff: (el) => typeof el.params.made === "string",
      },
      instantParam,
      // A switch in the panel worked by a quantity (v0.7 E25): only on a contact no coil works.
      {
        key: "operatedBy",
        label: "Operated by",
        type: "select",
        options: [{ value: "none", label: "Nothing" }, ...CONTACT_OPERATORS.map((o) => ({ value: o, label: OPERATOR_NAMES[o] }))],
        default: "none",
        when: (el) => !el.links.length,
        hideOff: true,
      },
    ],
    // Unlinked, a contact is R, or lettered by what works it, TS, PS, FS, LS or AS (v0.7 E25, v0.9 E288); linked, it takes its coil's tag (A36).
    kind: (el) => (contactOperator(el) ? "sensing" : "relay"),
    draw(el, t) {
      const worked = contactOperator(el);
      if (worked) return operatedContact(el, worked);
      switch (contactKind(el)) {
        case "nc": {
          const timed = t?.timed;
          const mk = contactMarkMap(el, t?.coil, !!timed);
          const c = contactTerms([mk["21"]!, mk["22"]!], undefined, ["21", "22"]);
          return {
            prims: [...ncContact(0, opOf(el)), ...(timed ? timingMark(contactMid(true, opOf(el)), -2.1, timed) : []), ...c.prims, ...tagAndLabel(timed ? (timed === "on-off" ? -4.1 : -3.2) : -0.8, el), ...(t?.code ? [poleCode(0, t.code, true)] : [])],
            terminals: c.terminals,
            body: { x: timed ? (timed === "on-off" ? -3.6 : -2.7) : -0.1, y: -1.3, w: timed ? (timed === "on-off" ? 5.0 : 4.1) : 1.5, h: 2.3 },
          };
        }
        case "co": {
          const timed = t?.timed;
          // Printed marks (v0.8 E75): common, NC and NO, numbered as the coil's kind of device is.
          const mk = contactMarkMap(el, t?.coil, !!timed);
          return {
            prims: [
              line([0, -HALF], [0, -FIX]),
              line([-2, -HALF], [-2, -FIX], [-0.9, -FIX]),
              line([0, FIX], [0, HALF]),
              opOf(el) ? line([0, FIX], NO_TIP_OP) : line([0, FIX], [-1.1, -1.2]),
              // The timing mark goes out past the NC fixed contact.
              ...(timed ? timingMark([noMidX(opOf(el)), 0], -3.2, timed) : []),
              term(0.45, TN_TOP, mk["14"]!),
              term(-2.45, TN_TOP, mk["12"]!, "end"),
              term(0.45, TN_BOT, mk["11"]!),
              pivot(0, FIX),
              ...tagAndLabel(timed ? -4.2 : -2.6, el).map((p) => (p.t === "text" ? { ...p, at: [p.at[0], p.at[1] + CO_DROP] as Vec } : p)),
            ],
            terminals: [
              { name: "12", at: [-2, -HALF], dir: "up" },
              { name: "14", at: [0, -HALF], dir: "up" },
              { name: "11", at: [0, HALF], dir: "down" },
            ],
            body: { x: timed ? -3.8 : -2, y: -1.3, w: timed ? 3.9 : 2.1, h: 2.3 },
          };
        }
        default: {
          const timed = t?.timed;
          const mk = contactMarkMap(el, t?.coil, !!timed);
          const c = contactTerms([mk["13"]!, mk["14"]!], undefined, ["13", "14"]);
          return {
            // On- and off-delay draws two arcs, reaching 0.9 further out: the tag stands clear of it.
            prims: [...noContact(0, opOf(el)), ...(timed ? timingMark(contactMid(false, opOf(el)), -2.1, timed) : []), ...c.prims, ...tagAndLabel(timed ? (timed === "on-off" ? -4.1 : -3.2) : -1.9, el), ...(t?.code ? [poleCode(0, t.code)] : [])],
            terminals: c.terminals,
            body: { x: timed ? (timed === "on-off" ? -3.6 : -2.7) : -1.3, y: -1.25, w: timed ? (timed === "on-off" ? 3.7 : 2.8) : 1.4, h: 2.25 },
          };
        }
      }
    },
  },
  {
    id: "pushbutton",
    name: "Push button",
    group: "Operators",
    palette: true,
    noRotate: true,
    params: [
      // Poles worked by the one head, each NO or NC, numbered by pole like a selector's: NO k3/k4, NC k1/k2 (v0.2.1 note 24).
      { key: "poles", label: "Poles", type: "number", min: 1, max: 4, default: 1 },
      ...[1, 2, 3, 4].map(
        (k): ParamDef => ({
          key: `pole${k}`,
          label: `Pole ${k}`,
          type: "select",
          default: k % 2 ? "no" : "nc",
          options: [
            { value: "no", label: `NO (${k}3/${k}4)` },
            { value: "nc", label: `NC (${k}1/${k}2)` },
          ],
          when: (el) => num(el, "poles", 1, 1, 4) >= k,
          fixed: "–",
        }),
      ),
      // Its head (v0.7 E24): an emergency stop stays in when pressed, as a key does once turned.
      {
        key: "head",
        label: "Head",
        type: "select",
        default: "push",
        options: [
          { value: "push", label: "Push" },
          { value: "estop", label: "Emergency stop" },
          { value: "key", label: "Key" },
        ],
      },
    ],
    kind: () => "pushButton",
    draw(el) {
      const op = opOf(el);
      const poles = pushPoles(el);
      const prims: Prim[] = [];
      const terminals: TerminalDef[] = [];
      let lastMid: Vec = NO_MID;
      poles.forEach((nc, i) => {
        const x = i * 3;
        const k = i + 1;
        if (nc) {
          prims.push(...ncContact(x, op), term(x + 0.45, TN_TOP, `${k}1`), term(x + 0.45, TN_BOT, `${k}2`));
          terminals.push({ name: `${k}1`, at: [x, -HALF], dir: "up" }, { name: `${k}2`, at: [x, HALF], dir: "down" });
          lastMid = [x + ncMidX(op), 0];
        } else {
          prims.push(...noContact(x, op), term(x + 0.45, TN_TOP, `${k}3`), term(x + 0.45, TN_BOT, `${k}4`));
          terminals.push({ name: `${k}3`, at: [x, -HALF], dir: "up" }, { name: `${k}4`, at: [x, HALF], dir: "down" });
          lastMid = [x + noMidX(op), 0];
        }
      });
      const head = str(el, "head", "push");
      const drawn = head === "estop" ? estopHead(-2.4) : head === "key" ? keyHead(-2.4) : pushHead(-2.4);
      // The tag stands clear of the head (v0.8 E95): left of an emergency stop's mushroom and a key's bow.
      const left = head === "estop" ? -3.95 : head === "key" ? -3.5 : -2.8;
      prims.push(dashed([-2.4, 0], lastMid), ...drawn, ...tagAndLabel(left - 0.4, el));
      return { prims, terminals, body: { x: left, y: -1.3, w: (poles.length - 1) * 3 + 1.4 - left, h: 2.3 } };
    },
  },
  {
    id: "selector",
    flips: (el) => selectorChangeover(el),
    name: "Selector",
    group: "Operators",
    palette: true,
    noRotate: true,
    params: [
      {
        key: "positions",
        label: "Positions",
        type: "select",
        options: [
          { value: "2", label: "2 position (0–I)" },
          { value: "3", label: "3 position (I–0–II)" },
          { value: "4", label: "4 position (1–2–3–4)" },
        ],
        default: "2",
      },
      { key: "poles", label: "Poles", type: "number", min: 1, max: 4, default: 1 },
      // Its poles' positions (v0.8 E363), set in the positions table in Properties: a pole's Simulate indexes by commas,
      // the poles by semicolons, `1;0,2`.
      { key: "made", label: "Positions table", type: "text", default: "", hidden: true },
      // Its positions table on the sheet (v0.8 E363): ticked to start where it has more than two positions.
      { key: "table", label: "Positions table on the sheet", type: "bool", default: false },
      // Its head (v0.7 E24): a knob, or a key. Only the picture changes.
      {
        key: "head",
        label: "Head",
        type: "select",
        default: "knob",
        options: [
          { value: "knob", label: "Knob" },
          { value: "key", label: "Key" },
        ],
      },
      // What each position is called, drawn as the legend under the head (v0.2.1 note 23).
      { key: "pos1", label: "Position 1 (I)", type: "text", default: "", placeholder: "e.g. SUPPLY 1" },
      { key: "pos0", label: "Off / mid position (0)", type: "text", default: "", placeholder: "e.g. OFF", when: (el) => selectorPositions(el) !== "4", hideOff: true },
      { key: "pos2", label: "Position 2 (II)", type: "text", default: "", placeholder: "e.g. SUPPLY 2", when: (el) => selectorPositions(el) !== "2", hideOff: true },
      { key: "pos3", label: "Position 3", type: "text", default: "", when: (el) => selectorPositions(el) === "4", hideOff: true },
      { key: "pos4", label: "Position 4", type: "text", default: "", when: (el) => selectorPositions(el) === "4", hideOff: true },
    ],
    kind: () => "selector",
    draw(el, t) {
      const key = str(el, "head", "knob") === "key";
      const three = selectorPositions(el) === "3";
      // In Simulate: the position it's in. Each pole is drawn from the positions it's set to (A42).
      const at = typeof el.params.__pos === "number" ? el.params.__pos : null;
      const closedNow = (p: SelectorPole) => at !== null && p.closed.includes(at);
      const poles = selectorPoles(el);
      const prims: Prim[] = [];
      const terminals: TerminalDef[] = [];
      // Poles 3 units apart; a changeover takes 2 more on its left for its NC side.
      let x = 0;
      let lastMid: Vec = NO_MID;
      poles.forEach((p, i) => {
        if (i > 0) x += 3 + (p.kind === "co" ? 2 : 0);
        const k = i + 1;
        if (p.kind === "co" && three) {
          // A common in the middle under a contact either side: I side left, II side right; open in 0.
          const t = changeoverTerms(k, true);
          const blade = at === 1 ? [x - 1.85, -1.05] : at === 2 ? [x - 0.15, -1.05] : [x - 1, -0.8];
          prims.push(
            line([x - 2, -HALF], [x - 2, -FIX], [x - 1.55, -FIX]),
            line([x, -HALF], [x, -FIX], [x - 0.45, -FIX]),
            line([x - 1, HALF], [x - 1, FIX]),
            line([x - 1, FIX], blade as Vec),
            term(x - 2.45, TN_TOP, t.first, "end"),
            term(x + 0.45, TN_TOP, t.second),
            term(x - 0.55, TN_BOT, t.com),
            pivot(x - 1, FIX),
          );
          terminals.push(
            { name: t.first, at: [x - 2, -HALF], dir: "up" },
            { name: t.second, at: [x, -HALF], dir: "up" },
            { name: t.com, at: [x - 1, HALF], dir: "down" },
          );
          lastMid = [x - 1 + bladeX([blade[0] - (x - 1), blade[1]] as Vec), 0];
        } else if (p.kind === "co") {
          prims.push(
            line([x, -HALF], [x, -FIX]),
            line([x - 2, -HALF], [x - 2, -FIX], [x - 0.9, -FIX]),
            line([x, FIX], [x, HALF]),
            closedNow(p) ? line([x, FIX], [x - 0.2, -FIX]) : line([x, FIX], [x - 1.1, -1.2]),
            term(x + 0.45, TN_TOP, `${k}4`),
            term(x - 2.45, TN_TOP, `${k}2`, "end"),
            term(x + 0.45, TN_BOT, `${k}1`),
            pivot(x, FIX),
          );
          terminals.push(
            { name: `${k}2`, at: [x - 2, -HALF], dir: "up" },
            { name: `${k}4`, at: [x, -HALF], dir: "up" },
            { name: `${k}1`, at: [x, HALF], dir: "down" },
          );
          lastMid = closedNow(p) ? [x + noMidX(true), 0] : [x - 0.55, -0.1];
        } else if (p.kind === "nc") {
          // Drawn closed at rest; open in the positions that open it.
          const opened = at !== null && !closedNow(p);
          prims.push(...ncContact(x, opened), term(x + 0.45, TN_TOP, `${k}1`), term(x + 0.45, TN_BOT, `${k}2`), poleCode(x, madeCode(selectorPositions(el), p.closed), true));
          terminals.push({ name: `${k}1`, at: [x, -HALF], dir: "up" }, { name: `${k}2`, at: [x, HALF], dir: "down" });
          lastMid = [x + ncMidX(opened), 0];
        } else {
          prims.push(...noContact(x, closedNow(p)), term(x + 0.45, TN_TOP, `${k}3`), term(x + 0.45, TN_BOT, `${k}4`), poleCode(x, madeCode(selectorPositions(el), p.closed)));
          terminals.push({ name: `${k}3`, at: [x, -HALF], dir: "up" }, { name: `${k}4`, at: [x, HALF], dir: "down" });
          lastMid = [x + noMidX(closedNow(p)), 0];
        }
      });
      // The head on the left, clear of a first changeover's NC side; the legend under it,
      // away from the terminal numbers.
      const hx = poles[0]?.kind === "co" ? -4.4 : -2.4;
      prims.push(dashed([hx, 0], lastMid), ...(key ? keyHead(hx) : turnHead(hx)));
      // The legend (v0.8 E363): what the poles' codes are, in order, each with its name where it has one
      // (*I HAND · 0 OFF · II AUTO*), the one it's in boxed in Simulate.
      const pos = selectorPositions(el);
      const names = selectorNames(el).map((n) => {
        const code = positionCode(pos, n.pos);
        return { pos: n.pos, name: n.name && n.name !== code ? `${code} ${n.name}` : code };
      });
      const dash = " · ";
      const widths = names.map((n) => textWidth(n.name, DETAIL));
      const total = widths.reduce((a, b) => a + b, 0) + textWidth(dash, DETAIL) * (names.length - 1);
      // Ends just right of the head and runs left, under the tag and label, clear of the poles and their numbers: under
      // the label's last line, where it's on more than one and hasn't been moved by hand (v0.9 E900).
      const aside = !!el.labelAt && !!(el.labelAt[0] || el.labelAt[1]);
      const ly = 2.6 + (aside ? 0 : labelRows(el, t?.label ?? el.label, DETAIL).length - 1) * DETAIL * LINE;
      let lx = hx + 0.3 - total;
      names.forEach((n, i) => {
        if (i) {
          const gap = textWidth(dash, DETAIL);
          prims.push({ ...text(lx + gap / 2, ly, "·", DETAIL, "middle", "note"), stay: true } as Prim);
          lx += gap;
        }
        const tp: Prim = { ...text(lx, ly, n.name, DETAIL, "start", "note"), stay: true, ...(at === n.pos ? { bold: true } : {}) } as Prim;
        prims.push(tp);
        if (at === n.pos) prims.push({ ...rect(lx - 0.25, ly - DETAIL * CAP_HEIGHT - 0.3, widths[i]! + 0.5, DETAIL * CAP_HEIGHT + 0.6), stay: true } as Prim);
        lx += widths[i]!;
      });
      prims.push(...tagAndLabel(hx - 1.6, el));
      return { prims, terminals, body: { x: hx - 0.5, y: -1.3, w: x - hx + 1.9, h: 2.3 } };
    },
  },
  {
    id: "isolator",
    name: "Isolator / MCB / contactor",
    group: "Protection",
    palette: true,
    noRotate: true,
    params: [
      {
        key: "function",
        label: "Function",
        type: "select",
        default: "isolator",
        options: [
          { value: "isolator", label: "Isolator / switch-disconnector (Q), hand operated" },
          { value: "contactor", label: "Contactor main contacts (C), coil operated" },
          { value: "breaker", label: "Circuit breaker / MCB (F)" },
          { value: "rcd", label: "RCD / RCBO (F): a breaker with the residual current mark" },
          // A motor starter's protection (v0.7 E23).
          { value: "overload", label: "Overload relay (F)" },
          { value: "mpcb", label: "Motor protection breaker (Q)" },
        ],
      },
      // An overload relay's setting, printed beside it (v0.7 E23).
      // A Rating for every function (v0.8 E107), an overload relay's its Setting: typed text, printed and dragged by
      // itself. With a device that has a rated current, it's greyed and the device's prints.
      {
        key: "rating",
        label: "Rating",
        labelFor: (el) => (str(el, "function", "isolator") === "overload" ? "Setting" : "Rating"),
        type: "text",
        default: "",
        placeholder: "e.g. 6A",
        placeholderFor: (el) => (str(el, "function", "isolator") === "overload" ? "e.g. 2.5 to 4 A" : "e.g. 6A"),
        when: (el, project) => !project || !ratedByDevice(project, el),
        fixed: "From its device",
      },
      { key: "poles", label: "Main poles", type: "number", min: 1, max: 4, default: 3 },
      // A contactor's last so many main poles made with its coil off (v0.8 E369): R1-R2, R3-R4.
      {
        key: "mainNc",
        label: "Normally closed main poles",
        type: "number",
        min: 0,
        max: 4,
        default: 0,
        when: (el) => str(el, "function", "isolator") === "contactor",
      },
      { key: "aux", label: "Auxiliary poles NO", type: "number", min: 0, max: 3, default: 0 },
      { key: "auxNc", label: "Auxiliary poles NC", type: "number", min: 0, max: 3, default: 0 },
      {
        key: "operator",
        label: "Operator",
        type: "select",
        default: "turn",
        options: [
          { value: "turn", label: "Rotary handle" },
          { value: "door", label: "Door handle (door interlocked)" },
          { value: "key", label: "Key" },
        ],
        when: (el) => str(el, "function", "isolator") === "isolator",
        fixed: "none",
      },
    ],
    kind: (el) => {
      const f = str(el, "function", "isolator");
      // An overload relay is F; a motor protection breaker, a breaker that switches, Q (v0.7 E23); a contactor's main contacts C (v0.9 E288).
      return f === "contactor" ? "contactor" : f === "breaker" || f === "rcd" || f === "overload" ? "breaker" : "isolator";
    },
    draw(el, t) {
      const fn = str(el, "function", "isolator");
      const poles = num(el, "poles", 3, 1, 4);
      const gap = 3;
      const prims: Prim[] = [];
      const terminals: TerminalDef[] = [];
      const mains = mainPoles(el);
      for (let i = 0; i < poles; i++) {
        const x = i * gap;
        const { a, b, nc } = mains[i]!;
        // An overload relay's pole (v0.7 E23): the lead through its heater, the thermal mark in
        // the box. It has no contact of its own: tripped, it's its auxiliaries that change.
        if (fn === "overload") {
          const tripped = opOf(el);
          prims.push(
            // The box keeps its size (v0.8 E95): the leads shorten and the numbers stand aside of it.
            line([x, -HALF], [x, -0.5], [x - 0.45, -0.5], [x - 0.45, 0.5], [x, 0.5], [x, HALF]),
            rect(x - 0.9, -1.3, 1.8, 2.6),
            ...(tripped ? [line([x - 1.1, -1.5], [x + 1.1, 1.5])] : []),
            term(x + 1.15, TN_TOP, a),
            term(x + 1.15, TN_BOT, b),
          );
          terminals.push({ name: a, at: [x, -HALF], dir: "up" }, { name: b, at: [x, HALF], dir: "down" });
          continue;
        }
        // A contactor's normally closed main pole (v0.8 E369): drawn as one, its fixed contact's arc kept.
        prims.push(...(nc ? ncContact(x, opOf(el)) : noContact(x, opOf(el))));
        // A motor protection breaker (v0.7 E23): a breaker with the thermal mark on its pole.
        if (fn === "mpcb") prims.push(...thermalMark(x + 1.05, 0.9));
        if (fn === "isolator") prims.push(line([x - 0.5, -FIX], [x + 0.5, -FIX]));
        // IEC contactor function: a small arc at the fixed contact.
        if (fn === "contactor") prims.push({ t: "arc", from: [x, -FIX], to: [x, -FIX + 1], r: 0.5, sweep: 1 });
        // Circuit breaker function: a cross at the fixed contact; its number stands aside of it (v0.8 E95).
        const crossed = fn === "breaker" || fn === "rcd" || fn === "mpcb";
        if (crossed) prims.push(line([x - 0.4, -FIX - 0.4], [x + 0.4, -FIX + 0.4]), line([x - 0.4, -FIX + 0.4], [x + 0.4, -FIX - 0.4]));
        prims.push(term(x + (crossed ? 0.75 : 0.45), TN_TOP, a), term(x + 0.45, TN_BOT, b));
        terminals.push({ name: a, at: [x, -HALF], dir: "up" }, { name: b, at: [x, HALF], dir: "down" });
      }
      const operated = opOf(el);
      let lastX = (poles - 1) * gap;
      // The link runs to the last pole's blade, where a normally closed one is drawn (v0.8 E369).
      let lastMid = lastX + (mains[poles - 1]?.nc ? ncMidX(operated) : noMidX(operated));
      for (const [i, p] of isolatorAux(el).entries()) {
        const x = (poles + i) * gap + 1;
        prims.push(...(p.nc ? ncContact(x, operated) : noContact(x, operated)), term(x + 0.45, TN_TOP, p.a), term(x + 0.45, TN_BOT, p.b));
        terminals.push({ name: p.a, at: [x, -HALF], dir: "up" }, { name: p.b, at: [x, HALF], dir: "down" });
        lastX = x;
        lastMid = x + (p.nc ? ncMidX(operated) : noMidX(operated));
      }
      // An RCD (v0.4.x M1): the residual current mark, a core round every pole at the foot of its
      // blade, flatter, clear of the numbers under it (v0.8 E95).
      const ry = 0.95;
      if (fn === "rcd") prims.push({ t: "ellipse", c: [((poles - 1) * gap) / 2, ry], rx: ((poles - 1) * gap) / 2 + 0.8, ry: 0.25 }, dashed([(poles - 1) * gap + 0.8, ry], [lastMid + 0.6, ry], [lastMid + 0.6, 0]));
      // Only a switch-disconnector has a handle of its own; a contactor is worked by its coil.
      // Every isolator has a handle (A47): an operator that isn't one of the three is drawn as rotary.
      const set = str(el, "operator", "turn");
      const op = fn === "isolator" ? (set === "door" || set === "key" ? set : "turn") : "none";
      const hx = -2.4;
      // An overload relay has no operator: its auxiliaries are linked to its heaters.
      if (fn === "overload") {
        if (isolatorAux(el).length) prims.push(dashed([0.9, 0], [lastMid, 0]));
        const rating = str(el, "rating", "");
        if (rating) prims.push(ratingText(lastX + 1.2, 0.45, rating));
        prims.push(...tagAndLabel(-1.6, el));
        return { prims, terminals, body: { x: -0.9, y: -1.5, w: lastX + 2.3, h: 3.0 } };
      }
      // Its rating (v0.8 E107): its device's where it has a rated current, else what's typed; right of its last pole.
      const rating = t?.rating ?? str(el, "rating", "");
      if (rating) prims.push(ratingText(lastX + 1.2, 0.45, rating));
      prims.push(dashed([op === "none" ? noMidX(operated) : hx, 0], [lastMid, 0]));
      if (op === "turn" || op === "door") prims.push(...turnHead(hx));
      // A door handle: the rotary head coupled through the door (a short bar across the shaft).
      if (op === "door") prims.push(line([hx + 0.6, -0.7], [hx + 0.6, 0.7]));
      if (op === "key") prims.push(...keyHead(hx));
      prims.push(...tagAndLabel(op === "none" ? -1.6 : -3.2, el, t));
      return { prims, terminals, body: { x: op === "none" ? -1.3 : -2.9, y: -1.3, w: lastX + (op === "none" ? 2.7 : 4.3), h: 2.3 } };
    },
  },
  {
    id: "fuse",
    name: "Fuse",
    group: "Protection",
    palette: true,
    noRotate: true,
    params: [
      { key: "poles", label: "Poles", type: "number", min: 1, max: 4, default: 1 },
      { key: "rating", label: "Rating", type: "text", default: "", placeholder: "e.g. 2A", when: (el, project) => !project || !ratedByDevice(project, el), fixed: "From its device" },
    ],
    kind: () => "fuse",
    draw(el, t) {
      const rating = t?.rating ?? str(el, "rating", "");
      const poles = num(el, "poles", 1, 1, 4);
      const prims: Prim[] = [];
      const terminals: TerminalDef[] = [];
      for (let i = 0; i < poles; i++) {
        const x = i * 3;
        // One pole keeps the plain 1/2 marking; a carrier is 1/2, 3/4, 5/6…
        const a = String(2 * i + 1);
        const b = String(2 * i + 2);
        // Blown (simulating): the link is broken inside the carrier and crossed out.
        const blown = opOf(el);
        prims.push(
          ...(blown
            ? [line([x, -HALF], [x, -0.7]), line([x, 0.7], [x, HALF]), line([x - 0.6, -1.6], [x + 0.6, 1.6]), line([x + 0.6, -1.6], [x - 0.6, 1.6])]
            : [line([x, -HALF], [x, HALF])]),
          // The carrier keeps its size (v0.8 E95): the leads shorten and the numbers stand aside of it.
          rect(x - 0.6, -1.6, 1.2, 3.2),
          term(x + 0.85, TN_TOP, a),
          term(x + 0.85, TN_BOT, b),
        );
        terminals.push({ name: a, at: [x, -HALF], dir: "up" }, { name: b, at: [x, HALF], dir: "down" });
      }
      if (poles > 1) prims.push(dashed([0.6, 0], [(poles - 1) * 3 - 0.6, 0]));
      if (rating) prims.push(ratingText((poles - 1) * 3 + 1, 0.45, rating));
      prims.push(...tagAndLabel(-1.2, el));
      return { prims, terminals, body: { x: -0.6, y: -1.6, w: (poles - 1) * 3 + 1.2, h: 3.2 } };
    },
  },
  {
    id: "coil",
    name: "Coil",
    group: "Coils",
    palette: true,
    noRotate: true,
    params: [
      {
        key: "type",
        label: "Type",
        type: "select",
        options: [
          { value: "relay", label: "Relay (R)" },
          { value: "contactor", label: "Contactor (C)" },
          { value: "timer", label: "Timer (T)" },
        ],
        default: "relay",
      },
      // A timer's settings show only on a timer (A37).
      {
        key: "mode",
        label: "Function",
        type: "select",
        options: TIMER_FUNCTIONS.map((f) => ({ value: f.value, label: f.label })),
        default: "on",
        when: isTimerCoil,
        hideOff: true,
      },
      {
        key: "time",
        label: "Time",
        type: "text",
        default: "",
        placeholder: "e.g. 5s, 1.5s, 2min",
        help: "A number and a unit: 500ms, 5s, 1.5s, 2min (or 2m). Decimals are fine; a number on its own is seconds.",
        when: isTimerCoil,
        hideOff: true,
      },
      { key: "code", label: "Maker's function code", type: "text", default: "", placeholder: "e.g. A", when: isTimerCoil, hideOff: true },
    ],
    // Tags follow the type: K for a relay or a timer, Q for a contactor (A37).
    kind: (el) => coilType(el),
    draw(el, t) {
      if (coilType(el) === "timer") {
          const mode = timerFunction(el);
          const time = str(el, "time", "");
          const code = str(el, "code", "");
          // Function mark in a box on the left of the coil (IEC 60617 for the two delays), against its wider box (v0.8 E136).
          const bx = -COIL_W / 2 - 1.2;
          const mark: Prim[] = [rect(bx, -1.1, 1.2, 2.2, mode.value === "off")];
          if (mode.value === "on") mark.push(line([bx, -1.1], [bx + 1.2, 1.1]), line([bx, 1.1], [bx + 1.2, -1.1]));
          if (mode.value === "on-off") mark.push(line([bx, -1.1], [bx + 1.2, 1.1]), { t: "poly", pts: [[bx, 1.1], [bx + 1.2, 1.1], [bx + 1.2, -1.1]], fill: true });
          if (mode.wave) mark.push(line(...mode.wave.map(([x, y]) => [bx + 0.15 + x * 0.9, y * 0.7] as Vec)));
          // What it does, under the tag: the function (with the maker's code) and the time.
          const fn = [mode.short, time, code ? `(${code})` : ""].filter(Boolean).join(" ");
          const tx = bx - 0.5;
          // What it does is a text of its own (v0.8 E368), dragged by itself as a rating is (`ratingAt`). Left where
          // it's put by default, it sits under the label's last line however many lines the label wraps to, and keeps
          // under it when the label is moved by hand; moved by hand itself, it stays where it was put.
          const width = typeof el.params.labelWidth === "number" && el.params.labelWidth > 0 ? el.params.labelWidth : 0;
          const lines = !el.label ? 0 : width ? wrapText(el.label, DETAIL, width).length : el.label.split("\n").length;
          const [lx, ly] = !el.ratingAt && el.labelAt ? el.labelAt : [0, 0];
          const prims: Prim[] = [
            ...coilBox(),
            ...mark,
            ...(el.label ? [text(tx, 0.5, "{label}", DETAIL, "end", "label")] : []),
            { ...(text(tx + lx, 0.5 + lines * DETAIL * 1.25 + ly, fn, DETAIL, "end", "note") as Extract<Prim, { t: "text" }>), rating: true },
          ];
          return { prims, terminals: vterms("A1", "A2"), body: { x: bx, y: -COIL_H / 2, w: COIL_W / 2 - bx, h: COIL_H } };
      }
      // Its label beside the box, the cross-reference under it: one block, dragged as a part's label is.
      const lx = -COIL_W / 2 - 0.5;
      return {
        prims: [
          ...coilBox(),
          ...(el.label ? [text(lx, 0.5, "{label}", DETAIL, "end", "label")] : []),
          { ...(text(lx, el.label ? 1.75 : 0.5, "{xref}", DETAIL, "end", "xref") as Extract<Prim, { t: "text" }>), block: true },
        ],
        terminals: vterms("A1", "A2"),
        body: { x: -COIL_W / 2, y: -COIL_H / 2, w: COIL_W, h: COIL_H },
      };
    },
  },
  {
    id: "lamp",
    name: "Indicator lamp",
    group: "Loads",
    palette: true,
    noRotate: true,
    params: [
      {
        key: "colour",
        label: "Colour",
        type: "select",
        // Every lamp has a colour; white covers a clear lens (4). Least severe first, each with what it's for (v0.9 E608).
        options: LAMP_COLOURS.map((c) => ({ value: c.code, label: `${c.code} ${c.name}`, says: c.use })),
        default: "Wh",
        help: LAMP_COLOUR_USES,
      },
      { key: "testPin", label: "Test terminal (T)", type: "bool", default: false },
      // Its test feed (v0.8 E142), Wired or From a rail: set in Properties (a rail's conductor picked from a list).
      { key: "testRail", label: "Test feed", type: "text", default: "", hidden: true },
    ],
    kind: () => "lamp",
    draw(el, t) {
      const r = LAMP_R;
      const d = r * Math.SQRT1_2;
      // Its device's colour, where the device sets one, else its own (v0.8 E264, R46).
      const colour = t?.lampColour || str(el, "colour", "Wh");
      const test = bool(el, "testPin", false);
      const prims: Prim[] = [
        line([0, -HALF], [0, -r]),
        line([0, r], [0, HALF]),
        circle(0, 0, r),
        line([-d, -d], [d, d]),
        line([-d, d], [d, -d]),
        term(0.45, TN_TOP, "+V"),
        term(0.45, TN_BOT, "-V"),
        // Its colour (Ye, Rd) nearer the lamp (v0.8 E26), clear of the circle: below right, in one place whether or not
        // there's a test stub on its right (v0.8 E142, E218).
        ...(colour ? [text(LAMP_COLOUR_X, 1.9, colour, DETAIL, "start", "note")] : []),
      ];
      const terminals = vterms("+V", "-V");
      if (test) {
        // The test terminal (v0.8 E142): a short stub out of the lamp's right side ending in a small dot, the dot its
        // terminal. Fed *From a rail*, the rail's name prints above the stub and no wire is drawn; *Wired*, nothing.
        prims.push(line([r, 0], [LAMP_STUB, 0]), circle(LAMP_STUB, 0, 0.18, true));
        // Its rail's name starts just clear of the circle and runs out to the right over the stub, so a long one (24V)
        // runs on past the dot, never back over the lamp (v0.8 E218).
        if (t?.testRail) prims.push(text(r + 0.25, -0.45, t.testRail, DETAIL, "start", "note"));
        terminals.unshift({ name: "LT", at: [LAMP_STUB, 0], dir: "right" });
      }
      prims.push(...tagAndLabel(-1.8, el));
      return { prims, terminals, body: { x: -r, y: -r, w: test ? r + LAMP_STUB : 2 * r, h: 2 * r } };
    },
  },
  {
    id: "terminal",
    noRotate: true,
    name: "Terminal",
    group: "Connection",
    palette: true,
    params: [
      { key: "strip", label: "Terminal strip", type: "text", default: "X1", placeholder: "e.g. X1" },
      // Its function (v0.9 E411, V1: *Type* renamed), Draft's: the block it's placed on in Terminals should match it.
      {
        key: "function",
        label: "Function",
        type: "select",
        default: "plain",
        options: [
          { value: "plain", label: "Terminal" },
          { value: "fuse", label: "Fused terminal" },
          { value: "disconnect", label: "Disconnect (knife) terminal" },
          { value: "earth", label: "Earth terminal (green-yellow)" },
        ],
      },
      {
        key: "showStrip",
        label: "Show the strip identifier beside it",
        type: "bool",
        default: false,
        when: (el) => el.params.onBlock !== true,
        fixed: "Shown on the terminal block",
      },
      // A fused terminal's fuse rating (v0.8 E167): typed, its own (its strip's device's could stand in before v0.9
      // E397, a terminal taking no device now); read against its load in Simulate, printed with it.
      {
        key: "rating",
        label: "Rating",
        type: "text",
        default: "",
        placeholder: "e.g. 2A",
        when: (el) => isFusedTerminal(el),
        hideOff: (el) => !isFusedTerminal(el),
      },
      // A note for the builder (v0.9 E484, ruled 25 Dec 2026, 20:52): a line of text, empty to start, that the build pack
      // shows on the fitting line of the block it's on, after what to do, and the Terminals window on its block's row and
      // page. Not drawn; kept through Renumber and moves. The wire pack infers nothing from it.
      { key: "builderNote", label: "Note for the builder", type: "text", default: "", placeholder: "Door and panel 24 V rings: run them from these four" },
      // Set by the sheet: the terminal sits in the panel boundary's terminal block.
      { key: "onBlock", label: "In the terminal block", type: "bool", default: false, hidden: true },
    ],
    kind: () => "terminal",
    bridged: () => [["1", "2"]],
    draw(el, t) {
      const onBlock = el.params.onBlock === true;
      const fn = str(el, "function", "plain");
      const prims: Prim[] = [];
      // In the block the cell is 3 units tall (room for a readable number);
      // on its own the terminal is a small circle with leads to ±1.
      // params.cellHalf is set by the sheet (fitBlock) when a long number needs taller cells.
      const cellHalf = typeof el.params.cellHalf === "number" ? Math.min(10, Math.max(BLOCK_HALF, el.params.cellHalf)) : BLOCK_HALF;
      const half = onBlock ? cellHalf : 1;
      // A fused or disconnect terminal: the fuse or knife in the lead on the
      // panel side, right on top of the terminal, so it can't be missed. One and a half
      // times the size it was, in 3 units of wire where it had 2 (v0.7 E18).
      const top = fn === "plain" || fn === "earth" ? -half : -half - 3;
      const y0 = -half; // where the terminal itself starts
      // Opened in Simulate (v0.8 E80): a fused terminal (the switched fuse folded into it, v0.9 E78) drawn blown, as a
      // fuse is (SM-4); a knife terminal with its blade swung right out.
      const opened = opOf(el);
      if (fn === "fuse") {
        // IEC fuse: a rectangle with the conductor through it, the size a switched fuse's was on its
        // blade (v0.8 E27): 0.66 wide and 1.5 long, in the middle of its lead.
        const rectP = line([-0.33, y0 - 2.2], [0.33, y0 - 2.2], [0.33, y0 - 0.7], [-0.33, y0 - 0.7], [-0.33, y0 - 2.2]);
        if (opened)
          prims.push(line([0, top], [0, y0 - 1.75]), line([0, y0 - 1.15], [0, y0]), line([-0.33, y0 - 2.2], [0.33, y0 - 0.7]), line([0.33, y0 - 2.2], [-0.33, y0 - 0.7]), rectP);
        else prims.push(line([0, top], [0, y0]), rectP);
      } else if (fn === "disconnect") {
        // Knife link drawn open, hinged at the bottom.
        const pivot: Vec = [0, y0 - 0.375];
        const tip: Vec = opened ? [-1.9, y0 - 1.3] : [-0.75, y0 - 2.4];
        prims.push(line([0, top], [0, y0 - 2.4]), line([-0.45, y0 - 2.4], [0.45, y0 - 2.4]), line(pivot, [0, y0]), line(pivot, tip), { t: "circle", c: pivot, r: 0.18, fill: true });
      }
      const earth = fn === "earth";
      // A fused terminal's rating (v0.8 E167), its device's where it has one: printed where a label would go, the label
      // under it.
      const rating = isFusedTerminal(el) ? (t?.rating ?? str(el, "rating", "")) : "";
      if (onBlock) {
        // A cell of the boundary's terminal block, a column wide (v0.3 §2), its number written up the cell.
        // An earth terminal prints no number: its earth sign is centred in the cell (27, 13).
        prims.push(line([-CELL_HALF_W, -half], [CELL_HALF_W, -half], [CELL_HALF_W, half], [-CELL_HALF_W, half], [-CELL_HALF_W, -half]));
        if (earth) prims.push(...earthSign([0, -0.4], 1.1));
        else
          prims.push({
            t: "text",
            // Centred across the cell: the capitals sit either side of the middle.
            // Always the tag size: a long number makes the cells taller instead.
            at: [TAG * CAP_HEIGHT * 0.5, 0],
            text: "{tag}",
            size: TAG,
            anchor: "middle",
            role: "tag",
            vertical: true,
            // It stays in its cell when the label is dragged (v0.7 E5).
            block: false,
          });
        if (rating) prims.push(ratingText(CELL_HALF_W + 0.15, -half - 1.2, rating));
        if (el.label) prims.push(text(CELL_HALF_W + 0.15, half + 1, "{label}", DETAIL, "start", "label"));
        return {
          prims,
          terminals: [
            { name: "1", at: [0, top], dir: "up" },
            { name: "2", at: [0, half], dir: "down" },
          ],
          body: { x: -CELL_HALF_W, y: -half, w: CELL_HALF_W * 2, h: half * 2 },
        };
      }
      const strip = el.params.showStrip === true ? String(el.params.strip ?? "").trim() : "";
      prims.push(
        line([0, -1], [0, -0.45]),
        line([0, 0.45], [0, 1]),
        // White inside: a terminal on the panel boundary sits over the line.
        { t: "circle", c: [0, 0], r: 0.45, bg: true },
        // An earth terminal: the earth sign hanging from a stub off its lower left,
        // clear of its leads and of a strip line through it.
        ...(earth ? [line([-0.32, 0.32], [-0.9, 0.9]), ...earthSign([-0.9, 0.9], 0.9)] : []),
        // The terminal's number sits beside it, across the wire, so it doesn't read as a wire number; up the page just
        // right of its wire where the next is too near (v0.9 E244): a wire's own is always on its left (DR-24).
        t?.up ? ({ ...text(0.6 + TAG * CAP_HEIGHT, -0.3, "{tag}", TAG, "start", "tag"), vertical: true, stay: true } as Prim) : text(0.6, 0.1, "{tag}", TAG, "start", "tag"),
        // Its strip on the other side, when asked for.
        ...(strip ? [text(-0.6, -0.15, strip, DETAIL, "end", "note")] : []),
        // With its number up there, its rating goes where its label would, and the label under it.
        ...(rating ? [ratingText(0.65, t?.up ? 1.0 : -1.6, rating)] : []),
        ...(el.label ? [text(0.65, rating && t?.up ? 1.0 + DETAIL * LINE : 1.0, "{label}", DETAIL, "start", "label")] : []),
      );
      return {
        prims,
        terminals: [
          { name: "1", at: [0, top], dir: "up" },
          { name: "2", at: [0, 1], dir: "down" },
        ],
        body: { x: -0.45, y: -0.45, w: 0.9, h: 0.9 },
      };
    },
  },
  {
    id: "socket",
    noRotate: true,
    name: "Socket outlet",
    group: "Loads",
    palette: true,
    params: [
      // etop: drawn with its earth entering from the top (v0.4.x T17); a socket from an older file gets it when opened.
      { key: "etop", label: "Earth from the top", type: "bool", default: true, hidden: true },
      // What it is is set here: it has no device (v0.9 E219).
      {
        key: "type",
        label: "Type",
        type: "select",
        default: "13",
        options: [
          { value: "13", label: "13 A" },
          { value: "commando", label: "Commando" },
        ],
      },
      // A commando one's (v0.9 E217): single phase or three, its terminals 3 apart under a breaker's poles.
      { key: "phases", label: "Phases", type: "select", default: "1", options: SOCKET_PHASES, when: isCommando, hideOff: true },
      { key: "amps", label: "Rating", type: "select", default: "16", options: SOCKET_AMPS.map((a) => ({ value: String(a), label: `${a} A` })), when: isCommando, hideOff: true },
      {
        key: "gangs",
        label: "Gangs",
        type: "select",
        default: "2",
        options: [
          { value: "1", label: "1" },
          { value: "2", label: "2" },
        ],
        when: (el) => !isCommando(el),
        hideOff: true,
      },
      { key: "built", label: "Built in", type: "select", default: "rcd", options: SOCKET_BUILT, optionsFor: socketBuiltFor },
      { key: "allow", label: "Allow for (A)", type: "number", min: 1, max: 125, default: 13, help: "On each line: what Simulate loads its supply with while it's live, and what Check reads: it has no device to say a draw" },
    ],
    nameFor: (el) => (isCommando(el) ? "Commando socket outlet" : "Socket outlet"),
    kind: () => "socket",
    draw(el) {
      // A solid box with a socket contact a terminal, side by side (v0.4.x T17), each a cup open downwards; all of them
      // enter from the top, a column apart, so the earth runs down beside the rest. The label is under the box. What's
      // built in (v0.9 E219, E217) is in the box ahead of the contacts, which move down for it: its contacts, an
      // isolator's bar over each and its handle, an RCD's core round them, the earth straight past.
      const names = socketTerminals(el);
      const built = socketBuilt(el);
      const op = opOf(el);
      const y = built === "none" ? 0 : SOCKET_ROOM;
      const xs = names.map((_, i) => i * 3);
      const cup = (x: number, from: number): Prim[] => [line([x, from], [x, y - 0.6]), { t: "arc", from: [x - 0.8, y + 0.2], to: [x + 0.8, y + 0.2], r: 0.8, sweep: 1 }];
      const poles = names.filter((t) => t !== "E").length;
      const C = 1.1; // the middle of the contacts built in
      const inside: Prim[] = [];
      if (built !== "none") {
        for (let i = 0; i < poles; i++) inside.push(...noContact(xs[i]!, op).map((p) => shift(p, 0, C)), line([xs[i]!, -4], [xs[i]!, C - HALF]));
        const far = (poles - 1) * 3;
        const mid = far + noMidX(op);
        const turn = hasIsolator(built);
        inside.push(dashed([turn ? SOCKET_HANDLE : noMidX(op), C], [mid, C]));
        if (turn) inside.push(...xs.slice(0, poles).map((x) => line([x - 0.5, C - FIX], [x + 0.5, C - FIX])), ...turnHead(SOCKET_HANDLE).map((p) => shift(p, 0, C)));
        if (hasRcd(built)) inside.push({ t: "ellipse", c: [far / 2, C + 0.95], rx: far / 2 + 0.8, ry: 0.25 }, dashed([far + 0.8, C + 0.95], [far + 1.5, C + 0.95], [far + 1.5, C], [mid, C]));
      }
      // Wider on the left for an isolator's handle.
      const left = hasIsolator(built) ? SOCKET_HANDLE - 0.9 : -1.5;
      const right = xs[xs.length - 1]! + 1.5;
      const middle = xs[xs.length - 1]! / 2;
      // A commando one's rating and pins, under its tag: nothing else on the sheet says which it is (v0.9 E217).
      const rated = isCommando(el) ? `${socketAmps(el)}A ${names.length === 3 ? "2P+E" : names.length === 5 ? "3P+N+E" : "3P+E"}` : "";
      return {
        prims: [
          rect(left, -1.5, right - left, y + 3),
          ...inside,
          ...xs.flatMap((x, i) => cup(x, built !== "none" && i < poles ? C + HALF : -4)),
          ...names.map((t, i) => term(xs[i]! + (i ? 0.45 : -0.45), -2.6, t, i ? "start" : "end")),
          text(left - 0.5, 0.5, "{tag}", TAG, "end", "tag"),
          ...(rated ? [{ ...text(left - 0.5, 1.75, rated, DETAIL, "end", "note"), block: true } as Prim] : []),
          { ...text(left - 0.5, rated ? 3 : 1.75, "{xref}", DETAIL, "end", "xref"), block: true } as Prim,
          ...(el.label ? [text(middle, y + 4.4, "{label}", TAG, "middle", "label")] : []),
        ],
        terminals: names.map((name, i) => ({ name, at: [xs[i]!, -4] as Vec, dir: "up" as Dir })),
        body: { x: left, y: -1.5, w: right - left, h: y + 3 },
      };
    },
  },
  {
    id: "connector-block",
    name: "Earth block",
    group: "Connection",
    palette: true,
    noRotate: true,
    params: [
      // 2 to 24 (v0.6 E2); a double strip has an even count and goes up in twos.
      { key: "terminals", label: "Terminals", type: "number", min: 2, max: 24, default: 2, step: (el) => (el.params.strip === "single" ? 1 : 2) },
      {
        key: "strip",
        label: "Strip",
        type: "select",
        default: "double",
        options: [
          { value: "single", label: "Single" },
          { value: "double", label: "Double" },
        ],
      },
      // R switches it between vertical and horizontal (v0.6 E2): kept on the block, not a setting to pick.
      { key: "horizontal", label: "Horizontal", type: "bool", default: false, hidden: true },
    ],
    // An earth block (v0.6 E2): a solid, uninsulated bar, one potential throughout, for earths and screens.
    // An earth block is lettered as anything earth is, E (v0.9 E288): it was a terminal kind, so X.
    kind: () => "earth",
    bridged: (el) => [[...connectorNames(el), "E1", "E2"]],
    draw(el) {
      // Four layouts (v0.6 E2): a single or double strip, vertical or horizontal. Numbers run along
      // the strip from 1; on a double, 1 and 2 are opposite each other, then 3 and 4, odd on the
      // left (or along the top) and even on the right (or along the bottom). Rows are 2 units tall;
      // across the sheet terminals are 3 apart, as poles are (E1). An unnumbered end point at each
      // end of the strip, where an earth symbol is drawn off by hand.
      const names = connectorNames(el);
      const dbl = earthStrip(el) === "double";
      const horizontal = bool(el, "horizontal", false);
      const prims: Prim[] = [];
      const terminals: TerminalDef[] = [];
      const lift = DETAIL * CAP_HEIGHT * 0.5;
      const number = (at: Vec, s: string): Prim => ({ t: "text", at: [at[0], at[1] + lift], text: s, size: DETAIL, anchor: "middle", role: "term", placed: true });
      const end = (from: Vec, to: Vec, name: string, dir: Dir) => {
        prims.push(line(from, to), circle(to[0], to[1], 0.25, true));
        terminals.push({ name, at: to, dir });
      };
      let body: Rect;
      if (!horizontal) {
        const rows = dbl ? Math.ceil(names.length / 2) : names.length;
        const half = dbl ? 2 : 1;
        const H = rows * 2;
        body = { x: -half, y: -1, w: 2 * half, h: H };
        prims.push(rect(-half, -1, 2 * half, H));
        for (let r = 1; r < rows; r++) prims.push(line([-half, 2 * r - 1], [half, 2 * r - 1]));
        if (dbl) prims.push(line([0, -1], [0, H - 1]));
        names.forEach((n, i) => {
          const right = dbl && i % 2 === 1;
          const y = (dbl ? Math.floor(i / 2) : i) * 2;
          const edge = right ? half : -half;
          const tip = right ? half + 1 : -half - 1;
          prims.push(line([edge, y], [tip, y]), number([dbl ? (right ? 1 : -1) : 0, y], n));
          terminals.push({ name: n, at: [tip, y], dir: right ? "right" : "left" });
        });
        end([0, -1], [0, -2], "E1", "up");
        end([0, H - 1], [0, H], "E2", "down");
      } else {
        const cols = dbl ? Math.ceil(names.length / 2) : names.length;
        const left = -1.5;
        const right = cols * 3 - 1.5;
        const top = dbl ? -2 : -1;
        const bottom = dbl ? 2 : 1;
        body = { x: left, y: top, w: right - left, h: bottom - top };
        prims.push(rect(left, top, right - left, bottom - top));
        for (let c = 1; c < cols; c++) prims.push(line([c * 3 - 1.5, top], [c * 3 - 1.5, bottom]));
        if (dbl) prims.push(line([left, 0], [right, 0]));
        names.forEach((n, i) => {
          const onTop = !dbl || i % 2 === 0;
          const x = (dbl ? Math.floor(i / 2) : i) * 3;
          const edge = onTop ? top : bottom;
          const tip = onTop ? top - 1 : bottom + 1;
          prims.push(line([x, edge], [x, tip]), number([x, dbl ? (onTop ? -1 : 1) : 0], n));
          terminals.push({ name: n, at: [x, tip], dir: onTop ? "up" : "down" });
        });
        end([left, 0], [-3, 0], "E1", "left");
        end([right, 0], [cols * 3, 0], "E2", "right");
      }
      // Its tag and label at the block's top left, clear of its terminals and end points.
      const tx = body.x - 0.5;
      const ty = body.y - 0.4;
      // The label at 1.8 mm under the tag, closed up to suit (v0.8 E41).
      if (el.label) prims.push({ t: "text", at: [tx, ty], text: "{label}", size: DETAIL, anchor: "end", role: "label", placed: true });
      prims.push({ t: "text", at: [tx, el.label ? ty - (TAG * 1.25 - LABEL_CLOSE) : ty], text: "{tag}", size: TAG, anchor: "end", role: "tag", placed: true });
      return { prims, terminals, body };
    },
  },
  {
    id: "plug-socket",
    noRotate: true,
    name: "Connector (plug and socket)",
    group: "Connection",
    palette: true,
    params: [{ key: "ways", label: "Ways", type: "number", min: 1, max: 12, default: 2 }],
    // For flying leads (v0.4.x M1): each way a socket contact (in from above) and a plug pin (out below), one conductor.
    kind: () => "terminal",
    bridged: (el) => Array.from({ length: num(el, "ways", 2, 1, 12) }, (_, i) => [`S${i + 1}`, `P${i + 1}`]),
    draw(el) {
      const ways = num(el, "ways", 2, 1, 12);
      const prims: Prim[] = [];
      const terminals: TerminalDef[] = [];
      // 4 units from terminal to terminal (v0.8 E204), as every in-line part is since E95: the socket and the pin as
      // they were, their leads shorter.
      for (let i = 0; i < ways; i++) {
        const x = i * 3;
        prims.push(
          line([x, -HALF], [x, -1.3]),
          { t: "arc", from: [x - 0.7, -0.6], to: [x + 0.7, -0.6], r: 0.7, sweep: 1 },
          line([x, HALF], [x, 0.2]),
          rect(x - 0.25, -0.4, 0.5, 0.6, true),
          term(x + 0.45, -1.45, String(i + 1)),
        );
        terminals.push({ name: `S${i + 1}`, at: [x, -HALF], dir: "up" }, { name: `P${i + 1}`, at: [x, HALF], dir: "down" });
      }
      if (ways > 1) prims.push(dashed([0.8, 1.4], [(ways - 1) * 3 - 0.8, 1.4]));
      prims.push(...tagAndLabel(-1.2, el));
      return { prims, terminals, body: { x: -0.8, y: -1.4, w: (ways - 1) * 3 + 1.6, h: 2.8 } };
    },
  },
  {
    id: "transformer",
    name: "Transformer",
    group: "Loads",
    palette: true,
    noRotate: true,
    params: [
      // A check for whoever buys and fits it (v0.6 E7): the mark for a safety isolating transformer, IEC 60417-5222.
      { key: "safety", label: "Safety isolating transformer", type: "bool", default: false },
      // Fed from below (v0.8 E364): its windings' terminals and their names change places; its earth and mark stay.
      { key: "primary", label: "Primary at", type: "select", default: "top", options: [{ value: "top", label: "Top" }, { value: "bottom", label: "Bottom" }] },
      { key: "rating", label: "Rating", type: "text", default: "", placeholder: "e.g. 230/24V 100VA", when: (el, project) => !project || !ratedByDevice(project, el), fixed: "From its device" },
    ],
    kind: () => "transformer",
    draw(el, t) {
      // IEC 60617 form 2 (v0.6 E7): two windings of three half-circles, bulging towards the
      // core's two lines between them. 8 units tall; P1 and P2 4 above the centre, S1 and S2 4
      // below, each pair 3 apart as switch poles are, so it wires straight from an isolator or MCB.
      // Its body is metal and always earthed: an earth terminal on a line off the core's right,
      // 5 units right of P1, unnamed. An earth symbol of whichever type is drawn off it.
      // From its device where it has a rating (v0.8 E135), else as typed.
      const rating = t?.rating ?? str(el, "rating", "");
      // *Primary at: Bottom* (v0.8 E364): P1 and P2 below, S1 and S2 above.
      const up = str(el, "primary", "top") === "bottom";
      const arcs = (y: number, sweep: 0 | 1): Prim[] =>
        [0, 1, 2].map((k) => ({ t: "arc", from: [k, y] as Vec, to: [k + 1, y] as Vec, r: 0.5, sweep }) as Prim);
      const prims: Prim[] = [
        line([0, -4], [0, -1]),
        line([3, -4], [3, -1]),
        line([0, 4], [0, 1]),
        line([3, 4], [3, 1]),
        ...arcs(-1, 0),
        ...arcs(1, 1),
        line([-0.3, -0.2], [3.3, -0.2]),
        line([-0.3, 0.2], [3.3, 0.2]),
        line([3.3, 0], [5, 0]),
        circle(5, 0, 0.16, true),
        term(-0.45, up ? 3.9 : -3.2, "P1", "end"),
        term(3.45, up ? 3.9 : -3.2, "P2"),
        term(-0.45, up ? -3.2 : 3.9, "S1", "end"),
        term(3.45, up ? -3.2 : 3.9, "S2"),
        ...tagAndLabel(-1.2, el),
      ];
      // The safety isolating mark at the lower right, only when ticked: two circles in a shield.
      if (bool(el, "safety", false)) {
        const [x0, x1, y0, y1] = [4.85, 6.3, 1.85, 3.85];
        const mid = (x0 + x1) / 2;
        prims.push(
          line([x0, y0], [x1, y0], [x1, y1 - 0.7]),
          { t: "arc", from: [x1, y1 - 0.7], to: [mid, y1], r: 1.1, sweep: 1 },
          { t: "arc", from: [mid, y1], to: [x0, y1 - 0.7], r: 1.1, sweep: 1 },
          line([x0, y1 - 0.7], [x0, y0]),
          circle(mid, 2.45, 0.32),
          circle(mid, 2.85, 0.32),
        );
      }
      if (rating) prims.push(ratingText(5.6, -1.2, rating));
      return {
        prims,
        terminals: [
          { name: "P1", at: [0, up ? 4 : -4], dir: up ? "down" : "up" },
          { name: "P2", at: [3, up ? 4 : -4], dir: up ? "down" : "up" },
          { name: "S1", at: [0, up ? -4 : 4], dir: up ? "up" : "down" },
          { name: "S2", at: [3, up ? -4 : 4], dir: up ? "up" : "down" },
          { name: "E", at: [5, 0], dir: "right" },
        ],
        body: { x: -0.3, y: -1.5, w: 3.6, h: 3 },
      };
    },
  },
  {
    id: "busbar",
    noRotate: true,
    name: "Distribution block",
    group: "Connection",
    palette: true,
    params: barParams(),
    // The physical busbar or distribution block (v0.3 §1): tagged W, placed on the GA, in the bill of materials.
    kind: () => "busbar",
    draw: (el, t) => drawBar(el, t, BAR_W, true),
  },
  {
    id: "rail",
    noRotate: true,
    name: "Power rail",
    group: "Connection",
    palette: true,
    params: barParams(),
    // The common of a drawing (CCT, 0V), not a part: no tag, not on the GA, no ways.
    kind: () => null,
    // Its weight is read from its supply: no setting on the rail. On no supply, or one
    // whose voltage says no number, it's drawn as extra-low voltage.
    draw: (el, t) => drawBar(el, t, t?.band === "lv" ? RAIL_LV_W : RAIL_ELV_W, false),
  },
  {
    id: "earth",
    noRotate: true,
    name: "Earth",
    group: "Connection",
    palette: true,
    params: [
      {
        key: "type",
        label: "Type",
        type: "select",
        default: "earth",
        options: [
          { value: "earth", label: "Earth, general (IEC 60417-5017)" },
          { value: "protective", label: "Protective earth, PE (5019)" },
          { value: "functional", label: "Functional / clean earth, FE (5018)" },
          { value: "chassis", label: "Frame or chassis (5020)" },
          { value: "equipotential", label: "Equipotential bonding (5021)" },
        ],
      },
    ],
    kind: () => null,
    draw(el) {
      const type = str(el, "type", "earth");
      // Smaller (v0.8 E145): about 2.6 mm wide on a 1.8 mm stem, no bigger than the terminal it hangs from. The
      // general earth's three bars 1.4, 0.9 and 0.4 wide, 0.3 apart, on a 1 unit stem; every type by the same measure.
      const STEM = 1;
      const bars: Prim[] = [line([-0.7, 0], [0.7, 0]), line([-0.45, 0.3], [0.45, 0.3]), line([-0.2, 0.6], [0.2, 0.6])];
      let prims: Prim[] = [line([0, -STEM], [0, 0]), ...bars];
      let body: Rect = { x: -0.7, y: 0, w: 1.4, h: 0.6 };
      if (type === "protective") {
        // In a circle, the earth sign centred in it: the stem runs in from the top, the bars just below the middle (26).
        const pe: Prim[] = [line([-0.55, -0.15], [0.55, -0.15]), line([-0.35, 0.15], [0.35, 0.15]), line([-0.15, 0.45], [0.15, 0.45])];
        prims = [line([0, -STEM], [0, -0.15]), ...pe, circle(0, 0, 0.85)];
        body = { x: -0.85, y: -0.85, w: 1.7, h: 1.7 };
      } else if (type === "functional") {
        // In a cup: an arc under the bars.
        prims = [line([0, -STEM], [0, -0.2]), ...bars.map((b) => shift(b, 0, -0.2)), { t: "arc", from: [-0.9, -0.2], to: [0.9, -0.2], r: 0.9, sweep: 0 }];
        body = { x: -0.9, y: -0.2, w: 1.8, h: 0.9 };
      } else if (type === "chassis") {
        // A bar with hatching under it.
        prims = [line([0, -STEM], [0, 0]), line([-0.7, 0], [0.7, 0])];
        for (const x of [-0.7, -0.1, 0.5]) prims.push(line([x + 0.25, 0], [x - 0.1, 0.55]));
        body = { x: -0.8, y: 0, w: 1.5, h: 0.55 };
      } else if (type === "equipotential") {
        // A triangle pointing down.
        prims = [line([0, -STEM], [0, 0]), { t: "poly", pts: [[-0.7, 0], [0.7, 0], [0, 0.9]], fill: false }];
        body = { x: -0.7, y: 0, w: 1.4, h: 0.9 };
      }
      return { prims, terminals: [{ name: "E", at: [0, -STEM], dir: "up" }], body };
    },
  },
  {
    // A link end (v0.5 A27, design-wire-labels-and-links §3): the free end of a wire that
    // carries on to another sheet. It isn't a part: it's made by drawing a wire to or from
    // bare paper, never placed from the list, and goes with its wire.
    id: "link",
    followsWire: true,
    name: "Link end",
    group: "Connection",
    palette: false,
    params: [
      { key: "source", label: "Source (the wire leaves this sheet here)", type: "bool", default: true },
      // A destination shows its source's label unless it has its own (70).
      {
        key: "sameLabel",
        label: "Same label as its source",
        type: "bool",
        default: true,
        when: (el) => el.params.source === false && el.links.length > 0,
        fixed: "For a linked destination",
      },
    ],
    kind: () => null,
    draw(el, t) {
      const source = el.params.source !== false;
      const label = t?.label ?? el.label;
      // Lighter (v0.8 E148): a small open arrowhead at the wire's end, a third of the old arrow's length. A source
      // points away along +y, out of its wire; a destination points back into its wire: the two halves of an arrow,
      // as before, told apart at a glance.
      const w = 0.35;
      const h = 0.6;
      const shape: Prim = source ? line([-w, 0], [0, h], [w, 0]) : line([-w, h], [0, 0], [w, h]);
      const linked = el.links.length > 0;
      // Not linked yet: struck through, on paper as on screen.
      const strike: Prim[] = linked ? [] : [line([-0.6, h + 0.3], [0.6, -0.3])];
      // One small line beside it (v0.8 E148): what it goes to, then its partner's place in brackets, `DI1 (6-34)`,
      // dragged as one as a lamp's tag and label are (v0.6 E13). With no label, its own place (v0.8 E35) then its
      // partner's, `23-6 (12-29)`, so an end is still found from its partner's bracket by reading. It sits where the
      // old block did: past the end of it on a horizontal end, to the right of a vertical one.
      const xref = t?.xref ?? "";
      const own = t?.own ?? "";
      const oneLine = (label ?? "").replace(/\s*\n\s*/g, " ").trim();
      const words = [oneLine || own, xref].filter(Boolean).join(" ");
      const placed = (at: Vec, s: string, size: number, anchor: Anchor, role: TextRole): Extract<Prim, { t: "text" }> => ({ t: "text", at, text: s, size, anchor, role, placed: true });
      const texts: Prim[] = [];
      const rot = el.rot;
      if (words) {
        const role: TextRole = oneLine ? "label" : "note";
        const cap = DETAIL * CAP_HEIGHT;
        // Its *Label width* (v0.8 E235): the line wraps to it as any part's label does, a line under another.
        const width = typeof el.params.labelWidth === "number" && el.params.labelWidth > 0 ? el.params.labelWidth : 0;
        const lines = width && textWidth(words, DETAIL) > width ? wrapText(words, DETAIL, width) : [words];
        const lh = DETAIL * 1.25;
        const n = lines.length;
        // Its *Text* (v0.9 E861), as a plant view's *Down* is: each line on end, reading up the page. On an upright end, in
        // line with its wire past its tip, its wire's own label left of them where the end carries it; on a level one past its
        // tip too, hanging from the wire's level.
        const onEnd = arrowOnEnd(el);
        const first = t?.wireLabel ? 0 : (n - 1) / 2;
        lines.forEach((line, i) => {
          if (onEnd) {
            const wide = textWidth(line, DETAIL);
            const x = rot === 0 || rot === 180 ? cap / 2 + (i - first) * lh : rot === 270 ? h + 0.4 + cap + i * lh : -h - 0.4 - (n - 1 - i) * lh;
            texts.push({ ...placed([x, rot === 0 ? h + 0.5 + wide : rot === 180 ? -h - 0.5 : wide - cap / 2], line, DETAIL, "start", role), vertical: true, block: true });
          } else if (rot === 0 || rot === 180) {
            // Beside the arrowhead, its foot level with the tip of a downward end (wrapped lines above it), its head
            // with an upward one's (wrapped lines under it).
            const y = rot === 0 ? h - (n - 1 - i) * lh : -h + cap + i * lh;
            texts.push({ ...placed([w + 0.5, y], line, DETAIL, "start", role), block: true });
          } else {
            // Pointing right: on past its tip; pointing left: before it. Centred on the wire's line.
            const y = cap / 2 + (i - (n - 1) / 2) * lh;
            texts.push({ ...placed([rot === 270 ? h + 0.5 : -h - 0.5, y], line, DETAIL, rot === 270 ? "start" : "end", role), block: true });
          }
        });
      }
      // Its wire's label, number then colour, when the wire is too short to carry it (§6, 3). Above a
      // horizontal end, reading left to right; alongside a vertical one, against its left side reading
      // bottom-up as a label on a vertical wire does (v0.8 E33), from level with the wire's end and away
      // from it, so a row of ends three units apart doesn't clash.
      const wl = t?.wireLabel;
      if (wl && (wl.number || wl.colour || wl.size || wl.cable)) {
        const nw = wl.number ? textWidth(wl.number, TAG) : 0;
        // Its own size (v0.7 E33) goes with the colour, after it.
        const colourSize = [wl.colour, wl.size].filter(Boolean).join(" ");
        const cw = colourSize ? textWidth(colourSize, DETAIL) : 0;
        // The cable it's in (v0.6 E48), after the colour.
        const kw = wl.cable ? textWidth(wl.cable, DETAIL) : 0;
        const both = nw && cw ? 0.8 : 0;
        const third = (nw || cw) && kw ? 0.8 : 0;
        const total = nw + both + cw + third + kw;
        const across = rot === 90 || rot === 270;
        if (across) {
          const y = -w - 0.5;
          const x0 = (rot === 270 ? h / 2 : -h / 2) - total / 2;
          if (wl.number) texts.push(placed([x0, y], wl.number, TAG, "start", "note"));
          if (colourSize) texts.push(placed([x0 + nw + both, y], colourSize, DETAIL, "start", "note"));
          if (wl.cable) texts.push(placed([x0 + nw + both + cw + third, y], wl.cable, DETAIL, "start", "note"));
        } else {
          // Reading up from its start: on a downward end it starts a label's length below the wire's end;
          // on an upward one, at the wire's end.
          const x = -w - 0.3;
          const start = rot === 0 ? total : 0;
          const up = (along: number, text: string, size: number): Prim => ({ ...placed([x, start - along], text, size, "start", "note"), vertical: true });
          if (wl.number) texts.push(up(0, wl.number, TAG));
          if (colourSize) texts.push(up(nw + both, colourSize, DETAIL));
          if (wl.cable) texts.push(up(nw + both + cw + third, wl.cable, DETAIL));
        }
      }
      return {
        prims: [shape, ...strike, ...texts],
        terminals: [{ name: "1", at: [0, 0], dir: "up" }],
        body: { x: -w, y: 0, w: 2 * w, h },
      };
    },
  },
  {
    id: "strip-line",
    name: "Terminal strip line",
    group: "Connection",
    palette: true,
    params: [
      { key: "strip", label: "Terminal strip", type: "text", default: "X1", placeholder: "e.g. X0" },
      { key: "length", label: "Length (units)", type: "number", min: 2, max: 150, default: 20 },
    ],
    kind: () => null,
    draw(el) {
      // A dashed line through a group of terminals, its strip's name at the end (55).
      // Every terminal it crosses joins that strip (applyStripLines).
      const len = num(el, "length", 20, 2, 150);
      const name = str(el, "strip", "X1");
      return {
        prims: [dashed([0, 0], [len, 0]), ...(name ? [text(len + 0.6, 0.45, name, TAG, "start", "note")] : [])],
        terminals: [],
        body: { x: 0, y: -0.3, w: len, h: 0.6 },
      };
    },
  },
  {
    id: "screen",
    name: "Cable",
    group: "Connection",
    palette: true,
    params: [
      { key: "span", label: "Width across the cores (units)", type: "number", min: 1, max: 60, default: 3 },
      // E687: ticked, the dashed loop with its drain; unticked, a slash on each core joined by a line.
      { key: "screened", label: "Screened", type: "bool", default: false },
      { key: "cable", label: "Cable", type: "text", default: "", placeholder: "e.g. SWA" },
      { key: "size", label: "Core size", unit: "mm²", type: "text", default: "", placeholder: "e.g. 2.5" },
      { key: "across", label: "Label across", type: "bool", default: false },
    ],
    // Not a part of its own: no tag (v0.2.1 note 25).
    kind: () => null,
    // Its two points are the one screen.
    bridged: (el) => (bool(el, "screened", false) ? [["E", "E2"]] : []),
    draw(el, t) {
      const words = t?.cable?.text ?? str(el, "cable", "");
      if (!bool(el, "screened", false)) {
        // E687: a slash on each core, joined by a level line, no dot; its label turned along the last core, or across.
        const span = num(el, "span", 3, 1, 60);
        const xs = t?.cable?.xs.length ? t.cable.xs : [0, span];
        const last = xs[xs.length - 1]!;
        const prims: Prim[] = xs.map((x) => ({ t: "line", pts: [[x - 0.45, 0.45], [x + 0.45, -0.45]] }));
        if (xs.length > 1) prims.push({ t: "line", pts: [[xs[0]!, 0], [last, 0]] });
        const beside = bool(el, "across", false);
        if (words) prims.push({ ...text(last + (beside ? 0.9 : 1.25), beside ? 0.35 : 0, words, DETAIL, beside ? "start" : "middle", "note"), ...(beside ? {} : { vertical: true }), rating: true } as Prim);
        if (el.label) prims.push(text(xs[0]! - 0.8, 0.35, "{label}", DETAIL, "end", "label"));
        return { prims, terminals: [], body: { x: (xs[0]! + last) / 2, y: 0, w: 0, h: 0 } };
      }
      // A rounded rectangle drawn across the cores of a screened cable, with a
      // point at each end for its drain (screen) wire, left or right: no tail
      // (v0.2.1 note 13). Origin on the first core.
      const span = num(el, "span", 3, 1, 60);
      const cx = span / 2;
      const [x0, x1, y0, y1, r] = [-1, span + 1, -0.7, 0.7, 0.5];
      // The outline as one line, corners rounded in short steps, so a dash runs round it evenly.
      const corner = (ox: number, oy: number, a0: number): Vec[] =>
        [0, 1, 2, 3, 4].map((i) => {
          const a = ((a0 + i * 22.5) * Math.PI) / 180;
          return [ox + r * Math.cos(a), oy + r * Math.sin(a)] as Vec;
        });
      const outline: Vec[] = [
        ...corner(x1 - r, y0 + r, 270),
        ...corner(x1 - r, y1 - r, 0),
        ...corner(x0 + r, y1 - r, 90),
        ...corner(x0 + r, y0 + r, 180),
      ];
      outline.push(outline[0]!);
      const prims: Prim[] = [{ t: "line", pts: outline, dash: true }];
      const terminals: TerminalDef[] = [
        { name: "E", at: [x1, 0], dir: "right" },
        { name: "E2", at: [x0, 0], dir: "left" },
      ];
      // Its label at 1.8 mm (v0.8 E41). The cable under it is a block of its own, as a rating is,
      // dragged by itself (v0.8 E87, turning round E67's second half).
      if (el.label) prims.push(text(x0 - 0.5, 0.45, "{label}", DETAIL, "end", "label"));
      if (words) prims.push({ ...text(x0 - 0.5, el.label ? 0.45 + DETAIL * LINE : 0.45, words, DETAIL, "end", "note"), rating: true } as Prim);
      // No body: the wires pass through the screen.
      return { prims, terminals, body: { x: cx, y: 0, w: 0, h: 0 } };
    },
  },
  {
    id: "plant-view",
    // No Flip (v0.7 E8): terminals go on the bottom by the view's side, or a group's.
    noRotate: true,
    name: "Plant view",
    group: "Drawing",
    // Placed from the Plant list, which says which plant item it shows.
    palette: false,
    params: [],
    kind: () => null,
    // A *Through* point's In and Out are one conductor, as a terminal's two sides are (v0.7 E26).
    bridged: (el, project) => {
      const item = project?.plant.find((p) => p.id === el.params.plant);
      const shown = new Set(String(el.params.show ?? "").split(","));
      return (item?.points ?? []).flatMap((q) => {
        if (q.form !== "through") return [];
        const pair = ["in", "out"].map((r) => q.pins.find((t) => q.roles?.[t] === r));
        return pair[0] && pair[1] && pair[0] !== pair[1] && shown.has(pair[0]) && shown.has(pair[1]) ? [pair as string[]] : [];
      });
    },
    draw(el, t) {
      // One layout and one drawing, every group with a side (v0.7 E19).
      return drawView(el, t);
    },
  },
  {
    id: "text",
    bench: "annotate",
    name: "Text",
    group: "Drawing",
    palette: true,
    turnsText: true,
    params: [
      {
        key: "align",
        label: "Align",
        type: "select",
        default: "start",
        options: [
          { value: "start", label: "Left" },
          { value: "middle", label: "Centre" },
          { value: "end", label: "Right" },
        ],
      },
      { key: "width", label: "Wrap at", unit: "units", type: "number", min: 0, max: 150, default: 0, help: "Longer lines wrap at this width. 0: they don't" },
    ],
    kind: () => null,
    draw(el, t) {
      // Formatted text in Markdown, top left at the origin; centred or right-aligned
      // lines are placed about it. Body text is Note; headings set their own sizes (v0.2.1 note 8).
      const size = TEXT_SIZES.note!;
      const width = num(el, "width", 0, 0, 150);
      const anchor = str(el, "align", "start");
      const k = anchor === "middle" ? 0.5 : anchor === "end" ? 1 : 0;
      const n = notesLayout((t?.label ?? el.label) || "Text", size, width || 1000, k);
      if (!k) return { prims: n.prims, terminals: [], body: { x: 0, y: 0, w: Math.max(1, wrappedWidth(n.prims)), h: n.h } };
      const w = Math.max(1, n.wide);
      return { prims: n.prims, terminals: [], body: { x: -w * k, y: 0, w, h: n.h } };
    },
  },
  {
    id: "revtable",
    turnsText: true,
    bench: "annotate",
    name: "Revision list",
    group: "Tables",
    palette: true,
    params: [
      { key: "rows", label: "Rows at least", type: "number", min: 1, max: 40, default: 6 },
      {
        key: "size",
        label: "Size",
        type: "select",
        default: "note",
        options: TEXT_SIZE_OPTIONS,
      },
    ],
    kind: () => null,
    draw(el, t) {
      const size = TEXT_SIZES[str(el, "size", "note")] ?? TEXT_SIZES.note!;
      const r = revisionTable(t?.rows ?? [], num(el, "rows", 6, 1, 40), size);
      return { prims: r.prims, terminals: [], body: { x: 0, y: 0, w: r.w, h: r.h } };
    },
  },
  {
    // Each supply's conductor's colour and size (v0.7 E33), kept up to date, then rows added by hand (v0.8 E38).
    id: "wiresizes",
    turnsText: true,
    bench: "annotate",
    name: "Wire sizes",
    group: "Tables",
    palette: true,
    params: [
      {
        key: "size",
        label: "Size",
        type: "select",
        default: "note",
        options: TEXT_SIZE_OPTIONS,
      },
    ],
    kind: () => null,
    draw(el, t) {
      const size = TEXT_SIZES[str(el, "size", "note")] ?? TEXT_SIZES.note!;
      const r = wireSizesTable(t?.rows ?? [], size);
      return { prims: r.prims, terminals: [], body: { x: 0, y: 0, w: r.w, h: r.h } };
    },
  },
  {
    // The set's own contents (v0.9 E858): every sheet's number and title, filled in by itself.
    id: "contents",
    turnsText: true,
    bench: "annotate",
    name: "Contents",
    group: "Tables",
    palette: true,
    params: [
      {
        key: "cols",
        label: "Columns",
        type: "select",
        default: "0",
        options: [{ value: "0", label: "Auto" }, ...["1", "2", "3", "4"].map((value) => ({ value, label: value }))],
      },
      {
        key: "size",
        label: "Size",
        type: "select",
        default: "note",
        options: TEXT_SIZE_OPTIONS,
      },
    ],
    kind: () => null,
    draw(el, t) {
      const r = contentsTable(t?.rows ?? [], contentsSize(el), Number(str(el, "cols", "0")));
      return { prims: r.prims, terminals: [], body: { x: 0, y: 0, w: r.w, h: r.h } };
    },
  },
  {
    // The assembly's ratings (v0.7 E34): every row there with its name, each ticked to draw it, its value typed.
    id: "paneldata",
    turnsText: true,
    bench: "annotate",
    name: "Panel data",
    group: "Tables",
    palette: true,
    params: [
      // Which of the panel's two sets it shows (v0.9 E14): its rows are the project's, set in the Panel window.
      { key: "which", label: "Shows", type: "select", default: "panel", options: [{ value: "panel", label: "Panel data" }, { value: "build", label: "Build notes" }] },
      {
        key: "size",
        label: "Size",
        type: "select",
        default: "note",
        options: TEXT_SIZE_OPTIONS,
      },
    ],
    kind: () => null,
    draw(el, t) {
      const size = TEXT_SIZES[str(el, "size", "note")] ?? TEXT_SIZES.note!;
      const r = panelDataTable((t?.rows ?? []).map(([name, value]) => ({ name: name ?? "", value: value ?? "" })), size, t?.name || (str(el, "which", "panel") === "build" ? "BUILD NOTES" : "PANEL DATA"));
      return { prims: r.prims, terminals: [], body: { x: 0, y: 0, w: r.w, h: r.h } };
    },
  },
  {
    id: "ctrlmap",
    turnsText: true,
    bench: "annotate",
    name: "Controller map",
    group: "Tables",
    palette: true,
    params: [
      // Picked from the project's controllers (Props); empty: the first one.
      { key: "ctrl", label: "Controller", type: "text", default: "", hidden: true },
      { key: "width", label: "Width (units; wraps onto more rows)", type: "number", min: 20, max: 150, default: 120 },
      { key: "io", label: "Show IO assignments", type: "bool", default: false },
    ],
    kind: () => null,
    draw(el, t) {
      const r = controllerMap(t?.modules ?? [], num(el, "width", 120, 20, 150));
      return { prims: r.prims, terminals: [], body: { x: 0, y: 0, w: r.w, h: r.h } };
    },
  },
  {
    id: "netmap",
    turnsText: true,
    bench: "annotate",
    name: "Network diagram",
    group: "Tables",
    palette: true,
    params: [
      { key: "width", label: "Width (units)", type: "number", min: 40, max: 150, default: 146 },
      // Which part it draws (v0.8 E325): a diagram past a sheet's height carries on onto the next.
      { key: "part", label: "Part", type: "number", min: 1, max: 20, default: 1 },
    ],
    kind: () => null,
    draw(el, t) {
      // Redrawn from Design's networks every time (design-v0.4 §7), like the controller map; its part, a sheet high (v0.8
      // E325). The Draft since v0.9 E666, drawn from the concept by the sheet's texts (`tags.ts`); nothing without them.
      const r = t?.draft ?? { prims: [], w: num(el, "width", 146, 40, 150), h: 10, parts: 1 };
      return { prims: r.prims, terminals: [], body: { x: 0, y: 0, w: r.w, h: r.h } };
    },
  },
  {
    id: "run",
    // A run on a sheet (v0.8 E295): one block for many field devices on a network, placed from To draw.
    noRotate: true,
    name: "Networked Devices",
    group: "Drawing",
    palette: false,
    params: [],
    kind: () => null,
    // OUT's and RETURN's cores are one conductor through the run (its devices chained along them): one wire number.
    bridged: (el) => (bool(el, "ret", false) && !bool(el, "lan", false) ? runCores(el).map((c) => [`O${c.key}`, `R${c.key}`]) : []),
    draw(el, t) {
      return drawRun(el, t);
    },
  },
  {
    id: "sitelan",
    // The site's LAN (E772): placed once, from To draw or its card on Network.
    noRotate: true,
    name: "Site LAN",
    group: "Drawing",
    palette: false,
    params: [],
    kind: () => null,
    draw(el, t) {
      return drawSite(el, t);
    },
  },
  {
    id: "bomtable",
    turnsText: true,
    bench: "annotate",
    name: "Bill of materials",
    group: "Tables",
    palette: true,
    params: [
      {
        key: "size",
        label: "Size",
        type: "select",
        default: "detail",
        options: TEXT_SIZE_OPTIONS,
      },
    ],
    kind: () => null,
    draw(el, t) {
      // What's placed on the GA sheets, as the Schedules tab lists it (v0.5 A71); kept up to date like the other tables.
      const size = TEXT_SIZES[str(el, "size", "detail")] ?? TEXT_SIZES.detail!;
      const r = bomTable(t?.bom ?? [], size);
      return { prims: r.prims, terminals: [], body: { x: 0, y: 0, w: r.w, h: r.h } };
    },
  },
  {
    // The cut list (v0.8 E382): what's cut to length on the layouts, as the Schedules tab lists it.
    id: "cutlist",
    turnsText: true,
    bench: "annotate",
    name: "Cut list",
    group: "Tables",
    palette: true,
    params: [
      {
        key: "size",
        label: "Size",
        type: "select",
        default: "detail",
        options: TEXT_SIZE_OPTIONS,
      },
    ],
    kind: () => null,
    draw(el, t) {
      const size = TEXT_SIZES[str(el, "size", "detail")] ?? TEXT_SIZES.detail!;
      const r = cutTable(t?.cut ?? [], size);
      return { prims: r.prims, terminals: [], body: { x: 0, y: 0, w: r.w, h: r.h } };
    },
  },
  {
    id: "legend",
    turnsText: true,
    bench: "annotate",
    name: "Symbol legend",
    group: "Tables",
    palette: true,
    params: [
      { key: "cols", label: "Columns", type: "number", min: 1, max: 4, default: 2 },
      {
        key: "size",
        label: "Size",
        type: "select",
        default: "note",
        options: TEXT_SIZE_OPTIONS,
      },
    ],
    kind: () => null,
    draw(el, t) {
      const size = TEXT_SIZES[str(el, "size", "note")] ?? TEXT_SIZES.note!;
      const entries = t?.legend ?? [];
      if (!entries.length) {
        return { prims: [text(0, 2, "SYMBOL LEGEND: no parts drawn yet", size, "start", "label")], terminals: [], body: { x: 0, y: 0, w: 40, h: 3 } };
      }
      const r = legendTable(entries, num(el, "cols", 2, 1, 4), size);
      return { prims: r.prims, terminals: [], body: { x: 0, y: 0, w: r.w, h: r.h } };
    },
  },
  {
    id: "box",
    noRotate: true,
    bench: "annotate",
    name: "Box",
    group: "Drawing",
    palette: true,
    params: [
      { key: "w", label: "Width (units)", type: "number", min: 2, max: 200, default: 30 },
      { key: "h", label: "Height (units)", type: "number", min: 2, max: 120, default: 20 },
      { key: "dashed", label: "Dashed", type: "bool", default: false },
      { key: "heavy", label: "Heavy line", type: "bool", default: false },
    ],
    kind: () => null,
    draw(el) {
      const w = num(el, "w", 30, 2, 200);
      const h = num(el, "h", 20, 2, 120);
      const pts: Vec[] = [[0, 0], [w, 0], [w, h], [0, h], [0, 0]];
      const prim: Prim = { t: "line", pts, dash: bool(el, "dashed", false), w: bool(el, "heavy", false) ? 0.35 : W };
      return {
        prims: [prim, ...(el.label ? [text(0.6, 1.8, "{label}", TAG, "start", "label")] : [])],
        terminals: [],
        body: { x: 0, y: 0, w, h },
      };
    },
  },
  {
    id: "arrow",
    noRotate: true,
    bench: "annotate",
    name: "Arrow",
    group: "Drawing",
    palette: true,
    params: [
      // Its tip, from where it starts (the part's origin), in units: dragged by its handle.
      { key: "pts", label: "Points", type: "text", default: "12,0", hidden: true },
      {
        key: "heads",
        label: "Heads",
        type: "select",
        default: "end",
        options: [
          { value: "end", label: "At the tip" },
          { value: "both", label: "Both ends" },
        ],
      },
      { key: "dashed", label: "Dashed", type: "bool", default: false },
      { key: "heavy", label: "Heavy line", type: "bool", default: false },
    ],
    kind: () => null,
    draw(el) {
      const pts = [[0, 0] as Vec, ...parsePoints(str(el, "pts", "12,0")).slice(0, 1)];
      const tip = pts[1] ?? [12, 0];
      const w = bool(el, "heavy", false) ? 0.35 / UNIT_MM : W;
      const prims: Prim[] = [];
      const len = Math.hypot(tip[0], tip[1]) || 1;
      const u: Vec = [tip[0] / len, tip[1] / len];
      // A filled head 1.4 units long; the shaft stops at its base so a heavy line doesn't blunt it.
      const head = (at: Vec, dir: Vec): Prim => {
        const base: Vec = [at[0] - dir[0] * 1.4, at[1] - dir[1] * 1.4];
        const n: Vec = [-dir[1] * 0.5, dir[0] * 0.5];
        return { t: "poly", pts: [at, [base[0] + n[0], base[1] + n[1]], [base[0] - n[0], base[1] - n[1]]], fill: true };
      };
      const both = str(el, "heads", "end") === "both";
      const from: Vec = both ? [u[0] * 1.2, u[1] * 1.2] : [0, 0];
      const to: Vec = [tip[0] - u[0] * 1.2, tip[1] - u[1] * 1.2];
      prims.push({ t: "line", pts: [from, to], w, dash: bool(el, "dashed", false) }, head(tip, u));
      if (both) prims.push(head([0, 0], [-u[0], -u[1]]));
      const x = Math.min(0, tip[0]);
      const y = Math.min(0, tip[1]);
      return { prims, terminals: [], body: { x, y, w: Math.abs(tip[0]), h: Math.abs(tip[1]) } };
    },
  },
  {
    id: "highlight",
    noRotate: true,
    bench: "annotate",
    name: "Highlight",
    group: "Drawing",
    palette: true,
    params: [
      { key: "w", label: "Width (units)", type: "number", min: 1, max: 150, default: 20 },
      { key: "h", label: "Height (units)", type: "number", min: 1, max: 90, default: 3 },
      {
        key: "colour",
        label: "Colour",
        type: "select",
        default: "yellow",
        options: HIGHLIGHT_COLOURS.map((c) => ({ value: c.value, label: c.label })),
      },
    ],
    kind: () => null,
    draw(el) {
      // A translucent marker band: what's under it still reads.
      const w = num(el, "w", 20, 1, 150);
      const h = num(el, "h", 3, 1, 90);
      const tint = HIGHLIGHT_COLOURS.find((c) => c.value === str(el, "colour", "yellow"))?.css ?? HIGHLIGHT_COLOURS[0]!.css;
      return { prims: [{ t: "poly", pts: [[0, 0], [w, 0], [w, h], [0, h]], fill: true, tint }], terminals: [], body: { x: 0, y: 0, w, h } };
    },
  },
  {
    id: "callout",
    noRotate: true,
    bench: "annotate",
    name: "Call-out",
    group: "Drawing",
    palette: true,
    params: [
      // Auto: numbered 1, 2, 3… on its sheet in the order they were placed, skipping numbers set by hand (6).
      { key: "auto", label: "Auto (numbered in order on the sheet)", type: "bool", default: true },
      { key: "n", label: "Number", type: "number", min: 1, max: 999, default: 1, when: (el) => el.params.auto === false, fixed: "Numbered automatically" },
    ],
    kind: () => null,
    draw(el, t) {
      const n = el.params.auto !== false && t?.name ? t.name : String(Math.round(num(el, "n", 1, 1, 999)));
      const r = Math.max(1.6, textWidth(n, TAG) / 2 + 0.6);
      return {
        prims: [circle(0, 0, r), text(0, (TAG * CAP_HEIGHT) / 2, n, TAG, "middle", "label")],
        terminals: [],
        body: { x: -r, y: -r, w: 2 * r, h: 2 * r },
      };
    },
  },
  {
    id: "polygon",
    noRotate: true,
    bench: "annotate",
    name: "Polygon",
    group: "Drawing",
    // Drawn point by point with its own tool (the palette entry starts it).
    palette: true,
    params: [
      // Its corners after the first (the part's origin), in units.
      { key: "pts", label: "Points", type: "text", default: "10,0 10,6", hidden: true },
      { key: "dashed", label: "Dashed", type: "bool", default: false },
      { key: "heavy", label: "Heavy line", type: "bool", default: false },
    ],
    kind: () => null,
    draw(el) {
      const pts: Vec[] = [[0, 0], ...parsePoints(str(el, "pts", "10,0 10,6"))];
      const w = bool(el, "heavy", false) ? 0.35 / UNIT_MM : W;
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      const x = Math.min(...xs);
      const y = Math.min(...ys);
      return {
        prims: [{ t: "line", pts: [...pts, pts[0]!], w, dash: bool(el, "dashed", false) }],
        terminals: [],
        body: { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y },
      };
    },
  },
  {
    id: "image",
    bench: "annotate",
    name: "Picture",
    group: "Drawing",
    // Placed from the list like any part (its file chosen in its properties), or pasted or dropped onto the sheet.
    palette: true,
    params: [
      { key: "asset", label: "Picture", type: "text", default: "", hidden: true },
      // How it was taken of the 3D view (v0.9 E159), for *Retake*; empty on any other picture.
      { key: "shot", label: "Taken", type: "text", default: "", hidden: true },
      { key: "w", label: "Width (units)", type: "number", min: 2, max: 200, default: 30 },
      { key: "h", label: "Height (units)", type: "number", min: 2, max: 120, default: 20 },
    ],
    kind: () => null,
    draw(el) {
      // The picture itself is drawn from the project's assets; this is its frame.
      const w = num(el, "w", 30, 2, 200);
      const h = num(el, "h", 20, 2, 120);
      return { prims: [], terminals: [], body: { x: 0, y: 0, w, h } };
    },
  },
  {
    // One of the panel's label plates (v0.9 E926): named, and drawn from the panel as it is there (`PlateFace.svelte`).
    id: "plate-shown",
    noRotate: true,
    bench: "annotate",
    name: "Label plate",
    group: "Drawing",
    palette: true,
    params: [
      { key: "plate", label: "Plate", type: "text", default: "", hidden: true },
      { key: "w", label: "Width (units)", type: "number", min: 4, max: 140, default: 30, help: "Or drag its corner. Its shape is the plate's own, so its height goes with it" },
    ],
    kind: () => null,
    draw(el, t) {
      const w = num(el, "w", 30, 4, 140);
      // Its shape is the plate's; without the project, a plate's as it starts.
      const p = t?.plate ?? { w: 100, h: 30 };
      return { prims: [], terminals: [], body: { x: 0, y: 0, w, h: (w * p.h) / p.w } };
    },
  },
  // Components drawn alone (v0.9 E781): the *Symbols* of *Characters and fields*, on no list to place from.
  ...DRAWN_PARTS.map(
    (part): SymbolDef => ({
      id: part.id,
      bench: "annotate",
      name: part.name,
      group: "Drawing",
      palette: false,
      params: [
        { key: "length", label: "Length", unit: "units", type: "number", min: DRAWN_LENGTH, max: 60, default: DRAWN_LENGTH, help: "From the end of one lead to the end of the other, in units: cores and terminals side by side are 3 apart" },
        { key: "legs", label: "Legs", unit: "units", type: "number", min: 0, max: 30, default: 0, help: "Its leads turned down at their ends by this much, to stand on two terminals; the ends stay where they are" },
      ],
      kind: () => null,
      draw: (el) => drawPart(part, num(el, "length", DRAWN_LENGTH, DRAWN_LENGTH, 60), num(el, "legs", 0, 0, 30), el.rot),
    }),
  ),
  {
    id: "supply",
    flips: () => true,
    name: "Incoming supply",
    group: "Connection",
    palette: true,
    params: [
      // Picked from the project's supplies in Properties (v0.6 E29); its system is the supply's,
      // kept here so the arrows are drawn and wired without the project.
      { key: "supply", label: "Supply", type: "text", default: "", hidden: true },
      {
        key: "system",
        label: "System",
        type: "select",
        default: "3ph-n",
        hidden: true,
        // Short, as the symbol legend names it.
        options: [
          { value: "1ph", label: "single phase" },
          { value: "3ph", label: "3-phase" },
          { value: "3ph-n", label: "3-phase + neutral" },
          { value: "dc", label: "DC" },
          { value: "dc-split", label: "DC split" },
          { value: "ac-control", label: "AC control" },
        ],
      },
    ],
    kind: () => null,
    draw(el, t) {
      // Where power comes in from outside: an arrow down into each conductor of its supply,
      // 3 units apart like switch poles, each terminal named by its role and printed with the
      // conductor's name (v0.6 E29). The label says what it is (415V 3PH+N 50Hz).
      const roles = supplyRoles(el);
      // With no supply picked, the short names its terminals have: L1, L2, L3, N.
      const names = roles.map((r) => t?.names?.[r] ?? roleTerminal(r));
      const terms = roles.map(roleTerminal);
      const prims: Prim[] = [];
      const terminals: TerminalDef[] = [];
      // Text stays upright, so the names and label are placed for the way the
      // arrows point once turned and flipped: each name just beyond its arrow's
      // tail, the label clear of the names (above them, or below when the arrows
      // point up). Placed where they'll be drawn, so a flip doesn't move them
      // onto the arrows (v0.2.1 note 30).
      const tf = (v: Vec): Vec => rotate(drawnFlip(el) ? [v[0], -v[1]] : v, el.rot);
      const d = tf([0, 1]);
      const way = d[1] > 0 ? "down" : d[1] < 0 ? "up" : d[0] < 0 ? "left" : "right";
      const gap = 0.4;
      const cap = (size: number) => size * CAP_HEIGHT;
      const placed = (at: Vec, s: string, size: number, anchor: Anchor, role: TextRole): Prim => ({ t: "text", at, text: s, size, anchor, role, placed: true });
      const tails: Vec[] = [];
      const heads: Vec[] = [];
      names.forEach((name, i) => {
        const x = i * 3;
        prims.push(line([x, -2.6], [x, 0]), { t: "poly", pts: [[x - 0.45, -1.5], [x + 0.45, -1.5], [x, -0.6]], fill: true });
        const [tx, ty] = tf([x, -2.6]);
        tails.push([tx, ty]);
        heads.push(tf([x, 0]));
        const mid = ty + cap(DETAIL) / 2;
        prims.push(
          way === "down"
            ? placed([tx, ty - gap], name, DETAIL, "middle", "term")
            : way === "up"
              ? placed([tx, ty + gap + cap(DETAIL)], name, DETAIL, "middle", "term")
              : way === "left"
                ? placed([tx + gap, mid], name, DETAIL, "start", "term")
                : placed([tx - gap, mid], name, DETAIL, "end", "term"),
        );
        terminals.push({ name: terms[i]!, at: [x, 0], dir: "down" });
      });
      if (el.label) {
        // Centred on the arrows (65); with a width it wraps, growing away from the names.
        // Flipped, only the symbol turns over (v0.6 E5): the label stays where it was, placed
        // for the arrows as they are turned but not flipped.
        const tl = (v: Vec): Vec => rotate(v, el.rot);
        const dl = tl([0, 1]);
        const lway = dl[1] > 0 ? "down" : dl[1] < 0 ? "up" : dl[0] < 0 ? "left" : "right";
        const ltails = names.map((_, i) => tl([i * 3, -2.6]));
        const lheads = names.map((_, i) => tl([i * 3, 0]));
        const xs = ltails.map((t) => t[0]);
        const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
        const top = Math.min(...lheads.map((h) => h[1]));
        const tailY = ltails[0]![1];
        const heads0 = lheads[0]!;
        const label =
          lway === "down"
            ? { ...placed([cx, tailY - 1.8], "{label}", TAG, "middle", "label"), up: true }
            : lway === "up"
              ? placed([cx, tailY + 2 * gap + cap(DETAIL) + cap(TAG)], "{label}", TAG, "middle", "label")
              : lway === "left"
                ? placed([heads0[0] - 0.6, top - 0.9], "{label}", TAG, "start", "label")
                : placed([heads0[0] + 0.6, top - 0.9], "{label}", TAG, "end", "label");
        prims.push(label);
      }
      return { prims, terminals, body: { x: -0.5, y: -2.6, w: (names.length - 1) * 3 + 1, h: 2.6 } };
    },
  },
  {
    id: "junction",
    name: "Junction",
    group: "Drawing",
    palette: false,
    params: [],
    kind: () => null,
    draw() {
      return {
        prims: [circle(0, 0, 0.35, true)],
        terminals: [{ name: "j", at: [0, 0], dir: "any" }],
        body: { x: 0, y: 0, w: 0, h: 0 },
      };
    },
  },
];

/** Where a lamp's colour starts, from its centre (v0.8 E26: nearer than the 1.8 it was). */
export const LAMP_COLOUR_X = 1.2;
/** A lamp's radius: 2 units across (v0.8 E95, was 2.6). */
const LAMP_R = 1.0;
/** Where a lamp's test stub ends, its dot and terminal (v0.8 E142): a unit out from its right side. */
const LAMP_STUB = 2;

/** Distribution blocks and power rails: whole-unit taps, a name, a distribution. */
function barParams(): ParamDef[] {
  return [
    // A rail drawn as a *Feed* (v0.8 E143): just its conductor's name where a wire ends, no line; the same part.
    { key: "drawsAs", label: "Draws as", type: "select", default: "rail", options: [{ value: "rail", label: "Rail" }, { value: "feed", label: "Feed" }], when: (el) => el.symbol === "rail", hideOff: true },
    { key: "length", label: "Length (units)", type: "number", min: 2, max: 150, default: 20, when: (el) => !isFeed(el), hideOff: true },
    // Picked from the project's distribution list (Props); empty: Local, this bar alone.
    { key: "dist", label: "Supply", type: "text", default: "", hidden: true },
    // On a supply's conductor, its name and colour are the conductor's (v0.6 E29); a local one has its own.
    { key: "name", label: "Name", type: "text", default: "", when: (el) => !el.params.dist, hideOff: true, placeholder: "e.g. La" },
    { key: "bothEnds", label: "Name at both ends", type: "bool", default: false, when: (el) => !isFeed(el), hideOff: true },
    // The same colours as a wire (T4); its wires with none take it (v0.6 E4).
    { key: "colour", label: "Core colour", type: "select", default: "", options: BUSBAR_COLOUR_OPTIONS, when: (el) => !el.params.dist, hideOff: true },
  ];
}

/** A rail drawn as a *Feed* (v0.8 E143). */
export function isFeed(el: Element): boolean {
  return el.symbol === "rail" && el.params.drawsAs === "feed";
}

/**
 * A feed (v0.8 E143): its conductor's name, its number small after it, over the one point a wire is drawn to, and no
 * line. The first of feeds of one supply side by side carries their bracket and the supply's name over them.
 */
function drawFeed(el: Element, t: GeometryText | undefined): Omit<Geometry, "bbox"> {
  // Marked with its name (v0.8 E232): the name alone, no number after it.
  const name = t?.barName?.marked ? t.barName.number : (t?.barName?.conductor ?? (t?.name || str(el, "name", "")));
  const num = t?.barName?.marked ? "" : (t?.barName?.number ?? "");
  const nw = textWidth(name, TAG);
  const uw = num ? textWidth(num, DETAIL) + 0.3 : 0;
  // On the Earth (v0.8 E149): the earth sign before its name.
  const sw = t?.earth ? EARTH_SIGN_W : 0;
  const cap = TAG * CAP_HEIGHT;
  const capD = DETAIL * CAP_HEIGHT;
  // On the side of its point away from its wire (v0.8 E233): above (as before) or below, centred over the point;
  // at the left, ending clear of it; at the right, starting clear of it. Slid as a rail's name is (v0.7 E13).
  const side = t?.feedSide ?? "above";
  const [ox, oy] = el.namesAt?.left ?? [0, 0];
  const x0 = (side === "left" ? -0.5 - nw - uw : side === "right" ? 0.5 + sw : -(nw + uw - sw) / 2) + ox;
  const y0 = (side === "above" ? -0.5 : side === "below" ? 0.5 + cap : cap / 2) + oy;
  const prims: Prim[] = [{ ...text(x0, y0, name, TAG, "start", "note"), endName: "left" } as Prim];
  if (t?.earth) prims.push(...railEarthSign(x0 - EARTH_SIGN_W / 2, y0 - 0.95));
  if (num) prims.push({ ...text(x0 + nw + 0.3, y0, num, DETAIL, "start", "note"), endName: "left" } as Prim);
  const g = t?.feedGroup;
  const thin = lineUnits("thin");
  if (g && !g.column) {
    // A row: the bracket beyond the names, above or below, the supply's name beyond it.
    const a = -1.4 + ox;
    const b = g.to + 1.4 + ox;
    if (side === "below") {
      const y = 2.8 + oy;
      prims.push({ t: "line", pts: [[a, y - 0.4], [a, y], [b, y], [b, y - 0.4]], w: thin }, text((a + b) / 2, y + 0.5 + capD, g.name, DETAIL, "middle", "note"));
    } else {
      const y = -2.8 + oy;
      prims.push({ t: "line", pts: [[a, y + 0.4], [a, y], [b, y], [b, y + 0.4]], w: thin }, text((a + b) / 2, y - 0.5, g.name, DETAIL, "middle", "note"));
    }
  } else if (g) {
    // A column: the bracket down the side beyond the widest name, the supply's name beyond it, written up the page.
    const a = -cap / 2 - 0.6 + oy;
    const b = g.to + cap / 2 + 0.6 + oy;
    const w = g.width ?? nw + uw + sw;
    const mid = (a + b) / 2;
    if (side === "right") {
      const x = 0.5 + w + 0.9 + ox;
      prims.push({ t: "line", pts: [[x - 0.4, a], [x, a], [x, b], [x - 0.4, b]], w: thin }, { ...text(x + 0.5 + capD, mid, g.name, DETAIL, "middle", "note"), vertical: true } as Prim);
    } else {
      const x = -0.5 - w - 0.9 + ox;
      prims.push({ t: "line", pts: [[x + 0.4, a], [x, a], [x, b], [x + 0.4, b]], w: thin }, { ...text(x - 0.5, mid, g.name, DETAIL, "middle", "note"), vertical: true } as Prim);
    }
  }
  // Its body: the name's box and the point.
  const bx0 = Math.min(0, x0 - sw) - 0.2;
  const bx1 = Math.max(0, x0 + nw + uw) + 0.2;
  const by0 = Math.min(0, y0 - cap) - 0.2;
  const by1 = Math.max(0, y0) + (side === "above" ? 0 : 0.2);
  return { prims, terminals: [{ name: "0", at: [0, 0], dir: "any" }], body: { x: bx0, y: by0, w: bx1 - bx0, h: by1 - by0 } };
}

/** The room an earth sign takes beside a name (v0.8 E149), the gap to the name included. */
const EARTH_SIGN_W = 2;

/** The small earth sign (v0.8 E145) beside an earth rail's name (v0.8 E149): its stem's top at (cx, top). */
function railEarthSign(cx: number, top: number): Prim[] {
  const y = top + 0.55;
  return [line([cx, top], [cx, y]), line([cx - 0.7, y], [cx + 0.7, y]), line([cx - 0.45, y + 0.3], [cx + 0.45, y + 0.3]), line([cx - 0.2, y + 0.6], [cx + 0.2, y + 0.6])];
}

function drawBar(el: Element, t: GeometryText | undefined, weight: number, tagged: boolean): Omit<Geometry, "bbox"> {
  if (isFeed(el)) return drawFeed(el, t);
  const earth = t?.earth === true && el.symbol === "rail";
  const len = num(el, "length", 20, 2, 150);
  const name = t?.name ?? str(el, "name", "");
  const label = t?.label ?? el.label;
  // Each end's name can be dragged to its own place (v0.7 E13); the tag stays where it was.
  const [lx, ly] = el.namesAt?.left ?? [0, 0];
  const [rx, ry] = el.namesAt?.right ?? [0, 0];
  // On a supply (v0.8 E36): its number at 2.5 mm and its conductor's name small in brackets, `(L) 1` at the left end and
  // `1 (L)` at the right (v0.8 E39); a local one's name as it is. Each run's width, for the tag before it.
  type Run = { s: string; size: number };
  const nmb: Run[] = t?.barName?.number ? [{ s: t.barName.number, size: TAG }] : [];
  // Marked with its name (v0.8 E232): the name alone, in the number's place.
  const cond: Run[] = t?.barName && !t.barName.marked ? [{ s: `(${t.barName.conductor})`, size: DETAIL }] : [];
  // A pan's own line (v0.9 E396): the pan's name, small, outermost, as a breaker's way follows its tag (*F3 · 1L1*).
  const pan: Run[] = t?.barName?.pan ? [{ s: `· ${t.barName.pan}`, size: DETAIL }] : [];
  const panLeft: Run[] = t?.barName?.pan ? [{ s: `${t.barName.pan} ·`, size: DETAIL }] : [];
  const parts: Run[] = t?.barName ? [...nmb, ...cond, ...pan] : name ? [{ s: name, size: TAG }] : [];
  // Laid out left to right from where the name starts: before the left end, after the right one. The number is next
  // to the bar at both ends (v0.8 E39): `(FCCT) 9` at the left, `9 (FCCT)` at the right.
  const runs = (end: "left" | "right"): Run[] => (t?.barName ? (end === "left" ? [...panLeft, ...cond, ...nmb] : parts) : parts);
  const GAP = 0.45;
  const widthOf = (rs: Run[]) => rs.reduce((a, q) => a + textWidth(q.s, q.size), 0) + GAP * Math.max(0, rs.length - 1);
  const nameW = widthOf(parts);
  const endTexts = (end: "left" | "right"): Prim[] => {
    const out: Prim[] = [];
    let x = end === "left" ? -0.8 + lx - nameW : len + 0.8 + rx;
    const y = 0.45 + (end === "left" ? ly : ry);
    // An earth rail's sign (v0.8 E149): before its name at the left end, after it at the right.
    if (earth) out.push(...railEarthSign(end === "left" ? x - EARTH_SIGN_W / 2 : x + nameW + EARTH_SIGN_W / 2, y - 0.95));
    for (const q of runs(end)) {
      out.push({ ...text(x, y, q.s, q.size, "start", "note"), endName: end } as Prim);
      x += textWidth(q.s, q.size) + GAP;
    }
    // Its colour (v0.8 E132), small, just above the bar inside its end, as a wire's colour sits on its wire: the name
    // sits in the margin, so the code isn't added to it. A label of its own (v0.8 E155): slid along the rail by itself,
    // kept on it, and moving the name doesn't move it.
    if (t?.barName && t.barColour) {
      const w = textWidth(t.barColour, DETAIL);
      const base = end === "left" ? 0.4 : len - 0.4;
      const at = end === "left" ? Math.max(0, Math.min(len - w, base + (el.codesAt?.left ?? 0))) : Math.max(w, Math.min(len, base + (el.codesAt?.right ?? 0)));
      out.push({ ...text(at, -0.45, t.barColour, DETAIL, end === "left" ? "start" : "end", "note"), codeEnd: end, colourCode: true } as Prim);
    }
    return out;
  };
  return {
    prims: [
      earth ? { t: "line", pts: [[0, 0], [len, 0]], w: RAIL_EARTH_W, dash: "dashdot" } : heavy(weight, [0, 0], [len, 0]),
      // The name at the left end and the tag just before it, on the bar's line, clear
      // of the wires tapping it and of bars stacked above and below.
      ...endTexts("left"),
      ...(parts.length && el.params.bothEnds === true ? endTexts("right") : []),
      ...(tagged ? [text(parts.length ? -1.6 - nameW : -0.8, 0.45, "{tag}", TAG, "end", "tag")] : []),
      ...(label ? [text(len / 2, 2.2, "{label}", TAG, "middle", "label")] : []),
    ],
    terminals: railTerminals(el),
    body: { x: 0, y: -0.3, w: len, h: 0.6 },
  };
}

/** A distribution block or a power rail: both join everything on them (v0.3 §1). */
export function isBar(el: { symbol: string } | undefined): boolean {
  return el?.symbol === "busbar" || el?.symbol === "rail";
}

/** Rails and busbars can be tapped at any whole unit along their length. */
function railTerminals(el: Element): TerminalDef[] {
  const len = num(el, "length", 20, 2, 150);
  const out: TerminalDef[] = [];
  for (let i = 0; i <= len; i++) out.push({ name: String(i), at: [i, 0], dir: "any" });
  return out;
}

/**
 * Auxiliary contacts of an isolator or contactor, after the main poles.
 * Numbered in sequence with the usual function digits: NO x3/x4, NC x1/x2
 * (e.g. 13/14, 23/24, 31/32).
 */
/**
 * An isolator's main poles, in order (v0.8 E369): 1-2, 3-4…; a contactor's last *Normally closed main poles* are made
 * with its coil off and named R1-R2, R3-R4 (held, not drawn: R23).
 */
export function mainPoles(el: Pick<Element, "params">): { a: string; b: string; nc: boolean }[] {
  const poles = num(el as Element, "poles", 3, 1, 4);
  const nc = str(el as Element, "function", "isolator") === "contactor" ? Math.min(poles, num(el as Element, "mainNc", 0, 0, 4)) : 0;
  const out: { a: string; b: string; nc: boolean }[] = [];
  for (let i = 0; i < poles; i++) {
    const k = i - (poles - nc);
    out.push(k >= 0 ? { a: `R${2 * k + 1}`, b: `R${2 * k + 2}`, nc: true } : { a: `${2 * i + 1}`, b: `${2 * i + 2}`, nc: false });
  }
  return out;
}

export function isolatorAux(el: Element): { a: string; b: string; nc: boolean }[] {
  const no = num(el, "aux", 0, 0, 3);
  const nc = num(el, "auxNc", 0, 0, 3);
  const out: { a: string; b: string; nc: boolean }[] = [];
  // An overload relay's auxiliaries are numbered as makers number them (v0.7 E23): its normally
  // closed contact 95-96, its normally open one 97-98; NC first, as they sit on the relay.
  if (str(el, "function", "isolator") === "overload") {
    for (let i = 0; i < nc; i++) out.push(i ? { a: `${i}95`, b: `${i}96`, nc: true } : { a: "95", b: "96", nc: true });
    for (let i = 0; i < no; i++) out.push(i ? { a: `${i}97`, b: `${i}98`, nc: false } : { a: "97", b: "98", nc: false });
    return out;
  }
  for (let i = 0; i < no + nc; i++) {
    const isNc = i >= no;
    out.push({ a: `${i + 1}${isNc ? 1 : 3}`, b: `${i + 1}${isNc ? 2 : 4}`, nc: isNc });
  }
  return out;
}

/** How far a socket outlet's contacts move down for what's built in ahead of them (v0.9 E219). */
const SOCKET_ROOM = 4;
/** Where the handle of an isolator built into one is, in its box left of its first pole (v0.9 E217). */
const SOCKET_HANDLE = -2.1;

/** The thermal mark (v0.7 E23): a step, the bimetal that trips a motor's protection, centred at (cx, cy). */
function thermalMark(cx: number, cy: number): Prim[] {
  return [line([cx - 0.6, cy + 0.25], [cx - 0.2, cy + 0.25], [cx - 0.2, cy - 0.25], [cx + 0.2, cy - 0.25], [cx + 0.2, cy + 0.25], [cx + 0.6, cy + 0.25])];
}

/** A breaker of any kind (v0.7 E23): protection a supply carries through, not a switch. */
export function isProtective(el: Pick<Element, "symbol" | "params">): boolean {
  const f = el.params.function;
  return el.symbol === "isolator" && (f === "breaker" || f === "rcd" || f === "overload" || f === "mpcb");
}

/**
 * A plant view's pins as its params carry them (ops.ts plantPinsParam):
 * number, as printed, id, label under its run; a module's also its point
 * and that point's job label.
 */
export function parsePlantPins(s: string): { pin: string; printed: string; id: string; label: string; point: string; job: string; shownAs: PortKind | ""; connector?: FibreConnector }[] {
  try {
    const v = JSON.parse(s || "[]");
    if (!Array.isArray(v)) return [];
    return v
      .filter((r): r is string[] => Array.isArray(r) && typeof r[0] === "string")
      .map((r) => ({
        pin: r[0]!,
        printed: String(r[1] ?? r[0]),
        id: String(r[2] ?? ""),
        label: String(r[3] ?? ""),
        point: String(r[4] ?? ""),
        job: String(r[5] ?? ""),
        shownAs: (PORT_KINDS.find((k) => k.value === r[6])?.value ?? "") as PortKind | "",
        ...(r[7] === "sc" || r[7] === "lc" ? { connector: r[7] as FibreConnector } : {}),
      }));
  } catch {
    return [];
  }
}

/** One box of a controller map: a module in rail order, or a spare slot. */
export interface MapEntry {
  tag: string;
  address: number;
  maker: string;
  model: string;
  type: string;
  /** Every view's sheet-column. */
  where: string;
  spare?: boolean;
  /** Its channels, where the map shows its IO assignments (E742): each one's name, the point on it and its signal. */
  io?: { ch: string; on: string; signal: string }[];
}

/**
 * How a controller map's boxes are set out: all of a width, as many to a row as fit, a row as tall as its tallest, so
 * they stay in line. With its IO assignments a box runs on down, a ruled line a channel: its name, the point, its signal.
 */
function mapLayout(entries: MapEntry[], width: number) {
  const lh = DETAIL * 1.45;
  const pad = 0.8;
  const r = 1.1;
  const lines = (e: MapEntry) => (e.spare ? ["SPARE", "I/O"] : [e.maker.toUpperCase(), e.model.toUpperCase(), e.type, e.where]);
  const wide = (list: string[]) => Math.max(0, ...list.map((l) => textWidth(l, DETAIL)));
  const all = entries.flatMap((e) => e.io ?? []);
  // The columns start at the same place in every box: a map's read across as well as down. A signal's at the right, so
  // a row needs room for its own two, not for the longest of each (v0.9 E742: a port's protocol made every box wider).
  const cols = { ch: wide(all.map((c) => c.ch)) + 1 };
  const ioW = all.length ? cols.ch + Math.max(...all.map((c) => textWidth(c.on, DETAIL) + (c.signal ? textWidth(c.signal, DETAIL) + 1.2 : 0))) : 0;
  const boxW = Math.ceil(Math.max(14, ioW, ...entries.map((e) => Math.max(textWidth(e.spare ? "" : e.tag, TAG) + 2 * r + 1.5, wide(lines(e))))) + 2 * pad);
  const headH = Math.ceil(pad * 2 + TAG * 1.4 + 4 * lh);
  const rowH = 1.6;
  const per = Math.max(1, Math.floor((width + 0.5) / boxW));
  const highs: number[] = [];
  entries.forEach((e, i) => (highs[Math.floor(i / per)] = Math.max(highs[Math.floor(i / per)] ?? 0, headH + Math.ceil((e.io?.length ?? 0) * rowH))));
  const tops = highs.map((_, k) => highs.slice(0, k).reduce((a, h) => a + h + 1, 0));
  const at = (i: number) => ({ x: (i % per) * boxW, y: tops[Math.floor(i / per)]!, h: highs[Math.floor(i / per)]! });
  return { lh, pad, r, lines, cols, boxW, headH, rowH, at, w: Math.min(entries.length, per) * boxW, h: highs.reduce((a, h) => a + h + 1, -1) };
}

/** Where each box of a controller map is, from the map's origin: its middle (v0.4.x T9, module tags from the map). */
export function controllerMapSlots(entries: MapEntry[], width: number): Vec[] {
  const m = mapLayout(entries, width);
  return entries.map((_, i) => { const b = m.at(i); return [b.x + m.boxW / 2, b.y + b.h / 2]; });
}

/**
 * A controller map (controller.md §5): one box per module in rail order,
 * each with its tag and bus address (in a circle), maker, model, type and
 * where it's drawn; spare slots dashed. Wraps onto more rows to fit.
 */
export function controllerMap(entries: MapEntry[], width: number): { prims: Prim[]; w: number; h: number } {
  if (!entries.length) return { prims: [text(0, 2, "CONTROLLER MAP: no modules yet (Controllers…)", TAG, "start", "label")], w: 40, h: 3 };
  const { lh, pad, r, lines, cols, boxW, headH, rowH, at, w, h } = mapLayout(entries, width);
  const prims: Prim[] = [];
  entries.forEach((e, i) => {
    const { x, y, h: boxH } = at(i);
    const pts: Vec[] = [[x, y], [x + boxW, y], [x + boxW, y + boxH], [x, y + boxH], [x, y]];
    prims.push(e.spare ? { t: "line", pts, dash: true, w: W } : line(...pts));
    const ty = y + pad + TAG * CAP_HEIGHT;
    if (!e.spare) prims.push(text(x + pad, ty, e.tag, TAG, "start", "tag"));
    // The bus address, circled, top right.
    const cx = x + boxW - pad - r;
    const cy = y + pad + r;
    prims.push(circle(cx, cy, r), text(cx, cy + (DETAIL * CAP_HEIGHT) / 2, String(e.address), DETAIL, "middle", "note"));
    lines(e).forEach((l, k) => {
      if (l) prims.push(text(x + pad, y + pad + TAG * 1.4 + (k + 1) * lh - 0.3, l, DETAIL, "start", "note"));
    });
    (e.io ?? []).forEach((c, k) => {
      const top = y + headH + k * rowH;
      const base = top + rowH / 2 + (DETAIL * CAP_HEIGHT) / 2;
      prims.push(line([x, top], [x + boxW, top]), text(x + pad, base, c.ch, DETAIL, "start", "note"));
      if (c.on) prims.push(text(x + pad + cols.ch, base, c.on, DETAIL, "start", "note"));
      if (c.signal) prims.push(text(x + boxW - pad, base, c.signal, DETAIL, "end", "note"));
    });
    // Its last line closed off where the row's tallest goes on under it.
    if (e.io?.length && headH + e.io.length * rowH < boxH - 0.5) prims.push(line([x, y + headH + e.io.length * rowH], [x + boxW, y + headH + e.io.length * rowH]));
  });
  return { prims, w, h };
}

/** Module view sizes, grid units. */
export const MODULE = {
  /** Room for the channel names (AO1) over the id boxes. */
  groups: 2.5,
  /** Room for the heading (ANALOGUE OUTPUTS) over the channel names. */
  heading: 2.5,
  /** Job labels start this far under the terminals, along the wire. */
  labelGap: 0.8,
};

/** A plant view's tag line(s): its tag, and the places of its other views after it (v0.6 E28). */
function viewTagLines(t: GeometryText | undefined, width: number): TextSeg[][] {
  const tag = t?.tag ?? "";
  if (!tag) return [[{ text: "{tag}", size: TAG, role: "tag" }]];
  const lines = tagWithPlaces(tag, t?.views ?? [], width);
  // Alone on one line, it's the tag as any part's.
  return lines.length === 1 && lines[0]!.length === 1 ? [[{ text: "{tag}", size: TAG, role: "tag" }]] : lines;
}

/**
 * A port's symbol (v0.6 E48), in the place of a terminal's box and number:
 * `c` is the middle of the box's edge on the view's edge, `out` the way out
 * of the view. Drawn face on, 1.8 across, its connector's lip toward the edge.
 */
export function portPrims(kind: PortKind, c: Vec, out: Dir, connector?: FibreConnector): Prim[] {
  // Local: u across the edge, v into the view from the edge.
  const map = ([u, v]: Vec): Vec => {
    switch (out) {
      case "up":
        return [c[0] + u, c[1] + v];
      case "down":
        return [c[0] + u, c[1] - v];
      case "left":
        return [c[0] + v, c[1] + u];
      default:
        return [c[0] - v, c[1] + u];
    }
  };
  const shape = (...pts: Vec[]): Prim => ({ t: "line", pts: [...pts, pts[0]!].map(map) });
  const solid = (...pts: Vec[]): Prim => ({ t: "poly", pts: pts.map(map), fill: true });
  switch (kind) {
    case "ethernet": {
      // RJ45 as a socket (v0.8 E146): its outline, the latch's step at the edge, a row of pins at the far side. The
      // size it was, so nothing beside it moves.
      const pins: Prim[] = [];
      for (let i = 0; i < 7; i++) {
        const u = -0.6 + i * 0.2;
        pins.push({ t: "line", pts: [map([u, 1.9]), map([u, 1.54])] });
      }
      return [
        shape([-0.8, 0.3], [0.8, 0.3], [0.8, 1.9], [-0.8, 1.9]),
        { t: "line", pts: ([[-0.47, 0.3], [-0.47, 0.66], [-0.2, 0.66], [-0.2, 0.9], [0.2, 0.9], [0.2, 0.66], [0.47, 0.66], [0.47, 0.3]] as Vec[]).map(map) },
        ...pins,
      ];
    }
    case "fibre":
      // By its connector (v0.8 E330), each in the socket's outline. SC duplex: two square ferrules side by side (E324's).
      // LC duplex: two small round ones. SFP: a cage, one slot across it, its latch tab at the edge.
      if (connector === "sc") return [shape([-0.8, 0.3], [0.8, 0.3], [0.8, 1.9], [-0.8, 1.9]), shape([-0.55, 0.8], [-0.1, 0.8], [-0.1, 1.5], [-0.55, 1.5]), shape([0.1, 0.8], [0.55, 0.8], [0.55, 1.5], [0.1, 1.5])];
      if (connector === "lc") return [shape([-0.8, 0.3], [0.8, 0.3], [0.8, 1.9], [-0.8, 1.9]), { t: "circle", c: map([-0.33, 1.15]), r: 0.22 }, { t: "circle", c: map([0.33, 1.15]), r: 0.22 }];
      return [shape([-0.8, 0.3], [0.8, 0.3], [0.8, 1.9], [-0.8, 1.9]), shape([-0.6, 0.85], [0.6, 0.85], [0.6, 1.35], [-0.6, 1.35]), { t: "line", pts: [map([-0.25, 0.3]), map([-0.25, 0.6]), map([0.25, 0.6]), map([0.25, 0.3])] }];
    case "usb-a":
      // Wide and flat, its tongue a bar inside.
      return [shape([-0.9, 0.7], [0.9, 0.7], [0.9, 1.5], [-0.9, 1.5]), solid([-0.6, 0.95], [0.6, 0.95], [0.6, 1.2], [-0.6, 1.2])];
    case "usb-b":
      // Square, its far corners cut, a square tongue inside.
      return [shape([-0.75, 0.3], [0.75, 0.3], [0.75, 1.5], [0.4, 1.9], [-0.4, 1.9], [-0.75, 1.5]), solid([-0.3, 0.75], [0.3, 0.75], [0.3, 1.35], [-0.3, 1.35])];
    case "usb-micro-b":
      // A flat trapezoid, wide at the edge.
      return [shape([-0.9, 0.85], [0.9, 0.85], [0.6, 1.4], [-0.6, 1.4])];
    default: {
      // USB-C: a rounded slot, its tongue a line along it.
      const r = 0.3;
      const pts: Vec[] = [];
      for (let i = 0; i <= 6; i++) pts.push([0.9 - r + r * Math.sin((i * Math.PI) / 6), 1.1 - r * Math.cos((i * Math.PI) / 6)]);
      for (let i = 0; i <= 6; i++) pts.push([-0.9 + r - r * Math.sin((i * Math.PI) / 6), 1.1 + r * Math.cos((i * Math.PI) / 6)]);
      return [shape(...pts), { t: "line", pts: [map([-0.5, 1.1]), map([0.5, 1.1])] }];
    }
  }
}

/** Plant view sizes, grid units. */
/**
 * A tag broken to fit a width (v0.4.x F4): only at a hyphen (kept at the end
 * of its line), and only when the whole tag is wider than the width.
 */
export function wrapTag(tag: string, size: number, width: number): string[] {
  if (textWidth(tag, size) <= width) return [tag];
  const parts = tag.split(/(?<=-)/);
  const out: string[] = [];
  let cur = "";
  for (const p of parts) {
    if (cur && textWidth(cur + p, size) > width) {
      out.push(cur);
      cur = p;
    } else cur += p;
  }
  if (cur) out.push(cur);
  return out;
}

/** A run of text on a line, at its own size. */
export interface TextSeg {
  text: string;
  size: number;
  role: TextRole;
}
/** The space between a tag and the places after it. */
const PLACES_GAP = 0.5;
/** How wide a line of runs is. */
export function segsWidth(line: TextSeg[]): number {
  return line.reduce((w, s, i) => w + (i ? PLACES_GAP : 0) + textWidth(s.text, s.size), 0);
}
/** Where a plant's other views are, in brackets: `(2-25, 3-40)`. */
export const placesText = (places: string[]) => `(${places.join(", ")})`;

/**
 * A plant view's tag with the places of the plant's other views after it, in
 * brackets at a wire colour's size (v0.6 E28): `U1-30 (2-25, 3-40)`. A long
 * list wraps at a comma within the width, as a long tag wraps at a hyphen.
 */
export function tagWithPlaces(tag: string, places: string[], width: number): TextSeg[][] {
  const lines: TextSeg[][] = wrapTag(tag, TAG, width).map((l) => [{ text: l, size: TAG, role: "tag" }]);
  if (!places.length) return lines;
  const tokens = places.map((p, i) => `${i === 0 ? "(" : ""}${p}${i === places.length - 1 ? ")" : ","}`);
  const seg = (text: string): TextSeg => ({ text, size: DETAIL, role: "xref" });
  let line = lines[lines.length - 1]!;
  let cur = "";
  for (const tok of tokens) {
    const next = cur ? `${cur} ${tok}` : tok;
    const room = width - (line.length ? segsWidth(line) + PLACES_GAP : 0);
    if (textWidth(next, DETAIL) <= room) {
      cur = next;
      continue;
    }
    if (cur) line.push(seg(cur));
    if (cur || line.length) {
      line = [];
      lines.push(line);
    }
    cur = tok;
  }
  line.push(seg(cur));
  return lines;
}

/** A module view's title line in runs: its places, after its tag, at a wire colour's size (v0.6 E28). */
export function titleSegs(line: string, places: string[] | undefined): TextSeg[] {
  const b = places?.length ? placesText(places) : "";
  const i = b ? line.indexOf(` ${b}`) : -1;
  if (i < 0) return [{ text: line, size: TAG, role: "tag" }];
  const rest = line.slice(i + 1 + b.length).trim();
  return [
    { text: line.slice(0, i), size: TAG, role: "tag" },
    { text: b, size: DETAIL, role: "xref" },
    ...(rest ? [{ text: rest, size: TAG, role: "tag" } as TextSeg] : []),
  ];
}

/** Where each line of runs goes, down from the first's baseline: each a line of its own size below the one before. */
export function lineOffsets(lines: TextSeg[][]): number[] {
  let y = 0;
  return lines.map((l, i) => (i ? (y += Math.max(...l.map((x) => x.size)) * 1.35) : 0));
}

/** A text out of the label block: a module's title inside its outline isn't dragged (v0.8 E144). */
const unblock = (p: Prim): Prim => (p.t === "text" ? ({ ...p, block: false } as Prim) : p);

/** A line of runs as text prims, from x (or centred on it), all in the label block. */
export function segPrims(line: TextSeg[], x: number, y: number, anchor: "start" | "middle"): Prim[] {
  if (line.length === 1) return [{ ...text(x, y, line[0]!.text, line[0]!.size, anchor, line[0]!.role), block: true } as Prim];
  let at = anchor === "middle" ? x - segsWidth(line) / 2 : x;
  return line.map((s) => {
    const p = { ...text(at, y, s.text, s.size, "start", s.role), block: true } as Prim;
    at += textWidth(s.text, s.size) + PLACES_GAP;
    return p;
  });
}

/**
 * A module view's title row wrapped to a width (v0.4.x F5): at its " · "
 * separators, the separator ending the line; a part wider than the width
 * by itself keeps a line of its own.
 */
export function wrapTitle(title: string, size: number, width: number): string[] {
  if (textWidth(title, size) <= width) return [title];
  const parts = title.split(" · ");
  const out: string[] = [];
  let cur = "";
  for (const p of parts) {
    const next = cur ? `${cur} · ${p}` : p;
    if (cur && textWidth(next, size) > width) {
      out.push(`${cur} ·`);
      cur = p;
    } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}

/** Group names never wrap narrower than this (v0.4.x F4). */
const GROUP_MIN = 8;
/** Line spacing of wrapped text under a view, as a share of its size. */
const LINE = 1.25;

export const PLANT = {
  /**
   * Terminals 3 units apart, as poles are, so a part wires straight down onto
   * them (v0.6 E1): anything side by side that takes a wire is 3 apart.
   */
  pitch: 3,
  /** A terminal's box is 2 units wide, its name up it, leaving a unit between boxes (v0.6 E1). */
  box: 2,
  /** A group's line (v0.6 E1): this far from the boxes; a clear gap from afar. Flat since v0.8 E215: no turned-back ends. */
  bracketGap: 1,
  bracketEnd: 0.4,
  /** The room the bracket takes, added between the boxes and the group's name. */
  bracketRoom: 1.1,
  /** Room under the boxes for the group names. */
  below: 3,
  /** Group names, in capitals, at 1.8 mm: words, not codes (v0.7 E12). A module's heading stays 2.5 mm. */
  group: textUnits("detail"),
};

/**
 * A view's least width (v0.6 E6): as wide as its terminals, names and mark
 * need, edge to edge, before any width is typed. A typed width is the width
 * drawn, and only one wider than this is kept.
 */
export function viewLeastWidth(el: Element): number {
  return viewLayout({ ...el, params: { ...el.params, span: 0 } }).w;
}

/**
 * The width a plant view's tag, description and information wrap to: its
 * *Text width* where one is set (the coils' label width), so a long
 * description can run wider than the box; else the box plus 1.5 units each
 * side, never narrower than 12 (v0.4.x F4).
 */
export function viewTextWidth(el: Element, boxW: number): number {
  const set = typeof el.params.labelWidth === "number" && el.params.labelWidth > 0 ? el.params.labelWidth : 0;
  return set || Math.max(boxW + 3, 12);
}

/** A view's width as drawn (v0.6 E6): its typed width, or its least. */
export function viewWidth(el: Element): number {
  return viewLayout(el).w;
}

/**
 * A group's bracket (v0.6 E1): a thin line beside its boxes, from the outside
 * edge of its first box to the outside edge of its last, both ends turned
 * back towards the boxes a short way. `at` is how far from the boxes' edge,
 * `out` the way away from them (+1 or -1), on the axis across the boxes.
 */
export function groupBracket(from: number, to: number, edge: number, out: 1 | -1, across: boolean): Prim {
  const a = from - PLANT.box / 2;
  const b = to + PLANT.box / 2;
  const y = edge + out * PLANT.bracketGap;
  // A flat line from the outside edge of its first box to the outside edge of its last, with no turned-up ends
  // (v0.8 E215); its gap from the boxes and the group's name stay where they were.
  const pts: Vec[] = across ? [[a, y], [b, y]] : [[y, a], [y, b]];
  return { t: "line", pts, w: lineUnits("thin") };
}

/** Does a parameter apply to this element as it's set now? */
/** A part's name, as its settings make it (a motor set to Pump is a Pump, A56). */
export function partName(el: Element): string {
  const def = requireSymbol(el.symbol);
  return def.nameFor?.(el) ?? def.name;
}

export function paramApplies(def: ParamDef, el: Element, project?: Project): boolean {
  return !def.when || def.when(el, project);
}

/** Can this part be flipped as it's set now (v0.6 E5)? */
export function canFlip(el: Element): boolean {
  return !!getSymbol(el.symbol)?.flips?.(el);
}

/** Is it drawn flipped: flipped, and a part that flips as it's set now (v0.6 E5)? */
export function drawnFlip(el: Element): boolean {
  return !!el.flip && canFlip(el);
}

/** Does this part turn with `R` (v0.5 A39)? */
export function canRotate(el: Pick<Element, "symbol">): boolean {
  const def = getSymbol(el.symbol);
  // A link end turns too (v0.7 E3): turned by hand, it stops following its wire.
  return !def?.noRotate;
}

/** Which way a link end at `at` points: away from its wire, which comes from `other` (v0.6 E5: always from its wire). */
export function linkEndTurn(at: Vec, other: Vec): Rotation {
  const dx = other[0] - at[0];
  const dy = other[1] - at[1];
  // Its shape runs along +y when level, with its wire arriving from above.
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 270 : 90;
  return dy > 0 ? 180 : 0;
}

/** What R does to a part's turn: a quarter turn, or for text level and turned in turn (A29). */
export function nextRotation(symbol: string, rot: Rotation): Rotation {
  if (getSymbol(symbol)?.turnsText) return rot ? 0 : 270;
  return ((rot + 90) % 360) as Rotation;
}

/**
 * The turns a part takes (v0.9 E440), for its *Rotation* drop-down: none for one that doesn't turn (no row), level or
 * turned to read up the page for text, else all four quarter turns.
 */
export function turnsOf(symbol: string): Rotation[] {
  const def = getSymbol(symbol);
  if (!def || def.noRotate) return [];
  return def.turnsText ? [0, 270] : [0, 90, 180, 270];
}

/** A turn a part can have: none for one that doesn't turn; level or turned (270) for text. */
export function allowedRotation(symbol: string, rot: Rotation): Rotation {
  const def = getSymbol(symbol);
  if (!def || def.noRotate) return 0;
  if (def.turnsText) return rot ? 270 : 0;
  return rot;
}

const BY_ID = new Map(SYMBOLS.map((s) => [s.id, s]));

/** Which workbench an element is edited in. */
export function benchOf(el: Pick<Element, "symbol">): "draft" | "annotate" {
  return getSymbol(el.symbol)?.bench ?? "draft";
}

export function listSymbols(): SymbolDef[] {
  return SYMBOLS;
}

export function getSymbol(id: string): SymbolDef | undefined {
  return BY_ID.get(id);
}

export function requireSymbol(id: string): SymbolDef {
  const s = BY_ID.get(id);
  if (!s) throw new Error(`Unknown symbol "${id}"`);
  return s;
}

/** Default params for a symbol. */
export function defaultParams(symbolId: string): Record<string, ParamValue> {
  const out: Record<string, ParamValue> = {};
  for (const p of requireSymbol(symbolId).params) out[p.key] = p.default;
  return out;
}

// ---------------------------------------------------------------------------
// Geometry

/** Flip top to bottom (y → -y), before rotating. Text stays upright and reads the same way. */
/** Flip top to bottom about the line y = a (0: the part's origin). */
function flipPrim(p: Prim, a = 0): Prim {
  const f = (v: Vec): Vec => [v[0], 2 * a - v[1]];
  switch (p.t) {
    case "line":
    case "poly":
      return { ...p, pts: p.pts.map(f) };
    case "circle":
    case "ellipse":
      return { ...p, c: f(p.c) };
    case "arc":
      return { ...p, from: f(p.from), to: f(p.to), sweep: p.sweep ? 0 : 1 };
    case "text": {
      if (p.placed) return p;
      // Text is placed by its baseline: keep it on the same side of what it labels.
      if (p.vertical) return { ...p, at: f(p.at) };
      const lift = p.size * CAP_HEIGHT;
      return { ...p, at: [p.at[0], 2 * a - p.at[1] + lift] };
    }
  }
}
const flipDir = (d: Dir): Dir => (d === "up" ? "down" : d === "down" ? "up" : d);
const flipVec = (v: Vec, a = 0): Vec => [v[0], 2 * a - v[1]];
const flipRect = (r: Rect, a = 0): Rect => ({ x: r.x, y: 2 * a - r.y - r.h, w: r.w, h: r.h });

/**
 * The line a part flips about (v0.6 E5): its origin, or for a plant view the
 * middle of its box, so the box stays where it is and its terminals go to the
 * other edge, the label left where it was.
 */

function rotatePrim(p: Prim, rot: Rotation): Prim {
  if (rot === 0) return p;
  switch (p.t) {
    case "line":
    case "poly":
      return { ...p, pts: p.pts.map((v) => rotate(v, rot)) };
    case "circle":
      return { ...p, c: rotate(p.c, rot) };
    case "ellipse":
      return rot === 90 || rot === 270 ? { ...p, c: rotate(p.c, rot), rx: p.ry, ry: p.rx } : { ...p, c: rotate(p.c, rot) };
    case "arc":
      return { ...p, from: rotate(p.from, rot), to: rotate(p.to, rot) };
    case "text": {
      if (p.placed) return p;
      // Text stays upright. Text beside a vertical symbol ends up above or
      // below it once turned, so centre it there.
      let at = rotate(p.at, rot);
      let anchor = p.anchor;
      if (rot === 180) anchor = anchor === "start" ? "end" : anchor === "end" ? "start" : anchor;
      if (p.vertical && (rot === 90 || rot === 270)) return { ...p, at, vertical: false, anchor: "middle" };
      if (p.vertical) return { ...p, at };
      if (rot === 90 || rot === 270) {
        anchor = "middle";
        // Terminal numbers sit just above a horizontal lead, not on it.
        if (p.role === "term") at = [at[0], Math.min(at[1], 0) - 0.45];
      }
      return { ...p, at, anchor };
    }
  }
}

/** Where a line of text sits: its width from the font's measures, cap height up from its baseline. */
export function textBounds(p: Extract<Prim, { t: "text" }>): Rect {
  const w = textWidth(p.text, p.size);
  const h = p.size * CAP_HEIGHT;
  const k = p.anchor === "middle" ? 0.5 : p.anchor === "end" ? 1 : 0;
  // Vertical text reads up the page: its length runs upwards from the anchor.
  if (p.vertical) return { x: p.at[0] - h, y: p.at[1] - w * (1 - k), w: h, h: w };
  return { x: p.at[0] - w * k, y: p.at[1] - h, w, h };
}

function primBounds(p: Prim): Rect | null {
  const fromPts = (pts: Vec[]): Rect => {
    const xs = pts.map((v) => v[0]);
    const ys = pts.map((v) => v[1]);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  };
  switch (p.t) {
    case "line":
    case "poly":
      return fromPts(p.pts);
    case "circle":
      return { x: p.c[0] - p.r, y: p.c[1] - p.r, w: 2 * p.r, h: 2 * p.r };
    case "ellipse":
      return { x: p.c[0] - p.rx, y: p.c[1] - p.ry, w: 2 * p.rx, h: 2 * p.ry };
    case "arc": {
      const r = fromPts([p.from, p.to]);
      return { x: r.x - p.r / 2, y: r.y - p.r / 2, w: r.w + p.r, h: r.h + p.r };
    }
    case "text":
      return null; // text is not part of the hit area
  }
}

export interface GeometryText {
  /** Tag as drawn. */
  tag: string;
  /** Its label is its coil's (v0.8 E362): a contactor's main contacts with none of their own. */
  fromCoil?: boolean;
  /** A contact apart from its selector (v0.8 E363): the positions it's made in, *I*, *0 + II*, beside it. */
  code?: string;
  /** Cross-reference under the tag (e.g. where the coil is). */
  xref?: string;
  /** What the part's device sets on it that changes no terminal (v0.8 E291): drawn in place of its own. */
  params?: Record<string, ParamValue>;
  /** A link end's own place (`2-7`, v0.8 E35), printed where it has no label. */
  own?: string;
  /** A plant view's sheet's boundary: its block's top and bottom, from the view's place. */
  strip?: [number, number];
  /** A plant or module view: the places of the plant's other views (v0.6 E28). */
  views?: string[];
  /** A plant view showing one of its sections (v0.8 E120): the other, and where it's drawn (sheet-column), if it is. */
  section?: { other: "power" | "controls"; at?: string };
  /** A module view's channels with nothing allocated or wired (v0.8 E144): *SPARE* under each. */
  spare?: string[];
  /** A plant view's maker and model, from its device, or *Generic* (v0.8 E139): a line under its description. */
  maker?: string;
  /** A lamp's test terminal fed *From a rail* (v0.8 E142): the rail's name, printed above its stub. */
  testRail?: string;
  /** A lamp's colour from its device (v0.8 E264): over its own, which is kept under it. */
  lampColour?: string;
  /** The first of feeds of one supply side by side (v0.8 E143): how far the last is along, and the supply's name. */
  /**
   * Feeds grouped (v0.8 E143, E233): `to` is the last one's offset along the row (or down the column); a column's
   * bracket stands beyond its widest name, `width`.
   */
  feedGroup?: { to: number; name: string; column?: boolean; width?: number };
  /** Which side of its point a feed's name sits (v0.8 E233): away from its wire. */
  feedSide?: "above" | "below" | "left" | "right";
  /** Label with any fields filled in. Defaults to the element's label. */
  label?: string;
  /** A link end whose wire is too short for its label: that label, which it prints (A27). */
  wireLabel?: { number?: string; colour?: string; size?: string; cable?: string };
  /** A busbar's name: its distribution's, or its own when it's local. */
  name?: string;
  /**
   * On a supply (v0.8 E36): a block's or rail's number and its conductor's name, printed `1 (L)`; on a pan's own line
   * with *Show pan ways* (v0.9 E396), the pan's name after them, `16 (PAN_L1) · PAN1`.
   */
  barName?: { number: string; conductor: string; marked?: boolean; pan?: string };
  /** A rail's or block's colour code, its own else its distribution's (v0.8 E132): `Rd`. */
  barColour?: string;
  /** An Incoming supply's conductors' names, by role (v0.6 E29). */
  names?: Partial<Record<ConductorRole, string>>;
  /** A power rail's supply's voltage band, which sets how heavy it's drawn (v0.5 A23). */
  band?: "elv" | "lv";
  /** A block or rail on the panel's Earth (v0.8 E149): an earth rail draws thin and dash-dot, the earth sign by its name. */
  earth?: boolean;
  /** A cable mark: where its cores cross it, and its words (E687). */
  cable?: { xs: number[]; text: string };
  /** A contact timed by its timer coil: the coil's function (on, off, on-off…), so the delay mark is drawn. */
  timed?: string;
  /** A contact's coil's type (v0.8 E75): its marks are numbered as that kind of device's are. */
  coil?: CoilType;
  /** A protective or switching part's rating from its device (v0.8 E107), printed in place of what's typed: *10 A type B*. */
  rating?: string;
  /** A loose terminal's number written up the page, the next too near for it across (v0.9 E244, `crowding.ts`). */
  up?: boolean;
  /** Its rating under its label on the left, with a wire or a part in its way on the right (v0.9 E244). */
  aside?: boolean;
  /** Where the rest of a plant drawn in pieces is (E743), beside its break: a view each, its points and its place, *ENABLE*, *ON 6-4*. */
  pieces?: [string, string][];
  /** A controller map's boxes. */
  modules?: MapEntry[];
  /** A network sheet's Draft (v0.9 E666): its part, drawn from the concept. */
  draft?: DraftDrawing;
  /** A run's block's lines (v0.8 E295): its tags, how many and what they are, its network and protocol (no addresses, v0.9 E678). */
  run?: string[];
  /** A block's parts where a set is ticked *List each on its block* (v0.8 E329): a set's line, or its heading and rows. */
  runParts?: ({ line: string } | { head: string; rows: { tag: string }[]; perCol?: number })[];
  /** Revision list rows (revision table). */
  rows?: string[][];
  /** One of each part used (symbol legend). */
  legend?: LegendEntry[];
  /** The bill of materials table's rows (v0.5 A71). */
  bom?: string[][];
  /** A cut list's rows (v0.8 E382). */
  cut?: string[][];
  /** The label plate shown (v0.9 E926): its size, mm. */
  plate?: { w: number; h: number };
}

/**
 * Element geometry relative to its origin, already rotated, with the tag,
 * cross-reference and label placeholders filled in.
 */
/**
 * A link end's label on more than one line (v0.8 E285), justified to the side its arrow is on: the block's lines start
 * together where the arrow is on its left, end together where it's on its right, and are centred where the block is over
 * or under the arrow. One line is left as it is. The arrow sits about the end's own point, within ±0.6 of it.
 */
function justifyLinkBlock(prims: Prim[]): void {
  const idx = prims.flatMap((q, i) => (q.t === "text" && q.block && !q.vertical ? [i] : []));
  if (idx.length < 2) return;
  const span = (q: Extract<Prim, { t: "text" }>): [number, number] => {
    const tw = textWidth(q.text, q.size);
    const x = q.at[0];
    return q.anchor === "end" ? [x - tw, x] : q.anchor === "middle" ? [x - tw / 2, x + tw / 2] : [x, x + tw];
  };
  const texts = idx.map((i) => prims[i] as Extract<Prim, { t: "text" }>);
  const spans = texts.map(span);
  const left = Math.min(...spans.map((r) => r[0]));
  const right = Math.max(...spans.map((r) => r[1]));
  const ARROW = 0.6;
  const side: Anchor = left < ARROW && right > -ARROW ? "middle" : left >= ARROW ? "start" : "end";
  const x = side === "start" ? left : side === "end" ? right : (left + right) / 2;
  idx.forEach((i, k) => {
    prims[i] = { ...texts[k]!, at: [x, texts[k]!.at[1]], anchor: side };
  });
}

/** How wide laid-out text actually is (its longest line). */
function wrappedWidth(prims: Prim[]): number {
  let w = 0;
  for (const p of prims) if (p.t === "text") w = Math.max(w, p.at[0] + textWidth(p.text, p.size));
  return w;
}

/** A part's label as the lines it's printed on: as it was written, or wrapped to its *Label width* (28, 65). */
function labelRows(el: Element, words: string, size: number): string[] {
  const width = typeof el.params.labelWidth === "number" && el.params.labelWidth > 0 ? el.params.labelWidth : 0;
  if (width && (words.includes("\n") || textWidth(words, size) > width)) return wrapText(words, size, width);
  return words.split("\n");
}

export function localGeometry(el: Element, texts: string | GeometryText, aids = false): Geometry {
  const t: GeometryText = typeof texts === "string" ? { tag: texts } : texts;
  // Drawn with what its device sets (v0.8 E291), its own kept underneath.
  if (t.params) el = { ...el, params: { ...el.params, ...t.params } };
  const def = requireSymbol(el.symbol);
  const d = def.draw(el, t);
  // With no cross-reference, close up the gap it would have left.
  // No terminal markings on parts (v0.8 E151): a coil's A1, a contact's 13, a lamp's +V, a breaker's 1 aren't drawn,
  // on any sheet; the terminals are still there, named in the wire list. What's wired is still written: a plant or
  // module view's terminal numbers, an earth block's, and an incoming supply's conductor names.
  let raw = MARKS_KEPT.has(el.symbol) ? d.prims : d.prims.filter((p) => !(p.t === "text" && p.role === "term"));
  if (!aids) raw = raw.filter((p) => !p.aid);
  const xrefPrim = raw.find((p) => p.t === "text" && p.text === "{xref}");
  if (xrefPrim && xrefPrim.t === "text" && !t.xref) {
    const y0 = xrefPrim.at[1];
    raw = raw
      .filter((p) => p !== xrefPrim)
      .map((p) => (p.t === "text" && p.role === "label" && p.at[1] > y0 ? { ...p, at: [p.at[0], p.at[1] - 1.25] as Vec } : p));
  }
  const labelLines = (t.label ?? el.label).split("\n");
  const fill = (s: string) => {
    if (s === "{tag}") return t.tag;
    if (s === "{xref}") return t.xref ?? "";
    if (s === "{label}") return t.label ?? el.label;
    const m = /^\{line(\d+)\}$/.exec(s);
    if (m) return labelLines[Number(m[1])] ?? "";
    return s;
  };
  // Flipped, only the symbol turns over (v0.6 E5): the tag, the label and what's marked to stay
  // (a selector's position names) are left exactly where they were. Terminal numbers go with
  // their terminals and still read the right way up.
  const flipped = drawnFlip(el);
  const keep = (p: Prim): boolean => (p.t === "text" && !p.placed && !p.vertical && (inLabelBlock(p) || !!p.rating)) || ((p.t === "text" || p.t === "poly") && !!p.stay);
  // Text that turns reads up the page, its first line on the left (A29).
  const turned = !!def.turnsText && el.rot !== 0;
  const rotated = raw.map((p) =>
    turned
      ? p.t === "text"
        ? { ...p, at: rotate(p.at, 270), vertical: true }
        : rotatePrim(p, 270)
      : rotatePrim(flipped && !keep(p) ? flipPrim(p) : p, el.rot),
  );
  const tagAt = rotated.find((p) => p.t === "text" && p.text === "{tag}");
  const prims = rotated.flatMap((q): Prim[] => {
    if (q.t !== "text") return [q];
    const filled = fill(q.text);
    // A label written on several lines reads down from where its first line
    // goes; a label drawn above the tag grows upwards instead, clear of it.
    const lines = q.text === "{label}" ? labelRows(el, filled, q.size) : [filled];
    if (lines.length > 1) {
      const up = q.up || (!!tagAt && tagAt.t === "text" && q.at[1] < tagAt.at[1]);
      const lh = q.size * 1.25;
      return lines.map((line, i) => ({ ...q, at: [q.at[0], q.at[1] + (up ? i - (lines.length - 1) : i) * lh] as Vec, text: line }));
    }
    return [{ ...q, text: lines[0]! }];
  });
  // The label block moved by hand (v0.4.x T14): tags, labels and what's marked part of it. One not moved, of plant with
  // terminals top and bottom, stands beside the box (v0.9 E246).
  const moved = el.labelAt && (el.labelAt[0] || el.labelAt[1]) ? el.labelAt : undefined;
  const nameShift = !moved && d.beside ? shiftBeside(prims, d.beside) : undefined;
  if (moved || nameShift) {
    const [dx, dy] = (moved ?? nameShift)!;
    for (let i = 0; i < prims.length; i++) {
      const q = prims[i]!;
      if (q.t === "text" && inLabelBlock(q)) prims[i] = { ...q, at: [q.at[0] + dx, q.at[1] + dy] };
    }
  }
  // A link end's label on more than one line is justified to its arrow's side (v0.8 E285): read from where its block sits
  // against the arrow, after a drag too. Over or under the arrow (their widths overlap across): centred on the block.
  // Else, arrow on its left: lines start together on the left; arrow on its right: they end together on the right.
  if (el.symbol === "link") justifyLinkBlock(prims);
  // A coil's tag moved by hand, by itself (v0.8 E136).
  if (el.tagAt && (el.tagAt[0] || el.tagAt[1])) {
    const [dx, dy] = el.tagAt;
    for (let i = 0; i < prims.length; i++) {
      const q = prims[i]!;
      if (q.t === "text" && q.ownTag) prims[i] = { ...q, at: [q.at[0] + dx, q.at[1] + dy] };
    }
  }
  // The rating moved by hand, by itself (v0.8 E40); or under the label, where it has no room of its own (v0.9 E244); an
  // isolator's, MCB's, overload's or fuse's starts under its tag, ending against the part as its tag and label do (v0.9
  // E607), clear of its poles and the wire the next pole pitch along. One dragged before stays where it was dragged.
  const dragged = !!el.ratingAt && !!(el.ratingAt[0] || el.ratingAt[1]);
  const rateShift = t.aside || (RATING_UNDER.has(el.symbol) && !dragged) ? shiftUnder(prims) : undefined;
  if (rateShift || (el.ratingAt && (el.ratingAt[0] || el.ratingAt[1]))) {
    const [dx, dy] = (rateShift ?? el.ratingAt)!;
    for (let i = 0; i < prims.length; i++) {
      const q = prims[i]!;
      if (q.t === "text" && q.rating) prims[i] = { ...q, at: [q.at[0] + dx, q.at[1] + dy] };
    }
  }
  const terminals = d.terminals.map((t) => ({
    ...t,
    at: rotate(flipped ? flipVec(t.at) : t.at, el.rot),
    dir: rotateDir(flipped ? flipDir(t.dir) : t.dir, el.rot),
  }));
  const body = rotateRect(flipped && !turned ? flipRect(d.body) : d.body, turned ? 270 : el.rot);
  let bbox = body;
  for (const p of prims) {
    const b = primBounds(p);
    if (b) bbox = unionRect(bbox, b);
  }
  // A plant view's text under its box is part of its extent (v0.4.x F4), so the router and checks see it.
  if (el.symbol === "plant-view" && !el.params.pmod) for (const p of prims) if (p.t === "text" && p.block && p.text) bbox = unionRect(bbox, textBounds(p));
  return { prims, terminals, body, bbox, ...(nameShift ? { nameShift } : {}), ...(rateShift ? { rateShift } : {}) };
}

/** The parts whose rating starts under their tag (v0.9 E607): an isolator, an MCB, an overload (its function), a fuse. */
const RATING_UNDER = new Set(["isolator", "fuse"]);

/** How far a rating moves to sit under its part's tag and label, ending where they end (v0.9 E244, E607). */
function shiftUnder(prims: Prim[]): Vec | undefined {
  const words = prims.flatMap((p) => (p.t === "text" && p.text && inLabelBlock(p) ? [p] : []));
  const rating = prims.find((p) => p.t === "text" && p.rating);
  const last = words.sort((a, b) => b.at[1] - a.at[1])[0];
  if (!last || rating?.t !== "text") return undefined;
  const y = last.at[1] + (last.role === "tag" ? LABEL_Y - 1.25 - 0.5 : DETAIL * LINE);
  return [last.at[0] - textWidth(rating.text, rating.size) - rating.at[0], y - rating.at[1]];
}

/** How far a name moves from under its box to stand beside it (v0.9 E246), its lines centred on each other as they were. */
function shiftBeside(prims: readonly Prim[], at: Beside): Vec | undefined {
  const boxes = prims.flatMap((p) => (p.t === "text" && p.text && inLabelBlock(p) ? [textBounds(p)] : []));
  if (!boxes.length) return undefined;
  const b = boxes.reduce(unionRect);
  return [at.side === "left" ? at.x - (b.x + b.w) : at.x - b.x, at.under !== undefined ? at.under - b.y : at.y - (b.y + b.h / 2)];
}

/** A mark's radius: a circle 4 mm across, and the height of a lozenge. */
const MARK_R = 1.1;
/** A motor's (v0.9 E216): a circle 5.5 mm across, with room for its *M* over its *3~*, each at 1.8 mm (R30). */
const MOTOR_R = 1.5;
/** What's under a motor's *M*: *3~*, or *1~* for one fed by a single line (`syncPlantViews` says which). */
const MOTOR_ONE = "1~";

/** How wide a mark is drawn: a circle, or for three or four letters a lozenge of the same height (v0.5 A66). */
export function markWidth(mark: string, letters = ""): number {
  if (mark === "delta-p") return 2 * MARK_R;
  if (mark === "motor") return 2 * MOTOR_R;
  if (mark !== "other" || [...letters].length < 3) return 2 * MARK_R;
  return Math.max(2 * MARK_R, textWidth(letters, DETAIL) + 1.1);
}

/**
 * A field device's mark, drawn small inside its view's box, centred at (cx, cy)
 * (v0.4.x M1): a picture, or for *Other* its letters (v0.5 A66), one or two in
 * a circle, three or four in a lozenge of the same height.
 */
export function markPrims(mark: string, cx: number, cy: number, letters = ""): Prim[] {
  const r = MARK_R;
  const k = r / 3.6; // The fan's and the pump's pictures, drawn in a circle of 3.6, made small.
  switch (mark) {
    case "other": {
      if (!letters) return [];
      const label = text(cx, cy + (DETAIL * CAP_HEIGHT) / 2, letters, DETAIL, "middle", "note");
      const w = markWidth(mark, letters);
      if (w <= 2 * r) return [circle(cx, cy, r), label];
      const x0 = cx - w / 2 + r;
      const x1 = cx + w / 2 - r;
      return [
        line([x0, cy - r], [x1, cy - r]),
        { t: "arc", from: [x1, cy - r], to: [x1, cy + r], r, sweep: 1 },
        line([x1, cy + r], [x0, cy + r]),
        { t: "arc", from: [x0, cy + r], to: [x0, cy - r], r, sweep: 1 },
        label,
      ];
    }
    case "delta-p":
      // A pressure switch's mark (v0.6 E10): drawn as *Other* draws two letters.
      return markPrims("other", cx, cy, "ΔP");
    case "fan":
      // Two small blades across the circle and the hub.
      return [circle(cx, cy, r), { t: "ellipse", c: [cx - 1.4 * k, cy], rx: 1.3 * k, ry: 0.55 * k }, { t: "ellipse", c: [cx + 1.4 * k, cy], rx: 1.3 * k, ry: 0.55 * k }, circle(cx, cy, 0.3 * k, true)];
    case "pump":
      // Its triangle, pointing the way it pumps.
      return [circle(cx, cy, r), line([cx - 1.6 * k, cy - 2.4 * k], [cx + 3.2 * k, cy], [cx - 1.6 * k, cy + 2.4 * k], [cx - 1.6 * k, cy - 2.4 * k])];
    case "motor":
      // A motor (v0.9 E216), as the Motor part was drawn: M over 3~ in a circle.
      return [circle(cx, cy, MOTOR_R), text(cx, cy - 0.14, "M", DETAIL, "middle", "note"), text(cx, cy + 0.14 + DETAIL * CAP_HEIGHT, letters === MOTOR_ONE ? MOTOR_ONE : "3~", DETAIL, "middle", "note")];
    case "meter":
    case "usage-meter":
      // An energy meter and a usage meter (v0.7 E10): the same box, kWh or m³ in it, so they read as a pair.
      return [rect(cx - 1.4, cy - 0.9, 2.8, 1.8), text(cx, cy + (DETAIL * CAP_HEIGHT) / 2, mark === "meter" ? "kWh" : "m³", DETAIL, "middle", "note")];
    case "valve":
      // Two triangles point to point, the valve body, in a circle as the fan, pump and damper are (v0.8 E13).
      return [circle(cx, cy, r), line([cx - 0.8, cy - 0.43], [cx + 0.8, cy + 0.43], [cx + 0.8, cy - 0.43], [cx - 0.8, cy + 0.43], [cx - 0.8, cy - 0.43])];
    case "damper":
      // A duct section with its blade across it.
      return [circle(cx, cy, r), line([cx - r * 0.9, cy + r * 0.45], [cx + r * 0.9, cy - r * 0.45])];
    case "power-supply":
      return [rect(cx - 1.1, cy - 1.1, 2.2, 2.2), line([cx - 1.1, cy + 1.1], [cx + 1.1, cy - 1.1]), text(cx - 0.55, cy - 0.15, "~", DETAIL, "middle", "note"), text(cx + 0.55, cy + 0.95, "=", DETAIL, "middle", "note")];
    case "battery":
      // Its two plates and their leads in a square the size of the power supply's (v0.8 E9).
      return [rect(cx - 1.1, cy - 1.1, 2.2, 2.2), line([cx - 0.75, cy - 0.3], [cx + 0.75, cy - 0.3]), line([cx - 0.4, cy + 0.4], [cx + 0.4, cy + 0.4]), line([cx, cy - 1.1], [cx, cy - 0.3]), line([cx, cy + 0.4], [cx, cy + 1.1])];
    default:
      return [];
  }
}

/**
 * A mark's outline as a closed shape (v0.8 E8): the circle, the lozenge or the
 * box it's drawn in. Every mark has one (the battery's square, v0.8 E9; the
 * valve's circle, v0.8 E13), and it's what's backed in paper-white.
 */
export function markOutline(mark: string, cx: number, cy: number, letters = ""): Vec[] | null {
  const r = mark === "motor" ? MOTOR_R : MARK_R;
  const round = (x0: number, x1: number): Vec[] => {
    // A circle (x0 = x1) or a lozenge: two half circles joined by straight sides.
    const n = 24;
    const pts: Vec[] = [];
    for (let i = 0; i <= n; i++) {
      const a = -Math.PI / 2 + (Math.PI * i) / n;
      pts.push([x1 + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    for (let i = 0; i <= n; i++) {
      const a = Math.PI / 2 + (Math.PI * i) / n;
      pts.push([x0 + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return pts;
  };
  const box = (w: number, h: number): Vec[] => [
    [cx - w / 2, cy - h / 2],
    [cx + w / 2, cy - h / 2],
    [cx + w / 2, cy + h / 2],
    [cx - w / 2, cy + h / 2],
  ];
  switch (mark) {
    case "other": {
      if (!letters) return null;
      const w = markWidth(mark, letters);
      return w <= 2 * r ? round(cx, cx) : round(cx - w / 2 + r, cx + w / 2 - r);
    }
    case "delta-p":
      return markOutline("other", cx, cy, "ΔP");
    case "fan":
    case "pump":
    case "motor":
    case "damper":
    case "valve":
      return round(cx, cx);
    case "meter":
    case "usage-meter":
      return box(2.8, 1.8);
    case "power-supply":
    case "battery":
      return box(2.2, 2.2);
    default:
      return null;
  }
}

/** An earth block's strip (v0.6 E2): single or double. */
export function earthStrip(el: Element): "single" | "double" {
  return str(el, "strip", "double") === "single" ? "single" : "double";
}

/** An earth block's terminals, 1 to n (2–24, v0.6 E2); a double strip's count is even. */
export function connectorNames(el: Element): string[] {
  let n = Math.round(num(el, "terminals", 2, 2, 24));
  if (earthStrip(el) === "double" && n % 2) n = Math.min(24, n + 1);
  return Array.from({ length: n }, (_, i) => String(i + 1));
}



/** Is a text prim part of its element's label block (v0.4.x T14)? Tags and labels, and what's marked; not a rating (v0.8 E40). */
// A text with block: false stays where it's drawn though it's a tag: a boundary terminal's number in its cell (v0.7 E5).
export const inLabelBlock = (p: Extract<Prim, { t: "text" }>) => !p.rating && !p.ownTag && p.block !== false && (p.role === "tag" || p.role === "label" || p.block === true);

/**
 * A part's rating (v0.8 E40): the isolator's overload setting, the fuse's, the transformer's and the
 * motor's, one piece of code. A block of its own, beside the label block, dragged by itself (`ratingAt`).
 */
export function ratingText(x: number, y: number, rating: string): Prim {
  return { ...text(x, y, rating, DETAIL, "start", "note"), rating: true } as Prim;
}

/** A rail's or block's names at its ends on the sheet (v0.7 E13): the box round each, to drag it by. */
export function endNameRects(el: Element, g: Geometry): { end: "left" | "right"; r: Rect }[] {
  // An end's name may be more than one text (a number and its conductor, v0.8 E36): one box round them.
  const byEnd = new Map<"left" | "right", Rect>();
  for (const p of g.prims) {
    if (p.t !== "text" || !p.endName || !p.text) continue;
    const b = textBounds(p);
    const r = { x: b.x + el.pos[0], y: b.y + el.pos[1], w: b.w, h: b.h };
    const was = byEnd.get(p.endName);
    byEnd.set(p.endName, was ? unionRect(was, r) : r);
  }
  return [...byEnd].map(([end, r]) => ({ end, r }));
}

/** A rail's colour codes on the sheet (v0.8 E155): the box round each end's, to slide it by. */
export function codeRects(el: Element, g: Geometry): { end: "left" | "right"; r: Rect }[] {
  const out: { end: "left" | "right"; r: Rect }[] = [];
  for (const p of g.prims) {
    if (p.t !== "text" || !p.codeEnd || !p.text) continue;
    const b = textBounds(p);
    out.push({ end: p.codeEnd, r: { x: b.x + el.pos[0], y: b.y + el.pos[1], w: b.w, h: b.h } });
  }
  return out;
}

const contentsSize = (el: Element): number => TEXT_SIZES[str(el, "size", "note")] ?? TEXT_SIZES.note!;
/** The sheet a *Contents* has in the row under a point on the sheet (v0.9 E858), as its place in the set, or -1; turned or not. */
export function contentsSheetAt(el: Element, rows: string[][], pt: Vec): number {
  if (el.symbol !== "contents") return -1;
  const at = rotate([pt[0] - el.pos[0], pt[1] - el.pos[1]], ((360 - el.rot) % 360) as Rotation);
  return contentsRowAt(rows, contentsSize(el), Number(str(el, "cols", "0")), at);
}

/** A section's title on the sheet: its words at the heading size, inside its box's top left corner, and the box round them. */
export function sectionTitle([x, y]: readonly number[], words: string): { at: Vec; r: Rect } {
  const at: Vec = [x! + 0.8, y! + 2];
  return { at, r: textBounds({ t: "text", at, text: words, size: textUnits("heading"), anchor: "start", role: "note" }) };
}

/** An element's label block on the sheet: the box round its tags and labels, or null if it has none. */
export function labelBlockRect(el: Element, g: Geometry): Rect | null {
  return blockRect(el, g, inLabelBlock);
}

/** A coil's tag on the sheet (v0.8 E136): the box round it, to drag it by, or null if it has none of its own. */
export function tagBlockRect(el: Element, g: Geometry): Rect | null {
  return blockRect(el, g, (p) => !!p.ownTag);
}

/** An element's rating on the sheet (v0.8 E40): the box round it, to drag it by, or null if it has none. */
export function ratingBlockRect(el: Element, g: Geometry): Rect | null {
  return blockRect(el, g, (p) => !!p.rating);
}

function blockRect(el: Element, g: Geometry, which: (p: Extract<Prim, { t: "text" }>) => boolean): Rect | null {
  let r: Rect | null = null;
  for (const p of g.prims) {
    if (p.t !== "text" || !which(p) || !p.text) continue;
    const b = textBounds(p);
    if (b) r = r ? unionRect(r, b) : b;
  }
  return r ? { x: r.x + el.pos[0], y: r.y + el.pos[1], w: r.w, h: r.h } : null;
}

/** The roles an Incoming supply's arrows are, from the system of the supply it picks (v0.6 E29). */
export function supplyRoles(el: Element): ConductorRole[] {
  return systemOf(str(el, "system", "3ph-n") as SupplySystem).roles;
}

/** The terminal an Incoming supply's conductor is wired to, by its role: L, N, L1 to L3, +V, 0V, M, -V. */
export function roleTerminal(role: ConductorRole): string {
  return roleLetter(role);
}

/** Terminal names of an element, in drawing order. */
export function terminalNames(el: Element): string[] {
  return requireSymbol(el.symbol).draw(el).terminals.map((t) => t.name);
}

/** World position of a terminal, or null if the element has no such terminal. */
/**
 * A plant or module view's terminal named by its id (v0.7 E4): its number,
 * where the id is on one shown terminal only. Anything else is left as given.
 */
export function viewTerminalKey(el: Element, name: string): string {
  if (el.symbol !== "plant-view") return name;
  const show = new Set(str(el, "show", "").split(",").filter(Boolean));
  if (show.has(name)) return name;
  const rows = parsePlantPins(str(el, "ppins", "")).filter((r) => show.has(r.pin) && r.id === name);
  return rows.length === 1 ? rows[0]!.pin : name;
}

export function terminalPoint(el: Element, name: string): Vec | null {
  const d = requireSymbol(el.symbol).draw(el);
  const key = viewTerminalKey(el, name);
  const t = d.terminals.find((x) => x.name === key);
  if (!t) return null;
  const [x, y] = rotate(drawnFlip(el) ? flipVec(t.at) : t.at, el.rot);
  return [el.pos[0] + x, el.pos[1] + y];
}

export function terminalDir(el: Element, name: string): Dir {
  const key = viewTerminalKey(el, name);
  const t = requireSymbol(el.symbol)
    .draw(el)
    .terminals.find((x) => x.name === key);
  return t ? rotateDir(drawnFlip(el) ? flipDir(t.dir) : t.dir, el.rot) : "any";
}

/**
 * The terminals on the other side of the same pole of an in-line part
 * (fuse, contact, isolator pole, terminal, push button, selector), for a
 * wire drawn from one side to take the colour of the wire on the other (T5).
 * On a plant or module view (v0.5 A24), the other pins of a point that
 * switches (a relay output's common and NO, a plant's fault contact):
 * switched power stays the colour it came in.
 */
export function poleMates(el: Element, terminal: string, project?: Project): string[] {
  if (el.symbol === "plant-view") {
    const item = project?.plant.find((p) => p.id === el.params.plant);
    const pt = item?.points?.find((q) => q.form === "contact" && q.pins.includes(terminal));
    return pt ? pt.pins.filter((x) => x !== terminal) : [];
  }
  const pairs: [string, string][] = [];
  const poles = (n: number) => {
    for (let i = 0; i < n; i++) pairs.push([String(2 * i + 1), String(2 * i + 2)]);
  };
  switch (el.symbol) {
    case "contact": {
      const k = contactKind(el);
      if (k === "co") pairs.push(["11", "14"], ["11", "12"]);
      else pairs.push(k === "nc" ? ["21", "22"] : ["13", "14"]);
      break;
    }
    case "pushbutton":
      // Pole k: k3/k4 when normally open, k1/k2 when closed (A25), every pole.
      pushPoles(el).forEach((nc, i) => pairs.push(nc ? [`${i + 1}1`, `${i + 1}2`] : [`${i + 1}3`, `${i + 1}4`]));
      break;
    case "selector":
      selectorPoles(el).forEach((p, i) => {
        const k = i + 1;
        if (p.kind === "co") pairs.push([`${k}1`, `${k}4`], [`${k}1`, `${k}2`]);
        else if (p.kind === "nc") pairs.push([`${k}1`, `${k}2`]);
        else pairs.push([`${k}3`, `${k}4`]);
      });
      break;
    case "isolator":
      for (const m of mainPoles(el)) pairs.push([m.a, m.b]);
      for (const a of isolatorAux(el)) pairs.push([a.a, a.b]);
      break;
    case "fuse":
      poles(typeof el.params.poles === "number" ? el.params.poles : 1);
      break;
    case "terminal":
      pairs.push(["1", "2"]);
      break;
  }
  return pairs.flatMap(([a, b]) => (a === terminal ? [b] : b === terminal ? [a] : []));
}

// ---------------------------------------------------------------------------
// Terminal groups on any side (v0.4.x T15)

export type ViewSide = "top" | "bottom" | "left" | "right";
const SIDES: ViewSide[] = ["top", "bottom", "left", "right"];

/** The side opposite: a view's groups face its own side or this one (v0.8 E25). */
export const OPPOSITE_SIDE: Record<ViewSide, ViewSide> = { top: "bottom", bottom: "top", left: "right", right: "left" };

/** A view's side for its terminals (`params.side`; default plant top, module bottom) and any group's own (`params.sides`, JSON). */
export function viewSides(el: Element): { view: ViewSide; groups: Record<string, ViewSide> } {
  const module = !!str(el, "pmod", "");
  // A module view's terminals are on its bottom edge only (v0.8 E144), so its name band always has its room.
  if (module) return { view: "bottom", groups: {} };
  const v = str(el, "side", "");
  const view = SIDES.includes(v as ViewSide) ? (v as ViewSide) : module ? "bottom" : "top";
  let groups: Record<string, ViewSide> = {};
  try {
    const raw = JSON.parse(str(el, "sides", "{}")) as Record<string, string>;
    // Any side, in any mix (v0.8 E89, turning round E25): the view's own is the default.
    // A port's own (`@` and its terminal, E764) stays though it's the view's: its group may face another.
    groups = Object.fromEntries(Object.entries(raw).filter(([k, s]) => SIDES.includes(s as ViewSide) && (s !== view || k.startsWith("@")))) as Record<string, ViewSide>;
  } catch {
    /* none */
  }
  return { view, groups };
}


/** How much deeper a view with a mark is under its group names (v0.7 E6): its inside half clears them. */
const MARK_GAP = 1;

/** A point on a box's outline (v0.7 E6): `t` 0–1 along the top left to right, 1–2 down the right, 2–3 along the bottom right to left, 3–4 up the left. */
export function outlinePoint(b: { left: number; right: number; top: number; bottom: number }, t: number): { at: Vec; edge: ViewSide } {
  const e = Math.floor(((t % 4) + 4) % 4);
  const f = t - Math.floor(t);
  const w = b.right - b.left;
  const h = b.bottom - b.top;
  if (e === 0) return { at: [b.left + f * w, b.top], edge: "top" };
  if (e === 1) return { at: [b.right, b.top + f * h], edge: "right" };
  if (e === 2) return { at: [b.right - f * w, b.bottom], edge: "bottom" };
  return { at: [b.left, b.bottom - f * h], edge: "left" };
}

/** The nearest place on a box's outline to a point (v0.7 E6), as `outlinePoint` takes it. */
export function nearestOnOutline(b: { left: number; right: number; top: number; bottom: number }, p: Vec): number {
  const w = Math.max(1e-9, b.right - b.left);
  const h = Math.max(1e-9, b.bottom - b.top);
  const cx = Math.min(b.right, Math.max(b.left, p[0]));
  const cy = Math.min(b.bottom, Math.max(b.top, p[1]));
  const d = [Math.abs(p[1] - b.top), Math.abs(p[0] - b.right), Math.abs(p[1] - b.bottom), Math.abs(p[0] - b.left)];
  const e = d.indexOf(Math.min(...d));
  const t = e === 0 ? (cx - b.left) / w : e === 1 ? 1 + (cy - b.top) / h : e === 2 ? 2 + (b.right - cx) / w : 3 + (b.bottom - cy) / h;
  return Math.round(Math.min(3.9999, Math.max(0, t)) * 1000) / 1000;
}

/** A run of a view's terminals under one name, on one side (v0.7 E19). */
interface ViewRun {
  name: string;
  terms: string[];
  side: ViewSide;
  /** Its name wrapped as it's drawn. */
  lines: string[];
  /** Along its side, where each of its terminals is. */
  at: number[];
}

/** One of a view's terminals as laid out (v0.7 E19): where its wire meets the box's edge, and which way it leaves. */
export interface ViewTerm {
  id: string;
  /** What's printed in its box (its number). */
  name: string;
  pinId: string;
  port: PortKind | "";
  /** A fibre port's connector (v0.8 E330), how it's drawn; unset, SFP. */
  connector?: FibreConnector;
  side: ViewSide;
  /** Along its side: x on the top or bottom, y on the left or right. */
  x: number;
  at: Vec;
  dir: Dir;
}

/** A named group as laid out: its side, its name's lines, and its first and last terminal along that side. */
export interface ViewGroup {
  name: string;
  side: ViewSide;
  lines: string[];
  x0: number;
  x1: number;
}

/**
 * The one layout of a plant or module view (v0.7 E19): every group has a
 * side. The usual view is every group on the top; a module view, every group
 * on the bottom; a view with groups on chosen sides is the same layout with
 * those sides. The top and bottom are laid out as the usual view lays out its
 * row; the left and right stack their terminals down the box. A group on the
 * top or bottom is laid out in the width left between the left and right
 * groups, and one on the left or right in the height left between the top and
 * bottom groups, so nothing overlaps (E7). With terminals on more than one
 * side the box is as far from the first box as from the last on each side,
 * within the half unit the grid allows (E7); a view given a width does the
 * same at both ends (E9).
 *
 * The origin is the view's own side's edge, at its first terminal (the
 * start of that edge with none there); a width typed grows the box from where
 * it starts.
 */
type ViewPin = ReturnType<typeof parsePlantPins>[number];
/** A module's port named as its point is: nothing to head it but what kind it is (E751). */
const isSocketAlone = (p: ViewPin | undefined): boolean => !!p?.shownAs && !!p.id && p.label.toLowerCase() === p.id.toLowerCase();
const socketWord = (k: PortKind): string => (k === "ethernet" ? "Ethernet" : k === "fibre" ? "Fibre" : "USB");

export function viewLayout(el: Element) {
  const module = !!str(el, "pmod", "");
  const { view, groups: perGroup } = viewSides(el);
  const P = PLANT.pitch;
  const B = PLANT.box;
  const all = str(el, "terms", "").split(",").filter(Boolean);
  const showSet = new Set(str(el, "show", "").split(",").filter(Boolean));
  const shown = all.filter((t) => showSet.has(t));
  const info = new Map(parsePlantPins(str(el, "ppins", "")).map((p) => [p.pin, p]));
  const printed = (t: string) => info.get(t)?.printed ?? t;
  const pinId = (t: string) => info.get(t)?.id ?? "";
  // Runs of shown terminals under the same name (their group, else their point), each on its side.
  const runs: ViewRun[] = [];
  for (const t of shown) {
    const own = info.get(t)?.label ?? "";
    // A module's socket on a point of its own is headed by its kind (E751), those side by side under the one: *ETHERNET*
    // over eth0, eth1 and eth2, its name said once, under it.
    const name = module && isSocketAlone(info.get(t)) ? socketWord(info.get(t)!.shownAs as PortKind) : own;
    const last = runs[runs.length - 1];
    // Each port faces the side it's given, whatever the others of its group do (E764, ruled 30 Dec 2026, 16:01).
    const side = perGroup[`@${t}`] ?? perGroup[name] ?? perGroup[own] ?? view;
    if (last && last.name === name && last.side === side) last.terms.push(t);
    else runs.push({ name, terms: [t], side, lines: [], at: [] });
  }
  // Ports aren't headed by their kind (ruled 30 Dec 2026, 17:17 and 18:00), on any plant or module, where their sockets
  // and their names say it: a port by itself, or a side with nothing on it but ports. Beside groups that are headed, as on a
  // host, two or more side by side are too.
  const lone = new Set<ViewRun>();
  const byKind = (r: ViewRun) => r.terms.every((t) => { const p = info.get(t); return !!p?.shownAs && !!p.id && r.name.toLowerCase() === socketWord(p.shownAs as PortKind).toLowerCase(); });
  for (const s of SIDES) {
    const on = runs.filter((r) => r.side === s);
    const plain = on.every(byKind);
    for (const r of on) if (plain || (r.terms.length === 1 && byKind(r))) lone.add(r);
  }
  for (const r of lone) r.name = "";
  const sideRuns = (s: ViewSide) => runs.filter((r) => r.side === s);
  const across = (s: ViewSide) => s === "top" || s === "bottom";
  const used = SIDES.filter((s) => sideRuns(s).length);
  const several = used.length > 1;
  // A terminal (v0.8 E144, plant and modules alike): every one the same width, its number in a square box on the
  // edge where the wire lands, its name small beside it inside the box (over it on the bottom edge, under it on the
  // top, wrapping to two lines where it's long; beside it, across, on the left and right). With *Hide terminal
  // numbers* (v0.7 E4) the name takes the number's box: across where every name is one or two characters, else as
  // tall as the longest needs, each written across if it's one or two characters and up its box if longer (v0.8 E15).
  // With *Hide terminal numbers* (v0.8 E352, turning round v0.7 E4's and E15's id in the box): a terminal with a name
  // has no box, its name at the edge in the box's place, as it's written with numbers shown (small, up to two lines on
  // the top and bottom, across on the left and right); one with none still shows its number in its box. The row is as
  // deep as the names need, and a box's depth where one is drawn among them.
  const hide = bool(el, "phide", false);
  const ids = shown.map(pinId).filter(Boolean);
  const anyId = ids.length > 0;
  const hideIds = hide && anyId;
  const boxed = !hide || shown.some((t) => !pinId(t));
  const termLines = (t: string): string[] => (pinId(t) ? wrapText(pinId(t), DETAIL, P - 0.4).slice(0, 2) : []);
  const nameLines = Math.max(0, ...shown.map((t) => termLines(t).length));
  const linesH = nameLines ? Math.ceil((nameLines * DETAIL * LINE + 0.5) * 2) / 2 : 0;
  const numH = hideIds ? 0 : B;
  const idH = linesH;
  const rowH = hideIds ? Math.max(linesH, boxed ? B : 0) : numH + idH;
  // Down the left and right the name stands beside its box, across (at the edge, with numbers hidden).
  const nameAcrossW = Math.max(0, ...shown.map((t) => (pinId(t) ? textWidth(pinId(t), DETAIL) : 0)));
  const idW = nameAcrossW ? Math.ceil((nameAcrossW + 0.8) * 2) / 2 : 0;
  const rowW = hideIds ? Math.max(idW, boxed ? B : 0) : numH + idW;

  // --- The top and bottom: each laid out as the usual view lays out its row, its first terminal at 0.
  // Names are measured at the group size, as the usual view always has.
  const wrapName = (name: string, span: number) => (name ? wrapText(name.toUpperCase(), PLANT.group, Math.max(span + 2, GROUP_MIN)) : []);
  const linesW = (lines: string[], size = PLANT.group) => Math.max(0, ...lines.map((l) => textWidth(l, size)));
  const row = (s: ViewSide) => {
    const rs = sideRuns(s);
    let prevRight = -Infinity;
    const named: { lines: string[]; x0: number; x1: number }[] = [];
    rs.forEach((r, i) => {
      const span = (r.terms.length - 1) * P;
      const lines = wrapName(r.name, span);
      const half = Math.max(span + B, linesW(lines)) / 2;
      const x0 = i > 0 ? Math.ceil(prevRight + 1.5 + half - span / 2) : 0;
      r.at = r.terms.map((_, j) => x0 + j * P);
      r.lines = lines;
      if (r.name) named.push({ lines, x0, x1: x0 + span });
      prevRight = x0 + span / 2 + half;
    });
    const lastX = rs.length ? rs[rs.length - 1]!.at.at(-1)! : 0;
    // Ports alone: as far each side of them as the least width is, so a box with one is even about it.
    if (rs.length && rs.every((r) => lone.has(r))) return { l: -3, r: lastX + 3, first: 0, last: lastX };
    const nameEdge = (g: { lines: string[]; x0: number; x1: number }, side: -1 | 1) => (g.x0 + g.x1) / 2 + (side * linesW(g.lines)) / 2;
    const l = Math.min(-1.5, ...named.map((g) => nameEdge(g, -1) - 1));
    const r = Math.max(lastX + 1.5, l + 6, ...named.map((g) => nameEdge(g, 1) + 1));
    return { l, r, first: 0, last: lastX };
  };
  const rows = new Map<ViewSide, { l: number; r: number; first: number; last: number }>();
  for (const s of ["top", "bottom"] as const) if (sideRuns(s).length) rows.set(s, row(s));
  // A module's channel names are drawn smaller, wrapped to their own size (v0.4.x F4).
  if (module) for (const r of runs) if (across(r.side)) r.lines = r.name ? wrapText(r.name.toUpperCase(), DETAIL, Math.max((r.terms.length - 1) * P + 2, GROUP_MIN)) : [];

  // --- The left and right: stacked down the box (v0.4.x T15), their names across beside them.
  const nameSize = module ? DETAIL : PLANT.group;
  const lh = nameSize * LINE;
  for (const s of ["left", "right"] as const) for (const r of sideRuns(s)) r.lines = r.name ? wrapText(r.name.toUpperCase(), nameSize, 12) : [];
  const bracketOn = (s: ViewSide) => (sideRuns(s).some((r) => r.name) ? PLANT.bracketRoom : 0);
  const nameW = (s: ViewSide) => {
    const w = Math.max(0, ...sideRuns(s).flatMap((r) => r.lines.map((l) => textWidth(l, nameSize))));
    return w ? w + 1.6 + bracketOn(s) : 0.5;
  };
  const extentDown = (r: ViewRun) => Math.max((r.terms.length - 1) * P + B, r.lines.length * lh);
  const lengthDown = (s: ViewSide) => {
    const rs = sideRuns(s);
    return rs.length ? rs.reduce((a, r) => a + extentDown(r), 0) + 1.5 * (rs.length - 1) + 1 : 0;
  };

  // --- How deep each side's band is, into the box.
  const nameBandAcross = (s: ViewSide) => {
    const rs = sideRuns(s);
    if (rs.length && rs.every((r) => lone.has(r))) return 1;
    const n = Math.max(1, ...rs.map((r) => r.lines.length));
    if (module) return Math.max(MODULE.groups, Math.ceil((0.7 + n * DETAIL * LINE + 0.4) * 2) / 2) + bracketOn(s);
    return Math.max(PLANT.below, Math.ceil((1.9 + (n - 1) * PLANT.group * LINE + 1.1) * 2) / 2) + bracketOn(s);
  };
  // A plant's mark sits on the box's edge (v0.7 E6), half in and half out: the box keeps no room
  // for it at its end, and its own side's band is a unit deeper so the mark's inside half clears
  // the group names and brackets.
  const hasMark = !!str(el, "pmark", "") && !module;
  const depth = (s: ViewSide) => (!sideRuns(s).length ? 0 : (across(s) ? rowH + nameBandAcross(s) : rowW + nameW(s)) + (hasMark && s === view ? MARK_GAP : 0));
  // A module's name inside its heavy outline (v0.8 E144), the controller's one choice for every view: *Name on top*, a
  // band across the top, its title on the left and the channels' name on the right; *Name at the side*, a block inside
  // on the left, the title over the channels' name. The title is the one kept on the view (`ptitle`, its tag, places,
  // type, maker and model and controller), wrapped at its separators.
  let pm: { heading?: string; nameAt?: string; h?: number } = {};
  try {
    pm = module ? (JSON.parse(str(el, "pmod", "{}")) as typeof pm) : {};
  } catch {
    /* none */
  }
  const headText = pm.heading ?? "";
  const titleText = str(el, "ptitle", "") || "{xref}";
  const atSide = module && pm.nameAt === "side";
  const blockW = atSide ? Math.ceil((Math.max(8, textWidth(headText, TAG), Math.min(14, Math.max(0, ...titleText.split(" · ").map((x) => textWidth(x, TAG))))) + 1.4) * 2) / 2 : 0;
  const blockLines = atSide ? wrapTitle(titleText, TAG, blockW - 1.2) : [];
  const blockH = atSide ? 0.6 + blockLines.length * TAG * LINE + (headText ? TAG * LINE + 0.3 : 0) + 0.4 : 0;
  const heading = 0;
  const markRoom = 0;

  // --- Across: the left band, the inner width (the top and bottom rows), the right band.
  const dL = depth("left") + blockW;
  const dR = depth("right");
  // The widest row sets the inner width; with more than one side it's even about the terminals (E7).
  let ref: ViewSide | null = null;
  for (const [s, w] of rows) if (!ref || w.r - w.l > rows.get(ref)!.r - rows.get(ref)!.l) ref = s;
  let innerL: number;
  let innerR: number;
  if (ref) {
    const rw = rows.get(ref)!;
    // Each other row centred on the widest's terminals, on the grid.
    const c = (rw.first + rw.last) / 2;
    let half = Math.max(c - rw.l, rw.r - c);
    for (const [s, w] of rows) {
      if (s === ref) continue;
      const shift = Math.round(c - (w.first + w.last) / 2);
      for (const r of sideRuns(s)) r.at = r.at.map((x) => x + shift);
      half = Math.max(half, c - (w.l + shift), w.r + shift - c);
    }
    if (several) {
      innerL = c - half;
      innerR = c + half;
    } else {
      innerL = rw.l;
      innerR = rw.r;
    }
  } else {
    innerL = 0;
    innerR = 4;
  }
  let L = innerL - dL;
  let R = innerR + markRoom + dR;
  // A module with its name on top is at least as wide as its channels' name and a little of its title (v0.8 E144).
  const least = module && !atSide && headText ? 1.2 + textWidth(headText, TAG) + 1.5 + 10 : 6;
  if (R - L < least) {
    const more = (least - (R - L)) / 2;
    L -= more;
    R += more;
  }
  // Where the view's own side starts before any width is typed: the origin stays there.
  const ownAcross = view === "top" || view === "bottom";
  const naturalOwn = ownAcross && sideRuns(view).length ? sideRuns(view)[0]!.at[0]! : null;
  // A chosen width (v0.4.x T2): the box grows to it from where it starts, the top and bottom
  // rows spread across what's left with equal gaps between their groups, the first and last
  // as far from the ends as each other (E9); within a group the pitch stays 3 (v0.6 E1).
  const span = num(el, "span", 0, 0, 150);
  if (span > R - L && !runs.some((r) => across(r.side))) {
    // Nothing along its top or bottom to spread (its terminals down its sides, or a module with none yet): the box alone
    // grows, away from the side it starts at.
    if (view === "right") L = R - span;
    else R = L + span;
  } else if (span > R - L) {
    const size = module ? DETAIL : PLANT.group;
    const spread = (aL: number, aR: number) => {
      for (const s of ["top", "bottom"] as const) {
        const rs = sideRuns(s);
        if (!rs.length) continue;
        const ext = rs.map((r) => ({ sp: (r.terms.length - 1) * P, w: Math.max((r.terms.length - 1) * P + B, linesW(wrapName(r.name, (r.terms.length - 1) * P))) }));
        const margin = 1.5 - B / 2;
        const usedW = ext.reduce((a, x) => a + x.w, 0);
        const gap = rs.length > 1 ? (aR - aL - 2 * margin - usedW) / (rs.length - 1) : 0;
        let cursor = aL + margin + (rs.length > 1 ? 0 : (aR - aL - 2 * margin - usedW) / 2);
        rs.forEach((r, i) => {
          const x0 = Math.round(cursor + (ext[i]!.w - ext[i]!.sp) / 2);
          r.at = r.terms.map((_, j) => x0 + j * P);
          cursor += ext[i]!.w + gap;
        });
      }
      // The boxes along the top and bottom, end to end, and the names: these must stay inside.
      let cL = Infinity;
      let cR = -Infinity;
      let nL = Infinity;
      let nR = -Infinity;
      for (const r of runs) {
        if (!across(r.side)) continue;
        const mid = (r.at[0]! + r.at.at(-1)!) / 2;
        const nw = linesW(r.lines, size) / 2;
        cL = Math.min(cL, r.at[0]! - B / 2);
        cR = Math.max(cR, r.at.at(-1)! + B / 2);
        nL = Math.min(nL, mid - nw);
        nR = Math.max(nR, mid + nw);
      }
      const g = (span - dL - dR - markRoom - (cR - cL)) / 2;
      return { cL, g, ok: g >= 0.5 && nL >= cL - g && nR <= cR + g };
    };
    // The box set round the boxes along the top and bottom, as far from the first as from the
    // last, at least half a unit, with the groups' names inside it (E9): the terminals stay on the
    // grid and the ends move instead. Each group rounded onto the grid can take the row past its
    // room, so it's spread into a little less until both ends have their half unit.
    const aL = L + dL;
    const aR = L + span - dR - markRoom;
    let fit = spread(aL, aR);
    for (let less = 0.5; !fit.ok && less <= 4; less += 0.5) fit = spread(aL + less, aR - less);
    const { cL, g } = fit;
    L = cL - g - dL;
    R = L + span;
  }
  // A whole number of units wide, so the width in Properties is the width drawn (v0.6 E6), shared between the ends.
  const whole = Math.ceil(R - L - 1e-9);
  L -= (whole - (R - L)) / 2;
  R = L + whole;
  // With its own side on the left or right, the view's origin is that edge: the edge on a whole unit, so the
  // terminals along its top and bottom are on the grid a part's are, and a wire straight down to a feed is straight
  // (v0.8 E250).
  // So too a view whose own side has no terminals of its own left on it (all moved to other sides): its origin is its
  // left edge.
  const ownEmpty = (view === "top" || view === "bottom") && !sideRuns(view).length;
  if (view === "left" || view === "right" || ownEmpty) {
    const edge = view === "right" ? R : L;
    const off = edge - Math.floor(edge);
    L -= off;
    R -= off;
  }

  // --- Down: the top band (a module's name band), the inner height (the left and right), the bottom band.
  const bandW = R - L - 1.2 - (headText ? textWidth(headText, TAG) + 1.5 : 0);
  const bandLines = module && !atSide ? wrapTitle(titleText, TAG, Math.max(6, bandW)) : [];
  const bandH = bandLines.length ? Math.ceil((0.5 + bandLines.length * TAG * LINE + 0.2) * 2) / 2 : 0;
  const dT = depth("top") + bandH;
  const dB = depth("bottom");
  const lr = sideRuns("left").length || sideRuns("right").length;
  const innerH = (lr ? Math.max(lengthDown("left"), lengthDown("right"), 4) : 0) + heading + Math.max(0, Math.ceil(blockH * 2) / 2 - dB);
  // As tall as its controller's tallest (E752): what's over goes between its name and its terminals.
  let H = Math.max(dT + innerH + dB, pm.h ?? 0);
  // Left and right runs, centred down the height left between the top and bottom bands (E7), on the grid.
  let deeper = 0;
  for (const s of ["left", "right"] as const) {
    const rs = sideRuns(s);
    if (!rs.length) continue;
    const from = dT + heading;
    const room = H - dB - from;
    let cursor = from + (room - lengthDown(s)) / 2 + 0.5;
    for (const r of rs) {
      const e = extentDown(r);
      const sp = (r.terms.length - 1) * P;
      const y0 = Math.round(cursor + (e - sp) / 2);
      r.at = r.terms.map((_, j) => y0 + j * P);
      cursor += e + 1.5;
    }
    // The lowest terminal keeps the gap to the bottom that the first keeps to the top (v0.8 E245): rounded onto the
    // grid it could sit on the bottom edge; the box is made deeper instead.
    const firstY = rs[0]!.at[0]!;
    const lastY = rs[rs.length - 1]!.at.at(-1)!;
    const gap = firstY - B / 2 - from;
    deeper = Math.max(deeper, lastY + B / 2 + gap - (H - dB));
  }
  if (deeper > 1e-9) H += Math.ceil(deeper * 2) / 2;
  // With its own side on the bottom, the view's origin is that edge: a whole number of units down, so the terminals
  // down its left and right are on the grid (v0.8 E250).
  // So are those along its bottom where its top has some too.
  if ((view === "bottom" && lr) || (sideRuns("top").length && sideRuns("bottom").length)) H = Math.ceil(H - 1e-9);

  // --- The origin: the view's own side's edge, at its first terminal (else where that edge starts).
  const own = sideRuns(view);
  const firstOwn = own.length ? own[0]!.at[0]! : null;
  const ox = view === "left" ? L : view === "right" ? R : (naturalOwn ?? L);
  const oy = view === "top" ? 0 : view === "bottom" ? H : (firstOwn ?? 0);
  const left = L - ox;
  const right = R - ox;
  const top = 0 - oy;
  const bottom = H - oy;
  for (const r of runs) r.at = r.at.map((a) => a - (across(r.side) ? ox : oy));

  const terms: ViewTerm[] = [];
  const groups: ViewGroup[] = [];
  for (const r of runs) {
    r.terms.forEach((t, j) => {
      const a = r.at[j]!;
      const at: Vec = r.side === "top" ? [a, top] : r.side === "bottom" ? [a, bottom] : r.side === "left" ? [left, a] : [right, a];
      const dir: Dir = r.side === "top" ? "up" : r.side === "bottom" ? "down" : r.side;
      const c = info.get(t)?.connector;
      terms.push({ id: t, name: printed(t), pinId: pinId(t), port: info.get(t)?.shownAs ?? "", ...(c ? { connector: c } : {}), side: r.side, x: a, at, dir });
    });
    if (r.name) groups.push({ name: r.name.toUpperCase(), side: r.side, lines: r.lines, x0: r.at[0]!, x1: r.at.at(-1)! });
  }
  // A module's job labels, one per point, beside its first terminal, along its wire (controller.md §5).
  const labels: { at: Vec; dir: Dir; text: string }[] = [];
  if (module) {
    const seen = new Set<string>();
    const byId = new Map(terms.map((t) => [t.id, t]));
    for (const p of parsePlantPins(str(el, "ppins", ""))) {
      if (!p.point || !p.job || seen.has(p.point)) continue;
      const mine = parsePlantPins(str(el, "ppins", "")).filter((q) => q.point === p.point && byId.has(q.pin)).map((q) => byId.get(q.pin)!);
      if (!mine.length) continue;
      seen.add(p.point);
      const side = mine[0]!.side;
      const first = mine.filter((m) => m.side === side).reduce((a, b) => (b.x < a.x ? b : a));
      labels.push({ at: first.at, dir: first.dir, text: p.job.toUpperCase() });
    }
  }
  // Where the mark sits on the outline (v0.7 E6): `markAt` goes round it, 0–1 along the top left
  // to right, 1–2 down the right, 2–3 along the bottom right to left, 3–4 up the left. Unset, the
  // middle of the edge opposite the view's own side.
  const breakOn = module || !(bool(el, "pbo", false) || str(el, "psec", "")) ? null : breakEdge(new Set(used), !bool(el, "pbo", false) && str(el, "psec", "") === "controls");
  const markAt = (() => {
    const v = el.params.markAt;
    if (typeof v === "number" && v >= 0 && v < 4) return v;
    // On a free edge (v0.8 E89): the one opposite the view's own if free, else the first free going round; none, as before.
    // Not one with the break on it (v0.9 E246), unless it's the only one free, and then clear of the notch.
    const mid: Record<ViewSide, number> = { top: 0.5, right: 1.5, bottom: 2.5, left: 3.5 };
    const round: ViewSide[] = ["top", "right", "bottom", "left"];
    const opp = OPPOSITE_SIDE[view];
    const start = round.indexOf(opp);
    const open = [0, 1, 2, 3].map((i) => round[(start + i) % 4]!).filter((sd) => !sideRuns(sd).length);
    const free = open.find((sd) => sd !== breakOn);
    return free ? mid[free] : open.length ? mid[open[0]!] + 0.3 : mid[opp];
  })();
  const mark = hasMark ? outlinePoint({ left, right, top, bottom }, markAt) : null;
  const cutLeft = module && !!all.length && !!shown.length && shown[0] !== all[0];
  const cutRight = module && !!all.length && !!shown.length && shown[shown.length - 1] !== all[all.length - 1];
  // Its numbers' boxes, all as wide as its longest needs: at 2.5 mm where it fits so, else at 1.8 mm.
  const numberW = Math.min(NUMBERED.most, Math.max(NUMBERED.size, ...terms.filter((tm) => !tm.port && !(hideIds && tm.pinId)).map((tm) => textWidth(tm.name, numberSize(tm.name, NUMBERED.most)) + NUMBERED.pad)));
  return {
    module,
    view,
    numberW,
    terms,
    groups,
    labels,
    left,
    right,
    top,
    bottom,
    w: right - left,
    h: bottom - top,
    numH,
    idH,
    rowH,
    idW,
    rowW,
    bands: { top: dT, bottom: dB, left: dL, right: dR },
    nameBand: module ? { side: atSide, lines: atSide ? blockLines : bandLines, heading: headText, w: atSide ? blockW : 0, h: atSide ? blockH : bandH } : null,
    nameLines,
    bracketOn,
    nameSize,
    heading,
    markRoom,
    mark,
    partial: shown.length < all.length,
    cutLeft,
    cutRight,
  };
}

/**
 * A plant view's *Text* is *Down* (v0.8 E144): set on the view, and drawn so only where nothing is on its bottom edge
 * (no terminals there and its text below the box).
 */
export function textDown(el: Element, lay?: { terms: { side: ViewSide }[]; view: ViewSide }): boolean {
  if (str(el, "ptext", "") !== "down" || str(el, "pmod", "")) return false;
  const l = lay ?? viewLayout(el);
  return l.view !== "bottom" && !l.terms.some((t) => t.side === "bottom");
}

/** A link arrow's *Text* is *On end* (v0.9 E861): reading up the page past its tip, not level beside it. */
export const arrowOnEnd = (el: Element): boolean => el.symbol === "link" && el.params.ptext === "down";

/** A terminal's number's size in a box so wide: 2.5 mm where it fits, else 1.8 mm. */
const numberSize = (s: string, w: number): number => (textWidth(s, TAG) + NUMBERED.pad <= w + 1e-9 ? TAG : DETAIL);
/** A crossed terminal's X (v0.9 E232), as heavy as Simulate's (v0.8 E98): its number reads through it. */
const CROSS = 0.22;
/**
 * A numbered terminal on a view (E757, as drawn by the user, 30 Dec 2026, 15:11): its number in a box standing just off the
 * view's edge, one with the edge before; its corners square and its line as every other (15:33, 15:34). A longer number's is
 * wider, and every one on a view as wide as its widest. It keeps to the 2 units it had, so nothing beside it moves.
 */
const NUMBERED = { size: 1.45, off: 0.4, pad: 0.55, most: 2.35 } as const;
/** A terminal's box on a view's edge, from the view's layout (v0.8 E144): where its number is, or its name where that has its place. */
export function terminalBox(lay: ReturnType<typeof viewLayout>, tm: { side: ViewSide; x: number }, named = false): Rect {
  const B = PLANT.box;
  const deep = named ? (tm.side === "top" || tm.side === "bottom" ? lay.rowH : lay.rowW) : B;
  if (!named) {
    const { size, off } = NUMBERED;
    const across = tm.side === "top" || tm.side === "bottom";
    const w = across ? lay.numberW : Math.min(lay.numberW, B - off);
    const x = across ? tm.x - w / 2 : tm.side === "left" ? lay.left + off : lay.right - off - w;
    const y = !across ? tm.x - size / 2 : tm.side === "top" ? lay.top + off : lay.bottom - off - size;
    return { x, y, w, h: size };
  }
  if (tm.side === "top") return { x: tm.x - B / 2, y: lay.top, w: B, h: deep };
  if (tm.side === "bottom") return { x: tm.x - B / 2, y: lay.bottom - deep, w: B, h: deep };
  return { x: tm.side === "left" ? lay.left : lay.right - deep, y: tm.x - B / 2, w: deep, h: B };
}

/** The channels a module view writes *SPARE* under (v0.8 E144): nothing allocated to them, and no wire on them here (`wired`, its terminals with one). */
export function spareChannels(el: Element, wired: ReadonlySet<string>): string[] {
  const shown = new Set(str(el, "show", "").split(",").filter(Boolean));
  const byGroup = new Map<string, boolean>();
  // Its power is no channel (E751, ruled 30 Dec 2026, 14:22): never spare.
  const power = new Set((JSON.parse(str(el, "pmod", "") || "{}") as { power?: string[] }).power ?? []);
  for (const q of parsePlantPins(str(el, "ppins", ""))) {
    if (!q.label || !shown.has(q.pin) || isGone(q.pin) || power.has(q.point) || power.has(q.label)) continue;
    byGroup.set(q.label, (byGroup.get(q.label) ?? false) || !!q.job || wired.has(q.pin));
  }
  return [...byGroup].filter(([, used]) => !used).map(([g]) => g);
}

/** The one drawing of a plant or module view (v0.7 E19), from `viewLayout`: everything is drawn on every side it applies to. */
function drawView(el: Element, t?: GeometryText): { prims: Prim[]; terminals: TerminalDef[]; body: Rect } {
  const lay = viewLayout(el);
  const { left, right, top, bottom, module } = lay;
  const B = PLANT.box;
  const half = B / 2;
  const prims: Prim[] = [];
  // The box, a break on an end where more of it isn't shown here (v0.4.x): on the right,
  // terminals shown on another view; on the left, its power, by others. A module's break
  // is at whichever end leaves channels out.
  // A break (v0.8 E137, turning round E121's) is the drafting break line: from a little past one end of the edge to a
  // little past the other, leaning slightly, with one Z notch part way: out to a point just below the middle, back in
  // past the line above it, and on. The same size on every break whatever the edge's length; on the right (or the
  // bottom) it's the left (or top) one mirrored. One piece of code draws every break: a module's at the ends of its
  // run, a plant's for *power by others* and for its sections.
  // Points along the edge (`a`, from its start to its end) and out from the box (`n`), in grid units.
  const BREAK: [number, number][] = [
    [-0.5, -0.1],
    [0.4, 0.6],
    [-0.3, -0.6],
    [0.5, 0.1],
  ];
  // A broken edge stands out by the notch's depth (v0.8 E157), so the notch, which reaches 0.6 inward, stops where
  // the plain edge was and clears the last terminal's box by the gap it has to an unbroken edge. Only the outline
  // and the words beside it move: terminals are placed from the box as laid out.
  const NOTCH = 0.6;
  const edges = { left, right, top, bottom };
  const breakLine = (side: ViewSide): Vec[] => {
    const across = side === "left" || side === "right";
    const [a0, a1] = across ? [edges.top, edges.bottom] : [edges.left, edges.right];
    const mid = (a0 + a1) / 2;
    const edge = edges[side];
    const out = side === "left" || side === "top" ? -1 : 1;
    return BREAK.map(([a, n], i) => {
      const along = i === 0 ? a0 + a : i === BREAK.length - 1 ? a1 + a : mid + a;
      const off = edge + out * n;
      return across ? [off, along] : [along, off];
    });
  };
  // A break goes only on an edge with no terminals (v0.8 E89). Plant's only break is *power by others*
  // (v0.8 E88): on a free edge, of two or more the one where the row of the view's own terminals starts.
  // A module's split edge is at the ends of its run, where those ends fall on a free edge.
  const pbo = !module && bool(el, "pbo", false);
  // A plant view showing one of its sections (v0.8 E120) has a break as *power by others* has, and says where the
  // other section is beside it: *CONTROLS ON 5-3*, or *CONTROLS NOT DRAWN* while it has no view.
  const section = !module && !pbo ? t?.section : undefined;
  const away: [string, string] | null = section ? [section.other === "power" ? "POWER" : "CONTROLS", section.at ? `ON ${section.at}` : "NOT DRAWN"] : null;
  const rowAcross = lay.view === "top" || lay.view === "bottom";
  const used = new Set(lay.terms.map((tm) => tm.side));
  const free = (sd: ViewSide) => !used.has(sd);
  const [rowStart, rowEnd]: [ViewSide, ViewSide] = rowAcross ? ["left", "right"] : ["top", "bottom"];
  // Power's break on the left, Controls' on the right (v0.8 E137): *POWER BY OTHERS* and *POWER ON 1-8* on the
  // left, *CONTROLS ON 5-6* on the right; where that edge has terminals, along the foot or else the top, never the
  // opposite side, which says the other thing (v0.9 E246).
  const parted = !module && !pbo && !section && !!t?.pieces?.length;
  const pboEdge = pbo || away || parted ? breakEdge(used, parted || section?.other === "controls") : null;
  const broken = new Set<ViewSide>();
  if (pboEdge) broken.add(pboEdge);
  if (module && lay.cutLeft && free(rowStart)) broken.add(rowStart);
  if (module && lay.cutRight && free(rowEnd)) broken.add(rowEnd);
  if (broken.has("left")) edges.left -= NOTCH;
  if (broken.has("right")) edges.right += NOTCH;
  if (broken.has("top")) edges.top -= NOTCH;
  if (broken.has("bottom")) edges.bottom += NOTCH;
  const { left: eL, right: eR, top: eT, bottom: eB } = edges;
  // A heavy outline (v0.8 E144), plant and modules alike, its breaks too.
  const HEAVY = lineUnits("thick");
  prims.push(heavy(HEAVY, ...(broken.has("top") ? breakLine("top") : [[eL, eT], [eR, eT]] as Vec[])));
  prims.push(heavy(HEAVY, ...(broken.has("bottom") ? breakLine("bottom") : [[eL, eB], [eR, eB]] as Vec[])));
  prims.push(heavy(HEAVY, ...(broken.has("left") ? breakLine("left") : [[eL, eT], [eL, eB]] as Vec[])));
  prims.push(heavy(HEAVY, ...(broken.has("right") ? breakLine("right") : [[eR, eT], [eR, eB]] as Vec[])));
  let pboBelow = 0;
  // The words beside a break, placed the one way: *power by others*'s, a section's (E120), or where each of a plant's
  // other pieces is (E743; beside the break as the rest are since E785, his words of 30 Dec 2026, 18:39).
  const words: [string, string][] = pbo ? [["POWER BY", "OTHERS"]] : away ? [away] : parted ? t!.pieces! : [];
  if (words.length) {
    const mid = (top + bottom) / 2;
    // They follow the other view: double-clicked, they go to it (`breakWords`), a piece's to that piece.
    const mark = (pr: Prim, k: number): Prim => (pbo ? pr : ({ ...pr, breakWords: true, ...(parted ? { piece: k } : {}) } as Prim));
    const flat = words.map(([a, b], k) => ({ w: `${a} ${b}`, k }));
    const step = 1.4;
    // Beside a break at a side they read up the page (E795, ruled 30 Dec 2026, 19:20: "turn up on its side"), a line for
    // each place, within the box's height, so the next plant can stand close: clear of the break's notch (v0.8 E137), and
    // out with the edge (v0.8 E157). A point's name longer than the box is high is *OTHER*.
    if (pboEdge === "left" || pboEdge === "right") {
      const fits = (w: string) => textWidth(w, DETAIL) <= Math.max(bottom - top, 6) + 1.4;
      // On one line where it fits beside the break, whose ends run past the box; else what and where on a line each.
      const said = (a: string, b: string): string[] => (fits(`${a} ${b}`) ? [`${a} ${b}`] : fits(a) ? [a, b] : said("OTHER", b));
      const rows = words.flatMap(([a, b], k) => said(a, b).map((w) => ({ w, k })));
      const x0 = pboEdge === "left" ? eL - 1.1 - (rows.length - 1) * step : eR + 1.1 + DETAIL * CAP_HEIGHT;
      rows.forEach((r, i) => prims.push(mark({ ...text(x0 + i * step, mid, r.w, DETAIL, "middle", "note"), vertical: true } as Prim, r.k)));
    } else if (pboEdge === "top") flat.forEach((r, i) => prims.push(mark(text((left + right) / 2, eT - 0.9 - (flat.length - 1 - i) * step, r.w, DETAIL, "middle", "note"), r.k)));
    else if (pboEdge === "bottom") {
      flat.forEach((r, i) => prims.push(mark(text((left + right) / 2, eB + 0.9 + DETAIL * CAP_HEIGHT + i * step, r.w, DETAIL, "middle", "note"), r.k)));
      pboBelow = eB - bottom + 0.9 + DETAIL * LINE + (flat.length - 1) * step;
    }
    // No free edge: the words on their own by the top left corner, a block dragged by itself as a rating is
    // (ratingAt; *Label back to its place* puts it back).
    else {
      const rows = words.length > 2 ? flat : words.flatMap(([a, b], k) => [...wrapText(a, DETAIL, BREAK_W), b].map((w) => ({ w, k })));
      rows.forEach((r, i) => prims.push(mark({ ...text(left - 0.9, top - 0.2 - (rows.length - 1 - i) * step, r.w, DETAIL, "end", "note"), rating: true } as Prim, r.k)));
    }
  }
  // Each terminal (v0.8 E144): its number in a square box on the edge, where the wire lands, at 2.5 mm where it fits
  // and 1.8 mm where it's longer; its name small beside it, inside the box: over it on the bottom edge, under it on the
  // top, up to two lines, and across beside it on the left and right. A port's symbol takes the number box's place
  // (v0.6 E48). With *Hide terminal numbers* (v0.8 E352) a terminal with a name has no box: its name is at the edge,
  // written as it is with the number shown; one with none keeps its number in its box (v0.7 E4).
  const { numH, rowH, rowW } = lay;
  const hide = bool(el, "phide", false);
  // Text in a box: across, centred.
  const across = (cx: number, cy: number, s: string, size: number, role: TextRole): Prim => text(cx, cy + (size * CAP_HEIGHT) / 2, s, size, "middle", role);
  const numbered = (tm: ViewTerm): Prim[] => {
    const b = terminalBox(lay, tm);
    return [rect(b.x, b.y, b.w, b.h), across(b.x + b.w / 2, b.y + b.h / 2, tm.name, numberSize(tm.name, b.w), "term")];
  };
  const nameLh = DETAIL * LINE;
  for (const tm of lay.terms) {
    const a = tm.x;
    const id = tm.pinId;
    // With numbers hidden, a named terminal's name starts at the edge, where its box would be (E352).
    const off = hide && id ? 0 : numH;
    const lines = id ? wrapText(id, DETAIL, PLANT.pitch - 0.4).slice(0, 2) : [];
    if (tm.side === "top" || tm.side === "bottom") {
      const onTop = tm.side === "top";
      const yAt = (from: number, depth: number) => (onTop ? top + from : bottom - from - depth);
      if (!(hide && id)) {
        if (tm.port) prims.push(...portPrims(tm.port, tm.at, tm.dir, tm.connector));
        else prims.push(...numbered(tm));
      }
      // The name beside the box, inside: its last line nearest the box on the bottom edge, its first on the top.
      lines.forEach((l, i) => {
        const y = onTop ? top + off + 0.25 + DETAIL * CAP_HEIGHT + i * nameLh : bottom - off - 0.3 - (lines.length - 1 - i) * nameLh;
        prims.push(text(a, y, l, DETAIL, "middle", hide ? "term" : "note"));
      });
    } else {
      const onLeft = tm.side === "left";
      const xAt = (from: number, depth: number) => (onLeft ? left + from : right - from - depth);
      if (!(hide && id)) {
        if (tm.port) prims.push(...portPrims(tm.port, tm.at, tm.dir, tm.connector));
        else prims.push(...numbered(tm));
      }
      if (id) {
        const y = a + (DETAIL * CAP_HEIGHT) / 2;
        prims.push(onLeft ? text(left + off + 0.4, y, id, DETAIL, "start", hide ? "term" : "note") : text(right - off - 0.4, y, id, DETAIL, "end", hide ? "term" : "note"));
      }
    }
    // One no longer on its plant or module (v0.9 E232): a red X over it, printed too.
    if (isGone(tm.id)) {
      const b = terminalBox(lay, tm, hide && !!id);
      const i = 0.15;
      for (const pts of [
        [[b.x + i, b.y + i], [b.x + b.w - i, b.y + b.h - i]],
        [[b.x + b.w - i, b.y + i], [b.x + i, b.y + b.h - i]],
      ] as Vec[][]) prims.push({ t: "line", pts, w: CROSS, red: true });
    }
  }
  void rowW;
  // Each named group: its bracket beside its boxes, its name beyond it (v0.6 E1), the same on every side.
  const lh = (module ? DETAIL : PLANT.group) * LINE;
  for (const g of lay.groups) {
    const br = lay.bracketOn(g.side);
    const mid = (g.x0 + g.x1) / 2;
    const size = module ? DETAIL : PLANT.group;
    if (g.side === "top") {
      prims.push(groupBracket(g.x0, g.x1, top + rowH, 1, true));
      g.lines.forEach((l, i) => prims.push(text(mid, top + rowH + br + 1.9 + i * lh, l, size, "middle", "note")));
    } else if (g.side === "bottom") {
      const edge = bottom - rowH;
      prims.push(groupBracket(g.x0, g.x1, edge, -1, true));
      g.lines.forEach((l, i) => prims.push(text(mid, edge - br - 0.7 - (g.lines.length - 1 - i) * lh, l, size, "middle", "note")));
    } else {
      const onLeft = g.side === "left";
      const edge = onLeft ? left + rowW : right - rowW;
      prims.push(groupBracket(g.x0, g.x1, edge, onLeft ? 1 : -1, false));
      const nl = lay.nameSize * LINE;
      g.lines.forEach((l, i) => {
        const y = mid + (lay.nameSize * CAP_HEIGHT) / 2 + (i - (g.lines.length - 1) / 2) * nl;
        prims.push(onLeft ? text(edge + br + 0.8, y, l, lay.nameSize, "start", "note") : text(edge - br - 0.8, y, l, lay.nameSize, "end", "note"));
      });
    }
  }
  // A plant's mark, centred on the box's outline, half inside and half outside, paper-white behind
  // it so the edge doesn't run through it (v0.7 E6); at the middle of the edge opposite the view's
  // own side until it's slid round by hand.
  let markOut = 0;
  if (lay.mark) {
    const mk = str(el, "pmark", "");
    const letters = str(el, "pmarkt", "");
    const mp = markPrims(mk, lay.mark.at[0], lay.mark.at[1], letters);
    // Backed by a filled copy of its own outline (v0.8 E8): nothing white outside it, no line inside it.
    const outline = markOutline(mk, lay.mark.at[0], lay.mark.at[1], letters);
    if (outline && mp.length) {
      prims.push({ t: "poly", pts: outline, fill: false, bg: true }, ...mp);
      const ys = outline.map((q) => q[1]);
      markOut = (Math.max(...ys) - Math.min(...ys)) / 2;
    }
  }
  // A module: its heading under its top band, and each point's job along its first wire.
  if (module) {
    let inf: { heading?: string } = {};
    try {
      inf = JSON.parse(str(el, "pmod", "{}")) as { heading?: string };
    } catch {
      /* drawn without a heading */
    }
    void inf;
    // Its name inside the outline (v0.8 E144): the title (its tag, places, type, maker and model, controller) and the
    // channels' name (ANALOGUE OUTPUTS, 2.5 mm), in a band across the top or a block on the left.
    const nb = lay.nameBand;
    if (nb) {
      const fit = (w: number) => (t?.xref ? wrapTitle(t.xref, TAG, w) : nb.lines);
      if (nb.side) {
        const lines = fit(nb.w - 1.2);
        const x = left + 0.6;
        lines.forEach((l, i) => prims.push(...segPrims(titleSegs(l, t?.views), x, top + 0.6 + TAG * CAP_HEIGHT + i * TAG * LINE, "start").map(unblock)));
        if (nb.heading) prims.push(text(x, top + 0.6 + TAG * CAP_HEIGHT + lines.length * TAG * LINE + 0.3, nb.heading, TAG, "start", "note"));
      } else {
        const headW = nb.heading ? textWidth(nb.heading, TAG) + 1.5 : 0;
        const lines = fit(Math.max(6, right - left - 1.2 - headW));
        lines.forEach((l, i) => prims.push(...segPrims(titleSegs(l, t?.views), left + 0.6, top + 0.5 + TAG * CAP_HEIGHT + i * TAG * LINE, "start").map(unblock)));
        if (nb.heading) prims.push(text(right - 0.6, top + 0.5 + TAG * CAP_HEIGHT, nb.heading, TAG, "end", "note"));
      }
    }
    // *SPARE* under a channel with nothing allocated or wired (v0.8 E144), as a job is written along its wire.
    const labelOf = new Map(t?.spare?.length ? parsePlantPins(str(el, "ppins", "")).map((p) => [p.pin, p.label.toUpperCase()]) : []);
    for (const gname of t?.spare ?? []) {
      const g = lay.terms.find((x) => x.side === "bottom" && labelOf.get(x.id) === gname.toUpperCase());
      if (g) prims.push({ t: "text", at: [g.x - 0.55 + DETAIL * CAP_HEIGHT * 0.5, bottom + MODULE.labelGap], text: "SPARE", size: DETAIL, anchor: "end", role: "note", vertical: true });
    }
    const g = MODULE.labelGap;
    for (const l of lay.labels) {
      const [x, y] = l.at;
      if (l.dir === "down") prims.push({ t: "text", at: [x - 0.55 + DETAIL * CAP_HEIGHT * 0.5, y + g], text: l.text, size: DETAIL, anchor: "end", role: "note", vertical: true });
      else if (l.dir === "up") prims.push({ t: "text", at: [x - 0.55 + DETAIL * CAP_HEIGHT * 0.5, y - g], text: l.text, size: DETAIL, anchor: "start", role: "note", vertical: true });
      else if (l.dir === "left") prims.push(text(x - g, y - 0.45, l.text, DETAIL, "end", "note"));
      else prims.push(text(x + g, y - 0.45, l.text, DETAIL, "start", "note"));
    }
  }
  // The text block, on the side away from the view's own (below for left and right).
  // A module's title row: tag, type, maker and model, controller, wrapped at its separators,
  // its other views' places after its tag (v0.4.x F5, v0.6 E28), from the box's left end.
  // A plant's tag, description and information, centred and wrapped as F4 has it.
  const above = lay.view === "bottom";
  // The text starts further out by the half of the mark that's outside the box, when it's on that edge (v0.7 E6).
  const clear = (lay.mark && lay.mark.edge === (above ? "top" : "bottom") ? markOut : 0) + (above ? 0 : pboBelow);
  const ys = (offs: number[], i: number) => (above ? top - 0.7 - clear - (offs[offs.length - 1]! - offs[i]!) : bottom + 1.8 + clear + offs[i]!);
  if (module) {
    // A module's name is inside its outline (v0.8 E144): nothing outside.
  } else {
    const wrapW = viewTextWidth(el, right - left);
    const lines = [...viewTagLines(t, wrapW)];
    // Its maker and model, or *Generic*, on a line of its own under the description (v0.8 E139).
    const below = [str(el, "pdesc", ""), t?.maker ?? "", ...str(el, "pinfo", "").split("\n")].filter(Boolean);
    for (const l of below) for (const w of wrapText(l, DETAIL, wrapW)) lines.push([{ text: w, size: DETAIL, role: "note" }]);
    if (el.label) lines.push([{ text: "{label}", size: TAG, role: "label" }]);
    if (textDown(el, lay)) {
      // *Down* (v0.8 E144): each line up the page, side by side below the box, its end against it, so small plant sits
      // side by side at terminal spacing. Its tag, description and information unwrapped.
      // Its *Text width* (v0.8 E248): how far a line runs down before it wraps into another column beside it.
      const runDown = typeof el.params.labelWidth === "number" && el.params.labelWidth > 0 ? el.params.labelWidth : 0;
      const down: TextSeg[] = [{ text: "{tag}", size: TAG, role: "tag" }];
      for (const l of [str(el, "pdesc", ""), t?.maker ?? "", ...str(el, "pinfo", "").split("\n")].filter(Boolean))
        for (const w of runDown ? wrapText(l, DETAIL, runDown) : [l]) down.push({ text: w, size: DETAIL, role: "note" });
      if (el.label) down.push({ text: "{label}", size: TAG, role: "label" });
      const gap = (q: TextSeg) => q.size * 1.35;
      const total = down.reduce((a, q) => a + gap(q), 0) - gap(down[down.length - 1]!) ;
      let x = (left + right) / 2 - total / 2;
      for (const q of down) {
        prims.push({ ...text(x + (q.size * CAP_HEIGHT) / 2, bottom + 0.8 + clear, q.text, q.size, "end", q.role), vertical: true, block: true } as Prim);
        x += gap(q);
      }
    } else {
      const offs = lineOffsets(lines);
      lines.forEach((l, i) => prims.push(...segPrims(l, (left + right) / 2, ys(offs, i), "middle")));
    }
  }
  // With terminals top and bottom its name stands beside it (v0.9 E246), clear of the lower ones' wires: on the side with
  // no terminals and no break, the left first, and clear of its mark.
  const side = !module && used.has("top") && used.has("bottom") ? (["left", "right"] as const).find((sd) => free(sd) && !broken.has(sd)) : undefined;
  const markW = side && lay.mark?.edge === side ? markWidth(str(el, "pmark", ""), str(el, "pmarkt", "")) / 2 : 0;
  const beside: Beside | undefined = side && { side, x: side === "left" ? left - NAME_GAP - markW : right + NAME_GAP + markW, y: (top + bottom) / 2, ...(t?.strip && t.strip[0] > top && t.strip[1] < bottom ? { under: t.strip[1] + 0.5 } : {}) };
  const terminals: TerminalDef[] = lay.terms.map((tm) => ({ name: tm.id, at: tm.at, dir: tm.dir }));
  return { prims, terminals, body: { x: eL, y: eT, w: eR - eL, h: eB - eT }, ...(beside ? { beside } : {}) };
}

/** How far the words beside a break run before a point's name goes on to another line. */
const BREAK_W = 7.5;
/** Between a plant's box, or its mark, and its name beside it (v0.9 E246). */
const NAME_GAP = 0.8;
/** The edge a plant view's break is on (v0.8 E137, v0.9 E246): its own side, the right for its Controls and the left for its power, else the foot, else the top; null where all three have terminals. */
function breakEdge(used: ReadonlySet<ViewSide>, controls: boolean): ViewSide | null {
  return ([controls ? "right" : "left", "bottom", "top"] as const).find((sd) => !used.has(sd)) ?? null;
}

/**
 * Does a protective or switching part print its rating from its device (v0.8 E107)? Its device has a
 * rated current: an isolator's every function but an overload relay's, and a fuse.
 */
/** A fused terminal (v0.8 E167; the switched fuse folded in, v0.9 E78). */
export function isFusedTerminal(el: Element): boolean {
  return el.symbol === "terminal" && el.params.function === "fuse";
}

/** A typed rating's current, amps (v0.8 E167): its first number, in mA where it says so (*500mA*, *2 A T*). */
export function typedAmps(rating: string): number | undefined {
  const m = /(\d+(?:\.\d+)?)\s*(mA|A)?/i.exec(rating);
  if (!m) return undefined;
  const v = Number(m[1]) / (m[2]?.toLowerCase() === "ma" ? 1000 : 1);
  return v > 0 ? v : undefined;
}

export function ratedByDevice(project: Project, el: Element): boolean {
  const d = ratingDevice(project, el);
  // A transformer prints its device's rating (v0.8 E135): what it takes and gives, and its VA.
  if (el.symbol === "transformer") return !!d && typeof d.ratingVa === "number" && d.ratingVa > 0;
  return !!d && typeof d.ratedA === "number" && d.ratedA > 0;
}

/**
 * The device a protective or switching part's rating is read from (v0.8 E107): its own, or a contactor's
 * main contacts' coil's, where the contactor's device is given; none for an overload relay or anything else.
 */
export function ratingDevice(project: Project, el: Element): NonNullable<Project["devices"]>[number] | undefined {
  if (el.symbol === "transformer") return el.device ? project.devices?.find((x) => x.id === el.device) : undefined;
  // A fused terminal (v0.8 E167) has no device (v0.9 E397): its rating is its own.
  if (isFusedTerminal(el)) return undefined;
  if (!(el.symbol === "fuse" || (el.symbol === "isolator" && str(el, "function", "isolator") !== "overload"))) return undefined;
  let id = el.device;
  if (!id && el.symbol === "isolator" && str(el, "function", "isolator") === "contactor" && el.links.length) {
    const coil = project.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "coil" && el.links.includes(e.id));
    id = coil?.device;
  }
  return id ? project.devices?.find((x) => x.id === id) : undefined;
}
