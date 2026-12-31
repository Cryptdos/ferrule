/**
 * Terminal strips as data on their rails (v0.9 E397, V2). Draft owns the numbers: each terminal's number, its strip and
 * its *Function* (what the drawing means, V1). A strip is built on its rail in the *Terminals* window, block by block,
 * driven by no device (09:57): each block's levels, each level's function and connections, the number on each
 * connection, its size, connection, colour and cover (v0.9 E404, E408), its jumpers (v0.9 E402), and gaps. It's held
 * once, on the rail (`GaItem.strips`), and read by Panel, layouts, the pack, 3D and the bill; its settings once, by its
 * name (`Project.strips`, v0.9 E405).
 *
 * Worked out here, never held: each block's width and height from the rules of thumb's terminal table (v0.9 E399), and
 * the pieces a run is completed with (v0.9 E406): an end bracket at each end of a run, an end plate wherever the profile
 * changes and at its right end, in the profile and colour of the block to its left (the block to the left dictates the
 * plate to its right, a block's open side being its right).
 */
import type { Element, GaItem, Page, Project, RailStrip, StripJumper, StripSettings, TermBlock, TermConn, TermConnection, TermFn, TermLevel, TermPiece } from "./model";
import { EXTRA_CLAMPS, FN_WORDS, FUSED_BODY, blockCode, fnColour, markerEnds, stackOf, switchable, termFigures, termSize, sizeKey, blockName, type HeightKey, type TermFiguresOwn } from "./termrules";
import { conductorBand } from "./supplies";
import { bodyOf, profileOf } from "./termmodels3d";
import { blockWords } from "./termnames";
import { locatedById, projectMemo } from "./elementindex";

const nat = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true });

/** A terminal's function as Draft has it (v0.9 E397, V1: *Type* renamed *Function*): what the drawing means. */
export function terminalFn(el: Pick<Element, "params">): TermFn {
  const fn = String(el.params.function ?? "plain");
  return fn === "fuse" ? "fuse" : fn === "disconnect" ? "disconnect" : fn === "earth" ? "earth" : "feed";
}

/** A connection's name (17:08): a block's two sides, by role. */
export const CONN_LABELS: Record<TermConn, string> = { f1: "Field 1", f2: "Field 2", p1: "Panel 1", p2: "Panel 2" };

/** A level's name on a block of two or three: *Upper*, *Middle*, *Lower*. */
export const levelName = (levels: number, n: number): string => (n === 0 ? "Upper" : n === levels - 1 ? "Lower" : "Middle");

/**
 * A block's levels in the order they're listed and numbered (ruled 24 Dec 2026, 09:45: a block's lower level takes the
 * lower number, as a standard): the lower first, by their places in `levels` (which hold them upper first). A level's
 * place in this order, from 1, is its sub-row's number (*8.1* the lower).
 */
export const levelsLowerFirst = (levels: number): number[] => Array.from({ length: levels }, (_, i) => levels - 1 - i);
export const levelPlace = (levels: number, n: number): number => levels - n;

/**
 * A strip's terminals as Draft has them: by sheet, then across the sheet, as they're drawn. Only the panel's (not field
 * terminals).
 */
export function stripTerminals(project: Project, strip: string): Element[] {
  const out: Element[] = [];
  for (const pg of project.pages) {
    if (pg.ga) continue;
    const ts = pg.elements.filter((el) => el.symbol === "terminal" && el.zone !== "external" && String(el.params.strip ?? "X1") === strip);
    out.push(...ts.sort((a, b) => a.pos[0] - b.pos[0] || a.pos[1] - b.pos[1]));
  }
  return out;
}

/** Whether a strip has a field side (v0.9 E413's tag): a terminal of it at the boundary, in the boundary block (E401). */
export const stripHasField = (project: Project, strip: string): boolean => stripTerminals(project, strip).some((e) => e.params.onBlock === true);

/** Every strip in the project, by name: those Draft's terminals are on, and those built on a rail with none yet. */
export function stripNames(project: Project): string[] {
  const s = new Set<string>();
  for (const pg of project.pages) for (const el of pg.ga ? [] : pg.elements) if (el.symbol === "terminal" && el.zone !== "external") s.add(String(el.params.strip ?? "X1"));
  for (const pg of project.pages) for (const it of pg.gaItems ?? []) for (const rs of it.strips ?? []) s.add(rs.strip);
  // One taken off its rail (v0.9 E461), its blocks kept: offered to lay again, Draft's terminals or none.
  for (const [n, st] of Object.entries(project.strips ?? {})) if (st.off) s.add(n);
  return [...s].sort(nat);
}

/**
 * Draft drives the numbers (v0.9 E397, E401): a number whose terminal has gone from Draft, or is now on another strip,
 * comes off its connection, leaving it empty and its block where it is (nothing moves or closes up by itself: V8, R31).
 * Says whether anything came off.
 */
export function syncStripNumbers(project: Project): boolean {
  const stripOf = new Map<string, string>();
  for (const pg of project.pages) for (const el of pg.ga ? [] : pg.elements) if (el.symbol === "terminal" && el.zone !== "external") stripOf.set(el.id, String(el.params.strip ?? "X1"));
  let changed = false;
  for (const pg of project.pages)
    for (const it of pg.gaItems ?? [])
      for (const rs of it.strips ?? [])
        for (const p of rs.pieces) {
          if (p.kind !== "block") continue;
          for (const l of p.levels) {
            if (!l.on) continue;
            for (const c of Object.keys(l.on) as TermConn[]) {
              if (stripOf.get(l.on[c]!) === rs.strip) continue;
              delete l.on[c];
              changed = true;
            }
            if (!Object.keys(l.on).length) delete l.on;
          }
        }
  return changed;
}

/** A strip's settings, each as it starts where the strip doesn't say (v0.9 E405): push-in, 2.5 mm², beige, markers field side. */
export function stripSettingsOf(project: Pick<Project, "strips" | "groupMarkers"> & { layoutRules?: Project["layoutRules"] }, strip: string): Required<Pick<StripSettings, "connection" | "size" | "colour" | "markers">> & StripSettings & { group: boolean } {
  const s = project.strips?.[strip] ?? {};
  // Its markers' side its own, else the project's (v0.9 E556: the project's start, *Terminal blocks*' *Markers*, wasn't read).
  return { ...s, connection: s.connection ?? "push", size: s.size ?? 2.5, colour: s.colour ?? "Be", markers: s.markers ?? termFigures(project).markers, group: s.group ?? project.groupMarkers === true };
}

/**
 * A block's size, connection and colour: its own, else its strip's (■ set on the block, □ its strip's); a single-level
 * fused block's colour its own, else black (v0.9 E481, E561).
 */
export function blockSetup(project: Pick<Project, "strips" | "groupMarkers">, strip: string, b: Pick<TermBlock, "size" | "connection" | "colour"> & { levels?: TermBlock["levels"] }): { size: number; connection: TermConnection; colour: string } {
  const s = stripSettingsOf(project, strip);
  // An earth block is green and yellow by its function, whatever colour it's given (C7): its colour isn't the designer's.
  // A single-level fused block is black by its function unless its own colour is set (v0.9 E481, E561): its strip's colour doesn't reach it.
  const byFn = fnColour(b.levels ?? []);
  return { size: termSize(b.size ?? s.size), connection: b.connection ?? s.connection, colour: byFn === "GnYe" ? byFn : (b.colour ?? byFn ?? s.colour) };
}

/** The colour a block takes where its own isn't set (v0.9 E481, E561): black for a single-level fused block, else its strip's. */
export function blockColourStart(project: Pick<Project, "strips" | "groupMarkers">, strip: string, b: Pick<TermBlock, "levels">): string {
  return fnColour(b.levels) ?? stripSettingsOf(project, strip).colour;
}

/**
 * Whether a block carries its number markers (v0.9 E449, ruled 16:54): as its *Marker* is set, else none on an earth
 * block (an earth's isn't usually marked, its green and yellow saying what it is), one a level on any other (C3).
 */
export const blockMarked = (b: Pick<TermBlock, "levels" | "marker">): boolean => b.marker ?? !(b.levels.length > 0 && b.levels.every((l) => l.fn === "earth"));

/**
 * A block's width along its rail, mm (v0.9 E399): its connection's and size's, a single-level fused block's body where
 * that's wider. A block of levels with a fused level is its body's width, its fuse an add-on on its top (v0.9 E561: the
 * fused row's 8 mm was taken for it, a 4 mm² screw one being 6.1).
 */
export function blockWidth(project: Pick<Project, "strips" | "groupMarkers" | "layoutRules">, strip: string, b: Pick<TermBlock, "size" | "connection" | "colour" | "levels">): number {
  const f = termFigures(project);
  const { size, connection } = blockSetup(project, strip, b);
  const w = f.width[connection][sizeKey(size)] ?? 5.1;
  const fused = b.levels.length === 1 && b.levels[0]!.fn === "fuse" ? (f.fusedWidth[connection][sizeKey(size)] ?? w) : w;
  return Math.max(w, fused);
}

/**
 * A block's height across its rail, mm (v0.9 E399): by its connection and levels, taller with a switchable level. Since
 * v0.9 E485 its catalogued body's for its levels, connection and size where the catalogue holds one, a fused block's its
 * own (`FUSED_BODY`), a project's typed figure winning, else the strip's figures; a level of three or four wires adds
 * its extra clamps' ends.
 */
export function blockHeight(project: Pick<Project, "strips" | "groupMarkers" | "layoutRules">, strip: string, b: Pick<TermBlock, "size" | "connection" | "colour" | "levels">): number {
  const f = termFigures(project);
  const { connection, size } = blockSetup(project, strip, b);
  const n = Math.min(3, Math.max(1, b.levels.length));
  const sw = n < 3 && b.levels.some((l) => switchable(l.fn));
  const key = `${n}${sw ? "s" : ""}` as HeightKey;
  const typed = (project.layoutRules as { terminals?: TermFiguresOwn } | undefined)?.terminals?.height?.[connection]?.[key];
  const fused = b.levels.some((l) => l.fn === "fuse") ? FUSED_BODY[connection][n as 1 | 2] : undefined;
  const cat = stackOf(b.levels.map((l) => l.fn), connection, size)?.[connection]?.[sizeKey(size)]?.[1];
  const conns = Math.max(2, ...b.levels.map((l) => l.conns ?? 2));
  const extra = conns === 3 || conns === 4 ? EXTRA_CLAMPS[conns][sw ? "switched" : "plain"] : 0;
  return (typed ?? fused ?? cat ?? f.height[connection][key]) + extra;
}

/**
 * How far a block's middle is off its rail's, mm toward its panel side (E798): one of three wires reaches further on its
 * side with two, its foot, its jumper slots and its other side where every block's are, so a jumper runs straight over
 * it and its near end lines up with its neighbours'. None for any other (a fused block's the plain body, longer).
 */
export function blockOff(b: Pick<TermBlock, "levels">): number {
  const l = b.levels.length === 1 ? b.levels[0]! : undefined;
  if (l?.conns !== 3 || l.fn === "fuse") return 0;
  return ((l.twoOn === "panel" ? 1 : -1) * EXTRA_CLAMPS[3][switchable(l.fn) ? "switched" : "plain"]) / 2;
}

/**
 * A block's side profile (v0.9 E560): its body's outline across the rail, as its face and its 3D are built (`bodyOf`,
 * `profileOf`, `termmodels3d.ts`), from its connection, its levels, a switching or fused body and its length; and a 3C or
 * 4C level's clamps. Its width isn't its profile, nor its colour, nor what stands on its top (a screw disconnect's
 * handle): blocks whose outlines match take no plate between.
 */
export function blockProfile(project: Pick<Project, "strips" | "groupMarkers" | "layoutRules">, strip: string, b: Pick<TermBlock, "size" | "connection" | "colour" | "levels">): string {
  const { connection } = blockSetup(project, strip, b);
  const n = Math.min(3, Math.max(1, b.levels.length));
  const sw = b.levels.some((l) => switchable(l.fn));
  const fuse = n === 1 && b.levels[0]?.fn === "fuse";
  const conns = b.levels.map((l) => (l.conns === 3 ? `3${l.twoOn ?? "field"}` : String(l.conns ?? 2))).join(",");
  const outline = profileOf(bodyOf(connection, n, blockHeight(project, strip, b), sw, fuse, n > 1 && b.levels.some((l) => l.fn === "fuse"))).map(([y, z]) => `${y.toFixed(1)},${z.toFixed(1)}`).join(" ");
  return `${outline}|${conns}`;
}

/** A level's connections, in the window's column order (V30): two (one each side), three (two on one side) or four. */
export function levelConns(l: Pick<TermLevel, "conns" | "twoOn">): TermConn[] {
  if (l.conns === 4) return ["f1", "f2", "p1", "p2"];
  if (l.conns === 3) return l.twoOn === "panel" ? ["f1", "p1", "p2"] : ["f1", "f2", "p1"];
  return ["f1", "p1"];
}

/** The terminals on a level, by element id, field side first: each number once. */
export const levelNumbers = (l: Pick<TermLevel, "on">): string[] => [...new Set((["f1", "f2", "p1", "p2"] as TermConn[]).map((c) => l.on?.[c]).filter((x): x is string => !!x))];

/**
 * The number a level's one marker says (v0.9 E483, ruled 25 Dec 2026, 20:22): of a ring of numbers on it (v0.9 E401),
 * the first along the strip, by sheet then left to right, the one its wires take (NU-5), never the numbers joined; its
 * only one otherwise. A ring on a supply is its supply's number on every connection, so its marker is that.
 */
export function levelLead(project: Project, l: Pick<TermLevel, "on">): string | undefined {
  const ids = levelNumbers(l);
  if (ids.length < 2) return ids[0];
  let best: { id: string; page: number; x: number; y: number } | undefined;
  for (const id of ids) {
    const at = locatedById(project, id);
    if (!at) continue;
    const it = { id, page: at.page.number, x: at.el.pos[0], y: at.el.pos[1] };
    if (!best || it.page < best.page || (it.page === best.page && (it.x < best.x || (it.x === best.x && it.y < best.y)))) best = it;
  }
  return best?.id ?? ids[0];
}

/** A block's terminals in Draft (v0.9 E553): those its numbers are, in the order the drawing holds them. */
export function blockTerminals(project: Pick<Project, "pages">, b: Pick<TermBlock, "levels">): Element[] {
  const ids = new Set(b.levels.flatMap((l) => levelNumbers(l)));
  return project.pages.flatMap((pg) => pg.elements.filter((e) => ids.has(e.id)));
}

/**
 * A block's notes for the builder (v0.9 E484): those its numbers' terminals carry in Draft, each said once however many
 * of its terminals carry it, in the order the drawing holds them; a block with no terminal of Draft's, its own (v0.9
 * E553: a spare's, what it's provision for, C5).
 */
export function blockBuilderNotes(project: Pick<Project, "pages">, b: Pick<TermBlock, "levels" | "builderNote">): string[] {
  const els = blockTerminals(project, b);
  if (!els.length) return b.builderNote?.trim() ? [b.builderNote.trim()] : [];
  const out: string[] = [];
  for (const e of els) {
    const t = String(e.params.builderNote ?? "").trim();
    if (t && !out.includes(t)) out.push(t);
  }
  return out;
}

/** How far a partition plate stands proud of the blocks either side, each end, mm (v0.9 E406). */
export const PARTITION_PROUD = 6;

/** One piece of a strip as built on its rail (v0.9 E397, E406), left to right: what it is, where, and how big. */
export interface BuiltPiece {
  kind: "bracket" | "plate" | "block" | "gap";
  /** Where it starts, mm along its rail from the rail's start. */
  at: number;
  /** Its length along the rail and its height across it, mm. */
  w: number;
  h: number;
  /** Where its middle is off its rail's, mm toward its panel side (E798): a block of three wires, further out on its side with two. */
  off?: number;
  /** A block's or a gap's, as held. */
  piece?: TermPiece;
  /** A block's number on its strip, 1 to n left to right (16:52); brackets, plates and gaps have none. */
  no?: number;
  /** A block's levels' functions, upper first; a plate's, the block it closes. */
  fns: TermFn[];
  /** A block's terminals, a level each, upper first: the first number on each, or none. */
  terminals: (Element | undefined)[];
  /** Its colour: a block's, a plate's that of the block to its left (C3); a bracket's none. */
  colour: string;
  /** Put in by itself (v0.9 E406): a bracket or a plate. */
  byItself?: true;
  /**
   * A partition plate (v0.9 E406, ruled 16:01 and 16:48): a plate where the run changes between mains and extra-low
   * voltage, in place of the end plate there, standing proud of the blocks; the bands either side, left to right.
   */
  partition?: { left: Band; right: Band };
}

/** A supply's voltage band, as a strip's partitions read it (BS 7671): low voltage, *mains*, or extra-low. */
export type Band = "lv" | "elv";

/** Each project's numbers' bands, worked out once for its wiring as it stands (a project's conductors change with it). */
const BANDS = new WeakMap<object, { sig: string; band: (id: string) => Band | undefined }>();

/**
 * A number's band (v0.9 E406): mains where its wire reaches a low-voltage supply, extra-low where it doesn't
 * (`conductorBand`); none for a terminal with no wire.
 */
export function numberBand(project: Project): (id: string) => Band | undefined {
  const sig = `${project.conductors.length}:${project.pages.length}`;
  const was = BANDS.get(project.conductors);
  if (was && was.sig === sig) return was.band;
  const wire = new Map<string, string>();
  for (const c of project.conductors) for (const [e] of c.terminals) if (!wire.has(e)) wire.set(e, c.id);
  let of: ((conductor: string) => Band) | undefined;
  const band = (id: string): Band | undefined => {
    const c = wire.get(id);
    if (!c) return undefined;
    of ??= conductorBand(project);
    return of(c);
  };
  BANDS.set(project.conductors, { sig, band });
  return band;
}

/**
 * A block's band (v0.9 E406): mains where any of its numbers is, else extra-low where it has one; none where it has no
 * number, or only on earth levels (an earth goes with the circuit it's beside, and makes no change).
 */
export function blockBand(b: Pick<TermBlock, "levels">, band: (id: string) => Band | undefined): Band | undefined {
  const bands = b.levels.filter((l) => l.fn !== "earth").flatMap((l) => levelNumbers(l).map(band));
  return bands.includes("lv") ? "lv" : bands.includes("elv") ? "elv" : undefined;
}

/**
 * A strip as built on its rail (v0.9 E397, E406): from `at`, an end bracket, then its blocks, an end plate wherever the
 * side profile changes (`blockProfile`: its length or how tall it stands, v0.9 E560; its width alone before) and at the
 * right end of each run, an end bracket; a gap closes one run and
 * starts the next. A run's length counts each block's width and the mounting tolerance (C4). **A partition plate**
 * goes wherever a run changes between mains and extra-low voltage (16:01), before the first block of the new band (a
 * block with no number, or an earth, between them changes nothing), in place of the end plate there: put in by itself
 * only, never by hand (16:48), and nowhere else.
 */
export function stripBuilt(project: Project, rs: RailStrip, els?: Map<string, Element>): BuiltPiece[] {
  const f = termFigures(project);
  const byId = els ?? new Map(project.pages.flatMap((pg) => (pg.ga ? [] : pg.elements.map((e) => [e.id, e] as const))));
  const out: BuiltPiece[] = [];
  let x = rs.at;
  let no = 0;
  const push = (p: Omit<BuiltPiece, "at">) => {
    out.push({ ...p, at: x });
    x += p.w;
  };
  const bracket = () => push({ kind: "bracket", w: f.bracket, h: 0, fns: [], terminals: [], colour: "", byItself: true });
  const blocks = rs.pieces;
  // Where a partition goes (16:01): after a block, where the next has a band and the last band in its run differs.
  const band = numberBand(project);
  const bands = blocks.map((p) => (p.kind === "block" ? blockBand(p, band) : undefined));
  const partitionAfter = new Map<number, { left: Band; right: Band }>();
  let last: Band | undefined;
  blocks.forEach((p, i) => {
    if (p.kind === "gap") return void (last = undefined);
    const next = blocks[i + 1];
    if (bands[i]) last = bands[i];
    const nb = next?.kind === "block" ? bands[i + 1] : undefined;
    if (last && nb && nb !== last) partitionAfter.set(i, { left: last, right: nb });
  });
  let open = false;
  blocks.forEach((p, i) => {
    if (p.kind === "gap") {
      if (open) bracket();
      open = false;
      push({ kind: "gap", w: Math.max(0, p.len), h: 0, piece: p, fns: [], terminals: [], colour: "" });
      return;
    }
    if (!open) bracket();
    open = true;
    const setup = blockSetup(project, rs.strip, p);
    const w = blockWidth(project, rs.strip, p) + f.tolerance;
    const h = blockHeight(project, rs.strip, p);
    const shift = blockOff(p);
    const off = shift ? { off: shift } : {};
    const fns = p.levels.map((l) => l.fn);
    // Each level's terminal its one marker's (v0.9 E483): a ring's first along the strip.
    push({ kind: "block", w, h, ...off, piece: p, no: ++no, fns, terminals: p.levels.map((l) => byId.get(levelLead(project, l) ?? "")), colour: setup.colour });
    const next = blocks[i + 1];
    const nextBlock = next?.kind === "block" ? next : undefined;
    // The block to the left dictates the plate to its right (C3): wherever the side profile changes (v0.9 E560, as ruled
    // 25 Dec 2026, 18:38: one wherever the next block's profile differs, erring on caution), and at a run's end. Neither
    // its width alone (a 2.5 mm² block beside a 4 mm² one of the same body) nor its colour is its profile: the next
    // block's body closes it.
    const changes = !nextBlock || blockProfile(project, rs.strip, nextBlock) !== blockProfile(project, rs.strip, p);
    const part = partitionAfter.get(i);
    // A partition stands proud of the blocks either side: as tall as the taller and a margin.
    if (part) push({ kind: "plate", w: f.partition, h: Math.max(h, nextBlock ? blockHeight(project, rs.strip, nextBlock) : 0) + 2 * PARTITION_PROUD, fns, terminals: [], colour: "", byItself: true, partition: part });
    else if (changes) push({ kind: "plate", w: f.plate, h, ...off, fns, terminals: [], colour: setup.colour, byItself: true });
  });
  if (open) bracket();
  return out;
}

/**
 * A strip's flash covers, as they're fitted (v0.9 E476, ruled 16:36 and 16:37: the one cover, ticked or not; no cover
 * across a group), a block each, each by its connection and size (procurement decides what fits: push-in covers differ by
 * size), by its generic name (nothing printed on it): *Flash cover, for 2.5 mm² push-in terminal blocks*.
 */
export function stripCovers(project: Project, rs: Pick<RailStrip, "pieces" | "strip">): { what: string; blocks: TermBlock[] }[] {
  const out = new Map<string, { what: string; blocks: TermBlock[] }>();
  for (const p of rs.pieces) {
    if (p.kind !== "block" || !p.flash) continue;
    const s = blockSetup(project, rs.strip, p);
    const what = `Flash cover, for ${sizeKey(termSize(s.size))} mm² ${s.connection === "screw" ? "screw" : "push-in"} terminal blocks`;
    const c = out.get(what) ?? { what, blocks: [] };
    c.blocks.push(p);
    out.set(what, c);
  }
  return [...out.values()];
}

/** A strip's length on its rail and its tallest piece, mm. */
export function builtExtent(pieces: BuiltPiece[]): { from: number; w: number; h: number } {
  if (!pieces.length) return { from: 0, w: 0, h: 0 };
  const from = pieces[0]!.at;
  const last = pieces[pieces.length - 1]!;
  return { from, w: Math.round((last.at + last.w - from) * 100) / 100, h: Math.max(0, ...pieces.map((p) => p.h + 2 * Math.abs(p.off ?? 0))) };
}

/** A strip on its rail on a layout (v0.9 E397): where it is on the page, mm, its pieces, and which way its rail runs. */
export interface PlacedStrip {
  page: Page;
  rail: GaItem;
  rs: RailStrip;
  pieces: BuiltPiece[];
  /** Its box on the page: along its rail from where it starts, its tallest block across it, centred on the rail. */
  x: number;
  y: number;
  w: number;
  h: number;
  upright: boolean;
}

/**
 * Every strip on every rail, or on one layout's, with its pieces as built and its box. Worked out once for a project that
 * won't change (v0.9 E839): the panel asked again at every step of a zoom. What's given is the caller's to read, not change.
 */
export function placedStrips(project: Project, page?: Page): PlacedStrip[] {
  if (!page) return projectMemo(project, project, "placedStrips", () => stripsOn(project, project.pages));
  // One of the project's own surfaces, or that one shown at another scale; one as it would be, its parts moved, isn't kept.
  const own = project.pages.find((p) => p === page || (p.id === page.id && p.gaItems === page.gaItems));
  if (!own) return stripsOn(project, [page]);
  const laid = projectMemo(project, own, "placedStrips", () => stripsOn(project, [own]));
  return own === page ? laid : laid.map((ps) => ({ ...ps, page }));
}

function stripsOn(project: Project, pages: Page[]): PlacedStrip[] {
  const out: PlacedStrip[] = [];
  const els = projectMemo(project, project, "drawnParts", () => new Map(project.pages.flatMap((pg) => (pg.ga ? [] : pg.elements.map((e) => [e.id, e] as const)))));
  for (const pg of pages)
    for (const rail of pg.gaItems ?? []) {
      if (rail.kind !== "rail" || !rail.strips?.length) continue;
      const upright = rail.upright === true;
      for (const rs of rail.strips) {
        const pieces = stripBuilt(project, rs, els);
        out.push({ page: pg, rail, rs, pieces, ...stripBox(rail, pieces), upright });
      }
    }
  return out;
}

/** A strip's box on its page from its rail and its pieces: along the rail from where it starts, centred across it. */
function stripBox(rail: GaItem, pieces: BuiltPiece[]): Pick<PlacedStrip, "x" | "y" | "w" | "h"> {
  const ext = builtExtent(pieces);
  const h = ext.h || 45;
  return rail.upright === true ? { x: rail.x + rail.w / 2 - h / 2, y: rail.y + ext.from, w: h, h: ext.w } : { x: rail.x + ext.from, y: rail.y + rail.h / 2 - h / 2, w: ext.w, h };
}

/**
 * A placed strip as it would be on `rail` from `at` along it (v0.9 E461): drawn where it's going while it's dragged to
 * another rail, or off its own (a rail moved with the pointer, standing for none).
 */
export function stripOnto(ps: PlacedStrip, rail: GaItem, at: number): PlacedStrip {
  const d = at - (ps.rs.at ?? 0);
  const pieces = ps.pieces.map((q) => ({ ...q, at: q.at + d }));
  return { ...ps, rail, rs: { ...ps.rs, at }, pieces, ...stripBox(rail, pieces), upright: rail.upright === true };
}

/**
 * A rail a dragged strip may go onto (v0.9 E461): on its own surface or, since v0.9 E546, another on Panel's canvas,
 * `off` taking the dragged strip's surface's mm to the rail's surface's.
 */
export interface DropRail {
  page: string;
  rail: GaItem;
  off: [number, number];
  name: string;
}
/** Where a strip dragged on Panel's canvas goes: onto another rail at `at` (`fits`, as long as the rail at most), off any rail, or (null) along its own. */
export type StripDrop = { onto: DropRail; at: number; fits: boolean } | { off: true } | null;
/** Over a rail, or beside it by as much as a strip stands off it, counts as on it (v0.9 E461), mm. */
const ON_RAIL = 15;
/** Further across its own rail than a strip stands off it, and some, is off it (v0.9 E461), mm. */
const OFF_RAIL = 30;

/**
 * Where a strip being dragged on Panel's canvas goes (v0.9 E461; v0.9 E546). Its own line is read, the pointer less
 * where it was grabbed across its rail (`grab.across`), as its body is drawn: over another rail, or beside it by as much
 * as a strip stands off it, onto that rail, its start there as dropped (the pointer less `grab.along`), kept on it, and
 * `fits` where it's no longer than the rail; well clear of its own rail, off; else (null) along its own. The pointer
 * alone was read (v0.9 E461), so a strip grabbed off its middle, its body over another rail, came off.
 */
export function stripDrop(rails: readonly DropRail[], own: GaItem, grab: { along: number; across: number }, length: number, mm: readonly [number, number], snap: (v: number) => number = (v) => v): StripDrop {
  const line: [number, number] = own.upright ? [mm[0] - grab.across, mm[1]] : [mm[0], mm[1] - grab.across];
  for (const d of rails) {
    const r = d.rail;
    const [x, y] = [line[0] + d.off[0], line[1] + d.off[1]];
    const over = r.upright ? x >= r.x - ON_RAIL && x <= r.x + r.w + ON_RAIL && y >= r.y && y <= r.y + r.h : x >= r.x && x <= r.x + r.w && y >= r.y - ON_RAIL && y <= r.y + r.h + ON_RAIL;
    if (!over) continue;
    const len = r.upright ? r.h : r.w;
    const along = snap((r.upright ? y - r.y : x - r.x) - grab.along);
    return { onto: d, at: Math.round(Math.max(0, Math.min(Math.max(0, len - length), along)) * 10) / 10, fits: length <= len + 0.05 };
  }
  const away = own.upright ? Math.abs(line[0] - (own.x + own.w / 2)) > own.w / 2 + OFF_RAIL : Math.abs(line[1] - (own.y + own.h / 2)) > own.h / 2 + OFF_RAIL;
  return away ? { off: true } : null;
}

const ITEM_STRIP = new WeakMap<GaItem, PlacedStrip>();

/**
 * A placed strip as an item on its layout (v0.9 E397), for what reads a layout's items as parts: the pack's fitting steps
 * and the 3D view. Never held: its id is `strip:<rail>:<strip>`, its box the strip's, and `placedStripOf` gives it back.
 */
export function stripItem(ps: PlacedStrip): GaItem {
  const it: GaItem = { id: `strip:${ps.rail.id}:${ps.rs.strip}`, kind: "device", x: ps.x, y: ps.y, w: ps.w, h: ps.h, ...(ps.upright ? { upright: true as const } : {}) };
  ITEM_STRIP.set(it, ps);
  return it;
}

/** The placed strip a `stripItem` stands for; none for any other item. */
export const placedStripOf = (it: GaItem): PlacedStrip | undefined => ITEM_STRIP.get(it);

/** A strip's numbers on its rail, by their terminals' element ids, in rail order. */
export const placedNumbers = (ps: Pick<PlacedStrip, "rs">): string[] => [...new Set(ps.rs.pieces.flatMap((p) => (p.kind === "block" ? p.levels.flatMap((l) => levelNumbers(l)) : [])))];

/** Where a number sits on its strip (v0.9 E401): its rail, the block and level it's on, and the connection. */
export interface NumberSeat {
  page: Page;
  rail: GaItem;
  rs: RailStrip;
  block: TermBlock;
  /** The block's number on its strip, 1 to n. */
  no: number;
  level: number;
  conn: TermConn;
}

/** Where each number is placed on a strip, by its terminal's element id: its first connection, field side first. */
export function numberSeats(project: Project): Map<string, NumberSeat> {
  const out = new Map<string, NumberSeat>();
  for (const page of project.pages)
    for (const rail of page.gaItems ?? [])
      for (const rs of rail.strips ?? []) {
        let no = 0;
        for (const p of rs.pieces) {
          if (p.kind !== "block") continue;
          no++;
          p.levels.forEach((l, level) => {
            for (const conn of ["f1", "f2", "p1", "p2"] as TermConn[]) {
              const id = l.on?.[conn];
              if (id && !out.has(id)) out.set(id, { page, rail, rs, block: p, no, level, conn });
            }
          });
        }
      }
  return out;
}

/** A strip's blocks on a rail, in rail order, each with its number 1 to n. */
export const stripBlocks = (rs: Pick<RailStrip, "pieces">): TermBlock[] => rs.pieces.filter((p): p is TermBlock => p.kind === "block");

/** The blocks a jumper bridges, in rail order, and those it passes with its tooth out (v0.9 E402). */
export function jumperSpan(rs: Pick<RailStrip, "pieces">, j: Pick<StripJumper, "from" | "to" | "out">): { blocks: TermBlock[]; bridged: TermBlock[] } {
  const bs = stripBlocks(rs);
  const a = bs.findIndex((b) => b.id === j.from);
  const b = bs.findIndex((x) => x.id === j.to);
  if (a < 0 || b < 0) return { blocks: [], bridged: [] };
  const blocks = bs.slice(Math.min(a, b), Math.max(a, b) + 1);
  const out = new Set(j.out ?? []);
  return { blocks, bridged: blocks.filter((x) => !out.has(x.id)) };
}

/**
 * A jumper's name on the bill and in the pack (v0.9 E402): by its ways, its positions named where a tooth's out (*Jumper,
 * 4 way, tooth out at 2*), or by its ways alone, a ready-made bridge.
 */
export function jumperName(rs: Pick<RailStrip, "pieces">, j: Pick<StripJumper, "from" | "to" | "out">): string {
  const { blocks } = jumperSpan(rs, j);
  const at = blocks.flatMap((b, i) => ((j.out ?? []).includes(b.id) ? [i + 1] : []));
  const said = at.length > 1 ? `${at.slice(0, -1).join(", ")} and ${at.at(-1)}` : String(at[0] ?? "");
  return `Jumper, ${blocks.length} way${at.length ? `, ${at.length === 1 ? "tooth" : "teeth"} out at ${said}` : ""}`;
}

/** A line of a strip's bill of materials (v0.9 E397, V19): a block by its setup and generic name, or a bracket, plate or jumper. */
export interface StripBomLine {
  what: string;
  n: number;
  /** A block's: the project's own part number (V19), where it's given. */
  part?: string;
  /** A block's colour code, where it isn't beige. */
  colour?: string;
  /** A block's short code (v0.9 E490): the terminal blocks schedule's (v0.9 E564), the bill's no more (v0.9 E565). */
  code?: string;
  /**
   * A block's full name (v0.9 E565, as drafted), as its *In full* and the pack say it (`blockWords`, v0.9 E478, E491): its
   * family, what it is, its size and its colour, beige too: *Push-in, feed-through, 4 mm², beige*. The bill names a block
   * by it.
   */
  words?: string;
}

/**
 * What a strip on a rail is made of, counted (v0.9 E397): blocks by setup (their generic name, part number and colour),
 * brackets, plates by colour, partition plates (v0.9 E406), jumpers by ways, and flash covers (v0.9 E408, E476: one a
 * block that has one, a line a connection and size); since v0.9
 * E411 its markers too, one a level of every block (C3) by its block's width, its name on each end bracket where it
 * shows it as a group marker (v0.9 E405); no fuse holder since v0.9 E574 (a fused block's holder is part of it, its
 * fuse a line of the bill's own). Exotic isn't marked (V24): the bill doesn't present what can't be guaranteed.
 */
export function stripBom(project: Project, rs: RailStrip, pieces: BuiltPiece[]): StripBomLine[] {
  const f = termFigures(project);
  const group = stripSettingsOf(project, rs.strip).group;
  const m = new Map<string, StripBomLine>();
  const add = (key: string, line: Omit<StripBomLine, "n">, n = 1) => {
    const l = m.get(key) ?? { ...line, n: 0 };
    l.n += n;
    m.set(key, l);
  };
  // The block an end plate closes: the one before it (C3: the block to the left dictates the plate to its right).
  let closes: { b: TermBlock; s: ReturnType<typeof blockSetup> } | undefined;
  for (const p of pieces) {
    if (p.kind === "block" && p.piece?.kind === "block") {
      const b = p.piece;
      const s = blockSetup(project, rs.strip, b);
      closes = { b, s };
      const name = blockName(b, s.connection, s.size);
      // Its short code (v0.9 E490), for the terminal blocks schedule (v0.9 E564), and its full name for the bill (v0.9 E565).
      add(`block:${name}:${b.part ?? ""}:${s.colour}`, { what: name, code: blockCode(b, s), words: blockWords(b, s), ...(b.part ? { part: b.part } : {}), ...(s.colour !== "Be" ? { colour: s.colour } : {}) });
      // Its markers, one a level, blank where it has no number (C3), by the block's width: the marker's pitch (v0.9 E411);
      // none on a block whose markers are off, an earth's to start (v0.9 E449).
      const pitch = blockWidth(project, rs.strip, b);
      // Two a level where its strip's markers are on both sides (v0.9 E556): one at each end.
      if (blockMarked(b)) add(`marker:${pitch}`, { what: `Terminal marker, ${pitch} mm` }, b.levels.length * markerEnds(stripSettingsOf(project, rs.strip).markers));
      // No fuse holder since v0.9 E574: a fused block's holder is the block's, in its name; its fuse is a line of its own.
    } else if (p.kind === "bracket") {
      add("bracket", { what: `End bracket, ${f.bracket} mm` });
      // Its name on each end bracket where the strip shows it (v0.9 E405, E411): a group marker, counted apart.
      if (group) add("group", { what: `Group marker, ${f.bracket} mm` });
    }
    else if (p.kind === "plate" && p.partition) add("partition", { what: `Partition plate, ${f.partition} mm` });
    // Named by the block it closes, in its words, colour and all (v0.9 E575, ruled 27 Dec 2026, 08:43): its width said
    // nothing of which plate to get (*End plate, 1.5 mm*, by its colour, before).
    else if (p.kind === "plate") {
      const what = endPlateWords(closes);
      add(`plate:${what}`, { what, words: what });
    }
  }
  for (const j of rs.jumpers ?? []) add(`jumper:${jumperName(rs, j)}`, { what: jumperName(rs, j) });
  // Its flash covers by their generic names, a line a connection and size (v0.9 E476).
  for (const c of stripCovers(project, rs)) add(`cover:${c.what}`, { what: c.what }, c.blocks.length);
  return [...m.values()];
}

/**
 * An end plate's words (v0.9 E575): for the block it closes, the one before it, in that block's words (*End plate for
 * push-in, feed-through, 2.5 mm², beige*), so it's picked up with what it's for.
 */
export function endPlateWords(closes: { b: TermBlock; s: Pick<ReturnType<typeof blockSetup>, "connection" | "size" | "colour"> } | undefined): string {
  if (!closes) return "End plate";
  const w = blockWords(closes.b, closes.s);
  return `End plate for ${w.charAt(0).toLowerCase()}${w.slice(1)}`;
}

/** A block's stack in plain words, upper first: *Fused / Feed-through*. */
export const stackWords = (fns: readonly TermFn[]): string => fns.map((f) => FN_WORDS[f]).join(" / ");
