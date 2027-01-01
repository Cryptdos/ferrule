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
import { shownPlate } from "./shownplate";
import { coilType, contactKind, contactMarkMap, contactPole, isolatorAux, isTimerCoil, parseMade, positionCode, pushPoles, selectorNames, selectorPoles, selectorPositions, type CoilType, type Prim } from "./symbols";

// A selector or a push button drives the contacts drawn apart from it (v0.8 E363), as a coil does.
const MASTER_SYMBOLS = new Set(["coil", "selector", "pushbutton"]);
const SLAVE_SYMBOLS = new Set(["contact"]);

export function isMaster(el: Element): boolean {
  return MASTER_SYMBOLS.has(el.symbol);
}

/** A switch, drawn once with its head on its first pole, whose further contacts are drawn apart (v0.8 E363). */
export function isSwitch(el: Pick<Element, "symbol">): boolean {
  return el.symbol === "selector" || el.symbol === "pushbutton";
}

/** The poles drawn on a switch itself (v0.8 E363): its contacts apart are numbered on from them. */
export function switchPoles(el: Element): number {
  return el.symbol === "selector" ? selectorPoles(el).length : el.symbol === "pushbutton" ? pushPoles(el).length : 0;
}

/** The positions a contact driven by a selector is made in (v0.8 E363): its own, made in I where it has none. */
export function contactMade(project: Project, el: Element): number[] {
  const m = masterOf(project, el)?.el;
  if (!m || m.symbol !== "selector") return [];
  return parseMade(el.params.made, selectorPositions(m), [1]);
}

/** Contacts, and the main contacts of a contactor, can be driven by a coil. */
export function isSlave(el: Element): boolean {
  return SLAVE_SYMBOLS.has(el.symbol) || (el.symbol === "isolator" && el.params.function === "contactor");
}

interface Located {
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

/**
 * An illuminated push button (v0.9 E156) is drawn as two parts with one device and one tag, as a relay's coil and its
 * contacts are: the button, and its lamp on a rung of its own, wherever whatever lights it is. The lamp's button:
 */
export function buttonOf(project: Project, lamp: Element): Located | null {
  if (lamp.symbol !== "lamp") return null;
  for (const id of lamp.links) {
    const b = locate(project, id);
    if (b?.el.symbol === "pushbutton") return b;
  }
  return null;
}
/** And a push button's lamp, where it has one. */
export function lampIn(project: Project, button: Element): Located | null {
  if (button.symbol !== "pushbutton") return null;
  for (const id of button.links) {
    const l = locate(project, id);
    if (l?.el.symbol === "lamp") return l;
  }
  return null;
}

/** What a part takes its tag from: a contact's coil or switch; an illuminated push button's lamp, its button (v0.9 E156). */
export function masterOf(project: Project, el: Element): Located | null {
  if (el.symbol === "lamp") return buttonOf(project, el);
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

/**
 * The poles of a coil or a switch that are taken (v0.9 E880), leaving out some contacts': the switch's own, a contactor's
 * auxiliaries on its symbol (13-14 is pole 1), and each contact it drives.
 */
export function polesTaken(project: Project, master: Element, but: ReadonlySet<string> = new Set()): Set<number> {
  const out = new Set<number>(Array.from({ length: switchPoles(master) }, (_, i) => i + 1));
  for (const s of slavesOf(project, master)) {
    if (s.el.symbol === "isolator") for (const k of auxPoles(s.el)) out.add(k);
    else if (!but.has(s.el.id)) out.add(contactPole(s.el, isTimed(project, s.el)));
  }
  return out;
}
/** Which poles a contactor's auxiliaries on its symbol are, by their marks. */
export const auxPoles = (el: Element): number[] => isolatorAux(el).map((a, k) => Number(a.a.length > 2 ? a.a.slice(0, -2) : a.a.slice(0, 1)) || k + 1);
/** The lowest pole not taken, to 9 as a contact's goes. */
export function freePole(taken: ReadonlySet<number>): number {
  let n = 1;
  while (taken.has(n) && n < 9) n++;
  return n;
}
/**
 * Contacts put on their coil's or their switch's next free poles as they're linked (v0.9 E880, ruled 31 Dec 2026, 20:16: "I
 * just assumed it would be setup, when I selected it"), in the order given, with no wait for Renumber.
 */
export function takePoles(project: Project, els: readonly Element[]): void {
  const left = new Set(els.map((e) => e.id));
  for (const el of els) {
    const m = el.symbol === "contact" ? masterOf(project, el) : null;
    if (m) {
      el.params.pole = freePole(polesTaken(project, m.el, left));
      delete el.params.poleByHand;
    }
    left.delete(el.id);
  }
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
function contactMarks(el: Element, coil?: CoilType, timed = false): string {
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

/**
 * How a part's terminal is named in words (v0.8 E151, E83): a contact's by the mark it's numbered with (`14`), a
 * lamp's as C (common), S (signal) or T (test input); undefined for anything named by its terminal as it is.
 */
export function printedTerminal(project: Project, el: Element, terminal: string): string | undefined {
  if (el.symbol === "lamp") return buttonOf(project, el) ? BUTTON_LAMP_TERMINALS[terminal] : LAMP_TERMINALS[terminal];
  return contactMarkAt(project, el, terminal);
}
/** A lamp's terminals by what they are (v0.8 E151): kept as +V, -V and LT in the file, named C, S and T. */
const LAMP_TERMINALS: Record<string, string> = { "-V": "C", "+V": "S", LT: "T" };

/** An illuminated push button's lamp's (v0.9 E156): X1 and X2, apart from its contacts' 13 and 14. */
const BUTTON_LAMP_TERMINALS: Record<string, string> = { "+V": "X1", "-V": "X2", LT: "T" };

/**
 * Rows of a coil's contact table (v0.8 E154): each a pole, a kind and a place, `/2`, `NC`, `8-16`. In pole order; a
 * contactor's main contacts first, as *Main*, then its auxiliaries by their poles. A pole of the coil's device with
 * nothing drawn on it has a row of its own, its pole, no kind and *SPARE*: only where the device says its poles, a
 * contactor's main poles counted among them (as Check counts them), its auxiliaries' poles numbered from 1.
 */
export function contactTable(project: Project, el: Element): [string, string, string][] {
  return contactRows(project, el).map((r) => r.row);
}

/** The same rows, each with the contact it describes (none for a spare pole). */
export function contactRows(project: Project, el: Element): { row: [string, string, string]; id: string }[] {
  if (el.symbol === "selector") return positionRows(project, el);
  const here = locate(project, el.id)?.page;
  const main: { row: [string, string, string]; id: string }[] = [];
  const poles: { pole: number; row: [string, string, string]; id: string; order: number }[] = [];
  let order = 0;
  // Poles the main contacts take: a contactor's device counts its main poles with its auxiliaries, as Check does.
  let mainPoles = 0;
  for (const s of slavesOf(project, el)) {
    const where = address(s.page, s.el.pos, here);
    if (s.el.symbol === "contact") {
      const pole = contactPole(s.el, isTimed(project, s.el));
      poles.push({ pole, row: [`/${pole}`, contactType(s.el), where], id: s.el.id, order: order++ });
    } else if (s.el.symbol === "isolator") {
      main.push({ row: ["", "Main", where], id: s.el.id });
      mainPoles += Number(s.el.params.poles) || 1;
      // A contactor's auxiliaries, by the pole their marks are numbered on (13-14 is pole 1).
      const on = auxPoles(s.el);
      isolatorAux(s.el).forEach((a, k) => {
        const pole = on[k]!;
        poles.push({ pole, row: [`/${pole}`, a.nc ? "NC" : "NO", where], id: s.el.id, order: order++ });
      });
    } else {
      main.push({ row: ["", contactType(s.el), where], id: s.el.id });
      mainPoles += 1;
    }
  }
  // Spare poles: those of the coil's device with no contact drawn on them.
  const dev = el.device ? project.devices?.find((d) => d.id === el.device) : undefined;
  const count = typeof dev?.poles === "number" && dev.poles > 0 ? Math.max(0, dev.poles - mainPoles) : 0;
  const used = new Set(poles.map((x) => x.pole));
  for (let n = 1; n <= count; n++) if (!used.has(n)) poles.push({ pole: n, row: [`/${n}`, "", "SPARE"], id: "", order: order++ });
  poles.sort((a, b) => a.pole - b.pole || a.order - b.order);
  // An illuminated push button's lamp (v0.9 E156), where it's drawn.
  const lamp = lampIn(project, el);
  if (lamp) main.push({ row: ["", "Lamp", address(lamp.page, lamp.el.pos, here)], id: lamp.el.id });
  return [...main, ...poles.map(({ row, id }) => ({ row, id }))];
}

/**
 * A selector's positions table (v0.8 E363), where it's ticked: a head row of its positions' codes in order, then a
 * row a pole, the switch's own (`/1`) and those drawn apart (`/3`, with where), each its positions made as `1` and `0`
 * in the head's order: drawn as dots. A row's id is the contact apart, or none.
 */
function positionRows(project: Project, el: Element): { row: [string, string, string]; id: string }[] {
  if (el.symbol !== "selector" || el.params.table !== true) return [];
  const here = locate(project, el.id)?.page;
  const pos = selectorPositions(el);
  const face = selectorNames(el).map((n) => n.pos);
  const flags = (made: number[]) => face.map((i) => (made.includes(i) ? "1" : "0")).join("");
  const out: { row: [string, string, string]; id: string; pole: number }[] = [];
  selectorPoles(el).forEach((p, i) => out.push({ row: [`/${i + 1}`, flags(p.closed), ""], id: "", pole: i + 1 }));
  for (const s of slavesOf(project, el)) {
    const pole = contactPole(s.el, false);
    out.push({ row: [`/${pole}`, flags(contactMade(project, s.el)), address(s.page, s.el.pos, here)], id: s.el.id, pole });
  }
  out.sort((a, b) => a.pole - b.pole);
  return [{ row: ["", face.map((i) => positionCode(pos, i)).join(" "), ""], id: "" }, ...out.map(({ row, id }) => ({ row, id }))];
}

/** Which row of a contact table a point (relative to the table's corner) is on, or -1. */
export function contactTableRowAt(rows: number, local: Vec, w = TABLE_W): number {
  if (local[0] < 0 || local[0] > w || local[1] < 0) return -1;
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
  // A label plate shown on a sheet (v0.9 E926): itself, on the panel.
  const plate = shownPlate(project, el);
  if (plate) return plate.it.id;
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
const TABLE_W = TABLE_TEXT * 6.6;
/** Where the marks column ends and the address column starts. */
const TABLE_SEP = TABLE_TEXT * 3.3;

/** From a box's edge to the first grid line clear of it. */
export const gridPast = (edge: number): number => Math.floor(edge) + 1 - edge;

/**
 * Where a coil's contact table sits, relative to the coil, or wherever it
 * has been dragged to (params xrefDx/xrefDy). By default it's to the right
 * of the coil's wire, ending just above the coil: clear of the coil's own
 * wires and of a coil on the next rung at the same height, and narrow
 * enough to sit between rungs 5 columns apart. With a wire straight down
 * between the coil and it, it's over past that (`xrefOver`, the router's:
 * v0.9 E902).
 */
export function contactTableAt(el: Element, body: Rect, rows: number): Vec {
  const past = body.x + body.w + (el.params.xrefOver === true ? gridPast(body.x + body.w) : 0);
  const dx = typeof el.params.xrefDx === "number" ? el.params.xrefDx : Math.max(1.9, past + 0.3);
  const dy = typeof el.params.xrefDy === "number" ? el.params.xrefDy : body.y - 0.2 - (rows * TABLE_ROW + 0.4);
  return [dx, dy];
}

/** The table's outline, relative to the coil, for picking it up: the coil's tag above it included. */
export function contactTableRect(rows: number, at: Vec, w = TABLE_W): Rect {
  return { x: at[0], y: at[1] - TABLE_ROW, w, h: (rows + 1) * TABLE_ROW + 0.4 };
}

/**
 * How many rows a master's table has, read from it alone (for the room routes keep): a coil's or a push button's a
 * row a contact; a selector's, where it's ticked, a head row, its own poles and those apart (v0.8 E363).
 */
export function tableRowsOf(el: Element): number {
  if (el.symbol === "selector") return el.params.table === true ? 1 + selectorPoles(el).length + el.links.length : 0;
  return el.links.length;
}

/** A master's table's width (v0.8 E363): a selector's positions table is wider by its positions. */
export function contactTableW(el: Element): number {
  return el.symbol === "selector" ? TABLE_TEXT * (2.4 + 2 * selectorNames(el).length) + TABLE_SEP : TABLE_W;
}

/**
 * A selector's positions table drawn (v0.8 E363), as a coil's table is: its tag over it; a column a position, headed
 * by its code; a row a pole, its number, a dot where it's made, and where it's drawn apart after the line.
 */
export function positionTablePrims(rows: [string, string, string][], at: Vec, tag = "", w = TABLE_W): Prim[] {
  if (rows.length < 2) return [];
  const [x0, top] = at;
  const heads = rows[0]![1].split(" ");
  const col = TABLE_TEXT * 2;
  const first = x0 + TABLE_TEXT * 2.4;
  const sep = first + col * heads.length;
  const thin = lineUnits("thin");
  const out: Prim[] = [
    ...(tag ? [{ t: "text", at: [x0 + w / 2, top - 0.3], text: tag, size: TABLE_TEXT, anchor: "middle", role: "xref" } as Prim] : []),
    { t: "line", pts: [[x0, top], [x0 + w, top]], w: thin },
    { t: "line", pts: [[sep, top], [sep, top + rows.length * TABLE_ROW + 0.3]], w: thin },
    { t: "line", pts: [[x0, top + TABLE_ROW + 0.1], [x0 + w, top + TABLE_ROW + 0.1]], w: thin },
  ];
  heads.forEach((h, j) => out.push({ t: "text", at: [first + col * (j + 0.5), top + TABLE_ROW - 0.15], text: h, size: TABLE_TEXT, anchor: "middle", role: "xref" }));
  rows.slice(1).forEach(([pole, flags, where], i) => {
    const y = top + (i + 2) * TABLE_ROW - 0.15;
    out.push({ t: "text", at: [x0 + 0.1, y], text: pole, size: TABLE_TEXT, anchor: "start", role: "xref" });
    [...flags].forEach((f, j) => {
      if (f === "1") out.push({ t: "circle", c: [first + col * (j + 0.5), y - TABLE_TEXT * 0.35], r: TABLE_TEXT * 0.28, fill: true });
    });
    if (where) out.push({ t: "text", at: [sep + 0.25, y], text: where, size: TABLE_TEXT, anchor: "start", role: "xref" });
  });
  return out;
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
  // Each row (v0.8 E154): its pole and kind on the left of the line, `/1 NO`, its place, or *SPARE*, on the right; all
  // of a row at 1.8 mm.
  rows.forEach(([pole, kind, where], i) => {
    const y = top + (i + 1) * TABLE_ROW - 0.15;
    const left = [pole, kind].filter(Boolean).join(" ");
    out.push(
      { t: "text", at: [x0 + 0.1, y], text: left, size: TABLE_TEXT, anchor: "start", role: "xref" },
      { t: "text", at: [sep + 0.25, y], text: where, size: TABLE_TEXT, anchor: "start", role: "xref" },
    );
  });
  return out;
}
