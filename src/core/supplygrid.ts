/**
 * The Supplies window as a spreadsheet (E812, ruled 30 Dec 2026, 21:18): a row a conductor, its supply's name, system and
 * voltage on each, repeated as a plant's tag is on its points' rows; a switched line under what it's switched from. What
 * each cell says, takes and sets; the picked one's property list is made of the same.
 */
import type { GridRow } from "./grid";
import { EARTH_DIST, ROLE_NAMES, SUPPLY_SYSTEMS, VOLTAGES_OFFERED, WIRE_ROWS, WIRE_SIZES, roleFeeds, roleLetter, systemOf, toNeutral, voltageBand, type Distribution, type Project, type Supply, type SupplySystem, type WireRow } from "./model";
import { OpError, conductorsOf, deleteSupply, deleteSwitchedLine, distParamKeys, setSwitchedFrom, setWireRow, supplyTree, switchableFrom, updateDistribution, updateSupply } from "./ops";
import { runs } from "./modules";
import { panBusbars, panName } from "./pan";
import { circuitOf } from "./sim";
import { switchings } from "./supplies";
import { throughs } from "./feeds";
import { displayTag } from "./tags";
import { resolveFields } from "./fields";
import { WIRE_COLOURS, colourName, coreCode, coreParts, knownColour } from "./wirecolours";
import { coreChoices, stripeChoices } from "./wirepage";
import { lineSize, wireRowsOf } from "./wiresizes";

export type SCol = "supply" | "system" | "voltage" | "role" | "name" | "tag" | "byName" | "byTerminal" | "colour" | "size" | "fed" | "sheets";
/** All of them in sight (v0.9 E868): a tick's long name on two lines, and the two that are read from the drawing in the room the rest leave. */
export const SUPPLY_COLS: { key: SCol; label: string; w: number; least?: number; drop?: true; wrap?: true; gives?: "words" }[] = [
  { key: "supply", label: "Supply", w: 104 },
  { key: "system", label: "System", w: 128, drop: true },
  { key: "voltage", label: "Voltage", w: 74, drop: true },
  { key: "role", label: "Role", w: 104 },
  { key: "name", label: "Conductor", w: 88 },
  { key: "tag", label: "Wire number", w: 62, wrap: true },
  { key: "byName", label: "Mark with name", w: 70, wrap: true },
  { key: "byTerminal", label: "Number by terminal", w: 76, wrap: true },
  { key: "colour", label: "Colour", w: 106, drop: true },
  { key: "size", label: "Size", w: 62, drop: true },
  { key: "fed", label: "Fed through", w: 180, least: 110, gives: "words" },
  { key: "sheets", label: "Sheets", w: 78, least: 66, gives: "words" },
];

export interface SupplyRow {
  /** Its conductor's. */
  id: string;
  supply: Supply;
  d: Distribution;
  /** Its supply's first: what's its supply's stands black on it, and grey on the rest. */
  first: boolean;
  /** How far under its supply's own line it is, a switched one. */
  depth: number;
}
export function supplyRows(project: Project): SupplyRow[] {
  return project.supplies.flatMap((supply) => supplyTree(project, supply.id).map(({ d, depth }, i) => ({ id: d.id, supply, d, first: i === 0, depth })));
}

/** The sheets with a block or a rail on a conductor. */
export const sheetsOn = (project: Project, id: string): number[] => project.pages.filter((pg) => pg.elements.some((e) => distParamKeys(e).some((k) => e.params[k] === id))).map((pg) => pg.number);
/** The size a line given none has from the one it's switched from (v0.9 E921), and whose it is: *1.0, CCT's*. */
export function sizeGiven(project: Project, d: Distribution): string {
  const { size, line } = d.size ? { size: "", line: undefined } : lineSize(project, d);
  return size ? `${size}, ${project.distributions.find((x) => x.id === line)?.name ?? "its line"}'s` : "";
}
/** Them as they're said: *9–20, 23*. */
export const sheetsSaid = (project: Project, id: string): string => runs(sheetsOn(project, id).map((n) => [n, String(n)] as const));
/** The blocks and rails on it, on every sheet. */
export const barsOnConductor = (project: Project, id: string): number => project.pages.reduce((n, pg) => n + pg.elements.filter((e) => distParamKeys(e).some((k) => e.params[k] === id)).length, 0);

/**
 * The built-in rows under the supplies (v0.9 E921, E952): a signal's wires, an external extra-low voltage's and an external
 * low one's, each with a colour and a size, set there and nowhere else.
 */
export const BUILT_ROWS = (Object.keys(WIRE_ROWS) as WireRow[]).map((row) => ({ id: `row:${row}`, row, name: WIRE_ROWS[row] }));
export const builtRow = (id: string): WireRow | undefined => BUILT_ROWS.find((r) => r.id === id)?.row;
/** Which wires each is, said where it's picked. */
export const ROW_SAYS: Record<WireRow, string> = {
  signals: "A wire on a controller's input or its analogue output, whatever feeds it through a contact, and one on any other IO point that no supply feeds, with what it goes on through. Straight on a rail or a block it's the supply's, and a relay output's stays its supply's, switched.",
  "external-elv": "A wire with someone else's voltage, which the panel only switches: a drive's own 24 V out through a contact and back to its enable, or a fire alarm's onto a relay, with what it goes on through. It stays live with the panel's isolator off. One that reaches a controller's input is a signal.",
  "external-lv": "The same at a low voltage, somebody else's mains: a wire whose point says so in its Signal (Relay, 230 V AC; Voltage, 230 V AC), or one fed by a power output of plant outside the panel. The panel's own supply, on its way to its isolator, isn't one: those wires are set by hand.",
};
/** What a cell of one says. */
export function builtText(project: Project, row: WireRow, col: SCol): string {
  const own = project.wireRows?.[row];
  return col === "supply" ? WIRE_ROWS[row] : col === "system" ? "Built in" : col === "colour" ? (own?.colour ? colourName(own.colour) : "") : col === "size" ? (own?.size ?? "") : "";
}
/** The wires each takes in, and the sheets they're on. */
export function builtOn(project: Project): Record<WireRow, { wires: number; sheets: string }> {
  const on = wireRowsOf(project);
  const said = (row: WireRow) => {
    const pages = project.pages.filter((pg) => pg.segments.some((s) => on.get(s.id) === row));
    const wires = new Set(pages.flatMap((pg) => pg.segments.filter((s) => on.get(s.id) === row).map((s) => s.conductor))).size;
    return { wires, sheets: runs(pages.map((pg) => [pg.number, String(pg.number)] as const)) };
  };
  return { signals: said("signals"), "external-elv": said("external-elv"), "external-lv": said("external-lv") };
}

/** What a cell says, in words. */
export function supplyText(project: Project, r: SupplyRow, col: Exclude<SCol, "fed" | "sheets">): string {
  const { d, supply: s } = r;
  switch (col) {
    case "supply":
      return s.name;
    case "system":
      return systemOf(s.system).label;
    case "voltage":
      return s.voltage ? `${s.voltage} V` : "";
    case "role":
      return d.from ? `from ${project.distributions.find((x) => x.id === d.from)?.name ?? "?"}` : ROLE_NAMES[d.role];
    case "name":
      return d.name;
    case "tag":
      return d.tag === undefined ? "" : String(d.tag);
    case "byName":
      return d.markWithName ? "Yes" : "No";
    case "byTerminal":
      return d.numberByTerminal ? "Yes" : "No";
    case "colour":
      return d.colour ? colourName(d.colour) : "";
    case "size":
      return d.size ?? "";
  }
}

/** A system as it's typed: its name, or the start of it, *3 phase*, *DC*. */
export function readSystem(typed: string): SupplySystem | undefined {
  const t = typed.trim().toLowerCase().replace(/^1(?=\s*-?\s*p)/, "single ").replace(/^3(?=\s*-?\s*p)/, "three ").replace(/-/g, " ").replace(/\bph\b/, "phase").replace(/\s+/g, " ");
  if (!t) return undefined;
  const says = SUPPLY_SYSTEMS.map((s) => ({ value: s.value, t: s.label.toLowerCase() }));
  return (says.find((s) => s.t === t || s.value === typed.trim()) ?? says.find((s) => s.t.startsWith(t)))?.value;
}
/** Volts as they're typed (*24*, *24 V*, *230 V AC*): 0 for none. */
export function readVolts(typed: string): number | undefined {
  const t = typed.trim();
  if (!t || t === "–") return 0;
  const m = /^(\d+(?:[.,]\d+)?)\s*(?:v|volts?)?\s*(?:ac|dc)?$/i.exec(t);
  return m ? Number(m[1]!.replace(",", ".")) : undefined;
}
/** A colour as it's typed or listed: *Brown*, *Bn*, *Blue / White*, *BuWh*; "" for none. */
export function readColour(typed: string): string | undefined {
  const t = typed.trim();
  if (!t || /^(none|–)$/i.test(t)) return "";
  const parts = t.split("/").map((x) => knownColour(x.trim()));
  const known = (c: string) => WIRE_COLOURS.some((x) => x.code === c);
  if (parts.length === 2 && parts.every(known)) return coreCode(parts[0]!, parts[1]!);
  const one = knownColour(t);
  const { main, stripe } = coreParts(one);
  return known(main) && (!stripe || known(stripe)) ? one : undefined;
}
export const notColour = (typed: string): string => `${typed.trim()} isn't a colour here: Brown, Bn, Blue / White`;
const yes = (v: string) => /^(yes|y|1|true|✓)$/i.test(v.trim());

/** One cell set, by its words; refused (an `OpError`) where they say nothing it knows. One gone with a change before it is left. */
export function setSupplyCell(project: Project, id: string, col: SCol, typed: string): void {
  if (id === EARTH_DIST) throw new OpError("The Earth's built in: there's nothing to set");
  const row = builtRow(id);
  if (row) {
    if (col !== "colour" && col !== "size") throw new OpError(`${WIRE_ROWS[row]} is built in: its colour and its size are what's set`);
    const colour = col === "colour" ? readColour(typed) : undefined;
    if (col === "colour" && colour === undefined) throw new OpError(notColour(typed));
    return setWireRow(project, row, col === "colour" ? { colour } : { size: typed.trim().replace(/\s*mm(²|2|\^2)?$/i, "") });
  }
  const d = project.distributions.find((x) => x.id === id);
  if (!d) return;
  const v = typed.trim();
  switch (col) {
    case "supply":
      if (project.supplies.find((s) => s.id === d.supply)?.name !== v) updateSupply(project, d.supply, { name: v });
      return;
    case "system": {
      const system = readSystem(v);
      if (!system) throw new OpError(`${v || "Nothing"} isn't a system: ${SUPPLY_SYSTEMS.map((s) => s.label).join(", ")}`);
      // A name that's still the letter its role gave it, on nothing yet, goes with its role (a new supply's *L*, on DC now, is
      // *+V*); one typed, or with a block or a rail on it, is kept.
      const own = conductorsOf(project, d.supply).filter((x) => x.name === roleLetter(x.role) && !barsOnConductor(project, x.id)).map((x) => x.id);
      updateSupply(project, d.supply, { system });
      for (const x of conductorsOf(project, d.supply)) if (own.includes(x.id)) x.name = roleLetter(x.role);
      return;
    }
    case "voltage": {
      const volts = readVolts(v);
      if (volts === undefined) throw new OpError(`${v} isn't a voltage: type its volts, 24 or 230`);
      updateSupply(project, d.supply, { voltage: volts });
      return;
    }
    case "role": {
      if (!d.from) throw new OpError(`${d.name}'s role is its supply's system's: change the System`);
      const said = v.replace(/^(switched\s+)?from\s+/i, "").toLowerCase();
      const from = switchableFrom(project, d.supply, d.id).find((x) => x.id === v || x.name.toLowerCase() === said);
      if (!from) throw new OpError(`${d.name} can't be switched from ${v || "nothing"}: pick a line of its supply`);
      setSwitchedFrom(project, d.id, from.id);
      return;
    }
    case "name":
      return void updateDistribution(project, id, { name: v });
    case "tag":
      return void updateDistribution(project, id, { tag: v });
    case "byName":
      return void updateDistribution(project, id, { markWithName: yes(v) });
    case "byTerminal":
      return void updateDistribution(project, id, { numberByTerminal: yes(v) });
    case "colour": {
      const colour = readColour(v);
      if (colour === undefined) throw new OpError(notColour(v));
      return void updateDistribution(project, id, { colour });
    }
    case "size":
      return void updateDistribution(project, id, { size: v.replace(/\s*mm(²|2|\^2)?$/i, "") });
    default:
      throw new OpError("That's read from the drawing");
  }
}

/**
 * Rows deleted: a supply where every conductor its system gives it is among them, else the switched lines alone. How many of
 * each went, how many blocks and rails that leaves local, and any of a supply's own left, its system's to say.
 */
export function deleteSupplyRows(project: Project, ids: readonly string[]): { supplies: number; lines: number; bars: number; kept: string[] } {
  const whole = project.supplies.filter((s) => conductorsOf(project, s.id).every((d) => ids.includes(d.id)));
  const under = (d: Distribution) => whole.some((s) => s.id === d.supply);
  const bars = project.distributions.filter((d) => under(d) || (d.from && ids.includes(d.id))).reduce((n, d) => n + barsOnConductor(project, d.id), 0);
  const lines = project.distributions.filter((d) => ids.includes(d.id) && d.from && !under(d));
  const kept = project.distributions.filter((d) => ids.includes(d.id) && !d.from && d.supply && !under(d)).map((d) => d.name);
  for (const s of whole) deleteSupply(project, s.id);
  for (const d of lines) deleteSwitchedLine(project, d.id);
  return { supplies: whole.length, lines: lines.length, bars, kept };
}

/** What a conductor's fed through, read from the drawing (E49, v0.9 E396): what switches a switched line, what a supply's own comes through. */
export function fedThrough(project: Project): Map<string, { text: string; warn?: string }> {
  const out = new Map<string, { text: string; warn?: string }>();
  const circuit = circuitOf(project);
  const [switching, through, pans] = [switchings(project, circuit), throughs(project, circuit), panBusbars(project)];
  const names = (ids: readonly string[]) => ids.map((x) => switchName(project, x)).join(", then ");
  for (const d of project.distributions) {
    if (!d.from) {
      const t = through.get(d.id);
      if (t) out.set(d.id, { text: t.parts.length ? names(t.parts) : t.from ? `straight from ${switchName(project, t.from)}` : "" });
      continue;
    }
    const from = project.distributions.find((x) => x.id === d.from)?.name ?? "its line";
    const s = switching.get(d.id);
    // On no sheet yet, there's nothing to read.
    if (!s?.drawn) out.set(d.id, { text: "" });
    // A neutral fed straight is right: a three-pole isolator leaves a board's (v0.9 E161).
    else if (s.straight && !roleFeeds(d.role)) out.set(d.id, { text: `straight from ${from}` });
    else if (!s.reached && !roleFeeds(d.role)) out.set(d.id, { text: "", warn: `Nothing on the drawing joins it to ${from}` });
    else if (s.straight) out.set(d.id, { text: `straight from ${from}`, warn: `Wired straight to ${from}: nothing switches it` });
    else if (!s.reached) out.set(d.id, { text: "", warn: `Nothing on the drawing switches it from ${from}` });
    // A pan's own line (v0.9 E396): which pan's, read from its incomer.
    else out.set(d.id, { text: `${names(s.switches)}${pans.get(d.id) ? ` (${panName(pans.get(d.id)!.asm)}'s ${pans.get(d.id)!.line < 0 ? "neutral" : "busbar"})` : ""}` });
  }
  return out;
}
/** A switch as it's named there: its tag and label, or a plant's tag and point. */
function switchName(project: Project, id: string): string {
  const m = /^plant:([^:]+):(.+)$/.exec(id);
  if (m) return `${project.plant.find((x) => x.id === m[1])?.tag || "Plant"} ${m[2]}`;
  const el = project.pages.flatMap((pg) => pg.elements).find((e) => e.id === id);
  return el ? [displayTag(el, project), resolveFields(el.label, project).replace(/\s+/g, " ").trim()].filter(Boolean).join(" ") : id;
}

/** How a supply's rails are drawn, by its voltage's band. */
export function bandSays(s: Supply): string {
  const b = voltageBand(s);
  return b === "lv" ? "Low voltage: rails drawn heavy" : b === "elv" ? "Extra-low voltage: rails drawn light" : "No voltage yet: rails drawn light";
}
/** One of the built-in rows, picked, as the property grid's (v0.9 E921, E952). */
export function builtProps(project: Project, row: WireRow, on: { wires: number; sheets: string }): GridRow[] {
  const own = project.wireRows?.[row];
  const { main, stripe } = coreParts(own?.colour);
  const c = WIRE_ROWS[row];
  return [
    { id: "colour", category: c, label: "Colour", value: main, editor: { kind: "colour", options: coreChoices(undefined) }, why: "Every wire that's one has it, unless it's given its own. None: each takes the colour of what it's connected to" },
    { id: "stripe", category: c, label: "Stripe", value: stripe, editor: { kind: "colour", options: stripeChoices() }, why: "A second colour along it", ...(main ? {} : { off: "Pick its colour first" }) },
    { id: "size", category: c, label: "Size", value: own?.size ?? "", editor: { kind: "combo", unit: "mm²", options: WIRE_SIZES.map((x) => ({ value: x, label: x })), placeholder: "None given" }, why: "Every wire that's one has it, unless it's given its own" },
    { id: "wires", category: c, label: "Wires", value: String(on.wires), shown: on.wires ? `${on.wires}, on ${/^\d+$/.test(on.sheets) ? "sheet" : "sheets"} ${on.sheets}` : "None on the drawing yet", editor: { kind: "read" }, why: "Read from the drawing and Design" },
  ];
}
/** What one of them's changed to: its colour and stripe are one. */
export function builtSets(project: Project, row: WireRow, id: string, value: string): { colour?: string; size?: string } {
  const { main, stripe } = coreParts(project.wireRows?.[row]?.colour);
  return id === "size" ? { size: value } : { colour: id === "stripe" ? coreCode(main, value) : coreCode(value, stripe) };
}

/** The picked row as the property grid's: its supply's, then its own. */
export function supplyProps(project: Project, r: SupplyRow, fed: { text: string; warn?: string } | undefined): GridRow[] {
  const { d, supply: s } = r;
  const { main, stripe } = coreParts(d.colour);
  const three = (s.system === "3ph" || s.system === "3ph-n") && s.voltage > 0;
  const sheets = sheetsSaid(project, d.id);
  const [a, b] = ["Supply", "Conductor"];
  return [
    { id: "supply", category: a, label: "Name", value: s.name, editor: { kind: "text" }, why: "One voltage system: Mains, Controls. Its conductors are what blocks and rails pick, joined on every sheet" },
    { id: "system", category: a, label: "System", value: s.system, editor: { kind: "select", options: SUPPLY_SYSTEMS.map((x) => ({ value: x.value, label: x.label })) }, why: `Its conductors: ${systemOf(s.system).roles.map((x) => ROLE_NAMES[x]).join(", ")}. Another system adds or takes away conductors; one that goes leaves its blocks and rails local` },
    { id: "voltage", category: a, label: "Voltage", value: s.voltage ? String(s.voltage) : "", editor: { kind: "combo", unit: "V", options: VOLTAGES_OFFERED[s.system].map((v) => ({ value: String(v), label: String(v) })), placeholder: "None yet" }, why: `${three ? `Between lines: ${toNeutral(s.voltage)} V to neutral. ` : ""}${bandSays(s)}` },
    { id: "role", category: b, label: d.from ? "Switched from" : "Role", value: d.from ?? d.role, ...(d.from ? {} : { shown: ROLE_NAMES[d.role] }), editor: d.from ? { kind: "select", options: switchableFrom(project, s.id, d.id).map((x) => ({ value: x.id, label: x.name })) } : { kind: "read" }, why: d.from ? "Any line of its supply, a switched one too, or its neutral. It shares the supply's voltage and return" : "What it is in its supply's system" },
    { id: "name", category: b, label: "Name", value: d.name, editor: { kind: "text" }, why: "Printed beside its blocks and rails: L1, N, CCT, 0V" },
    { id: "tag", category: b, label: "Wire number", value: d.tag === undefined ? "" : String(d.tag), editor: { kind: "number", min: 0, step: 1 }, why: "Every wire on it carries this number. 0 is fine, for a 0 V", ...(d.markWithName ? { off: "Not printed: its wires are marked with its name. Kept for when that's unticked" } : {}) },
    { id: "byName", category: b, label: "Mark with name", value: d.markWithName ? "1" : "0", editor: { kind: "tick" }, why: "Its wires are marked with its name in place of its number: on the drawing, the wire list and the schedules" },
    { id: "byTerminal", category: b, label: "Number by terminal", value: d.numberByTerminal ? "1" : "0", editor: { kind: "tick" }, why: "A wire on it that reaches a terminal takes the terminal's number, as a pan's neutral does" },
    { id: "colour", category: b, label: "Colour", value: main, editor: { kind: "colour", options: coreChoices(undefined) }, why: "Its blocks', rails' and wires' colour, unless one's given its own" },
    { id: "stripe", category: b, label: "Stripe", value: stripe, editor: { kind: "colour", options: stripeChoices() }, why: "A second colour along it", ...(main ? {} : { off: "Pick its colour first" }) },
    { id: "size", category: b, label: "Size", value: d.size ?? "", editor: { kind: "combo", unit: "mm²", options: WIRE_SIZES.map((x) => ({ value: x, label: x })), placeholder: sizeGiven(project, d) || "None given" }, why: "Every wire on it has it, and what it feeds, unless one's given its own. A line given none has the one's it's switched from" },
    { id: "fed", category: b, label: "Fed through", value: fed?.text ?? "", shown: fed?.text || (sheets ? "Nothing found" : "On no sheet yet"), editor: { kind: "read" }, why: "Read from the drawing", ...(fed?.warn ? { check: { level: "warning", why: fed.warn } } : {}) },
    { id: "sheets", category: b, label: "Sheets", value: sheets, shown: sheets || "None yet", editor: { kind: "read" }, why: "Those with a block or a rail on it" },
  ];
}
/** One of those rows changed: the cell it sets, and what to. */
export function supplyPropSets(d: Distribution, id: string, value: string): { col: SCol; value: string } {
  const { main, stripe } = coreParts(d.colour);
  if (id === "colour") return { col: "colour", value: coreCode(value, stripe) };
  if (id === "stripe") return { col: "colour", value: coreCode(main, value) };
  return { col: id as SCol, value };
}
