/**
 * Model operations. Every edit to a project goes through one of these
 * small functions, used by the UI now and the MCP tools later (DESIGN.md
 * §3, §12). They change the project in place; callers that want undo take
 * a copy first.
 */
import { renameInLogic } from "./logickept";
import { ownSignal, powerSignal } from "./iotype";
import { tagForm } from "./tagform";
import { onTag, ownWords } from "./owntag";
import { isSocket, socketFollows, socketSame } from "./sockets";
import { SURFACE_ORDER, SURFACE_TITLES, sheetCount } from "./panel";
import { MIN_CELL, type Cell, type Line, closeOver, crosses, extendLine, holds, lineBetween, overlaps, resizeCell, splitCell, unionOf } from "./tiling";
import { PLATE_COLOURS, PLATE_HOLE_MM, PLATE_SYMBOLS } from "./plates";
import { fitBlock, freeCellX, spreadBlock } from "./blocks";
import { withSpoken, byItself, ioWord, isBlankPoint, matchPoints, parseDevicePoints, placeTerminals, pointsStand, samePoint, takePoint, terminalKeys } from "./devicepoints";
import { earthBarDiffers, partDiffers } from "./drives";
import { drivenFields, hasFront, isMccb, mccbSize, isModel3d, noShaft, styleOf, isSerial, parseChannelCaps, parseTakes, newSerial, nextName, parseComms, parseDeviceTerminals, parseModuleTemplate, projectCopy, syncPatch, parseMounting, suitsKind, type DeviceEntry, type ProjectDevice, CUTOUT_RE } from "./devices";
import { remapFields, resolveFields } from "./fields";
import { NET_PORT_KINDS, SWITCH_PORT_KINDS, setDevicePorts, takeDevicePorts } from "./equipment";
import { textWidth } from "./textwidth";
import { displayTag } from "./tags";
import { PAN_START, blockSize, canFeedPan, panById, panFeeders, panFitOf, panName, panOf, panSeat, panSize, pansOf, parsePan, seatOf, draftSeat, panWayChoices, panWayFit, panWayKey, parsePanWay, type PanSeat } from "./pan";
import { locatedById, plantById, withElementIndex } from "./elementindex";
import { tidiedLater } from "./tidying";
import { canStand, isGeneric, offStand, seatStanding, standUnder, standsFor } from "./stands";
import { AREA_UNITS, textUnits, type Rotation, type Vec, clampToArea, snapVec } from "./geometry";
import { refreshConductors, supplyOf } from "./conductors";
import {
  SHAPE_NAMES,
  type RailStrip,
  type StripJumper,
  type StripSettings,
  type TermBlock,
  type TermLevel,
  type TermConnection,
  type TermFn,
  type TermPiece,
  type GenericShape,
  type Distribution,
  type Supply,
  type SupplySystem,
  roleLetter,
  ROLE_SLOT,
  systemOf,
  roleSwitches,
  type Element,
  type Page,
  type ParamValue,
  type PlantItem,
  singleLine,
  type IoPoint,
  type PinInfo,
  type PortKind,
  type PinRole,
  sortDigital,
  digitalVoltage,
  isOutputType,
  type Condition,
  type Asset,
  type DoorCell,
  type DoorLeaf,
  type GaDim,
  type GaItem,
  EARTH_BAR,
  EARTH_BAR_THREADS,
  EARTH_BAR_WAYS,
  type GaSettings,
  type GlandSide,
  type PanelBox,
  type GaView,
  type Project,
  type Section,
  type Segment,
  type TerminalRef,
  type WireRow,
  type WireSizeRow,
  clone,
  cleanSize,
  newId,
  NEW_PANEL,
  plantLabel,
  REVISION_STATUSES,
} from "./model";
import { canFlip, linkEndTurn, partName, viewLayout, viewLeastWidth, viewTerminalKey, allowedRotation, benchOf, canRotate, nextRotation, tidySelector, parseMade, selectorPoles, selectorPositions, defaultParams, isBar, formatPoints, getSymbol, partPoints, requireSymbol, terminalPoint, terminalNames, parsePlantPins, OPPOSITE_SIDE, viewSides, type ViewSide } from "./symbols";
import { tidyPowerRoles } from "./voltage";
import { channelShown, controllerOfModule, moduleTitle, channelRuns, channelsFree, freeSections, goneOn, goneText, inPieces, moduleDrawn, moduleRuns, moduleType, moduleTypeName, nextRun, otherPieces, otherSection, pinWiredAt, pinWiredText, plantDrawnOnce, pointsLeft, powerTerminals, runFromTerminals, runOf, undrawnChannels, runTerminals, sectionTerminals, sectionsDrawn, sharedPins, syncModuleCommons, tidyPower, tidyRuns, viewOfPoint, viewPoints, viewSections, viewTerminals, viewsOf, wiresOnGone, type PlantSection, rolesFor, tidyOutputRoles } from "./modules";
import { channelsKept, ensureComms, tidyConnects, channelLabel, renamePointDesign, tidyDesign, updateDesignPoint } from "./design";
import { groupFollows, modulePorts } from "./moduleports";
import { isPowerForm, cleanPoints, formLabel, formatQuickEntry, mergePoints, parseQuickEntry, pointOfPin, QuickEntryError, quickEntrySettings, termsText, tidyRoles, withRoles } from "./points";
import { goneWas, isBlankKey, isGone, isWholeNumber, numberTerminals, numbersHidden, terminalById, terminalName, terminalNumber, terminalsWithoutId } from "./terminals";
import { ownKind, ownLegs, isFieldWire, isOrthogonal, nearestPointOnRoute, routeOf, simplifyRoute, wiresOffPart } from "./wires";
import { keepTap, railTap, turnLinkEnd } from "./routing";
import { contactMade, isMaster, isSlave, isSwitch, lampIn, locate, masterOf, takePoles } from "./xref";
import { barColour, colourCode, knownColour, lampColour, arrowConductor } from "./wirecolours";
import { arrowBar, autoColourOfLeg, connectedOfColour, fillColours, followRows, refollow } from "./legcolours";
import { lengthOf, shareOwnSizes, wireSizes } from "./wiresizes";
import { otherPotentials } from "./termtable";
import { blockColourStart, blockMarked, blockSetup, blockTerminals, builtExtent, jumperSpan, levelOrder, placedStripOf, placedStrips, stripBlocks, stripBuilt, stripNames, stripSettingsOf, stripTerminals, syncStripNumbers, terminalFn } from "./strips";
import { jumperProblem, ownSide } from "./jumpers";
import { generatedBlocks, putOn, runPlaces, takeOff, type NumberTarget } from "./termnums";
import { TERM_FIGURES, grownLevels, impossible, termSize, type TermFiguresOwn } from "./termrules";
import { clipOf, placeClip } from "./copy";
import { frameSnapped, GA_SIZES, gaCandidates } from "./ga";
import { DETAIL_ZOOMS, isAngle, TRUNKING_WIDTHS, duplicable, placeOnRail, railRow, railUnder, gaFrame, sheetToGa, allDetails, detailOf, detailSpace, doorCells, doorOwner, doorPanes, ENCL, paneName, paneRef, panelPlates, plateRect, wallName, gaSize, isWallView, freeHandlesOutOfLine, panelFront, panelWall, plateBehind, plateCell, plateNames, surfaceName, wallSize, fitScale, fitZoom, frameOf, nextDetailLetter, sheetTakes, syncDetailFrames, syncSurfaceScales, fitViewScale, viewTakes, isView, viewScales, GA_SCALES, gaItemDevice, setDoorLegend, moduleGaSize, deviceSize, suitsKey, gaSizes, handleTie, hasDoorHandle, placedParts, plateOffset, wontGo, fitEarthBar, doorDevicePart, handleSize, deviceById, syncButtonLamps, METER_FRONT, partDeviceSize, doorDeviceSize, withRailKit, DIN_RAIL_MM, onTrunking, gaItemName, wholeMm, isDoorView, isSideView, sideSize } from "./ga";
import { panelDataJson, type PanelDataRow } from "./annotations";
import { netPlaces } from "./panelview";
import { dropGonePlates } from "./shownplate";
import { descriptionTyped, dropReviewOf, followTag } from "./descfromtag";
export { earthBarSize } from "./ga";

export class OpError extends Error {}

export function getPage(project: Project, pageId: string): Page {
  const page = project.pages.find((p) => p.id === pageId);
  if (!page) throw new OpError(`No page "${pageId}"`);
  return page;
}

function getElement(page: Page, id: string): Element {
  const el = page.elements.find((e) => e.id === id);
  if (!el) throw new OpError(`No element "${id}" on page ${page.number}`);
  return el;
}

interface AddElementOptions {
  tag?: string;
  label?: string;
  rot?: Rotation;
  zone?: Element["zone"];
  params?: Record<string, ParamValue>;
  /** A Wire sizes table's rows added by hand (v0.8 E38); a new one starts with *Signals*. */
  sizeRows?: WireSizeRow[];
}

/** Lamp colours written the usual way whatever the case they came in ("GN" → "Gn"). */
function normaliseParams(symbol: string, params: Record<string, ParamValue>): Record<string, ParamValue> {
  // An earth block (v0.6 E2): a double strip has an even count, a terminal with a wire never dropped
  // (5 made double becomes 6). Columns went: one column was a single strip, three or more a horizontal double.
  if (symbol === "connector-block") {
    if (typeof params.columns === "number") {
      if (params.strip === undefined) params.strip = params.columns === 1 ? "single" : "double";
      if (params.columns >= 3 && params.horizontal === undefined) params.horizontal = true;
      delete params.columns;
    }
    const n = typeof params.terminals === "number" ? Math.round(params.terminals) : 2;
    if (params.strip !== "single" && n % 2) params.terminals = Math.min(24, n + 1);
  }
  if (symbol === "lamp" && typeof params.colour === "string") params.colour = lampColour(params.colour);
  if ((symbol === "busbar" || symbol === "rail") && typeof params.colour === "string") params.colour = knownColour(params.colour);
  // A selector's legend as it was written before its positions had names (v0.2.1 note 23).
  if (symbol === "selector" && typeof params.legend === "string") Object.assign(params, legendToPositions(params.legend, params.positions === "3"));
  if (symbol === "selector") delete params.legend;
  // Pole choices that fit its positions only (A41); changeover on the whole switch (A43).
  if (symbol === "selector") tidySelector(params);
  // A selector's key is its head (v0.7 E24): Knob or Key.
  if (symbol === "selector" && typeof params.key === "boolean") {
    if (params.key) params.head = "key";
    delete params.key;
  }
  // A push button's contact as it was set before poles (v0.2.1 note 24): NO, NC, or both.
  if (symbol === "pushbutton" && typeof params.contact === "string") {
    const c = params.contact;
    delete params.contact;
    if (c === "both") Object.assign(params, { poles: 2, pole1: "no", pole2: "nc" });
    else Object.assign(params, { poles: 1, pole1: c === "nc" ? "nc" : "no" });
  }
  return params;
}

/**
 * The main poles a new isolator of a function takes (v0.8 E369; v0.9 E602, ruled 29 Dec 2026, 01:03): the poles last
 * set or placed for that function, kept with the project as they're set (`poles`), whatever the order of its sheets;
 * 2 the first time. Before E602 it read the last of the function in the sheets' order, so a part set to one pole
 * before a two-pole drawn after it left the next coming two-pole.
 */
export function newPoles(project: Project, fn: string): number {
  return project.poles?.[fn] ?? 2;
}

/** An isolator placed, or its poles or function set: its poles kept for its function (v0.9 E602). */
function rememberPoles(project: Project, el: Element): void {
  if (el.symbol !== "isolator" || typeof el.params.poles !== "number") return;
  project.poles = { ...project.poles, [String(el.params.function ?? "isolator")]: el.params.poles };
}

/**
 * The settings a part held to place is placed with (v0.9 E602): its symbol's own, with what's held over them, tidied as
 * placing tidies them, and a new isolator's poles those it'll take (`newPoles`). The preview is made from them too, so
 * it shows what goes down.
 */
export function placingParams(project: Project, symbol: string, params: Record<string, ParamValue>): Record<string, ParamValue> {
  const out: Record<string, ParamValue> = { ...defaultParams(symbol), ...params };
  if (symbol === "isolator" && params.poles === undefined) out.poles = newPoles(project, String(out.function ?? "isolator"));
  return normaliseParams(symbol, out);
}

/** Whether a wire ends on a part (on its own sheet). */
export function hasWires(project: Project, id: string): boolean {
  return project.pages.some((pg) => pg.segments.some((s) => s.from[0] === id || s.to[0] === id));
}

export function addElement(
  project: Project,
  pageId: string,
  symbol: string,
  pos: Vec,
  opts: AddElementOptions = {},
): Element {
  if (!getSymbol(symbol)) throw new OpError(`Unknown symbol "${symbol}" (see list_symbols)`);
  const page = getPage(project, pageId);
  if (page.ga && benchOf({ symbol }) !== "annotate")
    throw new OpError(page.surface ? `${page.title} is one of the panel's surfaces: the schematic's parts go on a sheet` : `Sheet ${page.number} is a layout sheet: annotations, and views and details of the panel, go on it`);
  const el: Element = {
    id: newId("e"),
    symbol,
    tag: opts.tag ?? "",
    label: symbol === "text" ? (opts.label ?? "Text") : (opts.label ?? "").replace(/\s*\n\s*/g, " "),
    pos: clampToArea(snapVec(pos)),
    rot: allowedRotation(symbol, opts.rot ?? 0),
    zone: opts.zone ?? "internal",
    params: normaliseParams(symbol, { ...defaultParams(symbol), ...opts.params }),
    links: [],
  };
  if (symbol !== "plant-view") for (const k of PLANT_VIEW_KEYS) delete el.params[k];
  // A selector's positions table on the sheet (v0.8 E363): ticked to start where it has more than two positions.
  if (symbol === "selector" && opts.params?.table === undefined) el.params.table = selectorPositions(el) !== "2";
  // A Wire sizes table starts with none of its own (v0.9 E921: one before, *Signals*, which *Supplies* has now).
  if (symbol === "wiresizes") el.sizeRows = (opts.sizeRows ?? []).map((r) => ({ name: r.name, colour: r.colour ? colourCode(r.colour) : "", size: r.size }));
  // A label written on lines wraps at its widest line instead (v0.2.1 note 18).
  if (symbol !== "text" && opts.label?.includes("\n") && opts.params?.labelWidth === undefined) el.params.labelWidth = labelWidthFor(opts.label, project);
  // A terminal placed with no strip typed follows the one before it (A51), at the next Renumber.
  if (symbol === "terminal" && opts.params?.strip === undefined) el.params.stripAuto = true;
  pickedSupply(project, el);
  // Call-outs are numbered 1, 2, 3… on each sheet, the next one after the highest there.
  if (symbol === "callout" && opts.params?.n === undefined) {
    el.params.n = 1 + Math.max(0, ...page.elements.filter((e) => e.symbol === "callout").map((e) => Number(e.params.n) || 0));
  }
  page.elements.push(el);
  // An isolator placed: its poles kept for its function, for the next (v0.9 E602).
  rememberPoles(project, el);
  snapToBlock(page, el);
  if (page.boundaryY !== null) updateZones(page);
  return el;
}

/**
 * Move elements by a delta, snapped to the grid and kept on the page. A Text, or several, moved by itself moves
 * freely, as a label does (v0.8 E357): held to a hundredth; moved with anything else, in whole units.
 */
export function moveElements(project: Project, pageId: string, ids: string[], delta: Vec): void {
  const page = getPage(project, pageId);
  const free = ids.length > 0 && ids.every((id) => getElement(page, id).symbol === "text");
  const d: Vec = free ? [Math.round(delta[0] * 100) / 100, Math.round(delta[1] * 100) / 100] : snapVec(delta);
  const moving = new Set(ids);
  for (const id of ids) {
    const el = getElement(page, id);
    el.pos = clampToArea([el.pos[0] + d[0], el.pos[1] + d[1]]);
  }
  // Moved together, terminals keep their spacing; each is kept a column from the ones staying put.
  for (const id of ids) snapToBlock(page, getElement(page, id), moving);
  if (page.boundaryY !== null) updateZones(page);
}

/** Rotate elements 90° clockwise about their own origins. */
export function rotateElements(project: Project, pageId: string, ids: string[]): void {
  const page = getPage(project, pageId);
  const els = ids.map((id) => getElement(page, id));
  // R turns only what still reads as easily turned (v0.6 E5); an earth block it switches between
  // vertical and horizontal, two ways round and no more (E2).
  const turns = (el: Element) => canRotate(el) || el.symbol === "connector-block";
  if (els.length && !els.some(turns)) {
    const name = els.length === 1 ? partName(els[0]!).toLowerCase() : "";
    throw new OpError(`${els.length === 1 ? `${/^[aeiou]/.test(name) ? "An" : "A"} ${name} doesn't` : "These don't"} turn: current runs from the top of the sheet to the bottom`);
  }
  for (const el of els) {
    if (el.symbol === "connector-block") {
      if (el.params.horizontal === true) delete el.params.horizontal;
      else el.params.horizontal = true;
      continue;
    }
    if (!canRotate(el)) continue;
    el.rot = nextRotation(el.symbol, el.rot);
    // A link end turned by hand stays as turned: it no longer follows its wire (v0.7 E3).
    if (el.symbol === "link") el.params.turned = true;
  }
  updateZones(page);
}

/**
 * Parts given a turn (v0.9 E440: *Rotation*, a drop-down of the turns a thing takes), each to the nearest it takes; a
 * link end turned so stays as turned, as R does (v0.7 E3). What doesn't turn is left.
 */
export function setRotation(project: Project, pageId: string, ids: string[], rot: Rotation): void {
  const page = getPage(project, pageId);
  for (const el of ids.map((id) => getElement(page, id))) {
    if (!canRotate(el) || el.rot === allowedRotation(el.symbol, rot)) continue;
    el.rot = allowedRotation(el.symbol, rot);
    if (el.symbol === "link") el.params.turned = true;
  }
  updateZones(page);
}

/** A link end turned by hand points along its wire again, and follows it from now on (v0.7 E3). */
export function followWire(project: Project, pageId: string, id: string): void {
  const page = getPage(project, pageId);
  const el = getElement(page, id);
  if (el.symbol !== "link") throw new OpError("Only a link end follows its wire");
  delete el.params.turned;
  turnLinkEnd(page, el);
}

/** Move the corners of an arrow or polygon (sheet units; the first is its origin). */
export function setPartPoints(project: Project, pageId: string, id: string, points: Vec[]): void {
  const el = getElement(getPage(project, pageId), id);
  if (!partPoints(el)) throw new OpError("Only arrows and polygons have points to move");
  const need = el.symbol === "arrow" ? 2 : 3;
  if (points.length < need) throw new OpError(el.symbol === "arrow" ? "An arrow needs two points" : "A polygon needs at least three corners");
  const pts = points.map((q) => clampToArea(snapVec(q)));
  const [o, ...rest] = pts;
  if (el.symbol === "arrow" && rest[0]![0] === o![0] && rest[0]![1] === o![1]) throw new OpError("An arrow needs some length");
  el.pos = o!;
  el.params.pts = formatPoints(rest.map((q) => [q[0] - o![0], q[1] - o![1]]));
}

/**
 * Flip parts, or put them back (v0.6 E5): only the parts that flip as they're
 * set now (a changeover contact or selector, a plant view, the incoming
 * supply), from the *Flip* tick in Properties. Only the symbol turns over.
 */
/**
 * A lamp's test feed (v0.8 E142): *Wired* (null) or *From a rail* (a conductor's id), on several lamps at once. From a
 * rail, a wire on its test terminal goes, as none can be drawn there.
 */
export function setLampTestFeed(project: Project, pageId: string, ids: string[], dist: string | null): void {
  const page = getPage(project, pageId);
  if (dist && !project.distributions.some((d) => d.id === dist)) throw new OpError("No such conductor");
  for (const id of ids) {
    const el = getElement(page, id);
    if (el.symbol !== "lamp" || el.params.testPin !== true) continue;
    if (dist) {
      el.params.testRail = dist;
      page.segments = page.segments.filter((s) => !((s.from[0] === id && s.from[1] === "LT") || (s.to[0] === id && s.to[1] === "LT")));
    } else delete el.params.testRail;
  }
  refreshConductors(project);
}

export function setFlip(project: Project, pageId: string, ids: string[], on: boolean): void {
  const page = getPage(project, pageId);
  const els = ids.map((id) => getElement(page, id)).filter(canFlip);
  if (!els.length) throw new OpError("Only a changeover, a plant view or the incoming supply flips");
  for (const el of els) {
    if (on) el.flip = true;
    else delete el.flip;
  }
  updateZones(page);
}

export function deleteElements(project: Project, pageId: string, ids: string[]): void {
  const page = getPage(project, pageId);
  const gone = new Set(ids);
  const followers = colourFollowers(project, page.segments.filter((s) => gone.has(s.from[0]) || gone.has(s.to[0])));
  const views = page.elements.some((e) => gone.has(e.id) && e.symbol === "plant-view");
  page.elements = page.elements.filter((e) => !gone.has(e.id));
  page.segments = page.segments.filter((s) => !gone.has(s.from[0]) && !gone.has(s.to[0]));
  for (const pg of project.pages) for (const el of pg.elements) el.links = el.links.filter((l) => !gone.has(l));
  dropOrphanJunctions(page);
  dropOrphanLinkEnds(project, page);
  refreshConductors(project);
  refillFollowers(project, followers);
  // A module view gone: its shared commons go to the view with the next channel on them (v0.8 E85, E94).
  if (views) syncPlantViews(project);
  pruneAssets(project);
}

// ---------------------------------------------------------------------------
// Pictures


/** Keep a picture in the project. Returns its id. The same picture twice is kept once. */
export function addAsset(project: Project, asset: Asset): string {
  project.assets ??= {};
  for (const [id, a] of Object.entries(project.assets)) if (a.data === asset.data) return id;
  const id = newId("a");
  project.assets[id] = { ...asset };
  return id;
}

/** Put a picture on a sheet, `width` grid units wide (its height follows its shape). */
export function addImage(project: Project, pageId: string, assetId: string, pos: Vec, width = 40): Element {
  const a = project.assets?.[assetId];
  if (!a) throw new OpError("That picture isn't in the project");
  const w = Math.max(2, Math.round(width));
  const h = Math.max(2, Math.min(120, Math.round((w * a.h) / Math.max(1, a.w))));
  return addElement(project, pageId, "image", pos, { params: { asset: assetId, w, h } });
}

/** The title block logo; null takes it away. */
export function setLogo(project: Project, assetId: string | null): void {
  if (assetId && !project.assets?.[assetId]) throw new OpError("That picture isn't in the project");
  if (assetId) project.logo = assetId;
  else delete project.logo;
  pruneAssets(project);
}

/** Drop pictures nothing uses any more, so the file doesn't carry them. */
export function pruneAssets(project: Project): void {
  if (!project.assets) return;
  const used = new Set<string>(project.logo ? [project.logo] : []);
  for (const pg of project.pages) for (const el of pg.elements) if (el.symbol === "image") used.add(String(el.params.asset ?? ""));
  for (const t of project.templates) for (const el of t.elements) if (el.symbol === "image") used.add(String(el.params.asset ?? ""));
  for (const id of Object.keys(project.assets)) if (!used.has(id)) delete project.assets[id];
}

export interface ElementPatch {
  tag?: string;
  label?: string;
  zone?: Element["zone"];
  rot?: Rotation;
  params?: Record<string, ParamValue>;
  /** Move its label block by this much from its place; null puts it back (v0.4.x T14). */
  labelAt?: Vec | null;
  /** The rating's place (v0.8 E40); null puts it back. */
  ratingAt?: Vec | null;
  tagAt?: Vec | null;
  /** Move a rail's or block's name at one end by this much from its place; null puts it back (v0.7 E13). */
  nameAt?: { end: "left" | "right"; at: Vec | null };
  /** Slide a rail's colour code at one end along it by this much from its place; null or 0 puts it back (v0.8 E155). */
  codeAt?: { end: "left" | "right"; at: number | null };
}

/** A legend written as words ("HAND OFF AUTO", "1  2") as position names, when there's one word per position. */
function legendToPositions(legend: string, three: boolean): Record<string, string> {
  const w = legend.trim().split(/\s+/).filter(Boolean);
  if (three && w.length === 3) return { pos1: w[0]!, pos0: w[1]!, pos2: w[2]! };
  if (!three && w.length === 2) return { pos0: w[0]!, pos1: w[1]! };
  return {};
}

/** The width a label written on several lines wraps at to keep those lines: its widest line, in whole units. */
export function labelWidthFor(label: string, project?: Pick<Project, "plant" | "project" | "pages" | "revisions">): number {
  const lines = (project ? resolveFields(label, project as Project) : label).split("\n");
  // Measured at 2.5 mm, as it was before tags went to 2.3 (v0.8 E153): a label's wrap doesn't change with the tags.
  return Math.ceil(Math.max(...lines.map((l) => textWidth(l.trim(), textUnits("note")))) + 0.5);
}

/**
 * A part's settings set here taken off (v0.9 E437, *Reset*): each back to its kind's default or what it follows, as if
 * never set; anything that hangs on a setting (a rail's wires' colour, a terminal's block) follows as a change would.
 */
export function clearParams(project: Project, pageId: string, id: string, keys: string[]): void {
  const el = getPage(project, pageId).elements.find((e) => e.id === id);
  if (!el) throw new OpError("Not found");
  // Set to its default first, so what follows a change (a terminal taken off with its wires, a block refitted) follows.
  const def = getSymbol(el.symbol);
  const dflt: Record<string, ParamValue> = {};
  for (const k of keys) {
    const p = def?.params.find((x) => x.key === k);
    if (p && p.default !== undefined && el.params[k] !== undefined) dflt[k] = p.default;
  }
  if (Object.keys(dflt).length) updateElement(project, pageId, id, { params: dflt });
  for (const k of keys) delete el.params[k];
}

export function updateElement(project: Project, pageId: string, id: string, patch: ElementPatch): void {
  const el = getElement(getPage(project, pageId), id);
  // Capitals and hyphens (v0.9 E301): a tag written in by MCP or a file, as a part's is never typed (E288).
  if (patch.tag !== undefined) el.tag = tagForm(patch.tag);
  // A label is one line, wrapped by its width (v0.2.1 note 18); Text keeps its lines.
  if (patch.label !== undefined) el.label = el.symbol === "text" ? patch.label : patch.label.replace(/\s*\n\s*/g, " ");
  if (patch.zone !== undefined) el.zone = patch.zone;
  // Only as a part turns (v0.6 E5): one that doesn't stays as it's drawn.
  if (patch.rot !== undefined) el.rot = allowedRotation(el.symbol, patch.rot);
  // Kept to the hundredth: the drag goes anywhere, or in half units with Ctrl held, and that's what stays (v0.8 E37, E42).
  const hundredth = (v: number) => Math.round(v * 100) / 100;
  if (patch.labelAt !== undefined) {
    if (patch.labelAt && (patch.labelAt[0] || patch.labelAt[1])) el.labelAt = [hundredth(patch.labelAt[0]), hundredth(patch.labelAt[1])];
    else delete el.labelAt;
  }
  if (patch.ratingAt !== undefined) {
    if (patch.ratingAt && (patch.ratingAt[0] || patch.ratingAt[1])) el.ratingAt = [hundredth(patch.ratingAt[0]), hundredth(patch.ratingAt[1])];
    else delete el.ratingAt;
  }
  // A coil's tag, by itself (v0.8 E136).
  if (patch.tagAt !== undefined) {
    if (patch.tagAt && (patch.tagAt[0] || patch.tagAt[1])) el.tagAt = [hundredth(patch.tagAt[0]), hundredth(patch.tagAt[1])];
    else delete el.tagAt;
  }
  if (patch.nameAt !== undefined && isBar(el)) {
    const { end, at } = patch.nameAt;
    const names = { ...el.namesAt };
    if (at && (at[0] || at[1])) names[end] = [hundredth(at[0]), hundredth(at[1])];
    else delete names[end];
    if (names.left || names.right) el.namesAt = names;
    else delete el.namesAt;
  }
  if (patch.codeAt !== undefined && isBar(el)) {
    const { end, at } = patch.codeAt;
    const codes = { ...el.codesAt };
    if (at) codes[end] = hundredth(at);
    else delete codes[end];
    if (codes.left !== undefined || codes.right !== undefined) el.codesAt = codes;
    else delete el.codesAt;
  }
  const wasColour = isBar(el) ? barColour(project, el) : "";
  // As it was, to carry its wires to the terminals now in the same places (v0.8 E366).
  const before: Element | null = patch.params ? { ...el, params: { ...el.params } } : null;
  if (patch.params) el.params = normaliseParams(el.symbol, { ...el.params, ...patch.params });
  // An isolator's poles or function set: its poles kept for its function, for the next (v0.9 E602).
  if (patch.params && ("poles" in patch.params || "function" in patch.params)) rememberPoles(project, el);
  // What a socket outlet allows for goes with its rating till it's typed (v0.9 E219).
  if (patch.params && before && isSocket(el)) Object.assign(el.params, socketFollows(before, el, patch.params));
  if (patch.params) pickedSupply(project, el);
  // A block or rail given a colour, or a distribution: its wires with none take it, and its *Auto* wires follow (v0.6 E4, v0.8 E92).
  if (isBar(el) && patch.params && ("colour" in patch.params || "dist" in patch.params) && barColour(project, el) !== wasColour) refollow(project, { bars: [el.id] }, wasColour);
  // A strip set by hand wins over one Renumber gave it by section (v0.4.x T4).
  if (el.symbol === "terminal" && patch.params && "strip" in patch.params) delete el.params.stripAuto;
  // A terminal's number changed: the block fits its numbers at once, not at the next route (F8).
  if (el.symbol === "terminal") fitBlock(getPage(project, pageId));
  // A linked arrow's partner is always the other way round: one source, one destination.
  if (el.symbol === "link" && patch.params && "source" in patch.params) {
    for (const other of el.links) {
      const o = project.pages.flatMap((p) => p.elements).find((e) => e.id === other);
      if (o) o.params.source = el.params.source === false;
    }
  }
  // A change that takes a terminal off the part takes the wires on it with it (v0.8 E76), as an
  // unticked view terminal's go (DR-65): poles, a contact's kind, a lamp's test terminal and the like.
  if (patch.params) {
    const page = getPage(project, pageId);
    // An earth block is a case apart (v0.6 E2): a wired terminal is never dropped, its count kept up to it.
    if (el.symbol === "connector-block") {
      const wired = page.segments.flatMap((s) => [s.from, s.to]).filter((r) => r[0] === el.id).map((r) => Number(r[1])).filter((n) => Number.isInteger(n));
      const top = Math.max(0, ...wired);
      if (top > (typeof el.params.terminals === "number" ? el.params.terminals : 2)) el.params = normaliseParams(el.symbol, { ...el.params, terminals: top });
    }
    // A setting that renames its terminals without moving them (NO to NC, a pole's kind, changeover) keeps each wire
    // on the terminal now in the same place; one whose terminal is gone is left with a free end where it was, a link
    // end, not deleted (v0.8 E366, E367). A wire's number, colour and route are untouched; Renumber isn't run.
    // Every wire on it is carried by place: to the terminal now where its own was, else by its name where that's
    // still there, else left with a free end where it was (a terminal moved, like a changeover's 14, follows its place).
    const names = new Set(terminalNames(el));
    let moved = false;
    if (before) {
      for (const sg of page.segments) {
        for (const end of ["from", "to"] as const) {
          const [id, name] = sg[end];
          if (id !== el.id) continue;
          const at = terminalPoint(before, name);
          // A socket outlet given other *Phases* (v0.9 E217): its N and its E are the same terminals further along.
          const same = isSocket(el) ? socketSame(el, name) : undefined;
          const here = same ?? (at && !isSocket(el) ? terminalNames(el).find((t) => {
            const q = terminalPoint(el, t);
            return !!q && q[0] === at[0] && q[1] === at[1];
          }) : undefined);
          if (here) {
            if (here !== name) {
              sg[end] = [el.id, here];
              moved = true;
            }
          } else if (!names.has(name) && at) {
            const free = addElement(project, pageId, "link", at);
            const q = terminalPoint(free, "1");
            if (q) free.pos = [free.pos[0] + at[0] - q[0], free.pos[1] + at[1] - q[1]];
            sg[end] = [free.id, "1"];
            moved = true;
          }
        }
      }
    }
    // Any still on a terminal it hasn't got, its place unknown, goes as before (E76).
    const stray = new Set(wiresOffPart(page, el).map((sg) => sg.id));
    if (stray.size) page.segments = page.segments.filter((sg) => !stray.has(sg.id));
    if (moved || stray.size) refreshConductors(project);
  }
}

/**
 * What a part's supply says, it doesn't say again (v0.6 E29): a block or rail
 * on a conductor has no name or colour of its own, and an Incoming supply
 * draws the system of the supply it picks.
 */
function pickedSupply(project: Project, el: Element): void {
  if (isBar(el) && typeof el.params.dist === "string" && el.params.dist) {
    delete el.params.name;
    delete el.params.colour;
  }
  if (el.symbol === "supply") {
    const s = typeof el.params.supply === "string" ? project.supplies.find((x) => x.id === el.params.supply) : undefined;
    if (s) el.params.system = s.system;
    else delete el.params.supply;
  }
}

export { duplicateElements } from "./copy";

// ---------------------------------------------------------------------------
// Wires

function getSegment(page: Page, id: string): Segment {
  const seg = page.segments.find((s) => s.id === id);
  if (!seg) throw new OpError(`No wire "${id}" on page ${page.number}`);
  return seg;
}

const sameRef = (a: TerminalRef, b: TerminalRef) => a[0] === b[0] && a[1] === b[1];

/**
 * Wire one terminal to another. The route starts as "auto"; the router
 * fills in its points.
 */
export function connect(project: Project, pageId: string, fromRef: TerminalRef, toRef: TerminalRef): Segment {
  const page = getPage(project, pageId);
  // A plant's terminal can be named by its id where only one shown has it (v0.7 E4); the wire holds its number.
  const from: TerminalRef = [fromRef[0], viewTerminalKey(getElement(page, fromRef[0]), fromRef[1])];
  const to: TerminalRef = [toRef[0], viewTerminalKey(getElement(page, toRef[0]), toRef[1])];
  for (const ref of [from, to]) notGone(project, page, ref);
  mayJoin(page, from, to);
  const seg: Segment = { id: newId("w"), conductor: "", from: [...from], to: [...to], route: "auto", points: [] };
  page.segments.push(seg);
  refreshConductors(project);
  // A new leg is *Auto*: with no colour, it takes what it's connected to, and passes it on (v0.6 E4, v0.8 E92).
  fillColours(project, { legs: [seg.id] });
  return seg;
}

/** No wire starts or ends on a terminal that isn't on its plant or module any more (v0.9 E232). */
function notGone(project: Project, page: Page, [id, t]: TerminalRef): void {
  if (isGone(t)) throw new OpError(goneText(project, getElement(page, id), t));
}

/** What a wire can't join (DR-9): refused where one's drawn, and where one's end is moved (v0.9 E233, `moving`). */
function mayJoin(page: Page, from: TerminalRef, to: TerminalRef, moving?: Segment): void {
  const others = moving ? page.segments.filter((s) => s !== moving) : page.segments;
  for (const ref of [from, to]) {
    const el = getElement(page, ref[0]);
    if (!terminalPoint(el, ref[1])) throw new OpError(`${el.symbol} has no terminal "${ref[1]}"`);
  }
  if (sameRef(from, to)) throw new OpError("Can't wire a terminal to itself");
  // A lamp's test terminal fed from a rail takes no wire (v0.8 E142).
  for (const ref of [from, to]) {
    const el = getElement(page, ref[0]);
    if (el.symbol === "lamp" && ref[1] === "LT" && typeof el.params.testRail === "string" && el.params.testRail) {
      throw new OpError("Its test terminal is fed from a rail by name: set its Test feed to Wired to wire it");
    }
  }
  // A part whose sides are one conductor can be wired across; a plant view never is, its Through points included (v0.7 E26).
  const self = getElement(page, from[0]);
  if (from[0] === to[0] && (!requireSymbol(self.symbol).bridged || self.symbol === "plant-view")) {
    throw new OpError("Can't wire a component across itself");
  }
  if (others.some((s) => (sameRef(s.from, from) && sameRef(s.to, to)) || (sameRef(s.from, to) && sameRef(s.to, from)))) {
    throw new OpError("Those terminals are already wired together");
  }
  // A link end is the end of one wire (A27): a second goes to the wire, as a tee.
  for (const ref of [from, to]) {
    if (getElement(page, ref[0]).symbol === "link" && others.some((s) => s.from[0] === ref[0] || s.to[0] === ref[0])) {
      throw new OpError("A link end is the end of one wire: tee into the wire instead");
    }
  }
}

export function deleteSegments(project: Project, pageId: string, ids: string[]): void {
  const page = getPage(project, pageId);
  const gone = new Set(ids);
  const followers = colourFollowers(project, page.segments.filter((s) => gone.has(s.id)));
  page.segments = page.segments.filter((s) => !gone.has(s.id));
  dropOrphanJunctions(page);
  // A link end at the end of a wire deleted stays, with its name and its partner, to be drawn to again (v0.8 E367).
  refreshConductors(project);
  refillFollowers(project, followers);
}

/** The *Auto* legs that had their colour through legs about to go (v0.8 E92): they follow what's left. */
function colourFollowers(project: Project, going: Segment[]): string[] {
  const out = new Set<string>();
  const ids = new Set(going.map((s) => s.id));
  for (const s of going) if (s.colour) for (const id of connectedOfColour(project, { legs: [s.id] }, s.colour, { only: "auto" })) if (!ids.has(id)) out.add(id);
  return [...out];
}

function refillFollowers(project: Project, ids: string[]): void {
  if (!ids.length) return;
  const set = new Set(ids);
  const left = project.pages.flatMap((pg) => pg.segments).filter((s) => set.has(s.id));
  for (const s of left) delete s.colour;
  fillColours(project, { legs: left.map((s) => s.id) });
}

/**
 * Snap a route's corners to the grid, but leave its ends exactly on their
 * terminals (some sit on half units, e.g. terminal block cells) and keep the
 * runs next to the ends straight.
 */
function snapInside(points: Vec[], a: Vec, b: Vec): Vec[] {
  // Without repeated points or straight-through corners, the runs alternate across and down.
  const pre = simplifyRoute(points.map((p) => [p[0], p[1]] as Vec));
  if (pre.length < 2) return pre;
  const n = pre.length;
  // Ends within half a unit of their terminals are taken as on them.
  const near = (p: Vec, t: Vec) => Math.abs(p[0] - t[0]) <= 0.5 && Math.abs(p[1] - t[1]) <= 0.5;
  const out = pre.map((p, i) => (i === 0 || i === n - 1 ? ([p[0], p[1]] as Vec) : snapVec(p)));
  if (near(out[0]!, a)) out[0] = [a[0], a[1]];
  if (near(out[n - 1]!, b)) out[n - 1] = [b[0], b[1]];
  if (n === 2) return out;
  const vertical = (i: number) => Math.abs(pre[i]![0] - pre[i + 1]![0]) < 1e-6;
  // Square each run off from the start, keeping each corner's other coordinate on the grid…
  for (let i = 0; i < n - 2; i++) {
    if (vertical(i)) out[i + 1]![0] = out[i]![0];
    else out[i + 1]![1] = out[i]![1];
  }
  // …and the last run onto the end terminal.
  if (vertical(n - 2)) out[n - 2]![0] = out[n - 1]![0];
  else out[n - 2]![1] = out[n - 1]![1];
  return out;
}

/** Set a hand-drawn route. Must be square and start and end on the wire's terminals. */
/** A socket whose earth moved to the top (v0.4.x T17) stops being flagged once its earth wire is re-routed. */
function clearSocketFlag(page: Page, segIds: string[]): void {
  for (const sg of page.segments) {
    if (!segIds.includes(sg.id)) continue;
    for (const [id, t] of [sg.from, sg.to]) {
      const el = page.elements.find((e) => e.id === id);
      if (el?.symbol === "socket" && t === "E") delete el.params.eMoved;
    }
  }
}

export function setManualRoute(project: Project, pageId: string, id: string, points: Vec[]): void {
  const page = getPage(project, pageId);
  const seg = getSegment(page, id);
  const a = terminalPoint(getElement(page, seg.from[0]), seg.from[1])!;
  const b = terminalPoint(getElement(page, seg.to[0]), seg.to[1])!;
  const pts = simplifyRoute(snapInside(points, a, b));
  const first = pts[0];
  const last = pts[pts.length - 1];
  if (!first || !last || first[0] !== a[0] || first[1] !== a[1] || last[0] !== b[0] || last[1] !== b[1]) {
    throw new OpError("A wire route must start and end on its terminals");
  }
  if (!isOrthogonal(pts)) throw new OpError("Wire routes must be horizontal and vertical runs");
  seg.points = pts;
  // A straight one laid by hand is kept too (v0.9 E352), straight while its ends stay in line.
  seg.route = "manual";
  clearSocketFlag(getPage(project, pageId), [id]);
}

/** A wire's landing on a rail moved along it with the leg that lands there (E750): its route by hand from then on. */
export function setTapRoute(project: Project, pageId: string, id: string, points: Vec[]): void {
  const page = getPage(project, pageId);
  const seg = getSegment(page, id);
  const t = railTap(page, seg);
  if (!t) return setManualRoute(project, pageId, id, points);
  const p = t.end === "to" ? points[points.length - 1]! : points[0]!;
  const r = t.rail;
  const along = Math.round(r.rot === 0 ? p[0] - r.pos[0] : r.rot === 180 ? r.pos[0] - p[0] : r.rot === 90 ? p[1] - r.pos[1] : r.pos[1] - p[1]);
  if (along < 0 || along > t.len) throw new OpError("That's past the end of its rail");
  seg[t.end][1] = String(along);
  keepTap(page, seg);
  refreshConductors(project);
  setManualRoute(project, pageId, id, points);
}
/** A wire just drawn, or its end just dropped on a rail, by hand: it stays where it was put (E750). */
export function keepLanding(project: Project, pageId: string, id: string): void {
  const page = getPage(project, pageId);
  const seg = page.segments.find((s) => s.id === id);
  if (seg) keepTap(page, seg);
}

/** Hand a wire back to the automatic router. */
export function resetRoute(project: Project, pageId: string, ids: string[]): void {
  const page = getPage(project, pageId);
  for (const id of ids) {
    const seg = getSegment(page, id);
    delete seg.tapBy;
    seg.route = "auto";
    seg.points = [];
  }
  clearSocketFlag(getPage(project, pageId), ids);
}

/**
 * Field or panel wire. `field`: true/false to fix it, null to go back to
 * deciding by the panel boundary. `showNumber` / `showColour`: print the
 * wire's number or colour here (true/false), or null for the usual rule
 * (numbers on panel wires, not field or earth wires; colour on panel wires,
 * not field wires, v0.7 E11).
 */
/**
 * A Wire sizes table's rows added by hand (v0.8 E38): added at the end, a
 * field changed, deleted, or moved up or down one. Printed text only.
 */
export function addWireSizeRow(project: Project, pageId: string, id: string, row: Partial<WireSizeRow> = {}): void {
  const el = wireSizesTable(project, pageId, id);
  el.sizeRows = [...(el.sizeRows ?? []), { name: row.name ?? "", colour: row.colour ? colourCode(row.colour) : "", size: row.size ?? "" }];
}
export function updateWireSizeRow(project: Project, pageId: string, id: string, i: number, patch: Partial<WireSizeRow>): void {
  const r = wireSizesTable(project, pageId, id).sizeRows?.[i];
  if (!r) throw new OpError(`The table has no row ${i + 1}`);
  if (patch.name !== undefined) r.name = patch.name.trim();
  if (patch.colour !== undefined) r.colour = patch.colour.trim() ? colourCode(patch.colour) : "";
  if (patch.size !== undefined) r.size = patch.size.trim();
}
export function deleteWireSizeRow(project: Project, pageId: string, id: string, i: number): void {
  const el = wireSizesTable(project, pageId, id);
  if (!el.sizeRows?.[i]) throw new OpError(`The table has no row ${i + 1}`);
  el.sizeRows.splice(i, 1);
}
export function moveWireSizeRow(project: Project, pageId: string, id: string, i: number, by: -1 | 1): void {
  const rows = wireSizesTable(project, pageId, id).sizeRows ?? [];
  const j = i + by;
  if (!rows[i] || j < 0 || j >= rows.length) return;
  [rows[i], rows[j]] = [rows[j]!, rows[i]!];
}
function wireSizesTable(project: Project, pageId: string, id: string): Element {
  const el = getElement(getPage(project, pageId), id);
  if (el.symbol !== "wiresizes") throw new OpError("That isn't a Wire sizes table");
  return el;
}

/**
 * Slide a wire's label along it (v0.5 A26): number and colour as one, at a
 * fraction 0–1 of its drawn length, kept through re-routing; null puts it back
 * in its usual place.
 */
export function setWireLabelAt(project: Project, pageId: string, id: string, at: number | null): void {
  const seg = getSegment(getPage(project, pageId), id);
  if (at === null) delete seg.labelAt;
  else seg.labelAt = Math.round(Math.max(0, Math.min(1, at)) * 1000) / 1000;
}

/**
 * Slide a wire's colour along it on its own (v0.8 E276): a place apart from its number's, at a fraction 0–1 of its drawn
 * length; null puts it back beside the number.
 */
export function setWireColourAt(project: Project, pageId: string, id: string, at: number | null): void {
  const seg = getSegment(getPage(project, pageId), id);
  if (at === null) delete seg.colourAt;
  else seg.colourAt = Math.round(Math.max(0, Math.min(1, at)) * 1000) / 1000;
}

/** A wire's number and colour both back where they start (v0.8 E276: *Reset* puts both back). */
export function resetWireTexts(project: Project, pageId: string, id: string): void {
  const seg = getSegment(getPage(project, pageId), id);
  delete seg.labelAt;
  delete seg.colourAt;
}

export function setWireKind(
  project: Project,
  pageId: string,
  ids: string[],
  opts: { field?: boolean | null; showNumber?: boolean | null; showColour?: boolean | null; showSize?: boolean | null; numberWay?: "across" | "along" | null },
): void {
  const page = getPage(project, pageId);
  for (const id of ids) {
    const seg = getSegment(page, id);
    // How its number reads beside an upright run (v0.8 E238): *Auto* is unset.
    if (opts.numberWay === null) delete seg.numberWay;
    else if (opts.numberWay !== undefined) seg.numberWay = opts.numberWay;
    if (opts.field === null) delete seg.field;
    else if (opts.field !== undefined) seg.field = opts.field;
    if (opts.showNumber === null) delete seg.showNumber;
    else if (opts.showNumber !== undefined) seg.showNumber = opts.showNumber;
    if (opts.showSize === null) delete seg.showSize;
    else if (opts.showSize !== undefined) seg.showSize = opts.showSize;
    if (opts.showColour === null) delete seg.showColour;
    else if (opts.showColour !== undefined) seg.showColour = opts.showColour;
  }
  // Its kind changed, *Auto* does its job: a field wire's is none, a panel wire's what it's connected to.
  // A colour set by hand stays either way (v0.8 E92; E68's and E82's refill as *Auto*).
  if (opts.field !== undefined)
    for (const id of ids) {
      const seg = getSegment(page, id);
      if (!seg.colourSet && isFieldWire(page, seg)) delete seg.colour;
    }
  if (opts.field === false || opts.field === null) fillColours(project, { legs: ids });
}

/**
 * Tee into a wire: put a junction at `at` (a grid point on the wire) and
 * split the wire there. Returns the junction element.
 */
export function splitSegment(project: Project, pageId: string, id: string, at: Vec): Element {
  const page = getPage(project, pageId);
  const seg = getSegment(page, id);
  const pts = routeOf(page, seg);
  // Kept where it's on the wire though off the whole-unit grid (v0.8 E163): a leg set at a half unit is joined there.
  const onIt = (q: Vec) => pts.some((a, i) => i < pts.length - 1 && ((a[0] === pts[i + 1]![0] && q[0] === a[0] && Math.min(a[1], pts[i + 1]![1]) <= q[1] && q[1] <= Math.max(a[1], pts[i + 1]![1])) || (a[1] === pts[i + 1]![1] && q[1] === a[1] && Math.min(a[0], pts[i + 1]![0]) <= q[0] && q[0] <= Math.max(a[0], pts[i + 1]![0]))));
  const p = onIt(at) ? ([at[0], at[1]] as Vec) : snapVec(at);
  let leg = -1;
  for (let i = 0; i < pts.length - 1 && leg < 0; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const within = (v: number, lo: number, hi: number) => v >= Math.min(lo, hi) && v <= Math.max(lo, hi);
    if ((a[0] === b[0] && p[0] === a[0] && within(p[1], a[1], b[1])) || (a[1] === b[1] && p[1] === a[1] && within(p[0], a[0], b[0]))) {
      leg = i;
    }
  }
  if (leg < 0) throw new OpError("That point isn't on the wire");
  const ends = [pts[0]!, pts[pts.length - 1]!];
  if (ends.some((e) => e[0] === p[0] && e[1] === p[1])) throw new OpError("Tee into the wire away from its terminals");

  const junction: Element = {
    id: newId("e"),
    symbol: "junction",
    tag: "",
    label: "",
    pos: p,
    rot: 0,
    zone: "internal",
    params: {},
    links: [],
  };
  page.elements.push(junction);
  const first: Segment = {
    id: newId("w"),
    conductor: seg.conductor,
    from: seg.from,
    to: [junction.id, "j"],
    route: seg.route,
    points: seg.route === "manual" ? simplifyRoute([...pts.slice(0, leg + 1), p]) : [],
    // A tee leaves both halves the colour the wire had, set by hand or *Auto* (v0.6 E4, v0.8 E92), and its size and cable.
    ...(seg.colour ? { colour: seg.colour } : {}),
    ...(seg.colourSet ? { colourSet: true } : {}),
    ...(seg.showColour === false ? { showColour: false } : {}),
    ...ownOf(seg),
  };
  const second: Segment = {
    id: newId("w"),
    conductor: seg.conductor,
    from: [junction.id, "j"],
    to: seg.to,
    route: seg.route,
    points: seg.route === "manual" ? simplifyRoute([p, ...pts.slice(leg + 1)]) : [],
    ...(seg.colour ? { colour: seg.colour } : {}),
    ...(seg.colourSet ? { colourSet: true } : {}),
    ...(seg.showColour === false ? { showColour: false } : {}),
    ...ownOf(seg),
  };
  for (const s of [first, second]) if (s.route === "manual" && s.points.length < 3) s.route = "auto";
  page.segments.splice(page.segments.indexOf(seg), 1, first, second);
  refreshConductors(project);
  return junction;
}

/** A leg's own size and cable, for what it's cut into (v0.9 E928): each piece is the wire it was. */
const ownOf = (seg: Segment): Pick<Segment, "ownSize" | "ownCable"> => ({ ...(seg.ownSize ? { ownSize: seg.ownSize } : {}), ...(seg.ownCable ? { ownCable: seg.ownCable } : {}) });

/**
 * Where a part dropped on a wire cuts into it (v0.9 E393): the wire, and the two of the part's terminals on its run,
 * named in the order the wire reaches them from its `from` end, with how far along it each is.
 */
export interface CutIn {
  seg: string;
  first: string;
  second: string;
  along: [number, number];
}

/** How far along a route a point is, where it's on one of the route's legs; null where it isn't on the route. */
function alongRoute(pts: Vec[], q: Vec): number | null {
  let s = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const len = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
    const within = (v: number, lo: number, hi: number) => v >= Math.min(lo, hi) - 1e-9 && v <= Math.max(lo, hi) + 1e-9;
    if ((a[0] === b[0] && Math.abs(q[0] - a[0]) < 1e-9 && within(q[1], a[1], b[1])) || (a[1] === b[1] && Math.abs(q[1] - a[1]) < 1e-9 && within(q[0], a[0], b[0]))) {
      return s + Math.abs(q[0] - a[0]) + Math.abs(q[1] - a[1]);
    }
    s += len;
  }
  return null;
}

/** The parts a wire is never cut by (v0.9 E393): a bar, a junction, a link's end, a plant or module view, a block. */
const NOT_CUT = new Set(["junction", "link", "plant-view", "run", "sitelan"]);

/**
 * Where a part (`el`, placed or carried) would cut into a wire on `page` (v0.9 E393), or null: two of its terminals on
 * one wire's run, away from the wire's ends. Where more than two are on it, the first and last along it; where two
 * wires take it, the first on the sheet. The route is the wire's as it is, before the part's placing reroutes it.
 */
export function cutFor(page: Page, el: Element | undefined): CutIn | null {
  if (!el || NOT_CUT.has(el.symbol) || isBar(el)) return null;
  const names = requireSymbol(el.symbol)
    .draw(el)
    .terminals.map((t) => t.name)
    .filter((n) => !isGone(n));
  if (names.length < 2) return null;
  const at = names.map((n) => ({ n, q: terminalPoint(el, n) })).filter((x): x is { n: string; q: Vec } => !!x.q);
  for (const seg of page.segments) {
    if (seg.from[0] === el.id || seg.to[0] === el.id) continue;
    const pts = routeOf(page, seg);
    if (pts.length < 2) continue;
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) total += Math.abs(pts[i + 1]![0] - pts[i]![0]) + Math.abs(pts[i + 1]![1] - pts[i]![1]);
    const on = at
      .map((x) => ({ ...x, s: alongRoute(pts, x.q) }))
      .filter((x): x is { n: string; q: Vec; s: number } => x.s !== null && x.s > 1e-9 && x.s < total - 1e-9)
      .sort((a, b) => a.s - b.s);
    if (on.length < 2 || on[0]!.s === on.at(-1)!.s) continue;
    return { seg: seg.id, first: on[0]!.n, second: on.at(-1)!.n, along: [on[0]!.s, on.at(-1)!.s] };
  }
  return null;
}

/** The piece of a route between two distances along it (v0.9 E393: the piece a cut takes out, shown while carried). */
export function routeBetween(pts: Vec[], from: number, to: number): Vec[] {
  const out: Vec[] = [];
  let s = 0;
  const at = (a: Vec, b: Vec, d: number): Vec => [a[0] + Math.sign(b[0] - a[0]) * d, a[1] + Math.sign(b[1] - a[1]) * d];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const len = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
    if (s + len >= from && s <= to) {
      if (!out.length) out.push(at(a, b, Math.max(0, from - s)));
      out.push(s + len <= to ? b : at(a, b, to - s));
    }
    s += len;
  }
  return out;
}

/**
 * Cut a part into a wire (v0.9 E393), as `cutFor` found it: the wire split where the part lands, its two ends joined to
 * those terminals, and the piece between them gone. The wire's number stays on the piece it's printed on (where it's
 * been slid to, or the middle of its longest leg); the other piece is numbered as a new wire is; a locked number stays
 * locked on its piece. Where the wire was a leg of a larger one, its number stays with the rest of it (as a wire's end
 * moved leaves it, v0.9 E233). Both pieces keep its colour, as a tee leaves them.
 */
export function cutIntoWire(project: Project, pageId: string, elId: string, cut: CutIn): Segment[] {
  const page = getPage(project, pageId);
  const seg = getSegment(page, cut.seg);
  const el = getElement(page, elId);
  const pts = routeOf(page, seg);
  const [s1, s2] = cut.along;
  const a = terminalPoint(el, cut.first);
  const b = terminalPoint(el, cut.second);
  if (!a || !b) throw new OpError("That part has no such terminals");
  /** The route up to (or from) a distance along it, ending (or starting) at `q`. */
  const upTo = (to: number, q: Vec): Vec[] => {
    const out: Vec[] = [pts[0]!];
    let s = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.abs(pts[i + 1]![0] - pts[i]![0]) + Math.abs(pts[i + 1]![1] - pts[i]![1]);
      if (s + len >= to) break;
      out.push(pts[i + 1]!);
      s += len;
    }
    out.push(q);
    return simplifyRoute(out);
  };
  const fromOn = (from: number, q: Vec): Vec[] => {
    const out: Vec[] = [q];
    let s = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.abs(pts[i + 1]![0] - pts[i]![0]) + Math.abs(pts[i + 1]![1] - pts[i]![1]);
      s += len;
      if (s > from) out.push(pts[i + 1]!);
    }
    return simplifyRoute(out);
  };
  const keep = {
    ...(seg.colour ? { colour: seg.colour } : {}),
    ...(seg.colourSet ? { colourSet: true } : {}),
    ...(seg.showColour === false ? { showColour: false } : {}),
    ...(seg.field !== undefined ? { field: seg.field } : {}),
    ...(seg.showNumber !== undefined ? { showNumber: seg.showNumber } : {}),
    ...ownOf(seg),
  };
  const first: Segment = { id: newId("w"), conductor: seg.conductor, from: seg.from, to: [el.id, cut.first], route: seg.route, points: seg.route === "manual" ? upTo(s1, a) : [], ...keep };
  const second: Segment = { id: newId("w"), conductor: "", from: [el.id, cut.second], to: seg.to, route: seg.route, points: seg.route === "manual" ? fromOn(s2, b) : [], ...keep };
  for (const x of [first, second]) if (x.route === "manual" && x.points.length < 2) x.route = "auto";
  // Neither end may be one a wire can't take (DR-9), as a wire drawn to it.
  mayJoin(page, first.from, first.to, seg);
  mayJoin(page, second.from, second.to, seg);
  // Where its number is printed: slid there, or the middle of its longest leg.
  let total = 0;
  let longest = { at: 0, len: -1 };
  for (let i = 0; i < pts.length - 1; i++) {
    const len = Math.abs(pts[i + 1]![0] - pts[i]![0]) + Math.abs(pts[i + 1]![1] - pts[i]![1]);
    if (len > longest.len) longest = { at: total + len / 2, len };
    total += len;
  }
  const printed = seg.labelAt !== undefined ? seg.labelAt * total : longest.at;
  const kept = printed <= s1 ? first : printed >= s2 ? second : printed - s1 <= s2 - printed ? first : second;
  const was = project.conductors.find((c) => c.id === seg.conductor);
  page.segments.splice(page.segments.indexOf(seg), 1, first, second);
  refreshConductors(project, was ? { wire: kept.id, was: clone(was) } : undefined);
  // A size set by hand stays where it was set, and the piece past the part takes it from there (v0.9 E921).
  if (seg.ownSize) {
    const has = wireSizes(project);
    for (const x of [first, second]) {
      const w = has.get(x.id);
      if (w?.own && w.size === w.instead) for (const l of lengthOf(project, x.id)!.legs) delete l.seg.ownSize;
    }
  }
  return [first, second];
}

/**
 * Junctions left with fewer than three wires aren't junctions any more:
 * with two, join the wires back into one; with none or one, remove it.
 */
export function dropOrphanJunctions(page: Page): void {
  for (const j of page.elements.filter((e) => e.symbol === "junction")) {
    const attached = page.segments.filter((s) => s.from[0] === j.id || s.to[0] === j.id);
    if (attached.length >= 3) continue;
    page.elements = page.elements.filter((e) => e.id !== j.id);
    page.segments = page.segments.filter((s) => !attached.includes(s));
    if (attached.length === 2) {
      const [a, b] = attached as [Segment, Segment];
      const farA = a.from[0] === j.id ? a.to : a.from;
      const farB = b.from[0] === j.id ? b.to : b.from;
      if (!sameRef(farA, farB)) {
        // Joined back into one, it keeps a colour set by hand on the first; else it's *Auto* (v0.8 E92). Its size is both's.
        page.segments.push({ id: a.id, conductor: a.conductor, from: farA, to: farB, route: "auto", points: [], ...(a.colourSet ? { colourSet: true, ...(a.colour ? { colour: a.colour } : {}) } : {}), ...ownOf(b), ...ownOf(a) });
      }
    }
  }
}

/** A link end left with no wire goes too (A27) when a part is deleted; a wire deleted leaves it (v0.8 E367). */
function dropOrphanLinkEnds(project: Project, page: Page): void {
  const gone = new Set(page.elements.filter((e) => e.symbol === "link" && !page.segments.some((s) => s.from[0] === e.id || s.to[0] === e.id)).map((e) => e.id));
  if (!gone.size) return;
  page.elements = page.elements.filter((e) => !gone.has(e.id));
  for (const pg of project.pages) for (const el of pg.elements) el.links = el.links.filter((l) => !gone.has(l));
}

/**
 * One end of a wire being drawn: a terminal, a point on an existing wire, or
 * bare paper, where the wire ends in a link end (A27). A free end may be linked
 * at once to another link end, and given a label.
 */
export type WireEnd = { terminal: TerminalRef } | { wire: string; at: Vec } | { free: Vec; linkTo?: string; label?: string };

function segmentAt(page: Page, at: Vec, prefer: string): Segment | undefined {
  const onRoute = (s: Segment) => {
    const pts = routeOf(page, s);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i]!;
      const b = pts[i + 1]!;
      const within = (v: number, lo: number, hi: number) => v >= Math.min(lo, hi) && v <= Math.max(lo, hi);
      if ((a[0] === b[0] && at[0] === a[0] && within(at[1], a[1], b[1])) || (a[1] === b[1] && at[1] === a[1] && within(at[0], a[0], b[0]))) {
        return true;
      }
    }
    return false;
  };
  const preferred = page.segments.find((s) => s.id === prefer);
  if (preferred && onRoute(preferred)) return preferred;
  return page.segments.find(onRoute);
}

/** Where a wire's end dropped on another wire joins it: the tee there, made if there's none. */
function teeAt(project: Project, page: Page, end: { wire: string; at: Vec }): TerminalRef {
  // On the wire named, where the pointer said (v0.8 E163): its nearest point on that wire's own route, which may be
  // off the whole-unit grid (a leg fanned or set between two parts at a half unit). Snapping it first moved it off
  // the wire, refused or, with another wire there, joined to that one.
  const named = page.segments.find((s) => s.id === end.wire);
  const near = named ? nearestPointOnRoute(snapVec(end.at), routeOf(page, named)) ?? nearestPointOnRoute(end.at, routeOf(page, named)) : null;
  const onNamed = near && Math.abs(near[0] - end.at[0]) + Math.abs(near[1] - end.at[1]) <= 1 ? near : null;
  const at = onNamed ?? snapVec(end.at);
  const existing = page.elements.find((e) => e.symbol === "junction" && e.pos[0] === at[0] && e.pos[1] === at[1]);
  if (existing) return [existing.id, "j"];
  const seg = segmentAt(page, at, end.wire);
  if (!seg) throw new OpError("That point isn't on a wire");
  return [splitSegment(project, page.id, seg.id, at).id, "j"];
}

/**
 * A wire's end picked up and dropped somewhere else (v0.9 E233): on another terminal, on a wire, where it tees in, or on
 * bare paper, where it's left loose in a link end. It's the same wire: its number, its size, its cable and a colour set
 * by hand are kept, and one it takes from its supply is worked out again. What a drawn wire can't join, it can't. A
 * link end it was on goes, unless it's linked with another sheet's, which would break the pair: that's refused.
 */
export function moveWireEnd(project: Project, pageId: string, id: string, end: "from" | "to", to: WireEnd): void {
  const page = getPage(project, pageId);
  const seg = getSegment(page, id);
  const left: TerminalRef = [...seg[end]];
  const other = seg[end === "from" ? "to" : "from"];
  const loose = page.elements.find((e) => e.id === left[0] && e.symbol === "link");
  const was = terminalPoint(getElement(page, left[0]), left[1]);
  if ("free" in to) {
    const at = clampToArea(snapVec(to.free));
    // Loose already: its link end moves there, its name and its partner with it.
    if (loose) return moveElements(project, pageId, [loose.id], was ? [at[0] - was[0], at[1] - was[1]] : [0, 0]);
  }
  if ("terminal" in to && sameRef([to.terminal[0], viewTerminalKey(getElement(page, to.terminal[0]), to.terminal[1])], left)) return;
  if (loose?.links.length) throw new OpError("This end carries on to another sheet: set its Continues at to Not linked to join it here");
  if ("wire" in to && to.wire === id) throw new OpError("A wire can't end on itself");
  const conductor = project.conductors.find((c) => c.id === seg.conductor);
  const followers = colourFollowers(project, [seg]);
  let ref: TerminalRef;
  if ("terminal" in to) ref = [to.terminal[0], viewTerminalKey(getElement(page, to.terminal[0]), to.terminal[1])];
  else if ("wire" in to) ref = teeAt(project, page, to);
  else {
    const at = clampToArea(snapVec(to.free));
    ref = [addElement(project, pageId, "link", at, { rot: linkEndTurn(at, terminalPoint(getElement(page, other[0]), other[1]) ?? at), params: { source: true }, label: to.label ?? "" }).id, "1"];
  }
  notGone(project, page, ref);
  // Teed into at the tee it's on already.
  if (sameRef(ref, left)) return;
  if (!page.segments.includes(seg)) throw new OpError("A wire can't end on itself");
  mayJoin(page, end === "from" ? ref : other, end === "from" ? other : ref, seg);
  seg[end] = [...ref];
  const now = terminalPoint(getElement(page, ref[0]), ref[1]);
  // Joined where it lay, it's drawn as it was.
  if (!was || !now || was[0] !== now[0] || was[1] !== now[1]) Object.assign(seg, { route: "auto", points: [] });
  if (loose) page.elements = page.elements.filter((e) => e !== loose);
  dropOrphanJunctions(page);
  refreshConductors(project, conductor && { wire: id, was: conductor });
  refillFollowers(project, [...followers, ...(seg.colourSet ? [] : [id])]);
}

/** Draw a wire between two ends, teeing into existing wires where an end is on one. */
export function wire(project: Project, pageId: string, a: WireEnd, b: WireEnd): Segment {
  const page = getPage(project, pageId);
  if ("free" in a && "free" in b) throw new OpError("Finish the wire on a terminal or another wire");
  // Bare paper at one end: a link end there (design-wire-labels-and-links §3). Drawn out to
  // it, it's a source; drawn from it, a destination. It points along the wire.
  let made: { el: Element; end: Extract<WireEnd, { free: Vec }> } | null = null;
  const resolve = (end: WireEnd): TerminalRef => {
    if ("terminal" in end) return end.terminal;
    if ("free" in end) {
      const at = clampToArea(snapVec(end.free));
      const other = end === a ? b : a;
      const there = "terminal" in other ? terminalPoint(getElement(page, other.terminal[0]), other.terminal[1]) : "wire" in other ? snapVec(other.at) : null;
      const el = addElement(project, pageId, "link", at, { rot: linkEndTurn(at, there ?? at), params: { source: end === b }, label: end.label ?? "" });
      made = { el, end };
      return [el.id, "1"];
    }
    return teeAt(project, page, end);
  };
  const from = resolve(a);
  const to = resolve(b);
  const seg = connect(project, pageId, from, to);
  const m = made as { el: Element; end: Extract<WireEnd, { free: Vec }> } | null;
  if (m?.end.linkTo) {
    // Carried on in one move from a source (Link…): already linked, the arriving end of the pair.
    if (m.el.params.source !== false) throw new OpError("A wire carried on from a link end starts here and goes to a terminal");
    linkFromSource(project, m.end.linkTo, m.el.id);
  }
  return seg;
}

// ---------------------------------------------------------------------------
// Pages

/** Sheets first, then the panel's surfaces (v0.9 E1), each in their order; numbered by place. */
function renumberPages(project: Project): void {
  project.pages = [...project.pages.filter((p) => !p.surface), ...project.pages.filter((p) => p.surface)];
  let moved = false;
  project.pages.forEach((p, i) => {
    if (p.number && p.number !== i + 1) moved = true;
    p.number = i + 1;
  });
  if (moved) titleModuleViews(project);
}
/**
 * Each module view's title, kept on it: *A16-7 (17-7) · Module 3 · UIO-16 · part of A15-21, …*. Brought up to date after
 * every change (v0.9 E830), as it says what's kept elsewhere: where its other views are, its place on the rail, its
 * controller and its device's part. A sheet put in, a view moved, a spare slot added or a part number typed left it as it was.
 */
export function titleModuleViews(project: Project): void {
  const modules = new Set(project.plant.filter((p) => p.module).map((p) => p.id));
  if (!modules.size) return;
  const views = project.pages.flatMap((page) => page.elements.filter((el) => el.symbol === "plant-view" && modules.has(String(el.params.plant))));
  if (!views.length) return;
  const titles = withElementIndex(project, () => views.map((el) => moduleTitle(project, el)));
  views.forEach((el, i) => el.params.ptitle !== titles[i] && (el.params.ptitle = titles[i]!));
}

/** Add a blank sheet after `afterId` (or at the end of the sheets: after a surface, the last sheet, v0.9 E1). */
export function addPage(project: Project, title = "", afterId?: string): Page {
  const page: Page = { id: newId("pg"), number: 0, title, boundaryY: null, sections: [], elements: [], segments: [] };
  const at = afterId ? project.pages.find((p) => p.id === afterId) : undefined;
  const i = at && !at.surface ? project.pages.indexOf(at) + 1 : sheetCount(project);
  project.pages.splice(i, 0, page);
  renumberPages(project);
  return page;
}

export function deletePage(project: Project, pageId: string): void {
  getPage(project, pageId);
  if (!project.pages.find((p) => p.id === pageId)!.surface && sheetCount(project) === 1) throw new OpError("A project needs at least one sheet");
  const gone = project.pages.find((p) => p.id === pageId)!;
  // A panel always has its door, its door's inside, its sides, its backplate, its top and its bottom (v0.9 E85).
  if (gone.surface && project.panel) throw new OpError(`${gone.title || "That surface"} is part of the panel: it's always there. Doors, backplates and internal walls are set out in the Panel window`);
  project.pages = project.pages.filter((p) => p.id !== pageId);
  // Door views of a door that's gone: a front keeps its place as a door of its own; a back is left for Check to flag.
  for (const p of project.pages) {
    if (p.ga?.of !== pageId) continue;
    if (p.ga.view === "door-front") {
      delete p.ga.of;
      delete p.ga.leaf;
    }
  }
  detachDims(project, new Set((gone.gaItems ?? []).map((it) => it.id)));
  // What was tied to a part on it, a contact to its coil, a link end to its other, is tied to nothing (v0.9 E829), as where
  // the part's deleted itself: it stayed tied to one that isn't there, so it couldn't be joined up again or tagged.
  const parts = new Set(gone.elements.map((e) => e.id));
  for (const pg of project.pages) for (const el of pg.elements) if (el.links.some((l) => parts.has(l))) el.links = el.links.filter((l) => !parts.has(l));
  // A surface gone (v0.9 E1): its views go with it, from every layout sheet.
  if (gone.surface) for (const p of project.pages) if (p.gaItems?.some((it) => it.surface === pageId)) p.gaItems = p.gaItems.filter((it) => it.surface !== pageId);
  renumberPages(project);
  // A module view gone with its sheet: its shared commons go to the view with the next channel on them (v0.8 E85, E94).
  if (gone.elements.some((e) => e.symbol === "plant-view")) syncPlantViews(project);
  refreshConductors(project);
  // A layout sheet gone with views on it: each surface's labels follow its first view now (v0.9 E534).
  syncSurfaceScales(project);
  // A picture only it had goes with it.
  pruneAssets(project);
}

export function renamePage(project: Project, pageId: string, title: string): void {
  getPage(project, pageId).title = title.trim();
}

/**
 * A sheet's type (note 12): a schematic, or a layout sheet (v0.9 E119, in place of a spare sheet and a layout sheet
 * apart): annotations, and views and details of the panel. Its annotations stay; what's drawn, or a view, doesn't.
 */
export function setPageType(project: Project, pageId: string, type: "schematic" | "layout"): void {
  const page = getPage(project, pageId);
  if (page.surface) throw new OpError("The panel's surfaces are what they are");
  if ((page.ga ? "layout" : "schematic") === type) return;
  if (type === "schematic") {
    const n = page.gaItems?.length ?? 0;
    if (n) throw new OpError(`Sheet ${page.number} has ${n} view${n === 1 ? "" : "s"} and details on it: delete them first`);
    delete page.ga;
    delete page.gaItems;
    return;
  }
  const drafted = page.elements.filter((e) => benchOf(e) !== "annotate").length + page.segments.length;
  if (drafted) throw new OpError(`Sheet ${page.number} has ${drafted} drawing items on it: move or delete them first`);
  page.boundaryY = null;
  // Views of the panel's surfaces and details of them (v0.9 E1), in paper mm.
  const s = detailSpace();
  page.ga = { scale: 1, enclosure: { w: Math.round(s.w), h: Math.round(s.h) }, view: "detail" };
  page.gaItems = [];
}

/**
 * Move a page to a new position (0-based) among its own: a sheet among the sheets, a surface among the panel's
 * surfaces (v0.9 E1), counted from the first of them.
 */
export function movePage(project: Project, pageId: string, toIndex: number): void {
  const page = getPage(project, pageId);
  const own = project.pages.filter((p) => p.id !== pageId && !!p.surface === !!page.surface);
  const other = project.pages.filter((p) => !!p.surface !== !!page.surface);
  const i = Math.max(0, Math.min(own.length, Math.round(toIndex)));
  own.splice(i, 0, page);
  project.pages = page.surface ? [...other, ...own] : [...own, ...other];
  renumberPages(project);
  // A surface's first view is in sheet order (v0.9 E534).
  syncSurfaceScales(project);
}

/** Copy a page and everything on it, after the original. Tags are cleared on the copy. */
export function duplicatePage(project: Project, pageId: string, left: PlantItem[] = []): Page {
  const src = getPage(project, pageId);
  const clip = clipOf(project, src, src.elements.map((e) => e.id));
  const copy = addPage(project, src.title ? `${src.title} (copy)` : "", pageId);
  copy.boundaryY = src.boundaryY;
  copy.sections = src.sections.map((sc) => ({ ...sc, id: newId("sec"), rect: [...sc.rect] as Section["rect"] }));
  // Plant and modules drawn already are left out, with their wires (v0.9 E230).
  const put = placeClip(project, copy, clip);
  left.push(...put.left);
  // Its words of a part on it are of the copy's (v0.9 E954).
  for (const at of copy.sections) at.label = remapFields(at.label, { part: put.of });
  copy.title = remapFields(copy.title, { part: put.of });
  return copy;
}

// ---------------------------------------------------------------------------
// Project data and revisions

export function updateProjectInfo(project: Project, patch: Partial<Project["project"]>): void {
  for (const [k, v] of Object.entries(patch)) {
    // The serial is never typed (v0.8 E7): it's made with the project.
    if (k !== "serialNo" && k in project.project && typeof v === "string") (project.project as unknown as Record<string, string>)[k] = v;
  }
}

export function addRevision(project: Project, rev: Partial<Project["revisions"][number]> = {}): void {
  const last = project.revisions[project.revisions.length - 1]?.rev ?? "";
  // A, B, C… or 1, 2, 3… following the last issue.
  const next = /^\d+$/.test(last) ? String(Number(last) + 1) : /^[A-Y]$/.test(last) ? String.fromCharCode(last.charCodeAt(0) + 1) : "A";
  if (rev.status !== undefined && !REVISION_STATUSES.includes(rev.status)) throw new OpError(`A revision's status is one of: ${REVISION_STATUSES.join(", ")}`);
  project.revisions.push({ rev: next, date: "", drawnBy: "", description: "", status: "Provisional", ...rev, clouds: rev.clouds ?? [] });
}

export function updateRevision(project: Project, index: number, patch: Partial<Project["revisions"][number]>): void {
  const r = project.revisions[index];
  if (!r) throw new OpError(`No revision ${index + 1}`);
  // One of five (v0.9 E377): no free text.
  if (patch.status !== undefined && !REVISION_STATUSES.includes(patch.status)) throw new OpError(`A revision's status is one of: ${REVISION_STATUSES.join(", ")}`);
  Object.assign(r, patch);
}

export function deleteRevision(project: Project, index: number): void {
  if (!project.revisions[index]) throw new OpError(`No revision ${index + 1}`);
  project.revisions.splice(index, 1);
}

// ---------------------------------------------------------------------------
// Links (coil ↔ contacts, off-page pairs)

function unlinkAll(project: Project, el: Element, keep: (other: Element) => boolean): void {
  for (const id of [...el.links]) {
    const o = locate(project, id);
    if (o && keep(o.el)) continue;
    el.links = el.links.filter((l) => l !== id);
    if (o) o.el.links = o.el.links.filter((l) => l !== el.id);
  }
}

/** Drive a contact from a coil (or detach it, with null). The contact takes the coil's tag. */
export function linkContact(project: Project, contactId: string, coilId: string | null): void {
  const c = locate(project, contactId);
  if (!c) throw new OpError(`No element "${contactId}"`);
  if (!isSlave(c.el)) throw new OpError("Only contacts can be linked to a coil");
  const was = masterOf(project, c.el)?.el.id;
  unlinkAll(project, c.el, (o) => !isMaster(o));
  // On nothing, it's on no pole.
  if (!coilId) return void (delete c.el.params.pole, delete c.el.params.poleByHand);
  const m = locate(project, coilId);
  if (!m || !isMaster(m.el)) throw new OpError("That isn't a coil or a switch");
  // A contactor's main contacts are its coil's alone; a contact can be a switch's too (v0.8 E363).
  if (isSwitch(m.el) && c.el.symbol !== "contact") throw new OpError("Only a Contact is driven by a switch");
  c.el.links.push(m.el.id);
  if (!m.el.links.includes(c.el.id)) m.el.links.push(c.el.id);
  c.el.tag = "";
  // Its coil works it now, not a quantity (v0.7 E25).
  delete c.el.params.operatedBy;
  // Driven by a selector (v0.8 E363): made in the positions it says, I to start; drawn closed where that's its rest.
  if (m.el.symbol === "selector") setContactMade(project, c.el.id, contactMade(project, c.el));
  else delete c.el.params.made;
  // Its next free pole, there and then (v0.9 E880); the one it was on, where that's its coil already.
  if (was !== coilId || typeof c.el.params.pole !== "number") takePoles(project, [c.el]);
}

/**
 * Put a lamp in a push button (v0.9 E156), or take it out (null): an illuminated push button, its lamp drawn on a rung
 * of its own with the button's tag and device. One lamp a button; a button whose device isn't *Illuminated* takes none.
 * With one that has no device yet, the lamp's own device and tag are kept under it till it has (v0.9 E200).
 * Off the door as a lamp of its own.
 */
export function tieLamp(project: Project, lampId: string, buttonId: string | null): void {
  const l = locate(project, lampId);
  if (l?.el.symbol !== "lamp") throw new OpError("That isn't a lamp");
  if (!buttonId) {
    unlinkAll(project, l.el, () => false);
    syncButtonLamps(project);
    return;
  }
  const b = locate(project, buttonId);
  if (b?.el.symbol !== "pushbutton") throw new OpError("A lamp goes in a push button");
  const tag = displayTag(b.el, project);
  const other = lampIn(project, b.el);
  if (other && other.el.id !== lampId) throw new OpError(`${tag} has a lamp already`);
  const dev = deviceById(project, b.el.device);
  if (dev && !dev.illuminated) throw new OpError(`${tag}'s device, ${dev.name}, isn't Illuminated: tick it in Devices`);
  unlinkAll(project, l.el, () => false);
  l.el.links.push(b.el.id);
  b.el.links.push(l.el.id);
  for (const pg of project.pages) if (pg.gaItems) pg.gaItems = pg.gaItems.filter((it) => !(it.refs?.length === 1 && it.refs[0] === lampId));
  syncButtonLamps(project);
}

/**
 * The positions a contact driven by a selector is made in (v0.8 E363): it's drawn normally closed where that takes in
 * its rest position (0, or 1 on a 4 position), normally open otherwise.
 */
export function setContactMade(project: Project, id: string, made: number[]): void {
  const c = locate(project, id);
  const m = c ? masterOf(project, c.el) : null;
  if (!c || c.el.symbol !== "contact" || m?.el.symbol !== "selector") throw new OpError("That isn't a contact driven by a selector");
  const kept = parseMade(made.join(","), selectorPositions(m.el), []);
  if (!kept.length) throw new OpError("A contact is made in one position at least");
  // NO to NC renames its terminals: its wires stay where they're drawn (E366).
  updateElement(project, c.page.id, id, { params: { made: kept.join(","), contact: kept.includes(0) ? "nc" : "no" } });
}

/** The positions one of a selector's own poles is made in (v0.8 E363). */
export function setSelectorPole(project: Project, id: string, pole: number, made: number[]): void {
  const s = locate(project, id);
  if (!s || s.el.symbol !== "selector") throw new OpError("That isn't a selector");
  const kept = parseMade(made.join(","), selectorPositions(s.el), []);
  if (!kept.length) throw new OpError("A pole is made in one position at least");
  if (pole < 1 || pole > selectorPoles(s.el).length) throw new OpError(`It has no pole ${pole}`);
  // Made at rest or not decides its terminals (k1-k2 or k3-k4): its wires go to the new ones in the same places (E366).
  const all = selectorPoles(s.el).map((p) => p.closed.join(","));
  all[pole - 1] = kept.join(",");
  updateElement(project, s.page.id, id, { params: { made: all.join(";") } });
}

/** Pair two link ends (or unpair, with null). Their wires become one conductor. */
export function pairLinkEnds(project: Project, aId: string, bId: string | null): void {
  const a = locate(project, aId);
  if (!a || a.el.symbol !== "link") throw new OpError("That isn't a link end");
  // The legs on every link end this touches, and their colours, before (v0.8 E358): joining fills the *Auto* legs
  // across the pair, and parting clears and fills again those that had their colour through it.
  const ends = new Set([aId, ...a.el.links, ...(bId ? [bId, ...(locate(project, bId)?.el.links ?? [])] : [])]);
  const legs = project.pages.flatMap((pg) => pg.segments).filter((sg) => ends.has(sg.from[0]) || ends.has(sg.to[0]));
  const had = new Map(legs.map((sg) => [sg.id, sg.colour ?? ""]));
  unlinkAll(project, a.el, () => false);
  if (bId) {
    const b = locate(project, bId);
    if (!b || b.el.symbol !== "link" || b.el.id === a.el.id) throw new OpError("Pick another link end");
    unlinkAll(project, b.el, () => false);
    a.el.links.push(b.el.id);
    b.el.links.push(a.el.id);
    // One source, one destination: if both are the same, the other one changes.
    const src = (e: Element) => e.params.source !== false;
    if (src(a.el) === src(b.el)) b.el.params.source = !src(a.el);
  }
  refreshConductors(project);
  // Parted from an end (its old partner, or both when unlinked): what had its colour through the link follows (E92).
  const parted = legs.filter((sg) => !(bId ? [aId, bId] : []).includes(sg.from[0]) && !(bId ? [aId, bId] : []).includes(sg.to[0]));
  for (const sg of bId ? parted : legs) refollow(project, { legs: [sg.id] }, had.get(sg.id) ?? "");
  // Joined: the *Auto* legs either side with no colour fill from the other, as drawing a wire between them would.
  if (bId) fillColours(project, { legs: legs.filter((sg) => !parted.includes(sg)).map((sg) => sg.id) });
}

/**
 * Pair a link end with another (Link… in its properties): the first is the
 * source, the one clicked becomes its destination (controller.md §5).
 */
export function linkFromSource(project: Project, sourceId: string, targetId: string): void {
  pairLinkEnds(project, sourceId, targetId);
  locate(project, sourceId)!.el.params.source = true;
  locate(project, targetId)!.el.params.source = false;
}

/** Set a wire number by hand. Locked numbers survive renumbering. */
export function setConductorNumber(project: Project, conductorId: string, number: string, locked = true): void {
  const c = project.conductors.find((x) => x.id === conductorId);
  if (!c) throw new OpError(`No conductor "${conductorId}"`);
  c.number = number.trim();
  // A wire locked with no number is locked blank (v0.8 E354): Renumber leaves it so, and it takes no place.
  if (locked) c.locked = true;
  else delete c.locked;
}

/** A wire's cable (v0.6 E48), free text: Cat6, USB, 2-pair screened. Empty clears it. */
export function setConductorCable(project: Project, conductorId: string, cable: string): void {
  const c = project.conductors.find((x) => x.id === conductorId);
  if (!c) throw new OpError(`No conductor "${conductorId}"`);
  const v = cable.trim();
  if (v) c.cable = v;
  else delete c.cable;
}

/**
 * Several wires' *Size* or *Cable* together (v0.9 E228), by the legs picked. A cable is the whole wire's, so one picked by
 * two of its legs is set once; a size, the length's each is of (v0.9 E928).
 */
export function setWires(project: Project, pageId: string, ids: string[], patch: { size?: string; cable?: string }): void {
  const page = getPage(project, pageId);
  // E680, E687: an earth wire's and a field core's are their own.
  const own = ids.map((id) => getSegment(page, id)).filter((s) => ownKind(project, page, s));
  const panel = ids.map((id) => getSegment(page, id)).filter((s) => !own.includes(s));
  for (const seg of own)
    for (const s of ownLegs(project, page, seg)) {
      if (patch.size !== undefined) { const v = cleanSize(patch.size); if (v) s.ownSize = v; else delete s.ownSize; }
      if (patch.cable !== undefined) { const v = patch.cable.trim(); if (v) s.ownCable = v; else delete s.ownCable; }
    }
  if (patch.size !== undefined) setWireSizes(project, panel, patch.size);
  if (patch.cable !== undefined) for (const c of new Set(panel.map((s) => s.conductor))) setConductorCable(project, c, patch.cable);
}

/** Release a wire from *Lock numbering* (v0.7 E27), so Renumber can change its number; kept until the lock goes off. */
export function setConductorReleased(project: Project, conductorId: string, released: boolean): void {
  const c = project.conductors.find((x) => x.id === conductorId);
  if (!c) throw new OpError(`No conductor "${conductorId}"`);
  if (released && project.numberingLock) c.released = true;
  else delete c.released;
}

/**
 * Panel wires' own size (v0.7 E33), in mm² as given: each length's the legs are of, from a termination to the next (v0.9
 * E921, E928). The one it has from what feeds it, or empty, clears it: it holds none and prints none.
 */
export function setWireSizes(project: Project, legs: readonly Segment[], size: string): void {
  const lengths = [...new Map(legs.flatMap((s) => { const l = lengthOf(project, s.id); return l && !l.field ? [[l.legs[0]!.seg.id, l] as const] : []; })).values()];
  for (const l of lengths) for (const { seg } of l.legs) delete seg.ownSize;
  const v = cleanSize(size);
  if (!v || !lengths.length) return;
  const has = wireSizes(project);
  for (const l of lengths) if (has.get(l.legs[0]!.seg.id)?.size !== v) for (const { seg } of l.legs) seg.ownSize = v;
}

/** Every wire settled after a change: its conductors, one size a length, and the colour of those on a built-in row (v0.9 E921). */
export function settleWires(project: Project): void {
  refreshConductors(project);
  followRows(project, "", shareOwnSizes(project));
}

/** The colour or the size of one of *Supplies*' built-in rows (v0.9 E921, E952); empty clears it. What's on it follows. */
export function setWireRow(project: Project, kind: WireRow, patch: { colour?: string; size?: string }): void {
  const row = { ...project.wireRows?.[kind] };
  if (patch.colour !== undefined) row.colour = patch.colour.trim() ? colourCode(patch.colour) : "";
  if (patch.size !== undefined) row.size = cleanSize(patch.size);
  const was = project.wireRows?.[kind]?.colour ?? "";
  const kept = { ...(row.colour ? { colour: row.colour } : {}), ...(row.size ? { size: row.size } : {}) };
  const all = { ...project.wireRows, [kind]: kept };
  if (!Object.keys(kept).length) delete all[kind];
  if (Object.keys(all).length) project.wireRows = all;
  else delete project.wireRows;
  if ((row.colour ?? "") !== was) followRows(project, was);
}

/**
 * Set the colour of legs by hand (v0.6 E4, v0.8 E92): a leg is one drawn
 * wire, and holds its own. `null` gives them back to *Auto*; an empty colour
 * sets none by hand. With `connected`, the legs set by hand connected to them
 * that had the colour they had go with them (the pop-up's *All of them*);
 * *Auto* legs follow by themselves.
 */
export function setWireColour(project: Project, pageId: string, ids: string[], colour: string | null, opts: { connected?: boolean } = {}): string[] {
  const page = getPage(project, pageId);
  const legs = ids.map((id) => getSegment(page, id));
  const c = colour === null ? null : colour.trim() ? colourCode(colour) : "";
  // A field wire can be given a colour by hand (v0.8 E90, turning round E47): it prints, and passes nothing on.
  const also = new Set<string>();
  if (opts.connected && c !== null) {
    for (const leg of legs) if (leg.colour && leg.colour !== c) for (const id of connectedOfColour(project, { legs: [leg.id] }, leg.colour, { only: "hand" })) also.add(id);
  }
  const all = [...legs, ...project.pages.flatMap((pg) => pg.segments).filter((s) => also.has(s.id))];
  const had = new Map(all.map((s) => [s, s.colour ?? ""]));
  for (const s of all) {
    if (c === null) {
      delete s.colourSet;
      delete s.colour;
    } else {
      s.colourSet = true;
      if (c) s.colour = c;
      else delete s.colour;
    }
  }
  // What had their colour through these follow, and an *Auto* leg fills (v0.8 E92).
  for (const [s, was] of had) refollow(project, { legs: [s.id] }, was);
  return all.map((s) => s.id);
}

/**
 * What *Auto* gives a leg (v0.8 E92): its colour if it weren't set by hand, empty for none. Worked out the way the
 * pick is (v0.8 E175): *Auto* picked on a copy, so the *Auto* legs beyond that still hold its hand-set colour are
 * cleared first, as the pick clears them, and what the line says is what picking it gives.
 */
export function autoColourOf(project: Project, pageId: string, id: string): string {
  const page = getPage(project, pageId);
  const seg = getSegment(page, id);
  if (isFieldWire(page, seg)) return "";
  if (!seg.colourSet) return autoColourOfLeg(project, id);
  // Copied as plain data: the editor's project is reactive state, which can't be cloned as it is.
  const copy = JSON.parse(JSON.stringify(project)) as Project;
  setWireColour(copy, pageId, [id], null);
  return getSegment(getPage(copy, pageId), id).colour ?? "";
}

/** The legs set by hand the pop-up would change with a leg's: connected to it, and the colour it has now (v0.6 E4, v0.8 E92). */
export function wiresAlsoRecoloured(project: Project, pageId: string, id: string): string[] {
  const leg = getSegment(getPage(project, pageId), id);
  return leg.colour ? connectedOfColour(project, { legs: [id] }, leg.colour, { only: "hand" }) : [];
}

/**
 * Recolour the legs set by hand connected to blocks or rails that have a
 * given colour (v0.6 E4, v0.8 E92): what *All of them* does when a
 * distribution, block or rail changes colour. Call before the change, with
 * the colour it had. *Auto* legs follow by themselves.
 */
export function recolourFromBars(project: Project, bars: string[], from: string, to: string): string[] {
  const ids = new Set(connectedOfColour(project, { bars }, from, { only: "hand" }));
  const c = to.trim() ? colourCode(to) : "";
  for (const s of project.pages.flatMap((pg) => pg.segments)) {
    if (!ids.has(s.id)) continue;
    if (c) s.colour = c;
    else delete s.colour;
  }
  return [...ids];
}

/** The blocks and rails on a distribution, on every sheet, and the Incoming supplies' arrows on it (v0.8 E29, as `<id>#<terminal>`). */
export function barsOn(project: Project, distId: string): string[] {
  const els = project.pages.flatMap((pg) => pg.elements);
  const bars = els.filter((e) => isBar(e) && e.params.dist === distId).map((e) => e.id);
  const arrows = els.flatMap((e) => (e.symbol === "supply" ? terminalNames(e).filter((t) => arrowConductor(project, e, t)?.id === distId).map((t) => arrowBar(e.id, t)) : []));
  return [...bars, ...arrows];
}


// ---------------------------------------------------------------------------
// Plant (DESIGN.md §6)

export function getPlant(project: Project, id: string): PlantItem {
  const p = project.plant.find((x) => x.id === id);
  if (!p) throw new OpError(`No plant item "${id}"`);
  return p;
}

const cleanTerminals = (list: string[]) => [...new Set(list.map((t) => t.trim()).filter(Boolean))];

/**
 * What a plant view needs to draw its boxes, copied from its plant item:
 * per pin its number as printed, its id, and the label under its run (its
 * group, else its point's name). JSON: [[pin, printed, id, label], …].
 */
export function plantPinsParam(item: PlantItem, project?: Project, shown?: ReadonlySet<string>): string {
  const pointOf = pointOfPin(item);
  // A shared common goes under the heading of a channel on it that the view shows (v0.8 E85),
  // where it's headed by a channel (its group a point's name, or none); a group typed by hand stays.
  const heading = new Map<string, string>();
  if (shown)
    for (const t of sharedPins(item)) {
      const q = (item.points ?? []).find((x) => x.pins.includes(t) && channelShown(item, x, shown));
      const group = item.pins?.[t]?.group;
      if (q && (!group || (item.points ?? []).some((x) => x.name === group && x.pins.includes(t)))) {
        pointOf.set(t, q.name);
        heading.set(t, q.name);
      }
    }
  // A module's labels follow the points on its channels (design-v0.4 §4).
  const labelOf = new Map((item.points ?? []).map((p) => [p.name, project ? channelLabel(project, item, p) : (p.label ?? "")]));
  return JSON.stringify(
    item.terminals.map((t) => {
      const point = pointOf.get(t) ?? "";
      const info = item.pins?.[t];
      // Its number as printed (a port kept under its name has none), its id (v0.7 E4).
      const row = [t, terminalNumber(t), info?.id ?? "", heading.get(t) || info?.group || point];
      // A module also prints each point's job label along its wire: [.., point, label].
      if (item.module) row.push(point, labelOf.get(point) ?? "");
      // A port (v0.6 E48): what it's shown as, after the module's two.
      if (info?.shownAs) {
        while (row.length < 6) row.push("");
        row.push(info.shownAs);
        // A fibre port's connector (v0.8 E330), how it's drawn.
        if (info.connector) row.push(info.connector);
      }
      return row;
    }),
  );
}

/** What a module view draws besides its pins: its type and heading. JSON. */
export function moduleParam(item: PlantItem, project?: Project): string {
  if (!item.module) return "";
  // Its controller's one choice of where its views say their name (v0.8 E144).
  const side = project ? controllerOfModule(project, item)?.nameAt === "side" : false;
  return JSON.stringify({
    type: moduleTypeName(item.module),
    heading: moduleType(item.module.type).heading.toUpperCase(),
    ...(side ? { nameAt: "side" } : {}),
    ...(item.module.commons?.length ? { commons: item.module.commons } : {}),
    // Its power isn't a channel, so it's never spare (E751).
    ...((item.points ?? []).some((q) => isPowerForm(q.form)) ? { power: item.points!.filter((q) => isPowerForm(q.form)).map((q) => q.name) } : {}),
  });
}

/** Kept for callers of the old name: quick entry, "L N E | ENABLE: 1 2 | R1: C NO NC". */
export const parseTerminalSpec = parseQuickEntry;
export const formatTerminalSpec = formatQuickEntry;

/** Pin labels only for pins the device has, and not empty. */
function cleanPins(pins: Record<string, PinInfo> | undefined, terminals: string[]): Record<string, PinInfo> | undefined {
  if (!pins) return undefined;
  const out: Record<string, PinInfo> = {};
  for (const t of terminals) {
    const p = pins[t];
    if (!p) continue;
    const id = p.id?.trim();
    const group = p.group?.trim();
    if (id || group || p.common || p.shownAs)
      out[t] = {
        ...(id ? { id } : {}),
        ...(group ? { group } : {}),
        ...(group && p.port ? { port: true as const } : {}),
        ...(p.common ? { common: true as const } : {}),
        ...(p.shownAs ? { shownAs: p.shownAs } : {}),
        ...(p.shownAs === "fibre" && p.connector ? { connector: p.connector } : {}),
      };
  }
  return Object.keys(out).length ? out : undefined;
}

/** A plant item's or module's groups of pins that are serial ports (v0.4.x M7). */
export function portGroups(item: PlantItem): string[] {
  return [...new Set(Object.values(item.pins ?? {}).filter((p) => p.port && p.group).map((p) => p.group!))];
}

/** The groups of a device's pins that hold an Ethernet port (v0.6 E48): a LAN can be on one, as on a switch. */
export function ethernetGroups(item: PlantItem): string[] {
  // Fibre too (v0.8 E324): a LAN's as Ethernet is.
  return [...new Set(item.terminals.map((t) => item.pins?.[t]).filter((p) => (p?.shownAs === "ethernet" || p?.shownAs === "fibre") && p.group).map((p) => p!.group!))];
}

/** The letters a tag starts with: SF-01 → SF, U3-13 → U. */
export function prefixOf(tag: string): string {
  return /^[A-Za-z]+/.exec(tag.trim())?.[0]?.toUpperCase() ?? "";
}

/** A plant tag from its prefix and address: U3-13, or SEF-3-13 when the prefix is more than one letter. */
export function plantTag(prefix: string, address: string): string {
  return prefix.length > 1 ? `${prefix}-${address}` : `${prefix}${address}`;
}

export { plantLabel } from "./model";

export function addPlant(
  project: Project,
  tag: string,
  description = "",
  terminals: string[] = [],
  more: { points?: IoPoint[]; pins?: Record<string, PinInfo>; info?: string; prefix?: string; power?: "others" | "panel"; powerPoints?: string[] } = {},
): PlantItem {
  // Capitals and hyphens (v0.9 E301), however it came: typed, pasted, imported or over MCP.
  const t = tagForm(tag);
  // No default class (v0.7 E28): a typed tag's letters, or none.
  const prefix = tagForm(more.prefix ?? "") || prefixOf(t);
  if (t && project.plant.some((p) => p.tag === t)) throw new OpError(`There's already a plant item ${t}`);
  // Names given where numbers go are ids, each on a number of its own (v0.7 E4).
  const num = numberTerminals(cleanTerminals(terminals), more.pins, more.points);
  const terms = num.terminals;
  // *Generic* to start (v0.8 E139): a placeholder until it's a particular product.
  const item: PlantItem = { id: newId("p"), tag: t, prefix, description: description.trim(), terminals: terms };
  // Its description typed teaches its tag's shape; none, it's worked out where there's a pattern (v0.9 E296).
  if (t) descriptionTyped(project, item);
  // A tag typed in is kept; otherwise Renumber gives it one from where its first view is.
  if (t && more.prefix === undefined) item.locked = true;
  const points = cleanPoints(num.points ?? [], terms);
  if (points.length) item.points = points;
  const pins = cleanPins(num.pins, terms);
  if (pins) item.pins = pins;
  if (more.info?.trim()) item.info = more.info.trim();
  if (more.power) item.power = more.power;
  if (more.power === "panel" && more.powerPoints?.length) item.powerPoints = [...more.powerPoints];
  tidyPower(item);
  project.plant.push(item);
  unnumberPorts(project, item);
  return item;
}

export function updatePlant(
  project: Project,
  id: string,
  patch: {
    tag?: string;
    prefix?: string;
    description?: string;
    terminals?: string[];
    points?: IoPoint[];
    pins?: Record<string, PinInfo>;
    info?: string;
    /** Its power (v0.8 E112): none, by others, or from the panel. */
    power?: "none" | "others" | "panel";
    /** From the panel: the points ticked as its Power section. */
    powerPoints?: string[];
    /** *Hide terminal numbers* (v0.7 E4). */
    hideNumbers?: boolean;
    /** Released from *Lock numbering* (v0.7 E27). */
    released?: boolean;
  },
): void {
  const item = getPlant(project, id);
  if (patch.released !== undefined) {
    if (patch.released && project.numberingLock) item.released = true;
    else delete item.released;
  }
  if (patch.hideNumbers !== undefined) {
    // Ticked only once every terminal has an id (v0.8 E384).
    const after = { terminals: patch.terminals ?? item.terminals, pins: patch.pins ?? item.pins };
    const without = patch.hideNumbers ? terminalsWithoutId(after) : [];
    if (without.length) throw new OpError(`Give ${without.length === 1 ? "terminal" : "terminals"} ${without.map((t) => terminalName(after, t) || "–").join(", ")} an id first: with numbers hidden, every terminal shows its id`);
    if (patch.hideNumbers) item.hideNumbers = true;
    else delete item.hideNumbers;
    // As its device has it, it follows its device; else it's its own (E721).
    const dev = item.device ? devicesOf(project).find((d) => d.id === item.device) : undefined;
    if (dev && !!dev.hideNumbers !== !!patch.hideNumbers) item.hideOwn = true;
    else delete item.hideOwn;
  }
  // Names given where numbers go are ids, each on a number of its own (v0.7 E4).
  if (patch.terminals !== undefined) {
    const num = numberTerminals(cleanTerminals(patch.terminals), patch.pins ?? item.pins, patch.points ?? item.points);
    if (num.map.size) patch = { ...patch, terminals: num.terminals, pins: num.pins, ...(num.points ? { points: num.points } : {}) };
  }
  if (patch.tag !== undefined) {
    // Capitals and hyphens (v0.9 E301).
    const t = tagForm(patch.tag);
    if (t && project.plant.some((p) => p.id !== id && p.tag === t)) throw new OpError(`There's already a plant item ${t}`);
    // A pattern to review read from its tag and description goes with a new tag (v0.9 E623): Teach reads it again.
    if (t !== item.tag) dropReviewOf(project, item.id);
    // Words of its own that say its tag say the new one; those copied from another's say this one's (E759).
    if (t && patch.description === undefined && !item.descByTag) item.description = ownWords(project, { id, tag: t }, onTag(item.description, item.tag, t));
    // Typing a tag locks it; clearing it hands it back to Renumber.
    item.tag = t;
    if (t) item.locked = true;
    else delete item.locked;
  }
  if (patch.prefix !== undefined) item.prefix = tagForm(patch.prefix);
  // Its power (v0.8 E112): *By others* or *None* lets its ticks go.
  if (patch.power !== undefined) {
    if (patch.power === "none") delete item.power;
    else item.power = patch.power;
  }
  if (patch.powerPoints !== undefined) item.powerPoints = [...patch.powerPoints];
  if (patch.description !== undefined) {
    item.description = patch.description.trim();
    // Typed, it's yours (v0.9 E296), and teaches its tag's shape a pattern where it has none; left empty, it's worked out.
    descriptionTyped(project, item);
  } else if (patch.tag !== undefined && (item.descByTag || !item.description)) {
    // Renaming a tag fills its description again; a new plant's tag works its description out (v0.9 E296).
    followTag(project, item);
  }
  if (patch.terminals !== undefined) {
    item.terminals = cleanTerminals(patch.terminals);
  }
  if (patch.info !== undefined) {
    if (patch.info.trim()) item.info = patch.info.trim();
    else delete item.info;
  }
  const before = item.points ?? [];
  // Points given with their terminals named by id (v0.7 E4) take the terminals' numbers.
  const byId = (t: string) => (item.terminals.includes(t) ? t : (terminalById({ ...item, pins: patch.pins ?? item.pins }, t) ?? t));
  const given = patch.points?.map((p) => ({ ...p, pins: p.pins.map(byId), ...(p.roles ? { roles: Object.fromEntries(Object.entries(p.roles).map(([k, r]) => [byId(k), r])) } : {}) }));
  const points = cleanPoints(given ?? before, item.terminals);
  if (points.length) item.points = points;
  else delete item.points;
  const pins = cleanPins(patch.pins ?? item.pins, item.terminals);
  if (pins) item.pins = pins;
  else delete item.pins;
  // A point renamed or gone: what named it by name follows, or is left to Check.
  for (const old of before) {
    if (points.some((p) => p.name === old.name)) continue;
    // Matched by its pins: a point with none can't be told apart from another, so isn't followed.
    const renamed = old.pins.length ? points.find((p) => !before.some((b) => b.name === p.name) && p.pins.join() === old.pins.join()) : undefined;
    if (renamed) {
      if (item.powerPoints?.includes(old.name)) item.powerPoints = item.powerPoints.map((n) => (n === old.name ? renamed.name : n));
      renamePointRefs(project, item.id, old.name, renamed.name);
      renamePointDesign(project, item.id, old.name, renamed.name);
      if (item.module) groupFollows(project, item, old.name, renamed.name);
    }
  }
  unnumberPorts(project, item);
  tidyDesign(project);
  syncPlantViews(project);
}

/** A port never holds a number (v0.8 E31): one kept under a number, or with none yet, goes under its name. */
function unnumberPorts(project: Project, item: PlantItem): void {
  for (const t of [...item.terminals]) {
    if (!isPort(item, t) || (isUnnumbered(t) && !isBlankKey(t))) continue;
    const id = (item.pins?.[t]?.id ?? "").replace(/\s+/g, "");
    renamePin(project, item, t, freePinKey(item, `~${id || "port"}`));
  }
}

/** Point refs that named plant:<id>:<old> now name plant:<id>:<new>. */
export function renamePointRefs(project: Project, plantId: string, from: string, to: string): void {
  const a = `plant:${plantId}:${from}`;
  const b = `plant:${plantId}:${to}`;
  const fix = (cs: Condition[] | undefined) => cs?.forEach((c) => c.ref === a && (c.ref = b));
  for (const it of project.plant) for (const p of it.points ?? []) fix(p.follows);
  renameInLogic(project, a, b);
  // A view of it ticked for that point (E743).
  for (const v of viewsOf(project, plantId)) {
    const names = viewPoints(v.el);
    if (names?.includes(from)) v.el.params.shows = JSON.stringify(names.map((n) => (n === from ? to : n)));
  }
}

/** E701: points a line renames: a name gone and a new one on the same terminals, or most of them. */
function quickEntryRenames(item: PlantItem, next: IoPoint[]): [string, string][] {
  const old = (item.points ?? []).filter((p) => !next.some((q) => q.name === p.name) && p.pins.length);
  const out: [string, string][] = [];
  for (const q of next.filter((q) => !(item.points ?? []).some((p) => p.name === q.name))) {
    const best = old.filter((p) => !out.some(([a]) => a === p.name)).map((p) => ({ p, n: p.pins.filter((t) => q.pins.includes(t)).length })).sort((a, b) => b.n - a.n)[0];
    if (best && best.n * 2 > Math.max(best.p.pins.length, q.pins.length)) out.push([best.p.name, q.name]);
  }
  return out;
}

/**
 * Quick entry (To draw's *Give it terminals*): pins and points from one line, an unchanged point keeping what it had, and
 * one the line leaves out kept with no terminals (v0.9 E292), never deleted.
 */
export function setQuickEntry(project: Project, plantId: string, spec: string): void {
  const item = getPlant(project, plantId);
  // What's typed goes into Id, numbered on from the highest; a terminal typed again keeps its number (v0.7 E4). A role
  // word that isn't one, or one its point's form hasn't, is refused, saying why (v0.9 E340).
  let v: ReturnType<typeof parseQuickEntry>;
  try {
    v = parseQuickEntry(spec, item);
  } catch (e) {
    if (e instanceof QuickEntryError) throw new OpError(e.message);
    throw e;
  }
  for (const [from, to] of quickEntryRenames(item, v.points)) updatePoint(project, plantId, from, { name: to });
  updatePlant(project, plantId, { terminals: v.terminals, points: mergePoints(item.points ?? [], v.points), pins: v.pins });
  // Its settings (v0.9 E308): `[hide numbers]` typed or deleted ticks or unticks the box. It takes effect only as the
  // box does, once every terminal has an id: with a bare number in the line the setting waits, and the box says why.
  const after = getPlant(project, plantId);
  if (quickEntrySettings(spec).hideNumbers) after.hideNumbers = true;
  else delete after.hideNumbers;
}

/** Change one point's form or behaviour: what it follows, its delay, its distributions. */
export function updatePoint(
  project: Project,
  plantId: string,
  point: string,
  patch: {
    name?: string;
    form?: IoPoint["form"];
    follows?: Condition[] | null;
    join?: "and" | "or";
    delay?: number;
    /** What the delay holds back (v0.6 E18): "on" (coming on, the default), "off" or "both". */
    delayFor?: "on" | "off" | "both";
    /** What it does on this job, printed along its wire under a module's terminals. */
    label?: string;
    /** What each pin does (v0.6 E27), set by hand; an empty one clears it. */
    roles?: Record<string, PinRole | "">;
    /** Its form set by hand on the point (v0.9 E299): a module's point named as a supply is then listed by its form. */
    formByHand?: boolean;
  },
): void {
  const item = getPlant(project, plantId);
  const p = item.points?.find((x) => x.name === point);
  if (!p) throw new OpError(`${item.tag || "That plant"} has no point ${point}`);
  if (patch.name !== undefined) {
    const n = patch.name.trim();
    if (!n) throw new OpError("A point needs a name");
    if (n !== p.name && item.points!.some((x) => x.name === n)) throw new OpError(`There's already a point ${n}`);
    if (n !== p.name) {
      renamePointRefs(project, plantId, p.name, n);
      if (item.module) (renamePointDesign(project, plantId, p.name, n), groupFollows(project, item, p.name, n));
      p.name = n;
    }
  }
  if (patch.form && patch.formByHand && item.module) p.formByHand = true;
  if (patch.form && patch.form !== p.form) {
    // A new form keeps the roles it also has and clears the rest (v0.6 E27).
    p.form = patch.form;
    const tidy = tidyRoles(p);
    if (tidy.roles) p.roles = tidy.roles;
    else delete p.roles;
  }
  if (patch.roles !== undefined) {
    // Each terminal's role, set by hand (v0.6 E27): the ones named change, an empty one clears.
    // A module's output offers its kind's (v0.9 E61): IN, NO, and NC on a changeover relay only.
    const offered = rolesFor(project, item, p);
    const roles: Record<string, PinRole> = { ...(p.roles ?? {}) };
    for (const [given, r] of Object.entries(patch.roles)) {
      // A terminal named by its number, or by an id only one of the point's has (v0.7 E4).
      const t = p.pins.includes(given) ? given : (terminalById(item, given, p.pins) ?? given);
      if (!p.pins.includes(t)) throw new OpError(`${point} has no terminal ${given}`);
      if (!r) delete roles[t];
      else if (!offered.some((o) => o.role === r)) throw new OpError(`${r} isn't a role ${/^[aeiou]/i.test(formLabel(p.form)) ? "an" : "a"} ${formLabel(p.form).toLowerCase()} has${offered.length ? `: ${offered.map((o) => o.label).join(", ")}` : ""}`);
      else roles[t] = r;
    }
    const set = Object.values(patch.roles).filter((r): r is PinRole => !!r).pop();
    const now = item.module ? { roles } : withRoles(p, roles, set);
    if ("form" in now) p.form = now.form;
    if (now.roles && Object.keys(now.roles).length) p.roles = now.roles;
    else delete p.roles;
  }
  if (patch.follows !== undefined) {
    const list = (patch.follows ?? []).filter((c) => c.ref).slice(0, 2);
    if (list.length) p.follows = list;
    else delete p.follows;
  }
  if (patch.join) p.join = patch.join;
  if (patch.delay !== undefined) {
    if (patch.delay > 0) p.delay = patch.delay;
    else delete p.delay;
  }
  if (patch.delayFor !== undefined) {
    if (patch.delayFor === "off" || patch.delayFor === "both") p.delayFor = patch.delayFor;
    else delete p.delayFor;
  }
  if (patch.label !== undefined) {
    if (patch.label.trim()) p.label = patch.label.trim();
    else delete p.label;
  }
  updatePlant(project, plantId, {});
}

/** One pin's number, id, group or point, as edited in the pins table. */
export function updatePin(
  project: Project,
  plantId: string,
  pin: string,
  patch: { number?: string; id?: string; group?: string; point?: string; common?: boolean; shownAs?: PortKind | null },
): void {
  const item = getPlant(project, plantId);
  pin = keyOfTerminal(item, pin);
  if (!item.terminals.includes(pin)) throw new OpError(`No terminal ${pin}`);
  let key = pin;
  // A port needs no number (v0.6 E48): one without is kept under its name, `~ETHERNET1`, printed without the `~`.
  const port = patch.shownAs !== undefined ? patch.shownAs : item.pins?.[pin]?.shownAs;
  const id = patch.id !== undefined ? patch.id.trim() : (item.pins?.[pin]?.id ?? "");
  // One word, so the quick-entry line keeps it.
  const portKey = `~${id.replace(/\s+/g, "") || "port"}`;
  const rename = (to: string) => {
    if (to === key) return;
    renamePin(project, item, key, to);
    key = to;
  };
  if (patch.number !== undefined) {
    const n = patch.number.trim();
    // A port never holds a number (v0.8 E31): it's known by its id.
    if (port && n) throw new OpError("A port has no number: it's known by its id");
    // Whole numbers only (v0.7 E4): what's read goes in its id.
    if (n && !isWholeNumber(n)) throw new OpError("A terminal's number is a whole number: a name (L, COM) goes in its id");
    if (!port && n && n !== key) {
      if (item.terminals.includes(n)) {
        // A number in use swaps with it (v0.8 E31): the other takes this one's number, or none if this had none.
        // Only the two numbers change places; everything else stays with its terminal.
        const mine = key;
        const park = freeBlankKey(item);
        renamePin(project, item, n, park);
        rename(n);
        renamePin(project, item, park, mine);
      } else rename(n);
    } else if (!port && !n && !isUnnumbered(key)) rename(freeBlankKey(item));
  }
  // A port is kept under its name, never a number (v0.8 E31); made a terminal again, it takes the next number.
  if (port && !isUnnumbered(key)) rename(freePinKey(item, portKey));
  else if (port && isBlankKey(key)) rename(freePinKey(item, portKey));
  else if (!port && isUnnumbered(key) && !isBlankKey(key)) rename(freshNumber(item));
  else if (port && patch.id !== undefined && key !== portKey) rename(freePinKey(item, portKey, key));
  if (patch.id !== undefined || patch.group !== undefined || patch.common !== undefined || patch.shownAs !== undefined) {
    const pins = { ...(item.pins ?? {}) };
    const cur = { ...(pins[key] ?? {}) };
    if (patch.id !== undefined) cur.id = patch.id;
    if (patch.group !== undefined) cur.group = patch.group;
    // A plant common (v0.6 E14): the return of the device's points with none of their own.
    if (patch.common === true) cur.common = true;
    else if (patch.common === false) delete cur.common;
    if (patch.shownAs) cur.shownAs = patch.shownAs;
    else if (patch.shownAs === null) delete cur.shownAs;
    pins[key] = cur;
    item.pins = pins;
  }
  if (patch.point !== undefined) {
    const name = patch.point.trim();
    // A point that loses its last pin here stays, as everything set on it does (v0.9 E292; before it, it went): only
    // *Delete* in its own set-up deletes a point. One that never had pins (Design) stays, as always.
    const points = (item.points ?? []).map((p) => ({ ...p, pins: p.pins.filter((t) => t !== key) }));
    if (name) {
      const p = points.find((x) => x.name === name);
      if (p) p.pins = item.terminals.filter((t) => t === key || p.pins.includes(t));
      // A new point is marked until its form is set (A67, A69).
      else points.push({ name, form: "none", pins: [key] });
    }
    item.points = points;
  }
  updatePlant(project, plantId, {});
}

/**
 * A terminal ticked or unticked on a point (v0.9 E306): ticked, it's this point's, taken off any other it was on;
 * unticked, it's taken off this point only (a common another point shares keeps it there). The name link underneath
 * (`pointOfPin()`) is the same one the terminals editor sets, so the two agree. Its roles go with it (`cleanPoints()`).
 */
export function tickPointPin(project: Project, plantId: string, pointName: string, pin: string, on: boolean, share = false): void {
  const item = getPlant(project, plantId);
  const key = keyOfTerminal(item, pin);
  if (!item.terminals.includes(key)) throw new OpError(`No terminal ${pin}`);
  if (!(item.points ?? []).some((p) => p.name === pointName)) throw new OpError(`No point "${pointName}"`);
  item.points = (item.points ?? []).map((p) => {
    if (p.name === pointName) return { ...p, pins: on ? item.terminals.filter((t) => t === key || p.pins.includes(t)) : p.pins.filter((t) => t !== key) };
    // A common from another point is shared, kept on the point it's on (v0.9 E611, ruled 15:11); any other moves.
    return on && !share ? { ...p, pins: p.pins.filter((t) => t !== key) } : p;
  });
  updatePlant(project, plantId, {});
}

/** A terminal added to a plant and ticked on one of its points at once (v0.9 E306): its number the next free. */
export function addPointPin(project: Project, plantId: string, pointName: string): string {
  const item = getPlant(project, plantId);
  const n = nextPinNumber(item);
  addPin(project, plantId, n);
  tickPointPin(project, plantId, pointName, n, true);
  return n;
}

/** Add a pin at the end, or after a given one. */
export function addPin(project: Project, plantId: string, number: string, after?: string): void {
  const item = getPlant(project, plantId);
  const n = number.trim();
  if (!n) throw new OpError("A terminal needs a number");
  if (!isWholeNumber(n)) throw new OpError("A terminal's number is a whole number: a name (L, COM) goes in its id");
  if (item.terminals.includes(n)) throw new OpError(`There's already a terminal ${n}`);
  const terms = [...item.terminals];
  const i = after ? terms.indexOf(after) : -1;
  terms.splice(i >= 0 ? i + 1 : terms.length, 0, n);
  updatePlant(project, plantId, { terminals: terms });
}

export function deletePin(project: Project, plantId: string, pin: string): void {
  const item = getPlant(project, plantId);
  pin = keyOfTerminal(item, pin);
  // The others keep their numbers (A67): nothing renumbers by itself.
  updatePlant(project, plantId, { terminals: item.terminals.filter((t) => t !== pin) });
}

/**
 * A terminal taken off its plant from a point's *Terminals* (v0.9 E471, ruled 25 Dec 2026, 17:02, on mock-up 14), as
 * *+ New terminal* adds one there: freed from every point and deleted, the others keeping their numbers, and gone from
 * the views that draw it, with nothing wired to it to cross out (v0.9 E232 crosses out one taken off in the Terminals
 * window, its wires kept). One wired on a sheet isn't taken off: it says where.
 */
export function takeOffPin(project: Project, plantId: string, pin: string): void {
  const item = getPlant(project, plantId);
  const key = keyOfTerminal(item, pin);
  if (!item.terminals.includes(key)) throw new OpError(`No terminal ${pin}`);
  if (item.module) throw new OpError("A module's terminals are its Terminals window's");
  const at = pinWiredAt(project, item.id, key);
  if (at) throw new OpError(`${terminalName(item, key) || key}: ${pinWiredText(at)}`);
  for (const v of viewsOf(project, item.id)) for (const k of ["show", "terms"] as const) v.el.params[k] = keysIn(v.el, k).filter((t) => t !== key).join(",");
  item.points = (item.points ?? []).map((q) => (q.pins.includes(key) ? { ...q, pins: q.pins.filter((t) => t !== key) } : q));
  deletePin(project, plantId, key);
  syncPlantViews(project);
}

/** A key with no number: a port's, its name after a `~` (v0.6 E48), or a terminal's with none yet, `~#1` (v0.8 E31). */
export const isUnnumbered = (pin: string) => pin.startsWith("~");
/** A key for a terminal with no number (v0.8 E31): `~#1`, `~#2`…, the first not in use. */
export function freeBlankKey(item: PlantItem): string {
  for (let i = 1; ; i++) if (!item.terminals.includes(`~#${i}`)) return `~#${i}`;
}
const isPort = (item: PlantItem, key: string) => !!item.pins?.[key]?.shownAs;

/** *Clear all numbers* (v0.8 E31): every terminal of the list loses its number; a port passes over. One step to undo. */
export function clearTerminalNumbers(project: Project, plantId: string): void {
  const item = getPlant(project, plantId);
  for (const t of [...item.terminals]) if (!isPort(item, t) && !isUnnumbered(t)) renamePin(project, item, t, freeBlankKey(item));
  updatePlant(project, plantId, {});
}

/**
 * *Auto number* (v0.8 E31): a number for each terminal that has none, down
 * the list in counting order from 1; at a terminal that has one it carries on
 * from it. A terminal with a number is never changed, and a port is passed
 * over. Where counting on would give a number a terminal already has,
 * nothing is changed and it says which.
 */
export function autoNumberTerminals(project: Project, plantId: string): void {
  const item = getPlant(project, plantId);
  const taken = new Set(item.terminals.filter((t) => !isUnnumbered(t)));
  const plan = new Map<string, string>();
  let next = 1;
  for (const t of item.terminals) {
    if (isPort(item, t)) continue;
    if (!isUnnumbered(t)) {
      next = Number(t) + 1;
      continue;
    }
    const n = String(next++);
    if (taken.has(n)) throw new OpError(`Auto number would give ${n}, which another terminal has: nothing is changed. Clear the numbers, or type a number where a run should start`);
    plan.set(t, n);
  }
  for (const [from, to] of plan) renamePin(project, item, from, to);
  updatePlant(project, plantId, {});
}

/** The next terminal number (A67): one more than the highest number it has, or 1. */
/** A key not yet used on the item: the base, else with -2, -3… after it. */
export function freePinKey(item: PlantItem, base: string, mine?: string): string {
  const taken = (k: string) => k !== mine && item.terminals.includes(k);
  if (!taken(base)) return base;
  for (let i = 2; ; i++) if (!taken(`${base}-${i}`)) return `${base}-${i}`;
}

/** A new terminal's key: the next number, or none where its others' numbers have all been cleared. */
export function freshNumber(item: PlantItem): string {
  const own = item.terminals.filter((t) => !isPort(item, t));
  return own.length && own.every(isUnnumbered) ? freeBlankKey(item) : nextPinNumber({ ...item, terminals: own });
}

export function nextPinNumber(item: PlantItem): string {
  const nums = item.terminals.map((t) => Number(t)).filter((n) => Number.isInteger(n));
  return String(nums.length ? Math.max(...nums) + 1 : item.terminals.length + 1);
}

/** Move a terminal in the list (A67): the order is the order it's drawn along a view. Numbers stay as they are. */
export function movePin(project: Project, plantId: string, pin: string, to: number): void {
  const item = getPlant(project, plantId);
  pin = keyOfTerminal(item, pin);
  const from = item.terminals.indexOf(pin);
  if (from < 0) throw new OpError(`No terminal ${pin}`);
  const terms = [...item.terminals];
  terms.splice(from, 1);
  terms.splice(Math.max(0, Math.min(terms.length, to)), 0, pin);
  updatePlant(project, plantId, { terminals: terms });
}

/** A pin renumbered: its points, labels, views and wires follow. */
export function renamePin(project: Project, item: PlantItem, from: string, to: string): void {
  item.terminals = item.terminals.map((t) => (t === from ? to : t));
  for (const p of item.points ?? []) {
    p.pins = p.pins.map((t) => (t === from ? to : t));
    if (p.roles?.[from]) {
      p.roles[to] = p.roles[from]!;
      delete p.roles[from];
    }
  }
  if (item.pins?.[from]) {
    item.pins[to] = item.pins[from]!;
    delete item.pins[from];
  }
  for (const page of project.pages) {
    const views = new Set(page.elements.filter((e) => e.symbol === "plant-view" && e.params.plant === item.id).map((e) => e.id));
    if (!views.size) continue;
    for (const e of page.elements) {
      if (!views.has(e.id)) continue;
      for (const k of ["show", "terms"]) e.params[k] = String(e.params[k] ?? "").split(",").map((t) => (t === from ? to : t)).join(",");
    }
    for (const sg of page.segments) {
      for (const r of [sg.from, sg.to]) if (views.has(r[0]) && r[1] === from) r[1] = to;
    }
  }
  for (const c of project.conductors) {
    for (const r of c.terminals) {
      if (r[1] !== from) continue;
      if (project.pages.some((pg) => pg.elements.some((e) => e.id === r[0] && e.symbol === "plant-view" && e.params.plant === item.id))) r[1] = to;
    }
  }
}

/** Remove a plant item and every view of it. */
export function deletePlant(project: Project, id: string): void {
  getPlant(project, id);
  project.plant = project.plant.filter((p) => p.id !== id);
  // What was read from it to review goes with it (v0.9 E623).
  dropReviewOf(project, id);
  // A module leaves its controller's rail.
  for (const c of project.controllers ?? []) c.slots = c.slots.filter((s) => s.module !== id);
  for (const page of project.pages) {
    const views = page.elements.filter((e) => e.symbol === "plant-view" && e.params.plant === id).map((e) => e.id);
    if (views.length) deleteElements(project, page.id, views);
  }
  // Points on its channels (a module) let them go; labels that followed it go back.
  tidyDesign(project);
  syncPlantViews(project);
}

/** Place a view of a plant item, showing the given terminals (default: all). */
export function placePlantView(project: Project, pageId: string, plantId: string, pos: Vec, show?: string[] | number, /** Of a plant, the points to draw here (E743): the rest stay to draw. None said, all that's left. */ points?: readonly string[]): Element {
  const item = getPlant(project, plantId);
  // A panel device is inside the panel (v0.4.x T3): never below the boundary.
  const pg = getPage(project, pageId);
  if (item.inPanel && pg.boundaryY !== null && pos[1] > pg.boundaryY) throw new OpError(`${item.tag || "It"} is in the panel: place it above the boundary`);
  // Plant is drawn once (v0.8 E88), a section at a time (E112): a further view shows the section not yet drawn.
  const free = item.module ? [] : freeSections(project, item);
  // A module's view lands with every channel no other view has (v0.9 E227), and there's none to place once they're all
  // drawn. A script can give a count, from the first channel free, or terminals named (by their numbers, or ids only
  // one has, v0.7 E4), from the first channel named to the last.
  if (item.module ? moduleDrawn(project, item) : !free.length) throw new OpError(plantDrawnOnce(project, item));
  const begun = !item.module && viewsOf(project, plantId).length > 0;
  const shows = item.module ? undefined : points || (begun && inPieces(project, item)) ? showsOf(item, pointsLeft(project, item).filter((q) => !points || points.includes(q.name)).map((q) => q.name), begun) : begun && free.length === 1 ? free[0] : undefined;
  const next = item.module ? nextRun(project, item) : null;
  if (typeof show === "number" && show < 1) throw new OpError(LEAST_CHANNELS);
  const named = next && Array.isArray(show) ? runFromTerminals(item, show.map((t) => keyOfTerminal(item, t))) : null;
  if (next && Array.isArray(show) && !named) throw new OpError(LEAST_CHANNELS);
  if (named && !undrawnChannels(project, item).includes(named.first)) throw new OpError(`${channelRuns(item, [named.first])} is drawn already: ${moduleRuns(project, item).filter((r) => r.run).map((r) => r.at.address).join(", ")}`);
  const run = named ?? (next && { ...next, count: typeof show === "number" ? Math.min(Math.floor(show), next.count) : next.count });
  // External only below a boundary (v0.4.x F7): updateZones decides, as for any part.
  const el = addElement(project, pageId, "plant-view", pos, {
    zone: "internal",
    params: { plant: plantId, show: "", ...(run && run.count > 0 ? { first: run.first, count: run.count } : {}), ...(shows ? { shows } : {}) },
  });
  updateZones(getPage(project, pageId));
  syncPlantViews(project);
  if (next && show === undefined) fitToSheet(project, item, el);
  // A cable goes straight through a patch point (E764): in at one side, out at the other, to start.
  if (item.equipment === "patch" && item.ports?.length === 2) setGroupSide(project, pageId, el.id, `@${item.ports[1]!.key}`, OPPOSITE_SIDE[viewSides(el).view]);
  return el;
}

/**
 * A plant view's *Shows* for the points it's to have (E743): nothing where that's the whole plant and no other view has
 * any; its Power or its Controls where they're just those (E112), so its mark says so; else their names.
 */
function showsOf(item: PlantItem, names: readonly string[], begun = false): string | undefined {
  const all = (item.points ?? []).filter((q) => q.pins.length);
  const mine = all.filter((q) => names.includes(q.name));
  if (!mine.length) throw new OpError(`${plantLabel(item)}: none of those points is left to draw`);
  if (mine.length === all.length && !begun) return undefined;
  const power = powerTerminals(item);
  const isPower = (q: IoPoint) => !!power && q.pins.every((t) => power.has(t));
  if (power && mine.every(isPower) && mine.length === all.filter(isPower).length) return "power";
  if (power && !mine.some(isPower) && mine.length === all.filter((q) => !isPower(q)).length) return "controls";
  return JSON.stringify(mine.map((q) => q.name));
}

const LEAST_CHANNELS = "A module view shows at least one channel: delete the view to free its channels";
/** A new module view no wider than a sheet (v0.9 E227): as many of its channels as fit, from its first. */
export function fitToSheet(project: Project, item: PlantItem, el: Element): void {
  const all = Number(el.params.count ?? 0);
  const wide = (count: number) => {
    el.params.count = count;
    const show = runTerminals(project, item, el);
    return viewLeastWidth({ ...el, params: { ...el.params, show: show.join(","), ppins: plantPinsParam(item, project, new Set(show)) } });
  };
  if (all < 2 || viewLeastWidth(el) <= SHEET_ROOM) return;
  let [fits, over] = [1, all];
  while (over - fits > 1) {
    const mid = (fits + over) >> 1;
    if (wide(mid) <= SHEET_ROOM) fits = mid;
    else over = mid;
  }
  el.params.count = fits;
  syncPlantViews(project);
}
/** The widest a view's placed, units: the drawing area, three clear at each side. */
const SHEET_ROOM = AREA_UNITS.w - 6;

/**
 * What a new view of a plant or a module would be (v0.9 E227), tried on a copy of the project: what follows the pointer
 * is what lands. Says why, as an OpError, where there's none to place.
 */
export function viewToPlace(project: Project, pageId: string, plantId: string, points?: readonly string[]): Element["params"] {
  const copy: Project = JSON.parse(JSON.stringify(project));
  const page = getPage(copy, pageId);
  page.boundaryY = null;
  // At the sheet's foot, so after any view of it there: at the top left it could tie with one, and their ids would say
  // which is the first.
  return placePlantView(copy, page.id, plantId, [AREA_UNITS.w, AREA_UNITS.h], undefined, points).params;
}


/**
 * A plant view's *Shows*: the points ticked for it (E743), or as v0.8 E112 has it both its sections, its Power, or its
 * Controls. What's on another view already is refused, saying where. A point taken off goes with its wires here, and
 * is To draw's again.
 */
export function setPlantViewShows(project: Project, pageId: string, elId: string, shows: "both" | PlantSection | readonly string[]): void {
  const el = getElement(getPage(project, pageId), elId);
  if (el.symbol !== "plant-view") throw new OpError("That isn't a plant view");
  const item = getPlant(project, String(el.params.plant ?? ""));
  if (item.module) throw new OpError("A module view shows a run of channels: set its Channels");
  if (typeof shows !== "string") {
    const want = (item.points ?? []).filter((q) => q.pins.length && shows.includes(q.name));
    if (!want.length) throw new OpError("A view shows at least one point: delete the view to draw it elsewhere");
    const drawn = viewTerminals(project, item);
    for (const q of want) {
      const at = viewOfPoint(project, item, q, drawn, el.id);
      if (at) throw new OpError(`${plantLabel(item)}'s ${q.name} is on ${at.address}: take it off there first`);
    }
    const s = showsOf(item, want.map((q) => q.name));
    if (s === undefined) delete el.params.shows;
    else el.params.shows = s;
    syncPlantViews(project);
    return;
  }
  if (shows !== "both" && !powerTerminals(item)) throw new OpError(`${plantLabel(item)} has no Power section: in Design, set its Power to From the panel and tick its power points`);
  const want: PlantSection[] = shows === "both" ? ["power", "controls"] : [shows];
  const drawn = sectionsDrawn(project, item, el.id);
  const taken = want.find((x) => drawn.has(x));
  if (taken && powerTerminals(item)) throw new OpError(`${plantLabel(item)}'s ${taken === "power" ? "Power" : "Controls"} is already on ${drawn.get(taken)!.address}: plant is drawn once, a section at a time`);
  if (taken) throw new OpError(plantDrawnOnce(project, item));
  if (shows === "both") delete el.params.shows;
  else el.params.shows = shows;
  syncPlantViews(project);
}

/** A terminal named by its number, or by an id only one of the device's terminals has (v0.7 E4). */
function keyOfTerminal(item: PlantItem, name: string): string {
  return item.terminals.includes(name) ? name : (terminalById(item, name) ?? name);
}

/**
 * A module view's terminals named (a script): its run from the first channel
 * named to the last (v0.8 E94), the one change, with *Channels*, that sets
 * what a view shows. Wires on terminals it no longer shows are removed.
 */
export function setPlantViewTerminals(project: Project, pageId: string, elId: string, show: string[]): void {
  const el = getElement(getPage(project, pageId), elId);
  if (el.symbol !== "plant-view") throw new OpError("That isn't a plant view");
  const item = project.plant.find((x) => x.id === el.params.plant);
  // A plant view shows every terminal of its plant (v0.8 E88): there's nothing to choose.
  if (item && !item.module) throw new OpError("A plant view shows every terminal of its plant: plant is drawn once");
  if (!item) return;
  const run = runFromTerminals(item, cleanTerminals(show.map((t) => keyOfTerminal(item, t))));
  setViewChannels(project, pageId, elId, run?.count ?? 0, run?.first);
}

/**
 * A module view's *Channels* (v0.8 E94): how many it shows, in sequence from
 * its first channel. A blank view takes the first channel no other view has;
 * a view keeps its first channel when its number changes, so a view after it
 * never moves. No more than are free: to the next view's first, or the
 * module's end; never none (v0.9 E227): a view that isn't wanted is deleted.
 */
export function setViewChannels(project: Project, pageId: string, elId: string, count: number, first?: number): void {
  const el = getElement(getPage(project, pageId), elId);
  const item = project.plant.find((x) => x.id === el.params.plant);
  if (el.symbol !== "plant-view" || !item?.module) throw new OpError("Only a module view has Channels");
  if (!(count >= 1)) throw new OpError(LEAST_CHANNELS);
  if (first !== undefined) {
    el.params.first = Math.max(0, Math.floor(first));
    el.params.count = 1;
  }
  const free = channelsFree(project, item, el);
  if (!free.max) throw new OpError("No channels are free here: the next view starts where this one would");
  el.params.first = free.first;
  el.params.count = Math.min(Math.floor(count), free.max);
  syncPlantViews(project);
}

/** Copy plant data into its views (they draw from their own params) and drop wires on terminals that went away. */
/** Settings that belong to plant views only; any other part carrying them picked them up by mistake. */
/**
 * A plant or module view's width (v0.4.x T2): spread its groups across that
 * many units; null back to its natural width; "fit" as wide as the usable
 * sheet from where it stands. Its wires follow its pins.
 */
export function setViewSpan(project: Project, pageId: string, id: string, span: number | null | "fit"): void {
  const page = getPage(project, pageId);
  const el = getElement(page, id);
  if (el.symbol !== "plant-view") throw new OpError("Only a plant or module view takes a width");
  if (span === null) {
    delete el.params.span;
    return;
  }
  const bare = { ...el, params: { ...el.params, span: 0 } };
  const least = viewLeastWidth(bare);
  const left = viewLayout(bare).left;
  const w = span === "fit" ? Math.floor(AREA_UNITS.w - 2 - (el.pos[0] + left)) : Math.round(span);
  // At or under its least it follows its least (v0.6 E6): typing the least changes nothing.
  if (w <= least) delete el.params.span;
  else el.params.span = Math.min(150, w);
}

/**
 * Where a plant view's mark sits on its outline (v0.7 E6): `t` goes round it
 * as `outlinePoint` takes it; null puts it back in the middle of the edge
 * opposite the view's own side.
 */
export function setViewMarkAt(project: Project, pageId: string, id: string, t: number | null): void {
  const el = getElement(getPage(project, pageId), id);
  if (el.symbol !== "plant-view") throw new OpError("Only a plant view has a mark");
  if (t === null) delete el.params.markAt;
  else el.params.markAt = Math.round(Math.min(3.9999, Math.max(0, t)) * 1000) / 1000;
}

/**
 * Which side of a plant or module view its terminals are on (v0.4.x T15):
 * top, bottom, left or right; null back to its usual side (plant top, module
 * bottom). Its wires follow its pins.
 */
export function setViewSide(project: Project, pageId: string, id: string, side: ViewSide | null): void {
  const el = getElement(getPage(project, pageId), id);
  if (el.symbol !== "plant-view") throw new OpError("Only a plant or module view has sides");
  const usual = el.params.pmod ? "bottom" : "top";
  const { groups } = viewSides(el);
  if (!side || side === usual) delete el.params.side;
  else el.params.side = side;
  // A group set to a side of its own keeps it (v0.8 E89: any sides); the rest follow the view's side.
  const now = viewSides(el).view;
  const next = Object.fromEntries(Object.entries(groups).filter(([k, s]) => s !== now || k.startsWith("@")));
  if (Object.keys(next).length) el.params.sides = JSON.stringify(next);
  else delete el.params.sides;
}

/** One group of a view's terminals on a side of its own (v0.4.x T15); null: with the view's. */
export function setGroupSide(project: Project, pageId: string, id: string, group: string, side: ViewSide | null): void {
  const el = getElement(getPage(project, pageId), id);
  if (el.symbol !== "plant-view") throw new OpError("Only a plant or module view has sides");
  const { view, groups } = viewSides(el);
  // A group faces any side (v0.8 E89, turning round E25); its break goes only on a free edge.
  const next = { ...groups };
  // A port by itself (`@` and its terminal, E764): as its group has it, it needs none of its own.
  const its = group.startsWith("@") ? parsePlantPins(String(el.params.ppins ?? "")).find((x) => `@${x.pin}` === group)?.label : undefined;
  if (!side || side === ((its && next[its]) || view)) delete next[group];
  else next[group] = side;
  if (Object.keys(next).length) el.params.sides = JSON.stringify(next);
  else delete el.params.sides;
}

export const PLANT_VIEW_KEYS = ["plant", "show", "terms", "pdesc", "pinfo", "ppins", "pgroups", "pbo", "psec", "pmod", "ptitle", "pmark", "pmarkt", "phide", "first", "count"];

const keysIn = (el: Element, param: "show" | "terms"): string[] => String(el.params[param] ?? "").split(",").filter(Boolean);
/** A view starts again from its plant or module (v0.9 E232): a copy, or one stamped for another plant, has lost nothing. */
export function forgetShown(el: Element): void {
  for (const k of ["show", "terms", "ppins"]) el.params[k] = "";
}
/**
 * A terminal a view draws that's gone from its plant or module is crossed out there, with its wires (v0.9 E232), under a
 * key of its own; one that's on it again, and isn't another given its number since, is live again, its wires in place.
 */
function keepGone(project: Project, page: Page, el: Element, item: PlantItem): void {
  const had = keysIn(el, "show");
  const on = new Set(had);
  const has = new Set(item.terminals);
  const to = new Map<string, string>();
  const back: string[] = [];
  for (const t of had) {
    const was = goneWas(t);
    if (isGone(t)) {
      if (!has.has(was) || on.has(was)) continue;
      on.add(was);
      to.set(t, was);
      back.push(was);
    } else if (!has.has(t)) {
      let k = `!${t}`;
      while (on.has(k)) k = `!${k}`;
      on.add(k);
      to.set(t, k);
    }
  }
  if (!to.size) return;
  for (const k of ["show", "terms"] as const) el.params[k] = keysIn(el, k).map((t) => to.get(t) ?? t).join(",");
  const rows = JSON.parse(String(el.params.ppins || "[]")) as string[][];
  // It's drawn as it was: its number, its id, its group's name; what its channel did is the module's to say, and it's let go.
  el.params.ppins = JSON.stringify(rows.map((r) => (to.has(r[0]!) ? [to.get(r[0]!)!, ...r.slice(1, 4), "", "", ...r.slice(6)] : r)));
  for (const s of page.segments) for (const r of [s.from, s.to]) if (r[0] === el.id) r[1] = to.get(r[1]) ?? r[1];
  for (const c of project.conductors) for (const r of c.terminals) if (r[0] === el.id) r[1] = to.get(r[1]) ?? r[1];
  // A module's channels back on this view are in its run again.
  if (!item.module || !back.length) return;
  const shown = new Set(back);
  const at = (item.points ?? []).flatMap((q, i) => (channelShown(item, q, shown) ? [i] : []));
  if (!at.length) return;
  const run = runOf(el);
  const first = Math.min(at[0]!, run?.first ?? Infinity);
  el.params.first = first;
  el.params.count = Math.max(at.at(-1)! + 1, run ? run.first + run.count : 0) - first;
}

/** A list of a plant's or module's terminals with a view's crossed ones where they were: each after what it was after. */
function withGone(list: readonly string[], before: readonly string[]): string[] {
  const out = [...list];
  before.forEach((g, i) => {
    if (!isGone(g)) return;
    const after = before.slice(0, i).reverse().find((t) => out.includes(t));
    const next = after === undefined ? before.slice(i + 1).find((t) => out.includes(t)) : undefined;
    out.splice(after !== undefined ? out.indexOf(after) + 1 : next !== undefined ? out.indexOf(next) : out.length, 0, g);
  });
  return out;
}

/**
 * Take a view's crossed terminals off it (v0.9 E232), their wires with them: one step to undo. A module's view left
 * with nothing on it goes too, as none is blank (v0.9 E227).
 */
export function takeGoneOff(project: Project, pageId: string, id: string): void {
  const page = getPage(project, pageId);
  const el = getElement(page, id);
  const gone = new Set(goneOn(el));
  if (!gone.size) throw new OpError("Every terminal here is on it still");
  const wires = wiresOnGone(page, el).map((s) => s.id);
  if (wires.length) deleteSegments(project, pageId, wires);
  for (const k of ["show", "terms"] as const) el.params[k] = keysIn(el, k).filter((t) => !gone.has(t)).join(",");
  const item = project.plant.find((p) => p.id === el.params.plant);
  if (item?.module && !keysIn(el, "show").length) return deleteElements(project, pageId, [id]);
  syncPlantViews(project);
}

export function syncPlantViews(project: Project): void {
  if (tidiedLater(project, "views", () => syncPlantViews(project))) return;
  const plantOf = new Map(project.plant.map((p) => [p.id, p]));
  const drawn = new Set<string>();
  // What has gone from a plant or a module since, and what's back (v0.9 E232), before its runs are worked out.
  for (const page of project.pages) for (const el of page.elements) {
    if (el.symbol !== "plant-view") continue;
    drawn.add(String(el.params.plant));
    const item = plantOf.get(String(el.params.plant));
    if (item) keepGone(project, page, el, item);
  }
  // A module's runs kept inside it and apart, before its views' terminals are worked out from them (v0.8 E94).
  for (const item of project.plant) if (item.module) (channelsKept(item), modulePorts(project, item), tidyRuns(project, item));
  // A plant's sections (v0.8 E112): its ticks kept to its power points, and what each of its views draws.
  const sections = new Map<string, Map<string, PlantSection[]>>();
  // One drawn in pieces (E743): each view its points' own.
  const pieces = new Map<string, Map<string, string[]>>();
  for (const item of project.plant) {
    if (item.module) continue;
    tidyPower(item);
    // Plant on no sheet has no view to say anything of: with thousands set at once, all of them were gone through each time.
    if (!drawn.has(item.id)) continue;
    sections.set(item.id, viewSections(project, item));
    if (inPieces(project, item)) pieces.set(item.id, viewTerminals(project, item));
  }
  for (const page of project.pages) {
    for (const el of page.elements) {
      if (el.symbol !== "plant-view") continue;
      const item = plantOf.get(String(el.params.plant));
      const terms = item?.terminals ?? [];
      // A plant view shows its sections (v0.8 E88, E112); a module view its run of channels (v0.8 E94).
      if (item && !item.module && !powerTerminals(item) && !viewPoints(el)) delete el.params.shows;
      const live = !item ? [] : item.module ? runTerminals(project, item, el) : (pieces.get(item.id)?.get(el.id) ?? sectionTerminals(item, sections.get(item.id)?.get(el.id) ?? []));
      const gone = new Set(item ? goneOn(el) : []);
      const rows = gone.size ? (JSON.parse(String(el.params.ppins || "[]")) as string[][]).filter((r) => gone.has(r[0]!)) : [];
      const show = gone.size ? withGone(live, keysIn(el, "show")) : live;
      el.params.terms = (gone.size ? withGone(terms, keysIn(el, "terms")) : terms).join(",");
      el.params.show = show.join(",");
      el.params.pdesc = item?.description ?? "";
      // Its Information line as typed: `{address}` was its address on its network (v0.7 E22) till v0.9 E678 (R58), and is
      // left as typed now, as any field whose source is gone.
      el.params.pinfo = item?.info ?? "";
      el.params.ppins = item ? plantPinsParam(item, project, new Set(live)) : "[]";
      if (rows.length) el.params.ppins = JSON.stringify([...(JSON.parse(el.params.ppins) as string[][]), ...rows]);
      delete el.params.pgroups;
      el.params.pbo = item?.power === "others";
      // The section it doesn't show, on another view or none (v0.8 E120): where its break is, its mark keeps off.
      const other = otherSection(project, el)?.other ?? (item && pieces.has(item.id) && otherPieces(project, el).length ? "controls" : undefined);
      if (other) el.params.psec = other;
      else delete el.params.psec;
      // Hide terminal numbers (v0.7 E4), only once every terminal has an id (v0.8 E384).
      if (item && numbersHidden(item)) el.params.phide = true;
      else delete el.params.phide;
      // Plant not *In the panel* (v0.8 E353): its view's wires are field wires by themselves, wherever it's drawn.
      if (item && !item.module && !item.inPanel) el.params.pfield = true;
      else delete el.params.pfield;
      if (item?.mark) el.params.pmark = item.mark;
      else delete el.params.pmark;
      if (item?.mark === "other" && item.markText) el.params.pmarkt = item.markText;
      // A motor fed by one line reads 1~ under its M (v0.9 E216), where the Motor part's *Phases* said it.
      else if (item?.mark === "motor" && singleLine(item)) el.params.pmarkt = "1~";
      else delete el.params.pmarkt;
      // A controller's module is drawn at the top of the sheet, terminals underneath (controller.md §5).
      if (item?.module) {
        el.params.pmod = moduleParam(item, project);
        el.zone = "internal";
      } else delete el.params.pmod;
      // Its title as its name band wraps it (v0.8 E144), kept so its layout knows the band's depth.
      if (item?.module) el.params.ptitle = moduleTitle(project, el);
      else delete el.params.ptitle;
      const keep = new Set(show);
      page.segments = page.segments.filter(
        (s) => !((s.from[0] === el.id && !keep.has(s.from[1])) || (s.to[0] === el.id && !keep.has(s.to[1]))),
      );
    }
  }
  sameHeights(project);
  refreshConductors(project);
}

/**
 * A controller's modules all drawn one height (E752, ruled 30 Dec 2026, 14:21), its tallest's: one with its terminals'
 * numbers hidden, or a title of one line, was shorter beside the rest. The room goes between a view's name and its terminals.
 */
function sameHeights(project: Project): void {
  const of = new Map<string, Element[]>();
  const ctrl = new Map(project.plant.flatMap((p) => (p.module ? [[p.id, p.module.controller] as const] : [])));
  for (const pg of project.pages) for (const el of pg.elements) {
    const c = el.symbol === "plant-view" && el.params.pmod ? ctrl.get(String(el.params.plant)) : undefined;
    if (c) of.set(c, [...(of.get(c) ?? []), el]);
  }
  for (const views of of.values()) {
    const least = views.map((el) => {
      const { h: _h, ...own } = JSON.parse(String(el.params.pmod)) as Record<string, unknown>;
      el.params.pmod = JSON.stringify(own);
      return viewLayout(el).h;
    });
    const h = Math.ceil(Math.max(...least) - 1e-9);
    views.forEach((el, i) => { if (least[i]! < h) el.params.pmod = JSON.stringify({ ...(JSON.parse(String(el.params.pmod)) as Record<string, unknown>), h }); });
  }
}

// ---------------------------------------------------------------------------
// Panel boundary (DESIGN.md §7) and section boxes

/** Put the panel boundary at height y (grid units), or remove it with null. */
export function setBoundary(project: Project, pageId: string, y: number | null): void {
  const page = getPage(project, pageId);
  const before = page.boundaryY;
  page.boundaryY = y === null ? null : Math.round(Math.min(AREA_UNITS.h, Math.max(0, y)));
  // Terminals in the block move with it.
  if (before !== null && page.boundaryY !== null && before !== page.boundaryY) {
    for (const el of page.elements) if (el.params.onBlock === true) el.pos = [el.pos[0], page.boundaryY];
  }
  updateZones(page);
  spreadBlock(page);
}

/** A terminal dropped on or next to the boundary's terminal block goes into it. */
function snapToBlock(page: Page, el: Element, moving?: Set<string>): void {
  if (page.boundaryY === null || el.symbol !== "terminal" || (el.rot !== 0 && el.rot !== 180)) return;
  if (Math.abs(el.pos[1] - page.boundaryY) > 1.5) return;
  // A column from any other terminal in the block, so each has its own (v0.3 §2).
  el.pos = [freeCellX(page, el.pos[0], moving ?? new Set([el.id])), page.boundaryY];
}

/** Elements below the boundary are field equipment; on or above it, panel internals. */
export function updateZones(page: Page): void {
  for (const el of page.elements) {
    if (el.symbol === "terminal") {
      // Upright terminals on the boundary are cells of its terminal block.
      const onBlock = page.boundaryY !== null && el.pos[1] === page.boundaryY && (el.rot === 0 || el.rot === 180);
      if (onBlock) el.params.onBlock = true;
      else delete el.params.onBlock;
    }
    // No boundary: nothing on the sheet is outside the panel, plant views included (v0.4.x F7).
    if (page.boundaryY === null) {
      el.zone = "internal";
      continue;
    }
    el.zone = el.pos[1] > page.boundaryY ? "external" : "internal";
  }
}

export function addSection(project: Project, pageId: string, label: string, rect: [number, number, number, number]): Section {
  const page = getPage(project, pageId);
  const sec: Section = { id: newId("sec"), label, rect: normRect(rect) };
  page.sections.push(sec);
  return sec;
}

function normRect([x, y, w, h]: [number, number, number, number]): [number, number, number, number] {
  const x0 = Math.round(Math.min(x, x + w));
  const y0 = Math.round(Math.min(y, y + h));
  const ww = Math.max(4, Math.round(Math.abs(w)));
  const hh = Math.max(4, Math.round(Math.abs(h)));
  const cx = Math.min(Math.max(0, x0), AREA_UNITS.w - ww);
  const cy = Math.min(Math.max(0, y0), AREA_UNITS.h - hh);
  return [cx, cy, Math.min(ww, AREA_UNITS.w), Math.min(hh, AREA_UNITS.h)];
}

export function updateSection(
  project: Project,
  pageId: string,
  id: string,
  patch: { label?: string; rect?: [number, number, number, number] },
): void {
  const sec = getPage(project, pageId).sections.find((s) => s.id === id);
  if (!sec) throw new OpError(`No section "${id}"`);
  if (patch.label !== undefined) sec.label = patch.label;
  if (patch.rect) sec.rect = normRect(patch.rect);
}

export function deleteSections(project: Project, pageId: string, ids: string[]): void {
  const page = getPage(project, pageId);
  page.sections = page.sections.filter((s) => !ids.includes(s.id));
}

// ---------------------------------------------------------------------------
// Bulk edits (table view)

/** Find and replace in the tags and/or labels of the given elements, anywhere in the project. Returns how many changed. */
export function replaceInElements(
  project: Project,
  ids: string[],
  find: string,
  replace: string,
  fields: { tag?: boolean; label?: boolean },
): number {
  if (!find) throw new OpError("Nothing to find");
  const want = new Set(ids);
  let n = 0;
  for (const page of project.pages) {
    for (const el of page.elements) {
      if (!want.has(el.id)) continue;
      const before = el.tag + "\u0000" + el.label;
      if (fields.tag && el.tag) el.tag = el.tag.split(find).join(replace);
      if (fields.label) el.label = el.label.split(find).join(replace);
      if (el.tag + "\u0000" + el.label !== before) n++;
    }
  }
  return n;
}

/** Lock or unlock the tags of elements anywhere in the project. */
export function setTagLocks(project: Project, ids: string[], locked: boolean): void {
  const want = new Set(ids);
  for (const page of project.pages) for (const el of page.elements) if (want.has(el.id)) el.params.locked = locked;
}

/**
 * *Take the device's* (v0.8 E291, R48): a part redrawn to what its device says for what changes its terminals
 * (poles, auxiliaries, changeover, positions, a lamp's T, ways), by hand, one undo step. Wires on terminals that
 * stay keep their place; a wire on one that goes is left loose, and Check says so.
 */
export function takeDevice(project: Project, pageId: string, id: string): void {
  const el = getPage(project, pageId).elements.find((e) => e.id === id);
  if (!el) throw new OpError(`No element "${id}" on this sheet`);
  const differs = partDiffers(project, el);
  if (!differs.length) return;
  updateElement(project, pageId, id, { params: Object.fromEntries(differs.map((x) => [x.drive.param, x.value])) });
}

/** *Take the device's* for an earth bar on a layout (v0.8 E291): its thread and ways as its device has them. */
export function takeEarthBarDevice(project: Project, pageId: string, id: string): void {
  const it = getPage(project, pageId).gaItems?.find((x) => x.id === id);
  if (!it) throw new OpError(`No layout item "${id}" on this sheet`);
  const differs = earthBarDiffers(project, it);
  if (!differs.length) return;
  updateGaItem(project, pageId, id, Object.fromEntries(differs.map((x) => [x.field === "thread" ? "hole" : "points", x.value])));
}

/** Edit an element anywhere in the project (the table view isn't tied to one sheet). */
export function updateElementAnywhere(project: Project, id: string, patch: ElementPatch): void {
  const page = project.pages.find((p) => p.elements.some((e) => e.id === id));
  if (!page) throw new OpError(`No element "${id}"`);
  updateElement(project, page.id, id, patch);
}

// ---------------------------------------------------------------------------
// Revision clouds

/** Cloud an area of a sheet for the latest revision. */
export function addCloud(project: Project, pageId: string, rect: [number, number, number, number]): string {
  getPage(project, pageId);
  const rev = project.revisions[project.revisions.length - 1];
  if (!rev) throw new OpError("Add a revision first (Project…)");
  const id = newId("cl");
  const [x, y, w, h] = rect;
  rev.clouds.push({
    id,
    pageId,
    rect: [Math.round(Math.min(x, x + w)), Math.round(Math.min(y, y + h)), Math.max(2, Math.round(Math.abs(w))), Math.max(2, Math.round(Math.abs(h)))],
  });
  return id;
}

/** Move or resize a cloud, or move it to another revision. */
export function updateCloud(project: Project, id: string, patch: { rect?: [number, number, number, number]; rev?: string }): void {
  const from = project.revisions.find((r) => r.clouds.some((c) => c.id === id));
  if (!from) throw new OpError(`No cloud "${id}"`);
  const cloud = from.clouds.find((c) => c.id === id)!;
  if (patch.rect) {
    const [x, y, w, h] = patch.rect;
    cloud.rect = [Math.round(x), Math.round(y), Math.max(2, Math.round(w)), Math.max(2, Math.round(h))];
  }
  if (patch.rev && patch.rev !== from.rev) {
    const to = project.revisions.find((r) => r.rev === patch.rev);
    if (!to) throw new OpError(`No revision ${patch.rev}`);
    from.clouds = from.clouds.filter((c) => c.id !== id);
    to.clouds.push(cloud);
  }
}

export function deleteClouds(project: Project, ids: string[]): void {
  for (const r of project.revisions) r.clouds = r.clouds.filter((c) => !ids.includes(c.id));
}

/** The clouds drawn on a sheet: the latest revision's. */
export function cloudsOn(project: Project, pageId: string): { id: string; rect: [number, number, number, number]; rev: string }[] {
  const rev = project.revisions[project.revisions.length - 1];
  return rev ? rev.clouds.filter((c) => c.pageId === pageId).map((c) => ({ id: c.id, rect: c.rect, rev: rev.rev })) : [];
}

// ---------------------------------------------------------------------------
// General arrangement (GA) sheets

const VIEW_TITLES: Record<GaView, string> = {
  backplate: "General arrangement: backplate",
  "door-front": "General arrangement: door front",
  "door-back": "General arrangement: door back",
  "side-left": "Left side",
  "side-right": "Right side",
  top: "Top",
  bottom: "Bottom",
  wall: "Internal wall",
  detail: "General arrangement: details",
};

/**
 * Add a GA sheet: the panel at true scale, backplate or door. A door back
 * (or a door front showing one leaf of a door laid out elsewhere) is `of`
 * a door-front sheet, and takes its door from there.
 */
export function addGaPage(project: Project, title: string, ga: GaSettings, afterId?: string): Page {
  // A wall of the panel (v0.9 E4, E150) is worked out from its size: a side its depth by its height, with no panel (a
  // project held by itself) its backplate's.
  let sideOf: Page | undefined;
  if (isWallView(ga.view)) {
    sideOf = project.pages.find((p) => p.ga?.view === "backplate");
    if (!project.panel && !sideOf) throw new OpError("A side is a side of a backplate's enclosure: add the backplate");
    if (!project.panel && !sideOf!.ga!.enclosure.d) throw new OpError("Set the enclosure's depth first, with its backplate: a side is its depth by its height");
  } else if (ga.of) {
    const owner = project.pages.find((p) => p.id === ga.of);
    if (owner?.ga?.view !== "door-front" || owner.ga.of) throw new OpError("A door view must be of a door-front sheet");
  } else if (ga.view === "door-back") throw new OpError("A door back is the back of a door front: pick its sheet");
  // A backplate or a door is a surface of the panel (v0.9 E1), after every sheet; a layout sheet (`detail`) a sheet.
  const surface = ga.view !== "detail";
  const page = addPage(project, title || (surface ? SURFACE_TITLES[ga.view as keyof typeof SURFACE_TITLES] : VIEW_TITLES[ga.view]), afterId);
  if (surface) {
    // The last of the panel's surfaces, after the sheets.
    page.surface = true;
    project.pages = [...project.pages.filter((p) => p !== page), page];
    renumberPages(project);
  }
  page.ga = { scale: ga.scale, enclosure: { w: ga.enclosure.w, h: ga.enclosure.h }, view: ga.view };
  if (ga.view === "backplate" && ga.enclosure.d && ga.enclosure.d > 0) page.ga.enclosure.d = ga.enclosure.d;
  // A backplate starts locked in place on the panel's canvas (v0.9 E12, the plan's §5): the rest are laid round it.
  if (surface && ga.view === "backplate") page.locked = true;
  if (isWallView(ga.view)) {
    if (ga.wall) page.ga.wall = { ...ga.wall };
    page.ga.enclosure = gaSize(project, page);
    page.gaItems = [];
    return page;
  }
  // A detail sheet has no enclosure and no scale of its own: its frames are in paper mm (design-v0.3 §6).
  if (ga.view === "detail") {
    const s = detailSpace();
    page.ga = { scale: 1, enclosure: { w: Math.round(s.w), h: Math.round(s.h) }, view: "detail" };
    page.gaItems = [];
    return page;
  }
  if (ga.of) {
    page.ga.of = ga.of;
    page.ga.enclosure = { ...project.pages.find((p) => p.id === ga.of)!.ga!.enclosure };
  }
  if (ga.view === "door-front" && !ga.of && ga.leaves?.length) setLeaves(page.ga, ga.leaves);
  if (ga.view === "door-front" && !ga.of && ga.doors?.length) setDoors(page.ga, ga.doors);
  if (ga.leaf !== undefined && ga.view !== "backplate") page.ga.leaf = ga.leaf;
  if (ga.pane && ga.view !== "backplate") page.ga.pane = [ga.pane[0], ga.pane[1]];
  if (ga.at && ga.view === "backplate") page.ga.at = [ga.at[0], ga.at[1]];
  page.gaItems = [];
  return page;
}

/**
 * A layout sheet (v0.9 E1, E119): a sheet of the set, after `afterId`, for annotations (notes, a revision list, a
 * legend, the network diagram) and views and details of the panel's surfaces, in paper mm.
 */
export function addLayoutSheet(project: Project, title = "Layout", afterId?: string): Page {
  return addGaPage(project, title, { scale: 1, enclosure: { w: 1, h: 1 }, view: "detail" }, afterId);
}

/**
 * A view of a whole surface (v0.9 E1), placed on a layout sheet with its top left corner at `at` (paper mm from the
 * sheet's layout origin): at its surface's own scale, showing its dimensions and notes. At (0, 0) it lands where a
 * layout sheet drew its layout.
 */
export function placeView(project: Project, sheetId: string, surfaceId: string, at: [number, number] = [0, 0]): GaItem {
  const sheet = getPage(project, sheetId);
  if (sheet.ga?.view !== "detail" || sheet.surface) throw new OpError("A view goes on a layout sheet");
  return addGaItem(project, sheetId, { kind: "frame", surface: surfaceId, x: at[0], y: at[1], w: 1, h: 1 });
}

/**
 * A surface moved on the panel's canvas (v0.9 E12): its drawn area's top left to (`x`, `y`), mm, to the whole mm.
 */
export function placeSurface(project: Project, pageId: string, x: number, y: number): void {
  const page = getPage(project, pageId);
  if (!page.surface || !page.ga) throw new OpError("Only a surface of the panel is placed on its canvas");
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new OpError("A place is two numbers");
  if (page.locked) throw new OpError(`${page.title || "That surface"} is locked in place: click the padlock by its name to unlock it`);
  page.place = { x: Math.round(x), y: Math.round(y) };
}

/** A surface locked in place on the panel's canvas, or freed (v0.9 E12): its parts are still edited either way. */
export function lockSurface(project: Project, pageId: string, locked: boolean): void {
  const page = getPage(project, pageId);
  if (!page.surface || !page.ga) throw new OpError("Only a surface of the panel is locked in place on its canvas");
  if (locked) {
    // Where it is now, kept: one with no place takes the one it's drawn at.
    if (!page.place) page.place = { ...(netPlaces(project).get(page.id) ?? { x: 0, y: 0 }) };
    page.locked = true;
  } else delete page.locked;
}

/**
 * *Arrange as net* (v0.9 E12, E85): every surface laid out as the panel unfolds (`netPlaces`), none over another (v0.9
 * E86). Laid round the first surface that's locked in place, which stays; another locked one goes to its place in the
 * net with the rest, still locked: left where it was, the net could land on it.
 */
export function arrangeAsNet(project: Project): void {
  const net = netPlaces(project);
  const anchor = project.pages.find((p) => p.surface && p.ga && p.locked && p.place && net.has(p.id));
  const dx = anchor ? anchor.place!.x - net.get(anchor.id)!.x : 0;
  const dy = anchor ? anchor.place!.y - net.get(anchor.id)!.y : 0;
  for (const page of project.pages) {
    const at = page.surface && page.ga ? net.get(page.id) : undefined;
    if (at) page.place = { x: at.x + dx, y: at.y + dy };
  }
}

// ---------------------------------------------------------------------------
// The panel (v0.9 E85): one box, its surfaces always there

/**
 * The panel as every project has it (v0.9 E85), made where it isn't there: its box (from the door or the backplate it
 * has, else a new panel's), and its door, the door's inside, its left side, a backplate, its right side, its top and its
 * bottom, each a surface; its internal walls' faces where it has walls. Then all of it brought up to date (`syncPanel`).
 * Returns whether anything was made.
 */
export function ensurePanel(project: Project, box: Partial<PanelBox> = {}): boolean {
  const of = (view: GaView) => project.pages.find((p) => p.surface && p.ga?.view === view && (view !== "door-front" || !p.ga.of));
  let made = false;
  if (!project.panel) {
    const plates = project.pages.filter((p) => p.ga?.view === "backplate");
    const e = (of("door-front") ?? plates[0])?.ga?.enclosure;
    project.panel = { w: box.w ?? e?.w ?? NEW_PANEL.w, h: box.h ?? e?.h ?? NEW_PANEL.h, d: box.d ?? plates.map((p) => p.ga!.enclosure.d).find((d) => d) ?? NEW_PANEL.d };
    made = true;
  }
  const { w, h, d } = project.panel;
  const add = (view: GaView, ga: Partial<GaSettings> = {}) => {
    const size = view === "top" || view === "bottom" ? { w, h: d } : isSideView(view) ? { w: d, h } : { w, h };
    addGaPage(project, SURFACE_TITLES[view as keyof typeof SURFACE_TITLES], { scale: fitScale(size.w, size.h), enclosure: size, view, ...ga });
    made = true;
  };
  if (!of("door-front")) add("door-front");
  const front = of("door-front")!;
  if (!project.pages.some((p) => p.surface && p.ga?.view === "door-back" && p.ga.of === front.id)) add("door-back", { of: front.id });
  for (const v of ["backplate", "side-left", "side-right", "top", "bottom"] as const) if (!of(v)) add(v);
  syncPanel(project);
  // Every plate is behind the door now (v0.9 E85): a handle already out of line with its body stays where it is, freed.
  if (made) freeHandlesOutOfLine(project);
  return made;
}

/** The size a surface's scale is worked out from (v0.9 E231): its own, or the whole front's for backplates split from one. */
const fitBox = (p: Page, box: { w: number; h: number }): [number, number] => (p.ga!.at ? [box.w, box.h] : [p.ga!.enclosure.w, p.ga!.enclosure.h]);
/** A surface given another scale (v0.9 E231), and each view of it on a sheet that was at its own scale with it. */
function rescale(project: Project, surface: Page, scale: number): void {
  const ga = surface.ga!;
  if (ga.scale === scale) return;
  for (const it of project.pages.flatMap((p) => p.gaItems ?? [])) if (it.surface === surface.id && it.zoom && Math.abs(it.zoom - 1 / ga.scale) < 1e-9) it.zoom = 1 / scale;
  ga.scale = scale;
}
/**
 * Every view's frame the size of what it shows (v0.9 E231), at its scale: a surface made bigger or smaller takes its
 * views with it. One that was inside the sheet's border and would now run past it is moved in, up or to the left.
 */
function keepViewsSized(project: Project): void {
  const s = detailSpace();
  for (const page of project.pages)
    for (const it of page.gaItems ?? []) {
      if (!isView(it) || !it.zoom) continue;
      const d = detailOf(project, it);
      if (!d) continue;
      const [w, h] = [(it.turned ? d.it.h : d.it.w) * it.zoom, (it.turned ? d.it.w : d.it.h) * it.zoom];
      if (Math.abs(w - it.w) < 1e-6 && Math.abs(h - it.h) < 1e-6) continue;
      const inside = it.x + it.w <= s.x + s.w + 0.5 && it.y + it.h <= s.y + s.h + 0.5;
      [it.w, it.h] = [w, h];
      if (!inside) continue;
      // Never past where a layout starts on a sheet (0, 0), which leaves its title and its size room inside the border.
      it.x = Math.max(Math.min(it.x, 0), Math.min(it.x, s.x + s.w - w));
      it.y = Math.max(Math.min(it.y, 0), Math.min(it.y, s.y + s.h - h));
    }
}

/**
 * The panel's surfaces brought up to date with its box, its doors, its compartments and its walls (v0.9 E85): each its
 * size and its name, its scale worked out again where it was the one worked out before (v0.9 E231; `was` the front's size
 * before, where it's changed), its views on sheets with it, an internal wall's two faces there with it and gone without it, and all in their order.
 */
export function syncPanel(project: Project, was?: { w: number; h: number }): void {
  const box = project.panel;
  if (!box) return;
  const walls = box.walls ?? [];
  // What each surface was drawn to fit (v0.9 E231): its own size, or for a backplate that's a part of the front, the front's.
  const fitted = new Map(project.pages.filter((p) => p.surface && p.ga).map((p) => [p.id, p.ga!.scale === fitScale(...fitBox(p, was ?? box))] as const));
  // A wall gone takes its faces; a new one has both.
  for (const p of project.pages.filter((x) => x.ga?.view === "wall" && !walls.some((w) => w.id === x.ga!.wall?.id))) dropSurface(project, p);
  for (const w of walls)
    for (const face of w.upright ? (["left", "right"] as const) : (["above", "below"] as const))
      if (!project.pages.some((p) => p.ga?.view === "wall" && p.ga.wall?.id === w.id && p.ga.wall.face === face)) {
        const size = wallSize(box, "wall", w);
        addGaPage(project, SURFACE_TITLES.wall, { scale: fitScale(size.w, size.h), enclosure: size, view: "wall", wall: { id: w.id, face } });
      }
  for (const p of project.pages) {
    const ga = p.ga;
    if (!p.surface || !ga) continue;
    if (isWallView(ga.view)) ga.enclosure = wallSize(box, ga.view, panelWall(project, ga.wall?.id));
    else if (isDoorView(ga.view)) ga.enclosure = { w: box.w, h: box.h };
    else if (ga.at) ga.enclosure = { w: ga.enclosure.w, h: ga.enclosure.h, d: box.d };
    else ga.enclosure = { w: box.w, h: box.h, d: box.d };
    if (ga.plate && (ga.plate.w > ga.enclosure.w || ga.plate.h > ga.enclosure.h)) delete ga.plate;
    if (fitted.get(p.id)) rescale(project, p, fitScale(...fitBox(p, box)));
  }
  keepViewsSized(project);
  const names = plateNames(project);
  for (const p of project.pages) if (p.surface && p.ga) p.title = surfaceName(project, p, names);
  const rank = (p: Page) => SURFACE_ORDER.indexOf(p.ga!.view as (typeof SURFACE_ORDER)[number]);
  const cell = (p: Page) => (p.ga!.view === "backplate" ? plateCell(p) : { x: 0, y: 0 });
  const surfaces = project.pages.filter((p) => p.surface && p.ga).sort((a, b) => rank(a) - rank(b) || cell(a).x - cell(b).x || cell(a).y - cell(b).y);
  project.pages = [...project.pages.filter((p) => !(p.surface && p.ga)), ...surfaces];
  renumberPages(project);
}

/**
 * The panel's size (v0.9 E85), mm, inside: every surface follows. The last column and row of doors and of compartments
 * take what's added or taken away at the right and the bottom, as a door's always have; nothing on a surface moves.
 */
export function setPanelSize(project: Project, size: Partial<Pick<PanelBox, "w" | "h" | "d">>): void {
  const box = project.panel;
  if (!box) throw new OpError("There's no panel yet");
  const next = { w: size.w ?? box.w, h: size.h ?? box.h, d: size.d ?? box.d };
  if (![next.w, next.h, next.d].every((v) => Number.isFinite(v) && v > 0)) throw new OpError("A panel has a width, a height and a depth, in mm");
  const grown = <T extends Cell>(c: T, name: string): T => {
    const right = Math.abs(c.x + c.w - box.w) < 0.5 ? next.w : c.x + c.w;
    const foot = Math.abs(c.y + c.h - box.h) < 0.5 ? next.h : c.y + c.h;
    if (right > next.w + 0.5 || foot > next.h + 0.5 || right - c.x < MIN_CELL || foot - c.y < MIN_CELL) throw new OpError(`${name} wouldn't fit: it's ${c.w} × ${c.h} mm. Set out the doors and backplates first`);
    return { ...c, w: right - c.x, h: foot - c.y };
  };
  const front = panelFront(project);
  const doors = front?.ga?.doors && doorPanes(front).map((d) => grown(d, `Door ${paneName(d)}`)).map(({ x, y, w, h, hinge, name }): DoorCell => ({ x, y, w, h, hinge, ...(name ? { name } : {}) }));
  const plates = project.pages.filter((p) => p.surface && p.ga?.view === "backplate" && p.ga.at).map((p) => ({ p, c: grown(plateCell(p), p.title) }));
  inNet(project, () => {
  const was = { w: box.w, h: box.h };
  for (const { p, c } of plates) p.ga!.enclosure = { w: c.w, h: c.h, d: next.d };
  for (const w of box.walls ?? []) {
    const [across, along, wasAlong] = w.upright ? [next.w, next.h, box.h] : [next.h, next.w, box.w];
    if (w.at >= across) throw new OpError("An internal wall would be outside it: take it out in the Panel window first");
    if (Math.abs(w.to - wasAlong) < 0.5) w.to = along;
    w.to = Math.min(w.to, along);
  }
  Object.assign(box, next);
  if (doors) front!.ga!.doors = doors;
  syncPanel(project, was);
  if (front?.ga?.leaves) setLeaves(front.ga, front.ga.leaves);
  });
}

/** How far the panel's backplates stand off its back (v0.9 E203), mm: 0 or more; nothing typed, the usual again. */
export function setStandoff(project: Project, mm: number | undefined): void {
  const box = project.panel;
  if (!box) throw new OpError("There's no panel yet");
  if (mm === undefined) delete box.standoff;
  else if (!(Number.isFinite(mm) && mm >= 0 && mm < box.d)) throw new OpError(`How far a backplate stands off is in mm, from 0 to less than the panel's depth (${box.d} mm)`);
  else box.standoff = mm;
}

/** Which of the panel's top and bottom its gland plates are on in 3D (v0.9 E259); undefined, worked out from where its glands are. */
export function setGlandPlates(project: Project, side: GlandSide | undefined): void {
  const box = project.panel;
  if (!box) throw new OpError("There's no panel yet");
  if (side) box.glandPlates = side;
  else delete box.glandPlates;
}

/** Whether the panel has a rain canopy over its top in 3D (v0.9 E263). */
export function setCanopy(project: Project, on: boolean): void {
  const box = project.panel;
  if (!box) throw new OpError("There's no panel yet");
  if (on) box.canopy = true;
  else delete box.canopy;
}

/**
 * Whether the panel has a mounting frame (v0.9 E190). Its backplates with no size typed are smaller with one; what's on
 * them keeps its place on them, and a handle in line with its body follows it, as it's on the same shaft.
 */
export function setPanelFrame(project: Project, on: boolean): void {
  const box = project.panel;
  if (!box) throw new OpError("There's no panel yet");
  if (on === !!box.frame) return;
  const tied = project.pages.flatMap((p) => p.gaItems ?? []).flatMap((it) => (it.part === "handle" && it.refs?.[0] && handleTie(project, it.refs[0]) ? [{ it, el: it.refs[0] }] : []));
  const was = tied.map((t) => handleTie(project, t.el)!);
  inNet(project, () => {
    if (on) box.frame = true;
    else delete box.frame;
  });
  tied.forEach(({ it, el }, i) => {
    const now = handleTie(project, el);
    if (now) [it.x, it.y] = [it.x + now.dx - was[i]!.dx, it.y + now.dy - was[i]!.dy];
  });
}

/** One or two leaves; two share the door's width. */
function setLeaves(ga: GaSettings, leaves: DoorLeaf[]): void {
  if (leaves.length >= 2) {
    const a = Math.min(Math.max(50, leaves[0]!.w), ga.enclosure.w - 50);
    if (!(ga.enclosure.w > 100)) throw new OpError("The door is too narrow for two leaves");
    ga.leaves = [
      { w: a, hinge: leaves[0]!.hinge },
      { w: ga.enclosure.w - a, hinge: leaves[1]!.hinge },
    ];
  } else if (leaves.length === 1 && leaves[0]!.hinge === "right") ga.leaves = [{ w: ga.enclosure.w, hinge: "right" }];
  else delete ga.leaves;
  if (!ga.leaves || ga.leaves.length < 2) delete ga.leaf;
}

/**
 * A modular door's doors (v0.4.x M13, v0.9 E90), each where it is: they fill the panel's front with no gap and no
 * overlap. One door with no name is the plain door again.
 */
function setDoors(ga: GaSettings, doors: DoorCell[]): void {
  const cells = doors
    .map((d): DoorCell => ({ x: Math.round(d.x), y: Math.round(d.y), w: Math.round(d.w), h: Math.round(d.h), hinge: d.hinge === "right" ? "right" : "left", ...(d.name?.trim() ? { name: d.name.trim() } : {}) }))
    .sort((a, b) => a.x - b.x || a.y - b.y);
  const { w, h } = ga.enclosure;
  const whole = unionOf(cells);
  if (!whole || whole.x || whole.y || Math.abs(whole.w - w) > 1 || Math.abs(whole.h - h) > 1 || cells.some((c, i) => cells.some((d, j) => j > i && overlaps(c, d)))) throw new OpError("The doors fill the panel's front, edge to edge");
  if (cells.some((c) => c.w < MIN_CELL || c.h < MIN_CELL)) throw new OpError(`A door is ${MIN_CELL} mm at least, each way`);
  // Two the full height with no name of their own are a plain door's two leaves, as they've always been.
  const leaves = cells.length === 2 && cells.every((c) => !c.name && c.h === h);
  delete ga.doors;
  delete ga.leaves;
  if (leaves) ga.leaves = cells.map((c) => ({ w: c.w, hinge: c.hinge }));
  else if (cells.length > 1 || cells[0]!.name) ga.doors = cells;
  else if (cells[0]!.hinge === "right") ga.leaves = [{ w, hinge: "right" }];
}

/** A door front that has its own door, for changing its doors. */
function doorFront(project: Project, pageId: string): Page & { ga: GaSettings } {
  const page = getPage(project, pageId);
  if (page.ga?.view !== "door-front" || page.ga.of) throw new OpError("Doors are set out on the door front that has the door");
  return page as Page & { ga: GaSettings };
}

/** A door's doors changed: what shows one of them alone shows the one that's there now, and what's named for them follows. */
function changeDoors(project: Project, page: Page & { ga: GaSettings }, to: (doors: DoorCell[], index: (col: number, row: number) => number) => DoorCell[]): void {
  const was = doorPanes(page);
  const index = (col: number, row: number) => {
    const i = was.findIndex((p) => p.col === col && p.row === row);
    if (i < 0) throw new OpError("No such door");
    return i;
  };
  setDoors(page.ga, to(was.map(({ x, y, w, h, hinge, name }) => ({ x, y, w, h, hinge, ...(name ? { name } : {}) })), index));
  const now = doorPanes(page);
  for (const p of project.pages) {
    const pane = p.ga?.pane;
    if (!pane || (p !== page && p.ga!.of !== page.id)) continue;
    const old = was.find((o) => o.col === pane[0] && o.row === pane[1]);
    const its = old && now.find((n) => holds(n, old.x + old.w / 2, old.y + old.h / 2));
    if (its && now.length > 1) p.ga!.pane = [its.col, its.row];
    else delete p.ga!.pane;
  }
  // A dimension from a door's own edge (v0.4.x M13) is from the edge of the door that's there now.
  const ref = new Map(was.map((o) => { const n = now.find((x) => holds(x, o.x + o.w / 2, o.y + o.h / 2)); return [paneRef(o), n && now.length > 1 ? paneRef(n) : ENCL] as const; }));
  for (const p of project.pages) {
    if (p !== page && p.ga?.of !== page.id) continue;
    if (now.length < 2) delete p.ga!.leaf;
    for (const it of p.gaItems ?? []) for (const q of it.dim?.points ?? []) if (q.item && ref.has(q.item)) q.item = ref.get(q.item)!;
  }
  syncPanel(project);
}

/**
 * Split one door in two (v0.4.x M13; v0.9 E90: it alone, its neighbours as they were): `down` makes two side by side,
 * `across` two stacked; at `at` mm from the door's own left or top edge (its middle to start). Nothing on it moves.
 */
export function splitDoor(project: Project, pageId: string, col: number, row: number, dir: "across" | "down", at?: number): void {
  changeDoors(project, doorFront(project, pageId), (doors, index) => {
    const i = index(col, row);
    const d = doors[i]!;
    const two = splitCell(d, dir, Math.round(at ?? (dir === "across" ? d.h : d.w) / 2));
    if (!two) throw new OpError(`Split it at least ${MIN_CELL} mm from its edge`);
    // Side by side, the new one is hinged on the right, as a pair's is.
    return doors.flatMap((x, j): DoorCell[] => (j === i ? [{ ...two[0], hinge: d.hinge, ...(d.name ? { name: d.name } : {}) }, { ...two[1], hinge: dir === "down" ? "right" : d.hinge }] : [x]));
  });
}

/** Join doors that are next to each other (v0.9 E90): one door, the first one's hinge and name. */
export function mergeDoors(project: Project, pageId: string, which: [number, number][]): void {
  changeDoors(project, doorFront(project, pageId), (doors, index) => {
    const is = [...new Set(which.map(([c, r]) => index(c, r)))].sort((a, b) => a - b);
    if (is.length < 2) throw new OpError("Pick two doors or more to merge");
    const whole = unionOf(is.map((i) => doors[i]!));
    if (!whole) throw new OpError("Those doors don't make one rectangle: pick doors that are next to each other, edge to edge");
    const { hinge, name } = doors[is[0]!]!;
    return doors.flatMap((d, i): DoorCell[] => (i === is[0] ? [{ ...whole, hinge, ...(name ? { name } : {}) }] : is.includes(i) ? [] : [d]));
  });
}

/** Take a door out (v0.9 E90): the one beside it takes its room. */
export function removeDoor(project: Project, pageId: string, col: number, row: number): void {
  changeDoors(project, doorFront(project, pageId), (doors, index) => {
    if (doors.length < 2) throw new OpError("A panel has a door");
    const next = closeOver(doors, index(col, row));
    if (!next) throw new OpError("No one door beside it lines up with it: merge it instead");
    return next;
  });
}

/** Change one door (v0.4.x M13): its width or height, what's beside it taking or giving the room (v0.9 E90); its hinge or its name. */
/** Which leaf of a two-leaf door has its lock (v0.9 E280): the right, the start, or the left. */
export function setLockLeaf(project: Project, pageId: string, leaf: "left" | "right"): void {
  const page = doorFront(project, pageId);
  if (leaf === "left") page.ga.lockLeaf = "left";
  else delete page.ga.lockLeaf;
}

export function updateDoor(project: Project, pageId: string, col: number, row: number, patch: { w?: number; h?: number; hinge?: "left" | "right"; name?: string }): void {
  const page = doorFront(project, pageId);
  changeDoors(project, page, (doors, index) => {
    const i = index(col, row);
    let next = doors;
    for (const way of ["w", "h"] as const) {
      const v = patch[way];
      if (v === undefined || Math.round(v) === next[i]![way]) continue;
      const r = resizeCell(next, i, way, Math.round(v), page.ga.enclosure);
      if (!r) throw new OpError(way === "w" ? "That width doesn't leave room for the doors beside it" : "That height doesn't leave room for the doors above and below it");
      next = r.cells;
    }
    return next.map((d, j): DoorCell => {
      if (j !== i) return d;
      const name = patch.name === undefined ? d.name : patch.name.trim();
      return { x: d.x, y: d.y, w: d.w, h: d.h, hinge: patch.hinge ?? d.hinge, ...(name ? { name } : {}) };
    });
  });
}

// ---------------------------------------------------------------------------
// The panel's compartments (v0.9 E90): its backplates split, merged, matched to the doors, taken out; its internal walls

/** A surface gone, and its views on sheets with it; dimensions on what was on it stay where they were. */
function dropSurface(project: Project, page: Page): void {
  detachDims(project, new Set((page.gaItems ?? []).map((it) => it.id)));
  for (const p of project.pages) if (p.gaItems?.some((it) => it.surface === page.id)) p.gaItems = p.gaItems.filter((it) => it.surface !== page.id);
  project.pages = project.pages.filter((p) => p !== page);
}

/**
 * Surfaces that were where the net puts them stay in the net as the panel changes (v0.9 E86), and new ones go to their
 * place in it: resized or split, no surface is left over another. One moved by hand stays where it was put.
 */
function inNet(project: Project, change: () => void): void {
  const net = (of: Map<string, { x: number; y: number }>, page: Page | undefined): [number, number] => {
    const at = page && of.get(page.id);
    return page?.place && at ? [page.place.x - at.x, page.place.y - at.y] : [0, 0];
  };
  const before = netPlaces(project);
  const first = (): Page | undefined => project.pages.find((p) => p.surface && p.ga && p.locked && p.place) ?? panelPlates(project).find((p) => p.place);
  const [dx, dy] = net(before, first());
  const placed = new Set(project.pages.filter((p) => p.surface && p.place && before.has(p.id)).map((p) => p.id));
  const kept = new Set([...placed].filter((id) => { const p = project.pages.find((x) => x.id === id)!; const n = before.get(id)!; return p.place!.x === n.x + dx && p.place!.y === n.y + dy; }));
  change();
  const after = netPlaces(project);
  for (const p of project.pages) {
    const n = p.surface && p.ga ? after.get(p.id) : undefined;
    if (n && (kept.has(p.id) || (placed.size && !p.place))) p.place = { x: n.x + dx, y: n.y + dy };
  }
}

/** Where a backplate's items are measured from, in the panel's mm: its plate's top left. */
const plateOrigin = (project: Project, page: Page): [number, number] => {
  const c = plateCell(page);
  const r = plateRect(page.ga!, project.panel);
  return [c.x + r.x, c.y + r.y];
};

/**
 * The backplates laid out again (v0.9 E90): `next` is each compartment, with the backplate that's to be in it or none
 * for a new one; a backplate in none of them goes. **Nothing moves in the enclosure**: each part stays where it is and is
 * measured from the plate its centre is on (where that's none, from the plate nearest it); a dimension goes with what it
 * measures, and a point on a part that's now on another plate stays where it was.
 */
function layPlates(project: Project, next: { page?: Page; cell: Cell }[]): void {
  const box = project.panel!;
  if (!next.length) throw new OpError("A panel has a backplate");
  for (const w of box.walls ?? []) {
    const l: Line = { upright: w.upright, at: w.at, from: w.from, to: w.to };
    if (next.some((n) => crosses(n.cell, l))) throw new OpError(`${wallName(project, w)} is in the way: take it out first`);
  }
  const old = panelPlates(project);
  // Every part where it is in the enclosure, off its plate.
  const parts: { it: GaItem; from: Page; x: number; y: number }[] = [];
  const dims: { it: GaItem; from: Page; ox: number; oy: number }[] = [];
  for (const page of old) {
    const [ox, oy] = plateOrigin(project, page);
    for (const it of page.gaItems ?? []) (it.kind === "dim" ? dims.push({ it, from: page, ox, oy }) : parts.push({ it, from: page, x: ox + it.x, y: oy + it.y }));
    page.gaItems = [];
  }
  const plates = next.map(({ page, cell }) => {
    const at = page ?? addGaPage(project, SURFACE_TITLES.backplate, { view: "backplate", scale: old[0]?.ga?.scale ?? fitScale(cell.w, cell.h), enclosure: { w: cell.w, h: cell.h, d: box.d } });
    const same = page && Math.abs(page.ga!.enclosure.w - cell.w) < 0.5 && Math.abs(page.ga!.enclosure.h - cell.h) < 0.5;
    at.ga!.enclosure = { w: cell.w, h: cell.h, d: box.d };
    // A plate typed over is for the compartment it was typed in.
    if (!same) delete at.ga!.plate;
    if (next.length > 1 || cell.x || cell.y || cell.w < box.w || cell.h < box.h) at.ga!.at = [cell.x, cell.y];
    else delete at.ga!.at;
    at.gaItems ??= [];
    // A backplate starts locked in place, as a panel's first does (v0.9 E12).
    if (!page && old.some((o) => o.locked)) at.locked = true;
    return at;
  });
  const away = (c: Cell, x: number, y: number) => Math.hypot(Math.max(c.x - x, 0, x - c.x - c.w), Math.max(c.y - y, 0, y - c.y - c.h));
  const plateAt = (x: number, y: number) => plates[next.map((n, i) => [away(n.cell, x, y), i] as const).reduce((a, b) => (b[0] < a[0] - 0.01 ? b : a))[1]]!;
  const r = (v: number) => Math.round(v * 100) / 100;
  const home = new Map<string, Page>();
  for (const { it, x, y } of parts) {
    const page = plateAt(x + it.w / 2, y + it.h / 2);
    const [ox, oy] = plateOrigin(project, page);
    it.x = r(x - ox);
    it.y = r(y - oy);
    page.gaItems!.push(it);
    home.set(it.id, page);
  }
  for (const { it, ox, oy } of dims) {
    const dim = it.dim!;
    const across = dim.axis === "h";
    const on = dim.points.map((q) => (q.item ? home.get(q.item) : undefined)).filter((p): p is Page => !!p);
    const mid = dim.points.reduce((a, q) => a + q.v, 0) / Math.max(1, dim.points.length);
    const page = on.length ? on.reduce((a, b) => (on.filter((p) => p === b).length > on.filter((p) => p === a).length ? b : a)) : across ? plateAt(ox + mid, oy + dim.at) : plateAt(ox + dim.at, oy + mid);
    const [nx, ny] = plateOrigin(project, page);
    const [along, off] = across ? [ox - nx, oy - ny] : [oy - ny, ox - nx];
    for (const q of dim.points) {
      q.v = r(q.v + along);
      if (q.item && home.get(q.item) !== page) {
        delete q.item;
        delete q.edge;
      }
    }
    dim.at = r(dim.at + off);
    page.gaItems!.push(it);
  }
  for (const page of old) {
    if (plates.includes(page)) continue;
    // Its notes go with its compartment, to the plate that has it now.
    const c = plateCell(page);
    plateAt(c.x + c.w / 2, c.y + c.h / 2).elements.push(...page.elements);
    page.elements = [];
    dropSurface(project, page);
  }
  syncPanel(project);
}

/** The panel's compartments as they are, each with its backplate. */
const platesNow = (project: Project) => panelPlates(project).map((page) => ({ page, cell: plateCell(page) as Cell }));
function plateNo(project: Project, pageId: string): number {
  const i = panelPlates(project).findIndex((p) => p.id === pageId);
  if (i < 0) throw new OpError("No such backplate");
  return i;
}

/**
 * Split a backplate in two (v0.9 E90): `down` side by side, `across` one above the other, at `at` mm from its
 * compartment's own left or top; to start with, at the edge of a door in front of it nearest its middle, else its middle.
 * Each part goes to the plate its centre is on, where it is in the enclosure; Check flags any across the line.
 */
export function splitPlate(project: Project, pageId: string, dir: "across" | "down", at?: number): void {
  const now = platesNow(project);
  const i = plateNo(project, pageId);
  const c = now[i]!.cell;
  const size = dir === "across" ? c.h : c.w;
  const start = dir === "across" ? c.y : c.x;
  const front = panelFront(project);
  const doors = (front ? doorCells(front) : []).flatMap((d) => (dir === "across" ? [d.y, d.y + d.h] : [d.x, d.x + d.w])).map((v) => v - start).filter((v) => v >= MIN_CELL && size - v >= MIN_CELL);
  const line = at ?? (doors.length ? doors.reduce((a, b) => (Math.abs(b - size / 2) < Math.abs(a - size / 2) ? b : a)) : size / 2);
  const two = splitCell(c, dir, Math.round(line));
  if (!two) throw new OpError(`Split it at least ${MIN_CELL} mm from its edge`);
  // The surface it is, with its views on sheets, stays with the half that has the more of its parts.
  const page = now[i]!.page;
  const [ox, oy] = plateOrigin(project, page);
  const inSecond = (page.gaItems ?? []).map((it) => holds(two[1], ox + it.x + it.w / 2, oy + it.y + it.h / 2));
  const second = inSecond.filter(Boolean).length * 2 > inSecond.length;
  inNet(project, () => layPlates(project, now.flatMap((n, j) => (j === i ? [{ ...(second ? {} : { page }), cell: two[0] }, { ...(second ? { page } : {}), cell: two[1] }] : [n]))));
}

/** Join backplates that are next to each other (v0.9 E90): the first one's surface has it all. Nothing moves: each part is measured from the joined plate. */
export function mergePlates(project: Project, pageIds: string[]): void {
  const now = platesNow(project);
  const is = [...new Set(pageIds.map((id) => plateNo(project, id)))].sort((a, b) => a - b);
  if (is.length < 2) throw new OpError("Pick two backplates or more to merge");
  const whole = unionOf(is.map((i) => now[i]!.cell));
  if (!whole) throw new OpError("Those backplates don't make one rectangle: pick backplates that are next to each other, edge to edge");
  inNet(project, () => layPlates(project, now.flatMap((n, i) => (i === is[0] ? [{ page: n.page, cell: whole }] : is.includes(i) ? [] : [n]))));
}

/** A backplate behind each door (v0.9 E90), along every door's edge in one go; each part goes to the plate its centre is on. */
export function matchDoors(project: Project): void {
  const front = panelFront(project);
  const now = platesNow(project);
  const cells = (front ? doorCells(front) : []).map(({ x, y, w, h }): Cell => ({ x, y, w, h })).sort((a, b) => a.x - b.x || a.y - b.y);
  if (cells.length === now.length && cells.every((c, i) => { const n = now[i]!.cell; return Math.abs(n.x - c.x) + Math.abs(n.y - c.y) + Math.abs(n.w - c.w) + Math.abs(n.h - c.h) < 1; })) throw new OpError("There's a backplate behind each door already");
  // Each backplate there is stays, in the compartment it has most of.
  const shared = (a: Cell, b: Cell) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const used = new Set<Page>();
  const next = cells.map((cell) => {
    const best = now.filter((n) => !used.has(n.page) && shared(n.cell, cell) > 0).sort((a, b) => shared(b.cell, cell) - shared(a.cell, cell))[0];
    if (best) used.add(best.page);
    return { ...(best ? { page: best.page } : {}), cell };
  });
  inNet(project, () => layPlates(project, next));
}

/** A compartment's width or height (v0.9 E90): what's beside it takes or gives the room, an internal wall on the line with it. Nothing moves in the enclosure. */
export function resizePlate(project: Project, pageId: string, patch: { w?: number; h?: number }): void {
  const box = project.panel;
  if (!box) throw new OpError("There's no panel yet");
  for (const way of ["w", "h"] as const) {
    const v = patch[way];
    const now = platesNow(project);
    const i = plateNo(project, pageId);
    if (v === undefined || Math.round(v) === now[i]!.cell[way]) continue;
    const r = resizeCell(now.map((n) => n.cell), i, way, Math.round(v), box);
    if (!r) throw new OpError(`That ${way === "w" ? "width" : "height"} doesn't leave room for what's beside it`);
    for (const w of box.walls ?? []) {
      if (w.upright === r.line.upright && Math.abs(w.at - r.line.at) < 0.5 && w.from < r.line.to && r.line.from < w.to) w.at = r.to;
      else if (w.upright !== r.line.upright) {
        if (Math.abs(w.from - r.line.at) < 0.5) w.from = r.to;
        if (Math.abs(w.to - r.line.at) < 0.5) w.to = r.to;
      }
    }
    inNet(project, () => layPlates(project, now.map((n, j) => ({ page: n.page, cell: r.cells[j]! }))));
  }
}

/** Take a backplate out (v0.9 E90): its compartment is left with none, as a cable way is. Not one with parts on it, nor the last. */
export function removePlate(project: Project, pageId: string): void {
  const now = platesNow(project);
  const i = plateNo(project, pageId);
  if (now.length < 2) throw new OpError("A panel has a backplate");
  if (now[i]!.page.gaItems?.some((it) => it.kind !== "dim")) throw new OpError(`${now[i]!.page.title} has parts on it: move them or take them off first, or merge it with the next`);
  inNet(project, () => layPlates(project, now.filter((_, j) => j !== i)));
}

/** The panel's front where there's no backplate (v0.9 E90): each door with none behind any of it. */
export function barePlaces(project: Project): Cell[] {
  const front = panelFront(project);
  const plates = panelPlates(project).map(plateCell);
  return (front ? doorCells(front) : []).filter((d) => !plates.some((p) => overlaps(p, d))).map(({ x, y, w, h }) => ({ x, y, w, h }));
}

/** A backplate put where there's none (v0.9 E90), behind the door there. */
export function addPlate(project: Project, cell: Cell): void {
  const now = platesNow(project);
  if (now.some((n) => overlaps(n.cell, cell))) throw new OpError("There's a backplate there");
  inNet(project, () => layPlates(project, [...now, { cell }]));
}

/**
 * An internal wall (v0.9 E150, E90) on the line between two backplates next to each other, carried on both ways as far
 * as no backplate lies across it. Returns its id.
 */
export function addWall(project: Project, pageIds: [string, string]): string {
  const box = project.panel;
  if (!box) throw new OpError("There's no panel yet");
  const cells = panelPlates(project).map(plateCell);
  const line = lineBetween(cells[plateNo(project, pageIds[0])]!, cells[plateNo(project, pageIds[1])]!);
  if (!line) throw new OpError("An internal wall goes between two backplates next to each other");
  const l = extendLine(cells, line, box);
  // No further than a wall that stands across it.
  for (const w of box.walls ?? [])
    if (w.upright !== l.upright && w.from < l.at - 0.5 && w.to > l.at + 0.5) {
      if (w.at <= line.from + 0.5) l.from = Math.max(l.from, w.at);
      if (w.at >= line.to - 0.5) l.to = Math.min(l.to, w.at);
    }
  if ((box.walls ?? []).some((w) => w.upright === l.upright && Math.abs(w.at - l.at) < 0.5 && w.from < l.to - 0.5 && l.from < w.to - 0.5)) throw new OpError("There's an internal wall between them already");
  const id = newId("w");
  inNet(project, () => {
    (box.walls ??= []).push({ id, upright: l.upright, at: l.at, from: l.from, to: l.to });
    syncPanel(project);
  });
  return id;
}

/** Take an internal wall out (v0.9 E90), its two faces with it: not one with parts on it. */
export function removeWall(project: Project, id: string): void {
  const box = project.panel;
  const wall = box?.walls?.find((w) => w.id === id);
  if (!box || !wall) throw new OpError("No such wall");
  if (project.pages.some((p) => p.ga?.wall?.id === id && p.gaItems?.some((it) => it.kind !== "dim"))) throw new OpError(`${wallName(project, wall)} has parts on it: move them or take them off first`);
  inNet(project, () => {
    box.walls = box.walls!.filter((w) => w !== wall);
    if (!box.walls.length) delete box.walls;
    syncPanel(project);
  });
}

export function setGaSettings(
  project: Project,
  pageId: string,
  patch: Partial<Omit<GaSettings, "of" | "leaf" | "pane" | "doors" | "plate">> & { of?: string | null; leaf?: 0 | 1 | null; pane?: [number, number] | null; doors?: DoorCell[] | null; plate?: { w: number; h: number } | null },
): void {
  const page = getPage(project, pageId);
  if (!page.ga) throw new OpError("Nothing is laid out on that sheet");
  const ga = page.ga;
  if (patch.scale !== undefined) {
    if (!(patch.scale > 0)) throw new OpError("The scale must be more than 0");
    ga.scale = patch.scale;
  }
  if (patch.view && patch.view !== ga.view) {
    // A side (v0.9 E4) is added as one, under Panel, and stays one.
    if (page.surface && project.panel) throw new OpError("The panel's surfaces are what they are: a door, a side, a backplate. Doors and compartments are set out in the Panel window");
    if (isWallView(patch.view) || isWallView(ga.view)) throw new OpError("A side is one of the panel's surfaces: it stays one");
    // An empty GA sheet changes to any view (v0.5 A33); a detail sheet holds frames, the others items.
    if ((patch.view === "detail" || ga.view === "detail") && (page.gaItems ?? []).length)
      throw new OpError(`Only an empty sheet changes ${ga.view === "detail" ? "from" : "to"} a layout sheet: delete what's on it first`);
    // Only what the new view takes may be on the sheet.
    const misfit = (page.gaItems ?? []).filter((it) => !viewTakes(patch.view!, it.kind));
    if (misfit.length) throw new OpError(`A ${patch.view.replace("-", " ")} can't have the ${misfit.length} rail, trunking or label item${misfit.length === 1 ? "" : "s"} on this sheet: delete them first`);
    if (patch.view === "door-back" && !patch.of && !ga.of) throw new OpError("A door back is the back of a door front: pick its sheet");
    if (ga.view === "door-front" && project.pages.some((p) => p.ga?.of === page.id)) throw new OpError("Other sheets show this door: change them first");
    ga.view = patch.view;
    if (ga.view === "backplate" || ga.view === "detail") {
      delete ga.of;
      delete ga.leaf;
    }
    if (ga.view !== "backplate") delete ga.plate;
    // A detail sheet has no scale of its own: each frame has one.
    if (ga.view === "detail") ga.scale = 1;
    if (ga.view !== "door-front") delete ga.leaves;
  }
  if (patch.of !== undefined) {
    if (patch.of === null) {
      if (ga.view === "door-back") throw new OpError("A door back is the back of a door front: pick its sheet");
      delete ga.of;
    } else {
      const owner = project.pages.find((p) => p.id === patch.of);
      if (owner?.ga?.view !== "door-front" || owner.ga.of || owner.id === page.id) throw new OpError("A door view must be of a door-front sheet");
      if (ga.view === "door-front" && (page.gaItems ?? []).some((it) => it.kind !== "dim")) throw new OpError("This door front has its own devices: delete them first, or keep it as its own door");
      ga.of = owner.id;
      ga.enclosure = { ...owner.ga.enclosure };
      delete ga.leaves;
    }
  }
  if (patch.enclosure) {
    const { w, h } = patch.enclosure;
    if (!(w > 0 && h > 0)) throw new OpError("The enclosure needs a width and height");
    if (isWallView(ga.view)) throw new OpError("A wall's size is worked out from the panel's: set it in the Panel window");
    if (ga.of) throw new OpError("This sheet shows another sheet's door: change its size there");
    // The panel's door or its one backplate: the panel's own size (v0.9 E85).
    if (page.surface && project.panel) {
      if (ga.at) throw new OpError("A compartment's size is set by its lines, in the Panel window");
      setPanelSize(project, { w, h, ...(patch.enclosure.d ? { d: patch.enclosure.d } : {}) });
    } else {
    // A backplate's depth (v0.9 E4): kept unless the patch gives one; 0 or less clears it, where no side needs it.
    const d = "d" in patch.enclosure ? patch.enclosure.d : ga.enclosure.d;
    const sides = ga.view === "backplate" ? project.pages.filter((p) => isSideView(p.ga?.view)) : [];
    if (!(d && d > 0) && sides.length) throw new OpError(`The enclosure has ${sides.length === 1 ? "a side" : "sides"} (${sides.map((s) => s.title).join(", ")}): ${sides.length === 1 ? "it needs" : "they need"} its depth`);
    ga.enclosure = { w, h, ...(ga.view === "backplate" && d && d > 0 ? { d } : {}) };
    // Its sides take its depth and height (v0.9 E4).
    for (const s of sides) s.ga!.enclosure = sideSize(page, s);
    // A plate typed over that no longer fits goes back to 25 mm in.
    if (ga.plate && (ga.plate.w > w || ga.plate.h > h)) delete ga.plate;
    if (ga.leaves) setLeaves(ga, ga.leaves);
    // Door views of this door take its size too.
    for (const p of project.pages) if (p.ga?.of === page.id && isDoorView(p.ga.view)) p.ga.enclosure = { w, h };
    }
  }
  // A backplate's plate typed over (v0.5 A58); null: back to 25 mm in from each edge.
  if (patch.plate !== undefined) {
    if (ga.view !== "backplate") throw new OpError("Only a backplate sheet has a plate");
    if (patch.plate === null) delete ga.plate;
    else {
      const { w, h } = patch.plate;
      if (!(w > 0 && h > 0)) throw new OpError("The backplate needs a width and height");
      if (w > ga.enclosure.w || h > ga.enclosure.h) throw new OpError(`The backplate can't be larger than its enclosure (${ga.enclosure.w} × ${ga.enclosure.h} mm)`);
      ga.plate = { w, h };
    }
  }

  if (patch.leaves) {
    if (ga.view !== "door-front" || ga.of) throw new OpError("Leaves are set on the door front that has the door");
    setLeaves(ga, patch.leaves);
    if (!ga.leaves || ga.leaves.length < 2) for (const p of project.pages) if (p.ga?.of === page.id) delete p.ga.leaf;
  }
  if (patch.leaf !== undefined) {
    if (patch.leaf === null) delete ga.leaf;
    else if (ga.view !== "backplate") ga.leaf = patch.leaf;
  }
  if (patch.doors !== undefined) {
    if (ga.view !== "door-front" || ga.of) throw new OpError("Doors are set out on the door front that has the door");
    if (patch.doors === null) delete ga.doors;
    else setDoors(ga, patch.doors);
    syncPanel(project);
  }
  if (patch.pane !== undefined) {
    if (patch.pane === null) delete ga.pane;
    else if (ga.view !== "backplate") {
      ga.pane = [patch.pane[0], patch.pane[1]];
      delete ga.leaf;
    }
  }
}

function gaPage(project: Project, pageId: string): Page & { ga: GaSettings; gaItems: GaItem[] } {
  const page = getPage(project, pageId);
  if (!page.ga) throw new OpError("Nothing is laid out on that sheet");
  page.gaItems ??= [];
  return page as Page & { ga: GaSettings; gaItems: GaItem[] };
}

/** Put something on a GA sheet. Positions and sizes are real mm, rounded to 0.5 mm. */
export function addGaItem(project: Project, pageId: string, item: Omit<GaItem, "id">): GaItem {
  return offTrunking(project, pageId, () => addGaItemAs(project, pageId, item));
}
function addGaItemAs(project: Project, pageId: string, item: Omit<GaItem, "id">): GaItem {
  const page = gaPage(project, pageId);
  if (!sheetTakes(project, page, item.kind)) {
    const what = { rail: "A DIN rail", trunking: "Trunking", device: "A device", label: "A label plate", dim: "A dimension", detail: "A detail", frame: "A detail frame", earthbar: "An earth bar", assembly: "A pan assembly" }[item.kind];
    const owner = doorOwner(project, page);
    throw new OpError(
      owner && owner !== page && page.ga.view === "door-front"
        ? `This shows the door laid out on ${owner.surface ? owner.title : `sheet ${owner.number}`}: put it there`
        : `${what} doesn't go on a ${page.ga.view.replace("-", " ")}`,
    );
  }
  // To a hundredth only: where a builder measures lands on whole millimetres after (v0.9 E2, `wholeMm`).
  const r = (v: number) => Math.round(v * 100) / 100;
  const it: GaItem = { ...item, id: newId("g"), x: r(item.x), y: r(item.y), w: Math.max(1, r(item.w)), h: Math.max(1, r(item.h)) };
  // An earth bar's length comes from its points (v0.8 E229).
  fitEarthBar(it, deviceById(project, it.device));
  // A controller's module is on one GA only.
  if (it.module && project.pages.some((pg) => (pg.gaItems ?? []).some((o) => o.module === it.module))) throw new OpError("That module's already on the panel");
  // A schematic device (or its door handle) is on one GA only.
  if (it.refs?.length)
    for (const pg of project.pages)
      for (const other of pg.gaItems ?? []) if ((other.part ?? "") === (it.part ?? "") && other.refs?.some((x) => it.refs!.includes(x))) throw new OpError("That's already on the panel");
  if (it.kind === "label") {
    it.text ??= "LABEL";
    it.textMm ??= 5;
    // Its tag (v0.8 E1): the next number, counting on and never reused, pasted or copied too.
    project.plateTags = (project.plateTags ?? 0) + 1;
    it.plateNo = project.plateTags;
  } else delete it.plateNo;
  if (it.kind !== "device") delete it.legend;
  // Trunking and a DIN rail lie across or up and down (v0.8 E190, E286): drawn taller than wide, it's upright, and keeps
  // it as its own. A rail is 35 mm across its way (E251).
  // Given as `upright: undefined`, it was drawn level and stays so however short; not given at all, its shape says.
  if (it.kind === "trunking" || it.kind === "rail") {
    if (it.upright || (!("upright" in item) && it.h > it.w)) it.upright = true;
    else delete it.upright;
  } else if (it.kind !== "device") delete it.upright;
  if (it.kind === "rail") {
    if (it.upright) {
      it.x = r(it.x + it.w / 2 - DIN_RAIL_MM / 2);
      it.w = DIN_RAIL_MM;
    } else {
      it.y = r(it.y + it.h / 2 - DIN_RAIL_MM / 2);
      it.h = DIN_RAIL_MM;
    }
  }
  // A detail gets the next free letter; a frame shows one detail, once, at the largest scale that fits (design-v0.3 §6).
  if (it.kind === "detail") it.letter = nextDetailLetter(project);
  if (it.kind === "frame" && it.surface) {
    // A view of a whole surface (v0.9 E1): on a layout sheet, at a layout scale or the surface's own; with none given, the
    // largest that fits, as a detail's is (v0.9 E534: its scale is chosen as it's placed; the surface's own before).
    const s = project.pages.find((p) => p.id === it.surface);
    if (!s?.surface || !s.ga) throw new OpError("A view shows one of the panel's surfaces");
    delete it.detail;
    it.zoom = it.zoom && viewScales(s).some((n) => Math.abs(1 / n - it.zoom!) < 1e-9) ? it.zoom : 1 / fitViewScale(project, s, !!it.turned);
    const d = detailOf(project, it)!;
    it.w = (it.turned ? d.it.h : d.it.w) * it.zoom;
    it.h = (it.turned ? d.it.w : d.it.h) * it.zoom;
  } else if (it.kind === "frame") {
    const d = it.detail ? detailOf(project, it) : null;
    if (!d) throw new OpError("A frame shows a detail: pick one in Place detail…");
    if (frameOf(project, d.it.id)) throw new OpError(`Detail ${d.it.letter} is already shown in a frame`);
    it.zoom = it.zoom && DETAIL_ZOOMS.includes(it.zoom) ? it.zoom : fitZoom(d.it.w, d.it.h);
    // Turned a quarter turn (v0.8 E187): its detail's size turned.
    it.w = (it.turned ? d.it.h : d.it.w) * it.zoom;
    it.h = (it.turned ? d.it.w : d.it.h) * it.zoom;
  }
  // A door device (v0.8 E189): its device's size, about where it was put, and no text of its own (E184).
  const ds = doorDeviceSize(project, it);
  if (ds) {
    it.x = r(it.x + it.w / 2 - ds.w / 2);
    it.y = r(it.y + it.h / 2 - ds.h / 2);
    it.w = ds.w;
    it.h = ds.h;
    delete it.text;
  }
  page.gaItems.push(it);
  joinHandle(project, page, it);
  onFrameHoles(project, page, [it.id]);
  // A surface's labels follow its first view (v0.9 E534).
  if (isView(it)) syncSurfaceScales(project);
  return it;
}

/**
 * A part over a mounting frame's post or rail (v0.9 E267) goes on its middle line and along it in its holes' 25 mm steps,
 * as it's placed or moved: it's fixed to the frame's own holes.
 */
function onFrameHoles(project: Project, page: Page, ids: string[], moved?: Vec): void {
  if (!project.panel?.frame) return;
  for (const it of page.gaItems ?? []) {
    if (!ids.includes(it.id) || it.dim) continue;
    const at = frameSnapped(project, page, it, moved);
    if (at) [it.x, it.y] = [at.x, at.y];
  }
}

/**
 * An isolator worked through the door (v0.8 E115): placing its body or its handle places or lines up the other,
 * where the backplate is behind that door. The second of the two placed is put in line with the first (where it
 * fits; where it doesn't, it stays where it was put, freed). With the other not placed, it's placed in line, where
 * it fits. With no backplate behind the door, nothing joins.
 */
function joinHandle(project: Project, page: Page, it: GaItem): void {
  const elId = it.kind === "device" && it.refs?.length === 1 ? it.refs[0]! : undefined;
  const el = elId ? project.pages.flatMap((pg) => pg.elements).find((e) => e.id === elId) : undefined;
  if (!el || !hasDoorHandle(el)) return;
  const { body, handle } = placedParts(project, el.id);
  const centred = (c: [number, number], w: number, h: number) => ({ x: Math.round((c[0] - w / 2) * 2) / 2, y: Math.round((c[1] - h / 2) * 2) / 2, w, h });
  if (it.part === "handle") {
    // The handle placed: its body's plate behind this door, or the plate behind the door it's on.
    const plate = body ? body.page : plateBehind(project, it.x + it.w / 2, it.y + it.h / 2);
    const off = plate ? plateOffset(project, plate) : null;
    if (!plate || !off || off.front !== page) return;
    if (body) {
      const want = centred([body.it.x + body.it.w / 2 + off.dx, body.it.y + body.it.h / 2 + off.dy], it.w, it.h);
      if (wontGo(project, page, want, [it.id])) it.free = true;
      else Object.assign(it, { x: want.x, y: want.y });
      return;
    }
    const size = deviceSize(project, el);
    const want = centred([it.x + it.w / 2 - off.dx, it.y + it.h / 2 - off.dy], size.w, size.h);
    if (!wontGo(project, plate, want)) (plate.gaItems ??= []).push({ id: newId("g"), kind: "device", ...want, refs: [el.id] });
    return;
  }
  // The body placed on a backplate behind a door.
  const off = plateOffset(project, page);
  if (!off) return;
  if (handle) {
    if (handle.page !== off.front || handle.it.free) return;
    const want = centred([handle.it.x + handle.it.w / 2 - off.dx, handle.it.y + handle.it.h / 2 - off.dy], it.w, it.h);
    if (wontGo(project, page, want, [it.id])) handle.it.free = true;
    else Object.assign(it, { x: want.x, y: want.y });
    return;
  }
  const s = handleSize(project, el);
  const want = centred([it.x + it.w / 2 + off.dx, it.y + it.h / 2 + off.dy], s.w, s.h);
  if (!wontGo(project, off.front, want)) (off.front.gaItems ??= []).push({ id: newId("g"), kind: "device", ...want, refs: [el.id], part: "handle" });
}

/** A tied body's or handle's partner follows it by `d` (v0.8 E115); refused, saying why, where it can't. */
function partnerFollows(project: Project, page: Page, moved: GaItem[], d: Vec): void {
  for (const it of moved) {
    const elId = it.kind === "device" && it.refs?.length === 1 ? it.refs[0]! : undefined;
    const t = elId ? handleTie(project, elId) : null;
    if (!t) continue;
    const other = it.part === "handle" ? t.body : t.handle;
    if (other.page === page) continue;
    const to = { x: Math.round((other.it.x + d[0]) * 2) / 2, y: Math.round((other.it.y + d[1]) * 2) / 2, w: other.it.w, h: other.it.h };
    const why = wontGo(project, other.page, to, [other.it.id]);
    if (why) throw new OpError(`${it.part === "handle" ? "Its body" : "Its handle"} can't follow: it would go ${why}${other.page.surface ? "" : ` on sheet ${other.page.number}`}. Free its handle to place them apart`);
    other.it.x = to.x;
    other.it.y = to.y;
  }
}

/** *Free its handle* (v0.8 E115): placed and moved apart from its body; or *Line up again*, back in front of it. */
export function setHandleFree(project: Project, elId: string, free: boolean): void {
  const { body, handle } = placedParts(project, elId);
  if (!handle) throw new OpError("Its handle isn't on the panel yet");
  if (free) {
    handle.it.free = true;
    return;
  }
  delete handle.it.free;
  const t = handleTie(project, elId);
  if (!t || !body) {
    handle.it.free = true;
    throw new OpError(body ? "Its body isn't on a backplate behind the door its handle is on" : "Its body isn't on the panel yet");
  }
  const want = { x: Math.round((body.it.x + body.it.w / 2 + t.dx - handle.it.w / 2) * 2) / 2, y: Math.round((body.it.y + body.it.h / 2 + t.dy - handle.it.h / 2) * 2) / 2, w: handle.it.w, h: handle.it.h };
  const why = wontGo(project, handle.page, want, [handle.it.id]);
  if (why) {
    handle.it.free = true;
    throw new OpError(`Its handle can't line up: it would go ${why}`);
  }
  handle.it.x = want.x;
  handle.it.y = want.y;
}

/** Put a dimension on a GA sheet: its points along the axis, its line at `at` across it. */
/**
 * The generic part (v0.4.x M5, v0.9 E226): a tray, a bracket, a grommet, a
 * drawing pocket, a louvre and the like (never an operator screen, which is plant: v0.9 E373), on no schematic, with a name, a tag, a size, a depth
 * and an optional cut-out. It prints its tag and is on the bill of materials.
 */
export function addGaDevice(project: Project, pageId: string, d: { name: string; tag?: string; x: number; y: number; w: number; h: number; depth?: number; cutout?: string }): GaItem {
  return addGaItem(project, pageId, { kind: "device", x: d.x, y: d.y, w: d.w, h: d.h, text: d.name.trim() || "Generic part", ...(d.depth && d.depth > 0 ? { depth: d.depth } : {}), ...(d.tag?.trim() ? { tag: d.tag.trim() } : {}), ...(d.cutout?.trim() ? { cutout: d.cutout.trim() } : {}) });
}

/** A drawing pocket's size to start (v0.9 E285), mm: an A4 one, portrait or landscape, and its depth. */
export const POCKET = { portrait: { w: 240, h: 320 }, landscape: { w: 320, h: 240 }, d: 30 } as const;
/** A UPS sled's depth to start (v0.9 E285), or a shelf's (v0.9 E931), mm, where its part has none. */
export const SLED_D = 200;

/**
 * How a generic part's drawn (v0.9 E285): *Box* (null), *Drawing pocket*, *UPS sled*, *Shelf* or *Louvre*, only how it's
 * drawn (R52), but that what stands on a shelf stands on its floor (v0.9 E931). A pocket starts at an A4 portrait one's
 * size, about its middle, and depth; a sled or a shelf at 200 deep where its part has no depth; one still called
 * *Generic part* takes the shape's name. Its size and depth stay its own after.
 */
export function setGenericShape(project: Project, pageId: string, id: string, shape: GenericShape | null): void {
  offTrunking(project, pageId, () => {
    const it = gaPage(project, pageId).gaItems.find((x) => x.id === id);
    if (!it || !isGeneric(it)) throw new OpError("Only a generic part has a shape");
    if (!shape) {
      delete it.shape;
      seatStanding(gaPage(project, pageId));
      return;
    }
    it.shape = shape;
    if (!it.text?.trim() || it.text.trim() === "Generic part") it.text = SHAPE_NAMES[shape];
    if (shape === "pocket") {
      sizedAbout(it, POCKET.portrait);
      if (!it.depth) it.depth = POCKET.d;
    }
    if ((shape === "sled" || shape === "shelf") && !it.depth) it.depth = SLED_D;
    // What stands on it goes to a shelf's floor, or back to a tray's top (v0.9 E931).
    seatStanding(gaPage(project, pageId));
  });
}
/** A drawing pocket turned to A4 portrait or landscape (v0.9 E285), about its middle. */
export function setPocketPaper(project: Project, pageId: string, id: string, way: "portrait" | "landscape"): void {
  offTrunking(project, pageId, () => {
    const it = gaPage(project, pageId).gaItems.find((x) => x.id === id);
    if (!it || it.shape !== "pocket") throw new OpError("Only a drawing pocket is A4");
    sizedAbout(it, POCKET[way]);
  });
}
const sizedAbout = (it: GaItem, to: { w: number; h: number }) => {
  [it.x, it.y] = [Math.round(it.x + it.w / 2 - to.w / 2), Math.round(it.y + it.h / 2 - to.h / 2)];
  [it.w, it.h] = [to.w, to.h];
};

export function addGaDim(project: Project, pageId: string, dim: GaDim, frame?: string): GaItem {
  if (dim.points.length < 2) throw new OpError("A dimension needs two points at least");
  const page = gaPage(project, pageId);
  if (!sheetTakes(project, page, "dim")) throw new OpError("A dimension doesn't go here");
  // On a detail sheet a dimension belongs to a frame: it measures what the frame shows (design-v0.3 §6).
  if (page.ga.view === "detail" && !page.gaItems.some((f) => f.kind === "frame" && f.id === frame)) throw new OpError("On a layout sheet, a dimension goes in a detail's or a view's frame");
  const it: GaItem = { id: newId("g"), kind: "dim", x: 0, y: 0, w: 1, h: 1, dim: { ...dim, points: dim.points.map((p) => ({ ...p })) }, ...(frame && page.ga.view === "detail" ? { frame } : {}) };
  page.gaItems.push(it);
  return it;
}

export function updateGaItem(project: Project, pageId: string, id: string, patch: Partial<Omit<GaItem, "id" | "kind">>): void {
  return offTrunking(project, pageId, () => updateGaItemAs(project, pageId, id, patch));
}
function updateGaItemAs(project: Project, pageId: string, id: string, patch: Partial<Omit<GaItem, "id" | "kind">>): void {
  const it = gaPage(project, pageId).gaItems.find((x) => x.id === id);
  if (!it) throw new OpError(`No GA item "${id}"`);
  // To a hundredth only: where a builder measures lands on whole millimetres after (v0.9 E2, `wholeMm`).
  const r = (v: number) => Math.round(v * 100) / 100;
  // A tied body or handle typed to a new place: the other follows (v0.8 E115).
  if (patch.x !== undefined || patch.y !== undefined)
    partnerFollows(project, gaPage(project, pageId), [it], [(patch.x !== undefined ? r(patch.x) : it.x) - it.x, (patch.y !== undefined ? r(patch.y) : it.y) - it.y]);
  if (patch.x !== undefined) it.x = r(patch.x);
  if (patch.y !== undefined) it.y = r(patch.y);
  // A detail moved or sized by hand is its own again (v0.8 E376).
  if (it.kind === "detail" && (patch.x !== undefined || patch.y !== undefined || patch.w !== undefined || patch.h !== undefined) && !("around" in patch)) delete it.around;
  // A door device is its device's size, and has no text of its own (v0.8 E184, E189).
  const door = !!doorDevicePart(project, it);
  if (door && (patch.w !== undefined || patch.h !== undefined)) throw new OpError("A door device is its device's size: change it in Devices");
  // Any other part with a device is its device's size (v0.9 E92): turned by *Rotate*, never sized.
  const own = partDeviceSize(project, it);
  if (own && ((patch.w !== undefined && r(patch.w) !== it.w) || (patch.h !== undefined && r(patch.h) !== it.h))) throw new OpError("Its size is its device's: change it in Devices");
  // Trunking's width is picked from its list, never typed or dragged (v0.8 E190): only its length changes here.
  if (it.kind === "trunking") {
    if (it.upright) delete patch.w;
    else delete patch.h;
  }
  // A DIN rail is 35 mm across (v0.8 E251): only its length is typed or dragged.
  if (it.kind === "rail") {
    // By its own way (v0.8 E286), not its longer side.
    if (!it.upright) {
      delete patch.h;
      it.h = DIN_RAIL_MM;
    } else {
      delete patch.w;
      it.w = DIN_RAIL_MM;
    }
  }
  if (patch.w !== undefined) it.w = Math.max(1, r(patch.w));
  if (patch.h !== undefined) it.h = Math.max(1, r(patch.h));
  if (patch.text !== undefined && !door) it.text = patch.text;
  if (patch.tag !== undefined) {
    // Capitals and hyphens (v0.9 E301): PAN1, HMI1.
    if (tagForm(patch.tag)) it.tag = tagForm(patch.tag);
    else delete it.tag;
  }
  if (patch.cutout !== undefined) {
    if (patch.cutout.trim()) it.cutout = patch.cutout.trim();
    else delete it.cutout;
  }
  if (patch.textMm !== undefined && patch.textMm > 0) it.textMm = patch.textMm;
  // A door device's legend (v0.8 E5): its box is laid out to suit, and its hole doesn't move.
  if ("legend" in patch && it.kind === "device") setDoorLegend(it, patch.legend ?? "above");
  // A lamp's or push button's legend through its plate (v0.8 E296): the device doesn't move.
  if ("through" in patch && it.kind === "device") {
    const dp = doorDevicePart(project, it);
    if (patch.through && !(dp && (dp.kind === "lamp" || dp.kind === "pushbutton"))) throw new OpError("A legend through its plate is a lamp's or a push button's");
    if (patch.through) it.through = true;
    else delete it.through;
  }
  // A door device's own legend plate (v0.8 E307): white, adhesive, Ø 4 are its unset; a selector's or a lamp's alike.
  if ("legendPlate" in patch && it.kind === "device") {
    const want = { ...(it.legendPlate ?? {}), ...(patch.legendPlate ?? {}) };
    const lp: NonNullable<GaItem["legendPlate"]> = {};
    if (want.colour && want.colour !== "white" && PLATE_COLOURS.some((c) => c.value === want.colour)) lp.colour = want.colour;
    if (want.fixing === "2" || want.fixing === "4") lp.fixing = want.fixing;
    if (typeof want.holeMm === "number" && want.holeMm > 0 && want.holeMm !== PLATE_HOLE_MM) lp.holeMm = want.holeMm;
    // A label plate's other features (v0.9 E27): a symbol (an arrow's way), its text heights; 5 mm and none are unset.
    if (want.symbol && PLATE_SYMBOLS.some((x) => x.value === want.symbol)) lp.symbol = want.symbol;
    if (lp.symbol === "arrow" && want.arrow && want.arrow !== "up") lp.arrow = want.arrow;
    if (typeof want.textMm === "number" && want.textMm > 0 && want.textMm !== 5) lp.textMm = want.textMm;
    if (typeof want.text2Mm === "number" && want.text2Mm > 0) lp.text2Mm = want.text2Mm;
    if (patch.legendPlate === undefined || !Object.keys(lp).length) delete it.legendPlate;
    else it.legendPlate = lp;
  }
  // A label plate's look (v0.8 E23): White, no symbol, 2 holes, Ø 4 and the first line's height are its unset.
  if (it.kind === "label") {
    if ("colour" in patch) {
      if (patch.colour && patch.colour !== "white" && PLATE_COLOURS.some((c) => c.value === patch.colour)) it.colour = patch.colour;
      else delete it.colour;
    }
    if ("symbol" in patch) {
      if (patch.symbol && PLATE_SYMBOLS.some((c) => c.value === patch.symbol)) it.symbol = patch.symbol;
      else delete it.symbol;
      if (it.symbol !== "arrow") delete it.arrow;
    }
    if ("arrow" in patch) {
      if (patch.arrow && patch.arrow !== "up" && it.symbol === "arrow") it.arrow = patch.arrow;
      else delete it.arrow;
    }
    if ("fixing" in patch) {
      if (patch.fixing === "4" || patch.fixing === "adhesive") it.fixing = patch.fixing;
      else delete it.fixing;
    }
    if ("holeMm" in patch) {
      if (patch.holeMm !== undefined && !(patch.holeMm > 0)) throw new OpError("A hole's diameter is more than 0 mm");
      if (patch.holeMm && patch.holeMm !== PLATE_HOLE_MM) it.holeMm = patch.holeMm;
      else delete it.holeMm;
    }
    if ("text2Mm" in patch) {
      if (patch.text2Mm && patch.text2Mm > 0) it.text2Mm = patch.text2Mm;
      else delete it.text2Mm;
    }
  }
  // A label plate's text place (v0.4.x T12): null, or the middle, clears it.
  if ("textAt" in patch && it.kind === "label") {
    if (patch.textAt) it.textAt = patch.textAt;
    else delete it.textAt;
  }
  if (patch.dim !== undefined && it.kind === "dim") it.dim = { ...it.dim!, ...patch.dim };
  if (patch.letter !== undefined && it.kind === "detail") {
    const letter = patch.letter.trim().toUpperCase();
    if (!letter) throw new OpError("A detail needs a letter");
    if (allDetails(project).some((d) => d.it.id !== it.id && d.it.letter === letter)) throw new OpError(`There's already a detail ${letter}`);
    it.letter = letter;
  }
  if (patch.zoom !== undefined && it.kind === "frame" && it.surface) {
    // A view's scale (v0.9 E1): a layout scale, or its surface's own.
    const s = project.pages.find((p) => p.id === it.surface);
    if (!s || !viewScales(s).some((n) => Math.abs(1 / n - patch.zoom!) < 1e-9)) throw new OpError(`A view's scale is one of ${GA_SCALES.map((n) => `1:${n}`).join(", ")}, or its surface's own`);
    it.zoom = patch.zoom;
  } else if (patch.zoom !== undefined && it.kind === "frame") {
    if (!DETAIL_ZOOMS.includes(patch.zoom)) throw new OpError("A frame's scale is 2:1, 1:1, 1:1.5, 1:2 or 1:5");
    it.zoom = patch.zoom;
  }
  // A part's mounting set by hand (v0.9 E3): one of its device's ticks; anything else back to where it's placed.
  if ("mount" in patch && it.kind === "device") {
    if (patch.mount === "din" || patch.mount === "backplate") it.mount = patch.mount;
    else delete it.mount;
  }
  // A generic part's depth (v0.9 E226): how far out it comes; empty, not known and passed over.
  if ("depth" in patch && isGeneric(it)) {
    if (patch.depth !== undefined && !(Number.isFinite(patch.depth) && patch.depth >= 0)) throw new OpError("A depth is in mm, more than 0");
    if (patch.depth) it.depth = r(patch.depth);
    else delete it.depth;
  }
  // The generic part it stands on (v0.9 E196, E226): put on its top edge, or a shelf's floor (v0.9 E931), wherever it was; none, left where it is.
  if ("stands" in patch) {
    const page = gaPage(project, pageId);
    if (!patch.stands) delete it.stands;
    else {
      if (!canStand(page, it) || doorDevicePart(project, it) || seatOf(project, page, it)) throw new OpError(`${gaItemName(project, it)} can't stand on another part`);
      if (!standsFor(page, it).some((o) => o.id === patch.stands)) throw new OpError("Only a generic part on the same backplate can be stood on");
      it.stands = patch.stands;
      // Upright as it stands: there's no rail to turn it onto.
      if (it.upright) {
        delete it.upright;
        [it.w, it.h] = [it.h, it.w];
      }
      seatStanding(page);
    }
  }
  // A view's tick (v0.9 E1): its surface's dimensions and notes shown, or not.
  if (patch.plain !== undefined && isView(it)) {
    if (patch.plain) it.plain = true;
    else delete it.plain;
  }
  // An earth bar (v0.8 E149, E254): its ways and its thread; its size is worked out from them.
  if (it.kind === "earthbar") {
    if (patch.points !== undefined) {
      if (!Number.isInteger(patch.points) || patch.points < EARTH_BAR_WAYS[0] || patch.points > EARTH_BAR_WAYS[1]) throw new OpError(`An earth bar has ${EARTH_BAR_WAYS[0]} to ${EARTH_BAR_WAYS[1]} ways`);
      it.points = patch.points;
    }
    if (patch.hole !== undefined) {
      const t = patch.hole.trim().toUpperCase();
      if (!(EARTH_BAR_THREADS as readonly string[]).includes(t)) throw new OpError(`An earth bar's thread is ${EARTH_BAR_THREADS.join(", ")}`);
      it.hole = t;
    }
    // Its length and width from its thread and ways, whatever was patched (v0.8 E254), or its device's (v0.9 E213).
    fitEarthBar(it, deviceById(project, it.device));
  }
  syncDetailFrames(project);
}

/**
 * An earth bar on the layout (v0.8 E149, E254), centred where it's put: M5, 10 ways to start, so 270 × 15 mm, lying
 * along. No tag.
 */
export function addEarthBar(project: Project, pageId: string, at: Vec): GaItem {
  return addGaItem(project, pageId, { kind: "earthbar", x: at[0] - EARTH_BAR.w / 2, y: at[1] - EARTH_BAR.h / 2, w: EARTH_BAR.w, h: EARTH_BAR.h, points: EARTH_BAR.points, hole: EARTH_BAR.hole });
}

/**
 * A pan assembly on a backplate (v0.9 E153), centred where it's put: of the device given, else the project's first pan
 * assembly, else one made to start (eight three-pole ways, a 4 pole switch, two bars of twelve each). Tagged PAN1 on.
 */
export function addAssembly(project: Project, pageId: string, at: Vec, deviceId?: string): GaItem {
  let dev = deviceId ? deviceById(project, deviceId) : devicesOf(project).find((d) => d.kind === "assembly");
  if (deviceId && dev?.kind !== "assembly") throw new OpError("That isn't a pan assembly");
  dev ??= addProjectDevice(project, { name: "Pan assembly, 8 way TP", maker: "", part: "", kind: "assembly", ...panSize(PAN_START), pan: { ...PAN_START }, mounting: ["backplate"] });
  const tags = new Set(pansOf(project).map((p) => p.it.tag));
  let n = 1;
  while (tags.has(`PAN${n}`)) n++;
  return addGaItem(project, pageId, { kind: "assembly", x: Math.round(at[0] - dev.w / 2), y: Math.round(at[1] - dev.h / 2), w: dev.w, h: dev.h, device: dev.id, tag: `PAN${n}` });
}

/** *Show pan ways* (v0.9 E153): each way's part says which beside its tag. */
export function setShowPanWays(project: Project, on: boolean): void {
  if (on) project.showPanWays = true;
  else delete project.showPanWays;
}

/**
 * A part put down on a pan assembly (v0.9 E153): its seat, or null away from one or for a part it doesn't take. Refused
 * where something's there already.
 */
function panPlace(project: Project, page: Page, item: Omit<GaItem, "id">, level: { x: number; y: number; w: number; h: number }, ignore?: string): PanSeat | null {
  if (item.kind !== "device" || item.part || !item.refs?.length || !page.gaItems?.some((x) => x.kind === "assembly")) return null;
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  const on = item.refs.map((r) => els.get(r));
  // Draft says what goes on a pan, and where (v0.9 E277): its *Pan way* or *Pan incomer*, wherever it's put down. One
  // without either isn't put on a pan's ways or in its incomer's place by hand.
  const seat = draftSeat(project, page, on, level);
  if (!seat) {
    const by = panSeat(project, page, level, panFitOf(on));
    if (by) throw new OpError(`${gaItemName(project, { ...item, id: "" } as GaItem) || "That"} goes on ${panName(by.asm)} ${by.slot ? "as its incomer by Pan incomer" : "by its Pan way"}, set in Draft in its Properties: Panel puts it there`);
    return null;
  }
  if (seat.pole && seat.rows! > panOf(project, seat.asm).poles) throw new OpError(`That's too wide for one way of ${panName(seat.asm)}`);
  const e = 0.5;
  const at = (b: { x: number; y: number; w: number; h: number }) => page.gaItems!.find((o) => o.kind === "device" && o.id !== ignore && o.x < b.x + b.w - e && b.x < o.x + o.w - e && o.y < b.y + b.h - e && b.y < o.y + o.h - e);
  const there = at(seat.at);
  if (there) throw new OpError(`${panName(seat.asm)}'s ${seat.slot ? "incomer's place" : `way ${seat.pole!.way}`} has ${gaItemName(project, there)} there`);
  return seat;
}

/**
 * A part's way on a pan assembly, set in Draft (v0.9 E277): one of `panWayChoices()`, or null for *Not set*. Panel follows:
 * it's put on that way by itself, placed if it wasn't, moved there if it was; *Not set* takes it off again, back to
 * *Place parts*. `force` keeps one given as it is, for a file's own (a way it isn't fed from, to be said by Check).
 */
export function setPanWay(project: Project, elId: string, key: string | null, opts: { force?: boolean } = {}): void {
  const found = locatedById(project, elId);
  if (!found) throw new OpError("No such part");
  const el = found.el;
  if (key === null) {
    delete el.params.panWay;
    offPan(project, elId);
    return;
  }
  const w = parsePanWay(key);
  if (!w) throw new OpError("Not a way");
  if (!opts.force && !panWayChoices(project, el).some((c) => c.key === key)) {
    const fit = panWayFit(project, el);
    throw new OpError(fit && "why" in fit ? `No way of ${panName(fit.asm)} takes ${el.tag || "it"}: ${fit.why}` : `${el.tag || "That"} can't go on that way: only a free way on the lines it's wired from`);
  }
  // One thing or the other on a pan: on a way, or its incomer.
  if (el.params.panIncomer) {
    delete el.params.panIncomer;
    offPan(project, elId);
  }
  el.params.panWay = panWayKey(w);
  followPan(project, elId);
}

/**
 * A pan assembly's incomer, set in Draft (v0.9 E277): the device that switches a supply onto its lines (a switch
 * disconnector, a moulded-case breaker or a strip's terminals, `canFeedPan`), or null. Panel puts it in the pan's slot by
 * itself; it's one pan's at a time, and a pan has one (a strip's terminals together counting as one).
 */
export function setPanIncomer(project: Project, elId: string, asmId: string | null): void {
  const found = locatedById(project, elId);
  if (!found) throw new OpError("No such part");
  const el = found.el;
  const was = typeof el.params.panIncomer === "string" ? panById(project, el.params.panIncomer) : undefined;
  if (asmId === null) {
    delete el.params.panIncomer;
    // A strip's other terminals still marked keep it in the slot.
    if (!was || !panFeeders(project, was).length) offPan(project, elId);
    else followPan(project);
    return;
  }
  const asm = panById(project, asmId);
  if (!asm) throw new OpError("No such pan assembly");
  if (!canFeedPan(project, el)) throw new OpError(`${el.tag || "That"} can't be a pan's incomer: a switch disconnector, a moulded-case breaker or terminals can`);
  const strip = el.symbol === "terminal" ? String(el.params.strip ?? "X1") : null;
  const other = panFeeders(project, asm).flat().find((e) => e.id !== elId && !(strip !== null && e.symbol === "terminal" && String(e.params.strip ?? "X1") === strip));
  if (other) throw new OpError(`${panName(asm)}'s incomer is ${other.symbol === "terminal" ? `strip ${String(other.params.strip ?? "X1")}` : other.tag || "set"} already`);
  if (el.params.panWay) {
    delete el.params.panWay;
    offPan(project, elId);
  }
  el.params.panIncomer = asm.id;
  followPan(project, elId);
}

/** Why a part on a pan isn't moved, or deleted by itself (v0.9 E277). */
function onPanSaid(project: Project, it: GaItem, off = false): string {
  const el = (it.refs ?? []).map((r) => locatedById(project, r)?.el).find((e) => e?.params.panIncomer || e?.params.panWay);
  const name = gaItemName(project, it) || "It";
  if (el?.params.panIncomer) return `${name} is its pan's incomer, set in Draft (Pan incomer in its Properties): ${off ? "None takes it off" : "Panel follows it"}`;
  return `${name}'s way is set in Draft (Pan way in its Properties): ${off ? "Not set takes it off the pan" : "Panel follows it"}`;
}

/** A part Draft has taken off its pan (v0.9 E277): its item on the pan goes, back to *Place parts*. */
function offPan(project: Project, elId: string): void {
  for (const pg of project.pages) {
    const it = (pg.gaItems ?? []).find((x) => x.kind === "device" && x.refs?.includes(elId) && pg.gaItems!.some((a) => a.kind === "assembly" && x.x < a.x + a.w && a.x < x.x + x.w && x.y < a.y + a.h && a.y < x.y + x.h));
    if (it) pg.gaItems = pg.gaItems!.filter((x) => x.id !== it.id);
  }
}

/**
 * Panel following Draft (v0.9 E277): a part with a *Pan way* or a *Pan incomer* on its pan's surface, where Draft puts it,
 * placed if it wasn't and moved from anywhere else. `only`, the one part to follow; otherwise every one there is.
 */
function followPan(project: Project, only?: string): void {
  if (!pansOf(project).length) return;
  const byEl = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  let cands: ReturnType<typeof gaCandidates> | undefined;
  for (const { it: asm, page } of pansOf(project)) {
    for (const pg of project.pages)
      for (const el of pg.elements) {
        if (only && el.id !== only) continue;
        if (el.params.panIncomer !== asm.id && parsePanWay(el.params.panWay)?.asm !== asm.id) continue;
        const placed = project.pages.flatMap((p) => (p.gaItems ?? []).filter((x) => x.kind === "device" && x.refs?.includes(el.id)).map((x) => ({ p, x })));
        // Not placed yet: as *Place parts* would put it down (read once, and only then).
        const c = placed.length ? undefined : (cands ??= gaCandidates(project, () => "")).find((q) => q.refs.includes(el.id));
        const level = placed[0] ? (placed[0].x.upright ? { x: 0, y: 0, w: placed[0].x.h, h: placed[0].x.w } : { x: 0, y: 0, w: placed[0].x.w, h: placed[0].x.h }) : c ? { x: 0, y: 0, w: c.w, h: c.h } : null;
        if (!level) continue;
        const refs = placed[0]?.x.refs ?? c?.refs ?? [el.id];
        const seat = draftSeat(project, page, refs.map((r) => byEl.get(r)), level);
        if (!seat) continue;
        const go = seat.at;
        const here = placed.find((q) => q.p.id === page.id)?.x;
        for (const q of placed) if (q.x !== here) q.p.gaItems = q.p.gaItems!.filter((x) => x.id !== q.x.id);
        if (here) {
          [here.x, here.y, here.w, here.h] = [go.x, go.y, go.w, go.h];
          if (seat.slot) delete here.upright;
          else here.upright = true;
        } else {
          addGaItem(project, page.id, { kind: "device", x: go.x, y: go.y, w: go.w, h: go.h, refs, ...(seat.slot ? {} : { upright: true }) });
        }
      }
  }
}

/**
 * Nothing is put down on trunking, nor trunking on it (v0.8 E287): `fn` (a layout edit) is refused whole where it leaves
 * a device or an earth bar newly on a run of trunking on that sheet, so it goes back where it was, with a plain message.
 * One there already (from a file) isn't moved by this, and isn't refused for staying. Nothing is pushed aside (R31).
 */
function offTrunking<T>(project: Project, pageId: string, fn: () => T): T {
  const page = project.pages.find((p) => p.id === pageId);
  const key = (c: { item: GaItem; run: GaItem }) => `${c.item.id}|${c.run.id}`;
  const before = new Set(page?.ga ? onTrunking(page).map(key) : []);
  // Where each item was (v0.9 E2): what this moves, sizes or adds, on any layout (a handle follows its body through the
  // door), lands on whole millimetres where a builder measures.
  const box = (it: GaItem) => `${it.x}|${it.y}|${it.w}|${it.h}`;
  const was = new Map(project.pages.flatMap((p) => (p.gaItems ?? []).map((it) => [it.id, box(it)] as const)));
  const out = fn();
  for (const p of project.pages) for (const it of p.gaItems ?? []) if (was.get(it.id) !== box(it)) wholeMm(project, p, it);
  const after = project.pages.find((p) => p.id === pageId);
  const fresh = after?.ga ? onTrunking(after).filter((c) => !before.has(key(c))) : [];
  if (fresh.length) {
    const c = fresh[0]!;
    throw new OpError(c.item.kind === "earthbar" ? "An earth bar can't sit on trunking" : `${gaItemName(project, c.item)} can't sit on trunking`);
  }
  return out;
}

export function moveGaItems(project: Project, pageId: string, ids0: string[], d: Vec, opts: { alone?: boolean } = {}): void {
  offTrunking(project, pageId, () => moveGaItemsAs(project, pageId, ids0, d, opts));
}
function moveGaItemsAs(project: Project, pageId: string, ids0: string[], d: Vec, opts: { alone?: boolean } = {}): void {
  const page = gaPage(project, pageId);
  // A rail carries its kit with it (v0.8 E253), unless moved alone (Alt and a drag).
  const ids = opts.alone ? ids0 : withRailKit(page, ids0, project);
  // What's on a pan is where Draft puts it (v0.9 E277): it moves with its pan, never by itself.
  if (d[0] || d[1])
    for (const it of page.gaItems) {
      const seat = ids.includes(it.id) ? seatOf(project, page, it) : null;
      if (seat && !ids.includes(seat.asm.id)) throw new OpError(onPanSaid(project, it));
    }
  // A tied body or handle moved: the other follows, through the door (v0.8 E115).
  partnerFollows(project, page, page.gaItems.filter((it) => ids.includes(it.id) && !it.dim), [Math.round(d[0] * 100) / 100, Math.round(d[1] * 100) / 100]);
  for (const it of page.gaItems) {
    if (!ids.includes(it.id)) continue;
    // A detail moved without its item is its own again (v0.8 E376); moved with it, it stays its.
    if (it.kind === "detail" && it.around && !ids.includes(it.around)) delete it.around;
    if (it.dim) {
      // A dimension moves its line, across its axis; its points stay on what they measure.
      it.dim.at = Math.round((it.dim.at + (it.dim.axis === "h" ? d[1] : d[0])) * 2) / 2;
      continue;
    }
    // To a hundredth: whole millimetres where a builder measures follow (v0.9 E2).
    it.x = Math.round((it.x + d[0]) * 100) / 100;
    it.y = Math.round((it.y + d[1]) * 100) / 100;
  }
  onFrameHoles(project, page, ids, d);
  // What stands on a part (v0.9 E196, E226), moved by itself clear of it, is off it; near it, back on its top edge.
  for (const it of page.gaItems) {
    const under = it.stands && ids.includes(it.id) && !ids.includes(it.stands) ? standUnder(page, it) : undefined;
    if (under && offStand(under, it)) delete it.stands;
  }
  seatStanding(page);
}

/** Turn items a quarter turn (swap width and height) about their centres. A door device isn't turned (v0.8 E189). */
export function rotateGaItems(project: Project, pageId: string, ids: string[]): void {
  return offTrunking(project, pageId, () => rotateGaItemsAs(project, pageId, ids));
}
function rotateGaItemsAs(project: Project, pageId: string, ids: string[]): void {
  for (const it of gaPage(project, pageId).gaItems) {
    // A detail's box isn't turned (v0.8 E187: only a frame's showing of it turns).
    if (!ids.includes(it.id) || it.dim || it.kind === "detail" || it.kind === "assembly" || it.stands || doorDevicePart(project, it) || seatOf(project, gaPage(project, pageId), it)) continue;
    // A frame turns its showing of its detail a quarter turn, or back (v0.8 E187); the detail itself doesn't turn.
    if (it.kind === "frame") {
      if (it.turned) delete it.turned;
      else it.turned = true;
    }
    // A run of trunking or a DIN rail turned keeps its width and length (v0.8 E190, E286): R is what turns its way.
    if (it.kind === "trunking" || it.kind === "rail") {
      if (it.upright) delete it.upright;
      else it.upright = true;
    }
    const cx = it.x + it.w / 2;
    const cy = it.y + it.h / 2;
    [it.w, it.h] = [it.h, it.w];
    it.x = Math.round((cx - it.w / 2) * 2) / 2;
    it.y = Math.round((cy - it.h / 2) * 2) / 2;
  }
}

/**
 * Trunking's width (v0.8 E190), one of `TRUNKING_WIDTHS`, about the run's centre line; its length and the way it lies
 * kept.
 */
export function setTrunkingWidth(project: Project, pageId: string, id: string, width: number): void {
  return offTrunking(project, pageId, () => setTrunkingWidthAs(project, pageId, id, width));
}
function setTrunkingWidthAs(project: Project, pageId: string, id: string, width: number): void {
  const it = gaPage(project, pageId).gaItems.find((x) => x.id === id);
  if (!it || it.kind !== "trunking") throw new OpError("Pick a run of trunking");
  if (!TRUNKING_WIDTHS.includes(width)) throw new OpError(`Trunking comes ${TRUNKING_WIDTHS.slice(0, -1).join(", ")} or ${TRUNKING_WIDTHS.at(-1)} mm wide`);
  const r = (v: number) => Math.round(v * 2) / 2;
  if (it.upright) {
    it.x = r(it.x + it.w / 2 - width / 2);
    it.w = width;
  } else {
    it.y = r(it.y + it.h / 2 - width / 2);
    it.h = width;
  }
}

/** Trunking's depth (v0.9 E18), mm, set beside its width; null clears it. */
export function setTrunkingDepth(project: Project, pageId: string, id: string, depth: number | null): void {
  const it = gaPage(project, pageId).gaItems.find((x) => x.id === id);
  if (!it || it.kind !== "trunking") throw new OpError("Pick a run of trunking");
  if (depth === null) {
    delete it.depth;
    return;
  }
  if (!(depth > 0) || depth > 500) throw new OpError("Trunking's depth is in mm, more than 0");
  it.depth = Math.round(depth);
}

/** A device ticked for the backplate and not a DIN rail (v0.9 E3): placed where it's put, never onto a rail. */
const screwedOnly = (m: readonly string[] | undefined): boolean => !!m?.includes("backplate") && !m.includes("din");

/**
 * A device placed on a layout (v0.8 E195): on a rail it goes against its neighbour, or in between two that touch with
 * the ones after it pushed along; `free` (Alt) where it's put. Refused, nothing changed, where they'd run off the rail.
 */
export function placeGaDevice(project: Project, pageId: string, item: Omit<GaItem, "id">, opts: { free?: boolean } = {}): GaItem {
  const page = gaPage(project, pageId);
  // Screwed to the backplate, it goes where it's put; on an upright rail, turned (v0.8 E378).
  // Ticked for the backplate and not a DIN rail (v0.9 E3): where it's put.
  // On a pan assembly's way or in its slot (v0.9 E153), where it takes it.
  const seat = panPlace(project, page, item, item);
  const at = seat ? { ...seat.at, turned: !seat.slot, pushes: [] } : placeOnRail(page, item, { free: opts.free, backplate: screwedOnly(gaItemDevice(project, { ...item, id: "" } as GaItem)?.mounting), project });
  if ("error" in at) throw new OpError(at.error);
  for (const p of at.pushes) moveGaItems(project, pageId, [p.id], [p.dx, p.dy]);
  const it = addGaItem(project, pageId, { ...item, x: at.x, y: at.y, w: at.w, h: at.h });
  if (at.turned) it.upright = true;
  return it;
}

/** A device dragged on a layout (v0.8 E195): as placing, the one dragged left out of the row it's dropped into. */
export function dropGaDevice(project: Project, pageId: string, id: string, to: { x: number; y: number }, opts: { free?: boolean; typed?: boolean } = {}): void {
  const page = gaPage(project, pageId);
  const it = page.gaItems.find((x) => x.id === id);
  if (!it) throw new OpError(`No GA item "${id}"`);
  // As it stands on a level rail, its width along it; turned onto an upright rail or back (v0.8 E378).
  const level = it.upright ? { x: to.x + it.w / 2 - it.h / 2, y: to.y + it.h / 2 - it.w / 2, w: it.h, h: it.w } : { x: to.x, y: to.y, w: it.w, h: it.h };
  const seat = panPlace(project, page, it, level, id);
  // On a pan, where Draft puts it (v0.9 E277): it isn't dragged to another way, nor off it.
  if (seat && Math.hypot(seat.at.x - level.x, seat.at.y - level.y) > 5 && seatOf(project, page, it)) throw new OpError(onPanSaid(project, it));
  // A moulded-case breaker (v0.9 E268) is screwed down, never on a rail, whatever its device's ticks.
  const dev = gaItemDevice(project, it);
  const at = seat ? { ...seat.at, turned: !seat.slot, pushes: [] } : it.kind === "device" ? placeOnRail(page, level, { free: opts.free, typed: opts.typed, ignore: [id], backplate: screwedOnly(dev?.mounting) || isMccb(dev), project }) : null;
  if (at && "error" in at) throw new OpError(at.error);
  const go = at ?? { x: to.x, y: to.y, w: it.w, h: it.h, turned: !!it.upright, pushes: [] };
  for (const p of go.pushes) moveGaItems(project, pageId, [p.id], [p.dx, p.dy]);
  // Back on its seat on a pan (v0.9 E277): put there, not moved there, as nothing on a pan moves by itself.
  if (seat) [it.x, it.y] = [go.x, go.y];
  else moveGaItems(project, pageId, [id], [go.x - it.x, go.y - it.y]);
  it.w = go.w;
  it.h = go.h;
  if (go.turned) it.upright = true;
  else delete it.upright;
}

/** *Close up* (v0.8 E195): the run of devices touching the far side of a gap in a row moves back along the rail by it. */
export function closeUpGap(project: Project, pageId: string, gap: { rail: string; x: number; w: number }): void {
  const page = gaPage(project, pageId);
  const rail = page.gaItems.find((x) => x.id === gap.rail);
  if (!rail) return;
  // Its strips in the row (v0.9 E397): a run closing up stops at one, as a strip's place is its rail's.
  const row = railRow(page, rail, [], project);
  let end = gap.x + gap.w;
  const run: string[] = [];
  for (const d of row) {
    if (d.x < end - 0.6) continue;
    if (d.x > end + 0.6 || placedStripOf(d)) break;
    // Nothing else has come into the gap since.
    run.push(d.id);
    end = d.x + d.w;
  }
  if (row.some((d) => d.x + d.w > gap.x + 0.6 && d.x < gap.x + gap.w - 0.6)) throw new OpError("Something's in the gap now: nothing moved");
  if (run.length) moveGaItems(project, pageId, run, [-gap.w, 0]);
}

/**
 * The arrow keys on a layout (v0.8 E200): what's selected moved by `d`, stopped as a drag is, at the sheet's drawing
 * area, and a device on a level rail along it only. Returns how many were held to their rail.
 */
export function nudgeGaItems(project: Project, pageId: string, ids: string[], d: Vec): number {
  const page = gaPage(project, pageId);
  // A rail nudged takes its kit (v0.8 E253): what's on a rail that moves with it isn't held to it.
  const all = withRailKit(page, ids, project);
  for (const it of page.gaItems) if (it.kind === "detail" && it.around && all.includes(it.id) && !all.includes(it.around)) delete it.around;
  const moving = page.gaItems.filter((i) => all.includes(i.id) && !i.dim);
  const railed = moving.filter((i) => {
    const r = i.kind === "device" ? railUnder(page, i) : null;
    return !!r && !all.includes(r.id) && Math.abs(i.y + i.h / 2 - (r.y + r.h / 2)) < 1;
  });
  let [dx, dy] = d;
  if (dy && railed.length) dy = 0;
  // Kept on the sheet's drawing area.
  const f = gaFrame(project, page);
  const lo = sheetToGa(f, [0, 0]);
  const hi = sheetToGa(f, [AREA_UNITS.w, AREA_UNITS.h]);
  for (const i of moving) {
    if (dx < 0) dx = Math.max(dx, Math.min(0, lo[0] - i.x));
    if (dx > 0) dx = Math.min(dx, Math.max(0, hi[0] - i.x - i.w));
    if (dy < 0) dy = Math.max(dy, Math.min(0, lo[1] - i.y));
    if (dy > 0) dy = Math.min(dy, Math.max(0, hi[1] - i.y - i.h));
  }
  if (dx || dy) moveGaItems(project, pageId, ids, [dx, dy]);
  return d[1] && railed.length ? railed.length : 0;
}

/**
 * Ctrl+D on a layout (v0.8 E191): a copy of each selected rail, run of trunking, label plate, dimension and earth bar,
 * `d` down and across; a plate's copy takes the next tag. A device (a schematic part, placed once), a detail and a
 * frame aren't copied. A dimension copied with what it measures measures the copies; alone, it measures the same
 * things, its line `d` further out. Returns the copies' ids.
 */
export function duplicateGaItems(project: Project, pageId: string, ids: string[], d: Vec): string[] {
  return offTrunking(project, pageId, () => duplicateGaItemsAs(project, pageId, ids, d));
}
function duplicateGaItemsAs(project: Project, pageId: string, ids: string[], d: Vec): string[] {
  const page = gaPage(project, pageId);
  return putGaItems(project, pageId, page.gaItems.filter((it) => ids.includes(it.id)), d);
}
/** Copies of a layout's items put on a surface, `d` from where they stood (v0.9 E230): what *Ctrl+D* copies, from the same surface or another. */
export function pasteGaItems(project: Project, pageId: string, items: readonly GaItem[], d: Vec): string[] {
  const page = project.pages.find((p) => p.id === pageId);
  if (!page?.ga) throw new OpError("What was copied goes on the panel: open Panel to paste it");
  if (!page.surface && items.some((it) => it.kind !== "dim")) throw new OpError("What was copied goes on one of the panel's surfaces: open Panel to paste it");
  return offTrunking(project, pageId, () => putGaItems(project, pageId, items, d));
}
function putGaItems(project: Project, pageId: string, items: readonly GaItem[], d: Vec): string[] {
  const picked = items.filter(duplicable);
  const map = new Map<string, string>();
  const out: string[] = [];
  for (const it of picked.filter((x) => x.kind !== "dim")) {
    const { id: _id, plateNo: _n, ...rest } = JSON.parse(JSON.stringify(it)) as GaItem;
    const c = addGaItem(project, pageId, { ...rest, x: it.x + d[0], y: it.y + d[1] });
    map.set(it.id, c.id);
    out.push(c.id);
  }
  for (const it of picked.filter((x) => x.kind === "dim")) {
    const { id: _id, ...rest } = JSON.parse(JSON.stringify(it)) as GaItem;
    const dim = rest.dim!;
    dim.points = dim.points.map((q) => (q.item && map.has(q.item) ? { ...q, item: map.get(q.item)!, v: q.v + (dim.axis === "h" ? d[0] : d[1]) } : q));
    dim.at += dim.axis === "h" ? d[1] : d[0];
    const c = addGaItem(project, pageId, { ...rest, dim });
    out.push(c.id);
  }
  return out;
}

export function deleteGaItems(project: Project, pageId: string, ids: string[]): void {
  const page = gaPage(project, pageId);
  // What's on a pan is Draft's (v0.9 E277): it goes off by its Pan way or Pan incomer, or with its pan.
  for (const it of page.gaItems) {
    const seat = ids.includes(it.id) ? seatOf(project, page, it) : null;
    if (seat && !ids.includes(seat.asm.id)) throw new OpError(onPanSaid(project, it, true));
  }
  // A frame's dimensions go with it.
  const gone = new Set([...ids, ...page.gaItems.filter((x) => x.frame && ids.includes(x.frame)).map((x) => x.id)]);
  page.gaItems = page.gaItems.filter((x) => !gone.has(x.id));
  detachDims(project, gone);
  // A detail's frame goes with it.
  for (const pg of project.pages) {
    const frames = new Set((pg.gaItems ?? []).filter((it) => it.kind === "frame" && it.detail && ids.includes(it.detail)).map((it) => it.id));
    if (frames.size) pg.gaItems = pg.gaItems!.filter((it) => !frames.has(it.id) && !(it.frame && frames.has(it.frame)));
  }
  // So does a plate shown on a sheet (v0.9 E926).
  dropGonePlates(project);
  // A view gone, its surface's labels follow the view that's first now (v0.9 E534).
  syncSurfaceScales(project);
}

/** Dimension points on items that have gone stay where they were. */
function detachDims(project: Project, gone: Set<string>): void {
  for (const pg of project.pages)
    for (const it of pg.gaItems ?? [])
      for (const p of it.dim?.points ?? [])
        if (p.item && gone.has(p.item)) {
          delete p.item;
          delete p.edge;
        }
}

/**
 * The panel's data and build notes set (v0.9 E14; v0.9 E537, one grid), in its Panel window: their rows, each one value
 * and its two ticks, and their order, held once on the project; every Panel data and Build notes table follows.
 */
export function setPanelData(project: Project, rows: PanelDataRow[]): void {
  project.panelData = panelDataJson(rows);
}

/** Change a generic GA size for this project (null: back to the generic one). */
/** The panel's rules of thumb (v0.9 E9): a figure set, or null for its usual one. */
export function setLayoutRules(project: Project, patch: { trunkingRoom?: number | null; spareRail?: number | null; markSpacing?: number | null; doorEdge?: number | null; doorThickness?: number | null }): void {
  const r = { ...(project.layoutRules ?? {}) };
  for (const k of ["trunkingRoom", "spareRail", "markSpacing", "doorEdge", "doorThickness"] as const) {
    if (!(k in patch)) continue;
    const v = patch[k];
    if (v === null || v === undefined) delete r[k];
    else if (!(v >= 0) || (k === "spareRail" && v > 100) || (k === "doorThickness" && !(v > 0)))
      throw new OpError(k === "spareRail" ? "Spare rail is a percentage, 0 to 100" : k === "doorThickness" ? "The door's thickness is in mm, more than 0" : "That figure is in mm, 0 or more");
    else r[k] = v;
  }
  if (Object.keys(r).length) project.layoutRules = r;
  else delete project.layoutRules;
}

/**
 * A figure of the rules of thumb's terminal table typed over (v0.9 E399, V3): a width, a fused block's width or a
 * height, by connection, or one of its own (a bracket, a plate, a partition, the tolerance, the markers' side); `null`
 * sets it back to Ferrule's. One that's Ferrule's own isn't kept.
 */
export function setTermFigure(project: Project, key: "width" | "fusedWidth" | "height" | "bracket" | "plate" | "partition" | "tolerance" | "markers", v: number | "field" | "panel" | "both" | null, at?: { connection: TermConnection; col: string }): void {
  const rules = { ...(project.layoutRules ?? {}) };
  const t: TermFiguresOwn = JSON.parse(JSON.stringify(rules.terminals ?? {}));
  if (key === "width" || key === "fusedWidth" || key === "height") {
    if (!at) throw new OpError("Which connection and column");
    if (v !== null && !(typeof v === "number" && v > 0)) throw new OpError("That figure is in mm, more than 0");
    const table = (t[key] ?? {}) as Partial<Record<TermConnection, Partial<Record<string, number>>>>;
    const row = { ...table[at.connection] };
    const start = (TERM_FIGURES[key][at.connection] as Record<string, number>)[at.col];
    if (v === null || v === start) delete row[at.col];
    else row[at.col] = v as number;
    if (Object.keys(row).length) table[at.connection] = row;
    else delete table[at.connection];
    if (Object.keys(table).length) (t as Record<string, unknown>)[key] = table;
    else delete t[key];
  } else if (key === "markers") {
    if (v === null || v === TERM_FIGURES.markers) delete t.markers;
    else if (v === "field" || v === "panel" || v === "both") t.markers = v;
    else throw new OpError("The markers go to the field side, the panel side or both");
  } else {
    if (v !== null && !(typeof v === "number" && (key === "tolerance" ? v >= 0 : v > 0))) throw new OpError(key === "tolerance" ? "The tolerance is in mm, 0 or more" : "That figure is in mm, more than 0");
    if (v === null || v === TERM_FIGURES[key]) delete t[key];
    else t[key] = v as number;
  }
  if (Object.keys(t).length) rules.terminals = t;
  else delete rules.terminals;
  if (Object.keys(rules).length) project.layoutRules = rules;
  else delete project.layoutRules;
}

/**
 * The size a kind of part is drawn at with no device, in mm: a figure of the project's own, or Ferrule's again where it's
 * emptied, or typed as Ferrule has it (v0.9 E820); with no size at all, both.
 */
export function setGaSize(project: Project, key: string, size: { w?: number | null; h?: number | null } | null): void {
  const start = GA_SIZES[key];
  if (!start) throw new OpError(`No kind of part "${key}"`);
  const own = { ...project.gaSizes?.[key] };
  for (const k of ["w", "h"] as const) {
    const v = size ? size[k] : null;
    if (v === undefined) continue;
    if (v !== null && !(v > 0)) throw new OpError("A size is in mm, more than 0");
    if (v === null || v === start[k]) delete own[k];
    else own[k] = v;
  }
  const all = { ...project.gaSizes, [key]: own };
  if (!Object.keys(own).length) delete all[key];
  if (Object.keys(all).length) project.gaSizes = all;
  else delete project.gaSizes;
}

// ---------------------------------------------------------------------------
// Device table (GA): devices with real sizes, from the shared library or the project's own

function devicesOf(project: Project): ProjectDevice[] {
  if (!project.devices) project.devices = [];
  return project.devices;
}

/**
 * Bring a library device into the project (v0.8 E114): a copy with an id of the project's own and the
 * library's serial. It never overwrites: a device the project has already (the same serial) is returned
 * as it is, for a sync to bring together by hand.
 */
export function useLibraryDevice(project: Project, entry: DeviceEntry): ProjectDevice {
  const list = devicesOf(project);
  const have = entry.serial ? list.find((d) => d.serial === entry.serial) : undefined;
  if (have) return have;
  const copy: ProjectDevice = { ...projectCopy(entry), id: newId("dev") };
  list.push(copy);
  return copy;
}

/** *Bring in as new* (v0.8 E114): a library device in beside the project's own, with a new serial and a name of its own. */
export function bringInAsNew(project: Project, entry: DeviceEntry): ProjectDevice {
  const list = devicesOf(project);
  const copy: ProjectDevice = { ...projectCopy(entry), id: newId("dev"), serial: newSerial(), name: nextName(entry.name, list.map((d) => d.name)) };
  list.push(copy);
  return copy;
}

/** *Duplicate* (v0.8 E114): a new device like this one, with a new serial, named *Name (2)*, used by nothing yet. */
export function duplicateProjectDevice(project: Project, id: string): ProjectDevice {
  const list = devicesOf(project);
  const d = list.find((x) => x.id === id);
  if (!d) throw new OpError(`No device "${id}" in this project`);
  const copy: ProjectDevice = { ...clone(d), id: newId("dev"), serial: newSerial(), name: nextName(d.name, list.map((x) => x.name)) };
  list.splice(list.indexOf(d) + 1, 0, copy);
  return copy;
}

/**
 * *Sync to this project* (v0.8 E114): the project's device with the library device's serial takes the
 * ticked fields as the library has them. What has it follows (a GA's sizes, DE-91).
 */
export function syncFromLibrary(project: Project, entry: DeviceEntry, fields: string[]): ProjectDevice {
  const dev = devicesOf(project).find((d) => d.serial === entry.serial);
  if (!dev) throw new OpError(`${entry.name} isn't in this project`);
  updateProjectDevice(project, dev.id, syncPatch(entry, fields) as Partial<ProjectDevice>);
  return dev;
}

/** A device made in this project, with a serial of its own unless it's given one. */
export function addProjectDevice(project: Project, d: Omit<ProjectDevice, "id" | "serial"> & { serial?: string }): ProjectDevice {
  if (!d.name.trim()) throw new OpError("A device needs a name");
  if (!(d.w > 0) || !(d.h > 0)) throw new OpError("A device needs a width and height");
  const list = devicesOf(project);
  const serial = d.serial && isSerial(d.serial) && !list.some((x) => x.serial === d.serial) ? d.serial : newSerial();
  const dev: ProjectDevice = { ...d, name: d.name.trim(), id: newId("dev"), serial };
  if (dev.ways !== undefined && dev.ways >= 1) dev.ways = Math.floor(dev.ways);
  else delete dev.ways;
  list.push(dev);
  return dev;
}

export function updateProjectDevice(project: Project, id: string, patch: Partial<Omit<ProjectDevice, "id" | "serial">>, /** A point of its renamed in it. */ renamed?: { from: string; to: string }): FollowedDevice | undefined {
  const dev = devicesOf(project).find((d) => d.id === id);
  if (!dev) throw new OpError(`No device "${id}" in this project`);
  const before = { points: dev.points, terminals: dev.terminals };
  const old = { w: dev.w, h: dev.h };
  if (patch.name !== undefined) {
    if (!patch.name.trim()) throw new OpError("A device needs a name");
    dev.name = patch.name.trim();
  }
  if (patch.has !== undefined) dev.has = patch.has;
  if (patch.maker !== undefined) dev.maker = patch.maker.trim();
  if (patch.part !== undefined) dev.part = patch.part.trim();
  if (patch.kind !== undefined) dev.kind = patch.kind;
  if (patch.w !== undefined && patch.w > 0) dev.w = patch.w;
  if (patch.h !== undefined && patch.h > 0) dev.h = patch.h;
  if (patch.d !== undefined && patch.d >= 0) dev.d = patch.d;
  // What it takes, gives and draws (v0.5 A38): a value or nothing, never 0.
  for (const k of ["va", "ratingVa", "efficiency", "poles", "ways", "ratedA"] as const) {
    if (!(k in patch)) continue;
    const v = patch[k];
    if (v === undefined || v === null || !(v > 0)) {
      delete dev[k];
      continue;
    }
    if (!Number.isFinite(v) || (k === "efficiency" && v > 1)) throw new OpError(k === "efficiency" ? "An efficiency is a percentage up to 100" : "Give a number");
    dev[k] = k === "poles" || k === "ways" ? Math.floor(v) : v;
  }
  if ("prints" in patch) {
    const t = patch.prints?.trim();
    if (t) dev.prints = t;
    else delete dev.prints;
  }
  // Its door cut-out (v0.8 E297): as typed, or nothing (each door device's own stands).
  if ("cutout" in patch) {
    const t = patch.cutout?.trim();
    if (t && !CUTOUT_RE.test(t)) throw new OpError("Type a cut-out in mm: 22.3 round, or 92 x 92");
    if (t) dev.cutout = t;
    else delete dev.cutout;
  }
  // How it's mounted (v0.8 E378); its own legend plate (E377).
  if ("mounting" in patch) {
    // Ticks (v0.9 E3): one or more ways it can be mounted; none ticked, none held.
    const m = parseMounting(patch.mounting);
    // An energy meter's put on the door (v0.9 E157) starts at a panel meter's front, 96 × 96 in a 92 × 92 hole, where
    // nothing of its own was set: its size and its cut-out are its device's from then on.
    const usual = gaSizes(project).panelPlant!;
    if (m.includes("door") && !dev.mounting?.includes("door") && !dev.cutout && dev.w === usual.w && dev.h === usual.h && project.plant.some((x) => x.device === dev.id && x.mark === "meter"))
      Object.assign(dev, { w: METER_FRONT.w, h: METER_FRONT.h, cutout: METER_FRONT.cutout });
    if (m.length) dev.mounting = m;
    else delete dev.mounting;
  }
  // Its clearances (v0.9 E9): mm; empty, the panel's own (v0.9 E142), and 0 none.
  for (const k of ["clearAbove", "clearBelow"] as const) {
    if (!(k in patch)) continue;
    const n = patch[k];
    if (n !== undefined && !(n >= 0)) throw new OpError("A clearance is in mm, 0 or more");
    if (n !== undefined) dev[k] = n;
    else delete dev[k];
  }
  // What a pan assembly is made of (v0.9 E153): its size follows its parts until it's typed, as it did.
  if ("kind" in patch || "pan" in patch) {
    if (dev.kind === "assembly") {
      const was = dev.pan;
      const next = parsePan({ ...(was ?? PAN_START), ...(patch.pan ?? {}) });
      const start = panSize(was ?? next);
      const own = !!was && (dev.w !== start.w || dev.h !== start.h);
      dev.pan = next;
      if (!own && patch.w === undefined && patch.h === undefined) Object.assign(dev, { w: panSize(next).w, h: panSize(next).h }, dev.d && dev.d !== start.d ? {} : { d: panSize(next).d });
    } else delete dev.pan;
  }
  // A push button with a lamp in it (v0.9 E156): unticked, what's its lamp's goes.
  if ("illuminated" in patch) {
    if (patch.illuminated && dev.kind === "pushbutton") dev.illuminated = true;
    else if (dev.illuminated) {
      delete dev.illuminated;
      delete dev.takes;
      delete dev.va;
    }
  }
  // Its style (v0.9 E151, E158): a selector's, a switch disconnector's; a *Modular* one and a *Block* have no handle (v0.9 E187).
  if ("style" in patch) {
    const v = styleOf(dev.kind, patch.style);
    // Made a moulded-case breaker (v0.9 E268), it takes its usual size, unless one's given with it: typed over after.
    if (v === "mccb" && dev.style !== "mccb" && patch.w === undefined && patch.h === undefined) Object.assign(dev, mccbSize(dev.poles));
    // Made a block (v0.9 E271), the same: a real 250 A one's size, 3 pole or 4.
    if (v === "block" && dev.style !== "block" && patch.w === undefined && patch.h === undefined) Object.assign(dev, blockSize);
    if (v) dev.style = v;
    else delete dev.style;
  }
  if (!hasFront(dev)) {
    delete dev.handleW;
    delete dev.handleH;
  }
  if (noShaft(dev)) {
    delete dev.handle;
    delete dev.leverLength;
    // A block's lever has its colours (v0.9 E271), red or black.
    if (dev.style !== "block") delete dev.handleColours;
  }
  // A door isolator's handle's, or a cam switch's front plate's, own size (v0.9 E93), and an isolator's colours (E98).
  for (const k of ["handleW", "handleH"] as const) {
    if (!(k in patch)) continue;
    const n = patch[k];
    if (n !== undefined && !(n > 0)) throw new OpError("A handle's size is in mm, more than 0");
    if (n && hasFront(dev)) dev[k] = n;
    else delete dev[k];
  }
  // How far it stands in front of the door (v0.9 E127).
  if ("proud" in patch) {
    if (patch.proud !== undefined && !(patch.proud > 0)) throw new OpError("How far it stands proud is in mm, more than 0");
    if (patch.proud) dev.proud = patch.proud;
    else delete dev.proud;
  }
  if ("handleColours" in patch) {
    if (patch.handleColours === "black-grey" && dev.kind === "isolator") dev.handleColours = "black-grey";
    else delete dev.handleColours;
  }
  // A contactor's auxiliaries built in (v0.9 E276): none, the start, isn't kept.
  if ("builtInAux" in patch) {
    if (dev.kind === "contactor" && (patch.builtInAux === "no" || patch.builtInAux === "nc" || patch.builtInAux === "nonc")) dev.builtInAux = patch.builtInAux;
    else delete dev.builtInAux;
  }
  // Its added contact block (v0.9 E276, ruled 22 Dec 2026): its size proud of it, and its part.
  if ("auxBlockD" in patch) {
    if (dev.kind === "contactor" && typeof patch.auxBlockD === "number" && patch.auxBlockD > 0) dev.auxBlockD = patch.auxBlockD;
    else delete dev.auxBlockD;
  }
  if ("auxBlockPart" in patch) {
    if (dev.kind === "contactor" && patch.auxBlockPart?.trim()) dev.auxBlockPart = patch.auxBlockPart.trim();
    else delete dev.auxBlockPart;
  }
  // An isolator's door handle (v0.9 E7): a lever keeps its length; back to rotary, its length goes.
  if ("handle" in patch) {
    if (patch.handle === "lever" && !noShaft(dev)) dev.handle = "lever";
    else {
      delete dev.handle;
      delete dev.leverLength;
    }
  }
  if ("leverLength" in patch) {
    const n = patch.leverLength;
    if (n !== undefined && !(n > 0)) throw new OpError("A lever's length is in mm, more than 0");
    if (n && dev.handle === "lever") dev.leverLength = n;
    else delete dev.leverLength;
  }
  // A selector's or a rotary handle's positions' angles (v0.9 E26): each on a 7.5° step, or none (the defaults).
  if ("angles" in patch) {
    const a = patch.angles;
    if (!a?.length) delete dev.angles;
    else if (a.length < 2 || a.length > 4 || !a.every(isAngle)) throw new OpError("An angle is in steps of 7.5°, from −180° to 180°");
    else dev.angles = [...a];
  }
  if ("ownPlate" in patch) {
    if (patch.ownPlate === true) dev.ownPlate = true;
    else delete dev.ownPlate;
  }
  // What the 3D view draws a plant as (v0.9 E195).
  if ("model3d" in patch) {
    if (isModel3d(patch.model3d)) dev.model3d = patch.model3d;
    else delete dev.model3d;
  }
  if (dev.kind !== "plant") delete dev.model3d;
  // Its outputs (v0.8 E338, E339): a kind, the most each switches or its power output gives; or nothing.
  if ("doType" in patch) {
    if (isOutputType(patch.doType)) dev.doType = patch.doType;
    else delete dev.doType;
    // A kind with no NC (v0.9 E61): its modules' outputs lose an NC role it no longer offers (R10: cleared, not guessed).
    tidyOutputRoles(project);
  }
  // Its digital inputs (v0.9 E61): the voltage it wets a volt-free contact at, the voltages it reads; or nothing.
  if ("diWets" in patch) {
    if (patch.diWets && digitalVoltage(patch.diWets)) dev.diWets = digitalVoltage(patch.diWets)!;
    else delete dev.diWets;
  }
  if ("diReads" in patch) {
    const r = sortDigital(patch.diReads ?? []);
    if (r.length) dev.diReads = r;
    else delete dev.diReads;
  }
  // Its commons (v0.9 E330, R46): linked inside or each its own, every module that's this device taking it; or nothing.
  if ("commons" in patch) {
    if (patch.commons === "linked" || patch.commons === "each") dev.commons = patch.commons;
    else delete dev.commons;
    syncModuleCommons(project);
  }
  for (const k of ["doMaxA", "outMaxA"] as const) {
    if (!(k in patch)) continue;
    const v = patch[k];
    if (typeof v === "number" && Number.isFinite(v) && v > 0) dev[k] = v;
    else delete dev[k];
  }
  // What its universal channels can be (v0.8 E340, E341): as read from a file, or nothing (every channel takes everything).
  if ("channelCaps" in patch) {
    const c = parseChannelCaps(patch.channelCaps);
    if (c) dev.channelCaps = c;
    else delete dev.channelCaps;
  }
  // What it sets on its part (v0.8 E291): a value it can be, or nothing (cleared, the part's own stands).
  for (const k of ["timing", "code", "aux", "auxNc", "mainNc", "positions", "made", "testPin", "safety", "thread"] as const) {
    if (!(k in patch)) continue;
    const v = drivenFields({ [k]: patch[k] })[k];
    if (v === undefined) delete dev[k];
    else (dev as unknown as Record<string, unknown>)[k] = v;
  }
  // A push button's colour (v0.8 E141): black is the start, so it isn't kept.
  if ("colour" in patch) {
    if (patch.colour && patch.colour !== "Bk") dev.colour = patch.colour;
    else delete dev.colour;
  }
  if ("takes" in patch) {
    const t = parseTakes(patch.takes);
    if (t) dev.takes = t;
    else delete dev.takes;
  }
  if ("gives" in patch) {
    if (patch.gives && patch.gives.v > 0) dev.gives = { v: patch.gives.v, ...(typeof patch.gives.ac === "boolean" ? { ac: patch.gives.ac } : {}) };
    else delete dev.gives;
  }
  // The power points of the plant it's given narrow by what it now takes or gives (v0.9 E611, R10: cleared, not guessed).
  if ("takes" in patch || "gives" in patch) tidyPowerRoles(project);
  // A plant device's terminals (v0.8 E267), a row each: never one typed box. A plant never changes them (R48).
  if ("terminals" in patch) {
    const t = parseDeviceTerminals(patch.terminals);
    if (t) dev.terminals = t;
    else delete dev.terminals;
  }
  // Its points (E719), their terminals those it has; its mark.
  if ("points" in patch || "terminals" in patch) {
    const q = parseDevicePoints("points" in patch ? patch.points : dev.points, dev.terminals ?? []);
    if (q) dev.points = q;
    else delete dev.points;
  }
  // Hidden numbers (E721): every plant that's it follows, but one with its own answer.
  if ("hideNumbers" in patch) {
    if (patch.hideNumbers) dev.hideNumbers = true;
    else delete dev.hideNumbers;
    for (const it of project.plant) if (it.device === dev.id) followHidden(project, it);
    syncPlantViews(project);
  }
  if ("mark" in patch) {
    if (patch.mark) dev.mark = patch.mark;
    else delete dev.mark;
    if (patch.mark === "other" && patch.markText?.trim()) dev.markText = patch.markText.trim();
    else delete dev.markText;
  }
  // A controller module's model, as a sync brings it (v0.8 E114).
  if ("module" in patch) {
    const m = parseModuleTemplate(patch.module);
    if (m) dev.module = m;
    else delete dev.module;
  }
  // What a host can do on a network (v0.7 E22).
  if ("comms" in patch) {
    const c = parseComms(patch.comms);
    if (c) dev.comms = c;
    else delete dev.comms;
  }
  // A bus's unit load (v0.9 E668), a decimal as its data sheet gives it; empty, a whole one.
  if ("unitLoad" in patch) {
    const v = patch.unitLoad;
    if (v === undefined || v === null) delete dev.unitLoad;
    else if (!(Number.isFinite(v) && v > 0)) throw new OpError("A unit load is a number over 0, as its data sheet gives it: 0.125, 0.5, 1");
    else dev.unitLoad = v;
  }
  // Which of its Ethernet ports can be bridged, and the mosts a ring and a chain take (v0.9 E677 B).
  if ("bridges" in patch) {
    const b = patch.bridges;
    if (b) dev.bridges = [...new Set(b.map((x) => x.trim()).filter(Boolean))];
    else delete dev.bridges;
  }
  for (const k of ["ringMost", "chainMost"] as const) {
    if (!(k in patch)) continue;
    const v = patch[k];
    if (v === undefined || v === null) delete dev[k];
    else if (!(Number.isInteger(v) && v >= 2)) throw new OpError(k === "ringMost" ? "A ring takes 2 or more" : "A chain takes 2 or more");
    else dev[k] = v;
  }
  // Network equipment's kind and interfaces (v0.9 E669): equipment given it takes them (a sync's too); held only while
  // it's network equipment. Cleared, what equipment took stays as its own.
  if (dev.kind !== "netEquipment") {
    delete dev.equipKind;
    delete dev.ports;
  } else {
    if ("equipKind" in patch) {
      if (patch.equipKind === "switch" || patch.equipKind === "converter" || patch.equipKind === "patch") dev.equipKind = patch.equipKind;
      else delete dev.equipKind;
    }
    if ("ports" in patch) setDevicePorts(project, id, patch.ports ?? []);
  }
  if (old.w !== dev.w || old.h !== dev.h) resizeDeviceItems(project, id, old, dev);
  // A pan's ways or its incomer's size changed (v0.9 E277): what's on it follows Draft again.
  if ("pan" in patch || "style" in patch || old.w !== dev.w || old.h !== dev.h) followPan(project);
  // Its plant has what it has (ruled 30 Dec 2026, 12:37).
  return "points" in patch || "terminals" in patch ? followDevice(project, id, before, renamed) : undefined;
}

/**
 * Take a device out of the project's table: the parts, strips and plant that
 * were it have none. What's placed on a GA keeps its size.
 */
export function removeProjectDevice(project: Project, id: string): void {
  project.devices = devicesOf(project).filter((d) => d.id !== id);
  for (const page of project.pages) for (const el of page.elements) if (el.device === id) delete el.device;
  for (const it of project.plant) if (it.device === id) delete it.device;
  for (const page of project.pages)
    for (const it of page.gaItems ?? []) {
      // An earth bar's size is worked out again (v0.9 E213).
      if (it.kind === "earthbar" && it.device === id) {
        delete it.device;
        fitEarthBar(it);
      }
    }
}

/** Items of a device that had its old size (not sized by hand) get the new one, turned the same way. */
function resizeDeviceItems(project: Project, id: string, old: { w: number; h: number }, now: { w: number; h: number }): void {
  for (const page of project.pages) {
    for (const it of page.gaItems ?? []) {
      if (gaItemDevice(project, it)?.id !== id) continue;
      // An earth bar is its device's size whatever it was (v0.9 E213).
      if (it.kind === "earthbar") {
        fitEarthBar(it, now);
        continue;
      }
      const turned = it.w === old.h && it.h === old.w && old.w !== old.h;
      if ((it.w === old.w && it.h === old.h) || turned) {
        it.w = turned ? now.h : now.w;
        it.h = turned ? now.w : now.h;
      }
    }
  }
}

/**
 * A placed item takes the size of what it places (v0.5 A70): its device's, or the generic one. It keeps the way it's
 * turned and its middle along the rail.
 */
function fitGaItem(project: Project, it: GaItem): void {
  if (it.kind !== "device" || it.part) return;
  let size: { w: number; h: number } | undefined;
  if (it.module) {
    const item = project.plant.find((x) => x.id === it.module);
    if (item) size = moduleGaSize(project, item);
  } else {
    const el = it.refs?.length ? project.pages.flatMap((pg) => pg.elements).find((e) => e.id === it.refs![0]) : undefined;
    if (el) size = deviceSize(project, el);
  }
  if (!size) return;
  // On its side stays on its side.
  const onSide = it.w > it.h && size.h > size.w;
  const cx = it.x + it.w / 2;
  it.w = onSide ? size.h : size.w;
  it.h = onSide ? size.w : size.h;
  // Grows about its middle along a rail; the top stays on the rail.
  it.x = Math.round((cx - it.w / 2) * 2) / 2;
}

/**
 * Give things their device (v0.5 A70), or none (null): drawn parts, terminal
 * strips and plant items, by their Devices-view keys (`el:<id>`,
 * `strip:<name>`, `plant:<id>`). A device that doesn't suit one of them is
 * refused. What's already placed on a GA takes the device's size.
 */
/** What giving plant its device did to its terminals (v0.8 E267), for the toast. */
export interface TookTerminals {
  plant: string;
  count: number;
  added: number;
  removed: number;
  /** With points on its device (E719): how many it has of them, and those of its own its device hasn't got. */
  points?: number;
  astray?: string[];
}

/** Does a plant's terminal list differ from its device's (v0.8 E267): numbers, ids, groups or how they're shown, in order? */
export function plantDiffersFromDevice(item: PlantItem, dev: Pick<ProjectDevice, "terminals" | "points"> | undefined): boolean {
  return terminalsDiffer(item, dev) || pointsStand(item, dev).differ.length > 0;
}
/**
 * What of a plant isn't as its device has it now, each in words and by the column it's in (30 Dec 2026, 12:00): its cells'
 * corners say it, so *Differs* says what without opening anything. Empty where it's as its device.
 */
export function deviceDiffs(item: PlantItem, dev: Pick<ProjectDevice, "name" | "terminals" | "points"> | undefined): { col: "type" | "signal" | "terminals"; point?: string; says: string }[] {
  if (!dev) return [];
  const out: ReturnType<typeof deviceDiffs> = [];
  const keys = terminalKeys(dev.terminals ?? []);
  const theirs = { pins: Object.fromEntries((dev.terminals ?? []).map((t, i) => [keys[i]!, t.id ? { id: t.id } : {}])) };
  const mine = (item.points ?? []).filter((q) => !isBlankPoint(q));
  for (const [name, d] of matchPoints(mine, dev.points ?? [])) {
    const q = mine.find((x) => x.name === name)!;
    const is = withSpoken(item, q);
    if (samePoint(is, d)) continue;
    const said = (what: string, here: string, there: string) => `${name}'s ${what}: ${here || "none"} here, ${there || "none"} on ${dev.name}`;
    const [t, dt] = [ioWord(q.form), ioWord(d.form)];
    // Its *Signal* (E797): a power point's which way, its voltage being its device's; a digital output's is its terminals'.
    const signal = (x: IoPoint) => (dt === "PWR" ? powerSignal(x.form, undefined) : dt === "COMMS" ? (x.signal ?? "") : ownSignal(x));
    if (t !== dt) out.push({ col: "type", point: name, says: said("IO type", t, dt) });
    else if (signal(is) !== signal(d) && !(dt === "COMMS" && !d.signal)) out.push({ col: "signal", point: name, says: said("signal", signal(is), signal(d)) });
    const [a, b] = [termsText(item, q), termsText(theirs, d)];
    if (a !== b) out.push({ col: "terminals", point: name, says: said("terminals", a, b) });
  }
  if (terminalsDiffer(item, dev) && !out.some((x) => x.col === "terminals")) {
    const want = dev.terminals ?? [];
    const on = (k: string | undefined) => (k ? mine.find((q) => q.pins.includes(k))?.name : undefined);
    const shows = (n: string | undefined, id: string | undefined, more: (string | undefined)[]) => [n && !n.startsWith("~") ? n : "", id ?? "", ...more].filter(Boolean).join(" ") || "none";
    if (item.terminals.length !== want.length) out.push({ col: "terminals", says: `${item.terminals.length} terminal${item.terminals.length === 1 ? "" : "s"} here, ${want.length} on ${dev.name}` });
    want.forEach((t, i) => {
      const k = item.terminals[i];
      const pin = k ? (item.pins?.[k] ?? {}) : {};
      const [a, b] = [shows(k, pin.id, [pin.group && `in group ${pin.group}`, pin.shownAs && `shown as ${pin.shownAs}`]), shows(t.n, t.id, [t.group && `in group ${t.group}`, t.shownAs && `shown as ${t.shownAs}`])];
      if (a !== b) out.push({ col: "terminals", ...(on(k) ? { point: on(k)! } : {}), says: `Terminal ${i + 1}: ${a} here, ${b} on ${dev.name}` });
    });
    if (!out.length) out.push({ col: "terminals", says: `Its terminals aren't as ${dev.name} has them` });
  }
  return out;
}
function terminalsDiffer(item: PlantItem, dev: Pick<ProjectDevice, "terminals"> | undefined): boolean {
  const want = dev?.terminals ?? [];
  if (!want.length) return false;
  if (item.terminals.length !== want.length) return true;
  return want.some((t, i) => {
    const k = item.terminals[i]!;
    const pin = item.pins?.[k] ?? {};
    return (t.n ? t.n !== k : !k.startsWith("~")) || (t.id ?? "") !== (pin.id ?? "") || (t.group ?? "") !== (pin.group ?? "") || (t.shownAs ?? "") !== (pin.shownAs ?? "");
  });
}

/**
 * How a module's terminals stand, for its *Terminals* line on Controller (v0.9 E395; a plant's are its points' lines):
 * how many; against its device's, where its device has any (*the same as its device's*, *not as its device's*), kept in
 * the device's model (`module`, v0.6); and *a point has none* where one does. Amber, `says` why, when either is so.
 */
export function terminalsLine(project: Project, item: PlantItem): { said: string; says?: string } {
  const dev = item.device ? devicesOf(project).find((d) => d.id === item.device) : undefined;
  const model = dev?.module?.terminals.length ? dev.module : undefined;
  const differs = !!model && moduleDiffersFromDevice(item, model);
  const bare = (item.points ?? []).filter((q) => q.form !== "none" && !q.pins.length).map((q) => q.name);
  const said = `${item.terminals.length}${model ? (differs ? " · not as its device's" : " · the same as its device's") : ""}${bare.length ? " · a point has none" : ""}`;
  const says = [...(differs ? [`${dev!.name} has them otherwise: their count, order, ids or groups`] : []), ...(bare.length ? [`None on ${bare.join(", ")}`] : [])].join(". ");
  return { said, ...(says ? { says } : {}) };
}

/** A module against its device's model (v0.9 E395): its terminals in order, and each one's id, group and *shown as*. */
function moduleDiffersFromDevice(item: PlantItem, model: { terminals: string[]; pins?: Record<string, PinInfo> }): boolean {
  if (item.terminals.length !== model.terminals.length) return true;
  return model.terminals.some((t, i) => {
    if (item.terminals[i] !== t) return true;
    const a = item.pins?.[t] ?? {};
    const b = model.pins?.[t] ?? {};
    return (a.id ?? "") !== (b.id ?? "") || (a.group ?? "") !== (b.group ?? "") || (a.shownAs ?? "") !== (b.shownAs ?? "");
  });
}

/**
 * A plant takes its device's terminals and points (v0.8 E267, E719). With points on the device, each of the plant's points
 * is matched to one of its (`matchPoints`) and takes its IO type, signal, terminals and roles, and a wire on its Input goes
 * to the device's Input; a plant with none set up takes them all. With none on the device, its terminals go by place, as
 * before: its first the device's first, more added, fewer taken off the end. A plant never changes its device (R48).
 */
export function takeDeviceTerminals(project: Project, plantId: string): TookTerminals {
  const item = getPlant(project, plantId);
  const dev = item.device ? devicesOf(project).find((d) => d.id === item.device) : undefined;
  const want = dev?.terminals ?? [];
  const theirs = dev?.points ?? [];
  if (!want.length && !theirs.length) throw new OpError(`${plantLabel(item)}'s device has no terminals`);
  const mine = (item.points ?? []).filter((q) => !isBlankPoint(q));
  const pairs = matchPoints(mine, theirs);
  const at = want.length ? placeTerminals(item, dev!) : new Map(item.terminals.map((t) => [t, t] as const));
  const kept = item.terminals.filter((t) => at.has(t));
  const removed = item.terminals.length - kept.length;
  // Those with no place on it go, as a terminal deleted from the plant does.
  if (removed) updatePlant(project, plantId, { terminals: kept });
  const keys = terminalKeys(want);
  if (want.length) {
    // Each kept one renamed to its place: first to a key of its own, so two never clash on the way.
    kept.forEach((k, i) => renamePin(project, item, k, `~@${i + 1}`));
    kept.forEach((k, i) => renamePin(project, item, `~@${i + 1}`, at.get(k)!));
    item.terminals = [...keys];
    // Each takes the device's id, group and how it's shown; a plant common stays the plant's.
    const pins: Record<string, PinInfo> = {};
    want.forEach((t, i) => {
      const k = keys[i]!;
      const was = item.pins?.[k] ?? {};
      pins[k] = { ...(t.id ? { id: t.id } : {}), ...(t.group ? { group: t.group } : {}), ...(was.port ? { port: true } : {}), ...(was.common ? { common: true } : {}), ...(t.shownAs ? { shownAs: t.shownAs } : {}) };
      if (!Object.keys(pins[k]!).length) delete pins[k];
    });
    item.pins = pins;
  }
  if (theirs.length && !mine.length) item.points = theirs.map((d) => { const q: IoPoint = { name: d.name, form: "none", pins: [] }; return (takePoint(q, d), q); });
  else
    for (const q of [...(item.points ?? [])]) {
      const d = pairs.get(q.name);
      if (!d) continue;
      // A name nobody typed (*Point 1*) gives way to the device's.
      if (byItself(q.name) && !byItself(d.name) && !(item.points ?? []).some((x) => x.name === d.name)) updateDesignPoint(project, plantId, q.name, { name: d.name });
      takePoint((item.points ?? []).find((x) => x.name === d.name || x.name === q.name) ?? q, d);
    }
  updatePlant(project, plantId, {});
  tidyConnects(item);
  return {
    plant: plantLabel(item),
    count: want.length,
    added: Math.max(0, want.length - kept.length),
    removed,
    ...(theirs.length ? { points: mine.length ? pairs.size : theirs.length, astray: mine.filter((q) => !pairs.has(q.name)).map((q) => q.name) } : {}),
  };
}

/** What a toast says of it (v0.8 E267): *B9-12 has its device's 2 terminals; 1 removed*. */
export function tookTerminalsText(t: TookTerminals): string {
  const more = [t.added && !t.points ? `${t.added} added` : "", t.removed ? `${t.removed} removed` : ""].filter(Boolean).join(", ");
  const has = [t.count ? `${t.count} terminal${t.count === 1 ? "" : "s"}` : "", t.points ? `${t.points} point${t.points === 1 ? "" : "s"}` : ""].filter(Boolean).join(" and ");
  const off = t.astray?.length ? `. ${t.astray.join(", ")} ${t.astray.length === 1 ? "isn't one" : "aren't any"} of its points` : "";
  return `${t.plant} has its device's ${has || "terminals"}${more ? `; ${more}` : ""}${off}`;
}

/** Several at once, said once: *10 plant have their device's 2 terminals and 1 point*, and what's odd about any. */
export function tookAllText(list: TookTerminals[]): string {
  if (list.length < 2) return list.map(tookTerminalsText).join("");
  const [a] = list as [TookTerminals];
  const alike = list.every((t) => t.count === a.count && (t.points ?? 0) === (a.points ?? 0));
  const has = [a.count ? `${a.count} terminal${a.count === 1 ? "" : "s"}` : "", a.points ? `${a.points} point${a.points === 1 ? "" : "s"}` : ""].filter(Boolean).join(" and ");
  const odd = list.filter((t) => t.removed || t.astray?.length);
  return `${list.length} plant have their device's ${alike && has ? has : "terminals and points"}${odd.length ? `. ${odd.slice(0, 3).map(tookTerminalsText).join("; ")}${odd.length > 3 ? ` and ${odd.length - 3} more` : ""}` : ""}`;
}

/**
 * What a plant's device has the say of (ruled 30 Dec 2026, 12:37): with points on it, its points' IO type, signal and
 * terminals, and which points there are; with terminals alone, those. The plant's to read: changed on the device, for all
 * its plant, or here once the device is dropped. Its own still: a point's name, its channel, its network, where it goes.
 */
export function heldByDevice(project: Project, item: PlantItem | undefined): { dev: ProjectDevice; points: boolean } | undefined {
  if (!item?.device || item.module || item.equipment) return undefined;
  const dev = devicesOf(project).find((d) => d.id === item.device);
  const points = !!dev?.points?.length;
  return dev && (points || !!dev.terminals?.length) ? { dev, points } : undefined;
}
/** Whether something of a point's is its device's: its columns by the grid's names. */
export const HELD_COLS: ReadonlySet<string> = new Set(["type", "signal", "terminals", "sensor"]);
export const heldCol = (h: ReturnType<typeof heldByDevice>, col: string, q?: IoPoint): boolean => {
  if (!h || !h.points) return !!h && col === "terminals";
  // What a comms point speaks is the plant's own, where its device doesn't say.
  if (col === "signal" && q?.form === "comms") return !!h.dev.points!.find((d) => d.name.toLowerCase() === (q.of ?? q.name).toLowerCase())?.signal;
  return HELD_COLS.has(col);
};

export interface FollowedDevice {
  plant: number;
  /** Points taken off with their device's, and how many channels that freed. */
  gone: string[];
  freed: number;
}
/**
 * A device's plant made as it is now (ruled 30 Dec 2026, 12:37, turning round R48's *by hand* for plant): each point as its
 * own, its terminals where they go by what they do, a wire on one going with it. A point the device lost comes off; one it
 * gained goes on plant that had every one before, and is offered to plant that had left some out. A terminal that'd go and is
 * wired stops it, saying where, so no wire's left on nothing.
 */
export function followDevice(project: Project, id: string, before: Pick<ProjectDevice, "points" | "terminals">, renamed?: { from: string; to: string }): FollowedDevice {
  const dev = devicesOf(project).find((d) => d.id === id);
  const out: FollowedDevice = { plant: 0, gone: [], freed: 0 };
  if (!dev) return out;
  const low = (x: string) => x.trim().toLowerCase();
  const set = (l: IoPoint[] | undefined) => (l ?? []).filter((q) => !isBlankPoint(q));
  const had = set(before.points).map((d) => (renamed && low(d.name) === low(renamed.from) ? { ...d, name: renamed.to } : d));
  const now = set(dev.points);
  const lost = had.filter((d) => !now.some((n) => low(n.name) === low(d.name)));
  const fresh = now.filter((n) => !had.some((d) => low(d.name) === low(n.name)));
  const them = project.plant.filter((p) => p.device === id && !p.module && !p.equipment);
  if (renamed)
    for (const p of them)
      for (const q of p.points ?? []) {
        if (low(q.of ?? q.name) !== low(renamed.from)) continue;
        // Its name, where it's still the device's own; one typed on the plant stays, matched to the device's by its new one.
        if (low(q.name) === low(renamed.from) && !(p.points ?? []).some((x) => x !== q && low(x.name) === low(renamed.to))) updateDesignPoint(project, p.id, q.name, { name: renamed.to });
        else if (low(q.name) !== low(renamed.to)) q.of = renamed.to;
      }
  if (!now.length && !dev.terminals?.length) return out;
  const pairs = new Map(them.map((p) => [p.id, matchPoints((p.points ?? []).filter((q) => !isBlankPoint(q)), had)]));
  const goes = (p: PlantItem, q: IoPoint) => lost.some((d) => d === pairs.get(p.id)!.get(q.name));
  for (const p of them) {
    const left = { terminals: p.terminals, points: (p.points ?? []).filter((q) => !goes(p, q)) };
    const at = dev.terminals?.length ? placeTerminals(left, dev) : undefined;
    for (const t of at ? p.terminals : []) {
      const w = at!.has(t) ? undefined : pinWiredAt(project, p.id, t);
      if (w) throw new OpError(`${plantLabel(p)}'s ${terminalName(p, t) || t} is wired on sheet ${w.page.number}: take its wires off first, or drop the device there`);
    }
  }
  for (const p of them) {
    const was = pairs.get(p.id)!;
    const all = had.length > 0 && had.every((d) => [...was.values()].includes(d));
    for (const q of (p.points ?? []).filter((x) => goes(p, x))) {
      if (q.channel) out.freed++;
      if (!out.gone.includes(was.get(q.name)!.name)) out.gone.push(was.get(q.name)!.name);
      p.points = (p.points ?? []).filter((x) => x !== q);
      if (!p.points.length) delete p.points;
    }
    takeDeviceTerminals(project, p.id);
    if (all) for (const f of fresh) if (!pointsStand(p, dev).unused.every((d) => d.name !== f.name)) useDevicePoint(project, p.id, f.name);
    out.plant++;
  }
  if (out.gone.length) tidyDesign(project);
  return out;
}

/** *Hide terminal numbers* as its device has it (E721), where the plant has no answer of its own. */
function followHidden(project: Project, it: PlantItem): void {
  const dev = it.device ? devicesOf(project).find((d) => d.id === it.device) : undefined;
  if (it.hideOwn || !dev) return;
  if (dev.hideNumbers) it.hideNumbers = true;
  else delete it.hideNumbers;
}

/** A device's point used on a plant that hasn't it yet (E719): added, or put on a point with nothing set. */
export function useDevicePoint(project: Project, plantId: string, name: string, into?: string): void {
  const item = getPlant(project, plantId);
  const dev = item.device ? devicesOf(project).find((d) => d.id === item.device) : undefined;
  const d = dev?.points?.find((q) => q.name === name);
  if (!d) throw new OpError(`${plantLabel(item)}'s device has no point "${name}"`);
  let q = into ? item.points?.find((x) => x.name === into) : undefined;
  if (!q) item.points = [...(item.points ?? []), (q = { name, form: "none", pins: [] })];
  else if (q.name !== name) q.name = name;
  takePoint(q, d);
  updatePlant(project, plantId, {});
  tidyConnects(getPlant(project, plantId));
}

/**
 * Give things a device (v0.5 A70). Plant given a device with terminals takes them, in order (v0.8 E267): what was
 * done is returned for a toast.
 */
export function setDevices(project: Project, keys: string[], deviceId: string | null): TookTerminals[] {
  const dev = deviceId ? devicesOf(project).find((d) => d.id === deviceId) : undefined;
  if (deviceId && !dev) throw new OpError(`No device "${deviceId}" in this project`);
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  const touched = new Set<string>();
  const took: TookTerminals[] = [];
  // Every one checked first: a device that doesn't suit one changes none.
  for (const key of keys) {
    const suits = deviceKeySuits(project, key);
    if (!suits) throw new OpError(`Nothing needs a device as "${key}"`);
    // One rule with the lists (v0.9 E49): a device suiting *Anything* isn't given to a part with a kind of its own.
    if (dev && !suits.some((k) => suitsKind(dev, k))) throw new OpError(`${dev.name} doesn't suit ${deviceKeyName(project, key)}`);
    // A switch takes its device's interfaces (v0.9 E669), a switch's Ethernet and fibre alone (v0.9 E662).
    const sw = key.startsWith("plant:") ? project.plant.find((x) => x.id === key.slice(6) && x.equipment === "switch") : undefined;
    const odd = sw && dev?.ports?.find((p) => !SWITCH_PORT_KINDS.includes(p.kind));
    if (sw && odd) throw new OpError(`${dev!.name} has ${odd.name}, ${NET_PORT_KINDS.find((k) => k.value === odd.kind)!.label}: a switch's interfaces are Ethernet and fibre`);
  }
  for (const key of keys) {
    const [kind, ...rest] = key.split(":");
    const id = rest.join(":");
    if (kind === "el") {
      const el = els.get(id)!;
      if (deviceId) el.device = deviceId;
      else delete el.device;
      touched.add(id);
    } else if (kind === "asm") {
      // A pan assembly on the layout (v0.9 E153): its size is its device's.
      const it = panById(project, id)!;
      if (deviceId) it.device = deviceId;
      else delete it.device;
    } else if (kind === "ebar") {
      // An earth bar on the layout (v0.8 E149).
      const it = earthBarById(project, id)!;
      if (deviceId) it.device = deviceId;
      else delete it.device;
      fitEarthBar(it, deviceById(project, it.device));
    } else {
      const it = getPlant(project, id);
      const before = it.device;
      if (deviceId) it.device = deviceId;
      else delete it.device;
      touched.add(id);
      // Given a device with terminals, a plant (not a module) takes them in order (v0.8 E267).
      if (deviceId && deviceId !== before && !it.module) {
        const fresh = !(it.points ?? []).some((q) => !isBlankPoint(q));
        if (dev?.terminals?.length || dev?.points?.length) took.push(takeDeviceTerminals(project, id));
        // What it is, where the plant doesn't say yet (E719): its mark; on a plant with nothing set up, how it connects.
        if (dev?.mark && !it.mark) Object.assign(it, { mark: dev.mark, ...(dev.markText ? { markText: dev.markText } : {}) });
        if (fresh && dev?.has?.net) ensureComms(it);
        followHidden(project, it);
        syncPlantViews(project);
      }
      // Network equipment given a device that holds interfaces takes them, its terminals with them (v0.9 E669).
      if (deviceId && it.equipment) takeDevicePorts(project, id);
    }
  }
  for (const page of project.pages)
    for (const it of page.gaItems ?? []) if (it.kind === "device" && !it.part && ((it.module && touched.has(it.module)) || it.refs?.some((r) => touched.has(r)))) fitGaItem(project, it);
  // A module given a device that says how its commons are takes it (v0.9 E330, R46).
  syncModuleCommons(project);
  // A power point's roles its new device no longer offers are cleared (v0.9 E611, R10): a *+V* once it takes AC.
  tidyPowerRoles(project);
  return took;
}

/** What a Devices-view key can take: the SUITS keys, or null when it names nothing that needs a device. */
export function deviceKeySuits(project: Project, key: string): string[] | null {
  const [kind, ...rest] = key.split(":");
  const id = rest.join(":");
  if (kind === "el") {
    const el = project.pages.flatMap((pg) => pg.elements).find((e) => e.id === id);
    // A terminal takes no device (v0.9 E397): its block is set up in the *Terminals* window.
    const k = !el || el.symbol === "terminal" ? "" : suitsKey(project, el);
    return k ? [k] : null;
  }
  if (kind === "plant") {
    const it = plantById(project, id);
    return it ? [it.module ? "module" : it.equipment ? "netEquipment" : "plant"] : null;
  }
  if (kind === "ebar") return earthBarById(project, id) ? ["earthBar"] : null;
  if (kind === "asm") return panById(project, id) ? ["assembly"] : null;
  return null;
}

/** An earth bar on the layout (v0.8 E149), by its id, on whichever sheet it's on. */
export function earthBarById(project: Project, id: string): GaItem | undefined {
  for (const pg of project.pages) for (const it of pg.gaItems ?? []) if (it.id === id && it.kind === "earthbar") return it;
  return undefined;
}

/** How a Devices-view key is spoken of: a part's tag, a strip's name, a plant item's tag. */
function deviceKeyName(project: Project, key: string): string {
  const [kind, ...rest] = key.split(":");
  const id = rest.join(":");
  if (kind === "ebar") return "an earth bar";
  if (kind === "asm") return panName(panById(project, id));
  if (kind === "plant") {
    const it = project.plant.find((x) => x.id === id);
    return it ? plantLabel(it) : "that plant";
  }
  const el = project.pages.flatMap((pg) => pg.elements).find((e) => e.id === id);
  return el ? displayTag(el, project) || getSymbol(el.symbol)?.name || "that part" : "that part";
}

// ---------------------------------------------------------------------------
// Distributions (design-v0.2 §2)

/** The params on an element that name a distribution: a block's or rail's `dist`. */
export function distParamKeys(el: Element): string[] {
  // Only blocks and rails pick a supply: a link arrow can't (design-wire-numbering §3), nor an
  // incoming supply or a plant's supply out, which are wired to their block (v0.5 A57).
  return isBar(el) ? ["dist"] : [];
}

/** A conductor's supply. */
function supplyOfConductor(project: Project, d: Distribution): Supply | undefined {
  return project.supplies.find((x) => x.id === d.supply);
}

/**
 * A conductor as listed for a block or rail to pick: its supply's name and its
 * own (v0.6 E29): *Controls: CCT*; a switched line says its line (E49):
 * *Controls: LT (switched from CCT)*.
 */
export function conductorLabel(project: Project, d: Distribution): string {
  const s = supplyOfConductor(project, d);
  const from = d.from ? project.distributions.find((x) => x.id === d.from) : undefined;
  return `${s ? `${s.name}: ` : ""}${d.name}${from ? ` (switched from ${from.name})` : ""}`;
}

/** A supply's own conductors, in its system's order: not its switched lines (E49). */
export function conductorsOf(project: Project, supplyId: string): Distribution[] {
  const s = project.supplies.find((x) => x.id === supplyId);
  if (!s) return [];
  const roles = systemOf(s.system).roles;
  return project.distributions.filter((d) => d.supply === supplyId && !d.from).sort((a, b) => roles.indexOf(a.role) - roles.indexOf(b.role));
}

/** The switched lines switched straight from a line, in the order they were made (E49). */
const switchedFrom = (project: Project, lineId: string): Distribution[] => project.distributions.filter((d) => d.from === lineId);

/**
 * A supply's conductors as the Supplies window lists them (E49): its own in
 * its system's order, each switched line under the line it's switched from,
 * a level deeper.
 */
export function supplyTree(project: Project, supplyId: string): { d: Distribution; depth: number }[] {
  const out: { d: Distribution; depth: number }[] = [];
  const walk = (d: Distribution, depth: number) => {
    out.push({ d, depth });
    for (const x of switchedFrom(project, d.id)) walk(x, depth + 1);
  };
  for (const d of conductorsOf(project, supplyId)) walk(d, 0);
  return out;
}

/** A switched line's chain back to its supply's own line: its line, that line's line… (E49). */
export function switchedChain(project: Project, d: Distribution): Distribution[] {
  const out: Distribution[] = [];
  let at = d.from ? project.distributions.find((x) => x.id === d.from) : undefined;
  while (at && !out.includes(at)) {
    out.push(at);
    at = at.from ? project.distributions.find((x) => x.id === at!.from) : undefined;
  }
  return out;
}

/**
 * What a switched line can be switched from (E49): any line of its supply, its own or switched, or its neutral (v0.9
 * E161), but no other return, not itself and nothing switched from it.
 */
export function switchableFrom(project: Project, supplyId: string, line?: string): Distribution[] {
  const below = (d: Distribution): boolean => !!line && (d.id === line || switchedChain(project, d).some((x) => x.id === line));
  return supplyTree(project, supplyId)
    .map((x) => x.d)
    .filter((d) => roleSwitches(d.role) && !below(d));
}

/**
 * Add a switched line (E49): fed from one of its supply's lines, or its neutral (v0.9 E161), through a
 * switch the drawing has, with its own name, tag and colour (the line's to
 * start with), sharing the supply's voltage, band and return. `next`: straight after the one it's switched from, where its +
 * is (v0.9 E868), before any made from that already; else after them, as several are made in their order.
 */
export function addSwitchedLine(project: Project, fromId: string, given: { name?: string; tag?: number; colour?: string; next?: true } = {}): Distribution {
  const from = project.distributions.find((x) => x.id === fromId);
  if (!from) throw new OpError(`No conductor "${fromId}"`);
  if (!roleSwitches(from.role)) throw new OpError(`${from.name} is a return: only a line or a neutral is switched`);
  const taken = new Set(project.distributions.filter((x) => x.supply === from.supply).map((x) => x.name));
  let n = 1;
  while (taken.has(`${from.name}${n}`)) n++;
  const d: Distribution = { id: newId("d"), supply: from.supply, role: from.role, name: `${from.name}${n}`, tag: nextSupplyTag(project), from: from.id, ...(from.colour ? { colour: from.colour } : {}) };
  project.distributions.splice(given.next ? project.distributions.indexOf(from) + 1 : project.distributions.length, 0, d);
  if (given.name || given.colour || given.tag !== undefined)
    updateDistribution(project, d.id, { ...(given.name ? { name: given.name } : {}), ...(given.colour ? { colour: given.colour } : {}), ...(given.tag !== undefined ? { tag: given.tag } : {}) });
  return d;
}

/** Switch a switched line from another of its supply's lines (E49). */
export function setSwitchedFrom(project: Project, id: string, fromId: string): Distribution {
  const d = project.distributions.find((x) => x.id === id);
  if (!d?.from) throw new OpError("Only a switched line is switched from another line");
  const from = switchableFrom(project, d.supply, d.id).find((x) => x.id === fromId);
  if (!from) throw new OpError("Pick a line or the neutral of the same supply, not this one or one switched from it");
  d.from = from.id;
  d.role = from.role;
  for (const x of supplyTree(project, d.supply)) if (x.d.from) x.d.role = switchedChain(project, x.d).at(-1)!.role;
  return d;
}

/** Delete a switched line (E49): its blocks and rails become local, and lines switched from it are switched from its line. */
export function deleteSwitchedLine(project: Project, id: string): void {
  const d = project.distributions.find((x) => x.id === id);
  if (!d?.from) throw new OpError("Only a switched line is deleted on its own: a supply's own conductors are its system's");
  for (const x of switchedFrom(project, id)) x.from = d.from;
  deleteConductor(project, id);
}

function supplyVoltage(v: unknown): number {
  const n = typeof v === "string" ? Number(v.trim() || 0) : v;
  if (typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > 100000) throw new OpError("A supply's voltage is a number of volts");
  return n;
}

/**
 * A new supply (v0.6 E29): a name, a voltage and a system, and its conductors
 * made to suit, each named by its letter (v0.9 E248) and given the next free tag, to be
 * renamed.
 */
export function addSupply(
  project: Project,
  s: { name: string; voltage?: number | string; system?: SupplySystem; conductors?: { name?: string; colour?: string; tag?: number }[] },
): Supply {
  const name = s.name.trim();
  if (!name) throw new OpError("A supply needs a name");
  if (project.supplies.some((x) => x.name === name)) throw new OpError(`There's already a supply called ${name}`);
  const out: Supply = { id: newId("s"), name, voltage: supplyVoltage(s.voltage ?? 0), system: s.system ?? "1ph" };
  project.supplies.push(out);
  systemOf(out.system).roles.forEach((role, i) => {
    const d: Distribution = { id: newId("d"), supply: out.id, role, name: roleLetter(role), tag: nextSupplyTag(project) };
    project.distributions.push(d);
    // Named, coloured or tagged as given, in the system's order (for Claude's tools and the examples).
    const given = s.conductors?.[i];
    if (given) updateDistribution(project, d.id, { ...(given.name ? { name: given.name } : {}), ...(given.colour ? { colour: given.colour } : {}), ...(given.tag !== undefined ? { tag: given.tag } : {}) });
  });
  return out;
}

/**
 * Change a supply's name, voltage or system. A system change adds or takes
 * away conductors: one whose place is still there (Line becomes L1, a return
 * stays a return) keeps its name, tag and colour; one whose place has gone
 * goes, and its blocks and rails become local.
 */
export function updateSupply(project: Project, id: string, patch: { name?: string; voltage?: number | string; system?: SupplySystem }): Supply {
  const s = project.supplies.find((x) => x.id === id);
  if (!s) throw new OpError(`No supply "${id}"`);
  if (patch.name !== undefined) {
    const name = patch.name.trim();
    if (!name) throw new OpError("A supply needs a name");
    if (project.supplies.some((x) => x.id !== id && x.name === name)) throw new OpError(`There's already a supply called ${name}`);
    s.name = name;
  }
  if (patch.voltage !== undefined) s.voltage = supplyVoltage(patch.voltage);
  if (patch.system && patch.system !== s.system) {
    const roles = systemOf(patch.system).roles;
    const had = conductorsOf(project, id);
    const kept = new Set<string>();
    for (const role of roles) {
      const same = had.find((d) => !kept.has(d.id) && ROLE_SLOT[d.role] === ROLE_SLOT[role]);
      if (same) {
        same.role = role;
        kept.add(same.id);
      } else project.distributions.push({ id: newId("d"), supply: id, role, name: roleLetter(role), tag: nextSupplyTag(project) });
    }
    // A conductor that goes takes the lines switched from it (E49); those that stay keep theirs, with their line's role.
    const gone = had.filter((d) => !kept.has(d.id));
    const switchedOff = project.distributions.filter((x) => x.supply === id && x.from && switchedChain(project, x).some((y) => gone.includes(y)));
    for (const d of [...gone, ...switchedOff]) deleteConductor(project, d.id);
    for (const d of project.distributions) if (d.supply === id && d.from) d.role = switchedChain(project, d).at(-1)?.role ?? d.role;
    s.system = patch.system;
    // The Incoming supply parts that pick it draw its conductors.
    for (const pg of project.pages) for (const el of pg.elements) if (el.symbol === "supply" && el.params.supply === id) el.params.system = s.system;
  }
  return s;
}

/** Delete a supply: its blocks and rails become local, and an Incoming supply that picked it picks none. */
export function deleteSupply(project: Project, id: string): void {
  for (const d of project.distributions.filter((x) => x.supply === id)) deleteConductor(project, d.id);
  project.supplies = project.supplies.filter((x) => x.id !== id);
  for (const pg of project.pages) for (const el of pg.elements) if (el.symbol === "supply" && el.params.supply === id) delete el.params.supply;
}

/** A conductor's name, tag or colour; its role is its supply's. */
export function updateDistribution(project: Project, id: string, patch: { name?: string; tag?: number | string; colour?: string; size?: string; markWithName?: boolean; numberByTerminal?: boolean }): Distribution {
  const d = project.distributions.find((x) => x.id === id);
  if (!d) throw new OpError(`No conductor "${id}"`);
  if (patch.name !== undefined) {
    const name = patch.name.trim();
    if (!name) throw new OpError("A conductor needs a name");
    if (project.distributions.some((x) => x.id !== id && x.supply === d.supply && x.name === name)) throw new OpError(`This supply already has a conductor called ${name}`);
    d.name = name;
  }
  if (patch.tag !== undefined) d.tag = supplyTag(patch.tag);
  // *Mark with name* (v0.8 E232): off to start; its number is kept either way.
  if (patch.markWithName !== undefined) {
    if (patch.markWithName) d.markWithName = true;
    else delete d.markWithName;
  }
  // *Number by terminal* (v0.9 E162): off to start.
  if (patch.numberByTerminal !== undefined) {
    if (patch.numberByTerminal) d.numberByTerminal = true;
    else delete d.numberByTerminal;
  }
  // Its size (v0.7 E33): every wire on it has it, unless given its own.
  if (patch.size !== undefined) {
    const v = cleanSize(patch.size);
    if (v) d.size = v;
    else delete d.size;
  }
  if (patch.colour !== undefined) {
    const was = d.colour ?? "";
    if (patch.colour.trim()) d.colour = colourCode(patch.colour);
    else delete d.colour;
    // Its blocks and rails pass it on to their *Auto* wires (v0.6 E4, v0.8 E92).
    if ((d.colour ?? "") !== was) refollow(project, { bars: barsOn(project, d.id) }, was);
  }
  return d;
}

/** A supply's wire number: a whole number, 0 or more. */
function supplyTag(v: unknown): number {
  const n = typeof v === "string" ? Number(v.trim()) : v;
  if (typeof n !== "number" || !Number.isInteger(n) || n < 0 || n > 999) throw new OpError("A supply's wire number is a whole number, 0 or more");
  return n;
}

/** The lowest tag from 1 that no supply has. */
function nextSupplyTag(project: Project): number {
  const used = new Set(project.distributions.map((d) => d.tag));
  let n = 1;
  while (used.has(n)) n++;
  return n;
}

/** A conductor gone with its supply or its place in it: its blocks and rails become local. */
function deleteConductor(project: Project, id: string): void {
  project.distributions = project.distributions.filter((d) => d.id !== id);
  for (const pg of project.pages) for (const el of pg.elements) for (const k of distParamKeys(el)) if (el.params[k] === id) delete el.params[k];
}


// ---------------------------------------------------------------------------
// Terminal strips on their rails (v0.9 E397, E398)

/** A rail on a layout, by its id. */
function railOf(project: Project, pageId: string, railId: string): GaItem {
  const rail = gaPage(project, pageId).gaItems.find((x) => x.id === railId);
  if (!rail || rail.kind !== "rail") throw new OpError("Pick a DIN rail");
  return rail;
}

/** A strip on a rail (v0.9 E397), made where it isn't there yet, from `at` along it. */
export function railStrip(project: Project, pageId: string, railId: string, strip: string, at = 0): RailStrip {
  const name = strip.trim();
  if (!name) throw new OpError("Give the strip a name");
  const rail = railOf(project, pageId, railId);
  const found = (rail.strips ?? []).find((s) => s.strip === name);
  if (found) return found;
  // One taken off a rail (v0.9 E461) takes back the blocks and jumpers it kept.
  const off = project.strips?.[name]?.off;
  const rs: RailStrip = { strip: name, at: Math.max(0, at), pieces: off?.pieces ?? [], ...(off?.jumpers?.length ? { jumpers: off.jumpers } : {}) };
  if (off) setStripSettings(project, name, { off: null });
  (rail.strips ??= []).push(rs);
  return rs;
}

/**
 * A strip's numbers laid on a rail as blocks (v0.9 E397), in the order given: each block of `levels[i]` levels (one where
 * none's given), each level the next number's, its function its terminal's (V1). Draft's numbers drive it; nothing feeds
 * back. Returns the blocks made.
 */
export function layStrip(project: Project, pageId: string, railId: string, strip: string, numbers: string[], opts: { at?: number; levels?: number[]; gapsAfter?: Record<number, number> } = {}): TermBlock[] {
  const rs = railStrip(project, pageId, railId, strip, opts.at ?? 0);
  if (opts.at !== undefined) rs.at = Math.max(0, opts.at);
  const els = new Map(project.pages.flatMap((pg) => (pg.ga ? [] : pg.elements.map((e) => [e.id, e] as const))));
  const made: TermBlock[] = [];
  for (let i = 0, k = 0; i < numbers.length; k++) {
    const n = Math.min(3, Math.max(1, opts.levels?.[k] ?? 1));
    const ids = numbers.slice(i, i + n);
    const levels: TermLevel[] = ids.map((id) => {
      const el = els.get(id);
      if (!el || el.symbol !== "terminal") throw new OpError("A strip's numbers are its terminals'");
      return { fn: terminalFn(el), on: id };
    });
    const b: TermBlock = { id: newId("tb"), kind: "block", levels };
    rs.pieces.push(b);
    made.push(b);
    i += n;
    const gap = opts.gapsAfter?.[k];
    if (gap) rs.pieces.push({ id: newId("tg"), kind: "gap", len: gap });
  }
  return made;
}

/**
 * A jumper across blocks of a strip on its rail (v0.9 E398, E402), on one level, where J1 to J5 let it (`jumperProblem`):
 * the blocks between come too, a tooth out where they aren't given. Its side on a switchable level is V13's to start.
 */
export function addStripJumper(project: Project, pageId: string, railId: string, strip: string, blocks: string[], level: number): StripJumper {
  const rail = railOf(project, pageId, railId);
  const rs = (rail.strips ?? []).find((s) => s.strip === strip);
  if (!rs) throw new OpError(`No strip ${strip} on that rail`);
  // Its first channel, or its second where the first is taken there and the blocks have two (v0.9 E402, 16:48).
  let channel: 1 | 2 = 1;
  let why = jumperProblem(project, rs, blocks, level, { channel: 1 });
  if (why && !jumperProblem(project, rs, blocks, level, { channel: 2 })) [channel, why] = [2, null];
  if (why) throw new OpError(why);
  const bs = stripBlocks(rs);
  const at = blocks.map((id) => bs.findIndex((b) => b.id === id)).sort((a, b) => a - b);
  const span = bs.slice(at[0]!, at[at.length - 1]! + 1);
  const picked = new Set(blocks);
  // A tooth out where a block between wasn't picked, and (v0.9 E448, ruled 15:38) where one's at another potential than
  // its first block's, following what the drawing says.
  const across = new Set(otherPotentials(project, rs, { from: span[0]!.id, to: span[span.length - 1]!.id, level }));
  const out = span.filter((b) => !picked.has(b.id) || across.has(b.id)).map((b) => b.id);
  const side = ownSide(span, level)?.side;
  const j: StripJumper = { id: newId("tj"), from: span[0]!.id, to: span[span.length - 1]!.id, level, ...(channel === 2 ? { channel: 2 as const } : {}), ...(side === "field" ? { side } : {}), ...(out.length ? { out } : {}) };
  (rs.jumpers ??= []).push(j);
  return j;
}

/** A jumper on a strip on its rail, by id; refused where it isn't there. */
function jumperOf(project: Project, pageId: string, railId: string, strip: string, id: string): { rs: RailStrip; j: StripJumper } {
  const rs = (railOf(project, pageId, railId).strips ?? []).find((s) => s.strip === strip);
  const j = rs?.jumpers?.find((x) => x.id === id);
  if (!rs || !j) throw new OpError("No such jumper on that strip");
  return { rs, j };
}

/** A jumper taken off (v0.9 E402: *Del* on its lane). */
export function removeStripJumper(project: Project, pageId: string, railId: string, strip: string, id: string): void {
  const { rs } = jumperOf(project, pageId, railId, strip, id);
  rs.jumpers = (rs.jumpers ?? []).filter((x) => x.id !== id);
  if (!rs.jumpers.length) delete rs.jumpers;
}

/**
 * A jumper stretched or shortened (v0.9 E402: its end dragged on its lane), as far as J1 to J5 let it: refused, with why,
 * where they don't. A tooth out on a block no longer under it goes; the blocks newly under it are bridged.
 */
export function setJumperSpan(project: Project, pageId: string, railId: string, strip: string, id: string, from: string, to: string): void {
  const { rs, j } = jumperOf(project, pageId, railId, strip, id);
  const bs = stripBlocks(rs);
  const [a, z] = [bs.findIndex((b) => b.id === from), bs.findIndex((b) => b.id === to)].sort((x, y) => x - y);
  if (a! < 0 || a === z) throw new OpError("A jumper joins two blocks or more");
  const span = bs.slice(a, z! + 1).map((b) => b.id);
  // Its side goes with the last block that has one (E783).
  const sided = !!ownSide(bs.slice(a, z! + 1), j.level);
  const why = jumperProblem(project, rs, [span[0]!, span[span.length - 1]!], j.level, { channel: j.channel ?? 1, ...(j.side && sided ? { side: j.side } : {}), except: j.id });
  if (why) throw new OpError(why);
  if (!sided) delete j.side;
  j.from = span[0]!;
  j.to = span[span.length - 1]!;
  // Stretched over a block at another potential than its first's, its tooth comes out (v0.9 E448); over an earth, too
  // (v0.9 E552: J4, the rail joins earths).
  const earths = bs.filter((b) => span.includes(b.id) && b.levels[j.level]?.fn === "earth").map((b) => b.id);
  const out = new Set([...(j.out ?? []), ...otherPotentials(project, rs, j), ...earths].filter((o) => span.slice(1, -1).includes(o)));
  if (out.size) j.out = span.filter((o) => out.has(o));
  else delete j.out;
}

/** A tooth out on a block a jumper passes, or put back (v0.9 E402: a dot clicked on its lane); its ends keep theirs. */
export function toggleJumperTooth(project: Project, pageId: string, railId: string, strip: string, id: string, block: string): void {
  const { rs, j } = jumperOf(project, pageId, railId, strip, id);
  const bs = stripBlocks(rs);
  const [a, z] = [bs.findIndex((b) => b.id === j.from), bs.findIndex((b) => b.id === j.to)].sort((x, y) => x - y);
  const i = bs.findIndex((b) => b.id === block);
  if (i <= a! || i >= z!) throw new OpError("A jumper's ends keep their teeth: shorten it instead");
  const out = new Set(j.out ?? []);
  // An earth between keeps its tooth out (v0.9 E552, J4).
  if (out.has(block) && bs[i]!.levels[j.level]?.fn === "earth") throw new OpError("An earth level takes no tooth: the rail joins earths");
  if (out.has(block)) out.delete(block);
  else out.add(block);
  if (out.size) j.out = bs.filter((b) => out.has(b.id)).map((b) => b.id);
  else delete j.out;
}

/** A jumper's channel, where its side has two on every block (v0.9 E402), or its side on a switchable level (V13). */
export function setJumperSlot(project: Project, pageId: string, railId: string, strip: string, id: string, slot: { channel?: 1 | 2; side?: "field" | "panel" }): void {
  const { rs, j } = jumperOf(project, pageId, railId, strip, id);
  const channel = slot.channel ?? j.channel ?? 1;
  const side = slot.side ?? j.side;
  const why = jumperProblem(project, rs, [j.from, j.to], j.level, { channel, ...(side ? { side } : {}), except: j.id });
  if (why) throw new OpError(why);
  if (channel === 2) j.channel = 2;
  else delete j.channel;
  if (side && side !== ownSide(jumperSpan(rs, j).blocks, j.level)?.side) j.side = side;
  else delete j.side;
}

/** A strip's settings changed (v0.9 E405): each given, or back to how it starts (null). */
export function setStripSettings(project: Project, strip: string, patch: { [K in keyof StripSettings]?: StripSettings[K] | null }): void {
  const st: StripSettings = { ...(project.strips?.[strip] ?? {}) };
  for (const [k, v] of Object.entries(patch) as [keyof StripSettings, unknown][]) {
    if (v === null || v === undefined) delete st[k];
    else (st as Record<string, unknown>)[k] = v;
  }
  if (Object.keys(st).length) (project.strips ??= {})[strip] = st;
  else if (project.strips) {
    delete project.strips[strip];
    if (!Object.keys(project.strips).length) delete project.strips;
  }
}

/**
 * A strip's connection (v0.9 E446): reaching its blocks as its size does, so each block wherever the strip is (and those
 * it keeps off a rail, and its default) takes the strip's, any of its own let go; a standard block is then not marked.
 */
export function setStripConnection(project: Project, strip: string, connection: TermConnection): void {
  setStripSettings(project, strip, { connection });
  const blocks = [
    ...project.pages.flatMap((pg) => (pg.gaItems ?? []).flatMap((it) => (it.strips ?? []).filter((s) => s.strip === strip).flatMap((s) => s.pieces))),
    ...(project.strips?.[strip]?.off?.pieces ?? []),
  ];
  for (const b of blocks) if (b.kind === "block") delete b.connection;
  const dflt = project.strips?.[strip]?.dflt;
  if (dflt?.connection) {
    const { connection: _c, ...rest } = dflt;
    setStripSettings(project, strip, { dflt: rest });
  }
}

/** A strip on a rail, by the rail and the strip's name; refused where it isn't there. */
function stripOnRail(project: Project, pageId: string, railId: string, strip: string): RailStrip {
  const rs = (railOf(project, pageId, railId).strips ?? []).find((s) => s.strip === strip);
  if (!rs) throw new OpError(`No strip ${strip} on that rail`);
  return rs;
}

/**
 * A strip slid along its rail (v0.9 E410, ruled 10:11: blocks can be slid along it, as in the window): its start, mm
 * from the rail's, kept on the rail; over another part it may go, which Check says (E411). Returns where it went.
 */
export function slideStrip(project: Project, pageId: string, railId: string, strip: string, at: number): number {
  const rail = railOf(project, pageId, railId);
  const rs = stripOnRail(project, pageId, railId, strip);
  const length = rail.upright ? rail.h : rail.w;
  const w = builtExtent(stripBuilt(project, rs)).w;
  const to = Math.round(Math.max(0, Math.min(Math.max(0, length - w), at)) * 10) / 10;
  rs.at = to;
  return to;
}

/**
 * A strip's field side set on it (v0.9 E479, ruled 18:30): `turned`, the other way round from its up (its bottom on a
 * level rail, its left on an upright one); its blocks turn end for end where they are, its first staying at the rail's
 * start, so nothing along the rail moves.
 */
export function setStripTurned(project: Project, pageId: string, railId: string, strip: string, turned: boolean): void {
  const rs = stripOnRail(project, pageId, railId, strip);
  if (turned) rs.turned = true;
  else delete rs.turned;
}

/** A strip lifted off its rail, its blocks and jumpers with it. */
function liftStrip(project: Project, pageId: string, railId: string, strip: string): RailStrip {
  const rail = railOf(project, pageId, railId);
  const i = (rail.strips ?? []).findIndex((s) => s.strip === strip);
  if (i < 0) throw new OpError(`No strip ${strip} on that rail`);
  const [rs] = rail.strips!.splice(i, 1);
  if (!rail.strips!.length) delete rail.strips;
  return rs!;
}

/**
 * A strip dragged to another rail (v0.9 E461): moved there with its blocks and jumpers, from `at` along it, kept on it as
 * a slide is; on its surface, or another surface's on Panel's canvas (`toPageId`, v0.9 E546). Refused where that rail
 * has a strip of its name already, or is shorter than the strip (v0.9 E546: it hung off it). Returns where it went.
 */
export function moveStripToRail(project: Project, pageId: string, railId: string, strip: string, toRailId: string, at: number, toPageId = pageId): number {
  if (toRailId === railId && toPageId === pageId) return slideStrip(project, pageId, railId, strip, at);
  const to = railOf(project, toPageId, toRailId);
  if ((to.strips ?? []).some((s) => s.strip === strip)) throw new OpError(`${strip} is on that rail already`);
  // Only where it fits (v0.9 E546): no longer than the rail it goes onto, else it stays where it was.
  const w = builtExtent(stripBuilt(project, stripOnRail(project, pageId, railId, strip))).w;
  const length = to.upright ? to.h : to.w;
  if (w > length + 0.05) throw new OpError(`${strip} doesn't fit on that rail: it's ${Math.round(w)} mm long, the rail ${Math.round(length)} mm`);
  const rs = liftStrip(project, pageId, railId, strip);
  (to.strips ??= []).push(rs);
  return slideStrip(project, toPageId, toRailId, strip, at);
}

/**
 * A strip dragged off any rail (v0.9 E461): it comes off, unplaced, its blocks and jumpers kept with its settings, so
 * laying it on a rail again (in the Terminals window) gives them back. Its numbers are Draft's, and nothing of them
 * changes; one already kept off a rail takes these after its own.
 */
export function takeStripOff(project: Project, pageId: string, railId: string, strip: string): void {
  const rs = liftStrip(project, pageId, railId, strip);
  const kept = project.strips?.[strip]?.off;
  const pieces = [...(kept?.pieces ?? []), ...rs.pieces];
  const jumpers = [...(kept?.jumpers ?? []), ...(rs.jumpers ?? [])];
  setStripSettings(project, strip, { off: { pieces, ...(jumpers.length ? { jumpers } : {}) } });
}

/** A block as a pattern for another (v0.9 E400): its levels' functions and connections and its setup, no numbers, no note. */
function blockPattern(b: Omit<TermBlock, "id" | "kind">): Omit<TermBlock, "id" | "kind"> {
  // A block passed whole brings its id and kind: never the pattern's.
  const { builderNote: _note, id: _id, kind: _kind, ...rest } = b as Omit<TermBlock, "id" | "kind"> & Partial<Pick<TermBlock, "id" | "kind">>;
  return { ...rest, levels: b.levels.map((l) => ({ fn: l.fn, ...(l.conns ? { conns: l.conns } : {}), ...(l.twoOn ? { twoOn: l.twoOn } : {}) })) };
}

/** A strip's default block (v0.9 E405, 17:26): its own, or a plain feed-through in its connection and size, beige. */
function defaultBlock(project: Project, strip: string): Omit<TermBlock, "id" | "kind"> {
  return blockPattern(project.strips?.[strip]?.dflt ?? { levels: [{ fn: "feed" }] });
}

/**
 * A new row in a strip (v0.9 E400), after the piece `after` (null: at its head): a copy of the block above (↵), the
 * strip's default (*D*) or a gap (*G*), 10 mm to start. A copy takes the block's levels and setup, never its numbers;
 * with no block above, a copy is the strip's default. Returns what's made.
 */
export function addStripPiece(project: Project, pageId: string, railId: string, strip: string, what: "copy" | "default" | "gap", after: string | null, opts: { len?: number } = {}): TermPiece {
  const rs = stripOnRail(project, pageId, railId, strip);
  const i = after === null ? -1 : rs.pieces.findIndex((p) => p.id === after);
  if (after !== null && i < 0) throw new OpError("That row isn't on the strip");
  let made: TermPiece;
  if (what === "gap") made = { id: newId("tg"), kind: "gap", len: Math.max(0, opts.len ?? 10) };
  else {
    const above = what === "copy" ? [...rs.pieces.slice(0, i + 1)].reverse().find((p): p is TermBlock => p.kind === "block") : undefined;
    made = { id: newId("tb"), kind: "block", ...(above ? blockPattern(above) : defaultBlock(project, strip)) };
    // A copy of an impossible block would be another (09:25).
    const why = impossible(made);
    if (why) throw new OpError(`No copy of that block: it's impossible (${why})`);
  }
  rs.pieces.splice(i + 1, 0, made);
  return made;
}

/**
 * Rows taken out (v0.9 E400, *Del*): blocks and gaps, by id. An empty block is the designer's (V8's offer struck): only
 * what's picked goes. A jumper from or to a block taken out goes with it.
 */
export function removeStripPieces(project: Project, pageId: string, railId: string, strip: string, ids: string[]): void {
  const rs = stripOnRail(project, pageId, railId, strip);
  const gone = new Set(ids);
  if (!rs.pieces.some((p) => gone.has(p.id))) throw new OpError("Pick a block or a gap to take out");
  rs.pieces = rs.pieces.filter((p) => !gone.has(p.id));
  if (rs.jumpers) {
    rs.jumpers = rs.jumpers.filter((j) => !gone.has(j.from) && !gone.has(j.to)).map((j) => (j.out?.some((o) => gone.has(o)) ? { ...j, ...(j.out.filter((o) => !gone.has(o)).length ? { out: j.out.filter((o) => !gone.has(o)) } : { out: undefined }) } : j));
    for (const j of rs.jumpers) if (!j.out) delete j.out;
    if (!rs.jumpers.length) delete rs.jumpers;
  }
}

/**
 * Rows dragged into a new order (v0.9 E400): the pieces `ids`, in their order on the strip, put before the piece
 * `before` (null: at its foot). A stacked block's levels are one piece and never come apart.
 */
export function moveStripPieces(project: Project, pageId: string, railId: string, strip: string, ids: string[], before: string | null): void {
  const rs = stripOnRail(project, pageId, railId, strip);
  const moving = new Set(ids);
  const picked = rs.pieces.filter((p) => moving.has(p.id));
  if (!picked.length) throw new OpError("Pick the rows to move");
  if (before !== null && moving.has(before)) return;
  const rest = rs.pieces.filter((p) => !moving.has(p.id));
  const at = before === null ? rest.length : rest.findIndex((p) => p.id === before);
  if (at < 0) throw new OpError("That row isn't on the strip");
  rest.splice(at, 0, ...picked);
  reordered(project, rs, rest);
}
/**
 * A strip's rows in a new order: each jumper goes on joining the blocks it joined (30 Dec 2026, 17:44), its ends the first
 * and the last of them. One that's come between is joined if it's free or at the jumper's own potential, and has its tooth
 * out if it's at another (E448) or is an earth (E552).
 */
function reordered(project: Project, rs: RailStrip, pieces: TermPiece[]): void {
  const was = stripBlocks(rs);
  const joined = new Map((rs.jumpers ?? []).map((j) => {
    const [a, z] = [was.findIndex((b) => b.id === j.from), was.findIndex((b) => b.id === j.to)].sort((x, y) => x - y) as [number, number];
    const span = was.slice(a, z + 1);
    return [j.id, { on: new Set(span.filter((b) => !j.out?.includes(b.id)).map((b) => b.id)), off: new Set(j.out ?? []) }] as const;
  }));
  rs.pieces = pieces;
  const bs = stripBlocks(rs);
  for (const j of rs.jumpers ?? []) {
    const { on, off } = joined.get(j.id)!;
    const at = bs.flatMap((b, i) => (on.has(b.id) ? [i] : []));
    if (at.length < 2) continue;
    const span = bs.slice(at[0]!, at[at.length - 1]! + 1);
    j.from = span[0]!.id;
    j.to = span[span.length - 1]!.id;
    const other = new Set(otherPotentials(project, rs, { from: j.from, to: j.to, level: j.level }));
    const out = span.filter((b) => !on.has(b.id) && (off.has(b.id) || other.has(b.id) || b.levels.length <= j.level || b.levels[j.level]?.fn === "earth")).map((b) => b.id);
    if (out.length) j.out = out;
    else delete j.out;
  }
}

/** A gap's length (v0.9 E400), mm, typed in its row or on its dimension on the rail. */
export function setStripGap(project: Project, pageId: string, railId: string, strip: string, gapId: string, len: number): void {
  const g = stripOnRail(project, pageId, railId, strip).pieces.find((p) => p.id === gapId);
  if (!g || g.kind !== "gap") throw new OpError("Pick a gap");
  if (!Number.isFinite(len) || len < 0) throw new OpError("A gap's length is a distance, mm");
  g.len = Math.round(len * 10) / 10;
}

/** The blocks of a strip by id, refused where none is. */
function blocksOf(rs: RailStrip, ids: string[]): TermBlock[] {
  const want = new Set(ids);
  const bs = rs.pieces.filter((p): p is TermBlock => p.kind === "block" && want.has(p.id));
  if (!bs.length) throw new OpError("Pick a block");
  return bs;
}

/** Refused where a change leaves a block impossible (ruled 24 Dec 2026, 09:14, 09:25): its number on its strip and why. */
function mustBePossible(rs: RailStrip, bs: TermBlock[], was: TermBlock[] = bs): void {
  const blocks = rs.pieces.filter((p) => p.kind === "block");
  bs.forEach((b, i) => {
    const why = impossible(b);
    if (why) throw new OpError(`Impossible: block ${blocks.indexOf(was[i] ?? b) + 1} would be ${why}`);
  });
}

/**
 * A block's note for the builder typed in the Terminals window (v0.9 E553, as drafted): one value with Draft's, on every
 * terminal of the block's in Draft (`params.builderNote`, v0.9 E484), so it's shown and edited in both; a block with no
 * terminal of Draft's (a spare, C5) keeps it on itself, where its provision is said. Emptied, it's gone from each.
 */
export function setBlockBuilderNote(project: Project, pageId: string, railId: string, strip: string, ids: string[], text: string): void {
  const rs = stripOnRail(project, pageId, railId, strip);
  const t = text.trim();
  for (const b of blocksOf(rs, ids)) {
    const els = blockTerminals(project, b);
    if (!els.length) {
      if (t) b.builderNote = t;
      else delete b.builderNote;
      continue;
    }
    delete b.builderNote;
    for (const e of els) {
      if (t) e.params.builderNote = t;
      else delete e.params.builderNote;
    }
  }
}

/**
 * Blocks set up (v0.9 E404), one change on every block picked, one undo: each given, or back to its strip's (null).
 * `levels` makes each block of that many levels, a new level a plain feed-through and a level taken off with its
 * numbers and its jumpers. A colour that's the strip's is the strip's again.
 */
export function setBlocks(
  project: Project,
  pageId: string,
  railId: string,
  strip: string,
  ids: string[],
  patch: { size?: number | null; connection?: TermConnection | null; colour?: string | null; flash?: boolean | null; marker?: boolean | null; linked?: boolean | null; part?: string | null; levels?: number },
): void {
  const rs = stripOnRail(project, pageId, railId, strip);
  const was = blocksOf(rs, ids);
  // Changed on copies, checked, then put in: a refused change leaves every block as it was (09:14).
  const bs: TermBlock[] = was.map((b) => JSON.parse(JSON.stringify(b)));
  const st = stripSettingsOf(project, strip);
  const cut: { id: string; n: number }[] = [];
  for (const b of bs) {
    if (patch.size !== undefined) patch.size === null || patch.size === st.size ? delete b.size : (b.size = patch.size);
    if (patch.connection !== undefined) patch.connection === null || patch.connection === st.connection ? delete b.connection : (b.connection = patch.connection);
    // A value that's the block's start goes back to it: its strip's, or black on a fused block (v0.9 E481).
    if (patch.colour !== undefined) patch.colour === null || patch.colour === blockColourStart(project, strip, b) ? delete b.colour : (b.colour = patch.colour);
    // Its flash cover, fitted or not (v0.9 E476).
    if (patch.flash !== undefined) patch.flash ? (b.flash = true) : delete b.flash;
    // Its markers on or off (v0.9 E449): kept only where it isn't as the block starts (none on an earth, else one a level).
    if (patch.marker !== undefined) {
      delete b.marker;
      if (patch.marker !== null && patch.marker !== blockMarked(b)) b.marker = patch.marker;
    }
    if (patch.linked !== undefined) patch.linked ? (b.linked = true) : delete b.linked;
    if (patch.part !== undefined) patch.part ? (b.part = patch.part) : delete b.part;
    if (patch.levels !== undefined) {
      const n = Math.min(3, Math.max(1, Math.round(patch.levels)));
      // A level added takes the function that makes a real stack, where one does (09:14).
      const fns = grownLevels(b.levels.map((l) => l.fn), n, b.connection ?? st.connection, b.size ?? st.size);
      while (b.levels.length < n) b.levels.push({ fn: fns[b.levels.length] ?? "feed" });
      if (b.levels.length > n) {
        b.levels = b.levels.slice(0, n);
        cut.push({ id: b.id, n });
      }
      if (n === 1) delete b.linked;
    }
  }
  // Only what can exist (09:14, 09:25): a change that leaves a block impossible is refused, every block with it.
  if (patch.levels !== undefined) mustBePossible(rs, bs, was);
  putBack(rs, was, bs);
  // A level taken off takes its jumpers.
  if (rs.jumpers && cut.length) rs.jumpers = rs.jumpers.filter((j) => !cut.some((c) => (j.from === c.id || j.to === c.id) && j.level >= c.n));
  if (rs.jumpers && !rs.jumpers.length) delete rs.jumpers;
}

/** Blocks changed on copies put back in their places on the strip. */
function putBack(rs: RailStrip, was: TermBlock[], now: TermBlock[]): void {
  was.forEach((b, i) => {
    const k = rs.pieces.indexOf(b);
    if (k >= 0) rs.pieces[k] = now[i]!;
  });
}

/**
 * A level set up (v0.9 E404) on every block picked: its function, its connections (2, 3 or 4, V30) and, for 3, which
 * side has two. Its number stays on it, whatever its connections (v0.9 E904).
 */
export function setBlockLevel(project: Project, pageId: string, railId: string, strip: string, ids: string[], level: number, patch: { fn?: TermFn; conns?: 2 | 3 | 4; twoOn?: "field" | "panel" }): void {
  const rs = stripOnRail(project, pageId, railId, strip);
  const was = blocksOf(rs, ids).filter((b) => level < b.levels.length);
  if (!was.length) throw new OpError("None of those blocks has that level");
  const bs: TermBlock[] = was.map((b) => JSON.parse(JSON.stringify(b)));
  for (const b of bs) {
    const l = b.levels[level]!;
    if (patch.fn) l.fn = patch.fn;
    if (patch.conns) {
      if (patch.conns === 2) delete l.conns;
      else l.conns = patch.conns;
      if (patch.conns !== 3) delete l.twoOn;
    }
    if (patch.twoOn) patch.twoOn === "panel" && l.conns === 3 ? (l.twoOn = "panel") : delete l.twoOn;
  }
  mustBePossible(rs, bs, was);
  putBack(rs, was, bs);
}

/**
 * *Put in number order* (V15's tool, kept): the strip's blocks moved with their numbers into number order, empty ones
 * after them as they were; its gaps stay where they are. One undo; nothing reports the order now (V32).
 */
export function stripInNumberOrder(project: Project, pageId: string, railId: string, strip: string): void {
  const rs = stripOnRail(project, pageId, railId, strip);
  const els = new Map(project.pages.flatMap((pg) => (pg.ga ? [] : pg.elements.map((e) => [e.id, e] as const))));
  // A block's first number, its lower level's first (09:45: the lower level takes the lower number).
  const key = (b: TermBlock) => {
    const id = levelOrder(project, b.levels.length).map((n) => b.levels[n]!.on).find(Boolean);
    const el = id ? els.get(id) : undefined;
    return el ? displayTag(el, project) : "";
  };
  const bs = rs.pieces.filter((p): p is TermBlock => p.kind === "block");
  const sorted = [...bs.filter((b) => key(b))].sort((a, b) => key(a).localeCompare(key(b), undefined, { numeric: true, sensitivity: "base" })).concat(bs.filter((b) => !key(b)));
  let k = 0;
  reordered(project, rs, rs.pieces.map((p) => (p.kind === "block" ? sorted[k++]! : p)));
}

/**
 * *Split into common blocks* (as drafted, from V24): a block of levels made into one common block a level, side by side
 * in its place, each level's numbers with it. Offered only where each of its levels is a common block on its own.
 */
export function splitIntoCommon(project: Project, pageId: string, railId: string, strip: string, id: string): string[] {
  const rs = stripOnRail(project, pageId, railId, strip);
  const i = rs.pieces.findIndex((p) => p.id === id);
  const b = rs.pieces[i];
  if (!b || b.kind !== "block" || b.levels.length < 2) throw new OpError("Pick a block of two or three levels");
  // Side by side, the lower level's block first (09:45), so its numbers read on along the strip.
  const order = levelOrder(project, b.levels.length);
  const made: TermBlock[] = order.map((n) => ({ ...blockPattern({ ...b, levels: [b.levels[n]!] }), levels: [{ ...b.levels[n]! }], id: newId("tb"), kind: "block" as const }));
  for (const m of made) delete m.linked;
  const ofLevel = (lv: number) => made[order.indexOf(Math.min(lv, b.levels.length - 1))]!;
  rs.pieces.splice(i, 1, ...made);
  if (rs.jumpers) {
    rs.jumpers = rs.jumpers.flatMap((j) => {
      const fix = (x: string) => (x === b.id ? ofLevel(j.level).id : x);
      return [{ ...j, from: fix(j.from), to: fix(j.to), level: j.from === b.id || j.to === b.id ? 0 : j.level }];
    });
  }
  return made.map((m) => m.id);
}

/** A strip's numbers taken off every block they're on, on whatever rail, before they're put on one here. */
const offEverywhere = (project: Project, strip: string, id: string): void => {
  for (const pg of project.pages) for (const it of pg.gaItems ?? []) for (const rs of it.strips ?? []) if (rs.strip === strip) takeOff(rs, id);
};

/**
 * Numbers dropped or typed on a block (v0.9 E401, V32): the first where it's put, in the place of one that's there, a run
 * filling on over the free blocks after it (`runPlaces`); a number placed already moves. What's left unplaced is said.
 * Nothing else moves (R31) and nothing checks the arrangement.
 */
export function placeNumbers(project: Project, pageId: string, railId: string, strip: string, at: NumberTarget, ids: string[]): { placed: number; left: string[] } {
  const rs = stripOnRail(project, pageId, railId, strip);
  const mine = new Set(stripTerminals(project, strip).map((e) => e.id));
  if (!ids.length) throw new OpError("No numbers to place");
  if (!ids.every((id) => mine.has(id))) throw new OpError(`Only ${strip}'s own numbers go on its blocks`);
  const { placed, left } = runPlaces(project, rs, at, ids);
  if (!placed.length) throw new OpError("That block isn't on the strip");
  for (const q of placed) (offEverywhere(project, strip, q.id), putOn(rs, q.id, q.at));
  return { placed: placed.length, left };
}

/**
 * A run of numbers dropped on the table's foot row (v0.9 E400, 16:48): a block each at the strip's foot, a copy of the
 * last (its levels and setup, never its numbers), the strip's default where it has none, each number on its copy's
 * lower level (R56); one undo. A number that isn't the strip's is left, and said; none of them its own, nothing changes.
 */
export function blocksForNumbers(project: Project, pageId: string, railId: string, strip: string, ids: string[]): { made: TermBlock[]; left: string[] } {
  const rs = stripOnRail(project, pageId, railId, strip);
  if (!ids.length) throw new OpError("No numbers to place");
  // Only the strip's own numbers, as its list has them.
  const mine = new Set(stripTerminals(project, strip).map((e) => e.id));
  const made = ids.filter((id) => mine.has(id)).map((id) => {
    const b = addStripPiece(project, pageId, railId, strip, stripBlocks(rs).length ? "copy" : "default", rs.pieces.at(-1)?.id ?? null) as TermBlock;
    offEverywhere(project, strip, id);
    putOn(rs, id, { block: b.id, level: b.levels.length - 1 });
    return b;
  });
  if (!made.length) throw new OpError(ids.length > 1 ? `None of those numbers is ${strip}'s` : `That number isn't ${strip}'s`);
  return { made, left: ids.filter((id) => !mine.has(id)) };
}

/**
 * *Generate from numbers…* taken (v0.9 E407): the blocks proposed and ticked, at the strip's foot, each with its number
 * on, in number order (a number placed already moves onto its new block); one undo. The strip is then the designer's.
 */
export function generateFromNumbers(project: Project, pageId: string, railId: string, strip: string, ids: string[]): TermBlock[] {
  const rs = stripOnRail(project, pageId, railId, strip);
  const st = stripSettingsOf(project, strip);
  const made: TermBlock[] = [];
  for (const g of ids.length ? generatedBlocks(project, strip, ids) : []) {
    offEverywhere(project, strip, g.id);
    const b: TermBlock = {
      id: newId("tb"),
      kind: "block",
      levels: [{ fn: g.fn, on: g.id }],
      // Standard beige, whatever the strip's colour, a fused one black by its function (v0.9 E481); a fused one at 4 mm²
      // where the strip's another size (V22).
      ...(g.fn !== "fuse" && st.colour !== "Be" ? { colour: "Be" } : {}),
      ...(g.size !== termSize(st.size) ? { size: g.size } : {}),
    };
    rs.pieces.push(b);
    made.push(b);
  }
  if (!made.length) throw new OpError("Nothing to generate: no number picked, or none left unplaced, that a common block takes");
  return made;
}

/** A block's number taken off it (v0.9 E401): the block left free, where it is (R31). */
export function takeNumberOff(project: Project, pageId: string, railId: string, strip: string, at: NumberTarget): void {
  delete stripBlocks(stripOnRail(project, pageId, railId, strip)).find((b) => b.id === at.block)?.levels[at.level]?.on;
}

/** A strip's default block (v0.9 E405): the block given, as a pattern (no numbers, no note), or plain again (null). */
export function setStripDefault(project: Project, strip: string, b: Omit<TermBlock, "id" | "kind"> | null): void {
  const why = b ? impossible(b) : "";
  if (why) throw new OpError(`Not a default: that block is impossible (${why})`);
  setStripSettings(project, strip, { dflt: b ? blockPattern(b) : null });
}

/**
 * A strip laid on a rail (v0.9 E405): one already somewhere keeps its settings; a new one copies the project's last
 * strip's, with the connection and size it was asked for (v0.9 E918: every new strip's, the project's first's alone before).
 */
export function newStripOnRail(project: Project, pageId: string, railId: string, strip: string, at: number, asked?: Pick<StripSettings, "connection" | "size">): RailStrip {
  const name = strip.trim();
  if (!name) throw new OpError("Give the strip a name");
  if ((railOf(project, pageId, railId).strips ?? []).some((s) => s.strip === name)) throw new OpError(`${name} is on that rail already`);
  const known = new Set(Object.keys(project.strips ?? {}));
  if (!known.has(name)) {
    const last = Object.keys(project.strips ?? {}).at(-1);
    // Its settings, never another strip's blocks kept off its rail (v0.9 E461).
    const { dflt, off: _off, ...rest }: StripSettings = last ? project.strips![last]! : {};
    setStripSettings(project, name, { ...rest, ...(dflt ? { dflt: blockPattern(dflt) } : {}) });
  }
  if (asked) setStripSettings(project, name, asked);
  return railStrip(project, pageId, railId, name, at);
}

/**
 * *Lay a strip here…* (v0.9 E545, ruled 26 Dec 2026, 23:19: only a strip that exists, no new names): one laid on another
 * rail moves here with its blocks and jumpers, as one dragged there does (`moveStripToRail`, kept on the rail, refused
 * where it's longer than the rail); one kept off its rail comes with its blocks back; **one not laid before comes with a
 * block for each of its terminals** (v0.9 E918, ruled 1 Jan 2027, 09:47: empty before), as *Generate from numbers…* makes
 * them, in number order, at the connection and size asked. Kept on the rail where it fits; one longer starts at the rail's
 * start and runs off its end, which Check says. A name the project hasn't is refused: a strip is named by its terminals in
 * Draft. Returns where it went.
 */
export function layStripHere(project: Project, pageId: string, railId: string, strip: string, at: number, asked?: Pick<StripSettings, "connection" | "size">): number {
  const name = strip.trim();
  if (!stripNames(project).includes(name)) throw new OpError(`There's no strip ${name || "of that name"}: a strip is named by its terminals in Draft`);
  const there = placedStrips(project).find((ps) => ps.rs.strip === name && ps.rail.id !== railId);
  if (there) return moveStripToRail(project, there.page.id, there.rail.id, name, railId, at, pageId);
  const back = !!project.strips?.[name]?.off;
  newStripOnRail(project, pageId, railId, name, at, back ? undefined : asked);
  const ids = back ? [] : generatedBlocks(project, name).map((g) => g.id);
  if (ids.length) generateFromNumbers(project, pageId, railId, name, ids);
  return slideStrip(project, pageId, railId, name, at);
}

/** How long a strip will be as *Lay a strip here…* lays it (v0.9 E918), mm: with the blocks it has, or the ones it'll come with. */
export function lengthAsLaid(project: Project, strip: string, asked: Pick<StripSettings, "connection" | "size">): number {
  const has = placedStrips(project).find((ps) => ps.rs.strip === strip)?.rs.pieces ?? project.strips?.[strip]?.off?.pieces;
  const as: Project = has ? project : { ...project, strips: { ...project.strips, [strip]: { ...project.strips?.[strip], ...asked } } };
  const pieces = has ?? generatedBlocks(as, strip).map((g): TermBlock => ({ id: g.id, kind: "block", levels: [{ fn: g.fn, on: g.id }], size: g.size }));
  return pieces.length ? builtExtent(stripBuilt(as, { strip, at: 0, pieces })).w : 0;
}

/** A block's setup, as the window shows it: its size, connection and colour (each its own or its strip's). */
export const blockSetupOf = blockSetup;

