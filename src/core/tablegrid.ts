/**
 * The Table as the project's data grid (v0.9 E477, ruled 25 Dec 2026, 16:43 to 17:00, on mock-up 12; the draft is
 * `docs/design-table-grid.md`). Every setting Properties gives several picked of one kind is a column, set by the kind
 * picked in the Table's list: the same settings, laid sideways, and set across the project. Wires and cables are kinds in
 * it (16:45). What's generated (a tag, a wire number, a sheet-column) is shown, never typed (R53); it doesn't add or
 * delete things, edit devices or replace Schedules. Properties stays the place for the one or few things picked on a sheet.
 */
import { putOnStrips } from "./renumber";
import { screenCores } from "./schedules";
import { columnOf } from "./geometry";
import { isDrawnPart } from "./drawnparts";
import { arrowSaid } from "./linksaid";
import { deviceById } from "./ga";
import type { GridOption, GridRow } from "./grid";
import { EARTH_DIST, WIRE_SIZES, plantLabel, type Conductor, type Element, type Page, type ParamValue, type PlantItem, type Project, type Segment } from "./model";
import { conductorLabel, deviceKeySuits, newPoles, hasWires, setConductorCable, setConductorNumber, setWireSizes, setFlip, setLampTestFeed, setRotation, setTagLocks, setViewSide, setWireColour, setWireKind, supplyTree, updateElementAnywhere, updatePlant } from "./ops";
import { paramKeyOf, paramRows, paramValue } from "./partpage";
import { arrowOnEnd, canFlip, canRotate, isBar, requireSymbol, textDown, turnsOf, viewLayout, viewSides, type ViewSide } from "./symbols";
import { displayTag } from "./tags";
import { WIRE_COLOURS, colourName, coreCode, coreParts, swatchCss } from "./wirecolours";
import { fromIncomer, isFieldWire } from "./wires";
import { sizeFrom, wireSizes } from "./wiresizes";
import { masterOf } from "./xref";
import type { Rotation } from "./geometry";

/** The Table's list's key for wires, which are no symbol (v0.9 E477, ruled 16:45). */
export const WIRES = "~wire";

/** A row's thing: a part (any element but a junction), or a wire (a conductor, by its legs on its first sheet). */
export type TThing = { kind: "el"; el: Element; page: Page } | { kind: "wire"; cond: Conductor; page: Page; legs: Segment[] };

/** A row's id: a part's own, a wire's its conductor's, marked as a wire's. */
export const thingId = (t: TThing) => (t.kind === "el" ? t.el.id : `wire:${t.cond.id}`);
/** Its place in the list *By kind*: a part's symbol, or *Wire*. */
export const thingKind = (t: TThing) => (t.kind === "el" ? t.el.symbol : WIRES);
/** Its kind by name, as the list says it. */
export const kindName = (kind: string) => (kind === WIRES ? "Wire" : requireSymbol(kind).name);

/** Every row: each element but junctions, then each wire, on the sheet its first leg is drawn on. */
export function tableThings(project: Project): TThing[] {
  const out: TThing[] = [];
  for (const page of project.pages) for (const el of page.elements) if (el.symbol !== "junction") out.push({ kind: "el", el, page });
  for (const cond of project.conductors) {
    const page = project.pages.find((pg) => !pg.ga && pg.segments.some((s) => s.conductor === cond.id));
    if (page) out.push({ kind: "wire", cond, page, legs: page.segments.filter((s) => s.conductor === cond.id) });
  }
  return out;
}

/** A column: what it sets, and its head, Properties' row's. */
export interface TCol {
  key: string;
  label: string;
  w: number;
  /** Its words take short codes (v0.9 E954). */
  codes?: true;
}

/** What sets a cell: words, a figure, or a pick from a list (a drop-down's, a tick's *Yes* or *No*); none, read only. */
export type TEdit = { kind: "text"; options?: GridOption[] } | { kind: "number"; min?: number; max?: number } | { kind: "pick"; options: GridOption[] };

/** A cell: what it reads, how it's set, and how it looks. */
export interface TCell {
  text: string;
  /** The setting's own value as text (a pick's value, a figure, words), for *Fill down* and a paste; none where it's unset. */
  value?: string;
  edit?: TEdit;
  /** From elsewhere (its device, Renumber, its supply): faint. */
  grey?: boolean;
  /** What stands in for a value it hasn't got (*none yet*, *–*). */
  faint?: boolean;
  title?: string;
  /** A wire colour's code, or a colour as CSS, drawn as its swatch before its words. */
  swatch?: string;
  /**
   * It doesn't apply to its row (v0.9 E503: a relay's *Function*, *Time* and code): hatched, never picked by a click or a
   * drag across it, and skipped by a paste; its hover says so.
   */
  dead?: boolean;
  /** A fixed tag or wire number (v0.9 E507): a small flag before it in its *Tag* cell, in place of a *Tag fixed* column. */
  fixed?: boolean;
}

const opt = (value: string, label: string): GridOption => ({ value, label });
/** A wire's colour to pick, its swatch beside it. */
const hue = (code: string, label = colourName(code)): GridOption => ({ value: code, label, swatch: swatchCss(code) });
const YES_NO = [opt("1", "Yes"), opt("0", "No")];
const SIDES: { value: ViewSide; label: string }[] = [
  { value: "top", label: "The top" },
  { value: "bottom", label: "The bottom" },
  { value: "left", label: "The left" },
  { value: "right", label: "The right" },
];

/** Whether a part takes a label, as its Properties gives it one. */
export const takesLabel = (el: Element) =>
  !["junction", "text", "revtable", "legend", "bomtable", "wiresizes", "contents", "image", "plate-shown", "arrow", "highlight", "callout", "polygon", "plant-view"].includes(el.symbol) && !isDrawnPart(el);
/** Whether it has a legend on the door (v0.8 E375). */
const takesLegend = (project: Project, el: Element) => (el.symbol === "lamp" && !masterOf(project, el)) || el.symbol === "pushbutton" || el.symbol === "selector";
/** A part's tag kept by *Tag fixed*: one Renumber gives, not a linked contact's (its coil's). */
const fixable = (project: Project, el: Element) => !!requireSymbol(el.symbol).kind(el) && !masterOf(project, el);
/** What a part is to the devices, or none where it takes none of its own (as Draft's *Device* box reads it). */
export function deviceKey(project: Project, el: Element): string | null {
  if (el.symbol === "plant-view") return project.plant.some((p) => p.id === el.params.plant) ? `plant:${String(el.params.plant)}` : null;
  return el.symbol !== "terminal" && deviceKeySuits(project, `el:${el.id}`) ? `el:${el.id}` : null;
}
/** The device a part has: its own, or its plant's. */
export const deviceOf = (project: Project, el: Element) => (el.symbol === "plant-view" ? project.plant.find((x) => x.id === el.params.plant)?.device : el.device);
const isView = (el: Element) => el.symbol === "plant-view" && !el.params.pmod;
/** A plant view's plant (v0.9 E595): its tag is the plant's own, typed (R53), not Renumber's. */
const viewedPlant = (project: Project, el: Element): PlantItem | undefined => (isView(el) ? project.plant.find((p) => p.id === el.params.plant) : undefined);

/** A cell from a part's Properties' row: its words, and its editor as a cell's. */
function rowCell(row: GridRow | undefined): TCell {
  if (!row) return { text: "", faint: true, dead: true, title: "Doesn't apply to it" };
  const e = row.editor;
  const label = (opts: GridOption[]) => opts.find((o) => o.value === row.value)?.label ?? row.value;
  const looks = { ...(row.from && row.from !== "here" ? { grey: true, title: `From ${row.from}` } : {}) };
  if (e.kind === "read") return { text: row.shown ?? row.value, grey: true, ...(row.why ? { title: row.why } : {}) };
  if (e.kind === "tick") return { text: row.value === "1" ? "Yes" : "No", value: row.value, edit: { kind: "pick", options: YES_NO }, ...looks };
  if (e.kind === "select" || e.kind === "choices" || e.kind === "colour" || e.kind === "steps") {
    const options = e.options.filter((o) => !o.off);
    const tint = e.kind === "colour" ? options.find((o) => o.value === row.value)?.swatch : undefined;
    const swatch = tint ? { swatch: tint } : {};
    return { text: label(e.options), value: row.value, edit: { kind: "pick", options }, ...looks, ...swatch };
  }
  if (e.kind === "number") return { text: row.value, value: row.value, edit: { kind: "number", ...(e.min !== undefined ? { min: e.min } : {}), ...(e.max !== undefined ? { max: e.max } : {}) }, ...looks };
  if (e.kind === "combo") return { text: row.value, value: row.value, edit: { kind: "text", options: e.options }, ...looks };
  if (e.kind === "text") return { text: row.value, value: row.value, edit: { kind: "text" }, ...looks };
  return { text: row.shown ?? row.value, grey: true };
}

/** A part's own settings' rows, by their keys: each as Properties has it. */
const rowsCache = new WeakMap<Element, { at: Project; rows: Map<string, GridRow> }>();
function ownRows(project: Project, el: Element): Map<string, GridRow> {
  const got = rowsCache.get(el);
  if (got && got.at === project) return got.rows;
  const rows = new Map(paramRows(project, el, "").flatMap((r) => (paramKeyOf(r.id) ? [[paramKeyOf(r.id)!, r] as const] : [])));
  rowsCache.set(el, { at: project, rows });
  return rows;
}

/** A supply's conductors, for a lamp's *Test feed*: *Wired*, then each supply's under its name. */
function feedChoices(project: Project): GridOption[] {
  return [opt("", "Wired"), ...project.supplies.flatMap((s) => supplyTree(project, s.id).map(({ d }) => opt(d.id, `${s.name}: ${conductorLabel(project, d)}${d.tag !== undefined ? ` ${d.tag}` : ""}`)))];
}

/** The columns of a kind's parts, in Properties' order: its settings, its device, its label and tag, its look. */
const PART_COLS: (TCol & { has: (p: Project, el: Element) => boolean })[] = [
  { key: "device", label: "Device", w: 190, has: (p, el) => !!deviceKey(p, el) },
  { key: "label", label: "Label", w: 200, codes: true, has: (_, el) => takesLabel(el) },
  { key: "legend", label: "Legend", w: 150, codes: true, has: takesLegend },
  { key: "labelWidth", label: "Label width", w: 90, has: (_, el) => takesLabel(el) },
  { key: "cores", label: "Cores", w: 160, has: (_, el) => el.symbol === "screen" },
  { key: "textWidth", label: "Text width", w: 90, has: (_, el) => isView(el) },
  { key: "termsOn", label: "Terminals on", w: 110, has: (_, el) => isView(el) },
  { key: "ptext", label: "Text", w: 90, has: (_, el) => isView(el) || el.symbol === "link" },
  { key: "testFeed", label: "Test feed", w: 170, has: (_, el) => el.symbol === "lamp" && el.params.testPin === true },
  { key: "rotation", label: "Rotation", w: 90, has: (_, el) => canRotate(el) && turnsOf(el.symbol).length > 1 },
  { key: "flip", label: "Flip", w: 70, has: (_, el) => canFlip(el) },
];
/**
 * A wire's columns (ruled 16:45): its number is its tag, then what its Properties sets. A number locked is flagged on its
 * tag, as a fixed tag is, set by *Fix tags* and *Unfix* (v0.9 E507: its *Lock number* column went with *Tag fixed*).
 */
const WIRE_COLS: TCol[] = [
  { key: "size", label: "Size", w: 90 },
  { key: "colour", label: "Core colour", w: 130 },
  { key: "stripe", label: "Stripe", w: 110 },
  { key: "cable", label: "Cable", w: 130 },
  { key: "wkind", label: "Kind", w: 130 },
];
/** What every kind shares, for *All* and *By sheet*: its kind, its label and whether its tag is fixed. */
export const SHARED_COLS: TCol[] = [
  { key: "type", label: "Type", w: 150 },
  { key: "label", label: "Label", w: 300, codes: true },
];

/** The columns of a kind picked in the list (v0.9 E477, ruled 16:43): its parts' settings, any of them has, laid sideways. */
export function kindCols(project: Project, kind: string, things: TThing[]): TCol[] {
  if (kind === WIRES) return WIRE_COLS;
  const els = things.flatMap((t) => (t.kind === "el" ? [t.el] : []));
  const def = requireSymbol(kind);
  // Never a rail's or a block's supply or core colour (v0.9 E311): each asks whether its wires follow, a bar at a time.
  const own = def.params.filter((p) => !(isBar({ symbol: kind } as Element) && (p.key === "colour" || p.key === "dist")) && els.some((el) => ownRows(project, el).has(p.key) && ownRows(project, el).get(p.key)!.editor.kind !== "read")).map((p) => ({ key: `p:${p.key}`, label: els.map((el) => ownRows(project, el).get(p.key)?.label).find(Boolean) ?? p.label, w: 130 }));
  return [...own, ...PART_COLS.filter((c) => els.some((el) => c.has(project, el))).map(({ has: _has, ...c }) => c)];
}

/**
 * A row's first cell: its tag, Renumber's (R53), but a plant view's, its plant's own and typed (v0.9 E595); a wire's
 * number; one with none says where it is, faint (v0.9 E466).
 */
export function tagCell(project: Project, t: TThing): TCell {
  // A fixed one (v0.9 E507): a flag before it, its hover saying so, in place of the *Tag fixed* column.
  if (t.kind === "wire") return t.cond.number ? { text: t.cond.number, grey: true, ...(t.cond.locked ? { fixed: true, title: "Fixed: Renumber leaves it" } : { title: "Given by Renumber; Fix tags keeps it" }) } : { text: "not numbered yet", faint: true, title: "Renumber numbers it" };
  // A plant view's (v0.9 E595, ruled 28 Dec 2026, 07:07): its plant's own tag, typed whole as in Equipment's grid,
  // renaming the plant and every view of it; empty, Renumber gives it again.
  const plant = viewedPlant(project, t.el);
  if (plant) return { text: plantLabel(plant), value: plant.tag, edit: { kind: "text" }, title: "The plant's own tag: typed here, it renames the plant, every view of it" };
  const tag = displayTag(t.el, project);
  if (tag) return { text: tag, grey: true, ...(masterOf(project, t.el) ? { title: "Takes its coil's tag" } : t.el.params.locked === true ? { fixed: true, title: "Fixed: Renumber leaves it" } : { title: "Given by Renumber; Fix tags keeps it as it is" }) };
  return { text: t.page.surface ? t.page.title : `sheet ${t.page.number} · column ${columnOf(t.el.pos[0])}`, faint: true, title: "It has no tag: where it is" };
}

/** What a wire's legs have alike, or undefined where they differ. */
const alike = <T>(vs: T[]): T | undefined => (vs.length && vs.every((v) => v === vs[0]) ? vs[0] : undefined);

/** A wire's cell (ruled 16:45): each as its Properties sets it (E439), a leg's setting (its colour, its kind) as all its legs have it. */
function wireCell(project: Project, t: Extract<TThing, { kind: "wire" }>, key: string): TCell {
  const { cond, page, legs } = t;
  switch (key) {
    case "type":
      return { text: "Wire" };
    case "label":
      return { text: "", faint: true, dead: true, title: "Doesn't apply to it: a wire has no label, its number is its tag" };
    case "size": {
      // Each of its lengths, from a termination to the next, has its own or what feeds it gives (v0.9 E921, E928).
      const sizes = wireSizes(project);
      const its = legs.flatMap((s) => sizes.get(s.id) ?? []);
      const edit = { kind: "text" as const, options: WIRE_SIZES.map((s) => opt(s, s)) };
      const own = alike(its.map((w) => (w.own ? w.size : "")));
      if (own) return { text: own, value: own, edit };
      const says = alike(its.map((w) => (w.size ? `${w.size}, ${sizeFrom(project, w)}` : "")));
      if (own === undefined || says === undefined) return { text: "(mixed)", faint: true, edit, title: "Its lengths differ, from a termination to the next: one typed here is set on them all" };
      return { text: says, value: "", grey: !!says, faint: !says, edit, title: says ? "What feeds it gives it: set only where it differs, it then prints with its colour" : "Nothing gives it one: none unless it's given one" };
    }
    case "colour": {
      const auto = alike(legs.map((s) => !s.colourSet));
      const code = alike(legs.map((s) => (isFieldWire(page, s) && !s.colourSet ? "" : (s.colour ?? ""))));
      const options = [opt(AUTO_WORD, "Auto"), opt("", "None"), ...WIRE_COLOURS.map((c) => hue(c.code))];
      if (auto === undefined || (auto === false && code === undefined)) return { text: "(mixed)", faint: true, edit: { kind: "pick", options } };
      if (auto) return { text: `Auto · ${code ? colourName(code) : "none"}`, value: AUTO_WORD, grey: true, ...(code ? { swatch: code } : {}), edit: { kind: "pick", options }, title: "What it's connected to gives" };
      return { text: colourName(code), value: coreParts(code).main, ...(code ? { swatch: coreParts(code).main } : {}), edit: { kind: "pick", options } };
    }
    case "stripe": {
      const set = legs.every((s) => s.colourSet);
      const main = alike(legs.map((s) => coreParts(s.colour).main));
      const stripe = alike(legs.map((s) => coreParts(s.colour).stripe));
      if (!set || !main || main === "GnYe") return { text: "No stripe", faint: true, title: "No colour set by hand to stripe" };
      const options = [opt("", "No stripe"), ...WIRE_COLOURS.filter((c) => c.code !== "GnYe").map((c) => hue(c.code, `${colourName(c.code)} stripe`))];
      return stripe === undefined ? { text: "(mixed)", faint: true, edit: { kind: "pick", options } } : { text: stripe ? `${colourName(stripe)} stripe` : "No stripe", value: stripe, ...(stripe ? { swatch: stripe } : {}), edit: { kind: "pick", options } };
    }
    case "cable": {
      const cables = [...new Set(project.conductors.map((c) => c.cable?.trim() ?? "").filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      return { text: cond.cable ?? "", value: cond.cable ?? "", edit: { kind: "text", options: cables.map((c) => opt(c, c)) } };
    }
    case "wkind": {
      const free = legs.filter((s) => !fromIncomer(page, s));
      if (!free.length) return { text: "Field core", grey: true, title: "Off an incoming supply: a field core, always" };
      const k = alike(free.map((s) => (s.field === undefined ? "auto" : s.field ? "field" : "panel")));
      const options = [opt("auto", "Automatic"), opt("panel", "Panel wiring"), opt("field", "Field wire")];
      return { text: k === undefined ? "(mixed)" : options.find((o) => o.value === k)!.label, ...(k !== undefined ? { value: k } : {}), edit: { kind: "pick", options }, ...(k === undefined ? { faint: true } : {}) };
    }
  }
  return { text: "", faint: true };
}
/** *Auto*'s value in a wire's colour list. */
const AUTO_WORD = "~auto";

/** A row's cell in a column (v0.9 E477): what it reads and how it's set, as its Properties has it. */
export function tableCell(project: Project, t: TThing, key: string): TCell {
  if (key === "tag") return tagCell(project, t);
  if (t.kind === "wire") return wireCell(project, t, key);
  const el = t.el;
  if (key.startsWith("p:")) return rowCell(ownRows(project, el).get(key.slice(2)));
  switch (key) {
    case "type":
      return { text: requireSymbol(el.symbol).name };
    case "label": {
      // A link arrow says its source's, or, with nothing typed, what its wire lands on (v0.9 E860).
      const says = arrowSaid(project, el);
      if (says) return { text: says.text, value: el.label, faint: true, edit: { kind: "text" }, title: says.from === "source" ? "Its source's" : "From its wire: what it lands on at its other end. Typed over, it says what's typed" };
      return { text: el.label, value: el.label, edit: { kind: "text" } };
    }
    case "legend": {
      if (!takesLegend(project, el)) return { text: "", faint: true, dead: true, title: "Doesn't apply to it" };
      const own = typeof el.params.legend === "string" ? el.params.legend : "";
      return own ? { text: own, value: own, edit: { kind: "text" } } : { text: el.label ? "as its label" : "", value: "", faint: true, edit: { kind: "text" }, title: "Empty: its label" };
    }
    case "labelWidth":
    case "textWidth":
      if (key === "labelWidth" ? !takesLabel(el) : !isView(el)) return { text: "", faint: true, dead: true, title: "Doesn't apply to it" };
      return { text: String(typeof el.params.labelWidth === "number" ? el.params.labelWidth : 0), value: String(typeof el.params.labelWidth === "number" ? el.params.labelWidth : 0), edit: { kind: "number", min: 0, max: 150 } };
    case "fixed":
      if (!fixable(project, el)) return { text: masterOf(project, el) ? "its coil's" : "", faint: true, title: masterOf(project, el) ? "Takes its coil's tag" : "Has no tag" };
      if (!el.tag && el.params.locked !== true) return { text: "–", faint: true, title: "Renumber gives it a tag first" };
      return { text: el.params.locked === true ? "Fixed" : "", value: el.params.locked === true ? "1" : "0", edit: { kind: "pick", options: [opt("1", "Fixed"), opt("0", "Not fixed")] }, title: "Renumber keeps a fixed tag as it is" };
    case "device": {
      if (!deviceKey(project, el)) return { text: "", faint: true, dead: true, title: "Doesn't apply to it: it takes no device of its own" };
      const d = deviceById(project, deviceOf(project, el));
      return d ? { text: d.name, value: d.id, edit: { kind: "pick", options: [] } } : { text: "none yet", value: "", faint: true, edit: { kind: "pick", options: [] } };
    }
    case "termsOn":
      if (!isView(el)) return { text: "", faint: true, dead: true, title: "Doesn't apply to it" };
      return { text: SIDES.find((s) => s.value === viewSides(el).view)!.label, value: viewSides(el).view, edit: { kind: "pick", options: SIDES } };
    case "ptext": {
      // A link arrow's words (v0.9 E861): level beside it, or on end.
      if (el.symbol === "link") return { text: arrowOnEnd(el) ? "On end" : "Level", value: arrowOnEnd(el) ? "down" : "level", edit: { kind: "pick", options: [opt("level", "Level"), opt("down", "On end")] } };
      if (!isView(el)) return { text: "", faint: true, dead: true, title: "Doesn't apply to it" };
      const l = viewLayout(el);
      const downOk = l.view !== "bottom" && !l.terms.some((x) => x.side === "bottom");
      return { text: textDown(el) ? "Down" : "Under", value: textDown(el) ? "down" : "under", edit: { kind: "pick", options: [opt("under", "Under"), ...(downOk ? [opt("down", "Down")] : [])] } };
    }
    case "testFeed": {
      if (!(el.symbol === "lamp" && el.params.testPin === true)) return { text: "", faint: true, dead: true, title: "Doesn't apply to it" };
      const options = feedChoices(project);
      const rail = String(el.params.testRail ?? "");
      return { text: options.find((o) => o.value === rail)?.label ?? (rail === EARTH_DIST ? "Earth" : "Wired"), value: rail, edit: { kind: "pick", options } };
    }
    case "rotation": {
      const turns = turnsOf(el.symbol);
      if (!canRotate(el) || turns.length < 2) return { text: "", faint: true, dead: true, title: "Doesn't apply to it" };
      const text = requireSymbol(el.symbol).turnsText;
      const options = turns.map((x) => opt(String(x), text ? (x ? "270°: reads up the page" : "0°: level") : `${x}°`));
      return { text: options.find((o) => o.value === String(el.rot))?.label ?? `${el.rot}°`, value: String(el.rot), edit: { kind: "pick", options } };
    }
    case "cores": {
      // A cable's cores (ruled 16:45): the wires its screen is drawn across, worked out, never typed (R53).
      if (el.symbol !== "screen") return { text: "", faint: true };
      const nums = screenCores(t.page, el).map((c) => project.conductors.find((x) => x.id === c)?.number || "–");
      return { text: nums.length ? `${nums.length}: ${nums.join(", ")}` : "none", grey: true, title: "The wires it's drawn across, by their numbers" };
    }
    case "flip":
      if (!canFlip(el)) return { text: "", faint: true };
      return { text: el.flip ? "Yes" : "No", value: el.flip ? "1" : "0", edit: { kind: "pick", options: YES_NO } };
  }
  return { text: "", faint: true };
}

/** A value typed or picked in a cell, as what it sets: a pick's value by its words (any case) or its value; else as typed. */
export function cellValue(cell: TCell, typed: string): string | null {
  const e = cell.edit;
  if (!e) return null;
  const v = typed.trim();
  if (e.kind === "pick") {
    const o = e.options.find((x) => x.label.toLowerCase() === v.toLowerCase()) ?? e.options.find((x) => x.value.toLowerCase() === v.toLowerCase());
    return o ? o.value : null;
  }
  if (e.kind === "number") {
    if (v === "" || !Number.isFinite(Number(v))) return null;
    return String(Math.max(e.min ?? -Infinity, Math.min(e.max ?? Infinity, Number(v))));
  }
  return typed;
}

/** Ids by the sheet they're on, for the changes made a sheet at a time. */
function bySheet(ts: Extract<TThing, { kind: "el" }>[]): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (const t of ts) m.set(t.page.id, [...(m.get(t.page.id) ?? []), t.el.id]);
  return m;
}

/**
 * A column set on several rows at once (v0.9 E477, ruled 16:43; E467): what each takes, as several picked in Properties
 * take it (P18), one undo (the caller's). `value` is the setting's own (a pick's value, a figure, words); a row the column
 * doesn't apply to is left as it is. The device is the caller's to give (`setDevices`), as it may come from the library.
 */
export function setColumn(project: Project, things: TThing[], key: string, value: string): void {
  const els = things.filter((t): t is Extract<TThing, { kind: "el" }> => t.kind === "el");
  const wires = things.filter((t): t is Extract<TThing, { kind: "wire" }> => t.kind === "wire");
  if (key.startsWith("p:")) {
    const k = key.slice(2);
    // A terminal's strip: those set alone, the ones after them left where they are (E806).
    if (k === "strip" && els.length && els.every((t) => t.el.symbol === "terminal")) return putOnStrips(project, els.map((t) => ({ id: t.el.id, strip: value })));
    for (const t of els) {
      const row = ownRows(project, t.el).get(k);
      if (!row || row.editor.kind === "read" || (isBar(t.el) && (k === "colour" || k === "dist"))) continue;
      const p = requireSymbol(t.el.symbol).params.find((x) => x.key === k);
      if (!p) continue;
      const v: ParamValue = p.type === "number" ? Math.max(p.min ?? -Infinity, Math.min(p.max ?? Infinity, Number(value))) : paramValue(p, value);
      if (p.type === "number" && !Number.isFinite(v as number)) continue;
      // An unwired isolator given a function takes the poles last set for it (v0.8 E369), as in Properties.
      if (t.el.symbol === "isolator" && k === "function" && !hasWires(project, t.el.id)) updateElementAnywhere(project, t.el.id, { params: { function: v, poles: newPoles(project, String(v)) } });
      else updateElementAnywhere(project, t.el.id, { params: { [k]: v } });
    }
  }
  switch (key) {
    case "tag":
      // A plant view's tag renames its plant (v0.9 E595), once a plant: two plants given one tag are refused, saying so.
      for (const id of new Set(els.flatMap((t) => viewedPlant(project, t.el)?.id ?? []))) updatePlant(project, id, { tag: value });
      break;
    case "label":
      for (const t of els) updateElementAnywhere(project, t.el.id, { label: value });
      break;
    case "legend":
      for (const t of els) if (takesLegend(project, t.el)) updateElementAnywhere(project, t.el.id, { params: { legend: value.trim() } });
      break;
    case "labelWidth":
    case "textWidth": {
      const w = Math.max(0, Math.min(150, Math.round(Number(value))));
      if (!Number.isFinite(w)) break;
      for (const t of els) if (key === "labelWidth" ? takesLabel(t.el) : isView(t.el)) updateElementAnywhere(project, t.el.id, { params: { labelWidth: w } });
      break;
    }
    case "fixed": {
      const on = value === "1";
      setTagLocks(project, els.filter((t) => fixable(project, t.el)).map((t) => t.el.id), on);
      for (const w of wires) setConductorNumber(project, w.cond.id, w.cond.number, on);
      break;
    }
    case "termsOn":
      for (const t of els) if (isView(t.el)) setViewSide(project, t.page.id, t.el.id, value as ViewSide);
      break;
    case "ptext":
      for (const t of els) if (isView(t.el) || t.el.symbol === "link") updateElementAnywhere(project, t.el.id, { params: { ptext: value === "down" ? "down" : "" } });
      break;
    case "testFeed":
      for (const [pg, ids] of bySheet(els.filter((t) => t.el.symbol === "lamp" && t.el.params.testPin === true))) setLampTestFeed(project, pg, ids, value || null);
      break;
    case "rotation":
      for (const [pg, ids] of bySheet(els.filter((t) => canRotate(t.el) && turnsOf(t.el.symbol).includes(Number(value) as Rotation)))) setRotation(project, pg, ids, Number(value) as Rotation);
      break;
    case "flip":
      for (const [pg, ids] of bySheet(els.filter((t) => canFlip(t.el)))) setFlip(project, pg, ids, value === "1");
      break;
    case "size":
      setWireSizes(project, project.pages.flatMap((pg) => pg.segments.filter((s) => wires.some((w) => w.cond.id === s.conductor))), value);
      break;
    case "cable":
      for (const w of wires) setConductorCable(project, w.cond.id, value);
      break;
    case "colour":
      // Set on its legs, each wire's all (as Properties' several, DR-115), a stripe set by hand kept; *Auto* gives them back.
      for (const w of wires) {
        if (value === AUTO_WORD) setWireColour(project, w.page.id, w.legs.map((s) => s.id), null);
        else for (const s of w.legs) setWireColour(project, w.page.id, [s.id], coreCode(value, s.colourSet ? coreParts(s.colour).stripe : ""));
      }
      break;
    case "stripe":
      for (const w of wires) {
        const legs = w.legs.filter((s) => s.colourSet && coreParts(s.colour).main && coreParts(s.colour).main !== "GnYe");
        for (const s of legs) setWireColour(project, w.page.id, [s.id], coreCode(coreParts(s.colour).main, value));
      }
      break;
    case "wkind":
      for (const w of wires) {
        const free = w.legs.filter((s) => !fromIncomer(w.page, s)).map((s) => s.id);
        if (free.length) setWireKind(project, w.page.id, free, { field: value === "auto" ? null : value === "field" });
      }
      break;
  }
}

export { fillDown } from "./grid";
