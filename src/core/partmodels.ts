/**
 * The 3D view's models of what's on rails and screwed down (v0.9 E154): each from its device's size, `w` along its rail,
 * `h` across it and `d` out from the plate, in its kind's common form. Generic, as the door's are (`models3d.ts`, R45).
 * A part on a rail starts just over its lips.
 */
import { TONE } from "./models3d";
import { PAN_LINE, PAN_NUMBER, blockSize, lineAt, numberAt, wayCoverBox, type PanParts, type PanPole, type PanSpec } from "./pan";
import { symbolPaths } from "./plates";
import { box, group, prism, ring, round, text, turned, type Look, type Solid } from "./solids";
import { textWidth } from "./textwidth";

export interface Size {
  w: number;
  h: number;
  d: number;
}
/** Where a part on a rail starts, out from the plate: over the rail's lips. */
const BACK = 5;
const SCREW = { m: "metal" as const };
/** A terminal's screw in its hole, its head `r` wide. */
const screw = (x: number, y: number, z: number, r: number): Solid[] => [round(x, y, r * 1.25, z, z + 0.15, TONE.black), round(x, y, r, z, z + 0.5, TONE.steel, SCREW), box(x - r * 0.75, y - r * 0.14, z + 0.5, x + r * 0.75, y + r * 0.14, z + 0.62, TONE.dark)];
/** A light on its face, lit by `key`. */
const led = (x: number, y: number, z: number, s: number, key: string, on: string, off = "#2b3a30"): Solid => box(x - s, y - s * 0.7, z, x + s, y + s * 0.7, z + 0.5, off, { m: "lens", glow: key, on });

/** A modular device's stepped body (the DIN profile): its terminals' shoulders, its nose 45 mm high through a cover's slot. Says where its nose is, and how far out its shoulders are. */
function modular({ w, h, d }: Size, c: string, nose = c, gap = 0.2): { solids: Solid[]; y0: number; y1: number; z: number; step: number } {
  const n = Math.min(45, h * 0.52);
  const y0 = (h - n) / 2;
  const y1 = y0 + n;
  const step = BACK + (d - BACK) * 0.68;
  const mid = BACK + (d - BACK) * 0.84;
  return {
    solids: [
      prism([[0, BACK], [0, step], [h * 0.11, step], [h * 0.13, mid], [y0 - 1, mid], [y0 - 1, BACK]], [gap, w - gap], c, { axis: "x" }),
      prism([[h, BACK], [h, step], [h * 0.89, step], [h * 0.87, mid], [y1 + 1, mid], [y1 + 1, BACK]], [gap, w - gap], c, { axis: "x" }),
      prism([[y0 - 1, BACK], [y0 - 1, mid], [y0 + 1, d], [y1 - 1, d], [y1 + 1, mid], [y1 + 1, BACK]], [gap, w - gap], nose, { axis: "x" }),
    ],
    y0,
    y1,
    z: d,
    step,
  };
}
/** Its terminals' screws, a pole each, on its shoulders at `z`. */
const poleScrews = (s: Size, poles: number, z: number): Solid[] => {
  const p = s.w / poles;
  const r = Math.min(2.6, p * 0.18);
  return Array.from({ length: poles }, (_, i) => [...screw((i + 0.5) * p, s.h * 0.065, z, r), ...screw((i + 0.5) * p, s.h * 0.935, z, r)]).flat();
};

/**
 * A modular breaker, an RCD or an RCBO (v0.9 E128, drawn as real ones are since v0.9 E272): 18 mm a module, light grey,
 * its terminals on its shoulders, its curve and rating and its breaking capacity on its front, a window with a thin
 * black handle in it, one across its poles. Behind the handle a mark, green above it while it's off and red below it
 * while it's on (Simulate: *closed*). An RCBO's (`rcbo`) N and L side by side at its load end, its foot, and its test
 * button; an RCD's test button. Drawn at 85 × 70 a module and made its size.
 */
export function breakerModel(s: Size, poles: number, kind: "breaker" | "rcd", says: string, rcbo = false): Solid[] {
  const [H, D] = [85, 70];
  const mods = Math.max(1, Math.min(poles, Math.round(s.w / 18)));
  const W = 18;
  const C = "#e6e7e4";
  const ink = "#3c4146";
  const out: Solid[] = [];
  for (let i = 0; i < mods; i++) mcbModule(i * W, W, rcbo && i === mods - 1, C, out);
  const all = mods * W;
  // Its marks: its rating, its breaking capacity in a box, its kind's.
  if (says) out.push(text(all / 2, 27, D + 0.05, Math.min(4, (all * 1.6) / Math.max(3, says.length)), says, ink));
  out.push(box(all / 2 - 5, 30, D, all / 2 + 5, 35.4, D + 0.05, ink), box(all / 2 - 4.7, 30.3, D + 0.05, all / 2 + 4.7, 35.1, D + 0.1, C), text(all / 2, 34.2, D + 0.12, 2.6, "6000", ink));
  if (rcbo || kind === "rcd") out.push(round(all - 3, 39, 1.6, D, D + 1.5, "#4a6fb0", { m: "gloss" }), text(all - 3, 39.8, D + 1.55, 1.8, "T", TONE.white));
  if (rcbo) out.push(text(all / 2, 22, D + 0.05, 2, "RCBO 30 mA", ink), text((mods - 1) * W + W * 0.255, 66, D + 0.05, 2.2, "N", "#2f6fd0"), text((mods - 1) * W + W * 0.745, 66, D + 0.05, 2.2, "L", ink));
  // Its window: the mark behind its handle, green and red while it's on, and the handle in front, up while it's on.
  const [w0, w1] = [41, 61];
  out.push(box(2.2, w0, D - 5, all - 2.2, w1, D + 0.06, "#2a2c2e"));
  out.push(box(3, w0 + 0.8, D + 0.06, all - 3, w1 - 0.8, D + 0.14, "#2a9a4b", { shows: "closed", on: "#d22a1f" }));
  // A handle a module, joined by a bar across them where there's more than one (v0.9 E243).
  const handle = (x0: number, x1: number, hy: number): Solid => prism([[hy, D + 0.1], [hy, D + 4], [hy + 1.2, D + 6], [hy + 5.2, D + 6], [hy + 6, D + 4], [hy + 6, D + 0.1]], [x0, x1], "#1d1f22", { axis: "x", m: "gloss" });
  const hy = w1 - 7;
  const handles = [...Array.from({ length: mods }, (_, i) => handle(i * W + 2.6, (i + 1) * W - 2.6, hy)), ...(mods > 1 ? [box(W / 2, hy + 2.2, D + 5, all - W / 2, hy + 3.8, D + 6.2, "#1d1f22", { m: "gloss" })] : [])];
  out.push(group("toggle", [all / 2, (w0 + w1) / 2], handles, { dy: 0, to: { dy: w0 + 1 - hy } }));
  return scaled(out, s.w / all, s.h / H, s.d / D);
}

/**
 * Slotted trunking (v0.9 E276), light grey: its base, its sides in fingers under its lid, a finger 6.5 mm and a slot 5.5
 * (slot spacing isn't standard between makes, 19 Dec 2026), each finger with a line across its outside near its foot,
 * where it breaks off; its lid over the top of them. `w` its length.
 */
export function trunkingModel(s: Size): Solid[] {
  const { w, h, d } = s;
  const [G, LID, LINE] = ["#c9cccd", "#d6d9da", "#a7abad"];
  const root = Math.min(16, d * 0.27);
  const lid = d - 3;
  const out: Solid[] = [box(0, 0, 0, w, h, 2, G), box(0, 2, 2, w, h - 2, 2.1, "#b9bdbe")];
  for (const [y0, y1, f0, f1] of [[0, 2, -0.05, 0], [h - 2, h, h, h + 0.05]] as const) {
    out.push(box(0, y0, 0, w, y1, root, G));
    for (let x = 0; x < w; x += 12) {
      const x1 = Math.min(w, x + 6.5);
      out.push(box(x, y0, root, x1, y1, lid, G), box(x, f0, root + 4, x1, f1, root + 4.4, LINE));
    }
  }
  out.push(box(0, -0.7, lid, w, h + 0.7, d, LID), box(0, -0.7, d - 7, w, -0.05, lid, LID), box(0, h + 0.05, d - 7, w, h + 0.7, lid, LID));
  return out;
}

/** An earth bar's metal (v0.9 E276, E343): brass, but an M4 one plated steel. */
export const EARTH_BAR_BRASS = "#c9a24a";
export const EARTH_BAR_STEEL = "#a7aeb4";
/**
 * An earth bar (v0.9 E276): brass, or steel where it's M4 (`steel`, v0.9 E343), on two metal stand-offs at its fixings,
 * as they're conductive back to what it's fixed to; a screw at each way for a ring crimp, each on its washer, its head
 * standing proud of the bar, centred along it between its stand-offs, and no wire holes. `points` its ways, `slots` its
 * fixings, `r` a screw's head.
 */
export function earthBarModel(s: Size, points: readonly (readonly [number, number])[], slots: readonly (readonly [number, number])[], r: number, steel = false): Solid[] {
  const t = Math.min(6, s.h * 0.4);
  const lift = Math.max(4, s.d - t - 3.3);
  const z = lift + t;
  const out: Solid[] = [];
  for (const [x, y] of slots) out.push(round(x, y, Math.min(6, s.h * 0.4), 0, lift, "#b9bec2", { sides: 6, m: "metal" }), round(x, y, Math.min(3.6, s.h * 0.24), z, z + 3.3, "#c9cdd1", { sides: 6, m: "steel" }));
  // Brass, or plated steel for an M4 one (v0.9 E343).
  out.push(box(0, 0, lift, s.w, s.h, z, steel ? EARTH_BAR_STEEL : EARTH_BAR_BRASS, { m: "metal" }));
  for (const [x, y] of points) {
    out.push(round(x, y, r * 1.22, z, z + 0.8, "#d5d8db", { m: "steel" }), round(x, y, r, z + 0.8, z + 3.2, "#c9cdd1", { m: "steel", e: 0.6 }));
    out.push(box(x - r * 0.68, y - 0.4, z + 3.2, x + r * 0.68, y + 0.4, z + 3.3, "#55595d"), box(x - 0.4, y - r * 0.68, z + 3.2, x + 0.4, y + r * 0.68, z + 3.3, "#55595d"));
  }
  return out;
}

/**
 * An earth block (v0.9 E276; a box before): a solid brass bar screwed flat to the backplate through a screw at each end;
 * a screw on its front for each terminal and the wire's hole in its side under it, in one row, or two for a *Double* one.
 * Drawn 7 mm a terminal, as its mock-up is, and made its size.
 */
export function earthBlockModel(s: Size, terminals: number, double: boolean): Solid[] {
  const per = Math.max(1, double ? Math.ceil(terminals / 2) : terminals);
  const pitch = 7;
  const [W, H, D] = [per * pitch + 16, double ? 26 : 16, 20];
  const out: Solid[] = [box(0, 0, 0, W, H, D, "#c9a24a", { m: "metal" })];
  for (const x of [4, W - 4]) out.push(round(x, H / 2, 2.9, D - 0.05, D + 0.03, "#3a2f18"), round(x, H / 2, 2.5, D - 1, D + 0.3, "#c9cdd1", { m: "steel" }), box(x - 1.8, H / 2 - 0.3, D + 0.3, x + 1.8, H / 2 + 0.3, D + 0.4, "#3a3e42"), box(x - 0.3, H / 2 - 1.8, D + 0.3, x + 0.3, H / 2 + 1.8, D + 0.4, "#3a3e42"));
  (double ? [6.5, H - 6.5] : [H / 2]).forEach((y, k) => {
    for (let i = 0; i < per; i++) {
      const x = 8 + (i + 0.5) * pitch;
      out.push(round(x, y, 2.4, D - 0.05, D + 0.03, "#3a2f18"), round(x, y, 2, D - 0.6, D + 0.4, "#c9cdd1", { m: "steel" }), box(x - 1.7, y - 0.26, D + 0.4, x + 1.7, y + 0.26, D + 0.5, "#3a3e42"));
      // Its wire's hole in the side under it, each side for a single one.
      const edge = double ? (k ? H : 0) : H;
      out.push(round(x, D * 0.5, 1.7, edge, edge + (edge ? 0.25 : -0.25), "#2a2210", { axis: "y" }));
      if (!double) out.push(round(x, D * 0.5, 1.7, 0, -0.25, "#2a2210", { axis: "y" }));
    }
  });
  return scaled(out, s.w / W, s.h / H, s.d / D);
}

/** A contactor's auxiliaries (v0.9 E276): what's built in, by its device, and each contact on the schematic past them. */
export interface ContactorAux {
  builtIn: "" | "no" | "nc" | "nonc";
  /** Each contact past what's built in, NO or NC, and its two terminals as the schematic numbers them: on a block on its front. */
  more: { kind: "no" | "nc"; nums: [string, string] }[];
  /** Its coil's voltage for its label (*24 V AC*), and its rating (*AC-3  9 A*); either empty, none. */
  coil: string;
  rated: string;
  /** How far its added block stands proud of it, mm (v0.9 E276, ruled 22 Dec 2026: its device's; 34 to start). */
  blockD?: number;
}
/**
 * A three-pole contactor (v0.9 E276), dark grey: its base with its fixing slots; its main terminals at each end (*1/L1*,
 * *3/L2*, *5/L3*; *2/T1*, *4/T2*, *6/T3*) and those of the auxiliaries built in beside them, marked on its front (*13NO*
 * *14NO*, *21NC* *22NC*; none to start); its coil's A1 and A2 on a step at its top, an orange label for its coil's voltage
 * between them; in the middle of its front a window with an orange carrier in it, which goes in while its coil's on
 * (Simulate: *plunger*), and an orange tab beside it. A block on its front, of 2 or 4, for its contacts on the schematic
 * past those built in, numbered as the schematic numbers them; none where there are none, standing proud of its depth
 * as one fitted to it does. Drawn 45 wide (56 with two built in), 90 high and 86 deep, and made its size.
 */
export function contactorModel(s: Size, aux: ContactorAux = { builtIn: "", more: [], coil: "", rated: "" }): Solid[] {
  const both = aux.builtIn === "nonc";
  const [W, H, D] = [both ? 56 : 45, 90, 86];
  const [B, B2, BASE, O, ink] = ["#4a5157", "#555d64", "#2c3136", "#f07a1e", "#e6e8ea"];
  // Its body from 5 to 85 down, its base past it each end for its fixings.
  const y = (v: number) => v + 5;
  const out: Solid[] = [box(0, 0, 0, W, H, 8, BASE)];
  for (const v of [2.5, H - 2.5]) out.push(box(W / 2 - 4, v - 1.2, 8, W / 2 + 4, v + 1.2, 8.05, "#0c0d0e"));
  out.push(prism([[y(0), 8], [y(0), 46], [y(7), 46], [y(7), 60], [y(20), 60], [y(20), D], [y(62), D], [y(62), 60], [y(73), 60], [y(73), 46], [y(80), 46], [y(80), 8]], [0, W], B, { axis: "x" }));
  const mains = aux.builtIn ? [7, 18, 29] : [11, 22.5, 34];
  const extra: [number, string, string, string][] = aux.builtIn === "no" ? [[40, "13", "14", "NO"]] : aux.builtIn === "nc" ? [[40, "21", "22", "NC"]] : both ? [[40, "13", "14", "NO"], [51, "21", "22", "NC"]] : [];
  for (const x of [...mains, ...extra.map((e) => e[0])]) for (const [v0, v1] of [[7, 20], [62, 73]] as const) out.push(box(x + 5.5 - 0.6, y(v0), 56, x + 5.5 + 0.6, y(v1), 63, B2));
  const term = (x: number, top: string, bot: string) => {
    out.push(...head(x, y(15.5), 60, 3), text(x, y(10.8), 60.05, 2, top, ink), ...head(x, y(66.5), 60, 3), text(x, y(72.4), 60.05, 2, bot, ink));
    out.push(box(x - 2.6, 0, 24, x + 2.6, -0.25, 32, "#0c0d0e"), box(x - 2.6, H, 24, x + 2.6, H + 0.25, 32, "#0c0d0e"));
  };
  mains.forEach((x, i) => term(x, `${2 * i + 1}/L${i + 1}`, `${2 * i + 2}/T${i + 1}`));
  for (const [x, t, b] of extra) term(x, t, b);
  // Its coil's terminals on a step at its top, its label orange between them.
  out.push(...head(9, y(3.5), 46, 2.2), text(5, y(4.3), 46.05, 1.6, "A1", ink), ...head(W - 9, y(3.5), 46, 2.2), text(W - 4.5, y(4.3), 46.05, 1.6, "A2", ink));
  out.push(box(15, y(1.6), 46, W - 15, y(5.4), 46.1, O));
  if (aux.coil) out.push(text(W / 2, y(4.4), 46.15, 2, aux.coil, "#3a2410"));
  out.push(text(4, y(26), D + 0.05, 2.6, "Contactor", ink, { anchor: "start" }));
  if (aux.rated) out.push(text(4, y(30.5), D + 0.05, 2.4, aux.rated, ink, { anchor: "start" }));
  // What's built in, marked on its front.
  extra.forEach(([, t, b, k], i) => out.push(text(W - 3, y(25.5 + i * 2.9), D + 0.05, 1.9, `${t}${k}`, ink, { anchor: "end" }), text(W - 3, y(55.5 + i * 2.9), D + 0.05, 1.9, `${b}${k}`, ink, { anchor: "end" })));
  out.push(box(3.5, y(34), D, 14, y(46), D + 0.8, B2));
  const mx = W / 2;
  out.push(box(mx - 6.5, y(27), D, mx + 10.5, y(52), D + 1.6, B2), box(mx - 4.5, y(33), D + 1.55, mx + 8.5, y(46), D + 1.65, "#16191c"));
  out.push(group("plunger", [mx + 2, y(39.5)], [box(mx - 3.5, y(34), D - 2, mx + 1.7, y(45), D + 2.6, O), box(mx + 2.3, y(34), D - 2, mx + 7.5, y(45), D + 2.6, O)], { to: { dz: -2.6 } }));
  out.push(box(mx - 1.5, y(31), D + 1.6, mx + 5.5, y(35), D + 3.2, B2), box(mx + 12.5, y(37.5), D, mx + 18, y(43), D + 0.6, O), box(mx - 8.5, y(48), D, mx + 14.5, y(57), D + 0.9, B2));
  const shown = aux.more.slice(0, 4);
  if (shown.length) {
    // A block of 2 or 4 on its front, as many as it takes, numbered as the schematic numbers them; standing proud by its
    // device's size (v0.9 E276, ruled 22 Dec 2026), in real mm however the body's scaled to its depth.
    const z1 = D + ((aux.blockD ?? 34) * D) / Math.max(1, s.d);
    out.push(box(6, y(22), D, W - 6, y(60), z1, B));
    const n = shown.length > 2 ? 4 : 2;
    const xs = Array.from({ length: n }, (_, i) => 6 + ((i + 0.5) * (W - 12)) / n);
    shown.forEach((c, i) => {
      const x = xs[i]!;
      out.push(...head(x, y(26.5), z1, 2), ...head(x, y(55.5), z1, 2), text(x, y(31.6), z1 + 0.05, 1.7, c.nums[0], ink), text(x, y(52.4), z1 + 0.05, 1.7, c.nums[1], ink));
    });
    const no = shown.filter((c) => c.kind === "no").length;
    const nc = shown.length - no;
    out.push(box(10, y(38), z1, W - 10, y(44), z1 + 0.1, B2), text(W / 2, y(42), z1 + 0.15, 2.2, [no ? `${no} NO` : "", nc ? `${nc} NC` : ""].filter(Boolean).join("  "), ink));
  }
  return scaled(out, s.w / W, s.h / H, s.d / D);
}

/** A modular device's profile, 85 high (v0.9 E276): its terminals' shoulders, its nose from 19 to 66, `D` deep. */
const profile = (x0: number, x1: number, D: number, c: string): Solid => prism([[0, 5], [0, 44], [11, 44], [13, 50], [19, 50], [19, D], [66, D], [66, 50], [72, 50], [74, 44], [85, 44], [85, 5]], [x0, x1], c, { axis: "x" });
/** A modular device's wire into its terminal from above (`top`) or below. */
const wireIn = (x: number, top: boolean): Solid => box(x - 2.6, top ? 0 : 85, 24, x + 2.6, top ? -0.25 : 85.25, 32, "#0c0d0e");

/**
 * A modular switch disconnector (v0.9 E158, drawn as real ones are since v0.9 E276): the MCB's body and screws (v0.9
 * E272), a module a pole; one wide red handle across them in a dark window, down while it's off and up while it's on
 * (Simulate: *toggle*); above the window its strip, green while it's off and red while it's on (Simulate: *closed*), the
 * same way round as an MCB's mark (ruled 21 Dec 2026, turning round E158's grey and green); its rating on its front.
 */
export function switchModel(s: Size, poles: number, says = ""): Solid[] {
  const n = Math.max(1, poles);
  const [W, D] = [18 * n, 70];
  const out: Solid[] = [];
  for (let i = 0; i < n; i++) mcbModule(i * 18, 18, false, "#e6e7e4", out);
  for (let i = 1; i < n; i++) out.push(box(i * 18 - 0.2, 0, 5, i * 18 + 0.2, 85, 44.05, "#cfd0cd"));
  if (says) out.push(text(W / 2, 27, D + 0.05, Math.min(4, (W * 1.4) / Math.max(1, says.length)), says, "#3c4146"));
  out.push(text(W / 2, 33.5, D + 0.05, Math.min(2.4, W / 7), "Isolator", "#6a7075"));
  const [w0, w1] = [41, 61];
  out.push(box(3, w0, D - 5, W - 3, w1, D + 0.06, "#2a2c2e"));
  out.push(box(3, 36.5, D, W - 3, 39.6, D + 0.2, "#2a9a4b", { shows: "closed", on: "#d22a1f" }));
  const hy = w1 - 7;
  const handle = prism([[hy, D + 0.1], [hy, D + 4], [hy + 1.2, D + 6], [hy + 5.2, D + 6], [hy + 6, D + 4], [hy + 6, D + 0.1]], [3.6, W - 3.6], TONE.red, { axis: "x", m: "gloss" });
  out.push(group("toggle", [W / 2, (w0 + w1) / 2], [handle], { dy: 0, to: { dy: w0 + 1 - hy } }));
  return scaled(out, s.w / W, s.h / 85, s.d / D);
}

/**
 * A modular fuse holder (v0.9 E276): light grey, an orange clip on the rail behind; a carrier a pole that hinges out from
 * its top, a slot at its top to pull it by, and a label with what its device prints (its fuse's size) over its rating;
 * its terminals at each end. No blown-fuse light (18 Dec 2026): in Simulate an open one's carriers stand out of it
 * (*blown*). Drawn 18 a pole, 85 × 66, and made its size.
 */
export function fuseModel(s: Size, poles: number, says: string, prints = ""): Solid[] {
  const n = Math.max(1, poles);
  const [W, D] = [18 * n, 66];
  const [C, ink] = ["#dcdedf", "#3c4146"];
  const out: Solid[] = [profile(0, W, D - 4, C), box(2, 30, 0, W - 2, 42, 5, "#f07f1f")];
  const carriers: Solid[] = [];
  for (let i = 0; i < n; i++) {
    const [x0, x] = [i * 18, i * 18 + 9];
    out.push(...head(x, 5.5, 44, 3, "#2a2c2e"), ...head(x, 79.5, 44, 3, "#2a2c2e"), wireIn(x, true), wireIn(x, false));
    carriers.push(box(x0 + 1.2, 21, D - 4, x0 + 16.8, 64, D, "#e8e9ea"), box(x0 + 1.2, 63.4, D - 4, x0 + 16.8, 64, D + 0.05, "#b5b8ba"));
    carriers.push(box(x0 + 4, 21.5, D, x0 + 14, 24.5, D + 0.1, "#2a2c2e"), box(x0 + 3, 29, D, x0 + 15, 44, D + 0.1, "#f6f6f2"));
    if (prints) carriers.push(text(x, 34, D + 0.15, Math.min(2.4, 17 / Math.max(1, prints.length)), prints, ink));
    if (says) carriers.push(text(x, 40.5, D + 0.15, Math.min(3.4, 20 / Math.max(1, says.length)), says, ink));
    for (const v of [50, 54, 58]) carriers.push(box(x0 + 5, v, D, x0 + 13, v + 1, D + 0.08, "#c6c9cb"));
  }
  out.push(group("blown", [W / 2, 42], carriers, { to: { dz: 5 } }));
  return scaled(out, s.w / W, s.h / 85, s.d / D);
}

/**
 * A timer relay (v0.9 E276): bright orange, as it's commonly made, to set it apart from the plain modular parts; its
 * terminals' numbers in a printed table at each end; its three dials light grey on their scales; *U* green while it's
 * supplied (Simulate: *coil*) and *R* red while its output's on (*timed*). Drawn 85 × 65, at least 22.5 wide, and made its size.
 */
export function timerModel(s: Size): Solid[] {
  const W = Math.max(22.5, (s.w * 85) / s.h);
  const [D, O, ink] = [65, "#f07a1e", "#2a1a0e"];
  const out: Solid[] = [profile(0, W, D, O), box(2, 30, 0, W - 2, 42, 5, "#3a3f44")];
  for (const v of [5.5, 79.5]) {
    out.push(box(2, v - 4, 44, W - 2, v + 4, 44.05, "#3a3f44"));
    for (let i = 0; i < 4; i++) {
      const x = 6 + i * ((W - 12) / 3);
      out.push(...head(x, v, 44.05, Math.min(2.5, W / 14)), wireIn(x, v < 40));
    }
  }
  const table = (v: number, rows: string[][]) => {
    out.push(box(3, v, D, W - 3, v + 9, D + 0.04, ink), box(3.3, v + 0.3, D + 0.04, W - 3.3, v + 8.7, D + 0.06, O), box(3, v + 4.35, D + 0.06, W - 3, v + 4.65, D + 0.08, ink));
    for (let i = 1; i < 4; i++) out.push(box(3 + (i * (W - 6)) / 4 - 0.15, v, D + 0.06, 3 + (i * (W - 6)) / 4 + 0.15, v + 9, D + 0.08, ink));
    rows.forEach((r, k) => r.forEach((t, i) => out.push(text(3 + ((i + 0.5) * (W - 6)) / 4, v + 3.6 + k * 4.4, D + 0.1, Math.min(2.6, W / 14), t, ink))));
  };
  table(20.5, [["A1", "S", "A2", ""], ["35", "36", "38", "45"]]);
  table(56, [["25", "26", "28", "46"], ["15", "16", "18", "48"]]);
  const dial = (v: number, scale: string[]) => {
    const cx = W / 2 + 3;
    scale.forEach((t, i) => {
      const a = ((-135 + (270 * i) / (scale.length - 1)) * Math.PI) / 180;
      if (t) out.push(text(cx + Math.sin(a) * 6.6, v - Math.cos(a) * 6.6 + 0.9, D + 0.05, 1.7, t, ink));
    });
    out.push(round(cx, v, 3.9, D, D + 3.2, "#c9cdd0"), box(cx - 0.45, v - 3.2, D + 3.2, cx + 0.45, v + 0.6, D + 3.3, "#2a2d30"));
  };
  dial(35, ["1", "", "3", "", "5", "", "7", "", "10"]);
  dial(45.5, ["s", "", "m", "", "h", "", "d"]);
  dial(51.5, []);
  out.push(lamp(5.5, 34, D, 1.4, "coil", "#35e06a", "#1e3a26"), text(5.5, 38.4, D + 0.05, 1.8, "U", ink));
  out.push(lamp(5.5, 45, D, 1.4, "timed", "#ff3b2e", "#4a1f1a"), text(5.5, 49.4, D + 0.05, 1.8, "R", ink));
  return scaled(out, s.w / W, s.h / 85, s.d / D);
}

/**
 * A panel thermostat (v0.9 E276; a timer's model with one dial before), clip-on, light grey: a big dial on a °C scale, red
 * where it switches a heater (its contact opens as it warms) and blue where it switches a fan, as `thermostatDial()`
 * says, plain where neither's said; its two terminals at its foot. Drawn 33 × 60 × 43 and made its size.
 */
export function thermostatModel(s: Size, contact: "no" | "nc" | "co" | undefined): Solid[] {
  const [W, H, D] = [33, 60, 43];
  const [G, ink] = ["#d3d6d6", "#3c4146"];
  const c = thermostatDial(contact);
  const out: Solid[] = [box(2, 4, 0, W - 2, H - 4, 5, "#3a3f44"), prism([[0, 5], [0, D - 3], [3, D], [W - 3, D], [W, D - 3], [W, 5]], [0, H], G, { axis: "y" })];
  const [cx, cy] = [W / 2, 22];
  for (let i = 0; i <= 12; i++) {
    const a = ((-135 + (270 * i) / 12) * Math.PI) / 180;
    const r0 = i % 2 ? 12.3 : 11.6;
    out.push(box(cx + Math.sin(a) * r0 - 0.3, cy - Math.cos(a) * r0 - 0.3, D, cx + Math.sin(a) * r0 + 0.3, cy - Math.cos(a) * r0 + 0.3, D + 0.05, ink));
  }
  ["0", "10", "20", "30", "40", "50", "60"].forEach((t, i) => {
    const a = ((-135 + (270 * i) / 6) * Math.PI) / 180;
    out.push(text(cx + Math.sin(a) * 14.4, cy - Math.cos(a) * 14.4 + 0.9, D + 0.05, 2, t, ink));
  });
  out.push(round(cx, cy, 9.6, D, D + 6, c, { m: "gloss", e: 0.8 }));
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 * Math.PI) / 180;
    out.push(box(cx + Math.sin(a) * 9.4 - 0.4, cy - Math.cos(a) * 9.4 - 0.4, D + 0.5, cx + Math.sin(a) * 9.4 + 0.4, cy - Math.cos(a) * 9.4 + 0.4, D + 5.5, c));
  }
  out.push(box(cx - 0.6, cy - 8.5, D + 6, cx + 0.6, cy - 2, D + 6.1, "#ffffff"), text(cx, 41, D + 0.05, 3, "°C", ink));
  if (contact === "nc" || contact === "no") out.push(text(cx, 45.5, D + 0.05, 1.8, contact === "nc" ? "Heating (NC)" : "Cooling (NO)", "#6a7075"));
  for (const x of [10, 23]) out.push(box(x - 3.4, 48, D - 1, x + 3.4, 56, D + 0.05, "#2a2c2e"), ...head(x, 52, D + 0.05, 2.2), box(x - 2.4, H, 8, x + 2.4, H + 0.25, 16, "#0c0d0e"));
  out.push(text(10, 58.6, D + 0.05, 1.7, "1", ink), text(23, 58.6, D + 0.05, 1.7, "2", ink));
  return scaled(out, s.w / W, s.h / H, s.d / D);
}


/**
 * How a block's lever lies, degrees clockwise from straight up by its short end (v0.9 E271, ruled 20 Dec 2026): straight
 * across when it's off, its long end to the right; tilted 28° while it's on, its short end up to the left. Judged by eye.
 */
export const BLOCK_TURN = { off: -90, on: -28 } as const;

/** A model drawn at one size made another (v0.9 E271): across by `kx`, down by `ky`, out by `kz`; a round thing by the least of its two. */
function scaled(ss: readonly Solid[], kx: number, ky: number, kz: number): Solid[] {
  const axes = (axis: "x" | "y" | "z" = "z"): [number, number, number] => (axis === "z" ? [kx, ky, kz] : axis === "x" ? [ky, kz, kx] : [kx, kz, ky]);
  return ss.map((s): Solid => {
    switch (s.t) {
      case "box":
        return { ...s, x: [s.x[0] * kx, s.x[1] * kx], y: [s.y[0] * ky, s.y[1] * ky], z: [s.z[0] * kz, s.z[1] * kz] };
      case "turned": {
        const [a, b, c] = axes(s.axis);
        return { ...s, at: [s.at[0] * a, s.at[1] * b], prof: s.prof.map(([r, z]): [number, number] => [r * Math.min(a, b), z * c]) };
      }
      case "prism": {
        const [a, b, c] = axes(s.axis);
        return { ...s, pts: s.pts.map(([x, y]): [number, number] => [x * a, y * b]), h: [s.h[0] * c, s.h[1] * c] };
      }
      case "text":
        return { ...s, at: [s.at[0] * kx, s.at[1] * ky], z: s.z * kz, mm: s.mm * Math.min(kx, ky) };
      case "paths":
        return { ...s, at: [s.at[0] * kx, s.at[1] * ky], z: s.z * kz, size: s.size * Math.min(kx, ky) };
      case "group":
        return {
          ...s,
          at: [s.at[0] * kx, s.at[1] * ky],
          ...(s.dy !== undefined ? { dy: s.dy * ky } : {}),
          ...(s.dz !== undefined ? { dz: s.dz * kz } : {}),
          ...(s.to ? { to: { ...(s.to.dx !== undefined ? { dx: s.to.dx * kx } : {}), ...(s.to.dy !== undefined ? { dy: s.to.dy * ky } : {}), ...(s.to.dz !== undefined ? { dz: s.to.dz * kz } : {}) } } : {}),
          parts: scaled(s.parts, kx, ky, kz),
        };
    }
  });
}

/** A screw head standing proud of `z`: its recess, its silver head and its slot (v0.9 E272). */
const head = (x: number, y: number, z: number, r: number, recess = "#141618"): Solid[] => [
  round(x, y, r * 1.35, z - 0.05, z + 0.03, recess),
  round(x, y, r, z + 0.03, z + 0.55, "#c4c8cc", { m: "steel" }),
  box(x - r * 0.85, y - r * 0.13, z + 0.55, x + r * 0.85, y + r * 0.13, z + 0.65, "#1b1d20"),
];
/** A wire's way in, on a face looking up (`dir` -1) or down (1) the panel. */
const entry = (x0: number, x1: number, y: number, z0: number, z1: number, dir: number): Solid => box(x0, y, z0, x1, y + dir * 0.25, z1, "#0c0d0e");
/**
 * A modular breaker's body a module of `W`, 85 high and 70 deep (v0.9 E272): its terminals on its shoulders, its window.
 * A module at `x0`, its screws' heads at `ends` (one at each end, or an RCBO's two at its load end, its foot).
 */
function mcbModule(x0: number, W: number, rcbo: boolean, c: string, out: Solid[]): void {
  const [H, D] = [85, 70];
  out.push(prism([[0, 5], [0, 44], [11, 44], [13, 50], [19, 50], [19, D], [66, D], [66, 50], [72, 50], [74, 44], [H, 44], [H, 5]], [x0, x0 + W], c, { axis: "x" }));
  out.push(box(x0 + 2, 30, 0, x0 + W - 2, 42, 5, "#b9bbb8"));
  out.push(box(x0 - 0.05, 19, 20, x0, 66, D - 2, "#d7d8d5"), box(x0 + W, 19, 20, x0 + W + 0.05, 66, D - 2, "#d7d8d5"));
  const term = (x: number, y: number, top: boolean, r = 3) => out.push(...head(x, y, 44, r), box(x - 3, top ? 0 : H, 22, x + 3, top ? -0.25 : H + 0.25, 32, "#0c0d0e"));
  term(x0 + W / 2, 5.5, true);
  if (rcbo) {
    term(x0 + W * 0.255, 79.5, false, 2.4);
    term(x0 + W * 0.745, 79.5, false, 2.4);
  } else term(x0 + W / 2, 79.5, false);
}
/** A plug-in relay's socket's silver screw, its recess round it (v0.9 E272). */
const silver = (x: number, y: number, z: number, r: number): Solid[] => [round(x, y, r * 1.3, z - 0.05, z + 0.03, "#141618"), round(x, y, r, z + 0.03, z + 0.6, "#c9cdd1", { m: "steel" }), box(x - r * 0.85, y - r * 0.13, z + 0.6, x + r * 0.85, y + r * 0.13, z + 0.7, "#3a3e42")];
/** A pluggable terminal on a part's front, green (v0.9 E272): its screws to the front, its wires in from above (`dir` -1) or below (1). */
function plug(x0: number, x1: number, y0: number, y1: number, z: number, n: number, dir: number, out: Solid[], c = "#2fa24a", c2 = "#278a3e"): void {
  out.push(box(x0, y0, z - 2, x1, y1, z + 9, c));
  const p = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const cx = x0 + (i + 0.5) * p;
    out.push(box(cx - p / 2 + 0.15, y0, z + 9, cx - p / 2 + 0.45, y1, z + 9.05, c2));
    out.push(...head(cx, (y0 + y1) / 2 + dir * 0.8, z + 9, Math.min(1.7, p * 0.32), c2));
    const ey = dir < 0 ? y0 : y1;
    out.push(box(cx - p * 0.3, ey, z + 1, cx + p * 0.3, ey + dir * 0.25, z + 6, "#0b0c0d"));
  }
}
/** A metal-cased DIN supply's body (v0.9 E272): its grey case, its top vented, its front grey above and slate blue below. */
function supplyBody(W: number, H: number, D: number, out: Solid[]): void {
  out.push(box(0, 0, 5, W, H, D - 1, "#c3c8cc", { m: "metal" }), box(1, 1, 0, W - 1, H - 1, 5, "#3a3f44"));
  for (let r = 0; r < 9; r++)
    for (let c = 0; c < 6; c++) {
      const [x, z] = [5 + c * 6 + (r % 2) * 3, 14 + r * 9.5];
      if (x < W - 3) out.push(round(x, z, 1.9, -0.2, 0.3, "#24282c", { axis: "y", sides: 6 }));
    }
  out.push(box(1.2, 1.2, D - 1, W - 1.2, H - 1.2, D, "#d5dade"));
  out.push(prism([[1.2, H * 0.55], [W - 1.2, H * 0.47], [W - 1.2, H - 1.2], [1.2, H - 1.2]], [D, D + 0.25], "#34536e"));
}
const lamp = (x: number, y: number, z: number, r: number, key: string | null, on: string, off: string): Solid => round(x, y, r, z, z + 0.6, off, { m: "lens", ...(key ? { glow: key, on } : {}) });
/**
 * A DC UPS on a rail (v0.9 E272; cased as a supply before): the same body, its alarm contacts' green terminal at its top and
 * its battery's and its DC's at its foot, three lights, *DC OK* lit while it's supplied (Simulate: *power*), *BAT FAIL*
 * and *BAT DISCH.* unlit, as Simulate knows nothing of its battery. Drawn 40 × 125 × 113 and made its size. One that
 * gives AC is a *UPS* on its front, not a DC one.
 */
export function upsModel(s: Size, out: string, ac = false): Solid[] {
  const [W, H, D] = [40, 125, 113];
  const o: Solid[] = [];
  supplyBody(W, H, D, o);
  plug(4, W - 4, 6, 15, D, 6, -1, o);
  const ink = "#3a4148";
  (
    [
      ["DC OK", "power", "#35e06a"],
      ["BAT FAIL", null, "#ff3b2e"],
      ["BAT DISCH.", null, "#ffab1f"],
    ] as const
  ).forEach(([l, k, c], i) => {
    const y = 23 + i * 6;
    o.push(lamp(7, y, D, 1.3, k, c, "#3b3f43"), text(10, y + 1, D + 0.05, 2, l, ink, { anchor: "start" }));
  });
  o.push(box(25, 21, D, 37, 25, D + 0.05, ink), box(25.3, 21.3, D + 0.05, 36.7, 24.7, D + 0.1, "#d5dade"));
  for (let i = 0; i < 6; i++) o.push(round(26.2 + i * 2, 23, 0.7, D + 0.1, D + 0.15, ink));
  o.push(text(5, 78, D + 0.3, 3.2, ac ? "UPS" : "DC UPS", "#eef2f5", { anchor: "start" }));
  if (out) o.push(text(5, 84, D + 0.3, 2.2, `Output ${out}`, "#b9c8d6", { anchor: "start" }));
  o.push(text(11, 100, D + 0.3, 2, "BAT", "#eef2f5"), text(29, 100, D + 0.3, 2, "DC", "#eef2f5"), text(W / 2, 104, D + 0.3, 2.2, "+     -  |  -     +", "#eef2f5"));
  plug(4, W - 4, 108, 118, D, 4, 1, o);
  return scaled(o, s.w / W, s.h / H, s.d / D);
}

/**
 * A block switch disconnector (v0.9 E187, drawn as a real one is since v0.9 E271), to 250 A, generic: a near-black
 * moulded case in one block, its middle standing forward of the bays at each end; a lug a pole in a bay of its own, a
 * flat plated pad with a plain bolt on it, the bay's front wall over the bolt's foot with a U notched in it to reach it
 * through; screwed down between its outer poles. On its front a broad paddle on a hub at its left, red (or black, by its
 * *Handle colours*), *I ON* on white at the hub's top right and *O OFF* on green at its left, behind it; what it prints at
 * its right, its rating over its *Prints* and poles. Drawn at a real one's size (`blockSize`) and made its own.
 */
export function blockSwitchModel(s: Size, poles: number, says: { amps: string; prints: string }, black = false, door = false): Solid[] {
  const [W, H, D] = [blockSize.w, blockSize.h, blockSize.d];
  const n = Math.max(3, Math.min(4, poles));
  const p = W / n;
  const [E, Z, WALL] = [27, 72, 60];
  const [CASE, CASE2, FRONT, DARK, PAD, BOLT] = ["#30363c", "#383f46", "#343a40", "#15181b", "#cfc9ba", "#9aa0a5"];
  const [RED, RED2, HUB] = black ? ["#1f2226", "#2a2e33", "#121416"] : ["#b51712", "#c21d17", "#8f1713"];
  const metal = { m: "metal" as const };
  const steel = { m: "steel" as const };
  const out: Solid[] = [
    // Its middle, and its front standing forward of the bays at each end.
    box(0, E, 0, W, H - E, 66, CASE),
    box(0, E + 4, 66, W, H - E - 4, Z, FRONT),
    box(0, 0, 0, W, E, 14, CASE),
    box(0, H - E, 0, W, H, 14, CASE),
    // A seam on its front, as a moulding has.
    box(W * 0.625 - 0.2, E + 4, Z, W * 0.625 + 0.2, 42, Z + 0.06, DARK),
  ];
  for (const top of [true, false]) {
    const Y = (y: number) => (top ? y : H - y);
    for (let i = 0; i <= n; i++) {
      const x = i * p;
      out.push(box(Math.max(0, x - 1.9), Y(0), 14, Math.min(W, x + 1.9), Y(E), WALL, CASE2));
      if (i && i < n) out.push(box(x - 0.35, Y(-0.05), 14, x + 0.35, Y(9), WALL + 0.06, DARK));
    }
    for (let i = 0; i < n; i++) {
      const [c, l, r] = [(i + 0.5) * p, i * p + 1.9, (i + 1) * p - 1.9];
      const [R, ny, y0] = [6.6, 12.5, 6.5];
      const arc = Array.from({ length: 13 }, (_, k): [number, number] => [c - R * Math.cos((Math.PI * k) / 12), Y(ny + R * Math.sin((Math.PI * k) / 12))]);
      // The bay's front wall, a U notched in it to reach the bolt through.
      out.push(prism([[l, Y(y0)], [c - R, Y(y0)], ...arc, [c + R, Y(y0)], [r, Y(y0)], [r, Y(E)], [l, Y(E)]], [52, WALL], CASE2));
      // Its lug: a flat plated pad, and a plain bolt on it.
      out.push(box(c - 10, Y(2.5), 27, c + 10, Y(E), 32, PAD, metal));
      out.push(round(c, Y(14.5), 6, 32, 33.2, BOLT, steel), round(c, Y(14.5), 5, 33.2, 39, BOLT, { ...steel, sides: 6 }), round(c, Y(14.5), 2.6, 39, 39.1, DARK, { sides: 6 }));
    }
    // Where it's screwed down, between its outer poles.
    for (const x of [p, W - p]) out.push(round(x, Y(21), 3.6, WALL, WALL + 0.2, DARK), box(x - 3, Y(E), 66, x + 3, Y(E + 3.4), 66.15, DARK));
  }
  // Its marks, behind its lever: OFF on green at the hub's left, ON on white at its top right.
  const [cx, cy] = [45, H / 2];
  out.push(box(4, 50, Z, 33, 79, Z + 0.4, "#2a9a4b"), text(9.5, 57, Z + 0.5, 6.2, "O", TONE.white), text(9.8, 64.5, Z + 0.5, 4, "OFF", TONE.white));
  out.push(box(50, 41, Z, 83, 70, Z + 0.4, "#f2f3f1"), text(77, 47.5, Z + 0.5, 6.2, "I", DARK), text(76.6, 54.5, Z + 0.5, 4, "ON", DARK));
  // What it prints: its rating, over its Prints and its poles, each fitted to the plate.
  const fit = (t: string, mm: number) => Math.min(mm, 38 / Math.max(0.01, textWidth(t, 1)));
  const under = [says.prints, `${n}P`].filter(Boolean).join("   ");
  out.push(box(88, 41, Z, 134, 92, Z + 0.4, "#23282d"), box(91, 45, Z + 0.4, 131, 46.2, Z + 0.5, "#e8eaea"));
  if (says.amps) out.push(text(91, 54, Z + 0.5, fit(says.amps, 6.4), says.amps, TONE.white, { anchor: "start" }));
  out.push(text(91, 62, Z + 0.5, fit(under, 3.6), under, "#cfd3d5", { anchor: "start" }));
  for (const y of [70, 76, 82]) out.push(box(91, y, Z + 0.4, 131, y + 0.35, Z + 0.5, "#8d949a"));
  out.push(box(119, 84, Z + 0.4, 131, 88, Z + 0.5, "#2a9a4b"));
  // The socket a side handle's shaft would go in.
  out.push(turned(60, 40, [[4, W], [9, W], [9, W + 1.2], [4, W + 1.2], [4, W]], "#c9cdd1", { axis: "x", ...steel }), turned(60, 40, [[0, W], [4, W], [4, W + 0.2], [0, W + 0.2]], DARK, { axis: "x" }));
  // Worked from the door (v0.9 E360): no paddle; its shaft's coupling on its hub, a pointer on it that turns with the handle,
  // and *I* and *O* by it, as a real one's body has, so whether it's on shows without looking at the door.
  if (door) {
    out.push(round(cx, cy, 19, Z, 79, HUB, { m: "gloss", e: 1 }));
    // Where its pointer is: off across to the left, on tilted up to the left (BLOCK_TURN).
    out.push(text(cx - 13, cy - 27, Z + 0.5, 7, "I", TONE.white), text(cx - 29, cy + 2.5, Z + 0.5, 7, "O", TONE.white));
    out.push(
      group("turn", [cx, cy], [round(cx, cy, 9, 79, 86, "#c9cdd1", { ...steel, sides: 8 }), box(cx - 2.6, cy - 17, 86, cx + 2.6, cy - 3, 87.5, TONE.white), box(cx - 3.2, cy - 3.2, 86, cx + 3.2, cy + 3.2, 88, DARK)], { turn: BLOCK_TURN.off }),
    );
    return scaled(out, s.w / W, s.h / H, s.d / D);
  }
  // Its lever: a broad moulded paddle, widest over its hub and tapering to both ends, the long end the longer.
  const pad = (k: number, e: number): [number, number][] =>
    (
      [[-7, -41], [7, -41], [10.5, -37.5], [12.5, -28], [18.5, -13], [20.5, 0], [19, 12], [14.5, 28], [12, 46], [11, 67], [9, 69], [-9, 69], [-11, 67], [-12, 46], [-14.5, 28], [-19, 12], [-20.5, 0], [-18.5, -13], [-12.5, -28], [-10.5, -37.5]] as [number, number][]
    ).map(([x, y]) => [cx + x * k, cy + (y < 0 ? y + e : y - e)]);
  out.push(round(cx, cy, 19, Z, 79, HUB, { m: "gloss", e: 1 }));
  out.push(
    group("turn", [cx, cy], [prism(pad(1, 0), [78, 89], RED, { m: "gloss" }), prism(pad(0.82, 1.6), [89, 92.5], RED, { m: "gloss" }), prism(pad(0.6, 3.4), [92.5, D], RED2, { m: "gloss" }), box(cx - 4.2, cy + 58, 80, cx + 4.2, cy + 69.4, 94, DARK)], {
      turn: BLOCK_TURN.off,
    }),
  );
  return scaled(out, s.w / W, s.h / H, s.d / D);
}

/**
 * A moulded-case circuit breaker (v0.9 E268): 3 or 4 pole, a dark moulded case screwed down, a lug terminal a pole at each
 * end between its barriers; on its raised front a toggle in the middle, *I ON* above it and *O OFF* below, and under it
 * its trip unit with a test button, its rating and breaking capacity on it (its *Prints*). Told from a block switch
 * disconnector (E187), whose front is a lever on a round plate. The toggle's up while it's on (*toggle*); tripped
 * (*trip*), it stands midway; at rest, down.
 */
export function mccbModel(s: Size, poles: number, says: string): Solid[] {
  const { w, h, d } = s;
  const n = Math.max(3, Math.min(4, poles));
  const p = w / n;
  const end = h * 0.17;
  const low = d * 0.4;
  const top = d * 0.78;
  const out: Solid[] = [box(0, 0, 0, w, h, low, "#2c3136"), box(0, end, low, w, h - end, top, "#353b41")];
  for (const y of [0, h - end]) for (let i = 0; i <= n; i++) out.push(box(Math.min(w - 1.4, Math.max(0, i * p - 0.7)), y, low, Math.min(w, Math.max(1.4, i * p + 0.7)), y + end, low + d * 0.22, "#2c3136"));
  for (let i = 0; i < n; i++)
    for (const y of [end * 0.5, h - end * 0.5]) {
      const x = (i + 0.5) * p;
      const r = Math.min(p * 0.17, end * 0.22);
      out.push(box(x - p * 0.3, y - end * 0.45, low, x + p * 0.3, y + end * 0.45, low + d * 0.04, TONE.zinc, SCREW));
      out.push(round(x, y, r * 1.35, low + d * 0.04, low + d * 0.055, TONE.steel, SCREW), round(x, y, r, low + d * 0.055, low + d * 0.12, TONE.steel, { ...SCREW, sides: 6 }));
    }
  // Its raised front: the toggle's housing in the middle, and the trip unit's plate below it.
  const face = top;
  const [cx, cy] = [w / 2, end + (h - 2 * end) * 0.38];
  const hw = Math.min(w * 0.22, 16);
  const hh = (h - 2 * end) * 0.24;
  const T = hh * 0.36;
  out.push(box(cx - hw, cy - hh, face, cx + hw, cy + hh, face + d * 0.06, "#41474e"));
  out.push(text(cx, cy - hh - 3.2, face + 0.1, Math.min(4, hw * 0.3), "I ON", TONE.white), text(cx, cy + hh + 4.6, face + 0.1, Math.min(4, hw * 0.3), "O OFF", TONE.white));
  const lever = [box(cx - hw * 0.55, cy - T * 0.55, face + d * 0.06, cx + hw * 0.55, cy + T * 0.55, Math.min(d + 6, face + d * 0.24), TONE.black, { m: "gloss" as const })];
  // Three places from two moves: down at rest, up while it's on, and tripped half way back from down (midway).
  out.push(group("trip", [cx, cy], [group("toggle", [cx, cy], lever, { dy: hh * 0.55, to: { dy: -hh * 0.55 } })], { to: { dy: -hh * 0.55 } }));
  const ty = cy + hh + (h - end - cy - hh) * 0.55;
  const tw = w * 0.38;
  const th = Math.min((h - end - cy - hh) * 0.36, 14);
  out.push(box(cx - tw, ty - th, face, cx + tw, ty + th, face + d * 0.02, "#8d959c"));
  out.push(round(cx + tw * 0.72, ty, Math.min(th * 0.38, 3.2), face + d * 0.02, face + d * 0.05, "#e0a91c", { m: "gloss" }), text(cx + tw * 0.72, ty + th * 0.8, face + d * 0.021, Math.min(2.2, th * 0.3), "T", TONE.black));
  if (says) out.push(text(cx - tw * 0.18, ty + Math.min(1.2, th * 0.15), face + d * 0.021, Math.min(3.6, (tw * 1.3) / Math.max(4, says.length) * 1.6), says, TONE.black));
  return out;
}

/** A rotary switch disconnector: its body, its terminals at each end under clear shrouds, and its front plate with a handle, or for one worked through the door the socket its shaft goes in. */
export function rotaryModel(s: Size, poles: number, door: boolean): Solid[] {
  const end = s.h * 0.24;
  const p = s.w / poles;
  const top = s.d * (door ? 0.94 : 0.84);
  const out: Solid[] = [box(0, end * 0.8, BACK, s.w, s.h - end * 0.8, top, TONE.dark), box(0.5, 0, BACK, s.w - 0.5, s.h, top * 0.55, "#3a3f44")];
  for (let i = 0; i < poles; i++)
    for (const y of [end * 0.42, s.h - end * 0.42]) {
      const x = (i + 0.5) * p;
      out.push(box(x - p * 0.3, y - end * 0.3, top * 0.55, x + p * 0.3, y + end * 0.3, top * 0.62, TONE.brass, SCREW), ...screw(x, y, top * 0.62, Math.min(4, p * 0.2)));
    }
  for (const y of [0, s.h - end * 0.8]) out.push(box(0.5, y, top * 0.55, s.w - 0.5, y + end * 0.8, top * 0.86, "#9fc3dd", { m: "clear" }));
  const [cx, cy] = [s.w / 2, s.h / 2];
  const r = Math.min(s.w, s.h - end * 1.6) * 0.36;
  // Worked from the door (v0.9 E360): the socket its shaft goes in on a coupling that turns with the handle, a white
  // pointer on it, and *I* and *O* by it, so its body shows whether it's on.
  if (door) {
    const t = Math.min(r * 0.45, 5);
    return [
      ...out,
      round(cx, cy, r, top, top + (s.d - top) * 0.3, "#708593", { m: "gloss" }),
      // Off straight up, on a quarter turn to the right.
      text(cx, cy - r * 0.74, top + (s.d - top) * 0.3 + 0.05, t, "O", TONE.white),
      text(cx + r * 0.76, cy + t * 0.35, top + (s.d - top) * 0.3 + 0.05, t, "I", TONE.white),
      group("turn", [cx, cy], [round(cx, cy, r * 0.5, top + (s.d - top) * 0.3, s.d, "#8ba0ae", { m: "gloss" }), box(cx - r * 0.06, cy - r * 0.48, s.d, cx + r * 0.06, cy - r * 0.12, s.d + 0.2, TONE.white)], { turn: 0 }),
    ];
  }
  return [
    ...out,
    round(cx, cy, r, top, top + (s.d - top) * 0.3, "#708593", { m: "gloss" }),
    group("turn", [cx, cy], [prism([[cx - r * 0.22, cy - r * 0.95], [cx + r * 0.22, cy - r * 0.95], [cx + r * 0.3, cy + r * 0.95], [cx - r * 0.3, cy + r * 0.95]], [top + (s.d - top) * 0.3, s.d], "#8ba0ae", { m: "gloss" }), box(cx - r * 0.05, cy - r * 0.85, s.d, cx + r * 0.05, cy - r * 0.4, s.d + 0.2, TONE.white)], { turn: 0 }),
  ];
}

/**
 * A plug-in relay on its socket (v0.9 E128, drawn as a real one is since v0.9 E272), 2 or 4 changeovers (`co`), as wide as
 * its device: the socket dark grey, its release clip orange at its foot, the commons' terminals at its bottom with A1 and A2
 * just above them, the relay's seat, and its NC and NO above it at the top, each terminal's number by it (11, 21…; A1,
 * A2; 14, 12…), silver screws, ribs between the terminals. The relay its long side out, in a clear case with its works
 * inside, a red lever in its corner, over to manual while it's flagged by hand (Simulate: *lever*, v0.9 E349), and a
 * small red light, lit only while its coil's energised (Simulate: *coil*), never by the flag. Drawn 78 high and 59.2 deep and made its size.
 */
export function relayModel(s: Size, co: 2 | 4 = 4): Solid[] {
  const W = s.w;
  // Its flag's top the front.
  const [H, D] = [78, 59.2];
  const out: Solid[] = [];
  out.push(prism([[0, 5], [0, 17], [10, 17], [10, 24], [20, 24], [20, 21], [49, 21], [49, 24], [59, 24], [59, 17], [72, 17], [72, 5]], [0, W], "#2d3034", { axis: "x" }));
  out.push(box(1, 30, 0, W - 1, 42, 5, "#24272a"));
  const p = W / co;
  const xs = Array.from({ length: co }, (_, i) => (i + 0.5) * p);
  // Its ribs, between the terminals: clear of their screws.
  for (let i = 1; i < co; i++) for (const [y0, y1] of [[0, 20], [49, 72]] as const) out.push(box(i * p - 0.2, y0, 5, i * p + 0.2, y1, 24.05, "#1d1f22"));
  const r = Math.min(2.1, p * 0.31);
  const ink = "#d9dcde";
  const row = (y: number, z: number, outer: number | null, labels: string[], at = xs) =>
    labels.forEach((l, i) => {
      out.push(...silver(at[i]!, y, z, r), text(at[i]!, y + (outer === -1 ? 4.5 : -3.2), z + 0.05, 1.7, l, ink));
      if (outer !== null) out.push(entry(at[i]! - r, at[i]! + r, outer === -1 ? 0 : 72, 7, 13, outer));
    });
  const n = (a: number) => xs.map((_, i) => String((i + 1) * 10 + a));
  row(5, 17, -1, n(4));
  row(14.5, 24, null, n(2));
  for (const x of xs) out.push(box(x - r, 10, 18, x + r, 9.75, 22, "#0c0d0e"));
  const coil = [W * 0.24, W * 0.76];
  row(53.5, 24, null, ["A1", "A2"], coil);
  for (const x of coil) out.push(box(x - 2, 59, 18, x + 2, 59.25, 22, "#0c0d0e"));
  row(66, 17, 1, n(1));
  out.push(text(W / 2, 47.2, 21.05, 1.6, `${co} CO`, "#8b9196"));
  out.push(box(W / 2 - Math.min(5.5, W * 0.35), 72, 4, W / 2 + Math.min(5.5, W * 0.35), 78, 11, "#ef7d1d"), box(W / 2 - Math.min(5.5, W * 0.35), 76, 11, W / 2 + Math.min(5.5, W * 0.35), 78, 15, "#ef7d1d"));
  // The relay, its long side out: clear, its works inside.
  const RW = Math.min(W - 2, co > 2 ? 21 : 13.5);
  const [rx, cx] = [(W - RW) / 2, W / 2];
  const [y0, y1, zb, zt] = [21, 48.5, 21, 57];
  out.push(box(rx, y0, zb, rx + RW, y1, zb + 3.5, "#e7e8e5"));
  out.push(box(rx + 2, y0 + 1.5, zb + 3.5, rx + RW - 2, y0 + 14, zt - 9, "#d6dade"));
  out.push(round(cx, y0 + 20, Math.min(5.2, RW * 0.3), zb + 6, zt - 6, "#b96a32"));
  out.push(box(rx + 3, y0 + 2, zt - 8, rx + RW - 3, y0 + 16, zt - 3.5, "#f0965a"), box(rx + RW * 0.25, y0 + 4, zt - 3, rx + RW * 0.75, y0 + 13, zt - 1.2, "#f6f6f4"));
  for (let i = 0; i < co; i++) {
    const x = rx + ((i + 0.5) * RW) / co;
    out.push(box(x - 0.6, y0 + 15, zb + 4, x + 0.6, y0 + 17, zt - 4, "#c9a24a", { m: "metal" }));
  }
  out.push(box(rx, y0, zb + 3.5, rx + RW, y1, zt, "#b9cbd8", { m: "clear" }));
  // Its lever (v0.9 E349): over to manual while it's flagged by hand, its light staying dark.
  out.push(group("lever", [rx + RW - 4, y0 + 3], [box(rx + RW - 6.5, y0 + 1.2, zt, rx + RW - 1.4, y0 + 3.8, zt + 2.2, "#d5231a", { m: "gloss" }), round(rx + RW - 2.8, y0 + 5.5, 1.7, zt, zt + 1.4, "#d5231a", { m: "gloss" })], { dy: 0, to: { dy: -3 } }));
  out.push(round(rx + 3.2, y0 + 3.2, 1.1, zt, zt + 0.5, "#5c2420", { m: "lens", glow: "coil", on: "#ff3426" }));
  return scaled(out, 1, s.h / H, s.d / D);
}

/** A thermostat's dial (v0.9 E195): red for heating, whose contact opens as it warms, blue for cooling, whose closes; neither said, plain. */
export const thermostatDial = (contact: "no" | "nc" | "co" | undefined): string => (contact === "nc" ? TONE.red : contact === "no" ? TONE.blue : "#c9cccd");

/** Which edge of a part on its surface is toward the door, or `out`: its face is, as on a backplate. */
export type Toward = "right" | "left" | "up" | "down" | "out";
/** How far a door switch's plunger goes in as the door shuts on it, mm. */
const PRESS = 4;
/**
 * A door switch (v0.9 E209), a contact worked by position: its body with its cover's two screws and its fixings, and its
 * plunger out of the end toward the door, which the door shutting presses in.
 */
export function doorSwitchModel(s: Size, door: Toward): Solid[] {
  const body = "#2f353b", cover = "#3c444b", cap = "#e9ebea";
  if (door === "out") {
    const { w, h, d } = s;
    const r = Math.min(w, h) * 0.17;
    const z = d * 0.72;
    return [
      box(0, 0, 0, w, h, z * 0.3, body),
      box(w * 0.04, h * 0.14, z * 0.3, w * 0.96, h * 0.86, z, cover),
      ...[0.07, 0.93].flatMap((k) => screw(w / 2, h * k, z * 0.3, Math.min(3, h * 0.05))),
      ring(w / 2, h / 2, r, r * 1.6, z, z + (d - z) * 0.35, "#aeb4b8", { m: "metal", e: 0.6 }),
      group("plunger", [w / 2, h / 2], [round(w / 2, h / 2, r, z, d, cap, { e: r * 0.5, m: "gloss" })], { to: { dz: -Math.min(PRESS, (d - z) * 0.5) } }),
    ];
  }
  // Along from its end away from the door, `a`, and across, `b`, as x and y on its surface.
  const flat = door === "right" || door === "left";
  const [L, B] = flat ? [s.w, s.h] : [s.h, s.w];
  const back = door === "left" || door === "up";
  const along = (a: number) => (back ? L - a : a);
  const at = (a: number, b: number): [number, number] => (flat ? [along(a), b] : [b, along(a)]);
  const slab = (a0: number, b0: number, z0: number, a1: number, b1: number, z1: number, c: string, look: Partial<Look> = {}) => box(...at(a0, b0), z0, ...at(a1, b1), z1, c, look);
  const reach = Math.min(16, L * 0.28);
  const end = L - reach;
  const mid = s.d * 0.5;
  const r = Math.min(B * 0.17, s.d * 0.26);
  // A round bar along it, at the middle of its end.
  const bar = (rr: number, a0: number, a1: number, c: string, look: Partial<Look> & { e?: number } = {}) => round(B / 2, mid, rr, along(a0), along(a1), c, { axis: flat ? "x" : "y", ...look });
  const press = Math.min(PRESS, reach * 0.4) * (back ? 1 : -1);
  return [
    slab(0, 0, 0, end, B, s.d * 0.86, body),
    slab(end * 0.06, B * 0.08, s.d * 0.86, end * 0.94, B * 0.92, s.d, cover),
    ...[[0.16, 0.24], [0.84, 0.76]].flatMap(([a, b]) => screw(...at(end * a!, B * b!), s.d, Math.min(2.6, B * 0.1))),
    bar(r * 1.6, end, end + reach * 0.35, "#aeb4b8", { m: "metal", e: 0.6 }),
    group("plunger", [0, 0], [bar(r, end, L, cap, { e: r * 0.5, m: "gloss" })], { to: flat ? { dx: press } : { dy: press } }),
  ];
}

/** A panel heater (v0.9 E195): an aluminium body of upright fins between its end caps, its terminals at its foot. */
export function heaterModel(s: Size): Solid[] {
  const { w, h, d } = s;
  const cap = Math.min(14, h * 0.12);
  const n = Math.max(3, Math.floor(w / 7));
  const fin = w / (n * 2 - 1);
  return [
    box(0, 0, BACK, w, cap, d * 0.92, TONE.dark),
    box(0, h - cap * 1.4, BACK, w, h, d * 0.92, TONE.dark),
    box(1, cap, BACK, w - 1, h - cap * 1.4, d * 0.4, "#8b9298", { m: "metal" }),
    ...Array.from({ length: n }, (_, i) => box(i * fin * 2, cap, d * 0.4, i * fin * 2 + fin, h - cap * 1.4, d, "#b3b9bd", { m: "metal" })),
    ...[-1, 0, 1].flatMap((i) => screw(w / 2 + i * Math.min(9, w * 0.24), h - cap * 0.7, d * 0.92, Math.min(2.4, w * 0.06))),
  ];
}
/**
 * An enclosure light (v0.9 E195): a slim body along its length, held off its surface on a bracket, its front rounded: a
 * clear cover over its rows of LEDs, lit while it's on, and over its switch at the other end; a capped end each way with
 * its lead's socket.
 */
export function lightModel(s: Size): Solid[] {
  const { w, h, d } = s;
  const along = w >= h;
  const [L, B] = along ? [w, h] : [h, w];
  const white = "#e8ebec";
  const at = (a0: number, b0: number, z0: number, a1: number, b1: number, z1: number, c: string, look: Partial<Look> = {}) => (along ? box(a0, b0, z0, a1, b1, z1, c, look) : box(b0, a0, z0, b1, a1, z1, c, look));
  const bar = (pts: [number, number][], a0: number, a1: number, c: string, look: Partial<Look> = {}) => prism(pts, [a0, a1], c, { axis: along ? "x" : "y", ...look });
  const spot = (a: number): [number, number] => (along ? [a, B / 2] : [B / 2, a]);
  const back = d * 0.28;
  const sill = d * 0.56;
  // Its front, rounded: from one edge at the sill over to the other, `k` of its full width and height.
  const front = (k: number): [number, number][] => Array.from({ length: 13 }, (_, i) => [B / 2 - (B / 2) * k * Math.cos((i * Math.PI) / 12), sill + (d - sill) * k * Math.sin((i * Math.PI) / 12)]);
  const tray: [number, number][] = [[B * 0.14, back], [0, d * 0.42], [0, sill], [B, sill], [B, d * 0.42], [B * 0.86, back]];
  const cap = Math.min(L * 0.09, B * 0.7);
  const lit = L - cap - (L - cap * 2) * 0.26;
  // Its LEDs, in three rows along what's lit.
  const pitch = Math.max(5, B * 0.24);
  const n = Math.max(2, Math.floor((lit - cap - pitch * 0.4) / pitch));
  const step = (lit - cap) / n;
  const led = Math.min(step, B * 0.2) * 0.34;
  return [
    at(L * 0.12, B * 0.3, 0, L * 0.88, B * 0.7, d * 0.1, "#cfd4d6", { m: "paint" }),
    ...[0.22, 0.78].map((k) => at(L * k - 7, B * 0.22, d * 0.1, L * k + 7, B * 0.78, back, "#cfd4d6", { m: "paint" })),
    bar(tray, cap * 0.35, L - cap * 0.35, white, { m: "paint" }),
    at(cap, B * 0.1, sill, lit, B * 0.9, sill + 0.8, "#f4f6f6", { m: "lens", glow: "power", on: "#fff6dc" }),
    ...[0.27, 0.5, 0.73].flatMap((b) => Array.from({ length: n }, (_, i) => at(cap + step * (i + 0.5) - led, B * b - led, sill + 0.8, cap + step * (i + 0.5) + led, B * b + led, sill + 2, "#e9dfa8", { m: "lens", glow: "power", on: "#ffffff" }))),
    at(lit, B * 0.1, sill, L - cap, B * 0.9, sill + 0.8, "#555d63"),
    at(lit + (L - cap - lit) * 0.12, B * 0.2, sill + 0.8, lit + (L - cap - lit) * 0.34, B * 0.8, sill + 4, TONE.dark),
    bar(front(0.97), cap, L - cap, "#e4edf0", { m: "clear" }),
    // Its switch, through the cover.
    round(...spot(lit + (L - cap - lit) * 0.66), B * 0.17, sill, d + 1.2, white, { e: 0.8, m: "gloss" }),
    ...([[cap, cap * 0.35, 0], [L - cap, L - cap * 0.35, L]] as const).flatMap(([a0, a1, a2]) => [
      bar(front(1), Math.min(a0, a1), Math.max(a0, a1), white, { m: "paint" }),
      bar([...front(0.78), [B * 0.82, back + 1], [B * 0.18, back + 1]], Math.min(a1, a2), Math.max(a1, a2), white, { m: "paint" }),
      round(...spot((a0 + a1) / 2), Math.min(B * 0.2, cap * 0.28), d * 0.8, d + 0.6, "#4a5157", { e: 0.6 }),
    ]),
  ];
}
/** How a part through a door or a side lies (v0.9 E195): a depth inside it, and a distance out from its outside face, as z in its model. */
interface Through {
  in: (k: number) => number;
  out: (k: number) => number;
  proud: number;
}
/**
 * A louvre (v0.9 E358), a generic part through a door or a side, for air with no fan: outside, its louvred frame on its
 * gasket, as a filter fan's is; inside, a short sleeve round its cut-out, open. Not through anything, the sleeve alone.
 */
export function louvreModel(s: Size, cut: { w: number; h: number }, t: Through | null): Solid[] {
  const { w, h, d } = s;
  const [cx, cy] = [w / 2, h / 2];
  const [a, b] = [Math.min(cut.w, w), Math.min(cut.h, h)];
  const at = t ?? { in: (k: number) => k, out: (k: number) => -k, proud: 0 };
  const out: Solid[] = [];
  if (t) {
    const p = Math.max(4, at.proud);
    const r = Math.min(w, h) * 0.06;
    const n = Math.max(4, Math.round((h * 0.76) / 11));
    const slat = (h * 0.76) / n;
    out.push(
      prism(rounded(0.6, 0.6, w - 0.6, h - 0.6, r), [at.out(0), at.out(1.2)], TONE.black, { m: "rubber" }),
      prism(rounded(0, 0, w, h, r), [at.out(1.2), at.out(p)], "#c3c8ca"),
      ...Array.from({ length: n }, (_, i) => box(w * 0.1, h * 0.12 + i * slat + slat * 0.3, at.out(p), w * 0.9, h * 0.12 + (i + 1) * slat - slat * 0.12, at.out(p + 0.12), "#4b5157")),
    );
  }
  // Its frame inside the cut-out, to its depth.
  const deep = Math.max(2, d);
  const e = 1.5;
  out.push(
    box(cx - a / 2, cy - b / 2, at.in(0), cx + a / 2, cy - b / 2 + e, at.in(deep), "#c3c8ca"),
    box(cx - a / 2, cy + b / 2 - e, at.in(0), cx + a / 2, cy + b / 2, at.in(deep), "#c3c8ca"),
    box(cx - a / 2, cy - b / 2, at.in(0), cx - a / 2 + e, cy + b / 2, at.in(deep), "#c3c8ca"),
    box(cx + a / 2 - e, cy - b / 2, at.in(0), cx + a / 2, cy + b / 2, at.in(deep), "#c3c8ca"),
  );
  return out;
}

/**
 * A filter fan, or an exhaust filter (v0.9 E195), through a door or a side: outside, its louvred frame on its gasket; inside,
 * its filter's housing in the cut-out, and a fan its blades behind a wire guard. `cut` its cut-out's size. Not through
 * anything (`t` null), what's inside alone.
 */
export function filterModel(s: Size, fan: boolean, cut: { w: number; h: number }, t: Through | null): Solid[] {
  const { w, h, d } = s;
  const [cx, cy] = [w / 2, h / 2];
  const [a, b] = [Math.min(cut.w, w), Math.min(cut.h, h)];
  const at = t ?? { in: (k: number) => k, out: (k: number) => -k, proud: 0 };
  const out: Solid[] = [];
  if (t) {
    const p = at.proud;
    const r = Math.min(w, h) * 0.06;
    const n = Math.max(4, Math.round((h * 0.76) / 11));
    const slat = (h * 0.76) / n;
    out.push(
      prism(rounded(0.6, 0.6, w - 0.6, h - 0.6, r), [at.out(0), at.out(1.2)], TONE.black, { m: "rubber" }),
      prism(rounded(0, 0, w, h, r), [at.out(1.2), at.out(p)], "#c3c8ca"),
      ...Array.from({ length: n }, (_, i) => box(w * 0.1, h * 0.12 + i * slat + slat * 0.3, at.out(p), w * 0.9, h * 0.12 + (i + 1) * slat - slat * 0.12, at.out(p + 0.12), "#4b5157")),
    );
  }
  const deep = fan ? d * 0.34 : d * 0.86;
  out.push(prism(rounded(cx - a / 2, cy - b / 2, cx + a / 2, cy + b / 2, 3), [at.in(0), at.in(deep)], "#3a4046"));
  if (!fan) {
    // Its mat, behind a lattice.
    const bars = 5;
    out.push(box(cx - a * 0.42, cy - b * 0.42, at.in(deep), cx + a * 0.42, cy + b * 0.42, at.in(deep + d * 0.06), "#e9ebe6"));
    for (let i = 0; i <= bars; i++) {
      const f = -0.42 + (0.84 * i) / bars;
      out.push(box(cx + a * f - 1, cy - b * 0.43, at.in(deep), cx + a * f + 1, cy + b * 0.43, at.in(d), "#3a4046"), box(cx - a * 0.43, cy + b * f - 1, at.in(deep), cx + a * 0.43, cy + b * f + 1, at.in(d), "#3a4046"));
    }
    return out;
  }
  const R = Math.min(a, b) * 0.46;
  const face = d * 0.88;
  out.push(
    prism(rounded(cx - R * 1.04, cy - R * 1.04, cx + R * 1.04, cy + R * 1.04, R * 0.14), [at.in(deep), at.in(face)], TONE.dark),
    round(cx, cy, R * 0.97, at.in(face), at.in(face + 0.1), "#0f1113"),
    ...Array.from({ length: 7 }, (_, i): Solid => {
      const t0 = (i / 7) * Math.PI * 2;
      const pt = (r: number, turn: number): [number, number] => [cx + r * Math.cos(t0 + turn), cy + r * Math.sin(t0 + turn)];
      return prism([pt(R * 0.3, 0), pt(R * 0.92, 0.18), pt(R * 0.92, 0.62), pt(R * 0.3, 0.55)], [at.in(face + 0.1), at.in(face + 1)], "#5a6167", { m: "gloss" });
    }),
    round(cx, cy, R * 0.36, at.in(face), at.in(face + 1.6), "#23272b"),
  );
  // Its guard: rings on four spokes.
  const [g0, g1] = [at.in(d - Math.min(1.6, d * 0.03)), at.in(d)];
  for (const f of [0.3, 0.52, 0.74, 0.96]) out.push(ring(cx, cy, R * f - 0.9, R * f + 0.9, g0, g1, TONE.zinc, { m: "metal" }));
  for (let i = 0; i < 4; i++) {
    const q = ((i * 90 + 45) * Math.PI) / 180;
    const [c, sn] = [Math.cos(q), Math.sin(q)];
    const pt = (r: number, o: number): [number, number] => [cx + c * r - sn * o, cy + sn * r + c * o];
    out.push(prism([pt(R * 0.3, -0.9), pt(R * 1.3, -0.9), pt(R * 1.3, 0.9), pt(R * 0.3, 0.9)], [g0, g1], TONE.zinc, { m: "metal" }));
  }
  return out;
}



/** One piece of a terminal strip: an end clamp, a marker carrier, an end plate, or a block of one to three levels. */
export interface StripBit {
  /** A clamp is an end bracket; a gap is room left on the rail between runs (v0.9 E397), with nothing drawn. */
  kind: "clamp" | "carrier" | "plate" | "block" | "gap";
  w: number;
  h: number;
  levels: number;
  /** Its upper terminal's kind, and what its marker says: a carrier's and a marker-holding clamp's, the strip's name. */
  type: "plain" | "fuse" | "disconnect" | "earth";
  says: string;
  /** Its place among the strip's terminals, from 1: its fuse's state is its own (*blown3*). */
  n?: number;
  /** A block's colour from its device (v0.9 E273), CSS; an earth's is green and yellow whatever it says. */
  colour?: string;
  /**
   * A block of two or three levels' own (v0.9 E361), upper first: each level's kind, number, colour and place among the
   * strip's terminals, so each has its own screws, colour and fuse or knife on its own step, and its number on the marker.
   */
  lv?: { type: StripBit["type"]; says: string; colour?: string; n?: number }[];
  /** Its levels a jumper joins (v0.9 E375): each its level and whether this is the jumper's first block and its last. */
  jump?: { level: number; first: boolean; last: boolean }[];
  /** A partition plate (v0.9 E406): standing proud of the blocks, out from the plate as well as across it. */
  partition?: true;
  /** Its warning cover (v0.9 E408): a clip-on cover over its middle, a flash marker in its marker slot, or a group's. */
  cover?: "clip" | "marker" | "group";
  /**
   * From its setup (v0.9 E413): a block's connection, its clamps a screw's heads or a push-in's wire entries with their
   * releases, and a bracket's, screwed down or clipped on (ruled 11:27); which end its markers go, the field side's to
   * start (its top as mounted) or the panel side's.
   */
  conn?: "push" | "screw";
  markers?: "field" | "panel";
  /** Its markers off (v0.9 E449): an earth block's to start; its carriers' places kept, empty. */
  unmarked?: true;
}
/**
 * A connection's clamp on its deck (v0.9 E413, from its setup): a screw's head, or a push-in's wire entry, toward the
 * deck's end (`out` -1 up, 1 down), with its release beside it, orange. Generic (R45).
 */
function clamp3d(conn: StripBit["conn"], x: number, y: number, z: number, r: number, w: number, out: number): Solid[] {
  if (conn !== "push") return screw(x, y, z, r);
  const half = Math.min(w * 0.3, r * 0.9);
  return [round(x, y + out * r * 0.55, Math.min(r * 0.6, w * 0.3), z - 0.5, z + 0.04, "#0c0d0e"), box(x - half, y - out * r * 0.25 - r * 0.7, z, x + half, y - out * r * 0.25, z + 0.45, TONE.orange, { m: "plastic" })];
}
/** A block's number marker on its deck (v0.9 E413: the field side's to start), white, with its number. */
function marker3d(x0: number, x1: number, y0: number, y1: number, z: number, says: string, w: number): Solid[] {
  const out: Solid[] = [box(x0 + 0.1, y0, z, x1 - 0.1, y1, z + 0.3, TONE.white)];
  if (says) out.push(text((x0 + x1) / 2, (y0 + y1) / 2, z + 0.32, Math.min(2.2, (w * 1.45) / says.length, (y1 - y0) * 0.72), says, TONE.black));
  return out;
}
/** A block's or an end plate's profile, stepped by its levels (v0.9 E361): an end plate in its block's (v0.9 E413). */
function stepProfile(levels: number, at: (f: number) => number, d: number): [number, number][] {
  const steps: [number, number][] = [[at(0), BACK]];
  for (let i = levels - 1; i >= 0; i--) {
    const z = d * (levels === 1 ? 0.78 : 0.45 + (0.4 * (levels - i)) / levels);
    const f = 0.24 - (i * 0.24) / Math.max(1, levels);
    steps.push([at(levels === 1 ? 0 : 0.22 - 0.22 * ((i + 1) / levels) + 0.0), z], [at(levels === 1 ? 0.24 : f), z]);
  }
  steps.push([at(0.3), d], [at(0.7), d]);
  const mirror = steps.slice(0, -1).filter((_, i) => i < steps.length - 2).reverse().map(([y, z]) => [2 * at(0.5) - y, z] as [number, number]);
  return [...steps, ...mirror];
}
/**
 * A jumper's piece on a block (v0.9 E375): a plug-in bridge, red, in the terminals' centre channel on its level's step
 * (a single terminal's just inside its middle), across the block and on to the next, its ends short of the first's
 * and the last's edges.
 */
function bridges(b: StripBit, xa: number, xb: number, at: (f: number) => number, d: number): Solid[] {
  return (b.jump ?? []).map((j) => {
    const [x0, x1] = [xa + (j.first ? b.w * 0.25 : 0), xb - (j.last ? b.w * 0.25 : 0)];
    if (b.levels > 1) {
      const { f1, z } = levelStep(j.level, b.levels, d);
      return box(x0, at(f1 - 0.035), z, x1, at(f1 - 0.01), z + 1.6, "#d22a1f");
    }
    return box(x0, at(0.33), d, x1, at(0.38), d + 1.6, "#d22a1f");
  });
}
/** A level's step on a block of levels (v0.9 E361): its span, as fractions down the block from its field side, and its height. */
export const levelStep = (i: number, n: number, d: number): { f0: number; f1: number; z: number } => ({ f0: 0.22 - (0.22 * (i + 1)) / n, f1: 0.24 - (0.24 * i) / n, z: d * (0.45 + (0.4 * (n - i)) / n) });
/**
 * A block of levels' own parts (v0.9 E361): each level's two clamps on its own step, its field side's and its panel
 * side's, by its connection (v0.9 E413); its colour on its step; its fuse (a carrier, its window red while it's blown) or
 * its knife on its own step; and each level's number on its own marker at its deck's end, on the markers' side (E413).
 */
function levelsOnSteps(b: StripBit, x0: number, x1: number, at: (f: number) => number, d: number, r: number): Solid[] {
  const out: Solid[] = [];
  const n = b.levels;
  const cx = (x0 + x1) / 2;
  b.lv!.slice(0, n).forEach((l, i) => {
    const { f0, f1, z } = levelStep(i, n, d);
    const rr = Math.min(r, (b.h * (f1 - f0)) / 3.2);
    const earth = l.type === "earth";
    const c = earth ? "#4f9a3c" : (l.colour ?? (l.type === "fuse" ? TONE.dark : "#b7bcbf"));
    for (const a of [f0, 1 - f1]) out.push(box(x0, at(a), z - 0.6, x1, at(a + (f1 - f0)), z + 0.02, c));
    // On each deck its clamp by its connection (v0.9 E413); on its markers' side, its marker at the deck's end first.
    const deck = f1 - f0;
    const fieldMk = b.markers !== "panel";
    for (const top of [true, false]) {
      const mk = top === fieldMk;
      const [a0, a1] = top ? [f0, f1] : [1 - f1, 1 - f0];
      const ends = top ? a0 : a1;
      const inward = top ? 1 : -1;
      const cf = mk ? ends + inward * deck * 0.7 : (a0 + a1) / 2;
      out.push(...clamp3d(b.conn, cx, at(cf), z + 0.02, rr, b.w, top ? -1 : 1));
      if (mk && !b.unmarked) {
        const [m0, m1] = [ends + inward * deck * 0.06, ends + inward * deck * 0.42].sort((p, q) => p - q) as [number, number];
        out.push(...marker3d(x0, x1, at(m0), at(m1), z + 0.02, l.says, b.w));
      }
    }
    // Its fuse or knife on its own step, by its field side's screw, toward the middle.
    const [g0, g1] = [f1, Math.min(0.3, f1 + 0.06)];
    if (l.type === "fuse") {
      out.push(box(x0 + 0.5, at(g0), z, x1 - 0.5, at(g1), z + d * 0.18, "#1b1d20"));
      out.push(box(cx - b.w * 0.18, at(g0 + (g1 - g0) * 0.3), z + d * 0.18, cx + b.w * 0.18, at(g0 + (g1 - g0) * 0.7), z + d * 0.18 + 0.2, "#22272b", { shows: `blown${l.n ?? ""}`, on: "#ff2d20" }));
    } else if (l.type === "disconnect") out.push(box(cx - b.w * 0.16, at(g0), z, cx + b.w * 0.16, at(g1), z + d * 0.1, TONE.orange));
  });
  return out;
}

/**
 * A terminal strip as it's built: each block's profile in its colour (v0.9 E273), the earths green and yellow, its ends;
 * from its setup (v0.9 E413) its clamps by connection and its markers at its decks' ends, its brackets by connection, its
 * end plates in their blocks' profile.
 */
export function stripModel(s: Size, bits: readonly StripBit[]): Solid[] {
  const out: Solid[] = [];
  let x = 0;
  for (const b of bits) {
    if (b.kind === "gap") {
      x += b.w;
      continue;
    }
    const [x0, x1] = [x + 0.12, x + b.w - 0.12];
    const top = (s.h - b.h) / 2;
    const at = (f: number) => top + b.h * f;
    const d = s.d;
    x += b.w;
    if (b.kind === "plate" && !b.partition) {
      // An end plate in its block's profile (v0.9 E413), stepped as it is.
      out.push(prism(stepProfile(Math.max(1, b.levels), at, d), [x0, x1], "#8f979d", { axis: "x" }));
      continue;
    }
    if (b.kind !== "block") {
      const tall = b.partition ? 1.12 : b.kind === "clamp" ? 0.8 : 1.02;
      out.push(prism([[at(0.04), BACK], [at(0.04), d * 0.5], [at(0.3), d * tall], [at(0.7), d * tall], [at(0.96), d * 0.5], [at(0.96), BACK]], [x0, x1], b.partition ? "#5f666b" : TONE.slate, { axis: "x" }));
      // A bracket by the blocks it holds (ruled 11:27): screwed down on a screw strip, clipped on a push-in one.
      if (b.kind === "clamp" && b.conn !== "push") out.push(...screw((x0 + x1) / 2, at(b.says ? 0.62 : 0.5), d * tall, Math.min(2.4, b.w * 0.28)));
      else if (b.kind === "clamp") out.push(box(x0 + b.w * 0.25, at(b.says ? 0.6 : 0.47), d * tall, x1 - b.w * 0.25, at(b.says ? 0.64 : 0.53), d * tall + 0.3, "#1c1f22"));
      // The strip's own marker, its tag on it: a carrier's, or a clamp's that holds it (v0.9 E179).
      if (b.kind === "carrier" || (b.kind === "clamp" && b.says)) {
        const [y0, y1] = b.kind === "carrier" ? [0.34, 0.66] : [0.34, 0.5];
        out.push(box(x0, at(y0), d * tall, x1, at(y1), d * tall + 0.2, TONE.white));
        if (b.says) out.push(text((x0 + x1) / 2, at((y0 + y1) / 2), d * tall + 0.22, Math.min(2.4, (b.w * 1.45) / b.says.length), b.says, TONE.black));
      }
      continue;
    }
    const earth = b.type === "earth";
    const c = earth ? "#4f9a3c" : (b.colour ?? (b.type === "fuse" ? TONE.dark : "#b7bcbf"));
    // Each level a step down and out from the one over it.
    out.push(prism(stepProfile(b.levels, at, d), [x0, x1], c, { axis: "x" }));
    if (earth) out.push(box(x0 - 0.02, at(0.3), BACK + 2, x0 + (x1 - x0) * 0.45, at(0.7), d + 0.1, TONE.yellow));
    // Its warning cover (v0.9 E408): yellow, a flash symbol's ground; a clip-on or a group's over its middle, a flash
    // marker a small one by its marker.
    if (b.cover === "marker") out.push(box(x0 + 0.3, at(0.36), d + 0.3, x1 - 0.3, at(0.42), d + 0.8, TONE.yellow));
    else if (b.cover) out.push(box(b.cover === "group" ? x0 - 0.12 : x0 + 0.2, at(0.27), d + 0.4, b.cover === "group" ? x1 + 0.12 : x1 - 0.2, at(0.73), d + 1.2, TONE.yellow));
    const r = Math.min(2.3, b.w * 0.3);
    out.push(...bridges(b, x - b.w, x, at, d));
    if (b.levels > 1 && b.lv?.length) {
      out.push(...levelsOnSteps(b, x0, x1, at, d, r));
      continue;
    }
    // Its clamps by its connection (v0.9 E413), its marker at the end of its markers' side's deck, the field side's
    // (its top) to start.
    const fieldMk = b.markers !== "panel";
    const zd = d * 0.78;
    for (const top of [true, false]) {
      const mk = top === fieldMk;
      out.push(...clamp3d(b.conn, (x0 + x1) / 2, at(top ? (mk ? 0.165 : 0.12) : mk ? 0.835 : 0.88), zd, r, b.w, top ? -1 : 1));
      if (mk && !b.unmarked) out.push(...marker3d(x0, x1, at(top ? 0.02 : 0.9), at(top ? 0.1 : 0.98), zd, b.says, b.w));
    }
    if (b.type === "fuse") {
      // Its fuse in a carrier on its front that hinges out from its foot (v0.9 E283): a lever, a slot at its top to pull
      // it by, its marker on it, and its window red while its fuse is blown in Simulate; LINE by its top terminal and LOAD
      // by its foot.
      const zc = d * 1.2;
      const shoulder = d * (b.levels === 1 ? 0.78 : 0.85);
      out.push(prism([[at(0.22), d * 0.96], [at(0.22), zc - d * 0.04], [at(0.28), zc], [at(0.74), zc], [at(0.78), zc - d * 0.06], [at(0.78), d * 0.96]], [x0 + 0.6, x1 - 0.6], "#1b1d20", { axis: "x" }));
      out.push(box(x0 + b.w * 0.17, at(0.25), zc, x1 - b.w * 0.17, at(0.33), zc + 0.3, "#3a3e43"));
      out.push(box((x0 + x1) / 2 - b.w * 0.18, at(0.67), zc, (x0 + x1) / 2 + b.w * 0.18, at(0.72), zc + 0.2, "#22272b", { shows: `blown${b.n ?? ""}`, on: "#ff2d20" }));
      const t = Math.min(1.4, b.w * 0.18);
      out.push(text((x0 + x1) / 2, at(0.2), shoulder + 0.05, t, "LINE", "#8d939a"), text((x0 + x1) / 2, at(0.82), shoulder + 0.05, t, "LOAD", "#8d939a"));
    }
    if (b.type === "disconnect") out.push(box(x0 + b.w * 0.18, at(0.46), d, x1 - b.w * 0.18, at(0.64), d * 1.12, TONE.orange));
  }
  return out;
}

/**
 * A distribution block (v0.9 E128, drawn as real ones are since v0.9 E272): a block a pole, solid in the colour of what it
 * carries (`c`), its name on its front (`name`: L1, N, or the earth's mark), one screw for its cover; its cables in at its
 * top and out at its foot, more ways at the top as it's wider (`ways`: three over two, apart, to start). Drawn 22 × 48 ×
 * 38 and made its size.
 */
export function blockModel(s: Size, ways: number, c: string, name = "", earth = false): Solid[] {
  const [w, h, d] = [22, 48, 38];
  const ink = earth ? "#1d5a1a" : c === "#22262a" || c === "#7a4a24" || c === "#2b62b8" || c === "#b5271d" ? "#f2ece6" : "#3a3f44";
  const out: Solid[] = [box(0, 0, 2, w, h, d, c, { m: "gloss" }), box(1, 1, 0, w - 1, h - 1, 2, "#2a2d30"), box(1.2, 1.2, d, w - 1.2, h * 0.68, d + 0.6, c, { m: "gloss" })];
  if (earth) {
    out.push(ring(w / 2, 15, 4.6, 5.4, d + 0.6, d + 0.7, ink));
    for (const [k, y] of [[3, 13.2], [2.1, 15.4], [1.2, 17.4]] as const) out.push(box(w / 2 - k, y, d + 0.6, w / 2 + k, y + 0.6, d + 0.7, ink));
    out.push(box(w / 2 - 0.3, 10.8, d + 0.6, w / 2 + 0.3, 13.2, d + 0.7, ink));
  } else if (name) out.push(text(w / 2, 18, d + 0.65, Math.min(7, 30 / Math.max(1, name.length)), name, ink));
  out.push(box(7, h * 0.74, d - 1, w - 7, h * 0.74 + 7, d, "#141618"), ...head(w / 2, h * 0.74 + 3.5, d - 0.5, 1.9));
  // Its ways: more at the top than the foot, at least one each.
  const top = Math.max(1, Math.ceil(ways * 0.6));
  const foot = Math.max(1, ways - top);
  for (let i = 0; i < top; i++) {
    const k = (i + 0.5) / top;
    out.push(box(w * k - Math.min(2.4, w / top / 2.4), -0.25, 10, w * k + Math.min(2.4, w / top / 2.4), 0, 22, "#0b0c0d"));
  }
  for (let i = 0; i < foot; i++) {
    const k = foot === 1 ? 0.5 : 0.25 + (0.5 * i) / (foot - 1);
    out.push(box(w * k - 2.6, h, 10, w * k + 2.6, h + 0.25, 23, "#0b0c0d"));
  }
  return scaled(out, s.w / w, s.h / h, s.d / d);
}

/** An energy or a usage meter on its rail: its display, its pulse light and its buttons. */
export function meterModel(s: Size, unit: string): Solid[] {
  const m = modular(s, "#eceeed");
  const n = m.y1 - m.y0;
  const { w } = s;
  return [
    ...m.solids,
    ...poleScrews(s, Math.max(2, Math.round(w / 18)), m.step),
    box(0.3, m.y0 + 1.5, m.z, w - 0.3, m.y0 + 2.6, m.z + 0.1, "#3f8f57"),
    box(w * 0.36, m.y0 + n * 0.2, m.z, w * 0.94, m.y0 + n * 0.58, m.z + 0.2, "#55624e", { m: "screen", glow: "power", on: "#b3c795" }),
    text(w * 0.91, m.y0 + n * 0.36, m.z + 0.25, Math.min(5, (w * 0.5) / 5), "00482.6", TONE.black, { anchor: "end", when: "power" }),
    text(w * 0.91, m.y0 + n * 0.51, m.z + 0.25, Math.min(2.6, w * 0.05), unit, TONE.black, { anchor: "end", when: "power" }),
    led(w * 0.14, m.y0 + n * 0.28, m.z, 1.6, "power", "#35e06a"),
    led(w * 0.14, m.y0 + n * 0.44, m.z, 1.6, "pulse", "#ff4a36", "#4a2420"),
    ...[0.42, 0.62, 0.82].map((f) => box(w * f, m.y0 + n * 0.68, m.z, w * (f + 0.12), m.y0 + n * 0.82, m.z + 1.2, "#b9bfc3")),
  ];
}

/** A flat shape with its corners rounded by `r`. */
const rounded = (x0: number, y0: number, x1: number, y1: number, r: number): [number, number][] =>
  ([[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180], [x1 - r, y0 + r, 270]] as const).flatMap(([cx, cy, from]) =>
    Array.from({ length: 7 }, (_, i): [number, number] => {
      const a = ((from + i * 15) * Math.PI) / 180;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    }),
  );
/** A socket's white insert and its holes, its middle at (cx, cy): the earth's upright over the live's and the neutral's. `k` its scale, 44 mm wide at 1. */
const socketFace = (cx: number, cy: number, z: number, k: number): Solid[] => [
  prism(rounded(cx - 22 * k, cy - 21 * k, cx + 22 * k, cy + 21 * k, 3.5 * k), [z, z + 1.4], TONE.white),
  box(cx - 2.2 * k, cy - 13 * k, z + 1.4, cx + 2.2 * k, cy - 4 * k, z + 1.5, TONE.black),
  box(cx - 14.5 * k, cy + 6 * k, z + 1.4, cx - 7 * k, cy + 10 * k, z + 1.5, TONE.black),
  box(cx + 7 * k, cy + 6 * k, z + 1.4, cx + 14.5 * k, cy + 10 * k, z + 1.5, TONE.black),
];
/** Its rocker switch, its top left corner at (x, y), in its frame, its top half out: a red flash along its top, lit while it's on. */
const socketSwitch = (x: number, y: number, z: number, k: number): Solid[] => {
  const [w, h] = [13 * k, 22 * k];
  return [
    prism(rounded(x, y, x + w, y + h, 1.6 * k), [z, z + 1], "#dcdcd6"),
    prism([[y + 1.4 * k, z + 1], [y + 1.4 * k, z + 3.6], [y + h / 2, z + 2], [y + h - 1.4 * k, z + 1.5], [y + h - 1.4 * k, z + 1]], [x + 1.4 * k, x + w - 1.4 * k], TONE.white, { axis: "x", m: "gloss" }),
    prism([[y + 1.35 * k, z + 1.4], [y + 1.35 * k, z + 3.7], [y + 4.4 * k, z + 3.2], [y + 4.4 * k, z + 1.4]], [x + 2.6 * k, x + w - 2.6 * k], "#a6453d", { axis: "x", glow: "power", on: "#e0281e" }),
  ];
};
/** The RCD built into it, its top middle at (cx, y): its green reset, its flag, red on and black off or tripped, and its blue test. */
const socketRcd = (cx: number, y: number, z: number, k: number): Solid[] => [
  prism(rounded(cx - 10 * k, y, cx + 10 * k, y + 37 * k, 2 * k), [z, z + 1.2], TONE.white),
  prism(rounded(cx - 7.5 * k, y + 3 * k, cx + 7.5 * k, y + 12.5 * k, 1.5 * k), [z + 1.2, z + 3.2], "#2a9a4b", { m: "gloss" }),
  box(cx - 5 * k, y + 15.5 * k, z + 1.2, cx + 5 * k, y + 21.5 * k, z + 1.4, "#15181b", { shows: "power", on: "#e0281e" }),
  prism(rounded(cx - 7.5 * k, y + 24.5 * k, cx + 7.5 * k, y + 34 * k, 1.5 * k), [z + 1.2, z + 3.2], TONE.blue, { m: "gloss" }),
];
/**
 * A UK socket outlet (v0.9 E194), metal-clad: a plate, its corners and its edges rounded, over its surface back box,
 * wherever it's fitted. *Single*: its switch at its top left, its RCD beside it, its socket under them. *Double*: a socket
 * each side with its switch over it, the RCD between. Each set of holes in a white insert, and its two fixing screws
 * clear of everything on it. `gangs` and `rcd` as the part's set (v0.9 E219); not said, one or two by its shape, with an RCD.
 */
export function socketModel(s: Size, gangs?: 1 | 2, rcd = true): Solid[] {
  const { w, h, d } = s;
  const two = gangs ? gangs === 2 : w > h * 1.35;
  const wide = w >= 70;
  // As large as its plate holds; on a wide one, as the plate's drawn round it.
  const k = two ? Math.min(h / 86, w / 156) : Math.min(w / 48, h / 88, wide ? (w * 0.47) / 44 : Infinity);
  const edge = Math.min(8, d * 0.15);
  const z = d - 3.7;
  const face = z - edge;
  const inset = Math.min(w, h) * 0.035;
  const r = Math.min(w, h) * 0.07;
  const out: Solid[] = [
    prism(rounded(inset, inset, w - inset, h - inset, r), [0, face], "#767e84", { m: "paint" }),
    prism(rounded(0, 0, w, h, r), [face, z - 1.2], "#aab1b7", { m: "paint" }),
    prism(rounded(1, 1, w - 1, h - 1, Math.max(0.5, r - 0.6)), [z - 1.2, z], "#b4bbc0", { m: "paint" }),
  ];
  const screws: [number, number][] = [];
  if (two) {
    // With nothing between them they come in a little.
    const f = rcd ? 0.205 : 0.25;
    for (const x of [w * f, w * (1 - f)]) out.push(...socketFace(x, h - 25 * k, z, k), ...socketSwitch(x - 6.5 * k, h - 73 * k, z, k));
    if (rcd) out.push(...socketRcd(w / 2, h / 2 - 34 * k, z, k));
    // Level with the switches, outside them.
    screws.push([w * f - 17 * k, h - 62 * k], [w * (1 - f) + 17 * k, h - 62 * k]);
  } else {
    out.push(...socketFace(wide ? w * 0.53 : w / 2, h - 25 * k, z, k), ...socketSwitch(rcd ? (wide ? w * 0.04 : w / 2 - 21 * k) : w / 2 - 6.5 * k, h - 85 * k, z, k));
    if (rcd) out.push(...socketRcd(wide ? w * 0.63 : w / 2 + 9 * k, h - 85 * k, z, k));
    // Under the switch and over the socket, at the plate's sides.
    if (wide) screws.push([w * 0.06, h - 54.5 * k], [w * 0.94, h - 54.5 * k]);
    else if (rcd) screws.push([w / 2 - 15 * k, h - 56 * k]);
    else screws.push([w / 2 - 15 * k, h - 74 * k], [w / 2 + 15 * k, h - 74 * k]);
  }
  for (const [x, y] of screws) out.push(...screw(x, y, z, Math.min(2.9, 2.9 * k)));
  return out;
}

/**
 * A DC power supply on a rail (v0.9 E128, drawn as a real one is since v0.9 E272): a light grey metal case, its top
 * vented, its front grey above and slate blue below; its input's green pluggable terminal at its top and its output's at
 * its foot, as on the schematic; *DC OK* lit green while it's supplied (Simulate: *power*) and its voltage's adjuster.
 * What it gives (`out`) on its front. Drawn 40 × 125 × 113 and made its size.
 */
export function supplyModel(s: Size, out: string): Solid[] {
  const [W, H, D] = [40, 125, 113];
  const o: Solid[] = [];
  supplyBody(W, H, D, o);
  plug(4, W - 4, 6, 15, D, 3, -1, o);
  o.push(text(W / 2, 19.5, D + 0.05, 2.2, "L    N    PE", "#3a4148"));
  o.push(lamp(9, 27, D, 1.4, "power", "#35e06a", "#2a4a33"), text(13, 28, D + 0.05, 2.2, "DC OK", "#3a4148", { anchor: "start" }));
  o.push(ring(9, 34, 0.9, 1.8, D, D + 0.8, "#9aa0a5", { m: "metal" }), text(13, 35, D + 0.05, 2.2, "V ADJ", "#3a4148", { anchor: "start" }));
  o.push(text(5, 78, D + 0.3, 3.2, "DC power supply", "#eef2f5", { anchor: "start" }));
  if (out) o.push(text(5, 84, D + 0.3, 2.2, `Output ${out}`, "#b9c8d6", { anchor: "start" }));
  o.push(text(W / 2, 104, D + 0.3, 2.2, "+     +     -     -", "#eef2f5"));
  plug(4, W - 4, 108, 118, D, 4, 1, o);
  return scaled(o, s.w / W, s.h / H, s.d / D);
}

/** A switch's port, as its data has it (v0.9 E274): its kind, and its place among the plant's ports, for its link light. */
export interface NetPort {
  kind: "ethernet" | "fibre";
  /** Its link light's state (*link3*): its place among its plant's ports, from 1; none, it has no light of its own. */
  link?: number;
}
/**
 * A network switch (v0.9 E274, ruled 21 Dec 2026: one model, the dark blue one), built from its ports as a controller's
 * module is from its channels: on its front, from the top, its supplies' and alarm contact's pluggable terminal, black in
 * this one instance, flanged; its lights, *Power* lit while it's supplied (Simulate: *power*) and *Status*, unlit; its fibre
 * ports down its left, a duplex pair each, and its Ethernet ports two abreast, numbered in that order, a link light by
 * each lit while a lead's in it, as before; an earth screw with its mark, and a white strip to write its address on.
 * With no ports given, 8 Ethernet. Drawn 62 wide and as tall as its ports need (140 for 8 and 2 fibre), and made its size.
 */
export function netSwitchModel(s: Size, given: readonly NetPort[]): Solid[] {
  const ports = given.length ? given : Array.from({ length: 8 }, (): NetPort => ({ kind: "ethernet" }));
  const fibre = ports.filter((p) => p.kind === "fibre");
  const eth = ports.filter((p) => p.kind !== "fibre");
  const rows = Math.ceil(eth.length / 2);
  const W = 62;
  const D = 108;
  const H = Math.max(140, 80 + rows * 13.6, 86 + fibre.length * 27);
  const [BODY, FACE, FIN, ink, dim] = ["#2f3947", "#36414f", "#1c232b", "#c9d0d8", "#8d98a5"];
  const lit = (x0: number, y0: number, x1: number, y1: number, z: number, key: string | undefined): Solid => box(x0, y0, z, x1, y1, z + 0.3, "#1d3323", { m: "lens", ...(key ? { glow: key, on: "#3ce073" } : {}) });
  const o: Solid[] = [box(1, 2, 0, W - 1, H - 2, 5, "#23292f"), box(0, 0, 5, W, H, D - 1, BODY), box(2, 2, D - 1, W - 2, H - 2, D, FACE)];
  // Its fins, along its top and down its sides at the back.
  for (let z = 12; z < D - 10; z += 4) o.push(box(4, -0.3, z, W - 4, 0.2, z + 1.6, FIN));
  for (const x of [-0.25, W]) for (let y = 6; y < 46; y += 3.2) o.push(box(x, y, 8, x + 0.25, y + 1.4, D * 0.55, FIN));
  o.push(text(9, 9, D + 0.05, 2.6, "Industrial switch", ink, { anchor: "start" }));
  // Its supplies' and alarm contact's terminal, pluggable, flanged: black, as ruled for a switch alone.
  const [t0, t1] = [14, W - 6];
  o.push(text((t0 + t1) / 2, 15.5, D + 0.05, 2, "P1   0V   0V   P2   RELAY", dim));
  o.push(box(t0, 17, D, t1, 27, D + 9, "#141619"));
  for (const x of [t0 - 3.2, t1 + 3.2]) o.push(round(x, 22, 2, D, D + 7, "#141619"), round(x, 22, 1.4, D + 7, D + 8, "#c4c8cc", { m: "steel" }));
  const pw = (t1 - t0) / 6;
  for (let i = 0; i < 6; i++) {
    const x = t0 + (i + 0.5) * pw;
    o.push(box(x - pw * 0.34, 23, D + 9, x + pw * 0.34, 26.4, D + 9.05, "#050506"));
    o.push(round(x, 19.6, 1.25, D + 8.4, D + 9.05, "#c4c8cc", { m: "steel" }), box(x - 1, 19.45, D + 9.05, x + 1, 19.75, D + 9.1, "#1b1d20"));
  }
  // Its fibre ports, a duplex pair each, down its left, numbered first.
  let no = 0;
  fibre.forEach((p, f) => {
    const fy = 34 + f * 27;
    o.push(box(7, fy, D, 20, fy + 24, D + 1.2, "#1a1d21"));
    for (const k of [0, 1]) {
      const cy = fy + 6 + k * 12;
      o.push(round(13.5, cy, 4.2, D + 1.2, D + 1.6, "#3b2a1a"), ring(13.5, cy, 2.2, 3.4, D + 1.2, D + 2.4, "#c8752e", { m: "metal" }), round(13.5, cy, 1.1, D + 0.2, D + 1.3, "#e8e2d4"));
    }
    o.push(lit(16.6, fy + 0.8, 19.2, fy + 2.2, D + 1.2, p.link ? `link${p.link}` : undefined));
    o.push(text(4.4, fy + 13.5, D + 0.05, 2.4, String(++no), ink));
  });
  // Its lights, its own small input's terminal and its USB port.
  // *Status* is never lit: Simulate knows nothing of what it would show.
  [["Power", "power"], ["Status", ""]].forEach(([l, key], i) => {
    const y = 37 + i * 6;
    o.push(box(36.5, y - 1.2, D, 39, y + 1.2, D + 0.6, "#1d3323", { m: "lens", ...(key ? { glow: key, on: "#3ce073" } : {}) }), text(35.4, y + 1, D + 0.05, 2.2, l!, ink, { anchor: "end" }));
  });
  o.push(box(43, 33, D, 54, 45, D + 7, "#141619"), box(45, 41.6, D + 7, 48, 44.4, D + 7.05, "#050506"), box(49, 41.6, D + 7, 52, 44.4, D + 7.05, "#050506"));
  o.push(box(32, 52, D, 35, 61, D + 0.6, "#0f1113"), round(40, 56.5, 1.3, D, D + 0.4, "#0f1113"), text(46, 58, D + 0.05, 2, "USB", ink));
  // Its Ethernet ports, two abreast, each its number by it and its link light.
  const [ph, gap] = [12.2, 1.4];
  const top = H - 18 - rows * (ph + gap);
  if (eth.length) o.push(box(29.5, top - 1.2, D, 59.5, H - 16.6, D + 0.1, "#2a333f"));
  eth.forEach((p, i) => {
    const [c, r] = [i % 2, Math.floor(i / 2)];
    const x0 = c ? 45 : 31;
    const x1 = x0 + 13;
    const y0 = top + r * (ph + gap);
    const y1 = y0 + ph;
    o.push(box(x0, y0, D, x1, y1, D + 0.5, "#b9bfc3", { m: "metal" }), box(x0 + 1.5, y0 + 1.6, D + 0.5, x1 - 1.5, y1 - 1, D + 0.55, "#060708"), box(x0 + 4.5, y1 - 2.8, D + 0.55, x1 - 4.5, y1 - 1, D + 0.6, "#060708"));
    for (let k = 0; k < 6; k++) o.push(box(x0 + 3 + k * 1.3, y0 + 1.7, D + 0.56, x0 + 3.5 + k * 1.3, y0 + 3.4, D + 0.6, "#b99a3a"));
    o.push(lit(x1 - 3.4, y0 + 0.35, x1 - 1.5, y0 + 1.35, D + 0.5, p.link ? `link${p.link}` : undefined));
    o.push(text(c ? x1 + 2.6 : x0 - 2.6, y0 + ph / 2 + 1, D + 0.05, 2.4, String(++no), ink));
  });
  // A strip to write its address on, its earth screw and its mark.
  o.push(box(6, H - 52, D, 12, H - 12, D + 0.2, "#eef0ee"), text(9, H - 8.5, D + 0.05, 1.8, "IP", dim));
  o.push(round(19, H - 9, 2.4, D, D + 1.6, "#c4c8cc", { m: "steel" }), box(17.4, H - 9.2, D + 1.6, 20.6, H - 8.8, D + 1.65, "#1b1d20"));
  o.push(box(25.8, H - 13, D, 26.2, H - 9, D + 0.1, ink), box(24, H - 9, D, 28, H - 8.6, D + 0.1, ink), box(24.6, H - 7.8, D, 27.4, H - 7.4, D + 0.1, ink), box(25.3, H - 6.6, D, 26.7, H - 6.2, D + 0.1, ink));
  o.push(text(W - 4, H - 4.6, D + 0.05, 2.2, "Managed switch", dim, { anchor: "end" }));
  return scaled(o, s.w / W, s.h / H, s.d / D);
}

/** What's on a converter's front, from its data (v0.9 E282). */
export interface ConverterFace {
  /** What it speaks, on its front: *Ethernet  M-Bus*. */
  speaks: string;
  /** Its buses, a light each. */
  buses: number;
  /** An Ethernet port at its foot. */
  eth: boolean;
  /** Its terminals along its top, pluggable and green. */
  terminals: number;
}
/**
 * A network or bus converter (v0.9 E282), network equipment of *Style* *Converter*: a dark DIN module its device's width,
 * vented; its supply's and buses' terminals pluggable and green along its top (green everywhere but a switch, E274); on
 * its front its name, what it speaks and its lights, *PWR* and *RUN* lit while it's supplied (Simulate: *power*) and one
 * for each bus, unlit; an Ethernet port at its foot where it has one. Narrower than 30 mm, an expansion module that clips
 * beside one, each its own device: its lights and the socket it clips by. Drawn 85 high and 62 deep, as its mock-up is,
 * and made its size.
 */
export function converterModel(s: Size, f: ConverterFace): Solid[] {
  const narrow = s.w < 30;
  const W = Math.max(12, (s.w * 85) / s.h);
  const [D, B, ink, dim] = [62, "#262a2f", "#cfd5da", "#8d969e"];
  const out: Solid[] = [profile(0, W, D, B), box(2, 30, 0, W - 2, 42, 5, "#3a3f44")];
  for (let z = 50; z < D - 2; z += 2.2) out.push(box(1, 18.8, z, W - 1, 19.05, z + 0.9, "#15181b"));
  // Its terminals along its top, pluggable and green.
  const n = Math.max(2, Math.min(f.terminals || Math.floor((W - 6) / 5.08), Math.floor((W - 6) / 3.5)));
  out.push(box(3, 2, 44, W - 3, 11, 52, "#2fa24a"));
  for (let i = 0; i < n; i++) {
    const x = 3 + (i + 0.5) * ((W - 6) / n);
    out.push(round(x, 6.5, 1.5, 52, 52.6, "#c9cdd1", { m: "steel" }), box(x - 1.1, 6.35, 52.6, x + 1.1, 6.65, 52.7, "#3a3e42"));
  }
  const light = (x: number, y: number, key: string | null) => lamp(x, y, D, 0.9, key, "#3ce073", "#2a3a2e");
  if (!narrow) {
    if (f.eth) out.push(box(W - 22, 76, 44, W - 6, 85.2, 50, "#b9bfc3", { m: "metal" }), box(W - 20.5, 77.5, 50, W - 7.5, 85.25, 50.05, "#060708"), text(W - 4, 63, D + 0.05, 2, "ETH", ink, { anchor: "end" }));
    out.push(box(4, 74, 44, Math.min(22, W / 2 - 2), 83, 52, "#2fa24a"));
    out.push(text(6, 40, D + 0.05, Math.min(5, (W - 24) / 5.4), "Converter", "#e8eaec", { anchor: "start" }));
    if (f.speaks) out.push(text(6, 46, D + 0.05, Math.min(2.4, (W - 24) / (f.speaks.length * 0.6)), f.speaks, dim, { anchor: "start" }));
    const lights: [string, string | null][] = [["PWR", "power"], ["RUN", "power"], ...Array.from({ length: Math.min(4, f.buses) }, (_, i): [string, null] => [f.buses > 1 ? `BUS ${i + 1}` : "BUS", null])];
    lights.forEach(([l, k], i) => out.push(light(W - 14, 30 + i * 6, k), text(W - 11, 30 + i * 6 + 0.9, D + 0.05, 2.1, l, ink, { anchor: "start" })));
  } else {
    ([["PWR", "power"], ["RUN", "power"], ["BUS", null]] as const).forEach(([l, k], i) => out.push(light(4.5, 27 + i * 6, k), text(7, 27 + i * 6 + 0.9, D + 0.05, 1.8, l, ink, { anchor: "start" })));
    out.push(ring(W / 2, 52, 3.2, 4.2, D, D + 0.4, dim), round(W / 2, 52, 3.2, D, D + 0.2, B), text(W / 2, 60, D + 0.05, 2, "EXP", dim));
  }
  return scaled(out, s.w / W, s.h / 85, s.d / D);
}

/** What a terminal of a controller carries, for its plug's colour. */
export type Carries = "psu" | "di" | "do" | "uio" | "ai" | "ao" | "comms" | "other";
const PLUG: Record<Carries, string> = { psu: "#e8e8e3", di: "#2aa17a", do: TONE.orange, uio: "#e8e8e3", ai: "#3f86c6", ao: "#8a63b5", comms: "#c7ccd0", other: TONE.light };
const SAYS: Record<string, string> = { psu: "PSU", host: "CPU", di: "DI", do: "DO", uio: "UIO", ai: "AI", ao: "AO" };
/** What's on a controller's module (v0.9 E247), as its project has it: its ports, its terminals in plugs, a light a channel. */
export interface ModuleFace {
  type: string;
  /** Each port's kind, in order: its light is *link1* on. */
  ports: string[];
  /** Its plugs in order, a channel or a pair sharing a common each: how many terminals, and what they carry. */
  plugs: { pins: number; carries: Carries }[];
  /** Each channel's place among its points, from 1: its light is *io1* on. */
  channels: number[];
}
/** A terminal's least and usual pitch in a plug, mm, and the room a port of each kind takes. */
const PITCH = { least: 3.5, most: 5.08 } as const;
const PORT_MM: Record<string, [number, number]> = { ethernet: [15, 13], fibre: [14, 12], "usb-a": [14, 7], "usb-b": [12, 11], "usb-micro-b": [9, 5], "usb-c": [10, 5] };
/** A port on a front at `z`, its middle at (`x`, `y`): its surround, its opening, and a light its lead lights. */
function portSolids(kind: string, x: number, y: number, z: number, link: number): Solid[] {
  const [w, h] = PORT_MM[kind] ?? PORT_MM.ethernet!;
  const at = (x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, c: string, look = {}) => box(x - w / 2 + x0 * w, y - h / 2 + y0 * h, z0, x - w / 2 + x1 * w, y - h / 2 + y1 * h, z1, c, look);
  const face = at(0, 0, 1, 1, z - 4, z, "#c2c8cc", { m: "metal" });
  const light = box(x + w / 2 + 0.5, y - h / 2, z - 1, x + w / 2 + 1.8, y - h / 2 + 1.8, z, "#1d3323", { m: "lens", glow: `link${link}`, on: "#3ce073" });
  const hole = (x0: number, y0: number, x1: number, y1: number) => at(x0, y0, x1, y1, z, z + 0.1, "#050708");
  if (kind === "ethernet") return [face, hole(0.13, 0.22, 0.87, 0.9), hole(0.34, 0.08, 0.66, 0.24), light];
  if (kind === "fibre") return [face, hole(0.1, 0.2, 0.46, 0.8), hole(0.54, 0.2, 0.9, 0.8), light];
  if (kind === "usb-a") return [face, hole(0.06, 0.12, 0.94, 0.88), at(0.12, 0.5, 0.88, 0.76, z + 0.1, z + 0.2, TONE.white), light];
  if (kind === "usb-b") return [face, hole(0.14, 0.12, 0.86, 0.9), at(0.3, 0.34, 0.7, 0.7, z + 0.1, z + 0.2, TONE.white), light];
  return [face, hole(0.1, 0.24, 0.9, 0.76), light];
}
/**
 * A controller's module (v0.9 E154, E247): one family in one housing, made from what's on it. Its ports along its top,
 * each of its kind; its terminals in their order along its top and then its foot, in plugs by channel, each in the colour
 * of what it carries (a module of one type in its type's), and all along its foot where it has ports; two rows where
 * they don't fit one at a real pitch, and never more than its size has room for. Its own light, and one a channel.
 */
export function moduleModel(s: Size, f: ModuleFace): Solid[] {
  const { w, h, d } = s;
  const [y0, y1] = [h * 0.15, h * 0.85];
  const low = d * 0.66;
  const W = w * 0.94;
  const x0 = w * 0.03;
  const out: Solid[] = [box(0.2, 0, BACK, w - 0.2, h, low, "#4d575f"), prism([[y0 - 2, low], [y0, d], [y1, d], [y1 + 2, low]], [0.2, w - 0.2], TONE.slate, { axis: "x" })];
  // Its ports, along its top from its left; a second row under the first where they don't all go along it.
  let [px, py, tall] = [x0, h * 0.02, 0];
  f.ports.forEach((kind, i) => {
    const [pw, ph] = PORT_MM[kind] ?? PORT_MM.ethernet!;
    if (px > x0 && px + pw + 2 > x0 + W) [px, py, tall] = [x0, py + tall + 1.5, 0];
    if (px + pw > w || py + ph > h * 0.45) return;
    out.push(...portSolids(kind, px + pw / 2, py + ph / 2, py + ph > y0 ? d + 0.4 : d * 0.92, i + 1));
    px += pw + 4;
    tall = Math.max(tall, ph);
  });
  // Its terminals, shared between its two edges, whole plugs only.
  const pins = f.plugs.reduce((n, q) => n + q.pins, 0);
  const edges: ModuleFace["plugs"][] = [[], []];
  let count = 0;
  for (const q of f.plugs) {
    edges[!f.ports.length && pins > 3 && count + q.pins / 2 <= pins / 2 ? 0 : 1]!.push(q);
    count += q.pins;
  }
  edges.forEach((plugs, foot) => {
    const all = plugs.reduce((n, q) => n + q.pins, 0);
    if (!all) return;
    const one = Math.floor(W / PITCH.least);
    const rows = all > one ? 2 : 1;
    const perRow = Math.ceil(all / rows);
    const laid: ModuleFace["plugs"][] = [[], []];
    const had = [0, 0];
    for (const q of plugs) {
      const r = rows === 1 || (!had[1] && had[0]! + q.pins <= Math.max(perRow, q.pins)) ? 0 : 1;
      if (had[r]! + q.pins > one) continue;
      laid[r]!.push(q);
      had[r]! += q.pins;
    }
    const pitch = Math.min(PITCH.most, W / Math.max(had[0]!, had[1]!));
    const tallRow = rows === 1 ? h * 0.11 : h * 0.065;
    laid.forEach((row, r) => {
      // The outer row lower than the inner, as a stepped one is, so both are reached.
      const y = foot ? (rows === 1 ? h * 0.87 : h * (r ? 0.935 : 0.865)) : h * (rows === 1 ? 0.02 : r ? 0.005 : 0.075);
      const front = low + (d - low) * (rows === 1 ? 0.55 : r ? 0.25 : 0.7);
      let x = x0;
      for (const q of row) {
        const c = PLUG[q.carries];
        const pw = q.pins * pitch;
        out.push(box(x + 0.2, y, low * 0.8, x + pw - 0.2, y + tallRow, front, c));
        for (let k = 0; k < q.pins; k++) out.push(round(x + (k + 0.5) * pitch, y + tallRow * 0.5, Math.min(1.4, pitch * 0.28, tallRow * 0.3), front, front + 0.2, "#2b3036"));
        x += pw;
      }
    });
  });
  // Its own light, then one a channel, sixteen to a column.
  const top = y0 + (y1 - y0) * 0.1;
  const column = Math.min(16, Math.max(f.channels.length, 4));
  const gap = Math.min(5.2, ((y1 - y0) * 0.84) / (column + 1));
  const lx = Math.min(5, w * 0.12);
  const r = Math.min(1.5, gap * 0.34);
  out.push(led(lx, top, d, r, "power", "#4dea7c"));
  f.channels.forEach((n, i) => {
    const x = lx + Math.floor(i / column) * Math.min(5, w * 0.1);
    if (x + r < w * 0.45) out.push(led(x, top + (1 + (i % column)) * gap, d, r, `io${n}`, "#4dea7c"));
  });
  const says = SAYS[f.type] ?? f.type.toUpperCase().slice(0, 4);
  out.push(text(w * 0.68, h * 0.5, d + 0.05, Math.min(6, w * 0.14), says, "#dfe4e8"));
  return out;
}

/**
 * A control transformer (v0.9 E128, drawn as a real one is since v0.9 E272): screwed down on a steel foot with slotted
 * holes; its iron core's layers, grey and finely lined, its windings' black wrap showing each side of it, their carrier
 * pale yellow where it meets the terminals; a white label on the core's front, its rating; its ELV terminals at one end and
 * its LV ones and its earth at the other, orange (the earth green and yellow), each with its white label, its pins'.
 * Drawn 84 × 104 × 74 and made its size.
 */
export function transformerModel(s: Size, says: { va: string; lv: string; elv: string } = { va: "", lv: "230V", elv: "24V" }): Solid[] {
  const [W, H, D] = [84, 104, 74];
  const [CORE, LINE, WRAP, BOB, OR, OR2] = ["#8e9296", "#6c7175", "#1d1e20", "#d8cd86", "#e8732b", "#cf5f1d"];
  const metal = { m: "metal" as const };
  const out: Solid[] = [];
  // Its foot, screwed down, slotted at each end.
  out.push(box(0, 34, 0, W, 70, 2, "#aab0b4", metal));
  for (const x of [5, W - 13]) for (const y of [38, 62]) out.push(box(x, y, 2, x + 8, y + 3.4, 2.1, "#262a2e"));
  out.push(box(10, 34, 2, 12, 70, 16, "#aab0b4", metal), box(W - 12, 34, 2, W - 10, 70, 16, "#aab0b4", metal));
  // Its windings, wrapped black, out past the core each way; the bobbin's pale flanges.
  out.push(prism([[20, 6], [20, D - 24], [24, D - 19], [80, D - 19], [84, D - 24], [84, 6]], [17, W - 17], WRAP, { axis: "x" }));
  for (const y of [18, 84]) out.push(box(13, y, 4, W - 13, y + 2, D - 16, BOB));
  // The core, its layers in fine lines.
  out.push(box(12, 30, 2, W - 12, 74, D - 9, CORE, metal));
  for (let y = 31; y < 74; y += 1.25) out.push(box(12, y, D - 9, W - 12, y + 0.3, D - 8.95, LINE), box(11.95, y, 2, 12, y + 0.3, D - 9, LINE), box(W - 12, y, 2, W - 11.95, y + 0.3, D - 9, LINE));
  for (const x of [17, W - 17]) for (const [y0, y1] of [[27.5, 30], [74, 76.5]] as const) for (const z of [9, D - 15]) out.push(round(x, z, 2.6, y0, y1, "#c7cbce", { axis: "y", sides: 6, m: "steel" }));
  // Its label.
  const ink = "#2a2d30";
  out.push(box(17, 37, D - 9, W - 17, 67, D - 8.7, "#f3f2ec"));
  out.push(text(42, 42.5, D - 8.6, 3.2, "Control transformer", ink), ...(says.va ? [text(42, 47.5, D - 8.6, 2.4, `${says.va}   50/60 Hz`, "#555b60")] : []));
  out.push(box(18, 50, D - 8.65, W - 18, 50.3, D - 8.6, "#9aa0a4"), box(41.85, 50, D - 8.65, 42.15, 66, D - 8.6, "#9aa0a4"));
  out.push(text(29.5, 55, D - 8.6, 2.3, "Primary", "#555b60"), text(29.5, 61, D - 8.6, 3, says.lv.replace(/V$/, " V"), ink), text(54.5, 55, D - 8.6, 2.3, "Secondary", "#555b60"), text(54.5, 61, D - 8.6, 3, says.elv.replace(/V$/, " V"), ink));
  // The terminals' carriers, with their combs.
  for (const [y0, y1] of [[8, 20], [84, 96]] as const) {
    out.push(box(10, y0, D - 30, W - 10, y1, D - 24, BOB));
    for (let x = 12; x < W - 12; x += 7) out.push(box(x, y0 + 2, D - 24, x + 3.5, y1 - 2, D - 19, BOB));
  }
  // Its terminals: the ELV pair at one end, the earth and the LV pair at the other, each with its label at its outer end.
  const term = (x: number, top: boolean, c: string, label: string, earth = false) => {
    const [y0, y1] = top ? [0, 22] : [82, 104];
    const w = 11.5;
    out.push(box(x, y0, D - 30, x + w, y1, D, c));
    out.push(box(x - 0.2, top ? y0 + 9 : y1 - 15, D - 30, x + w + 0.2, top ? y0 + 15 : y1 - 9, D - 3, earth ? "#4a9a33" : OR2));
    if (earth) for (const k of [0, 1, 2]) out.push(box(x + 1 + k * 3.6, y0 + 2, D, x + 2.6 + k * 3.6, y1 - 2, D + 0.05, "#e6d64a"));
    out.push(...head(x + w / 2, top ? y0 + 12 : y1 - 12, D - 0.55, 3.1));
    out.push(entry(x + 2.5, x + w - 2.5, top ? y0 : y1, D - 24, D - 14, top ? -1 : 1));
    if (label) {
      const ly = top ? y0 : y1 - 6;
      out.push(box(x + 0.6, ly + 0.3, D, x + w - 0.6, ly + 5.7, D + 0.25, "#f6f6f2"), text(x + w / 2, ly + 4.4, D + 0.3, Math.min(3, 18 / Math.max(2, label.length)), label, ink));
    }
  };
  term(30, true, OR, says.elv);
  term(42.5, true, OR, "0V");
  term(23.5, false, "#5cb83c", "", true);
  term(36, false, OR, "0V");
  term(48.5, false, OR, says.lv);
  return scaled(out, s.w / W, s.h / H, s.d / D);
}

/** A variable speed drive: its case, its vents, its keypad and display, and its terminal cover. */
export function driveModel(s: Size): Solid[] {
  const { w, h, d } = s;
  return [
    box(0, 0, 0, w, h, d * 0.96, "#8f979d"),
    box(w * 0.03, h * 0.02, d * 0.96, w * 0.97, h * 0.98, d, "#d3d7d9"),
    ...Array.from({ length: 6 }, (_, i) => box(w * (0.14 + i * 0.12), h * 0.035, d, w * (0.22 + i * 0.12), h * 0.07, d + 0.1, TONE.black)),
    box(w * 0.18, h * 0.14, d, w * 0.82, h * 0.46, d + 3, TONE.dark),
    box(w * 0.26, h * 0.17, d + 3, w * 0.74, h * 0.27, d + 3.2, "#151b20", { m: "screen", glow: "power", on: "#5a9fd8" }),
    text(w * 0.7, h * 0.22, d + 3.25, Math.min(8, h * 0.05), "42.0 Hz", TONE.white, { anchor: "end", when: "power" }),
    ...[0, 1, 2, 3, 4, 5].map((i) => box(w * (0.28 + (i % 3) * 0.16), h * (0.31 + Math.floor(i / 3) * 0.07), d + 3, w * (0.28 + (i % 3) * 0.16) + w * 0.11, h * (0.31 + Math.floor(i / 3) * 0.07) + h * 0.045, d + 4, i === 3 ? TONE.green : i === 5 ? TONE.red : "#6b747b")),
    led(w * 0.88, h * 0.16, d, Math.min(2.4, w * 0.02), "power", "#35e06a"),
    box(w * 0.07, h * 0.58, d, w * 0.93, h * 0.95, d + 1, "#c4c9cc"),
    ...screw(w * 0.5, h * 0.62, d + 1, 2.4),
  ];
}

/** A battery: its case and lid, its two posts, and what it gives where its device says. */
export function batteryModel(s: Size, says: string): Solid[] {
  const { w, h, d } = s;
  const r = Math.min(6, w * 0.05);
  return [
    box(0, h * 0.1, 0, w, h, d, "#25292d"),
    box(-0.6, h * 0.1, -0, w + 0.6, h * 0.2, d + 0.6, TONE.black),
    ...([[0.12, TONE.red], [0.88, TONE.black]] as const).flatMap(([x, c]) => [round(w * x, d * 0.5, r, h * 0.1, h * 0.04, c, { axis: "y" }), round(w * x, d * 0.5, r * 0.55, h * 0.04, 0, TONE.zinc, { axis: "y", m: "metal" })]),
    box(w * 0.14, h * 0.36, d, w * 0.86, h * 0.82, d + 0.2, "#e9e8e2"),
    ...(says ? [text(w / 2, h * 0.59, d + 0.25, Math.min(14, (w * 0.9) / says.length), says, TONE.black)] : []),
  ];
}


/** DIN rail: the top hat's section along its length, its slots. `w` its length. */
export function railModel(w: number, h: number, slots: readonly { along: number; length: number }[], slotW: number): Solid[] {
  const d = 7.5;
  const e = h * 0.14;
  return [
    prism([[0, d], [e + 1, d], [e + 1, 1], [h - e - 1, 1], [h - e - 1, d], [h, d], [h, d - 1], [h - e, d - 1], [h - e, 0], [e, 0], [e, d - 1], [0, d - 1]], [0, w], TONE.steel, { axis: "x", m: "steel" }),
    ...slots.map((q) => box(q.along - q.length / 2, h / 2 - slotW / 2, 1, q.along + q.length / 2, h / 2 + slotW / 2, 1.06, "#5d656b")),
  ];
}


/** L1, L2 and L3 where nothing on a pan says their colours: brown, black and grey. */
export const PAN_COLOURS = ["#7a4a24", "#22262a", "#8c9499"] as const;
/** Black or white, whichever reads better on a colour. */
const inkOn = (hex: string): string => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  return 0.2126 * r ** 2.2 + 0.7152 * g ** 2.2 + 0.0722 * b ** 2.2 > 0.18 ? TONE.black : TONE.white;
};
/**
 * A pan assembly (v0.9 E153): its plate, its busbar under its cover, its ways' rails, its neutral and earth bars on their
 * insulators and its fixings. On the cover (v0.9 E208), as a board's is marked, each way's number and each pole's line in
 * its colour (`lines`), a line down the middle and one between ways: what's on a way never hides them. What's on it is
 * drawn by itself.
 */
export function panModel(s: Size, spec: PanSpec, p: PanParts, lines: readonly string[] = PAN_COLOURS, free: readonly PanPole[] = []): Solid[] {
  const lie = (b: { x: number; y: number; w: number; h: number }, z0: number, z1: number, c: string, look: Partial<Look> = {}) => box(b.x, b.y, z0, b.x + b.w, b.y + b.h, z1, c, look);
  const c = p.cover;
  const top = 48;
  return [
    box(0, 0, 0, s.w, s.h, 2, "#dfe2dd", { m: "paint" }),
    lie(p.bus, 2, 34, TONE.copper, { m: "metal" }),
    ...[0.2, 0.5, 0.8].map((f) => box(p.bus.x + p.bus.w * f - 1, p.bus.y, 34, p.bus.x + p.bus.w * f + 1, p.bus.y + p.bus.h, 36, "#8f5a30", { m: "metal" })),
    ...p.rails.map((r) => lie(r, 2, 7.5, TONE.steel, { m: "steel" })),
    // Its incomer's rail; a block's screwed down, so it has none (v0.9 E187).
    ...(spec.incomer === "block" ? [] : [box(p.slot.x - 6, p.slot.y + p.slot.h / 2 - 17, 2, p.slot.x + p.slot.w + 6, p.slot.y + p.slot.h / 2 + 18, 7.5, TONE.steel, { m: "steel" })]),
    // Each neutral bar blue-cased, its N on a disc at its foot (v0.9 E371); each earth bar brass, screwed straight to the
    // pan as it's bonded to it, a yellow earth disc by its foot.
    ...p.neutral.flatMap((b) => [
      lie({ x: b.x - 1, y: b.y - 1, w: b.w + 2, h: b.h + 2 }, 2, 16, TONE.blue, { m: "plastic" }),
      box(b.x + b.w * 0.2, b.y, 16, b.x + b.w * 0.8, b.y + b.h, 18, TONE.brass, { m: "metal" }),
      ...Array.from({ length: spec.nHoles }, (_, i) => screw(b.x + b.w / 2, b.y + 10 + (i + 0.5) * ((b.h - 20) / spec.nHoles), 18, 2.2)).flat(),
      round(b.x + b.w / 2, b.y + b.h + 6, 4.5, 2, 3, TONE.blue),
      text(b.x + b.w / 2, b.y + b.h + 6, 3.05, 5, "N", TONE.white),
    ]),
    ...p.earth.flatMap((b) => [
      lie(b, 2, 8, TONE.brass, { m: "metal" }),
      ...screw(b.x + b.w / 2, b.y - 4, 2, 2.6),
      ...screw(b.x + b.w / 2, b.y + b.h + 4, 2, 2.6),
      ...Array.from({ length: spec.eHoles }, (_, i) => screw(b.x + b.w / 2, b.y + 10 + (i + 0.5) * ((b.h - 20) / spec.eHoles), 8, 2.2)).flat(),
      round(b.x + b.w / 2, b.y + b.h + 13, 4.5, 2, 3, TONE.yellow),
      { t: "paths", at: [b.x + b.w / 2 - 3, b.y + b.h + 10], z: 3.05, size: 6, d: symbolPaths("earth"), c: TONE.black } as Solid,
    ]),
    // The n-shaped moulded shroud under the ways (v0.9 E379): its band across, and its legs either side of the incomer,
    // standing over the neutral bars.
    lie(p.shroud.band, 2, 46, "#2b2e31", { m: "plastic" }),
    ...p.shroud.legs.map((l) => lie(l, 20, 46, "#2b2e31", { m: "plastic" })),
    ...p.fixings.flatMap(([x, y]) => screw(x, y, 2, 3.4)),
    // The busbar's cover, as high as a breaker's terminals, so its edges are seen past them.
    lie(p.cover, 2, top, "#f3f3ef"),
    box(c.x + c.w / 2 - 0.5, c.y, top, c.x + c.w / 2 + 0.5, c.y + c.h, top + 0.1, TONE.black),
    ...p.poles.flatMap((q) => {
      const out: Solid[] = [];
      if (q.line === 0) {
        const half = q.side === "left" ? c.x : c.x + c.w / 2;
        if (q.way > 2) out.push(box(half, q.y - 0.5, top, half + c.w / 2, q.y + 0.5, top + 0.1, TONE.black));
        const [x, y] = numberAt(spec, c, q);
        out.push(text(x, y, top + 0.1, Math.min(9, spec.poles * spec.pitch * 0.7, (PAN_NUMBER * 1.5) / String(spec.ways).length), String(q.way), TONE.black));
      }
      if (spec.poles === 3) {
        const [x, y] = lineAt(c, q);
        const bg = lines[q.line] ?? PAN_COLOURS[q.line]!;
        const [w, h] = [PAN_LINE * 0.78, Math.min(12, q.h * 0.78)];
        out.push(box(x - w / 2, y - h / 2, top, x + w / 2, y + h / 2, top + 0.3, bg), text(x, y, top + 0.4, Math.min(6.2, h * 0.62), `L${q.line + 1}`, inkOn(bg)));
      }
      return out;
    }),
    // A way cover over each pole with nothing on it (v0.9 E284): yellow, with the danger triangle on its face.
    ...free.flatMap((q) => {
      const b = wayCoverBox(p, q);
      const size = Math.min(b.h, b.w) * 0.8;
      return [lie(b, 2, 30, TONE.yellow), { t: "paths", at: [b.x + (b.w - size) / 2, b.y + (b.h - size) / 2], z: 30.05, size, d: symbolPaths("electricity"), c: TONE.black } as Solid];
    }),
  ];
}

/**
 * A drawing pocket (v0.9 E285), on a door's back: a grey tray open at its top, its back the part's face, its front about
 * two thirds of its height and its sides and bottom between, with drawings standing in it, their tops showing, and a
 * screw at each corner of its front. Generic: a shape of the generic part, never a part of its own (R52).
 */
export function pocketModel(s: Size): Solid[] {
  const d = Math.max(6, s.d);
  const t = 1.2;
  const grey = "#9aa2a8";
  const low = s.h - s.h * (2 / 3);
  const paper = "#f1f1ec";
  const [p0, p1] = [s.w * 0.05, s.w * 0.95];
  const lines = Array.from({ length: Math.max(0, Math.floor((low - s.h * 0.12) / 7)) }, (_, i) => s.h * 0.12 + 6 + i * 7);
  return [
    box(0, 0, 0, s.w, s.h, t, grey, { m: "paint" }),
    box(0, low, t, t, s.h, d, grey, { m: "paint" }),
    box(s.w - t, low, t, s.w, s.h, d, grey, { m: "paint" }),
    box(t, s.h - t, t, s.w - t, s.h, d, grey, { m: "paint" }),
    box(t, low, d - t, s.w - t, s.h - t, d, grey, { m: "paint" }),
    // The drawings, their tops above its front.
    box(p0, s.h * 0.08, t, p1, s.h - t, t + Math.min(5, d * 0.4), paper),
    ...lines.map((y, i) => box(p0 + s.w * 0.06, y, t + Math.min(5, d * 0.4) + 0.02, p0 + s.w * (i % 3 === 2 ? 0.42 : 0.62), y + 0.8, t + Math.min(5, d * 0.4) + 0.06, TONE.slate)),
    text(s.w / 2, low + (s.h - low) / 2, d + 0.05, Math.min(7, s.w * 0.05), "DRAWINGS", TONE.dark),
    ...[[8, low + 8], [s.w - 8, low + 8], [8, s.h - 8], [s.w - 8, s.h - 8]].flatMap(([x, y]) => screw(x!, y!, d, 2)),
  ];
}

/**
 * A UPS sled (v0.9 E285): a steel tray as wide and as deep as the part, along its top edge, with a low lip along its front
 * and sides, held by a diagonal brace under each end from its front edge back down to the plate; screwed to the backplate
 * through its back flange and the braces' feet. Its top edge is the tray's, so what stands on it stands on the tray.
 */
export function sledModel(s: Size): Solid[] {
  const t = 2;
  const lip = 15;
  const d = Math.max(20, s.d);
  const drop = Math.max(t + 10, s.h);
  const flange = Math.min(drop, 40);
  const steel = TONE.zinc;
  const look = { m: "steel" } as const;
  const brace = (x0: number): Solid[] => [
    prism([[t, d - 18], [t, d - 4], [drop, 14], [drop, 0]], [x0, x0 + 3], steel, { ...look, axis: "x" }),
    box(x0 - 7, drop - 24, 0, x0 + 10, drop, t, steel, look),
    ...screw(x0 + 1.5, drop - 12, t, 2.2),
  ];
  return [
    box(0, 0, 0, s.w, t, d, steel, look),
    box(0, -lip, d - t, s.w, 0, d, steel, look),
    box(0, -lip, 0, t, 0, d, steel, look),
    box(s.w - t, -lip, 0, s.w, 0, d, steel, look),
    box(0, 0, 0, s.w, flange, t, steel, look),
    ...[s.w * 0.25, s.w * 0.75].flatMap((x) => screw(x, flange / 2 + 1, t, 2.2)),
    ...brace(10),
    ...brace(s.w - 13),
  ];
}

/** How deep a part stands with no depth set, mm, by what it is: a stand-in, never checked against. */
export const USUAL_DEPTH: Record<string, number> = { pocket: 30, sled: 200, breaker: 70, mccb: 70, switch: 70, rotary: 75, blockSwitch: 96, relay: 75, timer: 75, thermostat: 45, contactor: 85, fuse: 70, strip: 45, block: 45, earthBlock: 20, meter: 65, socket: 55, psu: 115, ups: 115, net: 105, module: 60, transformer: 85, drive: 165, battery: 65, heater: 60, fan: 60, filter: 30, light: 30, doorSwitch: 30 };
