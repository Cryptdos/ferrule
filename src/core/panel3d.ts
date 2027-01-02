/**
 * The panel in 3D (v0.9 E18), to look at: each part a block of its size and its depth on its surface, in the
 * enclosure's mm (x across from its left, y down from its top, z out from the back, the door's face at its depth).
 * Nothing is stored and nothing is edited: it's read from the surfaces as they are.
 */
import { projectMemo } from "./elementindex";
import { socketBuilt, socketGangs } from "./sockets";
import { camSize, contactorBlock, DOOR_FRAME, FRAME_FACE, frameLayout, onFrame, boxOf, buttonColourOf, depthOf, deviceById, doorCutout, doorDeviceLayout, doorDevicePart, doorLegendText, doorMapping, doorPanes, earthBarHoles, earthBarSize, gaItemDevice, gaItemName, handleAngles, handlePoints, isDoorMeter, isLitButton, isWallView, lampColourOf, layoutRules, legendLines, legendMm, legendPad, legendSizes, legendSymbolRoom, leverOf, panelPlates, passiveLeaves, RAIL_SLOT, railSlots, runsUp, panelWall, plateCell, plateOff, plateRect, plateUnder, selectorAngle, selectorAngles, selectorPlate, selectorWords, throughPage, throughPlate, wallBox, plateCutBand } from "./ga";
import { formatTakes } from "./devices";
import { resolveFields } from "./fields";
import { lockKey, lockModel, lockSaid } from "./doorlock";
import { GLAND_PLATE, bareCutout, canopyModel, glandPlates, glandScrews, glandSide, type GlandPlate } from "./forshow";
import { buttonModel, camModel, doorFrameModel, type BlockSide, doorFurniture, doorMeterModel, edgingModel, ovalEdgingModel, estopModel, frameModel, glandModel, grommetModel, handleModel, lampModel, plateModel, screenModel, type ScreenBack, selectorModel, shaftModel, TERMINAL_CSS, CONDUCTOR_CSS, TONE, type Contact, type DoorFit } from "./models3d";
import type { Element, GaItem, GlandSide, IoPoint, Page, PanelWall, PlantItem, Project } from "./model";
import { voltageKind } from "./model";
import { louvreModel, pocketModel, shelfModel, sledModel, batteryModel, blockModel, blockSwitchModel, breakerModel, mccbModel, contactorModel, type ContactorAux, earthBlockModel, thermostatModel, doorSwitchModel, driveModel, earthBarModel, filterModel, fuseModel, heaterModel, lightModel, meterModel, moduleModel, type Carries, type ModuleFace, netSwitchModel, type NetPort, converterModel, type ConverterFace, panModel, PAN_COLOURS, railModel, relayModel, rotaryModel, socketModel, stripModel, type StripBit, supplyModel, switchModel, timerModel, transformerModel, trunkingModel, upsModel, USUAL_DEPTH, type Size, type Toward } from "./partmodels";
import { panFreePoles, panOf, panParts, panSeats } from "./pan";
import { labelPlaces } from "./devicelabels";
import { isGeneric } from "./stands";
import { fitPlateWords, legendPlateBox, plateColours, plateLinesLayout, plateRoom, plateTextBox, symbolPaths } from "./plates";
import { bounds, box as solid, round, text, type Solid } from "./solids";
import { blockMarked, blockSetup, jumperSpan, placedNumbers, placedStripOf, placedStrips, stripItem, stripSettingsOf, type PlacedStrip } from "./strips";
import { jumpersOn } from "./jumpers";
import { connectorNames, contactKind, contactOperator, earthStrip, selectorPoles, selectorPositions, terminalNames } from "./symbols";
import { displayTag } from "./tags";
import { isPortKey, portKeys } from "./terminals";
import { textWidth } from "./textwidth";
import { barColour } from "./wirecolours";
import { waysNeeded } from "./wires";
import { isMaster, masterOf, printedTerminal, slavesOf } from "./xref";

/** What a block is, for its colour. */
export type BlockKind = "device" | "rail" | "trunking" | "earthbar" | "label" | "handle" | "shaft" | "assembly";

export interface Block3d {
  id: string;
  kind: BlockKind;
  /** Its name, for the hover: a part's tag and name, or what it is. */
  name: string;
  x: [number, number];
  y: [number, number];
  z: [number, number];
  /** On the door (moved with it when it's open). */
  door?: true;
  /** Its depth isn't known: drawn at a stand-in depth, dashed where it's a box (v0.9 E18). */
  guessed?: true;
  /** Which of the panel's doors it's on (`leaves`), for one on a door. */
  leaf?: number;
  /** Its model (v0.9 E154), in its own mm, and where that stands; none, it's a box. */
  model?: Solid[];
  frame?: Frame;
  /** What its model's states are read from in Simulate: its schematic parts, and its plant. */
  els?: string[];
  plant?: string;
  /** An enclosure light (v0.9 E275): it lights the enclosure while its own lights are lit. */
  shines?: true;
}

/** What a block's balloon says (v0.9 E372): its tag, its name (its device's, else what it is), and whether it's drawn at a stand-in depth. */
export function balloonOf(project: Project, model: { blocks: readonly Block3d[] }, id: string): { tag: string; name: string; guessed: boolean } | null {
  const b = model.blocks.find((x) => x.id === id);
  if (!b) return null;
  const own = id.split("#")[0]!;
  const it = project.pages.flatMap((p) => p.gaItems ?? []).find((g) => g.id === own);
  const dev = it ? gaItemDevice(project, it) : undefined;
  const what = it && isGeneric(it) ? "Generic part" : BLOCK_WHAT[b.kind];
  const name = dev?.name ?? (b.name !== what && /: /.test(b.name) ? b.name.slice(b.name.indexOf(": ") + 2) : what);
  const tag = b.name.includes(": ") ? b.name.slice(0, b.name.indexOf(": ")) : b.name;
  // A name that's only a stand-in for having none isn't a tag.
  return { tag: tag === name || tag === "A device" || tag === what ? "" : tag, name, guessed: !!b.guessed };
}
/** What a block is, where nothing more is known of it. */
const BLOCK_WHAT: Record<BlockKind, string> = { device: "A device", rail: "DIN rail", trunking: "Trunking", earthbar: "Earth bar", label: "Label plate", handle: "A door isolator's handle", shaft: "A door isolator's shaft", assembly: "Pan assembly" };

/** Where a model stands in the enclosure: its top left corner `o`, and which way its right (`u`), its down (`v`) and its front (`n`) are. */
export type Vec3 = [number, number, number];
export interface Frame {
  o: Vec3;
  u: Vec3;
  v: Vec3;
  n: Vec3;
}

/**
 * A hole through one of the panel's sheets (v0.9 E192), where a cut-out has no part in it: which sheet, and its outline in
 * that sheet's two ways across (a side's and an upright wall's, y and z; the top's, the bottom's and a level wall's, x and
 * z; a backplate's and a door's, x and y), in the enclosure's mm. `d`, round; else `w` × `h`.
 */
export interface Hole3d {
  /** *left*, *right*, *top*, *bottom*, *wall:* and its id, *plate:* or *door:* and its place in their list. */
  on: string;
  at: [number, number];
  d?: number;
  w?: number;
  h?: number;
  /** Its ends round (v0.9 E279), along the longer of its two ways. */
  oval?: true;
}

/** One of the panel's doors (v0.9 E90): where it is on the front, and its hinge. */
export interface Leaf3d {
  x: number;
  y: number;
  w: number;
  h: number;
  hinge: "left" | "right";
  /** Its hinges, its lock with its rods, and its frame where it has one, in its own mm from its top left, its face at 0. */
  furniture: Solid[];
}

export interface Panel3d {
  /** The enclosure: its width, height and depth; `depthSet` false where none is set (drawn at a stand-in, said so). */
  w: number;
  h: number;
  d: number;
  depthSet: boolean;
  /** How far the backplates' faces stand off its back, mm (v0.9 E203). */
  off: number;
  /** Its mounting frame (v0.9 E190), in the enclosure's mm; none without one. There to be seen: it isn't picked. */
  frame?: Solid[];
  /** Its rain canopy (v0.9 E263), over its top: none without one. */
  canopy?: Solid[];
  /** Its gland plates (v0.9 E259), outside its top or its bottom, with their screws: there to be seen too. */
  glands: { side: GlandSide; plates: GlandPlate[]; screws: Solid[] };
  /** The backplates' rectangles in the enclosure (v0.9 E85): one, or one a compartment. */
  plates: { x: number; y: number; w: number; h: number }[];
  /** Its internal walls (v0.9 E150). */
  walls: PanelWall[];
  /** Its cut-outs with no part in them (v0.9 E192). */
  holes: Hole3d[];
  /** The door: its width and height in the enclosure's place, and which side it's hinged on; none with no door. */
  door: { x: number; y: number; w: number; h: number; /** Its sheet's thickness, mm (v0.9 E127): its inside face is at `d`. */ t: number; hinge: "left" | "right" } | null;
  /** Its doors, each swung on its own hinge (v0.9 E90, E154); none with no door. */
  leaves: Leaf3d[];
  blocks: Block3d[];
}

/** A stand-in depth where none is set, mm: drawn dashed, never checked against (v0.9 E18). */
export const GUESS_DEPTH = { device: 40, trunking: 60, enclosure: 250 } as const;
/** An earth bar's and a label plate's depth, mm, as they're fitted: a bar on its insulators, a plate's thickness. */
const EARTHBAR_DEPTH = 30;
/** A top hat rail's depth, mm. */
const RAIL_DEPTH = 7.5;
const LABEL_DEPTH = 1.5;
/** A pan assembly by itself, to the top of its busbar's cover, mm. */
const PAN_PLATE = 49;
/** The enclosure's own sheet, mm. */
export const SHEET = 2;
/** The enclosure's paint. */
export const PAINT = "#cdd0cb";
/** Where the inside of the enclosure's back is, mm out from 0: there, or a little behind the backplate where that stands off less than its own thickness and its studs. */
export const backOf = (off: number): number => Math.min(0, off - SHEET - 4);
/** A handle's shaft's section, mm. */
const SHAFT = 8;
/**
 * How far a thing on the door stands in front of what's under it, its label plate or the door's face, mm (v0.9 E127, in
 * place of v0.9 E72's 3 mm for all): its device's *Stands proud*, else a usual one for its kind (a 22 mm lamp's 13).
 */
export const PROUD = { lamp: 13, pushbutton: 13, estop: 40, key: 30, selector: 26, handle: 40, lever: 50, other: 8 } as const;
/** A device's own, or the usual for its kind: what its box in Devices shows while it's empty. */
export const usualProud = (dev: { kind?: string; handle?: string }): number =>
  dev.kind === "lamp" || dev.kind === "pushbutton" || dev.kind === "selector" ? PROUD[dev.kind] : dev.kind === "isolator" ? (dev.handle === "lever" ? PROUD.lever : PROUD.handle) : PROUD.other;
export function proudOf(project: Project, it: GaItem): number {
  const on = doorDevicePart(project, it);
  const dev = on ? deviceById(project, on.el.device) : gaItemDevice(project, it);
  if (dev?.proud) return dev.proud;
  if (!on) return PROUD.other;
  // A head drawn small stands no further out than it's wide, a little over.
  if (on.kind === "pushbutton") return on.el.params.head === "estop" ? Math.min(PROUD.estop, Math.max(it.w, it.h) * 1.1) : on.el.params.head === "key" ? PROUD.key : PROUD.pushbutton;
  if (on.kind === "handle") return dev?.handle === "lever" ? PROUD.lever : PROUD.handle;
  return PROUD[on.kind];
}

function kindOf(it: GaItem): BlockKind | null {
  if (it.kind === "device") return it.part === "handle" ? "handle" : "device";
  if (it.kind === "rail" || it.kind === "trunking" || it.kind === "earthbar" || it.kind === "label" || it.kind === "assembly") return it.kind;
  return null;
}

/** What a part fitted inside is, for its model (v0.9 E154): a drafting part by its symbol and what its device is, a plant by its module, its mark, its class and what its device gives. Null, it's a box. */
/** What each form of a controller's point carries, for its plug's colour (v0.9 E247). */
const CARRIES: Partial<Record<IoPoint["form"], Carries>> = { "dry-in": "di", "powered-in": "di", contact: "do", "powered-out": "do", "analogue-in": "ai", "analogue-out": "ao", "supply-in": "psu", "supply-out": "psu", "supply-io": "psu", comms: "comms" };
/** What's on a controller's module (v0.9 E247): its ports, its terminals in plugs by channel (two that share a common together), its channels. */
export function moduleFace(item: PlantItem | undefined): ModuleFace {
  const type = item?.module?.type ?? "host";
  const points = item?.points ?? [];
  const ports = portKeys(item?.terminals ?? []);
  const keys = (item?.terminals ?? []).filter((t) => !ports.includes(t));
  // Each terminal's plug: its channel's, or its group's where it's on none (a serial port's pins).
  const of = new Map<string, number>();
  const carries: Carries[] = [];
  points.forEach((q) => {
    const joined = q.pins.map((t) => of.get(t)).find((n) => n !== undefined);
    const n = joined ?? carries.push(type === "host" || type === "adapter" || !(type in OWN) ? (CARRIES[q.form] ?? "other") : OWN[type]!) - 1;
    for (const t of q.pins) if (!of.has(t)) of.set(t, n);
  });
  const groups = new Map<string, number>();
  for (const t of keys) {
    if (of.has(t)) continue;
    const g = item?.pins?.[t];
    const name = g?.group ?? "";
    const n = groups.get(name) ?? carries.push(g?.port ? "comms" : type in OWN ? OWN[type]! : "other") - 1;
    groups.set(name, n);
    of.set(t, n);
  }
  // In their order: a plug is a run of terminals side by side on the same one.
  const plugs: ModuleFace["plugs"] = [];
  let last = -1;
  for (const t of keys) {
    const n = of.get(t)!;
    if (n === last) plugs.at(-1)!.pins++;
    else plugs.push({ pins: 1, carries: carries[n]! });
    last = n;
  }
  const channel = (q: IoPoint) => q.form !== "comms" && !q.form.startsWith("supply") && q.form !== "through";
  return {
    type,
    ports: ports.map((t) => item!.pins?.[t]?.shownAs ?? "ethernet"),
    plugs: plugs.length || item ? plugs : [{ pins: 12, carries: "other" }],
    channels: points.flatMap((q, i) => (channel(q) ? [i + 1] : [])),
  };
}
const OWN: Record<string, Carries> = { psu: "psu", di: "di", do: "do", uio: "uio", ai: "ai", ao: "ao" };

type Fitted = "pocket" | "sled" | "shelf" | "louvre" | "breaker" | "mccb" | "rcd" | "switch" | "rotary" | "blockSwitch" | "relay" | "timer" | "thermostat" | "contactor" | "fuse" | "strip" | "block" | "earthBlock" | "meter" | "socket" | "psu" | "ups" | "net" | "module" | "transformer" | "drive" | "battery" | "heater" | "fan" | "filter" | "light" | "doorSwitch";
export function fittedKind(project: Project, page: Page, it: GaItem, els: ReadonlyMap<string, Element>): Fitted | null {
  if (it.kind !== "device" || it.part) return null;
  if (placedStripOf(it)) return "strip";
  // A generic part drawn as a drawing pocket or a UPS sled (v0.9 E285), or a shelf (v0.9 E931); a box where it has no shape.
  if (isGeneric(it) && it.shape) return it.shape;
  const dev = gaItemDevice(project, it);
  const el = it.refs?.length ? els.get(it.refs[0]!) : undefined;
  if (el)
    switch (el.symbol) {
      case "isolator": {
        const f = String(el.params.function ?? "isolator");
        // A breaker whose device is *Moulded case* (v0.9 E268) is drawn as one.
        return f === "isolator" ? (dev?.style === "modular" ? "switch" : dev?.style === "block" ? "blockSwitch" : "rotary") : f === "rcd" ? "rcd" : f === "contactor" ? "contactor" : dev?.style === "mccb" ? "mccb" : "breaker";
      }
      case "coil":
        return dev?.kind === "timer" || el.params.type === "timer" ? "timer" : dev?.kind === "contactor" || el.params.type === "contactor" ? "contactor" : "relay";
      case "contact":
        // Worked by position, a door's switch (v0.9 E209); by anything else, a module with a dial.
        return contactOperator(el) === "position" ? "doorSwitch" : "thermostat";
      case "fuse":
        return "fuse";
      case "busbar":
        return "block";
      // An earth block (v0.9 E276): a box before.
      case "connector-block":
        return "earthBlock";
      case "transformer":
        return "transformer";
      case "socket":
        return "socket";
      default:
        return null;
    }
  const plant = it.module ? project.plant.find((p) => p.id === it.module) : undefined;
  if (!plant) return null;
  if (plant.module) return "module";
  // What its device says it is (v0.9 E195): picked, as its marks have none for these.
  if (dev?.model3d) return dev.model3d;
  if (dev?.kind === "netEquipment") return "net";
  if (plant.mark === "meter" || plant.mark === "usage-meter") return "meter";
  // Not by its letters (v0.9 E288): they're the user's now. A module is its module, a battery its mark, a drive its device's pick.
  if (plant.mark === "battery") return "battery";
  if (plant.mark === "power-supply") return "psu";
  if (!dev?.gives && !plant.points?.some((q) => q.form === "supply-out" || q.form === "supply-io")) return null;
  // What gives a supply (v0.9 E272): taking AC and giving DC, a power supply, as one marked so is; anything else a UPS,
  // cased as a supply before.
  return takesAcGivesDc(plant, dev) ? "psu" : "ups";
}
/**
 * Whether a part that gives a supply takes AC and gives DC (v0.9 E272): by its device; where it has none, by its power
 * points' voltages (v0.9 E611), and by their roles where those say nothing either.
 */
function takesAcGivesDc(plant: PlantItem, dev: ReturnType<typeof gaItemDevice>): boolean {
  const pts = (form: string) => (plant.points ?? []).filter((q) => q.form === form);
  const roles = (form: string) => pts(form).flatMap((q) => Object.values(q.roles ?? {}));
  const kind = (form: string) => pts(form).map((q) => voltageKind(q.signal)).find((k) => !!k);
  const said = (form: string, ac: boolean) => {
    const k = kind(form);
    return k ? k === "ac" || (ac && k === "both") : roles(form).includes("line");
  };
  const takesAc = dev?.takes ? dev.takes.kind === "ac" || dev.takes.kind === "both" : said("supply-in", true);
  const givesAc = dev?.gives ? dev.gives.ac === true : said("supply-out", false);
  return takesAc && !givesAc;
}

/** The model of a part fitted inside (v0.9 E154), at its own size. */
/**
 * A strip's pieces for its model (v0.9 E397), from its rail, left to right: its end brackets (each with its name where
 * it shows it as a group marker, v0.9 E405), its blocks (each level's function, number and the strip's place for its
 * fuse's state), its end plates, and its gaps as room left. Its jumpers by level (v0.9 E375), from its own (E398).
 */
function stripBits(project: Project, ps: PlacedStrip): StripBit[] {
  const nums = placedNumbers(ps);
  const st = stripSettingsOf(project, ps.rs.strip);
  const group = st.group;
  // Its markers' side, or both (v0.9 E556).
  const markers = st.markers;
  const tall = Math.max(1, ...ps.pieces.map((p) => p.h + 2 * Math.abs(p.off ?? 0)));
  const typeOf = (f: string): StripBit["type"] => (f === "fuse" || f === "disconnect" || f === "earth" ? f : "plain");
  const tagOf = (id: string | undefined) => {
    for (const pg of project.pages) {
      const e = id ? pg.elements.find((x) => x.id === id) : undefined;
      if (e) return displayTag(e, project);
    }
    return "";
  };
  return ps.pieces.map((p): StripBit => {
    if (p.kind === "gap") return { kind: "gap", w: p.w, h: tall, levels: 1, type: "plain", says: "" };
    // A bracket as the one geometry draws it (v0.9 E413): by its strip's connection, from its own anatomy since v0.9
    // E453 (a screw strip's on its blocks' profile with one screw to the rail, a push-in strip's flat-topped), its marker
    // along its whole top at its markers' side.
    if (p.kind === "bracket") return { kind: "clamp", w: p.w, h: tall * 0.86, levels: 1, type: "plain", says: group ? ps.rs.strip : "", conn: st.connection, markers };
    if (p.kind === "plate") return { kind: "plate", w: p.w, h: p.h, ...(p.off ? { off: p.off } : {}), levels: Math.max(1, Math.min(3, p.fns.length)), type: typeOf(p.fns[0] ?? "feed"), says: "", ...(p.partition ? { partition: true as const } : {}) };
    const b = p.piece!.kind === "block" ? p.piece! : undefined;
    const levels = b?.levels ?? [];
    // Each level's marker its one number (v0.9 E904).
    const first = levels[0]?.on;
    const colour = TERMINAL_CSS[p.colour] ?? undefined;
    const lv = levels.length > 1 ? levels.map((l) => ({ type: typeOf(l.fn), says: tagOf(l.on).replace(/^.*[:.]/, ""), ...(colour ? { colour } : {}), ...(l.on ? { n: nums.indexOf(l.on) + 1 } : {}) })) : undefined;
    const jump = b
      ? jumpersOn(ps.rs, b.id).map((j) => {
          const span = jumperSpan(ps.rs, j).blocks;
          return { level: j.level, first: span[0]?.id === b.id, last: span[span.length - 1]?.id === b.id, ...(j.out?.includes(b.id) ? { out: true as const } : {}) };
        })
      : [];
    const conn = b ? blockSetup(project, ps.rs.strip, b).connection : st.connection;
    // A single level of three or four wires (V30): its extra clamps' ends (v0.9 E453).
    const c0 = levels.length === 1 ? levels[0]!.conns : undefined;
    const cc = c0 === 3 || c0 === 4 ? { n: c0, ...(levels[0]!.twoOn ? { twoOn: levels[0]!.twoOn } : {}) } : undefined;
    return { ...(cc ? { cc } : {}), kind: "block", w: p.w, h: p.h, ...(p.off ? { off: p.off } : {}), levels: Math.max(1, Math.min(3, levels.length)), type: typeOf(levels[0]?.fn ?? "feed"), says: tagOf(first), ...(first ? { n: nums.indexOf(first) + 1 } : {}), ...(colour ? { colour } : {}), ...(lv ? { lv } : {}), ...(b?.flash ? { flash: true as const } : {}), ...(jump.length ? { jump } : {}), conn, markers, ...(b && !blockMarked(b) ? { unmarked: true as const } : {}) };
  });
}

/**
 * A strip turned (v0.9 E479), its pieces for its model the other way along, a jumper's first block its last: its model
 * turned round on its rail then puts its first block back at the rail's start, each piece end for end where it is.
 */
export function turnedBits(bits: StripBit[]): StripBit[] {
  return bits
    .slice()
    .reverse()
    .map((b) => (b.jump ? { ...b, jump: b.jump.map((j) => ({ ...j, first: j.last, last: j.first })) } : b));
}

function fittedModel(project: Project, page: Page, it: GaItem, kind: Fitted, s: Size, els: ReadonlyMap<string, Element>, door: Toward): Solid[] {
  const dev = gaItemDevice(project, it);
  const el = it.refs?.length ? els.get(it.refs[0]!) : undefined;
  const plant = it.module ? project.plant.find((p) => p.id === it.module) : undefined;
  const poles = Math.max(1, Math.min(6, Number(el?.params.poles) || dev?.poles || 1));
  const amps = dev?.ratedA ? `${dev.ratedA} A` : "";
  switch (kind) {
    case "pocket":
      return pocketModel(s);
    case "sled":
      return sledModel(s);
    case "shelf":
      return shelfModel(s);
    case "louvre": {
      // A louvre (v0.9 E358): its louvred frame outside, a sleeve round its cut-out inside.
      const c = doorCutout(project, it);
      const cut = c ? ("d" in c ? { w: c.d, h: c.d } : c) : { w: s.w * 0.8, h: s.h * 0.8 };
      const through = throughPage(project, page, it);
      return louvreModel(s, cut, through ? { in: (k) => k, out: (k) => -SHEET - k, proud: proudOf(project, it) } : null);
    }
    case "breaker":
    case "rcd":
      // An RCBO: an RCD's poles in fewer modules, its neutral through it (v0.9 E243, E272).
      return breakerModel(s, poles, kind, amps, kind === "rcd" && Math.max(1, Math.round(s.w / 18)) < poles);
    case "mccb":
      return mccbModel(s, poles, [amps, dev?.prints ?? ""].filter(Boolean).join(" · "));
    case "switch":
      return switchModel(s, poles, amps);
    case "blockSwitch":
      // Worked from the door (v0.9 E360): its body shows I and O by its coupling, a pointer on it.
      return blockSwitchModel(s, poles, { amps, prints: dev?.prints ?? "" }, dev?.handleColours === "black-grey", el?.params.operator === "door");
    case "rotary":
      return rotaryModel(s, Math.max(2, poles), el?.params.operator === "door");
    case "relay":
      // Its changeovers, 2 or 4, from its device's poles, or its width (v0.9 E272).
      return relayModel(s, (dev?.poles ?? (s.w >= 22 ? 4 : 2)) > 2 ? 4 : 2);
    case "timer":
      return timerModel(s);
    case "thermostat":
      // Red or blue by its contact as it's drawn, where it's worked by temperature (v0.9 E195); a model of its own (v0.9 E276).
      return thermostatModel(s, el && contactOperator(el) === "temperature" ? contactKind(el) : undefined);
    case "doorSwitch":
      return doorSwitchModel(s, door);
    case "heater":
      return heaterModel(s);
    case "light":
      return lightModel(s);
    case "fan":
    case "filter": {
      const c = doorCutout(project, it);
      const cut = c ? ("d" in c ? { w: c.d, h: c.d } : c) : { w: s.w * 0.9, h: s.h * 0.9 };
      const through = throughPage(project, page, it);
      return filterModel(s, kind === "fan", cut, through ? { in: (k) => k, out: (k) => -SHEET - k, proud: proudOf(project, it) } : null);
    }
    case "contactor": {
      // Its depth counts its added block (v0.9 E276): the body's is the rest.
      const blk = contactorBlock(project, it);
      return contactorModel(blk && depthOf(project, it) ? { ...s, d: s.d - blk.proud } : s, contactorAux(project, it, els, dev));
    }
    case "fuse":
      return fuseModel(s, poles, amps, dev?.prints ?? "");
    case "strip": {
      const ps = placedStripOf(it);
      return ps ? stripModel(s, ps.rs.turned ? turnedBits(stripBits(project, ps)) : stripBits(project, ps)) : [];
    }
    case "block": {
      // Named on its front for what it carries, the earth's by its mark (v0.9 E272).
      const dist = el && typeof el.params.dist === "string" ? project.distributions.find((x) => x.id === el.params.dist) : undefined;
      return blockModel(s, dev?.ways ?? (el ? Math.max(2, waysNeeded(project, el)) : 5), el ? (SWATCH[barColour(project, el)] ?? "#3a4046") : "#3a4046", dist?.name ?? "", dist?.role === "pe");
    }
    case "earthBlock":
      return earthBlockModel(s, el ? connectorNames(el).length : 2, !el || earthStrip(el) === "double");
    case "meter":
      return meterModel(s, plant?.mark === "usage-meter" ? "m³" : "kWh");
    case "socket":
      return socketModel(s, el ? socketGangs(el) : 2, !el || socketBuilt(el) !== "none");
    case "psu":
    case "ups": {
      const gives = dev?.gives?.v ? `${dev.gives.v} V${dev.gives.ac === undefined ? "" : dev.gives.ac ? " AC" : " DC"}` : "";
      return kind === "psu" ? supplyModel(s, gives) : upsModel(s, gives, dev?.gives?.ac === true);
    }
    case "net":
      // A switch, or a converter by its device's *Style* (v0.9 E282).
      return dev?.style === "converter" ? converterModel(s, converterFace(plant)) : netSwitchModel(s, netPorts(plant));
    case "module":
      return moduleModel(s, moduleFace(plant));
    case "transformer": {
      // Its terminals' labels its pins', by what it takes and gives (v0.9 E272).
      const v = (q?: { v?: number }, or = "") => (q?.v ? `${q.v}V` : or);
      return transformerModel(s, { va: dev?.ratingVa ? `${dev.ratingVa} VA` : "", lv: v(dev?.takes, "230V"), elv: v(dev?.gives, "24V") });
    }
    case "drive":
      return driveModel(s);
    case "battery":
      return batteryModel(s, dev?.gives?.v ? `${dev.gives.v} V` : "");
  }
}
/** A conductor's colour as a block is made in it (v0.9 E273: one with the layout's). */
const SWATCH = CONDUCTOR_CSS;

/**
 * L1, L2 and L3 on a pan's cover in the colours of what feeds it (v0.9 E208): the rail each of its ways' lines comes off,
 * or its incomer's goes onto. Where none says, as usual.
 */
function panLineColours(project: Project, asm: GaItem, els: ReadonlyMap<string, Element>): string[] {
  const out: string[] = [...PAN_COLOURS];
  const said = new Set<number>();
  const railOn = (el: string, terminal: string): string | undefined => {
    const c = project.conductors.find((k) => k.terminals.some(([id, t]) => id === el && t === terminal));
    const rail = c?.terminals.map(([id]) => els.get(id)).find((e) => e?.symbol === "rail");
    return rail ? SWATCH[barColour(project, rail)] : undefined;
  };
  for (const { seat, els: on } of panSeats(project)) {
    const el = on[0];
    if (seat.asm.id !== asm.id || !el || el.symbol === "terminal") continue;
    const n = seat.slot ? 3 : (seat.rows ?? 1);
    for (let k = 0; k < n; k++) {
      const line = seat.slot ? k : seat.pole!.line + k;
      const c = line < 3 && !said.has(line) ? railOn(el.id, String(2 * k + (seat.slot ? 2 : 1))) : undefined;
      if (!c) continue;
      out[line] = c;
      said.add(line);
    }
  }
  return out;
}

/** A part's depth and whether it's known: its own, or a stand-in by what it is. */
function depthFor(project: Project, it: GaItem, as?: Fitted | null): { d: number; guessed: boolean } {
  // A pan assembly's plate (v0.9 E153): its overall depth is with its devices on it, each a block of its own.
  if (it.kind === "assembly") return { d: PAN_PLATE, guessed: false };
  const own = depthOf(project, it);
  if (own) return { d: own, guessed: false };
  // A terminal strip's (v0.9 E453): its blocks' at their true proportions, the tallest's top, known from their anatomy.
  const ps = as === "strip" ? placedStripOf(it) : undefined;
  const top = ps ? bounds(stripModel({ w: 0, h: 0, d: 0 }, stripBits(project, ps))).z[1] : 0;
  if (top > 0 && Number.isFinite(top)) return { d: top, guessed: false };
  if (it.kind === "rail") return { d: RAIL_DEPTH, guessed: false };
  if (it.kind === "earthbar") return { d: EARTHBAR_DEPTH, guessed: false };
  if (it.kind === "label") return { d: LABEL_DEPTH, guessed: false };
  if (it.kind === "trunking") return { d: GUESS_DEPTH.trunking, guessed: true };
  return { d: (it.kind === "device" && as && USUAL_DEPTH[as === "rcd" ? "breaker" : as]) || GUESS_DEPTH.device, guessed: true };
}

const nameOf = (project: Project, it: GaItem): string => gaItemName(project, it) || (it.kind === "rail" ? "DIN rail" : it.kind === "trunking" ? "Trunking" : it.kind === "earthbar" ? "Earth bar" : it.kind === "label" ? "Label plate" : "Part");

/** A model's frame from its box and which way its front and its foot are: its right follows, so it's never mirrored. */
function frameOn(b: Pick<Block3d, "x" | "y" | "z">, n: Vec3, v: Vec3, face?: number): Frame {
  const u: Vec3 = [v[1] * n[2] - v[2] * n[1], v[2] * n[0] - v[0] * n[2], v[0] * n[1] - v[1] * n[0]];
  const span = [b.x, b.y, b.z];
  const o = [0, 1, 2].map((i) => {
    const d = u[i]! + v[i]! + n[i]!;
    return d > 0 ? span[i]![0] : span[i]![1];
  }) as Vec3;
  if (face !== undefined) o[n.findIndex((k) => k !== 0)] = face;
  return { o, u, v, n };
}
/** Which way out, and down, a wall's parts have as they're laid out on it, in the enclosure's mm (y down, z to the front). */
function wallWays(page: Page): { n: Vec3; v: Vec3 } {
  const face = page.ga!.wall?.face;
  switch (page.ga!.view) {
    case "side-right":
      return { n: [-1, 0, 0], v: [0, 1, 0] };
    case "top":
      return { n: [0, 1, 0], v: [0, 0, 1] };
    case "bottom":
      return { n: [0, -1, 0], v: [0, 0, -1] };
    case "wall":
      if (face === "below") return { n: [0, 1, 0], v: [0, 0, -1] };
      if (face === "above") return { n: [0, -1, 0], v: [0, 0, 1] };
      return face === "right" ? { n: [1, 0, 0], v: [0, 1, 0] } : { n: [-1, 0, 0], v: [0, 1, 0] };
    default:
      return { n: [1, 0, 0], v: [0, 1, 0] };
  }
}
/** A label plate's words as they're engraved, in its own mm: fields filled in, wrapped, each line at its height. */
function wordsOn(project: Project, page: Page, it: GaItem, back: boolean): Parameters<typeof plateModel>[3] {
  const typed = (resolveFields(it.text || "LABEL", project, { page }) || "LABEL").split("\n");
  const tb = plateTextBox(it, back);
  // Split above and below its cut-out (v0.9 E287).
  const fitted = fitPlateWords(it, typed, plateRoom(it, back), textWidth);
  const lay = plateLinesLayout(it.textAt, tb, fitted.sizes, Math.max(0.6, Math.min(Math.max(...fitted.sizes) * 0.5, tb.w * 0.1, it.h * 0.1)), it.textAt === "split" ? { above: fitted.above ?? 1, band: back ? null : plateCutBand(project, page, it) } : undefined);
  return fitted.lines.map((s, i) => ({ s, x: lay.x, y: lay.ys[i]!, mm: fitted.sizes[i]!, anchor: lay.anchor }));
}

/**
 * A door device's own legend (v0.8 E184, E192), as it's fitted: its plate, if it has one, the words on it and whether the
 * device goes through it; on a label plate, or on a face of its own, the words alone. In the door's mm.
 */
function legendOn(project: Project, front: Page, it: GaItem): { plate: ({ x: number; y: number; w: number; h: number; holes: [number, number, number][] }) | null; colour?: GaItem["colour"]; under: boolean; words: { s: string; x: number; y: number; mm: number }[]; symbol?: { x: number; y: number; size: number } } | null {
  const dp = doorDevicePart(project, it);
  if (!dp || dp.kind === "handle") return null;
  const own = deviceById(project, dp.el.device)?.ownPlate === true;
  const colour = it.legendPlate?.colour;
  if (dp.kind === "selector") {
    const sp = selectorPlate(project, front, it);
    if (!sp) return null;
    const words = [...sp.words.filter((w) => w.text).map((w) => ({ s: w.text, x: w.at[0], y: w.at[1], mm: sp.textMm })), ...sp.labels.map((s, i) => ({ s, x: sp.labelAt[0], y: sp.labelAt[1] + i * sp.textMm * 1.3, mm: sp.textMm }))];
    return { plate: sp.onPlate || own ? null : legendPlateBox(it, sp), colour, under: !sp.onPlate && !own, words };
  }
  const tm = legendMm(it);
  const lines = legendLines(doorLegendText(project, dp.el), it.w, tm);
  const sizes = legendSizes(it, lines.length, tm);
  const pad = legendPad(tm);
  const ownH = lines.length * tm * 1.3 + pad * 2 - tm * 0.3;
  const box = own ? { x: it.x, y: it.y + it.h - ownH, w: it.w, h: ownH } : doorDeviceLayout(it, lines, tm).legend;
  const on = own || !!plateUnder(front, it, box);
  const room = legendSymbolRoom(it, box.h);
  const words = lines.map((s, i) => ({ s, x: box.x + room + (box.w - room) / 2, y: box.y + pad + sizes.slice(0, i).reduce((a, z) => a + z * 1.3, 0) + sizes[i]! / 2, mm: sizes[i]! }));
  const through = !!it.through && !on;
  return { plate: on ? null : legendPlateBox(it, through ? throughPlate(it, box, pad) : box), colour, under: through, words, ...(it.legendPlate?.symbol ? { symbol: { x: box.x + box.h / 6, y: box.y + box.h / 6, size: (box.h * 2) / 3 } } : {}) };
}

/**
 * The contacts a button, a selector or an emergency stop has (v0.9 E193), on it and drawn apart from it: each by its two
 * terminals, closed at rest where the first's number ends in 1, as they're numbered.
 */
function contactsOf(project: Project, el: Element): Contact[] {
  const names = [el, ...slavesOf(project, el).map((s) => s.el)].flatMap((e) => {
    const n = terminalNames(e);
    // A changeover is one block, read by its common.
    return n.length === 3 ? [n[0]!] : n.filter((_, i) => i % 2 === 0);
  });
  return names.map((n) => (/[12]$/.test(n) ? "nc" : "no"));
}

/**
 * Which side of a 2 or 3 position selector's back each of its contacts goes (v0.9 E272), in `contactsOf()`'s order: its own
 * poles by the position that works each, I at the left of a 3 position switch and II at its right, I at the right of a 2;
 * worked in both, a changeover or one drawn apart from it, the middle.
 */
function selectorSides(el: Element): BlockSide[] | undefined {
  const pos = selectorPositions(el);
  if (pos === "4") return undefined;
  const all = pos === "3" ? [0, 1, 2] : [0, 1];
  return selectorPoles(el).map((p): BlockSide => {
    const works = p.kind === "nc" ? all.filter((k) => !p.closed.includes(k)) : p.closed.filter((k) => k !== 0);
    if (works.length !== 1) return "middle";
    return pos === "3" ? (works[0] === 1 ? "left" : "right") : "right";
  });
}

/**
 * A contactor's auxiliaries (v0.9 E276): what its device has built in; its contacts on the schematic past those, NO or NC
 * and numbered as the schematic numbers them, in their order (a built-in NO takes the first NO drawn, a built-in NC the
 * first NC); its coil's voltage and its rating, from its device.
 */
function contactorAux(project: Project, it: GaItem, els: ReadonlyMap<string, Element>, dev: ReturnType<typeof gaItemDevice>): ContactorAux {
  const builtIn = dev?.builtInAux ?? "";
  const first = (it.refs ?? []).map((r) => els.get(r)).find((e): e is Element => !!e);
  const coil = first && isMaster(first) ? first : first ? masterOf(project, first)?.el : undefined;
  const drawn = (coil ? slavesOf(project, coil).map((q) => q.el) : []).filter((e) => e.symbol === "contact");
  const more = drawn.map((e): ContactorAux["more"][number] => {
    const [a, b] = terminalNames(e);
    return { kind: contactKind(e) === "nc" ? "nc" : "no", nums: [printedTerminal(project, e, a ?? "") ?? a ?? "", printedTerminal(project, e, b ?? "") ?? b ?? ""] };
  });
  const take = (k: "no" | "nc") => {
    const i = more.findIndex((c) => c.kind === k);
    if (i >= 0) more.splice(i, 1);
  };
  if (builtIn === "no" || builtIn === "nonc") take("no");
  if (builtIn === "nc" || builtIn === "nonc") take("nc");
  return { builtIn, more, coil: dev?.takes ? formatTakes(dev.takes) : "", rated: [dev?.ratedA ? `${dev.ratedA} A` : "", dev?.prints ?? ""].filter(Boolean).join("  "), ...(dev?.auxBlockD ? { blockD: dev.auxBlockD } : {}) };
}

/** A port kind's name, as a converter says what it speaks (v0.9 E282); its buses' kinds. */
const SPEAKS: Record<string, string> = { ethernet: "Ethernet", fibre: "Fibre", rs485: "RS-485", rs232: "RS-232", mbus: "M-Bus", dali: "DALI" };
const BUS_KINDS = ["rs485", "rs232", "mbus", "dali"];
/**
 * What's on a converter's front from its plant (v0.9 E282): what it speaks and its buses, by its ports; an Ethernet port
 * where it has one; its other terminals, its supply's and its buses', along its top. With no ports of network equipment,
 * its comms points are its buses.
 */
function converterFace(plant: PlantItem | undefined): ConverterFace {
  const ports = plant?.ports ?? [];
  const kinds = [...new Set(ports.map((q) => q.kind))].filter((k) => SPEAKS[k]);
  const eth = ports.some((q) => q.kind === "ethernet") || portKeys(plant?.terminals ?? []).some((t) => plant?.pins?.[t]?.shownAs === "ethernet");
  const buses = ports.length ? ports.filter((q) => BUS_KINDS.includes(q.kind)).length : (plant?.points ?? []).filter((q) => q.form === "comms").length;
  const plain = (plant?.terminals ?? []).filter((t) => !(isPortKey(t) && (plant?.pins?.[t]?.shownAs === "ethernet" || plant?.pins?.[t]?.shownAs === "fibre")));
  return { speaks: kinds.map((k) => SPEAKS[k]).join("  "), buses, eth, terminals: plain.length };
}

/**
 * A switch's ports from its plant (v0.9 E274): its Ethernet and fibre ports by their kinds, each with its link light's
 * place among its ports, as Simulate lights them (a bus's terminals, kept as ports too, aren't among them); with none, a
 * port for each comms point; with neither, none, and the model has its 8.
 */
function netPorts(plant: PlantItem | undefined): NetPort[] {
  const keys = portKeys(plant?.terminals ?? []);
  const ports = keys.flatMap((t, i): NetPort[] => {
    const k = plant?.pins?.[t]?.shownAs ?? (plant?.pins?.[t]?.port ? undefined : "ethernet");
    return k === "ethernet" || k === "fibre" ? [{ kind: k, link: i + 1 }] : [];
  });
  return (ports.length ? ports : (plant?.points ?? []).filter((q) => q.form === "comms").map((): NetPort => ({ kind: "ethernet" }))).slice(0, 48);
}

/**
 * What an operator screen's back has, from its plant (v0.9 E274): its ports by kind (an Ethernet or fibre one, a USB
 * one), a serial port for each comms point on terminals, and its rating from its device.
 */
function screenBackOf(plant: PlantItem, dev: ReturnType<typeof gaItemDevice>): ScreenBack {
  const kinds = portKeys(plant.terminals).map((t) => plant.pins?.[t]?.shownAs ?? "ethernet");
  return {
    eth: kinds.filter((k) => k === "ethernet" || k === "fibre").length,
    usb: kinds.filter((k) => k.startsWith("usb")).length,
    serial: (plant.points ?? []).filter((q) => q.form === "comms" && !q.pins.some(isPortKey)).length,
    rating: dev?.takes ? `${formatTakes(dev.takes)}${dev.va ? `   ${dev.va} VA` : ""}` : "",
  };
}

/** A model of what's on the door's front (v0.9 E128, E154), by its schematic part, its plant or what it is; none, it's a box. */
function doorModel(project: Project, front: Page, it: GaItem, fit: DoorFit): Solid[] | undefined {
  const dp = doorDevicePart(project, it);
  const dev = dp ? deviceById(project, dp.el.device) : gaItemDevice(project, it);
  if (dp?.kind === "lamp") return lampModel(fit, lampColourOf(project, dp.el));
  if (dp?.kind === "pushbutton") {
    if (dp.el.params.head === "estop") return estopModel(fit, contactsOf(project, dp.el));
    if (dp.el.params.head === "key") return selectorModel(fit, 0, true, contactsOf(project, dp.el));
    return buttonModel(fit, buttonColourOf(project, dp.el), isLitButton(project, dp.el), contactsOf(project, dp.el));
  }
  if (dp?.kind === "selector") {
    const turn = selectorAngle(dp.el, 0, project);
    // A cam switch's back a stage for each pair of its contacts (v0.9 E281).
    // Its body to the 48 mm size where its W × H and D aren't typed (v0.9 E378).
    const cam = dev?.style === "cam" ? camSize(project, it) : null;
    return cam ? camModel({ ...fit, d: cam.d }, turn, selectorWords(dp.el), selectorAngles(project, dp.el), selectorPoles(dp.el).length, cam) : selectorModel(fit, turn, dp.el.params.head === "key", contactsOf(project, dp.el), selectorSides(dp.el));
  }
  if (dp?.kind === "handle") {
    const angles = handleAngles(project, dp.el);
    const lever = leverOf(project, it);
    return handleModel({ w: it.w, h: it.h, proud: fit.proud, angles, turn: handlePoints(project, dp.el)[0], grey: dev?.handleColours === "black-grey", ...(lever ? { lever: lever.length } : {}) });
  }
  const c = doorCutout(project, it);
  const cut = c ? ("d" in c ? { w: c.d, h: c.d } : c) : { w: it.w * 0.92, h: it.h * 0.92 };
  // A filter fan, or an exhaust filter (v0.9 E195): its frame in front, the rest behind.
  if (dev?.model3d === "fan" || dev?.model3d === "filter") return filterModel({ w: it.w, h: it.h, d: fit.d }, dev.model3d === "fan", cut, { in: (k) => -fit.gap - k, out: (k) => k, proud: fit.proud });
  if (isDoorMeter(project, front, it)) return doorMeterModel(fit, cut);
  // Anything else a plant is drawn as on a door with no mark of its own is taken as an operator's screen (HMI).
  const plant = it.module ? project.plant.find((p) => p.id === it.module) : undefined;
  if (plant && !plant.module && !plant.mark && dev?.kind === "plant") return screenModel(fit, cut, screenBackOf(plant, dev));
  return undefined;
}

/**
 * The panel in blocks (v0.9 E18): the backplates' parts from the plate out, as far off the back as the panel says (v0.9 E203); each wall's from its face inward (its
 * sides', its top's and bottom's, its internal walls'); the door's from its inside face in (a lamp's or button's body
 * behind the door), its label plates and a handle's grip on its face, and a handle's shaft back to its isolator's body
 * where it's on a plate. A part with no depth is drawn at a stand-in, dashed. Null with no backplate. `at`: of a project
 * held by itself with no panel, the backplate it's of.
 */
export const panel3d = (project: Project, at?: Page): Panel3d | null => projectMemo(project, at ?? project, "panel3d", () => modelled(project, at));
function modelled(project: Project, at?: Page): Panel3d | null {
  const box = boxOf(project, at);
  const pages = project.panel || !at ? panelPlates(project) : [at];
  if (!box || !pages.length) return null;
  const { w: W, h: H } = box;
  const depthSet = box.d > 0;
  const D = depthSet ? box.d : GUESS_DEPTH.enclosure;
  const whole = { ...box, d: D };
  const off = plateOff(project);
  const blocks: Block3d[] = [];
  const add = (b: Block3d) => blocks.push(b);
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  const seats = new Map(panSeats(project).map((q) => [q.it.id, q.seat] as const));
  /** A part inside the panel with its model, on the surface facing `n` with its foot to `v`: on its side where it's turned. */
  const fitted = (page: Page, it: GaItem, kind: BlockKind, boxed: (d: number) => Pick<Block3d, "x" | "y" | "z">, n: Vec3, v: Vec3, more: Partial<Block3d> = {}) => {
    const as = fittedKind(project, page, it, els);
    const { d, guessed } = depthFor(project, it, as);
    const at = boxed(d);
    const dev = it.kind === "device" ? gaItemDevice(project, it) : undefined;
    const turned = it.kind === "rail" || it.kind === "trunking" ? runsUp(it) : !!it.upright || (!!dev && it.kind === "device" && dev.w !== dev.h && it.w === dev.h && it.h === dev.w);
    const u: Vec3 = [v[1] * n[2] - v[2] * n[1], v[2] * n[0] - v[0] * n[2], v[0] * n[1] - v[1] * n[0]];
    // Turned, its top is at its left; on the left of a pan assembly's busbar, at its right (v0.9 E153); a terminal
    // strip's top, its field side, at its right, its start at the rail's top (v0.9 E413, B; the rail's arrow, E403). A
    // strip with its field side turned (v0.9 E479) the other way: at its left, or at its foot on a level rail; its model
    // is built the other way along (`turnedBits`), so its first block stays at the rail's start.
    const strip = placedStripOf(it);
    const flip = !!strip?.rs.turned;
    const right = seats.get(it.id)?.pole?.side === "left" || (turned && !!strip && !flip);
    const neg = (w: Vec3) => w.map((k) => -k + 0) as Vec3;
    const down: Vec3 = !turned ? (flip ? neg(v) : v) : right ? neg(u) : u;
    const frame = frameOn(at, n, down);
    const s: Size = turned ? { w: it.h, h: it.w, d } : { w: it.w, h: it.h, d };
    let model: Solid[] | undefined;
    if (as) model = fittedModel(project, page, it, as, s, els, frame.u[2] ? (frame.u[2] > 0 ? "right" : "left") : frame.v[2] ? (frame.v[2] > 0 ? "down" : "up") : "out");
    else if (it.kind === "rail") model = railModel(s.w, s.h, railSlots(it).slots, RAIL_SLOT.width);
    else if (it.kind === "trunking") model = trunkingModel(s);
    else if (it.kind === "earthbar") {
      const holes = earthBarHoles(it);
      model = earthBarModel(s, holes.points, holes.slots, Math.min(3.4, holes.d * 0.75), earthBarSize(it).hole === "M4");
    } else if (it.kind === "assembly") {
      const spec = panOf(project, it);
      model = panModel(s, spec, panParts(spec, it.w, it.h), panLineColours(project, it, els), panFreePoles(project, it));
    }
    else if (it.kind === "label") model = plateModel(it, LABEL_DEPTH, false, wordsOn(project, page, it, false));
    add({ id: it.id, kind, name: nameOf(project, it), ...at, ...(guessed ? { guessed: true as const } : {}), ...(model ? { model, frame } : {}), ...(as === "light" && model ? { shines: true as const } : {}), ...(it.refs?.length ? { els: it.refs.slice() } : {}), ...(it.module ? { plant: it.module } : {}), ...more });
  };
  const holes: Hole3d[] = [];
  /** How far out a device's face is under a label on it (v0.9 E950): its model's, where the label's middle is, as a base stands back from what's plugged in it. */
  const faceUnder = (it: GaItem, l: { x: number; y: number; w: number; h: number; up: boolean }): number => {
    const model = blocks.find((b) => b.id === it.id)?.model ?? [];
    const [dx, dy] = [l.x + l.w / 2 - it.x, l.y + l.h / 2 - it.y];
    const at = l.up ? [dy, dx] : [dx, dy];
    return Math.max(0, ...model.flatMap((s) => ((b) => (at.every((v, i) => v >= b[i === 0 ? "x" : "y"][0] && v <= b[i === 0 ? "x" : "y"][1]) ? [b.z[1]] : []))(bounds([s])))) || depthFor(project, it).d;
  };
  /**
   * Each device's second label on a surface (v0.9 E286): white, its tag on it, on its run's lid or on the plate above
   * its device. `boxed` maps its box and how far out it stands to the enclosure; `n` and `v` are the surface's ways.
   */
  const secondsOn = (page: Page, boxed: (q: { x: number; y: number; w: number; h: number }, z0: number, z1: number) => Pick<Block3d, "x" | "y" | "z">, n: Vec3, v: Vec3, more: (at: Pick<Block3d, "x" | "y" | "z">) => Partial<Block3d> = () => ({})) => {
    const right: Vec3 = [v[1] * n[2] - v[2] * n[1], v[2] * n[0] - v[0] * n[2], v[0] * n[1] - v[1] * n[0]];
    for (const l of labelPlaces(project, page)) {
      // On its run's lid, or on its device's face just there (v0.9 E950), else on the surface.
      const item = (id: string) => (page.gaItems ?? []).find((x) => x.id === id);
      const run = l.run ? item(l.run) : undefined;
      const z0 = run ? depthFor(project, run).d : l.on ? faceUnder(item(l.id)!, l) : 0;
      const at = boxed(l, z0, z0 + LABEL_DEPTH);
      // Turned on an upright run: along it, reading up.
      const s = l.up ? { w: l.h, h: l.w } : { w: l.w, h: l.h };
      const model: Solid[] = [solid(0, 0, 0, s.w, s.h, LABEL_DEPTH, TONE.white, { m: "plastic" }), text(s.w / 2, s.h / 2, LABEL_DEPTH + 0.02, l.mm, l.tag, "#111111")];
      add({ id: `${l.id}#tag${l.on ? 3 : 2}`, kind: "label", name: `${l.tag}: its label${l.on ? ", on it" : ""}`, ...at, model, frame: frameOn(at, n, l.up ? right : v), ...more(at) });
    }
  };
  const bare = (it: GaItem) => bareCutout(project, it);
  /** That hole through its sheet, and the block for what's round it: an edging strip where it's square, its model where it has one; a plain round hole has none. `box` is where a thing the cut-out's size would be. */
  const opening = (it: GaItem, c: NonNullable<ReturnType<typeof doorCutout>>, on: string, box: (q: Pick<GaItem, "x" | "y" | "w" | "h">, d: number) => Pick<Block3d, "x" | "y" | "z">, flat: readonly ["x" | "y" | "z", "x" | "y" | "z"], n: Vec3, v: Vec3, sheet: number, model: Solid[] | undefined, more: Partial<Block3d> = {}) => {
    const size = "d" in c ? { w: c.d, h: c.d } : c;
    const b = box({ x: it.x + (it.w - size.w) / 2, y: it.y + (it.h - size.h) / 2, ...size }, 0);
    const [p, q] = [b[flat[0]], b[flat[1]]];
    holes.push({ on, at: [(p[0] + p[1]) / 2, (q[0] + q[1]) / 2], ...("d" in c ? { d: c.d } : { w: p[1] - p[0], h: q[1] - q[0], ...(c.oval ? { oval: true as const } : {}) }) });
    // An oval's edged with a grommet strip round it (v0.9 E279), as a square one's edging is.
    const m = "d" in c ? model : c.oval ? ovalEdgingModel(it, c.w, c.h, sheet) : edgingModel(it, c.w, c.h, sheet);
    if (!m) return;
    const at = box(it, sheet);
    add({ id: it.id, kind: "device", name: nameOf(project, it), ...at, model: m, frame: frameOn(at, n, v), ...more });
  };
  const plates = pages.map((page) => {
    const c = plateCell(page);
    const r = plateRect(page.ga!, project.panel);
    return { page, x: c.x + r.x, y: c.y + r.y, w: r.w, h: r.h };
  });
  /** A layout's items with its strips as parts on their rails (v0.9 E397), each named and with its numbers. */
  const withStrips = (page: Page): GaItem[] => [...(page.gaItems ?? []), ...placedStrips(project, page).map(stripItem)];
  const stripMore = (it: GaItem): Partial<Block3d> => {
    const ps = placedStripOf(it);
    return ps ? { name: `${ps.rs.strip}: Terminal strip`, els: placedNumbers(ps) } : {};
  };
  for (const [i, pr] of plates.entries())
    for (const it of withStrips(pr.page)) {
      const kind = kindOf(it);
      if (!kind) continue;
      const c = bare(it);
      if (c) {
        opening(it, c, `plate:${i}`, (q, d) => ({ x: [pr.x + q.x, pr.x + q.x + q.w], y: [pr.y + q.y, pr.y + q.y + q.h], z: [off, off + d] }), ["x", "y"], [0, 0, 1], [0, 1, 0], SHEET, undefined);
        continue;
      }
      fitted(pr.page, it, kind, (d) => ({ x: [pr.x + it.x, pr.x + it.x + it.w], y: [pr.y + it.y, pr.y + it.y + it.h], z: [off, Math.min(off + d, Math.max(D, off + 1))] }), [0, 0, 1], [0, 1, 0], stripMore(it));
    }
  for (const pr of plates) secondsOn(pr.page, (q, z0, z1) => ({ x: [pr.x + q.x, pr.x + q.x + q.w], y: [pr.y + q.y, pr.y + q.y + q.h], z: [off + z0, off + z1] }), [0, 0, 1], [0, 1, 0]);
  for (const side of project.pages.filter((p) => isWallView(p.ga?.view)))
    for (const it of withStrips(side)) {
      const kind = kindOf(it);
      if (!kind) continue;
      const wall = panelWall(project, side.ga!.wall?.id);
      const c = bare(it);
      const { n, v } = wallWays(side);
      if (!c) {
        // On a mounting frame (v0.9 E267): on the frame's face, 45 mm in from the side or down from the roof.
        const inset = onFrame(project, side, it) ? FRAME_FACE : 0;
        fitted(side, it, kind, (k) => wallBox(whole, side, wall, it, k, inset), n, v, stripMore(it));
        continue;
      }
      // With nothing else said, a round hole through an outer side, the top or the bottom is a cable gland's, and one in an
      // internal wall a grommet's (v0.9 E150, E154, E192); a square one is an opening, its edge stripped; an oval one's
      // edged with a grommet strip (v0.9 E279).
      const inner = side.ga!.view === "wall";
      const on = inner ? `wall:${wall?.id}` : ({ "side-left": "left", "side-right": "right", top: "top", bottom: "bottom" } as Record<string, string>)[side.ga!.view]!;
      const thin = n[0] ? "x" : "y";
      opening(it, c, on, (q, d) => wallBox(whole, side, wall, q, d), thin === "x" ? ["y", "z"] : ["x", "z"], n, v, SHEET, "d" in c ? (inner ? grommetModel(it.w, it.h, c.d, SHEET) : glandModel(it.w, it.h, c.d, SHEET)) : undefined);
    }
  for (const side of project.pages.filter((p) => isWallView(p.ga?.view) && p.surface)) {
    const wall = panelWall(project, side.ga!.wall?.id);
    const { n, v } = wallWays(side);
    const a = n.findIndex((k) => k !== 0);
    const key = (["x", "y", "z"] as const)[a]!;
    secondsOn(side, (q, z0, z1) => {
      const [b0, b1] = [wallBox(whole, side, wall, q, z0), wallBox(whole, side, wall, q, z1)];
      return { ...b1, [key]: n[a]! > 0 ? [b0[key][1], b1[key][1]] : [b1[key][0], b0[key][0]] };
    }, n, v);
  }
  const { front, toEncl } = doorMapping(project, at);
  let door: Panel3d["door"] = null;
  const leaves: Leaf3d[] = [];
  if (front) {
    const fe = front.ga!.enclosure;
    const [dx, dy] = toEncl(0, 0);
    const t = layoutRules(project).doorThickness;
    const key = lockKey(lockSaid(project));
    // The door's face: what's on its front stands from here (v0.9 E126: a plate was sunk in the door's sheet).
    const F = D + t;
    door = { x: dx, y: dy, w: fe.w, h: fe.h, t, hinge: front.ga!.leaves?.[0]?.hinge ?? "left" };
    // Each of its doors by itself (v0.9 E90), hung where the enclosure's side is, or between two; of a two-leaf door, the
    // leaf that shuts first with no lock of its own (v0.9 E280).
    const passive = passiveLeaves(front);
    doorPanes(front).forEach((p, i) => {
      const outside = p.hinge === "left" ? p.x < 0.5 : p.x + p.w > fe.w - 0.5;
      leaves.push({ x: dx + p.x, y: dy + p.y, w: p.w, h: p.h, hinge: p.hinge, furniture: [...doorFurniture({ w: p.w, h: p.h, t, hinge: p.hinge }, outside, (x, y) => lockModel(x, y, key), passive.has(i)), ...(project.panel?.frame ? doorFrameModel(p.w, p.h, t, DOOR_FRAME) : [])] });
    });
    const leafOf = (x: number, y: number) => Math.max(0, leaves.findIndex((l) => x >= l.x && x <= l.x + l.w && y >= l.y && y <= l.y + l.h));
    const fw = fe.w;
    const faces = [front, ...project.pages.filter((p) => p.ga?.view === "door-back" && p.ga.of === front.id)];
    for (const face of faces) {
      const back = face.ga!.view === "door-back";
      for (const it of face.gaItems ?? []) {
        const kind = kindOf(it);
        if (!kind) continue;
        // Inside the door, from inside: its x mirrored to the front's.
        const fx = back ? fw - it.x - it.w : it.x;
        const [x, y] = toEncl(fx, it.y);
        const box = { x: [x, x + it.w] as [number, number], y: [y, y + it.h] as [number, number] };
        const leaf = leafOf(x + it.w / 2, y + it.h / 2);
        const stand = (b: Pick<Block3d, "x" | "y" | "z">, face?: number): Frame => frameOn(b, back ? [0, 0, -1] : [0, 0, 1], [0, 1, 0], face);
        if (kind === "label") {
          const at = { ...box, z: (back ? [D - LABEL_DEPTH, D] : [F, F + LABEL_DEPTH]) as [number, number] };
          add({ id: it.id, kind, name: nameOf(project, it), ...at, door: true, leaf, model: plateModel(it, LABEL_DEPTH, back, wordsOn(project, face, it, back)), frame: stand(at) });
          continue;
        }
        // A cut-out with nothing in it (v0.9 E192): a hole through the door, edged where it's square.
        const open = back || kind !== "device" ? null : bare(it);
        if (open) {
          opening(it, open, `door:${leaf}`, (q, d) => ({ x: [toEncl(q.x, 0)[0], toEncl(q.x, 0)[0] + q.w], y: [toEncl(0, q.y)[1], toEncl(0, q.y)[1] + q.h], z: [F, F + d] }), ["x", "y"], [0, 0, 1], [0, 1, 0], t, undefined, { door: true, leaf });
          continue;
        }
        // On a label plate's face where one lies under it, else on the door's.
        const onPlate = !back && (front.gaItems ?? []).some((l) => l.id !== it.id && kindOf(l) === "label" && l.x < it.x + it.w && it.x < l.x + l.w && l.y < it.y + it.h && it.y < l.y + l.h);
        // Its own legend plate (v0.8 E184, E192), by itself or with the device through it.
        const lg = back ? null : legendOn(project, front, it);
        const top = F + LABEL_DEPTH;
        if (lg?.plate) {
          const pl = lg.plate;
          const [px, py] = toEncl(pl.x, pl.y);
          const at = { x: [px, px + pl.w] as [number, number], y: [py, py + pl.h] as [number, number], z: [F, top] as [number, number] };
          const pc = plateColours({ colour: lg.colour });
          const ink = pc.text === "white" ? "#ffffff" : "#111111";
          const model: Solid[] = [
            solid(0, 0, 0, pl.w, pl.h, LABEL_DEPTH, pc.fill, { m: "gloss" }),
            ...lg.words.map((w) => text(w.x - pl.x, w.y - pl.y, LABEL_DEPTH + 0.02, w.mm, w.s, ink)),
            ...(lg.symbol ? [{ t: "paths", at: [lg.symbol.x - pl.x, lg.symbol.y - pl.y], z: LABEL_DEPTH + 0.02, size: lg.symbol.size, d: symbolPaths(it.legendPlate!.symbol, it.legendPlate!.arrow), c: ink } as Solid] : []),
            ...pl.holes.map(([hx, hy, hd]) => round(hx - pl.x, hy - pl.y, hd, LABEL_DEPTH, LABEL_DEPTH + 1, "#f7f6f1", { e: 0.4 })),
          ];
          add({ id: `${it.id}#legend`, kind: "label", name: `${nameOf(project, it)}: its legend plate`, ...at, door: true, leaf, model, frame: stand(at) });
        }
        const sits = onPlate ? top : lg?.under ? top : F;
        // Words engraved on what it stands on: a label plate, or a face of its own.
        const engraved = lg && !lg.plate ? lg.words.map((w) => text(w.x - it.x, w.y - it.y, (doorDevicePart(project, it) && deviceById(project, doorDevicePart(project, it)!.el.device)?.ownPlate ? 1.5 : 0) + 0.04, w.mm, w.s, "#111111")) : [];
        const refs = it.refs?.slice();
        const plant = it.module;
        const c = kind === "handle" ? null : doorCutout(project, it);
        const proud = proudOf(project, it);
        const fit: DoorFit = { w: it.w, h: it.h, cut: c ? ("d" in c ? c.d : Math.min(c.w, c.h)) : 0, proud, gap: sits - D, d: 0 };
        if (kind === "handle") {
          const at = { ...box, z: [sits, sits + proud] as [number, number] };
          add({ id: it.id, kind, name: nameOf(project, it), ...at, door: true, leaf, els: refs, model: doorModel(project, front, it, fit), frame: stand(at) });
          // Its shaft back to its isolator's body on this plate, where it's there.
          const body = plates.flatMap((p) => p.page.gaItems ?? []).find((b) => b.kind === "device" && !b.part && b.refs?.[0] && b.refs[0] === it.refs?.[0]);
          const cx = x + it.w / 2;
          const cy = y + it.h / 2;
          const from = body ? Math.min(off + depthFor(project, body, fittedKind(project, plates[0]!.page, body, els)).d, D) : D - GUESS_DEPTH.device;
          add({ id: `${it.id}#shaft`, kind: "shaft", name: `${nameOf(project, it)}: its shaft`, x: [cx - SHAFT / 2, cx + SHAFT / 2], y: [cy - SHAFT / 2, cy + SHAFT / 2], z: [from, F], model: shaftModel(SHAFT, F - from), frame: { o: [cx - SHAFT / 2, cy - SHAFT / 2, from], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] }, ...(body ? {} : { guessed: true as const }) });
          continue;
        }
        // What's fitted inside the door: from its inside face in, its front to the plate.
        if (back) {
          fitted(face, it, kind, (k) => ({ ...box, z: [D - Math.min(k, D), D] }), [0, 0, -1], [0, 1, 0], { door: true, leaf });
          continue;
        }
        // A door device's body behind the door (its device's depth).
        const { d, guessed } = depthFor(project, it);
        // What's on its front goes through it, and stands proud by its own front depth (v0.9 E127).
        const through = kind === "device";
        const at = { ...box, z: [D - Math.min(d, D), through ? sits + proud : D] as [number, number] };
        const model = through ? doorModel(project, front, it, { ...fit, d: Math.min(d, D) }) : undefined;
        add({ id: it.id, kind, name: nameOf(project, it), ...at, door: true, leaf, ...(refs?.length ? { els: refs } : {}), ...(plant ? { plant } : {}), ...(guessed ? { guessed: true as const } : {}), ...(model ? { model: [...model, ...engraved], frame: stand(at, sits) } : {}) });
      }
    }
    // Inside the door: seen from inside, its x mirrored to the front's, each on its leaf.
    for (const face of faces.filter((f) => f.ga!.view === "door-back"))
      secondsOn(face, (q, z0, z1) => {
        const [x, y] = toEncl(fw - q.x - q.w, q.y);
        return { x: [x, x + q.w], y: [y, y + q.h], z: [D - z1, D - z0] };
      }, [0, 0, -1], [0, 1, 0], (at) => ({ door: true, leaf: leafOf((at.x[0] + at.x[1]) / 2, (at.y[0] + at.y[1]) / 2) }));
  }
  const side = glandSide(project);
  const gp = glandPlates(W, D);
  return { w: W, h: H, d: D, depthSet, off, ...(project.panel?.frame ? { frame: frameModel(W, H, FRAME_FACE, frameLayout(D)) } : {}), ...(project.panel?.canopy ? { canopy: canopyModel(W, SHEET, D + layoutRules(project).doorThickness, backOf(off) - SHEET, PAINT) } : {}), glands: { side, plates: gp, screws: gp.flatMap((g) => glandScrews(g, side === "top" ? -SHEET - GLAND_PLATE : H + SHEET + GLAND_PLATE, side === "top" ? -1 : 1)) }, plates: plates.map(({ x, y, w, h }) => ({ x, y, w, h })), walls: project.panel?.walls ?? [], holes, door, leaves, blocks };
}
