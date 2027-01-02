/**
 * Rule checks (DESIGN.md §6, §7, §10). Each finding names the elements
 * involved so the UI can jump to them.
 */
import { cutDescriptions } from "./titleblock";
import { PLANT_COLS, keptValues, meantWord } from "./plantgrid";
import { isGeneric } from "./stands";
import { sheetName } from "./panel";
import { distributionChecks, firstFew, supplyChecks, supplyJoins, switchedLineChecks, rcdChecks } from "./supplies";

import { drivenText, earthBarDiffers, partDiffers } from "./drives";
import { drawnLines, panById, panFeeders, panFeeding, panFitOf, panName, panOf, panSeats, panWayFit, panWays, pansOf, parsePanWay, wayName } from "./pan";
import { framesTo, onFrame } from "./ga";
import { gaWords, layoutRules, nearTrunking, inClearance, leverFouls, handleFouls, nearDoorEdge, onDoorFrame, DOOR_FRAME, depthClashes, wallCrossings, wallName, throughPage, placedAs, overRail, surfaceIn, deviceById, gaItemDevice, doorDevicePart, doorLegendBox, earthBarSize, plateRect, allDetails, allFrames, sheetLeaves, detailOf, doorOwner, frameOf, gaCandidates, hasDoorHandle, paneName, panesUnder, isWallView, gaSize, railFill, railNumber, onTrunking, elementDevice, plateTag, drawnGaItems, doorHoleCentre, doorCutout, cutoutBox } from "./ga";
import { overCut } from "./plateshape";
import { PLATE_HOLE_MM, fitPlateWords, plateFitNote, plateFixing, plateHoles, plateLineSizes, plateRoom, plateTextBox, symbolBox } from "./plates";
import { textWidth } from "./textwidth";
import { resolveFields } from "./fields";
import { circuitOf, pinNode, type Circuit } from "./sim";
import { UnionFind } from "./unionfind";
import { contactShorts, shortSaid } from "./shorts";
import { suppliedNodes } from "./feed";
import { ampsText, highestPole, supplyLoads } from "./supplyload";
import { fusedRating, screenCrossings } from "./schedules";
import { MOUNTING_NAMES, ampsRating, noShaft } from "./devices";
import { controllerName, goneOn, inPieces, modulesOf, moduleTypeName, outputLimit, pointsLeft, runs, isUniversal, pointsAsUsed, SECTION_NAMES, sectionLeft, slotAddress, viewOfPoint, viewsOf, wiresOnGone } from "./modules";
import { isBlankKey, isGone, isWholeNumber, terminalLabel, terminalName, terminalsWithoutId } from "./terminals";
import { blockSlot } from "./cores";
import { blockTerminalSaid, setWhat } from "./runs";
import { logicFindings } from "./logicask";
import { viewsFor } from "./logicwires";
import { contactPins, elementName, isAnalogueForm, isInputForm, plantCommons, pointName, pointRef, sidesOf, signalPins, things, throughPins } from "./points";
import type { Conductor, Element, GaItem, IoPoint, Page, PlantItem, PortKind, Project, Segment } from "./model";
import { EARTH_DIST, portLabel, portsMate, plantLabel, supplyMark } from "./model";
import { benchOf, codeRects, contactKind, contactOperator, contactPole, isolatorAux, getSymbol, isBar, isFusedTerminal, isProtective, labelBlockRect, localGeometry, mainPoles, ratingBlockRect, requireSymbol, sectionTitle, supplyRoles, terminalNames } from "./symbols";
import { markingSupply, netJoins, numberingTerminal, railFedTests, withElementIndex } from "./conductors";
import { wireTextHits } from "./wireroom";
import { blockWays, earthConductors, earthWires, isDataCable, isEarthBar, isFieldWire, isOnEarth, isScreenWire, routeOf } from "./wires";
import { deviceRows, rowLeft, rowNeedsDevice } from "./devicerows";
import { displayTag, elementTexts, tagPrefix } from "./tags";
import { elementLocked, keepsTag, lockedBlank, numberingLocked } from "./locks";
import { columnOf } from "./geometry";
import { isLetteredTag, lettered } from "./designations";
import { networkSideChecks } from "./addresses";
import { againstSheets, lanTree } from "./nettopo";
import { address, auxPoles, isSlave, isSwitch, isTimed, lampIn, masterOf, partnerOf, slavesOf, switchPoles } from "./xref";
import { channelCaps, channelRefuses, channelTypes, drawnOn, fieldPlant, needsChannel, onNetworkOnly, spareShares, spareWanted } from "./design";
import { netName, portName, wiredOn } from "./network";
import { channelRefs } from "./otherwire";
import { wrongChannel, type PutRight } from "./wiredchannels";
import { Nets, wiringOf } from "./wiring";
import { deadFindings, worksOf } from "./worked";
import { blockNumbers, placedNumbers, placedStripOf, placedStrips, stripBlocks, terminalFn } from "./strips";
import { otherPotentials, potentials } from "./termtable";
import { jumperLabel } from "./jumpers";
import { lineSize, noStepDowns } from "./wiresizes";
import { locatedById } from "./elementindex";
import type { TermFn } from "./model";

/** A terminal's function as the drawing shows it, and a level's as its block has it (v0.9 E411, V1). */
const FN_DRAWN: Record<TermFn, string> = { feed: "a plain terminal", fuse: "a fused terminal", disconnect: "a disconnect terminal", earth: "an earth terminal" };
const FN_ON: Record<TermFn, string> = { feed: "a feed-through level", fuse: "a fused level", disconnect: "a disconnect level", earth: "an earth level" };
/** How the panel would be built with a number on a block of another function (V1, kept at 17:28). */
function builtAs(drawn: TermFn, on: TermFn): string {
  if (drawn === "fuse") return "without the fuse the drawing shows";
  if (drawn === "disconnect") return "without the knife the drawing shows";
  if (drawn === "earth") return "without the earth the drawing shows";
  return on === "fuse" ? "with a fuse the drawing doesn't show" : on === "disconnect" ? "with a knife the drawing doesn't show" : "earthed where the drawing doesn't show it";
}

export interface Finding {
  level: "error" | "warning" | "info";
  message: string;
  /** Its group in the Check window (v0.8 E212), said where it's made (v0.9 E923): never read from its words, which have names in them. */
  group: CheckGroup;
  /** Page the finding is on, when it's about one place. */
  pageId?: string;
  /**
   * The setting it's about, by its row's id in Properties (v0.9 E468: a small dot by that row's name, its why in the pane):
   * a part's *Pan way*, its *Device*, an item's cut-out.
   */
  field?: string;
  ids: string[];
  /** Show steps through `ids` one at a time, the window staying open (v0.7 E27). */
  step?: boolean;
  /** A row in Design's table it's about (design-v0.4 §5): Show goes there. */
  design?: { plant: string; point?: string };
  /** Put right on the drawing (30 Dec 2026, 13:47): *Show* goes to its sheet, from Design too, where its row is already in front of you. */
  onSheet?: true;
  /** The channel the drawing takes a point to, where it's on another (v0.9 E927): one press puts it there, and `swap`, what's on that one, on the channel this has. */
  put?: PutRight;
  /** A point whose channel doesn't work it as it's drawn: it can be confirmed by hand, for what no drawing shows. */
  confirm?: { plant: string; point: string };
  /** A point confirmed by hand (v0.8 E57): *Take it off* has it judged by the wiring again. */
  unconfirm?: { plant: string; point: string };
  /** A row in Design's Devices view it's about (v0.5 A31): Show goes there. */
  devices?: string;
  /** What it's about in the drawing's logic (v0.9 E864), by its line: Show opens it there. */
  logic?: string;
  /** Points with no channel yet, as one line (v0.9 E298): its *Suggest…* opens Suggest. */
  suggest?: true;
  /** A strip on its rail it's about (v0.9 E411): *Show* opens it in the Terminals window. */
  strip?: { page: string; rail: string; strip: string };
  /** Where what it counts is put right (v0.9 E929): *Show* opens it there: *To draw*, *Place parts*, Design's *Controller*. */
  opens?: "todraw" | "place" | "controller";
  /** Devices it's about (v0.9 E929): *Show* opens the Devices window on them. */
  inDevices?: string[];
  /** One that counts what's still open is known by this, not by its words (v0.9 E929): it's the same one as its count and its names change, so no news. */
  key?: string;
}
/** One thing that's still open, and the sheet it's on. */
interface Open {
  id: string;
  page?: Page;
  /** What it's called in the line. */
  said?: string;
}
/** What's still open, in one line that counts it, never a line a thing (v0.9 E929, R62): *Show* steps through them, and it's the sheet's they're all on. None where there's nothing. */
function counted(group: CheckGroup, key: string, list: readonly Open[], words: (n: number, names: string) => string): Finding[] {
  if (!list.length) return [];
  const page = new Set(list.map((x) => x.page)).size === 1 ? list[0]!.page : undefined;
  const said = words(list.length, firstFew([...new Set(list.map((x) => x.said ?? ""))]));
  return [{ level: "warning", group, key, message: `${page ? `${sheetName(page)}: ` : ""}${said}`, ids: list.map((x) => x.id), ...(list.length > 1 ? { step: true as const } : {}), ...(page ? { pageId: page.id } : {}) }];
}

/** The points that want both their sides wired: an analogue signal's reference is said of by itself (E341), and a power input's lines (CK-80). */
const TWO_SIDED = new Set<string>(["contact", "dry-in", "powered-in", "powered-out", "through"]);
/** A link arrow with no wire is said in its own words. */
const NO_TERMINAL_CHECK = new Set(["busbar", "rail", "junction", "plant-view", "isolator", "transformer", "socket", "link"]);

/**
 * A junction's dot sitting on another wire's run, which it isn't joined to
 * (v0.8 E104): drawn, the dot says they're joined. A warning, naming both;
 * nothing is moved or joined by itself.
 */
function strayJunctions(project: Project, page: Page): Finding[] {
  const junctions = page.elements.filter((e) => e.symbol === "junction");
  if (!junctions.length) return [];
  const numberOf = new Map(project.conductors.map((c) => [c.id, c.number]));
  const name = (s: Segment) => (numberOf.get(s.conductor) ? `wire ${numberOf.get(s.conductor)}` : "a wire");
  const routes = page.segments.map((s) => ({ s, pts: routeOf(page, s) }));
  const out: Finding[] = [];
  for (const j of junctions) {
    const own = page.segments.filter((s) => s.from[0] === j.id || s.to[0] === j.id);
    if (!own.length) continue;
    const mine = new Set(own.map((s) => s.conductor));
    const [x, y] = j.pos;
    for (const { s, pts } of routes) {
      if (mine.has(s.conductor) || s.from[0] === j.id || s.to[0] === j.id) continue;
      const on = pts.slice(1).some((b, i) => {
        const a = pts[i]!;
        const within = (v: number, p: number, q: number) => v >= Math.min(p, q) - 1e-6 && v <= Math.max(p, q) + 1e-6;
        return (Math.abs(a[1] - b[1]) < 1e-6 && Math.abs(y - a[1]) < 1e-6 && within(x, a[0], b[0])) || (Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(x - a[0]) < 1e-6 && within(y, a[1], b[1]));
      });
      if (!on) continue;
      out.push({
        level: "warning", group: "Wiring",
        message: `${sheetName(page)}: a junction of ${name(own[0]!)} sits on ${name(s)}, which it isn't joined to`,
        pageId: page.id,
        ids: [j.id, s.id],
      });
    }
  }
  return out;
}

function wiredTerminals(page: Page): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const s of page.segments) {
    for (const [id, t] of [s.from, s.to]) {
      if (!out.has(id)) out.set(id, new Set());
      out.get(id)!.add(t);
    }
  }
  return out;
}

/** The wires with no number yet, each by its first leg (v0.9 E929): but one locked with none (E354), which is to have none, and an earth, which carries none (E609). */
function bareWires(project: Project): Open[] {
  const none = new Set(project.conductors.filter((c) => !c.number && !lockedBlank(c)).map((c) => c.id));
  if (!none.size) return [];
  const earth = earthConductors(project);
  return project.pages.flatMap((page) => page.segments.flatMap((s) => (none.delete(s.conductor) && !earth.has(s.conductor) ? [{ id: s.id, page }] : [])));
}

/**
 * Where the locks stand (v0.7 E27), as info, so nothing is locked or loose
 * without it being seen. Off: what's locked by hand. On: that it is, what's
 * released and what's been added since. Either way: a kept tag that no longer
 * says where its part is.
 */
function lockChecks(project: Project, unnumbered: readonly Open[]): Finding[] {
  const out: Finding[] = [];
  const on = numberingLocked(project);
  const plantViews = (id: string) => project.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "plant-view" && e.params.plant === id).map((e) => e.id));
  const wireLegs = (c: Conductor) => project.pages.flatMap((pg) => pg.segments.filter((s) => s.conductor === c.id).map((s) => s.id)).slice(0, 1);
  const parts = project.pages.flatMap((pg) => pg.elements.filter((el) => requireSymbol(el.symbol).kind(el) && !masterOf(project, el)).map((el) => ({ el, pg })));
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  if (!on) {
    const ids = [
      ...parts.filter(({ el }) => elementLocked(el) && el.tag).map(({ el }) => el.id),
      ...project.plant.filter((it) => it.locked && it.tag).flatMap((it) => plantViews(it.id).slice(0, 1)),
      ...project.conductors.filter((c) => c.locked && c.number).flatMap(wireLegs),
    ];
    const n = parts.filter(({ el }) => elementLocked(el) && el.tag).length + project.plant.filter((it) => it.locked && it.tag).length + project.conductors.filter((c) => c.locked && c.number).length;
    if (n) out.push({ level: "info", group: "Numbering and tags", message: `${count(n, "item has", "items have")} a fixed tag or a locked number`, ids, step: true });
  } else {
    const at = project.numberingLock?.at;
    out.push({ level: "info", group: "Numbering and tags", message: at ? `Numbering is locked (at issue ${at})` : "Numbering is locked", ids: [] });
    const released = [
      ...parts.filter(({ el }) => el.params.released === true).map(({ el }) => el.id),
      ...project.plant.filter((it) => it.released).flatMap((it) => plantViews(it.id).slice(0, 1)),
      ...project.conductors.filter((c) => c.released).flatMap(wireLegs),
    ];
    const nr = parts.filter(({ el }) => el.params.released === true).length + project.plant.filter((it) => it.released).length + project.conductors.filter((c) => c.released).length;
    if (nr) out.push({ level: "info", group: "Numbering and tags", message: `${count(nr, "item is", "items are")} released`, ids: released, step: true });
    out.push(...counted("Numbering and tags", "unnumbered", unnumbered, (n) => `${count(n, "item", "items")} added since ${n === 1 ? "isn't" : "aren't"} numbered yet: press Renumber`));
  }
  // A kept tag on a part that's moved: its cross-references still point at where it is.
  const moved: { id: string; text: string }[] = [];
  for (const { el, pg } of parts) {
    if (!keepsTag(project, el)) continue;
    const prefix = el.symbol === "terminal" ? "" : tagPrefix(el, project);
    if (prefix && !el.tag.startsWith(prefix)) continue;
    const m = /^(\d+)-(\d+)[A-Z]?$/.exec(el.tag.slice(prefix.length));
    if (!m) continue;
    const now = `${pg.number}-${columnOf(el.pos[0])}`;
    if (`${m[1]}-${m[2]}` !== now) moved.push({ id: el.id, text: `${el.symbol === "terminal" ? `${String(el.params.strip ?? "X1")}:` : ""}${el.tag} (now at ${now})` });
  }
  if (moved.length)
    out.push({
      level: "info", group: "Numbering and tags",
      message: `${count(moved.length, "kept tag no longer says", "kept tags no longer say")} where ${moved.length === 1 ? "its part is" : "their parts are"}: ${moved.map((x) => x.text).join(", ")}. Cross-references still point at where each really is`,
      ids: moved.map((x) => x.id),
      step: true,
    });
  return out;
}

export function checkProject(project: Project): Finding[] {
  // Parts found by an index for the whole check (v0.8 E84): nothing here changes the project.
  return withElementIndex(project, () => checkAll(project));
}

/** Check's groups (v0.8 E212), in the order the Check window shows them: the work is done by kind, not by sheet. */
export const CHECK_GROUP_NAMES = ["Wiring", "Logic", "Numbering and tags", "Supplies and loads", "Devices", "Plant and controller", "Network", "Panel"] as const;
export type CheckGroup = (typeof CHECK_GROUP_NAMES)[number];

/** A finding by its level and words (v0.8 E211): how Check tells one it had before from one that's new. */
export const findingKey = (f: Pick<Finding, "level" | "message" | "key">) => `${f.level}|${f.key ?? f.message}`;
/** The same finding with a name in its words changed: about the same things, and most of what it says the same. */
function sameButNamed(a: Finding, b: Finding): boolean {
  if (a.level !== b.level || !a.ids.length || a.ids.length !== b.ids.length || a.ids.some((x, i) => x !== b.ids[i])) return false;
  const [x, y] = [a, b].map((f) => f.message.split(/\s+/)) as [string[], string[]];
  const left = [...y];
  const both = x.filter((w) => { const i = left.indexOf(w); return i >= 0 && left.splice(i, 1).length > 0; }).length;
  return both >= 0.6 * Math.max(x.length, y.length);
}
/**
 * Findings that were there a moment ago under another name (v0.9 E874, 31 Dec 2026, 18:34: a point renamed told its error as
 * new at every letter): each by its key now, with the one it was. Neither new nor told again.
 */
export function renamedFindings(before: readonly Finding[], now: readonly Finding[]): Map<string, Finding> {
  const [had, has] = [before, now].map((l) => new Set(l.map(findingKey))) as [Set<string>, Set<string>];
  const gone = before.filter((f) => !has.has(findingKey(f)));
  const out = new Map<string, Finding>();
  if (gone.length)
    for (const f of now) {
      if (had.has(findingKey(f))) continue;
      const i = gone.findIndex((g) => sameButNamed(g, f));
      if (i >= 0) out.set(findingKey(f), gone.splice(i, 1)[0]!);
    }
  return out;
}

/** Check without the index: what `checkProject` must always agree with (tests, v0.8 E84). */
export function checkUnindexed(project: Project): Finding[] {
  return checkAll(project);
}

function checkAll(project: Project): Finding[] {
  const out: Finding[] = [];
  const tagOwners = new Map<string, { el: Element; page: Page }[]>();
  // What's only not done yet, each one line that counts it (v0.9 E929, R62): what has no tag or number, contactors on no coil, plant views drawing nothing.
  const unnumbered: Open[] = [];
  const noCoil: Open[] = [];
  const bareViews: Open[] = [];
  /** Incoming supplies' terminals with no wire. */
  const supplyEnds: { el: Element; page: Page; said: string; open: string[]; all: boolean }[] = [];
  const shownOn = new Map<string, Map<string, string[]>>(); // plant id → terminal → page ids

  for (const page of project.pages) {
    const byId = new Map(page.elements.map((e) => [e.id, e]));
    const wired = wiredTerminals(page);

    // Boundary crossings must land on a terminal.
    if (page.boundaryY !== null) {
      for (const s of page.segments) {
        const a = byId.get(s.from[0]);
        const b = byId.get(s.to[0]);
        if (!a || !b || a.zone === b.zone) continue;
        if (a.symbol === "terminal" || b.symbol === "terminal") continue;
        // A data cable plugs in at both ends (ruled 30 Dec 2026, 17:17): it has no terminal to land on.
        if (isDataCable(project, page, s)) continue;
        out.push({
          level: "error", group: "Wiring",
          message: `${sheetName(page)}: a wire from ${elementName(project, a)} to ${elementName(project, b)} crosses the panel boundary without a terminal`,
          pageId: page.id,
          ids: [s.id],
        });
      }
    }

    out.push(...strayJunctions(project, page));

    for (const el of page.elements) {
      const tag = displayTag(el, project);
      if (tag.endsWith("?")) {
        // A contact's is its coil's.
        if (requireSymbol(el.symbol).kind(el) && !masterOf(project, el)) unnumbered.push({ id: el.id, page });
      } else if (tag && !masterOf(project, el) && el.symbol !== "plant-view") {
        const key = el.symbol === "terminal" ? `${el.params.strip ?? "X1"}:${tag}` : tag;
        tagOwners.set(key, [...(tagOwners.get(key) ?? []), { el, page }]);
        // A tag identifies; it never describes (R53, v0.9 E288): one held fixed that isn't its letters and a sheet-column
        // (a purpose typed into it, FSR1) is kept, as fixed, and said.
        const letters = el.symbol === "terminal" ? "" : tagPrefix(el);
        if (letters && keepsTag(project, el) && !isLetteredTag(tag, letters))
          out.push({ level: "warning", group: "Numbering and tags", message: `${sheetName(page)}: ${tag} isn't its letter${letters.length > 1 ? "s" : ""} and a sheet-column, as Renumber gives a tag (${lettered(letters, `${page.number}-${columnOf(el.pos[0])}`)}): it's fixed, so Renumber leaves it`, pageId: page.id, ids: [el.id] });
      }

      // A switch worked by a quantity (v0.7 E25) has no coil, by design.
      if (isSlave(el) && el.symbol !== "isolator" && !contactOperator(el) && !masterOf(project, el)) {
        out.push({ level: "warning", group: "Wiring", message: `${sheetName(page)}: contact ${tag} isn't driven by a coil`, pageId: page.id, ids: [el.id] });
      }
      // A contactor's main contacts on no coil (v0.9 E230): still open, as nothing says what works them (v0.9 E929).
      if (el.symbol === "isolator" && el.params.function === "contactor" && !masterOf(project, el)) noCoil.push({ id: el.id, page, said: tag });
      // An illuminated push button's lamp (v0.9 E156): drawn, where its device says it has one; and said where it doesn't.
      if (el.symbol === "pushbutton") {
        const dev = deviceById(project, el.device);
        const lamp = lampIn(project, el);
        if (dev?.illuminated && !lamp) out.push({ level: "warning", group: "Wiring", message: `${sheetName(page)}: push button ${tag} is illuminated and its lamp isn't drawn: place an Indicator lamp and pick it as its Lit push button`, pageId: page.id, ids: [el.id] });
        if (dev && !dev.illuminated && lamp) out.push({ level: "warning", group: "Devices", message: `${sheetName(page)}: push button ${tag} has a lamp and its device, ${dev.name}, isn't Illuminated`, pageId: page.id, ids: [el.id, lamp.el.id] });
      }
      // An isolator worked through the door needs a shaft (v0.9 E188): a modular one and a block are worked by themselves, inside the panel.
      if (hasDoorHandle(el)) {
        const dev = deviceById(project, el.device);
        if (noShaft(dev)) out.push({ level: "warning", group: "Devices", field: "device", message: `${sheetName(page)}: ${tag} is worked through the door, and its device is ${dev!.style === "block" ? "a block" : "modular"}: it has no shaft`, pageId: page.id, ids: [el.id] });
      }
      // A switch with no contacts apart is just drawn whole (v0.8 E363): only a coil needs some.
      if (el.symbol === "coil" && slavesOf(project, el).length === 0) {
        out.push({ level: "warning", group: "Wiring", message: `${sheetName(page)}: coil ${tag} has no contacts`, pageId: page.id, ids: [el.id] });
      }
      // A link end left by a wire deleted (v0.8 E367) stays to be drawn to again: said, as an unpaired one is.
      if (el.symbol === "link" && !page.segments.some((sg) => sg.from[0] === el.id || sg.to[0] === el.id)) {
        out.push({ level: "warning", group: "Wiring", message: `${sheetName(page)}: a link end has no wire`, pageId: page.id, ids: [el.id] });
      }
      if (el.symbol === "link" && !partnerOf(project, el)) {
        out.push({ level: "warning", group: "Wiring", message: `${sheetName(page)}: a link end isn't linked to another (struck through until it is)`, pageId: page.id, ids: [el.id] });
      }
      if (el.symbol === "link") {
        const other = partnerOf(project, el);
        const src = (e: typeof el) => e.params.source !== false;
        // Report each mismatched pair once, from the first-numbered end.
        if (other && src(el) === src(other.el) && el.id < other.el.id) {
          out.push({
            level: "warning", group: "Wiring",
            message: `${sheetName(page)}: linked link ends are both ${src(el) ? "sources" : "destinations"}; one should be the source`,
            pageId: page.id,
            ids: [el.id],
          });
        }
      }

      const names = terminalNames(el);
      // Two terminals of one number on a part (A43): a wire to it can't say which.
      const twice = [...new Set(names.filter((n, i) => names.indexOf(n) !== i))];
      if (twice.length) {
        out.push({ level: "error", group: "Numbering and tags", message: `${sheetName(page)}: ${tag || el.symbol} has two terminals numbered ${twice.join(", ")}`, pageId: page.id, ids: [el.id] });
      }
      if (!NO_TERMINAL_CHECK.has(el.symbol) && names.length) {
        const w = new Set(wired.get(el.id) ?? []);
        // A screen's drain can leave from either end: one wired is the screen wired.
        if (el.symbol === "screen" && w.size) for (const n of names) w.add(n);
        // A lamp's test terminal fed from a rail by name is connected (v0.8 E142).
        if (el.symbol === "lamp" && typeof el.params.testRail === "string" && el.params.testRail) w.add("LT");
        // A network's block by its network's name, its terminals as they're lettered on it, never by its keys (E771).
        const block = el.symbol === "run" || el.symbol === "sitelan";
        const said = tag || (block ? elementName(project, el) : el.symbol);
        const none = w.size === 0;
        // Its reference and its screen are there to wire where there are any: unwired, they aren't drawn, or missed.
        if (el.symbol === "run") for (const n of names) if (blockSlot(el.params, n) > 1) w.add(n);
        if (el.symbol === "supply") {
          const open = names.filter((n) => !w.has(n));
          if (open.length) supplyEnds.push({ el, page, said, open, all: none });
        } else if (none) {
          out.push({ level: "warning", group: "Wiring", message: `${sheetName(page)}: ${said} isn't connected`, pageId: page.id, ids: [el.id] });
        } else if (!(el.symbol === "contact" && contactKind(el) === "co") && el.symbol !== "terminal" && el.symbol !== "connector-block" && names.some((n) => !w.has(n))) {
          // (A terminal wired on one side only is normal: the other side is a cable by others.)
          const open = names.filter((n) => !w.has(n));
          out.push({
            level: "warning", group: "Wiring",
            message: `${sheetName(page)}: ${said}${block ? `: ${open.map((n) => blockTerminalSaid(el, n)).join(", ")}` : ` terminal ${open.join(", ")}`} not connected`,
            pageId: page.id,
            ids: [el.id],
          });
        }
      }

      // An isolator's or an overload's auxiliary wired on one side alone (v0.9 E929), as any contact is; a pole may be spare.
      if (el.symbol === "isolator") {
        const on = wired.get(el.id) ?? new Set();
        const open = isolatorAux(el).flatMap((x) => (on.has(x.a) === on.has(x.b) ? [] : [on.has(x.a) ? x.b : x.a]));
        if (open.length) out.push({ level: "warning", group: "Wiring", message: `${sheetName(page)}: ${tag} terminal ${open.join(", ")} not connected`, pageId: page.id, ids: [el.id] });
      }

      if (el.symbol === "plant-view" && typeof el.params.plant === "string") {
        const map = shownOn.get(el.params.plant) ?? new Map<string, string[]>();
        const shows = String(el.params.show ?? "").split(",").filter(Boolean);
        for (const t of shows) {
          if (isGone(t)) continue;
          map.set(t, [...(map.get(t) ?? []), page.id]);
        }
        shownOn.set(el.params.plant, map);
        const item = project.plant.find((x) => x.id === el.params.plant);
        // Terminals no longer on it, crossed out where they're drawn (v0.9 E232), once a view.
        const gone = goneOn(el).length;
        if (item && gone) {
          const wires = wiresOnGone(page, el).length;
          out.push({
            level: "warning", group: "Wiring",
            message: `${sheetName(page)}: ${gone} terminal${gone === 1 ? "" : "s"} of ${plantLabel(item)} ${gone === 1 ? "isn't" : "aren't"} on it any more${wires ? `, ${wires} wire${wires === 1 ? "" : "s"} still on ${gone === 1 ? "it" : "them"}` : ""}`,
            pageId: page.id,
            ids: [el.id],
          });
        }
        // A plant view drawing nothing (v0.8 E112): every section it asks for is on another view.
        else if (item && !item.module && !shows.length && item.terminals.length) bareViews.push({ id: el.id, page, said: plantLabel(item) });
      }
    }
  }

  for (const [tag, owners] of tagOwners) {
    if (owners.length > 1) {
      out.push({
        level: "error", group: "Numbering and tags",
        message: `Tag ${tag} is used ${owners.length} times (sheets ${owners.map((o) => o.page.number).join(", ")})`,
        ids: owners.map((o) => o.el.id),
      });
    }
  }

  const design = usesDesign(project);
  for (const item of project.plant) {
    const map = shownOn.get(item.id) ?? new Map<string, string[]>();
    const missing = item.terminals.filter((t) => !map.has(t));
    // Not drawn at all is said once, elsewhere: a module by controllerChecks, plant by Design's checks.
    // So is a plant's section on no sheet, its other drawn (v0.9 E221).
    const undrawn = (!map.size && (!!item.module || design)) || (design && (!!sectionLeft(project, item) || (inPieces(project, item) && pointsLeft(project, item).length > 0)));
    if (missing.length && !undrawn) {
      const what = item.module ? "Module" : "Plant";
      out.push({ level: "warning", group: "Plant and controller", message: `${what} ${plantLabel(item)}: terminal ${missing.join(", ")} not shown on any sheet`, ids: [] });
    }
    // A terminal with no number (v0.8 E31), left between Clear all numbers and Auto number.
    const blank = item.terminals.filter((t) => isBlankKey(t) && !item.pins?.[t]?.shownAs).length;
    if (blank) out.push({ level: "error", group: "Numbering and tags", message: `${plantLabel(item)} has ${blank === 1 ? "a terminal" : `${blank} terminals`} with no number`, ids: [], ...(design ? { design: { plant: item.id } } : {}) });
    for (const [t, pages] of map) {
      if (pages.length > 1) {
        const nums = pages.map((id) => project.pages.find((p) => p.id === id)?.number);
        out.push({ level: "warning", group: "Plant and controller", message: `${item.module ? "Module" : "Plant"} ${plantLabel(item)}: terminal ${t} is shown on more than one sheet (${nums.join(", ")})`, ids: [] });
      }
    }
  }

  // No class and no typed tag (v0.7 E28): Renumber has nothing to tag it from.
  const unclassed = project.plant.filter((it) => !it.module && !it.tag && !it.prefix);
  if (unclassed.length) {
    const views = new Set(unclassed.map((it) => it.id));
    out.push({
      level: "warning", group: "Plant and controller",
      message: `${unclassed.length} plant item${unclassed.length === 1 ? " has" : "s have"} no letters or tag: type a Prefix or a tag in Design (${unclassed.map((it) => it.description || "no description").join(", ")})`,
      ids: project.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "plant-view" && views.has(String(e.params.plant))).map((e) => e.id)),
    });
  }
  // Under *Lock numbering* (v0.7 E27) what's unnumbered was added since; lockChecks says so.
  unnumbered.push(...bareWires(project));
  if (!numberingLocked(project)) out.push(...counted("Numbering and tags", "unnumbered", unnumbered, (n) => `${n} item${n === 1 ? "" : "s"} not numbered yet: press Renumber`));
  out.push(...counted("Wiring", "no-coil", noCoil, (n, names) => (n === 1 ? `${names}'s main contacts aren't worked by a coil` : `${n} contactors' main contacts aren't worked by a coil (${names})`)));
  out.push(...counted("Plant and controller", "bare-views", bareViews, (n, names) => `${n === 1 ? "A plant view shows" : `${n} plant views show`} nothing (${names}): plant is drawn once, a section at a time; set its Shows, or delete it`));
  out.push(...lockChecks(project, unnumbered));
  out.push(...terminalNumberChecks(project), ...hiddenNumberChecks(project), ...supplyTagChecks(project), ...supplyJoinChecks(project), ...portChecks(project));
  // Detail sheets (design-v0.3 §6): a detail is shown in a frame; a frame shows a detail that's still there.
  for (const d of allDetails(project))
    if (!frameOf(project, d.it.id)) out.push({ level: "warning", group: "Panel", message: `${sheetName(d.page)}: detail ${d.it.letter ?? "?"} isn't shown on a layout sheet (Place detail…)`, pageId: d.page.id, ids: [d.it.id] });
  for (const f of allFrames(project))
    if (!detailOf(project, f.it)) out.push({ level: "warning", group: "Panel", message: `${sheetName(f.page)}: a frame shows a detail that has been deleted`, pageId: f.page.id, ids: [f.it.id] });
  out.push(...pointChecks(project));
  out.push(...controllerChecks(project));
  out.push(...designChecks(project));
  out.push(...logicChecks(project));
  out.push(...labelOverlaps(project));
  out.push(...codeOverlaps(project));
  out.push(...wireTextOverlaps(project));
  out.push(...uncolouredWires(project));
  out.push(...railFedChecks(project));
  out.push(...feedChecks(project));
  out.push(...earthBarChecks(project));
  out.push(...doorLegendChecks(project));
  // A socket from an older file: its earth now enters from the top (v0.4.x T17).
  for (const page of project.pages)
    for (const el of page.elements)
      if (el.symbol === "socket" && el.params.eMoved === true)
        out.push({ level: "info", group: "Wiring", message: `${sheetName(page)}: ${displayTag(el, project) || "a socket"}'s earth now enters from the top, beside L and N: check its wire, which was routed by hand`, pageId: page.id, ids: [el.id] });
  // What supplies give and loads take (v0.4.x M11), and distributions nothing supplies (F2).
  const unfed = new Set<string>();
  if (project.pages.some((pg) => pg.segments.length)) {
    const circuit = circuitOf(project);
    const about = (group: CheckGroup) => ({ dist: _, ...f }: ReturnType<typeof distributionChecks>[number]): Finding => ({ ...f, group });
    const found = distributionChecks(project, circuit);
    for (const f of found) if (f.dist) unfed.add(f.dist);
    out.push(...[...found, ...supplyChecks(project, circuit), ...rcdChecks(project, circuit)].map(about("Supplies and loads")));
    // A line switched on paper and not on the drawing: its contact's the wiring's to add. One that's there and isn't wired right through is said of itself.
    out.push(...switchedLineChecks(project, circuit).filter((f) => !f.dist || !worksOf(project).waits(f.dist)).map(about("Wiring")));
    // A supply shorted to its return through contacts alone (v0.9 E293), closed at rest or once something makes.
    out.push(...contactShortChecks(project, circuit));
    // A supply's load against its rating is Simulate's alone (v0.8 E107): CK-18 is withdrawn.
    out.push(...stepDownChecks(project));
  }

  // An incoming supply's terminal with no wire: but where its rail's said to have nothing supplying it, which is the one thing (v0.9 E929).
  for (const { el, page, said, open, all } of supplyEnds) {
    const names = terminalNames(el);
    const left = open.filter((t) => !project.distributions.some((d) => unfed.has(d.id) && d.supply === el.params.supply && d.role === supplyRoles(el)[names.indexOf(t)]));
    if (left.length) out.push({ level: "warning", group: "Wiring", message: `${sheetName(page)}: ${said}${all && left.length === open.length ? " isn't connected" : ` terminal ${left.join(", ")} not connected`}`, pageId: page.id, ids: [el.id] });
  }

  // A31: what has no device yet: what it takes and draws isn't known. Said with no device in the project at all too (v0.9 E929): it's still open.
  // An earth bar (v0.8 E149) takes and draws nothing, so isn't a thing that needs one (v0.9 E213: `rowNeedsDevice`,
  // which Design's *No device* goes by too). A terminal block isn't driven by a device at all (v0.9 E397).
  const rows = deviceRows(project).filter(rowNeedsDevice);
  const none = rows.filter(rowLeft);
  if (none.length)
    out.push({
      level: "warning", group: "Devices", key: "no-device",
      message: `${none.length} of ${rows.length} thing${rows.length === 1 ? "" : "s"} ${none.length === 1 ? "has" : "have"} no device yet (${none.slice(0, 3).map((r) => r.tag).join(", ")}${none.length > 3 ? "…" : ""}): what ${none.length === 1 ? "it takes and draws isn't" : "they take and draw isn't"} known, so a supply's load leaves ${none.length === 1 ? "it" : "them"} out (Design → Devices)`,
      ids: [],
      devices: none[0]!.key,
    });
  out.push(...packChecks(project));
  out.push(...polesChecks(project));
  out.push(...plateTagChecks(project));
  out.push(...mountingChecks(project));
  out.push(...depthChecks(project));
  out.push(...wallCrossingChecks(project));
  out.push(...cutDescriptionChecks(project));
  out.push(...cutoutChecks(project));
  out.push(...leverChecks(project));
  out.push(...doorEdgeChecks(project));
  out.push(...doorFrameChecks(project));
  out.push(...offFrameChecks(project));
  out.push(...deviceDiffersChecks(project));

  // With a GA drawn, say what isn't on it yet; and GA devices whose schematic part has gone.
  if (project.pages.some((p) => p.ga)) {
    const left = gaCandidates(project, (el) => el.tag);
    // Still open, once there's a layout for it (v0.9 E929).
    if (left.length) {
      // Counted part by part (a strip's terminals each), as the bill of materials would (v0.4.x step 12).
      const n = left.reduce((a, c) => a + (c.refs.length || c.modules?.length || 1), 0);
      out.push({ level: "warning", group: "Panel", key: "not-placed", message: `${n} schematic part${n === 1 ? " isn't" : "s aren't"} on the panel, so ${n === 1 ? "isn't" : "aren't"} on the bill of materials (Place parts… in Panel)`, ids: [], opens: "place" });
    }
    // How full each DIN rail is (design-v0.2 §8), and devices that clash on it.
    const rules = layoutRules(project);
    // Each terminal's potential, read once and only where a strip has a jumper, for its teeth (v0.9 E448).
    let potOnce: ReturnType<typeof potentials> | null = null;
    const pot = (id: string | undefined) => (potOnce ??= potentials(project))(id);
    for (const page of project.pages) {
      // Room from trunking to a rail's parts (v0.9 E9), and a device's clearances: rules of thumb, info lines only.
      // A strip on a rail (v0.9 E397) is said by its name, and shown by its rail, as it isn't an item to pick.
      const stripName = (it: GaItem) => placedStripOf(it)?.rs.strip;
      const named = (it: GaItem) => (stripName(it) ? `strip ${stripName(it)}` : gaItemName(project, it) || "a device");
      const shown = (it: GaItem) => placedStripOf(it)?.rail.id ?? it.id;
      for (const t of page.ga && page.ga.view !== "detail" ? nearTrunking(page, rules.trunkingRoom, (it) => gaItemDevice(project, it), project) : []) {
        const n = railNumber(page, t.rail);
        const names = t.parts.map((p) => `${stripName(p.it) ?? (gaItemName(project, p.it) || "a device")} (${p.gap} mm)`);
        out.push({ level: "info", group: "Panel", message: `${sheetName(page)}: rail ${n}: ${names.join(", ")} nearer than ${rules.trunkingRoom} mm to trunking`, pageId: page.id, ids: [...new Set([t.run.id, ...t.parts.map((p) => shown(p.it))])] });
      }
      for (const c of page.ga && page.ga.view !== "detail" ? inClearance(project, page) : []) {
        const what = c.over.map((o) => (o.kind === "device" ? named(o) : o.kind === "trunking" ? "trunking" : o.kind === "rail" ? "a rail" : "an earth bar"));
        out.push({ level: "info", group: "Panel", message: `${sheetName(page)}: ${gaItemName(project, c.it) || "a device"}'s ${c.mm} mm clear ${c.where} has ${[...new Set(what)].join(", ")} in it`, pageId: page.id, ids: [...new Set([c.it.id, ...c.over.map(shown)])] });
      }
      for (const f of railFill(page, project)) {
        const n = railNumber(page, f.rail);
        const pc = f.length > 0 ? Math.round((f.used / f.length) * 100) : 0;
        // What's on it: its devices, and its strips where it has any (v0.9 E397).
        const count = (k: number, one: string) => `${k} ${one}${k === 1 ? "" : "s"}`;
        const on = [f.devices.length || !f.strips.length ? count(f.devices.length, "device") : "", f.strips.length ? count(f.strips.length, "strip") : ""].filter(Boolean).join(" and ");
        out.push({ level: "info", group: "Panel", message: `${page.surface ? `${sheetName(page)}: rail ${n}` : `${sheetName(page)}, rail ${n}`}: ${f.used} of ${f.length} mm used (${pc}%), ${on}`, pageId: page.id, ids: [f.rail.id] });
        // Spare rail (v0.9 E9): less than the panel's figure free, a rule of thumb.
        const spare = f.length > 0 ? 100 - (f.used / f.length) * 100 : 100;
        if ((f.devices.length || f.strips.length) && spare < rules.spareRail - 1e-9) out.push({ level: "info", group: "Panel", message: `${page.surface ? `${sheetName(page)}: rail ${n}` : `${sheetName(page)}, rail ${n}`}: ${Math.round(spare)}% spare, less than ${rules.spareRail}%`, pageId: page.id, ids: [f.rail.id] });
        // A strip's line shows it in the Terminals window (v0.9 E411), where its blocks are; a device's picks it.
        const inWindow = (it: GaItem) => (stripName(it) ? { strip: { page: page.id, rail: f.rail.id, strip: stripName(it)! } } : {});
        for (const [a, b] of f.overlaps) {
          const what = stripName(a) || stripName(b) ? `${named(a)} and ${named(b)} overlap` : "two devices overlap";
          out.push({ level: "warning", group: "Panel", message: `${page.surface ? `${sheetName(page)}: rail ${n}` : `${sheetName(page)}, rail ${n}`}: ${what}`, pageId: page.id, ids: [...new Set([shown(a), shown(b)])], ...inWindow(stripName(a) ? a : b) });
        }
        for (const d of f.overhang) {
          out.push({ level: "warning", group: "Panel", message: `${page.surface ? `${sheetName(page)}: rail ${n}` : `${sheetName(page)}, rail ${n}`}: ${stripName(d) ? `strip ${stripName(d)}` : "a device"} runs off the end of the rail`, pageId: page.id, ids: [shown(d)], ...inWindow(d) });
        }
        // A number on a block of another function (v0.9 E411, V1, kept at 17:28): the panel would be built as its block
        // is, not as the drawing shows. Draft is the data driver (13:32): *Show* goes to the terminal there.
        for (const ps of f.strips) {
          let no = 0;
          for (const b of ps.rs.pieces) {
            if (b.kind !== "block") continue;
            no++;
            for (const l of b.levels) {
              const at = l.on ? locatedById(project, l.on) : undefined;
              if (!at || terminalFn(at.el) === l.fn) continue;
              const drawn = terminalFn(at.el);
              out.push({
                level: "warning", group: "Panel",
                message: `${page.surface ? `${sheetName(page)}: rail ${n}` : `${sheetName(page)}, rail ${n}`}: ${ps.rs.strip}'s ${displayTag(at.el, project)} is ${FN_DRAWN[drawn]} on the drawing, on ${FN_ON[l.fn]} (block ${no}): the panel would be built ${builtAs(drawn, l.fn)}`,
                pageId: at.page.id,
                ids: [at.el.id],
              });
            }
          }
          // A jumper bridging a block at another potential than its first block's, its tooth in (v0.9 E448, ruled
          // 15:38): its tooth came out as it was made or stretched; one put back joins what the drawing keeps apart.
          const bs = stripBlocks(ps.rs);
          for (const j of ps.rs.jumpers ?? []) {
            const out1 = new Set(j.out ?? []);
            const said = (id: string) => pot(bs.find((b) => b.id === id)?.levels[j.level]?.on)?.name ?? "";
            for (const id of otherPotentials(project, ps.rs, j, true, pot)) {
              if (out1.has(id)) continue;
              out.push({
                level: "warning", group: "Panel",
                message: `${page.surface ? `${sheetName(page)}: rail ${n}` : `${sheetName(page)}, rail ${n}`}: ${ps.rs.strip}'s ${jumperLabel(project, ps.rs, j).split(" · ")[0]} bridges block ${bs.findIndex((b) => b.id === id) + 1} (${said(id)}), at another potential than its first block's (${said(j.from)}): its tooth is in`,
                pageId: page.id,
                ids: [ps.rail.id],
                strip: { page: page.id, rail: f.rail.id, strip: ps.rs.strip },
              });
            }
          }
        }
      }
      // A device or an earth bar on trunking (v0.8 E287, CK-89): nothing can be put there now, but a file can have one.
      // Said once a thing, whatever runs it's on; nothing moves.
      if (page.ga) {
        const seen = new Set<string>();
        for (const c of onTrunking(page)) {
          if (seen.has(c.item.id)) continue;
          seen.add(c.item.id);
          out.push({ level: "warning", group: "Panel", message: `${sheetName(page)}: ${c.item.kind === "earthbar" ? "an earth bar" : gaItemName(project, c.item) || "a device"} sits on trunking`, pageId: page.id, ids: [c.item.id] });
        }
      }
      // A modular door's items each belong to one door (v0.4.x M13): one across a joint is drilled through two.
      if (page.ga?.view === "door-front" && !page.ga.of && page.ga.doors?.length) {
        for (const it of page.gaItems ?? []) {
          if (it.kind !== "device" && it.kind !== "label") continue;
          const under = panesUnder(page, it);
          if (under.length > 1) out.push({ level: "warning", group: "Panel", message: `${sheetName(page)}: ${it.kind === "label" ? "a label plate" : "a device"} lies across two doors (${under.map(paneName).join(", ")})`, pageId: page.id, ids: [it.id] });
        }
      }
      // Does it fit (v0.4.x T20)? Rails, trunking, devices and label plates inside the backplate, or the door and one leaf of it.
      // Or a wall of the panel (v0.9 E150): a side, the top, the bottom, an internal wall's face.
      const onWall = isWallView(page.ga?.view);
      if (page.ga && (page.ga.view === "backplate" || onWall || (page.ga.view === "door-front" && !page.ga.of))) {
        // A backplate's positions are measured from its plate (v0.5 A58).
        const { w: W, h: H } = page.ga.view === "backplate" ? plateRect(page.ga, project.panel) : onWall ? gaSize(project, page) : page.ga.enclosure;
        const door = page.ga.view === "door-front";
        const leaves = door && !page.ga.doors?.length ? sheetLeaves(project, page) : [];
        const e = 0.5;
        const name = { rail: "a DIN rail", trunking: "trunking", device: "a device", label: "a label plate", earthbar: "an earth bar", assembly: "a pan assembly" } as Record<string, string>;
        for (const it of page.gaItems ?? []) {
          const what = name[it.kind];
          if (!what) continue;
          const tag = it.kind === "device" ? gaItemName(project, it) : "";
          const thing = tag ? `${what} (${tag})` : what;
          if (it.x < -e || it.y < -e || it.x + it.w > W + e || it.y + it.h > H + e)
            // Worded as the part (v0.8 E186): *Q3-12 is off the backplate*.
            out.push({ level: "warning", group: "Panel", message: `${sheetName(page)}: ${tag || what} is off ${onWall ? "its edge" : `the ${door ? "door" : "backplate"}`} (${W} × ${H} mm)`, pageId: page.id, ids: [it.id] });
          // Over a corner that's cut off (v0.9 E260): no steel under it. What only stands on another part doesn't need any,
          // and trunking isn't asked (v0.9 E341).
          else if (page.ga.view === "backplate" && !it.stands && it.kind !== "trunking" && overCut({ w: W, h: H }, it)) out.push({ level: "warning", group: "Panel", message: `${sheetName(page)}: ${tag || what} is over a corner of the backplate that's cut off`, pageId: page.id, ids: [it.id] });
          else if (leaves.length > 1 && it.kind !== "rail" && it.kind !== "trunking" && leaves.filter((l) => it.x < l.x + l.w - e && it.x + it.w > l.x + e).length > 1)
            out.push({ level: "warning", group: "Panel", message: `${sheetName(page)}: ${thing} lies across both leaves of the door`, pageId: page.id, ids: [it.id] });
        }
      }
      // Label plates and what's mounted through them (v0.8 E23): a cut-out off a plate's edge or over its fixing hole or
      // symbol (CK-91); a plate inside the door over a door device's cut-out (CK-92); holes set on a door back's (CK-93).
      if (page.ga) out.push(...plateChecks(project, page));
      if (page.ga?.view === "door-back" && !doorOwner(project, page)) {
        out.push({ level: "warning", group: "Panel", message: `${sheetName(page)} is a door back with no door front: pick its door in Sheet settings`, pageId: page.id, ids: [] });
      }
    }
    const all = new Set(project.pages.flatMap((p) => p.elements.map((e) => e.id)));
    for (const page of project.pages) {
      for (const it of page.gaItems ?? []) {
        if (it.module && !project.plant.some((x) => x.id === it.module)) {
          out.push({ level: "warning", group: "Panel", message: `${sheetName(page)}: a controller module on the GA has been deleted`, pageId: page.id, ids: [it.id] });
        }
        if (it.refs?.length && !it.refs.some((r) => all.has(r))) {
          out.push({ level: "warning", group: "Panel", message: `${sheetName(page)}: a device on the GA is no longer on the schematic`, pageId: page.id, ids: [it.id] });
        }
      }
    }
    out.push(...blockWaysChecks(project));
  }

  const rank = { error: 0, warning: 1, info: 2 };
  return out.sort((a, b) => rank[a.level] - rank[b.level]);
}

/**
 * Field IO checks (controller.md §10): dry inputs wired to a live conductor; inputs wired to nothing;
 * outputs wired to nothing (spare); a module's channels wired to nothing, counted
 * on one line (v0.8 E49); analogue points wired to digital ones.
 */
function pointChecks(project: Project): Finding[] {
  const out: Finding[] = [];
  const list = things(project);
  if (!project.plant.some((it) => it.points?.length)) return out;
  const c = circuitOf(project);
  // Everything joined by wire, regardless of switches: conductors, busbars, distributions, views to their device.
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    let r = x;
    while (parent.has(r) && parent.get(r) !== r) r = parent.get(r)!;
    return r;
  };
  for (const l of c.links) {
    if (!l.fixed) continue;
    const a = find(l.a);
    const b = find(l.b);
    if (a !== b) parent.set(a, b);
  }
  const viewsBy = new Map<string, string[]>();
  for (const pg of project.pages) for (const e of pg.elements) if (e.symbol === "plant-view") viewsBy.get(String(e.params.plant))?.push(e.id) ?? viewsBy.set(String(e.params.plant), [e.id]);
  const viewIds = (plant: string) => viewsBy.get(plant) ?? [];
  // Each part's terminals a wire comes to.
  const wired = new Set<string>();
  for (const cd of project.conductors) if (cd.terminals.length > 1) for (const [id, t] of cd.terminals) wired.add(`${id}\u0000${t}`);
  const pinWired = (plant: string, pin: string) => viewIds(plant).some((id) => wired.has(`${id}\u0000${pin}`));
  // Live: every source's phase, through plain joins, with what it is, to say it.
  const live = new Map<string, string>();
  for (const s of c.supplies) for (const ph of s.phases) if (!live.has(find(ph))) live.set(find(ph), s.el);
  const ref = new Map(list.map((t) => [t.ref, t.name] as const));
  const sourceName = (el: string) => {
    const e = project.pages.flatMap((pg) => pg.elements).find((x) => x.id === el);
    return ref.get(el) ?? (e ? elementName(project, e) : "a supply");
  };
  /** Each channel that's taken, and the points on it. */
  const allocated = new Map<string, { item: PlantItem; pt: IoPoint }[]>();
  for (const item of project.plant) for (const pt of item.module ? [] : (item.points ?? [])) if (pt.channel) { const k = `${pt.channel.module}|${pt.channel.point}`; allocated.get(k)?.push({ item, pt }) ?? allocated.set(k, [{ item, pt }]); }
  // The points whose signal's on each piece of wire: analogue against digital.
  const signalsOn = new Map<string, { item: PlantItem; pt: IoPoint }[]>();
  let spares = 0;
  let nets: Nets | undefined;
  /** Each view's terminals with nothing on them, of points wired on their other side. */
  const halves = new Map<string, { page: Page; item: PlantItem; pins: Set<string> }>();
  for (const item of project.plant) {
    // A universal channel is judged as the point on it makes it, and one with none as nothing in particular (E746).
    const pts = pointsAsUsed(project, item);
    for (const pt of pts) {
      const open = !!item.module && isUniversal(item, pt) && !allocated.has(`${item.id}|${pt.name}`);
      // A point with no pins yet (Design) isn't drawn: there's nothing to wire.
      if (!pt.pins.length) continue;
      // A shared common (wired for its neighbour) doesn't make a point wired: its own pins do.
      const own = pt.pins.filter((t) => !pts.some((q) => q !== pt && q.pins.includes(t)));
      const any = (own.length ? own : pt.pins).some((t) => pinWired(item.id, t));
      if (!any) {
        const reported = (isInputForm(pt.form) && pt.form !== "supply-in") || pt.form === "contact" || pt.form === "powered-out" || pt.form === "analogue-out";
        // A module's channel with nothing on it is a spare, never a warning (v0.8 E49): counted, and said once below.
        // A module that isn't drawn is CK-28's, so its channels aren't counted.
        if (item.module) {
          if (reported && viewIds(item.id).length) spares++;
        } else if (reported && pt.channel && wiringOf(project, item, pt, (nets ??= new Nets(project))).kind === "unwired") {
          // On a channel, it's said once, with where it goes, by its wiring's check (E808).
        } else if (isInputForm(pt.form) && pt.form !== "supply-in") {
          out.push({ level: "warning", group: "Plant and controller", message: `Input ${pointName(project, item, pt)} isn't wired to anything`, ids: viewIds(item.id) });
        } else if (pt.form === "contact" || pt.form === "powered-out" || pt.form === "analogue-out") {
          out.push({ level: "info", group: "Plant and controller", message: `Output ${pointName(project, item, pt)} isn't wired to anything (spare)`, ids: viewIds(item.id) });
        }
      } else if (TWO_SIDED.has(pt.form) && !(item.module ? open : pt.channel)) {
        // Wired on one side alone (v0.9 E929): nothing says what its other's on. A point on a channel is said of with that (CK-32), and
        // its channel's terminal where that line has it, or it's been confirmed by hand; one with only a common it shares wired is a spare, above.
        const [a, b] = pt.form === "through" ? (throughPins(pt)?.map((t) => [t]) ?? []) : [sidesOf(item, pt).sig, sidesOf(item, pt).ret];
        const on = (side: string[] | undefined) => !!side?.some((t) => pinWired(item.id, t));
        const has = (t: string) => pts.some((q) => q.pins.includes(t) && [...(allocated.get(`${item.id}|${q.name}`) ?? [])].some((x) => ["half", "confirmed"].includes(wiringOf(project, x.item, x.pt, (nets ??= new Nets(project))).kind)));
        const bare = a?.length && b?.length && on(a) !== on(b) ? (on(a) ? b : a).find((t) => !item.module || !has(t)) : undefined;
        const view = bare && viewsOf(project, item.id).find((v) => String(v.el.params.show ?? "").split(",").includes(bare));
        if (bare && view) halves.get(view.el.id)?.pins.add(bare) ?? halves.set(view.el.id, { page: view.page, item, pins: new Set([bare]) });
      }
      // A volt-free input with a voltage on it: which of its terminals, and what puts it there (30 Dec 2026, 13:56).
      const hot = pt.form === "dry-in" && !open ? pt.pins.find((t) => pinWired(item.id, t) && live.has(find(pinNode(item.id, t)))) : undefined;
      if (hot) {
        const from = sourceName(live.get(find(pinNode(item.id, hot)))!);
        out.push({ level: "error", group: "Wiring", message: `${pointName(project, item, pt)} takes a volt-free contact, and its ${terminalLabel(item, hot)} is wired to ${from}, which puts a voltage on it`, ids: viewIds(item.id) });
      }
      // Signal pins only: commons are often shared (an analogue 0 V with a DI common) and that's fine.
      if (open || pt.form === "comms" || pt.form === "supply-in" || pt.form === "supply-out" || pt.form === "supply-io" || pt.form === "through" || pt.form === "none") continue;
      const signals = pt.form === "contact" ? [contactPins(pt).no, contactPins(pt).nc].filter((x): x is string => !!x) : [signalPins(pt).sig].filter((x): x is string => !!x);
      for (const t of signals) {
        if (!pinWired(item.id, t)) continue;
        const r = find(pinNode(item.id, t));
        signalsOn.get(r)?.push({ item, pt }) ?? signalsOn.set(r, [{ item, pt }]);
      }
    }
  }
  for (const [id, { page, item, pins }] of halves)
    out.push({ level: "warning", group: "Wiring", message: `${sheetName(page)}: ${plantLabel(item)} terminal ${[...pins].map((t) => terminalLabel(item, t)).join(", ")} not connected`, pageId: page.id, ids: [id], design: { plant: item.id } });
  if (spares) out.push({ level: "info", group: "Plant and controller", message: `Spare: ${spares} controller channel${spares === 1 ? "" : "s"}`, ids: [] });
  /**
   * A volt-free contact with an analogue signal on both its sides, whatever other contacts are between, is in that signal's way, and
   * mixes nothing (v0.9 E929); nor does one with the signal on one and nothing on the other yet, as that's to say what it's in.
   */
  const inWay = ({ item, pt }: { item: PlantItem; pt: IoPoint }): boolean => {
    const { c: common, no, nc } = contactPins(pt);
    if (pt.form !== "contact" || !common) return false;
    const joins = (nets ??= new Nets(project)).joins;
    const rails = new Set(c.supplies.flatMap((s) => [...s.phases, ...s.ret]).map(find));
    /** What a side gets to, past every contact but this: an analogue signal, something else, or nothing. */
    const to = (t: string | undefined): "signal" | "other" | undefined => {
      if (!t) return undefined;
      const on = [...joins.reach([pinNode(item.id, t)], { not: pointRef(item.id, pt.name) })].map(find);
      const points = on.flatMap((n) => signalsOn.get(n) ?? []);
      return points.some((x) => isAnalogueForm(x.pt.form)) ? "signal" : on.some((n) => rails.has(n)) || points.some((x) => x.pt.form !== "contact") ? "other" : undefined;
    };
    const sides = [to(common), to(no) ?? to(nc)];
    return sides.includes("signal") && !sides.includes("other");
  };
  const mixed = [...signalsOn.values()].flatMap((l) => {
    const a = l.find((x) => isAnalogueForm(x.pt.form));
    const d = a && l.find((x) => !isAnalogueForm(x.pt.form) && !inWay(x));
    return d ? [[a, d]] : [];
  });
  if (mixed.length) {
    const ids = mixed.flat().flatMap(({ item, pt }) => viewOfPoint(project, item, pt)?.el.id ?? []);
    out.push({ level: "warning", group: "Plant and controller", message: `${mixed.length} conductor${mixed.length === 1 ? " joins" : "s join"} an analogue point to a digital one (${firstFew(mixed.map((m) => m.map((x) => pointName(project, x.item, x.pt)).join(" and ")), 2)})`, ids: [...new Set(ids)] });
  }
  return out;
}

/**
 * Controller checks (controller.md §10, with the field IO checks above for
 * their points): two slots at one bus address, modules not drawn or with no
 * pins, a controller with nothing on its rail.
 */
function controllerChecks(project: Project): Finding[] {
  const out: Finding[] = [];
  for (const c of project.controllers ?? []) {
    const name = controllerName(project, c);
    if (!c.slots.length) {
      out.push({ level: "warning", group: "Plant and controller", message: `Controller ${name} has no modules yet`, ids: [], opens: "controller" });
      continue;
    }
    const at = new Map<number, number[]>();
    c.slots.forEach((_, i) => {
      const a = slotAddress(project, c, i);
      at.set(a, [...(at.get(a) ?? []), i + 1]);
    });
    for (const [a, slots] of at) {
      if (slots.length > 1) out.push({ level: "error", group: "Network", message: `Controller ${name}: slots ${slots.join(" and ")} are both at bus address ${a}`, ids: [] });
    }
    for (const m of modulesOf(project, c)) {
      const views = viewsOf(project, m.id);
      const tag = m.tag || `${m.prefix || "A"}?`;
      if (!views.length) out.push({ level: "warning", group: "Plant and controller", message: `Module ${tag} (${moduleTypeName(m.module)}) of ${name} isn't drawn on any sheet`, ids: [] });
      if (!m.terminals.length) out.push({ level: "warning", group: "Plant and controller", message: `Module ${tag} (${moduleTypeName(m.module)}) has no terminals: Generate… or Terminals…`, ids: views.map((v) => v.el.id) });
    }
  }
  return out;
}

/**
 * Supplies and their wire numbers (v0.5 A23, design-wire-numbering §2, §4a): two
 * conductors with one number, and a block or rail on no supply, which gives out
 * no number.
 */
function supplyTagChecks(project: Project): Finding[] {
  const out: Finding[] = [];
  const byTag = new Map<number, string[]>();
  for (const d of project.distributions) if (d.tag !== undefined) byTag.set(d.tag, [...(byTag.get(d.tag) ?? []), d.name]);
  for (const [tag, names] of byTag)
    if (names.length > 1) out.push({ level: "error", group: "Supplies and loads", message: `Supplies ${names.join(" and ")} have the same wire number, ${tag}: every wire on either would be numbered ${tag}`, ids: [] });
  // A name used as a mark is checked as a number is (v0.8 E232): two conductors marking their wires the same, or a
  // ticked one with no name.
  const byMark = new Map<string, string[]>();
  for (const d of project.distributions) {
    if (!d.markWithName) continue;
    const mark = supplyMark(d);
    if (!d.name.trim()) {
      out.push({ level: "error", group: "Supplies and loads", message: `A conductor of ${project.supplies.find((s) => s.id === d.supply)?.name ?? "a supply"} is ticked Mark with name but has no name: its wires would be unmarked`, ids: [] });
      continue;
    }
    byMark.set(mark, [...(byMark.get(mark) ?? []), d.name]);
  }
  for (const d of project.distributions) {
    if (d.markWithName || d.tag === undefined) continue;
    const list = byMark.get(String(d.tag));
    if (list) list.push(d.name);
  }
  for (const [mark, names] of byMark)
    if (names.length > 1) out.push({ level: "error", group: "Supplies and loads", message: `Conductors ${names.join(" and ")} would mark their wires the same, ${mark}: rename one, or untick Mark with name`, ids: [] });
  for (const page of project.pages) {
    if (page.ga) continue;
    for (const el of page.elements) {
      if (!isBar(el)) continue;
      const d = typeof el.params.dist === "string" ? project.distributions.find((x) => x.id === el.params.dist) : undefined;
      if (d) continue;
      const what = el.symbol === "busbar" ? `distribution block ${displayTag(el, project) || ""}`.trim() : "a power rail";
      // Info, not a warning: a local rail after a switch carries switched power, numbered by position as it should be.
      out.push({ level: "info", group: "Supplies and loads", message: `${sheetName(page)}: ${what} is on no supply, so its wires are numbered by position, not by a supply`, pageId: page.id, ids: [el.id] });
    }
  }
  return out;
}

/**
 * Ports that can't take one lead (CK-62, v0.6 E48): a wire whose two ends
 * (link ends and tees followed) are ports, Ethernet to USB or USB-A to USB-A.
 */
/**
 * Numbers hidden with a terminal that has no id (CK-112, v0.8 E384): from a file, or an id cleared after the tick.
 * Its numbers stay drawn, in their boxes, until every terminal has an id; this says which have none.
 */
export function hiddenNumberChecks(project: Project): Finding[] {
  const out: Finding[] = [];
  for (const item of project.plant) {
    if (!item.hideNumbers) continue;
    const without = terminalsWithoutId(item);
    if (!without.length) continue;
    const views = project.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "plant-view" && e.params.plant === item.id).map((e) => ({ pg, e })));
    const first = views[0];
    const names = without.map((t) => terminalName(item, t) || "–").join(", ");
    out.push({
      level: "warning", group: "Numbering and tags",
      message: `${plantLabel(item)} hides its terminal numbers but ${without.length === 1 ? `terminal ${names} has` : `terminals ${names} have`} no id: its numbers stay drawn, in their boxes, until every terminal has one`,
      ...(first ? { pageId: first.pg.id } : {}),
      ids: first ? views.filter((v) => v.pg === first.pg).map((v) => v.e.id) : [],
    });
  }
  return out;
}

function portChecks(project: Project): Finding[] {
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  const out: Finding[] = [];
  for (const c of project.conductors) {
    const ends = c.terminals.filter(([id]) => {
      const e = els.get(id);
      return e && e.symbol !== "junction" && e.symbol !== "link";
    });
    if (ends.length !== 2) continue;
    const ports = ends.map(([id, t]) => {
      const e = els.get(id)!;
      const item = e.symbol === "plant-view" ? project.plant.find((p) => p.id === e.params.plant) : undefined;
      const kind = item?.pins?.[t]?.shownAs;
      return kind && item ? { kind, name: `${plantLabel(item)}:${terminalLabel(item, t)}` } : null;
    });
    const [a, b] = ports;
    if (!a || !b || portsMate(a.kind, b.kind)) continue;
    const page = project.pages.find((pg) => !pg.ga && pg.segments.some((s) => s.conductor === c.id));
    // "an Ethernet port", "a USB-A port".
    const an = (k: PortKind) => (k === "ethernet" ? "an" : "a");
    out.push({
      level: "warning", group: "Network",
      message: `${page ? `${sheetName(page)}: ` : ""}a wire joins ${a.name}, ${an(a.kind)} ${portLabel(a.kind)} port, to ${b.name}, ${an(b.kind)} ${portLabel(b.kind)} port: no one lead fits both`,
      ...(page ? { pageId: page.id } : {}),
      ids: page ? page.segments.filter((s) => s.conductor === c.id).map((s) => s.id) : [],
    });
  }
  return out;
}

/**
 * Supplies joined (CK-53, v0.6 E30): a feed of one supply joined to any
 * conductor of another, by wires, terminals, blocks, links, fuses or MCBs, is an
 * error, named from the higher voltage's side: *Mains L is joined to Controls
 * CCT*. Two returns joined (0V to 0V, N to 0V) is bonding and says nothing. A
 * join through a contact, button, selector or isolator is Simulate's, as a short.
 */
/**
 * A supply shorted to its return through contacts (CK-134, v0.9 E293): an error, named by the supply's line and return
 * and what has to make, *CCT is shorted to 0V when R1-36 makes (sheet 1)*. Worked out on Simulate's circuit, as its own
 * short is while it runs; a join through plain wires, fuses or breakers alone is CK-53's.
 */
function contactShortChecks(project: Project, circuit: Circuit): Finding[] {
  return contactShorts(project, circuit).map((sh) => {
    const page = sh.sheets.length ? project.pages.find((pg) => pg.number === sh.sheets[0]) : undefined;
    return { level: "error" as const, group: "Wiring", message: shortSaid(sh), ...(page ? { pageId: page.id } : {}), ids: sh.through };
  });
}

/** What's read off the wiring as logic, and what's been said of it (v0.9 E862 to E865, E875), with what can never come on (E929): each at the thing it's about, its line in Logic a press away. */
export function logicChecks(project: Project): Finding[] {
  return [...logicFindings(project), ...deadFindings(project)].map((f) => {
    const views = new Set([f.ref, ...(f.also ?? [])].flatMap((ref) => viewsFor(project, ref).map((v) => v.id)));
    const rail = (e: Element) => isBar(e) && e.params.dist === f.ref;
    const page = project.pages.find((pg) => !pg.ga && pg.elements.some((e) => (views.has(e.id) || rail(e)) && (!f.by || pg.elements.some((x) => f.by!.includes(x.id))))) ?? project.pages.find((pg) => !pg.ga && pg.elements.some((e) => views.has(e.id) || rail(e)));
    return {
      level: f.level, group: "Logic",
      message: `${page ? `${sheetName(page)}: ` : ""}${f.message}`,
      ...(page ? { pageId: page.id } : {}),
      ids: page ? page.elements.filter((e) => views.has(e.id) || rail(e)).map((e) => e.id) : [],
      logic: f.ref,
    };
  });
}
export function supplyJoinChecks(project: Project): Finding[] {
  // In sheet order, whatever order the conductors are in.
  const at = (f: Finding) => project.pages.findIndex((pg) => pg.id === f.pageId);
  return supplyJoins(project).map((j): Finding => {
    // The wires that make the join: on two supplies' conductors at once, or a field link between them (v0.8 E73).
    const on = (s: Segment) => (j.wires ? j.wires.includes(s.id) : j.conductors.includes(s.conductor));
    const page = project.pages.find((pg) => !pg.ga && pg.segments.some(on));
    return {
      level: "error" as const,
      // What's to switch a line wired past is the wiring's; two supplies joined, theirs.
      group: j.bypassed ? "Wiring" : "Supplies and loads",
      message: `${page ? `${sheetName(page)}: ` : ""}${j.message}`,
      ...(page ? { pageId: page.id } : {}),
      ids: page ? page.segments.filter(on).map((s) => s.id) : [],
    };
  }).sort((a, b) => at(a) - at(b) || (a.message < b.message ? -1 : 1));
}

/**
 * A relay's or contactor's device says how many poles it has (v0.5 A70):
 * Check warns when its contacts use more. A contact is a pole; a contactor's
 * main contacts count each of their poles and auxiliaries.
 */
/**
 * How devices are mounted (v0.8 E378): one on a DIN rail by its device that's on no rail, one screwed to the backplate
 * that sits over a rail.
 */
function mountingChecks(project: Project): Finding[] {
  // A part mounted a way its device doesn't tick (v0.9 E3, widening v0.8 E378's two).
  const out: Finding[] = [];
  for (const page of project.pages)
    for (const it of page.gaItems ?? []) {
      // What stands on another part (v0.9 E196, E226) is mounted no way: it only stands.
      if (it.kind !== "device" || it.stands || !page.ga || page.ga.view === "detail") continue;
      const ticks = gaItemDevice(project, it)?.mounting;
      if (!ticks?.length) continue;
      // Where it is, by itself; on a rail inside the door it's on a rail, not the door.
      const view = page.ga.view;
      const on = surfaceIn(view);
      const as = view === "door-back" && overRail(page, it) ? "din" : placedAs(project, page, it);
      // On a side, the top, the bottom or an internal wall, *Side* is what a part screwed down there is ticked for (v0.9 E222).
      const wall = isWallView(view);
      if (ticks.includes(as) || (wall && as === "backplate" && ticks.includes("side"))) continue;
      const who = gaItemName(project, it) || "a device";
      const at = `${sheetName(page)}: ${who}`;
      const wants = MOUNTING_NAMES[as === "backplate" && wall ? "side" : as];
      const msg =
        (as === "backplate" && ticks.includes("din")) || (as === "side" && ticks.length === 1 && ticks[0] === "din")
          ? `${at} is DIN rail mounted and on no rail`
          : as === "din" && ticks.includes("backplate")
            ? `${at} is screwed ${wall ? "down" : "to the backplate"} and sits over a rail`
            : `${at} ${as === "din" ? `is on a DIN rail${view === "backplate" ? "" : ` on ${on}`}` : as === "backplate" ? (wall ? `is screwed down on ${on}` : "is screwed to the backplate") : as === "side" ? `goes through ${on}` : `is on ${on}`}, and its device isn't ticked ${wants}`;
      out.push({ level: "warning", group: "Panel", message: msg, pageId: page.id, ids: [it.id] });
    }
  return out;
}

/**
 * A part through a door or a side with no cut-out set (v0.9 E5, E6, one finding): not on its device nor typed, and not
 * a lamp, push button or selector, whose 22.3 mm is set by its kind. No hole its face's size is taken for it.
 */
export function cutoutChecks(project: Project): Finding[] {
  const out: Finding[] = [];
  for (const page of project.pages) {
    if (!throughPage(project, page)) continue;
    for (const it of page.gaItems ?? [])
      if (it.kind === "device" && throughPage(project, page, it) && !doorCutout(project, it))
        out.push({ level: "warning", group: "Panel", field: isGeneric(it) ? "genCutout" : it.refs?.length || it.module ? "cutout" : "doorCutout", message: `${sheetName(page)}: ${gaItemName(project, it) || "a device"}${it.part === "handle" ? "'s handle" : ""} has no cut-out set: ${isGeneric(it) ? "set its cut-out" : "give its device a cut-out"}`, pageId: page.id, ids: [it.id] });
  }
  return out;
}

/**
 * A door isolator's lever (v0.9 E7) whose swing, off to on, crosses another part or a plate on its door; and a part on a
 * handle itself, a lever's or a rotary's (v0.9 E95: only a lever's swing was looked at, so a lamp on its boss said
 * nothing until it was moved into the swing).
 */
function leverChecks(project: Project): Finding[] {
  const out: Finding[] = [];
  for (const page of project.pages) {
    if (page.ga?.view !== "door-front") continue;
    for (const { it, over } of handleFouls(project, page)) {
      const names = over.map((o) => gaItemName(project, o) || "a device");
      out.push({ level: "warning", group: "Panel", message: `${sheetName(page)}: ${names.join(", ")} ${names.length === 1 ? "is" : "are"} over ${gaItemName(project, it) || "an isolator"}'s handle`, pageId: page.id, ids: [it.id, ...over.map((o) => o.id)] });
    }
    for (const { it, over } of leverFouls(project, page)) {
      const names = over.map((o) => (o.kind === "label" ? plateTag(o) : gaItemName(project, o) || "a device"));
      out.push({ level: "warning", group: "Panel", message: `${sheetName(page)}: ${gaItemName(project, it) || "an isolator"}'s lever swings over ${names.join(", ")}`, pageId: page.id, ids: [it.id, ...over.map((o) => o.id)] });
    }
  }
  return out;
}

/** A part on a door that's on the frame inside it (v0.9 E190), where the panel has one: what goes through or is fixed there would be on the frame. */
function doorFrameChecks(project: Project): Finding[] {
  return project.pages.flatMap((page) =>
    onDoorFrame(project, page).map(({ it, gap, edge }) => ({
      level: "warning" as const, group: "Panel",
      message: `${sheetName(page)}: ${gaItemName(project, it) || (it.kind === "rail" ? "a DIN rail" : it.kind === "trunking" ? "trunking" : it.kind === "earthbar" ? "an earth bar" : "a device")} is ${gap} mm from its door's ${edge === "side" ? "side" : "top or bottom"}, on the frame inside the door (keep it ${DOOR_FRAME[edge]} mm in)`,
      pageId: page.id,
      ids: [it.id],
    })),
  );
}

/**
 * A door switch, a light or a generic part on a framed panel's side or top, not over the frame (v0.9 E267, CK-138): it
 * would have to be fixed through the enclosure's skin. Over a post or a rail it's fixed to the frame's own holes.
 */
function offFrameChecks(project: Project): Finding[] {
  if (!project.panel?.frame) return [];
  return project.pages
    .filter((p) => p.ga?.view === "side-left" || p.ga?.view === "side-right" || p.ga?.view === "top")
    .flatMap((page) =>
      (page.gaItems ?? [])
        .filter((it) => framesTo(project, it) && !onFrame(project, page, it))
        .map((it) => ({
          level: "warning" as const, group: "Panel",
          message: `${sheetName(page)}: ${gaItemName(project, it) || "a part"} on ${surfaceIn(page.ga!.view)} isn't over the frame, so it would be fixed through the enclosure's skin: put it over a post or a rail`,
          pageId: page.id,
          ids: [it.id],
        })),
    );
}

/** A door's parts and plates too near its edge (v0.9 E96), by the panel's *Door edge clearance*: a warning each. */
function doorEdgeChecks(project: Project): Finding[] {
  const room = layoutRules(project).doorEdge;
  return project.pages.flatMap((page) =>
    nearDoorEdge(project, page, room).map(({ it, gap, plate }) => ({
      level: "warning" as const, group: "Panel",
      message: `${sheetName(page)}: ${it.kind === "label" ? plateTag(it) : gaItemName(project, it) || "a device"}${it.part === "handle" ? "'s handle" : plate ? "'s plate" : ""} is ${gap} mm from the door's edge, nearer than ${room} mm`,
      pageId: page.id,
      ids: [it.id],
    })),
  );
}

/** Parts that meet inside the enclosure by their depths (v0.9 E4), naming both. Only where every depth is set. */
function depthChecks(project: Project): Finding[] {
  return depthClashes(project).map(({ a, b }) => ({
    level: "warning" as const, group: "Panel",
    message: `${sheetName(a.page)}: ${gaItemName(project, a.it) || "a device"} meets ${gaItemName(project, b.it) || "a device"} on ${sheetName(b.page)} inside the enclosure (depths ${a.d} and ${b.d} mm)`,
    pageId: a.page.id,
    ids: [a.it.id, b.it.id],
  }));
}

/**
 * A part through an internal wall (v0.9 E351, R39: asked for): its depth crosses the wall's sheet, *Top: the enclosure
 * light crosses internal wall C1|C2*. Only where the enclosure's depth and the part's are set.
 */
export function wallCrossingChecks(project: Project): Finding[] {
  return wallCrossings(project).map(({ it, wall }) => ({
    level: "warning" as const, group: "Panel",
    message: `${sheetName(it.page)}: ${gaItemName(project, it.it) || "a device"} crosses internal ${wallName(project, wall).replace(/^Wall /, "wall ")}`,
    pageId: it.page.id,
    ids: [it.it.id],
  }));
}

/**
 * What the wiring pack would be short of (v0.9 E924, ruled 1 Jan 2027, 09:54), each one line that counts it: a terminal on no
 * block, once there's a panel for its strip; a fuse or a breaker with no rating, its own or its device's; a supply's line with no
 * wire size, and none on what it's switched from. A part that isn't placed is CK-41's.
 */
function packChecks(project: Project): Finding[] {
  const on = new Set(placedStrips(project).flatMap(placedNumbers));
  const panel = project.pages.some((p) => p.ga);
  const free: Open[] = [];
  const unrated: Open[] = [];
  const bars = new Map<string, Open>();
  for (const page of project.pages)
    for (const el of page.ga ? [] : page.elements) {
      if (panel && el.symbol === "terminal" && el.zone !== "external" && !on.has(el.id)) free.push({ id: el.id, page, said: String(el.params.strip ?? "X1") });
      if ((el.symbol === "fuse" || isFusedTerminal(el) || (isProtective(el) && el.params.function !== "overload")) && !fusedRating(project, el)) unrated.push({ id: el.id, page, said: displayTag(el, project) });
      if (isBar(el) && typeof el.params.dist === "string" && !bars.has(el.params.dist)) bars.set(el.params.dist, { id: el.id, page });
    }
  const unsized = project.distributions.flatMap((d) => { const at = bars.get(d.id); return at && d.role !== "pe" && !lineSize(project, d).size ? [{ ...at, said: d.name || "one with no name" }] : []; });
  return [
    ...counted("Panel", "no-block", free, (n, strips) => `${n} terminal${n === 1 ? " is" : "s are"} on no block yet (${strips}): place ${n === 1 ? "it" : "them"} in Terminals…`),
    ...counted("Devices", "no-rating", unrated, (n, names) => (n === 1 ? `${names} has no rating` : `${n} fuses and breakers have no rating (${names})`)),
    ...counted("Supplies and loads", "no-size", unsized, (n, names) => (n === 1 ? `${names} has no wire size: set it in Supplies…` : `${n} lines have no wire size (${names}): set them in Supplies…`)),
  ];
}

/** A revision's description the title block cuts (v0.9 E377, CK-144): it reads in full in Project… and the revision list. */
export function cutDescriptionChecks(project: Project): Finding[] {
  return cutDescriptions(project).map((rev) => ({
    level: "info" as const, group: "Numbering and tags",
    message: `Revision ${rev}: its description is cut short in the title block (it shows in full in Project… and the revision list)`,
    ids: [],
  }));
}

/** Label plates' tags (v0.8 E372): two with one, should a file ever hold them (each is given the next, never reused). */
function plateTagChecks(project: Project): Finding[] {
  const out: Finding[] = [];
  const byTag = new Map<number, { it: GaItem; page: Page }[]>();
  for (const page of project.pages)
    for (const it of page.gaItems ?? []) if (it.kind === "label" && it.plateNo) byTag.set(it.plateNo, [...(byTag.get(it.plateNo) ?? []), { it, page }]);
  for (const [no, all] of byTag)
    if (all.length > 1) out.push({ level: "warning", group: "Panel", message: `Label plates: ${all.length} have the tag LP${no} (sheets ${[...new Set(all.map((x) => x.page.number))].join(", ")})`, pageId: all[0]!.page.id, ids: all.map((x) => x.it.id) });
  return out;
}

/**
 * The poles of a coil that more than one contact is on (v0.9 E880, 31 Dec 2026, 19:32: "adding /2 NC over allocates that
 * common"). `changeover`: a relay's normally open and normally closed contact with their commons on one wire, which is one
 * pole drawn as its two contacts; `apart`: the same two, on different wires, or not both on one yet.
 */
function sharedPoles(project: Project, coil: Element): { pole: number; on: { page: Page; el: Element }[]; changeover: boolean; apart: "wired" | "yet" | null }[] {
  const at = new Map<number, { page: Page; el: Element }[]>();
  const taken = new Set<number>();
  for (const s of slavesOf(project, coil)) {
    if (s.el.symbol === "isolator") for (const k of auxPoles(s.el)) taken.add(k), at.set(k, [...(at.get(k) ?? []), s]);
    else if (s.el.symbol === "contact") { const k = contactPole(s.el, isTimed(project, s.el)); at.set(k, [...(at.get(k) ?? []), s]); }
  }
  const more = [...at].filter(([, on]) => on.length > 1);
  if (!more.length) return [];
  // One wire: through terminals and link arrows, and a rail's every tap, on whichever sheets (`netJoins`).
  const key = (id: string, t: string) => `${id}\u0000${t}`;
  const cond = new Map(project.conductors.flatMap((c) => c.terminals.map(([id, t]) => [key(id, t), c.id] as const)));
  const uf = new UnionFind();
  for (const j of netJoins(project)) { const [a, b] = [cond.get(key(...j.a)), cond.get(key(...j.b))]; if (a && b) uf.union(a, b); }
  const wireAt = (el: Element, t: string) => { const c = cond.get(key(el.id, t)); return c && uf.find(c); };
  return more.map(([pole, on]) => {
    const [a, b] = [on[0]!, on[1]!];
    // A contactor's contacts are each their own; a timer's timed pole isn't its instantaneous one.
    const two = on.length === 2 && !taken.has(pole) && coil.params.type !== "contactor" && isTimed(project, a.el) === isTimed(project, b.el) && [contactKind(a.el), contactKind(b.el)].sort().join() === "nc,no";
    const common = (el: Element) => wireAt(el, contactKind(el) === "nc" ? "21" : "13");
    const [ca, cb] = two ? [common(a.el), common(b.el)] : [];
    const one = !!ca && ca === cb;
    return { pole, on, changeover: one, apart: !two || one ? null : ca && cb ? "wired" : "yet" };
  });
}

function polesChecks(project: Project): Finding[] {
  const out: Finding[] = [];
  for (const page of project.pages) {
    if (page.ga) continue;
    for (const el of page.elements) {
      // A switch's contacts, on it and apart (v0.8 E363): a pole used twice, one its device hasn't got, more than it has.
      if (isSwitch(el)) {
        const own = switchPoles(el);
        const apart = slavesOf(project, el);
        const tag = elementName(project, el);
        const seen = new Map<number, number>();
        for (let k = 1; k <= own; k++) seen.set(k, 1);
        for (const s of apart) seen.set(contactPole(s.el, false), (seen.get(contactPole(s.el, false)) ?? 0) + 1);
        for (const [pole, n] of seen) if (n > 1) out.push({ level: "warning", group: "Wiring", message: `${sheetName(page)}: ${tag}: pole /${pole} is used ${n} times`, pageId: page.id, ids: [el.id, ...apart.filter((s) => contactPole(s.el, false) === pole).map((s) => s.el.id)] });
        const dev = el.device ? project.devices?.find((d) => d.id === el.device) : undefined;
        if (dev?.poles) {
          for (const s of apart) {
            const pole = contactPole(s.el, false);
            if (pole > dev.poles) out.push({ level: "warning", group: "Devices", field: "pole", message: `${sheetName(s.page)}: ${elementName(project, s.el)}: ${tag}'s device, ${dev.name}, has no pole ${pole}`, pageId: s.page.id, ids: [s.el.id] });
          }
          if (own + apart.length > dev.poles) out.push({ level: "warning", group: "Devices", message: `${sheetName(page)}: ${tag} has ${own + apart.length} contacts and its device, ${dev.name}, has ${dev.poles}`, pageId: page.id, ids: [el.id] });
        }
        continue;
      }
      if (el.symbol !== "coil") continue;
      const shared = sharedPoles(project, el);
      for (const s of shared) if (!s.changeover) out.push({ level: "error", group: "Wiring", field: "pole", message: `${sheetName(s.on[0]!.page)}: ${elementName(project, el)}: pole /${s.pole} is used by ${s.on.length === 2 ? "two" : s.on.length} contacts, at ${listed(s.on.map((x) => address(x.page, x.el.pos)))}${s.apart ? `, with their commons ${s.apart === "wired" ? "on different wires" : "not on one wire yet"}: a pole has one common` : ": give one a pole of its own"}`, pageId: s.on[0]!.page.id, ids: s.on.map((x) => x.el.id) });
      const dev = el.device ? project.devices?.find((d) => d.id === el.device) : undefined;
      // Its main contacts' normally closed poles against its device's (v0.8 E369).
      if (dev && typeof dev.mainNc === "number")
        for (const s of slavesOf(project, el)) {
          if (s.el.symbol !== "isolator" || s.el.params.function !== "contactor") continue;
          const own = mainPoles(s.el).filter((m) => m.nc).length;
          if (own !== dev.mainNc)
            out.push({ level: "warning", group: "Devices", message: `${sheetName(s.page)}: ${elementName(project, s.el)}: Normally closed main poles drawn ${own}, its device, ${dev.name}, has ${dev.mainNc}`, pageId: s.page.id, ids: [s.el.id] });
        }
      if (!dev?.poles) continue;
      // A contactor's auxiliaries on its symbol, NO and NC, and the Contacts driven by its coil (v0.8 E363).
      // A changeover drawn as its two contacts is the one pole (v0.9 E880).
      const used = slavesOf(project, el).reduce((n, s) => n + (s.el.symbol === "isolator" ? (Number(s.el.params.poles) || 1) + isolatorAux(s.el).length : 1), 0) - shared.filter((s) => s.changeover).length;
      if (used > dev.poles)
        out.push({
          level: "warning", group: "Devices",
          message: `${sheetName(page)}: ${elementName(project, el)} uses ${used} poles and its device, ${dev.name}, has ${dev.poles}`,
          pageId: page.id,
          ids: [el.id],
        });
    }
  }
  return out;
}

/**
 * A part drawn otherwise than its device says, for what changes its terminals (v0.8 E291, CK-90): poles, auxiliaries,
 * positions, changeover, a lamp's T, ways; and an earth bar's thread or ways against its device's. Once a setting;
 * nothing is redrawn (R31): *Take the device's* in Properties does it by hand.
 */
function deviceDiffersChecks(project: Project): Finding[] {
  const out: Finding[] = [];
  // A plant whose terminals aren't its device's, by their numbers alone (v0.9 E232): said, not warned of, as it can be
  // meant, and one line a plant. An id, a group or their order reading otherwise is said on its page in Design.
  for (const item of project.plant) {
    const dev = item.module || !item.device ? undefined : project.devices?.find((d) => d.id === item.device);
    const its = (dev?.terminals ?? []).flatMap((t) => (t.n ? [t.n] : []));
    if (!dev || !its.length) continue;
    const more = numbersOnly(item.terminals, its);
    const less = numbersOnly(its, item.terminals);
    if (more === "nothing" && less === "nothing") continue;
    const one = /^\d+$/.test(more);
    const said = more === "nothing" ? `its device, ${dev.name}, has ${less} as well` : `${more} ${one ? "isn't" : "aren't"} on its device, ${dev.name}${less === "nothing" ? "" : `, which has ${less} as well`}`;
    out.push({ level: "info", group: "Devices", message: `${plantLabel(item)}: ${said}`, ids: viewsOf(project, item.id).map((v) => v.el.id), design: { plant: item.id } });
  }
  for (const page of project.pages) {
    for (const el of page.ga ? [] : page.elements) {
      for (const x of partDiffers(project, el)) {
        const dev = elementDevice(project, el)!;
        out.push({ level: "warning", group: "Devices", message: `${sheetName(page)}: ${elementName(project, el)}: ${x.drive.label} drawn ${drivenText(x.own)}, its device, ${dev.name}, has ${drivenText(x.value)}`, pageId: page.id, ids: [el.id] });
      }
    }
    for (const it of page.ga ? (page.gaItems ?? []) : []) {
      for (const x of earthBarDiffers(project, it)) {
        const dev = project.devices?.find((d) => d.id === it.device)!;
        out.push({ level: "warning", group: "Devices", message: `${sheetName(page)}: an earth bar: ${x.label} ${x.own}, its device, ${dev.name}, has ${x.value}`, pageId: page.id, ids: [it.id] });
      }
    }
  }
  return out;
}

/**
 * A distribution block needs a way for each wire drawn onto it (v0.5 A23): a
 * device picked for it with fewer ways is too small.
 */
function blockWaysChecks(project: Project): Finding[] {
  const out: Finding[] = [...panChecks(project), ...panLineChecks(project)];
  for (const page of project.pages) {
    if (page.ga) continue;
    for (const el of page.elements) {
      if (el.symbol !== "busbar" || !el.device) continue;
      const dev = project.devices?.find((d) => d.id === el.device);
      if (!dev?.ways) continue;
      const n = blockWays(project, el);
      if (n > dev.ways)
        out.push({
          level: "warning", group: "Devices",
          message: `${sheetName(page)}: distribution block ${displayTag(el, project)} has ${n} wires and its device, ${dev.name}, has ${dev.ways} ways`,
          pageId: page.id,
          ids: [el.id],
        });
    }
  }
  return out;
}

const LINE_NAMES = ["L1", "L2", "L3"];
/**
 * A breaker on a line of a pan's way it isn't drawn on (v0.9 E220): the busbar would feed it from another line than its
 * sheet shows. Each pole's line as it's drawn against the poles of the way it covers; a pole drawn on the neutral is
 * said too, where the breaker is as wide as its poles and so puts it on a line. One not wired yet is passed over, and a
 * board of single pole ways has no lines marked to compare.
 */
function panLineChecks(project: Project): Finding[] {
  const out: Finding[] = [];
  const and = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
  for (const { it, page, seat, els } of panSeats(project)) {
    const el = els[0];
    const s = panOf(project, seat.asm);
    if (!seat.pole || !el || el.symbol !== "isolator" || s.poles !== 3) continue;
    const rows = seat.rows ?? 1;
    const covered = Array.from({ length: Math.min(rows, s.poles) }, (_, i) => seat.pole!.line + i);
    const d = drawnLines(project, el);
    const left = [...covered];
    const off = d.lines.filter((l) => {
      const i = left.indexOf(l);
      if (i >= 0) left.splice(i, 1);
      return i < 0;
    });
    const onNeutral = d.neutral > 0 && Math.round((rows * s.pitch) / 18) >= d.poles;
    if (!off.length && !onNeutral) continue;
    const drawn = [...d.lines].sort().map((l) => LINE_NAMES[l]!);
    out.push({
      level: "error", group: "Panel",
      message: `${sheetName(page)}: ${gaItemName(project, it) || "a breaker"} is drawn on ${and([...drawn, ...(onNeutral ? ["the neutral"] : [])])}, and on ${panName(seat.asm)} it's on ${and(covered.map((l) => wayName(s, seat.pole!.way, l, 1)))}`,
      pageId: page.id,
      ids: [it.id],
    });
  }
  return out;
}

/**
 * A pan assembly (v0.9 E153): a way in use whose hole its neutral or its earth bars don't reach to. Its incomer and its
 * ways are Draft's (v0.9 E277): its lines fed by nothing marked *Pan incomer*, or by two things; a part wired straight to
 * its lines with no *Pan way*, or that no way takes; one given a way on a pan it isn't wired straight to.
 */
function panChecks(project: Project): Finding[] {
  const out: Finding[] = [];
  const ways = panWays(project);
  for (const { it, page } of pansOf(project)) {
    const s = panOf(project, it);
    const name = panName(it);
    for (const [n, holes, what] of [[s.nBars, s.nHoles, "neutral"], [s.eBars, s.eHoles, "earth"]] as const) {
      const past = n ? [...ways].filter(([, w]) => w.asm.id === it.id && w.hole > n * holes).sort((a, b) => a[1].hole - b[1].hole) : [];
      if (past.length) out.push({ level: "warning", group: "Panel", message: `${sheetName(page)}: ${name}'s ${what} bar${n === 1 ? " has" : "s have"} ${n * holes} holes, and ${past[0]![1].name}'s is ${past[0]![1].hole}${past.length > 1 ? ` (and ${past.length - 1} more past the end)` : ""}`, pageId: page.id, ids: [it.id] });
    }
    // Its incomer is Draft's (v0.9 E277, CK-123): the device that switches a supply onto its lines, one and only one.
    const feeds = panFeeders(project, it);
    const said = (g: Element[]) => (g[0]!.symbol === "terminal" ? `strip ${String(g[0]!.params.strip ?? "X1")}` : g[0]!.tag || "one untagged");
    if (!feeds.length) out.push({ level: "warning", group: "Panel", message: `${sheetName(page)}: nothing feeds ${name}'s lines: in Draft, give the device that switches its supply onto them Pan incomer ${name}`, pageId: page.id, ids: [it.id] });
    else if (feeds.length > 1) out.push({ level: "error", group: "Panel", message: `${sheetName(page)}: ${name}'s lines are fed by ${feeds.length} incomers, ${feeds.map(said).join(" and ")}: one feeds them`, pageId: page.id, ids: [it.id] });
  }
  // Each part's way is Draft's (v0.9 E277): wired straight to a pan's lines with none, or one on a pan it isn't wired to.
  for (const pg of project.pages)
    for (const e of pg.elements) {
      if (panFitOf([e]) !== "way") continue;
      const f = panFeeding(project, e);
      const w = parsePanWay(e.params.panWay);
      const tag = e.tag || "a breaker";
      if (w) {
        const asm = panById(project, w.asm);
        const said = panWays(project).get(e.id)?.name;
        if (!asm) out.push({ level: "warning", group: "Wiring", field: "panWay", message: `${sheetName(pg)}: ${tag}'s Pan way is on a pan assembly that's gone: set it again, or Not set`, pageId: pg.id, ids: [e.id] });
        else if (f?.asm.id !== asm.id) out.push({ level: "warning", group: "Wiring", field: "panWay", message: `${sheetName(pg)}: ${tag} is given ${panName(asm)} ${said ?? "a way"}, and isn't wired straight to its lines: set its Pan way again, or Not set`, pageId: pg.id, ids: [e.id] });
        continue;
      }
      const fit = f?.lines.length ? panWayFit(project, e) : null;
      if (!fit) continue;
      if ("why" in fit) out.push({ level: "warning", group: "Wiring", message: `${sheetName(pg)}: ${tag} is wired straight to ${panName(fit.asm)}'s lines, and no way takes it: ${fit.why}`, pageId: pg.id, ids: [e.id] });
      else out.push({ level: "warning", group: "Wiring", field: "panWay", message: `${sheetName(pg)}: ${tag} is wired straight to ${panName(fit.asm)}'s lines and has no Pan way: set it in its Properties, in Draft`, pageId: pg.id, ids: [e.id] });
    }
  return out;
}

/**
 * Wires and terminals agree (v0.3 §2): a locked wire number that isn't its
 * terminal's, and one number on two wires (terminals of different strips in
 * the same place).
 */
function terminalNumberChecks(project: Project): Finding[] {
  const out: Finding[] = [];
  const seen = new Map<string, string[]>();
  const other: (Open & { page: Page; at: Element["pos"] })[] = [];
  for (const c of project.conductors) {
    // A wire on a supply carries the supply's number, terminal or not (v0.5 A23): one number on many wires.
    // One ticked *Number by terminal* is its terminal's (v0.9 E162).
    if (markingSupply(project, c)) continue;
    const t = numberingTerminal(project, c);
    if (!t) continue;
    const name = `${t.el.params.strip ?? "X1"}:${t.el.tag}`;
    if (c.locked && c.number && c.number !== t.el.tag) {
      out.push({
        level: "warning", group: "Numbering and tags",
        message: `${sheetName(t.page)}: wire ${c.number} is locked but lands on terminal ${name}; a wire on a terminal is numbered by it`,
        pageId: t.page.id,
        ids: [t.el.id],
      });
    }
    // Unlocked and different: not renumbered since; its markers will say the terminal's number (v0.4.x M10).
    else if (!c.locked && c.number && t.el.tag && c.number !== t.el.tag) other.push({ id: t.el.id, page: t.page, at: t.el.pos, said: `${c.number} on ${name}` });
    if (c.number) seen.set(c.number, [...(seen.get(c.number) ?? []), name]);
  }
  // One line for them all (v0.9 E929), stepped through as the sheets are read.
  other.sort((a, b) => a.page.number - b.page.number || a.at[0] - b.at[0] || a.at[1] - b.at[1]);
  out.push(...counted("Numbering and tags", "other-number", other, (n, names) => `${n === 1 ? "A wire's number isn't its terminal's" : `${n} wires' numbers aren't their terminals'`} (${names}): Renumber to match`));
  for (const [n, names] of seen)
    if (names.length > 1) out.push({ level: "warning", group: "Numbering and tags", message: `Wire number ${n} is on ${names.length} wires (terminals ${names.join(", ")}): move one of the terminals`, ids: [] });
  return out;
}

/** A GA device's name for a message: its schematic tags, its module's tag, or its own tag or text. */
function gaItemName(project: Project, it: { refs?: string[]; module?: string; tag?: string; text?: string; strip?: string }): string {
  if (it.strip) return it.strip;
  if (it.module) return project.plant.find((p) => p.id === it.module)?.tag ?? "";
  if (it.refs?.length) {
    const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
    return it.refs.map((r) => els.get(r)).filter((e) => !!e).map((e) => displayTag(e!, project)).filter(Boolean).slice(0, 3).join(", ");
  }
  return gaWords(project, it.tag) || gaWords(project, it.text);
}

/** A project worked on in Design: it has systems, a controller, or plant with Design's fields. */
function usesDesign(project: Project): boolean {
  if (project.systems?.length || project.controllers?.length || project.networks?.length) return true;
  return project.plant.some((p) => p.system || p.connects || (p.points ?? []).some((q) => q.signal || q.goesTo || q.channel));
}

/** Parts that are wiring or drawing furniture, not equipment: never "field plant not in the table". A run (v0.8 E295) is its network's, never plant. By R51 (v0.9
 *  E216) a socket outlet and a transformer stay parts, and an earth, an earth block, a connector and a strip's line are wiring. */
const NOT_EQUIPMENT = new Set(["terminal", "plant-view", "junction", "link", "busbar", "rail", "isolator", "supply", "screen", "run", "sitelan", "earth", "connector-block", "plug-socket", "strip-line", "socket", "transformer"]);

/**
 * Design's checks (design-v0.4 §5): a point that should have a channel and
 * hasn't; plant in the table not drawn, and equipment drawn in the field
 * that isn't plant in the table; and every allocated point whose channel
 * doesn't work it as it's wired (v0.9 E927, `wiringOf`). Modules not drawn
 * are in controllerChecks.
 */
/** Parts whose body doesn't count as something a label can overlap: rails, blocks, annotations. */
const NOT_A_BODY = new Set(["busbar", "rail", "terminal", "junction", "text", "box", "arrow", "highlight", "callout", "polygon", "image", "plate-shown", "revtable", "ctrlmap", "netmap", "legend", "bomtable", "cutlist", "strip-line", "screen"]);

/**
 * A hint, not a solver (v0.4.x T7): a part's label block that overlaps
 * another part's body or label block. Nothing moves by itself: drag the
 * label clear (T14).
 */
function labelOverlaps(project: Project): Finding[] {
  const out: Finding[] = [];
  const over = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
    Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0.15 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0.15;
  for (const page of project.pages) {
    if (page.ga) continue;
    const parts = page.elements
      .filter((el) => benchOf(el) === "draft" && !NOT_A_BODY.has(el.symbol))
      .map((el) => {
        const g = localGeometry(el, elementTexts(el, project));
        const b = g.body;
        // A part's label block and its rating, each a block of its own (v0.8 E40).
        const blocks = [labelBlockRect(el, g), ratingBlockRect(el, g)].filter((r): r is NonNullable<typeof r> => !!r);
        return { el, body: { x: el.pos[0] + b.x, y: el.pos[1] + b.y, w: b.w, h: b.h }, blocks };
      });
    const said = new Set<string>();
    for (const a of parts) {
      if (!a.blocks.length) continue;
      for (const b of parts) {
        if (a === b) continue;
        const hit = a.blocks.some((ab) => over(ab, b.body) || b.blocks.some((bb) => over(ab, bb)));
        if (!hit) continue;
        const key = [a.el.id, b.el.id].sort().join("|");
        if (said.has(key)) continue;
        said.add(key);
        const name = (el: Element) => (displayTag(el, project) ? elementName(project, el) : getSymbol(el.symbol)?.name || el.symbol);
        out.push({ level: "info", group: "Numbering and tags", message: `${sheetName(page)}: ${name(a.el)}'s label overlaps ${name(b.el)}: drag the label clear`, pageId: page.id, ids: [a.el.id, b.el.id] });
      }
    }
  }
  return out;
}

/**
 * A panel wire with no colour (v0.8 E273, CK-86): with E268 a wire prints no colour where it's its feed's, so a blank on
 * the print must mean that, never *not set*. Once a conductor, on the first sheet a leg of it has none. Not a field core
 * (its *Auto* is none, E90), an earth wire, a data cable or a cable screen's wire.
 */
export function uncolouredWires(project: Project): Finding[] {
  const out: Finding[] = [];
  // Earth judged by the wire (v0.9 E609): an earth wire's *Auto* is green-yellow, so it has a colour by itself.
  const earth = earthWires(project);
  const said = new Set<string>();
  for (const page of project.pages) {
    if (page.ga) continue;
    for (const s of page.segments) {
      if (s.colour || said.has(s.conductor) || earth.has(s.id)) continue;
      if (isFieldWire(page, s) || isDataCable(project, page, s) || isScreenWire(page, s)) continue;
      const c = project.conductors.find((x) => x.id === s.conductor);
      if (!c) continue;
      said.add(s.conductor);
      out.push({ level: "warning", group: "Numbering and tags", message: `${sheetName(page)}: ${c.number ? `wire ${c.number}` : "a wire"} has no colour`, pageId: page.id, ids: [s.id] });
    }
  }
  return out;
}

/**
 * A wire's number or colour code that still sits on another wire or a part once placed where it has room (v0.8 E153,
 * CK-85): said, as a label over a part is (CK-11), to slide it clear along its wire. Nothing moves by itself.
 */
function wireTextOverlaps(project: Project): Finding[] {
  const out: Finding[] = [];
  for (const page of project.pages) {
    if (page.ga) continue;
    for (const { seg, text, hits } of wireTextHits(project, page)) {
      const c = project.conductors.find((x) => x.id === seg.conductor);
      const wire = c?.number ? `wire ${c.number}` : "a wire";
      const what = text.role === "number" ? "number" : text.role === "colour" ? "colour code" : text.role === "size" ? "size" : "cable";
      const parts = hits.filter((h) => h.kind === "part");
      const wires = hits.filter((h) => h.kind === "wire").length;
      const names = parts.map((h) => {
        const el = page.elements.find((e) => e.id === h.id);
        return !el ? "the terminal block" : displayTag(el, project) ? elementName(project, el) : getSymbol(el.symbol)?.name || el.symbol;
      });
      const on = [...new Set(names), ...(wires ? [wires === 1 ? "a wire" : `${wires} wires`] : [])].join(" and ");
      out.push({
        level: "info", group: "Numbering and tags",
        message: `${sheetName(page)}: ${wire}'s ${what} sits on ${on}: slide it clear along its wire`,
        pageId: page.id,
        ids: [seg.id, ...parts.map((h) => h.id).filter(Boolean)],
      });
    }
  }
  return out;
}

/**
 * A rail's colour code that sits on a part, a part's label, a wire (v0.8 E155) or a section's title (v0.9 E854: the top
 * rail's, where it starts under one): said, as a label over a part is (CK-11), to slide it clear along the rail. Nothing
 * moves by itself.
 */
export function codeOverlaps(project: Project, pages: readonly Page[] = project.pages): Finding[] {
  const out: Finding[] = [];
  const over = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
    Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0.1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0.1;
  for (const page of pages) {
    if (page.ga) continue;
    const parts = page.elements
      .filter((el) => benchOf(el) === "draft" && !NOT_A_BODY.has(el.symbol))
      .map((el) => {
        const g = localGeometry(el, elementTexts(el, project));
        const b = g.body;
        const blocks = [labelBlockRect(el, g), ratingBlockRect(el, g)].filter((r): r is NonNullable<typeof r> => !!r);
        return { el, rects: [{ x: el.pos[0] + b.x, y: el.pos[1] + b.y, w: b.w, h: b.h }, ...blocks] };
      });
    const titles = page.sections.filter((s) => s.label).map((s) => sectionTitle(s.rect, resolveFields(s.label, project, { page })).r);
    for (const rail of page.elements.filter(isBar)) {
      const codes = codeRects(rail, localGeometry(rail, elementTexts(rail, project)));
      for (const { r } of codes) {
        const hits: string[] = [];
        for (const p of parts) if (p.rects.some((q) => over(r, q))) hits.push(displayTag(p.el, project) ? elementName(project, p.el) : getSymbol(p.el.symbol)?.name || p.el.symbol);
        const crossed = page.segments.filter((seg) => {
          const pts = routeOf(page, seg);
          return pts.some((a, i) => i > 0 && over(r, { x: Math.min(a[0], pts[i - 1]![0]) - 0.05, y: Math.min(a[1], pts[i - 1]![1]) - 0.05, w: Math.abs(a[0] - pts[i - 1]![0]) + 0.1, h: Math.abs(a[1] - pts[i - 1]![1]) + 0.1 }));
        });
        const titled = titles.some((t) => over(r, t));
        if (!hits.length && !crossed.length && !titled) continue;
        const what = [...hits, ...(crossed.length ? [crossed.length === 1 ? "a wire" : `${crossed.length} wires`] : []), ...(titled ? ["its section's title"] : [])].join(" and ");
        out.push({
          level: "info", group: "Numbering and tags",
          message: `${sheetName(page)}: ${elementTexts(rail, project).name || "a rail"}'s colour code sits on ${what}: slide it clear along the rail`,
          pageId: page.id,
          ids: [rail.id, ...parts.filter((p) => hits.length && p.rects.some((q) => over(r, q))).map((p) => p.el.id)],
        });
      }
    }
  }
  return out;
}

/**
 * A feed (v0.8 E143) whose conductor has no rail drawn as a rail anywhere: nothing shows where its supply runs (CK-83).
 * Nothing feeding the conductor is CK-17's.
 */
function feedChecks(project: Project): Finding[] {
  const railed = new Set(project.pages.flatMap((pg) => pg.elements.filter((e) => isBar(e) && e.params.drawsAs !== "feed" && typeof e.params.dist === "string").map((e) => e.params.dist as string)));
  const out: Finding[] = [];
  for (const page of project.pages)
    for (const el of page.elements) {
      // The Earth (v0.8 E149) comes in from nowhere: a feed on it needs no rail.
      if (el.symbol !== "rail" || el.params.drawsAs !== "feed" || typeof el.params.dist !== "string" || el.params.dist === EARTH_DIST || railed.has(el.params.dist)) continue;
      const d = project.distributions.find((x) => x.id === el.params.dist);
      out.push({ level: "warning", group: "Supplies and loads", message: `${sheetName(page)}: the feed ${d?.name ?? ""} has no rail drawn as a rail on any sheet: draw one, where its supply comes in`.replace("feed  has", "feed has"), pageId: page.id, ids: [el.id] });
    }
  return out;
}

/**
 * The earth connections against the earth bars' points (v0.8 E149, CK-84): each wire that ends on an earth rail (or a
 * feed on the Earth) or on an earth symbol on the Earth, once, against the connection points of the earth bars on the
 * layout. Only where the job has a backplate laid out; quiet where there are enough.
 */
export function earthConnections(project: Project): number {
  let n = 0;
  for (const pg of project.pages) {
    if (pg.ga) continue;
    const byId = new Map(pg.elements.map((e) => [e.id, e]));
    for (const s of pg.segments) {
      const ends = [byId.get(s.from[0]), byId.get(s.to[0])];
      if (ends.some((e) => (e?.symbol === "rail" && isEarthBar(e)) || (e?.symbol === "earth" && isOnEarth(e)))) n++;
    }
  }
  return n;
}

/**
 * A door device's legend running onto a neighbour (v0.8 E184, CK-87): its box, sized to its text, overlapping another
 * door device or another legend on the same door. Label plates are left out: a device is mounted through one.
 */
function doorLegendChecks(project: Project): Finding[] {
  const out: Finding[] = [];
  const hit = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
    Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0.5 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0.5;
  for (const page of project.pages) {
    if (page.ga?.view !== "door-front" || page.ga.of) continue;
    const items = (page.gaItems ?? []).filter((it) => it.kind === "device");
    const boxes = items.map((it) => ({ it, box: { x: it.x, y: it.y, w: it.w, h: it.h }, legend: doorLegendBox(project, it, page.ga!.scale, page) }));
    const name = (it: GaItem) => {
      const dp = doorDevicePart(project, it);
      return dp ? displayTag(dp.el, project) : gaWords(project, it.tag) || gaWords(project, it.text) || "a device";
    };
    for (const a of boxes) {
      if (!a.legend) continue;
      for (const b of boxes) {
        if (a === b) continue;
        if (hit(a.legend, b.box) || (b.legend && hit(a.legend, b.legend) && a.it.id < b.it.id)) {
          // A selector's legend is its plate (v0.8 E192).
          const what = (it: GaItem) => (doorDevicePart(project, it)?.kind === "selector" ? "plate" : "legend");
          out.push({ level: "warning", group: "Panel", message: `${sheetName(page)}: ${name(a.it)}'s ${what(a.it)} runs onto ${name(b.it)}${b.legend && hit(a.legend, b.legend) && !hit(a.legend, b.box) ? `'s ${what(b.it)}` : ""}`, pageId: page.id, ids: [a.it.id, b.it.id] });
        }
      }
    }
  }
  return out;
}

/** How many earths an item on a layout takes: an earth bar's ways, a pan assembly's holes in its own (v0.9 E153); else none. */
const earthWays = (project: Project, it: GaItem): number => (it.kind === "earthbar" ? earthBarSize(it).points : it.kind === "assembly" ? panOf(project, it).eBars * panOf(project, it).eHoles : 0);

function earthBarChecks(project: Project): Finding[] {
  const n = earthConnections(project);
  if (!n) return [];
  const plate = project.pages.find((pg) => pg.ga?.view === "backplate");
  const bars = project.pages.flatMap((pg) => (pg.gaItems ?? []).filter((it) => earthWays(project, it) > 0));
  const many = `${n} earth connection${n === 1 ? "" : "s"}`;
  // Always said once one's drawn (v0.8 E230): the count, against the bars' points; a warning where they're short.
  if (!plate && !bars.length) {
    const first = project.pages.find((pg) => !pg.ga);
    return [{ level: "info", group: "Panel", message: `${many} on the drawing; no backplate laid out yet for its earth bars`, ...(first ? { pageId: first.id } : {}), ids: [] }];
  }
  if (!bars.length) return [{ level: "warning", group: "Panel", message: `${sheetName(plate!)}: ${many} and no earth bar on the layout`, pageId: plate!.id, ids: [] }];
  const on = project.pages.find((pg) => pg.gaItems?.includes(bars.find((b) => b.kind === "earthbar") ?? bars[0]!))!;
  const ids = bars.filter((b) => on.gaItems?.includes(b)).map((b) => b.id);
  const line = earthPointsLine(project)!;
  const points = bars.reduce((a, it) => a + earthWays(project, it), 0);
  if (points >= n) return [{ level: "info", group: "Panel", message: `${sheetName(on)}: ${line}`, pageId: on.id, ids }];
  return [{ level: "warning", group: "Panel", message: `${sheetName(on)}: ${line}: ${n - points} short`, pageId: on.id, ids }];
}

/**
 * The earth points a job needs (v0.8 E230), as an earth bar's Properties and Check say it: *9 earth connections on the
 * drawing; the layout's bars have 14 ways* (v0.8 E254: a bar's ways). Null with none drawn.
 */
export function earthPointsLine(project: Project): string | null {
  const n = earthConnections(project);
  if (!n) return null;
  const points = project.pages.flatMap((pg) => pg.gaItems ?? []).reduce((a, it) => a + earthWays(project, it), 0);
  return `${n} earth connection${n === 1 ? "" : "s"} on the drawing; the layout's bars have ${points} way${points === 1 ? "" : "s"}`;
}

/**
 * A lamp's test terminal fed from a rail by name (v0.8 E142) whose rail isn't drawn anywhere: it has no number,
 * colour or feed (CK-82).
 */
function railFedChecks(project: Project): Finding[] {
  const drawn = new Set(project.pages.flatMap((pg) => pg.elements.filter((e) => isBar(e) && typeof e.params.dist === "string").map((e) => e.params.dist as string)));
  return railFedTests(project)
    .filter((f) => !drawn.has(f.dist.id))
    .map((f) => ({
      level: "warning" as const, group: "Supplies and loads",
      message: `${sheetName(f.page)}: ${displayTag(f.el, project) || "a lamp"}'s test feed is from ${f.dist.name}, which isn't drawn on any sheet: draw its rail somewhere, or wire the lamp`,
      pageId: f.page.id,
      ids: [f.el.id],
    }));
}

/**
 * The two ends of an analogue signal (v0.6 E41): where one plant's reading is wired straight to another's input, both must
 * be carried the one way (E797: a voltage into a current's input reads nothing). Said only when both say. To a channel it's
 * its module's device that says what it takes (`channelRefuses`). A wiring check, not a simulation.
 */
function signalChecks(project: Project, nets: Nets): Finding[] {
  type End = { item: PlantItem; pt: IoPoint; net: string };
  const ends: End[] = [];
  for (const item of project.plant) {
    for (const pt of item.points ?? []) {
      if (!pt.signal || !isAnalogueForm(pt.form)) continue;
      const pin = signalPins(pt).sig;
      if (!pin) continue;
      ends.push({ item, pt, net: nets.find(Nets.pin(item.id, pin)) });
    }
  }
  const out: Finding[] = [];
  for (const r of ends) {
    if (r.pt.form !== "analogue-in") continue;
    const d = ends.find((x) => x !== r && x.item !== r.item && x.pt.form === "analogue-out" && x.net === r.net && x.pt.signal !== r.pt.signal);
    if (!d) continue;
    const ids = [...viewsOf(project, r.item.id), ...viewsOf(project, d.item.id)].map((v) => v.el.id);
    out.push({
      level: "warning", group: "Wiring",
      message: `${pointName(project, r.item, r.pt)} takes a ${r.pt.signal!.toLowerCase()}; ${pointName(project, d.item, d.pt)}, wired to it, gives a ${d.pt.signal!.toLowerCase()}`,
      ids,
      ...(r.item.module ? (d.item.module ? {} : { design: { plant: d.item.id, point: d.pt.name } }) : { design: { plant: r.item.id, point: r.pt.name } }),
    });
  }
  return out;
}

/** Which of two lists of terminals' numbers the other hasn't, as said: *3 and 4*, *5–9 and 12*. */
const numbersOnly = (a: readonly string[], b: readonly string[]): string => {
  const ns = a.filter((t) => isWholeNumber(t) && !b.includes(t)).map(Number).sort((x, y) => x - y);
  return listed(runs(ns.map((n) => [n, String(n)] as const)).split(", ").filter(Boolean));
};
/**
 * A line with places of more than one size and nowhere to step down (v0.9 E928, CK-154): one a line, with what would do it.
 * By its name, with its number where another has the same name.
 */
function stepDownChecks(project: Project): Finding[] {
  const poles: Record<number, string> = { 1: "double pole", 3: "four pole" };
  return noStepDowns(project).map(({ line, sizes, breakers, page, at }) => {
    const name = line.tag !== undefined && !line.markWithName && project.distributions.some((d) => d !== line && d.name === line.name) ? `${line.name} ${line.tag}` : line.name;
    const more = [1, 3].flatMap((n) => {
      const tags = breakers.filter((b) => b.poles === n).map((b) => displayTag(b.el, project) || "its breaker");
      return tags.length ? [`${listed(tags.length > 3 ? [...tags.slice(0, 2), `${tags.length - 2} more`] : tags)} ${poles[n]}`] : [];
    });
    return {
      level: "warning", group: "Supplies and loads",
      message: `${name} goes from ${sizes[0]} to ${listed(sizes.slice(1))} with nowhere to step down: ${more.length ? `make ${listed(more)}, or ` : ""}put a terminal or a distribution block on ${name}`,
      pageId: page.id,
      ids: [at],
    };
  });
}

/** Names in a list as a finding says them: *A, B and C*. */
const listed = (names: string[]): string => (names.length < 2 ? (names[0] ?? "nothing") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);

/**
 * A controller's outputs against their limits (v0.8 E338, E339; turning R33 round for them, R50): a digital output
 * whose load, worked out from the drawing and the devices at its max (R35: running current, no inrush), is over its
 * most (CK-107); a transistor output switching an AC load (CK-108); a module's power output giving more than its
 * most to what's wired to it (CK-109). A load with no draw set counts as nothing, and says nothing for itself.
 * Nothing is worked out where no output has a kind or a most.
 */
function outputChecks(project: Project): Finding[] {
  const limited = project.plant.some((it) => it.module && (it.points ?? []).some((pt) => !!outputLimit(project, it, pt)?.maxA || !!outputLimit(project, it, pt)?.type));
  if (!limited) return [];
  const L = supplyLoads(project, circuitOf(project));
  const out: Finding[] = [];
  const at = (id: string) => {
    const m = /^plant:([^:]+):(.+)$/.exec(id);
    const item = m ? project.plant.find((x) => x.id === m[1]) : undefined;
    return item ? { ids: viewsOf(project, item.id).map((v) => v.el.id), design: { plant: item.id, point: m![2]! } } : { ids: [] };
  };
  const relay = "switch it through a relay (an interposing relay's coil on the output, its contact switching the load)";
  for (const d of L.devices) {
    if (!d.output) continue;
    const hi = highestPole(d.poles.worst);
    if (d.ratedA && !Number.isNaN(hi) && hi > d.ratedA + 1e-9) out.push({ level: "warning", group: "Supplies and loads", message: `${d.name} switches ${listed(d.output.feeds)}: ${ampsText(hi)} at most, over its ${ampsRating(d.ratedA)}: ${relay}`, ...at(d.id) });
    if (d.output.type === "transistor" && d.output.ac) out.push({ level: "warning", group: "Supplies and loads", message: `${d.name} is a transistor output, which switches DC only; it switches ${listed(d.output.feeds)} on AC`, ...at(d.id) });
  }
  for (const x of L.supplies) {
    if (!x.output) continue;
    const amps = x.volts ? x.worstVa / x.volts : Number.NaN;
    if (!Number.isNaN(amps) && amps > x.output.maxA + 1e-9) {
      out.push({
        level: "warning", group: "Supplies and loads",
        message: x.output.digital
          ? `${x.name} switches ${listed(x.output.feeds)}: ${ampsText(amps)} at most, over its ${ampsRating(x.output.maxA)}: ${relay}`
          : `${x.name} gives ${ampsText(amps)} at most to ${listed(x.output.feeds)}, over its ${ampsRating(x.output.maxA)}: feed them from the panel's own 24 V instead`,
        ...at(x.id),
      });
    }
    if (x.output.digital && x.output.type === "transistor" && x.output.ac) out.push({ level: "warning", group: "Supplies and loads", message: `${x.name} is a transistor output, which switches DC only; it switches ${listed(x.output.feeds)} on AC`, ...at(x.id) });
  }
  return out;
}

/**
 * Analogue signals leaving the panel (v0.8 E342): an analogue signal on a channel (E341's: an AO to a plant's analogue
 * input, a plant's analogue output to an AI) whose field cores, the wires from its plant's Signal and Return (or plant
 * common) to terminals, cross no cable screen (CK-110): a warning with no cable drawn over them, and only said where one's
 * drawn and not ticked *Screened*, as that's been decided (v0.9 E929); and a cable screen across field cores whose drain is wired but
 * lands on no terminal (CK-111), its drain belonging in the strip. A screen with neither end wired stays CK-6's. Only
 * analogue signals are judged; a field core is a wire between a terminal and a part outside the panel.
 */
function screenChecks(project: Project): Finding[] {
  const out: Finding[] = [];
  const cablesOn = new Map<string, { el: Element; cores: Set<string>; segs: Set<string> }[]>();
  const cables = (page: Page) => {
    let s = cablesOn.get(page.id);
    if (!s) {
      s = page.elements.filter((e) => e.symbol === "screen").map((el) => {
        const x = screenCrossings(page, el);
        return { el, cores: new Set(x.map((h) => h.conductor)), segs: new Set(x.map((h) => h.seg)) };
      });
      cablesOn.set(page.id, s);
    }
    return s;
  };
  const screens = (page: Page) => cables(page).filter((s) => s.el.params.screened === true);
  const termName = (el: Element) => `${el.params.strip ?? "X1"}:${displayTag(el, project)}`;
  for (const plant of project.plant) {
    if (plant.module) continue;
    for (const pt of plant.points ?? []) {
      if ((pt.form !== "analogue-in" && pt.form !== "analogue-out") || !pt.channel || !needsChannel(pt)) continue;
      const { sig, ret } = signalPins(pt);
      const pins = [sig, ...(ret ? [ret] : plantCommons(plant))].filter((t): t is string => !!t);
      /** Its cores in no cable, and those in one that has no screen. */
      const [bare, plain] = [new Map<string, string[]>(), new Map<string, string[]>()];
      for (const v of viewsOf(project, plant.id)) {
        if (v.el.zone !== "external") continue;
        const byId = new Map(v.page.elements.map((e) => [e.id, e]));
        for (const seg of v.page.segments) {
          const mine = seg.from[0] === v.el.id ? seg.from : seg.to[0] === v.el.id ? seg.to : null;
          if (!mine || !pins.includes(mine[1])) continue;
          const other = byId.get((mine === seg.from ? seg.to : seg.from)[0]);
          if (other?.symbol !== "terminal") continue;
          const over = cables(v.page).filter((s) => s.segs.has(seg.id));
          if (over.some((s) => s.el.params.screened === true)) continue;
          (over.length ? plain : bare).set(termName(other), [v.el.id, other.id]);
        }
      }
      const said = (level: Finding["level"], on: Map<string, string[]>, how: string) => {
        if (on.size) out.push({ level, group: "Wiring", message: `${pointName(project, plant, pt)}'s signal leaves the panel on ${[...on.keys()].join(", ")} ${how}`, ids: [...new Set([...on.values()].flat())], design: { plant: plant.id, point: pt.name } });
      };
      said("warning", bare, "with no screen");
      said("info", plain, "in a cable with no screen");
    }
  }
  for (const page of project.pages) {
    if (page.ga || page.boundaryY === null) continue;
    const byId = new Map(page.elements.map((e) => [e.id, e]));
    const field = (conductor: string) =>
      page.segments.some((s) => s.conductor === conductor && [byId.get(s.from[0]), byId.get(s.to[0])].some((e) => e?.zone === "external" && e.symbol !== "terminal") && [byId.get(s.from[0]), byId.get(s.to[0])].some((e) => e?.symbol === "terminal"));
    for (const { el, cores } of screens(page)) {
      if (![...cores].some(field)) continue;
      const drains = page.segments.filter((s) => s.from[0] === el.id || s.to[0] === el.id);
      if (!drains.length) continue;
      if (drains.some((s) => byId.get((s.from[0] === el.id ? s.to : s.from)[0])?.symbol === "terminal")) continue;
      const cable = typeof el.params.cable === "string" && el.params.cable.trim() ? ` (${el.params.cable.trim()})` : "";
      out.push({ level: "warning", group: "Wiring", message: `${sheetName(page)}: the screen${cable} at ${address(page, el.pos)} has its drain on no terminal: land it on a screen or earth terminal in the strip`, pageId: page.id, ids: [el.id, ...drains.map((s) => s.id)] });
    }
  }
  return out;
}

/** A sensor's kind as a finding says it (v0.8 E341): *an active voltage sensor*, *a loop-powered sensor*. */
function sensorWords(pt: IoPoint): string {
  switch (pt.sensor) {
    case "passive":
      return "a passive sensor";
    case "active-v":
      return "an active voltage sensor";
    case "active-i":
      return "an active current sensor";
    case "loop":
      return "a loop-powered sensor";
    default:
      return "a sensor";
  }
}

/**
 * Analogue wiring (v0.8 E340, E341), read from the conductors as they're worked out now, never from values: a point
 * on a channel its device doesn't take it on (CK-103, CK-104: its kind), an active sensor whose Supply reaches no
 * supply and a loop-powered one whose loop nothing powers (CK-105), and an analogue signal whose Return, or with none
 * its plant common, doesn't reach its channel's common (CK-106). A sensor's own reference is its loop, so a
 * loop-powered one isn't judged by the last.
 */
function analogueChecks(project: Project): Finding[] {
  type Pair = { plant: PlantItem; pt: IoPoint; module?: PlantItem; ch?: IoPoint };
  const pairs: Pair[] = [];
  for (const plant of project.plant) {
    if (plant.module) continue;
    for (const pt of plant.points ?? []) {
      if (pt.form !== "analogue-in" && pt.form !== "analogue-out" && !(pt.channel && needsChannel(pt))) continue;
      const module = pt.channel ? project.plant.find((x) => x.id === pt.channel!.module) : undefined;
      const ch = module?.points?.find((q) => q.name === pt.channel!.point);
      pairs.push({ plant, pt, ...(module && ch ? { module, ch } : {}) });
    }
  }
  if (!pairs.length) return [];
  const out: Finding[] = [];
  const idsOf = (...items: (PlantItem | undefined)[]) => items.flatMap((it) => (it ? viewsOf(project, it.id).map((v) => v.el.id) : []));
  // A channel that doesn't take what's on it (E340), or the sensor's kind (E341): it stays on, and this says so.
  for (const { plant, pt, module, ch } of pairs) {
    if (!module || !ch) continue;
    const no = channelRefuses(project, module, ch, pt);
    if (!no) continue;
    const message = no.kind
      ? `${pointName(project, plant, pt)} is ${sensorWords(pt)} on ${pointName(project, module, ch)}, which ${no.says}`
      : `${pointName(project, plant, pt)} is on ${pointName(project, module, ch)}, which ${no.says}`;
    out.push({ level: "warning", group: "Wiring", message, ids: idsOf(plant, module), design: { plant: plant.id, point: pt.name } });
  }
  const analogue = pairs.filter((x) => x.pt.form === "analogue-in" || x.pt.form === "analogue-out");
  if (!analogue.length) return out;
  const c = circuitOf(project);
  const fed = suppliedNodes(c);
  const join = new Map<string, string>();
  const find = (x: string): string => {
    let r = x;
    while (join.has(r) && join.get(r) !== r) r = join.get(r)!;
    return r;
  };
  for (const l of c.links) {
    const a = find(l.a);
    const b = find(l.b);
    if (a !== b) join.set(a, b);
  }
  const shown = (it: PlantItem, pins: string[]) => viewsOf(project, it.id).some((v) => String(v.el.params.show ?? "").split(",").some((t) => pins.includes(t)));
  for (const { plant, pt, module, ch } of analogue) {
    if (!shown(plant, pt.pins)) continue;
    const name = pointName(project, plant, pt);
    // Its power (v0.9 E62, rewording E341's): an active sensor is powered by its plant's power input, as its 0 V is the
    // plant common, so it warns only where that isn't powered; it has no Supply of its own (v0.9 E61). A loop-powered one
    // by its loop, from its channel where the channel's device powers the loop (nothing set: it may), or a supply wired
    // into the loop.
    if (pt.form === "analogue-out" && (pt.sensor === "active-v" || pt.sensor === "active-i")) {
      const power = (plant.points ?? []).filter((q) => q.form === "supply-in");
      const powered = power.some((q) => q.pins.some((t) => fed.has(pinNode(plant.id, t))));
      if (!powered)
        out.push({
          level: "warning", group: "Supplies and loads",
          message: `${name} is ${sensorWords(pt)}; ${power.length ? `its plant's ${power[0]!.name} isn't powered, and powers it` : "its plant has no power input to power it"}`,
          ids: idsOf(plant),
          design: { plant: plant.id, point: pt.name },
        });
    }
    if (pt.form === "analogue-out" && pt.sensor === "loop" && module && ch) {
      const caps = channelCaps(project, module, ch);
      const fromChannel = caps ? caps.loop : true;
      if (!fromChannel && !pt.pins.some((t) => fed.has(pinNode(plant.id, t))))
        out.push({
          level: "warning", group: "Supplies and loads",
          message: `${name} is ${sensorWords(pt)}; nothing powers its loop: ${pointName(project, module, ch)} doesn't, and no supply is wired into it`,
          ids: idsOf(plant, module),
          design: { plant: plant.id, point: pt.name },
        });
    }
    // Its reference (E341): its Return, or with none its plant common, reaching its channel's common or 0 V.
    if (!module || !ch || pt.sensor === "loop") continue;
    const ret = signalPins(pt).ret;
    const mine = ret ? [ret] : plantCommons(plant);
    const refs = channelRefs(module, ch);
    if (!refs.length) continue;
    const ends = new Set(refs.map((t) => find(pinNode(module.id, t))));
    if (mine.some((t) => ends.has(find(pinNode(plant.id, t))))) continue;
    out.push({
      level: "warning", group: "Wiring",
      message: mine.length
        ? `${name}'s signal has no reference: ${ret ? "its Return" : "its plant common"} doesn't reach ${pointName(project, module, ch)}'s common or 0 V`
        : `${name}'s signal has no reference: it has no Return or plant common to reach ${pointName(project, module, ch)}'s common or 0 V`,
      ids: idsOf(plant, module),
      design: { plant: plant.id, point: pt.name },
    });
  }
  return out;
}

export function designChecks(project: Project): Finding[] {
  const out: Finding[] = [];
  if (!usesDesign(project)) return out;
  const hasController = !!project.controllers?.length;
  // While no point is on a channel yet, those with none are one line (v0.9 E298), its *Suggest…* running it; once any
  // point is on one, they're listed one by one.
  const noneOnChannels = hasController && !project.plant.some((p) => !p.module && (p.points ?? []).some((q) => q.channel));
  let waiting = 0;
  // Plant not on a sheet yet, or not all of it: one line (v0.9 E929).
  let [toDraw, partly] = [0, 0];
  const undrawn: string[] = [];
  const nets = new Nets(project);
  const tagOf = (p: { tag: string; prefix?: string }) => plantLabel(p);
  /** The view a point is on, first of its plant's (E743). */
  const seenAt = (plant: PlantItem, point: IoPoint) => { const v = viewOfPoint(project, plant, point); return v ? [v.el.id] : viewsOf(project, plant.id).map((x) => x.el.id); };
  for (const plant of fieldPlant(project)) {
    // A panel device drawn below the boundary (v0.4.x T3).
    if (plant.inPanel) {
      for (const v of viewsOf(project, plant.id)) {
        if (v.page.boundaryY !== null && v.el.pos[1] > v.page.boundaryY)
          out.push({ level: "warning", group: "Plant and controller", message: `${tagOf(plant)} is in the panel but drawn below the boundary on sheet ${v.page.number}: move it above`, pageId: v.page.id, ids: [v.el.id], onSheet: true, design: { plant: plant.id } });
      }
    }
    if (!onNetworkOnly(plant)) {
      toDraw++;
      // Drawn in pieces, one of them on no sheet (E743); or its power on a sheet and its controls on none, or the other way round (v0.9 E221).
      const some = !drawnOn(project, plant.id).length ? undefined : inPieces(project, plant) && pointsLeft(project, plant).length ? pointsLeft(project, plant).map((q) => q.name).join(", ") : sectionLeft(project, plant) ? SECTION_NAMES[sectionLeft(project, plant)!] : "";
      if (some !== "") undrawn.push(some ? `${tagOf(plant)}'s ${some}` : tagOf(plant));
      if (some) partly++;
    }
    for (const point of plant.points ?? []) {
      // Its terminals gone, it's kept (v0.9 E292): said, so it's given some again or deleted in its set-up. A point just
      // made, with no form yet, is still being set up, and its steps say so.
      // A comms point may have none: an Ethernet port is no terminal.
      if (!point.pins.length && point.form !== "none" && point.form !== "comms")
        out.push({ level: "warning", group: "Plant and controller", message: `${pointName(project, plant, point)} has no terminals: give it some in its plant's Terminals, or delete it in its set-up`, ids: viewsOf(project, plant.id).map((v) => v.el.id), design: { plant: plant.id, point: point.name } });
      if (!needsChannel(point)) continue;
      if (!point.channel) {
        if (noneOnChannels) waiting++;
        else if (hasController) out.push({ level: "warning", group: "Plant and controller", message: `${pointName(project, plant, point)} goes to a channel and has none`, ids: [], design: { plant: plant.id, point: point.name } });
        continue;
      }
      const mod = project.plant.find((p) => p.id === point.channel!.module);
      const ch = mod?.points?.find((q) => q.name === point.channel!.point);
      // On a module's point that isn't a channel (v0.9 E294): its *24V out*, a power or comms point.
      if (mod && ch && !channelTypes(mod, ch).length) {
        out.push({ level: "error", group: "Plant and controller", message: `${tagOf(plant)} ${point.name} is on ${ch.name}, which isn't a channel`, ids: [], design: { plant: plant.id, point: point.name } });
        continue;
      }
      const w = wiringOf(project, plant, point, nets);
      const on = mod && ch ? pointName(project, mod, ch) : `${tagOf(mod ?? { tag: "", prefix: "A" })}:${point.channel.point}`;
      if (w.kind === "unwired") {
        // The one line for it, saying where it goes (E808, asked 30 Dec 2026, 21:29: "this first check entry, makes the second redundant?").
        out.push({
          level: "warning", group: "Plant and controller",
          message: `${isInputForm(point.form) ? "Input" : "Output"} ${pointName(project, plant, point)} isn't wired to anything yet: its channel is ${on}`,
          ids: seenAt(plant, point),
          onSheet: true,
          design: { plant: plant.id, point: point.name },
        });
      } else if (w.kind === "not" || w.kind === "held") {
        // On a channel that never works it, or only holds it off: which one does, and a press that puts it there (v0.9 E927).
        const { said, put } = wrongChannel(project, plant, point, w);
        out.push({
          level: "warning", group: "Plant and controller",
          message: said,
          ids: seenAt(plant, point),
          onSheet: true,
          design: { plant: plant.id, point: point.name },
          ...(put ? { put } : {}),
          confirm: { plant: plant.id, point: point.name },
        });
      } else if (w.kind === "unsaid") {
        // What can't be told isn't told as wrong: what's needed to tell it is (v0.9 E927).
        out.push({
          level: "warning", group: "Plant and controller",
          message: `${pointName(project, plant, point)} can't be followed to its channel ${on}: ${w.whose} terminals don't say what each does`,
          ids: seenAt(plant, point),
          onSheet: true,
          design: { plant: plant.id, point: point.name },
          confirm: { plant: plant.id, point: point.name },
        });
      } else if (w.kind === "half") {
        // Its signal's wired and its other wire isn't, so it can never come on (v0.9 E249).
        out.push({
          level: "warning", group: "Wiring",
          message: `${tagOf(plant)} ${point.name}'s ${w.missing}`,
          ids: seenAt(plant, point),
          onSheet: true,
          design: { plant: plant.id, point: point.name },
          confirm: { plant: plant.id, point: point.name },
        });
      } else if (w.kind === "confirmed") {
        // Kept as a record of what was checked by hand (v0.8 E57), so it can be verified or put back.
        out.push({
          level: "info", group: "Plant and controller",
          message: `${pointName(project, plant, point)} to ${on}: confirmed by hand`,
          ids: seenAt(plant, point),
          onSheet: true,
          design: { plant: plant.id, point: point.name },
          unconfirm: { plant: plant.id, point: point.name },
        });
      }
    }
  }
  // Design follows Draft on networks (v0.9 E376, CK-36): what the wiring puts on a network is on it, and what Design adds
  // waits till it's wired. The one thing left to say: a device wired to one network and put on another in Design.
  const wired = wiredOn(project);
  for (const d of project.plant) {
    const on = wired.get(d.id);
    if (!on || !d.network || d.network === on) continue;
    const a = project.networks?.find((x) => x.id === on);
    const b = project.networks?.find((x) => x.id === d.network);
    if (!a || !b) continue;
    out.push({ level: "warning", group: "Network", message: `${tagOf(d)} is wired on ${a.name} from ${portName(project, a)}, and put on ${b.name} in Design`, ids: viewsOf(project, d.id).map((v) => v.el.id), design: { plant: d.id } });
  }
  // A plant on a network that talks another protocol (v0.6 E41); Other compares by what's typed.
  for (const plant of project.plant) {
    const n = plant.network ? project.networks?.find((x) => x.id === plant.network) : undefined;
    if (!n || !plant.protocol || !n.protocol || plant.protocol.trim().toLowerCase() === n.protocol.trim().toLowerCase()) continue;
    out.push({ level: "warning", group: "Network", message: `${tagOf(plant)} talks ${plant.protocol}; it's on ${n.name}, ${n.protocol}`, ids: viewsOf(project, plant.id).map((v) => v.el.id), design: { plant: plant.id } });
  }
  // The network side's own (v0.7 E22): its addresses' and settings' findings went with v0.9 E678 (R58).
  const devices = project.devices ?? [];
  for (const f of networkSideChecks(project, (it) => devices.find((d) => d.id === it.device)?.comms))
    out.push({ level: f.level, group: "Network", message: f.message, ids: f.plant.flatMap((id) => viewsOf(project, id).map((v) => v.el.id)), ...(f.plant[0] ? { design: { plant: f.plant[0] } } : {}) });
  // Ports bridged where they can't be, and a LAN off one that is (v0.9 E677 B), as the LAN's bucket says them.
  for (const net of project.networks ?? [])
    if (net.kind === "lan")
      for (const b of lanTree(project, net).bridging) out.push({ level: "warning", group: "Network", message: b.message, ids: viewsOf(project, b.item.id).map((v) => v.el.id), design: { plant: b.item.id } });
  // Wired on the sheets in a way that can't be right (E773): a patch point's two ports on one box, a bus's cores crossed.
  for (const net of project.networks ?? [])
    for (const [id, a] of againstSheets(project, net)) {
      if (a.level !== "wrong") continue;
      const it = project.plant.find((p) => p.id === id);
      const set = it ? undefined : (net.sets ?? []).find((s) => s.id === id);
      const views = it ? viewsOf(project, id).map((v) => v.el.id) : project.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "run" && String(e.params.run).startsWith(`${net.id}#`)).map((e) => e.id));
      out.push({ level: "error", group: "Network", message: `${net.name}: ${it ? netName(project, it) : `${set?.count ?? ""} × ${set ? setWhat(set) : "device"}`}: ${a.says}`, ids: views, ...(it ? { design: { plant: id } } : {}) });
    }
  if (undrawn.length) out.push({ level: "warning", group: "Plant and controller", key: "undrawn", message: `${undrawn.length} of ${toDraw} plant ${undrawn.length === 1 ? "isn't" : "aren't"} ${partly === undrawn.length ? "all " : ""}drawn yet${partly && partly < undrawn.length ? `, ${partly} of them only in part` : ""} (${firstFew(undrawn)})`, ids: [], opens: "todraw" });
  if (waiting) out.push({ level: "warning", group: "Plant and controller", key: "no-channels", message: `${waiting} point${waiting === 1 ? " has" : "s have"} no channel yet`, ids: [], suggest: true });
  // *Spare IO wanted* (v0.9 E317, CK-137): a kind of channel whose spare falls below the share the job asks for.
  const wanted = spareWanted(project);
  if (hasController && wanted !== undefined)
    for (const s of spareShares(project))
      if (s.below)
        out.push({ level: "warning", group: "Plant and controller", message: `Spare ${s.type} is ${s.spare} of ${s.have}, ${s.share} %: below the ${wanted} % of spare IO wanted`, ids: [] });
  out.push(...signalChecks(project, nets));
  out.push(...keptChecks(project));
  // Each of these is of how it's wired: it's looked at and put right on its sheet.
  for (const f of [...analogueChecks(project), ...outputChecks(project), ...screenChecks(project)]) out.push(f.ids.length ? { ...f, onSheet: true } : f);
  // Equipment drawn below the panel boundary is field plant: it should be in the table (principle 1).
  const field = project.pages.flatMap((page) => (page.ga ? [] : page.elements.flatMap((el): Open[] => (el.zone === "external" && !NOT_EQUIPMENT.has(el.symbol) && benchOf(el) === "draft" ? [{ id: el.id, page, said: displayTag(el, project) || elementName(project, el) }] : []))));
  out.push(...counted("Plant and controller", "field-parts", field, (n, names) => `${n === 1 ? "A part drawn in the field isn't" : `${n} parts drawn in the field aren't`} plant in Design's table (${names})`));
  return out;
}

/**
 * A value typed in the plant grid that isn't right, kept as typed and flagged (v0.9 E419, CK-146): one a value, with
 * what's wrong and what's meant; *Show* goes to its plant.
 */
function keptChecks(project: Project): Finding[] {
  return keptValues(project).map((k) => {
    const col = PLANT_COLS.find((c) => c.key === k.col)?.label ?? k.col;
    const who = k.point ? pointName(project, k.plant, k.point) : plantLabel(k.plant);
    return {
      level: "warning" as const, group: "Plant and controller",
      message: `${who}: ${col} "${k.typed}" kept as typed in the plant grid: ${k.says}${k.meant ? `. You may want ${meantWord(k.typed, k.meant)}` : ""}`,
      ids: viewsOf(project, k.plant.id).map((v) => v.el.id),
      design: { plant: k.plant.id, ...(k.point ? { point: k.point.name } : {}) },
    };
  });
}

/**
 * Label plates (v0.8 E23): on a door front, a device on a plate (its middle on it) whose cut-out runs off the plate's
 * edge, or over one of its fixing holes or its symbol (CK-91); inside the door, a plate over a door device's cut-out
 * (CK-92), with *Show* to the plate; a plate on a door back set to holes, which it doesn't take (CK-93). Nothing moves.
 */
export function plateChecks(project: Project, page: Page): Finding[] {
  const out: Finding[] = [];
  const view = page.ga?.view;
  const plates = (page.gaItems ?? []).filter((x) => x.kind === "label");
  if (!plates.length) return out;
  const tagOfPlate = (pl: GaItem) => plateTag(pl);
  // A plate too small for its words (v0.8 E312, CK-94): judged at their engraved height on the room left inside its
  // holes and past its symbol, so it isn't missed looking the export over. A legend plate is made to fit: never here.
  for (const pl of plates) {
    const back = view === "door-back";
    const words = (resolveFields(pl.text || "LABEL", project) || "LABEL").split("\n");
    const sizes = plateLineSizes(pl, words.length);
    const tb = plateTextBox(pl, back);
    const f = plateFixing(pl, back);
    const d = pl.holeMm && pl.holeMm > 0 ? pl.holeMm : PLATE_HOLE_MM;
    const clear = f === "adhesive" ? 0 : 2.5 * d;
    const left = Math.max(tb.x, clear);
    const room = { w: pl.w - clear - left, h: pl.h };
    // Wrapped at their spaces first (v0.8 E373), as they're drawn and made: only what still won't fit is said, with
    // what it needs and what would fit.
    // Split, its blank line isn't engraved (v0.9 E287).
    const big = plateFitNote(fitPlateWords(pl, words, plateRoom(pl, back), textWidth), sizes[0]!, pl);
    if (big) out.push({ level: "warning", group: "Panel", message: `${sheetName(page)}: ${tagOfPlate(pl)}'s words are too big for its plate: ${big.replace(/^Too big for the plate: /, "")}`, pageId: page.id, ids: [pl.id] });
    void room;
  }
  const overlaps = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) => a.x < b.x + b.w - 0.01 && a.x + a.w > b.x + 0.01 && a.y < b.y + b.h - 0.01 && a.y + a.h > b.y + 0.01;
  if (view === "door-front") {
    for (const pl of plates) {
      const holes = plateHoles(pl, false);
      const sb = symbolBox(pl, false);
      for (const it of page.gaItems ?? []) {
        if (it.kind !== "device") continue;
        const at = doorHoleCentre(it);
        if (at[0] < pl.x || at[0] > pl.x + pl.w || at[1] < pl.y || at[1] > pl.y + pl.h) continue;
        const cut = doorCutout(project, it);
        if (!cut) continue;
        const cb = cutoutBox(cut, at);
        const who = gaItemName(project, it) || "a device";
        if (cb.x < pl.x - 0.01 || cb.y < pl.y - 0.01 || cb.x + cb.w > pl.x + pl.w + 0.01 || cb.y + cb.h > pl.y + pl.h + 0.01)
          out.push({ level: "warning", group: "Panel", message: `${sheetName(page)}: ${who}'s cut-out runs off ${tagOfPlate(pl)}'s edge`, pageId: page.id, ids: [it.id, pl.id] });
        else if (holes.at.some((q) => overlaps(cb, { x: pl.x + q[0] - holes.d / 2, y: pl.y + q[1] - holes.d / 2, w: holes.d, h: holes.d })))
          out.push({ level: "warning", group: "Panel", message: `${sheetName(page)}: ${who}'s cut-out is over one of ${tagOfPlate(pl)}'s fixing holes`, pageId: page.id, ids: [it.id, pl.id] });
        else if (sb && overlaps(cb, { x: pl.x + sb.x, y: pl.y + sb.y, w: sb.size, h: sb.size }))
          out.push({ level: "warning", group: "Panel", message: `${sheetName(page)}: ${who}'s cut-out is over ${tagOfPlate(pl)}'s symbol`, pageId: page.id, ids: [it.id, pl.id] });
      }
    }
  }
  if (view === "door-back") {
    // The door's own devices, seen from inside (mirrored), as the sheet draws them.
    const front = drawnGaItems(project, page).filter((d) => d.back && d.it.kind === "device");
    for (const pl of plates) {
      if (pl.fixing === "4") out.push({ level: "info", group: "Panel", message: `${sheetName(page)}: ${tagOfPlate(pl)} is set to 4 holes, but inside the door a plate is adhesive: its fixings would show on the front`, pageId: page.id, ids: [pl.id] });
      for (const d of front) {
        const cut = doorCutout(project, d.it);
        const cb = cut ? cutoutBox(cut, doorHoleCentre(d.it)) : null;
        if (cb && overlaps(cb, pl)) out.push({ level: "warning", group: "Panel", message: `${sheetName(page)}: ${tagOfPlate(pl)}, inside the door, is over ${gaItemName(project, d.it) || "a door device"}'s cut-out`, pageId: page.id, ids: [pl.id] });
      }
    }
  }
  return out;
}
