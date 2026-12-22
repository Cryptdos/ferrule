/**
 * Terminal strips built from terminal devices (v0.8 E316). Draft owns which terminals a strip has, their numbers, their
 * order and what each is (plain, fused, disconnect, earth: `params.function`); a terminal's device says what it's made
 * of (its width, height, conductor size and *Levels*), and the strip's own setup says what sits round them (end clamps,
 * marker carriers, end plates), each a tick that starts off (R9). Worked out here: the strip as it's built, left to
 * right, for the window, Layout's length, the bill of materials, Check and the terminal markers (E317). Nothing stored
 * but the ticks and the devices.
 */
import type { Element, Project } from "./model";
import type { ProjectDevice } from "./devices";

/** What sits round a strip (v0.8 E316): each off to start; each with a device of its own, or none. */
export interface StripSetup {
  /** End clamps: at the left, the right or both. */
  clamps?: "left" | "right" | "both";
  clampDevice?: string;
  /** Marker carriers, reading the strip's tag: at the left, the right or both. */
  carrier?: "left" | "right" | "both";
  carrierDevice?: string;
  /**
   * An end plate wherever the profile changes, between two blocks that differ in width or height (v0.9 E344; where one
   * terminal device gave way to another, before), and closing the strip's open side.
   */
  plates?: true;
  plateDevice?: string;
  /** The end plates taken off by hand (v0.9 E344), each by the first terminal of the block it follows: off till put back. */
  platesOff?: string[];
}

/** Whether an end plate goes after a block (v0.9 E344): where the next block differs from it in width or height, and after the last. */
export const plateAfter = (a: Pick<StripPiece, "w" | "h">, b: Pick<StripPiece, "w" | "h"> | null): boolean => !b || Math.abs(a.w - b.w) > 0.05 || Math.abs(a.h - b.h) > 0.05;

/** With no device: a clamp's and a carrier's width, and an end plate's, to start (ruled as drafted, 11 Dec 2026). */
export const STRIP_PART_W = { clamp: 8, carrier: 8, plate: 1.5 } as const;
/** Each as the panel's rules of thumb have it (v0.9 E206): what the strip's laid out to, so what's to be bought. */
export function stripPartW(project: Pick<Project, "layoutRules">): { clamp: number; carrier: number; plate: number } {
  const r = project.layoutRules ?? {};
  return { clamp: r.clampW ?? STRIP_PART_W.clamp, carrier: r.carrierW ?? STRIP_PART_W.carrier, plate: r.plateW ?? STRIP_PART_W.plate };
}

/** Whether a piece shows the strip's own marker, its tag: a marker carrier, or an end clamp that holds it (v0.9 E179). */
export const holdsTag = (p: Pick<StripPiece, "kind" | "device">): boolean => p.kind === "carrier" || (p.kind === "clamp" && p.device?.holdsMarker === true);

/** What a terminal device suits, by what the terminal is drawn as. */
export function terminalSuits(el: Pick<Element, "params">): "terminal" | "fuseTerminal" | "disconnectTerminal" | "earthTerminal" {
  const fn = String(el.params.function ?? "plain");
  return fn === "fuse" ? "fuseTerminal" : fn === "disconnect" ? "disconnectTerminal" : fn === "earth" ? "earthTerminal" : "terminal";
}

/** A terminal device's levels (1 unless it says 2 or 3). */
export const levelsOf = (d: { levels?: number } | undefined): number => (d?.levels === 2 || d?.levels === 3 ? d.levels : 1);

/** What a terminal is drawn as, and a terminal device suits: feed-through, fused, disconnect or earth. */
export const TERMINAL_KINDS = ["terminal", "fuseTerminal", "disconnectTerminal", "earthTerminal"];
/** Each, short, as a level or a pill says it. */
export const TERMINAL_KIND_SHORT: Record<string, string> = { terminal: "Feed-through", fuseTerminal: "Fused", disconnectTerminal: "Disconnect", earthTerminal: "Earth" };

/**
 * Each level's kind on a terminal device (v0.9 E103), upper first: what the terminal on it must be. Its *Suits* is its
 * upper level's (its only one's); those under it are the same unless it says (`below`).
 */
export function levelKinds(d: { kind?: string; levels?: number; below?: string[] }): string[] {
  const n = levelsOf(d);
  return Array.from({ length: n }, (_, i) => (i ? (d.below?.[i - 1] ?? d.kind ?? "") : (d.kind ?? "")));
}
/** `below` as it's kept: a kind for each level under the upper one, or nothing where they're all the upper's. */
export function tidyBelow(d: { kind?: string; levels?: number }, below: unknown): string[] | undefined {
  const n = levelsOf(d) - 1;
  if (n < 1 || !TERMINAL_KINDS.includes(d.kind ?? "") || !Array.isArray(below)) return undefined;
  const out = Array.from({ length: n }, (_, i) => (TERMINAL_KINDS.includes(String(below[i])) ? String(below[i]) : d.kind!));
  return out.some((k) => k !== d.kind) ? out : undefined;
}

/** A level's name on a block of two or three: *Upper*, *Middle*, *Lower*. */
export const levelName = (levels: number, n: number): string => (n === 0 ? "Upper" : n === levels - 1 ? "Lower" : "Middle");

const nat = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true });

/**
 * A strip's terminals in the order it's built in: by sheet, then across the sheet, as Layout places them (v0.3 §2).
 * Only the panel's (not field terminals).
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

/** Every strip in the project, by name. */
export function stripNames(project: Project): string[] {
  const s = new Set<string>();
  for (const pg of project.pages) for (const el of pg.ga ? [] : pg.elements) if (el.symbol === "terminal" && el.zone !== "external") s.add(String(el.params.strip ?? "X1"));
  return [...s].sort(nat);
}

/** One piece of a strip as built, left to right. */
export interface StripPiece {
  kind: "clamp" | "carrier" | "plate" | "block";
  /** A block's terminals, upper level first; empty for the rest. */
  terminals: Element[];
  device?: ProjectDevice;
  levels: number;
  /** A level a block of two or three has nothing on (Check says so). */
  spare: number;
  w: number;
  h: number;
  /** An end plate's: the first terminal of the block it follows (v0.9 E344), by which it's taken off and put back. */
  after?: string;
}

const byId = (project: Project, id: string | undefined) => (id ? project.devices?.find((d) => d.id === id) : undefined);

/**
 * A strip as built (v0.8 E316): the left clamp and carrier, then its terminals, a device of n levels taking n that
 * follow each other on it (upper first), an end plate where the blocks either side differ in width or height and after
 * the last (v0.9 E344; where one device gave way to another, before), but those taken off by hand, then the right
 * carrier and clamp. `size(el)` is a terminal's size with no device (the built-in one for its kind). `terms`, where given, is
 * one part of a strip split on Layout: each part is a run of its own on its rail, and takes the strip's ends and
 * markers.
 */
export function stripPieces(project: Project, strip: string, size: (el: Element) => { w: number; h: number }, terms?: Element[]): StripPiece[] {
  const setup = project.strips?.[strip] ?? {};
  const widths = stripPartW(project);
  const out: StripPiece[] = [];
  const part = (kind: "clamp" | "carrier" | "plate", device: string | undefined, after?: string) => {
    const d = byId(project, device);
    out.push({ kind, terminals: [], ...(d ? { device: d } : {}), levels: 1, spare: 0, w: d?.w ?? widths[kind], h: d?.h ?? 0, ...(after ? { after } : {}) });
  };
  const at = (side: "left" | "right", v: StripSetup["clamps"]) => v === side || v === "both";
  if (at("left", setup.clamps)) part("clamp", setup.clampDevice);
  if (at("left", setup.carrier)) part("carrier", setup.carrierDevice);
  const ts = terms ?? stripTerminals(project, strip);
  const blocks: StripPiece[] = [];
  for (let i = 0; i < ts.length; ) {
    const d = byId(project, ts[i]!.device);
    const n = levelsOf(d);
    const block: Element[] = [ts[i]!];
    while (block.length < n && i + block.length < ts.length && ts[i + block.length]!.device === ts[i]!.device) block.push(ts[i + block.length]!);
    const own = d ? { w: d.w, h: d.h } : size(ts[i]!);
    blocks.push({ kind: "block", terminals: block, ...(d ? { device: d } : {}), levels: n, spare: n - block.length, w: own.w, h: own.h });
    i += block.length;
  }
  // An end plate after a block where the next differs from it in width or height, and after the last (v0.9 E344), but
  // one taken off by hand.
  const off = new Set(setup.platesOff ?? []);
  blocks.forEach((b, k) => {
    out.push(b);
    const key = b.terminals[0]!.id;
    if (setup.plates && plateAfter(b, blocks[k + 1] ?? null) && !off.has(key)) part("plate", setup.plateDevice, key);
  });
  if (at("right", setup.carrier)) part("carrier", setup.carrierDevice);
  if (at("right", setup.clamps)) part("clamp", setup.clampDevice);
  return out;
}

/**
 * The end plates taken off a strip by hand that would otherwise go there (v0.9 E344): each after the block at `after`
 * among `pieces`, and its key, to put it back. A key whose block no longer takes a plate is passed over.
 */
export function stripPlatesOff(project: Project, strip: string, pieces: StripPiece[]): { after: number; key: string }[] {
  const setup = project.strips?.[strip] ?? {};
  if (!setup.plates || !setup.platesOff?.length) return [];
  const off = new Set(setup.platesOff);
  const blocks = pieces.flatMap((p, i) => (p.kind === "block" ? [{ p, i }] : []));
  return blocks.flatMap(({ p, i }, k) => {
    const key = p.terminals[0]!.id;
    return off.has(key) && plateAfter(p, blocks[k + 1]?.p ?? null) ? [{ after: i, key }] : [];
  });
}

/** A strip's worked-out length and tallest height (v0.8 E316), mm: what Layout draws. */
export function stripExtent(pieces: StripPiece[]): { w: number; h: number } {
  const w = pieces.reduce((a, p) => a + p.w, 0);
  const h = Math.max(0, ...pieces.map((p) => p.h));
  return { w: Math.round(w * 10) / 10, h };
}

/** The devices a strip uses (v0.8 E316): each block's, and its clamps', carriers' and plates', counted. */
export function stripDeviceCounts(pieces: StripPiece[]): Map<string, { device: ProjectDevice; n: number }> {
  const m = new Map<string, { device: ProjectDevice; n: number }>();
  for (const p of pieces) if (p.device) m.set(p.device.id, { device: p.device, n: (m.get(p.device.id)?.n ?? 0) + 1 });
  return m;
}

/** A terminal by its kind as a sentence has it, a level by its kind, and its *Type* in Draft. */
const KIND_IS: Record<string, string> = { terminal: "an ordinary terminal", fuseTerminal: "a fused terminal", disconnectTerminal: "a disconnect terminal", earthTerminal: "an earth terminal" };
const LEVEL_IS: Record<string, string> = { terminal: "a feed-through", fuseTerminal: "fused", disconnectTerminal: "a disconnect", earthTerminal: "an earth" };
const DRAFT_TYPE: Record<string, string> = { terminal: "Terminal", fuseTerminal: "Fused terminal", disconnectTerminal: "Disconnect (knife) terminal", earthTerminal: "Earth terminal" };
/** Why, and what would make it suit (v0.9 E178). */
const mismatch = (who: string, is: string, wants: string, what: string) => `${who} is ${KIND_IS[is]} and ${what}: set ${who} to ${DRAFT_TYPE[wants]} in Draft, or use another device`;

/**
 * Why a terminal device can't be given to these terminals, and what to do about it (v0.9 E178), or "" where it can: one
 * of one kind suits terminals of that kind; one of levels of different kinds (v0.9 E103), each terminal on a level of
 * its own kind.
 */
export function terminalDeviceProblem(project: Project, dev: ProjectDevice, ids: ReadonlySet<string>, tag: (el: Element) => string): string {
  if (dev.below) return levelProblem(project, dev, ids, tag);
  if (!dev.kind) return "";
  const el = project.pages.flatMap((pg) => (pg.ga ? [] : pg.elements)).find((e) => ids.has(e.id) && terminalSuits(e) !== dev.kind);
  return el ? mismatch(tag(el), terminalSuits(el), dev.kind, `this device is for ${KIND_IS[dev.kind] ?? "something else"}`) : "";
}

/**
 * Why a device of levels of different kinds (v0.9 E103) can't be given to these terminals, or "" where it can: each
 * would be on a level of its own kind, as the strip would then be built.
 */
export function levelProblem(project: Project, dev: ProjectDevice, ids: ReadonlySet<string>, tag: (el: Element) => string): string {
  if (!dev.below) return "";
  const strips = new Set(project.pages.flatMap((pg) => (pg.ga ? [] : pg.elements)).filter((e) => ids.has(e.id)).map((e) => String(e.params.strip ?? "X1")));
  const kinds = levelKinds(dev);
  for (const strip of strips) {
    const terms = stripTerminals(project, strip).map((e) => (ids.has(e.id) ? { ...e, device: dev.id } : e));
    for (const p of stripPieces(project, strip, () => ({ w: 0, h: 0 }), terms)) {
      if (p.device?.id !== dev.id) continue;
      const n = p.terminals.findIndex((e, k) => terminalSuits(e) !== kinds[k]);
      const e = p.terminals[n];
      if (e && ids.has(e.id)) return mismatch(tag(e), terminalSuits(e), kinds[n]!, `this device's ${levelName(p.levels, n).toLowerCase()} level is ${LEVEL_IS[kinds[n]!]}`);
    }
  }
  return "";
}

/** One row of a strip's window (v0.8 E316): a run of blocks alike, a block of levels, or an end, a marker or a plate. */
export interface StripRow {
  kind: StripPiece["kind"];
  /** Its terminals, by their numbers: *1 – 5*, *6 over 7*, *PE, PE*; an end, a marker or a plate: none. */
  label: string;
  /** What it is with no device: *Terminal*, *Fused terminal*, *End clamp*… */
  what: string;
  /** The terminals it holds, in order: what *Change device to…* gives a device to. */
  ids: string[];
  device?: ProjectDevice;
  /** Each block's width (mm). */
  w: number;
  levels: number;
  /** Levels its last block leaves spare. */
  spare: number;
  /** The sheets its terminals are drawn on. */
  sheets: number[];
  /** Where in `stripPieces` its pieces start, and how many. */
  from: number;
  count: number;
  /** An end plate's: the first terminal of the block it follows (v0.9 E344). */
  after?: string;
}

const PART_NAMES = { clamp: "End clamp", carrier: "Marker carrier", plate: "End plate" } as const;
export const TERMINAL_NAMES: Record<string, string> = { terminal: "Terminal", fuseTerminal: "Fused terminal", disconnectTerminal: "Disconnect terminal", earthTerminal: "Earth terminal" };

/** What a piece is, named with no device: an end, a marker, a plate, or the kind of terminal its first is. */
export function pieceWhat(p: StripPiece): string {
  return p.kind === "block" ? TERMINAL_NAMES[terminalSuits(p.terminals[0]!)]! : PART_NAMES[p.kind];
}

/**
 * A strip's window lists it as it's built (v0.8 E316): blocks of one level next to each other with the same device
 * (or none, the same kind) as one row, *1 – 5*; a block of levels a row each, *6 over 7*; each end, marker and plate a
 * row of its own. `tag` gives a terminal's number, `sheetOf` the sheet it's drawn on.
 */
export function stripRows(pieces: StripPiece[], tag: (el: Element) => string, sheetOf: (el: Element) => number): StripRow[] {
  const out: StripRow[] = [];
  pieces.forEach((p, i) => {
    const what = pieceWhat(p);
    const last = out[out.length - 1];
    const same = last && p.kind === "block" && last.kind === "block" && p.levels === 1 && last.levels === 1 && (last.device?.id ?? "") === (p.device?.id ?? "") && last.what === what && last.w === p.w;
    const tags = p.terminals.map(tag);
    if (same) {
      last.ids.push(...p.terminals.map((e) => e.id));
      last.count++;
      for (const s of p.terminals.map(sheetOf)) if (!last.sheets.includes(s)) last.sheets.push(s);
      (last as StripRow & { tags: string[] }).tags.push(...tags);
      return;
    }
    const row: StripRow & { tags: string[] } = { kind: p.kind, label: "", what, ids: p.terminals.map((e) => e.id), ...(p.device ? { device: p.device } : {}), w: p.w, levels: p.levels, spare: p.spare, sheets: [...new Set(p.terminals.map(sheetOf))], from: i, count: 1, tags };
    out.push(row);
  });
  for (const r of out as (StripRow & { tags: string[] })[]) {
    const t = r.tags;
    r.label = r.kind !== "block" ? "—" : r.levels > 1 ? t.join(" over ") : t.length === 1 ? t[0]! : t.every((x) => /^\d+$/.test(x)) && t.every((x, k) => k === 0 || Number(x) === Number(t[k - 1]) + 1) ? `${t[0]} – ${t[t.length - 1]}` : t.join(", ");
    r.sheets.sort((a, b) => a - b);
    delete (r as { tags?: string[] }).tags;
  }
  return out;
}

/**
 * The strip window's rows (v0.9 E101): a row a piece, so each terminal is picked and changed by itself; a block of
 * levels one row, its tags upper first (*25-51 / 25-53*), a level with nothing on it *spare*.
 */
export function stripPieceRows(pieces: StripPiece[], tag: (el: Element) => string, sheetOf: (el: Element) => number): StripRow[] {
  return pieces.map((p, i) => ({
    kind: p.kind,
    label: p.kind === "block" ? p.terminals.map(tag).join(" / ") : "—",
    what: pieceWhat(p),
    ids: p.terminals.map((e) => e.id),
    ...(p.device ? { device: p.device } : {}),
    w: p.w,
    levels: p.levels,
    spare: p.spare,
    sheets: [...new Set(p.terminals.map(sheetOf))],
    from: i,
    count: 1,
    ...(p.after ? { after: p.after } : {}),
  }));
}

/** A line of a strip's bill of materials (v0.8 E316): a device and how many, or what has none and how many. */
export interface StripBomLine {
  device?: ProjectDevice;
  /** With no device: what it is (*Fused terminal*, *End plate*). */
  what: string;
  n: number;
  /** A terminal with no device: counted a terminal each, as the bill of materials always has. */
  terminals: boolean;
  /** An end clamp, an end plate or a marker carrier with no device: the width it was laid out to, mm (v0.9 E206). */
  w?: number;
  /** A terminal's: what its first upper terminal suits, for its colour (v0.9 E273). */
  suits?: string;
}
/** What has no device as a list says it: an end, a plate or a carrier with its width, so what's bought is what was laid out: *End clamp, 8 mm*. */
export const bomWhat = (l: Pick<StripBomLine, "what" | "w">): string => (l.w === undefined ? l.what : `${l.what}, ${Math.round(l.w * 10) / 10} mm`);

/** What a strip is made of, counted (v0.8 E316): each device once a block, plate, clamp or carrier; each terminal with none. */
export function stripBom(pieces: StripPiece[]): StripBomLine[] {
  const m = new Map<string, StripBomLine>();
  for (const p of pieces) {
    const what = pieceWhat(p);
    const key = p.device ? `dev:${p.device.id}` : `gen:${what}`;
    const n = p.device ? 1 : p.kind === "block" ? p.terminals.length : 1;
    const line = m.get(key) ?? { ...(p.device ? { device: p.device } : {}), what, n: 0, terminals: !p.device && p.kind === "block", ...(!p.device && p.kind !== "block" ? { w: p.w } : {}), ...(p.kind === "block" && p.terminals[0] ? { suits: terminalSuits(p.terminals[0]) } : {}) };
    line.n += n;
    m.set(key, line);
  }
  return [...m.values()];
}

/** What Check says of a strip (v0.8 E316): blocks with a level spare, terminals whose device doesn't suit them, ends and markers with no device. */
export function stripFindings(pieces: StripPiece[]): { spare: StripPiece[]; unsuited: Element[]; bare: StripPiece[] } {
  const spare = pieces.filter((p) => p.kind === "block" && p.spare > 0);
  const unsuited = pieces.flatMap((p) => (p.kind === "block" && p.device?.kind ? p.terminals.filter((e, n) => terminalSuits(e) !== levelKinds(p.device!)[n]) : []));
  const bare = pieces.filter((p) => p.kind !== "block" && !p.device);
  return { spare, unsuited, bare };
}
