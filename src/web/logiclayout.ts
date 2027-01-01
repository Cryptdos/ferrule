/**
 * Where a line of logic's blocks go (v0.9 E863): what it asks about down the left, each on a row of its own in
 * the order the current passes them, the gates to their right, what it works at the end. Every wire is straight: a gate's
 * output is level with where it goes in. Data alone: what's drawn on it, and what lights, is the component's.
 */
import type { Logic, Term } from "../core/logic";

export interface ChipAt { path: string; term: Term; x: number; y: number; w: number; h: number }
export interface GateAt { path: string; op: "and" | "or"; x: number; y: number; w: number; h: number; out: number; back?: true }
export interface WireAt { path: string; x1: number; x2: number; y: number; not: boolean; back?: true }
export interface Blocks { chips: ChipAt[]; gates: GateAt[]; wires: WireAt[]; w: number; h: number; out: number }

/** One line each (ruled 31 Dec 2026, 18:49: "so only a bit can fit on a screen"): the layout as it was, smaller. */
export const CHIP_H = 23;
const GAP = 4;
const GATE_W = 34;
const STEP = 18;

const depthOf = (x: Logic): number => (x.op === "and" || x.op === "or" ? 1 + Math.max(0, ...x.of.map(depthOf)) : 0);

/** Laid out with chips `chipW` wide. */
export function layBlocks(x: Logic, chipW: number): Blocks {
  const deep = depthOf(x);
  const out: Blocks = { chips: [], gates: [], wires: [], w: chipW + STEP + deep * (GATE_W + STEP), h: 0, out: 0 };
  let row = 0;
  const gateX = (d: number) => chipW + STEP + (deep - 1 - d) * (GATE_W + STEP);
  const go = (q: Logic, path: string, d: number, back: boolean): { y: number; x: number; not: boolean } => {
    if (q.op === "and" || q.op === "or") {
      const at = q.of.map((k, i) => ({ i, ...go(k, `${path}.${i}`, d + 1, back || q.back === i), back: back || q.back === i }));
      const x = gateX(d);
      for (const a of at) out.wires.push({ path: `${path}.${a.i}`, x1: a.x, x2: x, y: a.y, not: a.not, ...(a.back ? { back: true as const } : {}) });
      const [top, foot] = [at[0]?.y ?? row, at[at.length - 1]?.y ?? row];
      const y = (top + foot) / 2;
      out.gates.push({ path, op: q.op, x, y: top - 10, w: GATE_W, h: foot - top + 20, out: y, ...(back ? { back: true } : {}) });
      return { y, x: x + GATE_W, not: false };
    }
    const y = row + CHIP_H / 2;
    row += CHIP_H + GAP;
    if (q.op === "is") out.chips.push({ path, term: q, x: 0, y: y - CHIP_H / 2, w: chipW, h: CHIP_H });
    return { y, x: chipW, not: q.op === "is" && !q.at && !q.on };
  };
  const end = go(x, "0", 0, false);
  out.wires.push({ path: "0", x1: end.x, x2: out.w, y: end.y, not: end.not });
  out.h = Math.max(row - GAP, CHIP_H);
  out.out = end.y;
  return out;
}

/** The piece of logic at a path (*0.1.2*). */
export function pieceAt(x: Logic, path: string): Logic | undefined {
  let q: Logic | undefined = x;
  for (const i of path.split(".").slice(1)) q = q && (q.op === "and" || q.op === "or") ? q.of[Number(i)] : undefined;
  return q;
}
