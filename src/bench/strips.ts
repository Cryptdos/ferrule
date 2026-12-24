/**
 * The example scripts' terminal strips (v0.9 E397): a strip is no longer a part placed on a layout but blocks laid on a
 * rail. Each script lays its strips where *Place parts* put them at 0.9.132: in its order (by sheet, then name), each
 * strip at its length as it's now built, its terminals in Draft's order a block each, or a block of levels where a
 * case says so.
 */
import type { GaCandidate } from "../core/ga";
import type { GaItem, Project, RailStrip, TermBlock } from "../core/model";
import { getPage, layStrip } from "../core/ops";
import { builtExtent, stripBuilt, stripTerminals, terminalFn } from "../core/strips";

/** A strip as *Place parts* listed it at 0.9.132, for a script's order: its name, and its length and height as built. */
export interface StripCand {
  strip: string;
  label: string;
  kind: "Terminal strip";
  sheet: number;
  door: false;
  refs: string[];
  w: number;
  h: number;
}

/** Is it a strip rather than a part. */
export const isStripCand = (c: object): c is StripCand => (c as StripCand).kind === "Terminal strip" && typeof (c as StripCand).strip === "string";

/** A strip's length and height laid from its terminals a block each (or `levels` a block), as it's built (v0.9 E406). */
export function stripSize(p: Project, strip: string, levels?: number[]): { w: number; h: number } {
  const ts = stripTerminals(p, strip);
  const pieces: TermBlock[] = [];
  for (let i = 0, k = 0; i < ts.length; k++) {
    const n = levels?.[k] ?? 1;
    pieces.push({ id: `b${k}`, kind: "block", levels: ts.slice(i, i + n).map((e) => ({ fn: terminalFn(e), on: { f1: e.id } })) });
    i += n;
  }
  const rs: RailStrip = { strip, at: 0, pieces };
  const ext = builtExtent(stripBuilt(p, rs));
  return { w: ext.w, h: ext.h };
}

/** Each strip with terminals in Draft, as a candidate was listed, by the sheet of its first terminal. */
export function stripCands(p: Project): StripCand[] {
  const out: StripCand[] = [];
  const seen = new Set<string>();
  for (const pg of p.pages) {
    if (pg.ga) continue;
    for (const el of pg.elements) {
      if (el.symbol !== "terminal" || el.zone === "external") continue;
      const strip = String(el.params.strip ?? "X1");
      if (seen.has(strip)) continue;
      seen.add(strip);
      const refs = stripTerminals(p, strip).map((e) => e.id);
      out.push({ strip, label: `${strip} (${refs.length} terminals)`, kind: "Terminal strip", sheet: pg.number, door: false, refs, ...stripSize(p, strip) });
    }
  }
  return out;
}

/** Candidates with the strips among them, in the order *Place parts* listed them at 0.9.132: by sheet, then name. */
export function withStrips<T extends Pick<GaCandidate, "sheet" | "label">>(p: Project, cands: T[]): (T | StripCand)[] {
  return [...cands, ...stripCands(p)].sort((a, b) => a.sheet - b.sheet || a.label.localeCompare(b.label, undefined, { numeric: true }));
}

/** The rail on a layout whose line runs through (x, y). */
export function railAt(p: Project, pageId: string, x: number, y: number): GaItem {
  const rail = (getPage(p, pageId).gaItems ?? []).find((r) => r.kind === "rail" && x >= r.x - 0.01 && x <= r.x + r.w + 0.01 && y >= r.y - 0.01 && y <= r.y + r.h + 0.01);
  if (!rail) throw new Error(`No rail at ${x}, ${y}`);
  return rail;
}

/**
 * A strip laid on the rail through (x, y), from x along it: its terminals in Draft's order, a block each, or `levels`
 * levels a block in turn. Returns the rail.
 */
export function layStripAt(p: Project, pageId: string, strip: string, x: number, y: number, levels?: number[]): GaItem {
  const rail = railAt(p, pageId, x, y);
  const at = rail.upright ? y - rail.y : x - rail.x;
  layStrip(p, pageId, rail.id, strip, stripTerminals(p, strip).map((e) => e.id), { at: Math.round(at * 10) / 10, ...(levels ? { levels } : {}) });
  return rail;
}
