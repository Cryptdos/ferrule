/**
 * Loading project files. Checks the shape (files can be hand-edited or
 * written over MCP) and rejects anything that isn't a Ferrule project of
 * this format. There's no backwards compatibility before release (v0.5 A30):
 * a file of any other format is refused, naming the Ferrule it needs, rather
 * than half-opened. A build that changes what a file must hold moves
 * FORMAT_VERSION on.
 */
import { heldSignal } from "./iotype";
import { isAnalogueForm } from "./points";
import { isEquipmentKind, netPortsOf } from "./equipment";
import { PLATE_COLOURS, PLATE_HOLE_MM, PLATE_SYMBOLS, type PlateArrow, type PlateColour, type PlateSymbol } from "./plates";
import { spreadBlock } from "./blocks";
import { PLANT_VIEW_KEYS, labelWidthFor } from "./ops";
import { parseProjectDevices, readPins } from "./devices";
import { AREA_UNITS } from "./geometry";
import { tidyDesign } from "./design";
import { tidyLogic } from "./logicask";
import { tidyPower } from "./modules";
import { fitEarthBar, freeHandlesOutOfLine, syncDoorDevices } from "./ga";
import { RELEASES_URL } from "./version";
import { MAX_CONDITIONS } from "./interlocks";
import { asStatus, type FinishingChecks, GENERIC_SHAPES, type GenericShape, NEW_PANEL, isDigitalVoltage, sortDigital, isOutputType, SENSOR_KINDS, type SensorKind, PLANT_MARKS, PORT_KINDS, markLetters, TEXT_PLACES, type TextPlace, type DoorLegend, SUPPLY_SYSTEMS, type ConductorRole, type SupplySystem, roleSwitches, POINT_FORMS, POINT_ROLES, type PinRole, type Condition, type Controller, type ControllerSlot, type DesignTemplate, type ModuleInfo, type ModuleType, type PlantItem, type Expectation, type IoPoint, type Interlock, type Network, type NetSet, type PinInfo, type PointForm, cleanSize, DEFAULT_FINISHING_CHECKS, DEFAULT_INSPECTION_CHECKS, FINISHING_PARTS, FORMAT, FORMAT_VERSION, type Backups, BACKUP_LIMITS, DEFAULT_BACKUPS, type GaDim, type GaDimPoint, type GaItem, type Page, type Project, type Segment, emptyInfo, EARTH_DIST, EARTH_BAR_THREADS, EARTH_BAR_WAYS, earthDistribution } from "./model";
import { allowedRotation, canFlip, defaultParams, getSymbol, viewSides } from "./symbols";
import { gaToSheet } from "./ga";
import { HEIGHT_KEYS, TERM_SIZES, type TermFiguresOwn } from "./termrules";
import type { LogicKind, LogicWas, Never, ProjectLogic, While } from "./model";
import type { DescSeg, TagPattern, RailStrip, StripJumper, StripSettings, TermBlock, TermConn, TermConnection, TermFn, TermLevel, TermPiece } from "./model";
import { MODULE_TYPES } from "./modules";
import { colourCode, lampColour } from "./wirecolours";
import { fieldEnd, wiresOffPart } from "./wires";
import { refreshConductors } from "./conductors";

export class ProjectFormatError extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isVec = (v: unknown): v is [number, number] =>
  Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === "number" && Number.isFinite(n));
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const strOr = (v: unknown, d = ""): string => (typeof v === "string" ? v : d);

/**
 * Why a file of another format isn't opened (v0.5 A30). Since v0.4.x every
 * save writes the Ferrule that made it (`savedBy`), so the message names the
 * build to open it in; old builds stay on the releases page for that.
 */
/** A project's backup settings (v0.5 A12), kept within their limits; missing ones as a new project's. */
export function parseBackups(input: unknown): Backups {
  const b = isObj(input) ? input : {};
  const within = (v: unknown, k: keyof typeof BACKUP_LIMITS) =>
    typeof v === "number" && Number.isFinite(v) ? Math.min(BACKUP_LIMITS[k].max, Math.max(BACKUP_LIMITS[k].min, Math.round(v))) : DEFAULT_BACKUPS[k];
  return { every: within(b.every, "every"), keep: within(b.keep, "keep") };
}

function notOpened(version: number, savedBy: unknown): string {
  const by = typeof savedBy === "string" ? savedBy.trim() : "";
  if (by) return `Not opened. This file needs Ferrule ${by}${version > FORMAT_VERSION ? " or later" : ""}. Builds: ${RELEASES_URL}`;
  return version > FORMAT_VERSION
    ? "Not opened. This file is from a newer Ferrule."
    : "Not opened. This file is from an older Ferrule and can't be opened in this one.";
}

/** A rail's or block's moved end names (v0.7 E13): only an end that's moved. */
function namesAtOf(v: unknown): { namesAt?: { left?: [number, number]; right?: [number, number] } } {
  if (!v || typeof v !== "object") return {};
  const o = v as Record<string, unknown>;
  const out: { left?: [number, number]; right?: [number, number] } = {};
  for (const end of ["left", "right"] as const) {
    const at = o[end];
    if (isVec(at) && (at[0] || at[1])) out[end] = [at[0], at[1]];
  }
  return out.left || out.right ? { namesAt: out } : {};
}

/** A rail's slid colour codes (v0.8 E155): only an end that's slid. */
function codesAtOf(v: unknown): { codesAt?: { left?: number; right?: number } } {
  if (!v || typeof v !== "object") return {};
  const o = v as Record<string, unknown>;
  const out: { left?: number; right?: number } = {};
  for (const end of ["left", "right"] as const) {
    const at = o[end];
    if (typeof at === "number" && Number.isFinite(at) && at) out[end] = at;
  }
  return out.left !== undefined || out.right !== undefined ? { codesAt: out } : {};
}

/** *Suggest*'s answers (v0.9 E298), as kept: anything else is dropped, and the next *Suggest* asks again. */
function parseSuggest(v: unknown): Project["suggest"] {
  if (!isObj(v)) return undefined;
  const systems = arr(v.systems).filter((x): x is string => typeof x === "string");
  const within = v.within === "listed" || v.within === "description" || v.within === "type" ? v.within : "tag";
  const fill = v.fill === "order" ? "order" : "together";
  return { systems: [...new Set(systems)], within, fill, ...(v.spare === "over" || v.spare === "module" ? { spare: v.spare } : {}) };
}

export function parseProject(input: unknown): Project {
  if (!isObj(input)) throw new ProjectFormatError("Not a project: expected a JSON object");
  if (input.format !== FORMAT) throw new ProjectFormatError('Not a Ferrule project (missing format: "ferrule")');
  const version = typeof input.version === "number" ? input.version : 0;
  if (version !== FORMAT_VERSION) throw new ProjectFormatError(notOpened(version, input.savedBy));
  if (typeof input.id !== "string" || !input.id) throw new ProjectFormatError("Project has no id");

  const info = isObj(input.project) ? input.project : {};
  const base = emptyInfo();
  const project: Project = {
    format: FORMAT,
    version: FORMAT_VERSION,
    id: input.id,
    project: Object.fromEntries(
      Object.keys(base).map((k) => [k, strOr(info[k], base[k as keyof typeof base])]),
    ) as unknown as Project["project"],
    titleBlock: strOr(input.titleBlock, "default-a4"),
    assets: {},
    backups: parseBackups(input.backups),
    // The Inspection sheet's general checks (v0.7 E35): as kept, or a new project's.
    inspectionChecks: Array.isArray(input.inspectionChecks) ? input.inspectionChecks.filter((x): x is string => typeof x === "string" && !!x.trim()).map((x) => x.trim()) : [...DEFAULT_INSPECTION_CHECKS],
    // The finishing checks (v0.9 E256), a part at a time: one emptied stays empty.
    finishingChecks: Object.fromEntries(FINISHING_PARTS.map(([k]) => {
      const from = isObj(input.finishingChecks) ? input.finishingChecks[k] : undefined;
      return [k, Array.isArray(from) ? from.filter((x): x is string => typeof x === "string" && !!x.trim()).map((x) => x.trim()) : [...DEFAULT_FINISHING_CHECKS[k]]];
    })) as unknown as FinishingChecks,
    ...(isObj(input.numberingLock) ? { numberingLock: { at: strOr(input.numberingLock.at) } } : {}),
    ...(typeof input.plateTags === "number" && Number.isInteger(input.plateTags) && input.plateTags > 0 ? { plateTags: input.plateTags } : {}),
    plant: parsePlant(input.plant),
    ...parseSupplies(input.supplies, input.distributions, true),
    pages: [],
    conductors: [],
    revisions: arr(input.revisions)
      .filter(isObj)
      .map((r) => {
        // A status that isn't one of the five (written by hand or over MCP) is mapped as it opens (v0.9 E377).
        const st = asStatus(strOr(r.status));
        return {
        rev: strOr(r.rev),
        date: strOr(r.date),
        drawnBy: strOr(r.drawnBy),
        description: [strOr(r.description), st.kept ?? ""].filter(Boolean).join(" · "),
        status: st.status,
        clouds: arr(r.clouds)
          .filter(isObj)
          .filter((c) => typeof c.pageId === "string" && Array.isArray(c.rect) && c.rect.length === 4)
          .map((c) => ({ id: typeof c.id === "string" ? c.id : `cl_${Math.random().toString(36).slice(2, 9)}`, pageId: c.pageId as string, rect: c.rect as [number, number, number, number] })),
        };
      }),
    templates: [],
    expectations: [],
  };

  arr(input.pages).forEach((pg, i) => {
    if (!isObj(pg) || typeof pg.id !== "string") throw new ProjectFormatError(`Page ${i + 1} is malformed`);
    project.pages.push(parsePage(pg, i));
  });
  // Sheets first, then the panel's surfaces (v0.9 E1): a sheet's number is its place among the sheets.
  project.pages = [...project.pages.filter((p) => !p.surface), ...project.pages.filter((p) => p.surface)];
  project.pages.forEach((p, i) => (p.number = i + 1));

  project.templates = arr(input.templates)
    .filter(isObj)
    .filter((t) => typeof t.id === "string")
    .map((t, i) => parseTemplate(t, i));

  project.expectations = parseExpectations(input.expectations);
  const logic = parseLogic(input.logic);
  if (logic) project.logic = logic;
  // Rows pinned in Simulate's panel (v0.8 E113): keys, each once.
  const pins = arr(input.simPins).filter((x): x is string => typeof x === "string" && /^(operate|watch|power|expect):./.test(x));
  if (pins.length) project.simPins = [...new Set(pins)].slice(0, 500);
  const controllers = parseControllers(input.controllers, project.plant);
  if (controllers) project.controllers = controllers;
  const networks = parseNetworks(input.networks);
  if (networks.length) project.networks = networks;
  // What a thing or a set is plugged into (v0.9 E668): a plant of the project's, never itself; another name dropped.
  const plantIds = new Set(project.plant.map((x) => x.id));
  for (const it of project.plant) if (it.pluggedInto && (it.pluggedInto === it.id || !plantIds.has(it.pluggedInto))) delete it.pluggedInto;
  for (const n of networks) for (const st of n.sets ?? []) if (st.pluggedInto && !plantIds.has(st.pluggedInto)) delete st.pluggedInto;
  const systems = arr(input.systems).filter((x): x is string => typeof x === "string").map((x) => x.trim()).filter(Boolean);
  if (systems.length) project.systems = [...new Set(systems)];
  const patterns = tagPatternsOf(input.tagPatterns);
  if (patterns) project.tagPatterns = patterns;
  // A pattern read to review before it's set (v0.9 E623): a pattern's, with the plant it was read from.
  const review = Object.fromEntries(Object.entries(tagPatternsOf(input.tagReview) ?? {}).filter((e): e is [string, TagPattern & { from: string }] => !!e[1].from));
  if (Object.keys(review).length) project.tagReview = review;
  // The main poles last set for each isolator function (v0.9 E602): a whole number of 1 to 4 a function.
  if (isObj(input.poles)) {
    const poles = Object.fromEntries(Object.entries(input.poles).filter((e): e is [string, number] => typeof e[1] === "number" && Number.isInteger(e[1]) && e[1] >= 1 && e[1] <= 4));
    if (Object.keys(poles).length) project.poles = poles;
  }
  const suggest = parseSuggest(input.suggest);
  if (suggest) project.suggest = suggest;
  // A plant's power ticks kept to its power points (v0.8 E112).
  for (const item of project.plant) tidyPower(item);
  tidyDesign(project);
  tidyLogic(project);
  // The highest plate number given is never below a plate's (v0.8 E1), so no tag is given out twice.
  const plates = project.pages.flatMap((pg) => pg.gaItems ?? []).flatMap((it) => (it.plateNo ? [it.plateNo] : []));
  if (plates.length) project.plateTags = Math.max(project.plateTags ?? 0, ...plates);
  project.assets = parseAssets(input.assets);
  for (const pg of project.pages) {
    for (const el of pg.elements) {
      // Plant view settings belong to plant views only.
      if (el.symbol !== "plant-view") for (const k of PLANT_VIEW_KEYS) delete el.params[k];
      // A view's groups face any side (v0.8 E89): read as drawn.
      else if (typeof el.params.sides === "string") {
        const { groups } = viewSides(el);
        if (Object.keys(groups).length) el.params.sides = JSON.stringify(groups);
        else delete el.params.sides;
      }
      // Every lamp has a colour: none and clear are white (v0.2.1 note 4).
      if (el.symbol === "lamp") el.params.colour = lampColour(String(el.params.colour ?? ""));
      // Labels are one line, wrapped by their width (note 18); Text keeps its lines.
      if (el.symbol !== "text" && el.label.includes("\n")) {
        if (!(typeof el.params.labelWidth === "number" && el.params.labelWidth > 0)) el.params.labelWidth = labelWidthFor(el.label, project);
        el.label = el.label.replace(/\s*\n\s*/g, " ");
      }
      // Only a part that flips as it's set keeps its flip (v0.6 E5): anything else is drawn the usual way.
      if (el.flip && !canFlip(el)) delete el.flip;
      // A part is outside the panel only below a boundary (v0.4.x F7): plant on a sheet with none is panel wiring.
      if (pg.boundaryY === null) el.zone = "internal";
      // A socket from before v0.4.x T17 had its earth out of its side: now it's at the top. A wire
      // routed by hand to it is flagged once in Check, until the wire is re-routed.
      if (el.symbol === "socket" && el.params.etop !== true) {
        el.params.etop = true;
        if (pg.segments.some((sg) => sg.route === "manual" && ((sg.from[0] === el.id && sg.from[1] === "E") || (sg.to[0] === el.id && sg.to[1] === "E")))) el.params.eMoved = true;
      }
      // Terminals on a panel boundary are cells of its terminal block.
      if (el.symbol !== "terminal") continue;
      if (pg.boundaryY !== null && el.pos[1] === pg.boundaryY && (el.rot === 0 || el.rot === 180)) el.params.onBlock = true;
      else delete el.params.onBlock;
    }
    // A column each (v0.3 §2): terminals 1 unit apart in files move apart, keeping their order.
    spreadBlock(pg);
  }
  if (input.showPanWays === true) project.showPanWays = true;
  // The panel's rules of thumb (v0.9 E9).
  if (isObj(input.layoutRules)) {
    const r = input.layoutRules;
    const pos = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0;
    const lr = {
      ...(pos(r.trunkingRoom) ? { trunkingRoom: r.trunkingRoom as number } : {}),
      ...(pos(r.spareRail) && (r.spareRail as number) <= 100 ? { spareRail: r.spareRail as number } : {}),
      ...(pos(r.markSpacing) && (r.markSpacing as number) > 0 ? { markSpacing: r.markSpacing as number } : {}),
      ...(pos(r.doorEdge) ? { doorEdge: r.doorEdge as number } : {}),
      ...(pos(r.doorThickness) && (r.doorThickness as number) > 0 ? { doorThickness: r.doorThickness as number } : {}),
      ...(isObj(r.terminals) ? termFiguresOf(r.terminals) : {}),
    };
    if (Object.keys(lr).length) project.layoutRules = lr;
  }
  // The panel data and build notes (v0.9 E14), as JSON strings.
  if (typeof input.panelData === "string" && input.panelData) project.panelData = input.panelData;
  if (isObj(input.gaSizes)) {
    project.gaSizes = {};
    for (const [k, v] of Object.entries(input.gaSizes)) {
      if (!isObj(v)) continue;
      project.gaSizes[k] = {
        ...(typeof v.w === "number" && v.w > 0 ? { w: v.w } : {}),
        ...(typeof v.h === "number" && v.h > 0 ? { h: v.h } : {}),
      };
    }
  }
  if (typeof input.logo === "string" && project.assets[input.logo]) project.logo = input.logo;
  const devices = parseProjectDevices(input.devices);
  if (devices.length) project.devices = devices;
  // Each strip's settings and default block (v0.9 E405), by its name.
  if (isObj(input.strips)) {
    const out: Record<string, StripSettings> = {};
    for (const [k, v] of Object.entries(input.strips)) {
      if (!k || !isObj(v)) continue;
      const st = stripSettingsFrom(v);
      if (Object.keys(st).length) out[k] = st;
    }
    if (Object.keys(out).length) project.strips = out;
  }
  if (input.groupMarkers === true) project.groupMarkers = true;
  // The panel (v0.9 E85): its size and its internal walls.
  if (isObj(input.panel)) {
    const o = input.panel as Record<string, unknown>;
    const size = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : d);
    const walls = arr(o.walls)
      .filter(isObj)
      .filter((w) => typeof w.id === "string" && [w.at, w.from, w.to].every((n) => typeof n === "number" && n >= 0))
      .map((w) => ({ id: w.id as string, upright: w.upright === true, at: w.at as number, from: w.from as number, to: w.to as number }));
    project.panel = { w: size(o.w, NEW_PANEL.w), h: size(o.h, NEW_PANEL.h), d: size(o.d, NEW_PANEL.d), ...(typeof o.standoff === "number" && Number.isFinite(o.standoff) && o.standoff >= 0 ? { standoff: o.standoff } : {}), ...(o.frame === true ? { frame: true as const } : {}), ...(o.glandPlates === "top" || o.glandPlates === "bottom" ? { glandPlates: o.glandPlates } : {}), ...(o.canopy === true ? { canopy: true as const } : {}), ...(walls.length ? { walls } : {}) };
  }
  // A door handle placed out of line with its body reads as freed (v0.8 E115): nothing moves by itself.
  freeHandlesOutOfLine(project);
  if (input.useDeviceLibrary === false) project.useDeviceLibrary = false;
  project.conductors = parseConductors(input.conductors);
  // A wire on a terminal its part no longer has (v0.8 E76), from a file saved before such wires went with
  // the change: dropped as it's read, and the conductors worked out again (numbers kept).
  let dropped = false;
  for (const pg of project.pages) {
    const on = new Map<string, Segment[]>();
    for (const x of pg.segments) for (const id of new Set([x.from[0], x.to[0]])) on.get(id)?.push(x) ?? on.set(id, [x]);
    const gone = new Set(pg.elements.flatMap((el) => wiresOffPart(pg, el, on.get(el.id) ?? []).map((x) => x.id)));
    if (!gone.size) continue;
    pg.segments = pg.segments.filter((x) => !gone.has(x.id));
    dropped = true;
  }
  if (dropped) refreshConductors(project);
  // Door devices at their devices' sizes, with no text of their own (v0.8 E184, E189).
  syncDoorDevices(project);
  return project;
}

/** A Design template (design-v0.4 §3), from a library file: rows only, no modules, channels or system. */
export function parseDesignTemplate(v: unknown): DesignTemplate {
  if (!isObj(v)) throw new ProjectFormatError("Not a Design template");
  const plant = parsePlant(v.plant).map(({ module: _m, system: _s, ...p }) => {
    for (const pt of p.points ?? []) {
      delete pt.channel;
      delete pt.channelWas;
    }
    return p as PlantItem;
  });
  const devices = parseProjectDevices(v.devices);
  const never = parseLogic({ never: v.never })?.never ?? [];
  return { name: strOr(v.name, "Template").trim() || "Template", plant, ...(devices.length ? { devices } : {}), ...(never.length ? { never } : {}) };
}

/** A template, from a project file or a library file. */
/** A template's wires' own sizes and cables (v0.9 E230). */
function templateWiring(t: Record<string, unknown>): Pick<Project["templates"][number], "sizes"> {
  const sizes: NonNullable<Project["templates"][number]["sizes"]> = {};
  if (isObj(t.sizes))
    for (const [id, v] of Object.entries(t.sizes)) {
      if (!isObj(v)) continue;
      const own = { ...(typeof v.size === "string" && v.size ? { size: v.size } : {}), ...(typeof v.cable === "string" && v.cable ? { cable: v.cable } : {}) };
      if (Object.keys(own).length) sizes[id] = own;
    }
  return Object.keys(sizes).length ? { sizes } : {};
}

export function parseTemplate(t: Record<string, unknown>, i = 0): Project["templates"][number] {
  if (typeof t.id !== "string") throw new ProjectFormatError("Template has no id");
  const body = parsePage(t, i);
  return {
    id: t.id,
    name: strOr(t.name, "Template"),
    kind: t.kind === "section" ? "section" : "sheet",
    plant: parsePlant(t.plant),
    ...(Array.isArray(t.supplies) ? parseSupplies(t.supplies, t.distributions) : {}),
    ...(Array.isArray(t.devices) && parseProjectDevices(t.devices).length ? { devices: parseProjectDevices(t.devices) } : {}),
    title: strOr(t.title),
    boundaryY: body.boundaryY,
    sections: body.sections,
    elements: body.elements,
    segments: body.segments,
    ...templateWiring(t),
    size:
      Array.isArray(t.size) && t.size.length === 2 && t.size.every((n) => typeof n === "number")
        ? (t.size as [number, number])
        : [AREA_UNITS.w, AREA_UNITS.h - 8],
  };
}

/** Images: data URLs of the kinds a browser draws, nothing else. */
function parseAssets(v: unknown): Project["assets"] {
  const out: Project["assets"] = {};
  if (!isObj(v)) return out;
  for (const [id, a] of Object.entries(v)) {
    if (!isObj(a) || typeof a.data !== "string" || !/^data:image\/(png|jpeg|svg\+xml|webp|gif);base64,/.test(a.data)) continue;
    out[id] = {
      data: a.data,
      w: typeof a.w === "number" && a.w > 0 ? a.w : 100,
      h: typeof a.h === "number" && a.h > 0 ? a.h : 100,
      ...(typeof a.name === "string" ? { name: a.name } : {}),
    };
  }
  return out;
}

/**
 * Supplies and their conductors (v0.6 E29). A conductor belongs to a supply
 * and has one of its system's roles, each role once; one that doesn't is
 * dropped, and a supply missing a role gets it, as a new supply would.
 */
function parseSupplies(sv: unknown, dv: unknown, project = false): { supplies: Project["supplies"]; distributions: Project["distributions"] } {
  const systems = new Set(SUPPLY_SYSTEMS.map((x) => x.value as string));
  const supplies = arr(sv)
    .filter(isObj)
    .filter((x) => typeof x.id === "string" && x.id)
    .map((x) => ({
      id: x.id as string,
      name: strOr(x.name),
      voltage: typeof x.voltage === "number" && Number.isFinite(x.voltage) && x.voltage > 0 ? x.voltage : 0,
      system: (systems.has(x.system as string) ? x.system : "1ph") as SupplySystem,
    }));
  const distributions: Project["distributions"] = [];
  const own = (d: Record<string, unknown>) => {
    const out: Project["distributions"][number] = {
      id: d.id as string,
      supply: d.supply as string,
      role: d.role as ConductorRole,
      name: strOr(d.name),
      ...(typeof d.colour === "string" && d.colour ? { colour: colourCode(d.colour) } : {}),
      ...(typeof d.size === "string" && cleanSize(d.size) ? { size: cleanSize(d.size) } : {}),
      ...(typeof d.tag === "number" && Number.isInteger(d.tag) && d.tag >= 0 ? { tag: d.tag } : {}),
      ...(d.markWithName === true ? { markWithName: true } : {}),
      ...(d.numberByTerminal === true ? { numberByTerminal: true } : {}),
    };
    return out;
  };
  const given = arr(dv).filter(isObj).filter((d) => typeof d.id === "string" && d.id && supplies.some((x) => x.id === d.supply));
  const ok = new Map<string, Project["distributions"][number]>();
  for (const d of given) {
    if (typeof d.from === "string" && d.from) continue;
    const sup = supplies.find((x) => x.id === d.supply)!;
    const roles = SUPPLY_SYSTEMS.find((x) => x.value === sup.system)!.roles as string[];
    if (!roles.includes(d.role as string) || [...ok.values()].some((x) => x.supply === sup.id && x.role === d.role) || ok.has(d.id as string)) continue;
    ok.set(d.id as string, own(d));
  }
  // Switched lines (E49), each once the line it's switched from is in: its role is that line's.
  for (let more = true; more; ) {
    more = false;
    for (const d of given) {
      if (typeof d.from !== "string" || !d.from || ok.has(d.id as string)) continue;
      const from = ok.get(d.from);
      if (!from || from.supply !== d.supply || !roleSwitches(from.role)) continue;
      ok.set(d.id as string, { ...own(d), role: from.role, from: from.id });
      more = true;
    }
  }
  // The panel's one Earth (v0.8 E149) first, as built in: every project holds it, and nothing of it is the file's to
  // set. A template's supplies hold no Earth: the project it goes into has its own.
  if (project) distributions.push(earthDistribution());
  // In the file's order.
  for (const d of given) {
    const x = ok.get(d.id as string);
    if (x && x.id !== EARTH_DIST && !distributions.includes(x)) distributions.push(x);
  }
  return { supplies, distributions };
}

function parsePlant(v: unknown): Project["plant"] {
  return arr(v)
    .filter(isObj)
    .filter((pl) => typeof pl.id === "string")
    .map((pl) => ({
      id: pl.id as string,
      tag: strOr(pl.tag),
      // A controller's module is always A (R16, v0.9 E288), whatever a file written by hand says; other plant's letters are typed.
      prefix: isObj(pl.module) && typeof pl.module.controller === "string" && pl.module.controller ? "A" : strOr(pl.prefix),
      ...(pl.locked === true ? { locked: true } : {}),
      ...(pl.released === true ? { released: true } : {}),
      ...(pl.power === "others" || pl.power === "panel" ? { power: pl.power } : {}),
      ...(pl.power === "panel" && Array.isArray(pl.powerPoints) ? { powerPoints: [...new Set(pl.powerPoints.filter((x): x is string => typeof x === "string"))] } : {}),
      ...(pl.hideNumbers === true ? { hideNumbers: true } : {}),
      ...(pl.hideOwn === true ? { hideOwn: true as const } : {}),
      ...(typedOf(pl.typed) ? { typed: typedOf(pl.typed)! } : {}),
      ...(pl.descByTag === "worked" ? { descByTag: "worked" as const } : {}),
      ...(pl.inPanel === true ? { inPanel: true } : {}),
      ...(isEquipmentKind(pl.equipment) ? { equipment: pl.equipment } : {}),
      ...(isEquipmentKind(pl.equipment) && Array.isArray(pl.ports) ? { ports: netPortsOf(pl.ports) } : {}),
      // The interface it links up by (v0.9 E663), one of its own by name, where none is marked upstream.
      ...(isEquipmentKind(pl.equipment) && Array.isArray(pl.ports) && typeof pl.upFrom === "string" && netPortsOf(pl.ports).some((q) => q.name === pl.upFrom) && !netPortsOf(pl.ports).some((q) => q.upstream) ? { upFrom: pl.upFrom } : {}),
      // The network concept (v0.9 E668, E677 B): what it's plugged into, its unit load, its bridges and mosts, a ring back.
      ...(text(pl.pluggedInto) ? { pluggedInto: text(pl.pluggedInto) } : {}),
      ...(posNum(pl.unitLoad) ? { unitLoad: pl.unitLoad as number } : {}),
      ...(Array.isArray(pl.bridges) ? { bridges: [...new Set(pl.bridges.filter((x): x is string => typeof x === "string" && !!x.trim()))] } : {}),
      ...(posNum(pl.ringMost) && (pl.ringMost as number) >= 2 ? { ringMost: Math.floor(pl.ringMost as number) } : {}),
      ...(posNum(pl.chainMost) && (pl.chainMost as number) >= 2 ? { chainMost: Math.floor(pl.chainMost as number) } : {}),
      ...(pl.ringBack === true ? { ringBack: true as const } : {}),
      ...(typeof pl.mark === "string" && PLANT_MARKS.some((m) => m.value === pl.mark) ? { mark: pl.mark as PlantItem["mark"] } : {}),
      ...(pl.mark === "other" && typeof pl.markText === "string" && markLetters(pl.markText) ? { markText: markLetters(pl.markText) } : {}),
      ...(typeof pl.device === "string" && pl.device ? { device: pl.device } : {}),
      description: strOr(pl.description),
      terminals: arr(pl.terminals).filter((t): t is string => typeof t === "string"),
      ...parsePoints(pl.points, pl.pins),
      ...(typeof pl.info === "string" && pl.info ? { info: pl.info } : {}),
      ...parseModule(pl.module),
      ...parsePlantDesign(pl),
    }));
}

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** A plant item's Design fields (design-v0.4 §2), each only when set. */
function parsePlantDesign(pl: Record<string, unknown>): Partial<PlantItem> {
  const out: Partial<PlantItem> = {};
  for (const k of ["system", "protocol", "network"] as const) {
    const v = text(pl[k]);
    if (v) out[k] = v;
  }
  if (pl.connects === "comms" || pl.connects === "both") out.connects = pl.connects;
  const interlocks: Interlock[] = [];
  for (const x of arr(pl.interlocks).filter(isObj)) {
    if (typeof x.id !== "string" || !x.id || interlocks.some((y) => y.id === x.id)) continue;
    const point = text(x.point);
    // An interlock takes several conditions (v0.4.x T1).
    const when = parseConditions(x.when, MAX_CONDITIONS);
    if (!point || !when.length) continue;
    interlocks.push({ id: x.id, point, when, ...(when.length > 1 && (x.join === "or" || x.join === "and") ? { join: x.join } : {}) });
  }
  if (interlocks.length) out.interlocks = interlocks;
  // Its addresses (v0.7 E22): by network, each field text.
  const addresses = strMap2(pl.addresses);
  if (addresses) out.addresses = addresses;
  return out;
}

/** A map of maps of text, empty ones dropped (a device's addresses by network). */
function strMap2(v: unknown): Record<string, Record<string, string>> | undefined {
  if (!isObj(v)) return undefined;
  const out: Record<string, Record<string, string>> = {};
  for (const [k, inner] of Object.entries(v)) {
    const m = strMap(inner);
    if (m) out[k] = m;
  }
  return Object.keys(out).length ? out : undefined;
}

/** A map of text, empty values dropped. */
function strMap(v: unknown): Record<string, string> | undefined {
  if (!isObj(v)) return undefined;
  const out = Object.fromEntries(Object.entries(v).filter((e): e is [string, string] => typeof e[1] === "string" && !!e[1].trim()).map(([k, x]) => [k, x.trim()]));
  return Object.keys(out).length ? out : undefined;
}

function parseNetworks(v: unknown): Network[] {
  const out: Network[] = [];
  for (const n of arr(v).filter(isObj)) {
    if (typeof n.id !== "string" || !n.id || out.some((x) => x.id === n.id)) continue;
    const port = isObj(n.port) && text(n.port.plant) && text(n.port.group) ? { port: { plant: text(n.port.plant), group: text(n.port.group) } } : {};
    const settings = strMap(n.settings);
    out.push({
      id: n.id,
      name: text(n.name),
      protocol: text(n.protocol),
      kind: n.kind === "lan" ? "lan" : "bus",
      // The site's uplinks and a bus's master's unit load (v0.9 E668).
      ...(posNum(n.uplinks) && (n.uplinks as number) >= 1 ? { uplinks: Math.floor(n.uplinks as number) } : {}),
      ...(posNum(n.masterUL) ? { masterUL: n.masterUL as number } : {}),
      ...port,
      ...(settings ? { settings } : {}),
      ...(n.byOthers === true ? { byOthers: true } : {}),
      ...(text(n.usedElsewhere) ? { usedElsewhere: text(n.usedElsewhere) } : {}),
      ...setsOf(n.sets),
      ...(n.returnInPanel === true ? { returnInPanel: true as const } : {}),
      ...(n.sitsOn === true ? { sitsOn: true as const } : {}),
      ...(typeof n.beyond === "string" ? { beyond: n.beyond.trim() } : {}),
    });
  }
  return out;
}

/** A network's sets (v0.8 E295, E299): a count under 1 or no first tag is dropped; what it is may be empty (E302). */
function setsOf(v: unknown): { sets?: NetSet[] } {
  const sets: NetSet[] = [];
  for (const s of arr(v).filter(isObj)) {
    // Named (v0.8 E329): a row a device, each with its tag; its count is the list's length.
    const names = arr(s.names)
      .filter(isObj)
      .filter((n) => text(n.tag))
      .map((n) => ({ tag: text(n.tag), ...(text(n.address) ? { address: text(n.address) } : {}) }));
    const count = names.length ? names.length : typeof s.count === "number" && Number.isInteger(s.count) ? s.count : 0;
    if (typeof s.id !== "string" || !s.id || count < 1 || !text(s.tagFrom) || sets.some((x) => x.id === s.id)) continue;
    const over: Record<string, Record<string, string>> = {};
    if (isObj(s.over)) for (const [k, m] of Object.entries(s.over)) if (/^\d+$/.test(k) && Number(k) < count) { const sm = strMap(m); if (sm) over[k] = sm; }
    const step = typeof s.step === "number" && Number.isInteger(s.step) && s.step > 0 && s.step !== 1 ? s.step : undefined;
    const at = typeof s.at === "number" && Number.isInteger(s.at) && s.at >= 0 ? s.at : undefined;
    sets.push({
      id: s.id,
      device: text(s.device),
      count,
      tagFrom: text(s.tagFrom),
      ...(text(s.firstAddress) ? { firstAddress: text(s.firstAddress) } : {}),
      ...(step ? { step } : {}),
      ...(text(s.description) ? { description: text(s.description) } : {}),
      ...(Object.keys(over).length ? { over } : {}),
      ...(at !== undefined ? { at } : {}),
      ...(names.length ? { names } : {}),
      // What it's plugged into, its ranges, its unit load, how it's wired and its most (v0.9 E668, E671, E677 B).
      ...(text(s.pluggedInto) ? { pluggedInto: text(s.pluggedInto) } : {}),
      ...(text(s.pattern) ? { pattern: text(s.pattern) } : {}),
      ...(posNum(s.unitLoad) ? { unitLoad: s.unitLoad as number } : {}),
      ...(s.wiredAs === "chain" || s.wiredAs === "ring" ? { wiredAs: s.wiredAs } : {}),
      ...(posNum(s.chainMost) && (s.chainMost as number) >= 2 ? { chainMost: Math.floor(s.chainMost as number) } : {}),
    });
  }
  return sets.length ? { sets } : {};
}


const MODULE_TYPE_SET = new Set<string>(MODULE_TYPES.map((t) => t.value));

function parseModule(v: unknown): { module?: ModuleInfo } {
  if (!isObj(v) || typeof v.controller !== "string" || !v.controller) return {};
  const type = (MODULE_TYPE_SET.has(v.type as string) ? v.type : "host") as ModuleType;
  const whole = (x: unknown, max: number) => (typeof x === "number" && Number.isFinite(x) && x >= 1 ? Math.min(max, Math.floor(x)) : undefined);
  const channels = whole(v.channels, 64);
  const address = whole(v.address, 255);
  const commons = arr(v.commons)
    .map((l) => arr(l).filter((t): t is string => typeof t === "string"))
    .filter((l) => l.length > 1);
  return {
    module: {
      controller: v.controller,
      type,
      ...(channels ? { channels } : {}),
      ...(typeof v.maker === "string" && v.maker ? { maker: v.maker } : {}),
      ...(typeof v.model === "string" && v.model ? { model: v.model } : {}),
      ...(address ? { address } : {}),
      ...(commons.length ? { commons } : {}),
      ...(typeof v.diWets === "string" && isDigitalVoltage(v.diWets) ? { diWets: v.diWets } : {}),
      ...(sortDigital(arr(v.diReads).map(String)).length ? { diReads: sortDigital(arr(v.diReads).map(String)) } : {}),
      ...(typeof v.va === "number" && Number.isFinite(v.va) && v.va > 0 ? { va: v.va } : {}),
      ...(arr(v.lost).length ? { lost: parsePoints(v.lost, undefined).points ?? [] } : {}),
    },
  };
}

/** Controllers, kept in step with the modules that name them. */
function parseControllers(v: unknown, plant: PlantItem[]): Controller[] | undefined {
  const out: Controller[] = [];
  for (const c of arr(v).filter(isObj)) {
    if (typeof c.id !== "string" || !c.id || out.some((x) => x.id === c.id)) continue;
    const id = c.id;
    const slots: ControllerSlot[] = [];
    for (const s of arr(c.slots).filter(isObj)) {
      if (s.spare === true) {
        slots.push({ spare: true, ...(typeof s.address === "number" && s.address >= 1 ? { address: Math.floor(s.address) } : {}) });
        continue;
      }
      const it = typeof s.module === "string" ? plant.find((p) => p.id === s.module) : undefined;
      if (it?.module?.controller === id && !slots.some((x) => x.module === it.id)) slots.push({ module: it.id });
    }
    // A module its controller doesn't list goes on the end of its rail.
    for (const it of plant) if (it.module?.controller === id && !slots.some((x) => x.module === it.id)) slots.push({ module: it.id });
    const spare = typeof c.spareWanted === "number" && Number.isFinite(c.spareWanted) ? Math.round(c.spareWanted) : 0;
    out.push({ id, description: strOr(c.description), prefix: "A", slots, ...(c.nameAt === "side" ? { nameAt: "side" as const } : {}), ...(spare >= 1 && spare <= 90 ? { spareWanted: spare } : {}) });
  }
  // A module whose controller has gone is plain plant.
  for (const it of plant) if (it.module && !out.some((c) => c.id === it.module!.controller)) delete it.module;
  return out.length ? out : undefined;
}

const isSupplyType = (v: unknown): v is { v: number; ac: boolean } => isObj(v) && typeof v.v === "number" && v.v > 0 && typeof v.ac === "boolean";

const FORMS = new Set<PointForm>([...POINT_FORMS.map((f) => f.value), "none"]);

function parseConditions(v: unknown, max = 2): Condition[] {
  return arr(v)
    .filter(isObj)
    .filter((c) => typeof c.ref === "string" && c.ref)
    .slice(0, max)
    .map((c) => ({ ref: c.ref as string, on: c.on !== false }));
}

/** Each tag shape's description pattern (v0.9 E296): its pieces (words, or a part linked by value or meaning) and words. */
function tagPatternsOf(v: unknown): Record<string, TagPattern> | undefined {
  if (!isObj(v)) return undefined;
  const out: Record<string, TagPattern> = {};
  for (const [key, p] of Object.entries(v)) {
    // A shape's key: *FCU-·-·…*, or with no number in its tags *FCU-·-·* (E745).
    if (!isObj(p) || !(key.includes("…") || key.endsWith("-·"))) continue;
    const segs: DescSeg[] = arr(p.segs).flatMap((s): DescSeg[] => {
      if (!isObj(s)) return [];
      if (typeof s.t === "string") return [{ t: s.t }];
      // An ending's parts each a place since v0.9 E618 (`end2`, `end3`…, counted from its end).
      if (typeof s.place === "string" && /^(f\d+|unit|end\d*)(\.[an])?$/.test(s.place) && (s.by === "value" || s.by === "meaning")) return [{ place: s.place, by: s.by, ...(s.trim0 === true ? { trim0: true as const } : {}) }];
      return [];
    });
    if (!segs.some((s) => !("t" in s))) continue;
    const words: Record<string, Record<string, string>> = {};
    if (isObj(p.words))
      for (const [place, codes] of Object.entries(p.words)) {
        if (!isObj(codes)) continue;
        const w = Object.fromEntries(Object.entries(codes).filter(([, x]) => typeof x === "string")) as Record<string, string>;
        if (Object.keys(w).length) words[place] = w;
      }
    // Its teacher, the plant whose description taught it (v0.9 E620).
    // The places it leaves out (E753), never one it reads.
    const read = new Set(segs.flatMap((s) => ("t" in s ? [] : [s.place.replace(/\.[an]$/, "")])));
    const skip = [...new Set(arr(p.skip).filter((x): x is string => typeof x === "string" && /^(f[1-9]\d*|unit|end\d*)$/.test(x) && !read.has(x)))];
    out[key] = { segs, words, ...(typeof p.from === "string" && p.from ? { from: p.from } : {}), ...(skip.length ? { skip } : {}) };
  }
  return Object.keys(out).length ? out : undefined;
}

/** Values kept as typed in the plant grid (v0.9 E419), by column: text only, none where there are none. */
function typedOf(v: unknown): Record<string, string> | undefined {
  if (!isObj(v)) return undefined;
  const out = Object.fromEntries(Object.entries(v).filter(([k, x]) => /^[a-z]+$/.test(k) && typeof x === "string"));
  return Object.keys(out).length ? (out as Record<string, string>) : undefined;
}

const formOf = (f: unknown): PointForm => (FORMS.has(f as PointForm) ? (f as PointForm) : "contact");
function parsePoints(points: unknown, pins: unknown): { points?: IoPoint[]; pins?: Record<string, PinInfo> } {
  const out: { points?: IoPoint[]; pins?: Record<string, PinInfo> } = {};
  const list = arr(points)
    .filter(isObj)
    .filter((p) => typeof p.name === "string" && p.name)
    .map((p) => {
      const follows = parseConditions(p.follows);
      const q: IoPoint = {
        name: p.name as string,
        form: formOf(p.form),
        pins: arr(p.pins).filter((t): t is string => typeof t === "string"),
        ...(follows.length ? { follows } : {}),
        ...(follows.length > 1 && (p.join === "or" || p.join === "and") ? { join: p.join } : {}),
        ...(typeof p.delay === "number" && p.delay > 0 ? { delay: p.delay } : {}),
        ...(p.delayFor === "off" || p.delayFor === "both" ? { delayFor: p.delayFor } : {}),
        ...(typeof p.label === "string" && p.label.trim() ? { label: p.label.trim() } : {}),
        // How it's carried, a power point's voltage, or what a comms point speaks (E797).
        ...(heldSignal(formOf(p.form), text(p.signal)) ? { signal: heldSignal(formOf(p.form), text(p.signal)) } : {}),
        ...(p.form === "analogue-out" && SENSOR_KINDS.some((k) => k.value === p.sensor) ? { sensor: p.sensor as SensorKind } : {}),
        ...(isSupplyType(p.gives) ? { gives: { v: p.gives.v, ac: p.gives.ac } } : {}),
        ...(arr(p.accepts).filter(isSupplyType).length ? { accepts: arr(p.accepts).filter(isSupplyType).map((x) => ({ v: x.v, ac: x.ac })) } : {}),
        ...(typeof p.va === "number" && Number.isFinite(p.va) && p.va > 0 ? { va: p.va } : {}),
        ...(typeof p.ratingVa === "number" && Number.isFinite(p.ratingVa) && p.ratingVa > 0 ? { ratingVa: p.ratingVa } : {}),
        ...(typeof p.efficiency === "number" && p.efficiency > 0 && p.efficiency <= 1 ? { efficiency: p.efficiency } : {}),
        ...((p.goesTo === "relay" || p.goesTo === "panel") && !isAnalogueForm(formOf(p.form)) ? { goesTo: p.goesTo } : {}),
        ...(isObj(p.channel) && text(p.channel.module) && text(p.channel.point) ? { channel: { module: text(p.channel.module), point: text(p.channel.point) } } : {}),
        ...(isObj(p.channelWas) && text(p.channelWas.module) && text(p.channelWas.point) ? { channelWas: { module: text(p.channelWas.module), point: text(p.channelWas.point) } } : {}),
        ...(text(p.confirmed) ? { confirmed: text(p.confirmed) } : {}),
        ...(p.universal === "in" || p.universal === "io" ? { universal: p.universal } : {}),
        ...(p.formByHand === true ? { formByHand: true as const } : {}),
        ...(isOutputType(p.outType) ? { outType: p.outType } : {}),
        ...(typeof p.maxA === "number" && Number.isFinite(p.maxA) && p.maxA > 0 ? { maxA: p.maxA } : {}),
        ...(text(p.of) ? { of: text(p.of) } : {}),
        ...(typedOf(p.typed) ? { typed: typedOf(p.typed)! } : {}),
      };
      // What each pin does (v0.6 E27), as the form offers.
      if (isObj(p.roles)) {
        const offered = new Set<string>(POINT_ROLES[q.form].map((r) => r.role));
        const roles = Object.fromEntries(Object.entries(p.roles).filter(([t, r]) => q.pins.includes(t) && typeof r === "string" && offered.has(r))) as Record<string, PinRole>;
        if (Object.keys(roles).length) q.roles = roles;
      }
      return q;
    })
    // A point may have no pins yet (design-v0.4 §2); names are unique on a device.
    .filter((p, i, all) => all.findIndex((q) => q.name === p.name) === i);
  if (list.length) out.points = list;
  const read = readPins(pins);
  if (read) out.pins = read;
  return out;
}

function parseExpectations(v: unknown): Expectation[] {
  return arr(v)
    .filter(isObj)
    .filter((e) => typeof e.id === "string")
    .map((e) => {
      const when = parseConditions(e.when);
      const kind = e.kind === "never" ? ("never" as const) : ("should" as const);
      const x: Expectation = {
        id: e.id as string,
        kind,
        ...(kind === "should" && typeof e.point === "string" ? { point: e.point } : {}),
        ...(kind === "should" && e.on === false ? { on: false } : {}),
        when,
        ...(when.length > 1 && (e.join === "or" || e.join === "and") ? { join: e.join } : {}),
        ...(typeof e.note === "string" && e.note ? { note: e.note } : {}),
        ...(typeof e.interlock === "string" && e.interlock ? { interlock: e.interlock } : {}),
      };
      return x;
    })
    .filter((e) => e.when.length && (e.kind === "never" || e.point));
}

const LOGIC_KINDS = new Set<unknown>(["relay", "timer", "switch", "input", "point", "rail", "supply"] satisfies LogicKind[]);
const positionList = (v: unknown): number[] | undefined => {
  const at = arr(v).filter((n): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0);
  return at.length ? [...new Set(at)].sort((a, b) => a - b) : undefined;
};
/** A line's logic as it was marked right; nothing where any of it can't be read, as the rest would say something else. */
function parseWas(v: unknown, deep = 0): LogicWas | undefined {
  if (!isObj(v) || deep > 40) return undefined;
  if (v.op === "always" || v.op === "never") return { op: v.op };
  if (v.op === "and" || v.op === "or") {
    const of = arr(v.of).map((x) => parseWas(x, deep + 1));
    return of.length && of.every((x): x is LogicWas => !!x) ? { op: v.op, of } : undefined;
  }
  if (v.op !== "is" || !LOGIC_KINDS.has(v.kind) || typeof v.ref !== "string" || !v.ref) return undefined;
  const at = positionList(v.at);
  if (v.kind === "switch" && !at) return undefined;
  return { op: "is", kind: v.kind as LogicKind, ref: v.ref, on: v.on !== false, ...(at ? { at } : {}) };
}
/** What's been said of the drawing's logic (v0.9 E864, E865): each line once, and a *never* that says what, and when. */
function parseLogic(v: unknown): ProjectLogic | undefined {
  if (!isObj(v)) return undefined;
  const right = new Map<string, ProjectLogic["right"][number]>();
  for (const x of arr(v.right).filter(isObj)) {
    const was = parseWas(x.was);
    if (typeof x.ref === "string" && x.ref && was) right.set(x.ref, { ref: x.ref, was });
  }
  const never = new Map<string, Never>();
  for (const x of arr(v.never).filter(isObj)) {
    const during = arr(x.while).filter(isObj).flatMap((w): While[] => {
      const at = positionList(w.at);
      return typeof w.ref === "string" && w.ref ? [{ ref: w.ref, on: w.on !== false, ...(at ? { at } : {}) }] : [];
    });
    if (typeof x.id !== "string" || !x.id || typeof x.ref !== "string" || !x.ref || !during.length) continue;
    never.set(x.id, { id: x.id, ref: x.ref, while: during, ...(x.always === true ? { always: true as const } : {}), ...(typeof x.why === "string" && x.why.trim() ? { why: x.why.trim() } : {}) });
  }
  return right.size || never.size ? { right: [...right.values()], never: [...never.values()] } : undefined;
}

function parsePage(pg: Record<string, unknown>, i: number): Project["pages"][number] {
  const elements = arr(pg.elements).map((e, j) => {
    if (!isObj(e) || typeof e.id !== "string" || typeof e.symbol !== "string" || !isVec(e.pos)) {
      throw new ProjectFormatError(`Element ${j + 1} on page ${i + 1} is malformed`);
    }
    if (!getSymbol(e.symbol)) throw new ProjectFormatError(`Unknown symbol "${e.symbol}" on page ${i + 1}`);
    // Busbars split in two (v0.3 §1): a control busbar is a control rail, the rest distribution blocks.
    if (e.symbol === "busbar" && isObj(e.params)) {
      if (e.params.style === "control") e.symbol = "rail";
      delete e.params.style;
    }
    // A part that doesn't turn is always upright (A39).
    const rot = [0, 90, 180, 270].includes(e.rot as number) ? allowedRotation(String(e.symbol), e.rot as 0 | 90 | 180 | 270) : 0;
    return {
      id: e.id,
      symbol: e.symbol as string,
      tag: strOr(e.tag),
      label: strOr(e.label),
      pos: e.pos,
      rot,
      ...(e.flip === true ? { flip: true } : {}),
      ...(isVec(e.labelAt) && (e.labelAt[0] || e.labelAt[1]) ? { labelAt: [e.labelAt[0], e.labelAt[1]] as [number, number] } : {}),
      ...(isVec(e.tagAt) && (e.tagAt[0] || e.tagAt[1]) ? { tagAt: [e.tagAt[0], e.tagAt[1]] as [number, number] } : {}),
      ...(isVec(e.ratingAt) && (e.ratingAt[0] || e.ratingAt[1]) ? { ratingAt: [e.ratingAt[0], e.ratingAt[1]] as [number, number] } : {}),
      ...namesAtOf(e.namesAt),
      ...codesAtOf(e.codesAt),
      ...(e.symbol === "wiresizes" && Array.isArray(e.sizeRows)
        ? {
            sizeRows: e.sizeRows.filter(isObj).map((r) => ({
              name: strOr(r.name),
              colour: typeof r.colour === "string" && r.colour ? colourCode(r.colour) : "",
              size: strOr(r.size),
            })),
          }
        : {}),
      zone: e.zone === "external" ? ("external" as const) : ("internal" as const),
      params: isObj(e.params)
        ? (Object.fromEntries(
            Object.entries(e.params).filter(([, v]) => ["string", "number", "boolean"].includes(typeof v)),
          ) as Record<string, string | number | boolean>)
        : {},
      links: arr(e.links).filter((l): l is string => typeof l === "string"),
      ...(typeof e.device === "string" && e.device ? { device: e.device } : {}),
    };
  });
  const byId = new Map(elements.map((e) => [e.id, e]));
  const segments = arr(pg.segments)
    .filter(isObj)
    .map((s, j) => {
      const ref = (v: unknown) =>
        Array.isArray(v) && v.length === 2 && typeof v[0] === "string" && typeof v[1] === "string";
      if (typeof s.id !== "string" || !ref(s.from) || !ref(s.to)) {
        throw new ProjectFormatError(`Wire ${j + 1} on page ${i + 1} is malformed`);
      }
      // A field wire's *Auto* is none (v0.8 E47, E92): an *Auto* colour it has is dropped as it's read; one set by hand is kept. Field as isFieldWire has it (the one test, `fieldEnd`).
      const end = (r: string[]) => fieldEnd(byId.get(r[0]!), r[1]!);
      const isField = typeof s.field === "boolean" ? s.field : end(s.from as string[]) || end(s.to as string[]);
      return {
        id: s.id,
        conductor: strOr(s.conductor),
        from: s.from as [string, string],
        to: s.to as [string, string],
        route: s.route === "manual" ? ("manual" as const) : ("auto" as const),
        points: arr(s.points).filter(isVec),
        ...(typeof s.field === "boolean" ? { field: s.field } : {}),
        ...(typeof s.showNumber === "boolean" ? { showNumber: s.showNumber } : {}),
        ...(typeof s.colour === "string" && s.colour && (!isField || s.colourSet === true) ? { colour: colourCode(s.colour) } : {}),
        ...(s.colourSet === true ? { colourSet: true } : {}),
        ...(typeof s.showColour === "boolean" ? { showColour: s.showColour } : {}),
        ...(typeof s.showSize === "boolean" ? { showSize: s.showSize } : {}),
        ...(typeof s.ownSize === "string" && s.ownSize ? { ownSize: s.ownSize } : {}),
        ...(typeof s.ownCable === "string" && s.ownCable ? { ownCable: s.ownCable } : {}),
        ...(typeof s.tapBy === "number" && Number.isInteger(s.tapBy) && s.tapBy ? { tapBy: s.tapBy } : {}),
        ...(typeof s.labelAt === "number" && s.labelAt >= 0 && s.labelAt <= 1 ? { labelAt: s.labelAt } : {}),
        ...(typeof s.colourAt === "number" && s.colourAt >= 0 && s.colourAt <= 1 ? { colourAt: s.colourAt } : {}),
        ...(s.numberWay === "across" || s.numberWay === "along" ? { numberWay: s.numberWay as "across" | "along" } : {}),
      };
    });
  const sections = arr(pg.sections)
    .filter(isObj)
    .filter(
      (sc) =>
        typeof sc.id === "string" &&
        Array.isArray(sc.rect) &&
        sc.rect.length === 4 &&
        sc.rect.every((n) => typeof n === "number"),
    )
    .map((sc) => ({ id: sc.id as string, label: strOr(sc.label), rect: sc.rect as [number, number, number, number] }));
  // A GA sheet: settings and its items in real mm.
  let ga: Page["ga"];
  if (isObj(pg.ga) && isObj(pg.ga.enclosure)) {
    const e = pg.ga.enclosure;
    const v = pg.ga.view;
    ga = {
      scale: typeof pg.ga.scale === "number" && pg.ga.scale > 0 ? pg.ga.scale : 5,
      enclosure: { w: typeof e.w === "number" && e.w > 0 ? e.w : 600, h: typeof e.h === "number" && e.h > 0 ? e.h : 800 },
      // "door" from the 0.2 test builds is the door front; a side (v0.9 E4) is its own.
      view: v === "door" || v === "door-front" ? "door-front" : v === "door-back" || v === "side-left" || v === "side-right" || v === "top" || v === "bottom" || v === "wall" || v === "detail" ? v : "backplate",
    };
    // A backplate's enclosure's depth (v0.9 E4).
    if (ga.view === "backplate" && typeof e.d === "number" && e.d > 0) ga.enclosure.d = e.d;
    const leaves = arr(pg.ga.leaves)
      .filter(isObj)
      .filter((l) => typeof l.w === "number" && l.w > 0)
      .slice(0, 2)
      .map((l) => ({ w: l.w as number, hinge: l.hinge === "right" ? ("right" as const) : ("left" as const) }));
    if (ga.view === "door-front" && leaves.length) ga.leaves = leaves;
    // A backplate's plate typed over (v0.5 A58), no larger than its enclosure.
    const pl = pg.ga.plate;
    if (ga.view === "backplate" && isObj(pl) && typeof pl.w === "number" && typeof pl.h === "number" && pl.w > 0 && pl.h > 0 && pl.w <= ga.enclosure.w && pl.h <= ga.enclosure.h) ga.plate = { w: pl.w, h: pl.h };
    // A modular door's doors (v0.4.x M13), each where it is (v0.9 E90).
    const hinge = (v: unknown) => (v === "right" ? ("right" as const) : ("left" as const));
    const doors = arr(pg.ga.doors)
      .filter(isObj)
      .filter((d) => [d.x, d.y, d.w, d.h].every((n) => typeof n === "number" && n >= 0))
      .map((d) => ({ x: d.x as number, y: d.y as number, w: d.w as number, h: d.h as number, hinge: hinge(d.hinge), ...(typeof d.name === "string" && d.name.trim() ? { name: d.name.trim() } : {}) }));
    if (ga.view === "door-front" && doors.length) ga.doors = doors;
    // Which leaf of a two-leaf door has its lock (v0.9 E280): the right, unless the left's said.
    if (ga.view === "door-front" && pg.ga.lockLeaf === "left") ga.lockLeaf = "left";
    const pane = arr(pg.ga.pane);
    // A backplate's compartment (v0.9 E85), and an internal wall's face (v0.9 E150).
    const at = arr(pg.ga.at);
    if (ga.view === "backplate" && at.length === 2 && at.every((n) => typeof n === "number" && n >= 0)) ga.at = [at[0] as number, at[1] as number];
    const wl = pg.ga.wall;
    if (ga.view === "wall" && isObj(wl) && typeof wl.id === "string" && (wl.face === "left" || wl.face === "right" || wl.face === "above" || wl.face === "below")) ga.wall = { id: wl.id, face: wl.face };
    if ((ga.view === "door-front" || ga.view === "door-back") && pane.length === 2 && pane.every((n) => typeof n === "number" && Number.isInteger(n) && n >= 0)) ga.pane = [pane[0] as number, pane[1] as number];
    if (ga.view !== "backplate" && (pg.ga.leaf === 0 || pg.ga.leaf === 1)) ga.leaf = pg.ga.leaf;
    if (ga.view !== "backplate" && typeof pg.ga.of === "string" && pg.ga.of) ga.of = pg.ga.of;
  }
  // GA notes are gone (note 46): one from a test build becomes a Text annotation where it was.
  for (const it of arr(pg.gaItems).filter(isObj)) {
    if (it.kind !== "note" || !ga || typeof it.id !== "string") continue;
    const at = gaToSheet(ga, [typeof it.x === "number" ? it.x : 0, typeof it.y === "number" ? it.y : 0]);
    elements.push({
      id: it.id,
      symbol: "text",
      tag: "",
      label: strOr(it.text) || "Note",
      pos: [Math.round(at[0]), Math.round(at[1])],
      rot: 0,
      zone: "internal",
      params: defaultParams("text"),
      links: [],
    });
  }
  const gaItems = arr(pg.gaItems)
    .filter(isObj)
    .filter((it) => typeof it.id === "string" && ["rail", "trunking", "device", "label", "dim", "detail", "frame", "earthbar", "assembly"].includes(String(it.kind)))
    .map((it): GaItem => ({
      id: it.id as string,
      kind: it.kind as GaItem["kind"],
      x: typeof it.x === "number" ? it.x : 0,
      y: typeof it.y === "number" ? it.y : 0,
      w: typeof it.w === "number" && it.w > 0 ? it.w : 20,
      h: typeof it.h === "number" && it.h > 0 ? it.h : 20,
      ...(Array.isArray(it.refs) ? { refs: it.refs.filter((r): r is string => typeof r === "string") } : {}),
      ...(typeof it.module === "string" && it.module ? { module: it.module } : {}),
      ...(it.part === "handle" ? { part: "handle" as const, ...(it.free === true ? { free: true as const } : {}) } : {}),
      ...(typeof it.text === "string" ? { text: it.text } : {}),
      ...(typeof it.tag === "string" && it.tag.trim() ? { tag: it.tag.trim() } : {}),
      // A rail's terminal strips (v0.9 E397).
      ...(it.kind === "rail" ? railStripsOf(it.strips) : {}),
      ...(typeof it.cutout === "string" && it.cutout.trim() ? { cutout: it.cutout.trim() } : {}),
      ...(typeof it.textMm === "number" && it.textMm > 0 ? { textMm: it.textMm } : {}),
      ...(it.kind === "label" && (TEXT_PLACES as readonly unknown[]).includes(it.textAt) ? { textAt: it.textAt as TextPlace } : {}),
      ...(it.kind === "device" && it.through === true ? { through: true as const } : {}),
      ...(it.kind === "device" ? legendPlateOf(it.legendPlate) : {}),
      // A label plate's look (v0.8 E23).
      ...(it.kind === "label" && PLATE_COLOURS.some((c) => c.value === it.colour && c.value !== "white") ? { colour: it.colour as PlateColour } : {}),
      ...(it.kind === "label" && PLATE_SYMBOLS.some((c) => c.value === it.symbol) ? { symbol: it.symbol as PlateSymbol } : {}),
      ...(it.kind === "label" && it.symbol === "arrow" && ["down", "left", "right"].includes(it.arrow as string) ? { arrow: it.arrow as PlateArrow } : {}),
      ...(it.kind === "label" && (it.fixing === "4" || it.fixing === "adhesive") ? { fixing: it.fixing } : {}),
      ...(it.kind === "label" && typeof it.holeMm === "number" && it.holeMm > 0 && it.holeMm !== PLATE_HOLE_MM ? { holeMm: it.holeMm } : {}),
      ...(it.kind === "label" && typeof it.text2Mm === "number" && it.text2Mm > 0 ? { text2Mm: it.text2Mm } : {}),
      ...(it.kind === "detail" && typeof it.around === "string" && it.around ? { around: it.around } : {}),
      ...(it.kind === "label" && typeof it.plateNo === "number" && Number.isInteger(it.plateNo) && it.plateNo > 0 ? { plateNo: it.plateNo } : {}),
      ...(it.kind === "device" && (it.legend === "below" || it.legend === "left" || it.legend === "right") ? { legend: it.legend as DoorLegend } : {}),
      ...(it.kind === "detail" && typeof it.letter === "string" && it.letter.trim() ? { letter: it.letter.trim() } : {}),
      ...(it.kind === "frame" && typeof it.detail === "string" ? { detail: it.detail } : {}),
      // A view of a whole surface (v0.9 E1), and its tick.
      ...(it.kind === "frame" && typeof it.surface === "string" ? { surface: it.surface } : {}),
      ...(it.kind === "frame" && it.plain === true ? { plain: true as const } : {}),
      // A part's mounting set by hand (v0.9 E3).
      ...(it.kind === "device" && (it.mount === "din" || it.mount === "backplate") ? { mount: it.mount } : {}),
      // The generic part it stands on (v0.9 E196, E226).
      ...(it.kind === "device" && typeof it.stands === "string" && it.stands ? { stands: it.stands } : {}),
      // How a generic part's drawn (v0.9 E285).
      ...(it.kind === "device" && !it.module && !(Array.isArray(it.refs) && it.refs.length) && GENERIC_SHAPES.includes(it.shape as GenericShape) ? { shape: it.shape as GenericShape } : {}),
      ...(it.kind === "frame" && typeof it.zoom === "number" && it.zoom > 0 ? { zoom: it.zoom } : {}),
      ...(it.kind === "frame" && it.turned === true ? { turned: true as const } : {}),
      // A device on an upright rail is drawn turned (v0.8 E378).
      ...((it.kind === "trunking" || it.kind === "rail" || it.kind === "device") && it.upright === true ? { upright: true as const } : {}),
      // Trunking's depth (v0.9 E18).
      ...((it.kind === "trunking" || (it.kind === "device" && !it.module && !(Array.isArray(it.refs) && it.refs.length))) && typeof it.depth === "number" && Number.isFinite(it.depth) && it.depth > 0 ? { depth: it.depth } : {}),
      ...(it.kind === "dim" && typeof it.frame === "string" && it.frame ? { frame: it.frame } : {}),
      ...(it.kind === "dim" ? { dim: parseDim(it.dim) } : {}),
      // An earth bar (v0.8 E149): its thickness, points and their size; and its device.
      ...(it.kind === "earthbar" && typeof it.points === "number" && Number.isInteger(it.points) && it.points >= EARTH_BAR_WAYS[0] && it.points <= EARTH_BAR_WAYS[1] ? { points: it.points } : {}),
      ...(it.kind === "earthbar" && typeof it.hole === "string" && (EARTH_BAR_THREADS as readonly string[]).includes(it.hole) ? { hole: it.hole } : {}),
      ...((it.kind === "earthbar" || it.kind === "assembly") && typeof it.device === "string" && it.device ? { device: it.device } : {}),
    }))
    .filter((it) => it.kind !== "dim" || it.dim!.points.length >= 2);
  // An earth bar's length comes from its points (v0.8 E229), whatever the file says.
  // One with a device has its device's, as it was saved (v0.9 E213).
  for (const it of gaItems) if (!it.device) fitEarthBar(it);
  const boundaryY = typeof pg.boundaryY === "number" && Number.isFinite(pg.boundaryY) ? pg.boundaryY : null;
  return {
    id: pg.id as string,
    number: i + 1,
    title: strOr(pg.title),
    boundaryY,
    sections,
    elements,
    segments,
    ...(ga ? { ga, gaItems } : {}),
    // A panel's surface (v0.9 E1): a backplate or a door, never a layout sheet (`detail`).
    ...(pg.surface === true && ga && ga.view !== "detail" ? { surface: true as const } : {}),
    // Its place on the panel's canvas (v0.9 E12).
    ...(pg.surface === true && ga && ga.view !== "detail" && pg.locked === true ? { locked: true as const } : {}),
    ...(pg.surface === true && ga && ga.view !== "detail" && isObj(pg.place) && Number.isFinite(pg.place.x) && Number.isFinite(pg.place.y) ? { place: { x: Number(pg.place.x), y: Number(pg.place.y) } } : {}),
  };
}

function parseDim(v: unknown): GaDim {
  const o = isObj(v) ? v : {};
  const points = arr(o.points)
    .filter(isObj)
    .filter((p) => typeof p.v === "number" && Number.isFinite(p.v))
    .map((p): GaDimPoint => ({
      v: p.v as number,
      ...(typeof p.item === "string" && p.item ? { item: p.item } : {}),
      ...(p.edge === "start" || p.edge === "mid" || p.edge === "end" ? { edge: p.edge } : {}),
    }));
  return {
    axis: o.axis === "v" ? "v" : "h",
    style: o.style === "baseline" ? "baseline" : "chain",
    points,
    at: typeof o.at === "number" && Number.isFinite(o.at) ? o.at : 0,
  };
}

function parseConductors(v: unknown): Project["conductors"] {
  return arr(v)
    .filter(isObj)
    .filter((c) => typeof c.id === "string")
    .map((c) => ({
      id: c.id as string,
      number: strOr(c.number),
      ...(c.locked === true ? { locked: true } : {}),
      ...(c.released === true ? { released: true } : {}),
      ...(text(c.cable) ? { cable: text(c.cable) } : {}),
      ...(text(c.size) ? { size: cleanSize(text(c.size)) } : {}),
      terminals: arr(c.terminals).filter(
        (t): t is [string, string] => Array.isArray(t) && t.length === 2 && t.every((x) => typeof x === "string"),
      ),
    }));
}

/** A door device's own legend plate as read (v0.8 E307): kept only where it differs from how one starts. */
function legendPlateOf(v: unknown): { legendPlate?: GaItem["legendPlate"] } {
  if (!v || typeof v !== "object") return {};
  const o = v as Record<string, unknown>;
  const lp = {
    ...(PLATE_COLOURS.some((c) => c.value === o.colour && c.value !== "white") ? { colour: o.colour as PlateColour } : {}),
    ...(o.fixing === "2" || o.fixing === "4" ? { fixing: o.fixing as "2" | "4" } : {}),
    ...(typeof o.holeMm === "number" && o.holeMm > 0 && o.holeMm !== PLATE_HOLE_MM ? { holeMm: o.holeMm } : {}),
    // A label plate's other features (v0.9 E27).
    ...(PLATE_SYMBOLS.some((x) => x.value === o.symbol) ? { symbol: o.symbol as PlateSymbol } : {}),
    ...(o.symbol === "arrow" && (o.arrow === "down" || o.arrow === "left" || o.arrow === "right") ? { arrow: o.arrow as PlateArrow } : {}),
    ...(typeof o.textMm === "number" && o.textMm > 0 && o.textMm !== 5 ? { textMm: o.textMm } : {}),
    ...(typeof o.text2Mm === "number" && o.text2Mm > 0 ? { text2Mm: o.text2Mm } : {}),
  };
  return Object.keys(lp).length ? { legendPlate: lp } : {};
}

// ---------------------------------------------------------------------------
// Terminal strips as data on their rails (v0.9 E397, E398, E405, E399)

const TERM_FNS: readonly TermFn[] = ["feed", "fuse", "disconnect", "earth"];
const TERM_CONNS: readonly TermConn[] = ["f1", "f2", "p1", "p2"];
const posNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;

/** A block's own setup, as a block or a strip's default block holds it: each where it's given and sensible. */
function blockSetupFrom(o: Record<string, unknown>): Omit<TermBlock, "id" | "kind"> {
  const levels = arr(o.levels)
    .filter(isObj)
    .slice(0, 3)
    .map((l): TermLevel => {
      const on: Partial<Record<TermConn, string>> = {};
      if (isObj(l.on)) for (const c of TERM_CONNS) if (typeof l.on[c] === "string" && l.on[c]) on[c] = l.on[c] as string;
      const conns = l.conns === 3 || l.conns === 4 ? l.conns : undefined;
      return {
        fn: TERM_FNS.includes(l.fn as TermFn) ? (l.fn as TermFn) : "feed",
        ...(conns ? { conns } : {}),
        ...(conns === 3 && l.twoOn === "panel" ? { twoOn: "panel" as const } : {}),
        ...(Object.keys(on).length ? { on } : {}),
      };
    });
  return {
    levels: levels.length ? levels : [{ fn: "feed" }],
    ...(posNum(o.size) ? { size: o.size } : {}),
    ...(o.connection === "push" || o.connection === "screw" ? { connection: o.connection } : {}),
    ...(typeof o.colour === "string" && o.colour ? { colour: o.colour } : {}),
    ...(o.flash === true ? { flash: true as const } : {}),
    ...(typeof o.marker === "boolean" ? { marker: o.marker } : {}),
    // A spare's note for the builder (v0.9 E553; a block's *Note*, `note`, gone).
    ...(typeof o.builderNote === "string" && o.builderNote.trim() ? { builderNote: o.builderNote.trim() } : {}),
    ...(o.linked === true ? { linked: true as const } : {}),
    ...(typeof o.part === "string" && o.part.trim() ? { part: o.part.trim() } : {}),
  };
}

/** A rail's terminal strips (v0.9 E397): each its blocks and gaps, and its jumpers across blocks it holds. */
function railStripsOf(v: unknown): Pick<GaItem, "strips"> {
  const out: RailStrip[] = [];
  for (const s of arr(v).filter(isObj)) {
    if (typeof s.strip !== "string" || !s.strip) continue;
    const pieces: TermPiece[] = [];
    const ids = new Set<string>();
    for (const p of arr(s.pieces).filter(isObj)) {
      if (typeof p.id !== "string" || !p.id || ids.has(p.id)) continue;
      ids.add(p.id);
      if (p.kind === "gap") pieces.push({ id: p.id, kind: "gap", len: typeof p.len === "number" && Number.isFinite(p.len) && p.len >= 0 ? p.len : 10 });
      else if (p.kind === "block") pieces.push({ id: p.id, kind: "block", ...blockSetupFrom(p) });
    }
    const blocks = new Set(pieces.filter((p) => p.kind === "block").map((p) => p.id));
    const jumpers: StripJumper[] = arr(s.jumpers)
      .filter(isObj)
      .filter((j) => typeof j.id === "string" && blocks.has(j.from as string) && blocks.has(j.to as string) && j.from !== j.to && typeof j.level === "number" && Number.isInteger(j.level) && j.level >= 0)
      .map((j) => ({
        id: j.id as string,
        from: j.from as string,
        to: j.to as string,
        level: j.level as number,
        ...(j.channel === 2 ? { channel: 2 as const } : {}),
        ...(j.side === "field" || j.side === "panel" ? { side: j.side } : {}),
        ...(Array.isArray(j.out) && j.out.some((x) => blocks.has(x as string)) ? { out: [...new Set(j.out.filter((x): x is string => typeof x === "string" && blocks.has(x)))] } : {}),
      }));
    out.push({ strip: s.strip, at: typeof s.at === "number" && Number.isFinite(s.at) && s.at >= 0 ? s.at : 0, pieces, ...(jumpers.length ? { jumpers } : {}), ...(s.turned === true ? { turned: true as const } : {}) });
  }
  return out.length ? { strips: out } : {};
}

/** A strip's settings (v0.9 E405): each where it's given and sensible. */
function stripSettingsFrom(o: Record<string, unknown>): StripSettings {
  return {
    ...(o.connection === "push" || o.connection === "screw" ? { connection: o.connection } : {}),
    ...(posNum(o.size) ? { size: o.size } : {}),
    ...(typeof o.colour === "string" && o.colour ? { colour: o.colour } : {}),
    ...(o.markers === "panel" || o.markers === "both" || o.markers === "field" ? { markers: o.markers } : {}),
    ...(typeof o.group === "boolean" ? { group: o.group } : {}),
    ...(isObj(o.dflt) ? { dflt: blockSetupFrom(o.dflt) } : {}),
    ...offStripOf(o.off),
  };
}

/** A strip's blocks and jumpers kept while it's on no rail (v0.9 E461), read as a rail's strip's are. */
function offStripOf(v: unknown): Pick<StripSettings, "off"> {
  if (!isObj(v)) return {};
  const rs = railStripsOf([{ strip: "off", at: 0, pieces: v.pieces, jumpers: v.jumpers }]).strips?.[0];
  return rs?.pieces.length ? { off: { pieces: rs.pieces, ...(rs.jumpers?.length ? { jumpers: rs.jumpers } : {}) } } : {};
}

/** The terminal table's figures typed over in the rules of thumb (v0.9 E399): each a positive number where given. */
function termFiguresOf(r: Record<string, unknown>): { terminals?: TermFiguresOwn } {
  const t: TermFiguresOwn = {};
  const table = (v: unknown, keys: string[]) => {
    if (!isObj(v)) return undefined;
    const out: Partial<Record<TermConnection, Record<string, number>>> = {};
    for (const c of ["push", "screw"] as const) {
      const row = v[c];
      if (!isObj(row)) continue;
      const kept = Object.fromEntries(Object.entries(row).filter(([k, n]) => keys.includes(k) && posNum(n)));
      if (Object.keys(kept).length) out[c] = kept as Record<string, number>;
    }
    return Object.keys(out).length ? out : undefined;
  };
  const w = table(r.width, TERM_SIZES.map(String));
  if (w) t.width = w;
  const fw = table(r.fusedWidth, TERM_SIZES.map(String));
  if (fw) t.fusedWidth = fw;
  const h = table(r.height, [...HEIGHT_KEYS]);
  if (h) t.height = h as TermFiguresOwn["height"];
  for (const k of ["bracket", "plate", "partition"] as const) if (posNum(r[k])) t[k] = r[k] as number;
  if (typeof r.tolerance === "number" && Number.isFinite(r.tolerance) && r.tolerance >= 0) t.tolerance = r.tolerance;
  if (r.markers === "panel" || r.markers === "field" || r.markers === "both") t.markers = r.markers;
  return Object.keys(t).length ? { terminals: t } : {};
}
