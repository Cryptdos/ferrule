/**
 * A picture of the 3D view (v0.9 E155, E159): where it was taken from, kept with one placed on a sheet so *Retake* takes it
 * again the same way. One of three set views, fitted to the panel as it then is, or the place it was looked from by hand.
 */
import { addAsset, addImage, getPage, pruneAssets } from "./ops";
import type { Asset, Element, Project } from "./model";

export type SetView = "front" | "three-quarter" | "open";
export const SET_VIEWS: { view: SetView; name: string; title: string }[] = [
  { view: "front", name: "Front", title: "Square on to its door, shut" },
  { view: "three-quarter", name: "Three-quarter", title: "From the front, a little to its right and above, its door shut" },
  { view: "open", name: "Door open", title: "From the front, its door open and all of it in the picture" },
];
/** An export's sizes, px, the first to start. */
export const SHOT_SIZES = [{ w: 1920, h: 1080 }, { w: 3840, h: 2160 }] as const;

type V3 = [number, number, number];
export interface Shot {
  view: SetView | "own";
  /** Its door, and how solid its walls are. */
  open: boolean;
  walls: number;
  /** Looked from by hand: the camera's place and what it's aimed at, mm from the panel's middle, and how wide to high the window was. */
  look?: { from: V3; at: V3; ratio: number };
  /** Taken in Simulate with the room light dimmed (v0.9 E275); none, with it on. */
  dim?: true;
}

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const v3 = (v: unknown): v is V3 => Array.isArray(v) && v.length === 3 && v.every(num);
/** As a picture on a sheet keeps it, in one value. */
export const shotText = (s: Shot): string =>
  JSON.stringify({ view: s.view, open: s.open, walls: Math.round(s.walls * 100) / 100, ...(s.view === "own" && s.look ? { look: { from: s.look.from.map(Math.round), at: s.look.at.map(Math.round), ratio: Math.round(s.look.ratio * 100) / 100 } } : {}), ...(s.dim ? { dim: true } : {}) });
/** Read back; null for a picture that's none of the 3D view's, or one that can't be taken again. */
export function parseShot(v: unknown): Shot | null {
  if (typeof v !== "string" || !v) return null;
  try {
    const o = JSON.parse(v) as Record<string, unknown>;
    const look = o.look as { from?: unknown; at?: unknown; ratio?: unknown } | undefined;
    const own = o.view === "own" && v3(look?.from) && v3(look?.at);
    if (!own && !SET_VIEWS.some((x) => x.view === o.view)) return null;
    return { view: o.view as Shot["view"], open: o.open === true, walls: num(o.walls) ? Math.max(0, Math.min(1, o.walls)) : 1, ...(own ? { look: { from: look!.from as V3, at: look!.at as V3, ratio: num(look!.ratio) && look!.ratio > 0 ? look!.ratio : 1.5 } } : {}), ...(o.dim === true ? { dim: true as const } : {}) };
  } catch {
    return null;
  }
}
export const shotName = (s: Shot): string => (s.view === "own" ? "From where it was looked at" : SET_VIEWS.find((x) => x.view === s.view)!.name);

/** The largest a picture of this shape goes in a box, in its middle, in whole units. */
export function shotIn(box: { x: number; y: number; w: number; h: number }, pic: { w: number; h: number }): { x: number; y: number; w: number; h: number } {
  const k = Math.min(box.w / Math.max(1, pic.w), box.h / Math.max(1, pic.h));
  const w = Math.max(2, Math.round(pic.w * k));
  const h = Math.max(2, Math.round(pic.h * k));
  return { x: Math.round(box.x + (box.w - w) / 2), y: Math.round(box.y + (box.h - h) / 2), w, h };
}

/** A picture put on a Layout sheet in the box drawn for it (v0.9 E159): a *Picture*, with how it was taken. */
export function placeShot(project: Project, pageId: string, asset: Asset, shot: Shot, box: { x: number; y: number; w: number; h: number }): Element {
  const at = shotIn(box, asset);
  const el = addImage(project, pageId, addAsset(project, asset), [at.x, at.y], at.w);
  Object.assign(el.params, { w: at.w, h: at.h, shot: shotText(shot) });
  return el;
}
/** The picture taken again in its place: its box and where it stands stay, the old one goes from the project. */
export function retakeShot(project: Project, pageId: string, id: string, asset: Asset): void {
  const el = getPage(project, pageId).elements.find((e) => e.id === id);
  if (!el || el.symbol !== "image") return;
  el.params.asset = addAsset(project, asset);
  pruneAssets(project);
}
