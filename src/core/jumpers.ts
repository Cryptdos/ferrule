/**
 * Jumpers (v0.9 E398, E402): made in the *Terminals* window, across blocks of one strip on its rail, never drawn in
 * Draft (ruling 21: the drawing says what exists, and nothing of the strip is drawn on it). A jumper joins nothing on the
 * drawing: what it joins electrically, the drawing's numbers and wires already say. It goes to the bill, the layouts, 3D,
 * the pack and v0.10's wire pack.
 *
 * What a jumper needs of the blocks under it, J1 to J5, the editor's physics, held once here (J6 struck: a tooth out is
 * fine, so how far it skips is limited only by these):
 * - **J1** its blocks' same level;
 * - **J2** its blocks, and any between, of one form factor, so the channels line up: the same number of levels;
 * - **J3** one body, size and connection along it, with no end plate between: a jumper fits one profile at one pitch;
 * - **J4** no earth level: the rail joins earths;
 * - **J5** on a switchable level, its side: before a fuse, on the hinge (panel) side; after a disconnect's knife (V13).
 */
import type { RailStrip, StripJumper, TermBlock } from "./model";
import { blockSetup, blockHeight, blockWidth, stripBlocks } from "./strips";
import type { Project } from "./model";

/**
 * Why a jumper can't go across these blocks on this level, or null where it can (J1 to J5): `ids` its blocks' ids, two
 * or more of one strip; the blocks between them come too, a tooth out where they aren't picked.
 */
export function jumperProblem(project: Project, rs: RailStrip, ids: string[], level: number): string | null {
  const bs = stripBlocks(rs);
  const at = ids.map((id) => bs.findIndex((b) => b.id === id)).filter((i) => i >= 0);
  if (at.length < 2) return "Pick two or more blocks of the strip";
  const span = bs.slice(Math.min(...at), Math.max(...at) + 1);
  // A gap between: two runs, each its own brackets (C3).
  const first = rs.pieces.indexOf(span[0]!);
  const last = rs.pieces.indexOf(span[span.length - 1]!);
  if (rs.pieces.slice(first, last + 1).some((p) => p.kind === "gap")) return "A gap is between them: each run has its own brackets";
  const levels = span[0]!.levels.length;
  // J2: one form factor, the same number of levels.
  if (span.some((b) => b.levels.length !== levels)) return "Its blocks, and any between, must have the same number of levels, so the channels line up";
  // J1: the level is on every one.
  if (level < 0 || level >= levels) return "Its blocks haven't that level";
  // J4: no earth level.
  if (span.some((b) => b.levels[level]!.fn === "earth")) return "No jumper on an earth level: the rail joins earths";
  // J3: one body, size and connection, no end plate between.
  const setup = (b: TermBlock) => blockSetup(project, rs.strip, b);
  const s0 = setup(span[0]!);
  const w0 = blockWidth(project, rs.strip, span[0]!);
  const h0 = blockHeight(project, rs.strip, span[0]!);
  for (const b of span.slice(1)) {
    const s = setup(b);
    if (s.size !== s0.size || s.connection !== s0.connection || Math.abs(blockWidth(project, rs.strip, b) - w0) > 0.05 || Math.abs(blockHeight(project, rs.strip, b) - h0) > 0.05)
      return "One body, size and connection along it: an end plate would stand between";
  }
  return null;
}

/** Which side of a switchable level a jumper goes to start (V13, J5): before a fuse (the panel, hinge side), after a knife. */
export const jumperSide = (b: TermBlock, level: number): "field" | "panel" | undefined => {
  const fn = b.levels[level]?.fn;
  return fn === "fuse" ? "panel" : fn === "disconnect" ? "field" : undefined;
};

/** The jumpers on a strip that a block's on, by its id. */
export const jumpersOn = (rs: Pick<RailStrip, "pieces" | "jumpers">, id: string): StripJumper[] =>
  (rs.jumpers ?? []).filter((j) => {
    const bs = stripBlocks(rs);
    const a = bs.findIndex((b) => b.id === j.from);
    const b = bs.findIndex((b) => b.id === j.to);
    const i = bs.findIndex((b) => b.id === id);
    return i >= Math.min(a, b) && i <= Math.max(a, b);
  });
