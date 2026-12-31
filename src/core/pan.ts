/**
 * A pan assembly (v0.9 E153): a board's chassis fitted into a panel as one piece, its ways' rails either side of a
 * busbar, a place for its incomer, and its neutral and earth bars built in. Its device says what it's made of (`pan`):
 * its ways, their poles and the busbar's pitch, from which its rails' length comes; its incomer's place; its bars, their
 * holes giving their length; and its outer size, typed, as each maker's surround differs. On a layout it's one item
 * (`kind: "assembly"`), and what's on its ways and in its slot is found from where it is, as a rail's parts are.
 *
 * It joins nothing on the schematic (ruled 18 Dec 2026): its incomer switches a supply onto another (PAN_L1 to PAN_N),
 * drawn as any supply is, and each way's part is wired from that; a neutral and an earth come straight off their rails.
 * Which hole in its bars each lands in is its way's (`barHole`), so it's never typed or drawn.
 *
 * **Its ways are set in Draft** (v0.9 E277): a breaker, an RCD, an RCBO or a fuse wired straight to its lines has
 * *Pan way* (`params.panWay`, `asm:way:line`), and the device that switches a supply onto them *Pan incomer*
 * (`params.panIncomer`, the pan's id). Panel follows: each goes onto its way, or into the slot, by itself, and isn't
 * dragged off it. Which lines are the pan's is read from its incomer's outgoing side.
 *
 * Kept to itself (it reads the model only), so whatever needs it can read it.
 */
import { projectMemo } from "./elementindex";
import type { ProjectDevice } from "./devices";
import type { ConductorRole, Element, GaItem, Page, Project } from "./model";

export interface PanSpec {
  /** How many ways: 1 at the top left, 2 at the top right, and so on down, odds on the left and evens on the right (v0.9 E185). */
  ways: number;
  /** Poles a way: three (L1, L2, L3) on a three-phase board. */
  poles: 1 | 3;
  /** The busbar's pitch, mm a pole: 18, or 9 on some. */
  pitch: 18 | 9;
  /** What its incomer's place takes: a modular switch disconnector, a block one screwed down (v0.9 E187), or a terminal block; 3 or 4 pole. */
  incomer: "switch" | "block" | "terminals";
  incomerPoles: 3 | 4;
  /** A block's place, mm: its feeding device's size, from Draft (v0.9 E277), never typed (v0.9 E370: *Its size* gone). */
  incomerW?: number;
  incomerH?: number;
  /** Its neutral and earth bars: how many (none, one or two, one each side) and the holes in each. */
  nBars: 0 | 1 | 2;
  nHoles: number;
  eBars: 0 | 1 | 2;
  eHoles: number;
  /** Its four fixings, mm in from each edge. */
  fix: number;
}

/** A pan assembly to start: eight three-pole ways at 18 mm, a 4 pole switch, two bars of twelve each. */
export const PAN_START: PanSpec = { ways: 8, poles: 3, pitch: 18, incomer: "switch", incomerPoles: 4, nBars: 2, nHoles: 12, eBars: 2, eHoles: 12, fix: 20 };
/** The most ways and holes one can have. */
export const PAN_WAYS = [1, 48] as const;
export const PAN_HOLES = [2, 60] as const;

/** A pan assembly's make-up as read from a file or a patch: each a value it can be, else as it starts. */
export function parsePan(v: unknown): PanSpec {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const whole = (x: unknown, lo: number, hi: number, d: number) => (typeof x === "number" && Number.isInteger(x) && x >= lo && x <= hi ? x : d);
  const s = PAN_START;
  const incomer = o.incomer === "terminals" || o.incomer === "block" ? o.incomer : "switch";
  return {
    ways: whole(o.ways, PAN_WAYS[0], PAN_WAYS[1], s.ways),
    poles: o.poles === 1 ? 1 : 3,
    pitch: o.pitch === 9 ? 9 : 18,
    incomer,
    incomerPoles: o.incomerPoles === 3 ? 3 : 4,
    nBars: whole(o.nBars, 0, 2, s.nBars) as PanSpec["nBars"],
    nHoles: whole(o.nHoles, PAN_HOLES[0], PAN_HOLES[1], s.nHoles),
    eBars: whole(o.eBars, 0, 2, s.eBars) as PanSpec["eBars"],
    eHoles: whole(o.eHoles, PAN_HOLES[0], PAN_HOLES[1], s.eHoles),
    fix: typeof o.fix === "number" && Number.isFinite(o.fix) && o.fix >= 5 && o.fix <= 100 ? o.fix : s.fix,
  };
}

/**
 * Its parts' usual sizes, mm: the busbar's width; the cover over it (v0.9 E208), each side of its middle a way's number
 * and, at its edge by the ways, a pole's line; a protective device's length across its rail; a modular pole.
 */
const PAN_BUS = 30;
export const PAN_LINE = 12;
export const PAN_NUMBER = 13;
export const PAN_COVER = 2 * (PAN_LINE + PAN_NUMBER);
const PAN_DEVICE = 90;
const POLE = 18;
const RAIL = 35;
/**
 * After the common design (v0.9 E379), mm: the busbar from 33 mm down, its ways from 5 below; under them an n-shaped
 * moulded shroud, its band across and a leg each side, the incomer between its legs; a blue-cased neutral bar under each
 * leg; an earth bar upright down the right edge, screwed to the pan, and one down each edge with two.
 */
const TOP = 38;
const BAND = 35;
const LEG = 32;
const LEGS = 140;
const OPENING = 160;
const FOOT = 41;
const EDGE = 2;
const E_W = 10;
const N_W = 20;
const SIDE = 60;

/**
 * A block switch disconnector's usual size where none's typed (v0.9 E271, over v0.9 E187's 180 × 170 × 110), mm: a real
 * 250 A one's, 35 mm a pole, the 3 pole the same size as the 4. On a layout, in 3D and as a pan's place for its incomer.
 */
export const blockSize = { w: 140, h: 136, d: 96 } as const;
/**
 * Its incomer's place, mm: a modular switch's or a terminal block's by its poles, a block's its own size or a block switch
 * disconnector's usual one (v0.9 E271: 140 × 136, 3 pole or 4; 45 mm a pole and 170 high before).
 */
export const panSlot = (s: PanSpec): { w: number; h: number } => (s.incomer === "block" ? { w: s.incomerW ?? blockSize.w, h: s.incomerH ?? blockSize.h } : { w: s.incomerPoles * POLE, h: PAN_DEVICE });

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The rows of poles on each side: the left has the odd way over. */
const rowsOf = (s: PanSpec): number => Math.ceil(s.ways / 2) * s.poles;
/** Its rails' length (v0.9 E153): from its ways. */
export const panRailLength = (s: PanSpec): number => rowsOf(s) * s.pitch;
/** A neutral or earth bar's length, from its holes: 8 mm a hole (v0.9 E379; 12.5 before) and its ends. */
export const panBarLength = (holes: number): number => holes * 8 + 20;

/** Where a way's number goes on the cover, and a pole's line (v0.9 E208): the middle of each, mm from the pan's top left. */
export const numberAt = (s: PanSpec, c: Box, q: PanPole): [number, number] => [c.x + c.w / 2 + (q.side === "left" ? -1 : 1) * (PAN_NUMBER / 2), q.y - q.line * s.pitch + (s.poles * s.pitch) / 2];
export const lineAt = (c: Box, q: PanPole): [number, number] => [q.side === "left" ? c.x + PAN_LINE / 2 : c.x + c.w - PAN_LINE / 2, q.y + q.h / 2];

/** The shroud's opening between its legs, and how long its legs are, mm: round its incomer, the common size at least. */
const opening = (s: PanSpec): number => Math.max(OPENING, panSlot(s).w + 40);
const legsOf = (s: PanSpec): number => Math.max(LEGS, panSlot(s).h + 20, s.nBars ? panBarLength(s.nHoles) + 10 : 0);

/** Its outer size from its parts, to start: typed over, since each maker's surround is its own (v0.9 E379's design). */
export function panSize(s: PanSpec): { w: number; h: number; d: number } {
  const block = s.incomer === "block";
  const shroud = opening(s) + 2 * LEG;
  return { w: Math.max(PAN_COVER + 2 * (PAN_DEVICE + SIDE), shroud + 2 * (E_W + EDGE + 25)), h: TOP + panRailLength(s) + 5 + BAND + legsOf(s) + FOOT, d: block ? 130 : 105 };
}

/** A pole's place on the busbar: the way it's of, its line in it (0 L1, 1 L2, 2 L3), its side and its box. */
export interface PanPole extends Box {
  way: number;
  line: number;
  side: "left" | "right";
}

export interface PanParts {
  bus: Box;
  /** The busbar's cover (v0.9 E208), from its first way to its last: the ways come up to it, either side. */
  cover: Box;
  rails: Box[];
  poles: PanPole[];
  slot: Box;
  /** Its n-shaped shroud (v0.9 E379): the band across under the ways, and a leg each side of the incomer. */
  shroud: { band: Box; legs: [Box, Box] };
  neutral: Box[];
  earth: Box[];
  fixings: [number, number][];
}

/** Where its parts are in it, mm from its top left corner, at its outer size `w` × `h`. */
export function panParts(s: PanSpec, w: number, h: number): PanParts {
  const cx = w / 2;
  const len = panRailLength(s);
  // The busbar from 33 mm down (v0.9 E379), its ways from 5 below.
  const bus = { x: cx - PAN_BUS / 2, y: TOP - 5, w: PAN_BUS, h: len + 10 };
  const cover = { x: cx - PAN_COVER / 2, y: TOP - 1, w: PAN_COVER, h: len + 2 };
  const left = cover.x - PAN_DEVICE;
  const right = cover.x + PAN_COVER;
  const rail = (x: number): Box => ({ x: x + (PAN_DEVICE - RAIL) / 2, y: TOP - 5, w: RAIL, h: len + 10 });
  // Odds down the left, evens down the right (v0.9 E185), as distribution boards are; they ran down the left, then the right.
  const poles: PanPole[] = [];
  for (let i = 0; i < s.ways; i++) {
    const side = i % 2 === 0 ? "left" : "right";
    const row = Math.floor(i / 2) * s.poles;
    for (let k = 0; k < s.poles; k++) poles.push({ way: i + 1, line: k, side, x: side === "left" ? left : right, y: TOP + (row + k) * s.pitch, w: PAN_DEVICE, h: s.pitch });
  }
  // The shroud under the ways: its band, and its legs either side of the incomer, which sits between them.
  const bandY = TOP + len + 5;
  const open = opening(s);
  const legLen = legsOf(s);
  const band = { x: cx - open / 2 - LEG, y: bandY, w: open + 2 * LEG, h: BAND };
  const legs: [Box, Box] = [
    { x: band.x, y: bandY + BAND, w: LEG, h: legLen },
    { x: cx + open / 2, y: bandY + BAND, w: LEG, h: legLen },
  ];
  const place = panSlot(s);
  const slot = { x: cx - place.w / 2, y: bandY + BAND + Math.max(5, (legLen - place.h) / 2), ...place };
  // A neutral bar under each leg, the first under the left; an earth bar down the right edge, then the left too.
  const nLen = panBarLength(s.nHoles);
  const neutral = legs.slice(0, s.nBars).map((l) => ({ x: l.x + (LEG - N_W) / 2, y: l.y + 5, w: N_W, h: nLen }));
  const eLen = panBarLength(s.eHoles);
  const eY = bandY + BAND + legLen - eLen;
  const earth = [{ x: w - EDGE - E_W, y: eY, w: E_W, h: eLen }, { x: EDGE, y: eY, w: E_W, h: eLen }].slice(0, s.eBars);
  return {
    bus,
    cover,
    rails: [rail(left), rail(right)],
    poles,
    slot,
    shroud: { band, legs },
    earth,
    neutral,
    fixings: [[s.fix, s.fix], [w - s.fix, s.fix], [s.fix, h - s.fix], [w - s.fix, h - s.fix]],
  };
}

const deviceOf = (project: Project, id: string | undefined): ProjectDevice | undefined => (id ? project.devices?.find((d) => d.id === id) : undefined);
/**
 * A placed assembly's make-up: its device's, or as one starts with none. Its incomer's place follows what Draft makes its
 * incomer (v0.9 E277): a block or a moulded-case breaker screwed to it at its device's size, a modular switch or a
 * terminal block by its poles; its own *Incomer* only while nothing's marked to feed it.
 */
export const panOf = (project: Project, it: GaItem): PanSpec => {
  const s = deviceOf(project, it.device)?.pan ?? PAN_START;
  const feed = panFeeders(project, it)[0]?.[0];
  if (!feed) return s;
  const dev = deviceOf(project, feed.device);
  const poles: 3 | 4 = (Number(feed.params.poles) || dev?.poles || s.incomerPoles) >= 4 ? 4 : 3;
  if (feed.symbol === "terminal") return { ...s, incomer: "terminals" };
  if (dev?.style === "block" || dev?.style === "mccb") return { ...s, incomer: "block", incomerPoles: poles, incomerW: dev.w, incomerH: dev.h };
  return { ...s, incomer: "switch", incomerPoles: poles };
};

/** A breaker's way as it's kept (v0.9 E277): its pan, its way, and the line its first pole is on (0 L1, 1 L2, 2 L3). */
interface PanWay {
  asm: string;
  way: number;
  line: number;
}
export function parsePanWay(v: unknown): PanWay | null {
  const m = typeof v === "string" ? /^([^:]+):(\d+):(\d)$/.exec(v) : null;
  return m ? { asm: m[1]!, way: Number(m[2]), line: Number(m[3]) } : null;
}
export const panWayKey = (w: PanWay): string => `${w.asm}:${w.way}:${w.line}`;
/** What Draft has marked as a pan's incomer (v0.9 E277): its device that switches a supply onto its lines. */
const panIncomers = (project: Project, asm: GaItem): Element[] => project.pages.flatMap((pg) => pg.elements.filter((e) => e.params.panIncomer === asm.id));
/** A pan's incomers, each one thing that feeds it (v0.9 E277): a strip's terminals marked together are one, as they go in its slot together. */
export function panFeeders(project: Project, asm: GaItem): Element[][] {
  const out = new Map<string, Element[]>();
  for (const e of panIncomers(project, asm)) {
    const k = e.symbol === "terminal" ? `strip:${String(e.params.strip ?? "X1")}` : e.id;
    out.set(k, [...(out.get(k) ?? []), e]);
  }
  return [...out.values()];
}
/**
 * Whether a part could switch a supply onto a pan's lines (v0.9 E277), so be its incomer: a switch disconnector (modular,
 * block or rotary), a moulded-case breaker (E268) or a terminal. A modular breaker goes on a way.
 */
export function canFeedPan(project: Project, el: Pick<Element, "symbol" | "params" | "device">): boolean {
  if (el.symbol === "terminal") return true;
  if (el.symbol !== "isolator") return false;
  const f = String(el.params.function ?? "isolator");
  return f === "isolator" || (f === "breaker" && deviceOf(project, el.device)?.style === "mccb");
}
/** Every pan assembly on the layouts, with its surface. */
export function pansOf(project: Project): { it: GaItem; page: Page }[] {
  return project.pages.flatMap((page) => (page.gaItems ?? []).filter((it) => it.kind === "assembly").map((it) => ({ it, page })));
}
export const panById = (project: Project, id: unknown): GaItem | undefined => (typeof id === "string" && id ? pansOf(project).find((p) => p.it.id === id)?.it : undefined);
/** What one's called: its tag, else what it is. */
export const panName = (it: GaItem | undefined): string => it?.tag?.trim() || "Pan assembly";

/** A part's seat on an assembly: on its ways from a pole, over `rows` poles, or in its incomer's slot. */
export interface PanSeat {
  asm: GaItem;
  slot?: true;
  pole?: PanPole;
  rows?: number;
  /** Where it goes, mm on its surface, its length across the rail. */
  at: Box;
}

/** How a part goes on one (v0.9 E153): a protective device on its ways, its incomer in its slot; anything else, nowhere. */
type PanFit = "way" | "slot" | null;

/**
 * Where a part put down by an assembly would stand by place alone (v0.9 E153): a protective device on the nearest pole,
 * kept within one way, a three-pole one across it; an isolator or a terminal strip in the slot. `level` is the part as it
 * stands on a level rail, its width along it. Null away from one, or for a part it doesn't take. Since v0.9 E277 Draft
 * says what's on a pan, and this is read only to refuse one put down there by hand.
 */
export function panSeat(project: Project, page: Page, level: Box, fit: PanFit): PanSeat | null {
  if (!fit) return null;
  const cx = level.x + level.w / 2;
  const cy = level.y + level.h / 2;
  for (const asm of page.gaItems ?? []) {
    if (asm.kind !== "assembly" || cx < asm.x || cx > asm.x + asm.w || cy < asm.y || cy > asm.y + asm.h) continue;
    const s = panOf(project, asm);
    const p = panParts(s, asm.w, asm.h);
    const [lx, ly] = [cx - asm.x, cy - asm.y];
    if (fit === "slot") {
      const q = p.slot;
      if (lx < q.x - 20 || lx > q.x + q.w + 20 || ly < q.y - 20 || ly > q.y + q.h + 20) return null;
      return { asm, slot: true, at: { x: asm.x + q.x + q.w / 2 - level.w / 2, y: asm.y + q.y + q.h / 2 - level.h / 2, w: level.w, h: level.h } };
    }
    const side = lx < asm.w / 2 ? "left" : "right";
    const col = p.poles.filter((x) => x.side === side);
    if (!col.length || ly > col.at(-1)!.y + s.pitch * 2) return null;
    const rows = Math.max(1, Math.ceil(level.w / s.pitch - 0.1));
    // Its first pole: the one its top edge is nearest, kept so it's all on one way.
    const first = Math.max(0, Math.min(col.length - 1, Math.round((ly - (rows * s.pitch) / 2 - col[0]!.y) / s.pitch)));
    const way = Math.floor(first / s.poles);
    const start = rows > s.poles ? way * s.poles : Math.min(first, way * s.poles + s.poles - rows);
    const pole = col[start]!;
    return { asm, pole, rows, at: { x: asm.x + pole.x + PAN_DEVICE / 2 - level.h / 2, y: asm.y + pole.y + (rows * s.pitch - level.w) / 2, w: level.h, h: level.w } };
  }
  return null;
}

/**
 * What line each pole of a drawn part is on (v0.9 E220), every switch closed: *l1* to *l3*, *neutral*, or undefined where
 * it isn't wired to a supply yet. A switched line counts as the line it's switched from. Read from the model: from the
 * pole's wires out through terminals, fuses, switches and breakers to the nearest rail, block or Incoming supply.
 */
function poleRoles(project: Project, el: Element): (ConductorRole | undefined)[] {
  const at = new Map<string, number>();
  project.conductors.forEach((c, i) => c.terminals.forEach(([id, t]) => at.set(`${id}:${t}`, i)));
  const els = elementIndex(project);
  const roleOf = (dist: unknown): ConductorRole | undefined => {
    let d = project.distributions.find((x) => x.id === dist);
    for (const seen = new Set<string>(); d?.from && !seen.has(d.id); ) {
      seen.add(d.id);
      d = project.distributions.find((x) => x.id === d!.from) ?? d;
    }
    return d?.role;
  };
  const ARROW: Record<string, ConductorRole> = { L: "line", L1: "l1", L2: "l2", L3: "l3", N: "neutral" };
  /** Where a conductor leads on to: the other end of each terminal, fuse pole, switch or breaker pole on it. */
  const across = (id: string, t: string): string | null => {
    const s = els.get(id)?.symbol;
    if (s === "terminal") return t === "1" ? "2" : t === "2" ? "1" : null;
    if (s !== "isolator" && s !== "fuse") return null;
    const n = Number(t);
    return Number.isInteger(n) && n > 0 ? String(n % 2 ? n + 1 : n - 1) : null;
  };
  const roleFrom = (t: string): ConductorRole | undefined => {
    const first = at.get(`${el.id}:${t}`);
    if (first === undefined) return undefined;
    const seen = new Set([first]);
    const queue = [first];
    while (queue.length) {
      const c = project.conductors[queue.shift()!]!;
      for (const [id, q] of c.terminals) {
        const e = els.get(id);
        const role = !e ? undefined : typeof e.params.dist === "string" && e.params.dist ? roleOf(e.params.dist) : e.symbol === "supply" ? ARROW[q] : undefined;
        if (role) return role;
      }
      for (const [id, q] of c.terminals) {
        // Never through the part itself: each side is read on its own.
        const on = id === el.id ? null : across(id, q);
        const next = on ? at.get(`${id}:${on}`) : undefined;
        if (next !== undefined && !seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    return undefined;
  };
  return Array.from({ length: Number(el.params.poles) || 1 }, (_, i) => roleFrom(String(2 * i + 1)) ?? roleFrom(String(2 * i + 2)));
}
const LINE_AT: Partial<Record<ConductorRole, number>> = { l1: 0, l2: 1, l3: 2 };
/** The lines of a way a breaker's drawn poles are on: 0 to 2, those known; its poles on a neutral, and those on none. */
export function drawnLines(project: Project, el: Element): { lines: number[]; neutral: number; unwired: number; poles: number } {
  const roles = poleRoles(project, el);
  return {
    lines: roles.flatMap((r) => (r && LINE_AT[r] !== undefined ? [LINE_AT[r]!] : [])),
    neutral: roles.filter((r) => r === "neutral").length,
    unwired: roles.filter((r) => !r).length,
    poles: roles.length,
  };
}
/**
 * A breaker as it goes on an assembly (v0.9 E220, E243): with no device yet, a module for each line it switches, as those
 * made for boards are, its neutral through it; with one, its device's width.
 */
function onWays(project: Project, els: (Element | undefined)[], level: Box): Box {
  const el = els[0];
  if (!el || el.symbol !== "isolator" || deviceOf(project, el.device) || !((Number(el.params.poles) || 1) > 1)) return level;
  const { neutral, poles } = drawnLines(project, el);
  const w = Math.max(1, poles - neutral) * POLE;
  return neutral && level.w > w ? { ...level, x: level.x + (level.w - w) / 2, w } : level;
}

const elementIndex = (project: Project): Map<string, Element> => new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));

/**
 * What each pole of a part is wired straight to (v0.9 E277): the distribution of the rail or block its wire reaches, through
 * terminals only, never through a switch, a breaker or a fuse, as only what's wired straight to a pan's lines is on it.
 * `side` *in*, its odd terminals (1, 3, 5…, a terminal's 1); *out*, its even ones (a terminal's 2). Undefined where none.
 */
export function straightTo(project: Project, el: Element, side: "in" | "out"): (string | undefined)[] {
  const at = new Map<string, number>();
  project.conductors.forEach((c, i) => c.terminals.forEach(([id, t]) => at.set(`${id}:${t}`, i)));
  const els = elementIndex(project);
  const from = (t: string): string | undefined => {
    const first = at.get(`${el.id}:${t}`);
    if (first === undefined) return undefined;
    const seen = new Set([first]);
    const queue = [first];
    while (queue.length) {
      const c = project.conductors[queue.shift()!]!;
      for (const [id] of c.terminals) {
        const e = els.get(id);
        if (e && e.id !== el.id && typeof e.params.dist === "string" && e.params.dist) return e.params.dist;
      }
      for (const [id, q] of c.terminals) {
        const e = els.get(id);
        if (!e || e.id === el.id || e.symbol !== "terminal") continue;
        const next = at.get(`${id}:${q === "1" ? "2" : q === "2" ? "1" : ""}`);
        if (next !== undefined && !seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    return undefined;
  };
  if (el.symbol === "terminal") return [from(side === "in" ? "1" : "2")];
  return Array.from({ length: Number(el.params.poles) || 1 }, (_, i) => from(String(2 * i + (side === "in" ? 1 : 2))));
}
/** A distribution's line on a pan (v0.9 E277): 0 L1, 1 L2, 2 L3, by the role of the supply's conductor it's from; -1 its neutral. */
function lineOfDist(project: Project, id: string): number | undefined {
  let d = project.distributions.find((x) => x.id === id);
  for (const seen = new Set<string>(); d?.from && !seen.has(d.id); ) {
    seen.add(d.id);
    d = project.distributions.find((x) => x.id === d!.from) ?? d;
  }
  const r = d?.role;
  return r === "l1" ? 0 : r === "l2" ? 1 : r === "l3" ? 2 : r === "neutral" ? -1 : r === "line" ? 0 : undefined;
}
/**
 * A pan's lines (v0.9 E277): the distributions its incomer switches onto, each with its line (-1 its neutral). Where the
 * incomer doesn't switch the neutral, the supply's own neutral is the pan's, as its neutral comes straight off its rail.
 * None with no incomer marked; a strip's terminals marked together, each its line.
 */
export function panLines(project: Project, asm: GaItem): Map<string, number> {
  const out = new Map<string, number>();
  for (const feed of panIncomers(project, asm))
    for (const d of straightTo(project, feed, "out")) {
      const l = d ? lineOfDist(project, d) : undefined;
      if (d && l !== undefined) out.set(d, l);
    }
  if (out.size && ![...out.values()].includes(-1)) {
    const supply = project.distributions.find((x) => out.has(x.id))?.supply;
    const n = project.distributions.find((x) => x.supply === supply && x.role === "neutral" && !x.from);
    if (n) out.set(n.id, -1);
  }
  return out;
}
/**
 * Each pan's own lines (v0.9 E396): the switched lines its incomer switches a supply onto, by line id, with the pan and
 * the line each is (-1 its neutral). Read from the incomer's *Pan incomer*, so nothing is typed: Supplies says each is
 * *PAN1's busbar*, and with *Show pan ways* a rail on one carries the pan's name. A supply's own neutral, where the
 * incomer doesn't switch it, isn't the pan's alone, so it isn't here.
 */
export function panBusbars(project: Project): Map<string, { asm: GaItem; line: number }> {
  const out = new Map<string, { asm: GaItem; line: number }>();
  for (const { it } of pansOf(project))
    for (const [d, line] of panLines(project, it)) if (project.distributions.some((x) => x.id === d && x.from)) out.set(d, { asm: it, line });
  return out;
}
/**
 * The pan a part's wired straight to (v0.9 E277), and the lines its poles are on there: a breaker, an RCD, an RCBO or a
 * fuse each of whose wired poles lands on one pan's lines. Null where it's wired to none, or to two pans' or another
 * supply's as well.
 */
export function panFeeding(project: Project, el: Element): { asm: GaItem; lines: number[]; neutral: number; poles: number } | null {
  if (panFitOf([el]) !== "way") return null;
  const dists = straightTo(project, el, "in");
  if (!dists.some(Boolean)) return null;
  for (const { it } of pansOf(project)) {
    const lines = panLines(project, it);
    if (!lines.size || !dists.every((d) => !d || lines.has(d))) continue;
    const on = dists.filter((d): d is string => !!d).map((d) => lines.get(d)!);
    return { asm: it, lines: on.filter((l) => l >= 0), neutral: on.filter((l) => l < 0).length, poles: dists.length };
  }
  return null;
}
/** The poles a part covers on a pan (v0.9 E277), as `way:line` from its way's first, `rows` of them. */
const coverOf = (w: Pick<PanWay, "way" | "line">, rows: number): string[] => Array.from({ length: rows }, (_, i) => `${w.way}:${w.line + i}`);
/**
 * How wide a part stands on a pan's ways, mm (v0.9 E277): its device's width; with none, a module a pole as Panel has
 * it, an RCBO's neutral through it (`onWays`).
 */
function wideOn(project: Project, el: Element): number {
  const dev = deviceOf(project, el.device);
  if (dev?.w) return dev.w;
  const w = POLE * ((Number(el.params.poles) || 1) + (el.symbol === "isolator" ? (Number(el.params.aux) || 0) * 0.5 : 0));
  return onWays(project, [el], { x: 0, y: 0, w, h: PAN_DEVICE }).w;
}
const LINE_SAID = ["L1", "L2", "L3"];
const andSaid = (xs: string[]): string => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
/**
 * How a part wired straight to a pan's lines goes on its ways (v0.9 E277): the poles it takes, and the line its first is
 * on, so each line it's wired from is under its own pole and nothing of it is on a line it isn't; or why no way takes
 * it. A way is three poles, so a 4-pole part fits none, as a moulded-case breaker doesn't (ruled: a pan's ways are modular
 * breakers); nor one whose neutral's pole would sit on a line, being as wide as all its poles (v0.9 E220). Null where
 * it isn't wired straight to a pan's lines.
 */
export function panWayFit(project: Project, el: Element): ({ asm: GaItem; rows: number; line: number } | { asm: GaItem; why: string }) | null {
  const f = panFeeding(project, el);
  if (!f || !f.lines.length) return null;
  const s = panOf(project, f.asm);
  const rows = Math.max(1, Math.ceil(wideOn(project, el) / s.pitch - 0.1));
  const lines = [...f.lines].sort((a, b) => a - b);
  const said = andSaid([...lines.map((l) => LINE_SAID[l]!), ...(f.neutral ? ["the neutral"] : [])]);
  const way = s.poles === 3 ? "three poles" : "one pole";
  if (deviceOf(project, el.device)?.style === "mccb") return { asm: f.asm, why: "it's a moulded-case breaker, and a pan's ways take modular ones" };
  if (f.poles > 3) return { asm: f.asm, why: `it has ${f.poles} poles, and a way is ${way}` };
  if (rows > s.poles) return { asm: f.asm, why: `it's ${rows} modules wide, and a way is ${way}` };
  if (s.poles === 1) return { asm: f.asm, rows, line: 0 };
  const line = Math.min(lines[0]!, s.poles - rows);
  if (lines.some((l) => l < line || l >= line + rows)) return { asm: f.asm, why: `it's wired from ${said}, and ${rows === 1 ? "a pole" : `${rows} poles next to each other`} of a way can't be on those` };
  if (f.neutral && rows >= f.poles) return { asm: f.asm, why: `it's wired from ${said}, and ${rows} modules wide, so its neutral's pole would be on a line` };
  return { asm: f.asm, rows, line };
}
/** The poles of a pan taken by what's on it (v0.9 E277): where each part given a way stands, or would. */
function takenOn(project: Project, asm: GaItem, but?: string): Set<string> {
  const s = panOf(project, asm);
  const seated = new Map(panSeats(project).flatMap(({ seat, els }) => els.map((e) => [e.id, seat] as const)));
  const out = new Set<string>();
  for (const pg of project.pages)
    for (const e of pg.elements) {
      const w = e.id === but ? null : parsePanWay(e.params.panWay);
      if (!w || w.asm !== asm.id) continue;
      const fit = seated.get(e.id) ? null : panWayFit(project, e);
      const rows = seated.get(e.id)?.rows ?? (fit && "rows" in fit ? fit.rows : 1);
      for (const k of coverOf(w, Math.min(rows, s.poles))) out.add(k);
    }
  return out;
}
/** How far a way cover reaches out from the busbar's cover over a pole's busbar finger, mm (v0.9 E284). */
export const WAY_COVER = 30;
/**
 * A pan's poles with nothing on them (v0.9 E284): each has a way cover, yellow with a danger triangle, that comes and goes
 * as parts are given ways (*Pan way*, E277) and is never placed by hand.
 */
export function panFreePoles(project: Project, asm: GaItem): PanPole[] {
  const taken = takenOn(project, asm);
  const s = panOf(project, asm);
  return panParts(s, asm.w, asm.h).poles.filter((q) => !taken.has(`${q.way}:${q.line}`));
}
/** A way cover's box over its pole (v0.9 E284), mm from the pan's top left: from the busbar's cover out over its finger. */
export const wayCoverBox = (p: PanParts, q: PanPole): Box => ({ x: q.side === "left" ? p.cover.x - WAY_COVER : p.cover.x + p.cover.w, y: q.y + 0.5, w: WAY_COVER, h: q.h - 1 });

/**
 * The ways a part can be given on its pan (v0.9 E277), as *Pan way* offers them: the pan's free ways whose poles are the
 * lines it's wired from, as a point's *Channel* offers only free channels of its type. None where no way takes it
 * (`panWayFit`), or every one is taken.
 */
export function panWayChoices(project: Project, el: Element): { key: string; name: string }[] {
  const fit = panWayFit(project, el);
  if (!fit || "why" in fit) return [];
  const s = panOf(project, fit.asm);
  const taken = takenOn(project, fit.asm, el.id);
  const out: { key: string; name: string }[] = [];
  for (let way = 1; way <= s.ways; way++) {
    const w = { asm: fit.asm.id, way, line: fit.line };
    if (coverOf(w, fit.rows).some((k) => taken.has(k))) continue;
    out.push({ key: panWayKey(w), name: `${panName(fit.asm)} ${wayName(s, way, fit.line, fit.rows)}` });
  }
  return out;
}

/** How a placed part goes on an assembly, by its schematic part: a breaker, an RCD, an RCBO or a fuse on a way; an isolator or a strip in the slot. */
export function panFitOf(els: readonly (Pick<Element, "symbol" | "params"> | undefined)[]): PanFit {
  const el = els[0];
  if (!el) return null;
  if (el.symbol === "terminal") return "slot";
  if (el.symbol === "fuse") return "way";
  if (el.symbol !== "isolator") return null;
  const f = String(el.params.function ?? "isolator");
  return f === "isolator" ? "slot" : f === "breaker" || f === "rcd" || f === "mpcb" ? "way" : null;
}

/** A part as it stands on a level rail: turned back where it's on its side. */
const levelOf = (it: GaItem): Box => (it.upright ? { x: it.x + it.w / 2 - it.h / 2, y: it.y + it.h / 2 - it.w / 2, w: it.h, h: it.w } : { x: it.x, y: it.y, w: it.w, h: it.h });

/**
 * Where a part goes on its pan as Draft has it (v0.9 E277), at its size `level` (as it stands on a level rail): on its
 * *Pan way*, its first pole there and as many as it's wide; in the slot, by *Pan incomer*. Null with neither, or with its
 * pan not on this surface. Nothing else is put on a pan.
 */
export function draftSeat(project: Project, page: Page, els: readonly (Element | undefined)[], level: Box): PanSeat | null {
  const el = els[0];
  if (!el) return null;
  // A strip's terminals go in together: any of them marked is the strip's.
  const into = els.map((e) => e?.params.panIncomer).find((v): v is string => typeof v === "string" && !!v);
  const way = panFitOf(els) === "way" ? parsePanWay(el.params.panWay) : null;
  const asm = (page.gaItems ?? []).find((x) => x.kind === "assembly" && (x.id === into || x.id === way?.asm));
  if (!asm) return null;
  const s = panOf(project, asm);
  const p = panParts(s, asm.w, asm.h);
  if (into === asm.id) return { asm, slot: true, at: { x: asm.x + p.slot.x + p.slot.w / 2 - level.w / 2, y: asm.y + p.slot.y + p.slot.h / 2 - level.h / 2, w: level.w, h: level.h } };
  const lv = onWays(project, els as (Element | undefined)[], level);
  const rows = Math.max(1, Math.ceil(lv.w / s.pitch - 0.1));
  const pole = p.poles.find((q) => q.way === way!.way && q.line === (s.poles === 1 ? 0 : way!.line));
  if (!pole) return null;
  return { asm, pole, rows, at: { x: asm.x + pole.x + PAN_DEVICE / 2 - lv.h / 2, y: asm.y + pole.y + (rows * s.pitch - lv.w) / 2, w: lv.h, h: lv.w } };
}

/**
 * Each part on an assembly, by its item, with its seat (v0.9 E277): Draft's alone, its *Pan way* or *Pan incomer*, on a
 * pan on its item's surface, at its item's size. Panel keeps it there (`syncDoorDevices`), wherever it's been put.
 */
export function panSeats(project: Project): { it: GaItem; page: Page; seat: PanSeat; els: Element[] }[] {
  const pages = project.pages.filter((p) => p.gaItems?.some((it) => it.kind === "assembly"));
  if (!pages.length) return [];
  const byId = elementIndex(project);
  const out: { it: GaItem; page: Page; seat: PanSeat; els: Element[] }[] = [];
  for (const page of pages)
    for (const it of page.gaItems ?? []) {
      if (it.kind !== "device" || it.part || !it.refs?.length) continue;
      const els = it.refs.map((r) => byId.get(r)).filter((e): e is Element => !!e);
      const seat = draftSeat(project, page, els, levelOf(it));
      if (seat) out.push({ it, page, seat, els });
    }
  return out;
}
/** One placed part's seat, or null. */
export const seatOf = (project: Project, page: Page, it: GaItem): PanSeat | null => {
  if (it.kind !== "device" || it.part || !it.refs?.length || !page.gaItems?.some((x) => x.kind === "assembly")) return null;
  const byId = elementIndex(project);
  return draftSeat(project, page, it.refs.map((r) => byId.get(r)), levelOf(it));
};

/** A way as it's called on a board (v0.9 E153): *1L1* for a single pole, *2TP* for a three-pole one; just *3* where a way is one pole. */
export function wayName(s: Pick<PanSpec, "poles">, way: number, line: number, rows: number): string {
  if (s.poles === 1) return String(way);
  return rows >= 3 ? `${way}TP` : `${way}${Array.from({ length: rows }, (_, i) => `L${line + i + 1}`).join("+")}`;
}
/**
 * The hole a way's neutral and earth go in (v0.9 E153, ruled 18 Dec 2026), the same in each bar: numbered in step with the
 * poles, so 1L1's is 1, 1L3's is 3, and 2TP's is 4, its first pole's. A way's side doesn't say which bar it's on (v0.9
 * E185): way 2 is on the right, its hole on the left bar.
 */
export const barHole = (s: Pick<PanSpec, "poles">, way: number, line: number): number => (way - 1) * s.poles + line + 1;

/** Which bar and hole a way's neutral and earth go in, as Properties says it (v0.9 E185): *N and E: left bar, hole 4*. */
export function barSaid(s: PanSpec, hole: number): string {
  const say = (n: number, holes: number) => (n === 0 ? "" : hole > n * holes ? `hole ${hole}, past the end of its bar${n === 1 ? "" : "s"}` : n === 1 ? `hole ${hole}` : `${hole <= holes ? "left" : "right"} bar, hole ${hole}`);
  const [n, e] = [say(s.nBars, s.nHoles), say(s.eBars, s.eHoles)];
  return n && n === e ? `N and E: ${n}` : [n && `N: ${n}`, e && `E: ${e}`].filter(Boolean).join("; ");
}

/**
 * The way each drawn part is on (v0.9 E153), by its element: its name, and its hole in the neutral and earth bars. Read
 * from its *Pan way* (v0.9 E277), where it stands in Panel following it; as wide as the lines it's on, or its seat.
 */
export const panWays = (project: Project): ReadonlyMap<string, PanWayOf> => projectMemo(project, project, "panWays", () => waysOf(project));
type PanWayOf = { way: number; name: string; hole: number; asm: GaItem };
function waysOf(project: Project): Map<string, PanWayOf> {
  const out = new Map<string, PanWayOf>();
  const seated = new Map(panSeats(project).flatMap(({ seat, els }) => els.map((e) => [e.id, seat] as const)));
  for (const pg of project.pages)
    for (const e of pg.elements) {
      const w = parsePanWay(e.params.panWay);
      const asm = w ? pansOf(project).find((x) => x.it.id === w.asm)?.it : undefined;
      if (!w || !asm) continue;
      const s = panOf(project, asm);
      const fit = seated.get(e.id) ? null : panWayFit(project, e);
      const rows = seated.get(e.id)?.rows ?? (fit && "rows" in fit ? fit.rows : 1);
      out.set(e.id, { way: w.way, name: wayName(s, w.way, w.line, rows), hole: barHole(s, w.way, w.line), asm });
    }
  return out;
}

/** Everything on an assembly (its ways' parts and its incomer), to go with it when it's moved. */
export const onPan = (project: Project, page: Page, asm: GaItem): GaItem[] => panSeats(project).filter((s) => s.page.id === page.id && s.seat.asm.id === asm.id).map((s) => s.it);
