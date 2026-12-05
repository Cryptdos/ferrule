/**
 * Element links and cross-references (DESIGN.md §8).
 *
 * A coil is a *master*; the contacts it drives are its *slaves*. Links are
 * stored on both sides (`links`) and kept in step by the link operations.
 * A slave takes its tag from its coil, shows where the coil is, and the
 * coil shows a table of its contacts and where they are. Off-page arrows
 * link in pairs and show where the other one is.
 */
import { columnOf, lineUnits, textUnits, type Rect, type Vec } from "./geometry";
import type { Element, Page, Project } from "./model";
import { locatedById } from "./elementindex";
import { collisionSuffix } from "./numbering";
import { coilType, contactKind, contactMarkMap, isolatorAux, isTimerCoil, type CoilType, type Prim } from "./symbols";

export const MASTER_SYMBOLS = new Set(["coil"]);
const SLAVE_SYMBOLS = new Set(["contact"]);

export function isMaster(el: Element): boolean {
  return MASTER_SYMBOLS.has(el.symbol);
}

/** Contacts, and the main contacts of a contactor, can be driven by a coil. */
export function isSlave(el: Element): boolean {
  return SLAVE_SYMBOLS.has(el.symbol) || (el.symbol === "isolator" && el.params.function === "contactor");
}

export interface Located {
  el: Element;
  page: Page;
}

/** Find an element anywhere in the project. */
export function locate(project: Project, id: string): Located | null {
  return locatedById(project, id);
}

/** Sheet-column address of a point, e.g. "10-16". */
/**
 * Where something is: sheet-column, e.g. 8-34. Seen from the same sheet
 * just the column, e.g. 34, as on a manufacturer's drawing.
 */
/** Sheet-column, e.g. 11-06: always in full, on the same sheet too (testing note 21). */
export function address(page: Page, pos: Vec, _from?: Page | null): string {
  return `${page.number}-${columnOf(pos[0])}`;
}

/**
 * A link end's place (v0.6 E26): sheet, column and a letter, as a tag's is
 * (NU-4). The highest link end in a column keeps the plain place; the ones
 * below it, working down, get A, B, C. Only link ends count. Worked out live.
 */
export function linkPlace(page: Page, el: Element): string {
  const col = columnOf(el.pos[0]);
  const inColumn = page.elements
    .filter((e) => e.symbol === "link" && columnOf(e.pos[0]) === col)
    .sort((a, b) => a.pos[1] - b.pos[1] || a.pos[0] - b.pos[0] || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return address(page, el.pos) + collisionSuffix(Math.max(0, inColumn.findIndex((e) => e.id === el.id)));
}

export function masterOf(project: Project, el: Element): Located | null {
  if (!isSlave(el)) return null;
  for (const id of el.links) {
    const m = locate(project, id);
    if (m && isMaster(m.el)) return m;
  }
  return null;
}

export function slavesOf(project: Project, el: Element): Located[] {
  if (!isMaster(el)) return [];
  const out: Located[] = [];
  for (const id of el.links) {
    const s = locate(project, id);
    if (s && isSlave(s.el)) out.push(s);
  }
  // In drawing order: by sheet, then column, then down the page.
  return out.sort(
    (a, b) =>
      a.page.number - b.page.number || columnOf(a.el.pos[0]) - columnOf(b.el.pos[0]) || a.el.pos[1] - b.el.pos[1],
  );
}

/** The other arrow of an off-page pair. */
export function partnerOf(project: Project, el: Element): Located | null {
  if (el.symbol !== "link") return null;
  for (const id of el.links) {
    const p = locate(project, id);
    if (p && p.el.symbol === "link") return p;
  }
  return null;
}

/** How a contact is described in a coil's contact table. */
export function contactType(el: Element): string {
  switch (el.symbol) {
    case "contact":
      return contactKind(el).toUpperCase();
    case "isolator":
      return "Main";
    default:
      return "";
  }
}

/**
 * Is this contact timed by its coil? Linked to a timer coil and not ticked
 * Instantaneous: it switches with the timer's function and shows the delay mark.
 */
export function isTimed(project: Project, el: Element): boolean {
  if (!SLAVE_SYMBOLS.has(el.symbol) || el.params.instant === true) return false;
  const m = masterOf(project, el)?.el;
  return !!m && isTimerCoil(m);
}

/**
 * Printed terminal marks of a contact, e.g. "21-24"; a timed one "15-18". Draft numbers its pole; its
 * coil's type numbers the rest (v0.8 E75, `contactMarkMap`); a device doesn't change them (v0.5 A70).
 */
export function contactMarks(el: Element, coil?: CoilType, timed = false): string {
  if (el.symbol === "isolator") {
    const n = typeof el.params.poles === "number" ? el.params.poles : 3;
    return `1-${2 * n}`;
  }
  if (el.symbol !== "contact") return "";
  const m = contactMarkMap(el, coil, timed);
  if (contactKind(el) === "co") return `${m["11"]}-${m["12"]}/${m["14"]}`;
  const [a, b] = Object.values(m);
  return `${a}-${b}`;
}

/** A contact's marks as its coil has them in the project (v0.8 E75). */
export function contactMarksIn(project: Project, el: Element): string {
  const m = masterOf(project, el)?.el;
  return contactMarks(el, m?.symbol === "coil" ? coilType(m) : undefined, isTimed(project, el));
}

/** The mark printed beside one of a contact's terminals, as its coil has it (v0.8 E83); undefined for anything else. */
export function contactMarkAt(project: Project, el: Element, terminal: string): string | undefined {
  if (el.symbol !== "contact") return undefined;
  const m = masterOf(project, el)?.el;
  return contactMarkMap(el, m?.symbol === "coil" ? coilType(m) : undefined, isTimed(project, el))[terminal];
}

/** Rows of a coil's contact table: type, marks, where. A contactor's auxiliary contacts get a row each. */
export function contactTable(project: Project, el: Element): [string, string, string][] {
  return contactRows(project, el).map((r) => r.row);
}

/** The same rows, each with the contact it describes. */
export function contactRows(project: Project, el: Element): { row: [string, string, string]; id: string }[] {
  const here = locate(project, el.id)?.page;
  return slavesOf(project, el).flatMap((s) => {
    const where = address(s.page, s.el.pos, here);
    const rows: { row: [string, string, string]; id: string }[] = [
      { row: [contactType(s.el), contactMarksIn(project, s.el), where], id: s.el.id },
    ];
    if (s.el.symbol === "isolator") {
      for (const a of isolatorAux(s.el)) rows.push({ row: [a.nc ? "NC" : "NO", `${a.a}-${a.b}`, where], id: s.el.id });
    }
    return rows;
  });
}

/** Which row of a contact table a point (relative to the table's corner) is on, or -1. */
export function contactTableRowAt(rows: number, local: Vec): number {
  if (local[0] < 0 || local[0] > TABLE_W || local[1] < 0) return -1;
  const i = Math.floor((local[1] - 0.15) / TABLE_ROW);
  return i >= 0 && i < rows ? i : local[1] < 0.4 ? 0 : -1;
}

/**
 * Where a double-click on an element takes you: a contact to its coil, a link
 * end to its partner. A coil or timer goes nowhere (v0.8 E97): its contact
 * table follows it, a row at a time, and in Simulate a click flags it.
 */
export function linkedTarget(project: Project, el: Element): string | null {
  const m = masterOf(project, el);
  if (m) return m.el.id;
  const p = partnerOf(project, el);
  return p ? p.el.id : null;
}

/** The cross-reference shown under an element's tag. */
export function xrefText(project: Project, el: Element, masterTag: string): string {
  const here = locate(project, el.id)?.page;
  if (el.symbol === "link") {
    // In brackets: brackets always mean a place, a bare number a wire (v0.3 §2).
    const p = partnerOf(project, el);
    // An arrow shows its partner's place; there's nothing to type (design-wire-numbering §3).
    const ref = p ? linkPlace(p.page, p.el) : "";
    return ref ? `(${ref})` : "";
  }
  const m = masterOf(project, el);
  if (m) {
    const where = address(m.page, m.el.pos, here);
    // With position-based tags the coil's tag already says where it is.
    return masterTag.endsWith(where) ? "" : `/${where}`;
  }
  return "";
}

// Contact table layout, in grid units, sized for its text (the `detail` style).
const TABLE_TEXT = textUnits("detail");
const TABLE_ROW = TABLE_TEXT * 1.3;
const TABLE_W = TABLE_TEXT * 8.2;
/** Where the marks column ends and the address column starts. */
const TABLE_SEP = TABLE_TEXT * 5.1;

/**
 * Where a coil's contact table sits, relative to the coil, or wherever it
 * has been dragged to (params xrefDx/xrefDy). By default it's to the right
 * of the coil's wire, ending just above the coil: clear of the coil's own
 * wires and of a coil on the next rung at the same height, and narrow
 * enough to sit between rungs 5 columns apart.
 */
export function contactTableAt(el: Element, body: Rect, rows: number): Vec {
  const dx = typeof el.params.xrefDx === "number" ? el.params.xrefDx : Math.max(1.9, body.x + body.w + 0.3);
  const dy = typeof el.params.xrefDy === "number" ? el.params.xrefDy : body.y - 0.2 - (rows * TABLE_ROW + 0.4);
  return [dx, dy];
}

/** The table's outline, relative to the coil, for picking it up: the coil's tag above it included. */
export function contactTableRect(rows: number, at: Vec): Rect {
  return { x: at[0], y: at[1] - TABLE_ROW, w: TABLE_W, h: (rows + 1) * TABLE_ROW + 0.4 };
}

/** The contact table drawn beside a coil, one row per contact, in the coil's coordinates. */
export function contactTablePrims(rows: [string, string, string][], at: Vec, coilTag = ""): Prim[] {
  if (!rows.length) return [];
  const [x0, top] = at;
  const sep = x0 + TABLE_SEP;
  const out: Prim[] = [
    // The coil's tag over the table, so a table moved away from its coil still says whose it is (29).
    ...(coilTag ? [{ t: "text", at: [x0 + TABLE_W / 2, top - 0.3], text: coilTag, size: TABLE_TEXT, anchor: "middle", role: "xref" } as Prim] : []),
    { t: "line", pts: [[x0, top], [x0 + TABLE_W, top]], w: lineUnits("thin") },
    { t: "line", pts: [[sep, top], [sep, top + rows.length * TABLE_ROW + 0.3]], w: lineUnits("thin") },
  ];
  rows.forEach(([type, marks, where], i) => {
    const y = top + (i + 1) * TABLE_ROW - 0.15;
    out.push(
      { t: "text", at: [x0 + 0.1, y], text: type, size: TABLE_TEXT, anchor: "start", role: "xref" },
      { t: "text", at: [sep - 0.2, y], text: marks, size: TABLE_TEXT, anchor: "end", role: "xref" },
      { t: "text", at: [sep + 0.25, y], text: where, size: TABLE_TEXT, anchor: "start", role: "xref" },
    );
  });
  return out;
}
