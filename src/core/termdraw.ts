/**
 * A terminal block's 2D anatomy (v0.9 E403, a block as `v2-anatomy.png`, to the fidelity ruled in chat on 24 Dec 2026):
 * one geometry, as shapes in mm, that the Terminals window's rail draws and the layouts and the pack's strip pictures
 * draw from (v0.9 E413). Seen from the front as mounted, its field side up: x along the rail from the piece's start, y
 * across it from the rail's middle, negative toward the field side. Generic throughout (R45): what a block physically
 * has, never a maker's look.
 *
 * A block of n levels is stepped, the lower level outermost (`v2-anatomy`): each level's deck at both ends, a deck a
 * terrace, the upper level's innermost. On each deck, from its end inward: the level's number marker in its carrier
 * (on the side markers go: the field side to start, 10:19), then each connection's wire entry and its release (push-in)
 * or screw head (screw), two on a side where it has them (V30). The middle carries the rail's clip and, a row a level,
 * a switchable level's fuse carrier or knife with its plug-in points either side, else the level's plug-in points in its
 * jumper channel.
 */
import type { Project, TermConn, TermFn, TermLevel } from "./model";
import type { BuiltPiece, PlacedStrip } from "./strips";
import { blockMarked, blockSetup, levelConns, stripSettingsOf } from "./strips";
import { stackOf, switchable, type TermStack } from "./termrules";
import { TERMINAL_CSS } from "./models3d";

/** One shape of a piece, in mm in the piece's own place (see above). */
export type TermShape =
  | { t: "rect"; x: number; y: number; w: number; h: number; fill: string; stroke?: string; sw?: number; rx?: number; role?: string }
  | { t: "circle"; cx: number; cy: number; r: number; fill: string; stroke?: string; sw?: number; role?: string }
  | { t: "line"; x1: number; y1: number; x2: number; y2: number; stroke: string; sw: number }
  | { t: "text"; x: number; y: number; text: string; size: number; fill: string; turn?: boolean; role?: string };

/** The colours the anatomy is drawn in: plain, the trade's, nobody's own (R45). */
/** Black or white, whichever reads better on a colour (a potential's, a core's): the drawing's, not the theme's (R47). */
export function inkOn(hex: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#ffffff";
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1]!.slice(i, i + 2), 16) / 255) as [number, number, number];
  return 0.2126 * r ** 2.2 + 0.7152 * g ** 2.2 + 0.0722 * b ** 2.2 > 0.18 ? "#111111" : "#ffffff";
}

export const TERM_INK = {
  partition: "#7d8489",
  edge: "#3d4043",
  line: "#5d6166",
  marker: "#ffffff",
  markerText: "#111111",
  entry: "#2f3236",
  release: "#e8892f",
  screw: "#b9bec4",
  carrier: "#2a2d31",
  window: "#eceeef",
  knife: "#e8892f",
  slot: "#3b3f44",
  plug: "#24272a",
  bracket: "#5f6368",
  bracketFace: "#73787d",
  earth: "#2f6f2a",
  jumper: "#d32f2f",
} as const;

/** A block's body colour as it's made, a pattern's id for green and yellow. */
export const bodyFill = (code: string): string => (code === "GnYe" ? "url(#gnye)" : (TERMINAL_CSS[code] ?? TERMINAL_CSS.Be!));
/** Dark bodies take light words. */
const dark = (code: string) => ["Bk", "Bu", "Bn", "Rd", "Gn"].includes(code);

/** Where a block's regions are across it, mm from the rail's middle (negative: the field side). */
export interface BlockBands {
  half: number;
  /** The middle's half height: the rail's clip, switches and jumper channels. */
  core: number;
  /** A deck's height at each end, a level a terrace. */
  deck: number;
  /** Level k's deck on the field side: its outer and inner edge (y), and the panel side's mirrored. */
  field: (k: number) => [number, number];
  panel: (k: number) => [number, number];
}

/** A block's bands, by its height and its levels. */
export function blockBands(h: number, levels: number): BlockBands {
  const half = h / 2;
  const core = (h * (levels === 1 ? 0.3 : 0.36)) / 2;
  const deck = (half - core) / levels;
  // The lower level outermost (k = n - 1 reaches the ends); the upper level's deck nearest the middle.
  return { half, core, deck, field: (k) => [-(core + (k + 1) * deck), -(core + k * deck)], panel: (k) => [core + k * deck, core + (k + 1) * deck] };
}

/** A level's connections on each side, outer first: field side `f1`, `f2`; panel side `p1`, `p2`. */
function sideConns(l: TermLevel): { field: TermConn[]; panel: TermConn[] } {
  const has = levelConns(l);
  return { field: has.filter((c) => c.startsWith("f")), panel: has.filter((c) => c.startsWith("p")) };
}

/**
 * A block's shapes (v0.9 E403): `numbers` gives each level's marker text, upper first; `markers` the side they go;
 * `connection` the block's own or its strip's. Drawn on a layout and in the pack (v0.9 E413) as in the window, but for
 * what a print can't read: `opts.middle` false leaves out the middle's rows (the numbers' line, E361, is there, a fuse
 * or a knife marked beside its own number), `opts.text` false the markers' words (too small at a layout's scale).
 */
export function blockShapes(p: Pick<BuiltPiece, "w" | "h" | "colour">, levels: readonly TermLevel[], connection: "push" | "screw", size: number, numbers: readonly string[], markers: "field" | "panel" = "field", opts: { middle?: boolean; text?: boolean; marked?: boolean } = {}): TermShape[] {
  const out: TermShape[] = [];
  const w = p.w;
  const n = Math.max(1, levels.length);
  const b = blockBands(p.h, n);
  const ink = TERM_INK;
  const earthAll = levels.length > 0 && levels.every((l) => l.fn === "earth");
  const colour = earthAll ? "GnYe" : p.colour;
  const stack: TermStack | undefined = stackOf(levels.map((l) => l.fn), connection, size);
  // The body, its full height: the lowest level's.
  out.push({ t: "rect", x: 0, y: -b.half, w, h: p.h, fill: bodyFill(colour), stroke: ink.edge, sw: 0.22, role: "body" });
  // Each terrace's step, a line across where a level's deck ends.
  for (let k = 0; k < n; k++)
    for (const y of [b.field(k)[1], b.panel(k)[0]]) out.push({ t: "line", x1: 0, y1: y, x2: w, y2: y, stroke: ink.line, sw: 0.12 });
  for (let k = 1; k < n; k++) for (const y of [b.field(k)[1], b.panel(k)[0]]) out.push({ t: "line", x1: 0, y1: y - 0.25, x2: w, y2: y - 0.25, stroke: "rgba(255,255,255,0.45)", sw: 0.12 });
  const mw = Math.max(1.2, w * 0.78);
  const mx = (w - mw) / 2;
  levels.forEach((l, k) => {
    const sides = sideConns(l);
    for (const side of ["field", "panel"] as const) {
      const [a0, a1] = side === "field" ? b.field(k) : b.panel(k);
      // Outward is toward the block's end: up the field side, down the panel side.
      const outer = side === "field" ? a0 : a1;
      const dir = side === "field" ? 1 : -1;
      let y = outer + dir * 0.6;
      const room = Math.abs(a1 - a0) - 1.2;
      const conns = sides[side];
      const marker = side === markers;
      const markerH = marker ? Math.min(5, room * 0.34) : 0;
      // What's left a connection: its entry and its release or screw head.
      const per = conns.length ? (room - markerH - (marker ? 0.5 : 0)) / conns.length : 0;
      if (marker) {
        // Its carrier's place kept, its marker left out where the block's markers are off (v0.9 E449, an earth's to start).
        const my = side === "field" ? y : y - markerH;
        if (opts.marked !== false) {
          out.push({ t: "rect", x: mx, y: my, w: mw, h: markerH, fill: ink.marker, stroke: ink.edge, sw: 0.12, rx: 0.3, role: "marker" });
          const text = opts.text === false ? "" : (numbers[k] ?? "");
          if (text) out.push({ t: "text", x: w / 2, y: my + markerH / 2, text, size: Math.min(markerH * 0.62, mw * 0.8, 2.6), fill: ink.markerText, turn: markerH > mw, role: "number" });
        }
        y += dir * (markerH + 0.5);
      }
      for (const _c of conns) {
        const entry = Math.min(per * 0.42, w * 0.62, 2.6);
        const rel = Math.min(per * 0.42, 3.4);
        // The wire entry nearest the end, the release behind it.
        const ey = side === "field" ? y + entry / 2 : y - entry / 2;
        out.push({ t: "circle", cx: w / 2, cy: ey, r: entry / 2, fill: ink.entry, stroke: ink.edge, sw: 0.1 });
        const ry = side === "field" ? y + entry + per * 0.08 : y - entry - per * 0.08 - rel;
        if (connection === "screw") {
          const r = Math.min(rel, w * 0.7) / 2;
          out.push({ t: "circle", cx: w / 2, cy: ry + rel / 2, r, fill: ink.screw, stroke: ink.edge, sw: 0.12 });
          out.push({ t: "line", x1: w / 2 - r * 0.7, y1: ry + rel / 2, x2: w / 2 + r * 0.7, y2: ry + rel / 2, stroke: ink.edge, sw: 0.18 });
        } else out.push({ t: "rect", x: w * 0.22, y: ry, w: w * 0.56, h: rel, fill: ink.release, stroke: "#9a5414", sw: 0.1, rx: 0.4 });
        y += dir * per;
      }
    }
  });
  if (opts.middle === false) return out;
  // The middle: a row a level, upper first, field side first.
  const rows = levels.flatMap((l, k) => (switchable(l.fn) ? [{ k, kind: "switch" as const, fn: l.fn }, { k, kind: "channel" as const, fn: l.fn }] : [{ k, kind: "channel" as const, fn: l.fn }]));
  const rowH = (b.core * 2) / Math.max(1, rows.length);
  rows.forEach((r, i) => {
    const y0 = -b.core + i * rowH;
    const cy = y0 + rowH / 2;
    if (r.kind === "switch" && r.fn === "fuse") {
      out.push({ t: "rect", x: w * 0.08, y: y0 + rowH * 0.06, w: w * 0.84, h: rowH * 0.88, fill: ink.carrier, stroke: ink.edge, sw: 0.15, rx: 0.5, role: "fuse" });
      out.push({ t: "rect", x: w * 0.3, y: y0 + rowH * 0.2, w: w * 0.4, h: rowH * 0.6, fill: ink.window, stroke: ink.edge, sw: 0.1, rx: 0.3 });
      out.push({ t: "line", x1: w / 2, y1: y0 + rowH * 0.26, x2: w / 2, y2: y0 + rowH * 0.74, stroke: "#8a8f94", sw: 0.15 });
    } else if (r.kind === "switch") {
      // A disconnect's knife, a blade along the block (v0.9 E361), on its pivot.
      out.push({ t: "rect", x: w * 0.36, y: y0 + rowH * 0.1, w: w * 0.28, h: rowH * 0.8, fill: ink.knife, stroke: "#9a5414", sw: 0.1, rx: w * 0.14, role: "knife" });
      out.push({ t: "circle", cx: w / 2, cy: y0 + rowH * 0.78, r: Math.min(w * 0.12, 0.6), fill: ink.edge });
    } else {
      // The jumper channel, its plug-in points in it; an earth level's foot to the rail.
      const plugs = stack?.plugs[connection]?.[r.k];
      const count = Math.max(1, Math.min(3, plugs ? (plugs.middle ?? (plugs.before ?? 0) + (plugs.after ?? 0)) : 1));
      out.push({ t: "rect", x: w * 0.18, y: cy - Math.min(rowH * 0.36, 2.4), w: w * 0.64, h: Math.min(rowH * 0.72, 4.8), fill: ink.slot, stroke: ink.edge, sw: 0.1, rx: 0.4, role: `channel:${r.k}` });
      for (let j = 0; j < count; j++) out.push({ t: "circle", cx: w / 2, cy: cy + (j - (count - 1) / 2) * Math.min(1.4, rowH * 0.22), r: Math.min(0.42, w * 0.08), fill: ink.plug });
      if (r.fn === "earth") out.push({ t: "text", x: w / 2, y: cy + Math.min(rowH * 0.36, 2.4) + 1.6, text: "⏚", size: Math.min(2.6, w * 0.7), fill: dark(colour) ? "#fff" : ink.earth });
    }
  });
  return out;
}

/** Where a level's jumper sits across its block: its channel's middle, mm from the rail's middle. */
export function channelY(h: number, levels: readonly { fn: TermFn }[], level: number): number {
  const n = Math.max(1, levels.length);
  const b = blockBands(h, n);
  const rows = levels.flatMap((l, k) => (switchable(l.fn) ? [{ k, ch: false }, { k, ch: true }] : [{ k, ch: true }]));
  const rowH = (b.core * 2) / Math.max(1, rows.length);
  const i = rows.findIndex((r) => r.k === Math.min(level, n - 1) && r.ch);
  return -b.core + (Math.max(0, i) + 0.5) * rowH;
}

/**
 * An end bracket's shapes (v0.9 E406's, generated): its body, and the strip's name on it as a group marker where it
 * shows it. **By the blocks it holds** (ruled 24 Dec 2026, 11:27, v0.9 E413): a screw strip's bracket is screwed down,
 * a screw at each end; a push-in strip's clips on, a release slot at each end in their place. Generic shapes (R45).
 */
export function bracketShapes(w: number, h: number, name: string, connection: "push" | "screw" = "screw", text = true): TermShape[] {
  const ink = TERM_INK;
  const out: TermShape[] = [
    { t: "rect", x: 0, y: -h / 2, w, h, fill: ink.bracket, stroke: ink.edge, sw: 0.22, rx: 0.6, role: "bracket" },
    { t: "rect", x: w * 0.18, y: -h * 0.34, w: w * 0.64, h: h * 0.68, fill: ink.bracketFace, stroke: ink.edge, sw: 0.12, rx: 0.4 },
  ];
  for (const s of [-1, 1]) {
    const cy = s * (h / 2 - Math.min(4, h * 0.08));
    if (connection === "screw") {
      out.push({ t: "circle", cx: w / 2, cy, r: Math.min(1.6, w * 0.22), fill: ink.screw, stroke: ink.edge, sw: 0.12, role: "screw" });
      out.push({ t: "line", x1: w / 2 - 1, y1: cy, x2: w / 2 + 1, y2: cy, stroke: ink.edge, sw: 0.2 });
    } else out.push({ t: "rect", x: w * 0.3, y: cy - Math.min(1.2, h * 0.03), w: w * 0.4, h: Math.min(2.4, h * 0.06), fill: ink.slot, stroke: ink.edge, sw: 0.1, rx: 0.3, role: "clip" });
  }
  if (name) {
    out.push({ t: "rect", x: w * 0.24, y: -h * 0.22, w: w * 0.52, h: h * 0.44, fill: ink.marker, stroke: ink.edge, sw: 0.1, rx: 0.3, role: "group" });
    if (text) out.push({ t: "text", x: w / 2, y: 0, text: name, size: Math.min(w * 0.42, 3.2), fill: ink.markerText, turn: true, role: "group" });
  }
  return out;
}

/**
 * Where a strip's up is, as mounted (v0.9 E413's tag, B, ruled 07:29 to 07:38): its field side (22 Dec), toward the
 * rail's top on a level rail; on an upright one to its right, as the 22 Dec board draws it (*field to the right*) and the
 * rail's 3D arrow points (v0.9 E403): the strip as the Terminals window draws it, turned a quarter clockwise, its start
 * at the rail's top. **Turned** (v0.9 E479, ruled 18:30, turning round B's *always*), the other way: its bottom on a
 * level rail, its left on an upright one, so two upright strips back to back read F P | P F.
 */
export type StripSide = "up" | "right" | "down" | "left";
export const stripUp = (upright: boolean, turned = false): StripSide => (upright ? (turned ? "left" : "right") : turned ? "down" : "up");

/** Where a strip's field side is (v0.9 E413): its up where a terminal of it is at the boundary; one with none (both sides panel wiring) has none. */
export function stripFieldSide(upright: boolean, hasField: boolean, turned = false): StripSide | null {
  return hasField ? stripUp(upright, turned) : null;
}

/**
 * A strip piece's shapes (v0.9 E413): the one geometry the Terminals window, the layouts and the pack's strip pictures
 * draw, each at its own scale. A block from its setup (`numbers` its levels' marker words, upper first); a bracket by its
 * connection, its height `tall` at most; a plate in its block's profile; a partition standing proud. `middle` and `text`
 * as `blockShapes` takes them: a layout and the pack leave both out, for what they can't read.
 */
export function stripPieceShapes(project: Project, ps: Pick<PlacedStrip, "rs" | "pieces">, p: BuiltPiece, opts: { numbers?: readonly string[]; middle?: boolean; text?: boolean; tall?: number } = {}): TermShape[] {
  const st = stripSettingsOf(project, ps.rs.strip);
  if (p.kind === "bracket") return bracketShapes(p.w, Math.min(opts.tall ?? Infinity, (Math.max(0, ...ps.pieces.map((q) => q.h)) || 45) * 0.86), st.group ? ps.rs.strip : "", st.connection, opts.text !== false);
  if (p.kind === "plate") return p.partition ? partitionShapes(p.w, p.h) : plateShapes(p.w, p.h, Math.max(1, p.fns.length), p.colour);
  if (p.kind !== "block" || p.piece?.kind !== "block") return [];
  const b = p.piece;
  const setup = blockSetup(project, ps.rs.strip, b);
  return blockShapes(p, b.levels, setup.connection, setup.size, opts.numbers ?? [], st.markers === "panel" ? "panel" : "field", { ...(opts.middle === false ? { middle: false } : {}), ...(opts.text === false ? { text: false } : {}), ...(blockMarked(b) ? {} : { marked: false }) });
}

/** An end plate's shapes: a thin plate in the block's profile and colour, its steps marked as the block's. */
/**
 * A partition plate (v0.9 E406): a plain plate standing proud of the blocks either side (its `h` the taller block's and
 * a margin each end), in a darker grey than an end plate, so it reads as the break between mains and extra-low voltage.
 */
export function partitionShapes(w: number, h: number): TermShape[] {
  return [
    { t: "rect", x: 0, y: -h / 2, w: Math.max(0.8, w), h, fill: TERM_INK.partition, stroke: TERM_INK.edge, sw: 0.2, role: "partition" },
    { t: "line", x1: Math.max(0.8, w) / 2, y1: -h / 2 + 1.5, x2: Math.max(0.8, w) / 2, y2: h / 2 - 1.5, stroke: TERM_INK.line, sw: 0.1 },
  ];
}

export function plateShapes(w: number, h: number, levels: number, colour: string): TermShape[] {
  const b = blockBands(h, Math.max(1, levels));
  const out: TermShape[] = [{ t: "rect", x: 0, y: -b.half, w: Math.max(0.6, w), h, fill: bodyFill(colour), stroke: TERM_INK.edge, sw: 0.2, role: "plate" }];
  for (let k = 0; k < levels; k++) for (const y of [b.field(k)[1], b.panel(k)[0]]) out.push({ t: "line", x1: 0, y1: y, x2: Math.max(0.6, w), y2: y, stroke: TERM_INK.line, sw: 0.1 });
  return out;
}
