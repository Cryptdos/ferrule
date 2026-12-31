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
 * - **J3** one body, size and connection along it, with no end plate between (nor a partition plate in place of one,
 *   v0.9 E406: mains and extra-low voltage aren't jumpered): a jumper fits one profile at one pitch;
 * - **J4** no earth level picked: the rail joins earths (v0.9 E552: an earth between the blocks picked takes a tooth
 *   out, as any block between does; one picked, at an end or among them, is refused, and its tooth never goes back);
 * - **J5** on a switchable level, its side: before a fuse, on the hinge (panel) side; after a disconnect's knife (V13);
 *   the other side only where every block has a slot there (E399's plug points). A plain level has no sides, and its
 *   slots are in line with the slot beside either (E783): feed-throughs and disconnects on one strip are jumpered together.
 *
 * A block can carry several (16:48), on its levels and channels: two on one level's same side and channel can't
 * overlap. A channel is a slot of a side; a side with two has two channels (v0.9 E402).
 */
import type { RailStrip, StripJumper, TermBlock } from "./model";
import { blockProfile, blockSetup, blockWidth, jumperSpan, stripBlocks, stripBuilt } from "./strips";
import type { Project } from "./model";
import { stackOf } from "./termrules";

/**
 * Why a jumper can't go across these blocks on this level, or null where it can (J1 to J5): `ids` its blocks' ids, two
 * or more of one strip; the blocks between them come too, a tooth out where they aren't picked.
 */
export function jumperProblem(project: Project, rs: RailStrip, ids: string[], level: number, opts: { channel?: 1 | 2; side?: "field" | "panel"; except?: string } = {}): string | null {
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
  // J4: no earth level picked (v0.9 E552: the span's were read, the earth between among them, though a block between
  // takes a tooth out where it isn't picked).
  const picked = new Set(ids);
  if (span.some((b) => picked.has(b.id) && b.levels[level]!.fn === "earth")) return "No jumper on an earth level: the rail joins earths";
  // J3: one body and connection, no end plate between; and one size (v0.9 E560: two sizes of one body take no plate
  // between them now, but a jumper is made for one size, so it's still refused, saying so).
  const setup = (b: TermBlock) => blockSetup(project, rs.strip, b);
  const s0 = setup(span[0]!);
  const w0 = blockWidth(project, rs.strip, span[0]!);
  const p0 = blockProfile(project, rs.strip, span[0]!);
  for (const b of span.slice(1)) {
    const s = setup(b);
    if (s.connection !== s0.connection || blockProfile(project, rs.strip, b) !== p0) return "One body and connection along it: an end plate stands between";
    if (s.size !== s0.size || Math.abs(blockWidth(project, rs.strip, b) - w0) > 0.05) return "One size along it: a jumper is made for one size of block";
  }
  // J3: no partition plate between, in place of an end plate (v0.9 E406).
  const built = stripBuilt(project, rs);
  const at0 = built.findIndex((p) => p.piece?.id === span[0]!.id);
  const at1 = built.findIndex((p) => p.piece?.id === span[span.length - 1]!.id);
  if (built.slice(at0, at1 + 1).some((p) => p.partition)) return "A partition plate stands between them: mains and extra-low voltage aren't jumpered";
  // J5: its side, and its channel, on every block it bridges: the side of the first that switches, a plain one's either.
  const own = ownSide(span, level);
  const fn = own?.fn ?? "feed";
  if (opts.side && !own) return "A side is a switchable level's: this level has one place for a jumper";
  const side = opts.side ?? own?.side;
  const channel = opts.channel ?? 1;
  const slots = Math.min(...span.map((b) => jumperSlots(project, rs, b, level, side)));
  if (slots < 1) return side ? `No slot ${sideWords(fn, side)} on every block` : "No slot for a jumper on every block";
  if (channel > slots) return `One channel there on every block: channel ${channel} isn't`;
  // Several on a block, on its levels and channels (16:48): two on one level's same side and channel can't overlap.
  const ix = new Set(span.map((b) => b.id));
  for (const [k, j] of (rs.jumpers ?? []).entries()) {
    if (j.id === opts.except || j.level !== level) continue;
    // Where it lies across the block: a plain level's first channel is its field slot, its second its panel's (E783).
    if (lies(jumperSideOf(rs, j), j.channel) !== lies(side, channel)) continue;
    const a = bs.findIndex((b) => b.id === j.from);
    const z = bs.findIndex((b) => b.id === j.to);
    const theirs = bs.slice(Math.min(a, z), Math.max(a, z) + 1);
    const hit = theirs.find((b) => ix.has(b.id));
    if (hit) return `J${k + 1} is in channel ${channel}${side ? ` ${sideWords(fn, side)}` : ""} on block ${bs.indexOf(hit) + 1} already${slots > 1 && channel === 1 ? ": take channel 2" : ""}`;
  }
  return null;
}

/** The slot a jumper's in, by its side and its channel: a plain level's first is the one on its field side, its second its panel's. */
const lies = (side: "field" | "panel" | undefined, channel: 1 | 2 = 1): string => (side ? `${side}${channel}` : channel === 2 ? "panel1" : "field1");

/** The side a run of blocks' jumper starts on: the first of them that switches says it (E783); none where none does. */
export function ownSide(span: readonly TermBlock[], level: number): { side: "field" | "panel"; fn: string } | undefined {
  const b = span.find((x) => jumperSide(x, level));
  return b ? { side: jumperSide(b, level)!, fn: b.levels[level]!.fn } : undefined;
}

/**
 * A level's jumper slots on a side (E399's plug points, V13): a plain level's in its middle, in line with either side's
 * (E783), a switchable level's before its switch (the panel, hinge side) or after it; up to two channels. A block of no common stack (speculative)
 * is taken to have one, its figures being estimated.
 */
export function jumperSlots(project: Project, rs: Pick<RailStrip, "strip">, b: TermBlock, level: number, side: "field" | "panel" | undefined): number {
  const s = blockSetup(project, rs.strip, b);
  const st = stackOf(b.levels.map((l) => l.fn), s.connection, s.size);
  const p = st?.plugs[s.connection]?.[level];
  if (!st) return 1;
  if (!p) return 0;
  const mid = p.middle ?? 0;
  const n = side === "panel" ? (p.before ?? mid) : side === "field" ? (p.after ?? mid) : mid;
  return Math.min(2, n);
}

/** Which side of a switchable level a jumper goes to start (V13, J5): before a fuse (the panel, hinge side), after a knife. */
export const jumperSide = (b: TermBlock, level: number): "field" | "panel" | undefined => {
  const fn = b.levels[level]?.fn;
  return fn === "fuse" ? "panel" : fn === "disconnect" ? "field" : undefined;
};

/** A side of a switchable level in words (V13): *before the fuse*, *after the knife*. */
export const sideWords = (fn: string, side: "field" | "panel"): string => `${side === "panel" ? "before" : "after"} the ${fn === "fuse" ? "fuse" : "knife"}`;

/** A jumper's side as it stands: its own where it's been moved, else its blocks' (V13, E783); none over plain levels alone. */
export function jumperSideOf(rs: Pick<RailStrip, "pieces">, j: Pick<StripJumper, "from" | "to" | "level" | "side">): "field" | "panel" | undefined {
  const own = ownSide(jumperSpan(rs, j).blocks, j.level);
  return own ? (j.side ?? own.side) : undefined;
}
/** Its side in words, where it has one: *after the knife*. */
export function jumperSideSaid(rs: Pick<RailStrip, "pieces">, j: Pick<StripJumper, "from" | "to" | "level" | "side">): string {
  const own = ownSide(jumperSpan(rs, j).blocks, j.level);
  return own ? sideWords(own.fn, j.side ?? own.side) : "";
}

/** How many channels a jumper's side has on every block it spans (E399's plug points): two at most. */
export function jumperChannels(project: Project, rs: RailStrip, j: Pick<StripJumper, "from" | "to" | "level" | "side">): number {
  const bs = stripBlocks(rs);
  const [a, z] = [bs.findIndex((b) => b.id === j.from), bs.findIndex((b) => b.id === j.to)].sort((x, y) => x - y);
  if (a! < 0) return 0;
  const side = jumperSideOf(rs, j);
  return Math.min(...bs.slice(a, z! + 1).map((b) => jumperSlots(project, rs, b, j.level, side)));
}

/**
 * A jumper as the window and the pack name it (v0.9 E402, 17:23): *J1*, its channel where its side has two (*J1 · ch 1*),
 * and its side on a switchable level (*J2 · ch 1 · before the fuse*).
 */
export function jumperLabel(project: Project, rs: RailStrip, j: StripJumper): string {
  const k = (rs.jumpers ?? []).indexOf(j);
  return [`J${k + 1}`, jumperChannels(project, rs, j) > 1 ? `ch ${j.channel ?? 1}` : "", jumperSideSaid(rs, j)].filter(Boolean).join(" · ");
}

/** The jumpers on a strip that a block's on, by its id. */
export const jumpersOn = (rs: Pick<RailStrip, "pieces" | "jumpers">, id: string): StripJumper[] =>
  (rs.jumpers ?? []).filter((j) => {
    const bs = stripBlocks(rs);
    const a = bs.findIndex((b) => b.id === j.from);
    const b = bs.findIndex((b) => b.id === j.to);
    const i = bs.findIndex((b) => b.id === id);
    return i >= Math.min(a, b) && i <= Math.max(a, b);
  });
