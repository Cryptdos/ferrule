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
import { CAP_HEIGHT, textWidth, wrapText } from "./textwidth";
import { BUSBAR_COLOUR_OPTIONS } from "./wirecolours";
import { BLOCK_HALF } from "./blocks";
import { bomTable, legendTable, notesLayout, revisionTable, type LegendEntry } from "./annotations";
import { networkDiagram, type NetworkData } from "./networkdraw";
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
import type { ConductorRole, Element, ParamValue, PortKind, Project, SupplySystem } from "./model";
import { PORT_KINDS, ROLE_NAMES, systemOf } from "./model";
import type { SymbolKind } from "./designations";

// ---------------------------------------------------------------------------
// Primitives

export type Anchor = "start" | "middle" | "end";

export type Prim =
  | { t: "line"; pts: Vec[]; w?: number; dash?: boolean }
  | { t: "poly"; pts: Vec[]; fill: boolean; /** A translucent marker colour instead of black (highlights). */ tint?: string; /** Left where it is when the part is flipped (v0.6 E5). */ stay?: boolean }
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
    };

export type TextRole = "tag" | "label" | "term" | "note" | "xref";

export interface TerminalDef {
  name: string;
  at: Vec;
  dir: Dir;
}

export interface Geometry {
  prims: Prim[];
  terminals: TerminalDef[];
  /** Solid part of the symbol: wires are routed around it. */
  body: Rect;
  /** Everything drawn, for selection. */
  bbox: Rect;
}

export interface ParamDef {
  key: string;
  label: string;
  type: "select" | "number" | "text" | "bool";
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
  default: ParamValue;
  /** Only applies when this returns true (otherwise shown greyed out, or not at all with `hideOff`). */
  when?: (el: Element, project?: Project) => boolean;
  /** Not shown at all when it doesn't apply (v0.5 A36, A37), rather than greyed out. */
  hideOff?: boolean;
  /** The choices that are valid for this element as it's set (v0.5 A41); `options` holds them all. */
  optionsFor?: (el: Element) => { value: string; label: string }[];
  /** What it reads as when it doesn't apply. */
  fixed?: string;
  /** An example of the format to follow, shown greyed in an empty box. */
  placeholder?: string;
  /** What it takes, shown on a "?" beside the box. */
  help?: string;
  /** Kept on the element but not shown for editing. */
  hidden?: boolean;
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
  /** Terminal groups that are the same potential (e.g. both sides of a terminal). */
  bridged?(el: Element): string[][];
  /**
   * The workbench it belongs to. Drafting (the default) is the electrical
   * drawing; annotations (text, boxes, label plates, pictures) are added and
   * edited in the Annotate workbench.
   */
  bench?: "draft" | "annotate";
  /** `t` carries what the project says about it, where a symbol needs it (tables, notes with fields). */
  draw(el: Element, t?: GeometryText): { prims: Prim[]; terminals: TerminalDef[]; body: Rect };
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
 * Tag on the left of a vertical symbol, its cross-reference under it, and
 * the label under that. An empty cross-reference closes up.
 */
function tagAndLabel(x: number, el: Element): Prim[] {
  const out: Prim[] = [text(x, 0.5, "{tag}", TAG, "end", "tag"), { ...text(x, 1.75, "{xref}", DETAIL, "end", "xref"), block: true } as Prim];
  if (el.label) out.push(text(x, 3.0, "{label}", TAG, "end", "label"));
  return out;
}

/** Contact terminal markings from the pole number set by renumbering: 1 → 13/14, 2 → 23/24… */
function poleMarks(el: Element, base: [string, string]): [string, string] {
  const pole = num(el, "pole", 0, 0, 9);
  if (!pole) return base;
  return [`${pole}${base[0].slice(-1)}`, `${pole}${base[1].slice(-1)}`];
}

/** A block cell's number: 1.05 units (≈1.5 mm, clear of the cell walls), smaller only if it won't fit up the cell. */

const vterms = (a: string, b: string, half = 3): TerminalDef[] => [
  { name: a, at: [0, -half], dir: "up" },
  { name: b, at: [0, half], dir: "down" },
];

// Contact shapes, vertical, terminals at y = ±3. The blade pivots at the
// bottom fixed contact (0, 1.5).

// `op`: drawn operated (simulating): a NO closed, an NC open.
function noContact(dx = 0, op = false): Prim[] {
  return [line([dx, -3], [dx, -1.5]), line([dx, 1.5], [dx, 3]), op ? line([dx, 1.5], [dx - 0.25, -1.5]) : line([dx, 1.5], [dx - 1.2, -1.6])];
}
function ncContact(dx = 0, op = false): Prim[] {
  return [
    line([dx, -3], [dx, -1.5], [dx + 1.1, -1.5]),
    line([dx, 1.5], [dx, 3]),
    op ? line([dx, 1.5], [dx - 1.0, -1.5]) : line([dx, 1.5], [dx + 1.3, -1.8]),
  ];
}
/** Is this element drawn operated? Set only while simulating. */
const opOf = (el: Element) => el.params.__op === true;
/** Blade midpoint, where operators and timing marks attach. */
const NO_MID: Vec = [-0.6, 0];
const NC_MID: Vec = [0.65, -0.15];

/**
 * Terminal names are fixed (wires refer to them); the printed marks follow
 * the pole number. `names`: the terminal names when the marks differ (a
 * timed contact prints 17/18 on terminals 13/14).
 */
function contactTerms(labels: [string, string], el?: Element, names: [string, string] = labels): { prims: Prim[]; terminals: TerminalDef[] } {
  const marks = el ? poleMarks(el, labels) : labels;
  return {
    prims: [term(0.45, -2.2, marks[0]), term(0.45, 2.9, marks[1])],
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
/** Each pole's choices, only those that fit the positions (v0.5 A41). Changeover is a setting of the whole switch (A43). */
const POLE_CHOICES: Record<SelectorPositions, { value: string; label: string }[]> = {
  "2": [
    { value: "I", label: "NO, closed in I" },
    { value: "nc-I", label: "NC, opened in I" },
  ],
  "3": [
    { value: "I", label: "NO, closed in I" },
    { value: "II", label: "NO, closed in II" },
    { value: "I+II", label: "NO, closed in I and II" },
    { value: "nc-I", label: "NC, opened in I" },
    { value: "nc-II", label: "NC, opened in II" },
  ],
  // Closed in exactly one position: a pole closed in two would defeat the switch (A46).
  "4": [
    { value: "p1", label: "Closed in 1" },
    { value: "p2", label: "Closed in 2" },
    { value: "p3", label: "Closed in 3" },
    { value: "p4", label: "Closed in 4" },
  ],
};
const SELECTOR_POLE_OPTIONS = [...POLE_CHOICES["3"], ...POLE_CHOICES["4"]];
/** A pole's choice when it has none that fits: closed in I (II for pole 2 of a 3 position), or in position k on a 4. */
function poleDefault(pos: SelectorPositions, k: number): string {
  return pos === "4" ? `p${k}` : pos === "3" && k === 2 ? "II" : "I";
}
/** Every pole a changeover (v0.5 A43): ticked on the whole switch, never on a 4 position. */
export function selectorChangeover(el: Element): boolean {
  return el.params.changeover === true && selectorPositions(el) !== "4";
}
/**
 * A selector's settings tidied after a change (v0.5 A41): a pole on a
 * choice its positions don't have goes back to the default, and a 4
 * position selector isn't a changeover.
 */
export function tidySelector(params: Record<string, ParamValue>): void {
  const pos: SelectorPositions = params.positions === "3" || params.positions === "4" ? params.positions : "2";
  if (pos === "4") delete params.changeover;
  for (let k = 1; k <= 4; k++) {
    const v = params[`pole${k}`];
    if (v !== undefined && !POLE_CHOICES[pos].some((o) => o.value === v)) delete params[`pole${k}`];
  }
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

/** A selector's poles, as set up. */
export function selectorPoles(el: Element): SelectorPole[] {
  const pos = selectorPositions(el);
  const three = pos === "3";
  const co = selectorChangeover(el);
  const n = Math.max(1, Math.min(4, typeof el.params.poles === "number" ? el.params.poles : 1));
  const out: SelectorPole[] = [];
  for (let i = 1; i <= n; i++) {
    if (co) {
      out.push(three ? { kind: "co", closed: [2], closed12: [1] } : { kind: "co", closed: [1], closed12: [0] });
      continue;
    }
    const set = String(el.params[`pole${i}`] ?? "");
    const v = POLE_CHOICES[pos].some((o) => o.value === set) ? set : poleDefault(pos, i);
    if (pos === "4") out.push({ kind: "no", closed: [Number(v.slice(1)) - 1] });
    else if (v === "nc-I") out.push({ kind: "nc", closed: three ? [0, 2] : [0] });
    else if (v === "nc-II") out.push({ kind: "nc", closed: [0, 1] });
    else if (v === "II") out.push({ kind: "no", closed: [2] });
    else if (v === "I+II") out.push({ kind: "no", closed: [1, 2] });
    else out.push({ kind: "no", closed: [1] });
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
/** How a contact's kind is named, in the legend and the contact table. */
export const CONTACT_NAMES: Record<ContactKind, string> = { no: "Contact NO", nc: "Contact NC", co: "Changeover contact" };
export const COIL_NAMES: Record<CoilType, string> = { relay: "Relay coil", contactor: "Contactor coil", timer: "Timer coil" };

/** A push button's poles, in order: true for NC. Files from before (`contact`: no, nc, both) are read the same way. */
export function pushPoles(el: Element): boolean[] {
  const n = Math.max(1, Math.min(4, typeof el.params.poles === "number" ? el.params.poles : 1));
  return Array.from({ length: n }, (_, i) => String(el.params[`pole${i + 1}`] ?? ((i + 1) % 2 ? "no" : "nc")) === "nc");
}

/** Push-button head on the left at x = hx. */
function pushHead(hx: number): Prim[] {
  return [line([hx - 0.4, -0.8], [hx, -0.8], [hx, 0.8], [hx - 0.4, 0.8])];
}
/** Turn (selector) head. */
function turnHead(hx: number): Prim[] {
  return [line([hx - 0.45, -0.8], [hx, -0.8], [hx, 0.8], [hx + 0.45, 0.8])];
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

/** Indicator colours: IEC 60757 two-letter codes, first letter capital. */
export const LAMP_COLOURS = [
  { code: "Rd", name: "red" },
  { code: "Ye", name: "yellow" },
  { code: "Gn", name: "green" },
  { code: "Bu", name: "blue" },
  { code: "Wh", name: "white" },
];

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
      },
      instantParam,
    ],
    // Unlinked, a contact is K; linked, it takes its coil's tag (A36).
    kind: () => "relay",
    draw(el, t) {
      switch (contactKind(el)) {
        case "nc": {
          const timed = t?.timed;
          const c = contactTerms(timed ? ["15", "16"] : ["21", "22"], el, ["21", "22"]);
          return {
            prims: [...ncContact(0, opOf(el)), ...(timed ? timingMark(NC_MID, -2.1, timed) : []), ...c.prims, ...tagAndLabel(timed ? (timed === "on-off" ? -4.1 : -3.2) : -0.8, el)],
            terminals: c.terminals,
            body: { x: timed ? (timed === "on-off" ? -3.6 : -2.7) : -0.1, y: -1.9, w: timed ? (timed === "on-off" ? 5.0 : 4.1) : 1.5, h: 3.4 },
          };
        }
        case "co": {
          const timed = t?.timed;
          // Printed marks: 11 common, 12 NC, 14 NO; a timed changeover 15, 16, 18.
          const [m12, m14, m11] = timed ? ["16", "18", "15"] : ["12", "14", "11"];
          return {
            prims: [
              line([0, -3], [0, -1.5]),
              line([-2, -3], [-2, -1.5], [-0.9, -1.5]),
              line([0, 1.5], [0, 3]),
              opOf(el) ? line([0, 1.5], [-0.25, -1.5]) : line([0, 1.5], [-1.1, -1.7]),
              // The timing mark goes out past the NC fixed contact.
              ...(timed ? timingMark([-0.55, 0], -3.2, timed) : []),
              term(0.45, -2.2, poleMarks(el, [m14, m11])[0]),
              term(-2.45, -2.2, poleMarks(el, [m12, m11])[0], "end"),
              term(0.45, 2.9, poleMarks(el, [m14, m11])[1]),
              ...tagAndLabel(timed ? -4.2 : -2.6, el).map((p) => (p.t === "text" ? { ...p, at: [p.at[0], p.at[1] + 1.2] as Vec } : p)),
            ],
            terminals: [
              { name: "12", at: [-2, -3], dir: "up" },
              { name: "14", at: [0, -3], dir: "up" },
              { name: "11", at: [0, 3], dir: "down" },
            ],
            body: { x: timed ? -3.8 : -2, y: -1.8, w: timed ? 3.9 : 2.1, h: 3.3 },
          };
        }
        default: {
          const timed = t?.timed;
          const c = contactTerms(timed ? ["17", "18"] : ["13", "14"], el, ["13", "14"]);
          return {
            // On- and off-delay draws two arcs, reaching 0.9 further out: the tag stands clear of it.
            prims: [...noContact(0, opOf(el)), ...(timed ? timingMark(NO_MID, -2.1, timed) : []), ...c.prims, ...tagAndLabel(timed ? (timed === "on-off" ? -4.1 : -3.2) : -1.9, el)],
            terminals: c.terminals,
            body: { x: timed ? (timed === "on-off" ? -3.6 : -2.7) : -1.3, y: -1.7, w: timed ? (timed === "on-off" ? 3.7 : 2.8) : 1.4, h: 3.2 },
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
          prims.push(...ncContact(x, op), term(x + 0.45, -2.2, `${k}1`), term(x + 0.45, 2.9, `${k}2`));
          terminals.push({ name: `${k}1`, at: [x, -3], dir: "up" }, { name: `${k}2`, at: [x, 3], dir: "down" });
          lastMid = [x + NC_MID[0], 0];
        } else {
          prims.push(...noContact(x, op), term(x + 0.45, -2.2, `${k}3`), term(x + 0.45, 2.9, `${k}4`));
          terminals.push({ name: `${k}3`, at: [x, -3], dir: "up" }, { name: `${k}4`, at: [x, 3], dir: "down" });
          lastMid = [x + NO_MID[0], 0];
        }
      });
      prims.push(dashed([-2.4, 0], lastMid), ...pushHead(-2.4), ...tagAndLabel(-3.2, el));
      return { prims, terminals, body: { x: -2.8, y: -1.9, w: (poles.length - 1) * 3 + 4.2, h: 3.4 } };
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
      // Every pole a changeover, numbered as makers do (A43): a setting of the whole switch.
      { key: "changeover", label: "Changeover", type: "bool", default: false, when: (el) => selectorPositions(el) !== "4", fixed: "Not on a 4 position selector" },
      {
        key: "pole1",
        label: "Pole 1",
        type: "select",
        default: "I",
        options: SELECTOR_POLE_OPTIONS,
        optionsFor: (el) => POLE_CHOICES[selectorPositions(el)],
        when: (el) => num(el, "poles", 1, 1, 4) >= 1 && !selectorChangeover(el),
        hideOff: true,
      },
      {
        key: "pole2",
        label: "Pole 2",
        type: "select",
        default: "II",
        options: SELECTOR_POLE_OPTIONS,
        optionsFor: (el) => POLE_CHOICES[selectorPositions(el)],
        when: (el) => num(el, "poles", 1, 1, 4) >= 2 && !selectorChangeover(el),
        hideOff: true,
      },
      {
        key: "pole3",
        label: "Pole 3",
        type: "select",
        default: "I",
        options: SELECTOR_POLE_OPTIONS,
        optionsFor: (el) => POLE_CHOICES[selectorPositions(el)],
        when: (el) => num(el, "poles", 1, 1, 4) >= 3 && !selectorChangeover(el),
        hideOff: true,
      },
      {
        key: "pole4",
        label: "Pole 4",
        type: "select",
        default: "I",
        options: SELECTOR_POLE_OPTIONS,
        optionsFor: (el) => POLE_CHOICES[selectorPositions(el)],
        when: (el) => num(el, "poles", 1, 1, 4) >= 4 && !selectorChangeover(el),
        hideOff: true,
      },
      { key: "key", label: "Key operated", type: "bool", default: false },
      // What each position is called, drawn as the legend under the head (v0.2.1 note 23).
      { key: "pos1", label: "Position 1 (I)", type: "text", default: "", placeholder: "e.g. SUPPLY 1" },
      { key: "pos0", label: "Off / mid position (0)", type: "text", default: "", placeholder: "e.g. OFF", when: (el) => selectorPositions(el) !== "4", hideOff: true },
      { key: "pos2", label: "Position 2 (II)", type: "text", default: "", placeholder: "e.g. SUPPLY 2", when: (el) => selectorPositions(el) !== "2", hideOff: true },
      { key: "pos3", label: "Position 3", type: "text", default: "", when: (el) => selectorPositions(el) === "4", hideOff: true },
      { key: "pos4", label: "Position 4", type: "text", default: "", when: (el) => selectorPositions(el) === "4", hideOff: true },
    ],
    kind: () => "selector",
    draw(el) {
      const key = bool(el, "key", false);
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
          const blade = at === 1 ? [x - 1.85, -1.55] : at === 2 ? [x - 0.15, -1.55] : [x - 1, -1.2];
          prims.push(
            line([x - 2, -3], [x - 2, -1.5], [x - 1.55, -1.5]),
            line([x, -3], [x, -1.5], [x - 0.45, -1.5]),
            line([x - 1, 3], [x - 1, 1.5]),
            line([x - 1, 1.5], blade as Vec),
            term(x - 2.45, -2.2, t.first, "end"),
            term(x + 0.45, -2.2, t.second),
            term(x - 0.55, 2.9, t.com),
          );
          terminals.push(
            { name: t.first, at: [x - 2, -3], dir: "up" },
            { name: t.second, at: [x, -3], dir: "up" },
            { name: t.com, at: [x - 1, 3], dir: "down" },
          );
          lastMid = [x - 1, 0];
        } else if (p.kind === "co") {
          prims.push(
            line([x, -3], [x, -1.5]),
            line([x - 2, -3], [x - 2, -1.5], [x - 0.9, -1.5]),
            line([x, 1.5], [x, 3]),
            closedNow(p) ? line([x, 1.5], [x - 0.25, -1.5]) : line([x, 1.5], [x - 1.1, -1.7]),
            term(x + 0.45, -2.2, `${k}4`),
            term(x - 2.45, -2.2, `${k}2`, "end"),
            term(x + 0.45, 2.9, `${k}1`),
          );
          terminals.push(
            { name: `${k}2`, at: [x - 2, -3], dir: "up" },
            { name: `${k}4`, at: [x, -3], dir: "up" },
            { name: `${k}1`, at: [x, 3], dir: "down" },
          );
          lastMid = [x - 0.55, -0.1];
        } else if (p.kind === "nc") {
          // Drawn closed at rest; open in the positions that open it.
          prims.push(...ncContact(x, at !== null && !closedNow(p)), term(x + 0.45, -2.2, `${k}1`), term(x + 0.45, 2.9, `${k}2`));
          terminals.push({ name: `${k}1`, at: [x, -3], dir: "up" }, { name: `${k}2`, at: [x, 3], dir: "down" });
          lastMid = [x + NC_MID[0], 0];
        } else {
          prims.push(...noContact(x, closedNow(p)), term(x + 0.45, -2.2, `${k}3`), term(x + 0.45, 2.9, `${k}4`));
          terminals.push({ name: `${k}3`, at: [x, -3], dir: "up" }, { name: `${k}4`, at: [x, 3], dir: "down" });
          lastMid = [x + NO_MID[0], 0];
        }
      });
      // The head on the left, clear of a first changeover's NC side; the legend under it,
      // away from the terminal numbers.
      const hx = poles[0]?.kind === "co" ? -4.4 : -2.4;
      prims.push(dashed([hx, 0], lastMid), ...(key ? keyHead(hx) : turnHead(hx)));
      // The legend: the position names in order, POS1 – MID – POS2, the one it's in boxed in Simulate.
      const names = selectorNames(el);
      const dash = " – ";
      const widths = names.map((n) => textWidth(n.name, DETAIL));
      const total = widths.reduce((a, b) => a + b, 0) + textWidth(dash, DETAIL) * (names.length - 1);
      // Ends just right of the head and runs left, under the tag and label, clear of the poles and their numbers.
      const ly = 3.1;
      let lx = hx + 0.3 - total;
      names.forEach((n, i) => {
        if (i) {
          const gap = textWidth(dash, DETAIL);
          prims.push({ ...text(lx + gap / 2, ly, "–", DETAIL, "middle", "note"), stay: true } as Prim);
          lx += gap;
        }
        const tp: Prim = { ...text(lx, ly, n.name, DETAIL, "start", "note"), stay: true, ...(at === n.pos ? { bold: true } : {}) } as Prim;
        prims.push(tp);
        if (at === n.pos) prims.push({ ...rect(lx - 0.25, ly - DETAIL * CAP_HEIGHT - 0.3, widths[i]! + 0.5, DETAIL * CAP_HEIGHT + 0.6), stay: true } as Prim);
        lx += widths[i]!;
      });
      prims.push(...tagAndLabel(hx - 1.6, el));
      return { prims, terminals, body: { x: hx - 0.5, y: -1.9, w: x - hx + 1.9, h: 3.4 } };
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
          { value: "contactor", label: "Contactor main contacts (Q), coil operated" },
          { value: "breaker", label: "Circuit breaker / MCB (F)" },
          { value: "rcd", label: "RCD / RCBO (F): a breaker with the residual current mark" },
        ],
      },
      { key: "poles", label: "Main poles", type: "number", min: 1, max: 4, default: 3 },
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
      return f === "contactor" ? "contactor" : f === "breaker" || f === "rcd" ? "breaker" : "isolator";
    },
    draw(el) {
      const fn = str(el, "function", "isolator");
      const poles = num(el, "poles", 3, 1, 4);
      const gap = 3;
      const prims: Prim[] = [];
      const terminals: TerminalDef[] = [];
      for (let i = 0; i < poles; i++) {
        const x = i * gap;
        const a = `${2 * i + 1}`;
        const b = `${2 * i + 2}`;
        prims.push(...noContact(x, opOf(el)));
        if (fn === "isolator") prims.push(line([x - 0.5, -1.5], [x + 0.5, -1.5]));
        // IEC contactor function: a small arc at the fixed contact.
        if (fn === "contactor") prims.push({ t: "arc", from: [x, -1.5], to: [x, -0.5], r: 0.5, sweep: 1 });
        // Circuit breaker function: a cross at the fixed contact.
        if (fn === "breaker" || fn === "rcd") prims.push(line([x - 0.4, -1.9], [x + 0.4, -1.1]), line([x - 0.4, -1.1], [x + 0.4, -1.9]));
        prims.push(term(x + 0.45, -2.2, a), term(x + 0.45, 2.9, b));
        terminals.push({ name: a, at: [x, -3], dir: "up" }, { name: b, at: [x, 3], dir: "down" });
      }
      let lastX = (poles - 1) * gap;
      let lastMid = lastX + NO_MID[0];
      for (const [i, p] of isolatorAux(el).entries()) {
        const x = (poles + i) * gap + 1;
        prims.push(...(p.nc ? ncContact(x, opOf(el)) : noContact(x, opOf(el))), term(x + 0.45, -2.2, p.a), term(x + 0.45, 2.9, p.b));
        terminals.push({ name: p.a, at: [x, -3], dir: "up" }, { name: p.b, at: [x, 3], dir: "down" });
        lastX = x;
        lastMid = x + (p.nc ? NC_MID[0] : NO_MID[0]);
      }
      // An RCD (v0.4.x M1): the residual current mark, a core round every pole's lead below the contacts.
      if (fn === "rcd") prims.push({ t: "ellipse", c: [((poles - 1) * gap) / 2, 1.85], rx: ((poles - 1) * gap) / 2 + 0.8, ry: 0.32 }, dashed([(poles - 1) * gap + 0.8, 1.85], [lastMid + 0.6, 1.85], [lastMid + 0.6, 0]));
      // Only a switch-disconnector has a handle of its own; a contactor is worked by its coil.
      // Every isolator has a handle (A47): an operator that isn't one of the three is drawn as rotary.
      const set = str(el, "operator", "turn");
      const op = fn === "isolator" ? (set === "door" || set === "key" ? set : "turn") : "none";
      const hx = -2.4;
      prims.push(dashed([op === "none" ? NO_MID[0] : hx, 0], [lastMid, 0]));
      if (op === "turn" || op === "door") prims.push(...turnHead(hx));
      // A door handle: the rotary head coupled through the door (a short bar across the shaft).
      if (op === "door") prims.push(line([hx + 0.6, -0.7], [hx + 0.6, 0.7]));
      if (op === "key") prims.push(...keyHead(hx));
      prims.push(...tagAndLabel(op === "none" ? -1.6 : -3.2, el));
      return { prims, terminals, body: { x: op === "none" ? -1.3 : -2.9, y: -1.9, w: lastX + (op === "none" ? 2.7 : 4.3), h: 3.4 } };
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
      { key: "rating", label: "Rating", type: "text", default: "", placeholder: "e.g. 2A" },
    ],
    kind: () => "fuse",
    draw(el) {
      const rating = str(el, "rating", "");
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
            ? [line([x, -3], [x, -0.7]), line([x, 0.7], [x, 3]), line([x - 0.6, -1.6], [x + 0.6, 1.6]), line([x + 0.6, -1.6], [x - 0.6, 1.6])]
            : [line([x, -3], [x, 3])]),
          rect(x - 0.6, -1.6, 1.2, 3.2),
          term(x + 0.45, -2.2, a),
          term(x + 0.45, 2.9, b),
        );
        terminals.push({ name: a, at: [x, -3], dir: "up" }, { name: b, at: [x, 3], dir: "down" });
      }
      if (poles > 1) prims.push(dashed([0.6, 0], [(poles - 1) * 3 - 0.6, 0]));
      if (rating) prims.push({ ...text((poles - 1) * 3 + 1, 0.45, rating, DETAIL, "start", "note"), block: true } as Prim);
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
          { value: "relay", label: "Relay (K)" },
          { value: "contactor", label: "Contactor (Q)" },
          { value: "timer", label: "Timer (K)" },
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
          // Function mark in a box on the left of the coil (IEC 60617 for the two delays).
          const bx = -2.8;
          const mark: Prim[] = [rect(bx, -1.1, 1.2, 2.2, mode.value === "off")];
          if (mode.value === "on") mark.push(line([bx, -1.1], [bx + 1.2, 1.1]), line([bx, 1.1], [bx + 1.2, -1.1]));
          if (mode.value === "on-off") mark.push(line([bx, -1.1], [bx + 1.2, 1.1]), { t: "poly", pts: [[bx, 1.1], [bx + 1.2, 1.1], [bx + 1.2, -1.1]], fill: true });
          if (mode.wave) mark.push(line(...mode.wave.map(([x, y]) => [bx + 0.15 + x * 0.9, y * 0.7] as Vec)));
          // What it does, under the tag: the function (with the maker's code) and the time.
          const fn = [mode.short, time, code ? `(${code})` : ""].filter(Boolean).join(" ");
          const tx = -3.3;
          const prims: Prim[] = [
            line([0, -3], [0, -1.1]),
            line([0, 1.1], [0, 3]),
            rect(-1.6, -1.1, 3.2, 2.2),
            ...mark,
            term(0.45, -1.6, "A1"),
            term(0.45, 2.9, "A2"),
            text(tx, 0.5, "{tag}", TAG, "end", "tag"),
            // Part of the label block, so dragging the label takes it along.
            { ...(text(tx, 1.75, fn, DETAIL, "end", "note") as Extract<Prim, { t: "text" }>), block: true },
          ];
          if (el.label) prims.push(text(tx, 3.0, "{label}", TAG, "end", "label"));
          return { prims, terminals: vterms("A1", "A2"), body: { x: -2.8, y: -1.1, w: 4.4, h: 2.2 } };
      }
      return {
        prims: [
          line([0, -3], [0, -1.1]),
          line([0, 1.1], [0, 3]),
          rect(-1.6, -1.1, 3.2, 2.2),
          term(0.45, -1.6, "A1"),
          term(0.45, 2.9, "A2"),
          ...tagAndLabel(-2.1, el),
        ],
        terminals: vterms("A1", "A2"),
        body: { x: -1.6, y: -1.1, w: 3.2, h: 2.2 },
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
        // Every lamp has a colour; white covers a clear lens (4).
        options: LAMP_COLOURS.map((c) => ({ value: c.code, label: `${c.code} ${c.name}` })),
        default: "Wh",
      },
      { key: "testPin", label: "Lamp test terminal (LT)", type: "bool", default: false },
    ],
    kind: () => "lamp",
    draw(el) {
      const r = 1.3;
      const d = r * Math.SQRT1_2;
      const colour = str(el, "colour", "Wh");
      const test = bool(el, "testPin", false);
      const prims: Prim[] = [
        line([0, -3], [0, -r]),
        line([0, r], [0, 3]),
        circle(0, 0, r),
        line([-d, -d], [d, d]),
        line([-d, d], [d, -d]),
        term(0.45, -2.2, "+V"),
        term(0.45, 2.9, "-V"),
        ...(colour ? [text(1.8, 0.45, colour, DETAIL, "start", "note")] : []),
      ];
      const terminals = vterms("+V", "-V");
      if (test) {
        // Test terminal beside the supply, on the same side, so both wire from above.
        // Enters the bulb from the side, clear of the cross.
        prims.push(line([-2, -3], [-2, -1.4], [-r * 0.87, -r * 0.5]), term(-2.45, -2.2, "LT", "end"));
        terminals.unshift({ name: "LT", at: [-2, -3], dir: "up" });
      }
      prims.push(...tagAndLabel(test ? -2.4 : -1.8, el));
      return { prims, terminals, body: { x: test ? -2 : -r, y: -r, w: test ? 2 + r : 2 * r, h: 2 * r } };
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
      {
        key: "function",
        label: "Type",
        type: "select",
        default: "plain",
        options: [
          { value: "plain", label: "Terminal" },
          { value: "fuse", label: "Fused terminal" },
          { value: "disconnect", label: "Disconnect (knife) terminal" },
          { value: "fuse-disconnect", label: "Switched fuse terminal (fuse disconnect)" },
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
      if (fn === "fuse") {
        // IEC fuse: a rectangle with the conductor through it, 1 wide and 2.3 tall.
        prims.push(line([0, top], [0, y0]), line([-0.5, y0 - 2.6], [0.5, y0 - 2.6], [0.5, y0 - 0.3], [-0.5, y0 - 0.3], [-0.5, y0 - 2.6]));
      } else if (fn === "disconnect" || fn === "fuse-disconnect") {
        // Knife link drawn open, hinged at the bottom; a switched fuse carries the fuse on the blade.
        const pivot: Vec = [0, y0 - 0.375];
        const tip: Vec = [-0.75, y0 - 2.4];
        prims.push(line([0, top], [0, y0 - 2.4]), line([-0.45, y0 - 2.4], [0.45, y0 - 2.4]), line(pivot, [0, y0]), line(pivot, tip), { t: "circle", c: pivot, r: 0.18, fill: true });
        if (fn === "fuse-disconnect") {
          const dx = tip[0] - pivot[0];
          const dy = tip[1] - pivot[1];
          const len = Math.hypot(dx, dy);
          const u: Vec = [dx / len, dy / len];
          const n: Vec = [-u[1] * 0.33, u[0] * 0.33];
          const a: Vec = [pivot[0] + u[0] * 0.45, pivot[1] + u[1] * 0.45];
          const b: Vec = [pivot[0] + u[0] * (len - 0.22), pivot[1] + u[1] * (len - 0.22)];
          prims.push(line([a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]], [a[0] + n[0], a[1] + n[1]]));
        }
      }
      const earth = fn === "earth";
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
        // The terminal's number sits beside it, across the wire, so it doesn't read as a wire number.
        text(0.6, 0.1, "{tag}", TAG, "start", "tag"),
        // Its strip on the other side, when asked for.
        ...(strip ? [text(-0.6, -0.15, strip, DETAIL, "end", "note")] : []),
        ...(el.label ? [text(0.65, 1.0, "{label}", DETAIL, "start", "label")] : []),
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
    // etop: drawn with its earth entering from the top (v0.4.x T17); a socket from an older file gets it when opened.
    params: [{ key: "etop", label: "Earth from the top", type: "bool", default: true, hidden: true }],
    kind: () => "socket",
    draw(el) {
      // A solid box with three socket contacts side by side (v0.4.x T17), each
      // a cup open downwards; L, N and E all enter from the top, a column apart,
      // so the earth runs down beside L and N. The label is under the box.
      const cup = (x: number): Prim[] => [line([x, -4], [x, -0.6]), { t: "arc", from: [x - 0.8, 0.2], to: [x + 0.8, 0.2], r: 0.8, sweep: 1 }];
      return {
        prims: [
          rect(-1.5, -1.5, 9, 3),
          ...cup(0),
          ...cup(3),
          ...cup(6),
          term(-0.45, -2.6, "L", "end"),
          term(3.45, -2.6, "N"),
          term(6.45, -2.6, "E"),
          text(-2, 0.5, "{tag}", TAG, "end", "tag"),
          { ...text(-2, 1.75, "{xref}", DETAIL, "end", "xref"), block: true } as Prim,
          ...(el.label ? [text(3, 4.4, "{label}", TAG, "middle", "label")] : []),
        ],
        terminals: [
          { name: "L", at: [0, -4], dir: "up" },
          { name: "N", at: [3, -4], dir: "up" },
          { name: "E", at: [6, -4], dir: "up" },
        ],
        body: { x: -1.5, y: -1.5, w: 9, h: 3 },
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
      { key: "terminals", label: "Terminals", type: "number", min: 2, max: 24, default: 2 },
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
    kind: () => "terminal",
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
      if (el.label) prims.push({ t: "text", at: [tx, ty], text: "{label}", size: TAG, anchor: "end", role: "label", placed: true });
      prims.push({ t: "text", at: [tx, el.label ? ty - TAG * 1.25 : ty], text: "{tag}", size: TAG, anchor: "end", role: "tag", placed: true });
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
      for (let i = 0; i < ways; i++) {
        const x = i * 3;
        prims.push(
          line([x, -3], [x, -1.3]),
          { t: "arc", from: [x - 0.7, -0.6], to: [x + 0.7, -0.6], r: 0.7, sweep: 1 },
          line([x, 3], [x, 0.2]),
          rect(x - 0.25, -0.4, 0.5, 0.6, true),
          term(x + 0.45, -2.2, String(i + 1)),
        );
        terminals.push({ name: `S${i + 1}`, at: [x, -3], dir: "up" }, { name: `P${i + 1}`, at: [x, 3], dir: "down" });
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
      { key: "rating", label: "Rating", type: "text", default: "", placeholder: "e.g. 230/24V 100VA" },
    ],
    kind: () => "transformer",
    draw(el) {
      // IEC 60617 form 2 (v0.6 E7): two windings of three half-circles, bulging towards the
      // core's two lines between them. 8 units tall; P1 and P2 4 above the centre, S1 and S2 4
      // below, each pair 3 apart as switch poles are, so it wires straight from an isolator or MCB.
      // Its body is metal and always earthed: an earth terminal on a line off the core's right,
      // 5 units right of P1, unnamed. An earth symbol of whichever type is drawn off it.
      const rating = str(el, "rating", "");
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
        term(-0.45, -3.2, "P1", "end"),
        term(3.45, -3.2, "P2"),
        term(-0.45, 3.9, "S1", "end"),
        term(3.45, 3.9, "S2"),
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
      if (rating) prims.push({ ...text(5.6, -1.2, rating, DETAIL, "start", "note"), block: true } as Prim);
      return {
        prims,
        terminals: [
          { name: "P1", at: [0, -4], dir: "up" },
          { name: "P2", at: [3, -4], dir: "up" },
          { name: "S1", at: [0, 4], dir: "down" },
          { name: "S2", at: [3, 4], dir: "down" },
          { name: "E", at: [5, 0], dir: "right" },
        ],
        body: { x: -0.3, y: -1.5, w: 3.6, h: 3 },
      };
    },
  },
  {
    id: "motor",
    name: "Motor",
    group: "Loads",
    palette: true,
    noRotate: true,
    params: [
      { key: "rating", label: "Rating", type: "text", default: "", placeholder: "e.g. 1.5kW 3.4A FLC" },
      // v0.4.x M8: single phase (L N) as well as three (U V W); the type only changes the drawing and the name.
      {
        key: "phases",
        label: "Phases",
        type: "select",
        default: "3",
        options: [
          { value: "3", label: "Three (U V W)" },
          { value: "1", label: "Single (L N)" },
        ],
      },
      {
        key: "type",
        label: "Type",
        type: "select",
        default: "motor",
        options: [
          { value: "motor", label: "Motor" },
          { value: "fan", label: "Fan" },
          { value: "pump", label: "Pump" },
        ],
      },
    ],
    nameFor: (el) => ({ fan: "Fan", pump: "Pump" })[str(el, "type", "motor")] ?? "Motor",
    kind: () => "motor",
    draw(el) {
      // U V W 3 units apart, in line with the poles of the contactor above; single phase L N 3 apart.
      const r = 3.6;
      const e = Math.sqrt(r * r - 9);
      const rating = str(el, "rating", "");
      const one = str(el, "phases", "3") === "1";
      const pic = str(el, "type", "motor");
      const prims: Prim[] = [circle(0, 0, r)];
      const names = one ? ["L", "N"] : ["U", "V", "W"];
      const xs = one ? [-1.5, 1.5] : [-3, 0, 3];
      xs.forEach((x, i) => {
        const edge = Math.abs(x) >= 3 ? e : Math.sqrt(r * r - x * x);
        prims.push(line([x, -6], [x, -edge]), term(x + (i === 0 ? -0.45 : 0.45), -4.4, names[i]!, i === 0 ? "end" : "start"));
      });
      if (pic === "fan") {
        // Two blades across the circle, and the motor's M small at the hub.
        prims.push({ t: "ellipse", c: [-1.4, 0], rx: 1.3, ry: 0.55 }, { t: "ellipse", c: [1.4, 0], rx: 1.3, ry: 0.55 }, circle(0, 0, 0.3, true));
      } else if (pic === "pump") {
        // The pump's triangle, pointing the way it pumps.
        prims.push(line([-1.6, -2.4], [3.2, 0], [-1.6, 2.4], [-1.6, -2.4]));
      } else {
        prims.push(text(0, 0.3, "M", 2.2, "middle", "note"), text(0, 2, one ? "1~" : "3~", 1.3, "middle", "note"));
      }
      if (rating) prims.push({ ...text(4.1, 2.5, rating, DETAIL, "start", "note"), block: true } as Prim);
      prims.push(...tagAndLabel(-4.2, el));
      return {
        prims,
        terminals: names.map((n, i) => ({ name: n, at: [xs[i]!, -6] as Vec, dir: "up" as Dir })),
        body: { x: -r, y: -r, w: 2 * r, h: 2 * r },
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
      // The three bars of the general earth, under a stem from the terminal.
      const bars: Prim[] = [line([-1.2, 0], [1.2, 0]), line([-0.8, 0.5], [0.8, 0.5]), line([-0.4, 1], [0.4, 1])];
      let prims: Prim[] = [line([0, -2], [0, 0]), ...bars];
      let body: Rect = { x: -1.2, y: 0, w: 2.4, h: 1 };
      if (type === "protective") {
        // In a circle.
        // The earth sign centred in its circle: the stem runs in from the top, the bars sit just below the middle (26).
        const pe: Prim[] = [line([-1, -0.25], [1, -0.25]), line([-0.65, 0.3], [0.65, 0.3]), line([-0.3, 0.85], [0.3, 0.85])];
        prims = [line([0, -2], [0, -0.25]), ...pe, circle(0, 0, 1.5)];
        body = { x: -1.5, y: -1.5, w: 3, h: 3 };
      } else if (type === "functional") {
        // In a cup: an arc under the bars.
        prims = [line([0, -2], [0, -0.3]), ...bars.map((b) => shift(b, 0, -0.3)), { t: "arc", from: [-1.5, -0.3], to: [1.5, -0.3], r: 1.5, sweep: 0 }];
        body = { x: -1.5, y: -0.3, w: 3, h: 1.5 };
      } else if (type === "chassis") {
        // A bar with hatching under it.
        prims = [line([0, -2], [0, 0]), line([-1.2, 0], [1.2, 0])];
        for (const x of [-1.2, -0.2, 0.8]) prims.push(line([x + 0.4, 0], [x - 0.2, 0.9]));
        body = { x: -1.4, y: 0, w: 2.6, h: 0.9 };
      } else if (type === "equipotential") {
        // A triangle pointing down.
        prims = [line([0, -2], [0, 0]), { t: "poly", pts: [[-1.2, 0], [1.2, 0], [0, 1.5]], fill: false }];
        body = { x: -1.2, y: 0, w: 2.4, h: 1.5 };
      }
      return { prims, terminals: [{ name: "E", at: [0, -2], dir: "up" }], body };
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
      // Drawn along +y, away from its wire, in the footprint of the old arrow. A source is the
      // outline of an arrowhead pointing away; a destination the outline of an arrow's tail,
      // notched at the back, pointing into its wire: together one arrow cut in two.
      const w = 0.6;
      const h = 1.8;
      const k = 0.7;
      const shape: Prim = source
        ? { t: "poly", pts: [[-w, 0], [w, 0], [0, h]], fill: false }
        : { t: "poly", pts: [[0, 0], [w, k], [w, h], [0, h - k], [-w, h], [-w, k]], fill: false };
      const linked = el.links.length > 0;
      // Not linked yet: struck through, on paper as on screen.
      const strike: Prim[] = linked ? [] : [line([-1.1, h + 0.4], [1.1, -0.4])];
      // Its partner's place in brackets above its label, one block dragged together as a lamp's
      // tag and label are (v0.6 E13); unlinked, it has none: past the end of it on a horizontal end, the wire's line
      // between the two; to the right of its far end on a vertical one. Text stays upright.
      const xref = t?.xref ?? "";
      const cap = TAG * CAP_HEIGHT;
      const xcap = DETAIL * CAP_HEIGHT;
      const lh = TAG * 1.25;
      const placed = (at: Vec, s: string, size: number, anchor: Anchor, role: TextRole): Prim => ({ t: "text", at, text: s, size, anchor, role, placed: true });
      const place = (at: Vec, anchor: Anchor): Prim => ({ t: "text", at, text: "{xref}", size: DETAIL, anchor, role: "xref", placed: true, block: true });
      const texts: Prim[] = [];
      const rot = el.rot;
      const both = !!label && !!xref;
      if (rot === 0 || rot === 180) {
        // The block's foot at the far end of a downward end, its head at the far end of an upward one.
        const labelY = rot === 0 ? h - 0.2 : -h + 0.2 + (both ? xcap + lh : cap);
        const placeY = both ? labelY - lh : rot === 0 ? h - 0.2 : -h + 0.2 + xcap;
        if (label) texts.push(placed([1, labelY], "{label}", TAG, "start", "label"));
        if (xref) texts.push(place([1, placeY], "start"));
      } else {
        // Pointing right: on past its tip; pointing left: before it.
        const x = rot === 270 ? h + 0.8 : -h - 0.8;
        const anchor: Anchor = rot === 270 ? "start" : "end";
        if (label) texts.push(placed([x, both ? 0.3 + cap : cap / 2], "{label}", TAG, anchor, "label"));
        if (xref) texts.push(place([x, both ? -0.3 : xcap / 2], anchor));
      }
      // Its wire's label, number then colour, when the wire is too short to carry it (§6, 3):
      // above a horizontal end, left of a vertical one, reading left to right.
      const wl = t?.wireLabel;
      if (wl && (wl.number || wl.colour || wl.cable)) {
        const nw = wl.number ? textWidth(wl.number, TAG) : 0;
        const cw = wl.colour ? textWidth(wl.colour, DETAIL) : 0;
        // The cable it's in (v0.6 E48), after the colour.
        const kw = wl.cable ? textWidth(wl.cable, DETAIL) : 0;
        const both = nw && cw ? 0.8 : 0;
        const third = (nw || cw) && kw ? 0.8 : 0;
        const total = nw + both + cw + third + kw;
        const across = rot === 90 || rot === 270;
        const y = across ? -w - 0.5 : rot === 0 ? h - 0.2 : -h + 0.2 + cap;
        const x0 = across ? (rot === 270 ? h / 2 : -h / 2) - total / 2 : -w - 0.5 - total;
        if (wl.number) texts.push(placed([x0, y], wl.number, TAG, "start", "note"));
        if (wl.colour) texts.push(placed([x0 + nw + both, y], wl.colour, DETAIL, "start", "note"));
        if (wl.cable) texts.push(placed([x0 + nw + both + cw + third, y], wl.cable, DETAIL, "start", "note"));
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
    name: "Cable screen",
    group: "Connection",
    palette: true,
    params: [
      { key: "span", label: "Width across the cores (units)", type: "number", min: 1, max: 60, default: 3 },
      { key: "dashed", label: "Dashed", type: "bool", default: false },
      // The cable its cores are in (v0.6 E48): printed beside it, and Schedules lists it with them.
      { key: "cable", label: "Cable", type: "text", default: "", placeholder: "e.g. 2-pair screened" },
    ],
    // Not a part of its own: no tag (v0.2.1 note 25).
    kind: () => null,
    // Its two points are the one screen.
    bridged: () => [["E", "E2"]],
    draw(el) {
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
      const prims: Prim[] = [{ t: "line", pts: outline, ...(bool(el, "dashed", false) ? { dash: true } : {}) }];
      const terminals: TerminalDef[] = [
        { name: "E", at: [x1, 0], dir: "right" },
        { name: "E2", at: [x0, 0], dir: "left" },
      ];
      if (el.label) prims.push(text(x0 - 0.5, 0.45, "{label}", TAG, "end", "label"));
      const cable = str(el, "cable", "");
      if (cable) prims.push(text(x0 - 0.5, el.label ? 0.45 + TAG * LINE : 0.45, cable, DETAIL, "end", "note"));
      // No body: the wires pass through the screen.
      return { prims, terminals, body: { x: cx, y: 0, w: 0, h: 0 } };
    },
  },
  {
    id: "plant-view",
    flips: (el) => !str(el, "pmod", ""),
    noRotate: true,
    name: "Plant view",
    group: "Drawing",
    // Placed from the Plant list, which says which plant item it shows.
    palette: false,
    params: [],
    kind: () => null,
    draw(el, t) {
      // Groups of terminals on chosen sides (v0.4.x T15).
      if (usesSides(el)) return drawSideView(el, t);
      // A controller's module: at the top of the sheet, terminals along the bottom (controller.md §5).
      if (str(el, "pmod", "")) return drawModuleView(el, t);
      const lay = plantViewLayout(el);
      const { left, right, h } = lay;
      const pbo = bool(el, "pbo", false);
      const zig = (x: number): Vec[] => {
        const pts: Vec[] = [[x, 0]];
        for (let i = 0, y = 0.4; y < h; i++, y += 0.8) pts.push([x + (i % 2 ? 0.4 : -0.4), y]);
        pts.push([x, h]);
        return pts;
      };
      const prims: Prim[] = [line([left, 0], [right, 0]), line([left, h], [right, h])];
      // A break on a side means "more of this plant isn't shown here": on the
      // right, other terminals on another sheet; on the left, its power, by others.
      prims.push(pbo ? line(...zig(left)) : line([left, 0], [left, h]));
      prims.push(lay.partial ? line(...zig(right)) : line([right, 0], [right, h]));
      if (pbo) {
        prims.push(
          text(left - 0.9, h / 2 - 0.2, "POWER BY", DETAIL, "end", "note"),
          text(left - 0.9, h / 2 + 1.2, "OTHERS", DETAIL, "end", "note"),
        );
      }
      // Terminal boxes along the top inside edge, 3 apart with a unit between
      // them (v0.6 E1), each name written up its box like a terminal block cell.
      const half = PLANT.box / 2;
      for (const t of lay.terms) {
        // A port's symbol takes its box and number (v0.6 E48).
        if (t.port) prims.push(...portPrims(t.port, [t.x, 0], "up"));
        else
          prims.push(rect(t.x - half, 0, PLANT.box, lay.termH), {
            t: "text",
            at: [t.x + TAG * CAP_HEIGHT * 0.5, lay.termH / 2],
            text: t.name,
            size: TAG,
            anchor: "middle",
            role: "term",
            vertical: true,
          });
        // A pin's id (C, Y1, VO) in its own box under its number.
        if (lay.idH && t.pinId) {
          prims.push(rect(t.x - half, lay.termH, PLANT.box, lay.idH), {
            t: "text",
            at: [t.x + DETAIL * CAP_HEIGHT * 0.5, lay.termH + lay.idH / 2],
            text: t.pinId,
            size: DETAIL,
            anchor: "middle",
            role: "note",
            vertical: true,
          });
        }
      }
      // Each named group: its bracket under its boxes (under the ids where there are any), its name under that (v0.6 E1).
      for (const g of lay.groups) {
        prims.push(groupBracket(g.x0, g.x1, lay.termH + lay.idH, 1, true));
        g.lines.forEach((l, i) => prims.push(text((g.x0 + g.x1) / 2, lay.termH + lay.idH + lay.bracket + 1.9 + i * PLANT.group * LINE, l, PLANT.group, "middle", "note")));
      }
      // Its mark, small, inside the box at the end away from the terminals' names (v0.4.x M1).
      const mark = str(el, "pmark", "");
      const letters = str(el, "pmarkt", "");
      if (mark) prims.push(...markPrims(mark, right - 0.7 - markWidth(mark, letters) / 2, h / 2 + 0.3, letters));
      // Tag, description and information under the box, centred, wrapped to
      // the box plus 1.5 units each side and never narrower than 12 (v0.4.x F4):
      // words at spaces; a tag only at a hyphen, and only when it must.
      const wrapW = viewTextWidth(el, right - left);
      const mid = (left + right) / 2;
      // The places of its other views follow the tag (v0.6 E28).
      const lines = [...viewTagLines(t, wrapW)];
      for (const l of [str(el, "pdesc", ""), ...str(el, "pinfo", "").split("\n")].filter(Boolean)) for (const w of wrapText(l, DETAIL, wrapW)) lines.push([{ text: w, size: DETAIL, role: "note" }]);
      if (el.label) lines.push([{ text: "{label}", size: TAG, role: "label" }]);
      lineOffsets(lines).forEach((dy, i) => prims.push(...segPrims(lines[i]!, mid, h + 1.8 + dy, "middle")));
      const terminals: TerminalDef[] = lay.terms.map((t) => ({ name: t.id, at: [t.x, 0], dir: "up" as Dir }));
      return { prims, terminals, body: { x: left, y: 0, w: right - left, h } };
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
      { key: "width", label: "Wrap at (units; 0: don't wrap)", type: "number", min: 0, max: 150, default: 0 },
    ],
    kind: () => null,
    draw(el, t) {
      // Formatted text in Markdown, top left at the origin; centred or right-aligned
      // lines are placed about it. Body text is Note; headings set their own sizes (v0.2.1 note 8).
      const size = TEXT_SIZES.note!;
      const width = num(el, "width", 0, 0, 150);
      const n = notesLayout((t?.label ?? el.label) || "Text", size, width || 1000);
      const anchor = str(el, "align", "start");
      if (anchor === "start") return { prims: n.prims, terminals: [], body: { x: 0, y: 0, w: Math.max(1, wrappedWidth(n.prims)), h: n.h } };
      // Line by line: each line's text moves left by all (right) or half (centre) its width.
      const lines = new Map<number, { x0: number; x1: number }>();
      const key = (y: number) => Math.round(y * 100);
      for (const p of n.prims) {
        if (p.t !== "text") continue;
        const w = textWidth(p.text, p.size);
        const l = lines.get(key(p.at[1])) ?? { x0: Infinity, x1: -Infinity };
        l.x0 = Math.min(l.x0, p.at[0]);
        l.x1 = Math.max(l.x1, p.at[0] + w);
        lines.set(key(p.at[1]), l);
      }
      const k = anchor === "middle" ? 0.5 : 1;
      const prims = n.prims.map((p): Prim => {
        if (p.t !== "text") return p;
        const l = lines.get(key(p.at[1]))!;
        return { ...p, at: [p.at[0] - (l.x1 - l.x0) * k, p.at[1]] };
      });
      const w = Math.max(1, ...[...lines.values()].map((l) => l.x1 - l.x0));
      return { prims, terminals: [], body: { x: -w * k, y: 0, w, h: n.h } };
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
    params: [{ key: "width", label: "Width (units)", type: "number", min: 40, max: 150, default: 146 }],
    kind: () => null,
    draw(el, t) {
      // Redrawn from Design's networks every time (design-v0.4 §7), like the controller map.
      const r = networkDiagram(t?.network ?? { lans: [], buses: [], loose: [] }, num(el, "width", 146, 40, 150));
      return { prims: r.prims, terminals: [], body: { x: 0, y: 0, w: r.w, h: r.h } };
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

/** Distribution blocks and power rails: whole-unit taps, a name, a distribution. */
function barParams(): ParamDef[] {
  return [
    { key: "length", label: "Length (units)", type: "number", min: 2, max: 150, default: 20 },
    // Picked from the project's distribution list (Props); empty: Local, this bar alone.
    { key: "dist", label: "Supply", type: "text", default: "", hidden: true },
    // On a supply's conductor, its name and colour are the conductor's (v0.6 E29); a local one has its own.
    { key: "name", label: "Name", type: "text", default: "", when: (el) => !el.params.dist, hideOff: true, placeholder: "e.g. La" },
    { key: "bothEnds", label: "Name at both ends", type: "bool", default: false },
    // The same colours as a wire (T4); its wires with none take it (v0.6 E4).
    { key: "colour", label: "Core colour", type: "select", default: "", options: BUSBAR_COLOUR_OPTIONS, when: (el) => !el.params.dist, hideOff: true },
  ];
}

function drawBar(el: Element, t: GeometryText | undefined, weight: number, tagged: boolean): Omit<Geometry, "bbox"> {
  const len = num(el, "length", 20, 2, 150);
  const name = t?.name ?? str(el, "name", "");
  const label = t?.label ?? el.label;
  // Each end's name can be dragged to its own place (v0.7 E13); the tag stays where it was.
  const [lx, ly] = el.namesAt?.left ?? [0, 0];
  const [rx, ry] = el.namesAt?.right ?? [0, 0];
  return {
    prims: [
      heavy(weight, [0, 0], [len, 0]),
      // The name at the left end and the tag just before it, on the bar's line, clear
      // of the wires tapping it and of bars stacked above and below.
      ...(name ? [{ ...text(-0.8 + lx, 0.45 + ly, name, TAG, "end", "note"), endName: "left" } as Prim] : []),
      ...(name && el.params.bothEnds === true ? [{ ...text(len + 0.8 + rx, 0.45 + ry, name, TAG, "start", "note"), endName: "right" } as Prim] : []),
      ...(tagged ? [text(name ? -1.6 - textWidth(name, TAG) : -0.8, 0.45, "{tag}", TAG, "end", "tag")] : []),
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
export function isolatorAux(el: Element): { a: string; b: string; nc: boolean }[] {
  const no = num(el, "aux", 0, 0, 3);
  const nc = num(el, "auxNc", 0, 0, 3);
  const out: { a: string; b: string; nc: boolean }[] = [];
  for (let i = 0; i < no + nc; i++) {
    const isNc = i >= no;
    out.push({ a: `${i + 1}${isNc ? 1 : 3}`, b: `${i + 1}${isNc ? 2 : 4}`, nc: isNc });
  }
  return out;
}

/**
 * A plant view's pins as its params carry them (ops.ts plantPinsParam):
 * number, as printed, id, label under its run; a module's also its point
 * and that point's job label.
 */
export function parsePlantPins(s: string): { pin: string; printed: string; id: string; label: string; point: string; job: string; shownAs: PortKind | "" }[] {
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
}

/**
 * A controller map (controller.md §5): one box per module in rail order,
 * each with its tag and bus address (in a circle), maker, model, type and
 * where it's drawn; spare slots dashed. Wraps onto more rows to fit.
 */
/** Where each box of a controller map is, from the map's origin: its middle (v0.4.x T9, module tags from the map). */
export function controllerMapSlots(entries: MapEntry[], width: number): Vec[] {
  const pad = 0.8;
  const r = 1.1;
  const lh = DETAIL * 1.45;
  const lines = (e: MapEntry) => (e.spare ? ["SPARE", "I/O"] : [e.maker.toUpperCase(), e.model.toUpperCase(), e.type, e.where]);
  const boxW = Math.ceil(Math.max(14, ...entries.map((e) => Math.max(textWidth(e.spare ? "" : e.tag, TAG) + 2 * r + 1.5, ...lines(e).map((l) => textWidth(l, DETAIL))))) + 2 * pad);
  const boxH = Math.ceil(pad * 2 + TAG * 1.4 + 4 * lh);
  const per = Math.max(1, Math.floor((width + 0.5) / boxW));
  return entries.map((_, i) => [(i % per) * boxW + boxW / 2, Math.floor(i / per) * (boxH + 1) + boxH / 2]);
}

export function controllerMap(entries: MapEntry[], width: number): { prims: Prim[]; w: number; h: number } {
  if (!entries.length) return { prims: [text(0, 2, "CONTROLLER MAP: no modules yet (Controllers…)", TAG, "start", "label")], w: 40, h: 3 };
  const lh = DETAIL * 1.45;
  const pad = 0.8;
  const r = 1.1;
  const lines = (e: MapEntry) => (e.spare ? ["SPARE", "I/O"] : [e.maker.toUpperCase(), e.model.toUpperCase(), e.type, e.where]);
  const boxW = Math.ceil(
    Math.max(
      14,
      ...entries.map((e) => Math.max(textWidth(e.spare ? "" : e.tag, TAG) + 2 * r + 1.5, ...lines(e).map((l) => textWidth(l, DETAIL)))) ,
    ) + 2 * pad,
  );
  const boxH = Math.ceil(pad * 2 + TAG * 1.4 + 4 * lh);
  const per = Math.max(1, Math.floor((width + 0.5) / boxW));
  const prims: Prim[] = [];
  entries.forEach((e, i) => {
    const x = (i % per) * boxW;
    const y = Math.floor(i / per) * (boxH + 1);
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
  });
  const rows = Math.ceil(entries.length / per);
  return { prims, w: Math.min(entries.length, per) * boxW, h: rows * boxH + (rows - 1) };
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

/**
 * A module view (controller.md §5): its title row above the box; inside,
 * the heading, then per channel its name, pin ids and pin numbers, with the
 * terminals along the bottom edge; each point's job label under them, along
 * its wire. A view that leaves out channels has a break at that edge.
 */
export function moduleViewLayout(el: Element) {
  const base = plantViewLayout(el);
  const all = str(el, "terms", "").split(",").filter(Boolean);
  const shown = base.terms.map((t) => t.id);
  const cutLeft = !!all.length && !!shown.length && shown[0] !== all[0];
  const cutRight = !!all.length && !!shown.length && shown[shown.length - 1] !== all[all.length - 1];
  // Channel names wrap like a plant's group names, at their own size; their band grows with the tallest (v0.4.x F4).
  const chLines = base.groups.map((g) => wrapText(g.name, DETAIL, Math.max(g.x1 - g.x0 + 2, GROUP_MIN)));
  const groupsBand = Math.max(MODULE.groups, Math.ceil((0.7 + chLines.reduce((a, l) => Math.max(a, l.length), 1) * DETAIL * LINE + 0.4) * 2) / 2) + base.bracket;
  const h = base.termH + base.idH + groupsBand + MODULE.heading;
  // Job labels, one per point, between (or beside) its shown pins.
  const pins = parsePlantPins(str(el, "ppins", ""));
  const xOf = new Map(base.terms.map((t) => [t.id, t.x]));
  const labels: { x: number; text: string }[] = [];
  const seen = new Set<string>();
  for (const p of pins) {
    if (!p.point || !p.job || seen.has(p.point)) continue;
    const xs = pins.filter((q) => q.point === p.point && xOf.has(q.pin)).map((q) => xOf.get(q.pin)!);
    if (!xs.length) continue;
    seen.add(p.point);
    const a = Math.min(...xs);
    // Beside the point's first wire, in the gap before it (between channels), reading along it.
    labels.push({ x: a - 0.55, text: p.job.toUpperCase() });
  }
  return { ...base, h, cutLeft, cutRight, labels, chLines };
}

/** A plant view's tag line(s): its tag, and the places of its other views after it (v0.6 E28). */
function viewTagLines(t: GeometryText | undefined, width: number): TextSeg[][] {
  const tag = t?.tag ?? "";
  if (!tag) return [[{ text: "{tag}", size: TAG, role: "tag" }]];
  const lines = tagWithPlaces(tag, t?.views ?? [], width);
  // Alone on one line, it's the tag as any part's.
  return lines.length === 1 && lines[0]!.length === 1 ? [[{ text: "{tag}", size: TAG, role: "tag" }]] : lines;
}

function drawModuleView(el: Element, t?: GeometryText): { prims: Prim[]; terminals: TerminalDef[]; body: Rect } {
  const lay = moduleViewLayout(el);
  const { left, right, h } = lay;
  let info: { heading?: string; commons?: string[][] } = {};
  try {
    info = JSON.parse(str(el, "pmod", "{}")) as { heading?: string; commons?: string[][] };
  } catch {
    /* drawn without a heading */
  }
  const zig = (x: number): Vec[] => {
    const pts: Vec[] = [[x, -h]];
    for (let i = 0, y = -h + 0.4; y < 0; i++, y += 0.8) pts.push([x + (i % 2 ? 0.4 : -0.4), y]);
    pts.push([x, 0]);
    return pts;
  };
  const prims: Prim[] = [line([left, -h], [right, -h]), line([left, 0], [right, 0])];
  prims.push(lay.cutLeft ? line(...zig(left)) : line([left, -h], [left, 0]));
  prims.push(lay.cutRight ? line(...zig(right)) : line([right, -h], [right, 0]));
  // Title row over the box: tag, type, maker and model, controller (or where it
  // carries on from), wrapped at its separators to the view's width, the band
  // above growing a line at a time (v0.4.x F5).
  // Its other views' places follow its tag, smaller (v0.6 E28).
  const title = t?.xref ? wrapTitle(t.xref, TAG, right - left) : ["{xref}"];
  if (title.length < 2 && !t?.views?.length) prims.push(text(left, -h - 0.7, "{xref}", TAG, "start", "tag"));
  else title.forEach((l, i) => prims.push(...segPrims(titleSegs(l, t?.views), left, -h - 0.7 - (title.length - 1 - i) * TAG * LINE, "start")));
  // Heading, centred under the top edge.
  if (info.heading) prims.push(text((left + right) / 2, -h + MODULE.heading - 0.6, info.heading, PLANT.group, "middle", "note"));
  // Channel names over the id boxes, each over its bracket (v0.6 E1).
  const top = -(lay.termH + lay.idH);
  lay.groups.forEach((g, gi) => {
    const ls = lay.chLines[gi] ?? [g.name];
    prims.push(groupBracket(g.x0, g.x1, top, -1, true));
    ls.forEach((l, i) => prims.push(text((g.x0 + g.x1) / 2, top - lay.bracket - 0.7 - (ls.length - 1 - i) * DETAIL * LINE, l, DETAIL, "middle", "note")));
  });
  // Terminal boxes along the bottom inside edge: numbers at the bottom, ids above them.
  const half = PLANT.box / 2;
  for (const tm of lay.terms) {
    // A port's symbol takes its box and number (v0.6 E48).
    if (tm.port) prims.push(...portPrims(tm.port, [tm.x, 0], "down"));
    else
      prims.push(rect(tm.x - half, -lay.termH, PLANT.box, lay.termH), {
        t: "text",
        at: [tm.x + TAG * CAP_HEIGHT * 0.5, -lay.termH / 2],
        text: tm.name,
        size: TAG,
        anchor: "middle",
        role: "term",
        vertical: true,
      });
    if (lay.idH && tm.pinId) {
      prims.push(rect(tm.x - half, top, PLANT.box, lay.idH), {
        t: "text",
        at: [tm.x + DETAIL * CAP_HEIGHT * 0.5, top + lay.idH / 2],
        text: tm.pinId,
        size: DETAIL,
        anchor: "middle",
        role: "note",
        vertical: true,
      });
    }
  }
  // Commons linked inside the module (v0.4.x M6) draw nothing (v0.7 E2): the link isn't a wire in the panel.
  // What each point does on this job, along its wire under the terminals.
  for (const l of lay.labels) {
    prims.push({
      t: "text",
      at: [l.x + DETAIL * CAP_HEIGHT * 0.5, MODULE.labelGap],
      text: l.text,
      size: DETAIL,
      anchor: "end",
      role: "note",
      vertical: true,
    });
  }
  void t;
  const terminals: TerminalDef[] = lay.terms.map((tm) => ({ name: tm.id, at: [tm.x, 0], dir: "down" as Dir }));
  return { prims, terminals, body: { x: left, y: -h, w: right - left, h } };
}

/**
 * A port's symbol (v0.6 E48), in the place of a terminal's box and number:
 * `c` is the middle of the box's edge on the view's edge, `out` the way out
 * of the view. Drawn face on, 1.8 across, its connector's lip toward the edge.
 */
export function portPrims(kind: PortKind, c: Vec, out: Dir): Prim[] {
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
    case "ethernet":
      // RJ45: a square, its latch's slot at the edge.
      return [shape([-0.8, 0.3], [-0.35, 0.3], [-0.35, 0.75], [0.35, 0.75], [0.35, 0.3], [0.8, 0.3], [0.8, 1.9], [-0.8, 1.9])];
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
  /** A group's bracket (v0.6 E1): this far from the boxes, its ends turned back towards them this far; a clear gap from afar. */
  bracketGap: 1,
  bracketEnd: 0.4,
  /** The room the bracket takes, added between the boxes and the group's name. */
  bracketRoom: 1.1,
  /** Terminal boxes are at least this tall (as tall as a terminal block cell); a long name makes them taller. */
  termH: 3,
  /** The name every terminal box is tall enough for, at least: 5 characters. */
  minName: "BAT+5",
  /** Room under the boxes for the group names. */
  below: 3,
  /** Pin ids, in a row of boxes under the numbers, as tall as their longest id. */
  idH: 3,
  /** Group names, in capitals. */
  group: textUnits("tag"),
};

/**
 * Where a plant view's terminals go, as on a maker's drawing: a row of
 * small boxes 3 units apart along the inside top edge, each group's name
 * under its boxes, a gap between groups. The box is as wide as its
 * terminals need.
 */
export function plantViewLayout(el: Element): {
  terms: { id: string; name: string; pinId: string; x: number; port: PortKind | "" }[];
  /** Each group's name, wrapped to its width (v0.4.x F4), and where its terminals run. */
  groups: { name: string; lines: string[]; x0: number; x1: number }[];
  left: number;
  right: number;
  h: number;
  /** Height of the number boxes; the id boxes (if any) run from there to termH + idH. */
  termH: number;
  idH: number;
  /** The room the groups' brackets take (v0.6 E1): none when no group has a name. */
  bracket: number;
  partial: boolean;
} {
  const all = str(el, "terms", "").split(",").filter(Boolean);
  const showSet = new Set(str(el, "show", "").split(",").filter(Boolean));
  const shown = all.filter((t) => showSet.has(t));
  const info = new Map(parsePlantPins(str(el, "ppins", "")).map((p) => [p.pin, p]));
  // Runs of shown pins under the same label (their group, else their point).
  const runs: { name: string; terms: string[] }[] = [];
  for (const t of shown) {
    const name = info.get(t)?.label ?? "";
    const last = runs[runs.length - 1];
    if (last && last.name === name) last.terms.push(t);
    else runs.push({ name, terms: [t] });
  }
  const P = PLANT.pitch;
  // A group's name wraps to its group's width plus a unit each side, never less than 8 (v0.4.x F4).
  const wrapName = (name: string, span: number) => (name ? wrapText(name.toUpperCase(), PLANT.group, Math.max(span + 2, GROUP_MIN)) : []);
  const linesW = (lines: string[]) => Math.max(0, ...lines.map((l) => textWidth(l, PLANT.group)));
  const terms: { id: string; name: string; pinId: string; x: number; port: PortKind | "" }[] = [];
  const groups: { name: string; lines: string[]; x0: number; x1: number }[] = [];
  let prevRight = -Infinity; // right edge of whatever the previous run drew (boxes or name)
  const B = PLANT.box;
  for (const [i, r] of runs.entries()) {
    const span = (r.terms.length - 1) * P;
    const lines = wrapName(r.name, span);
    const half = Math.max(span + B, linesW(lines)) / 2;
    // Centre far enough right to clear the last run by a unit and a half.
    let x0 = 0;
    if (i > 0) x0 = Math.ceil(prevRight + 1.5 + half - span / 2);
    const centre = x0 + span / 2;
    r.terms.forEach((t, j) => terms.push({ id: t, name: info.get(t)?.printed ?? t, pinId: info.get(t)?.id ?? "", x: x0 + j * P, port: info.get(t)?.shownAs ?? "" }));
    if (r.name) groups.push({ name: r.name.toUpperCase(), lines, x0, x1: x0 + span });
    prevRight = centre + half;
  }
  let lastX = terms.length ? terms[terms.length - 1]!.x : 0;
  // Room at the right end for a mark (v0.4.x M1), wider for a lozenge of letters (v0.5 A66). It's
  // inside the view's width: a typed width is the width drawn, mark included (v0.6 E6).
  const markRoom = str(el, "pmark", "") && !str(el, "pmod", "") ? markWidth(str(el, "pmark", ""), str(el, "pmarkt", "")) + 1.2 : 0;
  const nameEdge = (g: { lines: string[]; x0: number; x1: number }, side: -1 | 1) => (g.x0 + g.x1) / 2 + (side * linesW(g.lines)) / 2;
  let left = Math.min(-1.5, ...groups.map((g) => nameEdge(g, -1) - 1));
  let right = Math.max(lastX + 1.5, left + 6, ...groups.map((g) => nameEdge(g, 1) + 1));
  // A chosen width (v0.4.x T2): wider than it needs, its groups spread with equal gaps between
  // them, the first and last a margin in from the ends; within a group the pitch stays 3 (v0.6 E1).
  const span = num(el, "span", 0, 0, 150) - markRoom;
  if (span > right - left && runs.length) {
    const extents = runs.map((r) => {
      const sp = (r.terms.length - 1) * P;
      const ls = r.name ? wrapName(r.name, sp) : [];
      return { sp, w: Math.max(sp + B, linesW(ls)) };
    });
    const margin = 1.5 - B / 2;
    const used = extents.reduce((a, x) => a + x.w, 0);
    const gap = runs.length > 1 ? (span - 2 * margin - used) / (runs.length - 1) : 0;
    let cursor = left + margin + (runs.length > 1 ? 0 : (span - 2 * margin - used) / 2);
    let k = 0;
    const groupOf = new Map(groups.map((g) => [g.x0, g]));
    runs.forEach((r, i) => {
      const e = extents[i]!;
      const x0 = Math.round(cursor + (e.w - e.sp) / 2);
      const old = terms[k]!.x;
      const g = groupOf.get(old);
      if (g) {
        g.x0 = x0;
        g.x1 = x0 + e.sp;
      }
      for (let j = 0; j < r.terms.length; j++) terms[k + j]!.x = x0 + j * P;
      k += r.terms.length;
      cursor += e.w + gap;
    });
    lastX = terms[terms.length - 1]!.x;
    right = left + span;
  }
  // Boxes tall enough for the longest name written up them, in half-unit steps.
  const tall = (names: string[], min: number, size: number) => Math.max(min, Math.ceil((Math.max(0, ...names.map((n) => textWidth(n, size))) + 0.4) * 2) / 2);
  // Every plant's boxes are at least tall enough for a 5-character name, so plant views line up (v0.2.1 note 36).
  // Pin numbers are at the tag size (v0.3 §2); ids stay at the detail size.
  const termH = tall([...terms.filter((t) => !t.port).map((t) => t.name), PLANT.minName], PLANT.termH, TAG);
  const ids = terms.map((t) => t.pinId).filter(Boolean);
  const idH = ids.length ? tall(ids, PLANT.idH, DETAIL) : 0;
  right += markRoom;
  // A whole number of units wide, so the width in Properties is the width drawn (v0.6 E6),
  // the rounding shared between the two ends so the gaps either side match.
  const whole = Math.ceil(right - left - 1e-9);
  left -= (whole - (right - left)) / 2;
  right = left + whole;
  // Room under the boxes for the tallest wrapped group name, and for the brackets over the names (v0.6 E1).
  const nameLines = Math.max(1, ...groups.map((g) => g.lines.length));
  const bracket = groups.length ? PLANT.bracketRoom : 0;
  const below = Math.max(PLANT.below, Math.ceil((1.9 + (nameLines - 1) * PLANT.group * LINE + 1.1) * 2) / 2) + bracket;
  return { terms, groups, left, right, h: termH + idH + below, termH, idH, bracket, partial: shown.length < all.length };
}

/**
 * A view's least width (v0.6 E6): as wide as its terminals, names and mark
 * need, edge to edge, before any width is typed. A typed width is the width
 * drawn, and only one wider than this is kept.
 */
export function viewLeastWidth(el: Element): number {
  const bare = { ...el, params: { ...el.params, span: 0 } };
  if (usesSides(bare)) return sideViewLayout(bare).W;
  const lay = plantViewLayout(bare);
  return lay.right - lay.left;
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
  if (usesSides(el)) return sideViewLayout(el).W;
  const lay = plantViewLayout(el);
  return lay.right - lay.left;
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
  const yEnd = y - out * PLANT.bracketEnd;
  const pts: Vec[] = across ? [[a, yEnd], [a, y], [b, y], [b, yEnd]] : [[yEnd, a], [y, a], [y, b], [yEnd, b]];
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
  return !def?.noRotate && !def?.followsWire;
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
function flipAxis(el: Element, body: Rect): number {
  return el.symbol === "plant-view" ? body.y + body.h / 2 : 0;
}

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
  /** Cross-reference under the tag (e.g. where the coil is). */
  xref?: string;
  /** A plant or module view: the places of the plant's other views (v0.6 E28). */
  views?: string[];
  /** Label with any fields filled in. Defaults to the element's label. */
  label?: string;
  /** A link end whose wire is too short for its label: that label, which it prints (A27). */
  wireLabel?: { number?: string; colour?: string; cable?: string };
  /** A busbar's name: its distribution's, or its own when it's local. */
  name?: string;
  /** An Incoming supply's conductors' names, by role (v0.6 E29). */
  names?: Partial<Record<ConductorRole, string>>;
  /** A power rail's supply's voltage band, which sets how heavy it's drawn (v0.5 A23). */
  band?: "elv" | "lv";
  /** A contact timed by its timer coil: the coil's function (on, off, on-off…), so the delay mark is drawn. */
  timed?: string;
  /** A controller map's boxes. */
  modules?: MapEntry[];
  /** A network diagram's networks and devices. */
  network?: NetworkData;
  /** Revision list rows (revision table). */
  rows?: string[][];
  /** One of each part used (symbol legend). */
  legend?: LegendEntry[];
  /** The bill of materials table's rows (v0.5 A71). */
  bom?: string[][];
}

/**
 * Element geometry relative to its origin, already rotated, with the tag,
 * cross-reference and label placeholders filled in.
 */
/** How wide laid-out text actually is (its longest line). */
function wrappedWidth(prims: Prim[]): number {
  let w = 0;
  for (const p of prims) if (p.t === "text") w = Math.max(w, p.at[0] + textWidth(p.text, p.size));
  return w;
}

export function localGeometry(el: Element, texts: string | GeometryText): Geometry {
  const t: GeometryText = typeof texts === "string" ? { tag: texts } : texts;
  const def = requireSymbol(el.symbol);
  const d = def.draw(el, t);
  // With no cross-reference, close up the gap it would have left.
  let raw = d.prims;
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
  const axis = flipped ? flipAxis(el, d.body) : 0;
  const keep = (p: Prim): boolean => (p.t === "text" && !p.placed && !p.vertical && inLabelBlock(p)) || ((p.t === "text" || p.t === "poly") && !!p.stay);
  // Text that turns reads up the page, its first line on the left (A29).
  const turned = !!def.turnsText && el.rot !== 0;
  const rotated = raw.map((p) =>
    turned
      ? p.t === "text"
        ? { ...p, at: rotate(p.at, 270), vertical: true }
        : rotatePrim(p, 270)
      : rotatePrim(flipped && !keep(p) ? flipPrim(p, axis) : p, el.rot),
  );
  const tagAt = rotated.find((p) => p.t === "text" && p.text === "{tag}");
  const prims = rotated.flatMap((q): Prim[] => {
    if (q.t !== "text") return [q];
    const filled = fill(q.text);
    // A label written on several lines reads down from where its first line
    // goes; a label drawn above the tag grows upwards instead, clear of it.
    // A label with a width wraps to it (28, 65).
    const width = typeof el.params.labelWidth === "number" && el.params.labelWidth > 0 ? el.params.labelWidth : 0;
    if (q.text === "{label}" && (filled.includes("\n") || (width && textWidth(filled, q.size) > width))) {
      const lines = width ? wrapText(filled, q.size, width) : filled.split("\n");
      const up = q.up || (!!tagAt && tagAt.t === "text" && q.at[1] < tagAt.at[1]);
      const lh = q.size * 1.25;
      return lines.map((line, i) => ({ ...q, at: [q.at[0], q.at[1] + (up ? i - (lines.length - 1) : i) * lh] as Vec, text: line }));
    }
    return [{ ...q, text: filled }];
  });
  // The label block moved by hand (v0.4.x T14): tags, labels and what's marked part of it.
  if (el.labelAt && (el.labelAt[0] || el.labelAt[1])) {
    const [dx, dy] = el.labelAt;
    for (let i = 0; i < prims.length; i++) {
      const q = prims[i]!;
      if (q.t === "text" && inLabelBlock(q)) prims[i] = { ...q, at: [q.at[0] + dx, q.at[1] + dy] };
    }
  }
  const terminals = d.terminals.map((t) => ({
    ...t,
    at: rotate(flipped ? flipVec(t.at, axis) : t.at, el.rot),
    dir: rotateDir(flipped ? flipDir(t.dir) : t.dir, el.rot),
  }));
  const body = rotateRect(flipped && !turned ? flipRect(d.body, axis) : d.body, turned ? 270 : el.rot);
  let bbox = body;
  for (const p of prims) {
    const b = primBounds(p);
    if (b) bbox = unionRect(bbox, b);
  }
  // A plant view's text under its box is part of its extent (v0.4.x F4), so the router and checks see it.
  if (el.symbol === "plant-view" && !el.params.pmod) for (const p of prims) if (p.t === "text" && p.block && p.text) bbox = unionRect(bbox, textBounds(p));
  return { prims, terminals, body, bbox };
}

/** A mark's radius: a circle 4 mm across, and the height of a lozenge. */
const MARK_R = 1.1;

/** How wide a mark is drawn: a circle, or for three or four letters a lozenge of the same height (v0.5 A66). */
export function markWidth(mark: string, letters = ""): number {
  if (mark === "delta-p") return 2 * MARK_R;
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
  const k = r / 3.6; // The motor part's pictures, drawn in a circle of 3.6, made small.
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
      // The motor part's fan: two small blades across the circle and the hub.
      return [circle(cx, cy, r), { t: "ellipse", c: [cx - 1.4 * k, cy], rx: 1.3 * k, ry: 0.55 * k }, { t: "ellipse", c: [cx + 1.4 * k, cy], rx: 1.3 * k, ry: 0.55 * k }, circle(cx, cy, 0.3 * k, true)];
    case "pump":
      // The motor part's pump: its triangle, pointing the way it pumps.
      return [circle(cx, cy, r), line([cx - 1.6 * k, cy - 2.4 * k], [cx + 3.2 * k, cy], [cx - 1.6 * k, cy + 2.4 * k], [cx - 1.6 * k, cy - 2.4 * k])];
    case "meter":
    case "usage-meter":
      // An energy meter and a usage meter (v0.7 E10): the same box, kWh or m³ in it, so they read as a pair.
      return [rect(cx - 1.4, cy - 0.9, 2.8, 1.8), text(cx, cy + (DETAIL * CAP_HEIGHT) / 2, mark === "meter" ? "kWh" : "m³", DETAIL, "middle", "note")];
    case "valve":
      // Two triangles point to point: the valve body.
      return [line([cx - 1.3, cy - 0.7], [cx + 1.3, cy + 0.7], [cx + 1.3, cy - 0.7], [cx - 1.3, cy + 0.7], [cx - 1.3, cy - 0.7])];
    case "damper":
      // A duct section with its blade across it.
      return [circle(cx, cy, r), line([cx - r * 0.9, cy + r * 0.45], [cx + r * 0.9, cy - r * 0.45])];
    case "power-supply":
      return [rect(cx - 1.1, cy - 1.1, 2.2, 2.2), line([cx - 1.1, cy + 1.1], [cx + 1.1, cy - 1.1]), text(cx - 0.55, cy - 0.15, "~", DETAIL, "middle", "note"), text(cx + 0.55, cy + 0.95, "=", DETAIL, "middle", "note")];
    case "battery":
      return [line([cx - 1.2, cy - 0.3], [cx + 1.2, cy - 0.3]), line([cx - 0.6, cy + 0.4], [cx + 0.6, cy + 0.4]), line([cx, cy - 1.1], [cx, cy - 0.3]), line([cx, cy + 0.4], [cx, cy + 1.1])];
    default:
      return [];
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

/** Is a text prim part of its element's label block (v0.4.x T14)? Tags and labels, and what's marked. */
// A text with block: false stays where it's drawn though it's a tag: a boundary terminal's number in its cell (v0.7 E5).
export const inLabelBlock = (p: Extract<Prim, { t: "text" }>) => p.block !== false && (p.role === "tag" || p.role === "label" || p.block === true);

/** A rail's or block's names at its ends on the sheet (v0.7 E13): the box round each, to drag it by. */
export function endNameRects(el: Element, g: Geometry): { end: "left" | "right"; r: Rect }[] {
  const out: { end: "left" | "right"; r: Rect }[] = [];
  for (const p of g.prims) {
    if (p.t !== "text" || !p.endName || !p.text) continue;
    const b = textBounds(p);
    out.push({ end: p.endName, r: { x: b.x + el.pos[0], y: b.y + el.pos[1], w: b.w, h: b.h } });
  }
  return out;
}

/** An element's label block on the sheet: the box round its tags, labels and ratings, or null if it has none. */
export function labelBlockRect(el: Element, g: Geometry): Rect | null {
  let r: Rect | null = null;
  for (const p of g.prims) {
    if (p.t !== "text" || !inLabelBlock(p) || !p.text) continue;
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
  return role === "line" ? "L" : role === "neutral" ? "N" : ROLE_NAMES[role];
}

/** Terminal names of an element, in drawing order. */
export function terminalNames(el: Element): string[] {
  return requireSymbol(el.symbol).draw(el).terminals.map((t) => t.name);
}

/** World position of a terminal, or null if the element has no such terminal. */
export function terminalPoint(el: Element, name: string): Vec | null {
  const d = requireSymbol(el.symbol).draw(el);
  const t = d.terminals.find((x) => x.name === name);
  if (!t) return null;
  const [x, y] = rotate(drawnFlip(el) ? flipVec(t.at, flipAxis(el, d.body)) : t.at, el.rot);
  return [el.pos[0] + x, el.pos[1] + y];
}

export function terminalDir(el: Element, name: string): Dir {
  const t = requireSymbol(el.symbol)
    .draw(el)
    .terminals.find((x) => x.name === name);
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
      poles(typeof el.params.poles === "number" ? el.params.poles : 3);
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

/** A view's side for its terminals (`params.side`; default plant top, module bottom) and any group's own (`params.sides`, JSON). */
export function viewSides(el: Element): { view: ViewSide; groups: Record<string, ViewSide> } {
  const module = !!str(el, "pmod", "");
  const v = str(el, "side", "");
  const view = SIDES.includes(v as ViewSide) ? (v as ViewSide) : module ? "bottom" : "top";
  let groups: Record<string, ViewSide> = {};
  try {
    const raw = JSON.parse(str(el, "sides", "{}")) as Record<string, string>;
    groups = Object.fromEntries(Object.entries(raw).filter(([, s]) => SIDES.includes(s as ViewSide))) as Record<string, ViewSide>;
  } catch {
    /* none */
  }
  return { view, groups };
}

/** Does the view leave the usual layout (plant top, module bottom, every group with it)? */
export function usesSides(el: Element): boolean {
  const s = viewSides(el);
  const usual = str(el, "pmod", "") ? "bottom" : "top";
  return s.view !== usual || Object.values(s.groups).some((x) => x !== usual);
}

interface SideRun {
  name: string;
  terms: string[];
  side: ViewSide;
  lines: string[];
  /** Along its side: where its first pin is. */
  at: number;
}

/**
 * A view with its groups of terminals on chosen sides (v0.4.x T15). The
 * origin is the box's top-left corner. Along the top and bottom the
 * terminals are boxes 2 apart with their numbers reading up, as usual; down
 * the left and right they stack 2 apart with their numbers reading across,
 * and the box grows with them. The text block (tag and lines, or a module's
 * title row) sits on the side opposite the view's own, below for left and right.
 */
export function sideViewLayout(el: Element) {
  const module = !!str(el, "pmod", "");
  const { view, groups: perGroup } = viewSides(el);
  const P = PLANT.pitch;
  const all = str(el, "terms", "").split(",").filter(Boolean);
  const showSet = new Set(str(el, "show", "").split(",").filter(Boolean));
  const shown = all.filter((t) => showSet.has(t));
  const info = new Map(parsePlantPins(str(el, "ppins", "")).map((p) => [p.pin, p]));
  const nameSize = module ? DETAIL : PLANT.group;
  const lh = nameSize * LINE;
  const runs: SideRun[] = [];
  for (const t of shown) {
    const name = info.get(t)?.label ?? "";
    const last = runs[runs.length - 1];
    if (last && last.name === name) last.terms.push(t);
    else runs.push({ name, terms: [t], side: view, lines: [], at: 0 });
  }
  for (const r of runs) {
    r.side = perGroup[r.name] ?? view;
    const sp = (r.terms.length - 1) * P;
    const across = r.side === "top" || r.side === "bottom";
    r.lines = r.name ? wrapText(r.name.toUpperCase(), nameSize, across ? Math.max(sp + 2, GROUP_MIN) : 12) : [];
  }
  const printed = (t: string) => info.get(t)?.printed ?? t;
  const pinId = (t: string) => info.get(t)?.id ?? "";
  const tall = (names: string[], min: number, size: number) => Math.max(min, Math.ceil((Math.max(0, ...names.map((n) => textWidth(n, size))) + 0.4) * 2) / 2);
  const sideRuns = (s: ViewSide) => runs.filter((r) => r.side === s);
  const extentOf = (r: SideRun) => {
    const sp = (r.terms.length - 1) * P;
    const across = r.side === "top" || r.side === "bottom";
    return Math.max(sp + PLANT.box, across ? Math.max(0, ...r.lines.map((l) => textWidth(l, nameSize))) : r.lines.length * lh);
  };
  // A side with a named group has its brackets between the boxes and the names (v0.6 E1).
  const bracketOn = (s: ViewSide) => (sideRuns(s).some((r) => r.lines.length) ? PLANT.bracketRoom : 0);
  // Along each side: its runs' extents, 1.5 apart, 0.5 in from the ends.
  const lengthOf = (s: ViewSide) => {
    const rs = sideRuns(s);
    return rs.length ? rs.reduce((a, r) => a + extentOf(r), 0) + 1.5 * (rs.length - 1) + 1 : 0;
  };
  // Depth into the box from each side.
  const termsOn = (s: ViewSide) => sideRuns(s).flatMap((r) => r.terms);
  const termH = tall([...runs.flatMap((r) => r.terms.map(printed)), PLANT.minName], PLANT.termH, TAG);
  const ids = runs.flatMap((r) => r.terms.map(pinId)).filter(Boolean);
  const idH = ids.length ? tall(ids, PLANT.idH, DETAIL) : 0;
  const nameBand = (s: ViewSide) => {
    const n = Math.max(0, ...sideRuns(s).map((r) => r.lines.length));
    return n ? Math.ceil((1.9 + (n - 1) * lh + 1.1) * 2) / 2 + bracketOn(s) : 1;
  };
  const termW = (s: ViewSide) => Math.ceil((Math.max(0, ...termsOn(s).map((t) => textWidth(printed(t), TAG))) + 0.8) * 2) / 2;
  const idW = (s: ViewSide) => {
    const xs = termsOn(s).map(pinId).filter(Boolean);
    return xs.length ? Math.ceil((Math.max(...xs.map((x) => textWidth(x, DETAIL))) + 0.6) * 2) / 2 : 0;
  };
  const nameW = (s: ViewSide) => {
    const w = Math.max(0, ...sideRuns(s).flatMap((r) => r.lines.map((l) => textWidth(l, nameSize))));
    return w ? w + 1.6 + bracketOn(s) : 0.5;
  };
  const depth = (s: ViewSide) => (!sideRuns(s).length ? 0 : s === "top" || s === "bottom" ? termH + idH + nameBand(s) : Math.max(3, termW(s)) + idW(s) + nameW(s));
  const heading = module ? MODULE.heading : 0;
  const span = num(el, "span", 0, 0, 150);
  let W = Math.ceil(Math.max(lengthOf("top"), lengthOf("bottom"), depth("left") + depth("right") + 4, 6));
  if (span > W) W = Math.round(span);
  const H = Math.ceil(Math.max(lengthOf("left"), lengthOf("right"), depth("top") + depth("bottom") + heading + 1, 4 + heading));
  // Place each side's runs: spread along a top or bottom given a width (T2), otherwise centred.
  for (const s of SIDES) {
    const rs = sideRuns(s);
    if (!rs.length) continue;
    const full = s === "top" || s === "bottom" ? W : H;
    const used = rs.reduce((a, r) => a + extentOf(r), 0);
    const spread = (s === "top" || s === "bottom") && span > 0 && rs.length > 1;
    const gap = spread ? (full - 1 - used) / (rs.length - 1) : 1.5;
    let cursor = spread ? 0.5 : (full - lengthOf(s)) / 2 + 0.5;
    for (const r of rs) {
      const e = extentOf(r);
      const sp = (r.terms.length - 1) * P;
      r.at = Math.round(cursor + (e - sp) / 2);
      cursor += e + gap;
    }
  }
  const textSide: "above" | "below" = view === "bottom" ? "above" : "below";
  return { module, view, runs, W, H, termH, idH, termW, idW, lh, nameSize, heading, textSide, printed, pinId, info, bracketOn };
}

function drawSideView(el: Element, t?: GeometryText): { prims: Prim[]; terminals: TerminalDef[]; body: Rect } {
  const L = sideViewLayout(el);
  const { W, H, termH, idH, lh, nameSize } = L;
  const P = PLANT.pitch;
  const B = PLANT.box;
  const half = B / 2;
  const prims: Prim[] = [rect(0, 0, W, H)];
  const terminals: TerminalDef[] = [];
  const firstPin = new Map<string, { at: Vec; dir: Dir }>();
  for (const r of L.runs) {
    const tw = Math.max(3, L.termW(r.side));
    const iw = L.idW(r.side);
    r.terms.forEach((tm, j) => {
      const a = r.at + j * P;
      const num = L.printed(tm);
      const id = L.pinId(tm);
      let at: Vec;
      let dir: Dir;
      if (r.side === "top" || r.side === "bottom") {
        const top = r.side === "top";
        const y0 = top ? 0 : H - termH;
        const yi = top ? termH : H - termH - idH;
        const port = L.info.get(tm)?.shownAs;
        if (port) prims.push(...portPrims(port, [a, top ? 0 : H], top ? "up" : "down"));
        else prims.push(rect(a - half, y0, B, termH), { t: "text", at: [a + TAG * CAP_HEIGHT * 0.5, y0 + termH / 2], text: num, size: TAG, anchor: "middle", role: "term", vertical: true });
        if (idH && id) prims.push(rect(a - half, yi, B, idH), { t: "text", at: [a + DETAIL * CAP_HEIGHT * 0.5, yi + idH / 2], text: id, size: DETAIL, anchor: "middle", role: "note", vertical: true });
        at = [a, top ? 0 : H];
        dir = top ? "up" : "down";
      } else {
        const left = r.side === "left";
        const x0 = left ? 0 : W - tw;
        const xi = left ? tw : W - tw - iw;
        const port = L.info.get(tm)?.shownAs;
        if (port) prims.push(...portPrims(port, [left ? 0 : W, a], left ? "left" : "right"));
        else prims.push(rect(x0, a - half, tw, B), text(x0 + tw / 2, a + (TAG * CAP_HEIGHT) / 2, num, TAG, "middle", "term"));
        if (iw && id) prims.push(rect(xi, a - half, iw, B), text(xi + iw / 2, a + (DETAIL * CAP_HEIGHT) / 2, id, DETAIL, "middle", "note"));
        at = [left ? 0 : W, a];
        dir = left ? "left" : "right";
      }
      terminals.push({ name: tm, at, dir });
      const pt = L.info.get(tm)?.point;
      if (pt && !firstPin.has(pt)) firstPin.set(pt, { at, dir });
    });
    // The group's bracket beside its boxes and its name beyond it (v0.6 E1), the same on every side.
    const mid = r.at + ((r.terms.length - 1) * P) / 2;
    const last = r.at + (r.terms.length - 1) * P;
    const br = L.bracketOn(r.side);
    if (r.lines.length) {
      if (r.side === "top") prims.push(groupBracket(r.at, last, termH + idH, 1, true));
      else if (r.side === "bottom") prims.push(groupBracket(r.at, last, H - termH - idH, -1, true));
      else if (r.side === "left") prims.push(groupBracket(r.at, last, tw + iw, 1, false));
      else prims.push(groupBracket(r.at, last, W - tw - iw, -1, false));
    }
    r.lines.forEach((l, i) => {
      if (r.side === "top") prims.push(text(mid, termH + idH + br + 1.9 + i * lh, l, nameSize, "middle", "note"));
      else if (r.side === "bottom") prims.push(text(mid, H - termH - idH - br - 0.7 - (r.lines.length - 1 - i) * lh, l, nameSize, "middle", "note"));
      else {
        const y = mid + (nameSize * CAP_HEIGHT) / 2 + (i - (r.lines.length - 1) / 2) * lh;
        if (r.side === "left") prims.push(text(tw + iw + br + 0.8, y, l, nameSize, "start", "note"));
        else prims.push(text(W - tw - iw - br - 0.8, y, l, nameSize, "end", "note"));
      }
    });
  }
  // A module: its heading inside the box, at the top unless terminals are there; each point's job along its wire.
  if (L.module) {
    let inf: { heading?: string } = {};
    try {
      inf = JSON.parse(str(el, "pmod", "{}")) as { heading?: string };
    } catch {
      /* none */
    }
    const topUsed = L.runs.some((r) => r.side === "top");
    if (inf.heading) prims.push(text(W / 2, topUsed ? H - 0.9 : MODULE.heading - 0.6, inf.heading, PLANT.group, "middle", "note"));
    const jobs = new Map(parsePlantPins(str(el, "ppins", "")).filter((p) => p.point && p.job).map((p) => [p.point, p.job.toUpperCase()]));
    for (const [pt, at] of firstPin) {
      const job = jobs.get(pt);
      if (!job) continue;
      const g = MODULE.labelGap;
      if (at.dir === "down") prims.push({ t: "text", at: [at.at[0] - 0.55 + DETAIL * CAP_HEIGHT * 0.5, at.at[1] + g], text: job, size: DETAIL, anchor: "end", role: "note", vertical: true });
      else if (at.dir === "up") prims.push({ t: "text", at: [at.at[0] - 0.55 + DETAIL * CAP_HEIGHT * 0.5, at.at[1] - g], text: job, size: DETAIL, anchor: "start", role: "note", vertical: true });
      else if (at.dir === "left") prims.push(text(at.at[0] - g, at.at[1] - 0.45, job, DETAIL, "end", "note"));
      else prims.push(text(at.at[0] + g, at.at[1] - 0.45, job, DETAIL, "start", "note"));
    }
  }
  // The text block, opposite the view's side (below for left and right), centred and wrapped as F4 has it.
  const wrapW = viewTextWidth(el, W);
  const lines: TextSeg[][] = [];
  if (L.module) {
    const title = t?.xref ? wrapTitle(t.xref, TAG, W) : ["{xref}"];
    for (const l of title) lines.push(titleSegs(l, t?.views));
  } else {
    lines.push(...viewTagLines(t, wrapW));
    for (const l of [str(el, "pdesc", ""), ...str(el, "pinfo", "").split("\n")].filter(Boolean)) for (const w of wrapText(l, DETAIL, wrapW)) lines.push([{ text: w, size: DETAIL, role: "note" }]);
  }
  if (el.label) lines.push([{ text: "{label}", size: TAG, role: "label" }]);
  const offs = lineOffsets(lines);
  lines.forEach((l, i) => {
    const y = L.textSide === "below" ? H + 1.8 + offs[i]! : -0.7 - (offs[offs.length - 1]! - offs[i]!);
    prims.push(...segPrims(l, L.module ? 0 : W / 2, y, L.module ? "start" : "middle"));
  });
  return { prims, terminals, body: { x: 0, y: 0, w: W, h: H } };
}
