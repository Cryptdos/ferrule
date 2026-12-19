/**
 * The labels a label printer makes for the panel's devices (v0.9 E253): one on each device and, unless the panel's rule
 * says none, one beside it that's still there when the device is changed. One list, read by *Schedules* and the build pack.
 * Not for what has its own: a terminal strip has its markers, a label plate is one, and a door device's legend or plate
 * says it at the front, so it has one on its back.
 */
import { resolveFields } from "./fields";
import { gaItemName, gaWords, itemStrip, layoutRules, overRail, railUnder, uprightRailUnder } from "./ga";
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
        const rail = door ? undefined : (overRail(pg, it) ?? (it.upright ? uprightRailUnder(pg, it) : railUnder(pg, it)));
        const railNo = rail && nos.get(rail.id);
        const where = [
          pg.title,
          door ? "on its back" : seat ? seatSaid(project, seat.seat) : railNo ? `rail ${railNo}` : "",
        ].filter(Boolean).join(", ");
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

/** For a label printer's software: the tag alone in the first column. */
export const LABEL_COLS: [keyof DeviceLabel, string][] = [["tag", "Tag"], ["label", "Label"], ["where", "Where"], ["n", "Quantity"]];
