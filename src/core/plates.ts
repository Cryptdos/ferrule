/**
 * Label plates' look (v0.8 E23): a back colour and the text colour it gives, a symbol from a library of sixteen,
 * fixing holes, and a text height a line. Pure, in plate millimetres, for the door, a detail, the print and the
 * export alike. The symbols are drawn in the usual form of each, by Ferrule: nothing says a plate meets a standard
 * for safety signs.
 */
import type { GaItem } from "./model";

export const PLATE_COLOURS = [
  { value: "white", label: "White", fill: "#ffffff", text: "black" },
  { value: "yellow", label: "Yellow", fill: "#f5c400", text: "black" },
  { value: "red", label: "Red", fill: "#c62828", text: "white" },
  { value: "green", label: "Green", fill: "#2e7d32", text: "white" },
  { value: "blue", label: "Blue", fill: "#1f5fae", text: "white" },
] as const;
export type PlateColour = (typeof PLATE_COLOURS)[number]["value"];

/** A plate's colours: its back (unset White) and its text, worked out from the back (black on White and Yellow, else white). */
export function plateColours(it: Pick<GaItem, "colour">): { fill: string; text: "black" | "white"; name: string } {
  const c = PLATE_COLOURS.find((x) => x.value === it.colour) ?? PLATE_COLOURS[0];
  return { fill: c.fill, text: c.text, name: `${c.label}, ${c.text} text` };
}

/** The library (ruled 11 Dec 2026): sixteen, in four groups. */
export const PLATE_SYMBOLS = [
  { value: "electricity", label: "Electricity", group: "Warning" },
  { value: "warning", label: "General warning", group: "Warning" },
  { value: "hot", label: "Hot surface", group: "Warning" },
  { value: "autostart", label: "Automatic start-up", group: "Warning" },
  { value: "battery", label: "Battery", group: "Warning" },
  { value: "instructions", label: "Read the instructions", group: "Do this" },
  { value: "isolate", label: "Isolate before working", group: "Do this" },
  { value: "pe", label: "Protective earth", group: "Electrical" },
  { value: "fe", label: "Functional earth", group: "Electrical" },
  { value: "earth", label: "Earth", group: "Electrical" },
  { value: "bonding", label: "Equipotential bonding", group: "Electrical" },
  { value: "voltage", label: "Dangerous voltage", group: "Electrical" },
  { value: "on", label: "On", group: "Electrical" },
  { value: "off", label: "Off", group: "Electrical" },
  { value: "onoff", label: "On/Off", group: "Electrical" },
  { value: "arrow", label: "Arrow", group: "Arrow" },
] as const;
export type PlateSymbol = (typeof PLATE_SYMBOLS)[number]["value"];
export const PLATE_SYMBOL_GROUPS = ["Warning", "Do this", "Electrical", "Arrow"] as const;
export type PlateArrow = "up" | "down" | "left" | "right";

export const symbolName = (s: string | undefined): string => PLATE_SYMBOLS.find((x) => x.value === s)?.label ?? "";

/** One stroke or shape of a symbol, in a 100 × 100 box: an SVG path, stroked, or filled where `fill`. */
export interface SymbolPath {
  d: string;
  fill?: boolean;
}

const TRIANGLE = "M50 6 L95 88 L5 88 Z";
const CIRCLE = "M50 6 A44 44 0 1 1 49.99 6 Z";
const EARTH = ["M50 18 L50 52", "M24 52 L76 52", "M33 64 L67 64", "M42 76 L58 76"];
const BOLT = "M56 30 L40 60 L51 60 L44 82 L63 50 L52 50 L59 30 Z";

/** A symbol's strokes and shapes, in a 100 × 100 box, line art in the text's colour. */
export function symbolPaths(s: string | undefined, arrow: PlateArrow = "up"): SymbolPath[] {
  switch (s) {
    case "electricity":
      return [{ d: TRIANGLE }, { d: BOLT, fill: true }];
    case "warning":
      return [{ d: TRIANGLE }, { d: "M46 34 L54 34 L52 66 L48 66 Z", fill: true }, { d: "M50 72 A4 4 0 1 1 49.99 72 Z", fill: true }];
    case "hot":
      return [{ d: TRIANGLE }, { d: "M30 74 L70 74" }, ...[38, 50, 62].map((x) => ({ d: `M${x} 68 C${x - 5} 61 ${x + 5} 55 ${x} 48 C${x - 5} 41 ${x + 5} 37 ${x} 32` }))];
    case "autostart":
      return [{ d: TRIANGLE }, { d: "M62 48 A13 13 0 1 1 50 42" }, { d: "M50 34 L58 42 L50 50 Z", fill: true }];
    case "battery":
      return [{ d: TRIANGLE }, { d: "M30 50 L70 50 L70 76 L30 76 Z" }, { d: "M38 44 L44 44 L44 50 L38 50 Z", fill: true }, { d: "M56 44 L62 44 L62 50 L56 50 Z", fill: true }, { d: "M35 63 L45 63 M40 58 L40 68" }, { d: "M55 63 L65 63" }];
    case "instructions":
      return [{ d: CIRCLE }, { d: "M50 34 C40 28 30 28 24 32 L24 70 C30 66 40 66 50 72 C60 66 70 66 76 70 L76 32 C70 28 60 28 50 34 Z" }, { d: "M50 34 L50 72" }];
    case "isolate":
      return [{ d: CIRCLE }, { d: "M50 24 L50 40" }, { d: "M50 40 L64 62" }, { d: "M50 66 L50 78" }, { d: "M50 66 A2.5 2.5 0 1 1 49.99 66 Z", fill: true }];
    case "pe":
      return [{ d: CIRCLE }, ...EARTH.map((d) => ({ d }))];
    case "fe":
      // The earth sign, its stem carrying a short bar across its top.
      return [...EARTH.map((d) => ({ d })), { d: "M40 18 L60 18" }];
    case "earth":
      return EARTH.map((d) => ({ d }));
    case "bonding":
      return [{ d: "M50 16 L50 40" }, { d: "M22 40 L78 40 L50 82 Z" }];
    case "voltage":
      return [{ d: "M58 8 L34 52 L50 52 L40 92 L68 42 L52 42 L62 8 Z", fill: true }];
    case "on":
      return [{ d: "M50 12 L50 88" }];
    case "off":
      return [{ d: "M50 14 A36 36 0 1 1 49.99 14 Z" }];
    case "onoff":
      return [{ d: "M50 14 A36 36 0 1 1 49.99 14 Z" }, { d: "M50 28 L50 72" }];
    case "arrow": {
      const up = "M50 10 L80 44 L60 44 L60 90 L40 90 L40 44 L20 44 Z";
      const turn = { up: 0, right: 90, down: 180, left: 270 }[arrow];
      return [{ d: turn ? rotatePath(up, turn) : up, fill: true }];
    }
    default:
      return [];
  }
}

/** An all-straight-segment path turned about the box's middle. */
function rotatePath(d: string, deg: number): string {
  const a = (deg * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_m, x, y) => {
    const [dx, dy] = [Number(x) - 50, Number(y) - 50];
    return `${(50 + dx * c - dy * s).toFixed(2)} ${(50 + dx * s + dy * c).toFixed(2)}`;
  });
}

/**
 * A symbol's square on its plate, mm: at the left, two thirds of the plate's height, as far in from the left as from top
 * and bottom, or just clear of the left fixing holes where the plate has them (1 mm past their edge).
 */
export function symbolBox(it: Pick<GaItem, "w" | "h" | "symbol" | "fixing" | "holeMm">, doorBack = false): { x: number; y: number; size: number } | null {
  if (!it.symbol) return null;
  const size = (it.h * 2) / 3;
  const m = it.h / 6;
  const holes = plateHoles({ w: it.w, h: it.h, fixing: it.fixing, holeMm: it.holeMm }, doorBack);
  const clear = holes.at.length ? 2 * holes.d + holes.d / 2 + 1 : 0;
  return { x: Math.max(m, clear), y: m, size };
}

/** Where a plate's words go: the plate, less its symbol's room at the left (as if the plate began past it). */
export function plateTextBox(it: Pick<GaItem, "w" | "h" | "symbol" | "fixing" | "holeMm">, doorBack = false): { x: number; y: number; w: number; h: number } {
  const sb = symbolBox(it, doorBack);
  if (!sb) return { x: 0, y: 0, w: it.w, h: it.h };
  const left = sb.x + sb.size;
  return { x: left, y: 0, w: Math.max(1, it.w - left), h: it.h };
}

/** A plate's fixing (v0.8 E23, ruled 11 Dec 2026): unset, 2 holes (R9's one exception); on a door back, adhesive only. */
export function plateFixing(it: Pick<GaItem, "fixing">, doorBack: boolean): "2" | "4" | "adhesive" {
  if (doorBack) return "adhesive";
  return it.fixing === "4" ? "4" : it.fixing === "adhesive" ? "adhesive" : "2";
}
export const FIXING_NAMES = { "2": "2 holes", "4": "4 holes", adhesive: "Adhesive" } as const;
/** A plate's fixing hole to start (v0.9 E25): Ø3.2, for the usual push rivet (it was Ø4). */
export const PLATE_HOLE_MM = 3.2;
/**
 * The push rivet a Ø3.1–3.2 hole takes (v0.9 E25), named in the pack by its hole alone (v0.9 E342: its colour, grip and
 * head were named too), as which one is the builder's.
 */
export const PUSH_RIVET = "push rivet for a Ø3.2 hole";
/** Whether a hole takes the push rivet (v0.9 E25): Ø3.1 to 3.2. */
export const takesRivet = (d: number): boolean => d >= 3.1 && d <= 3.2;

/** A plate's fixing holes, mm from its top left corner: 2 at mid height at each end, or 4 a corner, centres twice their diameter in. */
export function plateHoles(it: Pick<GaItem, "w" | "h" | "fixing" | "holeMm">, doorBack = false): { d: number; at: [number, number][] } {
  const d = it.holeMm && it.holeMm > 0 ? it.holeMm : PLATE_HOLE_MM;
  const f = plateFixing(it, doorBack);
  const inset = 2 * d;
  if (f === "2") return { d, at: [[inset, it.h / 2], [it.w - inset, it.h / 2]] };
  if (f === "4") return { d, at: [[inset, inset], [it.w - inset, inset], [inset, it.h - inset], [it.w - inset, it.h - inset]] };
  return { d, at: [] };
}

/** Each line's engraved height, mm (v0.8 E23): the second its own where typed, else the first's. */
export function plateLineSizes(it: Pick<GaItem, "textMm" | "text2Mm">, lines: number): number[] {
  const first = it.textMm && it.textMm > 0 ? it.textMm : 5;
  return Array.from({ length: Math.max(1, lines) }, (_v, i) => (i === 1 && it.text2Mm && it.text2Mm > 0 ? it.text2Mm : first));
}

/**
 * Where a plate's lines go, each at its own height (v0.8 E23): middle heights, and where they start across with their
 * anchor. The block keeps `pad` clear of the box's edges; between lines a quarter of the larger's height. *Split* (v0.9
 * E287): its first `split.above` lines above its cut-out and the rest below, each midway between the cut-out's edge and
 * the plate's on its side, centred; with no cut-out (`band`), at its top and at its foot. `band`, the cut-out's top and
 * bottom in the box's own units.
 */
export function plateLinesLayout(
  at: string | undefined,
  box: { x: number; y: number; w: number; h: number },
  sizes: number[],
  pad: number,
  split?: { above: number; band?: { top: number; bottom: number } | null },
): { x: number; anchor: "start" | "middle" | "end"; ys: number[] } {
  const p = at ?? "";
  const anchor = p.endsWith("left") ? "start" : p.endsWith("right") ? "end" : "middle";
  const x = anchor === "start" ? box.x + pad : anchor === "end" ? box.x + box.w - pad : box.x + box.w / 2;
  const stack = (ss: number[], from: number): number[] => {
    const gaps = ss.slice(1).map((s, i) => Math.max(s, ss[i]!) * 0.25);
    const out: number[] = [];
    let y = from;
    ss.forEach((s, i) => {
      out.push(y + s / 2);
      y += s + (gaps[i] ?? 0);
    });
    return out;
  };
  const tall = (ss: number[]) => ss.reduce((a, s) => a + s, 0) + ss.slice(1).reduce((a, s, i) => a + Math.max(s, ss[i]!) * 0.25, 0);
  if (p === "split" && split) {
    const [up, down] = [sizes.slice(0, split.above), sizes.slice(split.above)];
    const b = split.band;
    const aboveFrom = b ? (box.y + b.top) / 2 - tall(up) / 2 : box.y + pad;
    const belowFrom = b ? (b.bottom + box.y + box.h) / 2 - tall(down) / 2 : box.y + box.h - pad - tall(down);
    return { x, anchor, ys: [...stack(up, aboveFrom), ...stack(down, belowFrom)] };
  }
  const total = tall(sizes);
  const y = p.startsWith("top") ? box.y + pad : p.startsWith("bottom") ? box.y + box.h - pad - total : box.y + box.h / 2 - total / 2;
  return { x, anchor, ys: stack(sizes, y) };
}

/**
 * A plate's words split above and below its cut-out (v0.9 E287): at the first blank line, which isn't engraved, or after
 * its first line where it has none.
 */
export function splitWords(typed: string[]): { above: string[]; below: string[] } {
  const b = typed.findIndex((l) => !l.trim());
  return b >= 0 ? { above: typed.slice(0, b), below: typed.slice(b + 1) } : { above: typed.slice(0, 1), below: typed.slice(1) };
}
/**
 * A plate's words fitted (v0.8 E373, `fitPlateText`), split above and below its cut-out where its text is *Split* (v0.9
 * E287): `above`, how many of its lines go above. Each line at its height as typed, the blank line left out.
 */
export function fitPlateWords(
  it: Pick<GaItem, "textAt" | "textMm" | "text2Mm">,
  typed: string[],
  box: { w: number; h: number },
  measure: (s: string, size: number) => number,
): ReturnType<typeof fitPlateText> & { above?: number } {
  if (it.textAt !== "split") return fitPlateText(typed, plateLineSizes(it, typed.length), box, measure);
  const sp = splitWords(typed);
  const sizes = plateLineSizes(it, sp.above.length + sp.below.length);
  const a = fitPlateText(sp.above, sizes.slice(0, sp.above.length), box, measure);
  const b = fitPlateText(sp.below, sizes.slice(sp.above.length), box, measure);
  const needW = Math.max(a.needW, b.needW);
  const needH = a.needH + b.needH;
  return { lines: [...a.lines, ...b.lines], sizes: [...a.sizes, ...b.sizes], fits: needW <= a.roomW + 1e-6 && needH <= a.roomH + 1e-6, needW, needH, roomW: a.roomW, roomH: a.roomH, above: a.lines.length };
}

/**
 * A door device's own legend plate as the door draws it (v0.8 E307): the box round its words, grown by the rule the
 * plate to make grows by where it has holes (2½ diameters each end, and top and bottom for 4), with its holes each
 * centre twice its diameter in from the edges. Adhesive, as it is. mm on the sheet; holes `[x, y, d]`.
 */
export function legendPlateBox(it: Pick<GaItem, "legendPlate">, box: { x: number; y: number; w: number; h: number }): { x: number; y: number; w: number; h: number; holes: [number, number, number][] } {
  const f = it.legendPlate?.fixing;
  if (!f) return { ...box, holes: [] };
  const d = it.legendPlate?.holeMm && it.legendPlate.holeMm > 0 ? it.legendPlate.holeMm : PLATE_HOLE_MM;
  const g = 2.5 * d;
  const gy = f === "4" ? g : 0;
  const b = { x: box.x - g, y: box.y - gy, w: box.w + 2 * g, h: box.h + 2 * gy };
  const i = 2 * d;
  const pts: [number, number][] = f === "2" ? [[i, b.h / 2], [b.w - i, b.h / 2]] : [[i, i], [b.w - i, i], [i, b.h - i], [b.w - i, b.h - i]];
  return { ...b, holes: pts.map(([x, y]) => [b.x + x, b.y + y, d]) };
}

/**
 * A plate's text fitted (v0.8 E373), in mm on the plate: each typed line wrapped at its spaces to the plate's width
 * (a line break typed is kept), each piece at its line's engraved height. `fits` where its widest line and its lines
 * together sit inside the box (9/10 of it, as the drawing keeps); where not, it's drawn as it is and said, with the
 * width and height it needs.
 */
export function fitPlateText(
  typed: string[],
  sizes: number[],
  box: { w: number; h: number },
  measure: (s: string, size: number) => number,
): { lines: string[]; sizes: number[]; fits: boolean; needW: number; needH: number; roomW: number; roomH: number } {
  const roomW = box.w * 0.92;
  const roomH = box.h * 0.92;
  const lines: string[] = [];
  const out: number[] = [];
  typed.forEach((line, i) => {
    const size = sizes[i] ?? sizes[sizes.length - 1] ?? 5;
    const words = line.split(/ +/).filter((w, k, all) => w || all.length === 1);
    let cur = "";
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w;
      if (cur && measure(next, size) > roomW) {
        lines.push(cur);
        out.push(size);
        cur = w;
      } else cur = next;
    }
    lines.push(cur);
    out.push(size);
  });
  const needW = Math.max(0, ...lines.map((l, i) => measure(l, out[i]!)));
  const needH = out.reduce((a, s) => a + s * 1.25, 0);
  return { lines, sizes: out, fits: needW <= roomW + 1e-6 && needH <= roomH + 1e-6, needW, needH, roomW, roomH };
}

/**
 * What's said where a plate's text won't fit (v0.8 E373): *Too big for the plate: 52 mm wide, the plate has 40*, with
 * what would fit (a smaller height, or a wider or taller plate). Empty where it fits.
 */
export function plateFitNote(f: ReturnType<typeof fitPlateText>, textMm: number, plate: { w: number; h: number }): string {
  if (f.fits) return "";
  const r = (n: number) => Math.round(n * 10) / 10;
  const k = Math.min(f.roomW / Math.max(f.needW, 1e-6), f.roomH / Math.max(f.needH, 1e-6));
  const smaller = Math.floor(textMm * k * 2) / 2;
  const wide = f.needW > f.roomW;
  const head = wide ? `Too big for the plate: ${r(f.needW)} mm wide, the plate has ${r(f.roomW)}` : `Too big for the plate: ${r(f.needH)} mm tall, the plate has ${r(f.roomH)}`;
  const bigger = wide ? `a plate ${Math.ceil(plate.w + (f.needW - f.roomW) / 0.92)} mm wide` : `a plate ${Math.ceil(plate.h + (f.needH - f.roomH) / 0.92)} mm tall`;
  return `${head} (it fits ${smaller >= 1 ? `at ${smaller} mm, or on ` : "on "}${bigger})`;
}

/**
 * The room a plate's words have (v0.8 E312, E373): past its symbol and clear of its fixing holes at the sides, its
 * full height; given as the box the fit keeps 9/10 of, so a line fits it exactly as Check has always judged.
 */
export function plateRoom(pl: Pick<GaItem, "w" | "h" | "symbol" | "fixing" | "holeMm">, back = false): { w: number; h: number } {
  const tb = plateTextBox(pl, back);
  const f = plateFixing(pl, back);
  const d = pl.holeMm && pl.holeMm > 0 ? pl.holeMm : PLATE_HOLE_MM;
  const clear = f === "adhesive" ? 0 : 2.5 * d;
  const left = Math.max(tb.x, clear);
  return { w: Math.max(1, pl.w - clear - left) / 0.92, h: pl.h / 0.92 };
}
