/**
 * The set as a schedule (E824, asked for 31 Dec 2026, 08:26: "a whole say 35-sheet document, you can scaffold it in a
 * table"): a row a sheet, in the set's order. What each cell says, takes and sets; and rows typed or pasted, each a sheet.
 * A panel's surfaces aren't sheets of the set (v0.9 E1), so they're not in it.
 */
import { resolveFields } from "./fields";
import type { Page, PlantItem, Project } from "./model";
import { OpError, addPage, deletePage, duplicatePage, movePage, renamePage, setBoundary, setPageType } from "./ops";
import { benchOf, requireSymbol } from "./symbols";
import { displayTag } from "./tags";

export type ShCol = "title" | "type" | "boundary" | "holds";
export const SHEET_COLS: { key: ShCol; label: string; w: number; drop?: true; /** Its words take short codes. */ codes?: true }[] = [
  { key: "title", label: "Title", w: 380, codes: true },
  { key: "type", label: "Type", w: 110, drop: true },
  { key: "boundary", label: "Panel boundary", w: 116 },
  { key: "holds", label: "What's on it", w: 540 },
];
export const SHEET_TYPES = [
  { text: "Schematic", says: "parts and wires are drafted on it" },
  { text: "Layout", says: "notes and tables, and views and details of the panel" },
];

export const sheetsOf = (project: Project): Page[] => project.pages.filter((p) => !p.surface);
/** How many things are on it, as its deleting asks. */
export const itemsOn = (page: Page): number => page.elements.length + (page.gaItems?.length ?? 0);

/**
 * What's on a sheet, read from the drawing: its plant and modules by their tags, across the sheet; the panel's surfaces a
 * layout shows; its tables by name; then how many other parts, or, with nothing else, how many notes.
 */
export function sheetHolds(project: Project, page: Page): string {
  const across = [...page.elements].sort((a, b) => a.pos[0] - b.pos[0] || a.pos[1] - b.pos[1]);
  const draft = across.filter((e) => benchOf(e) !== "annotate");
  const plant = draft.filter((e) => e.symbol === "plant-view").map((e) => displayTag(e, project));
  const views = (page.gaItems ?? []).map((i) => (i.surface ? (project.pages.find((p) => p.id === i.surface)?.title ?? "") : ""));
  const notes = across.filter((e) => ["text", "box"].includes(e.symbol)).length;
  // Its tables and pictures (v0.9 E781): an arrow, a highlight or a resistor drawn beside a wire isn't what a sheet's for.
  const tables = across.filter((e) => e.symbol === "image" || requireSymbol(e.symbol).group === "Tables").map((e) => requireSymbol(e.symbol).name);
  // What joins parts, or feeds them, isn't counted as one: a sheet of plant and its terminals is its plant's.
  const parts = draft.filter((e) => !["plant-view", "junction", "rail", "busbar", "terminal", "link", "screen"].includes(e.symbol)).length;
  const names = [...new Set([...plant, ...views, ...tables].filter(Boolean))];
  const more = parts ? `${parts} ${names.length ? "other " : ""}part${parts === 1 ? "" : "s"}` : !names.length && notes ? `${notes} note${notes === 1 ? "" : "s"}` : "";
  const other = !names.length && !more && itemsOn(page) ? `${itemsOn(page)} item${itemsOn(page) === 1 ? "" : "s"}` : "";
  return [names.join(", "), more, other].filter(Boolean).join(" · ");
}

/** What a cell says. A title says what its fields come to; it's edited as it's kept. */
export function sheetText(project: Project, page: Page, col: ShCol): string {
  switch (col) {
    case "title":
      return resolveFields(page.title, project);
    case "type":
      return page.ga ? "Layout" : "Schematic";
    case "boundary":
      return page.ga ? "" : page.boundaryY !== null ? "Yes" : "No";
    case "holds":
      return sheetHolds(project, page);
  }
}

/** A type as it's typed: its name, or the start of it. */
export function readSheetType(typed: string): "schematic" | "layout" | undefined {
  const t = typed.trim().toLowerCase();
  return t ? (["schematic", "layout"] as const).find((x) => x.startsWith(t)) : undefined;
}
const yes = (v: string) => /^(yes|y|1|true|✓)$/i.test(v.trim());
/** Where a boundary goes to start with, as a sheet's settings put it. */
const BOUNDARY_Y = 88;

/** One cell set, by its words; refused (an `OpError`) where they say nothing it knows, or the sheet can't be that. */
export function setSheetCell(project: Project, id: string, col: ShCol, typed: string): void {
  const page = sheetsOf(project).find((p) => p.id === id);
  if (!page) return;
  switch (col) {
    case "title":
      return renamePage(project, id, typed);
    case "type": {
      const type = readSheetType(typed);
      if (!type) throw new OpError(`${typed.trim() || "Nothing"} isn't a type of sheet: Schematic or Layout`);
      return setPageType(project, id, type);
    }
    case "boundary":
      if (page.ga) throw new OpError(`Sheet ${page.number} is a layout sheet: a panel boundary is a schematic's`);
      if (yes(typed) !== (page.boundaryY !== null)) setBoundary(project, id, yes(typed) ? BOUNDARY_Y : null);
      return;
    default:
      throw new OpError("What's on a sheet is read from the drawing");
  }
}

/** A sheet with nothing on it and no title of its own: a new project's one, *Sheet 1*, which the first of a set laid out takes. */
const blank = (page: Page): boolean => /^(Sheet 1)?$/.test(page.title) && !itemsOn(page) && !page.segments.length && !page.sections.length && !page.ga;

/**
 * Rows typed or pasted, each a sheet: put in after `after` (`first`, before them all), else at the end of the set. A new
 * project's one blank sheet is the first of a set pasted. A line with no title is a sheet with none yet; what a sheet can't be told is said by `left`.
 */
export function addSheets(project: Project, lines: Partial<Record<ShCol, string>>[], after?: string): { made: string[]; left: string[] } {
  const out = { made: [] as string[], left: [] as string[] };
  const only = sheetsOf(project);
  let at = after === "first" ? undefined : after;
  let use = !after && lines.length > 1 && only.length === 1 && blank(only[0]!) ? only[0] : undefined;
  for (const l of lines) {
    const page: Page = use ?? addPage(project, "", at);
    if (after === "first" && !out.made.length) movePage(project, page.id, 0);
    use = undefined;
    out.made.push(page.id);
    at = page.id;
    for (const c of ["title", "type", "boundary"] as const) {
      if (!l[c]?.trim()) continue;
      try {
        // A boundary said of a layout is what a schedule's other column has, not a mistake.
        if (c === "boundary" && page.ga) continue;
        setSheetCell(project, page.id, c, l[c]!);
      } catch (e) {
        if (!(e instanceof OpError)) throw e;
        out.left.push(`Sheet ${page.number}: ${e.message}`);
      }
    }
  }
  return out;
}

/** Sheets put before another, or at the end, in the order they're in. */
export function moveSheets(project: Project, ids: readonly string[], before: string | null): void {
  const order = sheetsOf(project).map((p) => p.id);
  const mine = order.filter((id) => ids.includes(id));
  const rest = order.filter((id) => !ids.includes(id));
  // Before one of themselves is before the next that isn't.
  const to = before === null ? undefined : ids.includes(before) ? order.slice(order.indexOf(before)).find((id) => !ids.includes(id)) : before;
  const i = to === undefined ? rest.length : rest.indexOf(to);
  [...rest.slice(0, i), ...mine, ...rest.slice(i)].forEach((id, n) => {
    if (sheetsOf(project)[n]!.id !== id) movePage(project, id, n);
  });
}
/** Those picked up or down past the next one that isn't. */
export function stepSheets(project: Project, ids: readonly string[], dir: -1 | 1): void {
  const order = sheetsOf(project).map((p) => p.id);
  const at = order.flatMap((id, i) => (ids.includes(id) ? [i] : []));
  if (!at.length) return;
  if (dir < 0) {
    if (at[0]! > 0) moveSheets(project, ids, order[at[0]! - 1]!);
  } else if (at[at.length - 1]! < order.length - 1) moveSheets(project, ids, order[at[at.length - 1]! + 2] ?? null);
}
/** A copy of each with what's on it, after the last of them; the plant left out, as it's drawn already, in `left`. */
export function copySheets(project: Project, ids: readonly string[], left: PlantItem[] = []): string[] {
  const mine = sheetsOf(project).filter((p) => ids.includes(p.id));
  const last = mine[mine.length - 1];
  if (!last) return [];
  const order = sheetsOf(project).map((p) => p.id);
  const next = order[order.indexOf(last.id) + 1] ?? null;
  const made = mine.map((p) => duplicatePage(project, p.id, left).id);
  moveSheets(project, made, next);
  return made;
}
/** Sheets deleted, never the last one. */
export function dropSheets(project: Project, ids: readonly string[]): void {
  for (const id of ids) deletePage(project, id);
}

/** Its CSV's columns, and its rows: the sheet's number first. */
export const SHEET_CSV: [string, string][] = [["sheet", "Sheet"], ...SHEET_COLS.map((c): [string, string] => [c.key, c.label])];
export const sheetCsvRows = (project: Project): Record<string, string>[] =>
  sheetsOf(project).map((p) => ({ sheet: String(p.number), ...Object.fromEntries(SHEET_COLS.map((c) => [c.key, sheetText(project, p, c.key)])) }));
