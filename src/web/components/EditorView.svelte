<script lang="ts">
  import { sheetCount } from "../../core/panel";
  import { BENCH_KEYS, SIMULATE_KEY, benchOnArrival, sheetForBench, sheetKind, worksOn, type Bench, type SheetKind } from "../benches";
  import { ctrlHeld, held } from "../keys";
  import { exportDxf } from "../dxf";
  import { putBackRefused } from "../refused";
  import { onDestroy, tick, untrack } from "svelte";
  import { PANEL_VIEWS, type PanelView } from "../../core/panelview";
  import { arrangeAsNet,
    deleteClouds,
    deleteElements,
    deleteSections,
    deleteSegments,
    duplicateElements,
    moveElements,
    rotateElements,
  } from "../../core/ops";
  import { leftOutText } from "../../core/copy";
  import { copyPicked, hasParts, letGoOfCut, notCopied, pasteParts } from "../copying";
  import type { PlantItem } from "../../core/model";
  import { benchOf, canRotate, nextRotation } from "../../core/symbols";
  import { api, ApiError } from "../api";
  import FileBrowser from "./FileBrowser.svelte";
  import Browser from "./Browser.svelte";
  import FloatBox from "./FloatBox.svelte";
  import Icon from "./Icon.svelte";
  import LabelButton from "./LabelButton.svelte";
  import MenuButton, { type MenuItem } from "./MenuButton.svelte";
  import { saveSettings, settings } from "../settings.svelte";
  import { update, watchUpdates } from "../updates.svelte";
  /** *Names* on a layout (v0.8 E381), kept for the project on this computer: by its id in the address. */
  const namesKey = () => `ferrule.gaNames.${new URLSearchParams(location.search).get("project") ?? ""}`;
  function saveGaNames(ed: { gaNames: boolean }) {
    try {
      localStorage.setItem(namesKey(), ed.gaNames ? "1" : "0");
    } catch {
      // Storage refused: it's kept for this session only.
    }
  }
  import { checkBadge, countFindings } from "../checkcount";
  import Hotbar from "./Hotbar.svelte";
  import { partKeys, pickItem } from "../partkeys";
  import SheetProps from "./SheetProps.svelte";
  import DevicesWindow from "./DevicesWindow.svelte";
  import CharsWindow from "./CharsWindow.svelte";
  import CodePick from "./CodePick.svelte";
  import GaProps from "./GaProps.svelte";
  import PlacePartsDialog from "./PlacePartsDialog.svelte";
  import PlaceNetSheets from "./PlaceNetSheets.svelte";
  import PlaceViewsDialog from "./PlaceViewsDialog.svelte";
  import PlatesWindow from "./PlatesWindow.svelte";
  import { builtExtent, placedStrips } from "../../core/strips";
  import { addLayoutSheet, closeUpGap, deleteGaItems, duplicateGaItems, nudgeGaItems, moveGaItems, rotateGaItems, slideStrip } from "../../core/ops";
  import { duplicable, rowGap } from "../../core/ga";
  import { alignElements, alignGaItems, distributeElements, distributeGaItems, type AlignHow, type DistributeHow } from "../../core/align";
  import { isTyping } from "../typing";
  import type { Editor } from "../editor.svelte";
  import { TOAST_MS } from "../editor.svelte";
  import Props from "./Props.svelte";
  import ProjectDialog from "./ProjectDialog.svelte";
  import ToDrawView from "./ToDrawView.svelte";
  import DotTip from "./DotTip.svelte";
  import { dotTip } from "../dottip.svelte";
  import AddModuleMenu from "./AddModuleMenu.svelte";
  import PanelWindow from "./PanelWindow.svelte";
  import type { Asset } from "../../core/model";
  import type { Shot } from "../../core/shots";
  import Panel3dWindow, { VIEW3D_KEYS } from "./Panel3dWindow.svelte";
  import TerminalsWindow from "./TerminalsWindow.svelte";
  import { forget3d, packPictures, ready3d } from "../scene3d";
  import SuppliesDialog from "./SuppliesDialog.svelte";
  import LogicWindow from "./LogicWindow.svelte";
  import SheetsWindow from "./SheetsWindow.svelte";
  import { logicBrowser } from "../logicbrowser";
  import ChecksDialog from "./ChecksDialog.svelte";
  import RenumberDialog from "./RenumberDialog.svelte";
  import SchedulesDialog, { type SchedulesTab } from "./SchedulesDialog.svelte";
  import StampLinks from "./StampLinks.svelte";
  import Ask from "./Ask.svelte";
  import TableView from "./TableView.svelte";
  import DesignView from "./DesignView.svelte";
  import DuplicateDialog from "./DuplicateDialog.svelte";
  import ImportDialog from "./ImportDialog.svelte";
  import { allocate } from "../../core/design";
  import { platesToMake } from "../../core/platemake";
  import Tiles from "./Tiles.svelte";
  import { canvases } from "../canvases";
  import type Canvas from "./Canvas.svelte";
  import Dockable from "./Dockable.svelte";
  import { docking, DOCKABLE } from "../docking.svelte";
  import { dockTargets, leaves } from "../tiles";
  import TemplatesDialog from "./TemplatesDialog.svelte";
  import SimPanel from "./SimPanel.svelte";
  import SettingsDialog from "./SettingsDialog.svelte";
  import Modal, { closeTopmost } from "./Modal.svelte";
  import { Simulator } from "../sim.svelte";

  let { editor, onclose, onopen }: { editor: Editor; onclose: () => void; onopen?: (id: string) => void } = $props();
  try {
    editor.gaNames = localStorage.getItem(namesKey()) === "1";
  } catch {
    // Storage refused: off to start.
  }
  // A field whose edit is refused goes back to what the project holds (v0.8 E32), wherever it is.
  $effect(() => putBackRefused(editor));
  // To draw comes back (v0.8 E280) once the view picked from it is placed, or the placing is cancelled (Esc, another tool).
  $effect(() => {
    if (editor.todrawAway && !(editor.tool === "place" && ["plant-view", "run", "sitelan"].includes(editor.placeSymbol ?? ""))) editor.todrawAway = false;
  });
  let savingAs = $state(false);

  async function saveAs(path: string, replace = false) {
    savingAs = false;
    await editor.saveNow();
    try {
      let id: string;
      try {
        id = (await api.saveAs(editor.project.id, path, replace)).id;
      } catch (e) {
        // Already a file there (made since the folder was listed): replace it if asked to (the old one is kept as .bak).
        if (!(e instanceof ApiError && e.status === 409)) throw e;
        if (!confirm(`${e.message}. Replace it? (The file that's there now is kept as a .bak beside it.)`)) return;
        id = (await api.saveAs(editor.project.id, path, true)).id;
      }
      editor.flash(`Saved as ${path}. Now editing that file.`);
      onopen?.(id);
    } catch (e) {
      editor.flash((e as Error).message);
    }
  }

  /** The active tile's canvas (design-v0.3 §7): Fit, Esc and pasting work on it. */
  const canvas = {
    fit: () => canvases.get(editor.activeTile)?.fit(),
    cancel: () => canvases.get(editor.activeTile)?.cancel() ?? false,
    placePictures: (files: Blob[]) => canvases.get(editor.activeTile)?.placePictures(files),
  };

  // Text left empty disappears when you click away from it: an empty box is invisible on the sheet.
  let lastSelected: { page: string; ids: string[] } = { page: "", ids: [] };
  $effect(() => {
    const now = { page: editor.pageId, ids: [...editor.selection] };
    untrack(() => {
      const left = lastSelected.ids.filter((id) => !now.ids.includes(id));
      const page = editor.project.pages.find((pg) => pg.id === lastSelected.page);
      const empty = left.filter((id) => {
        const el = page?.elements.find((e) => e.id === id);
        return el?.symbol === "text" && !el.label.trim();
      });
      if (page && empty.length) editor.apply((p) => deleteElements(p, page.id, empty));
      lastSelected = now;
    });
  });
  /** Open windows: they don't block the drawing, and several can be open at once. */
  watchUpdates();
  // What the 3D view keeps while it's shut goes with the project (v0.9 E883), once its window, if it's open, has let go of it.
  onDestroy(() => queueMicrotask(forget3d));
  type DialogName = "panel" | "sheets" | "logic" | "todraw" | "table" | "distribution" | "checks" | "schedules" | "templates" | "renumber" | "devices" | "settings" | "place" | "plates" | "project" | "chars" | "view3d" | "strips";
  const open: Partial<Record<DialogName, boolean>> = editor.open;
  /** Windows in tiles (design-v0.3 §7), and where a dragged window would go. */
  const inTile = $derived(new Set(leaves(editor.tiles).flatMap((l) => (l.content.type === "window" ? [l.content.name] : []))));
  docking.dock = (name, tile, zone) => editor.dockWindow(name, tile, zone);
  docking.beside = (name) => editor.dockBeside(name);
  // Design shows no tiles, so nothing can be put in one there (v0.7 E16).
  $effect(() => {
    docking.allowed = editor.mode !== "design";
  });
  /** Export PDF failed: what went wrong, with the Print way round it. */
  let pdfError = $state("");
  let browserWidth = $state(0);
  /**
   * Something of the panel's picked, so its Properties open: one of the sheet's items, or a strip on its rail (v0.9 E459:
   * a strip is no item of the sheet's, `strip:<rail>:<strip>`, so a click on one opened nothing).
   */
  const gaSelected = $derived((editor.gaSelectionPage.gaItems ?? []).some((i) => editor.selection.includes(i.id)) || (!!editor.gaSelectionPage.ga && editor.selection.some((id) => id.startsWith("strip:"))));

  /** How much of the right is a window docked beside the sheet: what floats there opens clear of it, not over it (v0.9 E863). */
  const beside = $derived(editor.tiles.kind === "split" && editor.tiles.dir === "row" && leaves(editor.tiles.b).every((l) => l.content.type === "window") ? Math.round((1 - editor.tiles.ratio) * window.innerWidth) : 0);
  function closeProps() {
    editor.selection = [];
    editor.sheetSettings = false;
  }
  // Picking something shows its properties in place of the sheet's.
  $effect(() => {
    if (editor.selection.length) editor.sheetSettings = false;
  });
  let sim: Simulator | null = $state(null);

  /** Check's count on its button, and its hover (v0.6 E31). */
  const checkCount = $derived(checkBadge(editor.findings));
  const checkHover = $derived(countFindings(editor.findings));

  /** The bar shows the project's title, or its file's name until it has one (v0.6 E36). */
  const barTitle = $derived(editor.project.project.title || editor.fileName);
  /**
   * Row one fits by stages (v0.6 E36): the title shortens first; when it's as
   * short as it goes and the row still doesn't fit, the workbench buttons go
   * to icons, and get their names back once the row is as wide as it was
   * when they lost them.
   */
  let rowOne: HTMLDivElement | undefined = $state();
  let compactBar = $state(false);
  let widthForNames = 0;
  function fitRowOne() {
    const el = rowOne;
    if (!el) return;
    if (!compactBar && el.scrollWidth > el.clientWidth + 1) {
      widthForNames = el.scrollWidth;
      compactBar = true;
    } else if (compactBar && el.clientWidth >= widthForNames) {
      compactBar = false;
      requestAnimationFrame(fitRowOne);
    }
  }
  $effect(() => {
    if (!rowOne) return;
    const ro = new ResizeObserver(fitRowOne);
    ro.observe(rowOne);
    return () => ro.disconnect();
  });
  // What's in the row changes too: the Buttons setting, the title, the save state.
  $effect(() => {
    void settings.buttons;
    void barTitle;
    void editor.saveState;
    // Measured afresh: with the buttons named, if they were icons.
    widthForNames = 0;
    requestAnimationFrame(fitRowOne);
  });

  function setMode(mode: "design" | "draft" | "annotate" | "ga") {
    if (mode === editor.mode) return;
    editor.mode = mode;
    // Each workbench has its own things to pick: start with nothing picked.
    editor.tool = "select";
    editor.placeSymbol = null;
    editor.gaPlace = null;
    editor.selection = [];
  }
  /**
   * Simulate on or off (v0.9 E204): a layer over the workbenches, so one simulation runs, its clock and all it's been
   * set to with it, whichever of Design, Draft and Panel is open. Off, it's over, and the workbench stays where it is.
   * Annotate isn't open while it's on: turned on from there, it's Draft's sheet last drafted on.
   */
  function toggleSimulate() {
    if (editor.simulating) {
      editor.simulating = false;
      sim?.stop();
      sim = null;
      return;
    }
    if (editor.mode === "annotate") pickBench("draft");
    editor.tool = "select";
    editor.placeSymbol = null;
    editor.gaPlace = null;
    editor.linking = null;
    editor.selection = [];
    simOf = editor.project;
    sim = new Simulator(editor.project);
    editor.simulating = true;
  }
  $effect(() => () => sim?.stop());
  /** How the bar, the keys and the windows are set out (v0.9 E204): the workbench's own way, or *live* on a sheet or the panel with Simulate on. */
  const bench = $derived(editor.live ? "live" : editor.mode);

  /**
   * A workbench picked by its button or Alt and its number (v0.9 E77): none is greyed. One that doesn't work on the
   * open sheet goes to the last sheet worked on in it this session, else the nearest of its kind by number.
   */
  const lastSheet: Partial<Record<Bench, string>> = {};
  $effect(() => {
    const mode = editor.mode;
    const id = editor.pageId;
    if ((mode === "draft" || mode === "annotate" || mode === "ga") && worksOn(mode, sheetKind(editor.page))) lastSheet[mode] = id;
  });
  /** *Schematic* (E794): back to the mode last used of its two; in either already, nothing moves. */
  let lastMode: "draft" | "annotate" = "draft";
  $effect(() => {
    if (editor.mode === "draft" || editor.mode === "annotate") lastMode = editor.mode;
  });
  function pickSchematic() {
    if (editor.mode !== "draft" && editor.mode !== "annotate") pickBench(editor.simulating ? "draft" : lastMode);
  }
  function pickBench(mode: Bench) {
    const to = sheetForBench(mode, editor.project.pages, editor.pageId, lastSheet);
    if (to === false) {
      editor.flash("There's no schematic sheet to draft on");
      return;
    }
    if (to) {
      // Arriving on it in this workbench: the workbench last used on its kind is this one now.
      const pg = editor.project.pages.find((p) => p.id === to)!;
      lastBench[sheetKind(pg)] = mode;
      editor.setPage(to);
    }
    setMode(mode);
  }
  // The project changed while Simulate's on (v0.9 E204; its devices' figures alone before, v0.8 E158): the simulation
  // carries on with it as it now is. Read by the project itself, which every change, undo and load makes anew.
  let simOf: typeof editor.project | null = null;
  $effect(() => {
    const now = editor.project;
    if (!sim || now === simOf) return;
    simOf = now;
    untrack(() => sim!.projectChanged(now));
  });
  // Place parts… has nothing to place onto off a GA sheet: floating, it closes when the sheet in view stops being one
  // (A59); tiled, it stays until it's closed, greyed with *Pick a layout to place on* (v0.8 E380). What was picked goes.
  $effect(() => {
    if (open.place && !editor.page.ga) {
      editor.gaPlace = null;
      if (!editor.windowTile("place")) open.place = false;
    }
  });

  // The workbench changes by itself only when the kind of sheet does (v0.8 E322): a GA opens in Layout, a schematic
  // in Draft, a spare sheet in Annotate, or each in the workbench last used on that kind (`benches.ts`). Moving to a
  // sheet of the same kind leaves it alone.
  let lastKind: SheetKind | null = null;
  const lastBench: Partial<Record<SheetKind, Bench>> = {};
  $effect(() => {
    const kind = sheetKind(editor.page);
    const mode = editor.mode;
    const to = benchOnArrival(kind, lastKind, mode, lastBench, editor.simulating);
    lastKind = kind;
    if (to) setMode(to);
  });
  // What was last used on each kind of sheet, for coming back to it.
  $effect(() => {
    const mode = editor.mode;
    const kind = sheetKind(editor.page);
    if (mode !== "design" && !editor.simulating && worksOn(mode, kind)) lastBench[kind] = mode;
  });

  /** Split the active tile: the new half, to its right, shows the same sheet. */
  function split() {
    editor.splitTile(editor.activeTile, "row");
  }
  /** What the alignment tools act on (design-v0.3 §5): this workbench's parts, or the GA's items. */
  const alignable = $derived.by(() => {
    if (editor.live) return [];
    if (editor.onLayout) {
      const items = editor.page.gaItems ?? [];
      return editor.selection.filter((id) => items.some((i) => i.id === id && !i.dim));
    }
    const own = editor.mode === "annotate" ? "annotate" : "draft";
    return editor.selection.filter((id) => editor.page.elements.some((e) => e.id === id && e.symbol !== "junction" && benchOf(e) === own));
  });
  const ALIGN: { how: AlignHow; name: string; icon: "alignLeft" | "alignCentre" | "alignRight" | "alignTop" | "alignMiddle" | "alignBottom" }[] = [
    { how: "left", name: "Align left", icon: "alignLeft" },
    { how: "centre", name: "Align centre", icon: "alignCentre" },
    { how: "right", name: "Align right", icon: "alignRight" },
    { how: "top", name: "Align top", icon: "alignTop" },
    { how: "middle", name: "Align middle", icon: "alignMiddle" },
    { how: "bottom", name: "Align bottom", icon: "alignBottom" },
  ];
  const alignHint = $derived(
    alignable.length === 1 ? "to the sheet (inside the border, above the title block)" : editor.pickedByBox ? "to the outline around them" : "to the first one picked",
  );
  function align(how: AlignHow) {
    const ids = [...alignable];
    const box = editor.pickedByBox;
    let held = 0;
    editor.apply((p) => {
      if (editor.onLayout) held = alignGaItems(p, editor.pageId, ids, how, box);
      else alignElements(p, editor.pageId, ids, how, box);
    });
    if (held) editor.flash(heldLine(held));
  }
  function distribute(how: DistributeHow) {
    const ids = [...alignable];
    let held = 0;
    editor.apply((p) => {
      if (editor.onLayout) held = distributeGaItems(p, editor.pageId, ids, how);
      else distributeElements(p, editor.pageId, ids, how);
    });
    if (held) editor.flash(heldLine(held));
  }
  /** Counts runs of arrow presses, each one undo (v0.8 E200). */
  let nudgeRun = 0;
  /** What a device on a rail couldn't do (v0.8 E199). */
  const heldLine = (n: number) => `${n === 1 ? "A device on a rail" : `${n} devices on rails`} moved along ${n === 1 ? "its rail" : "their rails"} only`;

  /** + System: a new system, picked so it can be named at once. */
  /** The point picked in Design, when it's on a channel. */
  const pickedAllocated = $derived.by(() => {
    const pk = editor.designPick;
    if (pk.plant.length !== 1 || !pk.point) return false;
    return !!editor.project.plant.find((p) => p.id === pk.plant[0])?.points?.find((q) => q.name === pk.point)?.channel;
  });
  function unallocate() {
    const pk = editor.designPick;
    const plant = pk.plant[0];
    const point = pk.point;
    if (plant && point) editor.apply((p) => allocate(p, plant, point, null));
  }

  /** The network's sheets made from its window (E800): the first shown, in Annotate. */
  function netPlaced(id: string) {
    if (!editor.simulating) setMode("annotate");
    editor.setPage(id);
  }

  /** The tab Schedules opens on: Bill of materials in Layout, Terminals elsewhere, Points from Design (v0.6 E45). */
  let schedulesTab: SchedulesTab = $state("terminals");
  $effect(() => {
    const asked = editor.scheduleAsked;
    if (asked) untrack(() => ((schedulesTab = asked as SchedulesTab), (editor.scheduleAsked = "")));
  });
  /** Schedules, from any bar: opened on the tab that's the bench's (Design's its Points, v0.6 E45), or shut again. */
  function toggleSchedules() {
    if (!open.schedules && !editor.windowTile("schedules")) schedulesTab = editor.mode === "ga" ? "bom" : editor.mode === "design" ? "points" : "terminals";
    toggle("schedules");
  }

  let exporting = $state(false);

  /** Print and Export PDF ask nothing (v0.8 E140, E152): one drawing, in black and white. */
  async function exportPdf(network = false, plates = false, pack = false, layouts: "notes" | "plain" | null = null) {
    exporting = true;
    try {
      await editor.saveNow();
      // The network diagram by itself (v0.8 E294), the label plates (E4), the build pack (E383), or the set.
      // Or the panel's layouts apart from the set (v0.9 E1).
      // The pack's front page (v0.9 E160): the finished panel, taken here and sent with what's asked for.
      const shots = pack ? await packPictures(editor.project) : [];
      const res = await fetch(`/api/projects/${encodeURIComponent(editor.project.id)}/pdf${network ? "?network=1" : plates ? "?plates=1" : pack ? "?pack=1" : layouts ? `?layouts=${layouts}` : ""}`, shots.length ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ shots }) } : undefined);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        pdfCommand = typeof body.command === "string" ? body.command : "";
        throw new Error(body.error ?? res.statusText);
      }
      const blob = await res.blob();
      const name = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? "drawing.pdf";
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    } catch (e) {
      pdfError = (e as Error).message;
      pdfKind = network ? "network" : plates ? "plates" : pack ? "pack" : layouts ? "layouts" : "sheets";
      pdfCopied = false;
    } finally {
      exporting = false;
    }
  }
  /** What a failed export was making, so its way round opens that (v0.8 E371), and the command it ran. */
  let pdfKind = $state<"sheets" | "network" | "plates" | "pack" | "layouts">("sheets");
  /** *Export layouts…* (v0.9 E1): asked once as it's exported, with the surfaces' dimensions and notes or without. */
  let layoutsAsk = $state(false);
  let layoutsNotes = $state(true);
  let pdfCommand = $state("");
  let pdfCopied = $state(false);

  /**
   * The panel's views in one menu (v0.9 E429): the four, the one showing ticked, and in Panel *Arrange as net* under *Net*,
   * offered on Net alone as it was (LA-94), greyed with why on another view. It lays the surfaces out in one undo (v0.9 E12).
   */
  const ARRANGE_HINT = "Lay the surfaces out as the panel unfolds: the door's inside, the door, the left side, the backplate and the right side in a row, the top above and the bottom below. One locked in place stays, the rest laid round it";
  const viewName = $derived(PANEL_VIEWS.find((v) => v.view === editor.panelView)?.name ?? "View");
  const viewItems = $derived<MenuItem[]>(
    PANEL_VIEWS.flatMap((v): MenuItem[] => [
      { key: v.view, label: v.name, hint: v.title, checked: editor.panelView === v.view },
      ...(v.view === "net" && bench === "ga"
        ? [{ key: "arrange", label: "Arrange as net", hint: ARRANGE_HINT, indent: true, off: editor.panelView === "net" ? undefined : "On Net alone, where the surfaces are laid out: pick Net first" }]
        : []),
    ]),
  );
  function viewPick(key: string) {
    if (key === "arrange") editor.apply((p) => arrangeAsNet(p));
    else editor.showPanelView(key as PanelView);
  }
  /** Panel's *Export* menu (v0.9 E427): each item exports as its own button did, its hint the button's. */
  const EXPORTS: { key: string; label: string; hint: string }[] = [
    { key: "plates", label: "Label plates…", hint: "Every plate in the project as one PDF for the engraver: the schedule, then each plate dimensioned" },
    { key: "layouts", label: "Layouts…", hint: "The panel as an orthographic set apart from the drawing set, split across pages, each at a stated scale; then its panel data and build notes" },
    { key: "pack", label: "Build pack…", hint: "One PDF that walks the builder through the panel, a stage a page: what's in the box, trunking, rails, what's screwed down, what clips to each rail, the door, the plates" },
  ];
  function exportPick(key: string) {
    if (key === "plates") void exportPlates();
    else if (key === "layouts") layoutsAsk = true;
    else if (key === "pack") void exportPdf(false, false, true);
  }
  /** *Export label plates…* (v0.8 E4): every plate for the engraver as one PDF; none, and it says so and makes nothing. */
  let noPlates = $state(false);
  function exportPlates() {
    if (!platesToMake($state.snapshot(editor.project) as typeof editor.project).length) noPlates = true;
    else void exportPdf(false, true);
  }

  /** Export DXF (v0.7 E20): saves first, then each sheet as Print draws it, as DXF, in a zip. */
  async function exportDxfZip() {
    exporting = true;
    try {
      await editor.saveNow();
      const { name, zip } = await exportDxf($state.snapshot(editor.project) as typeof editor.project, editor.fileName || editor.project.id);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([zip as Uint8Array<ArrayBuffer>], { type: "application/zip" }));
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
      editor.flash(`Exported ${sheetCount(editor.project)} sheet${sheetCount(editor.project) === 1 ? "" : "s"} as DXF: ${name}`);
    } catch (e) {
      pdfError = (e as Error).message;
    } finally {
      exporting = false;
    }
  }

  /** A menu button opens its window, and closes it again when it's open (10), in a tile or not. */
  function toggle(name: DialogName) {
    const tile = editor.windowTile(name);
    // In Design, which shows no tiles, one beside the sheet floats, and its tile's as it was back at the sheet (v0.9 E897).
    if (tile && bench === "design") editor.overDesign[name] = !editor.overDesign[name];
    else if (tile) editor.closeTile(tile);
    else if (name === "logic" && !open.logic) editor.openLogic();
    else open[name] = !open[name];
  }
  /**
   * The logic beside the sheet (v0.9 E863, ruled 31 Dec 2026, 18:23: "minimise sheet overview and bring sheet into 'FIT' view
   * by default"): the sheet's overview folds away and the sheet's fitted in the room there is, as is each gone to from there. The
   * browser's as it was when the logic was last shut (19:27: "maybe learn what the user does"). Shut, or floated, they and what
   * was in view are as they were, where it's the same sheet and the whole of it's still in view: zoomed in on something
   * since, that stays.
   */
  const logicBeside = $derived(!!editor.windowTile("logic"));
  let beforeLogic: { page: string; seen: ReturnType<Canvas["seen"]> } | null = null;
  /** Once the tiles have been laid out and measured. */
  const laid = (f: () => void) => void tick().then(() => requestAnimationFrame(() => requestAnimationFrame(f)));
  $effect(() => {
    const on = logicBeside;
    untrack(() => {
      if (!on && !editor.logic.beside) return;
      editor.logic.beside = on;
      editor.logic.browser = on ? logicBrowser.was() : null;
      editor.logic.overviewAway = on;
      const now = canvases.get(editor.activeTile);
      if (on) {
        beforeLogic = now ? { page: editor.pageId, seen: now.seen() } : null;
        laid(() => canvas.fit());
        return;
      }
      const was = beforeLogic;
      beforeLogic = null;
      laid(() => {
        const then = canvases.get(editor.activeTile);
        if (was && then && was.page === editor.pageId && then.seen().whole) then.see(was.seen);
      });
    });
  });
  $effect(() => {
    void editor.pageId;
    void editor.logic.browser;
    if (untrack(() => logicBeside)) laid(() => canvas.fit());
  });
  /**
   * Panel's and Simulate's *3D…* (v0.9 E539): it opens on the whole panel, a rail framed from the Terminals window (its
   * *3D…*, v0.9 E403) let go first, as *Reset view* lets it go; open, it closes as before.
   */
  function toggle3d() {
    if (!open.view3d && !editor.windowTile("view3d")) editor.view3dFocus = null;
    toggle("view3d");
  }

  /**
   * Panel's *Terminals…* (v0.9 E400): the Terminals window on the rail picked (or the rail of a strip picked), else on the
   * list of every strip (v0.9 E919; the first rail on the surface in view before). Open, it closes.
   */
  function openTerminals() {
    if (open.strips) return toggle("strips");
    const pg = editor.page;
    const items = pg.gaItems ?? [];
    const pickedRail = items.find((it) => it.kind === "rail" && editor.selection.includes(it.id));
    const fromStrip = editor.selection.map((id) => /^strip:([^:]+):(.+)$/.exec(id)).find(Boolean);
    const rail = pickedRail ?? (fromStrip ? items.find((it) => it.id === fromStrip[1]) : undefined);
    if (rail) editor.openStrips(pg.id, rail.id, fromStrip?.[2] ?? "");
    else {
      editor.stripsOn = null;
      open.strips = true;
    }
  }

  /** *Place on a sheet…* (v0.9 E159): to that Layout sheet, or a new one, in Annotate, with the picture held for its box. */
  function placeShotOn(sheet: string, held: { asset: Asset; shot: Shot }) {
    let id = sheet;
    if (id === "new" && !editor.apply((p) => void (id = addLayoutSheet(p, undefined, p.pages.at(-1)?.id).id))) return;
    // Annotate isn't open while Simulate's on (v0.9 E204): the picture's taken already, as it was, so it's turned off.
    if (editor.simulating) toggleSimulate();
    lastBench.layout = "annotate";
    editor.setPage(id);
    setMode("annotate");
    editor.selection = [];
    // Its window is folded away meanwhile; once it's placed a floating one is closed, so the sheet's seen.
    editor.shot = { ...held, placed: () => void (open.view3d && !editor.windowTile("view3d") && toggle("view3d")) };
    editor.tool = "shot";
    editor.flash("Draw a box on the sheet for the picture (Esc cancels)");
  }

  /** Print: the sheets, or (the way round a failed export, v0.8 E371) the network diagram or the label plates. */
  async function print(kind: "sheets" | "network" | "plates" | "pack" | "layouts" = "sheets") {
    await editor.saveNow();
    const only = kind === "network" ? "&network=1" : kind === "plates" ? "&plates=1" : kind === "pack" ? "&pack=1" : kind === "layouts" ? `&layouts=${layoutsNotes ? "notes" : "plain"}` : "";
    window.open(`/print/${encodeURIComponent(editor.project.id)}?autoprint=1${only}`, "_blank");
  }

  const saveText = $derived(
    { saved: "Saved", pending: "Unsaved changes", saving: "Saving…", error: "Save failed" }[editor.saveState],
  );
  /** The bottom bar (v0.8 E289): when it was last saved, as a time; else how saving stands. */
  const savedText = $derived(
    editor.saveState === "saved" && editor.savedAt
      ? `Saved ${new Date(editor.savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
      : saveText,
  );
  /** How many are picked, in the workbench open (v0.8 E289). */
  const pickedCount = $derived(editor.mode === "design" ? editor.designPick.plant.length + (editor.designPick.row ? 1 : 0) : editor.selection.length);


  const inWindow = (t: EventTarget | null) => t instanceof Element && !!t.closest('[role="dialog"]');

  /** Alt held: each workbench's button shows its key (v0.9 E99). Let go, or the window left, they go. */
  let altDown = $state(false);

  function onKey(e: KeyboardEvent) {
    if (e.key === "Alt") altDown = true;
    // Alt held for a click or a drag (v0.8 E206) never reaches the browser's menu.
    if (e.key === "Alt" && !isTyping(e.target)) e.preventDefault();
    // Windows don't block the drawing: keys work on it unless a window has the focus.
    if (isTyping(e.target) || inWindow(e.target)) return;
    // Alt and 1 to 4 change workbench, in the bar's order (v0.9 E77); Alt and 5 turns Simulate on and off (v0.9 E204); the sixth is Verify's, to come.
    if (held(e, "bench-key") && !ctrlHeld(e) && /^Digit[1-6]$/.test(e.code)) {
      e.preventDefault();
      const n = Number(e.code.slice(5));
      const b = BENCH_KEYS[n - 1];
      if (n === SIMULATE_KEY) toggleSimulate();
      else if (b && !(b === "annotate" && editor.simulating)) pickBench(b);
      return;
    }
    const ctrl = ctrlHeld(e);
    // Keys 1 to 6 pick a part from the workbench's list (v0.6 E20).
    const n = /^[1-6]$/.test(e.key) && !ctrl && !held(e, "menu-alt") ? Number(e.key) : 0;
    const keyBench = bench === "draft" ? "draft" : bench === "annotate" ? "annotate" : bench === "ga" ? "layout" : null;
    if (n && keyBench) {
      const key = partKeys(keyBench, settings.bar)[n - 1];
      if (key) {
        e.preventDefault();
        pickItem(editor, keyBench, key);
      }
      return;
    }
    // Design: a table, not a sheet. Undo, redo and save; Esc lets go of what's picked.
    if (editor.mode === "design") {
      if (ctrl && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (held(e, "redo")) editor.redo();
        else editor.undo();
      } else if (ctrl && e.key.toLowerCase() === "y") {
        e.preventDefault();
        editor.redo();
      } else if (ctrl && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void editor.saveNow();
      } else if (e.key === "Escape") {
        if (closeTopmost()) return;
        // A point's strip closes first, its plant still picked (v0.8 E292); then what's picked.
        if (editor.designPick.point && editor.designPick.plant.length) editor.designPick = { plant: editor.designPick.plant };
        else editor.designPick = { plant: [] };
      }
      return;
    }
    // The panel's items, and a Layout sheet's views, details and dimensions (v0.9 E119): moved, turned and deleted.
    if (editor.onLayout) {
      // The front's parts picked on the door's inside are on the front (v0.9 E12).
      const gaPage = editor.gaSelectionPage;
      const gaIds = (gaPage.gaItems ?? []).filter((i) => editor.selection.includes(i.id)).map((i) => i.id);
      if (ctrl && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (held(e, "redo")) editor.redo();
        else editor.undo();
      } else if (ctrl && e.key.toLowerCase() === "y") {
        e.preventDefault();
        editor.redo();
      } else if (ctrl && e.key.toLowerCase() === "d") {
        // Ctrl+D (v0.8 E191): never the browser's bookmark; a copy of what isn't a schematic part, a step down and
        // across, selected.
        e.preventDefault();
        if (!gaIds.length) return;
        let copies: string[] = [];
        editor.apply((p) => (copies = duplicateGaItems(p, gaPage.id, gaIds, [5, 5])));
        const left = (gaPage.gaItems ?? []).filter((i) => gaIds.includes(i.id) && !duplicable(i));
        if (left.length) editor.flash(notCopied(left));
        if (copies.length) editor.selection = copies;
      } else if ((e.key === "Delete" || e.key === "Backspace") && gaIds.length) {
        e.preventDefault();
        // One device out of a row (v0.8 E195): Close up offered for the gap it leaves.
        const one = gaIds.length === 1 ? (gaPage.gaItems ?? []).find((i) => i.id === gaIds[0]) : undefined;
        const gap = one ? rowGap(gaPage, one) : null;
        const ok = editor.apply((p) => deleteGaItems(p, gaPage.id, gaIds));
        const pid = gaPage.id;
        if (ok && gap) editor.flash(`Deleted: it leaves a ${Number(gap.w.toFixed(1))} mm gap in its row`, { label: "Close up", run: () => editor.apply((p) => closeUpGap(p, pid, gap)) });
        editor.selection = [];
      } else if ((e.key === "r" || e.key === "R") && gaIds.length) {
        editor.apply((p) => rotateGaItems(p, gaPage.id, gaIds));
      } else if (e.key.startsWith("Arrow") && !gaIds.length && editor.selection.length === 1 && editor.selection[0]!.startsWith("strip:")) {
        // A strip picked (v0.9 E410): nudged along its rail, 1 mm, Shift 5 mm, kept on it; a run of presses is one undo.
        e.preventDefault();
        const id = editor.selection[0]!;
        const ps = placedStrips(editor.project, gaPage).find((q) => `strip:${q.rail.id}:${q.rs.strip}` === id);
        if (!ps) return;
        const step = held(e, "nudge-big") ? 5 : 1;
        const d = ps.upright ? (e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0) : e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        if (!d) return;
        const from = ps.rs.at ?? 0;
        const to = Math.round(Math.max(0, Math.min(Math.max(0, (ps.upright ? ps.rail.h : ps.rail.w) - builtExtent(ps.pieces).w), from + d)) * 10) / 10;
        if (to === from) return editor.flash(d < 0 ? "It's at its rail's start" : "It's at its rail's end");
        const rail = ps.rail.id;
        const strip = ps.rs.strip;
        editor.apply((p) => slideStrip(p, gaPage.id, rail, strip, to), { merge: `nudge:${nudgeRun}:${gaPage.id}:${id}` });
      } else if (e.key.startsWith("Arrow") && gaIds.length) {
        // Nudged 1 mm, Shift 5 mm (v0.8 E200); held, it repeats, and a run of presses is one undo. Stopped as a drag is:
        // at the sheet's area, a device on a rail along it only.
        e.preventDefault();
        const step = held(e, "nudge-big") ? 5 : 1;
        const d: [number, number] =
          e.key === "ArrowLeft" ? [-step, 0] : e.key === "ArrowRight" ? [step, 0] : e.key === "ArrowUp" ? [0, -step] : [0, step];
        let kept = 0;
        editor.apply((p) => (kept = nudgeGaItems(p, gaPage.id, gaIds, d)), { merge: `nudge:${nudgeRun}:${gaPage.id}:${gaIds.join(",")}` });
        if (kept) editor.flash(heldLine(kept));
      } else if (e.key === "Escape") {
        if (canvas?.cancel()) return;
        // Then the window on top (13), then what's picked.
        if (closeTopmost()) return;
        editor.gaPlace = null;
        editor.tool = "select";
        editor.selection = [];
      } else if (e.key === "PageDown" || e.key === "PageUp") {
        e.preventDefault();
        editor.stepPage(e.key === "PageDown" ? 1 : -1);
      }
      return;
    }
    // Simulating: only moving about (sheets, fit); nothing is edited on a sheet or the panel.
    if (editor.live) {
      if (e.key === "Escape") closeTopmost();
      if (e.key === "PageDown" || e.key === "PageUp") {
        e.preventDefault();
        editor.stepPage(e.key === "PageDown" ? 1 : -1);
      }
      return;
    }
    const ids = editor.selectedElements.map((el) => el.id);
    const segIds = editor.selectedSegments.map((s) => s.id);
    const secIds = editor.selectedSections.map((s) => s.id);
    const pageId = editor.pageId;
    if (ctrl && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (held(e, "redo")) editor.redo();
      else editor.undo();
    } else if (ctrl && e.key.toLowerCase() === "y") {
      e.preventDefault();
      editor.redo();
    } else if (ctrl && e.key.toLowerCase() === "s") {
      e.preventDefault();
      void editor.saveNow();
    } else if (ctrl && e.key.toLowerCase() === "a") {
      e.preventDefault();
      // Everything this workbench edits (the sheet menu's *Select all* the same, v0.9 E497).
      editor.selectAll();
    } else if (ctrl && e.key.toLowerCase() === "d") {
      e.preventDefault();
      if (!ids.length) return;
      let copies: string[] = [];
      // With the wires between them (v0.9 E230). Plant is drawn once (v0.8 E88), a section at a time (E112): a plant view
      // is copied only for a section not yet drawn, and the copy shows it; a module's, for the channels not drawn yet (v0.9 E227).
      const left: PlantItem[] = [];
      editor.apply((p) => {
        copies = duplicateElements(p, pageId, ids, [4, 0], left);
      });
      if (left.length) editor.flash(leftOutText(editor.project, left, copies.length > 0));
      if (copies.length) editor.selection = copies;
    } else if (e.key === "Delete" || e.key === "Backspace") {
      const cloudIds = editor.selectedClouds.map((c) => c.id);
      if (!ids.length && !segIds.length && !secIds.length && !cloudIds.length) return;
      e.preventDefault();
      editor.apply((p) => {
        deleteClouds(p, cloudIds);
        deleteSections(p, pageId, secIds);
        deleteSegments(p, pageId, segIds);
        deleteElements(p, pageId, ids);
      });
      editor.selection = [];
    } else if ((e.key === "r" || e.key === "R") && editor.tool === "place" && editor.placeSymbol && editor.placeSymbol !== "plant-view") {
      // Turn the part before it's placed (35), if it turns at all (A39, v0.6 E5); an earth block switches
      // between vertical and horizontal (E2).
      if (editor.placeSymbol === "connector-block") editor.placeParams = { ...editor.placeParams, horizontal: !editor.placeParams.horizontal };
      else if (canRotate({ symbol: editor.placeSymbol })) editor.placeRot = nextRotation(editor.placeSymbol, editor.placeRot);
      else editor.flash("This part doesn't turn: current runs from the top of the sheet to the bottom");
    } else if (e.key === "r" || e.key === "R") {
      if (ids.length) editor.apply((p) => rotateElements(p, pageId, ids));
    } else if (e.key === "Escape") {
      if (editor.linking) {
        editor.linking = null;
        return;
      }
      if (canvas?.cancel()) return;
      // Then the window on top (13), then a cut not pasted yet, then what's picked.
      if (closeTopmost()) return;
      if (letGoOfCut(editor)) return;
      editor.stamp = null;
      editor.tool = "select";
      editor.placeSymbol = null;
      editor.selection = [];
    } else if ((e.key === "w" || e.key === "W") && editor.mode === "draft") {
      editor.tool = "wire";
      editor.placeSymbol = null;
    } else if ((e.key === "b" || e.key === "B") && editor.mode === "annotate") {
      editor.tool = "section";
      editor.placeSymbol = null;
    } else if (e.key === "s" || e.key === "S") {
      editor.tool = "select";
      editor.placeSymbol = null;
    } else if (e.key.startsWith("Arrow") && ids.length) {
      e.preventDefault();
      // A Text by itself nudges in half units, as it's placed freely (v0.8 E357); anything else in whole units.
      const texts = ids.every((id) => editor.page.elements.find((x) => x.id === id)?.symbol === "text");
      const step = held(e, "nudge-big") ? 2 : texts ? 0.5 : 1;
      const d: [number, number] =
        e.key === "ArrowLeft" ? [-step, 0] : e.key === "ArrowRight" ? [step, 0] : e.key === "ArrowUp" ? [0, -step] : [0, step];
      editor.apply((p) => moveElements(p, pageId, ids, d));
    } else if (e.key === "PageDown" || e.key === "PageUp") {
      e.preventDefault();
      editor.stepPage(e.key === "PageDown" ? 1 : -1);
    }
  }
  // What a dot lists goes where this editor's findings are (30 Dec 2026, 13:27).
  $effect(() => {
    dotTip.editor = editor;
  });
</script>
<DotTip />
<CodePick {editor} />

<svelte:window
  onkeydown={onKey}
  onblur={() => (altDown = false)}
  onkeyup={(e) => {
    if (e.key === "Alt") altDown = false;
    // A run of nudges ends when the arrow's let go (v0.8 E200): the next press is a new undo.
    if (e.key.startsWith("Arrow")) nudgeRun++;
    // Alt pressed and let go on its own stays on the sheet (v0.8 E206): on Windows the browser would take the focus
    // to its menu.
    if (e.key === "Alt" && !isTyping(e.target)) e.preventDefault();
  }}
  oncopy={(e) => {
    // Ctrl+C (v0.9 E230): what's picked on the sheet. Text being typed or read is the browser's.
    if (!e.clipboardData || isTyping(e.target) || inWindow(e.target) || open.project || String(window.getSelection() ?? "")) return;
    if (copyPicked(editor, e.clipboardData)) e.preventDefault();
  }}
  oncut={(e) => {
    // Ctrl+X (v0.9 E756): what's picked, moved where it's pasted.
    if (!e.clipboardData || isTyping(e.target) || inWindow(e.target) || open.project || String(window.getSelection() ?? "")) return;
    if (copyPicked(editor, e.clipboardData, true)) e.preventDefault();
  }}
  onpaste={(e) => {
    // What was copied on a drawing here last (v0.9 E230), else a picture.
    if (e.clipboardData && hasParts(e.clipboardData) && !isTyping(e.target) && !inWindow(e.target) && !open.project) {
      e.preventDefault();
      pasteParts(editor, e.clipboardData);
      return;
    }
    // Ctrl+V with a picture on the clipboard puts it on the sheet (Annotate).
    if (bench !== "annotate" && bench !== "draft") return;
    if (isTyping(e.target) || inWindow(e.target) || open.project) return;
    const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith("image/"));
    if (!files.length) return;
    e.preventDefault();
    void canvas?.placePictures(files);
  }}
  onbeforeunload={(e) => {
    if (editor.hasUnsaved) {
      void editor.saveNow();
      e.preventDefault();
    }
  }}
/>

<div class="editor">
  <header data-bars>
    <div class="row one" bind:this={rowOne}>
      <button class="icon" onclick={onclose} title="Back to the project list"><Icon name="projects" /></button>
      <!-- The project's title, or its file's name until it has one (v0.6 E36); shortened first when the bar is narrow. -->
      <strong class="title" title={editor.filePath ? `${barTitle}\n${editor.filePath}` : barTitle}>{barTitle}</strong>
      <div class="workbench" role="group" aria-label="Workbench">
        <LabelButton icon="design" label="Design" compact={compactBar} keycap={altDown ? "1" : ""} active={editor.mode === "design"} onclick={() => pickBench("design")}
          title="What the panel has: systems, plant and points, the controller. Nothing is drawn here (Alt+1)" />
        <!-- *Schematic* (E794, ruled 30 Dec 2026, 19:09: "each workbench takes you to a different UI, so therefore draft and
             annotate have both been sub-workbenches of the same workbench"): one workbench, the sheets, and its two modes. -->
        <LabelButton icon="schematic" label="Schematic" compact={compactBar} active={editor.mode === "draft" || editor.mode === "annotate"} onclick={pickSchematic}
          title="The sheets. Draft and Annotate, beside it, are its two modes: this goes back to the one last used" />
        <LabelButton icon="draft" label="Draft" compact keycap={altDown ? "2" : ""} active={editor.mode === "draft"} onclick={() => pickBench("draft")}
          title={worksOn("draft", sheetKind(editor.page)) ? "The electrical drawing: parts, wires, rails, plant (Alt+2)" : "The electrical drawing: goes to the schematic sheet last drafted on (Alt+2)"} />
        <LabelButton icon="annotate" label="Annotate" compact keycap={altDown ? "3" : ""} active={editor.mode === "annotate" && !editor.live} disabled={editor.simulating} onclick={() => pickBench("annotate")}
          title={editor.simulating ? "Not while Simulate's on: nothing in Annotate is simulated. Turn Simulate off to annotate" : "Text, boxes, sections, revision clouds and pictures, and on a layout sheet views and details of the panel (Alt+3)"} />
        <LabelButton icon="ga" label="Panel" compact={compactBar} keycap={altDown ? "4" : ""} active={editor.mode === "ga"} onclick={() => pickBench("ga")}
          title="The panel laid out at true size: its door, its backplates, its sides, all on one canvas (Alt+4)" />
      </div>
      <!-- On or off over the workbenches, not one of them (v0.9 E204). -->
      <div class="workbench layer">
        <LabelButton icon="simulate" label="Simulate" compact={compactBar} keycap={altDown ? "5" : ""} active={editor.simulating} onclick={toggleSimulate}
          title={editor.simulating ? "Simulate is on, in Design, Draft and Panel alike: click to turn it off, everything back at rest (Alt+5)" : "Try the logic as drawn: on, and it runs whichever of Design, Draft and Panel is open (Alt+5)"} />
      </div>
      <span class="grow"></span>
      <div class="group">
        <button class="icon" class:active={editor.inSight("project")} onclick={() => toggle("project")} title="Project…: project details, logo and revisions (title block)"><Icon name="project" /></button>
        <button class="icon" onclick={() => (savingAs = true)} title="Save as… (a copy of this project, to a file anywhere)"><Icon name="saveAs" /></button>
        <button class="icon" onclick={() => void exportPdf()} disabled={exporting} title={exporting ? "Exporting…" : "Export PDF: every sheet as an A4 PDF"}><Icon name="pdf" /></button>
        <!-- Each sheet as Print shows it, as a DXF file, in a zip (v0.7 E20). -->
        <button class="icon" onclick={exportDxfZip} disabled={exporting} title={exporting ? "Exporting…" : "Export DXF: every sheet as a DXF file at real size, in a zip"}><Icon name="dxf" /></button>
        <button class="icon" onclick={() => void print()} title="Print (opens the print view)"><Icon name="print" /></button>
        <span class="sep"></span>
        <button class="icon" class:active={editor.inSight("settings")} onclick={() => toggle("settings")} title={update.release ? "Settings: a newer Ferrule is out" : "Settings, and Status: Claude's connection, Quit Ferrule"}><Icon name="gear" />{#if update.release}<span class="updot"></span>{/if}</button>
      </div>
      <span class="status" class:error={editor.saveState === "error"}>{saveText}</span>
    </div>
    <div class="row two">
      <!-- The same order on every workbench (v0.5 A34): undo and redo | Fit and Split | align and distribute | Select | the workbench's own. -->
      {#if bench !== "live"}
        <button class="icon" disabled={!editor.canUndo} onclick={() => editor.undo()} title="Undo (Ctrl+Z)"><Icon name="undo" /></button>
        <button class="icon" disabled={!editor.canRedo} onclick={() => editor.redo()} title="Redo (Ctrl+Y)"><Icon name="redo" /></button>
        {#if bench === "design"}{@render charsButton()}{/if}
        <span class="sep"></span>
      {/if}
      {#if bench === "design"}
        <!-- Design's bar (v0.9 E42, E43; v0.8 E348 before them): the four views, then from the left as other bars are,
             *Check*, *Schedules*, *Logic…* (v0.9 E863) and *Devices* (its window, as everywhere), and on Network
             *Place sheets…* and *Export PDF*. Nothing pushed right. -->
        <div class="viewtabs" role="tablist" aria-label="Design view">
          <button role="tab" aria-selected={editor.designView === "equipment"} class:on={editor.designView === "equipment"} onclick={() => (editor.designView = "equipment")} title="Systems, plant and their points">Equipment</button>
          <button role="tab" aria-selected={editor.designView === "parts"} class:on={editor.designView === "parts"} onclick={() => (editor.designView = "parts")} title="Every drawn part with the real device it is">Parts</button>
          <button role="tab" aria-selected={editor.designView === "controller"} class:on={editor.designView === "controller"} onclick={() => (editor.designView = "controller")} title="The panel's controller: its modules, their channels, and the points on them">Controller</button>
          <button role="tab" aria-selected={editor.designView === "network"} class:on={editor.designView === "network"} onclick={() => (editor.designView = "network")} title="Comms plant by network: a LAN or a bus off the controller">Network</button>
        </div>
        <span class="sep"></span>
        <LabelButton icon="check" label="Check" active={editor.inSight("checks")} badge={checkCount} onclick={() => toggle("checks")} title={checkHover} />
        <LabelButton icon="schedules" label="Schedules" active={editor.inSight("schedules")} onclick={toggleSchedules} title="Every point, by system, with its channel and how it's wired: Schedules, on its Points tab" />
        <!-- *Import…* (v0.9 E366): its window takes both sheets, plant and networks, so it's on Design's bar in every view. -->
        <LabelButton icon="table" label="Import / Export…" active={!!editor.open.designImport} onclick={() => (editor.open.designImport = !editor.open.designImport)} title="Plant and points, and networks, from a CSV: its templates, and an export of what's here, are in its window" />
        <LabelButton icon="logic" label="Logic…" active={editor.inSight("logic")} onclick={() => toggle("logic")} title="The drawing's logic beside it, read off its wiring: what makes each relay, lamp and output come on" />
        <LabelButton icon="devices" label="Devices" active={editor.inSight("devices")} onclick={() => toggle("devices")} title="Every device, the project's and the shared library's, in its window: edit, duplicate, and sync the two by hand" />
        {#if editor.designView === "network"}
          <!-- Network's own (v0.9 E42), shown only there (v0.9 E138): on the other views they did nothing. -->
          <span class="sep"></span>
          {@const canPlace = !!editor.project.networks?.length}
          <button class:active={!!editor.open.placeNetSheets} disabled={!canPlace} onclick={() => (editor.open.placeNetSheets = !editor.open.placeNetSheets)} title={canPlace ? "The sheets the Draft takes: shown first, with where they go and their titles" : "With a network made: its diagram on a sheet"}>Place sheets…</button>
          <button disabled={!canPlace || exporting} onclick={() => void exportPdf(true)} title={!canPlace ? "With a network made: its diagram by itself as a PDF" : exporting ? "Exporting…" : "The network diagram by itself as a PDF: nothing is added to the set"}>Export PDF</button>
        {/if}
      {:else}
      <button class="icon" onclick={() => canvas?.fit()} title="Fit sheet (tap Space)"><Icon name="fit" /></button>
      <button class="icon" onclick={split} title="Split: the active tile in two, side by side, both showing its sheet. Each tile has its own bar to split right or down and to close"><Icon name="split" /></button>
      {#if bench === "draft"}
        <button class="icon" class:active={editor.colourCheck} onclick={() => (editor.colourCheck = !editor.colourCheck)}
          title="Colour check: every wire and busbar in its core colour (grey dashes: no colour set). Print and PDF stay black"><Icon name="colours" /></button>
      {/if}
      {@render charsButton()}
      {#if bench === "ga"}
        <!-- *Names* (v0.8 E381), a view option (v0.9 E16): an icon by Symbols, the screen's as colour check is; print and PDF are with tags, always. -->
        <button class="icon" class:active={editor.gaNames} onclick={() => { editor.gaNames = !editor.gaNames; saveGaNames(editor); }} title="Names: each device by its name (its legend, or its label) in place of its tag, on screen. Print and PDF are with tags, always"><Icon name="names" /></button>
        <!-- Snap guides (v0.8 E178), a modifier (v0.9 E16): beside *Names* in Panel (v0.9 E456, ruled 16:55: both are how the panel shows, not tools), on to start with, kept for you and not in the file. -->
        <button class="icon" class:active={settings.guides !== false} onclick={() => { settings.guides = settings.guides === false; saveSettings(); }} title="Guides: edges and middles snap to what's near while dragging, a line drawn to it. Hold Alt for one drag without"><Icon name="guides" /></button>
      {/if}
      {/if}
      {#if bench === "live" && editor.page.surface}
        <!-- *Names* on Simulate's bar too while it shows the panel (v0.9 E350), doing what it does in Panel and kept as Panel's is. -->
        <button class="icon" class:active={editor.gaNames} onclick={() => { editor.gaNames = !editor.gaNames; saveGaNames(editor); }} title="Names: each device by its name (its legend, or its label) in place of its tag, on screen. Print and PDF are with tags, always"><Icon name="names" /></button>
      {/if}
      {#if editor.page.surface && (bench === "ga" || bench === "live")}
        <!-- The panel's views (v0.9 E116): the net, where it's laid out, and three presets of it, in Panel and in Simulate, which opens on the one showing.
             One menu (v0.9 E429, ruled 25 Dec 2026, 09:21: once four buttons side by side), *Arrange as net* under *Net* in Panel; an icon with its ▾
             by *Names* (v0.9 E456, ruled 16:55, on mock-up 06), its hover naming the view showing, in Simulate on a surface too. -->
        <MenuButton icon="views" bare label="The panel's view: {viewName}" title="{viewName}: the panel's view showing. The net, where its surfaces are laid out, or the door, the backplate or the field; Arrange as net is under Net" items={viewItems} onpick={viewPick} />
      {/if}
      {#if bench !== "live" && bench !== "design"}
        <!-- Align and distribute (design-v0.3 §5): always icons, the name on hover. -->
        <span class="sep"></span>
        {#each ALIGN as a (a.how)}
          <button class="icon" disabled={!alignable.length} onclick={() => align(a.how)} title="{a.name}: {alignHint}"><Icon name={a.icon} /></button>
        {/each}
        <button class="icon" disabled={alignable.length < 3} onclick={() => distribute("across")} title="Distribute across: equal gaps between them, the outer two staying put (three or more)"><Icon name="distributeAcross" /></button>
        <button class="icon" disabled={alignable.length < 3} onclick={() => distribute("down")} title="Distribute down: equal gaps between them, the outer two staying put (three or more)"><Icon name="distributeDown" /></button>
      {/if}
      {#if bench !== "live" && bench !== "design" && bench !== "ga"}
        <span class="sep"></span>
        <!-- *Select* in Draft and Annotate; none in Panel (v0.9 E456, ruled 16:55: there's nothing else to pick with), where S still works. -->
        <button class="icon" class:active={editor.tool === "select"} onclick={() => ((editor.tool = "select"), (editor.placeSymbol = null), (editor.gaPlace = null))} title="Select (S)">
          <Icon name="select" />
        </button>
        {#if bench === "annotate"}
          <!-- Snap guides (v0.8 E178), a modifier (v0.9 E16): an icon by Select in Annotate, by *Names* in Panel (v0.9 E456), on to start with, kept for you and not in the file. -->
          <button class="icon" class:active={settings.guides !== false} onclick={() => { settings.guides = settings.guides === false; saveSettings(); }} title="Guides: edges and middles snap to what's near while dragging, a line drawn to it. Hold Alt for one drag without"><Icon name="guides" /></button>
        {/if}
        {#if bench === "draft"}
          <button class="tool" class:active={editor.tool === "wire"} onclick={() => ((editor.tool = "wire"), (editor.placeSymbol = null))} title="Draw wires (W)">
            <Icon name="wire" /> Wire
          </button>
        {/if}
      {/if}
      {#if bench === "live"}
        <span class="sep"></span>
        <span class="simnote">{editor.page.surface ? "Simulating: click the door's switches and buttons, a breaker, a fuse or a relay. Nothing on the panel is edited while it's on." : editor.page.ga ? "Simulating: a layout sheet stays as it prints. Work the panel in Panel." : "Simulating: click switches, buttons and plant outputs on the drawing, or a coil to flag it; double-click to follow a link. Nothing on a sheet is edited while it's on."}</span>
        <!-- The panel in 3D while it runs (v0.9 E154): its lamps, switches and relays as they are, from any sheet. -->
        {#if editor.project.pages.some((p) => p.surface)}{@render button3d()}{/if}
        <LabelButton icon="logic" label="Logic…" active={editor.inSight("logic")} onclick={() => toggle("logic")} title="The drawing's logic beside it, read off its wiring: what makes each relay, lamp and output come on" />
        <!-- The Devices window over Simulate (v0.8 E164): one window, as the one in Design is; a draw typed there moves the figures. -->
        <LabelButton icon="devices" label="Devices" active={editor.inSight("devices")} onclick={() => toggle("devices")} title="Every device, in one window over Simulate: change a draw and the figures move" />
      {:else if bench === "draft"}
        <span class="sep"></span>
        <!-- Draft's bar (v0.9 E140; v0.8 E283 before it): Check, To draw (v0.8 E262), Supplies, Renumber, Logic (v0.9 E863) | Schedules, Templates, Table. -->
        <LabelButton icon="check" label="Check" active={editor.inSight("checks")} badge={checkCount} onclick={() => toggle("checks")} title={checkHover} />
        <LabelButton icon="plant" label="To draw…" active={!!open.todraw} onclick={() => toggle("todraw")} title="What Design has, plant and modules, not drawn yet first, then what's drawn: place a view from here" />
        <LabelButton icon="distribution" label="Supplies" active={!!open.distribution} onclick={() => toggle("distribution")} title="Supplies: each voltage system and its conductors, which blocks and rails pick" />
        <LabelButton icon="renumber" label="Renumber" active={!!open.renumber} onclick={() => toggle("renumber")} title="See what Renumber would change to tags, terminal and wire numbers, then apply" />
        <LabelButton icon="logic" label="Logic…" active={editor.inSight("logic")} onclick={() => toggle("logic")} title="The drawing's logic beside it, read off its wiring: what makes each relay, lamp and output come on" />
        <span class="sep"></span>
        <LabelButton icon="schedules" label="Schedules" active={editor.inSight("schedules")} onclick={toggleSchedules} title="Terminal, cable and IO schedules" />
        <LabelButton icon="templates" label="Templates" active={!!open.templates} onclick={() => toggle("templates")} title="Save and stamp sheet and section templates" />
        <LabelButton icon="table" label="Table" active={!!open.table} onclick={() => toggle("table")} title="Table: every element in the project, to filter, edit and find-and-replace" />
        <!-- The Devices window (v0.9 E225), as on Design's bar and in Simulate: beside the sheet, it follows the part picked. -->
        <LabelButton icon="devices" label="Devices" active={editor.inSight("devices")} onclick={() => toggle("devices")} title="Every device, the project's and the shared library's, in its window: tiled beside the sheet, it shows the device of the part picked" />
      {:else if bench === "ga"}
        <span class="sep"></span>
        <LabelButton icon="check" label="Check" active={editor.inSight("checks")} badge={checkCount} onclick={() => toggle("checks")} title={checkHover} />
        <!-- The Panel window (v0.9 E14): the enclosure, the rules of thumb, the panel data and build notes, in one place. -->
        <LabelButton icon="ga" label="Panel…" active={!!open.panel} onclick={() => toggle("panel")} title="The panel's settings in one place: its enclosure, its rules of thumb, its panel data and build notes" />
        <LabelButton icon="schedules" label="Schedules" active={editor.inSight("schedules")} onclick={toggleSchedules} title="Terminal and cable schedules, and the bill of materials" />
        <LabelButton icon="place" label="Place parts…" active={!!open.place} onclick={() => toggle("place")} title="Parts from the schematic not on the panel yet: pick one, then click where it goes" />
        <!-- The Terminals window (v0.9 E400): the picked rail's strips, else the first rail with one, as a table. -->
        <LabelButton icon="terminals" label="Terminals…" active={!!open.strips} onclick={openTerminals} title="A rail's terminal strips as a table, the one place they're edited, with the rail under it in 2D and 3D: the picked rail's, else the first with a strip" />
        <!-- No *Properties* here (v0.9 E534, turning round v0.9 E97): picking a part, a rail or a strip opens its own; a
             surface's size, doors and plate are the Panel window's, its generic sizes its Rules of thumb', a view's scale
             chosen as it's placed, and its lock the padlock by its name. -->
        <!-- The panel's PDFs in one menu (v0.9 E427, ruled 25 Dec 2026, 08:45: one button, a drop-down, *Export*): its label
             plates (v0.8 E4), its layouts (v0.9 E1) and its build pack (v0.8 E383), each as its button did. -->
        <MenuButton icon="pdf" label="Export ▾" title={exporting ? "Exporting…" : "The panel's PDFs: its label plates, its layouts or its build pack"} items={EXPORTS} onpick={exportPick} />
      {/if}
      {#if editor.onLayoutSheet}
        <!-- A Layout sheet (v0.9 E119): its views and its details from one window (v0.9 E535: *Place detail…* and the
             browser's *Views* before). -->
        <span class="sep"></span>
        <LabelButton icon="place" label="Place views and details…" active={!!open.place} onclick={() => toggle("place")} title="Views of the panel's surfaces and details of its parts: pick one to see it and its scale, then place it on this sheet" />
      {/if}
      {#if bench === "ga" && editor.page.surface}
        <!-- The panel's canvas (v0.9 E12): *Arrange as net* lays the surfaces out round each backplate, from the views' menu since v0.9 E429. -->
        <span class="sep"></span>
        {@render button3d()}
      {/if}
    </div>
  </header>
  <main>
    {#if bench === "design"}
      <div class="pane"><DesignView {editor} {controllerActions} /></div>
      {#if editor.open.placeNetSheets && editor.designView === "network"}<PlaceNetSheets {editor} onplaced={netPlaced} onclose={() => (editor.open.placeNetSheets = false)} />{/if}
    {:else}
      <div class="pane"><Tiles {editor} node={editor.tiles} {sim} insetLeft={browserWidth} window={tileWindow} /></div>
      <Browser {editor} onbench={pickBench} bind:width={browserWidth} onplace={() => (open.place = true)} />
    {/if}
    {#if sim}
      <!-- Over Design too (v0.9 E204): a warning is seen to go as what caused it is put right. -->
      <FloatBox title="Simulation" store="sim" width={420} right={beside + 12} folded={!!beside}><SimPanel {editor} {sim} onlogic={() => editor.openLogic()} /></FloatBox>
    {:else if bench === "design"}
      <!-- Design has its own Properties beside its table. -->
    {:else if bench === "ga" || (editor.onLayoutSheet && gaSelected)}
      {#if gaSelected || editor.sheetSettings}
        <FloatBox title={gaSelected ? "Properties" : editor.page.surface ? "Surface" : "Sheet"} store="props" ask={editor.propsAsk} onclose={closeProps}>
          {#if editor.sheetSettings && !gaSelected}<SheetProps {editor} />{/if}
          <GaProps {editor} />
        </FloatBox>
      {/if}
    {:else if editor.selection.length || editor.sheetSettings}
      <FloatBox title={editor.selection.length ? "Properties" : "Sheet"} store="props" right={beside + 12} ask={editor.propsAsk} onclose={closeProps}>
        {#if editor.selection.length}<Props {editor} {sim} />{:else}<SheetProps {editor} />{/if}
      </FloatBox>
    {/if}
    {#if bench === "design" && editor.open.designDuplicate}
      <DuplicateDialog {editor} setOf={editor.duplicateSet ?? undefined} onclose={() => ((editor.open.designDuplicate = false), (editor.duplicateOf = []), (editor.duplicateSet = null))} />
    {/if}
    {#if bench === "design" && editor.open.designImport}
      <!-- Import (v0.9 E300): a window of its own, from the plant list's head or New plant's Start from. -->
      <ImportDialog {editor} onclose={() => (editor.open.designImport = false)} />
    {/if}
    {#if editor.linking}
      <div class="linkbar">
        Linking from {editor.linking.address}: click the link end to link to, or bare paper to carry the wire on there, on
        any sheet.
        Esc cancels.
        <button onclick={() => (editor.linking = null)}>Cancel</button>
      </div>
    {/if}
    {#if editor.message}
      <!-- A toast (v0.8 E240): a card at the bottom right, over the hint box, in its tone's colour (R36): a heading by its
           tone (none on a plain message), the message, its sheet, its button and a ✕, and a bar running its time down
           where it goes by itself. -->
      {#key editor.messageNo}
        <div class="toast" class:tone-error={editor.messageTone === "error"} class:tone-warning={editor.messageTone === "warning"} role="status">
          {#if editor.messageHeading || editor.messageSheet}<div class="toast-top">{#if editor.messageHeading}<strong class="toast-head">{editor.messageHeading}</strong>{/if}{#if editor.messageSheet}<span class="toast-sheet">{editor.messageSheet}</span>{/if}</div>{/if}
          <div class="toast-msg">{editor.message}</div>
          {#if editor.messageAction}{@const act = editor.messageAction}<div class="toast-acts"><button class="toast-act" onclick={() => { act.run(); editor.closeMessage(); }}>{act.label}</button></div>{/if}
          <button class="toast-x" title="Close" aria-label="Close" onclick={() => editor.closeMessage()}>✕</button>
          {#if editor.messageTimed}<div class="toast-bar" style:animation-duration="{TOAST_MS}ms"></div>{/if}
        </div>
      {/key}
    {/if}
    {#if editor.stampLinks}<StampLinks {editor} />{/if}
  </main>
  <!-- The bottom bar (v0.8 E289), one line in every workbench: on the left what's hovered or the tool in use and its keys,
       read from the one table of keys (E207), cut at the right; on the right how many are picked, where the pointer is,
       the sheet, the zoom and when it was last saved. Nothing on it is a button; a newer release is a link (v0.9 E80). -->
  <footer class="bottombar" aria-label="Status">
    <div class="bb-hints" role="note" aria-label="Keys">
      {#if editor.over3d}
        <!-- The 3D view's controls while the pointer's over it (v0.9 E372). -->
        {#each VIEW3D_KEYS as r (r.key)}<span class="bb-row"><span class="bb-key">{r.key}</span> {r.does}</span>{/each}<span class="bb-row">Nothing is edited here</span>
      {:else if bench !== "design" && editor.bar?.rows.length}
        {#if editor.bar.title}<span class="bb-title">{editor.bar.title}</span>{/if}
        {#each editor.bar.rows as r (r.id)}<span class="bb-row" class:lit={r.lit}><span class="bb-key">{r.key}</span> {r.does}</span>{/each}
      {/if}
    </div>
    <span class="bb-st">{pickedCount} picked</span>
    {#if bench !== "design" && editor.bar?.place}<span class="bb-st">Pointer at {editor.bar.place}</span>{/if}
    {#if bench !== "design"}<span class="bb-st">{editor.page.surface ? `Panel: ${editor.page.title}` : `Sheet ${editor.page.number} / ${sheetCount(editor.project)}`}</span>{/if}
    {#if bench !== "design" && editor.bar?.zoom}<span class="bb-st">{editor.bar.zoom}</span>{/if}
    {#if update.release}<a class="bb-st bb-update" href={update.release.url} target="_blank" rel="noreferrer" title="Opens v{update.release.version}'s page on GitHub">Update available</a>{/if}
    <span class="bb-st" class:bb-good={editor.saveState === "saved" && editor.savedAt} class:bb-bad={editor.saveState === "error"}>{savedText}</span>
  </footer>
  {#if editor.ask}<Ask {editor} />{/if}
</div>
{#if savingAs}
  <FileBrowser
    mode="save"
    initialName={editor.fileName || editor.project.project.title}
    onpick={(path, replace) => void saveAs(path, replace)}
    onclose={() => (savingAs = false)}
  />
{/if}
<!-- *3D…* (v0.9 E18, E129): on the panel's canvas, and in Simulate. -->
{#snippet button3d()}
  <button class:active={!!open.view3d} onpointerenter={() => void ready3d().catch(() => {})} onclick={toggle3d} title="The panel in 3D, to look at: the walls see-through by a slider, the door shut or open. It follows the panel as you work, floating or in a tile beside it. Nothing is edited there">3D…</button>
{/snippet}

{#snippet windowBody(name: string)}
  {#if name === "panel"}
    <PanelWindow {editor} onclose={() => toggle("panel")} />
  {:else if name === "view3d"}
    <Panel3dWindow {editor} {sim} onplace={placeShotOn} onclose={() => toggle("view3d")} />
  {:else if name === "distribution"}
    <SuppliesDialog {editor} onclose={() => ((editor.suppliesAt = null), toggle("distribution"))} />
  {:else if name === "todraw"}
    <Modal title="To draw" store="todraw" width={1180} fill away={editor.todrawAway} onclose={() => toggle("todraw")}>
      <ToDrawView {editor} />
    </Modal>
  {:else if name === "sheets"}
    <SheetsWindow {editor} onclose={() => ((editor.sheetAsked = false), toggle("sheets"))} />
  {:else if name === "logic"}
    <LogicWindow {editor} {sim} onclose={() => toggle("logic")} />
  {:else if name === "table"}
    <!-- Opened wider where the screen has room (v0.9 E500): 90% of its width, never under 1100 px; once dragged, as dragged (E71). -->
    <Modal title="Table" store="table" vw={90} width={1100} onclose={() => toggle("table")}>
      {#if bench === "draft"}<TableView {editor} />{:else}<p class="hint">The table is for Draft.</p>{/if}
    </Modal>
  {:else if name === "checks"}
    <!-- A window everywhere (v0.9 E41), Design too. -->
    <ChecksDialog {editor} onclose={() => toggle("checks")} />
  {:else if name === "templates"}
    <TemplatesDialog {editor} onclose={() => toggle("templates")} />
  {:else if name === "schedules"}
    <SchedulesDialog {editor} bind:tab={schedulesTab} onclose={() => toggle("schedules")} />
  {:else if name === "place" && editor.page.ga?.view === "detail" && !editor.page.surface}
    <!-- On a layout sheet, its views and details (v0.9 E535); on the panel, Place parts. -->
    <PlaceViewsDialog {editor} onclose={() => (toggle("place"), (editor.gaPlace = null))} />
  {:else if name === "plates"}
    <!-- *Label plate…* (v0.9 E926): the panel's plates, one of them to show on the sheet. -->
    <PlatesWindow {editor} onpanel={() => pickBench("ga")} onclose={() => toggle("plates")} />
  {:else if name === "place"}
    <PlacePartsDialog {editor} onclose={() => (toggle("place"), (editor.gaPlace = null))} />
  {:else if name === "project"}
    <ProjectDialog {editor} onclose={() => toggle("project")} />
  {:else if name === "settings"}
    <SettingsDialog onclose={() => toggle("settings")} />
  {:else if name === "devices"}
    <DevicesWindow {editor} onclose={() => toggle("devices")} />
  {:else if name === "chars"}
    <CharsWindow {editor} onbench={pickBench} onclose={() => toggle("chars")} />
  {:else if name === "strips"}
    <TerminalsWindow {editor} onclose={() => toggle("strips")} />
  {/if}
{/snippet}
<!-- Controller's own buttons (v0.8 E348), at its page's head. -->
{#snippet controllerActions()}
  <AddModuleMenu {editor} />
  <button disabled={!pickedAllocated} onclick={unallocate} title={pickedAllocated ? "Take the picked point off its channel" : "Pick an allocated point first"}>Unallocate</button>
  <button class:active={!!editor.open.designSuggest} disabled={!editor.project.controllers?.length} onclick={() => (editor.open.designSuggest = !editor.open.designSuggest)} title="What it would put on each channel, shown there faintly: change how, drag any of it about, then take it all, a module's, or one. Nothing's on a channel till you take it">Suggest</button>
  <button class:active={!!editor.open.placeSheets} disabled={!editor.project.controllers?.some((c) => c.slots.some((x) => x.module))} onclick={() => (editor.open.placeSheets = !editor.open.placeSheets)} title="A sheet for each module not drawn yet: shown first, with how its channels are split and where the sheets go">Place sheets…</button>
{/snippet}

{#snippet charsButton()}
  <!-- *Characters and fields* (v0.8 E334): after Fit, Split and Colour check; in Design, after Undo and Redo. -->
  <button class="icon" class:active={editor.inSight("chars")} onclick={() => toggle("chars")} title="Characters and fields: click them into words, copied to paste with Ctrl+V. Its Symbols go on the sheet"><Icon name="chars" /></button>
{/snippet}
{#snippet tileWindow(name: string, tile: string)}
  <Dockable {name} {tile}>{@render windowBody(name)}</Dockable>
{/snippet}
{#each DOCKABLE as name (name)}
  {#if open[name] && (!inTile.has(name) || (bench === "design" && editor.overDesign[name])) && (name !== "table" || bench === "draft") && (name !== "plates" || bench === "annotate") && (name !== "place" || bench === "ga" || editor.onLayoutSheet)}
    <Dockable {name}>{@render windowBody(name)}</Dockable>
  {/if}
{/each}
{#if docking.over}
  <!-- Dock guides in the middle of the tile a window is dragged over (v0.6 E35): it docks only when dropped on one. -->
  {@const o = docking.over}
  {@const ts = dockTargets(o.rect)}
  {#each ts as t (t.zone)}
    <div
      class="dockguide {t.zone}"
      class:on={docking.hint?.tile === o.tile && docking.hint.zone === t.zone}
      style:left="{t.x - t.size / 2}px"
      style:top="{t.y - t.size / 2}px"
      style:width="{t.size}px"
      style:height="{t.size}px"
    ><span></span></div>
  {/each}
{/if}
{#if docking.hint}
  {@const h = docking.hint}
  <div
    class="dockhint"
    style:left="{h.rect.left + (h.zone === "right" ? h.rect.width / 2 : 0)}px"
    style:top="{h.rect.top + (h.zone === "bottom" ? h.rect.height / 2 : 0)}px"
    style:width="{h.zone === "left" || h.zone === "right" ? h.rect.width / 2 : h.rect.width}px"
    style:height="{h.zone === "top" || h.zone === "bottom" ? h.rect.height / 2 : h.rect.height}px"
  ></div>
{/if}
{#if open.renumber}
  <RenumberDialog {editor} onclose={() => (open.renumber = false)} />
{/if}
{#if noPlates}
  <Modal title="Export label plates" store="no-plates" width={440} onclose={() => (noPlates = false)}>
    <p>There are no plates in this project to export: no label plates, and no door device with a legend.</p>
    <div class="buttons"><button onclick={() => (noPlates = false)}>Close</button></div>
  </Modal>
{/if}
{#if layoutsAsk}
  <!-- *Export layouts…* (v0.9 E1): the surfaces a page each, apart from the set; its one tick, asked as it's exported. -->
  <Modal title="Export layouts" store="export-layouts" width={420} onclose={() => (layoutsAsk = false)}>
    <p>The panel apart from the drawing set, as an orthographic set: the door with its sides, the backplate and the door's inside, split across pages as they need, each at the largest layout scale that fits; then the panel data and build notes.</p>
    <label class="check"><input type="checkbox" bind:checked={layoutsNotes} /> With their dimensions and notes</label>
    <div class="buttons">
      <button class="primary" disabled={!editor.project.pages.some((p) => p.surface)} onclick={() => ((layoutsAsk = false), void exportPdf(false, false, false, layoutsNotes ? "notes" : "plain"))}>Export</button>
      <button onclick={() => (layoutsAsk = false)}>Cancel</button>
    </div>
  </Modal>
{/if}
{#if pdfError}
  <Modal title="Export PDF" store="pdf-error" width={520} onclose={() => (pdfError = "")}>
    <p>The PDF couldn't be made.</p>
    <p class="cause">{pdfError}</p>
    <p>
      The print view makes the same {pdfKind === "plates" ? "label plates" : pdfKind === "network" ? "network diagram" : pdfKind === "pack" ? "build pack" : pdfKind === "layouts" ? "layouts" : "A4 sheets"}:
      choose <strong>Save as PDF</strong> as the printer.
    </p>
    {#if pdfCommand}
      <p>What Ferrule ran, to try by hand in a command prompt:</p>
      <pre class="command">{pdfCommand}</pre>
    {/if}
    <div class="buttons">
      <button
        onclick={() => {
          pdfError = "";
          void print(pdfKind);
        }}>Print → Save as PDF</button
      >
      {#if pdfCommand}
        <button
          onclick={() => {
            void navigator.clipboard?.writeText(pdfCommand).then(() => (pdfCopied = true));
          }}>{pdfCopied ? "Copied" : "Copy command"}</button
        >
      {/if}
      <button onclick={() => ((pdfError = ""), (pdfCopied = false))}>Close</button>
    </div>
  </Modal>
{/if}

<style>
  .editor {
    display: grid;
    overflow: hidden;
    /* The bars are as wide as the window, never their contents (v0.6 E36). */
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto 1fr auto;
    height: 100vh;
  }
  header {
    display: flex;
    flex-direction: column;
    border-bottom: 1px solid var(--line);
    background: var(--raised);
    /* Above the workbench below it, so a menu opened from the bar shows over
       it: in the dark theme the bar is filtered, which keeps its menus in its
       own layer, and the Design workbench, filtered too, would otherwise be
       drawn over them. Under the windows (from 41). */
    position: relative;
    z-index: 25;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0 10px;
    height: 40px;
    white-space: nowrap;
  }
  /* Row one fits by stages (v0.6 E36): the title shortens, then the workbench buttons go to icons. */
  .row.one {
    overflow: hidden;
  }
  /* Row two wraps onto another line, keeping its names. */
  .row.two {
    height: auto;
    min-height: 38px;
    flex-wrap: wrap;
    row-gap: 4px;
    padding-top: 3px;
    padding-bottom: 3px;
    box-sizing: border-box;
    background: var(--raised);
    border-top: 1px solid var(--line);
  }
  header :global(button) {
    white-space: nowrap;
    flex: none;
  }
  button.icon {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 4px;
    border: 1px solid transparent;
    background: none;
    border-radius: 4px;
    color: var(--text);
  }
  button.icon:hover:not(:disabled),
  .tool:hover {
    background: var(--hover);
  }
  button.icon.active,
  .tool.active {
    background: var(--picked);
    border-color: var(--accent);
    color: var(--on-picked);
  }
  button.icon:disabled {
    opacity: 0.35;
  }
  .tool {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 3px 8px 3px 5px;
    border: 1px solid transparent;
    background: none;
    border-radius: 4px;
    font-size: 13px;
    color: var(--text);
    cursor: pointer;
  }
  .title {
    font-size: 14px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 280px;
    /* It gives way first when the bar is narrow, down to a few letters (v0.6 E36). */
    flex: 0 1 auto;
    min-width: 80px;
    margin-right: 8px;
  }
  .workbench {
    display: flex;
  }
  .workbench :global(button) {
    border-radius: 0;
    padding: 4px 12px;
  }
  .workbench :global(button:first-child) {
    border-radius: 4px 0 0 4px;
  }
  .workbench :global(button:last-child) {
    border-radius: 0 4px 4px 0;
  }
  .workbench :global(button:only-child) {
    border-radius: 4px;
  }
  .workbench :global(button + button) {
    margin-left: -1px;
  }
  /* A workbench's own modes, joined to it (E794): icons, closer than a workbench is. */
  .workbench :global(button.iconly:not(:first-child):not(:last-child)) {
    padding: 4px 8px;
  }
  /* Simulate, apart from the workbenches it's over (v0.9 E204). */
  .workbench.layer {
    margin-left: 10px;
  }
  /* Design's views as tabs (v0.8 E263): joined to the view under them, the picked one open into it; the buttons
     beside them stay buttons. */
  .viewtabs {
    display: flex;
    align-self: stretch;
    align-items: flex-end;
    gap: 2px;
    margin-bottom: -4px;
  }
  .viewtabs :global(button) {
    border: 1px solid transparent;
    border-bottom: none;
    border-radius: 5px 5px 0 0;
    background: none;
    color: var(--text-2);
    padding: 5px 14px 7px;
  }
  .viewtabs :global(button:hover:not(.on)) {
    background: var(--hover);
    border-color: transparent;
  }
  .viewtabs :global(button.on) {
    background: var(--raised);
    border-color: var(--line);
    color: var(--text);
    font-weight: 600;
    position: relative;
    z-index: 1;
  }
  .group {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .grow {
    flex: 1;
  }
  button.primary {
    background: var(--fill);
    border-color: var(--fill);
    color: var(--on-fill);
  }
  .simnote {
    font-size: 12px;
    color: var(--warn);
  }
  .sep {
    width: 1px;
    height: 20px;
    background: var(--line);
    margin: 0 4px;
    flex: none;
  }
  .status {
    font-size: 12px;
    color: var(--text-3);
    min-width: 7em;
    text-align: right;
  }
  .status.error {
    color: var(--error);
    font-weight: bold;
  }
  main {
    position: relative;
    overflow: hidden;
    display: grid;
    grid-template-columns: 1fr;
    /* One row the height of the window: a table taller than it scrolls inside. */
    grid-template-rows: minmax(0, 1fr);
    min-height: 0;
  }
  /* The command a failed export ran (v0.8 E371): selectable, wrapped, never wider than the window. */
  .command {
    font-family: ui-monospace, Consolas, monospace;
    font-size: 11px;
    white-space: pre-wrap;
    word-break: break-all;
    max-height: 9em;
    overflow: auto;
    user-select: text;
    padding: 6px 8px;
    background: var(--raised);
    border: 1px solid var(--line);
    border-radius: 4px;
  }
  .cause {
    font-family: ui-monospace, Consolas, monospace;
    font-size: 12px;
    background: var(--raised);
    border: 1px solid var(--line);
    border-radius: 4px;
    padding: 6px 8px;
    word-break: break-word;
  }
  .buttons {
    display: flex;
    gap: 6px;
  }
  .pane {
    position: relative;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
  }
  .linkbar {
    position: absolute;
    top: 10px;
    left: 50%;
    transform: translateX(-50%);
    background: var(--lit-bg);
    border: 1px solid var(--lit);
    color: var(--text);
    padding: 5px 10px;
    border-radius: 4px;
    font-size: 13px;
    z-index: 30;
    display: flex;
    gap: 10px;
    align-items: center;
  }
  .dockguide {
    position: fixed;
    z-index: calc(var(--z-overlay) + 1); /* v0.9 E64 */
    pointer-events: none;
    box-sizing: border-box;
    border-radius: 3px;
    background: var(--panel);
    border: 1.5px solid var(--accent);
    box-shadow: 0 1px 4px var(--shadow);
  }
  /* Each guide shades the side of the tile it docks to. */
  .dockguide span {
    position: absolute;
    background: var(--accent);
    opacity: 0.55;
  }
  .dockguide.left span {
    left: 2px;
    top: 2px;
    bottom: 2px;
    width: 40%;
  }
  .dockguide.right span {
    right: 2px;
    top: 2px;
    bottom: 2px;
    width: 40%;
  }
  .dockguide.top span {
    left: 2px;
    right: 2px;
    top: 2px;
    height: 40%;
  }
  .dockguide.bottom span {
    left: 2px;
    right: 2px;
    bottom: 2px;
    height: 40%;
  }
  /* The centre takes the tile's place: it shades the whole of it. */
  .dockguide.center span {
    inset: 2px;
  }
  .dockguide.on {
    background: var(--picked);
  }
  .dockguide.on span {
    opacity: 1;
  }
  .dockhint {
    position: fixed;
    background: var(--picked);
    border: 2px solid var(--accent);
    z-index: var(--z-overlay); /* v0.9 E64 */
    pointer-events: none;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
  }
  /* Pick by type (v0.8 E108): no wider than it needs, whatever a type's name. */
  .picktype {
    max-width: 12em;
  }
  /* A toast (v0.8 E240): a card at the bottom right, over the hint box, which keeps its place under it. */
  /* The bottom bar (v0.8 E289): the panel's ground, one line, those hints shown there's room for, each whole. */
  .bottombar {
    display: flex;
    align-items: center;
    height: 26px;
    background: var(--panel);
    border-top: 1px solid var(--line);
    color: var(--text-2);
    font-size: 12px;
    white-space: nowrap;
    overflow: hidden;
    user-select: none;
  }
  .bb-hints {
    flex: 1;
    min-width: 0;
    height: 18px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 14px;
    padding: 0 12px;
    overflow: hidden;
    line-height: 18px;
  }
  .bb-title {
    color: var(--text);
    font-weight: 600;
  }
  .bb-row.lit {
    color: var(--accent);
  }
  .bb-key {
    display: inline-block;
    padding: 0 5px;
    border: 1px solid var(--line-strong);
    border-radius: 3px;
    background: var(--raised);
    color: var(--text);
    font-size: 11px;
    line-height: 16px;
  }
  .bb-row.lit .bb-key {
    border-color: var(--accent);
  }
  .bb-st {
    padding: 0 10px;
    border-left: 1px solid var(--line);
  }
  .bb-update {
    color: var(--warn);
    text-decoration: none;
  }
  .bb-update:hover {
    text-decoration: underline;
  }
  /* A newer release (v0.9 E80): a dot on Settings, no number, as Check's badge is a count. */
  .icon:has(> .updot) {
    position: relative;
  }
  .updot {
    position: absolute;
    top: 1px;
    right: 1px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--warn);
  }
  .bb-good {
    color: var(--good);
  }
  .bb-bad {
    color: var(--error);
  }
  .toast {
    position: absolute;
    right: 12px;
    bottom: 12px;
    width: 340px;
    max-width: calc(100% - 24px);
    padding: 8px 30px 10px 12px;
    background: var(--panel);
    color: var(--text);
    border: 1px solid var(--line);
    border-left: 4px solid var(--accent);
    border-radius: 5px;
    box-shadow: 0 4px 16px var(--shadow);
    font-size: 13px;
    line-height: 1.4;
    overflow: hidden;
    z-index: var(--z-popup); /* over every window: what one refuses is said here (30 Dec 2026) */
  }
  /* Its tone (R36): red for an error, amber for a warning. */
  .toast.tone-error {
    border-left-color: var(--error);
  }
  .toast.tone-warning {
    border-left-color: var(--warn);
  }
  .toast-top {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 2px;
  }
  .toast-head {
    font-size: 12px;
  }
  .tone-error .toast-head {
    color: var(--error);
  }
  .tone-warning .toast-head {
    color: var(--warn);
  }
  .toast-sheet {
    font-size: 12px;
    color: var(--text-3);
  }
  .toast-acts {
    margin-top: 6px;
  }
  .toast-act {
    font-size: 12px;
    padding: 2px 10px;
  }
  .toast-x {
    position: absolute;
    top: 4px;
    right: 4px;
    padding: 0 5px;
    background: none;
    color: var(--text-3);
    border: none;
    cursor: pointer;
    font-size: 12px;
  }
  /* The time it has left, running down (v0.8 E240). */
  .toast-bar {
    position: absolute;
    left: 0;
    bottom: 0;
    height: 3px;
    width: 100%;
    background: var(--accent);
    transform-origin: left;
    animation-name: toast-time;
    animation-timing-function: linear;
    animation-fill-mode: forwards;
  }
  .tone-error .toast-bar {
    background: var(--error);
  }
  .tone-warning .toast-bar {
    background: var(--warn);
  }
  @keyframes toast-time {
    from {
      transform: scaleX(1);
    }
    to {
      transform: scaleX(0);
    }
  }
</style>
