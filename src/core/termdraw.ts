/**
 * A terminal block's 2D anatomy (v0.9 E403, a block as `v2-anatomy.png`, to the fidelity ruled in chat on 24 Dec 2026):
 * one geometry, as shapes in mm, that the Terminals window's rail draws and the layouts and the pack's strip pictures
 * draw from (v0.9 E413). Seen from the front as mounted, its field side up: x along the rail from the piece's start, y
 * across it from the rail's middle, negative toward the field side. Generic throughout (R45): what a block physically
 * has, never a maker's look.
 *
 * A block of n levels is stepped, the lower level outermost (`v2-anatomy`): each level's deck at both ends, a deck a
 * terrace, the upper level's innermost. **Since v0.9 E455 each face is drawn from the one anatomy its 3D model is built
 * from** (`termmodels3d.ts`, v0.9 E453): a push-in level's round wire entry, then its release, then its marker on its
 * markers' side; a screw block's towers, its screws down their wells and its valley; a knife's handle or a fuse
 * carrier; a jumper slot recessed; a flash cover with its symbol (v0.9 E454), each flat shaded by how high it stands.
 */
import type { Project, TermFn, TermLevel } from "./model";
import type { BuiltPiece, PlacedStrip } from "./strips";
import { blockMarked, blockSetup, stripSettingsOf } from "./strips";
import type { MarkerSide } from "./termrules";
import { TERMINAL_CSS } from "./models3d";
import { anatomy, bracketAnatomy, PUSH_BRACKET_L, SCREW_BRACKET_L } from "./termmodels3d";

/** One shape of a piece, in mm in the piece's own place (see above). */
export type TermShape =
  | { t: "rect"; x: number; y: number; w: number; h: number; fill: string; stroke?: string; sw?: number; rx?: number; role?: string }
  | { t: "circle"; cx: number; cy: number; r: number; fill: string; stroke?: string; sw?: number; role?: string }
  | { t: "line"; x1: number; y1: number; x2: number; y2: number; stroke: string; sw: number }
  | { t: "text"; x: number; y: number; text: string; size: number; fill: string; turn?: boolean; role?: string }
  | { t: "poly"; pts: [number, number][]; fill: string; stroke?: string; sw?: number; role?: string };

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

/**
 * A block's shapes (v0.9 E403): `numbers` gives each level's marker text, upper first; `markers` the side they go;
 * `connection` the block's own or its strip's. Drawn on a layout and in the pack (v0.9 E413) as in the window, but for
 * what a print can't read: `opts.middle` false leaves out the middle's jumper slots and the finest lines (the numbers'
 * line, E361, is there, its jumpers' bars), but never a level's knife or fuse, drawn as the window draws them (v0.9
 * E558: E361's marks beside the numbers stood for them, and landed on screws); `opts.text` false the markers' words
 * (too small at a layout's scale). Since
 * v0.9 E455 its face is drawn from the one anatomy its 3D model is built from (`termmodels3d.ts`): each flat shaded by
 * how high it stands, each slope dark, a lit lip where the height steps; `opts.marked` false leaves its markers out
 * (v0.9 E449), `opts.cover` draws its flash cover with its symbol (v0.9 E454, E476), `opts.bracket` an end bracket.
 */
export function blockShapes(p: Pick<BuiltPiece, "w" | "h" | "colour">, levels: readonly TermLevel[], connection: "push" | "screw", size: number, numbers: readonly string[], markers: MarkerSide = "field", opts: { middle?: boolean; text?: boolean; marked?: boolean; cover?: boolean; bracket?: true } = {}): TermShape[] {
  // Its face drawn from the one anatomy the 3D builds from (v0.9 E455).
  void size;
  const out: TermShape[] = [];
  const w = p.w;
  const L = p.h;
  const n = Math.max(1, levels.length);
  const ink = TERM_INK;
  const earthAll = levels.length > 0 && levels.every((l) => l.fn === "earth");
  const colour = earthAll ? "GnYe" : p.colour;
  const sws = levels.flatMap((l, i) => (l.fn === "fuse" || l.fn === "disconnect" ? [{ level: i, kind: l.fn as "fuse" | "disconnect" }] : []));
  const cc = wiresOf(levels);
  // An end bracket from its own anatomy (v0.9 E453, ruled 25 Dec 2026, 21:13 and 21:16), its name's marker kept where
  // its words aren't drawn.
  const bracket = !!opts.bracket;
  const built = bracket ? bracketAnatomy(connection, L, w, markers, numbers[0] ?? "") : anatomy(connection, n, L, w, sws, markers, !!opts.cover, (l) => (opts.text === false ? "" : (numbers[l] ?? "")), earthAll, cc);
  const bd = built.bd;
  const feats = bracket && opts.text === false ? built.feats.map((f) => (f.k === "marker" ? { ...f, says: "" } : f)) : built.feats;
  const fillOf = (c: string) => (c.startsWith("#") ? c : bodyFill(c));
  const Y = (y: number) => -L / 2 + y;
  // A push-in block of two levels with a disconnect: its lower level's releases and slide yellow (ruled 20:12).
  const lowerYellow = connection === "push" && n === 2 && sws.some((q) => q.kind === "disconnect");
  const band = (y0: number, y1: number, fill: string) => {
    out.push({ t: "rect", x: 0, y: Y(y0), w, h: y1 - y0, fill });
    out.push({ t: "rect", x: 0, y: Y(L - y1), w, h: y1 - y0, fill });
  };
  // The body, then its faces as they catch the light: the slopes and the lower decks darker, the middle lighter.
  out.push({ t: "rect", x: 0, y: -L / 2, w, h: L, fill: fillOf(colour), stroke: ink.edge, sw: 0.22, role: bracket ? "bracket" : "body" });
  if (!bd.prof) band(0, bd.e, connection === "push" ? "rgba(0,0,0,0.26)" : "rgba(0,0,0,0.16)");
  // A single-level screw block's steep end, between its end face and its tower.
  if (connection === "screw" && n === 1) band(bd.e, bd.deck(0)[0], "rgba(0,0,0,0.09)");
  // A body of its own profile (a 3C or 4C block, a two-level screw block): its faces from the profile as seen from above,
  // each flat the darker the lower it lies, each slope dark, an edge with its lit lip wherever the height steps.
  if (bd.prof) {
    const step = 0.25;
    const zs = envelope(bd.prof, L, step);
    const top = Math.max(...zs);
    const runs: { a: number; b: number; slope: boolean; z: number }[] = [];
    for (let k = 0; k + 1 < zs.length; k++) {
      const za = zs[k]!, zb = zs[k + 1]!;
      if (za < 3 && zb < 3) continue;
      const slope = Math.abs(zb - za) / step > 0.35;
      const last = runs[runs.length - 1];
      if (last && Math.abs(last.b - k * step) < 1e-6 && last.slope === slope && (slope || Math.abs(zb - last.z) < 0.9)) last.b = (k + 1) * step;
      else runs.push({ a: k * step, b: (k + 1) * step, slope, z: (za + zb) / 2 });
    }
    for (const q of runs) {
      if (q.b - q.a < 0.3) continue;
      const fill = q.slope ? (connection === "push" ? "rgba(0,0,0,0.24)" : "rgba(0,0,0,0.17)") : `rgba(0,0,0,${(0.02 + 0.2 * (1 - q.z / top)).toFixed(3)})`;
      out.push({ t: "rect", x: 0, y: Y(q.a), w, h: q.b - q.a, fill });
    }
    const zAt = (y: number) => zs[Math.max(0, Math.min(zs.length - 1, Math.round(y / step)))]!;
    for (let i = 1; i < runs.length; i++) {
      const y = runs[i]!.a;
      if (Math.abs(zAt(y + 0.5) - zAt(y - 0.5)) < 0.6) continue;
      out.push({ t: "line", x1: 0, y1: Y(y), x2: w, y2: Y(y), stroke: ink.line, sw: 0.12 });
      const lip = zAt(y + 0.5) > zAt(y - 0.5) ? 0.3 : -0.3;
      out.push({ t: "line", x1: 0, y1: Y(y) + lip, x2: w, y2: Y(y) + lip, stroke: "rgba(255,255,255,0.5)", sw: 0.12 });
    }
    // A screw's well, a round hole in the face it's in (ruled 21:06, 21:26): the face over its cut, then the hole.
    for (const wl of bd.wells ?? []) {
      const lit = `rgba(0,0,0,${(0.02 + 0.2 * (1 - wl.rim / top)).toFixed(3)})`;
      out.push({ t: "rect", x: 0, y: Y(wl.y0) - 0.06, w, h: wl.y1 - wl.y0 + 0.12, fill: fillOf(colour) });
      out.push({ t: "rect", x: 0, y: Y(wl.y0) - 0.06, w, h: wl.y1 - wl.y0 + 0.12, fill: lit });
      out.push({ t: "circle", cx: w / 2, cy: Y(wl.c), r: wl.r, fill: "#141618", stroke: ink.line, sw: 0.08 });
    }
    // A single-level screw block's thin wall up its right side in its valley (21:25), lit, its inner edge drawn.
    if (bd.wall) {
      const { y0: a, y1: c, t } = bd.wall;
      out.push({ t: "rect", x: w - t, y: Y(a), w: t, h: c - a, fill: fillOf(colour) });
      out.push({ t: "rect", x: w - t, y: Y(a), w: t, h: c - a, fill: "rgba(0,0,0,0.08)" });
      out.push({ t: "line", x1: w - t, y1: Y(a), x2: w - t, y2: Y(c), stroke: ink.line, sw: 0.08 });
    }
  }
  if (!bd.prof) {
    for (let k = 0; k < n; k++) {
      const [a, bb] = bd.deck(k);
      band(a, bb, connection === "push" ? `rgba(0,0,0,${(0.13 - 0.05 * k).toFixed(2)})` : "rgba(255,255,255,0.12)");
    }
    out.push({ t: "rect", x: 0, y: Y(bd.ym), w, h: L - 2 * bd.ym, fill: connection === "push" ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.16)" });
    // Each step's edge, and its lit lip.
    const edges = [bd.e, ...Array.from({ length: n }, (_, k) => bd.deck(k)[1])];
    for (const y of edges) {
      for (const yy of [Y(y), Y(L - y)]) out.push({ t: "line", x1: 0, y1: yy, x2: w, y2: yy, stroke: ink.line, sw: 0.12 });
      out.push({ t: "line", x1: 0, y1: Y(y) + 0.3, x2: w, y2: Y(y) + 0.3, stroke: "rgba(255,255,255,0.5)", sw: 0.12 });
      out.push({ t: "line", x1: 0, y1: Y(L - y) - 0.3, x2: w, y2: Y(L - y) - 0.3, stroke: "rgba(255,255,255,0.5)", sw: 0.12 });
    }
  }
  const small = opts.middle === false;
  for (const f of feats) {
    const y0 = Y(Math.max(0, f.y0)), y1 = Y(Math.min(L, f.y1));
    const h = y1 - y0;
    switch (f.k) {
      case "entry":
        // A push-in block's wire entries are round (the user, 20:14); one on a riser shows as its edge.
        if (connection === "push" && h >= 1.2) out.push({ t: "circle", cx: w / 2, cy: y0 + h / 2, r: Math.min(1.15, w * 0.24, h * 0.6), fill: ink.entry, stroke: "#6b7075", sw: 0.1 });
        else if (connection === "push") out.push({ t: "rect", x: w * 0.24, y: y0, w: w * 0.52, h, fill: ink.entry, stroke: "#6b7075", sw: 0.1, rx: 0.35 });
        else out.push({ t: "rect", x: w * 0.18, y: y0, w: w * 0.64, h: Math.max(0.5, h), fill: ink.entry, rx: 0.2 });
        break;
      case "marker": {
        // A block with its markers off has none, its place kept (v0.9 E449).
        if (opts.marked === false && !bracket) break;
        const mw = Math.max(1.2, w * 0.8);
        out.push({ t: "rect", x: (w - mw) / 2, y: y0, w: mw, h, fill: ink.marker, stroke: ink.edge, sw: 0.12, rx: 0.3, role: bracket ? "group" : "marker" });
        // Its number read along the block, sized to the marker (a digit about 0.6 of its height wide).
        if (f.says) out.push({ t: "text", x: w / 2, y: y0 + h / 2, text: f.says, size: Math.min(bracket ? 3.2 : 2.4, mw * 0.72, (h * 0.9) / (f.says.length * 0.6)), fill: ink.markerText, turn: true, role: bracket ? "group" : "number" });
        break;
      }
      case "release":
        // A slight rectangle, about four fifths as wide as it's long (20:26).
        out.push({ t: "rect", x: w * 0.265, y: y0, w: w * 0.47, h, fill: lowerYellow && f.level === 1 ? "#f2c431" : ink.release, stroke: lowerYellow && f.level === 1 ? "#8f7310" : "#9a5414", sw: 0.1, rx: 0.4 });
        if (!small) out.push({ t: "line", x1: w * 0.36, y1: y0 + h * 0.5, x2: w * 0.64, y2: y0 + h * 0.5, stroke: "#9a5414", sw: 0.16 });
        break;
      case "socket":
        if (!small) out.push({ t: "circle", cx: w / 2, cy: y0, r: Math.min(0.72, w * 0.14), fill: "#141618", stroke: "#7a8086", sw: 0.12 });
        break;
      case "channel":
        if (small) break;
        if (f.rd) out.push({ t: "circle", cx: w / 2, cy: y0 + h / 2, r: Math.min(1.0, w * 0.2), fill: "#141618" });
        else if (f.sq) out.push({ t: "rect", x: w / 2 - Math.min(0.9, w * 0.18), y: y0, w: 2 * Math.min(0.9, w * 0.18), h, fill: "#141618", role: `channel:${f.level}` });
        else out.push({ t: "rect", x: w * 0.15, y: y0, w: w * 0.7, h, fill: ink.slot, rx: 0.3, role: `channel:${f.level}` });
        break;
      case "recess":
        out.push({ t: "rect", x: w * 0.17, y: y0, w: w * 0.66, h, fill: "rgba(52,50,46,0.55)" });
        break;
      case "hole": {
        // An end bracket's opening in its top (21:16).
        const [xa, xb] = f.xs ?? [w * 0.3, w * 0.7];
        if (f.rd) out.push({ t: "circle", cx: (xa + xb) / 2, cy: y0 + h / 2, r: Math.min(h, xb - xa) / 2, fill: "#141618", stroke: "#6b7075", sw: 0.1 });
        else out.push({ t: "rect", x: xa, y: y0, w: xb - xa, h, fill: "#141618", stroke: "#6b7075", sw: 0.1, rx: 0.2 });
        break;
      }
      case "head": {
        const r = h / 2;
        const cy = y0 + r;
        // A head a 3.5 mm screwdriver fits, its dark ring thin (21:05), down in its well and shaded by it (21:06).
        out.push({ t: "circle", cx: w / 2, cy, r: r * 1.14, fill: "#141618" });
        out.push({ t: "circle", cx: w / 2, cy, r, fill: ink.screw, stroke: ink.edge, sw: 0.1, ...(bracket ? { role: "screw" as const } : {}) });
        if (f.rim !== undefined) out.push({ t: "circle", cx: w / 2, cy, r, fill: "rgba(0,0,0,0.2)" });
        out.push({ t: "line", x1: w / 2 - r * 0.72, y1: cy, x2: w / 2 + r * 0.72, y2: cy, stroke: ink.edge, sw: Math.max(0.15, r * 0.18) });
        break;
      }
      case "knife":
        // Drawn on a layout and in the pack as in the window (v0.9 E558), where E361's mark beside its number stood for it.
        if ((f.slide || f.stand) && connection === "screw") {
          // A screw block's disconnect handle from above: narrow, longer than it's wide, a groove across its grip.
          out.push({ t: "rect", x: w * 0.31, y: y0, w: w * 0.38, h, fill: ink.knife, stroke: "#9a5414", sw: 0.1, rx: 0.3, role: "knife" });
          out.push({ t: "line", x1: w * 0.34, y1: y0 + 1.2, x2: w * 0.66, y2: y0 + 1.2, stroke: "#5a3410", sw: 0.2 });
          break;
        }
        if (f.slide) {
          out.push({ t: "rect", x: w * 0.24, y: y0, w: w * 0.52, h, fill: lowerYellow && f.level === 1 ? "#f2c431" : ink.knife, stroke: "#9a5414", sw: 0.1, rx: 0.4, role: "knife" });
          out.push({ t: "line", x1: w * 0.32, y1: y0 + 1.3, x2: w * 0.68, y2: y0 + 1.3, stroke: "#9a5414", sw: 0.16 });
          break;
        }
        // (A screw knife's blade isn't seen past its handle: the user, 22:10.)
        out.push({ t: "rect", x: w * 0.22, y: y0 + 0.4, w: w * 0.56, h: h - 0.8, fill: ink.knife, stroke: "#9a5414", sw: 0.1, rx: w * 0.16, role: "knife" });
        // Its pivot at its blade's end; its grip's ridges at the other.
        if (f.pin === undefined) out.push({ t: "circle", cx: w / 2, cy: f.grip === "a" ? y1 - 1.4 : y0 + 1.4, r: Math.min(0.55, w * 0.12), fill: ink.edge });
        for (const d of [1.4, 2.4]) out.push({ t: "line", x1: w * 0.32, y1: f.grip === "a" ? y0 + d : y1 - d, x2: w * 0.68, y2: f.grip === "a" ? y0 + d : y1 - d, stroke: "#9a5414", sw: 0.16 });
        break;
      case "carrier":
        // Drawn on a layout and in the pack as in the window (v0.9 E558), where E361's mark beside its number stood for it.
        if (f.lever) {
          // A screw fuse block's window on its fuse, its blown lamp, and its lever at its field end.
          out.push({ t: "rect", x: w * 0.22, y: y0, w: w * 0.56, h, fill: ink.window, stroke: ink.edge, sw: 0.1, rx: 0.3, role: "fuse" });
          out.push({ t: "line", x1: w / 2, y1: y0 + 1, x2: w / 2, y2: y1 - 1, stroke: "#8a8f94", sw: 0.15 });
          out.push({ t: "circle", cx: w / 2, cy: y1 + 1.7, r: Math.min(0.55, w * 0.1), fill: "#5a2a26" });
          out.push({ t: "rect", x: w * 0.26, y: -L / 2 + 0.2, w: w * 0.48, h: 8.0, fill: "#16181b", stroke: "#4a4f55", sw: 0.1, rx: 0.3 });
          break;
        }
        out.push({ t: "rect", x: w * 0.06, y: y0, w: w * 0.88, h, fill: ink.carrier, stroke: ink.edge, sw: 0.15, rx: 0.6, role: "fuse" });
        out.push({ t: "rect", x: w * 0.24, y: y0 + Math.min(4.5, h * 0.2), w: w * 0.52, h: Math.min(8, h * 0.35), fill: ink.window, stroke: ink.edge, sw: 0.1, rx: 0.3 });
        out.push({ t: "line", x1: w / 2, y1: y0 + Math.min(4.5, h * 0.2) + 0.8, x2: w / 2, y2: y0 + Math.min(4.5, h * 0.2) + Math.min(8, h * 0.35) - 0.8, stroke: "#8a8f94", sw: 0.15 });
        out.push({ t: "circle", cx: w / 2, cy: y1 - Math.min(7.75, h * 0.3), r: Math.min(0.55, w * 0.12), fill: "#5a2a26" });
        if (!small) for (let i = 0; i < 3; i++) out.push({ t: "line", x1: w * 0.18, y1: y1 - 1 - i * 1.1, x2: w * 0.82, y2: y1 - 1 - i * 1.1, stroke: "#3b4046", sw: 0.2 });
        break;
      case "cover": {
        out.push({ t: "rect", x: w * 0.03, y: y0, w: w * 0.94, h, fill: "#f1c018", stroke: "#a3800f", sw: 0.12, rx: 0.5, role: "cover" });
        // Its flash at its own shape, twice as tall as it's wide at most, in the cover's middle (22:10).
        const bw = w * 0.68, bh = Math.min(h - 1.2, bw * 2), bx = (w - bw) / 2, by = y0 + (h - bh) / 2;
        const P = (u: number, v: number): [number, number] => [bx + u * bw, by + v * bh];
        out.push({ t: "poly", pts: [P(0.62, 0), P(0.18, 0.56), P(0.46, 0.56), P(0.3, 1), P(0.84, 0.4), P(0.55, 0.4), P(0.74, 0)], fill: "#111214", role: "flash" });
        break;
      }
    }
  }
  // A screw earth block's screw to the rail stands in its valley's middle (its anatomy's); a push-in one shows the sign.
  if (earthAll && !small && !(connection === "screw" && n === 1)) out.push({ t: "text", x: w / 2, y: 0, text: "⏚", size: Math.min(2.6, w * 0.7), fill: dark(colour) ? "#fff" : ink.earth });
  return out;
}

/** A side profile seen from above: its highest point at each step along the block (v0.9 E455). */
function envelope(prof: readonly (readonly [number, number])[], L: number, step: number): number[] {
  const n = Math.ceil(L / step) + 1;
  const zs = new Array<number>(n).fill(0);
  for (let i = 0; i < prof.length; i++) {
    const [ya, za] = prof[i]!, [yb, zb] = prof[(i + 1) % prof.length]!;
    if (Math.abs(yb - ya) < 1e-6) continue;
    const [lo, hi] = ya < yb ? [ya, yb] : [yb, ya];
    for (let k = Math.max(0, Math.ceil(lo / step)); k * step <= hi && k < n; k++) {
      const z = za + ((k * step - ya) / (yb - ya)) * (zb - za);
      if (z > zs[k]!) zs[k] = z;
    }
  }
  return zs;
}

/** A single level's three or four wires (V30), as its anatomy takes them; none for two, or for more levels. */
const wiresOf = (levels: readonly { conns?: 3 | 4; twoOn?: "panel" }[]): { n: 3 | 4; twoOn?: "panel" } | undefined => {
  const c = levels.length === 1 ? levels[0]!.conns : undefined;
  return c === 3 || c === 4 ? { n: c, ...(levels[0]!.twoOn ? { twoOn: levels[0]!.twoOn } : {}) } : undefined;
};

/** Where a level's jumper sits across its block: its channel's middle, mm from its own middle. */
export function channelY(h: number, levels: readonly { fn: TermFn; conns?: 3 | 4; twoOn?: "panel" }[], level: number, connection: "push" | "screw" = "push", channel?: 2): number {
  // From the one anatomy (v0.9 E455): its field side's slot (the panel side's for a second channel).
  const n = Math.max(1, levels.length);
  const sws = levels.flatMap((l, i) => (l.fn === "fuse" || l.fn === "disconnect" ? [{ level: i, kind: l.fn as "fuse" | "disconnect" }] : []));
  const { feats } = anatomy(connection, n, h, 5.1, sws, "field", false, () => "", false, wiresOf(levels));
  const f = feats.find((q) => q.k === "channel" && q.level === Math.min(level, n - 1) && q.side === (channel === 2 ? "panel" : "field"));
  return f ? -h / 2 + (f.y0 + f.y1) / 2 : 0;
}

/**
 * An end bracket's shapes (v0.9 E406's, generated): its body, and the strip's name on it as a group marker where it
 * shows it. **By the blocks it holds** (ruled 24 Dec 2026, 11:27, v0.9 E413: its strip's connection), as its makers'
 * are since v0.9 E453 (turning round E413's screw at each end and release slot at each end): a screw strip's has a
 * single-level screw block's profile and one screw to the rail in its middle, down in its well (21:13); a push-in
 * strip's a flat top with its openings along it (21:16). Generic shapes (R45).
 */
export function bracketShapes(w: number, hIn: number, name: string, connection: "push" | "screw" = "screw", text = true, markers: MarkerSide = "field"): TermShape[] {
  // Drawn from the bracket's own anatomy, as its blocks are (v0.9 E453, 21:13: a screw strip's has a single-level screw
  // block's profile and one screw in its middle, down in its well; 21:16: a push-in strip's as its makers' model has it).
  const L = Math.min(hIn, connection === "push" ? PUSH_BRACKET_L : SCREW_BRACKET_L);
  return blockShapes({ w, h: L, colour: TERM_INK.bracket }, [], connection === "push" ? "push" : "screw", 2.5, [name], markers, { ...(text ? {} : { text: false }), bracket: true });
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

/**
 * Where a strip's field side is (v0.9 E413): its up. Every strip has one since v0.9 E581, one with no terminal at the
 * boundary too, so its tag says which side its markers and lines call the field side (one with none had none before,
 * its tag its name alone).
 */
export const stripFieldSide = (upright: boolean, turned = false): StripSide => stripUp(upright, turned);

/**
 * A strip piece's shapes (v0.9 E413): the one geometry the Terminals window, the layouts and the pack's strip pictures
 * draw, each at its own scale. A block from its setup (`numbers` its levels' marker words, upper first); a bracket by its
 * connection, its height `tall` at most; a plate in its block's profile; a partition standing proud. `middle` and `text`
 * as `blockShapes` takes them: a layout and the pack leave both out, for what they can't read.
 */
export function stripPieceShapes(project: Project, ps: Pick<PlacedStrip, "rs" | "pieces">, p: BuiltPiece, opts: { numbers?: readonly string[]; middle?: boolean; text?: boolean; tall?: number } = {}): TermShape[] {
  const own = ownShapes(project, ps, p, opts);
  const d = p.off;
  if (!d) return own;
  // One of three wires is further out on its side with two (E798): its shapes with it.
  return own.map((q): TermShape => {
    switch (q.t) {
      case "circle":
        return { ...q, cy: q.cy + d };
      case "line":
        return { ...q, y1: q.y1 + d, y2: q.y2 + d };
      case "poly":
        return { ...q, pts: q.pts.map(([x, y]) => [x, y + d]) };
      default:
        return { ...q, y: q.y + d };
    }
  });
}

/** A piece's shapes about its own middle. */
function ownShapes(project: Project, ps: Pick<PlacedStrip, "rs" | "pieces">, p: BuiltPiece, opts: { numbers?: readonly string[]; middle?: boolean; text?: boolean; tall?: number } = {}): TermShape[] {
  const st = stripSettingsOf(project, ps.rs.strip);
  // A bracket at its own length by its strip's connection, its marker at its strip's markers' side (v0.9 E453).
  if (p.kind === "bracket") return bracketShapes(p.w, Math.min(opts.tall ?? Infinity, st.connection === "push" ? PUSH_BRACKET_L : SCREW_BRACKET_L), st.group ? ps.rs.strip : "", st.connection, opts.text !== false, st.markers === "panel" ? "panel" : "field");
  if (p.kind === "plate") return p.partition ? partitionShapes(p.w, p.h) : plateShapes(p.w, p.h, Math.max(1, p.fns.length), p.colour);
  if (p.kind !== "block" || p.piece?.kind !== "block") return [];
  const b = p.piece;
  const setup = blockSetup(project, ps.rs.strip, b);
  return blockShapes(p, b.levels, setup.connection, setup.size, opts.numbers ?? [], st.markers, { ...(opts.middle === false ? { middle: false } : {}), ...(opts.text === false ? { text: false } : {}), ...(blockMarked(b) ? {} : { marked: false }), ...(b.flash ? { cover: true } : {}) });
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
