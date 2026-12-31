/**
 * A terminal strip's blocks at true proportions (v0.9 E453), from one anatomy that the 3D and the 2D both draw (v0.9
 * E455): what a block physically has, its stepped body on its foot, a push-in's round wire entry and its release, a
 * screw's tower and its head down its well, a level's test socket and jumper slot, its marker, a knife, a fuse carrier,
 * and a flash cover with its symbol (v0.9 E454). Generic throughout (R45): from references the user keeps in his folder,
 * read and never brought in; no maker's name, code, mark or distinctive look.
 *
 * A block's side profile is built from its connection and levels: push-in decks step up toward its middle, the lower
 * level outermost, its wire entries on the slopes; a screw block's levels are towers, its screws on them down their
 * wells, its wire entries in its ends, a valley in its middle. Heights are off the rail's face (`BACK`), mm; y runs along
 * the block from its field end.
 */
import { TERMINAL_CSS, TONE } from "./models3d";
import { EXTRA_CLAMPS, type MarkerSide } from "./termrules";
import type { StripBit } from "./partmodels";
import { box, prism, ring, round, text, type Solid } from "./solids";

type Pt = [number, number];
/** A piece of a strip as `panel3d` makes it (`partmodels.ts`). */
type Bit3 = StripBit;

const BACK = 5;
const ENTRY = "#0b0c0d";
const SOCKET = "#141618";
const SHAFT = "#1d2023";
const RELEASE = TONE.orange;
/** A two-level push-in disconnect block's lower level's releases and slide (ruled 25 Dec 2026, 20:12). */
const LOWER = "#f2c431";
const BRIDGE = "#d22a1f";
export const EARTH_GREEN = "#3f8f3a";
const PLATE = "#8f979d";
const FLASH = "#111214";

/** A block's body by its connection and levels (heights off the rail's face): decks outer (the lowest level) first. */
interface Body {
  conn: "push" | "screw";
  n: number;
  L: number;
  decks: number[];
  /** The middle's height: a push-in's hump, a screw's valley (below its towers). */
  mid: number;
  /** The end's run before the first deck: a push-in's entry slope, a screw's marker stair. */
  e: number;
  endH: number;
  /** Where the middle starts on the field side (its end mirrored), and each deck's span on the field side. */
  ym: number;
  deck: (k: number) => [number, number];
  /** A single-level screw fuse block: a flat top, its ends chamfered, no valley. */
  fuse?: true;
  /** Its own profile, where it isn't the plain one (a 3C or 4C block's, with its extra clamps' ends). */
  prof?: Pt[];
  /** A two-level screw block's shape, as its makers' models have it. */
  two?: TwoShape;
  /**
   * Its heights off the rail stretched by this, where its body stands taller than its shape's (v0.9 E561: a two-level
   * screw block with a fused level, its lower towers about 46 mm off the rail and its upper about 74, the long shape's
   * 39.2 and 63.2 stretched): its parts' heights the same.
   */
  kz?: number;
  /** A screw block's screws' wells, cut into its profile and filled again but for a round hole (ruled 25 Dec 2026, 21:06, 21:26). */
  wells?: { y0: number; y1: number; zb: number; rim: number; c: number; r: number }[];
  /** A single-level screw block's thin wall up its right side in its valley, the jumpers laid over it (ruled 25 Dec 2026, 21:25). */
  wall?: { y0: number; y1: number; h: number; t: number; slope: number };
}

// a two-level screw block, from its makers' models (25 Dec 2026, 15:19, 19:27 and 19:42), each its own shape:
// a compact one at 2.5 mm² (69 mm across the rail, its head in the middle above a lower tower each end), its disconnect
// (72.5 mm, a taller head, its slide on top), and a long one at 4 mm² (95.3 mm, a valley before its upper level at its
// field end). Each side profile as measured, [y from its field end, z off the rail's face], at its own length; a block
// is drawn at its own length by stretching it along. Their screws where the models have them.
type TwoShape = "compact" | "compactDT" | "long";
const TWO: Record<TwoShape, { L0: number; decks: [number, number]; prof: Pt[] }> = {
  compact: {
    L0: 69.02,
    decks: [28.6, 55.4],
    prof: [[2.8, 1.5], [2.8, 7.7], [0.2, 20], [0, 26], [0.9, 27.6], [1.6, 28.6], [8.2, 28.6], [14.4, 31.6], [14.4, 51.8], [21.3, 51.8], [22.2, 53.4], [26.8, 53.4], [28.0, 55.4], [28.8, 55.4], [28.8, 51.0], [30.7, 51.0], [30.7, 55.4], [36, 55.4], [37.9, 53.4], [42.4, 53.4], [43.3, 51.8], [49.4, 51.8], [49.4, 26.6], [50.9, 26.6], [51.8, 31.6], [60.8, 28.6], [67.4, 28.6], [68.1, 27.6], [69.02, 26], [68.8, 20], [66.2, 7.7], [66.2, 1.5]],
  },
  compactDT: {
    L0: 72.5,
    decks: [36.8, 59],
    prof: [[3.3, 1.5], [0, 19.3], [0, 29.2], [0.8, 32.6], [6.2, 32.6], [6.6, 36.6], [12.6, 37], [12.6, 51.3], [13.2, 55.0], [19.0, 55.0], [19.3, 59], [44.2, 59], [44.5, 55.0], [50.3, 55.0], [50.7, 51.6], [50.7, 36.7], [50.9, 25.5], [52.1, 25.5], [53, 30.8], [54.8, 32], [58.3, 31.7], [59.3, 36.7], [65.8, 36.6], [66.3, 32.6], [71.7, 32.6], [72.5, 29.2], [72.5, 1.5]],
  },
  long: {
    L0: 95.33,
    decks: [39.2, 63.2],
    prof: [[1.4, 1.5], [1.4, 28.6], [2.0, 34.5], [6.3, 34.5], [6.7, 39.2], [7.2, 39.2], [7.2, 36.2], [8.4, 36.2], [8.4, 39.2], [13.4, 39.2], [13.4, 36.2], [14.6, 36.2], [14.6, 39.2], [15.8, 39.2], [16.7, 28.9], [22.8, 28.9], [23.3, 52.6], [23.6, 57.0], [28.1, 57.0], [28.4, 61], [28.6, 63.2], [38.3, 63.2], [38.3, 52.6], [40.8, 52.6], [40.8, 63.2], [46.3, 63.2], [46.3, 52.6], [48.7, 52.6], [48.7, 63.2], [51.6, 63.2], [51.6, 52.6], [54.0, 52.6], [54.0, 63.2], [77.9, 63.2], [78.6, 62.5], [78.8, 57.1], [83.3, 57.1], [83.7, 39.3], [90.4, 39], [90.8, 34.5], [95.0, 34.5], [95.33, 28.3], [95.33, 1.5]],
  },
};

function screwTwoBody(L: number, sw: boolean, addon = false): Body {
  // The long one is the 4 mm² body (95.5 in the catalogue); a 10 mm² two-level (85) is a compact one, larger.
  const two: TwoShape = L >= 90 ? "long" : sw ? "compactDT" : "compact";
  const t = TWO[two];
  const s = L / t.L0;
  // A fused one stands taller (v0.9 E561, from a maker's model: its lower towers about 46 mm off the rail, its upper about
  // 70 to 75), its fuse an add-on on its top: the long shape's heights stretched to it.
  const kz = two === "long" && addon ? 46 / t.decks[0] : 1;
  // The long one measured from its valley's end, which faces the panel (20:59): turned round, so y runs from its field end.
  const pts = (two === "long" ? t.prof.map(([y, z]) => [L - y * s, z] as Pt).reverse() : t.prof.map(([y, z]) => [y * s, z] as Pt)).map(([y, z]) => [y, z === 1.5 ? z : z * kz] as Pt);
  const ya = pts[0]![0], yb = pts[pts.length - 1]![0];
  const foot: Pt[] = [[yb, 0], [L / 2 + 18.5, 0], [L / 2 + 18.5, 2.5], [L / 2 - 18.5, 2.5], [L / 2 - 18.5, 0], [ya, 0]];
  const decks: number[] = t.decks.map((d) => d * kz);
  return { conn: "screw", n: 2, L, decks, mid: decks[1]!, e: 2, endH: 28 * kz, ym: L / 2, deck: () => [0, L / 2], prof: [...pts, ...foot], two, ...(kz !== 1 ? { kz } : {}) };
}

/** A two-level screw block's parts, where its makers' models put them; levels upper first (0 upper, 1 lower). */
function screwTwoFeats(bd: Body, w: number, sw: { level: number; kind: "fuse" | "disconnect" }[], markers: MarkerSide, cover: boolean, says: (l: number) => string): Feat[] {
  const t = TWO[bd.two!];
  const s = bd.L / t.L0;
  const r = Math.min(1.6, w * 0.31);
  const out: Feat[] = [];
  // Its parts' heights stretched with its body's where it stands taller (v0.9 E561).
  const kz = bd.kz ?? 1;
  const at = (k: Feat["k"], level: number, side: Feat["side"], y0: number, y1: number, z: number, more: Partial<Feat> = {}) =>
    out.push({ k, level, side, y0: y0 * s, y1: y1 * s, z: z * kz, ...more, ...(more.z0 !== undefined ? { z0: more.z0 * kz } : {}), ...(more.rim !== undefined ? { rim: more.rim * kz } : {}) } as Feat);
  const head = (level: number, side: "field" | "panel", y: number, z: number) => out.push({ k: "head", level, side, y0: y * s - r, y1: y * s + r, z: z * kz });
  const L0 = t.L0;
  const swAt = (y0: number, y1: number, z: number) => {
    for (const q of sw) out.push(q.kind === "disconnect" ? { k: "knife", level: q.level, side: "mid", y0: y0 * s, y1: y1 * s, z, slide: true } : { k: "carrier", level: q.level, side: "mid", y0: y0 * s, y1: (y1 + 4) * s, z });
  };
  if (bd.two === "compact") {
    // Its lower level: a wire into each end, its screws on its towers, its marker on its tower at the markers' side;
    // its jumper shaft in the slot beside the head's panel face.
    at("entry", 1, "field", 0.2, 1.2, 22, { z0: 15 });
    at("entry", 1, "panel", L0 - 1.2, L0 - 0.2, 22, { z0: 15 });
    head(1, "field", 10.7, 29.6);
    head(1, "panel", 58.3, 29.5);
    // At both ends where its strip's markers are on both sides (v0.9 E556).
    if (markers !== "panel") at("marker", 1, "field", 2.0, 7.6, 28.6, { says: says(1) });
    if (markers !== "field") at("marker", 1, "panel", L0 - 7.6, L0 - 2.0, 28.6, { says: says(1) });
    at("channel", 1, "field", 49.6, 50.7, 26.6, { sq: true, rim: 30.4 });
    at("channel", 1, "panel", 49.6, 50.7, 26.6, { sq: true, rim: 30.4 });
    // Its upper level, the head: a wire into each of its faces, its screws either side of its crown, its marker on the
    // lip at the markers' side; its jumper shafts in its crown.
    at("entry", 0, "field", 14.0, 14.8, 46, { z0: 38 });
    at("entry", 0, "panel", 49.0, 49.8, 46, { z0: 38 });
    head(0, "field", 24.7, 53.4);
    head(0, "panel", 40.0, 53.4);
    if (markers !== "panel") at("marker", 0, "field", 15.0, 20.8, 51.8, { says: says(0) });
    if (markers !== "field") at("marker", 0, "panel", 43.6, 49.0, 51.8, { says: says(0) });
    // Its upper level's one jumper slot, recessed in its crown between its screws (the user's picture, 20:06): a jumper
    // sits down in it, as a single-level block's sits in its valley.
    at("channel", 0, "field", 28.8, 30.7, 51.0, { sq: true, rim: 55.4 });
    at("channel", 0, "panel", 28.8, 30.7, 51.0, { sq: true, rim: 55.4 });
    swAt(31.0, 34.0, 55.4);
    if (cover) at("cover", 0, "mid", 22.2, 42.4, 53.4);
  } else if (bd.two === "compactDT") {
    at("entry", 1, "field", -0.26, 0.5, 27.5, { z0: 20 });
    at("entry", 1, "panel", L0 - 0.5, L0 + 0.26, 27.5, { z0: 20 });
    head(1, "field", 9.9, 37.0);
    head(1, "panel", 62.6, 36.7);
    at("channel", 1, "field", 50.9, 52.1, 25.5, { sq: true, rim: 30.5 });
    at("channel", 1, "panel", 50.9, 52.1, 25.5, { sq: true, rim: 30.5 });
    at("entry", 0, "field", 12.2, 13.0, 48, { z0: 40 });
    at("entry", 0, "panel", 50.3, 51.1, 48, { z0: 40 });
    head(0, "field", 22.7, 59);
    head(0, "panel", 40.7, 59);
    // Its markers past its screws, toward its ends (the user's picture, 20:15): the upper level's on its head's lip, the
    // lower level's at its tower's end, at the markers' side.
    // At both ends where its strip's markers are on both sides (v0.9 E556).
    if (markers !== "panel") {
      at("marker", 0, "field", 13.6, 18.6, 55.0, { says: says(0) });
      at("marker", 1, "field", 1.2, 5.8, 32.6, { says: says(1) });
    }
    if (markers !== "field") {
      at("marker", 0, "panel", 44.7, 49.7, 55.0, { says: says(0) });
      at("marker", 1, "panel", L0 - 5.8, L0 - 1.2, 32.6, { says: says(1) });
    }
    swAt(32.6, 37.6, 59);
    if (cover) at("cover", 0, "mid", 20.4, 43.0, 59);
  } else {
    // Measured from its valley's end, its panel end (20:59); turned round below. "near" is that end, "far" the other.
    const near = "panel", far = "field";
    at("entry", 1, near, 1.1, 1.9, 24, { z0: 12 });
    at("entry", 1, far, L0 - 0.4, L0 + 0.3, 24, { z0: 12 });
    head(1, near, 10.9, 39.2);
    head(1, far, 85.9, 39.0);
    at("entry", 0, near, 22.5, 23.3, 46, { z0: 34 });
    at("entry", 0, far, 83.3, 84.1, 50, { z0: 41 });
    head(0, near, 32.8, 63.2);
    head(0, far, 73.8, 63.2);
    // Its upper level's three jumper slots in its top, all before its knife from its panel end; its lower level's two
    // in its panel tower either side of its screw (its symbol, 20:59). Two are offered a level (two a side at most, 18:47).
    at("channel", 0, near, 38.3, 40.8, 52.6, { sq: true, rim: 63.2 });
    at("channel", 0, far, 46.3, 48.7, 52.6, { sq: true, rim: 63.2 });
    at("channel", 0, "mid", 51.6, 54.0, 52.6, { sq: true, rim: 63.2 });
    at("channel", 1, near, 7.2, 8.4, 36.2, { sq: true, rim: 39.2 });
    at("channel", 1, far, 13.4, 14.6, 36.2, { sq: true, rim: 39.2 });
    // Its markers past its screws, toward its ends (20:15), at the markers' side.
    if (markers === far || markers === "both") {
      at("marker", 0, far, 78.9, 83.1, 57.1, { says: says(0) });
      at("marker", 1, far, 90.9, 94.9, 34.5, { says: says(1) });
    }
    if (markers === near || markers === "both") {
      at("marker", 0, near, 23.8, 27.9, 57.0, { says: says(0) });
      at("marker", 1, near, 2.2, 6.2, 34.5, { says: says(1) });
    }
    // Its fuse an add-on standing on its top over its middle, a little off it, about 33 mm long and up to about 98 mm off
    // the rail (v0.9 E561, from a maker's model; generic): drawn after its flash cover, so it stands through one.
    if (cover) at("cover", 0, "mid", 30.1, 76.5, 63.2);
    if (sw.some((q) => q.kind === "fuse")) for (const q of sw.filter((x) => x.kind === "fuse")) at("carrier", q.level, "mid", L0 / 2 - 15, L0 / 2 + 18, 63.2, { top: 98 });
    else swAt(63.6, 69.4, 63.2);
    // Turned round: y from its field end.
    const L = bd.L;
    return out.map((f) => ({ ...f, y0: L - f.y1, y1: L - f.y0 }));
  }
  return out;
}

/** Which level, if any, switches (a knife or a fuse), and where. */
const switchOf = (b: Bit3): { level: number; kind: "fuse" | "disconnect" } | null => {
  const types = b.lv?.length ? b.lv.map((l) => l.type) : [b.type];
  const i = types.findIndex((t) => t === "fuse" || t === "disconnect");
  return i < 0 ? null : { level: i, kind: types[i] as "fuse" | "disconnect" };
};

export function bodyOf(conn: "push" | "screw", n: number, L: number, sw: boolean, fuse = false, addon = false): Body {
  // A single-level screw fuse block (the user's pictures of one, 25 Dec 2026, 18:37 and 18:50): a tall flat top, a screw
  // near each end, a window on its fuse between, its lever and marker slot at its field end, hinged at its panel end.
  // Its profile measured from a maker's model (18:21): a flat top 31 mm off the rail's face, its lever end's face 2.7 mm
  // in, its other end 1.3 mm in and chamfered.
  if (conn === "screw" && n === 1 && fuse) return { conn, n, L, decks: [31], mid: 31, e: 2.7, endH: 29, ym: L / 2, deck: () => [4.5, L / 2], fuse: true };
  if (conn === "screw" && n === 2) return screwTwoBody(L, sw, addon);
  if (conn === "push") {
    // a two-level one's decks from its makers' models (29.5 and 43, a 4 mm² one's taller by its length: 32 and
    // 46.6 at 100 mm), its upper deck flat with its jumper slots in it.
    const zs = n === 2 ? Math.max(1, L / (sw ? 115 : 90)) : 1;
    const decks = (n === 2 ? [29.5, 43] : [28.5, 42.5, 56.5].slice(0, n)).map((d) => d * zs);
    const mid = decks[n - 1]! + (n === 2 ? 0.4 : sw ? 1.5 : 3);
    const midLen = n === 1 ? (sw ? 0.42 : 0.36) : n === 2 ? (sw ? 0.3 : 0.22) : 0.17;
    const e = 4;
    const ym = (L * (1 - midLen)) / 2;
    const T = (ym - e) / n;
    return { conn, n, L, decks, mid, e, endH: decks[0]! - 7, ym, deck: (k) => [e + k * T, e + (k + 1) * T] };
  }
  // A single level stands 46.5 mm off on a 7.5 mm rail (the user's table, 18:47: 60 mm across the rail, 46.5 deep).
  const decks = n === 1 ? [39] : n === 2 ? [40, 57] : [38, 52.5, 67];
  // A single level, as its side view has it (the user's picture of one, 25 Dec 2026, 18:17): a short steep end, a
  // tower each side with its screw about a sixth of its length in from the middle, a short deep valley between.
  // Its profile measured from a maker's model (18:21), made even about its middle: its end face 26 mm out from the middle,
  // a ribbed slope up to its tower, the tower's top 8 mm wide with its screw at 12.5 mm out, the valley's walls sloping
  // down to its floor 8.8 mm wide, 7.5 mm under the towers.
  if (n === 1) {
    const ym = L / 2 - 8.6;
    return { conn, n, L, decks: [39.4], mid: 31.9, e: L / 2 - 24, endH: 29.9, ym, deck: () => [L / 2 - 16.5, ym] };
  }
  const mid = decks[n - 1]! - (sw ? 3.5 : 4.5);
  const e = L * 0.1;
  const towers = n === 1 ? 0.19 : n === 2 ? 0.16 : 0.12;
  const ym = e + n * towers * L;
  const T = towers * L;
  return { conn, n, L, decks, mid, e, endH: decks[0]! - 12, ym, deck: (k) => [e + k * T, e + (k + 1) * T] };
}

/** The body's side profile, [y along the block, z off the rail's face], its foot round the rail. */
export function profileOf(bd: Body): Pt[] {
  if (bd.prof) return bd.prof;
  const { L, decks, mid, e, endH, ym, n } = bd;
  const field: Pt[] = bd.fuse ? [[e, 1.5], [e, endH], [bd.deck(0)[0], decks[0]!]] : bd.conn === "screw" && n === 1 ? [[e - 2, 1.5], [e - 2, 8.6], [e, endH], [bd.deck(0)[0], decks[0]!]] : [[0, 1.5], [0, endH]];
  if (bd.fuse || (bd.conn === "screw" && n === 1)) {
    // (Its ends drawn above.)
  } else if (bd.conn === "push") field.push([e, decks[0]!]);
  else {
    const s = (endH + decks[0]!) / 2;
    field.push([e * 0.5, endH], [e * 0.5, s], [e, s], [e, decks[0]!]);
  }
  for (let k = 1; k < n; k++) {
    const y = bd.deck(k)[0];
    field.push([y - 0.4, decks[k - 1]!], [y + 0.3, decks[k]!]);
  }
  if (bd.conn === "push") field.push([ym - 0.4, decks[n - 1]!], [ym + 0.3, mid]);
  else if (bd.fuse) field.push([ym, decks[0]!]);
  else if (n === 1) field.push([ym, decks[0]!], [ym + 4.2, mid]);
  else field.push([ym, decks[n - 1]!], [ym + 0.7, mid]);
  // A fuse block's other end: 1.3 mm in, its top corner chamfered.
  const panel = bd.fuse ? ([[L - 3.7, decks[0]!], [L - 1.3, decks[0]! - 2], [L - 1.3, 1.5]] as Pt[]) : field.map(([y, z]) => [L - y, z] as Pt).reverse();
  const foot: Pt[] = [[L - 1.5, 0], [L / 2 + 18.5, 0], [L / 2 + 18.5, 2.5], [L / 2 - 18.5, 2.5], [L / 2 - 18.5, 0], [1.5, 0]];
  return [...field, ...panel, ...foot];
}

/** A lightning flash on a cover's face (v0.9 E454), black, as wide as `w` and as long as `l` from `(x, y)`. */
function flash(x0: number, x1: number, y0: number, y1: number, z: number): Solid {
  const W = x1 - x0, H = y1 - y0;
  const P = (u: number, v: number): Pt => [x0 + u * W, y0 + v * H];
  return prism([P(0.62, 0), P(0.18, 0.56), P(0.46, 0.56), P(0.3, 1), P(0.84, 0.4), P(0.55, 0.4), P(0.74, 0)], [z, z + 0.12], FLASH, { axis: "z" });
}

/** A screw's head in its recess, slotted. */
// a head a 3.5 mm screwdriver fits (the user, 21:05: smaller, its dark ring less bold).
const screwHead = (x: number, y: number, z: number, r: number): Solid[] => [
  ring(x, y, r * 0.98, r * 1.14, z - 0.6, z + 0.03, SOCKET),
  round(x, y, r, z - 0.6, z + 0.25, TONE.steel, { m: "metal" }),
  box(x - r * 0.74, y - r * 0.12, z + 0.25, x + r * 0.74, y + r * 0.12, z + 0.34, TONE.dark),
];

/** A number marker on its deck, white, its words on it. */
function marker(x0: number, x1: number, y0: number, y1: number, z: number, says: string, w: number): Solid[] {
  const out: Solid[] = [box(x0 + 0.12, y0, z, x1 - 0.12, y1, z + 0.35, TONE.white)];
  if (says) out.push(text((x0 + x1) / 2, (y0 + y1) / 2, z + 0.37, Math.min(2.2, (w * 1.45) / says.length, (y1 - y0) * 0.72), says, TONE.black));
  return out;
}

/** One of a block's parts, where it sits: y from its field end along it (mm), z off the rail's face; both views draw it. */
export interface Feat {
  k: "entry" | "marker" | "release" | "socket" | "channel" | "head" | "knife" | "carrier" | "cover" | "recess" | "hole";
  level: number;
  /** A hole's sides across the block, mm from its near face (an end bracket's openings). */
  xs?: [number, number];
  /** An end bracket's marker, along its whole top (ruled 25 Dec 2026, 22:10): thicker, on no carrier, over its valley where it has one. */
  span?: true;
  /** A fuse add-on's top, mm off the rail (v0.9 E561): it stands on the block's top up to it. */
  top?: number;
  /** A jumper shaft that's a square hole (a screw block's, in its middle), not a slot across. */
  sq?: true;
  /** Which end a knife's grip is at: its start (a) or its end (b, the default). */
  grip?: "a" | "b";
  /** A round jumper slot (a screw block's middle one). */
  rd?: true;
  /** Where a knife's blade ends, past its lever (y). */
  pin?: number;
  /** A screw knife's tower: its field tower carried on over the valley to `ext` (y), the lever on it. */
  ext?: number;
  /** A screw disconnect's knife standing in its valley, against its carried-on panel tower (ruled 25 Dec 2026, 22:19). */
  stand?: true;
  /** A screw fuse block's carrier: its window on its top and its lever at its panel end. */
  lever?: true;
  /** A push-in disconnect's short slide. */
  slide?: true;
  /** A jumper slot's rim: the surface it's cut down from, so a jumper in it stands up to just under it. */
  rim?: number;
  side: "field" | "panel" | "mid";
  y0: number;
  y1: number;
  z: number;
  z0?: number;
  says?: string;
}

/**
 * A block's anatomy (the one geometry both views draw): on each deck from its end inward, a push-in's wire
 * entry on its slope (or riser), its marker on the markers' side, its release, its test socket and, at the deck's inner
 * end, its jumper shaft; a screw's wire entry in its end, its marker, its jumper shaft and its head on its tower. Its
 * middle carries, a row a switching level, its knife or fuse carrier, and a flash cover where it has one.
 */
export function anatomy(conn: "push" | "screw", n: number, L: number, w: number, sw: { level: number; kind: "fuse" | "disconnect" }[], markers: MarkerSide, cover: boolean, says: (l: number) => string, earth = false, cc?: { n: 3 | 4; twoOn?: "field" | "panel" }): { bd: Body; feats: Feat[] } {
  // a push-in single level with three or four wires (V30), from its makers' models (19:19): a 2C block with
  // one more clamp's end on its side with two (both ends with four), each end as long as a clamp's.
  if (cc && conn === "push" && n === 1 && !(sw.length && sw[0]!.kind === "fuse")) {
    const ex = sw.length ? (cc.n === 3 ? 7.3 : 9.35) : 11.4;
    const exF = cc.n === 4 || cc.twoOn !== "panel" ? ex : 0;
    const exP = cc.n === 4 || cc.twoOn === "panel" ? ex : 0;
    const base = anatomy(conn, 1, L - exF - exP, w, sw, markers, cover, says, earth);
    const bd2 = base.bd;
    const p2 = profileOf(bd2);
    const D = bd2.decks[0]!;
    // Its ends: the 2C's own drawn past, a module's slope and deck before it.
    const k = p2.findIndex(([y, z]) => z === D);
    const body2 = p2.slice(0, p2.length - 6).map(([y, z]) => [y + exF, z] as Pt);
    const field: Pt[] = exF ? [[0, 1.5], [0, bd2.endH], [bd2.e, D], ...body2.slice(k + 1)] : body2;
    const mirrored = (pts: Pt[]) => pts.map(([y, z]) => [L - y, z] as Pt);
    let pts = field;
    if (exP) {
      // Its panel end: cut the 2C's panel end off and put a module there, mirrored.
      // (Its own panel end's slope dropped, its deck carried on to the module's, its slots kept.)
      const kept = pts.slice(0, pts.length - 2);
      pts = [...kept, ...mirrored([[bd2.e, D], [0, bd2.endH], [0, 1.5]])];
    }
    const foot: Pt[] = [[L - 1.5, 0], [L / 2 + 18.5, 0], [L / 2 + 18.5, 2.5], [L / 2 - 18.5, 2.5], [L / 2 - 18.5, 0], [1.5, 0]];
    const bd: Body = { ...bd2, L, prof: [...pts, ...foot] };
    // The 2C's own end clamp's entry is the inner one now: an opening in the deck, beside the extra clamp's.
    const feats: Feat[] = base.feats.map((f) => {
      const g = { ...f, y0: f.y0 + exF, y1: f.y1 + exF };
      return f.k === "entry" && ((f.side === "field" && exF) || (f.side === "panel" && exP)) ? { ...g, z0: D - 0.8, z: D + 0.05 } : g;
    });
    // Each extra clamp: its entry on its slope, its release and socket on its deck.
    const mod = (side: "field" | "panel") => {
      const at = (f: Feat): Feat => (side === "field" ? f : { ...f, y0: L - f.y1, y1: L - f.y0 });
      feats.push(at({ k: "entry", level: 0, side, y0: 1.0, y1: bd2.e - 1.0, z0: bd2.endH + 2.6, z: D - 2.2 }));
      feats.push(at({ k: "release", level: 0, side, y0: bd2.e + 0.9, y1: bd2.e + 3.9, z: D }));
      feats.push(at({ k: "socket", level: 0, side, y0: bd2.e + 4.9, y1: bd2.e + 4.9, z: D }));
    };
    if (exF) mod("field");
    if (exP) mod("panel");
    return { bd, feats };
  }
  const plain = (len: number) => anatomyOf(conn, n, len, w, sw, markers, cover, says, earth);
  const out = cc && conn === "screw" && n === 1 && !(sw.length && sw[0]!.kind === "fuse") ? moreScrews(plain, L, w, cc, EXTRA_CLAMPS[cc.n][sw.length ? "switched" : "plain"]) : plain(L);
  const slotted = out.bd.two || (conn === "screw" && n === 1 && !out.bd.fuse) ? out : recessSlots(out.bd, out.feats, conn === "push" ? 7.0 : 5.0);
  return conn === "screw" ? wellHeads(slotted.bd, slotted.feats) : slotted;
}

/**
 * A single-level screw block of three or four wires (E798, his pictures of 30 Dec 2026, 20:03: its third and fourth
 * clamps weren't seen): the two-wire block, whole, with a tower more outside its own on its side with two (both sides with
 * four). The outer one's a step lower, so each screw's reached from the front, and each wire has its own way in, the inner
 * one's over the outer's tower. Generic (R45).
 */
function moreScrews(two: (L: number) => { bd: Body; feats: Feat[] }, L: number, w: number, cc: { n: 3 | 4; twoOn?: "field" | "panel" }, extra: number): { bd: Body; feats: Feat[] } {
  const both = cc.n === 4;
  const field = both || cc.twoOn !== "panel";
  const panel = both || cc.twoOn === "panel";
  const ex = both ? extra / 2 : extra;
  const base = two(L - (field ? ex : 0) - (panel ? ex : 0));
  const c = (field ? ex : 0) + base.bd.L / 2;
  const D = base.bd.decks[0]!;
  const low = D - 8;
  const r = Math.min(1.6, w * 0.31);
  // One end, out from the block's own middle (`c`): its end face 4 mm in from its end, its slope, its outer tower, and the
  // step up to its own tower, 16.5 mm out as a two-wire block's is. `H` is how far out its end is.
  const H = base.bd.L / 2 + ex;
  const [t1, t0] = [17, Math.min(H - 11.5, 25.5)];
  const end = (s: -1 | 1): Pt[] => [[H - 4, 1.5], [H - 4, 8.6], [H - 6, low - 9.5], [t0, low], [t1, low], [t1 - 0.5, D]].map(([o, z]) => [c + s * o!, z!] as Pt);
  const p = profileOf(base.bd);
  const [x0, x1] = [field ? ex : 0, L - (panel ? ex : 0)];
  const top = p.slice(0, -6).map(([y, z]) => [y + (field ? ex : 0), z] as Pt);
  // The two-wire block's own end: its end face, its slope and its tower's edge, four points each end.
  const prof: Pt[] = [...(field ? end(-1) : top.slice(0, 4)), ...top.slice(4, -4), ...(panel ? end(1).reverse() : top.slice(-4))];
  const foot: Pt[] = [[(panel ? L : x1) - 1.5, 0], [c + 18.5, 0], [c + 18.5, 2.5], [c - 18.5, 2.5], [c - 18.5, 0], [(field ? 0 : x0) + 1.5, 0]];
  const feats: Feat[] = [];
  for (const f of base.feats) {
    const more = (f.side === "field" && field) || (f.side === "panel" && panel);
    if (more && f.k === "entry") continue;
    const g = { ...f, y0: f.y0 + (field ? ex : 0), y1: f.y1 + (field ? ex : 0) };
    if (more && f.k === "marker") {
      // Its marker on its carrier at the top of its own slope, beside its outer tower.
      const [a, b] = f.side === "field" ? [c - t0 - 4.9, c - t0 - 0.4] : [c + t0 + 0.4, c + t0 + 4.9];
      feats.push({ ...g, y0: a, y1: b, z: low - 1.6 });
      continue;
    }
    feats.push(g);
  }
  for (const side of ["field", "panel"] as const) {
    if (!(side === "field" ? field : panel)) continue;
    const at = (o0: number, o1: number) => (side === "field" ? { y0: c - o1, y1: c - o0 } : { y0: c + o0, y1: c + o1 });
    const h = (t0 + t1) / 2;
    feats.push({ k: "entry", level: 0, side, ...at(H - 4.9, H - 3.7), z0: 10, z: 16.5 });
    feats.push({ k: "entry", level: 0, side, ...at(t1 - 0.4, t1 + 0.3), z0: low + 1.3, z: D - 1.7 });
    feats.push({ k: "head", level: 0, side, ...at(h - r, h + r), z: low });
  }
  const { wall, ...rest } = base.bd;
  const s = field ? ex : 0;
  return { bd: { ...rest, L, prof: [...prof, ...foot], ...(wall ? { wall: { ...wall, y0: wall.y0 + s, y1: wall.y1 + s } } : {}) }, feats };
}

/**
 * an end plate's outline: its block's profile without the cut-outs in its top (the user, 25 Dec 2026, 22:27:
 * "end plate wouldn't have the cutout of the profile"): each dip in its top up to 20 mm across filled level with the
 * lower of its sides, its steps and slopes kept; its foot its block's.
 */
export function plateProfile(bd: Body): Pt[] {
  const prof = profileOf(bd);
  const step = 0.25, pad = 48, n = Math.ceil(bd.L / step) + 1 + 2 * pad;
  const zs = new Array<number>(n).fill(0);
  for (let i = 0; i < prof.length; i++) {
    const [ya, za] = prof[i]!, [yb, zb] = prof[(i + 1) % prof.length]!;
    if (Math.abs(yb - ya) < 1e-6) continue;
    const [lo, hi] = ya < yb ? [ya, yb] : [yb, ya];
    for (let k = Math.ceil(lo / step); k * step <= hi; k++) {
      const z = za + ((k * step - ya) / (yb - ya)) * (zb - za);
      if (k + pad >= 0 && k + pad < n && z > zs[k + pad]!) zs[k + pad] = z;
    }
  }
  const r = Math.round(10 / step);
  const win = (a: number[], f: (...v: number[]) => number) => a.map((_, k) => f(...a.slice(Math.max(0, k - r), Math.min(a.length, k + r + 1))));
  const closed = win(win(zs, Math.max), Math.min);
  // Its top: the closed outline where it stands off the rail, its corners kept; then its foot.
  const top: Pt[] = [];
  closed.forEach((z, k) => {
    const y = (k - pad) * step;
    if (y < 0 || y > bd.L || z < 1.5) return;
    const prev = top[top.length - 1], before = top[top.length - 2];
    if (prev && before && Math.abs((z - prev[1]) * (prev[0] - before[0]) - (prev[1] - before[1]) * (y - prev[0])) < 1e-3) top[top.length - 1] = [y, z];
    else top.push([y, z]);
  });
  if (!top.length) return prof;
  const [y0] = top[0]!, [y1] = top[top.length - 1]!;
  return [[y0, 1.5], ...top, [y1, 1.5], [bd.L - 1.5, 0], [bd.L / 2 + 18.5, 0], [bd.L / 2 + 18.5, 2.5], [bd.L / 2 - 18.5, 2.5], [bd.L / 2 - 18.5, 0], [1.5, 0]];
}

/** A screw strip's end bracket's length: a single-level screw block's, as catalogued (ruled 25 Dec 2026, 21:13). */
export const SCREW_BRACKET_L = 60;
/** A push-in strip's end bracket's length, as its makers' model has it (ruled 25 Dec 2026, 21:16). */
export const PUSH_BRACKET_L = 58;

/**
 * an end bracket's anatomy, `L` long, the strip's name on it where it shows it (`says`; none where empty).
 * A screw strip's (the user, 25 Dec 2026, 21:13: the single-level screw block's own profile, with one recessed screw in
 * its middle, as the earth block has): that block's body without its clamps, its screw to the rail down in its valley's
 * middle, the strip's name on a marker along its whole top (22:10). A push-in strip's (its makers' model, 21:16): a flat top
 * 29.4 mm off the rail, a groove across each end under it, five openings along its top (a small square, a slot, a round
 * hole in its middle, a slot, a small round hole), the name on its top between the first two. Generic (R45).
 */
export function bracketAnatomy(conn: "push" | "screw", L: number, w: number, side: MarkerSide, says: string): { bd: Body; feats: Feat[] } {
  // A bracket's one group marker (v0.9 E405): at its strip's markers' side, the field side where they're on both (v0.9 E556).
  const markers = side === "both" ? "field" : side;
  if (conn === "screw") {
    const a = anatomyOf("screw", 1, L, w, [], markers, false, () => says, true);
    const feats = a.feats.filter((f) => (f.k === "head" && f.side === "mid") || f.k === "recess");
    // Its marker along its whole top, over its valley from tower to tower (22:10), drawn last.
    if (says !== "") feats.push({ k: "marker", level: 0, side: markers, y0: L / 2 - 16.2, y1: L / 2 + 16.2, z: a.bd.decks[0]!, says, span: true });
    const { wall: _wall, ...bd } = a.bd;
    void _wall;
    return wellHeads(bd, feats);
  }
  const k = L / PUSH_BRACKET_L, s = w / 8, T = 29.4;
  const end: Pt[] = [[0.15, 1.5], [0.15, 19.2], [0.9, 21.4], [2.0, 22.1], [2.1, 25.7], [1.2, 26.2], [0.95, 28.4], [2.0, T]];
  const top: Pt[] = [...end.map(([y, z]) => [y * k, z] as Pt), ...end.slice().reverse().map(([y, z]) => [L - y * k, z] as Pt)];
  const foot: Pt[] = [[L - 1.5, 0], [L / 2 + 18.5, 0], [L / 2 + 18.5, 2.5], [L / 2 - 18.5, 2.5], [L / 2 - 18.5, 0], [1.5, 0]];
  const bd: Body = { ...bodyOf("push", 1, L, false, false), prof: [...top, ...foot] };
  // Its makers' model's are along it from one end: that end its markers' side.
  const at = (y0: number, y1: number): [number, number] => (markers === "panel" ? [L - y1 * k, L - y0 * k] : [y0 * k, y1 * k]);
  const hole = (y0: number, y1: number, xs: [number, number], rd = false): Feat => {
    const [a, b] = at(y0, y1);
    return { k: "hole", level: 0, side: "mid", y0: a, y1: b, z: T, xs: [xs[0] * s, xs[1] * s], ...(rd ? { rd: true as const } : {}) };
  };
  const feats: Feat[] = [hole(4.17, 6.28, [2.95, 5.05]), hole(20.0, 25.0, [2.3, 5.75]), hole(26.0, 32.0, [1.0, 7.0], true), hole(33.0, 38.0, [2.3, 5.75]), hole(49.23, 53.17, [2.03, 5.97], true)];
  // Its marker along its top, in its middle whichever side its strip's markers are (v0.9 E559, as a screw strip's is):
  // it ran from its markers' end to its small round hole (22:10), so it moved with the side; now as long as the
  // middle's openings take, short of the round hole at its far end and as far from its middle the other way.
  if (says !== "") feats.push({ k: "marker", level: 0, side: markers, y0: L / 2 - 20 * k, y1: L / 2 + 20 * k, z: T, says, span: true });
  return { bd, feats };
}

/**
 * a screw block's screws set down in their wells, not flush with its body (the user, 25 Dec 2026, 21:06: "the
 * screws aren't flush with the body they are recessed", "5mm+ recess"), each well a round hole (21:26: "able to do
 * circular wells?"), about 3.5 mm across, a 3.5 mm screwdriver's (21:05): cut into the block's profile a little longer
 * than the hole and filled again round it; the head on its floor, its top 5.5 mm under the surface it's in.
 */
function wellHeads(bd: Body, feats: Feat[]): { bd: Body; feats: Feat[] } {
  let prof = profileOf(bd);
  const wells: NonNullable<Body["wells"]> = [];
  const out = feats.map((f) => {
    if (f.k !== "head") return f;
    const c = (f.y0 + f.y1) / 2;
    const r = ((f.y1 - f.y0) / 2) * 1.11;
    const cut = cutSlot(prof, c - r - 0.15, c + r + 0.15, 6.35);
    if (!cut) return f;
    prof = cut.prof;
    wells.push({ y0: c - r - 0.15, y1: c + r + 0.15, zb: cut.zb, rim: cut.rim, c, r });
    return { ...f, z: cut.zb + 0.6, rim: cut.rim };
  });
  return { bd: wells.length ? { ...bd, prof, wells } : bd, feats: out };
}

/** A well's fill round its round hole (ruled 25 Dec 2026, 21:26): its cut across the block, `x0` to `x1`, filled but for the hole. */
function wellFill(x0: number, x1: number, ya: number, yb: number, yc: number, r: number, za: number, zb: number, colour: string): Solid[] {
  const cx = (x0 + x1) / 2;
  // Its wall a thin turned ring, smooth; the fill's facets outside it, their chords on its outer face.
  const t = 0.15;
  const R = (r + t) / Math.cos(Math.PI / 24);
  const arc = (a0: number, a1: number): Pt[] => Array.from({ length: 13 }, (_, i) => { const q = a0 + ((a1 - a0) * i) / 12; return [cx + R * Math.cos(q), yc + R * Math.sin(q)] as Pt; });
  const left: Pt[] = [[cx, ya], [x0, ya], [x0, yb], [cx, yb], ...arc(Math.PI / 2, (3 * Math.PI) / 2)];
  const right: Pt[] = [[cx, yb], [x1, yb], [x1, ya], [cx, ya], ...arc(-Math.PI / 2, Math.PI / 2)];
  return [prism(left, [za, zb], colour, { axis: "z" }), prism(right, [za, zb], colour, { axis: "z" }), ring(cx, yc, r, r + t, za, zb, colour)];
}

/**
 * a block's jumper slots cut down into its body, each a slot across it (the user, 25 Dec 2026, 20:10: every
 * jumper slot is a recess; its makers' models have them about 7 mm deep in a push-in block), so a jumper stands down in
 * it, its top just under the surface.
 */
function recessSlots(bd: Body, feats: Feat[], depth: number): { bd: Body; feats: Feat[] } {
  let prof = profileOf(bd);
  const done = new Map<string, { z: number; rim: number }>();
  const out = feats.map((f) => {
    if (f.k !== "channel" || f.rd) return f;
    const key = `${f.y0.toFixed(2)}:${f.y1.toFixed(2)}`;
    let cut = done.get(key);
    if (!cut) {
      const r = cutSlot(prof, f.y0, f.y1, depth);
      if (!r) return f;
      prof = r.prof;
      cut = { z: r.zb, rim: r.rim };
      done.set(key, cut);
    }
    return { ...f, z: cut.z, rim: cut.rim };
  });
  return { bd: done.size ? { ...bd, prof } : bd, feats: out };
}

/** A slot from y0 to y1 cut `depth` down into a profile's top (its run from the field end to the panel end). */
function cutSlot(prof: Pt[], y0: number, y1: number, depth: number): { prof: Pt[]; zb: number; rim: number } | undefined {
  // Its top: the longest run of its points that never turns back along it (an end face may lean out under it, as a
  // compact two-level screw block's does, and its foot turns back).
  let a = 0, k = 1;
  for (let i = 1, s0 = 0; i <= prof.length; i++) {
    if (i < prof.length && prof[i]![0] >= prof[i - 1]![0] - 1e-9) continue;
    if (i - s0 > k - a) [a, k] = [s0, i];
    s0 = i;
  }
  const top = prof.slice(a, k);
  const zAt = (y: number) => {
    let z = -Infinity;
    for (let i = 0; i + 1 < top.length; i++) {
      const [ya, za] = top[i]!, [yb, zb] = top[i + 1]!;
      if (y < ya - 1e-9 || y > yb + 1e-9) continue;
      z = Math.max(z, yb - ya < 1e-9 ? Math.max(za, zb) : za + ((y - ya) / (yb - ya)) * (zb - za));
    }
    return z;
  };
  const za = zAt(y0), zb0 = zAt(y1);
  if (!Number.isFinite(za) || !Number.isFinite(zb0) || Math.min(za, zb0) < 6) return undefined;
  const rim = Math.min(za, zb0);
  const zb = rim - depth;
  const before = top.filter(([y]) => y < y0 - 1e-9);
  const after = top.filter(([y]) => y > y1 + 1e-9);
  return { prof: [...prof.slice(0, a), ...before, [y0, za], [y0, zb], [y1, zb], [y1, zb0], ...after, ...prof.slice(k)], zb, rim };
}

function anatomyOf(conn: "push" | "screw", n: number, L: number, w: number, sw: { level: number; kind: "fuse" | "disconnect" }[], markers: MarkerSide, cover: boolean, says: (l: number) => string, earth = false): { bd: Body; feats: Feat[] } {
  const fuse = n === 1 && sw.length === 1 && sw[0]!.kind === "fuse";
  // A block of levels with a fused level: its fuse an add-on on its top (v0.9 E561), its body standing taller where its shape's measured so.
  const bd = bodyOf(conn, n, L, sw.length > 0, fuse, n > 1 && sw.some((q) => q.kind === "fuse"));
  const feats: Feat[] = [];
  const add = (f: Feat, side: "field" | "panel") => feats.push(side === "field" ? { ...f, side } : { ...f, side, y0: L - f.y1, y1: L - f.y0 });
  if (bd.two) return { bd, feats: screwTwoFeats(bd, w, sw, markers, cover, says) };
  for (let l = 0; l < n; l++) {
    const k = n - 1 - l;
    const D = bd.decks[k]!;
    const [a, bb] = bd.deck(k);
    for (const side of ["field", "panel"] as const) {
      // Marked at this end where its strip's markers are on this side, or on both (v0.9 E556).
      const mk = markers === "both" || side === markers;
      if (conn === "push") {
        if (k === 0) add({ k: "entry", level: l, side, y0: 1.0, y1: bd.e - 1.0, z0: bd.endH + 2.6, z: D - 2.2 }, side);
        else add({ k: "entry", level: l, side, y0: a - 0.8, y1: a - 0.1, z0: bd.decks[k - 1]! + 1.2, z: D - 1.4 }, side);
        // its wire entry, then its release, then its marker, in its test socket's place on its markers' side
        // (the user, 25 Dec 2026, 22:10: "connection hole -> push in button -> marker").
        const p = a + 0.35;
        add({ k: "release", level: l, side, y0: p, y1: p + 3.0, z: D }, side);
        if (mk) add({ k: "marker", level: l, side, y0: p + 3.4, y1: p + 9.4, z: D, says: says(l) }, side);
        else add({ k: "socket", level: l, side, y0: p + 3.8, y1: p + 3.8, z: D }, side);
        // Its jumper shaft: a single plain level's in its middle, by its side; else at its deck's inner end.
        if (n === 1 && !sw.length) add({ k: "channel", level: l, side, y0: bd.ym + 1.4, y1: bd.ym + 3.4, z: bd.mid }, side);
        else add({ k: "channel", level: l, side, y0: bb - 2.9, y1: bb - 0.9, z: D }, side);
      } else {
        if (k === 0 && n === 1 && !bd.fuse) add({ k: "entry", level: l, side, y0: bd.e - 2.3, y1: bd.e - 1.5, z0: 12.5, z: 19.5 }, side);
        else if (k === 0 && bd.fuse) add({ k: "entry", level: l, side, y0: (side === "field" ? bd.e : 1.3) - 0.3, y1: (side === "field" ? bd.e : 1.3) + 0.5, z0: 13, z: 20 }, side);
        else if (k === 0) add({ k: "entry", level: l, side, y0: -0.26, y1: 0.5, z0: bd.endH - 9.5, z: bd.endH - 2.5 }, side);
        else add({ k: "entry", level: l, side, y0: a - 1.0, y1: a - 0.2, z0: bd.decks[k - 1]! + 1.5, z: D - 2 }, side);
        const r = Math.min(1.6, w * 0.31);
        let p = a + 0.35;
        if (n === 1 && bd.fuse) {
          // Fitted with its lever and its one marker slot at its field end, hinged at its panel end (ruled 25 Dec 2026,
          // 19:02): its marker there whatever its strip's markers side, between its lever and its screw.
          // (Its model and its maker's picture: a screw beside the lever, the window, the lamp, the other screw.)
          if (side === "field") {
            add({ k: "head", level: l, side, y0: 11.1 - r, y1: 11.1 + r, z: D }, side);
            add({ k: "marker", level: l, side, y0: 13.8, y1: 18.6, z: D, says: says(l) }, side);
          } else {
            add({ k: "head", level: l, side, y0: 8.3 - r, y1: 8.3 + r, z: D }, side);
            add({ k: "channel", level: l, side, y0: 12.4, y1: 14.0, z: D, sq: true }, side);
          }
          continue;
        }
        if (n === 1) {
          // Its marker on its carrier at the top of its slope, beside its tower.
          if (mk) add({ k: "marker", level: l, side, y0: L / 2 - 21.4, y1: L / 2 - 16.9, z: D - 1.6, says: says(l) }, side);
          const hc = L / 2 - 12.55;
          add({ k: "head", level: l, side, y0: hc - r, y1: hc + r, z: D }, side);
          // An earth block's valley holds its screw to the rail, not jumper slots (the user's picture of one, 18:50). A
          // disconnect's jumper slot is after its knife, toward the field (V13; the user's cutaway, 25 Dec 2026, 22:19), in
          // line with the plain blocks' field slot beside it (E760, his picture of 30 Dec 2026, 15:48), so a jumper runs
          // straight along the strip; its panel side's is under its carried-on panel tower.
          const knf = sw.length === 1 && sw[0]!.kind === "disconnect";
          if (knf && side === "field") add({ k: "channel", level: l, side, y0: L / 2 - 3.8, y1: L / 2 - 2.2, z: bd.mid, sq: true, rim: bd.decks[0]! }, side);
          else if (!earth && !knf) add({ k: "channel", level: l, side, y0: L / 2 - 3.8, y1: L / 2 - 2.2, z: bd.mid, sq: true }, side);
          continue;
        }
        if (mk) {
          add({ k: "marker", level: l, side, y0: p, y1: p + 4.6, z: D, says: says(l) }, side);
          p += 4.9;
        }
        // A single level's jumper shafts are square, in its middle's recess either side of its test socket (as a screw
        // block is made, from the user's photograph of one, 25 Dec 2026); more levels keep theirs on their decks.
        // Slots 1 and 3, square, either side of slot 2 (round, at the centre); a knife covers slot 1 (the user's photograph
        // and its marked-up picture, 25 Dec 2026, 18:07: jumper slots 1 to 3, the disconnect beside field 1).
        if (n === 1) {
          if (!(side === "field" && sw.length && sw[0]!.kind === "disconnect")) add({ k: "channel", level: l, side, y0: L / 2 - 5.6, y1: L / 2 - 3.6, z: bd.mid, sq: true }, side);
        } else add({ k: "channel", level: l, side, y0: p, y1: p + 1.6, z: D }, side);
        const hc = Math.min(bb - r - 0.35, p + 1.9 + r);
        add({ k: "head", level: l, side, y0: hc - r, y1: hc + r, z: D }, side);
        if (l === 0 && n > 1 && !sw.length && !cover) add({ k: "socket", level: l, side, y0: bd.ym + 2.2, y1: bd.ym + 2.2, z: bd.mid }, side);
      }
    }
  }
  // a single-level screw block's thin wall up its right side in its valley, the jumpers laid over it (the
  // user's photograph of one, 25 Dec 2026, 21:25: "the right side has a very thin bit of material wall, this is what the
  // jumper legs go over"): from the valley's floor 1.6 mm up, following its slopes, 0.4 mm thick.
  const knifed = conn === "screw" && n === 1 && sw.length === 1 && sw[0]!.kind === "disconnect";
  if (conn === "screw" && n === 1 && !knifed && !(sw.length && sw[0]!.kind === "fuse")) bd.wall = { y0: bd.ym + 4.2, y1: L - bd.ym - 4.2, h: WALL_H, t: 0.4, slope: 4.2 / (bd.decks[0]! - bd.mid) };
  // a single-level screw disconnect (the user's cutaway of one, 22:19, and 22:27: "the disconnect switch
  // doesn't look correct"): no open valley; its middle at its towers' height from one to the other, but for a narrow
  // jumper slot across it, in line with the plain blocks' (E760), its knife's lever on top panel-ward of it, so the slot is
  // after the knife reading from the panel to the field (V13: before a fuse, after a disconnect's knife).
  if (knifed) {
    const p0 = profileOf(bd);
    const i = p0.findIndex(([y, z]) => Math.abs(y - (bd.ym + 4.2)) < 1e-6 && Math.abs(z - bd.mid) < 1e-6);
    const j = p0.findIndex(([y, z]) => Math.abs(y - (L - bd.ym)) < 1e-6 && Math.abs(z - bd.decks[0]!) < 1e-6);
    const [a, b] = [L / 2 - 4, L / 2 - 2];
    if (i > 0 && j > i) bd.prof = [...p0.slice(0, i), [a, bd.decks[0]!], [a, bd.mid], [b, bd.mid], [b, bd.decks[0]!], ...p0.slice(j + 1)];
  }
  // A single-level screw block's middle: a recess, its test socket at its centre (a plain block's).
  // (Its recess runs from just inward of its knife's grip to past slot 3, a little toward the panel end.)
  if (conn === "screw" && n === 1 && !(sw.length && sw[0]!.kind === "fuse")) {
    // A knife's block keeps only the valley's field part open, round its jumper slot (22:19): its panel tower is carried
    // on to the middle, its knife against it.
    const knife = sw.length === 1 && sw[0]!.kind === "disconnect";
    if (!knife) feats.push({ k: "recess", level: 0, side: "mid", y0: L / 2 - 4.3, y1: L / 2 + 4.3, z: bd.mid });
    if (earth) {
      const q = Math.min(1.6, w * 0.31);
      feats.push({ k: "head", level: 0, side: "mid", y0: L / 2 - q, y1: L / 2 + q, z: bd.mid });
    } else if (!sw.length) feats.push({ k: "channel", level: 0, side: "mid", y0: L / 2 - 0.8, y1: L / 2 + 0.8, z: bd.mid, rd: true });
  }
  // A single-level screw block's knife (22:19, 22:27): its lever on its top beside its jumper slot, panel-ward of it, its
  // grip toward the field.
  if (conn === "screw" && n === 1 && sw.length === 1 && sw[0]!.kind === "disconnect") {
    // Narrow and longer than it's wide, as the other screw handles are, running on toward the panel (22:32).
    feats.push({ k: "knife", level: sw[0]!.level, side: "mid", y0: L / 2 - 0.3, y1: L / 2 + 7.7, z: bd.decks[0]!, grip: "a", pin: L / 2 + 7.7, stand: true });
  } else if (conn === "push" && sw.length && sw.every((q) => q.kind === "disconnect")) {
    // A push-in disconnect: a short slide each, by the middle, its test socket beside it (its makers' pictures, 19:21).
    sw.forEach((q, i) => {
      const at = sw.length === 1 ? L / 2 + 0.6 : i === 0 ? L / 2 - 5.0 : L / 2 + 0.6;
      feats.push({ k: "knife", level: q.level, side: "mid", y0: at, y1: at + 4.4, z: bd.mid, slide: true });
      if (sw.length === 1) feats.push({ k: "socket", level: q.level, side: "mid", y0: L / 2 - 2.4, y1: L / 2 - 2.4, z: bd.mid });
    });
  } else if (bd.fuse) {
    feats.push({ k: "carrier", level: sw[0]!.level, side: "mid", y0: 20.2, y1: 30.2, z: bd.decks[0]!, lever: true });
  } else if (sw.length) {
    const [m0, m1] = [bd.ym + 1.0, L - bd.ym - 1.0];
    const rowL = (m1 - m0) / sw.length;
    // A screw block of levels with a fused level: its fuse an add-on on its top, standing 24 mm proud of it (v0.9 E561).
    sw.forEach((s, i) => feats.push({ k: s.kind === "fuse" ? "carrier" : "knife", level: s.level, side: "mid", y0: m0 + i * rowL + (i ? 0.4 : 0), y1: m0 + (i + 1) * rowL - (i < sw.length - 1 ? 0.4 : 0), z: bd.mid, ...(s.kind === "fuse" && conn === "screw" && n > 1 ? { top: Math.max(...bd.decks, bd.mid) + 24 } : {}) }));
  }
  if (cover) {
    // A screw block's flash cover goes over its screw holes, clipped into both (ruled 25 Dec 2026, 18:41: "the whole point
    // of the screw cage flash cover is that it goes over the screw holes"); a single level's spans its towers.
    if (conn === "screw" && n === 1) feats.push({ k: "cover", level: 0, side: "mid", y0: L / 2 - 12.55 - 2.7, y1: L / 2 + 12.55 + 2.7, z: bd.decks[0]! });
    else if (conn === "screw") feats.push({ k: "cover", level: 0, side: "mid", y0: bd.ym + 0.9, y1: L - bd.ym - 0.9, z: bd.mid });
    else if (markers === "both") {
      // Marked at both its ends (v0.9 E556), it has no side without markers: its cap on its crown instead, in the longest
      // stretch clear of what's there (its shafts, a knife, a fuse carrier, a test socket), 7 mm at most and 3 at least;
      // a fused block's carrier fills its crown, so it has none drawn there.
      const lo = bd.ym + 0.3, hi = L - bd.ym - 0.3;
      const taken = feats.filter((f) => f.y1 > lo && f.y0 < hi && (f.side === "mid" || f.k === "channel")).map((f) => [f.y0 - 0.5, f.y1 + 0.5] as const).sort((p, q) => p[0] - q[0]);
      let best: [number, number] = [0, 0], from = lo;
      for (const [t0, t1] of [...taken, [hi, hi] as const]) {
        if (t0 - from > best[1] - best[0]) best = [from, t0];
        from = Math.max(from, t1);
      }
      const len = Math.min(7, best[1] - best[0] - 1);
      if (len >= 3) {
        const c = (best[0] + best[1]) / 2;
        feats.push({ k: "cover", level: 0, side: "mid", y0: c - len / 2, y1: c + len / 2, z: bd.mid });
      }
    } else {
      // A push-in's cap on the upper level's deck on the side without markers, inward of its release and socket.
      const side = markers === "field" ? "panel" : "field";
      const [a, bb] = bd.deck(n - 1);
      const y0 = a + 0.35 + 3.0 + 1.9;
      const y1 = Math.min(bb - (n === 1 && !sw.length ? 0.4 : 3.3), y0 + 7.0);
      add({ k: "cover", level: 0, side, y0, y1, z: bd.decks[n - 1]! }, side);
    }
  }
  return { bd, feats };
}

/** How high a single-level screw block's thin wall stands in its valley, mm: what a jumper lies on. */
const WALL_H = 1.6;
/** Every switching level of a block, upper first. */
export const switchesOf = (b: Bit3): { level: number; kind: "fuse" | "disconnect" }[] => {
  const types = b.lv?.length ? b.lv.map((l) => l.type) : [b.type];
  return types.flatMap((t, i) => (t === "fuse" || t === "disconnect" ? [{ level: i, kind: t }] : []));
};

/** One block: its body in its colour, then its anatomy's parts, and its jumpers. */
function blockParts(b: Bit3, x0: number, x1: number, y0: number): Solid[] {
  const out: Solid[] = [];
  const conn = b.conn ?? "push";
  const n = Math.max(1, Math.min(3, b.levels));
  const sws = switchesOf(b);
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const Y = (y: number) => y0 + y;
  const Z = (z: number) => BACK + z;
  const says = (l: number) => (b.lv?.length ? (b.lv[l]?.says ?? "") : l === 0 ? b.says : "");
  const earth = b.type === "earth" && !b.lv?.some((l) => l.type !== "earth");
  // an end bracket from its own anatomy (21:13, 21:16), as a block's is.
  const clamp = b.kind === "clamp";
  const { bd, feats } = clamp ? bracketAnatomy(conn, b.h, w, b.markers ?? "field", b.says) : anatomy(conn, n, b.h, w, sws, b.markers ?? "field", !!b.flash, says, earth, b.cc);
  // Its colour from its setup (a fused block black to start, v0.9 E481), beige where it has none.
  const body = clamp ? TONE.slate : earth ? EARTH_GREEN : (b.colour ?? TERMINAL_CSS.Be!);
  // a push-in block of two levels with a disconnect: its lower level's parts yellow (20:12).
  const lowerYellow = conn === "push" && n === 2 && sws.some((q) => q.kind === "disconnect");
  const prof = profileOf(bd).map(([y, z]) => [Y(y), Z(z)] as Pt);
  out.push(prism(prof, [x0, x1], body, { axis: "x" }));
  // Its screws' wells (cut into its profile): filled again round their round holes (21:06, 21:26).
  for (const wl of bd.wells ?? []) out.push(...wellFill(x0, x1, Y(wl.y0), Y(wl.y1), Y(wl.c), wl.r, Z(wl.zb), Z(wl.rim), body));
  // Its thin wall up its right side in its valley (21:25), following the valley's slopes.
  if (bd.wall) {
    const { y0: a, y1: c, h, t, slope } = bd.wall;
    out.push(prism([[Y(a), Z(bd.mid)], [Y(c), Z(bd.mid)], [Y(c + h * slope), Z(bd.mid + h)], [Y(a - h * slope), Z(bd.mid + h)]], [x1 - t, x1], body, { axis: "x" }));
  }
  if (earth) {
    // Green and yellow, as an earth's is made; its foot's contact to the rail, steel.
    // Its stripe a hair proud of the green, so the two faces don't fight.
    out.push(prism(prof.map(([y, z]) => [y, z + 0.03] as Pt), [x0 - 0.01, x0 + w * 0.3], TONE.yellow, { axis: "x" }));
    out.push(box(x0 + 0.4, Y(b.h / 2 - 12), Z(-2.5), x1 - 0.4, Y(b.h / 2 + 12), Z(2.6), TONE.steel, { m: "metal" }));
  }
  for (const f of feats) {
    const [ya, yb] = [Y(f.y0), Y(f.y1)];
    switch (f.k) {
      case "entry":
        if (conn === "push") {
          // Round, as a push-in block's are (the user, 20:14): in a deck a disc in it; on a riser a disc facing out; on its
          // end's slope a disc lying on the slope, stepped along it.
          const r = Math.min(1.25, w * 0.25);
          const ze = f.z0 ?? f.z - 3;
          if (f.z - ze < 1.5) {
            out.push(round(cx, (ya + yb) / 2, r, Z(f.z - 0.6), Z(f.z + 0.04), ENTRY));
            break;
          }
          if (f.y1 - f.y0 < 1.2) {
            out.push(round(cx, Z(Math.min((ze + f.z) / 2, f.z - r - 0.3)), r, ya - 0.05, yb, ENTRY, { axis: "y" }));
            break;
          }
          const rise = (bd.decks[0]! - bd.endH) / Math.max(0.5, bd.e);
          const len = Math.hypot(1, rise);
          const [uy, uz] = [1 / len, ((f.side === "panel" ? -1 : 1) * rise) / len];
          const [yc, zc] = [(ya + yb) / 2, (ze + f.z) / 2];
          const steps = 9;
          for (let i = 0; i < steps; i++) {
            const t = -r + (2 * r * (i + 0.5)) / steps;
            const hw = Math.sqrt(Math.max(0, r * r - t * t));
            const hz = (r / steps) * Math.abs(uz) + 0.06;
            out.push(box(cx - hw, yc + t * uy - 0.2, Z(zc + t * uz - hz), cx + hw, yc + t * uy + 0.2, Z(zc + t * uz + hz), ENTRY));
          }
          break;
        }
        out.push(box(x0 + w * 0.2, ya, Z(f.z0 ?? f.z - 3), x1 - w * 0.2, yb, Z(f.z), ENTRY));
        break;
      case "marker":
        // An end bracket's along its whole top (22:10): thicker, on no carrier.
        if (f.span) {
          out.push(box(x0 + 0.12, ya, Z(f.z), x1 - 0.12, yb, Z(f.z + 1.0), TONE.white));
          if (f.says) out.push(text(cx, (ya + yb) / 2, Z(f.z + 1.02), Math.min(3.2, (w * 1.45) / f.says.length), f.says, TONE.black));
          break;
        }
        // A screw block's marker sits on its carrier at the top of its slope; a block with its markers off keeps its
        // carrier's place, empty (v0.9 E449).
        if (conn === "screw" && n === 1 && !bd.fuse) out.push(box(x0 + 0.3, ya, Z(f.z - 5), x1 - 0.3, yb, Z(f.z), body));
        if (!b.unmarked) out.push(...marker(x0, x1, ya, yb, Z(f.z), f.says ?? "", w));
        break;
      case "release":
        // A slight rectangle, about four fifths as wide as it's long (the user, 20:26), not a square.
        out.push(box(cx - w * 0.235, ya, Z(f.z - 0.2), cx + w * 0.235, yb, Z(f.z + 0.55), lowerYellow && f.level === 1 ? LOWER : RELEASE, { m: "plastic" }));
        break;
      case "socket":
        out.push(round(cx, ya, Math.min(0.72, w * 0.14), Z(f.z - 0.8), Z(f.z + 0.03), SOCKET));
        break;
      case "channel":
        if (f.rd) out.push(round(cx, (ya + yb) / 2, Math.min(1.0, w * 0.2), Z(f.z - 0.6), Z(f.z + 0.05), SHAFT));
        else if (f.sq) {
          const q = Math.min(0.9, w * 0.18);
          out.push(box(cx - q, ya, Z(f.z - 0.6), cx + q, yb, Z(f.z + 0.05), SHAFT));
        } else out.push(box(x0 + 0.75, ya, Z(f.z - 0.6), x1 - 0.75, yb, Z(f.z + 0.03), SHAFT));
        break;
      case "recess": {
        // Open over a screw's well (21:06): its floor either side of it.
        let parts: [number, number][] = [[f.y0, f.y1]];
        for (const wl of bd.wells ?? []) parts = parts.flatMap(([a, c]): [number, number][] => (wl.y1 <= a || wl.y0 >= c ? [[a, c]] : ([[a, wl.y0], [wl.y1, c]] as [number, number][]).filter(([p, q]) => q - p > 0.2)));
        for (const [a, c] of parts) out.push(box(x0 + w * 0.17, Y(a), Z(f.z - 0.02), x1 - w * 0.17, Y(c), Z(f.z + 0.02), "#57534b"));
        // Its floor over the well's fill, but for the hole.
        for (const wl of bd.wells ?? []) if (wl.y0 < f.y1 && wl.y1 > f.y0) out.push(...wellFill(x0 + w * 0.17, x1 - w * 0.17, Y(wl.y0), Y(wl.y1), Y(wl.c), wl.r, Z(f.z - 0.02), Z(f.z + 0.02), "#57534b"));
        break;
      }
      case "hole": {
        // An end bracket's opening in its top, dark (21:16).
        const [xa, xb] = f.xs ?? [w * 0.3, w * 0.7];
        if (f.rd) out.push(round(x0 + (xa + xb) / 2, (ya + yb) / 2, Math.min(yb - ya, xb - xa) / 2, Z(f.z - 0.5), Z(f.z + 0.04), ENTRY));
        else out.push(box(x0 + xa, ya, Z(f.z - 0.5), x0 + xb, yb, Z(f.z + 0.04), ENTRY));
        break;
      }
      case "head":
        out.push(...screwHead(cx, (ya + yb) / 2, Z(f.z), (yb - ya) / 2));
        break;
      case "knife": {
        if (f.slide && conn === "screw") {
          // A screw block's disconnect handle: narrow and longer than it's wide, a little proud of the top, as its
          // model's is, clear of its screws, a groove across its grip (the user, 20:38, 20:43 and 20:53).
          const hw = w * 0.19;
          out.push(box(cx - hw, ya, Z(f.z - 0.2), cx + hw, yb, Z(f.z + 1.8), RELEASE, { m: "plastic" }));
          out.push(box(cx - hw * 1.02, ya + 0.9, Z(f.z + 1.8), cx + hw * 1.02, ya + 1.5, Z(f.z + 1.85), TONE.dark));
          break;
        }
        if (f.slide) {
          out.push(box(x0 + w * 0.24, ya, Z(f.z - 0.2), x1 - w * 0.24, yb, Z(f.z + 2.6), lowerYellow && f.level === 1 ? LOWER : RELEASE, { m: "plastic" }));
          out.push(box(x0 + w * 0.3, ya + 1.0, Z(f.z + 2.6), x1 - w * 0.3, ya + 1.6, Z(f.z + 2.75), TONE.dark));
          break;
        }
        // Its grip at one end, standing up; its blade lower toward the other (b: the grip at its end, the default).
        // On a screw knife's carried-on tower: the lever lies on it, a little proud, its grip raised at its outer end.
        if (f.ext !== undefined) out.push(box(x0 + 0.05, Y(bd.ym - 0.1), Z(bd.mid), x1 - 0.05, Y(f.ext), Z(f.z), body));
        // A screw disconnect's lever lies on its top, a little proud, its grip raised at its field end (22:27).
        const pts: Pt[] = f.stand
          ? [[ya, Z(f.z - 0.3)], [ya, Z(f.z + 1.9)], [ya + 1.1, Z(f.z + 1.9)], [ya + 1.6, Z(f.z + 1.1)], [yb, Z(f.z + 1.1)], [yb, Z(f.z - 0.3)]]
          : f.ext !== undefined
          ? [[ya, Z(f.z - 0.3)], [ya, Z(f.z + 2.3)], [ya + 1.8, Z(f.z + 2.3)], [ya + 2.5, Z(f.z + 1.4)], [yb, Z(f.z + 1.4)], [yb, Z(f.z - 0.3)]]
          : f.grip === "a"
          ? [[ya, Z(f.z)], [ya, Z(f.z + 8.2)], [ya + 2.4, Z(f.z + 8.2)], [yb, Z(f.z + 3.2)], [yb, Z(f.z)]]
          : [[ya + 0.6, Z(f.z)], [ya + 0.6, Z(f.z + 1.7)], [yb - 2.8, Z(f.z + 3.6)], [yb - 0.4, Z(f.z + 3.6)], [yb - 0.4, Z(f.z)]];
        out.push(prism(pts, f.stand ? [cx - w * 0.19, cx + w * 0.19] : [x0 + w * 0.22, x1 - w * 0.22], RELEASE, { axis: "x", m: "plastic" }));
        // Its grip's groove, across it (22:32: as the other screw handles).
        if (f.stand) out.push(box(cx - w * 0.195, ya + 0.45, Z(f.z + 1.9), cx + w * 0.195, ya + 0.75, Z(f.z + 1.95), TONE.dark));
        // (A screw knife's blade isn't seen past its handle: the user, 22:10.) Else its pivot.
        if (f.pin === undefined) out.push(round(f.grip === "a" ? yb - 1.4 : ya + 1.4, Z(f.z + 0.9), 0.55, x0 + w * 0.2, x1 - w * 0.2, TONE.dark, { axis: "x" }));
        break;
      }
      case "carrier": {
        if (f.lever) {
          const top = f.z;
          out.push(box(x0 + w * 0.22, ya, Z(top - 0.05), x1 - w * 0.22, yb, Z(top + 0.15), "#cfd6da", { m: "clear" }));
          out.push(box(cx - w * 0.14, yb + 0.9, Z(top - 0.05), cx + w * 0.14, yb + 2.5, Z(top + 0.2), "#3a2422", { shows: `blown${b.lv?.[f.level]?.n ?? b.n ?? ""}`, on: "#ff2d20" }));
          // Its lever at its field end, from its model: rising from its top out past the end.
          out.push(prism([[Y(8.2), Z(top)], [Y(0.4), Z(top + 4.8)], [Y(0), Z(top + 4.0)], [Y(6.1), Z(top - 2.1)]], [x0 + w * 0.26, x1 - w * 0.26], "#16181b", { axis: "x" }));
          break;
        }
        // An add-on to its own top (v0.9 E561), else a carrier standing its own height.
        const ch = f.top !== undefined ? f.top - f.z : conn === "push" ? (n === 1 ? 30 : 32) : 11;
        const top = f.z + ch;
        out.push(prism([[ya, Z(f.z)], [ya, Z(top - 3)], [ya + 3, Z(top)], [yb - 4.5, Z(top)], [yb, Z(top - 6)], [yb, Z(f.z)]], [x0 + 0.3, x1 - 0.3], "#1b1d20", { axis: "x" }));
        for (let i = 0; i < 3; i++) out.push(box(x0 + 0.35, yb - 1.2 - i * 1.3, Z(top - 5.6 + i * 1.6), x1 - 0.35, yb - 0.7 - i * 1.3, Z(top - 5.1 + i * 1.6), "#2e3237"));
        out.push(box(x0 + w * 0.24, ya + 4.5, Z(top), x1 - w * 0.24, ya + 4.5 + Math.min(8, (yb - ya) * 0.35), Z(top + 0.18), "#cfd6da", { m: "clear" }));
        out.push(box(cx - w * 0.16, yb - 8.5, Z(top), cx + w * 0.16, yb - 7, Z(top + 0.22), "#3a2422", { shows: `blown${b.lv?.[f.level]?.n ?? b.n ?? ""}`, on: "#ff2d20" }));
        break;
      }
      case "cover": {
        const tall = conn === "screw" ? (n === 1 ? 1.8 : 6.5) : 1.6;
        out.push(box(x0 + (conn === "screw" ? 0.2 : 0.08), ya, Z(f.z), x1 - (conn === "screw" ? 0.2 : 0.08), yb, Z(f.z + tall), TONE.yellow));
        // Its flash at its own shape, twice as tall as it's wide at most, in the cover's middle (22:10).
        const fh = Math.min(yb - ya - 1.4, w * 0.76 * 2);
        out.push(flash(x0 + w * 0.12, x1 - w * 0.12, (ya + yb) / 2 - fh / 2, (ya + yb) / 2 + fh / 2, Z(f.z + tall)));
        break;
      }
    }
  }
  // Its jumpers' bridges in their shafts (the field side's), red, on to the next block: at one height and one line along the
  // strip, whichever single-level screw blocks it runs over (30 Dec 2026, 19:00: "should go straight across").
  for (const j of b.jump ?? []) {
    const s = feats.find((f) => f.k === "channel" && f.level === j.level && f.side === "field") ?? feats.find((f) => f.k === "channel");
    if (!s) continue;
    const [xa, xb] = [x0 - 0.12 + (j.first ? w * 0.22 : 0), x1 + 0.12 - (j.last ? w * 0.22 : 0)];
    if (s.sq && conn === "screw" && n === 1) {
      // over a single-level screw block's thin wall (21:25): its bridge laid on the wall, its leg down the slot. A
      // disconnect has no wall there, its slot cut across its body: the bridge runs through it at the same height.
      const zb = s.z + (bd.wall?.h ?? WALL_H) + 0.05;
      const q = Math.min(0.9, w * 0.18) * 0.8;
      out.push(box(xa, Y(s.y0 + 0.2), Z(zb), xb, Y(s.y1 - 0.2), Z(zb + 1.5), BRIDGE));
      if (!j.out) out.push(box(cx - q, Y(s.y0 + 0.45), Z(s.z - 0.6), cx + q, Y(s.y1 - 0.45), Z(zb), BRIDGE));
      continue;
    }
    out.push(box(xa, Y(s.y0 + 0.45), Z(s.z + 0.03), xb, Y(s.y1 - 0.45), Z(s.rim !== undefined ? s.rim - 0.9 : s.z + 1.9), BRIDGE));
  }
  return out;
}

/** A strip as it's built (v0.9 E453): each piece in rail order, from the one anatomy. */
export function stripSolids(s: { w: number; h: number; d: number }, bits: readonly Bit3[]): Solid[] {
  const out: Solid[] = [];
  let x = 0;
  bits.forEach((b, i) => {
    if (b.kind === "gap") {
      x += b.w;
      return;
    }
    const [x0, x1] = [x + 0.1, x + b.w - 0.1];
    const y0 = (s.h - b.h) / 2 + (b.off ?? 0);
    x += b.w;
    if (b.kind === "block") {
      out.push(...blockParts(b, x0, x1, y0));
      return;
    }
    if (b.kind === "plate" && !b.partition) {
      // An end plate in the profile of the block it closes.
      const near = bits[i - 1]?.kind === "block" ? bits[i - 1]! : bits[i + 1]?.kind === "block" ? bits[i + 1]! : b;
      const lv = Math.max(1, Math.min(3, near.levels));
      // One of three or four wires has a profile of its own, its extra clamps' ends in it (E798).
      const bd = near.cc
        ? anatomy(near.conn ?? "push", lv, b.h, near.w, switchesOf(near), "field", false, () => "", false, near.cc).bd
        : bodyOf(near.conn ?? b.conn ?? "push", lv, b.h, !!switchOf(near), switchOf(near)?.kind === "fuse", near.levels > 1 && (near.lv ?? []).some((l) => l.type === "fuse"));
      out.push(prism(plateProfile(bd).map(([y, z]) => [y0 + y, BACK + z] as Pt), [x0, x1], PLATE, { axis: "x" }));
      return;
    }
    if (b.kind === "plate") {
      // A partition: a plain plate standing proud of the blocks either side.
      const near = [bits[i - 1], bits[i + 1]].filter((q): q is Bit3 => q?.kind === "block").map((q) => { const bd = bodyOf(q.conn ?? "push", Math.max(1, Math.min(3, q.levels)), q.h, !!switchOf(q), switchOf(q)?.kind === "fuse"); return Math.max(...bd.decks, bd.mid); });
      const top = Math.max(30, ...near) + 2.5;
      out.push(prism([[y0 - 1.5, BACK + 1.5], [y0 - 1.5, BACK + top], [y0 + b.h + 1.5, BACK + top], [y0 + b.h + 1.5, BACK + 1.5]], [x0, x1], "#5f666b", { axis: "x" }));
      return;
    }
    // an end bracket from its own anatomy, its own length, centred on the rail (21:13, 21:16).
    const L = b.conn === "screw" ? SCREW_BRACKET_L : PUSH_BRACKET_L;
    out.push(...blockParts({ ...b, h: L }, x0, x1, (s.h - L) / 2));
  });
  return out;
}
