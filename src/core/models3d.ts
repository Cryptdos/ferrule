/**
 * The 3D view's models (v0.9 E128, E154): each part of a panel in its kind's common form, made from its device's size, as
 * solids (`solids.ts`) in its own mm. Generic: no maker's name, mark or distinctive look (R45). A kind with none here
 * stays a box. What a part does while Simulate runs is said by the names its moving and lit parts carry (*turn*,
 * *press*, *lamp*…), which `states3d.ts` sets.
 */
import { plateColours, plateHoles, symbolBox, symbolPaths } from "./plates";
import type { GaItem } from "./model";
import { box, group, prism, ring, round, text, turned, type Solid } from "./solids";

/** Its colours: plastics, metals and paint, a few for every model. */
export const TONE = {
  black: "#191b1e",
  dark: "#2c3034",
  slate: "#59636b",
  grey: "#9aa1a7",
  light: "#cfd3d5",
  pale: "#eceded",
  white: "#f7f6f1",
  bezel: "#c3c8cc",
  steel: "#c9cdd1",
  zinc: "#d5d8db",
  brass: "#c9a24a",
  copper: "#b4703a",
  red: "#c4261d",
  yellow: "#f1c018",
  green: "#2f8f4a",
  blue: "#2b62b8",
  orange: "#e0792a",
  amber: "#ffab1f",
  paint: "#d7d9d4",
} as const;

/** A lens's colour by its code, unlit and lit. */
export const LENS: Record<string, [string, string]> = { Rd: ["#a3302a", "#ff3b2e"], Ye: ["#d1a52c", "#ffd21f"], Gn: ["#2c7f46", "#35e06a"], Bu: ["#2a57a0", "#3f8cff"], Wh: ["#dfded7", "#fffbe6"], Bk: ["#1d1f22", "#4a4d52"] };
const lensOf = (code: string | undefined): [string, string] => LENS[code ?? "Wh"] ?? LENS.Wh!;
/** A push button's cap by its colour's code. */
export const CAP: Record<string, string> = { Bk: "#1d1f22", Rd: TONE.red, Gn: "#2a9a4b", Bu: TONE.blue, Ye: TONE.yellow, Wh: TONE.white };
/** Black or white, whichever reads better on a colour (a lamp's code on its lens, v0.9 E270). */
export const inkFor = (hex: string): string => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  return 0.2126 * r ** 2.2 + 0.7152 * g ** 2.2 + 0.0722 * b ** 2.2 > 0.18 ? "#000000" : "#ffffff";
};
/**
 * What's coloured on a layout (v0.9 E270, ruled 20 Dec 2026): only what has a colour to set, as it's made. A lamp's lens
 * unlit, a push button's cap (an illuminated one's lens), an emergency stop's head red, a door isolator's handle by its
 * *Handle colours*: its collar and its grip; a terminal by its device and a distribution block by what it carries (v0.9
 * E273). The schematic stays black and white.
 */
/** A conductor's colour as a part's made in it (a distribution block, a pan's rail): by its code. */
export const CONDUCTOR_CSS: Record<string, string> = { Bn: "#7a4a24", Bk: "#22262a", Gy: "#8c9499", Bu: "#2b62b8", Rd: "#b5271d", GnYe: "#4f9a3c", Gn: "#2f8f4a", Wh: "#e6e6e0", Ye: "#e2b41e", Og: "#d9752a", Vt: "#6c4a9c", Pk: "#e07aa8", Tq: "#1fa5a0" };
/** A terminal's colours as it's made (v0.9 E273): beige the usual one's, as in its mock-up. */
export const TERMINAL_CSS: Record<string, string> = { Be: "#d3c7ad", Lg: "#c9ccce", Gy: "#8c9499", Bu: "#2b62b8", Bn: "#7a4a24", Bk: "#25282c", Ye: "#e2b41e", Og: "#d9752a", Rd: "#b5271d", Wh: "#ecece7", Gn: "#2f8f4a" };
export const LAYOUT_COLOURS = {
  lens: (code: string | undefined): string => (LENS[code ?? "Wh"] ?? LENS.Wh!)[0],
  /** The same lit, for the build pack (v0.9 E905): told apart in black and white too, where unlit red and green are one grey. */
  lit: (code: string | undefined): string => (LENS[code ?? "Wh"] ?? LENS.Wh!)[1],
  cap: (code: string | undefined): string => CAP[code ?? "Bk"] ?? CAP.Bk!,
  estop: TONE.red,
  handle: (grey: boolean): { collar: string; grip: string; ink: string } => (grey ? { collar: TONE.dark, grip: "#708593", ink: TONE.white } : { collar: TONE.yellow, grip: TONE.red, ink: TONE.black }),
  /** A terminal's body (v0.9 E273), by its colour's code; an earth's is its stripes, drawn as they are. */
  terminal: (code: string): string => TERMINAL_CSS[code] ?? TERMINAL_CSS.Be!,
  /** A distribution block's (v0.9 E273): what it carries, as in 3D; with none, none. */
  conductor: (code: string): string | undefined => CONDUCTOR_CSS[code],
} as const;

/** Where a part through the door is: `w` × `h` its face, `cut` its hole's width, `proud` how far it stands in front, `gap` from its face to the door's inside, `d` its body behind that. */
export interface DoorFit {
  w: number;
  h: number;
  cut: number;
  proud: number;
  gap: number;
  d: number;
}

/** Its radius at the door: its face's, or its hole's where its face is a plate of its own. */
const radius = (f: DoorFit): number => Math.min(f.w, f.h, f.cut > 0 && Math.min(f.w, f.h) > f.cut + 2 ? f.cut : Infinity) / 2;
/** A face larger than its head: a plate of its own (v0.8 E377). */
const facePlate = (f: DoorFit, c: string = TONE.white): Solid[] => (f.cut > 0 && Math.min(f.w, f.h) > f.cut + 2 ? [box(0, 0, 0, f.w, f.h, 1.5, c)] : []);
/** A round's points cut off its sides by turns: a ring with notches round it. */
const notched = (cx: number, cy: number, r: number, n: number, deep: number): [number, number][] =>
  Array.from({ length: n * 4 }, (_, i): [number, number] => {
    const a = ((Math.floor(i / 4) + [0.06, 0.6, 0.66, 1][i % 4]!) / n) * Math.PI * 2;
    const q = i % 4 < 2 ? r : r - deep;
    return [cx + q * Math.cos(a), cy + q * Math.sin(a)];
  });
/** Its threaded neck through the door to `to` behind it, and the nut that holds it there: how far back the nut is. */
function neck(f: DoorFit, to: number): { solids: Solid[]; nut: number } {
  const [cx, cy, r] = [f.w / 2, f.h / 2, radius(f)];
  const inside = -f.gap;
  const turns = Math.max(1, Math.floor((inside - to) / 1.6));
  const step = (inside - to) / turns;
  const thread: [number, number][] = Array.from({ length: turns }, (_, i): [number, number][] => [[r * 0.94, inside - i * step], [r * 0.86, inside - (i + 0.5) * step]]).flat();
  const nut = Math.min(5, (inside - to) * 0.45);
  return { solids: [turned(cx, cy, [[0, 0], [r * 0.94, 0], ...thread, [r * 0.94, to], [0, to]], TONE.dark), round(cx, cy, r * 1.24, inside, inside - nut, TONE.black, { sides: 6 })], nut: inside - nut };
}

/** A contact a button or a selector has: closed or open at rest. */
export type Contact = "no" | "nc";
/**
 * What's behind a push button's, a selector's or an emergency stop's head (v0.9 E193): its threaded neck and its nut, the
 * collar its blocks hang on, and a contact block for each contact it has, three abreast and then another row behind,
 * each with its two screws and its plunger green (NO) or red (NC); `lit`, its lamp's block among them.
 */
function behind(f: DoorFit, contacts: readonly Contact[], lit = false): Solid[] {
  const [cx, cy, r] = [f.w / 2, f.h / 2, radius(f)];
  const deep = Math.min(13, f.d * 0.28);
  const n = neck(f, -f.gap - deep);
  const back = n.nut - Math.min(7, f.d * 0.14);
  const half = r * 1.08;
  const out: Solid[] = [...n.solids, box(cx - half, cy - half, n.nut, cx + half, cy + half, back, TONE.dark), box(cx + half * 0.5, cy - half - r * 0.12, n.nut - 0.5, cx + half, cy - half, back + 0.5, TONE.grey)];
  const blocks: (Contact | "lamp")[] = [...contacts];
  // The lamp's block is the middle of the three.
  if (lit) blocks.splice(Math.min(1, blocks.length), 0, "lamp");
  const rows = Math.max(1, Math.ceil(blocks.length / 3));
  const long = (f.gap + f.d + back) / rows;
  const wide = (half * 2) / 3;
  blocks.forEach((b, i) => {
    const row = Math.floor(i / 3);
    const inRow = Math.min(3, blocks.length - row * 3);
    const x = cx + ((i % 3) - (inRow - 1) / 2) * wide;
    const [z0, z1] = [back - row * long, back - (row + 1) * long + (row + 1 < rows ? 0.4 : 0)];
    out.push(box(x - wide / 2 + 0.25, cy - half * 0.94, z0, x + wide / 2 - 0.25, cy + half * 0.94, z1, b === "lamp" ? TONE.white : "#b9bdbf"));
    for (const s of [-1, 1]) {
      const y = cy + s * half * 0.62;
      const q = Math.min(2.4, wide * 0.3);
      out.push(round(x, y, q * 1.25, z1, z1 - 0.1, TONE.black), round(x, y, q, z1 - 0.1, z1 - 0.7, TONE.brass, { m: "metal" }), box(x - q * 0.8, y - 0.35, z1 - 0.82, x + q * 0.8, y + 0.35, z1 - 0.7, TONE.black));
    }
    if (b !== "lamp") out.push(box(x - wide * 0.16, cy - half * 0.16, z1, x + wide * 0.16, cy + half * 0.16, z1 - 0.5, b === "no" ? "#2a9a4b" : TONE.red));
  });
  return out;
}

/**
 * A 22 mm pilot lamp as they're commonly made (v0.9 E193): a black notched ring on the door, a clear raised bezel and in it
 * a flat lens in its colour; behind, its threaded neck and its nut, and a round black body with slots down its sides and
 * two wire holes in its back, a screw by each.
 */
export function lampModel(f: DoorFit, code: string): Solid[] {
  const [cx, cy, r, p] = [f.w / 2, f.h / 2, radius(f), f.proud];
  const [off, on] = lensOf(code);
  const n = neck(f, -f.gap - Math.min(16, f.d * 0.36));
  const body = -f.gap - Math.min(16, f.d * 0.36);
  const end = -f.gap - f.d;
  const R = r * 1.04;
  const slot = (a: number): Solid => {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (out: number, across: number): [number, number] => [cx + c * out - s * across, cy + s * out + c * across];
    return prism([at(R * 0.9, -r * 0.07), at(R + 0.12, -r * 0.07), at(R + 0.12, r * 0.07), at(R * 0.9, r * 0.07)], [body - (body - end) * 0.22, body - (body - end) * 0.82], "#05070a");
  };
  return [
    ...facePlate(f),
    prism(notched(cx, cy, r, 20, r * 0.05), [0, p * 0.3], TONE.black),
    round(cx, cy, r * 0.7, 0, p * 0.8, off, { m: "lens", glow: "lamp", on, e: p * 0.03 }),
    ring(cx, cy, r * 0.72, r * 0.86, p * 0.3 + 0.1, p, "#e9f1f5", { m: "clear", e: p * 0.06 }),
    ...n.solids,
    turned(cx, cy, [[0, body], [R * 0.92, body], [R, body - 1.5], [R, end + 1], [R * 0.94, end], [0, end]], TONE.dark),
    ...Array.from({ length: 10 }, (_, i) => slot(((i + 0.5) / 10) * Math.PI * 2)),
    ...[-1, 1].flatMap((s) => [
      round(cx + s * r * 0.42, cy - r * 0.2, r * 0.19, end, end - 0.1, "#3a4147"),
      round(cx + s * r * 0.42, cy + r * 0.36, r * 0.2, end, end - 0.6, TONE.brass, { m: "metal" }),
      box(cx + s * r * 0.42 - r * 0.15, cy + r * 0.36 - 0.35, end - 0.72, cx + s * r * 0.42 + r * 0.15, cy + r * 0.36 + 0.35, end - 0.6, TONE.black),
    ]),
  ];
}

/** A push button, flush: its bezel, its collar and its cap, which sits in while it's pressed; lit, its cap is its lamp's lens (v0.9 E156). */
export function buttonModel(f: DoorFit, code: string, lit: boolean, contacts: readonly Contact[] = ["no"]): Solid[] {
  const [cx, cy, r, p] = [f.w / 2, f.h / 2, radius(f), f.proud];
  const cap: [number, number][] = [[0, p * 0.2], [r * 0.66, p * 0.2], [r * 0.66, p * 0.82], [r * 0.6, p * 0.94], [r * 0.5, p * 0.9], [0, p * 0.86]];
  const [off, on] = lensOf(code);
  return [
    ...facePlate(f),
    ring(cx, cy, r * 0.8, r, 0, p * 0.5, TONE.bezel, { m: "metal", e: p * 0.12 }),
    ring(cx, cy, r * 0.69, r * 0.8, 0, p * 0.72, TONE.black, { m: "gloss" }),
    group("press", [cx, cy], [lit ? turned(cx, cy, cap, off, { m: "lens", glow: "lamp", on }) : turned(cx, cy, cap, CAP[code] ?? CAP.Bk!, { m: "gloss" })], { to: { dz: -p * 0.28 } }),
    ...behind(f, contacts, lit),
  ];
}

/** An emergency stop: its yellow collar and its red mushroom head, which latches in. */
export function estopModel(f: DoorFit, contacts: readonly Contact[] = ["nc"]): Solid[] {
  const [cx, cy, r, p] = [f.w / 2, f.h / 2, radius(f), f.proud];
  const R = Math.min(f.w, f.h) / 2;
  return [
    round(cx, cy, R, 0, p * 0.1, TONE.yellow, { e: p * 0.03 }),
    round(cx, cy, r * 0.6, 0, p * 0.45, TONE.dark),
    group("press", [cx, cy], [
      turned(cx, cy, [[0, p * 0.42], [R * 0.5, p * 0.42], [R * 0.56, p * 0.5], [R * 0.82, p * 0.58], [R * 0.84, p * 0.82], [R * 0.7, p * 0.96], [R * 0.4, p], [0, p]], TONE.red, { m: "gloss" }),
      ...[0, 120, 240].map((a) => {
        const t = (a * Math.PI) / 180;
        return box(cx + Math.sin(t) * R * 0.45 - R * 0.09, cy - Math.cos(t) * R * 0.45 - R * 0.05, p * 0.985, cx + Math.sin(t) * R * 0.45 + R * 0.09, cy - Math.cos(t) * R * 0.45 + R * 0.05, p * 1.0, TONE.white);
      }),
    ], { to: { dz: -p * 0.2 } }),
    ...behind(f, contacts),
  ];
}

/** Which side of a selector's back a contact block goes (v0.9 E272): that of the position that works it, or the middle. */
export type BlockSide = "left" | "middle" | "right";
/**
 * What's behind a 2 or 3 position selector (v0.9 E272): its neck, its nut and its collar, as a button's; its contact
 * blocks in a column each side for the position that works them, one behind another, so the more a position has the
 * further they reach in; a lit one's lamp block, and any contact whose position isn't known, in the middle. The deepest
 * column reaches the part's depth.
 */
function behindSides(f: DoorFit, contacts: readonly { c: Contact; side: BlockSide }[], lit = false): Solid[] {
  const [cx, cy, r] = [f.w / 2, f.h / 2, radius(f)];
  const deep = Math.min(13, f.d * 0.28);
  const n = neck(f, -f.gap - deep);
  const back = n.nut - Math.min(7, f.d * 0.14);
  const half = r * 1.08;
  const out: Solid[] = [...n.solids, box(cx - half, cy - half, n.nut, cx + half, cy + half, back, TONE.dark), box(cx + half * 0.5, cy - half - r * 0.12, n.nut - 0.5, cx + half, cy - half, back + 0.5, TONE.grey)];
  const cols: Record<BlockSide, (Contact | "lamp")[]> = { left: [], middle: lit ? ["lamp"] : [], right: [] };
  for (const k of contacts) cols[k.side].push(k.c);
  const most = Math.max(1, cols.left.length, cols.middle.length, cols.right.length);
  const long = (f.gap + f.d + back) / most;
  const wide = (half * 2) / 3;
  for (const [side, list] of Object.entries(cols) as [BlockSide, (Contact | "lamp")[]][]) {
    const x = cx + (side === "left" ? -wide : side === "right" ? wide : 0);
    list.forEach((b, i) => {
      const [z0, z1] = [back - i * long, back - (i + 1) * long + (i + 1 < most ? 0.4 : 0)];
      out.push(box(x - wide / 2 + 0.25, cy - half * 0.94, z0, x + wide / 2 - 0.25, cy + half * 0.94, z1, b === "lamp" ? TONE.white : "#202326"));
      for (const s of [-1, 1]) {
        const y = cy + s * half * 0.62;
        const q = Math.min(2.4, wide * 0.3);
        out.push(round(x, y, q * 1.25, z1, z1 - 0.1, TONE.black), round(x, y, q, z1 - 0.1, z1 - 0.7, TONE.brass, { m: "metal" }), box(x - q * 0.8, y - 0.35, z1 - 0.82, x + q * 0.8, y + 0.35, z1 - 0.7, TONE.black));
      }
      if (b !== "lamp") out.push(box(x - wide / 2 + 0.1, cy - half * 0.3, z0 - 1, x + wide / 2 - 0.1, cy + half * 0.3, z1 + 1, b === "no" ? "#2a9a4b" : TONE.red));
    });
  }
  return out;
}

/**
 * A 22 mm selector (v0.9 E151): its bezel, its knob with a bar grip and a white line along where it points. A key in place
 * of the grip for a key switch. Its contact blocks by the side of the position that works each (v0.9 E272), where `sides`
 * says; else three abreast, as a button's.
 */
export function selectorModel(f: DoorFit, turn: number, key: boolean, contacts: readonly Contact[] = ["no"], sides?: readonly BlockSide[]): Solid[] {
  const [cx, cy, r, p] = [f.w / 2, f.h / 2, radius(f), f.proud];
  const knob: Solid[] = key
    ? [round(cx, cy, r * 0.62, 0, p * 0.42, TONE.steel, { m: "metal", e: 0.6 }), box(cx - r * 0.06, cy - r * 0.3, p * 0.42, cx + r * 0.06, cy + r * 0.3, p * 0.7, TONE.zinc, { m: "metal" }), ring(cx, cy, r * 0.26, r * 0.6, p * 0.7, p * 0.78, TONE.black)]
    : [
        turned(cx, cy, [[0, 0], [r * 0.78, 0], [r * 0.78, p * 0.5], [r * 0.7, p * 0.58], [0, p * 0.58]], TONE.black, { m: "gloss" }),
        prism([[cx - r * 0.2, cy - r * 0.8], [cx + r * 0.2, cy - r * 0.8], [cx + r * 0.24, cy + r * 0.8], [cx - r * 0.24, cy + r * 0.8]], [p * 0.5, p], TONE.black, { m: "gloss" }),
        box(cx - r * 0.06, cy - r * 0.74, p, cx + r * 0.06, cy - r * 0.2, p + 0.25, TONE.white),
      ];
  const back = sides ? behindSides(f, contacts.map((c, i) => ({ c, side: sides[i] ?? "middle" }))) : behind(f, contacts);
  return [...facePlate(f), ring(cx, cy, r * 0.8, r, 0, p * 0.28, TONE.bezel, { m: "metal", e: p * 0.06 }), group("turn", [cx, cy], knob, { turn }), ...back];
}

/** Words round a knob, each where its position is, `R` out from the middle. */
const wordsRound = (cx: number, cy: number, R: number, z: number, mm: number, words: readonly string[], angles: readonly number[], c: string): Solid[] =>
  words.flatMap((w, i) => {
    const a = ((angles[i] ?? 0) * Math.PI) / 180;
    return w ? [text(cx + R * Math.sin(a), cy - R * Math.cos(a), z, mm, w, c)] : [];
  });

/** A cam switch (v0.9 E151): a square front plate, its positions round its top, and a lever; behind, its back (v0.9 E281). */
export function camModel(f: DoorFit, turn: number, words: readonly string[], angles: readonly number[], contacts = 3, body: { w: number; h: number } = { w: 43, h: 43 }): Solid[] {
  const [cx, cy, p] = [f.w / 2, f.h / 2, f.proud];
  const m = Math.min(f.w, f.h);
  const e = m * 0.07;
  const long = Math.max(1, ...words.map((w) => w.length));
  return [
    box(0, 0, 0, f.w, f.h, p * 0.12, TONE.black),
    box(e, e, p * 0.12, f.w - e, f.h - e, p * 0.16, "#dfe2e4"),
    ...wordsRound(cx, cy, m * 0.36, p * 0.165, Math.min(m * 0.1, (m * 0.3) / (long * 0.62)), words, angles, TONE.black),
    group("turn", [cx, cy], [
      turned(cx, cy, [[0, p * 0.16], [m * 0.2, p * 0.16], [m * 0.17, p * 0.62], [0, p * 0.62]], TONE.black, { m: "gloss" }),
      prism([[cx - m * 0.07, cy - m * 0.24], [cx + m * 0.07, cy - m * 0.24], [cx + m * 0.12, cy + m * 0.32], [cx - m * 0.12, cy + m * 0.32]], [p * 0.5, p], TONE.black, { m: "gloss" }),
      box(cx - m * 0.015, cy - m * 0.22, p, cx + m * 0.015, cy - m * 0.04, p + 0.25, TONE.white),
    ], { turn }),
    // Two contacts a stage (v0.9 E378).
    ...camBack(f, Math.max(1, Math.ceil(contacts / 2)), body),
  ];
}

/**
 * A cam switch's back (v0.9 E281, to the 48 mm size since v0.9 E378), seen from inside the door: its body alone, square,
 * `body` mm (43 × 43 where its device's W × H aren't typed), a stage for each pair of its contacts filling its depth
 * (33.5 mm with one stage and 9.5 more a stage after it where its D isn't typed), each with its terminals at its top and
 * bottom, their screws on them; and an end cap. No fixing screws: those are the builder's (N14).
 */
function camBack(f: DoorFit, stages: number, body: { w: number; h: number }): Solid[] {
  const [cx, cy] = [f.w / 2, f.h / 2];
  const k = Math.min(body.w, body.h) / 43;
  // Its depth: an adapter 3 deep against the door, its stages filling the rest, its cap 2.6 at the back.
  const room = Math.max(4, f.d - 3 - 2.6);
  const step = room / stages;
  const Z = (z: number) => -f.gap - z;
  const [BODY, DARK] = ["#34508a", "#22355c"];
  const [hw, hh] = [body.w / 2, body.h / 2];
  const out: Solid[] = [box(cx - hw, cy - hh, Z(0), cx + hw, cy + hh, Z(3), DARK)];
  for (let i = 0; i < stages; i++) {
    const [z0, z1] = [3 + i * step, 3 + (i + 1) * step - 0.6];
    out.push(box(cx - hw, cy - hh, Z(z0), cx + hw, cy + hh, Z(z1), BODY), box(cx - hw + 0.6, cy - hh + 0.6, Z(z1), cx + hw - 0.6, cy + hh - 0.6, Z(z1 + 0.6), DARK));
    for (const sgn of [-1, 1])
      for (const dx of [-0.3, 0.3]) {
        const x = cx + dx * body.w;
        const edge = cy + sgn * hh;
        const [lo, hi] = sgn > 0 ? [edge - 5 * k, edge + 3 * k] : [edge - 3 * k, edge + 5 * k];
        out.push(box(x - 3.4 * k, lo, Z(z0 + 0.8), x + 3.4 * k, hi, Z(z1 - 0.8), BODY));
        // Its screw on the terminal's outer face, looking up or down the panel.
        out.push(round(x, Z((z0 + z1) / 2), 2 * k, sgn > 0 ? hi : lo - 0.6, sgn > 0 ? hi + 0.6 : lo, "#c9cdd1", { axis: "y", m: "steel" }));
      }
  }
  const zt = 3 + room;
  out.push(box(cx - hw, cy - hh, Z(zt - 0.6), cx + hw, cy + hh, Z(zt + 2), BODY), round(cx, cy, 5 * k, Z(zt + 2), Z(zt + 2.6), DARK));
  return out;
}

interface HandleLook {
  w: number;
  h: number;
  proud: number;
  /** Its 0 and I marks, degrees from straight up, and where it points at rest: a lever away from its mark (v0.9 E189). */
  angles: readonly [number, number];
  turn: number;
  /** Red on yellow, or black and grey (v0.9 E98). */
  grey: boolean;
  /** A lever's length from its shaft, mm; none, a rotary grip. */
  lever?: number;
}
/** A door isolator's handle (v0.9 E94, E128): a collar with *0 OFF* and *I ON*, a knob and its tapered grip, a light stripe where it points; or a lever on a hub. */
export function handleModel(k: HandleLook): Solid[] {
  const [cx, cy, p] = [k.w / 2, k.h / 2, k.proud];
  const m = Math.min(k.w, k.h);
  // A lever's collar is wide enough for both its marks clear of its hub, one at its top and one at its side (v0.9 E189).
  const R = k.lever ? m * 0.46 : m / 2;
  const [collar, knob, ink] = k.grey ? [TONE.dark, "#708593", TONE.white] : [TONE.yellow, TONE.red, TONE.black];
  const face = p * 0.2;
  const out: Solid[] = [turned(cx, cy, [[0, 0], [R, 0], [R, face * 0.7], [R * 0.95, face], [0, face]], collar, { m: "gloss" })];
  const mark = R * 0.17;
  out.push(...wordsRound(cx, cy, R * (k.lever ? 0.72 : 0.8), face + 0.05, mark, ["0 OFF", "I ON"], k.angles, ink));
  if (k.lever) {
    const L = k.lever;
    const b = R * 0.33;
    out.push(
      group("turn", [cx, cy], [
        turned(cx, cy, [[0, face], [R * 0.47, face], [R * 0.47, p * 0.7], [R * 0.4, p * 0.8], [0, p * 0.8]], knob, { m: "gloss" }),
        prism([[cx - b, cy + R * 0.24], [cx + b, cy + R * 0.24], [cx + b * 0.75, cy - L + b], [cx + b * 0.4, cy - L], [cx - b * 0.4, cy - L], [cx - b * 0.75, cy - L + b]], [p * 0.45, p], k.grey ? TONE.black : TONE.red, { m: "gloss" }),
        box(cx - R * 0.05, cy - L + b * 1.1, p, cx + R * 0.05, cy - L + b * 2.6, p + 0.25, TONE.white),
      ], { turn: k.turn }),
    );
  } else {
    out.push(
      group("turn", [cx, cy], [
        turned(cx, cy, [[0, face], [R * 0.64, face], [R * 0.62, p * 0.62], [0, p * 0.62]], knob, { m: "gloss" }),
        prism([[cx - R * 0.17, cy - R * 0.62], [cx + R * 0.17, cy - R * 0.62], [cx + R * 0.36, cy + R * 0.62], [cx - R * 0.36, cy + R * 0.62]], [p * 0.5, p], knob, { m: "gloss" }),
        box(cx - R * 0.05, cy - R * 0.54, p, cx + R * 0.05, cy - R * 0.08, p + 0.25, TONE.white),
      ], { turn: k.turn }),
    );
  }
  return out;
}
/** A handle's shaft, back to its switch: round stainless steel, `len` long. */
export const shaftModel = (w: number, len: number): Solid[] => [round(w / 2, w / 2, w / 2, 0, len, TONE.steel, { m: "steel" })];

/** An energy meter through the door (v0.9 E157): its square front, its display and its four buttons; its body behind at its cut-out's size. */
export function doorMeterModel(f: DoorFit, cut: { w: number; h: number }): Solid[] {
  const { w, h, proud: p } = f;
  return [
    ...eased(w, h, p, TONE.dark),
    box(w * 0.12, h * 0.13, p, w * 0.88, h * 0.63, p + 0.3, "#4d5946", { m: "screen", glow: "power", on: "#a9bd8e" }),
    text(w * 0.82, h * 0.34, p + 0.35, h * 0.13, "00482.6", TONE.black, { anchor: "end", when: "power" }),
    text(w * 0.82, h * 0.52, p + 0.35, h * 0.07, "kWh", TONE.black, { anchor: "end", when: "power" }),
    ...[0.2, 0.4, 0.6, 0.8].map((x) => round(w * x, h * 0.81, Math.min(w, h) * 0.055, p, p + 1.6, TONE.light, { e: 0.4 })),
    box((w - cut.w) / 2, (h - cut.h) / 2, 0, (w + cut.w) / 2, (h + cut.h) / 2, -f.gap - f.d, TONE.dark),
  ];
}
/** A front with its edges eased back: what a meter or a screen has round it. */
const eased = (w: number, h: number, p: number, c: string): Solid[] => {
  const e = Math.min(p * 0.5, 3);
  return [box(0, 0, 0, w, h, p - e, c), box(e, e, p - e, w - e, h - e, p, c)];
};

/** What's on an operator screen's back (v0.9 E274), from its data: its ports by kind, its serial comms points, and its rating. */
export interface ScreenBack {
  eth: number;
  usb: number;
  serial: number;
  /** What it takes and draws, for its label: *24 V DC   25 VA*; empty, its label has none. */
  rating: string;
}
/**
 * An operator screen's back (v0.9 E274), seen from inside the enclosure, where its words read: dark, its edge ribbed; its
 * supply's green pluggable terminal and its status light, lit while it's supplied (Simulate: *power*); its ports along its
 * foot as its data has them, USB, Ethernet and a serial port for each serial comms point, each named; a white label with
 * its rating and a warning label in yellow, with no maker's words. Drawn 200 × 150 × 46, as its mock-up is, and made its
 * cut-out's size and its depth behind the door.
 */
function screenBack(f: DoorFit, cut: { w: number; h: number }, d: ScreenBack): Solid[] {
  const [W, H, D] = [200, 150, 46];
  const [kx, ky, kz] = [cut.w / W, cut.h / H, f.d / D];
  const k = Math.min(kx, ky);
  const [x1, y0] = [(f.w + cut.w) / 2, (f.h - cut.h) / 2];
  // Its x as it's seen from inside, so toward −x; its depth back from the door's inside.
  const X = (x: number) => x1 - x * kx;
  const Y = (y: number) => y0 + y * ky;
  const Z = (z: number) => -f.gap - z * kz;
  const out: Solid[] = [box(X(0), Y(0), 0, X(W), Y(H), -f.gap, TONE.dark)];
  const b = (xa: number, ya: number, za: number, xb: number, yb: number, zb: number, c: string, look: Parameters<typeof box>[7] = {}) => out.push(box(X(xa), Y(ya), Z(za), X(xb), Y(yb), Z(zb), c, look));
  const t = (x: number, y: number, z: number, mm: number, s: string, c: string, anchor: "start" | "middle" | "end" = "middle") => out.push(text(X(x), Y(y), Z(z), mm * k, s, c, { anchor, back: true }));
  const [B, RIB, INK] = ["#2d343d", "#1f252c", "#c9d0d8"];
  b(0, 0, 0, W, H, D - 6, B);
  b(8, 8, D - 6, W - 8, H - 8, D, "#323a44");
  // Its ribs, round its edge.
  for (let x = 14; x < W - 14; x += 9)
    for (const y of [0, H]) {
      b(x, y === 0 ? -0.2 : H, 6, x + 5, y === 0 ? 0 : H + 0.2, D - 8, RIB);
      b(x, y === 0 ? 0 : H - 6, D - 6, x + 5, y === 0 ? 6 : H, D - 5.8, RIB);
    }
  for (let y = 14; y < H - 14; y += 9) for (const x of [0, W]) b(x === 0 ? 0 : W - 6, y, D - 6, x === 0 ? 6 : W, y + 5, D - 5.8, RIB);
  b(84, -0.5, 30, 112, 9, D + 1, "#2fa24a");
  // A warning label, and its own with its rating.
  b(28, 20, D, 88, 46, D + 0.2, "#f4f4f1");
  b(28, 20, D + 0.2, 88, 26, D + 0.3, "#f1a21f");
  t(58, 24.6, D + 0.35, 3.4, "WARNING", "#1d1f22");
  for (let y = 30; y < 44; y += 3) b(31, y, D + 0.2, 84, y + 0.8, D + 0.3, "#9aa0a5");
  b(24, 52, D, 96, 92, D + 0.2, "#f4f4f1");
  t(28, 59, D + 0.3, 3, "Operator screen", "#2a2d30", "start");
  if (d.rating) t(28, 64, D + 0.3, 2.2, d.rating, "#555b60", "start");
  for (let y = 69; y < 89; y += 3.2) b(28, y, D + 0.2, 72 + ((y * 7) % 14), y + 0.8, D + 0.3, "#9aa0a5");
  b(78, 70, D + 0.2, 92, 84, D + 0.3, "#3a3f44");
  // Its supply's terminal, green, its screws; its status light.
  b(124, 36, D, 154, 46, D + 8, "#2fa24a");
  for (let i = 0; i < 3; i++) {
    const [cx, cy, z, r] = [X(130 + i * 9), Y(41), Z(D + 8), 1.8 * k];
    out.push(round(cx, cy, r * 1.35, z + 0.05, z - 0.03, "#278a3e"), round(cx, cy, r, z - 0.03, z - 0.55, "#c4c8cc", { m: "steel" }), box(cx - r * 0.85, cy - r * 0.13, z - 0.55, cx + r * 0.85, cy + r * 0.13, z - 0.65, "#1b1d20"));
  }
  t(139, 33, D + 0.05, 2.4, "+ 24V -  FE", INK);
  out.push(round(X(168), Y(34), 1.3 * k, Z(D), Z(D + 0.6), "#2a4a33", { m: "lens", glow: "power", on: "#35e06a" }));
  t(172, 35, D + 0.05, 2.2, "STATUS", INK, "start");
  b(186, 20, D, 192, 120, D + 0.3, "#252b32");
  t(189, 128, D + 0.05, 2, "SD", INK);
  // Its ports along its foot, from its data, closer together where they're many.
  const need = d.usb * 19 + (d.usb && d.eth ? 6 : 0) + d.eth * 21 + ((d.usb || d.eth) && d.serial ? 6 : 0) + d.serial * 24;
  const q = need > W - 40 ? (W - 40) / need : 1;
  let x = 20;
  const lab = (s: string, xa: number, xb: number) => t((xa + xb) / 2, H - 13, D + 0.05, 2.2 * Math.max(0.7, q), s, INK);
  for (let i = 0; i < d.usb; i++) {
    b(x, H - 27, D, x + 14 * q, H - 20, D + 0.4, "#b9bfc3", { m: "metal" });
    b(x + 1.5 * q, H - 25.5, D + 0.4, x + 12.5 * q, H - 21.5, D + 0.45, "#060708");
    lab(`USB${i + 1}`, x, x + 14 * q);
    x += 19 * q;
  }
  if (d.usb && d.eth) x += 6 * q;
  const e0 = x;
  for (let i = 0; i < d.eth; i++) {
    b(x, H - 30, D, x + 16 * q, H - 17, D + 0.5, "#b9bfc3", { m: "metal" });
    b(x + 1.8 * q, H - 28.4, D + 0.5, x + 14.2 * q, H - 18, D + 0.55, "#060708");
    lab(`ETH${i + 1}`, x, x + 16 * q);
    x += 21 * q;
  }
  if (d.eth) b(e0 - 2, H - 10, D, x - 3 * q, H - 8.5, D + 0.1, "#2fa24a");
  if ((d.usb || d.eth) && d.serial) x += 6 * q;
  for (let i = 0; i < d.serial; i++) {
    b(x, H - 30, D, x + 16 * q, H - 17, D + 0.5, "#1a1d21");
    b(x + 2 * q, H - 28, D + 0.5, x + 14 * q, H - 19, D + 0.55, "#060708");
    lab(`COM${i + 1}`, x, x + 16 * q);
    x += 24 * q;
  }
  return out;
}

/**
 * An operator's screen (HMI): its dark front, its glass, dark until it's powered, then a plain picture on it, and its run
 * light; behind the door its back (v0.9 E274), from its data, where it has some, or a plain body.
 */
export function screenModel(f: DoorFit, cut: { w: number; h: number }, back?: ScreenBack): Solid[] {
  const { w, h, proud: p } = f;
  const e = Math.min(w, h) * 0.08;
  const [x0, y0, x1, y1] = [e, e, w - e, h - e * 1.6];
  const sw = x1 - x0;
  const sh = y1 - y0;
  const z = p + 0.2;
  const pic = (a: number, b: number, c: number, d: number, col: string, k = 1): Solid => box(x0 + sw * a, y0 + sh * b, z, x0 + sw * c, y0 + sh * d, z + 0.1 * k, col, { m: "screen", when: "screen", glow: "screen", on: col });
  return [
    ...eased(w, h, p, TONE.dark),
    box(x0, y0, p, x1, y1, z, "#0c1114", { m: "screen" }),
    // A plain page: its heading, a plant's two lines, a panel of readings. No words of anyone's.
    pic(0, 0, 1, 1, "#eef3f7"),
    pic(0, 0, 1, 0.11, "#1f5c8f", 2),
    pic(0.05, 0.22, 0.6, 0.235, "#8fa3b3", 2),
    pic(0.05, 0.22, 0.06, 0.8, "#8fa3b3", 2),
    pic(0.05, 0.79, 0.6, 0.805, "#8fa3b3", 2),
    pic(0.24, 0.36, 0.42, 0.64, "#cddbe6", 2),
    pic(0.3, 0.45, 0.36, 0.55, "#2f9e4f", 3),
    pic(0.7, 0.2, 0.95, 0.85, "#ffffff", 2),
    ...[0.28, 0.42, 0.56, 0.7].flatMap((y, i) => [pic(0.73, y, 0.83, y + 0.03, "#8fa3b3", 3), pic(0.86, y - 0.01, 0.92, y + 0.04, i === 2 ? "#e0a52c" : "#2f9e4f", 3)]),
    box(w / 2 - 4, h - e * 1.05, p, w / 2 + 4, h - e * 0.75, p + 0.3, "#1d3323", { m: "lens", glow: "power", on: "#3ce073" }),
    ...(back ? screenBack(f, cut, back) : [box((w - cut.w) / 2, (h - cut.h) / 2, 0, (w + cut.w) / 2, (h + cut.h) / 2, -f.gap - f.d, TONE.slate)]),
  ];
}

/** A label plate at its thickness (v0.9 E126): its colour, its symbol, its words as they're engraved, its rivets in its holes. */
export function plateModel(it: Pick<GaItem, "w" | "h" | "colour" | "symbol" | "arrow" | "fixing" | "holeMm">, d: number, back: boolean, words: { s: string; x: number; y: number; mm: number; anchor: "start" | "middle" | "end" }[]): Solid[] {
  const pc = plateColours(it);
  const ink = pc.text === "white" ? "#ffffff" : "#111111";
  const sb = symbolBox(it, back);
  const holes = plateHoles(it, back);
  return [
    box(0, 0, 0, it.w, it.h, d, pc.fill, { m: "gloss" }),
    ...(sb ? [{ t: "paths", at: [sb.x, sb.y], z: d + 0.02, size: sb.size, d: symbolPaths(it.symbol, it.arrow), c: ink } as Solid] : []),
    ...words.map((l) => text(l.x, l.y, d + 0.02, l.mm, l.s, ink, { anchor: l.anchor })),
    ...holes.at.map(([x, y]) => round(x, y, Math.min(holes.d, it.h * 0.2), d, d + 1, TONE.white, { e: 0.4 })),
  ];
}

/** A cable gland through a gland plate (v0.9 E150): its locknut inside, and outside its flange, its body and its dome nut. `d` its hole, `sheet` what it's through. */
export function glandModel(w: number, h: number, d: number, sheet: number): Solid[] {
  const [cx, cy] = [w / 2, h / 2];
  const r = d / 2;
  const out = -sheet;
  return [
    round(cx, cy, r * 1.35, 0, d * 0.22, TONE.black, { sides: 6 }),
    ring(cx, cy, r * 0.5, r * 0.98, 0, d * 0.4, TONE.dark),
    round(cx, cy, r * 1.38, out, out - d * 0.28, TONE.black, { sides: 6 }),
    round(cx, cy, r * 1.05, out - d * 0.28, out - d * 0.5, TONE.dark),
    turned(cx, cy, [[0, out - d * 0.5], [r * 1.28, out - d * 0.5], [r * 1.28, out - d * 0.95], [r * 0.9, out - d * 1.25], [r * 0.5, out - d * 1.3], [0, out - d * 1.3]], TONE.black, { sides: 6 }),
    round(cx, cy, r * 0.5, out - d * 1.3, out - d * 1.32, "#05070a"),
  ];
}
/** A grommet through a wall: a rubber ring each side of its hole. */
export const grommetModel = (w: number, h: number, d: number, sheet: number): Solid[] => [ring(w / 2, h / 2, d * 0.4, d * 0.62, 0, 3, TONE.black, { m: "rubber", e: 1 }), ring(w / 2, h / 2, d * 0.4, d * 0.62, -sheet, -sheet - 3, TONE.black, { m: "rubber", e: 1 })];

/** The edging strip round a square cut-out with nothing in it (v0.9 E192): over its edge, proud of the sheet both sides. The opening's `w` × `h` in the middle of `size`. */
export function edgingModel(size: { w: number; h: number }, w: number, h: number, sheet: number): Solid[] {
  const [x, y] = [(size.w - w) / 2, (size.h - h) / 2];
  const [z0, z1, lip] = [-sheet - 2.5, 2.5, 4];
  const strip = (x0: number, y0: number, x1: number, y1: number) => box(x0, y0, z0, x1, y1, z1, TONE.black, { m: "rubber" });
  return [strip(x - lip, y - lip, x + w + lip, y + 1.5), strip(x - lip, y + h - 1.5, x + w + lip, y + h + lip), strip(x - lip, y + 1.5, x + 1.5, y + h - 1.5), strip(x + w - 1.5, y + 1.5, x + w + lip, y + h - 1.5)];
}

/**
 * An oval's outline (v0.9 E279), `w` × `h` from (`x`, `y`), its ends round, out by `by` (in where it's less than none):
 * points round it, `n` to each end, the same at any `by`, so two of them pair off point for point.
 */
export function ovalOutline(x: number, y: number, w: number, h: number, by = 0, n = 16): [number, number][] {
  const across = w >= h;
  const r = Math.min(w, h) / 2;
  const R = Math.max(0.1, r + by);
  const [a, b]: [number, number][] = across ? [[x + r, y + r], [x + w - r, y + r]] : [[x + r, y + r], [x + r, y + h - r]];
  // Round the far end, then the near end, each half a turn, facing out.
  const start = across ? -Math.PI / 2 : 0;
  const half = (c: [number, number], from: number): [number, number][] => Array.from({ length: n + 1 }, (_, i) => [c[0] + R * Math.cos(from + (i * Math.PI) / n), c[1] + R * Math.sin(from + (i * Math.PI) / n)]);
  return [...half(b, start), ...half(a, start + Math.PI)];
}
/**
 * An oval cut-out's grommet strip (v0.9 E279), black, round its edge as a square one's edging strip is (E192): over both
 * faces of the sheet, its lip on the face round it; a piece between each two points of its outline.
 */
export function ovalEdgingModel(size: { w: number; h: number }, w: number, h: number, sheet: number): Solid[] {
  const [x, y] = [(size.w - w) / 2, (size.h - h) / 2];
  const [z0, z1] = [-sheet - 2.5, 2.5];
  const inner = ovalOutline(x, y, w, h, -1.5);
  const outer = ovalOutline(x, y, w, h, 4);
  return inner.map((p, i) => {
    const j = (i + 1) % inner.length;
    return prism([p, inner[j]!, outer[j]!, outer[i]!], [z0, z1], TONE.black, { m: "rubber" });
  });
}

/** A frame's holes along a face, at 25 mm: each a dark slot a little proud of it. */
function holesAlong(from: number, to: number, at: (a: number) => Solid): Solid[] {
  const n = Math.max(0, Math.floor((to - from - 20) / 25));
  const s = (to - from - (n - 1) * 25) / 2;
  return Array.from({ length: n }, (_, i) => at(from + s + i * 25));
}
const HOLE = "#4b5157";
const FRAME = "#b9bfc3";
/**
 * A panel's mounting frame (v0.9 E190, E265), generic, in the enclosure's mm, where `f` has its members (`frameLayout()`):
 * a post of folded steel channel in each corner, open to the side, its inside face `face` in from it with the holes in it
 * looking across to the opposite post, a broad flange back to the side and a narrow return at its front edge; a rail
 * the same way front to back along the top and the foot of each side; and one across the top at the back and the front.
 */
export function frameModel(w: number, h: number, face: number, f: { back: [number, number]; front: [number, number]; between: [number, number]; crossBack: [number, number]; crossFront: [number, number] }): Solid[] {
  const T = 2;
  const LIP = 8;
  const metal = { m: "metal" as const };
  const out: Solid[] = [];
  const sheet = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => out.push(box(x0, y0, z0, x1, y1, z1, FRAME, metal));
  const [y0, y1] = [1, h - 1];
  for (const left of [true, false]) {
    // Across from the side wall, mirrored on the right.
    const span = (a: number, b: number): [number, number] => (left ? [a, b] : [w - b, w - a]);
    const web = span(face - T, face);
    const broad = span(1, face);
    const lip = span(face - LIP, face);
    const inside = left ? face : w - face;
    const hole = (y: number, z: number, along: "y" | "z") =>
      along === "y" ? box(inside, y - 6, z - 4, inside + (left ? 0.15 : -0.15), y + 6, z + 4, HOLE) : box(inside, y - 4, z - 6, inside + (left ? 0.15 : -0.15), y + 4, z + 6, HOLE);
    for (const [za, zb] of [f.back, f.front]) {
      sheet(web[0], y0, za, web[1], y1, zb);
      sheet(broad[0], y0, za, broad[1], y1, za + T);
      sheet(lip[0], y0, zb - T, lip[1], y1, zb);
      out.push(...holesAlong(y0 + face, y1 - face, (y) => hole(y, (za + zb) / 2, "y")));
    }
    // Its rails, front to back between the posts, at the top and the foot: the broad flange to the roof or the floor.
    const [za, zb] = f.between;
    if (zb - za > 1)
      for (const top of [true, false]) {
        const [ya, yb] = top ? [y0, face] : [h - face, y1];
        sheet(web[0], ya, za, web[1], yb, zb);
        if (top) sheet(broad[0], ya, za, broad[1], ya + T, zb);
        else sheet(broad[0], yb - T, za, broad[1], yb, zb);
        if (top) sheet(lip[0], yb - T, za, lip[1], yb, zb);
        else sheet(lip[0], ya, za, lip[1], ya + T, zb);
        out.push(...holesAlong(za, zb, (z) => hole((ya + yb) / 2, z, "z")));
      }
  }
  // Across the top at the back and the front, 25 mm thick, its holes in its foot.
  for (const [za, zb] of [f.crossBack, f.crossFront]) {
    sheet(face, y0, za, w - face, face, zb);
    out.push(...holesAlong(face, w - face, (x) => box(x - 6, face, (za + zb) / 2 - 4, x + 6, face + 0.15, (za + zb) / 2 + 4, HOLE)));
  }
  return out;
}
/** The frame inside a door (v0.9 E190), in the door's mm from its face, its inner edge `inner` mm in from the door's, where Check reads it: it swings with the door. */
export function doorFrameModel(w: number, h: number, t: number, inner: { side: number; end: number }): Solid[] {
  const [sx, sy, B] = [inner.side, inner.end, 30];
  if (w < 2 * sx + 20 || h < 2 * sy + 20) return [];
  const [z0, z1] = [-t, -t - 22];
  const out: Solid[] = [];
  for (const [a, b] of [[sx - B, sx], [w - sx, w - sx + B]] as const) {
    out.push(box(a, sy - B, z1, b, h - sy + B, z0, FRAME, { m: "metal" }));
    out.push(...holesAlong(sy, h - sy, (y) => box((a + b) / 2 - 4, y - 6, z1, (a + b) / 2 + 4, y + 6, z1 - 0.15, HOLE)));
  }
  for (const [a, b] of [[sy - B, sy], [h - sy, h - sy + B]] as const) {
    out.push(box(sx, a, z1, w - sx, b, z0, FRAME, { m: "metal" }));
    out.push(...holesAlong(sx, w - sx, (x) => box(x - 6, (a + b) / 2 - 4, z1, x + 6, (a + b) / 2 + 4, z1 - 0.15, HOLE)));
  }
  return out;
}

/** A door's locks by its height, mm (v0.9 E262): one, two of them from `two`, `in` from its top and its foot, and one working rods from `rods`. */
const LOCKS = { two: 600, rods: 1000, in: 150 } as const;
/** Where a door's locks are, down it from its top. */
export const locksAt = (h: number): number[] => (h >= LOCKS.two && h < LOCKS.rods ? [LOCKS.in, h - LOCKS.in] : [h / 2]);
/**
 * What's behind a door's lock (v0.9 E191, E262), in the door's mm from its face: its case and the tongue it turns behind
 * the enclosure's rim; on a tall door, a rod up and a rod down the door's edge too, each in its guides, so it's held at
 * its top and its foot.
 */
function behindLock(x: number, cy: number, leaf: { h: number; t: number }, left: boolean): Solid[] {
  const z = -leaf.t;
  const metal = { m: "metal" as const };
  const out: Solid[] = [
    box(x - 11, cy - 24, z - 17, x + 11, cy + 24, z, TONE.zinc, metal),
    box(x + (left ? -6 : 6), cy - 7, z - 21, x + (left ? 24 : -24), cy + 7, z - 17, TONE.zinc, metal),
    round(x, cy, 7, z - 21, z - 26, TONE.steel, { m: "steel", sides: 6 }),
  ];
  if (leaf.h < LOCKS.rods) return out;
  for (const up of [true, false]) {
    const [from, to] = up ? [8, cy - 24] : [cy + 24, leaf.h - 8];
    out.push(round(x, z - 10, 4.5, from, to, TONE.steel, { m: "steel", axis: "y" }));
    // One guide near its end, and one half way where it's long.
    const end = up ? from + 26 : to - 26;
    for (const y of to - from > 260 ? [end, (from + to) / 2] : [end]) out.push(box(x - 9, y - 7, z - 17, x + 9, y + 7, z, TONE.grey, metal));
  }
  return out;
}

/**
 * What's behind the leaf of a two-leaf door that shuts first (v0.9 E280), in the door's mm from its face: no lock, and
 * on its inside by its free edge a black lever, working a rod up and a rod down past its top and its foot into the
 * enclosure's, each in its guides.
 */
function behindPassive(x: number, leaf: { h: number; t: number }): Solid[] {
  const z = -leaf.t;
  const cy = leaf.h / 2;
  const metal = { m: "metal" as const };
  const out: Solid[] = [box(x - 9, cy - 30, z - 12, x + 9, cy + 30, z, "#1d1f22"), box(x - 5, cy - 56, z - 22, x + 5, cy + 12, z - 12, "#16181a", { m: "gloss" }), round(x, cy, 6, z - 12, z - 23, "#16181a", { m: "gloss" })];
  for (const up of [true, false]) {
    const [from, to] = up ? [-12, cy - 30] : [cy + 30, leaf.h + 12];
    out.push(round(x, z - 8, 4.5, from, to, TONE.steel, { m: "steel", axis: "y" }));
    const end = up ? 26 : leaf.h - 26;
    for (const y of to - from > 260 ? [end, (from + to) / 2] : [end]) out.push(box(x - 9, y - 7, z - 15, x + 9, y + 7, z, TONE.grey, metal));
  }
  return out;
}

/**
 * A door's hinges outside its hinged edge, and its lock or its two by the other (v0.9 E262), mm on the door from its top
 * left, its face at 0 and its sheet `t` behind that. The leaf of a two-leaf door that shuts first (`passive`, v0.9 E280)
 * has no lock: nothing on its front, and its lever and rods behind it.
 */
export function doorFurniture(leaf: { w: number; h: number; t: number; hinge: "left" | "right" }, outside: boolean, lockOn: (x: number, y: number) => Solid[] = () => [], passive = false): Solid[] {
  const left = leaf.hinge === "left";
  const at = leaf.h > 1400 ? [0.1, 0.5, 0.9] : [0.14, 0.86];
  const H = Math.min(70, leaf.h * 0.12);
  const lock = left ? leaf.w - Math.min(28, leaf.w * 0.08) : Math.min(28, leaf.w * 0.08);
  return [
    // Between two doors there's no outside to hinge on: a pair of pins on the sheet instead.
    ...at.flatMap((f): Solid[] => {
      const y = leaf.h * f - H / 2;
      const x = left ? 0 : leaf.w;
      const s = left ? -1 : 1;
      return outside
        ? [box(x, y, -leaf.t - 16, x + s * 11, y + H, 0.5, TONE.zinc, { m: "metal" }), round(x + s * 11, -4, 4.5, y, y + H, TONE.steel, { m: "steel", axis: "y" })]
        : [box(x - s * 1, y, 0, x - s * 9, y + H, 2.5, TONE.zinc, { m: "metal" })];
    }),
    ...(passive ? behindPassive(lock, leaf) : locksAt(leaf.h).flatMap((y) => [...lockOn(lock, y), ...behindLock(lock, y, leaf, left)])),
  ];
}
