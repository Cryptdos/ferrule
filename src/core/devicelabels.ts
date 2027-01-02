/**
 * The labels a label printer makes for the panel's devices (v0.9 E253; one a device since v0.9 E345, or one on the device as
 * well where the panel's data says so, *Device labels*, v0.9 E950): an annotation of
 * its words, never matched to a stock item, **on the trunking above it**, still there when the device is changed; with
 * no trunking above it, on the surface it's fixed to, above it: the backplate, or for a door device the inside of the
 * door, beside its back. One list, read by *Schedules* and the build pack, and drawn where `labelPlaces` puts it. Not for
 * what has its own: a terminal strip has its markers and a label plate is one; nor for a breaker on a pan's ways
 * (v0.9 E286), which the pan's cover names by its way.
 */
import { resolveFields } from "./fields";
import { drawnGaItems, gaItemName, gaWords, overRail, railUnder, runsUp, uprightRailUnder } from "./ga";
import { textWidth } from "./textwidth";
import type { GaItem, Page, Project } from "./model";
import { panName, panOf, panParts, panSeats, wayName, type PanSeat } from "./pan";
import { BUILD_ORDER } from "./panel";
import { labelsOnDevices } from "./panelsays";
import { cutPieces } from "./schedules";
import { SHELF, isShelf, standUnder } from "./stands";
import { placedStrips, stripItem } from "./strips";

interface DeviceLabel {
  /** The layout item it's for. */
  id: string;
  tag: string;
  /** What it's called, as drawn: *AHU-01*. */
  label: string;
  /** Where it is: *Backplate, rail 2*, its rail by its number on the cut list, as the build pack has it. */
  where: string;
  /** How many: one (v0.9 E345), or two with one on the device itself (v0.9 E950; never a door device, which has its one inside the door). */
  n: number;
  /** A door device's, inside the door. */
  back?: true;
}

/** Every device's labels, in the order they're fitted: a surface at a time, a rail at a time, along it. */
export function deviceLabels(project: Project): DeviceLabel[] {
  const nos = new Map(cutPieces(project).map((c) => [c.id, c.no]));
  const seats = new Map(panSeats(project).map((s) => [s.it.id, s] as const));
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, { e, pg }] as const)));
  const rank = (pg: Page) => BUILD_ORDER.indexOf(pg.ga!.view as (typeof BUILD_ORDER)[number]);
  // Those with no run above them (v0.9 E345): theirs on the surface above them.
  const onPlate = new Set(project.pages.filter((pg) => pg.surface && pg.ga).flatMap((pg) => labelPlaces(project, pg).filter((l) => !l.run).map((l) => l.id)));
  const out: (DeviceLabel & { at: number[] })[] = [];
  const onIt = labelsOnDevices(project);
  project.pages
    .filter((pg) => pg.surface && pg.ga && pg.ga.view !== "detail")
    .forEach((pg, p) => {
      for (const it of pg.gaItems ?? []) {
        if ((it.kind !== "device" && it.kind !== "assembly") || it.part === "handle") continue;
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
          door ? "inside the door, above it" : seat ? seatSaid(project, seat.seat) : railNo ? `rail ${railNo}` : "",
        ].filter(Boolean).join(", ") + (door || !onPlate.has(it.id) ? "" : onShelf(pg, it) ? "; on its shelf's back, above it" : "; no trunking above it: on the backplate above it") + (onIt && !door ? "; and one on it" : "");
        out.push({ id: it.id, tag, label: labelOf(project, it, els), where, n: onIt && !door ? 2 : 1, ...(door ? { back: true as const } : {}), at: [door ? 99 : rank(pg), p, railNo ?? 0, ...(rail?.upright || !railNo ? [it.y, it.x] : [it.x, it.y])] });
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

/** A device's label as it's drawn (v0.9 E286, E345), on its surface, mm: its box, turned (`up`) on an upright run, its tag's size to fit. */
interface LabelPlace {
  /** The device's layout item. */
  id: string;
  tag: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Turned to read along an upright run's lid. */
  up: boolean;
  /** On a run of trunking's lid, by its id; else on the surface above its device. */
  run?: string;
  /** On the device itself (v0.9 E950): on its face, near its foot. */
  on?: true;
  /** Its tag's height, mm, fitted to it. */
  mm: number;
}
const onShelf = (page: Page, it: GaItem): boolean => ((under) => !!under && isShelf(under))(standUnder(page, it));
/** How deep a label is across, as drawn, and its tag at most, mm; how far it's kept in from a lid's edge. */
const LABEL = { t: 8, mm: 3.5, edge: 1.5 } as const;

/**
 * Where each device's label goes on a surface (v0.9 E345, over E286): on the lid of the run of trunking above it, or with
 * none above it, of the upright run to its left; with neither, on the surface just above it. A run labels only what's
 * below it (an upright one what's to its right), a device counting as under one where its middle is, so a label on a lid
 * always means the device under it; one a device. On a level run it's centred over its device near the lid's edge
 * toward it; on an upright one turned to read along the lid, centred on the device beside it. Drawn no wider than its
 * device, its tag fitted: it shows a label goes there, not the size it's printed at. On the door's inside, each door
 * device's above its back, as it's seen from inside.
 */
export function labelPlaces(project: Project, page: Page): LabelPlace[] {
  const placed: LabelPlace[] = [];
  if (!page.surface || !page.ga || page.ga.view === "door-front" || page.ga.view === "detail") return placed;
  const fitOf = (tag: string, long: number, t: number) => {
    const w = Math.min(long, textWidth(tag, LABEL.mm) + 4);
    return { w, mm: Math.max(0.5, Math.min(LABEL.mm, t * 0.62, (w - 1.2) / Math.max(0.01, textWidth(tag, 1)))) };
  };
  const above = (it: GaItem, tag: string) => {
    const f = fitOf(tag, it.w, LABEL.t);
    placed.push({ id: it.id, tag, x: it.x + it.w / 2 - f.w / 2, y: it.y - 2 - LABEL.t, w: f.w, h: LABEL.t, up: false, mm: f.mm });
  };
  if (page.ga.view === "door-back") {
    // The door's devices, seen from inside: each one's above its back.
    for (const d of drawnGaItems(project, page)) {
      const it = d.it;
      if (!d.back || it.kind !== "device" || it.part === "handle") continue;
      const tag = taggedAs(project, it);
      if (tag) above(it, tag);
    }
    return placed;
  }
  const seats = new Map(panSeats(project).map((s) => [s.it.id, s] as const));
  const items = page.gaItems ?? [];
  // What's between a run and a device: another device, a pan assembly or a terminal strip (v0.9 E931: strips aren't the
  // layout's items since v0.9 E397, so a device under one had its label on the run over it).
  const solid = [...items.filter((o) => (o.kind === "device" || o.kind === "assembly") && o.part !== "handle"), ...placedStrips(project, page).map(stripItem)];
  const runs = items.filter((x) => x.kind === "trunking");
  for (const it of items) {
    if ((it.kind !== "device" && it.kind !== "assembly") || it.part === "handle" || seats.get(it.id)?.seat.pole) continue;
    const tag = it.kind === "assembly" ? panName(it) : taggedAs(project, it);
    if (!tag) continue;
    // What stands on a shelf has its label on the shelf's back, above it (v0.9 E931).
    if (onShelf(page, it)) {
      above(it, tag);
      continue;
    }
    const [mx, my] = [it.x + it.w / 2, it.y + it.h / 2];
    // A run labels a device only with nothing between them at its middle: two in a row, or one under another, would
    // have their labels on one spot, and a label on a lid means the device next to it.
    const clear = (between: (o: GaItem) => boolean) => !solid.some((o) => o !== it && between(o));
    const over = runs.filter((r) => !runsUp(r) && r.x <= mx && mx <= r.x + r.w && r.y + r.h <= it.y + 0.5).sort((a, b) => b.y + b.h - (a.y + a.h))[0];
    if (over && clear((o) => o.y >= over.y + over.h - 0.5 && o.y + o.h <= it.y + 0.5 && o.x <= mx && mx <= o.x + o.w)) {
      const t = Math.min(LABEL.t, over.h * 0.45);
      const f = fitOf(tag, it.w, t);
      placed.push({ id: it.id, tag, x: mx - f.w / 2, y: over.y + over.h - LABEL.edge - t, w: f.w, h: t, up: false, run: over.id, mm: f.mm });
      continue;
    }
    const left = runs.filter((r) => runsUp(r) && r.y <= my && my <= r.y + r.h && r.x + r.w <= it.x + 0.5).sort((a, b) => b.x + b.w - (a.x + a.w))[0];
    if (left && clear((o) => o.x >= left.x + left.w - 0.5 && o.x + o.w <= it.x + 0.5 && o.y <= my && my <= o.y + o.h)) {
      const t = Math.min(LABEL.t, left.w * 0.45);
      const f = fitOf(tag, it.h, t);
      placed.push({ id: it.id, tag, x: left.x + left.w - LABEL.edge - t, y: my - f.w / 2, w: t, h: f.w, up: true, run: left.id, mm: f.mm });
      continue;
    }
    // No trunking: on the surface it's fixed to, above it.
    above(it, tag);
  }
  // And one on each, where the panel has them (v0.9 E950): near its foot, clear of its middle, where it says what it is.
  if (labelsOnDevices(project)) for (const q of [...placed]) {
    const it = items.find((x) => x.id === q.id)!;
    // Where what's on it leaves it seen: a shelf's on its lip, at its left, and a pan assembly's over its ways.
    const clear = isShelf(it) ? { at: it.h - SHELF.lip, deep: SHELF.lip, left: 5 } : it.kind === "assembly" ? { at: 0, deep: panParts(panOf(project, it), it.w, it.h).cover.y } : undefined;
    if (clear) {
      const t = Math.min(LABEL.t, clear.deep * 0.6);
      const f = fitOf(q.tag, it.w / 3, t);
      placed.push({ id: it.id, tag: q.tag, x: it.x + (clear.left ?? (it.w - f.w) / 2), y: it.y + clear.at + (clear.deep - t) / 2, w: f.w, h: t, up: false, mm: f.mm, on: true });
      continue;
    }
    const turned = !!it.upright;
    const [long, deep] = turned ? [it.h, it.w] : [it.w, it.h];
    const t = Math.min(LABEL.t, deep * 0.14);
    const f = fitOf(q.tag, long - 1, t);
    // An upright one's foot is at its right, its top at its left.
    placed.push({ id: it.id, tag: q.tag, ...(turned ? { x: it.x + deep * 0.84 - t, y: it.y + it.h / 2 - f.w / 2, w: t, h: f.w } : { x: it.x + it.w / 2 - f.w / 2, y: it.y + deep * 0.84 - t, w: f.w, h: t }), up: turned, mm: f.mm, on: true });
  }
  return placed;
}

/** For a label printer's software: the tag alone in the first column. */
export const LABEL_COLS: [keyof DeviceLabel, string][] = [["tag", "Tag"], ["label", "Label"], ["where", "Where"], ["n", "Quantity"]];
