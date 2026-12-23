/**
 * What the 3D view's models are made of (v0.9 E128, E154): a few solids, plain data, in a part's own mm: x across it from
 * its left, y down it from its top, z out of the surface it's on (0 at that surface, less than 0 through it). The view
 * draws them (`scene3d.ts`); nothing here knows how. Each is generic: no maker's look (R45).
 */
import type { SymbolPath } from "./plates";

/** A material, for how it takes the light: never a maker's. */
export type Mat = "plastic" | "gloss" | "metal" | "steel" | "paint" | "rubber" | "clear" | "lens" | "screen";
export type Range = [number, number];
export interface Look {
  c: string;
  m?: Mat;
  /** Lit while this state of its part's is on (`states3d.ts`), in `on` or its own colour. */
  glow?: string;
  /**
   * Changes to `on` while this state is on, giving no light (v0.9 E348): a breaker's window, a switch's strip, a fuse's
   * flag. Only what really gives light glows: lamps, a relay's LED, screens and displays, the enclosure light.
   */
  shows?: string;
  on?: string;
  /** Drawn only while this state is on: a screen's picture, a display's figures. */
  when?: string;
}
export type Solid =
  | ({ t: "box"; x: Range; y: Range; z: Range } & Look)
  /** Round, turned about an axis through `at`: `prof` its outline, [radius, along], from one end to the other. `sides` few for a nut. */
  | ({ t: "turned"; at: [number, number]; prof: [number, number][]; axis?: "x" | "y" | "z"; sides?: number } & Look)
  /** A flat shape `pts`, made as thick as `h` along its axis: z's are [x, y], x's [y, z], y's [x, z]. */
  | ({ t: "prism"; pts: [number, number][]; h: Range; axis?: "x" | "y" | "z" } & Look)
  /**
   * Words on a face at `z`. `back` (v0.9 E274): on a face that looks the other way, toward −z, read from there (a screen's
   * back from inside the enclosure), its anchor as it's read: *start* runs toward −x.
   */
  | { t: "text"; at: [number, number]; z: number; mm: number; s: string; c: string; anchor?: "start" | "middle" | "end"; when?: string; back?: true }
  | { t: "paths"; at: [number, number]; z: number; size: number; d: SymbolPath[]; c: string }
  /**
   * Parts that move together about `at` while Simulate runs, by the state `key`: turned (degrees from straight up,
   * clockwise), in or out (`dz`), up or down (`dy`), across (`dx`); as they stand at rest, and `to` where they go while it's on.
   */
  | { t: "group"; key: string; at: [number, number]; turn?: number; dz?: number; dy?: number; to?: { dx?: number; dz?: number; dy?: number }; parts: Solid[] };

export const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: string, look: Partial<Look> = {}): Solid => ({ t: "box", x: [Math.min(x0, x1), Math.max(x0, x1)], y: [Math.min(y0, y1), Math.max(y0, y1)], z: [Math.min(z0, z1), Math.max(z0, z1)], c, ...look });
export const turned = (x: number, y: number, prof: [number, number][], c: string, look: Partial<Look> & { axis?: "x" | "y" | "z"; sides?: number } = {}): Solid => ({ t: "turned", at: [x, y], prof, c, ...look });
/** A round bar from `z0` to `z1`, its ends closed, its outer edge eased by `e`. */
export const round = (x: number, y: number, r: number, z0: number, z1: number, c: string, look: Partial<Look> & { axis?: "x" | "y" | "z"; sides?: number; e?: number } = {}): Solid => {
  const { e = 0, ...rest } = look;
  const s = Math.sign(z1 - z0) || 1;
  return turned(x, y, e ? [[0, z0], [r, z0], [r, z1 - s * e], [r - e, z1], [0, z1]] : [[0, z0], [r, z0], [r, z1], [0, z1]], c, rest);
};
/** A ring from `z0` to `z1`, `r0` its hole's radius and `r1` its outside's. */
export const ring = (x: number, y: number, r0: number, r1: number, z0: number, z1: number, c: string, look: Partial<Look> & { e?: number } = {}): Solid => {
  const { e = 0, ...rest } = look;
  const s = Math.sign(z1 - z0) || 1;
  return turned(x, y, [[r0, z0], [r1, z0], ...(e ? ([[r1, z1 - s * e], [r1 - e, z1]] as [number, number][]) : ([[r1, z1]] as [number, number][])), [r0, z1], [r0, z0]], c, rest);
};
export const prism = (pts: [number, number][], h: Range, c: string, look: Partial<Look> & { axis?: "x" | "y" | "z" } = {}): Solid => ({ t: "prism", pts, h, c, ...look });
export const text = (x: number, y: number, z: number, mm: number, s: string, c: string, more: { anchor?: "start" | "middle" | "end"; when?: string; back?: true } = {}): Solid => ({ t: "text", at: [x, y], z, mm, s, c, ...more });
export const group = (key: string, at: [number, number], parts: Solid[], rest: { turn?: number; dz?: number; dy?: number; to?: { dx?: number; dz?: number; dy?: number } } = {}): Solid => ({ t: "group", key, at, parts, ...rest });

/** What a model takes up at rest, mm, its moving parts where they rest (not turned): for tests and for its outline. */
export function bounds(solids: readonly Solid[]): { x: Range; y: Range; z: Range } {
  const o = { x: [Infinity, -Infinity] as Range, y: [Infinity, -Infinity] as Range, z: [Infinity, -Infinity] as Range };
  const put = (k: "x" | "y" | "z", ...v: number[]) => {
    for (const n of v) {
      o[k][0] = Math.min(o[k][0], n);
      o[k][1] = Math.max(o[k][1], n);
    }
  };
  const walk = (list: readonly Solid[], dz = 0, dy = 0) => {
    for (const s of list) {
      if (s.t === "group") walk(s.parts, dz + (s.dz ?? 0), dy + (s.dy ?? 0));
      else if (s.t === "box") {
        put("x", ...s.x);
        put("y", s.y[0] + dy, s.y[1] + dy);
        put("z", s.z[0] + dz, s.z[1] + dz);
      } else if (s.t === "turned") {
        const r = Math.max(...s.prof.map((p) => p[0]));
        const along = s.prof.map((p) => p[1]);
        const [a, b] = s.at;
        const ax = s.axis ?? "z";
        if (ax === "z") {
          put("x", a - r, a + r);
          put("y", b - r + dy, b + r + dy);
          put("z", ...along.map((v) => v + dz));
        } else if (ax === "x") {
          put("y", a - r + dy, a + r + dy);
          put("z", b - r + dz, b + r + dz);
          put("x", ...along);
        } else {
          put("x", a - r, a + r);
          put("z", b - r + dz, b + r + dz);
          put("y", ...along.map((v) => v + dy));
        }
      } else if (s.t === "prism") {
        const ax = s.axis ?? "z";
        const [p, q, n] = ax === "z" ? (["x", "y", "z"] as const) : ax === "x" ? (["y", "z", "x"] as const) : (["x", "z", "y"] as const);
        const off = { x: 0, y: dy, z: dz };
        put(p, ...s.pts.map((v) => v[0] + off[p]));
        put(q, ...s.pts.map((v) => v[1] + off[q]));
        put(n, ...s.h.map((v) => v + off[n]));
      }
    }
  };
  walk(solids);
  return o;
}

/** Every state a model's parts follow: its moving groups' keys and what its lit parts glow with. */
export function statesOf(solids: readonly Solid[]): string[] {
  const out = new Set<string>();
  const walk = (list: readonly Solid[]) => {
    for (const s of list) {
      if (s.t === "group") {
        out.add(s.key);
        walk(s.parts);
        continue;
      }
      if ("glow" in s && s.glow) out.add(s.glow);
      if ("shows" in s && s.shows) out.add(s.shows);
      if ("when" in s && s.when) out.add(s.when);
    }
  };
  walk(solids);
  return [...out];
}
