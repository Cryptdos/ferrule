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
 * Kept to itself (it reads the model only), so whatever needs it can read it.
 */
import type { ProjectDevice } from "./devices";
import type { Element, GaItem, Page, Project } from "./model";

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
  /** A block's place, mm, where its device isn't the usual size (v0.9 E187). */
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
  const mm = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x >= 20 && x <= 600 ? x : undefined);
  const incomer = o.incomer === "terminals" || o.incomer === "block" ? o.incomer : "switch";
  const [iw, ih] = incomer === "block" ? [mm(o.incomerW), mm(o.incomerH)] : [];
  return {
    ways: whole(o.ways, PAN_WAYS[0], PAN_WAYS[1], s.ways),
    poles: o.poles === 1 ? 1 : 3,
    pitch: o.pitch === 9 ? 9 : 18,
    incomer,
    incomerPoles: o.incomerPoles === 3 ? 3 : 4,
    ...(iw ? { incomerW: iw } : {}),
    ...(ih ? { incomerH: ih } : {}),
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
export const PAN_BUS = 30;
export const PAN_LINE = 12;
export const PAN_NUMBER = 13;
export const PAN_COVER = 2 * (PAN_LINE + PAN_NUMBER);
export const PAN_DEVICE = 90;
const POLE = 18;
const RAIL = 35;
const TOP = 15;
const GAP = 25;
const FOOT = 45;
const EDGE = 14;
const E_W = 18;
const N_W = 30;

/** A block switch disconnector's usual size (v0.9 E187), to 250 A: 45 mm a pole, its lugs at each end. */
const BLOCK_POLE = 45;
const BLOCK_H = 170;
/** Its incomer's place, mm: a modular switch's or a terminal block's by its poles, a block's its usual size or its own. */
export const panSlot = (s: PanSpec): { w: number; h: number } => (s.incomer === "block" ? { w: s.incomerW ?? s.incomerPoles * BLOCK_POLE, h: s.incomerH ?? BLOCK_H } : { w: s.incomerPoles * POLE, h: PAN_DEVICE });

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
/** A neutral or earth bar's length, from its holes: 12.5 mm a hole and its ends. */
export const panBarLength = (holes: number): number => holes * 12.5 + 20;

/** Where a way's number goes on the cover, and a pole's line (v0.9 E208): the middle of each, mm from the pan's top left. */
export const numberAt = (s: PanSpec, c: Box, q: PanPole): [number, number] => [c.x + c.w / 2 + (q.side === "left" ? -1 : 1) * (PAN_NUMBER / 2), q.y - q.line * s.pitch + (s.poles * s.pitch) / 2];
export const lineAt = (c: Box, q: PanPole): [number, number] => [q.side === "left" ? c.x + PAN_LINE / 2 : c.x + c.w - PAN_LINE / 2, q.y + q.h / 2];

/** Its outer size from its parts, to start: typed over, since each maker's surround is its own. */
export function panSize(s: PanSpec): { w: number; h: number; d: number } {
  const slot = panSlot(s);
  const block = s.incomer === "block";
  const bars = (s.nBars ? N_W : 0) + (s.eBars ? E_W + EDGE : 0) + 28;
  const low = Math.max(slot.h, s.nBars ? panBarLength(s.nHoles) : 0, s.eBars ? panBarLength(s.eHoles) : 0);
  return { w: Math.max(PAN_COVER + 2 * (PAN_DEVICE + TOP), slot.w + 2 * (bars + (block ? 25 : 49))), h: TOP + panRailLength(s) + GAP + low + FOOT, d: block ? 130 : 105 };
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
  neutral: Box[];
  earth: Box[];
  fixings: [number, number][];
}

/** Where its parts are in it, mm from its top left corner, at its outer size `w` × `h`. */
export function panParts(s: PanSpec, w: number, h: number): PanParts {
  const cx = w / 2;
  const len = panRailLength(s);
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
  const low = TOP + len + GAP;
  const place = panSlot(s);
  const slot = { x: cx - place.w / 2, y: low, ...place };
  const pair = (n: number, x: number, bw: number, bh: number): Box[] => (n === 0 ? [] : n === 1 ? [{ x, y: low, w: bw, h: bh }] : [{ x, y: low, w: bw, h: bh }, { x: w - x - bw, y: low, w: bw, h: bh }]);
  return {
    bus,
    cover,
    rails: [rail(left), rail(right)],
    poles,
    slot,
    earth: pair(s.eBars, EDGE, E_W, panBarLength(s.eHoles)),
    neutral: pair(s.nBars, EDGE + (s.eBars ? E_W + 28 : 0), N_W, panBarLength(s.nHoles)),
    fixings: [[s.fix, s.fix], [w - s.fix, s.fix], [s.fix, h - s.fix], [w - s.fix, h - s.fix]],
  };
}

const deviceOf = (project: Project, id: string | undefined): ProjectDevice | undefined => (id ? project.devices?.find((d) => d.id === id) : undefined);
/** A placed assembly's make-up: its device's, or as one starts with none. */
export const panOf = (project: Project, it: GaItem): PanSpec => deviceOf(project, it.device)?.pan ?? PAN_START;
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
export type PanFit = "way" | "slot" | null;

/**
 * Where a part near an assembly goes (v0.9 E153): a protective device onto the nearest pole, kept within one way, a
 * three-pole one across it; an isolator or a terminal strip into the slot. `level` is the part as it stands on a level
 * rail, its width along it. Null away from one, or for a part it doesn't take.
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

const elementIndex = (project: Project): Map<string, Element> => new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));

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

/** Each part on an assembly, by its item, with its seat: read from where it is. */
export function panSeats(project: Project): { it: GaItem; page: Page; seat: PanSeat; els: Element[] }[] {
  const pages = project.pages.filter((p) => p.gaItems?.some((it) => it.kind === "assembly"));
  if (!pages.length) return [];
  const byId = elementIndex(project);
  const out: { it: GaItem; page: Page; seat: PanSeat; els: Element[] }[] = [];
  for (const page of pages)
    for (const it of page.gaItems ?? []) {
      if (it.kind !== "device" || it.part || !it.refs?.length) continue;
      const els = it.refs.map((r) => byId.get(r)).filter((e): e is Element => !!e);
      const seat = panSeat(project, page, levelOf(it), panFitOf(els));
      if (seat) out.push({ it, page, seat, els });
    }
  return out;
}
/** One placed part's seat, or null. */
export const seatOf = (project: Project, page: Page, it: GaItem): PanSeat | null => {
  if (it.kind !== "device" || it.part || !it.refs?.length || !page.gaItems?.some((x) => x.kind === "assembly")) return null;
  const byId = elementIndex(project);
  return panSeat(project, page, levelOf(it), panFitOf(it.refs.map((r) => byId.get(r))));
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

/** The way each drawn part is on (v0.9 E153), by its element: its name, and its hole in the neutral and earth bars. */
export function panWays(project: Project): Map<string, { way: number; name: string; hole: number; asm: GaItem }> {
  const out = new Map<string, { way: number; name: string; hole: number; asm: GaItem }>();
  for (const { seat, els } of panSeats(project)) {
    if (!seat.pole) continue;
    const s = panOf(project, seat.asm);
    const { way, line } = seat.pole;
    for (const e of els) out.set(e.id, { way, name: wayName(s, way, line, seat.rows ?? 1), hole: barHole(s, way, line), asm: seat.asm });
  }
  return out;
}

/** Everything on an assembly (its ways' parts and its incomer), to go with it when it's moved. */
export const onPan = (project: Project, page: Page, asm: GaItem): GaItem[] => panSeats(project).filter((s) => s.page.id === page.id && s.seat.asm.id === asm.id).map((s) => s.it);
