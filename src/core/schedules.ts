/**
 * Terminal and cable schedules, generated from the drawing (DESIGN.md §7).
 */
import { blockEndSaid } from "./runs";
import { panFreePoles } from "./pan";
import { fitOrder } from "./fitorder";
import { isSocket } from "./sockets";
import { resolveFields } from "./fields";
import { plantLabel, supplyMark } from "./model";
import { BUILD_ORDER } from "./panel";
import { colourText } from "./wirecolours";
import type { Conductor, Element, GaItem, IoPoint, Page, PlantItem, Project, Segment, TermBlock, TerminalRef } from "./model";
import { columnOf, rotate, type Vec } from "./geometry";
import { channelKind, channelLabel, goesTo, pointOnChannel, pointType, signalSaid, systemGroups } from "./design";
import { ioTypeOf } from "./iotype";
import { Nets, wiringOf } from "./wiring";
import { termsText } from "./points";
import type { XSheet } from "./xlsx";
import { displayTag, elementTexts, partTag } from "./tags";
import { address, printedTerminal } from "./xref";
import { contactorBlock, deviceById, earthBarSize, gaItemDevice, gaWords, plateTag, railNumber, surfaceName, trunkingSaid, trunkingSize } from "./ga";
import { pickSaid } from "./picksaid";
import { spareFuses } from "./panelrows";
import { blockMarked, blockNumbers, blockWidth, levelName, numberSeats, placedStrips, stripBom, stripNames, stripSettingsOf, stripTerminals, terminalFn } from "./strips";
import { markerEnds, termFigures } from "./termrules";
import { elementById, locatedById, plantById, projectMemo, withElementIndex } from "./elementindex";
import { type CoreLeg, coreEnds, coreLegs, coreMark, hasLvCore, isFieldPlant, markedCables, plantAt } from "./cables";
import { controllerName, controllerOfModule, controllersInOrder, moduleTypeName, pointLabel, viewsOf } from "./modules";
import { pointOfPin, printedPin } from "./points";
import { terminalLabel } from "./terminals";
import { isBar, ratedByDevice, ratingDevice } from "./symbols";
import { deviceRatingText, notPicked, terminalColourName } from "./devices";
import { earthConductors, earthWires, isDrain, isEarthBar, isEarthWire, isFieldWire, isOnEarth, legWire, routeOf } from "./wires";
import { markingSupply, railFedTests, supplyOf } from "./conductors";
import { lineSize, wireSizes } from "./wiresizes";
import { lockedBlank } from "./locks";
import { conductorBand } from "./supplies";
import { lineOfWire, linePotential, type Potential } from "./termtable";

interface TerminalRow {
  strip: string;
  terminal: string;
  /** The block it's placed on (v0.9 E411): its number on its strip, its level on a block of two or three; "" on none. */
  block: string;
  where: string;
  wire: string;
  internal: string;
  external: string;
}

/** A core of a field cable (v0.6 E43): its number (E for earth), the plant's terminal, where it lands in the panel, its wire. */
interface CableCore {
  core: string;
  plantTerminal: string;
  panelEnd: string;
  wire: string;
  /** Its size in mm² (v0.7 E33): its own, else its mark's (v0.9 E687); empty with neither, never the panel wire's. */
  size: string;
}

/** A field cable (v0.6 E43): as it's marked across its cores (v0.9 E687), else one per band a field device's cores are in. */
interface FieldCable {
  /** Its plant, each of them where its cores are of several. */
  plant: string;
  description: string;
  /** What its mark says (*SWA 3C 4mm²*); with none, *Low voltage* or *Extra-low voltage*. */
  cable: string;
  cores: CableCore[];
  /** No mark says its cores share a cable: they're only taken to, by their plant and band, and no size is given. */
  assumed?: true;
  /** Where its mark is. */
  where?: string;
}

/** A field cable's rows for a CSV: one a core, the cable's columns on each. */
interface CableCsvRow {
  plant: string;
  description: string;
  cable: string;
  taken: "as marked" | "assumed";
  cores: number;
  core: string;
  plantTerminal: string;
  panelEnd: string;
  wire: string;
  size: string;
}

export const CABLE_COLS: [keyof CableCsvRow, string][] = [
  ["plant", "Plant"],
  ["description", "Description"],
  ["cable", "Cable"],
  ["taken", "Taken"],
  ["cores", "Cores"],
  ["core", "Core"],
  ["plantTerminal", "Plant terminal"],
  ["panelEnd", "Panel end"],
  ["wire", "Wire"],
  ["size", "Size (mm²)"],
];

export const cableCsvRows = (cables: FieldCable[]): CableCsvRow[] =>
  cables.flatMap((c) => c.cores.map((k) => ({ plant: c.plant, description: c.description, cable: c.cable, taken: c.assumed ? "assumed" as const : "as marked" as const, cores: c.cores.length, ...k })));

/** A panel conductor's sizes (v0.7 E33), once each: its lengths can differ (v0.9 E928). */
function sizesOf(project: Project, conductor: string): string {
  const sizes = wireSizes(project);
  return [...new Set(project.pages.flatMap((pg) => pg.segments.filter((s) => s.conductor === conductor).map((s) => sizes.get(s.id)?.size ?? "")).filter(Boolean))].join(", ");
}

export function endName(project: Project, el: Element | undefined, term: string): string {
  if (!el) return "?";
  if (el.symbol === "junction") return "(junction)";
  // A screen's drain (v0.9 E916): a point of the cable's screen, whichever end of it.
  if (el.symbol === "screen") return "Screen";
  const tag = displayTag(el, project);
  if (el.symbol === "terminal") return `${el.params.strip ?? "X1"}:${tag}`;
  // An earth rail, or an earth symbol, says Earth (v0.8 E149): which bar it lands on is the builder's.
  if (isEarthBar(el) || (el.symbol === "earth" && isOnEarth(el))) return "Earth";
  if (isBar(el)) return elementTexts(el, project).name || tag || (el.symbol === "rail" ? "rail" : "busbar");
  // A plant's terminal by what it's called (v0.7 E4): its id, told apart where it's repeated.
  const item = el.symbol === "plant-view" ? project.plant.find((p) => p.id === el.params.plant) : undefined;
  if (item) return `${tag || el.symbol}:${terminalLabel(item, term)}`;
  const block = blockEndSaid(project, el, term);
  if (block) return block;
  // A contact's terminal by its mark (v0.8 E83) after its tag with its pole, R2-37/2:23 (E151); a lamp's as C, S or T.
  return `${partTag(el, project) || el.symbol}:${printedTerminal(project, el, term) ?? printedPin(term)}`;
}

function wireNumber(project: Project, seg: Segment): string {
  return project.conductors.find((c) => c.id === seg.conductor)?.number ?? "";
}

export function natural(a: string, b: string) {
  return a.localeCompare(b, undefined, { numeric: true });
}

export const terminalSchedule = (project: Project): TerminalRow[] => terminalRows(project).map((r) => r.row);
/** The schedule's rows, each with its terminal's id: to go to it, and to set its strip from there (E806). */
export function terminalRows(project: Project): { id: string; row: TerminalRow }[] {
  const rows: { id: string; row: TerminalRow }[] = [];
  // Where each number's placed (v0.9 E411): its block, read from its strip's rail.
  const seats = numberSeats(project);
  // What's on each side of it, in the Terminals window's words (v0.9 E916).
  const doing = terminalsDo(project);
  for (const page of project.pages) {
    for (const el of page.elements) {
      if (el.symbol !== "terminal") continue;
      const does = doing(el.id);
      const seat = seats.get(el.id);
      rows.push({ id: el.id, row: {
        strip: String(el.params.strip ?? "X1"),
        terminal: displayTag(el, project),
        block: seat ? `${seat.no}${seat.block.levels.length > 1 ? `, ${levelName(seat.block.levels.length, seat.level).toLowerCase()}` : ""}` : "",
        where: address(page, el.pos),
        wire: page.segments.filter((s) => s.from[0] === el.id || s.to[0] === el.id).map((s) => wireNumber(project, s)).find(Boolean) ?? "",
        internal: panelSaid(does),
        external: does.field.join(", "),
      } });
    }
  }
  return rows.sort((a, b) => natural(a.row.strip, b.row.strip) || natural(a.row.terminal, b.row.terminal));
}

/** The Terminals schedule's columns (v0.9 E411: its block after its number), its table's and its CSV's. */
export const TERMINAL_COLS: [keyof TerminalRow, string][] = [
  ["strip", "Strip"],
  ["terminal", "Terminal"],
  ["block", "Block"],
  ["where", "Sheet-col"],
  ["wire", "Wire"],
  ["internal", "Internal"],
  ["external", "External"],
];

/** What a terminal does (v0.9 E101): what its wires go to on each side, and where it's drawn (*25 · 37*). */
export interface TerminalDoes {
  /** The parts its wires end at on its field side, and on its panel side, each once; *Earth* last where it's on the earth. */
  field: string[];
  panel: string[];
  /** The supply its panel side is on, as its wires are marked, in its colour (*24V 3*): said after those, never twice. */
  supply?: Potential;
  where: string;
}
/** Its panel side in words: *R11-16/1:11*; *X0:1-54, 24V 3*. */
export const panelSaid = (d: Pick<TerminalDoes, "panel" | "supply">): string => [...d.panel, ...(d.supply ? [d.supply.name] : [])].join(", ");

/**
 * What each terminal does, for the strip window (v0.9 E101) and the *Terminals* schedule (v0.9 E916), so it needn't be
 * looked up on the drawing: the parts its wires end at on its field side (out in the field, or its bottom on a sheet with
 * no boundary) and on its panel side, tees and link ends followed to them; a plant's terminal with the point it's on; and
 * the supply its panel side is on.
 */
export function terminalsDo(project: Project): (id: string) => TerminalDoes {
  type At = { page: Page; seg: Segment; mine: TerminalRef; other: TerminalRef };
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, { e, pg }] as const)));
  const at = new Map<string, At[]>();
  for (const page of project.pages)
    for (const seg of page.segments)
      for (const [mine, other] of [[seg.from, seg.to], [seg.to, seg.from]] as const) at.set(mine[0], [...(at.get(mine[0]) ?? []), { page, seg, mine, other }]);
  const line = lineOfWire(project);
  const named = (el: Element, term: string) => {
    const item = el.symbol === "plant-view" ? project.plant.find((p) => p.id === el.params.plant) : undefined;
    const point = item && pointOfPin(item).get(term);
    return `${endName(project, el, term)}${point ? ` · ${point}` : ""}`;
  };
  /** The real ends a wire comes to, from here: on through tees and link ends; but a rail of the supply it's on (`on`), said once. */
  const endsOf = (x: At, from: string, on?: string): string[] => {
    const out: string[] = [];
    const seen = new Set([x.seg.id]);
    const queue: { ref: TerminalRef; seg: string }[] = [{ ref: x.other, seg: x.seg.id }];
    while (queue.length) {
      const { ref } = queue.pop()!;
      const el = els.get(ref[0])?.e;
      if (!el || el.id === from) continue;
      const through = el.symbol === "junction" ? [el.id] : el.symbol === "link" ? el.links : null;
      if (!through) {
        if (on === undefined || !isBar(el) || el.params.dist !== on) out.push(named(el, ref[1]));
        continue;
      }
      for (const id of through)
        for (const n of at.get(id) ?? []) {
          if (seen.has(n.seg.id)) continue;
          seen.add(n.seg.id);
          queue.push({ ref: n.other, seg: n.seg.id });
        }
    }
    return out;
  };
  return (id) => {
    const it = els.get(id);
    if (!it) return { panel: [], field: [], where: "" };
    const out = (x: At) => els.get(x.other[0])?.e.zone === "external" || (x.page.boundaryY === null && x.mine[1] === "2");
    const [field, panel] = [true, false].map((f) => (at.get(id) ?? []).filter((x) => out(x) === f)) as [At[], At[]];
    const supply = panel.map((x) => line(x.seg.conductor)).find(Boolean);
    const ends = [...new Set(panel.flatMap((x) => endsOf(x, id, supply?.id)))];
    return {
      field: [...new Set(field.flatMap((x) => endsOf(x, id)))],
      panel: [...ends.filter((x) => x !== "Earth"), ...(isOnEarth(it.e) || ends.includes("Earth") ? ["Earth"] : [])],
      ...(supply ? { supply: linePotential(supply) } : {}),
      where: `${it.pg.number} · ${columnOf(it.e.pos[0])}`,
    };
  };
}

/**
 * Field cables (v0.6 E43), one row a cable with its cores under it. **One marked on the drawing is as it's marked** (v0.9
 * E687): the cores a *Cable* is across, whichever plant they're of, each at its own size or the mark's. **Cores with no
 * mark are only assumed to share a cable**, as they're commonly pulled: a field device's (not plant in the panel, not a
 * controller's module) split by band (E29), low-voltage cores in one, extra-low in another; a core on no supply (a 0–10 V
 * signal) is extra-low; earth goes with the low-voltage cable, or with the only one. They're given no size but one a core
 * has of its own. A core is a terminal of the device with a wire on it, listed once however many wires make it up; its
 * panel end is its real end, followed through link ends: the terminal it lands on, else what it's wired to. Its wire is
 * what its marker says (v0.9 E804): the terminal's own number, never the supply's its panel wire has.
 */
export const cableSchedule = (project: Project): FieldCable[] => withElementIndex(project, () => fieldCables(project));
function fieldCables(project: Project): FieldCable[] {
  const { els, conductors, wires } = findsIn(project);
  const earth = earthConductors(project);
  const earthLegs = earthWires(project);
  const band = conductorBand(project);
  const out: FieldCable[] = [];
  const field = project.plant.filter((p) => isFieldPlant(project, p));
  const sorted = [...field].sort((a, b) => natural(tagOf(a), tagOf(b)));
  const inOrder = (a: PlantItem, b: PlantItem) => sorted.indexOf(a) - sorted.indexOf(b);
  const said = (words: (string | undefined)[], by = ", ") => [...new Set(words.filter(Boolean))].join(by);
  // The marked ones, each under its first plant by tag.
  const marked = new Map<string, FieldCable[]>();
  for (const { page, el, cores } of markedCables(project)) {
    const each = cores.map((c) => {
      const ends = coreEnds(c.legs);
      const on = ends.filter((e) => plantAt(project, e));
      const rest = ends.filter((e) => !on.includes(e));
      // Between two field devices and nothing else, the first by tag is its plant and the other its far end.
      const first = on.map((e) => plantAt(project, e)!).sort(inOrder)[0];
      const mine = rest.length ? on : on.filter((e) => plantAt(project, e) === first);
      return { ...c, mine, far: (rest.length ? rest : on.filter((e) => !mine.includes(e))).map((e) => endSaid(project, e.page, e.el, e.t)) };
    });
    const plants = [...new Set(each.flatMap((c) => c.mine.map((e) => plantAt(project, e)!)))].sort(inOrder);
    let n = 0;
    const row: FieldCable = {
      plant: said(plants.map(tagOf)),
      description: said(plants.map((x) => x.description)),
      cable: elementTexts(el, project).cable?.text || `${cores.length}C`,
      where: address(page, el.pos),
      cores: each.map(({ seg, legs, mine, far }) => {
        const sizes = legs.map((l) => legWire(project, l.page, l.seg));
        return {
          core: isEarthWire(project, page, seg) ? "E" : String(++n),
          plantTerminal: said(mine.map((e) => { const x = plantAt(project, e)!; return plants.length > 1 ? `${tagOf(x)}:${terminalLabel(x, e.t)}` : terminalLabel(x, e.t); })),
          panelEnd: said((far.some((e) => e.terminal) ? far.filter((e) => e.terminal) : far).map((e) => e.name)),
          wire: said(legs.map((l) => markerText(project, l.page, l.seg))),
          size: (sizes.find((w) => w.printed) ?? sizes.find((w) => w.size))?.size ?? "",
        };
      }),
    };
    const at = plants[0]!.id;
    marked.set(at, [...(marked.get(at) ?? []), row]);
  }
  for (const item of sorted) {
    out.push(...(marked.get(item.id) ?? []));
    const own = new Set(viewsOf(project, item.id).map((v) => v.el.id));
    // Each wired terminal with a core on it that no mark is across, those cores' legs and their conductors.
    const legsOn = new Map<string, CoreLeg[]>();
    for (const { page, seg, t } of together(wires, own, (x) => x.n)) {
      if (isDrain(project, page, seg) || coreMark(project, coreLegs(project, page, seg))) continue;
      legsOn.set(t, [...(legsOn.get(t) ?? []), { page, seg }]);
    }
    const byPin = new Map([...legsOn].map(([t, legs]) => [t, [...new Set(legs.map((l) => l.seg.conductor))]] as const));
    if (!byPin.size) continue;
    const byOrder = (a: string, b: string) => (item.terminals.indexOf(a) + 1 || 1e9) - (item.terminals.indexOf(b) + 1 || 1e9) || natural(a, b);
    const pins = [...byPin.keys()].sort(byOrder);
    // A core whose every end is another field device's terminal is a cable between the two, listed once, under the first by tag.
    const fieldIds = new Set(field.map((f) => f.id));
    const toDevice = new Map<string, PlantItem>();
    for (const pin of pins) {
      const ends = byPin.get(pin)!.flatMap((c) => conductorEnds(project, els, own, c));
      const other = ends.length && ends.every((x) => x.plant && fieldIds.has(x.plant)) ? project.plant.find((p) => p.id === ends[0]!.plant) : undefined;
      if (other) toDevice.set(pin, other);
    }
    // A core's point's *Earth* or *FE* (v0.9 E611): an earth core either way.
    const earthRole = new Set((item.points ?? []).flatMap((q) => q.pins.filter((t) => q.roles?.[t] === "earth" || q.roles?.[t] === "fe")));
    // An earth core (v0.9 E609): by its point's *Earth* or *FE* role, by an earth wire on it (an earth at either of a leg's own
    // ends), or by its wire being on the Earth alone (PE carried through a plain terminal). A 0 V bonded to the Earth
    // somewhere in the panel is on its own supply, so its core stays a 0 V core.
    const earthAlone = (c: string) => {
      const cond = conductors.get(c);
      return earth.has(c) && !!cond && !supplyOf(project, cond);
    };
    const isEarth = (pin: string) => earthRole.has(pin) || legsOn.get(pin)!.some((l) => earthLegs.has(l.seg.id)) || byPin.get(pin)!.some(earthAlone);
    const core = (pin: string, n: string): CableCore => {
      const ends = byPin.get(pin)!.flatMap((c) => conductorEnds(project, els, own, c));
      // The terminal it lands on in the panel, where there is one.
      const strip = ends.filter((x) => x.terminal);
      const legs = legsOn.get(pin)!;
      return {
        core: n,
        // A port by its name (v0.6 E48); a terminal by its number.
        plantTerminal: terminalLabel(item, pin),
        panelEnd: said((strip.length ? strip : ends).map((x) => x.name)),
        wire: said(legs.map((l) => markerText(project, l.page, l.seg))),
        size: said(legs.map((l) => legWire(project, l.page, l.seg)).filter((w) => w.own).map((w) => w.size)),
      };
    };
    // A set of cores, split by band (E29): low voltage, then extra-low; earth with the low-voltage one, or the only one.
    const cables = (group: string[], to: string) => {
      if (!group.length) return;
      const lv = group.filter((p) => !isEarth(p) && byPin.get(p)!.some((c) => band(c) === "lv"));
      const elv = group.filter((p) => !isEarth(p) && !lv.includes(p));
      const earths = group.filter(isEarth);
      const cable = (name: string, list: string[]): FieldCable => {
        let i = 0;
        return { plant: tagOf(item), description: item.description, cable: `${name}${to}`, assumed: true, cores: list.map((p) => core(p, earths.includes(p) ? "E" : String(++i))) };
      };
      // Its low-voltage cores marked without it, an earth is on its own, not in the extra-low cable (v0.9 E687).
      const alone = !lv.length && earths.length > 0 && (!elv.length || hasLvCore(project, item));
      if (lv.length || alone) out.push(cable("Low voltage", [...lv, ...earths]));
      if (elv.length) out.push(cable("Extra-low voltage", lv.length || alone ? elv : [...elv, ...earths]));
    };
    cables(pins.filter((p) => !toDevice.has(p)).sort(byOrder), "");
    const others = [...new Set(toDevice.values())].sort(inOrder);
    for (const o of others) if (inOrder(item, o) < 0) cables(pins.filter((p) => toDevice.get(p) === o), `, to ${tagOf(o)}`);
  }
  return out;
}

const tagOf = (p: PlantItem) => plantLabel(p);

/** A cable named on a wire or a cable screen (v0.6 E48): a patch lead, a bus cable. */
interface NamedCable {
  cable: string;
  where: string;
  cores: { core: string; from: string; to: string; wire: string; size: string }[];
}

/** A named cable's rows for a CSV: one a core. */
interface NamedCableCsvRow {
  cable: string;
  where: string;
  cores: number;
  core: string;
  from: string;
  to: string;
  wire: string;
  size: string;
}

export const NAMED_CABLE_COLS: [keyof NamedCableCsvRow, string][] = [
  ["cable", "Cable"],
  ["where", "Sheet-col"],
  ["cores", "Cores"],
  ["core", "Core"],
  ["from", "From"],
  ["to", "To"],
  ["wire", "Wire"],
  ["size", "Size (mm²)"],
];

export const namedCableCsvRows = (cables: NamedCable[]): NamedCableCsvRow[] => cables.flatMap((c) => c.cores.map((k) => ({ cable: c.cable, where: c.where, cores: c.cores.length, ...k })));

/**
 * Cables named on the drawing (v0.6 E48), beside the field cables: every
 * wire with a *Cable*, a cable of one core, an earth's or a field core's its
 * own (v0.9 E680, E687), and every *Cable* mark with a type that's across no
 * field plant's core, a cable of the wires it crosses: one that is, is a field
 * cable, listed once. A core's two ends are where its wire ends, link ends
 * and tees followed.
 */
export const namedCables = (project: Project): NamedCable[] => withElementIndex(project, () => cablesNamed(project));
function cablesNamed(project: Project): NamedCable[] {
  const { els, conductors } = findsIn(project);
  const none = new Set<string>();
  const coreOf = (conductor: string, n: number) => {
    const c = conductors.get(conductor);
    const ends = [...new Set(conductorEnds(project, els, none, conductor).map((x) => x.name))];
    return { core: String(n), from: ends[0] ?? "", to: ends.slice(1).join(", "), wire: c?.number ?? "", size: sizesOf(project, conductor) };
  };
  const out: NamedCable[] = [];
  for (const c of project.conductors) {
    if (!c.cable) continue;
    const page = project.pages.find((pg) => !pg.ga && pg.segments.some((x) => x.conductor === c.id));
    const seg = page?.segments.find((x) => x.conductor === c.id);
    out.push({ cable: c.cable, where: page && seg ? address(page, seg.points[0] ?? [0, 0]) : "", cores: [coreOf(c.id, 1)] });
  }
  // A wire of its own with a cable of its own, once: its ends are its own, not its conductor's.
  const told = new Set<string>();
  const inField = new Set(markedCables(project).map((m) => m.el.id));
  for (const page of project.pages)
    for (const seg of page.segments) {
      if (!seg.ownCable || told.has(seg.id)) continue;
      const legs = coreLegs(project, page, seg);
      for (const l of legs) told.add(l.seg.id);
      // Bonded to another wire by a dot, that's where it ends.
      const onto = legs.flatMap((l) => [l.seg.from[0], l.seg.to[0]].filter((id) => l.page.elements.some((e) => e.id === id && e.symbol === "junction") && l.page.segments.some((x) => (x.from[0] === id || x.to[0] === id) && !legs.some((y) => y.seg === x)))).length;
      const ends = [...new Set([...coreEnds(legs).map((e) => endSaid(project, e.page, e.el, e.t).name), ...(onto ? [`wire ${wireNumber(project, seg) || "with no number"}`] : [])])];
      const wire = markerText(project, page, seg);
      out.push({ cable: seg.ownCable, where: address(page, seg.points[0] ?? [0, 0]), cores: [{ core: "1", from: ends[0] ?? "", to: ends.slice(1).join(", "), wire, size: legWire(project, page, seg).size }] });
    }
  for (const page of project.pages) {
    if (page.ga) continue;
    for (const el of page.elements) {
      if (el.symbol !== "screen" || inField.has(el.id) || typeof el.params.cable !== "string" || !el.params.cable.trim()) continue;
      const crossed = screenCores(page, el);
      out.push({ cable: el.params.cable.trim(), where: address(page, el.pos), cores: crossed.map((c, i) => coreOf(c, i + 1)) });
    }
  }
  return out.sort((a, b) => natural(a.where, b.where) || natural(a.cores[0]?.from ?? "", b.cores[0]?.from ?? ""));
}

/**
 * The conductors a cable screen is drawn across (v0.6 E48): wires whose
 * route crosses its line, in order along it. Its own drain wires aren't cores.
 */
export function screenCores(page: Page, el: Element): string[] {
  return [...new Set(screenCrossings(page, el).map((h) => h.conductor))];
}

/**
 * The wires a cable screen is drawn across, each once (v0.8 E342): its segment and its conductor, in order along it.
 * Two cores of one conductor (a common shared by channels) are told apart by their wires.
 */
export function screenCrossings(page: Page, el: Element): { conductor: string; seg: string }[] {
  const span = typeof el.params.span === "number" ? el.params.span : 3;
  const [a, b] = [rotate([-1, 0], el.rot), rotate([span + 1, 0], el.rot)].map(([x, y]) => [x + el.pos[0], y + el.pos[1]] as Vec);
  const across = a![1] === b![1];
  const lo = across ? Math.min(a![0], b![0]) : Math.min(a![1], b![1]);
  const hi = across ? Math.max(a![0], b![0]) : Math.max(a![1], b![1]);
  const at = across ? a![1] : a![0];
  const hits: { conductor: string; seg: string; along: number }[] = [];
  for (const seg of page.segments) {
    if (seg.from[0] === el.id || seg.to[0] === el.id) continue;
    const pts = routeOf(page, seg);
    for (let i = 0; i < pts.length - 1; i++) {
      const [p, q] = [pts[i]!, pts[i + 1]!];
      // A run square to the screen, through its line within its length.
      const [u, v1, v2] = across ? [p[0], p[1], q[1]] : [p[1], p[0], q[0]];
      const square = across ? p[0] === q[0] : p[1] === q[1];
      if (square && u > lo && u < hi && Math.min(v1, v2) <= at && Math.max(v1, v2) >= at) {
        if (!hits.some((h) => h.seg === seg.id)) hits.push({ conductor: seg.conductor, seg: seg.id, along: u });
        break;
      }
    }
  }
  // Each wire once; screenCores gives each conductor once.
  const sorted = hits.sort((x, y) => x.along - y.along);
  return sorted.map(({ conductor, seg }) => ({ conductor, seg }));
}

interface MarkerRow {
  /** What the marker says. */
  text: string;
  /** Where its end lands, named as the Terminals schedule names it (*X1:11-3*, *R1-21:14*; v0.9 E412). */
  end: string;
  /** A wire's or a core's end (a terminal's and a strip's own, v0.8 E317, a schedule of their own since v0.9 E482). */
  what: "wire" | "core, panel end" | "core, field end";
  /** The wire's number on the drawing, and where its end is. */
  wire: string;
  where: string;
  /** The core's colour at that end, as printed (Bu/Wh, v0.6 E47); empty with none. */
  colour: string;
  /** Its wire's size in mm² (v0.7 E33), its own or its supply's; empty with none. */
  size: string;
}

/**
 * What a wire's marker says: a panel wire's the supply's number where it's on one (v0.5 A23), terminal or not, else the
 * terminal it lands on, on this wire or on its conductor (through tees and link ends; the first along the strip, if it
 * lands on two); a field core's its terminal's, whatever it's on; its own number with none. Nothing for a wire locked
 * blank (v0.8 E354) or an earth (v0.9 E609).
 */
function markerText(project: Project, page: Page, seg: Segment): string {
  const cond = project.conductors.find((c) => c.id === seg.conductor);
  if ((cond && lockedBlank(cond)) || isEarthWire(project, page, seg)) return "";
  const supply = !isFieldWire(page, seg) && cond ? markingSupply(project, cond) : undefined;
  if (supply) return supplyMark(supply);
  type At = { el: Element; page: Page };
  const order = (a: At, b: At) => a.page.number - b.page.number || a.el.pos[0] - b.el.pos[0] || a.el.pos[1] - b.el.pos[1];
  const first = (ids: string[], on: (id: string) => At | undefined) => ids.map(on).filter((x): x is At => x?.el.symbol === "terminal").sort(order)[0];
  const term =
    first([seg.from[0], seg.to[0]], (id) => { const el = page.elements.find((e) => e.id === id); return el && { el, page }; }) ??
    first((cond?.terminals ?? []).map(([id]) => id), (id) => locatedById(project, id) ?? undefined);
  const own = cond?.number ?? "";
  return term ? displayTag(term.el, project) || own : own;
}

/**
 * Wire and core markers for a marker supplier (v0.4.x M10): one at each end
 * of each drawn wire where it lands on a terminal or a part (v0.5 A28), both
 * sides of a terminal included, so a wire carried through a boundary
 * terminal to the field has four. A tee (a junction) or a link end isn't a
 * place a marker goes. A panel wire's say the supply's number when it's on
 * one (A23), else the terminal it lands on (the first along the strip, if it
 * lands on two), or with none, its own number. A field core's two ends both
 * say the terminal it goes into at the panel (after v0.6: no longer the
 * device's tag at the field end), or its own number with none. A terminal's
 * number is read from the terminal itself, so a wire numbered by hand still
 * gets the terminal's.
 */
export const wireMarkers = (project: Project): MarkerRow[] => withElementIndex(project, () => markersOf(project));
function markersOf(project: Project): MarkerRow[] {
  const { conductors } = findsIn(project);
  const rows: MarkerRow[] = [];
  for (const page of project.pages) {
    if (page.ga) continue;
    const byId = new Map(page.elements.map((e) => [e.id, e]));
    for (const seg of page.segments) {
      const ends = [seg.from, seg.to].map(([id, t]) => ({ el: byId.get(id), t }));
      if (ends.some((e) => !e.el)) continue;
      const own = wireNumber(project, seg);
      const field = isFieldWire(page, seg);
      const cond = conductors.get(seg.conductor);
      // Locked blank (v0.8 E354): it has no marker. Nor has an earth wire (v0.9 E609): it carries no number.
      if ((cond && lockedBlank(cond)) || isEarthWire(project, page, seg)) continue;
      const text = markerText(project, page, seg);
      const real = (e: (typeof ends)[number]) => e.el!.symbol !== "junction" && e.el!.symbol !== "link";
      // Which end of a field core is in the field: a device out there, not the terminal.
      const fieldEnd = field ? (ends.find((e) => real(e) && e.el!.zone === "external" && e.el!.symbol !== "terminal") ?? ends.find((e) => real(e) && e.el!.symbol !== "terminal")) : undefined;
      // A field core's colour only where it's set by hand (v0.8 E90).
      const colour = field && !seg.colourSet ? "" : colourText(seg.colour);
      // A field core's its own or its mark's (v0.9 E687), never its supply's: that's the panel wire at its terminal.
      const size = legWire(project, page, seg).size;
      for (const e of ends) {
        if (!real(e)) continue;
        const what = !field ? "wire" : e === fieldEnd ? "core, field end" : "core, panel end";
        rows.push({ text, end: endName(project, e.el, e.t), what, wire: own, where: address(page, e.el!.pos), colour, size });
      }
    }
  }
  // A lamp's test wire from a rail by name (v0.8 E142): a panel wire on that supply, both its ends marked.
  for (const f of railFedTests(project)) {
    const text = supplyMark(f.dist);
    // Its two ends: the lamp's test terminal, and the rail it's fed from, by its name (v0.9 E412).
    for (const end of [endName(project, f.el, "LT"), f.dist.name || text]) rows.push({ text, end, what: "wire", wire: text, where: address(f.page, f.el.pos), colour: colourText(f.dist.colour), size: lineSize(project, f.dist).size });
  }
  return rows;
}

/** A terminal strip's markers (v0.8 E317, v0.9 E397): its numbers in the order they're fitted, and its name on its brackets. */
interface StripMarkers {
  strip: string;
  /** Each number's, left to right along its rails, a block's levels upper first. */
  markers: { text: string; where: string }[];
  /** The strip's own name, a group marker on each end bracket where it shows it (v0.9 E405). */
  carriers: number;
  /** What it's on, in words: *its end brackets*. */
  on: string;
  /** 2 where its markers are on both sides (v0.9 E556): each level marked at both its ends, so each number twice. */
  ends: 1 | 2;
}

/**
 * The terminal markers schedule (v0.8 E317): a row a strip, its markers in the order they're fitted, from its rails
 * (v0.9 E397), then any of its numbers on no block yet, in Draft's order; and how many of its name its brackets take
 * where it shows it as a group marker. None for a block that has none (v0.9 E915), an earth's to start, on a block or not.
 */
export function terminalMarkers(project: Project): StripMarkers[] {
  const pageOf = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, { pg, e }] as const)));
  const placed = placedStrips(project);
  return stripNames(project).map((strip) => {
    const markers: StripMarkers["markers"] = [];
    const laid = new Set<string>();
    const mark = (id: string) => {
      const at = pageOf.get(id);
      if (!at || laid.has(id)) return;
      laid.add(id);
      markers.push({ text: displayTag(at.e, project), where: address(at.pg, at.e.pos) });
    };
    let brackets = 0;
    for (const ps of placed.filter((q) => q.rs.strip === strip)) {
      for (const p of ps.pieces) {
        if (p.kind === "bracket") brackets++;
        // One marker a level (v0.9 E904), its number's.
        if (p.piece?.kind === "block") for (const id of blockNumbers(p.piece)) blockMarked(p.piece) ? mark(id) : laid.add(id);
      }
    }
    for (const e of stripTerminals(project, strip)) if (terminalFn(e) !== "earth") mark(e.id);
    const st = stripSettingsOf(project, strip);
    const group = st.group ? brackets : 0;
    return { strip, markers, carriers: group, on: group ? `its end bracket${group > 1 ? "s" : ""}` : "", ends: markerEnds(st.markers) };
  });
}

/**
 * How many markers the *Terminal markers* schedule lists (v0.9 E482): each strip's own on its brackets and its numbers',
 * twice where its markers are on both sides (v0.9 E556).
 */
export function terminalMarkerCount(strips: StripMarkers[]): number {
  return strips.reduce((a, s) => a + s.carriers + s.markers.length * s.ends, 0);
}

/** A strip's row of the *Terminal markers* schedule (v0.8 E317): its numbers as fitted, *each at both ends* where it's marked both sides (v0.9 E556). */
export function stripMarkerRow(s: StripMarkers): { strip: string; markers: string; count: number } {
  const said = s.markers.map((m) => m.text).join(", ");
  return { strip: s.strip, markers: s.ends === 2 && said ? `${said}, each at both ends` : said, count: s.markers.length * s.ends };
}

/**
 * Markers grouped: each text once, with how many, what's ordered from a
 * marker supplier (v0.4.x M10). Wires and cores with the same text are one
 * line (after v0.6): a wire through a boundary terminal to the field is four
 * of its terminal's number. *Goes on* says which they are (v0.8 E169): *Panel wire*, *Field core*, or both,
 * *Panel wire, field core*. Wire markers only since v0.9 E482: a terminal's are a schedule of their own.
 */
export function groupMarkers(rows: MarkerRow[]): { text: string; what: string; count: number }[] {
  const out = new Map<string, { text: string; kinds: Set<string>; count: number }>();
  for (const r of rows) {
    const g = out.get(r.text) ?? { text: r.text, kinds: new Set<string>(), count: 0 };
    g.count++;
    g.kinds.add(r.what === "wire" ? "wire" : "core");
    out.set(r.text, g);
  }
  const goesOn = (k: Set<string>) => (k.has("wire") && k.has("core") ? "Panel wire, field core" : k.has("wire") ? "Panel wire" : "Field core");
  return [...out.values()].map((g) => ({ text: g.text, what: goesOn(g.kinds), count: g.count })).sort((a, b) => natural(a.text, b.text));
}

/** CSV text for a list of rows, for spreadsheets. */
export function toCsv<T extends object>(rows: T[], headers: [keyof T, string][], opts: { header?: boolean; sep?: "," | ";" | "\t" } = {}): string {
  // A separator and a header row as asked (v0.9 E412's *Export as…*): comma and a header to start.
  const sep = opts.sep ?? ",";
  const esc = (v: unknown) => {
    const s = String(v ?? "");
    return s.includes(sep) || /["\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const body = rows.map((r) => headers.map(([k]) => esc(r[k])).join(sep));
  return [...(opts.header === false ? [] : [headers.map(([, h]) => esc(h)).join(sep)]), ...body].join("\n") + "\n";
}

/** The same table as an Excel workbook's sheet (v0.9 E845): its words as they're written, its counts and lengths numbers. */
export function toSheet<T extends object>(name: string, rows: T[], headers: [keyof T, string][]): XSheet {
  const cell = (v: unknown) => (typeof v === "number" ? v : String(v ?? ""));
  return { name, rows: [headers.map(([, h]) => h), ...rows.map((r) => headers.map(([k]) => cell(r[k])))] };
}

// ---------------------------------------------------------------------------
// Marker exports (v0.9 E412, V29, ruled 16:07 and 16:59): plain tables a marking service maps in, one marker a row.

/** A terminal marker, in the order it's fitted: each level's channel along each run, its brackets' group markers apart. */
export interface TerminalMarkerRow {
  strip: string;
  /** Its run on its strip, 1 on, along its rails. */
  run: number;
  /** Its level's channel; on a strip marked both sides (v0.9 E556), with the side it's on: *Upper, field side*. */
  channel: "Upper" | "Middle" | "Lower" | "Bracket" | `${"Upper" | "Middle" | "Lower"}, ${"field" | "panel"} side`;
  /** Its place along its channel of its run, 1 on; a run's two brackets 1 and 2. */
  order: number;
  /** The number alone (16:59), blank on a level with none (C3); the strip's name on a bracket. */
  text: string;
  /** The block's width, or the bracket's, mm: the card's pitch. */
  pitch: number;
  kind: "Terminal" | "Group";
  /** What else Ferrule knows of it, for *Export as…*: its block on its strip, its rail by name. */
  block: string;
  rail: string;
}

/**
 * The terminal markers, in fitted order (V29): for each strip, run by run along its rails, the group marker on its first
 * bracket where the strip shows its name (v0.9 E405), then each channel along the run, upper first (a block of one level
 * is in the upper channel), then the group marker on its last bracket. Every level of every block has one (C3), blank
 * where it has no number; a level holding a ring of numbers (v0.9 E401) says them all, a slash between.
 */
export function terminalMarkerExport(project: Project): TerminalMarkerRow[] {
  const out: TerminalMarkerRow[] = [];
  const f = termFigures(project);
  const placed = placedStrips(project);
  for (const strip of stripNames(project)) {
    const st = stripSettingsOf(project, strip);
    const group = st.group;
    // Each channel's markers at each side it's marked on (v0.9 E556): both, the field side's first.
    const sides: ("field" | "panel" | "")[] = st.markers === "both" ? ["field", "panel"] : [""];
    let run = 0;
    for (const ps of placed.filter((q) => q.rs.strip === strip)) {
      // Its rail named as the layout names it (`railTitle`'s words, read here so Schedules needn't load the table).
      const rail = [`Rail ${railNumber(ps.page, ps.rail)}`, ps.page.ga ? surfaceName(project, ps.page) : ps.page.title].filter(Boolean).join(" · ");
      const runs: { b: TermBlock; no: number }[][] = [[]];
      let no = 0;
      for (const p of ps.rs.pieces) {
        if (p.kind === "gap") {
          if (runs[runs.length - 1]!.length) runs.push([]);
        } else if (p.kind === "block") runs[runs.length - 1]!.push({ b: p, no: ++no });
      }
      for (const blocks of runs.filter((r) => r.length)) {
        run++;
        const bracket = (order: number) => out.push({ strip, run, channel: "Bracket", order, text: strip, pitch: f.bracket, kind: "Group", block: "", rail });
        if (group) bracket(1);
        for (const level of ["Upper", "Middle", "Lower"] as const)
          for (const side of sides) {
            const channel: TerminalMarkerRow["channel"] = side ? `${level}, ${side} side` : level;
            let order = 0;
            for (const { b, no } of blocks)
              b.levels.forEach((l, n) => {
                // None for a block with its markers off, an earth's to start (v0.9 E449).
                if (levelName(b.levels.length, n) !== level || !blockMarked(b)) return;
                const e = l.on ? elementById(project, l.on) : undefined;
                const text = e ? displayTag(e, project) : "";
                out.push({ strip, run, channel, order: ++order, text, pitch: blockWidth(project, strip, b), kind: "Terminal", block: String(no), rail });
              });
          }
        if (group) bracket(2);
      }
    }
  }
  return out;
}

/** A wire marker (V29): its wire, where it lands (*X1:11-3*), what it says and its size, a row a wire end. */
export interface WireMarkerRow {
  wire: string;
  end: string;
  text: string;
  size: string;
  /** What else Ferrule knows of it, for *Export as…*: a wire's or a core's end, its sheet-column and its colour. */
  what: string;
  where: string;
  colour: string;
}

/** The wire markers (V29), one a wire end, as the Markers schedule lists them, with where each lands. */
export function wireMarkerExport(project: Project): WireMarkerRow[] {
  return wireMarkers(project).map((r) => ({ wire: r.wire, end: r.end, text: r.text, size: r.size, what: r.what, where: r.where, colour: r.colour }));
}

/** What to order (V29): each kind of marker by its pitch or size, counted. */
export interface MarkerCountRow {
  kind: string;
  pitch: string;
  count: number;
}

/** Markers counted by kind and by pitch or size, in that order (V29). */
function countMarkers(each: { kind: string; pitch: string }[], kinds: string[]): MarkerCountRow[] {
  const m = new Map<string, MarkerCountRow>();
  for (const { kind, pitch } of each) {
    const r = m.get(`${kind}|${pitch}`) ?? { kind, pitch, count: 0 };
    r.count++;
    m.set(`${kind}|${pitch}`, r);
  }
  return [...m.values()].sort((a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind) || (Number(a.pitch) || 0) - (Number(b.pitch) || 0) || natural(a.pitch, b.pitch));
}

/** The terminal markers' counts (V29; their own since v0.9 E482, for ordering): by pitch, group markers apart. */
export function terminalMarkerCounts(terminals: TerminalMarkerRow[]): MarkerCountRow[] {
  return countMarkers(terminals.map((t) => ({ kind: t.kind, pitch: String(t.pitch) })), ["Terminal", "Group"]);
}

/** The wire markers' counts (V29; their own since v0.9 E482, for ordering): by their wire's size. */
export function wireMarkerCounts(wires: WireMarkerRow[]): MarkerCountRow[] {
  return countMarkers(wires.map((w) => ({ kind: "Wire", pitch: w.size })), ["Wire"]);
}

/** *Export*'s tables (V29, 16:07), each schedule's two since v0.9 E482: their files' columns, fixed. */
export const TERMINAL_MARKER_COLS: [keyof TerminalMarkerRow, string][] = [["strip", "Strip"], ["run", "Run"], ["channel", "Channel"], ["order", "Order"], ["text", "Text"], ["pitch", "Pitch mm"], ["kind", "Kind"]];
export const WIRE_MARKER_COLS: [keyof WireMarkerRow, string][] = [["wire", "Wire"], ["end", "End"], ["text", "Text"], ["size", "Size mm²"]];
/** Each count's figure headed for what it is (v0.9 E482: *Pitch or size* while one file held both). */
export const TERMINAL_MARKER_COUNT_COLS: [keyof MarkerCountRow, string][] = [["kind", "Kind"], ["pitch", "Pitch mm"], ["count", "Count"]];
export const WIRE_MARKER_COUNT_COLS: [keyof MarkerCountRow, string][] = [["kind", "Kind"], ["pitch", "Size mm²"], ["count", "Count"]];
/** What Ferrule knows of each, for *Export as…*'s columns (V29: picked and put in order each time, not saved). */
export const TERMINAL_MARKER_KNOWN: [keyof TerminalMarkerRow, string][] = [...TERMINAL_MARKER_COLS, ["block", "Block"], ["rail", "Rail"]];
export const WIRE_MARKER_KNOWN: [keyof WireMarkerRow, string][] = [...WIRE_MARKER_COLS, ["what", "What"], ["where", "Sheet-col"], ["colour", "Colour"]];

/**
 * *Terminal markers*' *Export* (V29, 16:07; its own since v0.9 E482, ruled 19:54): its table in fitted order and its
 * counts by pitch, in one download, `<ref> terminal markers.zip`: `<ref> terminal markers.csv` and
 * `<ref> terminal marker counts.csv`.
 */
export function terminalMarkerExportFiles(project: Project, ref: string): { name: string; text: string }[] {
  const t = terminalMarkerExport(project);
  return [
    { name: `${ref} terminal markers.csv`, text: toCsv(t, TERMINAL_MARKER_COLS) },
    { name: `${ref} terminal marker counts.csv`, text: toCsv(terminalMarkerCounts(t), TERMINAL_MARKER_COUNT_COLS) },
  ];
}

/**
 * *Wire markers*' *Export* (V29, 16:07; its own since v0.9 E482): its table and its counts by wire size, in one download,
 * `<ref> wire markers.zip`: `<ref> wire markers.csv` and `<ref> wire marker counts.csv`.
 */
export function wireMarkerExportFiles(project: Project, ref: string): { name: string; text: string }[] {
  const w = wireMarkerExport(project);
  return [
    { name: `${ref} wire markers.csv`, text: toCsv(w, WIRE_MARKER_COLS) },
    { name: `${ref} wire marker counts.csv`, text: toCsv(wireMarkerCounts(w), WIRE_MARKER_COUNT_COLS) },
  ];
}

// ---------------------------------------------------------------------------
// Bill of materials (design-v0.2 §8): from the GA sheets and the device table

interface BomRow {
  /** Where it's laid out (v0.9 E1): a surface by its name (*Backplate*), or a layout still on a sheet, as "5". */
  sheet: string;
  item: string;
  maker: string;
  part: string;
  quantity: number;
  unit: string;
  /** The tags (or a label plate's text) it's for. */
  tags: string;
  /** Each of its tags by itself, a label plate's its number (v0.9 E235). */
  names: string[];
  /** Cut to length (rail, trunking, an earth bar), so on the cut list and no part of the build pack's (v0.9 E235). */
  cut?: true;
  /** Screwed down with fixings of its own maker's (a pan assembly), which aren't counted. */
  own?: true;
  /** One of a terminal strip's (v0.9 E911): a block, a plate, a bracket, a jumper, a cover, a fuse or a marker. */
  strip?: true;
  /** A label plate, which the build pack's inventory shows by what it looks like (v0.9 E933). */
  plate?: true;
  /** Something it's picked by isn't said (v0.9 E933): its rating, its voltage, its device. */
  ask?: true;
}

/**
 * A fused terminal's fuse rating, as Draft says it (v0.8 E167): its device's where its device rates it, else its typed
 * *Rating*; empty where none's set. The bill counts fuses by it and the pack names each block's (v0.9 E480).
 */
export function fusedRating(project: Project, e: Element | undefined): string {
  if (!e) return "";
  return ratedByDevice(project, e) ? (deviceRatingText(ratingDevice(project, e)) ?? "") : String(e.params.rating ?? "").trim();
}

/** A fuse's rating as it's read (v0.9 E480): *2A* as *2 A*, *500mA* as *500 mA*; anything else as it's typed. */
export const ratingWords = (r: string): string => r.replace(/^(\d+(?:[.,]\d+)?)\s*(m?A)$/i, (_, n: string, u: string) => `${n} ${u.toLowerCase() === "ma" ? "mA" : "A"}`);
/** A fused terminal's fuse by the one name everywhere it's counted (v0.9 E912): *Fuse, 5×20 mm, 2 A*; *NO RATING* where none's set. */
export const fuseSaid = (r: string): string => `Fuse, 5×20 mm, ${r ? ratingWords(r) : "NO RATING"}`;

/** A line of the *Terminal blocks* schedule (v0.9 E564): a kind of block, or another of the strips' parts. */
export interface TermBlockRow {
  /** A block's short code (v0.9 E490); empty on the strips' other parts. */
  code: string;
  /** Its full name: a block's as the bill says it (v0.9 E565), another part's as the bill counts it. */
  words: string;
  /** The project's own part number, where it's given (V19). */
  part: string;
  quantity: number;
}

/** The strips' other parts in the schedule's order (v0.9 E564, as drafted), each by the words the bill counts it by. */
const STRIP_PARTS: RegExp[] = [/^End bracket,/, /^End plate\b/, /^Partition plate,/, /^Group marker,/, /^Jumper,/, /cover/i, /^Terminal marker,/];

/**
 * The *Terminal blocks* schedule (v0.9 E564, as drafted, for procurement): a line for each kind of block on the whole
 * panel, its short code, its full name (as the bill says it, v0.9 E565), its part number where one's given and how
 * many, in its codes' order; then the strips' other parts as the bill counts them, a line each: end brackets, end
 * plates, partition plates, group markers, jumpers, flash covers and terminal markers (no fuse holder since v0.9 E574). Counted from the
 * strips laid on the layouts' rails, as the bill is (SC-8), which keeps its lines too.
 */
export function terminalBlockSchedule(project: Project): TermBlockRow[] {
  const blocks = new Map<string, TermBlockRow>();
  const others = new Map<string, TermBlockRow>();
  for (const page of project.pages) {
    if (!page.ga) continue;
    for (const ps of placedStrips(project, page))
      for (const l of stripBom(project, ps.rs, ps.pieces)) {
        const words = l.words ?? `${l.what}${l.colour ? `, ${terminalColourName(l.colour).toLowerCase()}` : ""}`;
        const into = l.code ? blocks : others;
        const key = `${l.code ?? ""}|${words}|${l.part ?? ""}`;
        const row = into.get(key) ?? { code: l.code ?? "", words, part: l.part ?? "", quantity: 0 };
        row.quantity += l.n;
        into.set(key, row);
      }
  }
  const byText = (a: string, b: string) => a.localeCompare(b, "en", { numeric: true });
  const rank = (r: TermBlockRow) => {
    const i = STRIP_PARTS.findIndex((re) => re.test(r.words));
    return i < 0 ? STRIP_PARTS.length : i;
  };
  return [
    ...[...blocks.values()].sort((a, b) => byText(a.code, b.code) || byText(a.words, b.words) || byText(a.part, b.part)),
    ...[...others.values()].sort((a, b) => rank(a) - rank(b) || byText(a.words, b.words)),
  ];
}

/**
 * What's laid out on each GA sheet, counted: devices by the device picked
 * from the table (or by their generic size where none is), terminals each,
 * label plates, and DIN rail and trunking by length.
 */
export function billOfMaterials(project: Project): BomRow[] {
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  const out: BomRow[] = [];
  const fused = new Map<string, number>();
  for (const page of project.pages) {
    if (!page.ga) continue;
    const rows = new Map<string, BomRow & { tagList: string[] }>();
    const add = (key: string, row: Omit<BomRow, "tags" | "names" | "sheet">, tags: string[], names = tags) => {
      // Where it's laid out: a surface by its name (v0.9 E1), a sheet by its number.
      const r = rows.get(key) ?? { ...row, sheet: page.surface ? page.title : String(page.number), tags: "", names: [], tagList: [], quantity: 0 };
      r.quantity += row.quantity;
      r.tagList.push(...tags.filter(Boolean));
      r.names.push(...names.filter((t) => t && !r.names.includes(t)));
      rows.set(key, r);
    };
    // Each rail's terminal strips (v0.9 E397): blocks by setup and generic name (V19), brackets, plates and jumpers.
    for (const ps of placedStrips(project, page)) {
      const tag = [ps.rs.strip];
      // A block by its full name (v0.9 E565, as drafted: *Push-in, feed-through, 4 mm², beige*), its colour said, beige too,
      // with no *Terminal block* words and no code: its code is the terminal blocks schedule's (v0.9 E564; v0.9 E490's
      // code first went).
      for (const l of stripBom(project, ps.rs, ps.pieces)) add(`strip:${l.what}:${l.part ?? ""}:${l.colour ?? ""}`, { item: l.words ?? `${l.what}${l.colour ? `, ${terminalColourName(l.colour).toLowerCase()}` : ""}`, maker: "", part: l.part ?? "", quantity: l.n, unit: "each", strip: true }, tag);
      // Its fused levels (v0.8 E167): a fuse for each, by the rating its number's terminal says; with none, *not set*.
      const fuses = new Map<string, { tags: string[]; names: string[] }>();
      for (const p of ps.pieces) {
        if (p.piece?.kind !== "block") continue;
        p.piece.levels.forEach((l) => {
          if (l.fn !== "fuse") return;
          const e = els.get(l.on ?? "");
          const r = fusedRating(project, e);
          // By its number, or where nothing's on it by its strip, which is where it's asked about (v0.9 E933).
          const f = fuses.get(r) ?? { tags: [], names: [] };
          f.tags.push(e ? displayTag(e, project) : "");
          f.names.push(e ? displayTag(e, project) : ps.rs.strip);
          fuses.set(r, f);
        });
      }
      for (const [r, { tags }] of fuses) fused.set(r, (fused.get(r) ?? 0) + tags.length);
      for (const [r, { tags, names }] of fuses) add(`fuse:${r}`, { item: fuseSaid(r), maker: "", part: "", quantity: tags.length, unit: "each", strip: true, ...(r ? {} : { ask: true as const }) }, tags, names);
    }
    for (const it of page.gaItems ?? []) {
      if (it.kind === "rail") {
        add("rail", { item: "DIN rail 35 mm", maker: "", part: "", quantity: Math.max(it.w, it.h) / 1000, unit: "m", cut: true }, []);
      } else if (it.kind === "trunking") {
        const item = trunkingSaid(it);
        add(item, { item, maker: "", part: "", quantity: trunkingSize(it).length / 1000, unit: "m", cut: true }, []);
      } else if (it.kind === "assembly") {
        // A pan assembly (v0.9 E153): one part, its rails, its busbar and its bars in it.
        const dev = gaItemDevice(project, it);
        add(dev ? `dev:${dev.id}` : "assembly", { item: dev?.name ?? notPicked("Pan assembly"), maker: dev?.maker ?? "", part: dev?.part ?? "", quantity: 1, unit: "each", own: true }, [it.tag ?? ""]);
        // Its way covers, one a pole left uncovered (v0.9 E284, ruled 22 Dec 2026), so they're ordered.
        const free = panFreePoles(project, it).length;
        if (free) add("waycover", { item: "Way cover", maker: "", part: "", quantity: free, unit: "each" }, [it.tag ?? ""]);
      } else if (it.kind === "earthbar") {
        // An earth bar (v0.8 E149, E254): its device when one's picked, else its thread, ways and length × width. No tag.
        const dev = gaItemDevice(project, it);
        const z = earthBarSize(it);
        if (dev) add(`dev:${dev.id}`, { item: dev.name, maker: dev.maker, part: dev.part, quantity: 1, unit: "each", cut: true }, []);
        else add(`ebar:${z.hole}:${z.points}:${z.length}x${z.width}`, { item: `Earth bar ${z.hole}, ${z.points} ways, ${z.length} × ${z.width} mm`, maker: "", part: "", quantity: 1, unit: "each", cut: true }, []);
      } else if (it.kind === "label") {
        add(`label:${it.w}x${it.h}`, { item: `Label plate ${it.w} × ${it.h} mm`, maker: "", part: "", quantity: 1, unit: "each", plate: true }, [resolveFields(it.text ?? "", project).replace(/\n/g, " / ")], [plateTag(it)]);
      } else if (it.kind === "device") {
        const refs = (it.refs ?? []).map((r) => els.get(r)).filter((e): e is Element => !!e);
        const first = refs[0];
        const modTag = it.module ? (project.plant.find((x) => x.id === it.module)?.tag ?? "") : "";
        const tags = it.module ? [modTag] : refs.map((e) => displayTag(e, project) + (it.part === "handle" ? " handle" : ""));
        const qty = 1;
        const dev = gaItemDevice(project, it);
        // What it's picked by (v0.9 E914), and counted by: a lamp's colour, a relay's poles, its voltage, the ways a
        // distribution block needs (v0.5 A23), whatever its device's name leaves out.
        const { what: picked, unsaid } = pickSaid(project, it);
        const ask = unsaid.length ? { ask: true as const } : {};
        if (dev) {
          add(`dev:${dev.id}:${picked}`, { item: picked, maker: dev.maker, part: dev.part, quantity: qty, unit: "each", ...ask }, tags);
          // A contactor's added contact block (v0.9 E276, ruled 22 Dec 2026), listed under it, its part its device's.
          const cb = contactorBlock(project, it);
          if (cb) add(`auxblk:${dev.id}`, { item: `${dev.name}: contact block, ${cb.n > 2 ? 4 : 2} way`, maker: cb.part ? dev.maker : "", part: cb.part, quantity: 1, unit: "each" }, tags);
          continue;
        }
        // The generic part (v0.4.x M5, v0.9 E226): by its name, with its tag.
        if (!refs.length && !it.module && !it.refs?.length) {
          // Its short codes filled in (v0.9 E36).
          const tg = gaWords(project, it.tag);
          // A louvre by its size (v0.9 E358), and a shelf with its name (v0.9 E931), counted, as grommets and way covers are.
          add(`own:${picked}`, { item: picked, maker: "", part: "", quantity: 1, unit: "each" }, tg ? [tg] : []);
          continue;
        }
        // A controller's module: by its type until a model's picked.
        if (it.module) {
          const m = project.plant.find((x) => x.id === it.module);
          // Plant in the panel (v0.4.x T3) and network equipment (v0.8 E324) by what it's described as (v0.9 E224).
          if (m && !m.module) {
            const what = resolveFields(m.description, project).trim() || (m.equipment ? "Network equipment" : "Panel device");
            add(`gen:${what}`, { item: notPicked(what), maker: "", part: "", quantity: 1, unit: "each" }, [m.tag]);
            continue;
          }
          const type = m?.module ? moduleTypeName(m.module) : "module";
          add(`mod:${type}`, { item: notPicked(`Controller module ${type}`), maker: "", part: "", quantity: 1, unit: "each" }, [m?.tag ?? ""]);
          continue;
        }
        // A socket outlet in words (v0.9 E219): nothing's left to pick, as it has no device.
        if (first && isSocket(first)) {
          add(`socket:${picked}`, { item: picked, maker: "", part: "", quantity: qty, unit: "each" }, tags);
          continue;
        }
        // No device picked: counted by what it is as it's drawn (v0.9 E224), so what's still to choose shows. A handle
        // goes with its isolator's device (v0.9 E93): with one there, there's none to pick for it.
        add(`gen:${picked}`, { item: it.part === "handle" && first && deviceById(project, first.device) ? picked : notPicked(picked), maker: "", part: "", quantity: qty, unit: "each" }, tags);
      }
    }
    const list = [...rows.values()].map(({ tagList, ...r }) => ({ ...r, quantity: Math.round(r.quantity * 1000) / 1000, tags: [...new Set(tagList)].sort(natural).join(" ") }));
    out.push(...list.sort((a, b) => natural(a.item, b.item)));
  }
  // Its spare fuses (v0.9 E943): by rating over the whole panel, each on a line of its own, as they go in no terminal.
  const spares = [...fused].map(([r, n]) => ({ item: `${fuseSaid(r)}, spare`, n: spareFuses(project, n) })).filter((q) => q.n);
  for (const { item, n } of spares.sort((a, b) => natural(a.item, b.item))) out.push({ sheet: "", item, maker: "", part: "", quantity: n, unit: "each", tags: "", names: [], strip: true });
  return out;
}

// ---------------------------------------------------------------------------
// Points lists (controller.md §7)

interface IoRow {
  controller: string;
  module: string;
  /** The point, with where it's drawn when that's on a continuation: DO5 (4-10). */
  point: string;
  /** What its channel is (*UIO*, *DI*), or its IO type; its *Signal* as the point on it has it (E788, E797). */
  type: string;
  signal: string;
  pins: string;
  label: string;
  wiredTo: string;
}

interface PlantPointRow {
  device: string;
  description: string;
  point: string;
  /** Its IO type and its *Signal*, as Equipment has them (E797). */
  type: string;
  signal: string;
  pins: string;
  wiredTo: string;
}

/** One end of a conductor, as the schedules name it; `terminal` when it's a terminal strip's. */
interface End {
  name: string;
  terminal?: boolean;
  /** A plant view's: its plant item's id. */
  plant?: string;
}

/**
 * Where a conductor ends, other than on `own` (v0.6 E43, E44): other devices'
 * points (with where they're drawn), terminals, blocks and rails, and parts.
 * What the wiring does, not how it's drawn: link ends and tees are left out,
 * the conductor carrying on through them.
 */
function conductorEnds(project: Project, els: Map<string, { e: Element; pg: Page }>, own: Set<string>, conductor: string): End[] {
  const c = findsIn(project).conductors.get(conductor);
  const out: End[] = [];
  for (const [id, t] of c?.terminals ?? []) {
    if (own.has(id)) continue;
    const x = els.get(id);
    if (!x || x.e.symbol === "junction" || x.e.symbol === "link") continue;
    out.push(endSaid(project, x.pg, x.e, t));
  }
  return out;
}
/** What the schedules look things up in, gone through once for all their rows (v0.9 E825): a drawing of some hundreds of sheets has thousands. */
interface Finds {
  els: Map<string, { e: Element; pg: Page }>;
  conductors: Map<string, Conductor>;
  /** Each part's terminals that are on a conductor, by the conductor's place in the project's list. */
  joined: Map<string, { i: number; t: string }[]>;
  /** Each part's wires' ends, by their place along the sheets. */
  wires: Map<string, { n: number; page: Page; seg: Segment; t: string }[]>;
}
const findsIn = (project: Project): Finds =>
  projectMemo(project, project, "scheduleFinds", () => {
    const out: Finds = { els: new Map(), conductors: new Map(), joined: new Map(), wires: new Map() };
    const add = <T>(to: Map<string, T[]>, id: string, x: T) => void (to.get(id)?.push(x) ?? to.set(id, [x]));
    let n = 0;
    for (const page of project.pages) {
      for (const e of page.elements) out.els.set(e.id, { e, pg: page });
      for (const seg of page.segments) for (const [id, t] of [seg.from, seg.to]) add(out.wires, id, { n: n++, page, seg, t });
    }
    project.conductors.forEach((c, i) => {
      if (!out.conductors.has(c.id)) out.conductors.set(c.id, c);
      for (const [id, t] of c.terminals) add(out.joined, id, { i, t });
    });
    return out;
  });
/** What each of a set of parts has, together, in the project's own order. */
const together = <T>(from: Map<string, T[]>, ids: Iterable<string>, by: (x: T) => number): T[] => [...ids].flatMap((id) => from.get(id) ?? []).sort((a, b) => by(a) - by(b));

/** A real end as the schedules name it. */
function endSaid(project: Project, pg: Page, e: Element, t: string): End {
  if (e.symbol === "plant-view") {
    const other = plantById(project, e.params.plant as string);
    const pt = other?.points?.find((q) => q.pins.includes(t));
    const where = address(pg, e.pos);
    return { name: other && pt ? `${pointLabel(project, other, pt)}${other.module ? "" : ` (${where})`}` : `${other?.tag ?? "?"}:${other ? terminalLabel(other, t) : printedPin(t)}${other?.module ? "" : ` (${where})`}`, ...(other ? { plant: other.id } : {}) };
  }
  if (e.symbol === "earth" || isEarthBar(e)) return { name: "Earth" };
  if (e.symbol === "terminal") return { name: `${e.params.strip ?? "X1"}:${displayTag(e, project)}`, terminal: true };
  if (isBar(e)) return { name: elementTexts(e, project).name || displayTag(e, project) || (e.symbol === "rail" ? "rail" : "busbar") };
  return { name: blockEndSaid(project, e, t) ?? `${partTag(e, project) || e.symbol}:${printedTerminal(project, e, t) ?? t}` };
}

/**
 * What each of a point's pins is wired to, by conductor. Its own device's
 * pins are left out, and a common shared with other points is theirs too:
 * what it's wired to is said by the point's own pins.
 */
function pinEnds(project: Project, item: PlantItem, point: IoPoint): { pin: string; ends: string[] }[] {
  const { els, joined } = findsIn(project);
  const own = new Set(viewsOf(project, item.id).map((v) => v.el.id));
  const on = together(joined, own, (x) => x.i);
  const mine = point.pins.filter((t) => !(item.points ?? []).some((q) => q !== point && q.pins.includes(t)));
  return (mine.length ? mine : point.pins).map((pin) => {
    const conds = [...new Set(on.filter((x) => x.t === pin).map((x) => project.conductors[x.i]!))];
    return { pin, ends: [...new Set(conds.flatMap((c) => conductorEnds(project, els, own, c.id).map((x) => x.name)))] };
  });
}

/** What a point is wired to, as one list (IO points, SC-6): *A1-23:DI1, X1:4*. */
function wiredTo(project: Project, item: PlantItem, point: IoPoint): string {
  return [...new Set(pinEnds(project, item, point).flatMap((x) => x.ends))].join(", ");
}

/** What each terminal of a point is wired to (Plant points, v0.6 E44): *C → CCT 4 · NC → R2-7:A1*. */
function wiredByTerminal(project: Project, item: PlantItem, point: IoPoint): string {
  return pinEnds(project, item, point)
    .filter((x) => x.ends.length)
    .map((x) => `${terminalLabel(item, x.pin)} → ${x.ends.join(", ")}`)
    .join(" · ");
}

const pinsText = (item: PlantItem, p: IoPoint) => p.pins.map((t) => terminalLabel(item, t)).join(", ");

/** The job's points list: every controller's points, module by module in rail order. */
export const ioSchedule = (project: Project): IoRow[] => withElementIndex(project, () => ioRows(project));
function ioRows(project: Project): IoRow[] {
  const rows: IoRow[] = [];
  for (const { ctrl, modules } of controllersInOrder(project)) {
    const cname = controllerName(project, ctrl);
    for (const m of modules) {
      const views = viewsOf(project, m.id);
      const tag = m.tag || `${m.prefix || "A"}?`;
      for (const p of m.points ?? []) {
        const said = pointLabel(project, m, p, views);
        const on = pointOnChannel(project, { module: m.id, point: p.name });
        rows.push({
          controller: cname,
          module: `${tag} (${moduleTypeName(m.module)})`,
          point: said.slice(said.indexOf(":") + 1),
          type: channelKind(m, p) ?? ioTypeOf(p.form) ?? "",
          signal: on ? signalSaid(project, on.plant, on.point) : channelKind(m, p) ? "" : signalSaid(project, m, p),
          pins: pinsText(m, p),
          label: channelLabel(project, m, p),
          wiredTo: wiredTo(project, m, p),
        });
      }
    }
  }
  return rows;
}

/** Plant's points: device, point, pins and what they're wired to. */
export const plantPointsSchedule = (project: Project): PlantPointRow[] => withElementIndex(project, () => plantPointRows(project));
function plantPointRows(project: Project): PlantPointRow[] {
  const rows: PlantPointRow[] = [];
  const plant = project.plant.filter((p) => !p.module && !controllerOfModule(project, p));
  for (const item of [...plant].sort((a, b) => natural(a.tag, b.tag))) {
    for (const p of item.points ?? []) {
      rows.push({
        device: plantLabel(item),
        description: item.description,
        point: p.name,
        type: ioTypeOf(p.form) ?? "",
        signal: signalSaid(project, item, p),
        pins: pinsText(item, p),
        wiredTo: wiredByTerminal(project, item, p),
      });
    }
  }
  return rows;
}

// ---------------------------------------------------------------------------
// Points schedule (design-v0.4 §9): an export of Design, by system.

interface PointsRow {
  system: string;
  tag: string;
  description: string;
  point: string;
  /** Its IO type, as Equipment has it (E797): DI, DO, AI, AO, PWR or COMMS. */
  type: string;
  /** Its *Signal* (E797): how it's carried, a power point's voltage, or what a comms point speaks. */
  signal: string;
  /** Its terminals and their roles (v0.9 E340), as its run in the one line: `Sig=Signal Ret=Return`. */
  terminals: string;
  /** channel, via relay, panel only; empty where no channel is needed. */
  goesTo: string;
  controller: string;
  module: string;
  channel: string;
  /** What's between: its relays, or *contacts* alone. */
  via: string;
  /** direct, via, confirmed, one wire, part wired, to another, not to it, not known (v0.9 E927), not wired, not drawn; empty when it has no channel. */
  wired: string;
}

export const POINTS_COLS: [keyof PointsRow, string][] = [
  ["system", "System"],
  ["tag", "Tag"],
  ["description", "Description"],
  ["point", "Point"],
  ["type", "IO type"],
  ["signal", "Signal"],
  ["terminals", "Terminals"],
  ["goesTo", "Goes to"],
  ["controller", "Controller"],
  ["module", "Module"],
  ["channel", "Channel"],
  ["via", "Via"],
  ["wired", "Wired"],
];

/**
 * Every point in Design's table, by system and in row order: unallocated
 * points too, with the channel empty. Comms devices with no points listed
 * are one row each.
 */
export const pointsSchedule = (project: Project): PointsRow[] => withElementIndex(project, () => pointRows(project));
function pointRows(project: Project): PointsRow[] {
  const nets = new Nets(project);
  const rows: PointsRow[] = [];
  const tag = (p: PlantItem) => plantLabel(p);
  for (const g of systemGroups(project)) {
    for (const plant of g.plant) {
      // A panel device (v0.4.x T3) is in the points schedule only when one of its points is on a channel.
      if (plant.inPanel && !(plant.points ?? []).some((q) => q.channel)) continue;
      const base = { system: g.name, tag: tag(plant), description: plant.description };
      const points = plant.points ?? [];
      if (!points.length) {
        rows.push({ ...base, point: "", type: plant.connects === "comms" ? "COMMS" : "", signal: plant.protocol ?? "", terminals: "", goesTo: "", controller: "", module: "", channel: "", via: "", wired: "" });
        continue;
      }
      for (const point of points) {
        const t = pointType(point.form);
        const go = goesTo(point);
        const m = point.channel ? project.plant.find((x) => x.id === point.channel!.module) : undefined;
        const ctrl = m ? controllerOfModule(project, m) : undefined;
        const w = point.channel ? wiringOf(project, plant, point, nets) : undefined;
        rows.push({
          ...base,
          point: point.name,
          type: ioTypeOf(point.form) ?? "",
          signal: signalSaid(project, plant, point),
          terminals: termsText(plant, point),
          goesTo: t ? { channel: "channel", relay: "via relay", panel: "panel only" }[go] : "",
          controller: ctrl ? controllerName(project, ctrl) : "",
          module: m ? tag(m) : "",
          channel: point.channel?.point ?? "",
          via: w?.kind === "via" ? w.relay || "contacts" : "",
          wired: w?.kind === "not" && w.by ? "to another" : w ? { direct: "direct", via: "via", confirmed: "confirmed", half: "one wire", part: "part wired", unsaid: "not known", not: "not to it", held: "to another", unwired: "not wired", "not-drawn": "not drawn", "no-channel": "" }[w.kind] : "",
        });
      }
    }
  }
  return rows;
}

// ---------------------------------------------------------------------------
// The cut list (v0.8 E382): what's cut to length on the layouts.

/** A piece cut to length on a layout (v0.8 E382): its number, its section and its length, mm. */
interface CutPiece {
  no: number;
  id: string;
  page: string;
  sheet: number;
  section: string;
  length: number;
}

/** A row of the cut list (v0.8 E382): a section at a length, how many, and the pieces' numbers. */
interface CutRow {
  section: string;
  length: number;
  count: number;
  pieces: number[];
}

/** An item's section and its cut length, or nothing where it isn't cut (v0.8 E382). */
function cutOf(it: GaItem): { section: string; length: number } | null {
  const up = !!it.upright;
  // Cut to whole millimetres (v0.9 E2).
  const len = Math.round(up ? it.h : it.w);
  if (it.kind === "rail") return { section: "DIN rail 35 mm", length: len };
  // Its width and its depth (v0.9 E18), by its one name (E934).
  if (it.kind === "trunking") return { section: trunkingSaid(it), length: len };
  if (it.kind === "earthbar") return { section: `Earth bar ${it.hole ?? "M5"}, ${it.points ?? 10} ways`, length: Math.round(Math.max(it.w, it.h) * 2) / 2 };
  return null;
}

/**
 * Every piece cut to length (v0.8 E382), numbered in build order: the panel's surfaces in the build pack's order
 * (v0.9 E85), the backplates first (a detail sheet's frames aren't pieces), trunking first, in the order it's fitted (v0.9
 * E242, E936), then DIN rails, then earth bars, each top to bottom and left to right.
 */
export function cutPieces(project: Project): CutPiece[] {
  const out: CutPiece[] = [];
  const order = { trunking: 0, rail: 1, earthbar: 2 } as Record<string, number>;
  const rank = (pg: Page) => BUILD_ORDER.indexOf(pg.ga!.view as (typeof BUILD_ORDER)[number]);
  for (const pg of project.pages.filter((x) => x.ga && x.ga.view !== "detail").sort((a, b) => rank(a) - rank(b))) {
    // Trunking in the order it goes on (v0.9 E242, E936); the rest top to bottom, left to right.
    const all = (pg.gaItems ?? []).filter((it) => cutOf(it));
    const on = new Map(fitOrder(all.filter((it) => it.kind === "trunking").map((it) => ({ id: it.id, x: it.x, y: it.y, w: it.w, h: it.h, up: !!it.upright }))).map((r, i) => [r.id, i]));
    const items = all.sort((a, b) => order[a.kind]! - order[b.kind]! || (on.get(a.id) ?? 0) - (on.get(b.id) ?? 0) || a.y - b.y || a.x - b.x);
    for (const it of items) out.push({ no: out.length + 1, id: it.id, page: pg.id, sheet: pg.number, ...cutOf(it)! });
  }
  return out;
}

/** The cut list (v0.8 E382): grouped by section and length, how many of each and their numbers; the total of each section. */
export function cutList(project: Project): { rows: CutRow[]; totals: { section: string; length: number }[] } {
  const rows: CutRow[] = [];
  for (const p of cutPieces(project)) {
    const r = rows.find((x) => x.section === p.section && x.length === p.length);
    if (r) {
      r.count++;
      r.pieces.push(p.no);
    } else rows.push({ section: p.section, length: p.length, count: 1, pieces: [p.no] });
  }
  const sections = [...new Set(rows.map((r) => r.section))];
  rows.sort((a, b) => sections.indexOf(a.section) - sections.indexOf(b.section) || b.length - a.length);
  const totals = sections.map((section) => ({ section, length: rows.filter((r) => r.section === section).reduce((a, r) => a + r.length * r.count, 0) }));
  return { rows, totals };
}

/** The pieces' numbers as a range where they run on: *1–3, 7*. */
export function pieceNumbers(ns: number[]): string {
  const out: string[] = [];
  for (let i = 0; i < ns.length; i++) {
    let j = i;
    while (j + 1 < ns.length && ns[j + 1] === ns[j]! + 1) j++;
    out.push(j > i ? `${ns[i]}–${ns[j]}` : String(ns[i]));
    i = j;
  }
  return out.join(", ");
}
