/**
 * The key a panel's locks take (v0.9 E191). The lock comes with the enclosure, so it's never drilled for or on the bill;
 * which key it takes is the *Lock* row of the panel's data (or of its build notes, where that row starts ticked), picked
 * from this list or typed. One on the list is drawn on the lock in 3D; anything else is a plain round lock. Generic: no
 * maker's key or name (R45).
 */
import { panelSet } from "./annotations";
import { TONE } from "./models3d";
import type { Project } from "./model";
import { box, prism, round, type Solid } from "./solids";

type Shape =
  | { k: "bit"; pin: number }
  | { k: "triangle"; mm: number; hole?: true }
  | { k: "square"; mm: number; slot?: true; socket?: true }
  | { k: "hexagon"; mm: number; socket?: true; pin?: true }
  | { k: "slot"; proof?: true }
  | { k: "half"; mm: number };

export const LOCK_KEYS: { name: string; shape: Shape }[] = [
  { name: "Double bit 3 mm", shape: { k: "bit", pin: 3 } },
  { name: "Double bit 4 mm", shape: { k: "bit", pin: 4 } },
  { name: "Double bit 5 mm", shape: { k: "bit", pin: 5 } },
  { name: "Triangle 7 mm", shape: { k: "triangle", mm: 7 } },
  { name: "Triangle 8 mm", shape: { k: "triangle", mm: 8 } },
  { name: "Triangle 10 mm, with a screw hole", shape: { k: "triangle", mm: 10, hole: true } },
  { name: "Square 7 mm", shape: { k: "square", mm: 7 } },
  { name: "Square 7 mm, with a slot", shape: { k: "square", mm: 7, slot: true } },
  { name: "Square 8 mm", shape: { k: "square", mm: 8 } },
  { name: "Square 8 mm, with a slot", shape: { k: "square", mm: 8, slot: true } },
  { name: "Square socket 8 mm", shape: { k: "square", mm: 8, socket: true } },
  { name: "Hexagon 10 mm", shape: { k: "hexagon", mm: 10 } },
  { name: "Hexagon socket 8 mm", shape: { k: "hexagon", mm: 8, socket: true } },
  { name: "Hexagon socket 8 mm, with a pin", shape: { k: "hexagon", mm: 8, socket: true, pin: true } },
  { name: "Slot 2 × 4", shape: { k: "slot" } },
  { name: "Slot 2 × 4, coin proof", shape: { k: "slot", proof: true } },
  { name: "Half round 13 mm", shape: { k: "half", mm: 13 } },
];

const plain = (s: string) => s.toLowerCase().replace(/[x×]/g, "x").replace(/,/g, "").replace(/\s+/g, " ").trim();
/** The key on the list that's named, however it's typed; none for anything else. */
export const lockKey = (name: string): Shape | undefined => (name.trim() ? LOCK_KEYS.find((k) => plain(k.name) === plain(name))?.shape : undefined);
/** What the panel says its locks take: its panel data's *Lock*, else its build notes'. */
export const lockSaid = (project: Pick<Project, "panelData" | "buildNotes">): string => {
  for (const set of ["panel", "build"] as const) {
    const v = panelSet(project, set).find((r) => r.key === "lock")?.value.trim();
    if (v) return v;
  }
  return "";
};

const ring = (n: number, r: number, from = 0): [number, number][] => Array.from({ length: n }, (_, i) => [r * Math.sin(((i + from) * 2 * Math.PI) / n), -r * Math.cos(((i + from) * 2 * Math.PI) / n)]);
/** The lock as it's seen on the door, its middle at `x`, `y`, on its face at `z` 0: its bezel, its barrel, and in it what its key fits. */
export function lockModel(x: number, y: number, shape: Shape | undefined): Solid[] {
  const at = (pts: [number, number][]): [number, number][] => pts.map(([a, b]) => [x + a, y + b]);
  const deep = 2.2;
  const bezel: Solid[] = [round(x, y, 14, 0, 4, TONE.dark, { e: 1 })];
  // Standing up in its well, or a hole in its barrel.
  const well = (parts: Solid[]): Solid[] => [...bezel, round(x, y, 11, 4, 4.1, "#0f1113"), ...parts];
  const barrel = (parts: Solid[]): Solid[] => [...bezel, round(x, y, 10, 4, 6, TONE.zinc, { m: "metal" }), ...parts];
  const up = (pts: [number, number][], more: Solid[] = []): Solid[] => well([prism(at(pts), [4, 4 + deep], TONE.zinc, { m: "metal" }), ...more]);
  const down = (pts: [number, number][], more: Solid[] = []): Solid[] => barrel([prism(at(pts), [6, 6.1], TONE.black), ...more]);
  if (!shape) return barrel([]);
  switch (shape.k) {
    case "bit":
      // A pin in a round hole with a notch each side, for the key's two bits.
      return barrel([round(x, y, 5.5, 6, 6.1, TONE.black), box(x - 8.5, y - 1.8, 6, x + 8.5, y + 1.8, 6.1, TONE.black), round(x, y, shape.pin / 2, 6, 7, TONE.zinc, { m: "metal" })]);
    case "triangle": {
      // Its size is its height.
      const pts = ring(3, (shape.mm * 2) / 3);
      return up(pts, shape.hole ? [round(x, y, 1.9, 4 + deep, 4 + deep + 0.1, TONE.black)] : []);
    }
    case "square": {
      const h = shape.mm / 2;
      const pts: [number, number][] = [[-h, -h], [h, -h], [h, h], [-h, h]];
      return shape.socket ? down(pts) : up(pts, shape.slot ? [box(x - h, y - 0.8, 4 + deep, x + h, y + 0.8, 4 + deep + 0.1, TONE.black)] : []);
    }
    case "hexagon": {
      // Its size is across its flats.
      const pts = ring(6, shape.mm / Math.sqrt(3), 0.5);
      return shape.socket ? down(pts, shape.pin ? [round(x, y, 1.3, 6, 7, TONE.zinc, { m: "metal" })] : []) : up(pts);
    }
    case "slot":
      // 2 mm wide; coin proof, it stops short of the barrel's edge, with a pip in its middle.
      return barrel(shape.proof ? [box(x - 5, y - 1, 6, x + 5, y + 1, 6.1, TONE.black), round(x, y, 1, 6, 6.6, TONE.zinc, { m: "metal" })] : [box(x - 9, y - 1, 6, x + 9, y + 1, 6.1, TONE.black)]);
    case "half": {
      const r = shape.mm / 2;
      return up([...Array.from({ length: 13 }, (_, i): [number, number] => [-r * Math.cos((i * Math.PI) / 12), -r * Math.sin((i * Math.PI) / 12) + r * 0.3]), [r, r * 0.3], [-r, r * 0.3]]);
    }
  }
}
