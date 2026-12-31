/**
 * The Supplies window as a spreadsheet (E812, ruled 30 Dec 2026, 21:18): a row a conductor, its supply's name, system and
 * voltage on each, repeated as a plant's tag is on its points' rows; a switched line under what it's switched from. What
 * each cell says, takes and sets; the picked one's property list is made of the same.
 */
import type { GridRow } from "./grid";
import { EARTH_DIST, ROLE_NAMES, SUPPLY_SYSTEMS, VOLTAGES_OFFERED, WIRE_SIZES, roleFeeds, roleLetter, systemOf, toNeutral, voltageBand, type Distribution, type Project, type Supply, type SupplySystem } from "./model";
import { OpError, addSupply, addSwitchedLine, conductorsOf, deleteSupply, deleteSwitchedLine, distParamKeys, setSwitchedFrom, supplyTree, switchableFrom, updateDistribution, updateSupply } from "./ops";
import { nextName } from "./devices";
import { runs } from "./modules";
import { panBusbars, panName } from "./pan";
import { circuitOf } from "./sim";
import { switchings } from "./supplies";
import { throughs } from "./feeds";
import { displayTag } from "./tags";
import { resolveFields } from "./fields";
import { WIRE_COLOURS, colourName, coreCode, coreParts, knownColour } from "./wirecolours";
import { coreChoices, stripeChoices } from "./wirepage";

export type SCol = "supply" | "system" | "voltage" | "role" | "name" | "tag" | "byName" | "byTerminal" | "colour" | "size" | "fed" | "sheets";
export const SUPPLY_COLS: { key: SCol; label: string; w: number; least?: number; drop?: true }[] = [
  { key: "supply", label: "Supply", w: 130 },
  { key: "system", label: "System", w: 130, drop: true },
  { key: "voltage", label: "Voltage", w: 80, drop: true },
  { key: "role", label: "Role", w: 90 },
  { key: "name", label: "Conductor", w: 100 },
  { key: "tag", label: "Wire number", w: 90 },
  { key: "byName", label: "Mark with name", w: 110 },
  { key: "byTerminal", label: "Number by terminal", w: 130 },
  { key: "colour", label: "Colour", w: 120, drop: true },
  { key: "size", label: "Size", w: 80, drop: true },
  { key: "fed", label: "Fed through", w: 200 },
  { key: "sheets", label: "Sheets", w: 80 },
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
/** Them as they're said: *9–20, 23*. */
export const sheetsSaid = (project: Project, id: string): string => runs(sheetsOn(project, id).map((n) => [n, String(n)] as const));
/** The blocks and rails on it, on every sheet. */
export const barsOnConductor = (project: Project, id: string): number => project.pages.reduce((n, pg) => n + pg.elements.filter((e) => distParamKeys(e).some((k) => e.params[k] === id)).length, 0);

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

/** What a paste of Supplies' rows did: the first conductor of each supply it made, what's here already and left as it is, and what couldn't go in. */
export interface SuppliesPasted {
  made: string[];
  here: string[];
  left: string[];
}
/**
 * Lines that are more rows, a spreadsheet's or another project's (E812), each its cells by column: **a new supply for each
 * name,** with its system and voltage, **each conductor by its role** (in their order where a line says none) and **each
 * switched line under the one it's *from*,** with their names, numbers, colours and sizes. A line with no supply's name is the
 * one above's. The Earth's is built in, and passed over. One that's here already is left as it is; `copies`, whole supplies
 * of this project's own pasted again, each a copy under the next name free.
 */
export function pasteSupplies(project: Project, lines: Partial<Record<SCol, string>>[], copies = false): SuppliesPasted {
  const out: SuppliesPasted = { made: [], here: [], left: [] };
  const said = (l: Partial<Record<SCol, string>>) => l.role?.trim().toLowerCase() ?? "";
  const from = (l: Partial<Record<SCol, string>>) => /^(?:switched\s+)?from\s+(.+)$/i.exec(l.role?.trim() ?? "")?.[1]?.trim();
  const by = new Map<string, Partial<Record<SCol, string>>[]>();
  let above = "";
  for (const l of lines) {
    if (!Object.values(l).some((v) => v?.trim())) continue;
    const name = l.supply?.trim() || above;
    above = name;
    if (name && !(name.toLowerCase() === "earth" && (said(l) === "earth" || !l.voltage))) by.set(name, [...(by.get(name) ?? []), l]);
  }
  for (const [name, ls] of by) {
    const own = ls.filter((l) => !from(l));
    const there = project.supplies.find((s) => s.name === name);
    if (there && !(copies && own.length >= conductorsOf(project, there.id).length)) {
      out.here.push(name);
      continue;
    }
    const say = (l: Partial<Record<SCol, string>>, why: string) => void out.left.push(`${l.name?.trim() || name}: ${why}`);
    const first = ls.find((l) => l.system?.trim());
    const system = first && readSystem(first.system!);
    if (first && !system) say(first, `${first.system!.trim()} isn't a system`);
    const volts = ls.map((l) => l.voltage?.trim()).find(Boolean);
    if (volts && readVolts(volts) === undefined) say(ls[0]!, `${volts} isn't a voltage`);
    const s = addSupply(project, { name: there ? nextName(name, project.supplies.map((x) => x.name)) : name, voltage: readVolts(volts ?? "") ?? 0, system: system ?? "1ph" });
    const its = conductorsOf(project, s.id);
    out.made.push(its[0]!.id);
    // Each by its role, or the next with none given to it; then every one its name at once, so two can change places.
    const took = new Map<Distribution, Partial<Record<SCol, string>>>();
    const roleOf = (d: Distribution) => [ROLE_NAMES[d.role].toLowerCase(), roleLetter(d.role).toLowerCase()];
    for (const l of own) {
      const d = its.find((x) => !took.has(x) && roleOf(x).includes(said(l))) ?? (said(l) ? undefined : its.find((x) => !took.has(x)));
      if (d) took.set(d, l);
      else say(l, said(l) ? `${l.role!.trim()} isn't one of a ${systemOf(s.system).label} supply's` : "it has no more conductors");
    }
    const names = its.map((d) => took.get(d)?.name?.trim() || d.name);
    its.forEach((d, i) => (d.name = names.indexOf(names[i]!) === i ? names[i]! : roleLetter(d.role)));
    const put = (d: Distribution, l: Partial<Record<SCol, string>>, cols: readonly SCol[]) => {
      for (const c of cols) {
        if (!l[c]?.trim()) continue;
        try {
          setSupplyCell(project, d.id, c, l[c]!);
        } catch (e) {
          if (!(e instanceof OpError)) throw e;
          say(l, e.message);
        }
      }
    };
    for (const [d, l] of took) put(d, l, ["tag", "byName", "byTerminal", "colour", "size"]);
    // A switched line under its own, whichever order they come in.
    let waits = ls.filter((l) => from(l));
    for (let n = -1; waits.length && waits.length !== n; ) {
      n = waits.length;
      waits = waits.filter((l) => {
        const line = switchableFrom(project, s.id).find((x) => x.name.toLowerCase() === from(l)!.toLowerCase());
        if (!line) return true;
        put(addSwitchedLine(project, line.id), l, ["name", "tag", "byName", "byTerminal", "colour", "size"]);
        return false;
      });
    }
    for (const l of waits) say(l, `there's no ${from(l)} for it to be switched from`);
  }
  return out;
}
/** What it did, said: how many came in, what's here already, and the first of what couldn't go in. */
export function suppliesPastedSaid(project: Project, r: SuppliesPasted): string {
  const and = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}` : (l[0] ?? ""));
  const names = r.made.map((id) => project.supplies.find((s) => s.id === project.distributions.find((d) => d.id === id)?.supply)?.name ?? "");
  return [
    r.made.length ? `${and(names)} added` : "",
    r.here.length ? `${and(r.here)} ${r.here.length === 1 ? "is" : "are"} here already, left as ${r.here.length === 1 ? "it is" : "they are"}` : "",
    r.left.length ? `${r.left[0]}${r.left.length > 1 ? `, and ${r.left.length - 1} more left out` : ""}` : "",
  ].filter(Boolean).join(". ");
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
    { id: "size", category: b, label: "Size", value: d.size ?? "", editor: { kind: "combo", unit: "mm²", options: WIRE_SIZES.map((x) => ({ value: x, label: x })), placeholder: "None given" }, why: "Every wire on it has it, unless one's given its own" },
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
