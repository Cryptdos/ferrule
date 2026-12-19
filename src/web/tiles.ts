/**
 * Tiles (design-v0.3 §7): the main area is a tree of splits, each dividing
 * its space between two tiles side by side ("row") or one above the other
 * ("col"), with a draggable divider. A leaf holds one thing: a sheet view
 * or a window. Pure functions on plain data; the editor keeps the tree as
 * state. Layouts aren't saved: a project opens with one sheet tile.
 */

export type TileContent = { type: "sheet"; pageId: string } | { type: "window"; name: string };
export interface TileLeaf {
  kind: "leaf";
  id: string;
  content: TileContent;
}
export interface TileSplit {
  kind: "split";
  id: string;
  /** "row": a | b side by side; "col": a over b. */
  dir: "row" | "col";
  /** The share of the space `a` takes, 0.1–0.9. */
  ratio: number;
  a: TileNode;
  b: TileNode;
}
export type TileNode = TileLeaf | TileSplit;
/** Where something dropped on a tile goes: one of its edges (splitting it) or its middle (replacing it, after v0.6). */
export type DropZone = "left" | "right" | "top" | "bottom" | "center";

let counter = 0;
export const tileId = (): string => `t${Date.now().toString(36)}${(counter++).toString(36)}`;

export function sheetLeaf(pageId: string): TileLeaf {
  return { kind: "leaf", id: tileId(), content: { type: "sheet", pageId } };
}

export function leaves(node: TileNode): TileLeaf[] {
  return node.kind === "leaf" ? [node] : [...leaves(node.a), ...leaves(node.b)];
}

export function findLeaf(node: TileNode, id: string): TileLeaf | null {
  return leaves(node).find((l) => l.id === id) ?? null;
}

/** Each leaf's share of the whole width, 0 to 1. */
export function widths(node: TileNode, share = 1): { leaf: TileLeaf; share: number }[] {
  if (node.kind === "leaf") return [{ leaf: node, share }];
  const [a, b] = node.dir === "row" ? [share * node.ratio, share * (1 - node.ratio)] : [share, share];
  return [...widths(node.a, a), ...widths(node.b, b)];
}
/**
 * The tile a window's tile button takes its room from (v0.9 E202): the widest, and a window's before a sheet's where
 * they're as wide (to a hundredth of the whole), so the sheet keeps its room.
 */
export function roomiest(root: TileNode): TileLeaf {
  const all = widths(root);
  const most = Math.max(...all.map((x) => x.share));
  const wide = all.filter((x) => x.share > most - 0.01);
  return (wide.find((x) => x.leaf.content.type === "window") ?? wide[0]!).leaf;
}

/** Replace the node with this id (leaf or split) by another, returning the new tree. */
function replace(node: TileNode, id: string, by: TileNode): TileNode {
  if (node.id === id) return by;
  if (node.kind === "leaf") return node;
  return { ...node, a: replace(node.a, id, by), b: replace(node.b, id, by) };
}

/**
 * Put a new leaf beside the one with this id: to its right or below it
 * (or left/above with `before`). Returns the new tree.
 */
export function splitLeaf(root: TileNode, id: string, dir: "row" | "col", leaf: TileLeaf, before = false): TileNode {
  const at = findLeaf(root, id);
  if (!at) return root;
  const split: TileSplit = { kind: "split", id: tileId(), dir, ratio: 0.5, a: before ? leaf : at, b: before ? at : leaf };
  return replace(root, id, split);
}

/** Drop a leaf onto an edge of a tile: it splits the tile on that side; onto its middle, it takes the tile's place. */
export function dropOn(root: TileNode, targetId: string, zone: DropZone, leaf: TileLeaf): TileNode {
  if (zone === "center") return findLeaf(root, targetId) ? replace(root, targetId, leaf) : root;
  const dir = zone === "left" || zone === "right" ? "row" : "col";
  return splitLeaf(root, targetId, dir, leaf, zone === "left" || zone === "top");
}

/** Take a leaf out: its sibling takes the split's place. The last leaf can't go. */
export function removeLeaf(root: TileNode, id: string): TileNode {
  if (root.kind === "leaf") return root;
  const walk = (node: TileNode): TileNode => {
    if (node.kind === "leaf") return node;
    if (node.a.id === id) return node.b;
    if (node.b.id === id) return node.a;
    return { ...node, a: walk(node.a), b: walk(node.b) };
  };
  return walk(root);
}

export function setRatio(root: TileNode, splitId: string, ratio: number, bounds: [number, number] = [0.1, 0.9]): TileNode {
  // Kept so neither side is under its least (v0.9 E59), within 10% to 90% as before.
  const r = Math.min(Math.min(0.9, bounds[1]), Math.max(Math.max(0.1, bounds[0]), ratio));
  const walk = (node: TileNode): TileNode => {
    if (node.kind === "leaf") return node;
    if (node.id === splitId) return { ...node, ratio: r };
    return { ...node, a: walk(node.a), b: walk(node.b) };
  };
  return walk(root);
}

/** Change what a leaf shows. */
export function setContent(root: TileNode, id: string, content: TileContent): TileNode {
  const at = findLeaf(root, id);
  return at ? replace(root, id, { ...at, content }) : root;
}

type Rect = { left: number; top: number; width: number; height: number };

/**
 * The dock guides shown in a tile's middle while a window is dragged over it
 * (v0.6 E35): four squares left, right, above and below a centre square, each
 * centred at (x, y). The centre one puts the window in the tile's place
 * (after v0.6). They're as big as a small tile allows, from 14 px to 32.
 */
export function dockTargets(rect: Rect): { zone: DropZone; x: number; y: number; size: number }[] {
  const size = Math.max(14, Math.min(32, Math.min(rect.width, rect.height) / 6));
  const d = size * 1.25;
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  return [
    { zone: "left", x: cx - d, y: cy, size },
    { zone: "right", x: cx + d, y: cy, size },
    { zone: "top", x: cx, y: cy - d, size },
    { zone: "bottom", x: cx, y: cy + d, size },
    { zone: "center", x: cx, y: cy, size },
  ];
}

/**
 * The dock guide a point is over, where a window dropped would dock, or null:
 * anywhere else, a tile's edge included, the window only moves (v0.6 E35).
 */
export function targetAt(rect: Rect, x: number, y: number): DropZone | null {
  return dockTargets(rect).find((t) => Math.abs(x - t.x) <= t.size / 2 && Math.abs(y - t.y) <= t.size / 2)?.zone ?? null;
}

/** A tile's least width and height, px (v0.9 E59): its bar and its *···* always in sight, so it can always be closed. */
export const TILE_LEAST = 100;
/** The divider between two tiles, px (Tiles.svelte's `.divider`). */
export const DIVIDER = 6;

/**
 * The least a node can be across `dir` ("row": its width, "col": its height), px (v0.9 E59): a tile's 100; a split
 * the same way, its two parts and the divider; a split the other way, the larger of its parts'.
 */
export function leastSize(node: TileNode, dir: "row" | "col"): number {
  if (node.kind === "leaf") return TILE_LEAST;
  const a = leastSize(node.a, dir);
  const b = leastSize(node.b, dir);
  return node.dir === dir ? a + b + DIVIDER : Math.max(a, b);
}

/** The ratios a split's divider can be dragged between in `size` px, each side kept to its least (v0.9 E59). */
export function ratioBounds(node: TileSplit, size: number): [number, number] {
  if (size <= 0) return [0.5, 0.5];
  const lo = leastSize(node.a, node.dir) / size;
  const hi = 1 - (leastSize(node.b, node.dir) + DIVIDER) / size;
  return lo <= hi ? [lo, hi] : [0.5, 0.5];
}

/** Whether a tile `size` px across can be split that way and both halves keep their least (v0.9 E59). */
export const canSplit = (size: number): boolean => size >= 2 * TILE_LEAST + DIVIDER;
