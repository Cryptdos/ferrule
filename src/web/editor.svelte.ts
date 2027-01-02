/**
 * Editor state: the open project, current page, selection, tool, undo
 * history and autosave. All model changes go through `apply`, which calls
 * the core operations, records an undo step and schedules a save.
 */
import { syncSetBlocks } from "../core/runs";
import { capitalTags, capitalTagsSaid, type CapitalTags } from "../core/tagform";
import type { Asset, Project } from "../core/model";
import type { Shot } from "../core/shots";
import { settleProject } from "../core/elementindex";
import { type PanelView, inView } from "../core/panelview";
import { OpError, ensurePanel, lengthAsLaid, settleWires, titleModuleViews } from "../core/ops";
import { routePage } from "../core/routing";
import { routesStale } from "../core/wires";
import { syncDetailFrames, syncDoorDevices } from "../core/ga";
import { newStripStart, syncStripNumbers } from "../core/strips";
import { railToLayOn, stripLines } from "../core/termtable";
import { takeKept } from "../core/plantgrid";
import { benchOf } from "../core/symbols";
import { checkProject, findingKey, renamedFindings, type Finding } from "../core/checks";
import { api, ConflictError, NotRunningError } from "./api";
import { dropOn, findLeaf, leaves, removeLeaf, roomiest, setContent, sheetLeaf, splitLeaf, tileId, type DropZone, type TileNode } from "./tiles";
import { LogicHere } from "./logichere.svelte";
import type { Lit } from "../core/logicwires";
import { getAvoid } from "./avoid";
import { Steps } from "./steps";
import { newView3d, type View3d } from "./view3d";

export type Tool = "select" | "place" | "wire" | "section" | "cloud" | "polygon" | "stamp" | "ga-rail" | "ga-trunking" | "ga-dim" | "ga-label" | "ga-detail" | "ga-device" | "ga-pan" | "ga-earthbar" | "shot";
export type SaveState = "saved" | "pending" | "saving" | "error";
/** A part, a controller's modules or a detail picked up to place on a layout. */
export type GaPlace = { refs: string[]; part?: "handle"; modules?: { id: string; w: number; h: number }[]; detail?: string; /** A view of a whole surface (v0.9 E535). */ surface?: string; zoom?: number; turned?: true; w: number; h: number; label: string };

const HISTORY_LIMIT = 200;
const SAVE_DELAY_MS = 600;
/** How long after a save that failed it's tried again (v0.9 E831). */
const SAVE_AGAIN_MS = 4000;
/** How long editing has to pause before Check is worked out again (v0.6 E31). */
const CHECK_DELAY_MS = 700;
/** How long a toast that goes by itself shows (v0.8 E240): its time bar runs down over it. */
export const TOAST_MS = 6000;

/** What's picked in one of Design's views (v0.8 E349: each keeps its own). */
export type DesignPick = { plant: string[]; point?: string; system?: string; controller?: string; slot?: number; row?: string; device?: string; libDevice?: string };
export type DesignPickView = "plant" | "parts" | "controller" | "network";

export class Editor {
  /**
   * The open project (v0.8 E234): held plain and replaced whole by every change, never changed in place, so what's
   * worked out from it (a sheet's labels, its earth wires) is kept for it, and it's written out once an edit.
   */
  #project: Project = $state.raw()!;
  /** The project as written to its file: worked out once, for the undo list, the save and Check alike. */
  #json: string | null = null;
  get project(): Project {
    return this.#project;
  }
  set project(p: Project) {
    settleProject(p);
    this.#json = null;
    this.#project = p;
  }
  /** The project written out: once for each project held. */
  projectJson(): string {
    return (this.#json ??= JSON.stringify(this.#project));
  }
  /** Change the project by a copy with something changed, outside the undo list (a pin, a sheet seen). */
  private replaceProject(change: (p: Project) => void): void {
    const p: Project = JSON.parse(this.projectJson());
    change(p);
    this.project = p;
  }
  /** The sheet being worked on: the active sheet tile's (design-v0.3 §7). */
  pageId: string = $state("");
  /** The main area's tiles. Not saved: a project opens with one sheet tile. */
  tiles: TileNode = $state(sheetLeaf(""));
  /** The sheet tile last clicked: the browser, Properties, the sheet list and the tools work on it. */
  activeTile: string = $state("");
  /** Windows open, by name: floating, or in a tile when a tile shows them. */
  open: Record<string, boolean> = $state({});
  /** The 3D view's slider and its door (v0.9 E129): for the session, kept as it goes into a tile and out. */
  view3d: View3d = $state(newView3d());
  /** Selected element ids on the current page. */
  selection: string[] = $state([]);
  /** The selection as a box last picked it: while it's unchanged, it has no first item to align to. */
  boxPicked: string[] = $state([]);
  get pickedByBox(): boolean {
    return this.boxPicked.length > 0 && this.boxPicked.length === this.selection.length && this.boxPicked.every((id, i) => this.selection[i] === id);
  }
  tool: Tool = $state("select");
  /** A picture of the 3D view held for the box drawn for it on a Layout sheet (v0.9 E159): its tool is *shot*. */
  shot: { asset: Asset; shot: Shot; placed?: () => void } | null = $state.raw(null);
  /** Workbench: Design (what the panel has, design-v0.4), drafting the electrics, annotating, or the panel's layout (GA). */
  mode: "design" | "draft" | "annotate" | "ga" = $state("draft");
  /** Simulate on (v0.9 E204): a layer over the workbenches, not one of them, so one simulation runs whichever is open. */
  simulating = $state(false);
  /** A sheet or the panel live (v0.9 E204): worked by clicking, nothing on it edited. Design is edited as ever. */
  get live(): boolean {
    return this.simulating && this.mode !== "design";
  }
  /**
   * Which of Design's views is showing (v0.8 E348, turning E265 round: *Equipment*, *Parts*, *Controller* and
   * *Network*, the bar's tabs; Parts was a tab of Equipment's list).
   */
  designView: "equipment" | "parts" | "controller" | "network" = $state("equipment");
  /** What the Devices window has picked (v0.8 E246, E266): its own, so opening it never moves Design. */
  devicePick: { device?: string; libDevice?: string } = $state({});
  /**
   * What's picked in Design, **each view its own** (v0.8 E349): Equipment's *Plant* its plant (ids, in the order
   * picked), a point of the first, a system by name; *Parts* a row (its key) or a device by itself; Controller a
   * module (or a channel), the controller itself or a spare slot; Network what its *Show* sends. Picking in one
   * never changes another's; going back to a view finds what it had.
   */
  designPicks: Record<DesignPickView, DesignPick> = $state({ plant: { plant: [] }, parts: { plant: [] }, controller: { plant: [] }, network: { plant: [] } });
  /** The view whose pick `designPick` is: Equipment's list, or Controller or Network. */
  get designPickView(): DesignPickView {
    return this.designView === "equipment" ? "plant" : this.designView;
  }
  /** The pick of the view showing. Set a view (and Equipment's list) first, then this, to send it something. */
  get designPick(): DesignPick {
    return this.designPicks[this.designPickView];
  }
  set designPick(v: DesignPick) {
    this.designPicks[this.designPickView] = v;
  }
  /** The network picked in Design's Network view (its id). Not saved. */
  networkPick: string = $state("");
  /** A plant's row on its network (v0.9 E368), lit and scrolled to by *Go to network*. Not saved. */
  networkRow: string = $state("");
  /** *Go to network* (v0.9 E368): Design's Network view, on the network a plant is on, its row picked. */
  goToNetwork(plantId: string, netId: string): void {
    this.mode = "design";
    this.designView = "network";
    this.networkPick = netId;
    this.networkRow = plantId;
  }
  /** A piece of network equipment for the Network view to pick (v0.9 E676), as it opens. Not saved. */
  networkEquip: string = $state("");
  /**
   * A plant item in Design, picked where it's set up: a module in Controller, network equipment in Network (v0.9 E676;
   * it isn't on Equipment's grid, E705 and E792), any other in Equipment, a point of its own with it.
   */
  goToPlant(id: string, point = ""): void {
    const item = this.project.plant.find((p) => p.id === id);
    this.mode = "design";
    if (item?.equipment) return void ((this.designView = "network"), (this.networkEquip = id));
    this.designView = item?.module ? "controller" : "equipment";
    this.designPick = { plant: [id], ...(point ? { point } : {}) };
  }
  /**
   * A plant being set up (v0.8 E348, *New plant*): where it's to go, and, once *Start from* is answered, the plant made
   * for it. The list leaves it out until *Done*; ✕ throws it away. Not saved.
   */
  newPlant: { system: string; after?: string; id?: string; from?: "blank" | "template" | "import" | "copy"; said?: string } | null = $state(null);
  /** Rows ticked in the Devices view (their keys), for *Set picked to…*. Not saved. */
  deviceTicks: string[] = $state([]);
  /** To draw folded away while a view picked from it is placed (v0.8 E280): back once it's placed or the placing ends. */
  todrawAway = $state(false);
  /** Supplies opened at one, or at *New supply* for a part that's to have it (E777, ruled 30 Dec 2026, 16:51). */
  suppliesAt: { id?: string; add?: true; give?: { page: string; el: string } } | null = $state(null);
  openSupplies(at: { id?: string; add?: true; give?: { page: string; el: string } }): void {
    this.suppliesAt = at;
    this.openWindow("distribution");
  }
  /**
   * Go to a thing in Design's Equipment (v0.5 A70, v0.8 E265): a part's line in *Parts*, where its device is picked; a
   * plant item's in *Plant*. From Layout, or a plant's or module's Properties.
   */
  showDevice(key: string): void {
    this.tool = "select";
    this.placeSymbol = null;
    this.gaPlace = null;
    this.selection = [];
    this.mode = "design";
    const [kind, ...rest] = key.split(":");
    if (kind === "plant") return this.goToPlant(rest.join(":"));
    this.designView = "parts";
    this.designPick = { plant: [], ...(key ? { row: key } : {}) };
  }
  /**
   * Go to a part's device (v0.8 E134): *Devices…* on the Project tab with it picked, to edit it there. It opens the
   * window alone (v0.8 E246): Design, and whatever's open, stays where it is.
   */
  goToDevice(id: string): void {
    this.devicePick = { device: id };
    this.openWindow("devices");
  }
  /** The Devices window on a library device, its Library tab (v0.9 E525: Parts' ↗ on a library device offered). */
  goToLibraryDevice(id: string): void {
    this.devicePick = { libDevice: id };
    this.openWindow("devices");
  }
  /** A device just made (v0.9 E225), whose name is to be typed over: taken by its page as it opens. Not saved. */
  deviceToName: string = $state("");
  /** Open the Devices window on a device just made, its name ready to type over (v0.9 E225). */
  nameDevice(id: string): void {
    this.deviceToName = id;
    this.goToDevice(id);
  }
  /**
   * The Devices window opened where you are (v0.8 E164: over Simulate), on some of the project's devices: sorted to
   * the top of the Project tab, the first picked and scrolled to, ready to type in (E160, E162).
   */
  openDevices(ids: string[]): void {
    this.devicesFirst = ids;
    this.devicePick = ids.length ? { device: ids[0]! } : {};
    this.openWindow("devices");
  }
  /** *Place parts…* from anywhere (v0.9 E593): Panel opened on its first surface, with the window that places them. */
  placeParts(): void {
    const surface = this.project.pages.find((p) => p.surface && p.ga);
    if (!surface) return this.flash("There's no panel yet: set one up in Panel");
    this.setPage(surface.id);
    this.mode = "ga";
    this.tool = "select";
    this.placeSymbol = null;
    this.gaPlace = null;
    this.selection = [];
    this.openWindow("place");
  }
  /** A plant whose panel is to open (v0.8 E348: Check's *Show*), taken by Equipment. Not saved. */
  setUpAsk: string = $state("");
  /**
   * The plant *Duplicate ×n…* copies where it's opened from one row of several picked (v0.9 E385, the row's ···);
   * empty, the pick. Not saved.
   */
  duplicateOf: string[] = $state([]);
  /** A set whose tags the Duplicate window makes (v0.9 E671, from its *Ranges…*): no plant copied. */
  duplicateSet: { net: string; id: string } | null = $state(null);
  /** The finding Check's *Show* came from (v0.8 E348), over the view with *Back to Check* until it's dismissed. */
  checkBack: { message: string; level: string } | null = $state(null);
  /** Devices the Devices window lists first (v0.8 E164), until it's closed. */
  devicesFirst: string[] = $state([]);
  /** The tab *Characters and fields* is to open on (v0.9 E781: *Find a part…* sends you to its *Symbols*), taken by it. */
  charsTab: "chars" | "fields" | "symbols" | null = $state(null);
  /** The plant or module the Terminals window shows (A67). */
  terminalsAsk = $state("");
  /** Edits refused so far (v0.8 E32): a field whose change is refused goes back (`refused.ts`). Not state: nothing draws from it. */
  refusals = 0;
  /** Open the Terminals window on a plant item or module (A67). */
  openTerminals(id: string): void {
    this.terminalsAsk = id;
  }
  /**
   * The *Terminals* window's rail and strip (v0.9 E400): opened from Panel's *Terminals…* or a rail's in Properties, on
   * one of its strips (by name; "" for the first); with `lay`, that strip's to be laid there. None, it's on the list of
   * every strip (v0.9 E919). Not saved.
   */
  stripsOn: { page: string; rail: string; strip: string; lay?: boolean } | null = $state(null);
  /**
   * Open the Terminals window (v0.9 E400) on a rail, at one of its strips. By a strip's name alone (a terminal's, in Draft
   * or Schedules) it's on the rail the strip's on, and one on none has *Lay a strip here…* open for it on a rail with room
   * (v0.9 E919; a rail to be picked first before, for a strip on one too).
   */
  openStrips(page: string, rail: string, strip = ""): void {
    const line = !rail && strip ? stripLines(this.project).find((x) => x.strip === strip) : undefined;
    const on = line?.at ?? (line ? railToLayOn(this.project, lengthAsLaid(this.project, strip, newStripStart(this.project, strip))) : null);
    this.stripsOn = on ? { ...on, strip, ...(line!.at ? {} : { lay: true }) } : { page, rail, strip };
    this.open.strips = true;
  }
  /**
   * A rail the 3D view is framed on (v0.9 E403: the Terminals window's *3D…*), the rest of the panel faint, and the
   * piece picked there. Null, the whole panel as it was. Not saved.
   */
  view3dFocus: { page: string; rail: string; strip: string; piece: string } | null = $state(null);
  placeSymbol: string | null = $state(null);
  /** A section template waiting to be stamped where you click. */
  stamp: { templateId: string; plant: import("../core/templates").PlantMapping; size: [number, number]; name: string } | null =
    $state(null);
  /** Extra settings for the symbol being placed (e.g. which plant item a view shows). */
  placeParams: Record<string, string | number | boolean> = $state({});
  /** The points of its plant the view being placed draws (E743); null, all that's left. */
  placePoints: readonly string[] | null = null;
  /** Once a view's placed, what goes next: To draw's *One after another* (E744). */
  afterPlaced: (() => void) | null = null;
  /** The part being placed, turned and flipped with R and F before it's placed (35). */
  placeRot: 0 | 90 | 180 | 270 = $state(0);
  /** Colour check: every wire and busbar drawn in its core colour (v0.2.1 note 31). */
  colourCheck: boolean = $state(false);
  /**
   * *Names* on a layout (v0.8 E381): each device reads its part's label (or its legend) in place of its tag. The
   * screen's alone, as colour check is; print and PDF are with tags, always. Kept for the project on this computer.
   */
  gaNames: boolean = $state(false);
  /** Simulate's load figures, in amps or VA (v0.8 E103): the viewer's, not the drawing's. Starts on amps. */
  simUnit: "A" | "VA" = $state("A");
  /** What load figures print on the sheet in Simulate (v0.8 E113): the viewer's, kept while the project is open. */
  simFigures: import("../core/supplyload").FigureShow = $state("all");
  saveState: SaveState = $state("saved");
  /** When the project was last saved (v0.8 E289: the bottom bar says it), or none yet this session. */
  savedAt: number | null = $state(null);
  /**
   * The bottom bar's left side and where the pointer is (v0.8 E289), from the active tile's canvas: what's hovered or the
   * tool in use and its keys, read from the one table of keys (E207); the pointer's place; the zoom.
   */
  /** The pointer's over the 3D view (v0.9 E372): the footer holds its controls. */
  over3d = $state(false);
  bar: { title: string; rows: { id: string; key: string; does: string; lit: boolean }[]; place: string; zoom: string } | null = $state(null);
  message: string = $state("");
  /** A question with named answers, each its own change (v0.6 E4's colour pop-up). */
  ask: { text: string; answers: { label: string; run: () => void }[] } | null = $state(null);
  /** After a stamp (v0.4.x T6): contacts that kept their coil outside it, and arrows (or contacts) to link again. */
  stampLinks: { kept: { contact: string; coil: string }[]; relink: string[] } | null = $state(null);
  /** A schematic device (or terminal strip) being placed on a GA sheet. */
  /** The width a new run of trunking starts at: the one last used (v0.8 E190). */
  trunkingWidth = $state(40);
  /** And the depth (v0.9 E934): the one last set, none where it was cleared; before either, the panel's last run's. */
  trunkingDepth: number | null | undefined = $state(undefined);
  gaPlace: GaPlace | null = $state(null);
  /** What's been cut on a sheet and not pasted yet (v0.9 E756): drawn faint where it stands. */
  cut: { page: string; ids: ReadonlySet<string> } | null = $state.raw(null);
  /** What Ctrl and a click picks up next as it places (v0.8 E179): the next row of *Place parts* as it's shown, kept by
   *  the window while it's open; none at the end of the list or with the window closed. */
  placeNext: GaPlace | null = $state(null);
  /** A view or a detail dragged from *Place views and details* (v0.9 E535): dropped on a layout sheet, its frame's put there. */
  placeDrag: GaPlace | null = $state(null);
  /** The devices last placed on a layout sheet, in order (v0.8 E196, E197): what the next is offered against. */
  placedTrail: { pageId: string; ids: string[] } = $state({ pageId: "", ids: [] });
  /** How the Dimension tool measures: the gaps along a run, or each distance from the first point. */
  gaDimStyle: "chain" | "baseline" = $state("chain");
  /** Sheet settings open in the floating properties box (nothing need be selected). */
  sheetSettings: boolean = $state(false);
  /** Counts asks to see Properties (v0.9 E97: a double-click on a part in Layout): its box unfolds where it was folded away. */
  propsAsk = $state(0);
  /** The sheets' one view (v0.9 E215) and the panel's canvas's, by tile (v0.9 E120): its centre (mm) and its scale, and whether
   *  the whole of it was in view in a tile that size, px (v0.9 E202). For this session only. */
  views = new Map<string, { cx: number; cy: number; mmPerPx: number; w: number; h: number; whole: boolean }>();
  /** An element just jumped to (goTo): ringed until the selection moves on. */
  highlight: string | null = $state(null);
  /** It's only being shown, by a window beside the sheet (v0.9 E863): ringed with nothing picked, so Properties stay shut, until something is or the sheet's pressed. */
  shownOnly = $state(false);
  /** What the *Logic* window has on the sheet (v0.9 E863). */
  readonly logic = new LogicHere();
  /** A part ringed while its row in Simulate's panel is hovered (v0.8 E113): the view doesn't move. */
  hoverRing: string | null = $state(null);
  /**
   * Where Simulate's panel was left (v0.8 E113): its tab, *This sheet* or *All sheets*, the search, the sort,
   * what's folded and each tab's scroll. Kept while the project is open, not in the file.
   */
  simPanel: { tab: "pinned" | "operate" | "watch" | "power"; scope: "this" | "all"; q: string; sort: "drawn" | "name" | "changed"; folded: string[]; scroll: Record<string, number>; more: boolean } = $state({
    tab: "operate",
    scope: "this",
    q: "",
    sort: "drawn",
    folded: [],
    scroll: {},
    more: false,
  });
  /** Bumped by goTo so the canvas scrolls the highlighted element into view. */
  focusRequest = $state(0);
  /**
   * Linking a link arrow (Link… in its properties): the next click on an
   * arrow, on any sheet, pairs it with this one; or, for "new", drops a
   * paired destination where you click. Esc cancels.
   */
  linking: { from: string; address: string } | null = $state(null);

  private undoStack = new Steps();
  private redoStack = new Steps();
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private saving: Promise<void> | null = null;
  canUndo = $state(false);
  canRedo = $state(false);

  /** Version of the project file we last loaded or saved. */
  private version = "";
  private events: EventSource | null = null;
  /** A change seen while a save was in flight, to check once it lands. */
  private remoteSeen: string | null = null;

  /** The project's file name, without `.ferrule` (v0.5 A17): what the project is known by. */
  fileName = $state("");
  /** Where its file is (v0.8 E188): said in the Project window and on hovering its name on the bar. */
  filePath = $state("");

  constructor(project: Project, version = "") {
    // Wires added outside the editor may not have routes yet: routed before it's held, as it's never changed after; and
    // those of a network's block brought up to what it says now.
    const moved = new Set(syncSetBlocks(project));
    for (const page of project.pages) {
      if (moved.has(page) || routesStale(page)) routePage(getAvoid(), page);
    }
    // The panel and its surfaces are always there (v0.9 E85).
    ensurePanel(project);
    syncStripNumbers(project);
    syncDoorDevices(project);
    this.project = project;
    this.version = version;
    this.pageId = project.pages[0]?.id ?? "";
    this.tiles = sheetLeaf(this.pageId);
    this.activeTile = this.tiles.id;
    this.runCheck();
  }

  /**
   * Check's findings (v0.6 E31), read by the Check button's count and by the
   * Checks window. Worked out a moment after editing pauses, not on every
   * change, so drawing on a large project doesn't slow down.
   */
  findings: Finding[] = $state([]);
  private checkTimer: ReturnType<typeof setTimeout> | null = null;
  scheduleCheck(): void {
    if (this.checkTimer) clearTimeout(this.checkTimer);
    this.checkTimer = setTimeout(() => {
      this.checkTimer = null;
      this.runCheck();
    }, CHECK_DELAY_MS);
  }
  /**
   * Check runs in a Web Worker (v0.8 E84), off the drawing's thread, so it
   * never holds up a click or a drag; the newest result wins, and one still
   * running when another edit lands is dropped (its worker stopped). Where
   * there's no Worker (tests), it runs here.
   */
  /**
   * What Check has found since the Check window was last open (v0.8 E242, in place of E212's since the last edit):
   * every error and warning not among those there when it last closed (or when the project opened). Shown at the top
   * of the Check window under *New*, and not again in its group; they go to their groups when the window closes.
   * Kept while the project is open, not in the file. Two lists compared; nothing is timed.
   */
  newFindings: Set<string> = $state(new Set());
  /** The findings there when the Check window last closed, or when the project's first check came back. */
  private seenFindings: Set<string> | null = null;
  private checkAfterEdit = false;
  private gotFindings(list: Finding[]): void {
    const before = new Set(this.findings.map(findingKey));
    // One with a name in its words changed is the one it was (v0.9 E874): seen where that was, and no news.
    const was = renamedFindings(this.findings, list);
    this.findings = list;
    if (!this.seenFindings) this.seenFindings = new Set(list.map(findingKey));
    const seen = this.seenFindings;
    for (const [k, g] of was) if (seen.has(findingKey(g))) seen.add(k);
    this.newFindings = new Set(list.filter((f) => f.level !== "info" && !seen.has(findingKey(f))).map(findingKey));
    if (!this.checkAfterEdit) return;
    this.checkAfterEdit = false;
    // Only a new error toasts (v0.8 E241, turning E211 round for warnings): a new warning moves the Check button's
    // count and sits under *New*, and nothing pops up. Findings already there never toast again.
    const fresh = list.filter((f) => f.level === "error" && !before.has(findingKey(f)) && !was.has(findingKey(f)));
    if (!fresh.length) return;
    // One toast an edit; a toast with a button from this same edit (*Close up*) stays as it is.
    if (this.messageAction && this.messageAt === this.edits && !this.messageTimed) return;
    const first = fresh[0]!;
    const sheet = first.pageId ? this.project.pages.find((p) => p.id === first.pageId)?.number : Number(/^Sheet (\d+)/.exec(first.message)?.[1] ?? 0) || undefined;
    const words = first.message.replace(/^Sheet \d+: /, "");
    const said = fresh.length === 1 ? words : `${words}, and ${fresh.length - 1} more`;
    const heading = fresh.length === 1 ? "New error" : `${fresh.length} new errors`;
    // What this same edit said stays, Check's after it (v0.9 E815): a paste's *Mains is here already* was gone before it was read.
    const told = this.message && !this.messageAction && this.messageAt === this.edits ? this.message.replace(/\.?\s*$/, ".") : "";
    this.flash(
      told ? `${told} ${heading}: ${said}` : said,
      { label: "Show", run: () => this.openWindow("checks") },
      { tone: "error", ...(told ? {} : { heading, ...(sheet ? { sheet: `Sheet ${sheet}` } : {}) }), timed: true },
    );
  }
  /** A part to show in the Table as it opens (v0.9 E497's *Show in Table*): its id, taken as the Table shows it. */
  tableFocus: string | null = $state(null);
  /** *Show in Table* (v0.9 E497): the Table opened on a part, its kind listed and its row picked. */
  showInTable(id: string): void {
    this.tableFocus = id;
    this.open.table = true;
  }
  /** Everything this workbench edits on the open sheet picked (Ctrl+A; the sheet menu's *Select all*, v0.9 E497). */
  selectAll(): void {
    const bench = this.mode === "annotate" ? "annotate" : "draft";
    const page = this.page;
    this.selection = [...page.elements.filter((el) => el.symbol !== "junction" && benchOf(el) === bench).map((el) => el.id), ...(bench === "draft" ? page.segments.map((s) => s.id) : page.sections.map((s) => s.id))];
  }
  /** A finding to show when the Check window opens (v0.9 E495): its key, taken as the window shows it. */
  checkFocus: string | null = $state(null);
  /** A finding's ↗ in Properties (v0.9 E495): the Check window opened on it, its heading open and it lit. */
  showInCheck(f: Finding): void {
    this.checkFocus = findingKey(f);
    this.openWindow("checks");
  }
  /** The Check window closed (v0.8 E242): what it showed under *New* goes to its groups. */
  checksClosed(): void {
    this.seenFindings = new Set(this.findings.map(findingKey));
    this.newFindings = new Set();
  }
  private checker: Worker | null = null;
  private checkId = 0;
  private checkBusy = false;
  runCheck(): void {
    if (typeof Worker === "undefined") {
      this.gotFindings(checkProject(JSON.parse(this.projectJson())));
      return;
    }
    if (this.checkBusy && this.checker) {
      this.checker.terminate();
      this.checker = null;
    }
    if (!this.checker) {
      this.checker = new Worker(new URL("./checkworker.ts", import.meta.url), { type: "module" });
      this.checker.onmessage = (e: MessageEvent<{ id: number; findings?: Finding[]; error?: string }>) => {
        if (e.data.id !== this.checkId) return;
        this.checkBusy = false;
        // A worker that fails gives way to running Check here, as before.
        this.gotFindings(e.data.findings ?? checkProject(JSON.parse(this.projectJson())));
      };
    }
    this.checkBusy = true;
    // Sent as its text, written once an edit (v0.8 E234): the worker reads it.
    this.checker.postMessage({ id: ++this.checkId, json: this.projectJson() });
  }

  /**
   * Looking at a GA sheet: its strips are now as seen, so Check stops
   * reporting their changes. Not an undo step; just saved.
   */
  /** Pin a row of Simulate's panel, or unpin it (v0.8 E113): saved, not a step on the undo list. */
  togglePin(key: string): void {
    const now = this.project.simPins ?? [];
    const next = now.includes(key) ? now.filter((k) => k !== key) : [...now, key];
    this.replaceProject((p) => {
      if (next.length) p.simPins = next;
      else delete p.simPins;
    });
    this.scheduleSave();
  }

  get page() {
    return this.project.pages.find((p) => p.id === this.pageId) ?? this.project.pages[0]!;
  }

  /**
   * The sheet the selected GA items are on: this one, or the sheet a frame
   * on this detail sheet shows, for items picked through it (design-v0.3 §6).
   */
  /** A Layout sheet open in Annotate (v0.9 E119): views and details of the panel are placed and worked here. */
  get onLayoutSheet(): boolean {
    return !this.live && this.mode === "annotate" && !!this.page.ga && !this.page.surface;
  }

  /**
   * Whether what's being worked on is laid out, so it's picked, moved, aligned and deleted as Panel's items are: on the
   * panel, or on a Layout sheet a view, a detail or a dimension, picked or being placed (v0.9 E119).
   */
  get onLayout(): boolean {
    if (this.live) return false;
    if (this.mode === "ga") return true;
    return this.onLayoutSheet && (this.tool === "ga-dim" || !!this.gaPlace || this.selection.some((id) => (this.page.gaItems ?? []).some((i) => i.id === id)));
  }

  get gaSelectionPage() {
    const id = this.selection[0];
    if (!id || (this.page.gaItems ?? []).some((i) => i.id === id)) return this.page;
    return this.project.pages.find((pg) => (pg.gaItems ?? []).some((i) => i.id === id)) ?? this.page;
  }

  get selectedElements() {
    const ids = new Set(this.selection);
    return this.page.elements.filter((e) => ids.has(e.id));
  }

  get selectedSections() {
    const ids = new Set(this.selection);
    return this.page.sections.filter((s) => ids.has(s.id));
  }

  /** Revision clouds on this sheet that are selected (the latest revision's are the ones drawn). */
  get selectedClouds() {
    const ids = new Set(this.selection);
    return this.project.revisions.flatMap((r) => r.clouds).filter((c) => c.pageId === this.pageId && ids.has(c.id));
  }

  get selectedSegments() {
    const ids = new Set(this.selection);
    return this.page.segments.filter((s) => ids.has(s.id));
  }

  get pageIndex() {
    return Math.max(0, this.project.pages.findIndex((p) => p.id === this.pageId));
  }

  /** PgUp and PgDn (v0.9 E1): the next sheet or the one before, or on a surface the panel's next surface. */
  stepPage(d: 1 | -1): void {
    const here = this.page;
    const own = this.project.pages.filter((p) => !!p.surface === !!here.surface);
    const to = own[own.indexOf(here) + d];
    if (to) this.setPage(to.id);
  }

  /** Run a model operation as one undoable step. Returns false if it was refused. */
  /**
   * Run a model operation as one undoable step. Steps with the same `merge`
   * key in a row (a number box being scrolled) make one undo step together.
   */
  apply(fn: (p: Project) => void, opts: { merge?: string } = {}): boolean {
    const before = this.projectJson();
    // The operation runs on a plain copy, which then becomes the project. The
    // project held here is a reactive proxy, and an operation run on it can
    // go wrong where the same one on plain data doesn't: a list given a bare
    // array that's then pushed to, an object changed after the proxy read it,
    // `structuredClone`. On a copy, an edit does what it does in the tests.
    const draft: Project = JSON.parse(before);
    try {
      fn(draft);
      // What was typed in Equipment and kept, right now that this is done (v0.9 E826).
      takeKept(draft);
      // A network's blocks as wide as what they say, their cores as their port's (E771); the site's, a socket an uplink.
      const moved = syncSetBlocks(draft);
      // Keep every wire on the current page attached and routed.
      const page = draft.pages.find((p) => p.id === this.pageId) ?? draft.pages[0];
      if (page) routePage(getAvoid(), page);
      for (const pg of moved) if (pg !== page) routePage(getAvoid(), pg);
      settleWires(draft);
      // A strip's numbers follow the schematic (v0.9 E397); detail frames follow their details.
      syncStripNumbers(draft);
      // Door devices at their devices' sizes (v0.8 E189).
      syncDoorDevices(draft);
      syncDetailFrames(draft);
      titleModuleViews(draft);
    } catch (e) {
      // Refused or failed: the copy is dropped and the project is as it was.
      if (e instanceof OpError) {
        this.refusals++;
        // What can't be done is a warning, not a note (E763, ruled 30 Dec 2026, 16:02): amber.
        this.flash(e.message, undefined, { tone: "warning" });
        return false;
      }
      // A fault of Ferrule's own: said, where it was silent, and nothing changed (30 Dec 2026, 13:03).
      console.error(e);
      this.flash(`That went wrong, and nothing's changed: ${(e as Error)?.message ?? e}`, undefined, { tone: "error" });
      return false;
    }
    this.project = draft;
    const merge = opts.merge ?? this.joined;
    const merging = !!merge && merge === this.lastMerge && this.undoStack.length > 0;
    if (!merging) this.undoStack.push(before);
    this.lastMerge = merge;
    if (this.undoStack.length > HISTORY_LIMIT) this.undoStack.shift();
    this.redoStack = new Steps();
    this.syncHistoryFlags();
    this.scheduleSave();
    this.edited();
    return true;
  }

  private lastMerge: string | null = null;
  private joined: string | null = null;
  /** One act that makes several changes, a paste that sets cells and adds rows say, is one undo step (v0.9 E815). */
  together(fn: () => void): void {
    this.joined = `together ${this.edits}`;
    try {
      fn();
    } finally {
      this.joined = this.lastMerge = null;
    }
  }

  /** Edits made so far (v0.8 E210): a toast with a button stays until the next one. */
  edits = 0;
  private messageAt = -1;
  /** An edit, undo or redo: a toast with a button on it goes (v0.8 E210), and Check's new findings are read (E211). */
  private edited(): void {
    this.edits++;
    this.checkAfterEdit = true;
    // A toast that stays to the next edit goes with it (E210); a timed one runs its time out.
    if (this.messageAction && !this.messageTimed && this.edits > this.messageAt) this.closeMessage();
  }

  undo(): void {
    this.lastMerge = null;
    const prev = this.undoStack.pop();
    if (!prev) return;
    this.redoStack.push(this.projectJson());
    this.restore(prev);
    this.edited();
  }

  redo(): void {
    const next = this.redoStack.pop();
    if (!next) return;
    this.undoStack.push(this.projectJson());
    this.restore(next);
    this.edited();
  }

  private restore(json: string): void {
    // A pin isn't a step on the undo list (v0.8 E113): undo and redo keep the pins as they are.
    const pins = this.project.simPins;
    const p: Project = JSON.parse(json);
    if (pins?.length) p.simPins = [...pins];
    else delete p.simPins;
    this.project = p;
    if (!this.project.pages.some((p) => p.id === this.pageId)) this.pageId = this.project.pages[0]!.id;
    const ids = new Set([
      ...this.page.elements.map((e) => e.id),
      ...this.page.segments.map((s) => s.id),
      ...this.page.sections.map((s) => s.id),
    ]);
    this.selection = this.selection.filter((id) => ids.has(id));
    this.syncHistoryFlags();
    this.scheduleSave();
  }

  private syncHistoryFlags(): void {
    this.canUndo = this.undoStack.length > 0;
    this.canRedo = this.redoStack.length > 0;
  }

  /** Which of the panel's views is showing (v0.9 E116): the net, or a preset of it. Simulate opens on the same one. */
  panelView: PanelView = $state("net");
  /** Show one of the panel's views, on the surface worked on where it shows it, else its first. */
  showPanelView(view: PanelView): void {
    this.panelView = view;
    if (this.page.surface && inView(view, this.page)) return;
    const to = this.project.pages.find((p) => p.surface && p.ga && inView(view, p));
    if (to) this.setPage(to.id);
  }
  setPage(id: string): void {
    if (id === this.pageId) return;
    this.pageId = id;
    const to = this.project.pages.find((p) => p.id === id);
    // One the view doesn't show is shown on the net (v0.9 E116).
    if (to?.surface && !inView(this.panelView, to)) this.panelView = "net";
    this.selection = [];
  }

  /** The sheet a tile shows: the active one follows the sheet being worked on. */
  tilePage(tileId: string): string {
    if (tileId === this.activeTile) return this.pageId;
    const leaf = findLeaf(this.tiles, tileId);
    const id = leaf?.content.type === "sheet" ? leaf.content.pageId : "";
    return this.project.pages.some((p) => p.id === id) ? id : (this.project.pages[0]?.id ?? "");
  }

  /** Make a sheet tile the one being worked on. What's picked belongs to the tile it was picked in. */
  activateTile(tileId: string): void {
    if (tileId === this.activeTile) return;
    const leaf = findLeaf(this.tiles, tileId);
    if (!leaf || leaf.content.type !== "sheet") return;
    const target = this.tilePage(tileId);
    // The tile being left keeps the sheet it was showing.
    this.tiles = this.syncedTiles();
    this.activeTile = tileId;
    this.selection = [];
    this.setPage(target);
  }

  /**
   * Split a tile: the new half, right of it or below it, shows the same sheet
   * (or the active sheet, for a window). With no sheet in a tile (its last one
   * replaced by a window), the new one is the sheet worked on.
   */
  splitTile(tileId: string, dir: "row" | "col"): void {
    const leaf0 = findLeaf(this.tiles, tileId);
    const pageId = tileId === this.activeTile || leaf0?.content.type !== "sheet" ? this.pageId : this.tilePage(tileId);
    const leaf = sheetLeaf(pageId);
    const noSheet = !this.hasSheetTile();
    this.tiles = splitLeaf(this.syncedTiles(), tileId, dir, leaf);
    if (noSheet) this.activeTile = leaf.id;
  }

  /** Is a sheet in a tile? Not when a window has taken the last one's place. */
  hasSheetTile(): boolean {
    return leaves(this.tiles).some((l) => l.content.type === "sheet");
  }

  /** Close a tile. The last sheet tile stays. */
  closeTile(tileId: string): void {
    const all = leaves(this.tiles);
    const leaf = all.find((l) => l.id === tileId);
    if (!leaf) return;
    const sheets = all.filter((l) => l.content.type === "sheet");
    if (leaf.content.type === "sheet" && sheets.length <= 1) return;
    // The last tile, a window's: the sheet comes back in its place.
    this.tiles = all.length > 1 ? removeLeaf(this.syncedTiles(), tileId) : sheetLeaf(this.pageId);
    // Closing a window's tile closes the window.
    if (leaf.content.type === "window") this.open[leaf.content.name] = false;
    this.keepActiveSheet();
  }

  /**
   * The active tile is a sheet's whenever one is in a tile: after a tile is
   * closed or a window takes a sheet's place, the first sheet tile is.
   */
  private keepActiveSheet(): void {
    const all = leaves(this.tiles);
    const at = all.find((l) => l.id === this.activeTile);
    if (at?.content.type === "sheet") return;
    const next = all.find((l) => l.content.type === "sheet");
    if (!next) {
      // No sheet in a tile: the window's tile stands for it until one is split off.
      this.activeTile = all[0]!.id;
      return;
    }
    this.activeTile = next.id;
    this.selection = [];
    this.setPage(next.content.type === "sheet" ? next.content.pageId : this.pageId);
  }

  /** The tile a window is in, if it's docked. */
  windowTile(name: string): string | null {
    return leaves(this.tiles).find((l) => l.content.type === "window" && l.content.name === name)?.id ?? null;
  }
  /** Windows in a tile that are brought out, floating, over Design, which shows no tiles (v0.9 E897). Their tiles stay as they were. Not saved. */
  overDesign: Record<string, boolean> = $state({});
  /** Whether a window's in sight: open and, in Design, not left in its tile beside the sheet (v0.9 E897). */
  inSight(name: string): boolean {
    return !!this.open[name] && (this.mode !== "design" || !this.windowTile(name) || !!this.overDesign[name]);
  }
  /** Open a window where it's seen: in Design, one that's in a tile floats there. */
  openWindow(name: string): void {
    this.open[name] = true;
    if (this.mode === "design" && this.windowTile(name)) this.overDesign[name] = true;
  }

  /**
   * Put a window in a tile (design-v0.3 §7): dropped on a side guide it
   * splits that tile on that side; on the centre one it takes the tile's
   * place (after v0.6, reversing v0.5 A64), a window there closing and a
   * sheet there going, even the last: splitting the window's tile brings one back.
   */
  dockWindow(name: string, target: string, zone: DropZone): void {
    let tree = this.syncedTiles();
    const already = this.windowTile(name);
    if (already === target) return;
    if (already) tree = removeLeaf(tree, already);
    const at = findLeaf(tree, target);
    if (!at) return;
    tree = dropOn(tree, target, zone, { kind: "leaf", id: tileId(), content: { type: "window", name } });
    this.tiles = tree;
    this.open[name] = true;
    this.overDesign[name] = false;
    if (zone === "center" && at.content.type === "window") this.open[at.content.name] = false;
    this.keepActiveSheet();
  }

  /**
   * A window's ⌃ (after v0.6): into a tile, to the right of the widest there is, a window's before the sheet's (v0.9
   * E202); it was always the sheet's, which lost half its room to each.
   */
  dockBeside(name: string): void {
    const already = this.windowTile(name);
    const tree = already ? removeLeaf(this.tiles, already) : this.tiles;
    this.dockWindow(name, roomiest(tree).id, "right");
  }

  /**
   * *Logic…* (v0.9 E863): beside the sheet, where it's read with it, as wide as its blocks want; floating in Design, which has
   * no sheet, and where the screen's narrow. `ref`, at that one's line, open already or not.
   */
  openLogic(ref = ""): void {
    this.logic.ask = ref;
    const already = this.open.logic;
    this.openWindow("logic");
    if (already || this.mode === "design" || window.innerWidth <= 1000) return;
    this.dockBeside("logic");
    const t = this.tiles;
    if (t.kind === "split" && t.dir === "row") this.setTiles({ ...t, ratio: Math.max(0.5, Math.min(0.75, 1 - 640 / window.innerWidth)) });
  }

  /** Take a window out of its tile: it floats again. */
  undockWindow(tile: string): void {
    const leaf = findLeaf(this.tiles, tile);
    if (!leaf || leaf.content.type !== "window") return;
    // The last tile: the sheet comes back in its place.
    this.tiles = leaves(this.tiles).length > 1 ? removeLeaf(this.syncedTiles(), tile) : sheetLeaf(this.pageId);
    this.keepActiveSheet();
  }

  /** Replace the tree (after a divider drag, a drop…), keeping the active tile's sheet. */
  setTiles(tiles: TileNode): void {
    this.tiles = tiles;
  }

  /** The tree with the active tile's sheet written into it (not when a window has taken its place). */
  syncedTiles(): TileNode {
    if (findLeaf(this.tiles, this.activeTile)?.content.type !== "sheet") return this.tiles;
    return setContent(this.tiles, this.activeTile, { type: "sheet", pageId: this.pageId });
  }

  /**
   * Show an element: switch the active tile to its sheet and select it.
   */
  /**
   * Go to an item on the drawing, in the workbench it belongs to (v0.6 E21):
   * a part of the panel in Panel, an annotation, a view or a detail in Annotate, a part or wire in Draft.
   * Simulate goes with it, still on (v0.9 E204); Annotate isn't open while it is, so an annotation on a schematic
   * sheet is shown in Draft.
   */
  goTo(id: string): void {
    const page = this.project.pages.find(
      (p) => p.elements.some((e) => e.id === id) || p.segments.some((s) => s.id === id) || (p.gaItems ?? []).some((i) => i.id === id),
    );
    if (!page) return;
    this.shownOnly = false;
    const el = page.elements.find((e) => e.id === id);
    const bench = (page.gaItems ?? []).some((i) => i.id === id) ? (page.surface ? "ga" : "annotate") : el && benchOf(el) === "annotate" ? "annotate" : "draft";
    this.mode = this.simulating && bench === "annotate" && !page.ga ? "draft" : bench;
    this.setPage(page.id);
    this.selection = [id];
    this.tool = "select";
    this.placeSymbol = null;
    // Show where we've landed: the canvas brings it into view and rings it until it's unselected.
    this.highlight = id;
    this.focusRequest++;
  }

  /**
   * Lit on the sheet that's open, which is never turned for it (v0.9 E863, ruled 31 Dec 2026, 18:51), nor moved but where it's
   * gone to (21:22). Nothing's picked, as Properties opening each time got in the way (17:38). False, and nothing is, where none
   * of it's on that sheet.
   */
  showLit(x: Lit, go = false): boolean {
    const page = this.page;
    const at = [...x.parts, ...x.arrows].find((id) => page.elements.some((e) => e.id === id)) ?? x.segs.find((id) => page.segments.some((s) => s.id === id));
    this.selection = [];
    this.logic.lit = at ? { ...x, at } : null;
    this.highlight = at ?? null;
    if (!at) return false;
    this.shownOnly = true;
    if (go) this.focusRequest++;
    return true;
  }

  /** Go to a sheet from a window (v0.9 E824): where it's worked on, from Design or the panel. */
  goToSheet(id: string): void {
    const page = this.project.pages.find((p) => p.id === id);
    if (!page) return;
    if (this.mode === "design" || this.mode === "ga") this.mode = page.ga ? "annotate" : "draft";
    this.setPage(id);
  }
  /** Every sheet as a picture (v0.9 E869) opened to say where a new one goes, by the sheet list's +. */
  sheetAsked = $state(false);
  showSheets(ask: boolean): void {
    this.sheetAsked = ask;
    this.openWindow("sheets");
  }
  /** A schedule asked for by name (v0.9 E824: the sheet list's *Sheets schedule…*), shown by the window's owner. */
  scheduleAsked = $state("");
  showSchedule(tab: string): void {
    this.scheduleAsked = tab;
    this.openWindow("schedules");
  }

  /**
   * Go to everything a finding is about (Check's *Show*): its first, as `goTo` does, with all of it on that sheet
   * picked. On the panel (v0.9 E121) every part it names is picked, whichever surface each is on, and framed.
   */
  goToAll(ids: string[]): void {
    if (!ids.length) return;
    this.goTo(ids[0]!);
    const page = this.page;
    const here = new Set([...page.elements, ...page.segments, ...(page.gaItems ?? [])].map((x) => x.id));
    const panel = page.surface ? new Set(this.project.pages.filter((p) => p.surface).flatMap((p) => (p.gaItems ?? []).map((i) => i.id))) : null;
    this.selection = ids.filter((id) => here.has(id) || panel?.has(id));
  }

  /** A line to act on beside the toast's message (v0.8 E195's *Close up*), while it shows. */
  messageAction: { label: string; run: () => void } | null = $state(null);
  /** A toast's tone (v0.8 E211, R36): red for an error, amber for a warning; none for a plain message. */
  messageTone: "error" | "warning" | null = $state(null);
  /** Its heading by its tone (v0.8 E240: *New error*); a plain message has none. */
  messageHeading: string | null = $state(null);
  /** The sheet it's about, where it has one (v0.8 E240). */
  messageSheet: string | null = $state(null);
  /** It goes by itself after `TOAST_MS`, its time bar running down (v0.8 E240); else it stays to the next edit (E210). */
  messageTimed = $state(true);
  /** Counts toasts, so each one's time bar starts afresh. */
  messageNo = $state(0);
  private messageTimer: ReturnType<typeof setTimeout> | null = null;
  /**
   * A toast (v0.8 E209, E210, E240): a card at the bottom right, over the hint box. One that only tells something, and
   * Check's (*Show* on it or not), go after `TOAST_MS`, a thin bar running their time down; one with another button
   * on it (*Close up*) stays until the next edit, or until it's closed with its ✕, and has no bar.
   */
  flash(msg: string, action?: { label: string; run: () => void }, opts: { tone?: "error" | "warning"; heading?: string; sheet?: string; timed?: boolean } = {}): void {
    this.message = msg;
    this.messageAction = action ?? null;
    this.messageTone = opts.tone ?? null;
    this.messageHeading = opts.heading ?? null;
    this.messageSheet = opts.sheet ?? null;
    this.messageTimed = opts.timed ?? !action;
    this.messageAt = this.edits;
    this.messageNo++;
    if (this.messageTimer) clearTimeout(this.messageTimer);
    this.messageTimer = null;
    if (!this.messageTimed) return;
    const no = this.messageNo;
    this.messageTimer = setTimeout(() => {
      if (this.messageNo === no) this.closeMessage();
    }, TOAST_MS);
  }

  /** The toast closed with its ✕ (v0.8 E210), or gone by itself. */
  closeMessage(): void {
    this.message = "";
    this.messageAction = null;
    this.messageTone = null;
    this.messageHeading = null;
    this.messageSheet = null;
    if (this.messageTimer) clearTimeout(this.messageTimer);
    this.messageTimer = null;
  }

  scheduleSave(): void {
    this.scheduleCheck();
    this.saveState = "pending";
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => void this.saveNow(), SAVE_DELAY_MS);
  }

  /** A save has failed, and none has gone in since. */
  private failed = false;
  async saveNow(): Promise<void> {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = null;
    if (this.saving) await this.saving;
    // One tried again says so only once it's in (v0.9 E831): it stood at *Save failed* until something else was edited.
    const again = this.saveState === "error";
    if (!again) this.saveState = "saving";
    const project = this.project;
    this.saving = api
      .save(project, this.version, this.projectJson())
      .then((v) => {
        this.version = v;
        this.savedAt = Date.now();
        if (this.saveState === "saving" || (again && this.saveState === "error")) this.saveState = "saved";
        if (this.failed) this.flash("Saved");
        this.failed = false;
      })
      .catch(async (e: Error) => {
        if (e instanceof ConflictError) {
          await this.reloadFromServer(
            "This project was changed elsewhere (e.g. by Claude) while you were editing. It has been reloaded; your last change wasn't saved.",
          );
          return;
        }
        // Said once, then tried again by itself until it's in: Ferrule started again, or whatever held its file let go.
        if (!this.failed) this.flash(e instanceof NotRunningError ? "Not saved: Ferrule isn't running. Start it again, with this left open, and it's saved" : `Save failed: ${e.message}`, undefined, { tone: "error" });
        this.failed = true;
        if (this.saveState !== "pending") {
          this.saveState = "error";
          this.saveTimer = setTimeout(() => void this.saveNow(), SAVE_AGAIN_MS);
        }
      })
      .finally(() => {
        this.saving = null;
      });
    await this.saving;
    if (this.remoteSeen && this.remoteSeen !== this.version) {
      this.remoteSeen = null;
      await this.reloadFromServer("Updated with changes made elsewhere.");
    }
    this.remoteSeen = null;
  }

  /** Listen for changes to the project file made by anyone else (MCP, another tab). */
  watch(): void {
    if (this.events || typeof EventSource === "undefined") return;
    this.events = new EventSource(`/api/projects/${encodeURIComponent(this.project.id)}/events`);
    this.events.addEventListener("changed", (ev) => {
      const v = (ev as MessageEvent).data as string;
      if (v === this.version) return;
      if (this.saving) {
        this.remoteSeen = v;
        return;
      }
      // Unsaved local edits will meet the conflict when they save, those a save failed on too.
      if (this.saveState === "pending" || this.saveState === "error") return;
      void this.reloadFromServer("Updated with changes made elsewhere.");
    });
  }

  close(): void {
    this.events?.close();
    this.events = null;
    this.checker?.terminate();
    this.checker = null;
  }

  /**
   * A file's tags made capitals and hyphens when it's opened (v0.9 E301): one of this format whose tags aren't (written
   * by hand, or over MCP). As one undo, with one note, *14 tags changed to capitals*; a pair that capitals would make the
   * same is left as it was and named in the note, to put right.
   */
  capitalTags(): void {
    const probe = capitalTags(JSON.parse(this.projectJson()) as Project);
    if (!probe.changed && !probe.left.length) return;
    let done: CapitalTags = probe;
    if (probe.changed) this.apply((p) => void (done = capitalTags(p)));
    this.flash(capitalTagsSaid(done), undefined, done.left.length ? { tone: "warning" } : {});
  }

  /** Replace the open project with what's on the server. Undo history is cleared: it no longer applies. */
  async reloadFromServer(message: string): Promise<void> {
    try {
      const { project, version } = await api.load(this.project.id);
      for (const page of project.pages) {
        if (routesStale(page)) routePage(getAvoid(), page);
      }
      this.project = project;
      this.version = version;
      this.scheduleCheck();
      if (!project.pages.some((p) => p.id === this.pageId)) this.pageId = project.pages[0]!.id;
      const ids = new Set(this.page.elements.map((e) => e.id).concat(this.page.segments.map((s) => s.id)));
      this.selection = this.selection.filter((id) => ids.has(id));
      this.undoStack = new Steps();
      this.redoStack = new Steps();
      this.syncHistoryFlags();
      this.saveState = "saved";
      this.flash(message);
    } catch (e) {
      this.flash(`Couldn't reload: ${(e as Error).message}`);
    }
  }

  get hasUnsaved(): boolean {
    return this.saveState !== "saved";
  }
}
