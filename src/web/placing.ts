/**
 * Placing a view of plant or a module (design-v0.4 §8): Draft draws what
 * Design lists, so placing always happens in Draft, on a schematic sheet,
 * with the tag, pins and channel labels from the data.
 */
import type { PlantItem } from "../core/model";
import { freeSections, plantDrawnOnce, sectionTerminals, viewsOf } from "../core/modules";
import { moduleParam, plantPinsParam } from "../core/ops";
import type { Editor } from "./editor.svelte";
import { findRun, runBlockParams, runSheets } from "../core/runs";

export function startPlacing(editor: Editor, item: PlantItem): boolean {
  if (!item.terminals.length) {
    editor.flash(`${item.tag || "It"} has no terminals yet: give it terminals first`);
    return false;
  }
  // Plant is drawn once (v0.8 E88), a section at a time (E112): a further view shows the section not yet drawn.
  const free = item.module ? [] : freeSections(editor.project, item);
  if (!item.module && !free.length) {
    editor.flash(plantDrawnOnce(editor.project, item));
    return false;
  }
  const shows = !item.module && viewsOf(editor.project, item.id).length && free.length === 1 ? free[0] : undefined;
  if (editor.mode !== "draft") editor.mode = "draft";
  if (editor.page.ga || editor.page.spare) {
    // The nearest schematic sheet: the first one after this, else before.
    const pages = editor.project.pages;
    const i = editor.pageIndex;
    const next = [...pages.slice(i + 1), ...pages.slice(0, i).reverse()].find((pg) => !pg.ga && !pg.spare);
    if (!next) {
      editor.flash("There's no schematic sheet to place it on: add one first");
      return false;
    }
    editor.setPage(next.id);
  }
  editor.tool = "place";
  editor.placeSymbol = "plant-view";
  editor.placeParams = {
    plant: item.id,
    show: (item.module ? item.terminals : sectionTerminals(item, shows ? [shows] : ["power", "controls"])).join(","),
    terms: item.terminals.join(","),
    pdesc: item.description,
    pinfo: item.info ?? "",
    ppins: plantPinsParam(item, editor.project),
    pbo: item.power === "others",
    ...(shows ? { shows } : {}),
    ...(item.module ? { pmod: moduleParam(item, editor.project) } : {}),
  };
  editor.flash(`Click on the sheet to place ${item.tag || "it"}${item.module ? ", at the top" : ""}`);
  return true;
}

/** Placing a run's block (v0.8 E295): once, on a schematic sheet in Draft, its terminals as its network and run say. */
export function startPlacingRun(editor: Editor, runId: string): boolean {
  const f = findRun(editor.project, runId);
  if (!f) return false;
  const where = runSheets(editor.project, runId);
  if (where.length) {
    editor.flash(`${f.run.name} is drawn already, on sheet ${where[0]}`);
    return false;
  }
  if (editor.mode !== "draft") editor.mode = "draft";
  if (editor.page.ga || editor.page.spare) {
    const pages = editor.project.pages;
    const i = editor.pageIndex;
    const next = [...pages.slice(i + 1), ...pages.slice(0, i).reverse()].find((pg) => !pg.ga && !pg.spare);
    if (!next) {
      editor.flash("There's no schematic sheet to place it on: add one first");
      return false;
    }
    editor.setPage(next.id);
  }
  editor.tool = "place";
  editor.placeSymbol = "run";
  editor.placeParams = runBlockParams(editor.project, runId);
  editor.flash(`Click on the sheet to place ${f.run.name}'s block`);
  return true;
}
