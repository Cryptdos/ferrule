/**
 * A label plate shown on a sheet (v0.9 E926, ruled 1 Jan 2027, 09:31): an annotation that names one of the panel's plates
 * and holds how wide it's drawn, any size, its shape the plate's own (17:09: it's drawing, not layout, so it's to no scale).
 * It's that plate, not another: read from the panel each time it's drawn, so the bill, the pack, the plates' export and
 * Check's counts, which read the panel, have it once; and it goes with its plate.
 */
import { resolveFields } from "./fields";
import { plateTag, surfaceName } from "./ga";
import { TEXT_MM, UNIT_MM, type Vec } from "./geometry";
import type { Element, GaItem, Page, Project } from "./model";
import { natural } from "./plantsort";
import { plateLineSizes } from "./plates";

export const SHOWN_PLATE = "plate-shown";

/** One of the panel's label plates by its id, and the surface it's on. */
export function panelPlate(project: Project, id: unknown): { page: Page; it: GaItem } | undefined {
  if (typeof id !== "string" || !id) return undefined;
  for (const page of project.pages) {
    const it = page.ga ? page.gaItems?.find((x) => x.id === id && x.kind === "label") : undefined;
    if (it) return { page, it };
  }
  return undefined;
}

/** The plate an annotation shows. */
export const shownPlate = (project: Project, el: Pick<Element, "symbol" | "params">): { page: Page; it: GaItem } | undefined => (el.symbol === SHOWN_PLATE ? panelPlate(project, el.params.plate) : undefined);

/** How wide one starts, in units: its words the size a part's tag is, whatever size they're engraved; no wider than a third of the sheet. */
export const shownStart = (it: Pick<GaItem, "w" | "textMm" | "text2Mm">): number => Math.max(8, Math.min(50, Math.round((it.w * TEXT_MM.tag) / plateLineSizes(it, 1)[0]! / UNIT_MM)));

/** How wide it is with its corner dragged (17:09), in whole units: along its own diagonal, to where the pointer's nearest it, so its shape's kept. */
export function shownWidth([w, h]: Vec, [dx, dy]: Vec): number {
  return Math.max(4, Math.min(140, Math.round((w * ((w + dx) * w + (h + dy) * h)) / (w * w + h * h))));
}

/** Its words on one line, its fields filled in. */
export const plateWords = (project: Project, page: Page, it: GaItem): string => (resolveFields(it.text || "", project, { page }) || "").split(/\s*\n\s*/).filter(Boolean).join(" ");

/** A plate as it's listed to be shown: its tag, its words, where it is, its size in mm, and the sheets it's shown on already. */
export interface PlateChoice {
  id: string;
  tag: string;
  words: string;
  where: string;
  w: number;
  h: number;
  on: number[];
}

/** The panel's label plates, in order of their tags (*Label plate…*). */
export function plateChoices(project: Project): PlateChoice[] {
  const on = new Map<string, Set<number>>();
  for (const pg of project.pages) for (const el of pg.elements) if (el.symbol === SHOWN_PLATE) on.set(String(el.params.plate), (on.get(String(el.params.plate)) ?? new Set()).add(pg.number));
  return project.pages
    .filter((pg) => pg.ga)
    .flatMap((pg) => (pg.gaItems ?? []).filter((it) => it.kind === "label").map((it): PlateChoice => ({ id: it.id, tag: plateTag(it), words: plateWords(project, pg, it), where: surfaceName(project, pg) || pg.title, w: it.w, h: it.h, on: [...(on.get(it.id) ?? [])].sort((a, b) => a - b) })))
    .sort((a, b) => natural(a.tag, b.tag));
}

/** Those whose plate has gone go with it, as a detail's frame goes with its detail. Whether any did. */
export function dropGonePlates(project: Project): boolean {
  let gone = false;
  for (const pg of project.pages) {
    if (!pg.elements.some((el) => el.symbol === SHOWN_PLATE && !shownPlate(project, el))) continue;
    pg.elements = pg.elements.filter((el) => el.symbol !== SHOWN_PLATE || !!shownPlate(project, el));
    gone = true;
  }
  return gone;
}
