/**
 * The rules of thumb's terminal table (v0.9 E399), from the sweep (the review's §5.6): generic figures for terminal
 * blocks by their size, connection and levels, the common stacks each connection comes in, where a jumper can go on
 * each, and the marks a stack takes. Read from a maker's catalogue and written generically: no maker's name, code or
 * price (R45). The figures can be typed over in *Rules of thumb* (V3), as the other rules are; the stacks are read only.
 *
 * Sizes are 2.5 to 35 mm² (V22): 1.5 mm² is out of scope, and above 35 mm² a wire goes to its breaker. A block takes
 * its named size ferruled; bare is usually a size up, shown and not relied on. No rated current is held (maker data).
 */
import type { Project, TermConnection, TermFn } from "./model";
import { projectMemo } from "./elementindex";

/** The sizes a block comes in, mm² (V22). */
export const TERM_SIZES = [2.5, 4, 6, 10, 16, 35] as const;
export type TermSize = (typeof TERM_SIZES)[number];

/** A block's height by its levels, and with a switchable level (a fuse or a disconnect): `1s`, `2s`. */
export const HEIGHT_KEYS = ["1", "2", "3", "1s", "2s"] as const;
export type HeightKey = (typeof HEIGHT_KEYS)[number];

/** The figures a strip's laid out to (v0.9 E399), mm, each typed over in *Rules of thumb*. */
export interface TermFigures {
  /** A block's width by its connection and size (09:57: 2.5 mm² push-in is 5.1, the middle of 5.0 to 5.2). */
  width: Record<TermConnection, Record<string, number>>;
  /** A block with a fused level, where its body differs (push-in 6 mm² is 8; a screw 4 or 6 mm² one 8). */
  fusedWidth: Record<TermConnection, Record<string, number>>;
  /** A block's height across the rail by its connection and its levels, and with a switchable level. */
  height: Record<TermConnection, Record<HeightKey, number>>;
  /** An end bracket (10:28), an end plate and a partition plate. */
  bracket: number;
  plate: number;
  partition: number;
  /** Mounting tolerance a block (C4): a run's length counts each block's width and this. */
  tolerance: number;
  /** Which side a strip's markers go to start (10:19), or both (v0.9 E556: each level marked at both its ends). */
  markers: MarkerSide;
}

/** Where a strip's number markers go (10:19): its field side, its panel side, or both, each level marked at each end (v0.9 E556). */
export type MarkerSide = "field" | "panel" | "both";
/** How many markers a level takes by its strip's side (v0.9 E556): two where they're on both sides. */
export const markerEnds = (side: MarkerSide): 1 | 2 => (side === "both" ? 2 : 1);

/**
 * The figures as Ferrule starts them, from the sweep's (the review's §5.6): its widths by size, and its heights by
 * levels, a switchable level's body taller (push-in's 77.5 and 115, screw's 60 and 72.5). Three levels are push-in's
 * alone; screw's is estimated as push-in's.
 */
export const TERM_FIGURES: TermFigures = {
  width: {
    push: { "2.5": 5.1, "4": 6.1, "6": 8.1, "10": 10, "16": 12, "35": 16 },
    screw: { "2.5": 5.1, "4": 6.1, "6": 7.9, "10": 9.9, "16": 12, "35": 16 },
  },
  // A fused block's width at 2.5 mm², 6.1 push-in and 8 screw, from the models (v0.9 E485).
  fusedWidth: { push: { "2.5": 6.1, "4": 6.1, "6": 8 }, screw: { "2.5": 8, "4": 8, "6": 8 } },
  height: {
    push: { "1": 55, "2": 90, "3": 116, "1s": 77.5, "2s": 115 },
    screw: { "1": 60, "2": 69.5, "3": 116, "1s": 60, "2s": 72.5 },
  },
  bracket: 8,
  plate: 1.5,
  partition: 2,
  tolerance: 0.2,
  markers: "field",
};

/** What a project types over (V3): any figure, a table's by its connection and column, the rest Ferrule's. */
export type TermFiguresOwn = Partial<Pick<TermFigures, "bracket" | "plate" | "partition" | "tolerance" | "markers">> & {
  width?: Partial<Record<TermConnection, Partial<Record<string, number>>>>;
  fusedWidth?: Partial<Record<TermConnection, Partial<Record<string, number>>>>;
  height?: Partial<Record<TermConnection, Partial<Record<HeightKey, number>>>>;
};

/** The project's figures: Ferrule's, each typed over where the project says (`layoutRules.terminals`). */
export function termFigures(project: { layoutRules?: { terminals?: TermFiguresOwn } }): TermFigures {
  // Asked for each block of every strip: worked out once where the project won't change (v0.9 E839).
  return projectMemo(project as Project, project, "termFigures", () => figuresOf(project));
}

function figuresOf(project: { layoutRules?: { terminals?: TermFiguresOwn } }): TermFigures {
  const own = project.layoutRules?.terminals ?? {};
  const each = <T extends string>(base: Record<TermConnection, Record<T, number>>, over: Partial<Record<TermConnection, Partial<Record<T, number>>>> | undefined) =>
    ({ push: { ...base.push, ...over?.push }, screw: { ...base.screw, ...over?.screw } }) as Record<TermConnection, Record<T, number>>;
  return {
    ...TERM_FIGURES,
    ...own,
    width: each(TERM_FIGURES.width, own.width),
    fusedWidth: each(TERM_FIGURES.fusedWidth, own.fusedWidth),
    height: each(TERM_FIGURES.height, own.height),
  };
}

/** A size as the tables key it: *2.5*, *10*. */
export const sizeKey = (size: number): string => String(size);
/** The nearest size the table has at or above one (a block's size is one of them; anything else is sized up). */
export function termSize(size: number | undefined): TermSize {
  const s = Number(size) || 2.5;
  return TERM_SIZES.find((x) => x >= s - 1e-6) ?? 35;
}

/** Where a jumper or a test plug can go on a level (V13, the review's §5.6): how many plug-in points before and after its switch. */
export interface PlugPoints {
  /** A plain level's, in its middle. */
  middle?: number;
  /** A switchable level's, before its switch (the supply side, a fuse's hinge) and after it. */
  before?: number;
  after?: number;
}

/** A level's jumper and test plug slots in words (v0.9 E543): *2*, *2 before its switch, 1 after*, *none*. */
export function plugLevelWords(p: PlugPoints | undefined): string {
  if (p?.middle) return String(p.middle);
  if (p?.before && p.after) return `${p.before} before its switch, ${p.after} after`;
  if (p?.before) return `${p.before} before its switch`;
  if (p?.after) return `${p.after} after its switch`;
  return "none";
}

/**
 * Where a jumper or a test plug can go on each level, said plainly (v0.9 E543, as drafted: *upper 2 before · 1 after ·
 * middle 2 in its middle · lower none* left it to be guessed): one level's on one line, *Jumper and test plug slots: 3*;
 * several, under *Jumper and test plug slots*, a level a line, upper first: *Upper: 2 before its switch, 1 after*.
 */
export function plugWords(levels: readonly (PlugPoints | undefined)[]): { head: string; lines: string[] } {
  const HEAD = "Jumper and test plug slots";
  if (levels.length <= 1) return { head: `${HEAD}: ${plugLevelWords(levels[0])}`, lines: [] };
  const names = levels.length === 2 ? ["Upper", "Lower"] : ["Upper", "Middle", "Lower"];
  return { head: HEAD, lines: levels.map((p, i) => `${names[i] ?? `Level ${i + 1}`}: ${plugLevelWords(p)}`) };
}

/**
 * A common stack (V17): its levels upper first, the sizes it comes in for each connection, mm², with its body (width ×
 * height, mm) at each where the sweep gives one, and each level's plug-in points. *Common* is the trade's, not one
 * maker's range.
 */
export interface TermStack {
  levels: TermFn[];
  /** Its levels joined inside (V18): earth over earth. */
  linked?: true;
  /** Its lowest level an earth clamp at its foot rather than a level of its own body (the review's §5.6). */
  foot?: true;
  /** Each connection's sizes, mm², each with its body, [width, height] mm, as the sweep read it. */
  push?: Record<string, [number, number]>;
  screw?: Record<string, [number, number]>;
  /** Each level's plug-in points, upper first, by connection. */
  plugs: Partial<Record<TermConnection, PlugPoints[]>>;
}

const plain = (n: number): PlugPoints => ({ middle: n });
/** Sizes with one height, each its width from the width table. */
const bodies = (c: TermConnection, sizes: number[], h: number, at: Record<string, [number, number]> = {}): Record<string, [number, number]> =>
  Object.fromEntries(sizes.map((z) => [sizeKey(z), at[sizeKey(z)] ?? [TERM_FIGURES.width[c][sizeKey(z)]!, h]]));
/**
 * The common stacks, from the sweep (§5.6), within scope (2.5 to 35 mm²; linked feed-through bodies out, ruling 20).
 * A neutral is a feed-through by its function (E397's four): its blue is its block's colour (C7), so the sweep's
 * neutral stacks are its feed-through ones. Fused over fused and disconnect over fused are out (ruled 24 Dec 2026,
 * 09:30 and 09:33: the sweep inferred them, a fuse plug in a disconnect over disconnect body's lower level, but that
 * level's switch area is inset, so a fuse fits the upper level only): impossible, as `impossible` says.
 */
export const TERM_STACKS: TermStack[] = [
  // A push-in feed-through at 4 and 6 mm² longer, from the models (v0.9 E485).
  { levels: ["feed"], push: bodies("push", [2.5, 4, 6, 10, 16], 55, { "4": [6.1, 59.5], "6": [8.1, 66.5] }), screw: bodies("screw", [2.5, 4, 6, 10, 16, 35], 60), plugs: { push: [plain(3)], screw: [plain(3)] } },
  { levels: ["disconnect"], push: bodies("push", [2.5, 4], 77.5), screw: bodies("screw", [2.5, 4], 60), plugs: { push: [{ before: 3, after: 1 }], screw: [{ after: 1 }] } },
  { levels: ["fuse"], push: bodies("push", [2.5, 4, 6], 77.5, { "4": [6.1, 74], "6": [8, 83] }), screw: bodies("screw", [2.5, 4, 6], 60, { "4": [8, 51], "6": [8, 51] }), plugs: { push: [{ before: 3, after: 1 }], screw: [{}] } },
  { levels: ["earth"], push: bodies("push", [2.5, 4, 6, 10, 16], 55), screw: bodies("screw", [2.5, 4, 6, 10, 16, 35], 60), plugs: { push: [plain(3)], screw: [{}] } },
  // A push-in two-level block at 4 mm² 100 long, from the models (v0.9 E485).
  { levels: ["feed", "feed"], push: bodies("push", [2.5, 4], 90, { "4": [6.1, 100] }), screw: bodies("screw", [2.5, 4, 10], 69.5, { "4": [6.1, 95.5], "10": [9.9, 85] }), plugs: { push: [plain(3), plain(2)], screw: [plain(1), plain(1)] } },
  { levels: ["feed", "earth"], push: bodies("push", [2.5, 4], 90), screw: bodies("screw", [2.5, 10], 69.5), plugs: { push: [plain(3), plain(2)], screw: [plain(1), plain(1)] } },
  { levels: ["earth", "earth"], linked: true, push: bodies("push", [2.5, 4], 90), screw: bodies("screw", [2.5, 10], 69.5), plugs: { push: [plain(3), plain(1)], screw: [{}, plain(1)] } },
  { levels: ["disconnect", "feed"], push: bodies("push", [2.5, 4], 115, { "4": [6.1, 126.5] }), screw: bodies("screw", [2.5, 4], 72.5, { "4": [6.1, 95.5] }), plugs: { push: [{ before: 2, after: 2 }, plain(2)], screw: [{}, plain(1)] } },
  { levels: ["fuse", "feed"], push: bodies("push", [2.5, 4], 115, { "4": [6.1, 126.5] }), screw: bodies("screw", [4], 95.5), plugs: { push: [{ before: 2, after: 1 }, plain(2)], screw: [{ before: 1 }, plain(1)] } },
  { levels: ["disconnect", "disconnect"], push: bodies("push", [2.5], 115), plugs: { push: [{ before: 2, after: 2 }, { before: 2, after: 2 }] } },
  { levels: ["fuse", "disconnect"], push: bodies("push", [2.5], 115), plugs: { push: [{ before: 2, after: 2 }, { before: 2, after: 2 }] } },
  { levels: ["feed", "feed", "feed"], push: bodies("push", [2.5], 116), plugs: { push: [plain(2), plain(1), plain(1)] } },
  { levels: ["feed", "feed", "earth"], push: bodies("push", [2.5], 116), plugs: { push: [plain(2), plain(1), plain(1)] } },
  { levels: ["earth", "earth", "earth"], linked: true, push: bodies("push", [2.5], 116), plugs: { push: [plain(2), plain(1), plain(1)] } },
  { levels: ["disconnect", "feed", "earth"], foot: true, push: bodies("push", [4], 126.5), screw: bodies("screw", [2.5, 4], 80.5, { "4": [6.1, 106.5] }), plugs: { push: [{ before: 2, after: 1 }, plain(2), {}], screw: [{}, plain(1), {}] } },
  { levels: ["fuse", "feed", "earth"], foot: true, push: bodies("push", [4], 126.5), screw: bodies("screw", [4], 106.5), plugs: { push: [{ before: 2, after: 1 }, plain(2), {}], screw: [{ before: 1 }, plain(1), {}] } },
];

/**
 * A fused block's own body across its rail, mm, from the models (v0.9 E485): one level, screw or push-in, and two levels
 * push-in, whatever its size. Generic (R45).
 */
export const FUSED_BODY: Record<TermConnection, Partial<Record<1 | 2, number>>> = { push: { 1: 73.5, 2: 127.5 }, screw: { 1: 50.5 } };
/**
 * What a level of three or four wires adds to its block's length, its extra clamps' ends, mm (v0.9 E485): with a switch
 * in the block, less, as its switch area has room for them.
 */
export const EXTRA_CLAMPS: Record<3 | 4, { plain: number; switched: number }> = { 3: { plain: 11.4, switched: 7.3 }, 4: { plain: 22.8, switched: 18.7 } };

/** The sizes a stack comes in for a connection, mm². */
export const stackSizes = (s: TermStack, c: TermConnection): number[] => Object.keys(s[c] ?? {}).map(Number).sort((a, b) => a - b);

/** A level's function in plain words, as the window, the bill and the pack say it. */
export const FN_WORDS: Record<TermFn, string> = { feed: "Feed-through", fuse: "Fused", disconnect: "Disconnect", earth: "Earth" };
/** Whether a level's function switches: a fuse or a disconnect. */
export const switchable = (fn: TermFn): boolean => fn === "fuse" || fn === "disconnect";

/** The common stack a block of these levels is, if any, for its connection and size (V17). */
export function stackOf(levels: readonly TermFn[], connection: TermConnection, size: number): TermStack | undefined {
  return TERM_STACKS.find((s) => s.levels.length === levels.length && s.levels.every((f, i) => f === levels[i]) && !!s[connection]?.[sizeKey(termSize(size))]);
}

/**
 * A block's marks (V26), in the order they're offered after the plain stacks, with why: *speculative* (ruled 24 Dec
 * 2026, 09:19 and 09:25: no catalogued body makes it, so its figures are estimated; it may be in a catalogue we don't
 * know, so it's allowed, but it's unlikely), *exotic* (a catalogued block that's usually to order) and *discouraged*.
 * None is a refusal: only an impossible block is refused (`impossible`).
 */
export interface TermMark {
  mark: "speculative" | "exotic" | "discouraged";
  why: string;
}

/**
 * A block's colour by its function, where it has one (v0.9 E481, ruled 19:02, turning round part of C7): an earth
 * block's green and yellow, whatever it's given; a single-level fused block black, its fuse in its body, unless its own
 * colour is set, its strip's not reaching it. Neither is the designer's choice, so neither is *exotic*. A block of two
 * or three levels with a fused level is its strip's colour, its fuse a black add-on on its top (v0.9 E561, turning round
 * part of E481: any block with a fused level was black all over).
 */
export function fnColour(levels: readonly { fn: TermFn }[]): "GnYe" | "Bk" | undefined {
  if (levels.length && levels.every((l) => l.fn === "earth")) return "GnYe";
  return levels.length === 1 && levels[0]!.fn === "fuse" ? "Bk" : undefined;
}

/**
 * Why a block is *exotic* or *discouraged* (V24, V26, C7), or nothing: exotic where a switch shares its body with
 * another terminal, where no common body makes its stack (a two-level block of four connections isn't made, V30), or
 * in any colour but beige and its colour by its function (a fused block's black, v0.9 E481); discouraged where its ferruled range is smaller than its wire (`wire`, mm², the largest on
 * its numbers, where it's known), where it's a screw block in a push-in strip or the reverse, or where it has three
 * levels. Nothing is refused.
 */
export function termMarks(b: { levels: readonly { fn: TermFn; conns?: 3 | 4 }[]; colour?: string }, connection: TermConnection, size: number, stripConnection: TermConnection, wire?: number): TermMark[] {
  const out: TermMark[] = [];
  const fns = b.levels.map((l) => l.fn);
  const multi = b.levels.length > 1;
  // Speculative and exotic are two things (09:19): no catalogued body, or a catalogued one that's to order.
  const not = madeAs(b, connection, size);
  if (not) out.push({ mark: "speculative", why: `${not}: its figures are estimated` });
  else if (multi && fns.some(switchable)) out.push({ mark: "exotic", why: "a switch shares its body with another terminal: usually to order" });
  if (!not && multi && b.levels.some((l) => l.conns === 3)) out.push({ mark: "exotic", why: "a two-level block of three connections is made in one range only" });
  // A fused block's black and an earth's green and yellow are theirs by their function (v0.9 E481): not to order.
  const byFn = fnColour(b.levels);
  if (b.colour && b.colour !== "Be" && byFn !== "GnYe" && b.colour !== byFn) out.push({ mark: "exotic", why: "a colour other than beige is usually to order" });
  if (wire && termSize(size) < wire - 1e-6) out.push({ mark: "discouraged", why: `its ${sizeKey(termSize(size))} mm² takes less than its ${sizeKey(wire)} mm² wire` });
  if (connection !== stripConnection) out.push({ mark: "discouraged", why: connection === "screw" ? "a screw block in a push-in strip" : "a push-in block in a screw strip" });
  if (b.levels.length === 3) out.push({ mark: "discouraged", why: "three levels" });
  return out;
}

/** A level's function as the long name says it (V19's tested names, 14:04): *fuse*, *earth (PE)*. */
const FN_NAME: Record<TermFn, string> = { feed: "feed-through", fuse: "fuse", disconnect: "disconnect", earth: "earth (PE)" };

/**
 * A block's generic name (V19, ruled 14:04 as tested on procurement): what it is, its connection, size and levels, in
 * plain words, upper level first; no width, maker, code or colour (a colour that means something is said beside it, where
 * it's listed): *Terminal block, push-in, 2.5 mm², double-level: fuse / feed-through*; *Terminal block, push-in, 2.5 mm²,
 * 4 connections, feed-through*; a body with an earth foot *…, disconnect / feed-through, with PE foot*. `short` where room
 * is tight, as the pack's pick list has it (v0.9 E413): *Fused / Feed-through, 2.5 mm², push-in*.
 */
export function blockName(b: { levels: readonly { fn: TermFn; conns?: 3 | 4 }[]; linked?: true }, connection: TermConnection, size: number, short = false): string {
  const conn = connection === "screw" ? "screw" : "push-in";
  // An earth foot (the review's §5.6) is the body's, not a level of its own: said after the levels.
  const foot = stackOf(b.levels.map((l) => l.fn), connection, size)?.foot ? b.levels.length - 1 : -1;
  const levels = b.levels.filter((_, i) => i !== foot);
  const conns = levels.some((l) => l.conns) ? `${[...new Set(levels.map((l) => l.conns ?? 2))].join(" / ")} connections, ` : "";
  const linked = b.linked ? ", levels linked" : "";
  if (short) return `${levels.map((l) => FN_WORDS[l.fn]).join(" / ")}${foot >= 0 ? " with PE foot" : ""}, ${sizeKey(size)} mm², ${conn}${conns ? `, ${conns.slice(0, -2)}` : ""}${linked}`;
  const deck = levels.length === 2 ? "double-level: " : levels.length === 3 ? "triple-level: " : "";
  return `Terminal block, ${conn}, ${sizeKey(size)} mm², ${conns}${deck}${levels.map((l) => FN_NAME[l.fn]).join(" / ")}${foot >= 0 ? ", with PE foot" : ""}${linked}`;
}

/** A level's function in a block's code (v0.9 E490). */
const FN_CODE: Record<TermFn, string> = { feed: "FT", fuse: "FU", disconnect: "DI", earth: "PE" };

/**
 * A block's short code (v0.9 E490, ruled 26 Dec 2026, 09:11 and 09:15: "a recognisable short code setup for each one,
 * P-1L-2C-2.5 kind of idea"), worked out from its setup and never typed: its connection (*P* push-in, *S* screw), its
 * levels (*1L* to *3L*, an earth foot not counted), its connections a level (*2C*, *3C* or *4C*, the most on one), its
 * size in mm², its levels' functions upper first as its words have them (*FT*, *FU*, *DI*, *PE*, joined by a slash, an
 * earth foot after them as *+PE*) and its colour's code: *P-1L-2C-2.5-FT-BE*, *S-2L-2C-4-DI/FT-BE*, *P-1L-2C-2.5-FU-BK*.
 */
export function blockCode(b: { levels: readonly { fn: TermFn; conns?: 3 | 4 }[] }, s: { connection: TermConnection; size: number; colour: string }): string {
  const foot = stackOf(b.levels.map((l) => l.fn), s.connection, s.size)?.foot ? b.levels.length - 1 : -1;
  const levels = b.levels.filter((_, i) => i !== foot);
  const conns = Math.max(2, ...b.levels.map((l) => l.conns ?? 2));
  return [
    s.connection === "screw" ? "S" : "P",
    `${levels.length}L`,
    `${conns}C`,
    sizeKey(termSize(s.size)),
    `${levels.map((l) => FN_CODE[l.fn]).join("/")}${foot >= 0 ? "+PE" : ""}`,
    s.colour.toUpperCase(),
  ].join("-");
}

/** A level's function as a run of alike levels says it: *three fused levels*. */
const FN_LEVELS: Record<TermFn, string> = { feed: "feed-through", fuse: "fused", disconnect: "disconnect", earth: "earth" };
const COUNT = ["", "one", "two", "three"];
const connWord = (c: TermConnection) => (c === "screw" ? "screw" : "push-in");

/**
 * Whether a block is in the catalogue: its levels' functions one of the stacks (`TERM_STACKS`), in its connection and
 * its size, and its connections ones a body of its levels has (V30: a two-level block of four isn't made). One that
 * isn't is *speculative* (ruled 24 Dec 2026, 09:19, 09:25): allowed and marked. Why not, in a few words; "" where it is.
 */
export function madeAs(b: { levels: readonly { fn: TermFn; conns?: 3 | 4 }[] }, connection: TermConnection, size: number): string {
  const fns = b.levels.map((l) => l.fn);
  const n = fns.length;
  if (!n) return "a block has a level at least";
  if (n === 2 && b.levels.some((l) => l.conns === 4)) return "a two-level block of four connections: none in the catalogue";
  if (n === 3 && b.levels.some((l) => l.conns)) return "a three-level block of three or four connections: none in the catalogue";
  const same = TERM_STACKS.filter((s) => s.levels.length === n && s.levels.every((f, i) => f === fns[i]));
  const said = n > 1 && fns.every((f) => f === fns[0]) ? `${COUNT[n]} ${FN_LEVELS[fns[0]!]} levels` : fns.map((f) => FN_WORDS[f].toLowerCase()).join(" / ");
  if (!same.length) return `${said}: no such block in the catalogue`;
  const here = same.find((s) => s[connection]);
  if (!here) return `${said}: catalogued ${connWord(connection === "push" ? "screw" : "push")} only`;
  const sizes = stackSizes(here, connection);
  if (!sizes.includes(termSize(size))) return `${said}, ${connWord(connection)}: catalogued in ${sizes.map(sizeKey).join(", ")} mm² only`;
  return "";
}

/**
 * Why a block can't physically exist (ruled 24 Dec 2026, 09:14, 09:25, 09:30 and 09:33: the editor's physics, as J1 to
 * J5 are a jumper's): a three-level block whose levels are all switchable, fuses or disconnects, as no body has room for
 * three switches; a fuse on any level but the upper, as a lower level's switch area is inset, too small for a fuse plug
 * (so two fused levels are impossible too). Refused, and greyed where it's offered; "" for anything else, catalogued or
 * speculative.
 */
export function impossible(b: { levels: readonly { fn: TermFn }[] }): string {
  const fns = b.levels.map((l) => l.fn);
  if (fns.length === 3 && fns.every(switchable)) return fns.every((f) => f === fns[0]) ? `three ${FN_LEVELS[fns[0]!]} levels: no body has room for three switches` : "three switchable levels: no body has room for three switches";
  // A fuse on the upper level only (09:33): a lower level's switch area is inset, too small for a fuse plug.
  if (fns.slice(1).includes("fuse")) return "a fused lower level: a fuse fits the upper level only, a lower level's switch area being inset";
  return "";
}

/**
 * A block's levels grown to `n` (ruled 24 Dec 2026, 09:14): the new levels' functions those of a common stack that
 * begins with the block's, in its connection and size (fused / feed-through grows to fused / feed-through / earth, its
 * PE foot); a plain feed-through where none does, a speculative block. Fewer levels drop the lowest.
 */
export function grownLevels(fns: readonly TermFn[], n: number, connection: TermConnection, size: number): TermFn[] {
  if (n <= fns.length) return fns.slice(0, n);
  const s = TERM_STACKS.find((x) => x.levels.length === n && fns.every((f, i) => x.levels[i] === f) && !!x[connection]?.[sizeKey(termSize(size))]);
  return s ? [...s.levels] : [...fns, ...Array.from({ length: n - fns.length }, () => "feed" as const)];
}
