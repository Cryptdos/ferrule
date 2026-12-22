/**
 * The labels a label printer makes for the panel's devices (v0.9 E253): one on each device and, unless the panel's rule
 * says none, one beside it that's still there when the device is changed. One list, read by *Schedules* and the build pack.
 * Not for what has its own: a terminal strip has its markers, a label plate is one, and a door device's legend or plate
 * says it at the front, so it has one on its back; nor for a breaker on a pan's ways (v0.9 E286), which the pan's cover
 * names by its way. The second's drawn where *Second label* puts it (v0.9 E286, `secondLabels`).
 */
import { resolveFields } from "./fields";
import { gaItemName, gaWords, itemStrip, layoutRules, overRail, railUnder, runsUp, uprightRailUnder } from "./ga";
import { textWidth } from "./textwidth";
import type { GaItem, Page, Project } from "./model";
import { panName, panOf, panSeats, wayName, type PanSeat } from "./pan";
import { BUILD_ORDER } from "./panel";
import { cutPieces } from "./schedules";

export interface DeviceLabel {
  /** The layout item it's for. */
  id: string;
  tag: string;
  /** What it's called, as drawn: *AHU-01*. */
  label: string;
  /** Where it is: *Backplate, rail 2*, its rail by its number on the cut list, as the build pack has it. */
  where: string;
  /** How many: one on it, and one beside it. */
  n: number;
  /** A door device's, on its back. */
  back?: true;
}

/** How many a device has in the panel: two, or one with *Second label* at *None*. */
export const labelsEach = (project: Project): number => (layoutRules(project).secondLabel === "none" ? 1 : 2);

/** Every device's labels, in the order they're fitted: a surface at a time, a rail at a time, along it. */
export function deviceLabels(project: Project): DeviceLabel[] {
  const each = labelsEach(project);
  const nos = new Map(cutPieces(project).map((c) => [c.id, c.no]));
  const seats = new Map(panSeats(project).map((s) => [s.it.id, s] as const));
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, { e, pg }] as const)));
  const rank = (pg: Page) => BUILD_ORDER.indexOf(pg.ga!.view as (typeof BUILD_ORDER)[number]);
  // Those with no run to put their second on (v0.9 E286), for the builder's judgement.
  const unplaced = new Map(project.pages.filter((pg) => pg.surface && pg.ga).map((pg) => [pg.id, new Set(secondLabels(project, pg).none)] as const));
  const out: (DeviceLabel & { at: number[] })[] = [];
  project.pages
    .filter((pg) => pg.surface && pg.ga && pg.ga.view !== "detail")
    .forEach((pg, p) => {
      for (const it of pg.gaItems ?? []) {
        if ((it.kind !== "device" && it.kind !== "assembly") || it.part === "handle" || itemStrip(project, it)) continue;
        const tag = it.kind === "assembly" ? panName(it) : taggedAs(project, it);
        if (!tag) continue;
        const door = pg.ga!.view === "door-front";
        const seat = seats.get(it.id);
        // A breaker on a pan's ways has none (v0.9 E286): the pan's cover names its way.
        if (seat?.seat.pole) continue;
        const rail = door ? undefined : (overRail(pg, it) ?? (it.upright ? uprightRailUnder(pg, it) : railUnder(pg, it)));
        const railNo = rail && nos.get(rail.id);
        const where = [
          pg.title,
          door ? "on its back" : seat ? seatSaid(project, seat.seat) : railNo ? `rail ${railNo}` : "",
        ].filter(Boolean).join(", ") + (!door && each > 1 && unplaced.get(pg.id)?.has(it.id) ? "; second label: no run to put it on" : "");
        out.push({ id: it.id, tag, label: labelOf(project, it, els), where, n: door ? 1 : each, ...(door ? { back: true as const } : {}), at: [door ? 99 : rank(pg), p, railNo ?? 0, ...(rail?.upright || !railNo ? [it.y, it.x] : [it.x, it.y])] });
      }
    });
  const by = (a: number[], b: number[]) => a.map((v, i) => v - b[i]!).find((d) => d) ?? 0;
  return out.sort((a, b) => by(a.at, b.at)).map(({ at: _at, ...r }) => r);
}

/** Where on a pan assembly: *PAN1 1L1*, *PAN1 way 3*, *PAN1* in its incomer's place. */
function seatSaid(project: Project, seat: PanSeat): string {
  const spec = panOf(project, seat.asm);
  return [panName(seat.asm), seat.pole ? (spec.poles === 1 ? `way ${seat.pole.way}` : wayName(spec, seat.pole.way, seat.pole.line, seat.rows ?? 1)) : ""].filter(Boolean).join(" ");
}

/** A device's tag, as its label reads: its schematic tag, its module's, or its own; nothing where it has none to print. */
function taggedAs(project: Project, it: GaItem): string {
  if (it.refs?.length || it.module) return gaItemName(project, it);
  return gaWords(project, it.tag);
}
function labelOf(project: Project, it: GaItem, els: Map<string, { e: Project["pages"][number]["elements"][number]; pg: Page }>): string {
  if (it.kind === "assembly") return "";
  if (it.module) return resolveFields(project.plant.find((x) => x.id === it.module)?.description ?? "", project).trim();
  const on = it.refs?.[0] ? els.get(it.refs[0]) : undefined;
  return on ? resolveFields(on.e.label ?? "", project, { page: on.pg }).replace(/\s*\n\s*/g, " ").trim() : gaWords(project, it.text);
}

/** A second label as it's drawn (v0.9 E286), on its surface, mm: its box, turned (`up`) on an upright run, its tag's size to fit. */
export interface SecondLabel {
  /** The device's layout item. */
  id: string;
  tag: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Turned to read along an upright run's lid. */
  up: boolean;
  /** On a run of trunking's lid, by its id; else on the plate above its device. */
  run?: string;
  /** Its tag's height, mm, fitted to it. */
  mm: number;
}
/** How deep a label is across, as drawn, and its tag at most, mm; how far it's kept in from a lid's edge. */
const LABEL = { t: 8, mm: 3.5, edge: 1.5 } as const;

/**
 * Where each device's second label goes on a surface (v0.9 E286), by *Second label*: on the lid of the run of trunking
 * above it, or with none above it, of the upright run to its left; or on the plate just above it. A run labels only what's
 * below it (an upright one what's to its right), a device counting as under one where its middle is, so a label on a lid
 * always means the device under it; one a device. On a level run it's centred over its device near the lid's edge
 * toward it; on an upright one turned to read along the lid, centred on the device beside it. Drawn no wider than its
 * device, its tag fitted: it shows a label goes there, not the size it's printed at. `none`: devices with no run.
 */
export function secondLabels(project: Project, page: Page): { placed: SecondLabel[]; none: string[] } {
  const rule = layoutRules(project).secondLabel;
  const placed: SecondLabel[] = [];
  const none: string[] = [];
  if (rule === "none" || !page.surface || !page.ga || page.ga.view === "door-front" || page.ga.view === "detail") return { placed, none };
  const seats = new Map(panSeats(project).map((s) => [s.it.id, s] as const));
  const items = page.gaItems ?? [];
  const runs = items.filter((x) => x.kind === "trunking");
  for (const it of items) {
    if ((it.kind !== "device" && it.kind !== "assembly") || it.part === "handle" || itemStrip(project, it) || seats.get(it.id)?.seat.pole) continue;
    const tag = it.kind === "assembly" ? panName(it) : taggedAs(project, it);
    if (!tag) continue;
    const [mx, my] = [it.x + it.w / 2, it.y + it.h / 2];
    const fit = (long: number, t: number) => {
      const w = Math.min(long, textWidth(tag, LABEL.mm) + 4);
      return { w, mm: Math.max(0.5, Math.min(LABEL.mm, t * 0.62, (w - 1.2) / Math.max(0.01, textWidth(tag, 1)))) };
    };
    if (rule === "backplate") {
      const f = fit(it.w, LABEL.t);
      placed.push({ id: it.id, tag, x: mx - f.w / 2, y: it.y - 2 - LABEL.t, w: f.w, h: LABEL.t, up: false, mm: f.mm });
      continue;
    }
    // A run labels a device only with nothing between them at its middle: two in a row, or one under another, would
    // have their labels on one spot, and a label on a lid means the device next to it.
    const clear = (between: (o: GaItem) => boolean) => !items.some((o) => o !== it && (o.kind === "device" || o.kind === "assembly") && o.part !== "handle" && between(o));
    const above = runs.filter((r) => !runsUp(r) && r.x <= mx && mx <= r.x + r.w && r.y + r.h <= it.y + 0.5).sort((a, b) => b.y + b.h - (a.y + a.h))[0];
    if (above && clear((o) => o.y >= above.y + above.h - 0.5 && o.y + o.h <= it.y + 0.5 && o.x <= mx && mx <= o.x + o.w)) {
      const t = Math.min(LABEL.t, above.h * 0.45);
      const f = fit(it.w, t);
      placed.push({ id: it.id, tag, x: mx - f.w / 2, y: above.y + above.h - LABEL.edge - t, w: f.w, h: t, up: false, run: above.id, mm: f.mm });
      continue;
    }
    const left = runs.filter((r) => runsUp(r) && r.y <= my && my <= r.y + r.h && r.x + r.w <= it.x + 0.5).sort((a, b) => b.x + b.w - (a.x + a.w))[0];
    if (left && clear((o) => o.x >= left.x + left.w - 0.5 && o.x + o.w <= it.x + 0.5 && o.y <= my && my <= o.y + o.h)) {
      const t = Math.min(LABEL.t, left.w * 0.45);
      const f = fit(it.h, t);
      placed.push({ id: it.id, tag, x: left.x + left.w - LABEL.edge - t, y: my - f.w / 2, w: t, h: f.w, up: true, run: left.id, mm: f.mm });
      continue;
    }
    none.push(it.id);
  }
  return { placed, none };
}

/** For a label printer's software: the tag alone in the first column. */
export const LABEL_COLS: [keyof DeviceLabel, string][] = [["tag", "Tag"], ["label", "Label"], ["where", "Where"], ["n", "Quantity"]];
