/**
 * Placing a view of plant or a module (design-v0.4 §8): Draft draws what
 * Design lists, so placing always happens in Draft, on a schematic sheet,
 * with the tag, pins and channel labels from the data.
 */
import type { PlantItem } from "../core/model";
import { freeSections, inPieces, moduleDrawn, plantDrawnOnce, pointsLeft, SECTION_NAMES, sectionLeft } from "../core/modules";
import { viewToPlace } from "../core/ops";
import type { Editor } from "./editor.svelte";
import { blockParams, blockSheets, siteBlock, siteParams, findGroup } from "../core/runs";

/**
 * Draft, on a schematic sheet, to place on (v0.9 E382: written once for a plant's view and a network's block): from a
 * layout, the nearest schematic sheet, the first one after it, else before. False, said, where there's none.
 */
function toSchematic(editor: Editor): boolean {
  if (editor.mode !== "draft") editor.mode = "draft";
  if (editor.page.ga) {
    const pages = editor.project.pages;
    const i = editor.pageIndex;
    const next = [...pages.slice(i + 1), ...pages.slice(0, i).reverse()].find((pg) => !pg.ga);
    if (!next) {
      editor.flash("There's no schematic sheet to place it on: add one first");
      return false;
    }
    editor.setPage(next.id);
  }
  return true;
}

/** Nothing's placed while Simulate's on (v0.9 E204): the sheets aren't edited. Says so, and whether it's so. */
function heldBySimulate(editor: Editor): boolean {
  if (editor.simulating) editor.flash("Simulate is on: turn it off to place something on a sheet");
  return editor.simulating;
}

/** `points`, of a plant, those to draw here (E743): the rest stay To draw's. None said, all that's left of it. */
export function startPlacing(editor: Editor, item: PlantItem, points?: readonly string[]): boolean {
  if (heldBySimulate(editor)) return false;
  if (!item.terminals.length) {
    editor.flash(`${item.tag || "It"} has no terminals yet: give it terminals first`);
    return false;
  }
  // Plant is drawn once (v0.8 E88), a section at a time (E112), and a module until every channel is on a sheet (v0.9 E227).
  if (item.module ? moduleDrawn(editor.project, item) : !freeSections(editor.project, item).length) {
    editor.flash(plantDrawnOnce(editor.project, item));
    return false;
  }
  const left = item.module ? [] : pointsLeft(editor.project, item).map((q) => q.name).filter((n) => !points || points.includes(n));
  if (points && !left.length) {
    editor.flash(plantDrawnOnce(editor.project, item));
    return false;
  }
  const some = !item.module && (inPieces(editor.project, item) || (!!points && left.length < (item.points ?? []).filter((q) => q.pins.length).length));
  const section = sectionLeft(editor.project, item);
  const shows = some ? left.join(", ") : section ? SECTION_NAMES[section] : "";
  if (!toSchematic(editor)) return false;
  editor.tool = "place";
  editor.placeSymbol = "plant-view";
  // What follows the pointer is what lands, always (v0.9 E227): a view made as it would be, on a copy.
  editor.placeParams = viewToPlace(editor.project, editor.pageId, item.id, points);
  editor.placePoints = points ?? null;
  editor.afterPlaced = null;
  editor.flash(`Click on the sheet to place ${item.tag || "it"}${shows ? `'s ${shows}` : ""}${item.module ? ", at the top" : ""}`);
  return true;
}

/** Placing the site's LAN (E772): once, on a schematic sheet in Draft, a socket for each of its uplinks. */
export function startPlacingSite(editor: Editor, netId: string): boolean {
  const net = editor.project.networks?.find((n) => n.id === netId);
  if (!net || heldBySimulate(editor)) return false;
  const on = siteBlock(editor.project, netId);
  if (on) {
    editor.flash(`${net.name} is drawn already, on sheet ${on.n}`);
    return false;
  }
  if (!toSchematic(editor)) return false;
  editor.tool = "place";
  editor.placeSymbol = "sitelan";
  editor.placeParams = siteParams(net);
  editor.flash(`Click on the sheet to place ${net.name}`);
  return true;
}

/** Placing a network's *Networked Devices* block (v0.8 E295, E299): once, on a schematic sheet in Draft, its terminals as its network says. */
export function startPlacingSets(editor: Editor, groupId: string): boolean {
  const f = findGroup(editor.project, groupId);
  if (!f || heldBySimulate(editor)) return false;
  const where = blockSheets(editor.project, groupId);
  if (where.length) {
    editor.flash(`${f.net.name}'s Networked Devices are drawn already, on sheet ${where[0]}`);
    return false;
  }
  if (!toSchematic(editor)) return false;
  editor.tool = "place";
  editor.placeSymbol = "run";
  editor.placeParams = blockParams(editor.project, groupId);
  editor.flash(`Click on the sheet to place ${f.net.name}'s Networked Devices`);
  return true;
}
