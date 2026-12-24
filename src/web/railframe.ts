/**
 * A rail in the 3D view (v0.9 E403): the box it's framed on, the parts kept as they are while the rest of the panel is
 * faint, a piece's box, the field side's arrow, and which piece a click on a strip's model lands on. Shared by the
 * Terminals window's *3D* tab and the 3D window when the Terminals window's *3D…* frames it.
 */
import type { Block3d, Panel3d } from "../core/panel3d";
import { builtExtent, type PlacedStrip } from "../core/strips";
import type { RailView } from "../core/termtable";
import type { Box3mm } from "./scene3d";

type V = [number, number, number];

/** A strip's model's id, as the 3D view has it (`stripItem`). */
export const stripModelId = (s: Pick<PlacedStrip, "rail" | "rs">): string => `strip:${s.rail.id}:${s.rs.strip}`;

const blockOf = (m: Pick<Panel3d, "blocks">, id: string): Block3d | undefined => m.blocks.find((b) => b.id === id);

/** What a rail is framed on: its own box and its strips', and the ids kept as they are. */
export function railFrame(m: Pick<Panel3d, "blocks">, view: Pick<RailView, "rail" | "strips" | "upright">): { box: Box3mm; keep: string[]; arrow: { at: V; way: V } } | null {
  const boxes = [blockOf(m, view.rail.id), ...view.strips.map((q) => blockOf(m, stripModelId(q)))].filter((b): b is Block3d => !!b);
  if (!boxes.length) return null;
  const box: Box3mm = {
    x: [Math.min(...boxes.map((b) => b.x[0])), Math.max(...boxes.map((b) => b.x[1]))],
    y: [Math.min(...boxes.map((b) => b.y[0])), Math.max(...boxes.map((b) => b.y[1]))],
    z: [Math.min(...boxes.map((b) => b.z[0])), Math.max(...boxes.map((b) => b.z[1]))],
  };
  // A strip's field side is its up: up a level rail; on an upright one, the way its blocks are turned to, its right.
  const arrow: { at: V; way: V } = view.upright ? { at: [(box.x[0] + box.x[1]) / 2, box.y[0] - 12, box.z[1]], way: [1, 0, 0] } : { at: [box.x[0] - 12, (box.y[0] + box.y[1]) / 2, box.z[1]], way: [0, -1, 0] };
  return { box, keep: [view.rail.id, ...view.strips.map(stripModelId)], arrow };
}

/** A piece's box in the enclosure's mm, from its strip's model and its place along the rail. */
export function pieceBox3d(m: Pick<Panel3d, "blocks">, s: PlacedStrip, key: string): Box3mm | null {
  const b = blockOf(m, stripModelId(s));
  const p = s.pieces.find((q) => q.piece?.id === key);
  if (!b || !p) return null;
  const from = builtExtent(s.pieces).from;
  if (s.upright) {
    const cx = (b.x[0] + b.x[1]) / 2;
    const h = p.h || b.x[1] - b.x[0];
    return { x: [cx - h / 2, cx + h / 2], y: [b.y[0] + p.at - from, b.y[0] + p.at - from + p.w], z: b.z };
  }
  const cy = (b.y[0] + b.y[1]) / 2;
  const h = p.h || b.y[1] - b.y[0];
  return { x: [b.x[0] + p.at - from, b.x[0] + p.at - from + p.w], y: [cy - h / 2, cy + h / 2], z: b.z };
}

/** The block or gap a click on a strip's model lands on (v0.9 E403), by where it hit along the rail; none off them. */
export function pieceAt(m: Pick<Panel3d, "blocks">, strips: readonly PlacedStrip[], id: string, at: V | null): { strip: string; key: string } | null {
  const s = strips.find((q) => stripModelId(q) === id);
  const b = s && blockOf(m, id);
  if (!s || !b || !at) return null;
  const along = (s.upright ? at[1] - b.y[0] : at[0] - b.x[0]) + builtExtent(s.pieces).from;
  const p = s.pieces.find((q) => (q.kind === "block" || q.kind === "gap") && along >= q.at && along < q.at + q.w);
  return p?.piece ? { strip: s.rs.strip, key: p.piece.id } : null;
}
