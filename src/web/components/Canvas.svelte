<script lang="ts">
  import { isGeneric } from "../../core/stands";
  import { hot } from "../hotbar.svelte";
  import { sameMiddle, wholeIn } from "../viewfit";
  import { paletteItems, pickItem } from "../partkeys";
  import { contentsRows } from "../../core/annotations";
  import { sheetCount, sheetsOf } from "../../core/panel";
  import { labelDrag, snapAlong, tableRelease } from "../labeldrag";
  import { lineUp, placeSetBlock, placeSite } from "../../core/runs";
  import { held, keysFor, lit, modsOf, type Bench, type KeyContext, type Mods } from "../keys";
  import { placeModulesOnGa } from "../../core/controllers";
  import { untrack } from "svelte";
  import Atlas from "./Atlas.svelte";
  import {
    AREA_MM,
    AREA_UNITS,
    SHEET_MM,
    columnOf,
    UNIT_MM,
    type Vec,
    pointInRect,
    rectsIntersect,
    offsetRect,
    snapVec,
    clampToArea,
    textUnits,
    rotate,
  } from "../../core/geometry";
  import {
    addElement,
    addSection,
    addCloud,
    moveElements,
    placePlantView,
    setBoundary,
    keepLanding,
    setManualRoute,
    setTapRoute,
    updateCloud,
    cloudsOn,
    addAsset,
    addImage,
    addGaItem,
    addGaDevice,
    addEarthBar,
    addGaDim,
    moveGaItems,
    updateGaItem,
    updateElement,
    setWireLabelAt,
    setWireColourAt,
    setViewMarkAt,
    updateSection,
    setPartPoints,
    wire,
    moveWireEnd,
    linkFromSource,
    placeGaDevice,
    addAssembly,
    dropGaDevice,
    closeUpGap,
    placingParams,
    type WireEnd,
    placeSurface,
    lockSurface,
    cutFor,
    cutIntoWire,
    routeBetween,
    slideStrip,
    moveStripToRail,
    takeStripOff,
    rotateElements,
    setFlip,
    deleteElements,
    deleteSegments,
    setConductorNumber,
  } from "../../core/ops";
  import { builtExtent, placedStrips, stripDrop, stripItem, stripOnto, type DropRail, type PlacedStrip } from "../../core/strips";
  import { paperColour, settings } from "../settings.svelte";
  import { goneOn, goneText } from "../../core/modules";
  import { isGone } from "../../core/terminals";
  import { benchOf, canFlip, canRotate, contentsSheetAt, turnsOf, codeRects, endNameRects, getSymbol, isBar, isTimerCoil, labelBlockRect, ratingBlockRect, tagBlockRect, localGeometry, formatPoints, nearestOnOutline, outlinePoint, partPoints, terminalBox, viewLayout, terminalPoint, textBounds, PLANT, type Geometry } from "../../core/symbols";
  import { otherPieces, otherSection } from "../../core/modules";
  import { carryingPins, deadPins, pointRef } from "../../core/points";
  import { happened } from "../../core/logicask";
  import { partsFor } from "../../core/logicwires";
  import { flowOnPage } from "../../core/flow";
  import { ownLive } from "../../core/sim";
  import {
    GA_ORIGIN,
    CAPTION_MM,
    detailSpace,
    frameView,
    toFrameMm,
    toSourceMm,
    type FrameView,
    dimLayout,
    dimFrame,
    dimTargets,
    stripRuns,
    doorHoles,
    isDoorView,
    drawnGaItems,
    gaFrame,
    mmToUnits,
    nearestDimTarget,
    partDeviceSize,
    pickOrder,
    selectorOn,
    sheetTakes,
    sheetToGa,
    snapToRail,
    type DimTarget,
  } from "../../core/ga";
  import type { GaDimPoint, GaItem, Project } from "../../core/model";
  import { cloudPath } from "../../core/titleblock";
  import { readImage } from "../images";
  import { elementTexts } from "../../core/tags";
  import { snapGuides, type Guide } from "../../core/snapguides";
  import { dropRails, levelAcross, panelPicture, type PlacedSurface } from "../../core/panelview";
  import { alignElements, alignGaItems, distributeGaItems, type AlignHow } from "../../core/align";
  import { sheetMenu, type MenuFacts, type SheetMenuItem } from "../sheetmenu";
  import { cutBy, pasteHeld } from "../copying";
  import { withElementIndex } from "../../core/elementindex";
  import { routePage } from "../../core/routing";
  import { stampTemplate } from "../../core/templates";
  import { leftOutText } from "../../core/copy";
  import { doorOwner, detailAround, lastTrunkingDepth, railNumber, lampColourOf, withRailKit, doorDevicePart, handleTie, dragGaps, gapMove, nextAtPitch, nextOnRail, placedParts, railMidway, rowGap, trunkingRun, onTrunking, plateTag } from "../../core/ga";
  import { deviceFigureLines, deviceOver, loadFigureLines, overRating, placeFigures, supplyFigureLines } from "../../core/supplyload";
  import { placeShot } from "../../core/shots";
  import { SHOWN_PLATE, shownWidth } from "../../core/shownplate";
  import { railTap } from "../../core/routing";
  import { distanceToRoute, dragLeg, dragTapLeg, fanIn, fractionAlong, nearestPointOnRoute, routeOf, simpleRoute, simplifyRoute } from "../../core/wires";
  import type { Element, Page, PlantItem, Segment } from "../../core/model";
  import { EARTH_DIST } from "../../core/model";
  import type { Editor, GaPlace } from "../editor.svelte";
  import { getAvoid } from "../avoid";
  import { isTyping } from "../typing";
  import type { Simulator } from "../sim.svelte";
  import { contactRows, contactTableAt, contactTableRect, contactTableRowAt, contactTableW, isMaster, isSlave, linkedTarget, partnerOf } from "../../core/xref";
  import Sheet from "./Sheet.svelte";
  import ElementView from "./ElementView.svelte";
  import { dismiss } from "../dismiss";
  import { lampGlow } from "../lamps";
  import { liveColours } from "../livecolours";

  let {
    editor,
    sim: running = null,
    insetLeft = 0,
    atlas = false,
    tile = "",
  }: {
    editor: Editor;
    sim?: Simulator | null;
    /** Width (px) covered by the floating browser on the left of the main area: Fit centres the sheet in the rest. */
    insetLeft?: number;
    /** Show the sheet overview in the top-right corner (of the active tile). */
    atlas?: boolean;
    /** The tile this canvas is in (design-v0.3 §7): it shows that tile's sheet, and clicking it makes it the active tile. */
    tile?: string;
  } = $props();
  /** The tile being worked on: what's picked, the overview and jumps belong to it. */
  const isActive = $derived(!tile || editor.activeTile === tile);
  /** Simulate's load figures on the sheet are 1.8 mm (v0.8 E103). */
  const DETAIL_UNITS = textUnits("detail");

  let svg: SVGSVGElement | undefined = $state();
  let box = $state({ w: 1200, h: 800 });
  /**
   * Its size known, its first measure in (v0.9 E521): a go-to asked as it mounts (Parts' ↗ from Design) waits for it, as
   * it was worked out on the guessed size and then lost to the first measure's fit.
   */
  let sized = $state(false);

  // View box in sheet millimetres.
  let view = $state({ x: -5, y: -5, w: SHEET_MM.w + 10 });
  const viewH = $derived(view.w * (box.h / Math.max(1, box.w)));

  type Gesture =
    | { kind: "pan"; client: Vec; start: { x: number; y: number } }
    | { kind: "drag"; start: Vec; delta: Vec; ids: string[]; guides?: Guide[]; drop?: string; /** A loose wire's end over what it would join (v0.9 E233). */ over?: Pending | null }
    | { kind: "wireend"; seg: string; end: "from" | "to"; start: Vec; at: Vec; over: Pending | null; moved: boolean }
    | { kind: "leg"; seg: string; leg: number; start: Vec; original: Vec[]; points: Vec[]; tap?: boolean; drop?: string }
    | { kind: "band"; start: Vec; cur: Vec; add: boolean; ga?: true; hit?: string }
    | { kind: "secnew"; start: Vec; cur: Vec; cloud?: boolean; shot?: boolean }
    | { kind: "secmove"; id: string; start: Vec; rect: Rect4; delta: Vec }
    | { kind: "secsize"; id: string; start: Vec; rect: Rect4; delta: Vec; edges: string }
    | { kind: "cloudmove"; id: string; start: Vec; rect: Rect4; delta: Vec }
    | { kind: "elsize"; id: string; start: Vec; size: Vec; delta: Vec; keepShape: boolean; /** A label plate shown (v0.9 E926): only ever its own shape. */ plate: boolean }
    | { kind: "point"; id: string; index: number; start: Vec; points: Vec[]; delta: Vec }
    | { kind: "gadrag"; ids: string[]; start: Vec; delta: Vec; pageId?: string; through?: FrameView; guides?: Guide[]; gaps?: boolean; drop?: string; mirror?: boolean }
    | { kind: "gasize"; id: string; start: Vec; size: Vec; delta: Vec; pageId?: string; through?: FrameView; fromStart?: boolean; at0?: Vec }
    | { kind: "ganew"; what: "rail" | "trunking" | "detail"; start: Vec; cur: Vec; through?: FrameView }
    /** A strip slid along its rail (v0.9 E410): where it started and where it's going, mm from the rail's start, kept on it. */
    | {
        kind: "stripslide";
        id: string;
        rail: string;
        strip: string;
        start: Vec;
        at0: number;
        at: number;
        upright: boolean;
        max: number;
        /** Where it was taken along it, from its start, and its length (v0.9 E461): kept as it goes onto another rail. */
        grab: number;
        w: number;
        /** Where it was taken across its rail, from the rail's middle (v0.9 E546): its body's line is the pointer less this. */
        across: number;
        /** The rails it may go onto (v0.9 E546): its surface's, and the other surfaces' on the canvas. */
        rails: DropRail[];
        /** Over another rail (v0.9 E461; another surface's since v0.9 E546): onto it, from `at` along it, where it fits. */
        to?: { page: string; rail: string; at: number; name: string; fits: boolean } | null;
        /** Well clear of any rail (v0.9 E461): off, moved by this much while it's dragged. */
        off?: Vec | null;
      }
    | { kind: "cloudsize"; id: string; start: Vec; rect: Rect4; delta: Vec; edges: string }
    | { kind: "table"; coil: string; start: Vec; at: Vec; delta: Vec; row: number; movable: boolean; moved: boolean }
    | { kind: "labelblock"; id: string; start: Vec; from: Vec; delta: Vec }
    | { kind: "ratingblock"; id: string; start: Vec; from: Vec; delta: Vec; /** A coil's tag (v0.8 E136), not a rating. */ tag?: boolean }
    | { kind: "endname"; id: string; end: "left" | "right"; start: Vec; from: Vec; delta: Vec }
    /** A rail's colour code slid along it (v0.8 E155): `dir` the rail's way across the sheet, `along` how far. */
    | { kind: "railcode"; id: string; end: "left" | "right"; start: Vec; from: number; dir: Vec; along: number }
    | { kind: "mark"; id: string; t: number }
    | { kind: "wiretext"; seg: string; f: number; part: "number" | "colour" }
    | { kind: "boundary"; y: number }
    | null;
  type Rect4 = [number, number, number, number];
  let gesture = $state<Gesture>(null);
  let pointer: Vec | null = $state(null);
  let spaceDown = $state(false);
  /** A tap of Space (down and up, no panning in between) fits the sheet. */
  let spaceAt = 0;
  let spacePanned = false;

  /** A polygon being drawn: its corners so far (sheet units). */
  let polyDraft: Vec[] = $state([]);

  /** A wire being drawn: where it starts. */
  type Pending = { end: WireEnd; at: Vec };
  /** A link end linked with another sheet's isn't joined to anything (v0.9 E233). */
  const PAIRED = "It carries on to another sheet, so it isn't joined: set its Continues at to Not linked first";
  let pending: Pending | null = $state(null);
  /** The sheet a wire carried on from a link end starts on (Link…, then bare paper: A27). */
  let carryPage = "";

  const shown = $derived(tile ? (editor.project.pages.find((p) => p.id === editor.tilePage(tile)) ?? editor.page) : editor.page);
  /**
   * The page drawn (v0.9 E12): a surface at 1 to 1 on the panel's canvas, its scale kept in the file for its notes and
   * the views of it on sheets; in Annotate it's drawn at that scale by itself, as its notes are laid out, to edit them.
   */
  const page = $derived(shown.surface && shown.ga && editor.mode !== "annotate" ? { ...shown, ga: { ...shown.ga, scale: 1 } } : shown);
  /** What can be picked: drafting (parts, wires, rails…) or annotation (text, boxes, sections, clouds…). */
  const bench = $derived(editor.mode === "annotate" ? "annotate" : "draft");
  /** Simulate on over this canvas (v0.9 E204): a click works what's on it, and nothing on it is edited. */
  const live = $derived(!!running);
  /**
   * The simulation this canvas shows: none on a Layout sheet (v0.9 E205, over v0.8 E223's frames), which is drawn as it
   * prints, its views and details of the panel with it. The panel is worked on the panel.
   */
  const sim = $derived(shown.ga && !shown.surface ? null : running);
  const clouds = $derived(cloudsOn(editor.project, page.id));
  // Each part's texts and shape, its parts found by an index while they're worked out (v0.8 E84).
  const geoms = $derived(
    withElementIndex(editor.project, () => new Map<string, Geometry>(page.elements.map((e) => [e.id, localGeometry(e, elementTexts(e, editor.project))]))),
  );
  const selected = $derived(new Set(isActive ? editor.selection : []));

  $effect(() => {
    // Drop a half-drawn wire when the tool or page changes: not one just carried on from a
    // link end, which starts the wire tool on its own sheet.
    const tool = editor.tool;
    const here = page.id;
    untrack(() => {
      const end = pending?.end;
      if (!(end && "free" in end && end.linkTo && tool === "wire" && carryPage === here)) pending = null;
    });
    polyDraft = [];
    dimDraft = [];
    dimThrough = null;
  });

  /** How much of this canvas the floating browser covers: none unless the tile is at the left of the main area. */
  function covered(): number {
    const main = svg?.closest("main");
    if (!svg || !main) return insetLeft;
    const left = svg.getBoundingClientRect().left - main.getBoundingClientRect().left;
    return Math.max(0, insetLeft - left);
  }

  /** Whether the whole sheet, or the panel's whole canvas, is in view in a box this size (v0.9 E202). */
  function wholeShown(size: { w: number; h: number }): boolean {
    const all = picture ? pictureBox() : { x0: 0, y0: 0, x1: SHEET_MM.w, y1: SHEET_MM.h };
    return !!all && wholeIn(view, size, all);
  }

  export function fit(): void {
    // A surface (v0.9 E12): the panel's whole canvas.
    if (picture) return fitPicture();
    // Fit the sheet into the part of the canvas not covered by the browser.
    const inset = covered() < box.w * 0.5 ? covered() : 0;
    const aw = Math.max(1, box.w - inset);
    const bh = Math.max(1, box.h);
    const mmPerPx = Math.max((SHEET_MM.w + 10) / aw, (SHEET_MM.h + 10) / bh);
    view = { x: SHEET_MM.w / 2 - (inset + aw / 2) * mmPerPx, y: SHEET_MM.h / 2 - (bh / 2) * mmPerPx, w: box.w * mmPerPx };
  }

  /** Where it's looking and how close, or that the whole of it's in view: to be put back as it was (`see`), in whatever room there is then (v0.9 E863). */
  export function seen(): { cx: number; cy: number; mmPerPx: number; whole: boolean } {
    const mmPerPx = view.w / Math.max(1, box.w);
    return { cx: view.x + view.w / 2, cy: view.y + (box.h * mmPerPx) / 2, mmPerPx, whole: wholeShown(box) };
  }
  export function see(v: ReturnType<typeof seen>): void {
    if (v.whole) return fit();
    view = { x: v.cx - (v.mmPerPx * box.w) / 2, y: v.cy - (v.mmPerPx * box.h) / 2, w: v.mmPerPx * box.w };
  }

  /** Cancel a wire in progress or a drag. Returns true if there was one. */
  export function cancel(): boolean {
    if (editor.tool === "shot" && !gesture) {
      editor.shot = null;
      editor.tool = "select";
      return true;
    }
    if (trunkStart) {
      trunkStart = null;
      return true;
    }
    if (pending || gesture || polyDraft.length || dimDraft.length) {
      pending = null;
      gesture = null;
      polyDraft = [];
      dimDraft = [];
      dimThrough = null;
      return true;
    }
    return false;
  }

  $effect(() => {
    if (!svg) return;
    const ro = new ResizeObserver(([entry]) => {
      const first = box.w === 1200 && box.h === 800;
      const was = box;
      const now = { w: entry!.contentRect.width, h: entry!.contentRect.height };
      // Its tile's changed size (v0.9 E202): the whole sheet was in view, it's fitted again; zoomed in on something, that
      // stays where it was.
      const whole = !first && wholeShown(was);
      box = now;
      if (first) {
        sized = true;
        if (!restoreView()) fit();
      } else if (now.w < 1 || now.h < 1 || was.w < 1 || was.h < 1 || (now.w === was.w && now.h === was.h)) return;
      else if (whole) fit();
      else view = sameMiddle(view, was, now);
    });
    ro.observe(svg);
    return () => ro.disconnect();
  });

  function toMm(e: { clientX: number; clientY: number }): Vec {
    const ctm = svg!.getScreenCTM()!.inverse();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm);
    return [p.x, p.y];
  }
  function toUnits(e: { clientX: number; clientY: number }): Vec {
    const [x, y] = toMm(e);
    return [(x - AREA_MM.x) / UNIT_MM, (y - AREA_MM.y) / UNIT_MM];
  }

  // -------------------------------------------------------------------------
  // Hit testing

  function hitElement(pt: Vec): Element | null {
    // A terminal strip line runs over its terminals: they're picked first, the line only where it's clear of them.
    return hitElementIn(pt, false) ?? hitElementIn(pt, true);
  }

  function hitElementIn(pt: Vec, stripLines: boolean): Element | null {
    const els = page.elements;
    for (let i = els.length - 1; i >= 0; i--) {
      const el = els[i]!;
      if (el.symbol === "junction" || benchOf(el) !== bench || (el.symbol === "strip-line") !== stripLines) continue;
      const g = geoms.get(el.id);
      if (!g) continue;
      const local: Vec = [pt[0] - el.pos[0], pt[1] - el.pos[1]];
      const corners = partPoints(el);
      if (corners) {
        // Arrows and polygons are picked by their lines, so what's inside a polygon can still be picked.
        const ring = el.symbol === "polygon" ? [...corners, corners[0]!] : corners;
        if (distanceToRoute(pt, ring).dist < 0.7) return el;
        continue;
      }
      if (el.symbol === "box") {
        // A box is picked by its outline (or its label), so what's inside it can still be picked.
        const b = g.body;
        const inside = pointInRect(local, b, 0.6);
        const deep = pointInRect(local, { x: b.x + 0.6, y: b.y + 0.6, w: b.w - 1.2, h: b.h - 1.2 }, 0);
        const onLabel = !!el.label && local[0] < Math.min(b.w, 20) && local[1] < 2.4;
        if ((inside && !deep) || (deep && onLabel)) return el;
        continue;
      }
      if (pointInRect(local, g.bbox, 0.5)) return el;
    }
    return null;
  }

  /** The one selected element that can be sized by dragging its corner, if any. */
  function resizable(): { el: Element; size: Vec; corner: Vec } | null {
    if (live || editor.selection.length !== 1) return null;
    const el = page.elements.find((e) => e.id === editor.selection[0]);
    if (!el || !["image", "box", "highlight", SHOWN_PLATE].includes(el.symbol) || el.rot !== 0) return null;
    // A label plate shown (v0.9 E926) is held by how wide it is, its height its plate's shape's.
    const b = el.symbol === SHOWN_PLATE ? geoms.get(el.id)?.body : undefined;
    const size: Vec = b ? [b.w, b.h] : [Number(el.params.w) || 20, Number(el.params.h) || 10];
    return { el, size, corner: [el.pos[0] + size[0], el.pos[1] + size[1]] };
  }

  /** The one selected arrow or polygon, with its corners: each has a handle to drag. */
  function pointed(): { el: Element; points: Vec[] } | null {
    if (live || bench !== "annotate" || editor.selection.length !== 1) return null;
    const el = page.elements.find((e) => e.id === editor.selection[0]);
    const points = el ? partPoints(el) : null;
    return el && points ? { el, points } : null;
  }
  function hitPoint(pt: Vec): { el: Element; index: number; points: Vec[] } | null {
    const p = pointed();
    if (!p) return null;
    const i = p.points.findIndex((q) => Math.abs(q[0] - pt[0]) < 0.9 && Math.abs(q[1] - pt[1]) < 0.9);
    return i < 0 ? null : { el: p.el, index: i, points: p.points };
  }

  /** Finish the polygon being drawn (three corners at least). */
  function finishPolygon(): void {
    const pts = polyDraft;
    polyDraft = [];
    if (pts.length < 3) {
      if (pts.length) editor.flash("A polygon needs at least three corners");
      return;
    }
    let id = "";
    const ok = editor.apply((p) => {
      const o = pts[0]!;
      id = addElement(p, editor.pageId, "polygon", o, { params: { pts: formatPoints(pts.slice(1).map((q) => [q[0] - o[0], q[1] - o[1]])) } }).id;
    });
    if (ok) editor.selection = [id];
    if (!settings.keepPlacing) editor.tool = "select";
  }

  /** A revision cloud's edge (resize that side) or its revision triangle (move it). Annotate only. */
  function hitCloud(pt: Vec): { id: string; part: "move" | "size"; edges: string } | null {
    if (bench !== "annotate") return null;
    const near = 0.9;
    for (const c of clouds) {
      const [x, y, w, h] = c.rect;
      if (pt[0] > x + w - 2.4 && pt[0] < x + w + 2.6 && pt[1] > y - 3.4 && pt[1] < y) return { id: c.id, part: "move", edges: "" };
      const inX = pt[0] > x - near && pt[0] < x + w + near;
      const inY = pt[1] > y - near && pt[1] < y + h + near;
      let edges = "";
      if (inX && Math.abs(pt[1] - y) < near) edges += "n";
      if (inX && Math.abs(pt[1] - (y + h)) < near) edges += "s";
      if (inY && Math.abs(pt[0] - x) < near) edges += "w";
      if (inY && Math.abs(pt[0] - (x + w)) < near) edges += "e";
      if (edges) return { id: c.id, part: "size", edges };
    }
    return null;
  }

  function hitWire(pt: Vec, tolerance = 0.6, not?: string): { seg: Segment; leg: number } | null {
    if (bench !== "draft") return null;
    let best: { seg: Segment; leg: number; dist: number } | null = null;
    for (const seg of page.segments) {
      if (seg.id === not) continue;
      const { dist: d0, leg } = distanceToRoute(pt, routeOf(page, seg));
      // A wire drawn fanned in is picked up where it's drawn too (v0.6 E46); its legs are its route's.
      const drawn = fans.get(seg.id);
      const dist = drawn ? Math.min(d0, distanceToRoute(pt, drawn.points).dist) : d0;
      if (dist < tolerance && (!best || dist < best.dist)) best = { seg, leg, dist };
    }
    return best;
  }

  /**
   * What part of a section box is under the pointer: its label (move it),
   * an edge or a corner (resize that side). Edges are named n/s/e/w.
   */
  function hitSection(pt: Vec): { id: string; part: "move" | "size"; edges: string } | null {
    if (bench !== "annotate") return null;
    const near = 0.6;
    for (let i = page.sections.length - 1; i >= 0; i--) {
      const sec = page.sections[i]!;
      const [x, y, w, h] = sec.rect;
      const inX = pt[0] > x - near && pt[0] < x + w + near;
      const inY = pt[1] > y - near && pt[1] < y + h + near;
      const onLabel = pt[0] > x && pt[0] < x + Math.min(w, 24) && pt[1] > y + near && pt[1] < y + 2.6;
      if (onLabel) return { id: sec.id, part: "move", edges: "" };
      let edges = "";
      if (inX && Math.abs(pt[1] - y) < near) edges += "n";
      if (inX && Math.abs(pt[1] - (y + h)) < near) edges += "s";
      if (inY && Math.abs(pt[0] - x) < near) edges += "w";
      if (inY && Math.abs(pt[0] - (x + w)) < near) edges += "e";
      if (edges) return { id: sec.id, part: "size", edges };
    }
    return null;
  }

  /** A coil's contact table under the pointer: drag it to move it once the coil is selected, click a row to go to that contact. */
  function hitTable(pt: Vec): { coil: Element; at: Vec; row: number } | null {
    if (bench !== "draft") return null;
    for (let i = page.elements.length - 1; i >= 0; i--) {
      const el = page.elements[i]!;
      if (!isMaster(el)) continue;
      const g = geoms.get(el.id);
      const rows = contactRows(editor.project, el).length;
      if (!g || !rows) continue;
      const at = contactTableAt(el, g.body, rows);
      const r = contactTableRect(rows, at, contactTableW(el));
      const local: Vec = [pt[0] - el.pos[0], pt[1] - el.pos[1]];
      if (pointInRect(local, r, 0.2)) return { coil: el, at, row: contactTableRowAt(rows, [local[0] - at[0], local[1] - at[1]], contactTableW(el)) };
    }
    return null;
  }

  /** The nearest terminal within reach, for wiring. Rails snap to the nearest tap. */
  function hitTerminal(pt: Vec, reach = 1.2, not?: string): { ref: [string, string]; at: Vec } | null {
    let best: { ref: [string, string]; at: Vec; d: number } | null = null;
    for (const el of page.elements) {
      const g = geoms.get(el.id);
      if (!g || el.id === not) continue;
      for (const t of g.terminals) {
        // No wire lands on one that isn't on its plant or module any more (v0.9 E232).
        if (isGone(t.name)) continue;
        const at: Vec = [el.pos[0] + t.at[0], el.pos[1] + t.at[1]];
        const d = Math.hypot(at[0] - pt[0], at[1] - pt[1]);
        if (d < reach && (!best || d < best.d)) best = { ref: [el.id, t.name], at, d };
      }
    }
    return best;
  }

  /** What the wire tool would connect to at this point. */
  function wireTarget(pt: Vec): Pending | null {
    const t = hitTerminal(pt);
    if (t) return { end: { terminal: t.ref }, at: t.at };
    const w = hitWire(pt, 0.8);
    if (w) {
      const at = nearestPointOnRoute(pt, routeOf(page, w.seg));
      if (at) return { end: { wire: w.seg.id, at }, at };
    }
    return null;
  }

  /** Where a wire's two ends are (v0.9 E233): a picked wire has a square at each, to pick that end up by. */
  function endsOf(seg: Segment): { end: "from" | "to"; at: Vec }[] {
    const pts = routeOf(page, seg);
    return pts.length ? [{ end: "from", at: pts[0]! }, { end: "to", at: pts.at(-1)! }] : [];
  }
  const pickedWire = $derived(live || editor.tool !== "select" || bench !== "draft" || page.ga || editor.selection.length !== 1 ? null : (page.segments.find((s) => s.id === editor.selection[0]) ?? null));
  function hitWireEnd(pt: Vec): { seg: Segment; end: "from" | "to"; at: Vec } | null {
    if (!pickedWire) return null;
    const near = endsOf(pickedWire).map((e) => ({ ...e, d: Math.hypot(e.at[0] - pt[0], e.at[1] - pt[1]) })).filter((e) => e.d < 0.75).sort((a, b) => a.d - b.d)[0];
    return near ? { seg: pickedWire, end: near.end, at: near.at } : null;
  }
  /** What a wire's end would join, dropped here: a terminal, or another wire; not the link end it's on now. */
  function endTarget(pt: Vec, seg: Segment, end: "from" | "to", reach = 1.2): Pending | null {
    const t = hitTerminal(pt, reach, page.elements.find((e) => e.id === seg[end][0] && e.symbol === "link")?.id);
    if (t) return { end: { terminal: t.ref }, at: t.at };
    const w = hitWire(pt, Math.min(0.8, reach), seg.id);
    const at = w && nearestPointOnRoute(pt, routeOf(page, w.seg));
    return w && at ? { end: { wire: w.seg.id, at }, at } : null;
  }
  /** The wire whose loose end this is (v0.9 E233): a link end dragged by itself joins what it's dropped on. */
  function looseEnd(ids: string[]): { seg: Segment; end: "from" | "to"; link: Element; tip: Vec } | null {
    const link = ids.length === 1 && bench === "draft" ? page.elements.find((e) => e.id === ids[0] && e.symbol === "link") : undefined;
    const seg = link && page.segments.find((s) => s.from[0] === link.id || s.to[0] === link.id);
    const tip = link && terminalPoint(link, "1");
    return link && seg && tip ? { seg, end: seg.from[0] === link.id ? "from" : "to", link, tip } : null;
  }

  // -------------------------------------------------------------------------
  // GA sheets: items in real mm

  const ga = $derived(page.ga ?? null);
  /** What part of the panel this sheet shows (a door leaf, or all of it), in its own mm. */
  const frame = $derived(page.ga ? gaFrame(editor.project, page) : null);
  /**
   * The panel on one canvas (v0.9 E12): where each surface sits on it, at 1 to 1, the one worked on among them; null on
   * a sheet. The others are drawn round it, each keeping its own datum; one clicked is worked on in place.
   */
  const picture = $derived(page.ga && page.surface && editor.mode !== "annotate" ? panelPicture(editor.project, page, editor.panelView) : null);
  const here = $derived(picture?.find((s) => s.page.id === page.id) ?? null);
  /** A panel mm (v0.9 E8) in this sheet's units. */
  const panelUnits = (x: number, y: number): Vec => [GA_ORIGIN[0] + mmToUnits(page.ga!, x - here!.x), GA_ORIGIN[1] + mmToUnits(page.ga!, y - here!.y)];
  const around = $derived(
    picture && here && page.ga
      ? picture.filter((s) => s.page.id !== page.id).map((s) => ({ page: s.page, dx: mmToUnits(page.ga!, s.x - here.x), dy: mmToUnits(page.ga!, s.y - here.y), scale: page.ga!.scale, w: mmToUnits(page.ga!, s.w), h: mmToUnits(page.ga!, s.h) }))
      : null,
  );
  /** What the canvas holds (v0.9 E12), in sheet mm: every surface shown, with room above for their names. */
  function pictureBox(): { x0: number; y0: number; x1: number; y1: number } | null {
    if (!picture || !here || !page.ga) return null;
    const pts = picture.flatMap((s) => [panelUnits(s.x, s.y), panelUnits(s.x + s.w, s.y + s.h)]).map(([x, y]): Vec => [AREA_MM.x + x * UNIT_MM, AREA_MM.y + y * UNIT_MM]);
    const top = Math.min(...pts.map((q) => q[1]));
    const y1 = Math.max(...pts.map((q) => q[1])) + 15;
    return { x0: Math.min(...pts.map((q) => q[0])) - 15, x1: Math.max(...pts.map((q) => q[0])) + 15, y0: top - 15 - (y1 - top) * 0.06, y1 };
  }
  /** The whole canvas in view (v0.9 E12), as *Fit* fits a sheet. */
  function fitPicture(): void {
    const b = pictureBox();
    if (b) fitBox(b);
  }
  /** A box (sheet mm) brought into the part of the canvas the browser doesn't cover, as large as it goes. */
  function fitBox({ x0, y0, x1, y1 }: { x0: number; y0: number; x1: number; y1: number }): void {
    const inset = covered() < box.w * 0.5 ? covered() : 0;
    const aw = Math.max(1, box.w - inset);
    const bh = Math.max(1, box.h);
    const mmPerPx = Math.max((x1 - x0) / aw, (y1 - y0) / bh);
    view = { x: (x0 + x1) / 2 - (inset + aw / 2) * mmPerPx, y: (y0 + y1) / 2 - (bh / 2) * mmPerPx, w: box.w * mmPerPx };
  }
  /**
   * The sheets' zoom and place, one for them all (v0.9 E215), and the panel's canvas's own (v0.9 E120), kept for this
   * tile for the session: every sheet is one size, so the next is at the place the last was, and back from the panel
   * the sheet's as it was left. One never seen is fitted. The panel's is kept in its own millimetres, so it's
   * the same whichever surface was worked on when it was left; as a centre and a scale, so it holds as the tile is sized.
   * Left with the whole of it in view, in a tile that's another size now (split, or its neighbour closed), it's fitted
   * again (v0.9 E202).
   */
  const viewKey = $derived(`${tile ?? ""}|${picture ? `panel:${editor.panelView}` : "sheet"}`);
  let shownKey = "";
  /**
   * A surface moved leaves the view where it is (v0.9 E83): the sheet is drawn from the surface worked on, so when that
   * one's place changes (dragged, or an undo) the view goes the other way by as much, and only the surface moves.
   */
  let hereWas: { key: string; id: string; x: number; y: number } | null = null;
  $effect(() => {
    const h = here;
    const key = viewKey;
    untrack(() => {
      const was = hereWas;
      hereWas = h ? { key, id: h.page.id, x: h.x, y: h.y } : null;
      if (!h || !page.ga || !was || was.key !== key || was.id !== h.page.id || (was.x === h.x && was.y === h.y)) return;
      const k = mmToUnits(page.ga, 1) * UNIT_MM;
      view = { ...view, x: view.x - (h.x - was.x) * k, y: view.y - (h.y - was.y) * k };
    });
  });
  /** A sheet millimetre of the panel's canvas as a panel one: k sheet mm a panel mm, from (x0, y0). */
  const panelMap = (): { k: number; x0: number; y0: number } | null => {
    if (!picture || !here || !page.ga) return null;
    const [ux, uy] = panelUnits(0, 0);
    return { k: mmToUnits(page.ga, 1) * UNIT_MM, x0: AREA_MM.x + ux * UNIT_MM, y0: AREA_MM.y + uy * UNIT_MM };
  };
  function restoreView(): boolean {
    const was = editor.views.get(viewKey);
    if (!was || (was.whole && (Math.abs(was.w - box.w) > 1 || Math.abs(was.h - box.h) > 1))) return false;
    const m = panelMap() ?? { k: 1, x0: 0, y0: 0 };
    const w = was.mmPerPx * m.k * box.w;
    view = { x: m.x0 + was.cx * m.k - w / 2, y: m.y0 + was.cy * m.k - (was.mmPerPx * m.k * box.h) / 2, w };
    return true;
  }
  $effect(() => {
    const key = viewKey;
    const v = { x: view.x, y: view.y, w: view.w };
    const size = { w: box.w, h: box.h };
    untrack(() => {
      // Not measured yet: the first measure fits it or brings it back.
      if (size.w === 1200 && size.h === 800 && !shownKey) return;
      if (key !== shownKey) {
        const first = !shownKey;
        shownKey = key;
        if (!first) {
          if (!restoreView()) fit();
          return;
        }
      }
      const m = panelMap() ?? { k: 1, x0: 0, y0: 0 };
      const s = v.w / Math.max(1, size.w);
      editor.views.set(key, { cx: (v.x + v.w / 2 - m.x0) / m.k, cy: (v.y + (s * size.h) / 2 - m.y0) / m.k, mmPerPx: s / m.k, w: size.w, h: size.h, whole: wholeShown(size) });
    });
  });

  /** Where a layout drag stops, in units (v0.8 E186): the drawing area, or on the panel's canvas (v0.9 E12) its surface's own paper. */
  function dragBounds(): { x0: number; y0: number; x1: number; y1: number } {
    if (!here || !page.ga) return { x0: 0, y0: 0, x1: AREA_UNITS.w, y1: AREA_UNITS.h };
    return { x0: GA_ORIGIN[0] - 6, y0: GA_ORIGIN[1] - 9, x1: GA_ORIGIN[0] + mmToUnits(page.ga, here.w) + 6, y1: GA_ORIGIN[1] + mmToUnits(page.ga, here.h) + 5 };
  }
  /** How far out the view zooms (v0.9 E12): four sheets' width, or twice the panel's canvas where that's wider. */
  const zoomOut = $derived.by(() => {
    if (!picture || !here || !page.ga) return SHEET_MM.w * 4;
    const xs = picture.flatMap((s) => [panelUnits(s.x, s.y)[0], panelUnits(s.x + s.w, s.y)[0]]);
    return Math.max(SHEET_MM.w * 4, (Math.max(...xs) - Math.min(...xs)) * UNIT_MM * 2);
  });
  /**
   * A surface moved on the canvas (v0.9 E12): by its name over its top left, dragged; it's placed where it's let go,
   * to the whole mm. `at` is the pointer, `from` where it was taken, in units.
   */
  let surfDrag: { id: string; from: Vec; at: Vec } | null = $state(null);
  /** One screen pixel in the sheet's units: the surfaces' names are one size on screen at any zoom (v0.9 E84). */
  const px = $derived(view.w / Math.max(1, box.w) / UNIT_MM);
  const TAG = 13;
  /** A handle's size in units: on the panel, drawn at 1 to 1 and looked at from far out, 8 px on screen (v0.9 E84). */
  const grip = $derived(picture ? 8 * px : 1);
  /**
   * Each surface's name (v0.9 E84): just above its paper's top left corner (6 and 9 units out, as `Sheet` draws it), cut short where the next surface's would meet it
   * (the whole of it on the one worked on, outlined, and on hover). The one worked on is drawn last, over the rest.
   */
  const tags = $derived.by(() => {
    if (!picture || !here || !page.ga) return [];
    const out = picture.map((s) => {
      const [x, y] = panelUnits(s.x, s.y);
      const next = Math.min(...picture.filter((o) => o !== s && o.x > s.x && Math.abs(o.y - s.y) < 1).map((o) => panelUnits(o.x, o.y)[0]), Infinity);
      const name = s.page.title || "Surface";
      const own = s.page.id === page.id;
      const lock = s.page.locked || (own && editor.panelView === "net");
      const room = Math.max(2, Math.floor((next - x) / px / (TAG * 0.58)) - 1 - (lock ? 2 : 0));
      const text = own || name.length <= room ? name : `${name.slice(0, Math.max(1, room - 1)).trimEnd()}…`;
      return { s, x, y, name, text, own, lock };
    });
    return out.sort((a, b) => Number(a.own) - Number(b.own));
  });
  /** A part where it is on the canvas, whichever surface it's on (v0.9 E121), in units. */
  function partBox(s: PlacedSurface, it: GaItem): { x: number; y: number; w: number; h: number } {
    const f = gaFrame(editor.project, s.page);
    const [x, y] = panelUnits(s.x + it.x - f.x0, s.y + it.y - (f.y0 ?? 0));
    return { x, y, w: mmToUnits(page.ga!, it.w), h: mmToUnits(page.ga!, it.h) };
  }
  /** The surface under a point outside the one worked on (v0.9 E8), to work on it in place. */
  function surfaceAt(pt: Vec): PlacedSurface | null {
    if (!picture || !here || !page.ga) return null;
    const inside = (s: PlacedSurface) => {
      const [x0, y0] = panelUnits(s.x, s.y);
      const [x1, y1] = panelUnits(s.x + s.w, s.y + s.h);
      return pt[0] >= x0 && pt[0] <= x1 && pt[1] >= y0 && pt[1] <= y1;
    };
    if (inside(here)) return null;
    return picture.find((s) => s.page.id !== page.id && inside(s)) ?? null;
  }
  /** Work on another surface of the picture in place (v0.9 E8): it's opened, and the view moved so nothing jumps. */
  function workOn(s: PlacedSurface): void {
    if (!here || !page.ga) return;
    // Its picture was this far (sheet mm) from the one worked on: it's drawn where that one was now.
    const dx = mmToUnits(page.ga, s.x - here.x) * UNIT_MM;
    const dy = mmToUnits(page.ga, s.y - here.y) * UNIT_MM;
    view = { ...view, x: view.x - dx, y: view.y - dy };
    editor.setPage(s.page.id);
  }
  /** The guide across two surfaces (v0.9 E8): a part being moved level with one on the next surface, in units. */
  const levelGuide = $derived.by((): [number, number, number, number] | null => {
    const g = gesture;
    if (!picture || !here || g?.kind !== "gadrag" || !gaPreview) return null;
    const moving = [...gaPreview.values()].find((i) => i.kind === "device");
    if (!moving) return null;
    const lv = levelAcross(editor.project, picture, page.id, moving);
    if (!lv) return null;
    const [x0, y] = panelUnits(lv.x0, lv.y);
    const [x1] = panelUnits(lv.x1, lv.y);
    return [x0, y, x1, y];
  });
  /** Snap a real-mm distance: 5 mm, or 1 mm with Shift held. */
  const snapMm = (v: number, fine = false) => Math.round(v / (fine ? 1 : 5)) * (fine ? 1 : 5);
  const gaRect = (it: Pick<GaItem, "x" | "y" | "w" | "h"> & { kind?: GaItem["kind"]; dim?: GaItem["dim"]; id?: string }) => {
    if (!frame) return null;
    if (it.kind === "dim" && it.dim) return dimLayout(editor.project, page, it as GaItem).box;
    return { x: GA_ORIGIN[0] + mmToUnits(frame, it.x - frame.x0), y: GA_ORIGIN[1] + mmToUnits(frame, it.y - (frame.y0 ?? 0)), w: mmToUnits(frame, it.w), h: mmToUnits(frame, it.h) };
  };

  /** About 8 pixels on screen, in sheet units: how close an edge must come to snap (v0.8 E91). */
  const snapReach = () => (8 * view.w) / Math.max(1, box.w);

  /** Layout's snap guides (v0.8 E91): the dragged items' outline against the sheet's other items, in mm, to the half mm items move by. */
  function layoutSnap(ids: string[], d: Vec, through?: FrameView): { dx: number; dy: number; guides: Guide[] } {
    // Through a detail's frame (v0.8 E225): the source sheet's items seen in it, in its mm.
    const items = through ? throughSeen(through) : (page.gaItems ?? []).filter((i) => !i.dim);
    const moving = through ? (through.page.gaItems ?? []).filter((i) => ids.includes(i.id)) : items.filter((i) => ids.includes(i.id));
    if (!moving.length || !frame) return { dx: 0, dy: 0, guides: [] };
    const x0 = Math.min(...moving.map((i) => i.x)) + d[0];
    const y0 = Math.min(...moving.map((i) => i.y)) + d[1];
    const x1 = Math.max(...moving.map((i) => i.x + i.w)) + d[0];
    const y1 = Math.max(...moving.map((i) => i.y + i.h)) + d[1];
    const mmPerUnit = Math.abs(sheetToGa(frame, [1, 0])[0] - sheetToGa(frame, [0, 0])[0]) / (through?.k ?? 1);
    return snapGuides({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, items.filter((i) => !ids.includes(i.id)), snapReach() * mmPerUnit, 0.5);
  }

  /** Annotate's snap guides (v0.8 E91): the dragged parts' bodies against the sheet's other annotations, to whole units. */
  function annotateSnap(ids: string[], d: Vec): { dx: number; dy: number; guides: Guide[] } {
    const body = (el: (typeof page.elements)[number]) => {
      const g = geoms.get(el.id);
      return g ? { x: el.pos[0] + g.body.x, y: el.pos[1] + g.body.y, w: g.body.w, h: g.body.h } : null;
    };
    const mine = page.elements.filter((el) => ids.includes(el.id)).flatMap((el) => body(el) ?? []);
    if (!mine.length) return { dx: 0, dy: 0, guides: [] };
    const x0 = Math.min(...mine.map((r) => r.x)) + d[0];
    const y0 = Math.min(...mine.map((r) => r.y)) + d[1];
    const x1 = Math.max(...mine.map((r) => r.x + r.w)) + d[0];
    const y1 = Math.max(...mine.map((r) => r.y + r.h)) + d[1];
    const others = page.elements.filter((el) => !ids.includes(el.id) && benchOf(el) === "annotate").flatMap((el) => body(el) ?? []);
    return snapGuides({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, others, snapReach(), 1);
  }

  /**
   * The guides being drawn, in sheet units (v0.8 E177): each its line, from the dragged selection to what it's snapped
   * to, that item's outline, and a tick where the guide ends on it.
   */
  const guideLines = $derived.by((): { l: [number, number, number, number]; target: { x: number; y: number; w: number; h: number }; tick: [number, number, number, number] }[] => {
    const g = gesture as Gesture;
    const T = 0.6;
    const one = (q: Guide, map: (r: { x: number; y: number; w: number; h: number }) => { x: number; y: number; w: number; h: number } | null) => {
      const line = map(q.axis === "x" ? { x: q.at, y: Math.min(q.from, q.to), w: 0, h: Math.abs(q.to - q.from) } : { x: Math.min(q.from, q.to), y: q.at, w: Math.abs(q.to - q.from), h: 0 });
      const end = map(q.axis === "x" ? { x: q.at, y: q.to, w: 0, h: 0 } : { x: q.to, y: q.at, w: 0, h: 0 });
      const target = map(q.target);
      if (!line || !end || !target) return [];
      return [{ l: [line.x, line.y, line.x + line.w, line.y + line.h] as [number, number, number, number], target, tick: (q.axis === "x" ? [end.x - T, end.y, end.x + T, end.y] : [end.x, end.y - T, end.x, end.y + T]) as [number, number, number, number] }];
    };
    if (g?.kind === "drag" && g.guides) return g.guides.flatMap((q) => one(q, (r) => r));
    if (g?.kind === "gadrag" && g.guides && frame) {
      const v = g.through;
      return g.guides.flatMap((q) => one(q, (r) => gaRect(v ? toFrameMm(v, r) : r)));
    }
    return [];
  });
  /** Snap guides on (v0.8 E178): the user's *Guides* switch, and not while Alt is held (E206's *layout-free*). */
  const guidesOn = (e: PointerEvent) => settings.guides !== false && !held(e, "layout-free");

  function hitGa(pt: Vec): GaItem | null {
    // This sheet's own items only: a door's devices drawn from another sheet are edited there. What's drawn on top is what's
    // picked (v0.8 E183, v0.9 E95); a detail's dashed box by its outline, so what's inside it can still be picked.
    const order = pickOrder(page.gaItems ?? []);
    for (const it of order) {
      const r = gaRect(it);
      if (!r || !pointInRect(pt, r, 0.3)) continue;
      if (it.kind === "detail" && pointInRect(pt, { x: r.x + 0.6, y: r.y + 0.6, w: r.w - 1.2, h: r.h - 1.2 }, 0)) continue;
      return it;
    }
    return null;
  }

  /** What a strip is drawn over (v0.9 E397): picked under the parts drawn over it, over these. */
  const UNDER_STRIPS = new Set(["label", "trunking", "rail", "earthbar", "assembly", "detail"]);
  /**
   * A strip on its rail at a point (v0.9 E410): picked where no part drawn over it is, so it's slid along its rail and
   * opened in the Terminals window from here, as its rail is.
   */
  function hitStrip(pt: Vec, hit: GaItem | null = hitGa(pt)): PlacedStrip | null {
    if (hit && !UNDER_STRIPS.has(hit.kind)) return null;
    for (const ps of placedStrips(editor.project, page)) {
      const r = gaRect(stripItem(ps));
      if (r && pointInRect(pt, r, 0.3)) return ps;
    }
    return null;
  }
  /** The strips picked (v0.9 E410), by their ids, outlined as a picked part is: where a slide is taking them. */
  const stripsPicked = $derived.by(() => {
    if (!page.ga || !editor.selection.some((id) => id.startsWith("strip:"))) return [];
    return placedStrips(editor.project, page).flatMap((ps) => {
      const it = stripItem(ps);
      if (!editor.selection.includes(it.id)) return [];
      const r = gaRect(gaPreview?.get(it.id) ?? it);
      return r ? [{ id: it.id, r }] : [];
    });
  });

  /**
   * The door's inside edited from either side (v0.9 E12): on it, the front's devices and label plates drawn there
   * (mirrored, as seen from behind) are picked too; one dragged moves on the front, its way across turned round.
   */
  function hitMirror(pt: Vec): { it: GaItem; front: Page } | null {
    if (page.ga?.view !== "door-back") return null;
    const front = doorOwner(editor.project, page);
    if (!front || front === page) return null;
    const W = front.ga!.enclosure.w;
    const items = (front.gaItems ?? []).filter((i) => i.kind === "device" || i.kind === "label");
    for (const it of pickOrder(items)) {
      const r = gaRect({ ...it, x: W - it.x - it.w });
      if (r && pointInRect(pt, r, 0.3)) return { it, front };
    }
    return null;
  }

  // -------------------------------------------------------------------------
  // Through a frame (design-v0.3 §6): on a layout sheet, what a frame shows is the panel's, worked in Panel alone
  // (v0.9 E119). What's picked there is the frame, and the dimensions drawn in it; Simulate works the door through it.

  const frameViews = $derived(
    page.ga?.view === "detail"
      ? (page.gaItems ?? []).filter((i) => i.kind === "frame").flatMap((f) => {
          const v = frameView(editor.project, f);
          return v ? [v] : [];
        })
      : [],
  );
  /** The frame a point (sheet units) is in. */
  function throughAt(pt: Vec): FrameView | null {
    for (const v of frameViews) {
      const r = gaRect(v.frame);
      if (r && pointInRect(pt, r, 0)) return v;
    }
    return null;
  }
  /** What can be picked in a frame: the dimensions drawn in it. */
  function throughItems(v: FrameView): GaItem[] {
    return (page.gaItems ?? []).filter((i) => i.kind === "dim" && i.frame === v.frame.id);
  }
  /** The source sheet's items a frame shows (v0.8 E225): those inside its detail's box, at least in part. */
  function throughSeen(v: FrameView): GaItem[] {
    return (v.page.gaItems ?? []).filter((i) => !i.dim && i.kind !== "detail" && seenIn(v, i));
  }
  const seenIn = (v: FrameView, it: Pick<GaItem, "x" | "y" | "w" | "h">) => it.x < v.det.x + v.det.w && it.x + it.w > v.det.x && it.y < v.det.y + v.det.h && it.y + it.h > v.det.y;
  /** An item's outline through a frame (v0.8 E225): only in a frame that shows it, cut off at the frame's edge. */
  function throughOutline(v: FrameView, it: GaItem): { x: number; y: number; w: number; h: number; whole: boolean } | null {
    if (it.kind !== "dim" && !seenIn(v, it)) return null;
    const r = throughRect(v, it);
    const f = gaRect(v.frame);
    if (!r || !f) return null;
    if (it.kind === "dim") return { ...r, whole: true };
    const x0 = Math.max(r.x - 0.3, f.x);
    const y0 = Math.max(r.y - 0.3, f.y);
    const x1 = Math.min(r.x + r.w + 0.3, f.x + f.w);
    const y1 = Math.min(r.y + r.h + 0.3, f.y + f.h);
    if (x1 <= x0 || y1 <= y0) return null;
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, whole: x0 === r.x - 0.3 && y0 === r.y - 0.3 && x1 === r.x + r.w + 0.3 && y1 === r.y + r.h + 0.3 };
  }
  /** An item seen through a frame, in this sheet's units. */
  function throughRect(v: FrameView, it: GaItem) {
    if (it.kind === "dim" && it.dim) {
      const b = dimLayout(editor.project, v.src, it, drawnGaItems(editor.project, v.src)).box;
      return { x: b.x + v.dx, y: b.y + v.dy, w: b.w, h: b.h };
    }
    return gaRect(toFrameMm(v, it));
  }
  function hitThrough(pt: Vec): { it: GaItem; v: FrameView } | null {
    const v = throughAt(pt);
    if (!v) return null;
    for (const it of throughItems(v)) {
      const r = throughRect(v, it);
      if (r && pointInRect(pt, r, 0.3)) return { it, v };
    }
    return null;
  }
  /** Where an item's sizing handle is: its corner; trunking's at the middle of its far end, as only its length is
   *  dragged (v0.8 E190). */
  const handleAt = (it: Pick<GaItem, "kind" | "upright">, r: { x: number; y: number; w: number; h: number }): Vec =>
    it.kind === "trunking" ? (it.upright ? [r.x + r.w / 2, r.y + r.h] : [r.x + r.w, r.y + r.h / 2]) : [r.x + r.w, r.y + r.h];

  /** A rail or trunking pulled from its start by `d` mm (v0.8 E379): its start moves, its far end stays; 5 mm at least. */
  function startSized(it: GaItem, size: Vec, at0: Vec, d: Vec): GaItem {
    if (it.upright) {
      const h = Math.max(5, size[1] - d[1]);
      return { ...it, y: at0[1] + size[1] - h, h };
    }
    const w = Math.max(5, size[0] - d[0]);
    return { ...it, x: at0[0] + size[0] - w, w };
  }

  /** A rail's or trunking's handle at its start (v0.8 E379): the middle of its left end, or of its top where it's upright. */
  const startHandleAt = (it: Pick<GaItem, "kind" | "upright">, r: { x: number; y: number; w: number; h: number }): Vec | null =>
    it.kind === "trunking" || it.kind === "rail" ? (it.upright ? [r.x + r.w / 2, r.y] : [r.x, r.y + r.h / 2]) : null;

  /** The one selected GA item's corner handle, for sizing rails, trunking, devices and label plates. */
  function gaCorner(): { it: GaItem; at: Vec } | null {
    if (editor.selection.length !== 1) return null;
    const it = (page.gaItems ?? []).find((x) => x.id === editor.selection[0]);
    // A frame's size comes from its detail and its scale; a door device's from its device (v0.8 E189).
    // An earth bar's from its thread and ways (v0.8 E254), a terminal strip's from its blocks (v0.9 E123), and any other part's with a device from that (v0.9 E92): no handle.
    if (it && (it.kind === "dim" || it.kind === "frame" || it.kind === "earthbar" || doorDevicePart(editor.project, it) || partDeviceSize(editor.project, it))) return null;
    if (!it) return null;
    const r = gaRect(it);
    return it && r ? { it, at: handleAt(it, r) } : null;
  }
  // Dimensions: click each point (it snaps to the enclosure and to items'
  // edges and middles), then double-click or Enter where the line goes.
  type DimClick = { mm: Vec; h: DimTarget | null; v: DimTarget | null };
  let dimDraft: DimClick[] = $state([]);
  /** A dimension being drawn in a frame: it measures that frame's source sheet. */
  let dimThrough: FrameView | null = $state(null);
  let lastDimPress = 0;
  const dimReach = () => (dimThrough ? (1.2 * UNIT_MM) / dimThrough.k : frame ? 1.2 * UNIT_MM * frame.scale : 5);
  function dimSnap(mm: Vec): DimClick {
    const on = dimThrough ? dimThrough.page : page;
    // In a frame: only what the frame shows can be measured.
    const det = dimThrough?.det;
    // A strip's runs as well (v0.9 E413), so its gaps can be measured where the designer places it.
    const drawn = [...drawnGaItems(editor.project, on), ...stripRuns(editor.project, on).map((it) => ({ it, own: true, back: false }))].filter(
      (d) => !det || (d.own && d.it.x < det.x + det.w && d.it.x + d.it.w > det.x && d.it.y < det.y + det.h && d.it.y + d.it.h > det.y),
    );
    // Measured from the part the sheet shows (a leaf, or one door), and each door's own edges (v0.4.x M13).
    const { size, panes } = dimFrame(editor.project, on);
    // A door device's middle is its hole's centre (v0.8 E5).
    const holes = isDoorView(on.ga?.view) ? doorHoles(editor.project, drawn) : undefined;
    return {
      mm,
      h: nearestDimTarget(dimTargets(drawn, size, "h", panes, holes), mm[0], mm[1], dimReach()),
      v: nearestDimTarget(dimTargets(drawn, size, "v", panes, holes), mm[1], mm[0], dimReach()),
    };
  }
  /** The dimension being drawn, with its line at `across` (mm). */
  function dimFrom(clicks: DimClick[], across: number | null): GaItem | null {
    if (clicks.length < 2) return null;
    const a = clicks[0]!.mm;
    const b = clicks[1]!.mm;
    const ax = Math.abs((clicks[1]!.h?.v ?? b[0]) - (clicks[0]!.h?.v ?? a[0]));
    const ay = Math.abs((clicks[1]!.v?.v ?? b[1]) - (clicks[0]!.v?.v ?? a[1]));
    const axis: "h" | "v" = ax >= ay ? "h" : "v";
    const points: GaDimPoint[] = clicks.map((c) => {
      const t = c[axis];
      return t ? { v: t.v, item: t.item, edge: t.edge } : { v: Math.round((axis === "h" ? c.mm[0] : c.mm[1]) * 2) / 2 };
    });
    const at = across ?? (axis === "h" ? Math.min(...clicks.map((c) => c.mm[1])) - 20 : Math.min(...clicks.map((c) => c.mm[0])) - 20);
    return { id: "dim-draft", kind: "dim", x: 0, y: 0, w: 1, h: 1, dim: { axis, style: editor.gaDimStyle, points, at: Math.round(at * 2) / 2 } };
  }
  function finishDim(across: number | null): void {
    const it = dimFrom(dimDraft, across);
    dimDraft = [];
    if (!it) {
      editor.flash("A dimension needs two points: click them, then double-click where its line goes");
      return;
    }
    let id = "";
    const fr = dimThrough?.frame.id;
    dimThrough = null;
    const ok = editor.apply((p) => (id = addGaDim(p, editor.pageId, it.dim!, fr).id));
    if (ok) editor.selection = [id];
  }
  const dimPreview = $derived.by(() => {
    if (!dimDraft.length || !pointer || !frame) return null;
    const mm = dimThrough ? toSourceMm(dimThrough, sheetToGa(frame, pointer)) : sheetToGa(frame, pointer);
    const clicks = [...dimDraft, dimSnap(mm)];
    const it = dimFrom(dimDraft.length >= 2 ? dimDraft : clicks, null);
    if (!it) return { layout: null, snap: clicks[clicks.length - 1]! };
    if (dimDraft.length >= 2) it.dim!.at = Math.round((it.dim!.axis === "h" ? mm[1] : mm[0]) * 2) / 2;
    if (dimThrough) {
      const l = dimLayout(editor.project, dimThrough.src, it, drawnGaItems(editor.project, dimThrough.src));
      const dx = dimThrough.dx;
      const dy = dimThrough.dy;
      return {
        layout: { ...l, lines: l.lines.map((q) => [q[0] + dx, q[1] + dy, q[2] + dx, q[3] + dy] as typeof q), texts: l.texts.map((t) => ({ ...t, at: [t.at[0] + dx, t.at[1] + dy] as Vec })) },
        snap: clicks[clicks.length - 1]!,
      };
    }
    return { layout: dimLayout(editor.project, page, it), snap: clicks[clicks.length - 1]! };
  });

  /** A point on a detail's source sheet (mm) to the detail sheet's mm, through its frame. */
  const frameMmPoint = (v: FrameView, q: Vec): Vec => {
    const r = toFrameMm(v, { x: q[0], y: q[1], w: 0, h: 0 });
    return [r.x, r.y];
  };
  /** Distances while a layout item's dragged (v0.8 E198): to the nearest item each way, or the plate's edge. */
  const dragDistances = $derived.by(() => {
    const g = gesture as Gesture;
    if (g?.kind !== "gadrag" || !g.gaps || !frame || !gaPreview) return [];
    const moving = [...gaPreview.values()].filter((i) => !i.dim);
    if (!moving.length) return [];
    const x0 = Math.min(...moving.map((i) => i.x));
    const y0 = Math.min(...moving.map((i) => i.y));
    const box = { x: x0, y: y0, w: Math.max(...moving.map((i) => i.x + i.w)) - x0, h: Math.max(...moving.map((i) => i.y + i.h)) - y0 };
    // Through a detail's frame (v0.8 E225): to what the frame shows, or its edge, in the source sheet's mm.
    const v = g.through;
    if (v) {
      const others = throughSeen(v).filter((i) => !g.ids.includes(i.id) && i.kind !== "frame");
      const gaps = dragGaps(box, others, { x0: v.det.x, y0: v.det.y, w: v.det.w, h: v.det.h }, (30 * UNIT_MM * frame.scale) / v.k);
      return gaps.map((q) => ({ ...q, from: frameMmPoint(v, q.from), to: frameMmPoint(v, q.to) }));
    }
    const others = (page.gaItems ?? []).filter((i) => !g.ids.includes(i.id) && !i.dim && i.kind !== "detail" && i.kind !== "frame");
    const z = dimFrame(editor.project, page).size;
    return dragGaps(box, others, { x0: z.x0, y0: z.y0, w: z.w, h: z.h }, 30 * UNIT_MM * frame.scale);
  });

  /** A distance of the one item picked (v0.8 E216); through a frame, its own sheet's points too (E257). */
  type PickedGap = { id: string; from: Vec; to: Vec; gap: number };
  /**
   * The one layout item picked (v0.8 E216): its distances, as a drag shows them (E198), to click and type. Off with
   * the *Guides* switch (E178), as while dragging; none on a detail sheet, where items are seen through frames.
   */
  const pickedGaps = $derived.by((): PickedGap[] => {
    if (live || editor.mode !== "ga" || !frame || !page.ga || gesture || settings.guides === false) return [];
    if (editor.selection.length !== 1) return [];
    if (page.ga.view === "detail") return [];
    const it = (page.gaItems ?? []).find((i) => i.id === editor.selection[0]);
    if (!it || it.dim || it.kind === "dim" || it.kind === "detail" || it.kind === "frame") return [];
    const others = (page.gaItems ?? []).filter((i) => i.id !== it.id && !i.dim && i.kind !== "detail" && i.kind !== "frame");
    const z = dimFrame(editor.project, page).size;
    return dragGaps({ x: it.x, y: it.y, w: it.w, h: it.h }, others, { x0: z.x0, y0: z.y0, w: z.w, h: z.h }, 30 * UNIT_MM * frame.scale).map((q) => ({ ...q, id: it.id }));
  });
  /** A distance being typed (v0.8 E216): which, and where its box is on screen. */
  let gapEdit: { q: PickedGap; left: number; top: number; text: string } | null = $state(null);
  function openGapEdit(q: PickedGap, e: MouseEvent) {
    // On the click, not the press: the press would take the focus from the box as it opens.
    e.stopPropagation();
    const t = (e.currentTarget as SVGElement).getBoundingClientRect();
    const w = wrapEl?.getBoundingClientRect();
    gapEdit = { q, left: t.left + t.width / 2 - (w?.left ?? 0), top: t.top + t.height / 2 - (w?.top ?? 0), text: String(q.gap) };
  }
  /** The item moved along the distance's line so the gap is what's typed: one edit, landing as if dragged there. */
  function setGap(q: PickedGap, want: number) {
    const d = gapMove(q, want);
    if (!d[0] && !d[1]) return;
    const pid = editor.pageId;
    const on = page;
    const it = (on.gaItems ?? []).find((i) => i.id === q.id);
    if (!it) return;
    const before = devicesAt(pid);
    const ok = editor.apply((p) => {
      if (it.kind === "device") {
        const n = { ...it, x: it.x + d[0], y: it.y + d[1] };
        const ry = snapToRail(on, n);
        // A figure typed is kept (v0.8 E314): never put against a neighbour; refused, with why, over one or off the rail.
        dropGaDevice(p, pid, it.id, { x: n.x, y: ry ?? n.y }, { free: altHeld, typed: true });
      } else moveGaItems(p, pid, [it.id], d);
    });
    const pushed = ok ? pushedLine(pid, before, [it.id]) : null;
    if (pushed) editor.flash(pushed);
  }
  function gapKey(e: KeyboardEvent) {
    e.stopPropagation();
    if (e.key === "Escape") gapEdit = null;
    else if (e.key === "Enter" && gapEdit) {
      const v = Number(gapEdit.text.replace(",", "."));
      const q = gapEdit.q;
      gapEdit = null;
      if (Number.isFinite(v) && v >= 0) setGap(q, Math.round(v * 2) / 2);
      else editor.flash("Type a distance in mm, 0 or more");
    }
  }

  /** Layout's right-click menu (v0.8 E199), where it was opened. */
  let ctxMenu: { x: number; y: number; n: number } | null = $state(null);
  const CTX_ALIGN: [AlignHow, string][] = [
    ["left", "Align left"],
    ["centre", "Align centre"],
    ["right", "Align right"],
    ["top", "Align top"],
    ["middle", "Align middle"],
    ["bottom", "Align bottom"],
  ];
  const ctxIds = () => (page.gaItems ?? []).filter((i) => editor.selection.includes(i.id) && !i.dim).map((i) => i.id);
  /** One undo for each; what a device on a rail couldn't do said on the line. */
  function ctxDo(run: (p: Project) => number) {
    ctxMenu = null;
    let held = 0;
    editor.apply((p) => {
      held = run(p);
    });
    if (held) editor.flash(`${held === 1 ? "A device on a rail" : `${held} devices on rails`} moved along ${held === 1 ? "its rail" : "their rails"} only`);
  }

  /**
   * The sheet's right-click menu (v0.9 E497, ruled 21:40), in Draft and Annotate: a short menu for what was under the
   * pointer, each item with its key. What it's about is picked as it opens, as a click would pick it.
   */
  let sheetMenuAt: { x: number; y: number; items: SheetMenuItem[]; el?: string; seg?: string } | null = $state(null);
  /** A wire's link end on another sheet: the partner of a link end at either of its ends. */
  function wireOtherEnd(seg: Segment): string | undefined {
    for (const ref of [seg.from, seg.to]) {
      const el = page.elements.find((x) => x.id === ref[0]);
      const partner = el && el.symbol === "link" ? partnerOf(editor.project, el) : null;
      if (partner) return partner.el.id;
    }
    return undefined;
  }
  /** A part's device, as Properties' *Go to device* has it: its own, or its plant's for a plant or module view. */
  const deviceOf = (el: Element): string | undefined => (el.symbol === "plant-view" ? editor.project.plant.find((x) => x.id === el.params.plant)?.device : el.device);
  function openSheetMenu(e: MouseEvent, pt: Vec) {
    const el = hitBody(pt) ?? hitElement(pt);
    const w = el ? null : hitWire(pt);
    const sel = editor.selection;
    let f: MenuFacts;
    if ((el && sel.includes(el.id) && sel.length > 1) || (w && sel.includes(w.seg.id) && sel.length > 1)) f = { on: "several" };
    else if (el) {
      editor.selection = [el.id];
      f = { on: "part", hasDevice: !!deviceOf(el), turns: canRotate(el) && turnsOf(el.symbol).length > 1, flips: canFlip(el), inTable: true, otherEnd: el.symbol === "link" && !!partnerOf(editor.project, el), plate: el.symbol === SHOWN_PLATE };
    } else if (w) {
      editor.selection = [w.seg.id];
      const cond = editor.project.conductors.find((c) => c.id === w.seg.conductor);
      f = { on: "wire", numberFixed: !!cond?.locked, otherEnd: !!wireOtherEnd(w.seg) };
    } else f = { on: "sheet" };
    sheetMenuAt = { x: e.clientX, y: e.clientY, items: sheetMenu(f), ...(el ? { el: el.id } : {}), ...(w ? { seg: w.seg.id } : {}) };
  }
  /** A menu item picked: done as its key or its button does it, one undo. */
  function sheetMenuDo(id: SheetMenuItem["id"]) {
    const m = sheetMenuAt;
    sheetMenuAt = null;
    if (!m) return;
    const pageId = editor.pageId;
    const el = m.el ? page.elements.find((x) => x.id === m.el) : undefined;
    const seg = m.seg ? page.segments.find((x) => x.id === m.seg) : undefined;
    const ids = editor.selection.filter((x) => page.elements.some((e) => e.id === x));
    const segIds = editor.selection.filter((x) => page.segments.some((g) => g.id === x));
    if (id.startsWith("align:")) return void editor.apply((p) => alignElements(p, pageId, ids, id.slice(6) as AlignHow, editor.pickedByBox));
    switch (id) {
      case "props":
        if (el) editor.selection = [el.id];
        editor.propsAsk++;
        return;
      case "device": {
        const d = el && deviceOf(el);
        if (d) editor.goToDevice(d);
        return;
      }
      case "otherEnd": {
        const to = el && el.symbol === "link" ? partnerOf(editor.project, el)?.el.id : seg ? wireOtherEnd(seg) : undefined;
        if (to) editor.goTo(to);
        return;
      }
      case "plate": {
        const to = el && linkedTarget(editor.project, el);
        if (to) editor.goTo(to);
        return;
      }
      case "rotate":
        return void (ids.length && editor.apply((p) => rotateElements(p, pageId, ids)));
      case "flip":
        return void (el && editor.apply((p) => setFlip(p, pageId, [el.id], !el.flip)));
      case "cut":
        return cutBy(() => document.execCommand("copy"));
      case "copy":
        // As Ctrl+C does it: the page's own copy, so whichever was copied last is what's pasted (v0.9 E230).
        document.execCommand("copy");
        return;
      case "delete":
        editor.apply((p) => {
          deleteSegments(p, pageId, segIds);
          deleteElements(p, pageId, ids);
        });
        editor.selection = [];
        return;
      case "table":
        if (el) editor.showInTable(el.id);
        return;
      case "fixNumber":
      case "unfixNumber": {
        const cond = seg && editor.project.conductors.find((c) => c.id === seg.conductor);
        if (cond) editor.apply((p) => setConductorNumber(p, cond.id, cond.number, id === "fixNumber"));
        return;
      }
      case "paste":
        return pasteHeld(editor);
      case "all":
        return editor.selectAll();
      case "chars":
        editor.open.chars = true;
        return;
    }
  }

  /** Trunking's first click (v0.8 E194): where the run starts; the next click ends it. */
  let trunkStart: Vec | null = $state(null);
  /** The area a run of trunking or a rail is kept in and snaps to, mm from its origin. */
  const layoutArea = () => {
    const z = dimFrame(editor.project, page).size;
    return { w: z.w, h: z.h };
  };
  /** About 1.2 units on paper, in mm: how close a run's end or a rail's middle comes to snap. */
  const mmReach = () => (frame ? 1.2 * UNIT_MM * frame.scale : 5);
  /** The run drawn so far, to the pointer. */
  const trunkPreview = $derived.by(() => {
    if (!trunkStart || !pointer || !frame || editor.tool !== "ga-trunking") return null;
    return trunkingRun(page, trunkStart, sheetToGa(frame, pointer), editor.trunkingWidth, layoutArea(), mmReach());
  });
  /** A rail drawn or dragged, held midway between two runs (v0.8 E201): the move and its two gaps. */
  const railMid = $derived.by(() => {
    const g = gesture as Gesture;
    if (!frame || altHeld) return null;
    if (g?.kind === "ganew" && g.what === "rail" && !g.through) {
      const r = newRail(g);
      const m = railMidway(page, r, layoutArea(), mmReach());
      return m ? { m, r } : null;
    }
    if (g?.kind === "gadrag" && g.ids.length === 1 && !g.through) {
      const it = (page.gaItems ?? []).find((i) => i.id === g.ids[0] && i.kind === "rail");
      if (!it) return null;
      const r = { x: it.x + g.delta[0], y: it.y + g.delta[1], w: it.w, h: it.h, ...(it.upright ? { upright: true as const } : {}) };
      const m = railMidway(page, r, layoutArea(), mmReach(), [it.id]);
      return m ? { m, r } : null;
    }
    return null;
  });
  /** A rail as it's drawn by a drag: along the line dragged, 35 mm across. */
  function newRail(g: { start: Vec; cur: Vec }) {
    const dx = Math.abs(g.cur[0] - g.start[0]);
    const dy = Math.abs(g.cur[1] - g.start[1]);
    const len = Math.max(20, dx >= dy ? dx : dy);
    const x = Math.min(g.start[0], g.cur[0]);
    const y = Math.min(g.start[1], g.cur[1]);
    // The way it's drawn is its own (v0.8 E286), however short.
    return dx >= dy ? { x, y: g.start[1] - 17.5, w: len, h: 35 } : { x: g.start[0] - 17.5, y, w: 35, h: len, upright: true as const };
  }

  /** *Close up* (v0.8 E195): offered on the line, never done by itself. */
  /** Where each device on a layout sheet is now, to say afterwards which were pushed (v0.8 E209). */
  function devicesAt(pageId: string): Map<string, Vec> {
    const pg = editor.project.pages.find((x) => x.id === pageId);
    return new Map((pg?.gaItems ?? []).filter((i) => i.kind === "device").map((i) => [i.id, [i.x, i.y] as Vec]));
  }
  /** Parts pushed along a rail by a drop or a placing (v0.8 E195, E209): *3 parts pushed along 18 mm*. */
  function pushedLine(pageId: string, before: Map<string, Vec>, moved: string[]): string | null {
    const pg = editor.project.pages.find((x) => x.id === pageId);
    const pushed = (pg?.gaItems ?? [])
      .filter((i) => i.kind === "device" && !moved.includes(i.id) && before.has(i.id))
      .map((i) => Math.max(Math.abs(i.x - before.get(i.id)![0]), Math.abs(i.y - before.get(i.id)![1])))
      .filter((d) => d > 0.01);
    if (!pushed.length) return null;
    const far = Math.round(Math.max(...pushed) * 10) / 10;
    return `${pushed.length === 1 ? "1 part" : `${pushed.length} parts`} pushed along ${far} mm: Ctrl+Z puts them back`;
  }
  /** A rail held midway (v0.8 E201, E208, E209): the gap each side. */
  const midwayLine = (gap: number, pair?: boolean) => (pair ? `Rail and its earth bar held midway: ${gap} mm each side` : `Rail held midway: ${gap} mm each side`);

  function offerCloseUp(pageId: string, gap: { rail: string; x: number; w: number }) {
    editor.flash(`It leaves a ${Number(gap.w.toFixed(1))} mm gap in its row`, { label: "Close up", run: () => editor.apply((p) => closeUpGap(p, pageId, gap)) });
  }

  /**
   * Where the part picked up is offered (v0.8 E196, E197): against the device last placed on its rail, or for a door
   * device at the pitch of the last two placed one after the other, level or one above the other.
   */
  const offered = $derived.by((): { x: number; y: number; w: number; h: number; pitch?: { from: Vec; to: Vec; mm: number } } | null => {
    const pl = editor.gaPlace;
    if (!pl || pl.detail || pl.modules || !page.ga || editor.placedTrail.pageId !== page.id) return null;
    const items = page.gaItems ?? [];
    const trail = editor.placedTrail.ids.map((id) => items.find((i) => i.id === id)).filter((i): i is GaItem => !!i);
    const last = trail.at(-1);
    if (!last) return null;
    if (doorDevicePart(editor.project, last)) {
      const prev = trail.at(-2);
      if (!prev || !doorDevicePart(editor.project, prev)) return null;
      const n = nextAtPitch(prev, last);
      if (!n) return null;
      return { x: n.cx - pl.w / 2, y: n.cy - pl.h / 2, w: pl.w, h: pl.h, pitch: { from: [last.x + last.w / 2, last.y + last.h / 2], to: [n.cx, n.cy], mm: n.pitch } };
    }
    const nr = nextOnRail(page, last, pl, editor.project);
    return nr && !("full" in nr) ? { ...nr, w: pl.w, h: pl.h } : null;
  });
  /** Whether the pointer is on the offered place: within its size again round it. */
  const onOffered = (mm: Vec) => !!offered && Math.abs(mm[0] - (offered.x + offered.w / 2)) <= offered.w && Math.abs(mm[1] - (offered.y + offered.h / 2)) <= offered.h;

  /**
   * A detail's frame, or a view of a whole surface (v0.9 E535), centred at `mm` on a layout sheet, kept on it with room
   * under it for its caption where it fits; picked once it's there.
   */
  function placeFrameAt(pl: GaPlace, mm: Vec): void {
    let id = "";
    const sp = detailSpace();
    const fx = Math.min(Math.max(mm[0] - pl.w / 2, sp.x + 5), sp.x + sp.w - 5 - pl.w);
    const fy = Math.min(Math.max(mm[1] - pl.h / 2, sp.y + 5), sp.y + sp.h - 5 - CAPTION_MM - pl.h);
    const at = { x: snapMm(Math.max(sp.x + 5, fx), true), y: snapMm(Math.max(sp.y + 5, fy), true) };
    const ok = editor.apply((p) => {
      id = addGaItem(p, editor.pageId, { kind: "frame", ...(pl.surface ? { surface: pl.surface } : { detail: pl.detail }), ...at, w: pl.w, h: pl.h, ...(pl.zoom ? { zoom: pl.zoom } : {}), ...(pl.turned ? { turned: true as const } : {}) }).id;
    });
    if (ok) editor.selection = [id];
  }

  function gaPointerDown(pt: Vec, e: PointerEvent): void {
    if (!frame) return;
    const mm = sheetToGa(frame, pt);
    // 1 mm steps with Ctrl, 5 mm without (v0.8 E206; it was Shift).
    const fine = held(e, "layout-fine");
    // In a frame on a detail sheet: the source sheet, in its mm (design-v0.3 §6).
    const thru = page.ga?.view === "detail" && !editor.gaPlace ? throughAt(pt) : null;
    const sm = thru ? toSourceMm(thru, mm) : mm;
    if (editor.gaPlace) {
      const pl = editor.gaPlace;
      // Alt and a click (v0.8 E179, E206; it was Ctrl): placed, and the next in Place parts' list picked up; else
      // nothing picked up.
      const pickNext = held(e, "layout-place-next");
      const next = pickNext ? editor.placeNext : null;
      const following = (ok: boolean, placed?: string) => {
        if (!ok || !pickNext) return;
        editor.gaPlace = next;
        // At a rail's end the next is picked up free (v0.8 E196).
        const it = placed ? (page.gaItems ?? []).find((i) => i.id === placed) : undefined;
        const full = next && it && !doorDevicePart(editor.project, it) ? nextOnRail(page, it, next, editor.project) : null;
        editor.flash(
          next
            ? `Placed. Picked up ${next.label}${full && "full" in full ? ": the rail is full, click where it goes" : ": click to place it"}`
            : "Placed. That was the last in the list: nothing more picked up",
        );
      };
      // A detail's frame, or a view of a whole surface (v0.9 E535), centred where you click (design-v0.3 §6).
      if (pl.detail || pl.surface) {
        placeFrameAt(pl, mm);
        editor.gaPlace = null;
        return;
      }
      // A controller: its modules side by side, in rail order.
      if (pl.modules?.length) {
        const at: [number, number] = [snapMm(mm[0] - pl.w / 2, fine), snapMm(mm[1] - pl.h / 2, fine)];
        let ids: string[] = [];
        const ids0 = pl.modules.map((m) => m.id);
        const ok = editor.apply((p) => {
          ids = placeModulesOnGa(p, editor.pageId, ids0, at).map((g) => g.id);
        });
        editor.gaPlace = null;
        if (ok) editor.selection = ids;
        following(ok);
        return;
      }
      // On the place offered (v0.8 E196, E197), there; else where it's clicked, against a neighbour on a rail (E195).
      // Alt and a click picks up the next (E206), so placing butts on a rail as a drop without Alt does; a drag with
      // Alt is what's just there.
      const there = onOffered(mm) ? offered : null;
      const at: Vec = there ? [there.x, there.y] : [snapMm(mm[0] - pl.w / 2, fine), snapMm(mm[1] - pl.h / 2, fine)];
      let id = "";
      const before = pl.refs.length === 1 ? placedParts(editor.project, pl.refs[0]!) : {};
      const was = devicesAt(editor.pageId);
      const ok = editor.apply((p) => {
        id = placeGaDevice(p, editor.pageId, { kind: "device", x: at[0], y: at[1], w: pl.w, h: pl.h, refs: pl.refs, ...(pl.part ? { part: pl.part } : {}) }, { free: false }).id;
      });
      editor.gaPlace = null;
      // Parts it pushed along the rail are said (v0.8 E209).
      const pushed = ok ? pushedLine(editor.pageId, was, [id]) : null;
      if (pushed) editor.flash(pushed);
      if (ok) {
        editor.selection = [id];
        // A click off the place offered starts the run again (E197).
        const trail = editor.placedTrail.pageId === page.id && (there || !offered) ? editor.placedTrail.ids : [];
        editor.placedTrail = { pageId: page.id, ids: [...trail.slice(-1), id] };
      }
      // An isolator worked through the door (v0.8 E115): say where its other part went, or that it lined up.
      if (ok && pl.refs.length === 1) {
        const after = placedParts(editor.project, pl.refs[0]!);
        const mine = pl.part === "handle" ? "handle" : "body";
        const other = pl.part === "handle" ? "body" : "handle";
        if (!before[other] && after[other]) editor.flash(`Its ${other} placed with it, on ${after[other]!.page.surface ? after[other]!.page.title : `sheet ${after[other]!.page.number}`}, in line through the door`);
        else if (before[other] && after.handle?.it.free) editor.flash(`Its ${mine} couldn't line up with its ${other} here: placed where you put it, its handle freed`);
        else if (before[other] && handleTie(editor.project, pl.refs[0]!)) editor.flash(`Lined up with its ${other} on ${after[other]!.page.surface ? after[other]!.page.title : `sheet ${after[other]!.page.number}`}`);
      }
      following(ok, id);
      return;
    }
    if (editor.tool === "ga-detail") {
      if (!sheetTakes(editor.project, page, "detail")) {
        editor.flash("A detail is drawn on one of the panel's surfaces, and shown on a layout sheet");
        return;
      }
      const s: Vec = [snapMm(mm[0], fine), snapMm(mm[1], fine)];
      gesture = { kind: "ganew", what: "detail", start: s, cur: s };
      return;
    }
    if (editor.tool === "ga-rail" || editor.tool === "ga-trunking") {
      const what = editor.tool === "ga-rail" ? "rail" : "trunking";
      if (!sheetTakes(editor.project, page, what)) {
        editor.flash(page.ga?.view === "door-front" ? "DIN rail and trunking go on the backplate or the door back" : "Nothing but dimensions goes on this sheet");
        return;
      }
      // Trunking by two clicks (v0.8 E194): a click where it starts, a click where it ends; the tool stays on.
      if (what === "trunking") {
        const at: Vec = [snapMm(mm[0], fine), snapMm(mm[1], fine)];
        if (!trunkStart) {
          trunkStart = at;
          return;
        }
        const run = trunkingRun(page, trunkStart, at, editor.trunkingWidth, layoutArea(), mmReach());
        trunkStart = null;
        if ((run.upright ? run.h : run.w) < 2) {
          editor.flash("No room for a run there: it would lie over another");
          return;
        }
        let id = "";
        // At the depth last set, as at its width (v0.9 E934).
        const depth = editor.trunkingDepth === undefined ? lastTrunkingDepth(editor.project) : editor.trunkingDepth;
        editor.apply((p) => (id = addGaItem(p, editor.pageId, { kind: "trunking", x: run.x, y: run.y, w: run.w, h: run.h, ...(run.upright ? { upright: true as const } : {}), ...(depth ? { depth } : {}) }).id));
        if (id) editor.selection = [id];
        return;
      }
      const s: Vec = [snapMm(mm[0], fine), snapMm(mm[1], fine)];
      gesture = { kind: "ganew", what, start: s, cur: s };
      return;
    }
    if (editor.tool === "ga-earthbar") {
      // An earth bar (v0.8 E149), centred where it's clicked.
      if (!sheetTakes(editor.project, page, "earthbar")) {
        editor.flash("An earth bar goes on the backplate");
        return;
      }
      let id = "";
      const ok = editor.apply((p) => (id = addEarthBar(p, editor.pageId, [snapMm(mm[0], fine), snapMm(mm[1], fine)]).id));
      if (ok) {
        editor.selection = [id];
        editor.tool = "select";
      }
      return;
    }
    if (editor.tool === "ga-pan") {
      // A pan assembly (v0.9 E153), centred where it's clicked.
      if (!sheetTakes(editor.project, page, "assembly")) {
        editor.flash("A pan assembly goes on the backplate");
        return;
      }
      let id = "";
      const ok = editor.apply((p) => (id = addAssembly(p, editor.pageId, [snapMm(mm[0], fine), snapMm(mm[1], fine)]).id));
      if (ok) {
        editor.selection = [id];
        editor.tool = "select";
      }
      return;
    }
    if (editor.tool === "ga-device") {
      // The generic part (v0.4.x M5, v0.9 E226).
      if (!sheetTakes(editor.project, page, "device")) {
        editor.flash("Devices go on the backplate or a door front");
        return;
      }
      let id = "";
      const ok = editor.apply((p) => {
        id = addGaDevice(p, editor.pageId, { name: "Generic part", x: snapMm(mm[0] - 50, fine), y: snapMm(mm[1] - 40, fine), w: 100, h: 80 }).id;
      });
      if (ok) {
        editor.selection = [id];
        editor.tool = "select";
      }
      return;
    }
    if (editor.tool === "ga-label") {
      if (!sheetTakes(editor.project, page, "label")) {
        editor.flash("Label plates go on a door front, inside a door or on a backplate");
        return;
      }
      let id = "";
      const w = 60;
      const h = 15;
      const ok = editor.apply((p) => {
        id = addGaItem(p, editor.pageId, { kind: "label", x: snapMm(mm[0] - w / 2, fine), y: snapMm(mm[1] - h / 2, fine), w, h }).id;
      });
      if (ok) {
        editor.selection = [id];
        editor.tool = "select";
      }
      return;
    }
    if (editor.tool === "ga-dim" && page.ga?.view === "detail") {
      // On a detail sheet a dimension is drawn in a frame, measuring what it shows.
      if (!dimDraft.length) dimThrough = thru;
      if (!dimThrough) {
        editor.flash("On a layout sheet, a dimension goes in a detail's or a view's frame");
        return;
      }
    }
    if (editor.tool === "ga-dim") {
      const mmD = dimThrough ? toSourceMm(dimThrough, mm) : mm;
      const last = dimDraft[dimDraft.length - 1];
      const near = !!last && Math.hypot(last.mm[0] - mmD[0], last.mm[1] - mmD[1]) < dimReach() * 0.5;
      // pointerdown carries no click count: a second press soon after, in the same place, is a double-click.
      const now = performance.now();
      const double = near && now - lastDimPress < 450;
      lastDimPress = now;
      if (double) {
        // A double-click puts the line here: its first click wasn't a point.
        const clicks = near ? dimDraft.slice(0, -1) : dimDraft;
        const it = dimFrom(clicks, null);
        dimDraft = clicks;
        finishDim(it ? (it.dim!.axis === "h" ? mmD[1] : mmD[0]) : null);
        return;
      }
      if (!near) dimDraft = [...dimDraft, dimSnap(mmD)];
      return;
    }
    // A dimension drawn in a frame, over the frame it's in.
    const ht = page.ga?.view === "detail" ? hitThrough(pt) : null;
    if (ht) {
      if (!selected.has(ht.it.id)) editor.selection = [ht.it.id];
      gesture = { kind: "gadrag", ids: [ht.it.id], start: toSourceMm(ht.v, mm), delta: [0, 0], pageId: editor.pageId, through: ht.v };
      return;
    }
    const corner = gaCorner();
    if (corner && Math.abs(pt[0] - corner.at[0]) < 0.9 * grip && Math.abs(pt[1] - corner.at[1]) < 0.9 * grip) {
      gesture = { kind: "gasize", id: corner.it.id, start: mm, size: [corner.it.w, corner.it.h], delta: [0, 0] };
      return;
    }
    // A rail or trunking pulled from its start (v0.8 E379): its far end stays where it is, and what's on it too.
    const startAt = corner ? startHandleAt(corner.it, gaRect(corner.it)!) : null;
    if (corner && startAt && Math.abs(pt[0] - startAt[0]) < 0.9 * grip && Math.abs(pt[1] - startAt[1]) < 0.9 * grip) {
      gesture = { kind: "gasize", id: corner.it.id, start: mm, size: [corner.it.w, corner.it.h], delta: [0, 0], fromStart: true, at0: [corner.it.x, corner.it.y] };
      return;
    }
    const hit = hitGa(pt);
    // A strip on its rail (v0.9 E410, ruled 10:11): picked, and slid along its rail as in the Terminals window.
    const sp = !held(e, "layout-box") && !thru ? hitStrip(pt, hit) : null;
    if (sp) {
      const id = stripItem(sp).id;
      editor.selection = [id];
      const at = sp.rs.at ?? 0;
      const length = sp.upright ? sp.rail.h : sp.rail.w;
      const w = builtExtent(sp.pieces).w;
      const grab = sp.upright ? mm[1] - (sp.rail.y + at) : mm[0] - (sp.rail.x + at);
      // Where it's taken across its rail (v0.9 E546): its body's line follows the pointer less this.
      const across = sp.upright ? mm[0] - (sp.rail.x + sp.rail.w / 2) : mm[1] - (sp.rail.y + sp.rail.h / 2);
      gesture = { kind: "stripslide", id, rail: sp.rail.id, strip: sp.rs.strip, start: mm, at0: at, at, upright: sp.upright, max: Math.max(0, length - w), grab, w, across, rails: dropRails(editor.project, page, picture, sp.rail.id) };
      return;
    }
    // Shift and drag (v0.8 E182): a box from wherever it starts, over a part or not, moving nothing, adding what's
    // wholly inside it; Shift and click still adds or takes away the one part.
    if (held(e, "layout-box")) {
      gesture = { kind: "band", start: pt, cur: pt, add: true, ga: true, ...(hit ? { hit: hit.id } : {}) };
      return;
    }
    // The front's devices seen from inside (v0.9 E12): picked and moved from here, on the front.
    const mh = !hit ? hitMirror(pt) : null;
    if (mh) {
      editor.selection = [mh.it.id];
      gesture = { kind: "gadrag", ids: [mh.it.id], start: mm, delta: [0, 0], pageId: mh.front.id, mirror: true };
      return;
    }
    if (hit) {
      // A picked one is taken out on release, if it wasn't dragged (v0.8 E237); one not yet picked is added now.
      if (held(e, "layout-pick-add")) {
        if (!selected.has(hit.id)) {
          editor.selection = [...editor.selection, hit.id];
          return;
        }
        gesture = { kind: "gadrag", ids: [...editor.selection], start: mm, delta: [0, 0], drop: hit.id };
        return;
      }
      if (!selected.has(hit.id)) editor.selection = [hit.id];
      gesture = { kind: "gadrag", ids: [...editor.selection], start: mm, delta: [0, 0] };
      return;
    }
    // Annotations on a GA sheet are picked in Annotate; here, empty space pans, but outside the enclosure a drag
    // draws a box, as Draft's does (v0.8 E182).
    editor.selection = [];
    const encl = frame ? gaRect({ x: frame.x0, y: frame.y0 ?? 0, w: frame.w, h: frame.h }) : null;
    if (encl && !pointInRect(pt, encl, 0)) {
      gesture = { kind: "band", start: pt, cur: pt, add: false, ga: true };
      return;
    }
    gesture = { kind: "pan", client: [e.clientX, e.clientY], start: { x: view.x, y: view.y } };
  }

  const gaPreview = $derived.by((): Map<string, GaItem> | null => {
    const g = gesture as Gesture;
    if (!g) return null;
    const on = (g.kind === "gadrag" || g.kind === "gasize") && g.pageId ? (editor.project.pages.find((x) => x.id === g.pageId) ?? page) : page;
    const items = on.gaItems ?? [];
    if (g.kind === "gadrag" && (g.delta[0] || g.delta[1])) {
      // A rail dragged takes what's on it (v0.8 E253); with Alt it goes alone.
      const ids = altHeld ? g.ids : withRailKit(on, g.ids, editor.project);
      const moved = items.filter((i) => ids.includes(i.id)).map((i) => {
        // A dimension's line moves across its axis; its points stay on what they measure.
        if (i.dim) return { ...i, dim: { ...i.dim, at: i.dim.at + (i.dim.axis === "h" ? g.delta[1] : g.delta[0]) } };
        const n = { ...i, x: i.x + g.delta[0], y: i.y + g.delta[1] };
        // A lone device snaps onto a rail.
        if (g.ids.length === 1 && n.kind === "device") {
          const ry = snapToRail(on, n);
          if (ry !== null) n.y = ry;
        }
        return n;
      });
      return new Map(moved.map((i) => [i.id, i]));
    }
    if (g.kind === "stripslide" && (g.at !== g.at0 || g.to || g.off)) {
      // A strip slid (v0.9 E410): drawn where it's going, its pieces with it; onto another rail, or off its own as the
      // pointer goes (v0.9 E461), drawn there as it would be.
      const ps = placedStrips(editor.project, page).find((q) => q.rail.id === g.rail && q.rs.strip === g.strip);
      if (!ps) return null;
      // Onto another surface's rail (v0.9 E546): that rail as it is in this surface's mm, so it's drawn over it.
      const onto = g.to ? g.rails.find((r) => r.page === g.to!.page && r.rail.id === g.to!.rail) : undefined;
      const target = onto ? { ...onto.rail, x: onto.rail.x - onto.off[0], y: onto.rail.y - onto.off[1] } : undefined;
      if (target && g.to) return new Map([[g.id, stripItem(stripOnto(ps, target, g.to.at))]]);
      if (g.off) return new Map([[g.id, stripItem(stripOnto(ps, { ...ps.rail, x: ps.rail.x + g.off[0], y: ps.rail.y + g.off[1] }, ps.rs.at ?? 0))]]);
      const d = g.at - g.at0;
      return new Map([[g.id, { ...stripItem(ps), x: ps.x + (g.upright ? 0 : d), y: ps.y + (g.upright ? d : 0) }]]);
    }
    if (g.kind === "gasize") {
      const it = items.find((i) => i.id === g.id);
      // Trunking: its length only (v0.8 E190). A DIN rail's width stays 35 mm (v0.8 E251): only its length is dragged.
      // An earth bar has no handle (E254).
      const rail = it?.kind === "rail";
      // Each by its own way (v0.8 E190, E286), not its longer side.
      const tw = (it?.kind === "trunking" || rail) && !!it!.upright;
      const th = (it?.kind === "trunking" || rail) && !it!.upright;
      // From its start (v0.8 E379): its start moves, its far end stays.
      if (it && g.fromStart && g.at0) return new Map([[it.id, startSized(it, g.size, g.at0, g.delta)]]);
      return it ? new Map([[it.id, { ...it, w: tw ? it.w : Math.max(5, g.size[0] + g.delta[0]), h: th ? it.h : Math.max(5, g.size[1] + g.delta[1]) }]]) : null;
    }
    return null;
  });
  /**
   * What's carried that would land on trunking (v0.8 E287), or trunking dragged onto a device: outlined in amber while
   * dragged; on release the edit is refused and it goes back. One there before the drag isn't marked.
   */
  const gaOnTrunk = $derived.by((): GaItem[] => {
    const g = gesture as Gesture;
    if (!gaPreview || !g || (g.kind !== "gadrag" && g.kind !== "gasize")) return [];
    const on = g.pageId ? (editor.project.pages.find((x) => x.id === g.pageId) ?? page) : page;
    const items = on.gaItems ?? [];
    const key = (c: { item: GaItem; run: GaItem }) => `${c.item.id}|${c.run.id}`;
    const before = new Set(onTrunking(on).map(key));
    const after = onTrunking(on, items.map((i) => gaPreview.get(i.id) ?? i)).filter((c) => !before.has(key(c)));
    const out = new Map<string, GaItem>();
    for (const c of after) for (const it of [c.item, c.run]) if (gaPreview.has(it.id)) out.set(it.id, it);
    return [...out.values()];
  });

  const gaNew = $derived.by(() => {
    const g = gesture as Gesture;
    if (g?.kind !== "ganew" || !frame) return null;
    const x = Math.min(g.start[0], g.cur[0]);
    const y = Math.min(g.start[1], g.cur[1]);
    let box = { x, y, w: Math.abs(g.cur[0] - g.start[0]), h: Math.abs(g.cur[1] - g.start[1]) };
    // Trunking at the width in use, along the line dragged as a rail is (v0.8 E190).
    const tw = editor.trunkingWidth;
    if (g.what === "trunking") box = box.w >= box.h ? { x, y: g.start[1] - tw / 2, w: box.w, h: tw } : { x: g.start[0] - tw / 2, y, w: tw, h: box.h };
    // A rail as it'll be drawn, 35 mm across, held midway between two runs where it is (v0.8 E201).
    if (g.what === "rail" && !g.through) {
      const r = newRail(g);
      const m = railMid?.m;
      box = { ...r, x: r.x + (m?.axis === "x" ? m.d : 0), y: r.y + (m?.axis === "y" ? m.d : 0) };
    }
    return gaRect(g.through ? toFrameMm(g.through, box) : { id: "", kind: "rail", ...box });
  });

  // -------------------------------------------------------------------------
  // Pointer handling

  function onWheel(e: WheelEvent) {
    e.preventDefault();
    const [mx, my] = toMm(e);
    const factor = Math.exp(e.deltaY * (held(e, "zoom-fast") ? 0.01 : 0.0015));
    const w = Math.min(zoomOut, Math.max(20, view.w * factor));
    const k = w / view.w;
    view = { x: mx - (mx - view.x) * k, y: my - (my - view.y) * k, w };
  }

  function onPointerDown(e: PointerEvent) {
    // What a window beside it was showing is let go of (v0.9 E863).
    editor.shownOnly = false;
    // Alt and a click stays on the sheet (v0.8 E206): nothing of the browser's own.
    if (held(e, "menu-alt")) e.preventDefault();
    // Clicking a tile makes it the one being worked on, then the click does what it does there.
    if (!isActive) editor.activateTile(tile);
    svg!.setPointerCapture(e.pointerId);
    if (e.button === 1 || (e.button === 0 && spaceDown)) {
      if (spaceDown) spacePanned = true;
      gesture = { kind: "pan", client: [e.clientX, e.clientY], start: { x: view.x, y: view.y } };
      return;
    }
    if (e.button === 2) {
      pending = null;
      return;
    }
    if (e.button !== 0) return;
    const pt = toUnits(e);
    // The panel seen whole (v0.9 E8): a click on another surface works on it there.
    // In Simulate one on a part that operates works it too (v0.9 E115): its surface shows it as clickable as this one's.
    const there = sim ? doorPartAt(pt) : null;
    const other = surfaceAt(pt);
    if (other) {
      workOn(other);
      if (!there) return;
    }

    if (sim) {
      // Simulate: clicking an input operates it; nothing is edited. A push
      // button is held for as long as the mouse is down (Shift+click latches it).
      // Nothing is selected here, so any click ends a jump's ring.
      if (editor.highlight) {
        editor.highlight = null;
        editor.selection = [];
      }
      // A click on a row of a coil's contact table goes to that contact, as in Draft (v0.9 E362). The table isn't
      // dragged here: nothing is edited in Simulate.
      const tbl = hitTable(pt);
      if (tbl) {
        goToRow(tbl.coil.id, tbl.row);
        return;
      }
      // A door device is its schematic part (v0.8 E223), held, latched, stepped or turned as that is.
      const hit = (other ? null : hitElement(pt)) ?? there;
      const input = hit ? simInputAt(hit, pt) : null;
      // Alt and a click latches it (v0.8 E206; it was Shift).
      if (input && sim.isPress(input) && !held(e, "sim-latch")) {
        sim.hold(input, true);
        heldButton = input;
      } else if (input && sim.isPress(input)) {
        sim.hold(input, sim.value(input) !== 1);
      } else if (input) {
        // A selector steps along its face; Shift and a click, the other way (v0.8 E365).
        sim.operate(input, sim.isSelector(input) && held(e, "sim-step-back"));
      } else if (hit && sim.pushCoil(hit.id)) {
        // A contactor pushed in at its poles (v0.8 E119): its coil's flag. Held while the mouse is down;
        // Alt+click (v0.8 E206) leaves it in until it's clicked again; one pulled in already isn't pushed further.
        const coil = sim.pushCoil(hit.id)!;
        if (sim.flagOf(coil)) sim.flag(coil);
        else if (sim.state.energised[coil]) return;
        else if (held(e, "sim-push-in")) sim.flag(coil);
        else {
          sim.push(hit.id, true);
          heldPush = hit.id;
        }
      } else if (hit && sim.isFlaggable(hit.id)) {
        // A coil or timer is flagged by hand (v0.8 E22); Alt+click (v0.8 E206) puts a timer over at once.
        sim.flag(hit.id, held(e, "sim-flag-now"));
      } else gesture = { kind: "pan", client: [e.clientX, e.clientY], start: { x: view.x, y: view.y } };
      return;
    }
    // A Layout sheet with Simulate on (v0.9 E205): moved about, nothing on it worked or edited.
    if (live) {
      gesture = { kind: "pan", client: [e.clientX, e.clientY], start: { x: view.x, y: view.y } };
      return;
    }

    // On the panel; and on a Layout sheet (v0.9 E119), a dimension being drawn in a frame or a detail being placed.
    if (editor.mode === "ga" || (editor.onLayoutSheet && (editor.tool === "ga-dim" || editor.gaPlace))) {
      gaPointerDown(pt, e);
      return;
    }
    if (page.ga && editor.mode === "draft") {
      editor.flash("This is a layout sheet: annotations, views and details go on it, in Annotate.");
      return;
    }

    if (editor.linking) {
      // Linking a link end (controller.md §5): click the link end to pair with, or bare paper
      // to carry the wire on there in one move, finished on a terminal (A27).
      const { from } = editor.linking;
      const hit = hitElement(pt);
      if (hit?.symbol === "link" && hit.id !== from) {
        const to = hit.id;
        if (editor.apply((p) => linkFromSource(p, from, to))) {
          editor.linking = null;
          editor.selection = [to];
        }
      } else if (!hit && !hitWire(pt, 0.8) && !hitTerminal(pt)) {
        const at = clampToArea(snapVec(pt));
        editor.linking = null;
        carryPage = page.id;
        pending = { end: { free: at, linkTo: from }, at };
        editor.tool = "wire";
        editor.selection = [];
        editor.flash("Now click the terminal the wire goes to (Esc cancels)");
      } else editor.flash("Click the link end to link to, or bare paper to carry the wire on there (Esc cancels)");
      return;
    }

    if (editor.tool === "place" && editor.placeSymbol) {
      placeHeld(pt, e);
      return;
    }

    if (editor.tool === "polygon") {
      // Each click is a corner; click the first corner again (or double-click, or Enter) to close it.
      const at = clampToArea(snapVec(pt));
      const first = polyDraft[0];
      if (first && polyDraft.length >= 3 && Math.hypot(at[0] - first[0], at[1] - first[1]) < 1) finishPolygon();
      else if (!polyDraft.some((q) => q[0] === at[0] && q[1] === at[1])) polyDraft = [...polyDraft, at];
      return;
    }

    if (editor.tool === "shot" && !editor.onLayoutSheet) {
      editor.flash("A picture of the 3D view goes on a Layout sheet");
      return;
    }
    if (editor.tool === "section" || editor.tool === "cloud" || editor.tool === "shot") {
      gesture = { kind: "secnew", start: snapVec(pt), cur: snapVec(pt), cloud: editor.tool === "cloud", shot: editor.tool === "shot" };
      return;
    }

    if (editor.tool === "stamp" && editor.stamp) {
      const st = editor.stamp;
      let ids: string[] = [];
      let links: typeof editor.stampLinks = null;
      let left: PlantItem[] = [];
      const ok = editor.apply((p) => {
        const r = stampTemplate(p, st.templateId, { pageId: editor.pageId, at: snapVec(pt), plant: st.plant });
        ids = r.elementIds;
        links = r.kept.length || r.relink.length ? { kept: r.kept, relink: r.relink } : null;
        left = r.left;
      });
      if (ok) editor.stampLinks = links;
      editor.stamp = null;
      editor.tool = "select";
      if (ok) {
        editor.selection = ids;
        editor.flash(`Stamped ${st.name}. Press Renumber to give it tags.${left.length ? ` ${leftOutText(editor.project, left, true)}` : ""}`);
      }
      return;
    }

    if (editor.tool === "wire") {
      // Bare paper is a link end (A27): a wire started there arrives from another sheet, one
      // finished there leaves for one. A part's body isn't bare paper.
      const bare = !hitElement(pt);
      const free: Vec = clampToArea(snapVec(pt));
      const target = wireTarget(pt) ?? (bare ? { end: { free }, at: free } : null);
      if (!target) {
        const gone = goneBoxes.find((b) => pointInRect(pt, b.r, 0.3));
        if (gone) editor.flash(gone.text);
        pending = null;
        return;
      }
      if (!pending) {
        carryPage = "";
        pending = target;
        return;
      }
      if ("free" in pending.end && "free" in target.end) {
        editor.flash("Finish the wire on a terminal or another wire");
        return;
      }
      const start = pending;
      let segId = "";
      const ok = editor.apply((p) => {
        segId = wire(p, editor.pageId, start.end, target.end).id;
        keepLanding(p, editor.pageId, segId);
      });
      pending = null;
      if (ok) editor.selection = [segId];
      return;
    }

    // A wire's number slides along its own wire (A26), and its colour on its own (v0.8 E276): the one grabbed moves.
    const wt = (e.target as globalThis.Element | null)?.closest?.("[data-wiretext]") as HTMLElement | SVGElement | null;
    if (wt && bench === "draft" && !page.ga) {
      const segId = wt.getAttribute("data-wiretext")!;
      const seg = page.segments.find((x) => x.id === segId);
      if (seg) {
        const part = wt.getAttribute("data-role") === "number" ? "number" : "colour";
        gesture = { kind: "wiretext", seg: seg.id, f: fractionAlong(routeOf(page, seg), pt), part };
        editor.selection = [seg.id];
        return;
      }
    }
    // A selected plant view's mark slides round its box's outline (v0.7 E6), as a wire's label slides along its wire.
    const mk = selectedMark();
    if (mk && Math.hypot(pt[0] - mk.at[0], pt[1] - mk.at[1]) < 1.6) {
      gesture = { kind: "mark", id: mk.el.id, t: mk.t };
      return;
    }
    // A selected rail's colour code slides along it by itself (v0.8 E155), before its name, which it may sit near.
    const rc = selectedCodes().find((n) => pointInRect(pt, n.r, 0.15));
    if (rc) {
      gesture = { kind: "railcode", id: rc.el.id, end: rc.end, start: pt, from: rc.el.codesAt?.[rc.end] ?? 0, dir: rotate([1, 0], rc.el.rot), along: 0 };
      return;
    }
    // A selected rail's or block's name at either end is dragged by itself (v0.7 E13).
    const en = selectedEndNames().find((n) => pointInRect(pt, n.r, 0.2));
    if (en) {
      gesture = { kind: "endname", id: en.el.id, end: en.end, start: pt, from: en.el.namesAt?.[en.end] ?? [0, 0], delta: [0, 0] };
      return;
    }
    // A selected coil's tag moves by itself (v0.8 E136): out of its box with Alt held (v0.8 E206; it was Shift; a plain
    // drag there moves the coil), and by a plain drag once it's out.
    const tb = selectedTagBlock();
    if (tb && pointInRect(pt, tb.r, 0.1) && (held(e, "coil-tag-out") || !!tb.el.tagAt)) {
      gesture = { kind: "ratingblock", tag: true, id: tb.el.id, start: pt, from: tb.el.tagAt ?? [0, 0], delta: [0, 0] };
      return;
    }
    // The selected part's rating moves by itself (v0.8 E40).
    const rb = selectedRatingBlock();
    if (rb && pointInRect(pt, rb.r, 0.2)) {
      // A timer's line left where it's put follows its label's place (v0.8 E368): it's dragged on from there.
      gesture = { kind: "ratingblock", id: rb.el.id, start: pt, from: rb.el.ratingAt ?? geoms.get(rb.el.id)?.rateShift ?? (isTimerCoil(rb.el) && rb.el.labelAt ? rb.el.labelAt : [0, 0]), delta: [0, 0] };
      return;
    }
    // The selected part's label block moves as one (v0.4.x T14).
    const lb = selectedLabelBlock();
    if (lb && pointInRect(pt, { x: lb.r.x, y: lb.r.y, w: lb.r.w, h: lb.r.h }, 0.2)) {
      gesture = { kind: "labelblock", id: lb.el.id, start: pt, from: lb.el.labelAt ?? geoms.get(lb.el.id)?.nameShift ?? [0, 0], delta: [0, 0] };
      return;
    }
    // Select tool. A coil's contact table sits outside the coil, so check it first.
    const table = hitTable(pt);
    if (table) {
      // Dragged only once its coil is selected (v0.8 E46); a click still goes to a row's contact, or selects the coil.
      gesture = { kind: "table", coil: table.coil.id, start: pt, at: table.at, delta: [0, 0], row: table.row, movable: editor.selection.includes(table.coil.id), moved: false };
      return;
    }
    // A selected arrow's or polygon's corner handles move that corner.
    const corner = hitPoint(pt);
    if (corner) {
      gesture = { kind: "point", id: corner.el.id, index: corner.index, start: snapVec(pt), points: corner.points, delta: [0, 0] };
      return;
    }
    // The corner handle of a selected picture, box or label plate sizes it.
    const sized = resizable();
    if (sized && Math.abs(pt[0] - sized.corner[0]) < 0.9 && Math.abs(pt[1] - sized.corner[1]) < 0.9) {
      gesture = { kind: "elsize", id: sized.el.id, start: pt, size: sized.size, delta: [0, 0], keepShape: sized.el.symbol === "image", plate: sized.el.symbol === SHOWN_PLATE };
      return;
    }
    // A picked wire's end (v0.9 E233), by the square on it: dragged to another terminal, a wire or bare paper.
    const wireEnd = held(e, "select-add") ? null : hitWireEnd(pt);
    if (wireEnd) {
      gesture = { kind: "wireend", seg: wireEnd.seg.id, end: wireEnd.end, start: pt, at: wireEnd.at, over: null, moved: false };
      return;
    }
    const cloudHit = hitCloud(pt);
    if (cloudHit) {
      const c = clouds.find((x) => x.id === cloudHit.id)!;
      editor.selection = [c.id];
      gesture =
        cloudHit.part === "size"
          ? { kind: "cloudsize", id: c.id, start: pt, rect: [...c.rect], delta: [0, 0], edges: cloudHit.edges }
          : { kind: "cloudmove", id: c.id, start: pt, rect: [...c.rect], delta: [0, 0] };
      return;
    }
    const hit = hitElement(pt);
    const wireHit = hit ? null : hitWire(pt);
    const secHit = hit || wireHit ? null : hitSection(pt);
    if (secHit) {
      const sec = page.sections.find((x) => x.id === secHit.id)!;
      editor.selection = [sec.id];
      gesture =
        secHit.part === "size"
          ? { kind: "secsize", id: sec.id, start: pt, rect: [...sec.rect], delta: [0, 0], edges: secHit.edges }
          : { kind: "secmove", id: sec.id, start: pt, rect: [...sec.rect], delta: [0, 0] };
      return;
    }
    if (bench === "draft" && !hit && !wireHit && page.boundaryY !== null && Math.abs(pt[1] - page.boundaryY) < 1.6) {
      gesture = { kind: "boundary", y: page.boundaryY };
      return;
    }
    // On a Layout sheet a view, a detail or a dimension is picked where no annotation is over it (v0.9 E119); one kind or
    // the other is picked at a time.
    const laidOut = (x: string) => (page.gaItems ?? []).some((i) => i.id === x);
    if (editor.onLayoutSheet) {
      if (!hit && !wireHit && (hitThrough(pt) || hitGa(pt))) {
        if (editor.selection.some((x) => !laidOut(x))) editor.selection = [];
        gaPointerDown(pt, e);
        return;
      }
      if (editor.selection.some(laidOut)) editor.selection = [];
    }
    const id = hit?.id ?? wireHit?.seg.id;
    if (id) {
      // Shift or Ctrl and a click (v0.8 E237): one not yet picked is added on the press; a picked one is taken out on
      // release, and only if it wasn't dragged, so a drag with the key still held moves them all.
      let drop: string | undefined;
      if (held(e, "select-add")) {
        if (selected.has(id)) drop = id;
        else editor.selection = [...editor.selection, id];
      } else if (!selected.has(id)) {
        editor.selection = [id];
      }
      if (hit) {
        const ids = editor.selectedElements.map((el) => el.id);
        gesture = { kind: "drag", start: pt, delta: [0, 0], ids, ...(drop ? { drop } : {}) };
      } else if (wireHit && editor.selection.length === 1) {
        const pts = routeOf(page, wireHit.seg);
        gesture = { kind: "leg", seg: wireHit.seg.id, leg: wireHit.leg, start: pt, original: pts, points: pts, ...(drop ? { drop } : {}) };
      } else if (drop) {
        // A picked wire among several: nothing to drag, taken out on release.
        editor.selection = editor.selection.filter((s) => s !== drop);
      }
    } else {
      gesture = { kind: "band", start: pt, cur: pt, add: held(e, "box-add") };
      if (!gesture.add) editor.selection = [];
    }
  }

  /**
   * The hint box (v0.8 E207): what the keys do for what the pointer is over or the tool in use, read from the one table
   * of keys. Nothing when there's neither. The modifiers held now light their lines.
   */
  let mods = $state<Mods | null>(null);
  const keepMods = (e: Mods) => (mods = modsOf(e));
  const hintBench = $derived<Bench>(live ? "simulate" : editor.onLayout ? "layout" : bench);
  const hintContext = $derived.by((): KeyContext[] => {
    if (!isActive) return [];
    const g = gesture;
    const at = pointer;
    if (live && !sim) return [];
    if (sim) {
      if (!at) return [];
      const hit = hitElement(at) ?? doorPartAt(at);
      if (!hit) return contentsAt(at) ? ["contents"] : [];
      const input = simInputAt(hit, at);
      if (input && sim.isPress(input)) return ["sim-button"];
      if (input && sim.isSelector(input)) return ["sim-selector"];
      if (sim.pushCoil(hit.id)) return ["sim-contactor"];
      if (sim.isFlaggable(hit.id)) return [isTimerCoil(hit) ? "sim-timer" : "sim-coil"];
      // Double-clicks are read as in Draft (v0.8 E236).
      return hit.symbol === "link" ? ["link"] : isSlave(hit) ? ["contact"] : [];
    }
    if (page.ga) {
      if (g?.kind === "gadrag" || g?.kind === "stripslide") return ["layout-dragging"];
      if (editor.gaPlace) return ["layout-placing"];
      if (editor.tool === "ga-dim") return ["layout-dimension"];
      const it = at ? hitGa(at) : null;
      // A strip on its rail (v0.9 E410): slid, nudged along it, or opened in the Terminals window.
      if (at && hitStrip(at, it)) return ["layout-strip"];
      return it ? (it.kind === "rail" ? ["layout-item", "layout-rail"] : ["layout-item"]) : at && contentsAt(at) ? ["contents"] : [];
    }
    // A Text dragged by itself moves freely, Ctrl in half units (v0.8 E357).
    if (g?.kind === "drag") return g.ids.length && g.ids.every((id) => page.elements.find((x) => x.id === id)?.symbol === "text") ? ["dragging", "text"] : ["dragging"];
    if (g?.kind === "wireend") return ["dragging"];
    if (g?.kind === "labelblock" || g?.kind === "ratingblock" || g?.kind === "endname" || g?.kind === "table") return ["label"];
    if (g?.kind === "railcode") return ["rail-code"];
    if (g?.kind === "wiretext") return ["wire-text"];
    // R only for a part that turns (v0.8 E236), or an earth block, which it switches.
    if (editor.tool === "place") return placeTurns() ? ["placing", "placing-turns"] : ["placing"];
    if (editor.tool === "wire") return ["drawing-wire"];
    if (editor.tool === "polygon") return ["drawing-polygon"];
    if (!at || g) return [];
    // A plant view's break words, outside its box (v0.8 E236: a double-click follows them).
    if (bench === "draft" && page.elements.some((el) => breakWordsAt(el, at))) return ["plant", "break-words"];
    // A row of a Contents table (v0.9 E858): what a double-click there does comes before what a part's keys do.
    if (contentsAt(at)) return ["contents"];
    // What's under the pointer by its body, not its texts' box, so a coil reads as a coil beside its table.
    const hit = hitBody(at) ?? hitElement(at);
    if (hit)
      return hit.symbol === "coil"
        ? ["coil"]
        : isBar(hit)
          ? ["rail"]
          : hit.symbol === "terminal"
            ? ["terminal"]
            : hit.symbol === "plant-view"
              ? ["plant"]
              : hit.symbol === "link"
                ? ["part", "link"]
                : isSlave(hit)
                  ? ["part", "contact"]
                  : ["part"];
    return hitWire(at) ? ["wire"] : [];
  });
  /** Does the part being placed take R (v0.8 E236): it turns, or it's an earth block, which R switches. */
  function placeTurns(): boolean {
    const s = editor.placeSymbol;
    return !!s && s !== "plant-view" && (s === "connector-block" || canRotate({ symbol: s }));
  }
  let wrapEl: HTMLDivElement | undefined = $state();
  function hitBody(pt: Vec): Element | null {
    for (let i = page.elements.length - 1; i >= 0; i--) {
      const el = page.elements[i]!;
      if (el.symbol === "junction" || benchOf(el) !== bench) continue;
      const g = geoms.get(el.id);
      if (g && pointInRect([pt[0] - el.pos[0], pt[1] - el.pos[1]], g.body, 0.3)) return el;
    }
    return null;
  }
  const hintRows = $derived(hintContext.length ? keysFor(hintBench, hintContext) : []);
  /** What the hints are about (v0.8 E289): the tool in use, or what the pointer is over, named as the bar starts. */
  const hintTitle = $derived.by((): string => {
    if (!isActive || !hintRows.length) return "";
    const g = gesture;
    const named = (el: Element) => [getSymbol(el.symbol)?.name ?? el.symbol, el.tag].filter(Boolean).join(" ");
    const row = () => { const listed = pointer && contentsAt(pointer); return listed ? `Sheet ${listed.number}` : ""; };
    if (page.ga) {
      if (g?.kind === "gadrag") return "Moving";
      if (g?.kind === "stripslide") return g.to ? (g.to.fits ? `Onto ${g.to.name}` : `${g.strip} doesn't fit on ${g.to.name}: let go and it stays`) : g.off ? "Off its rail: let go to take it off" : "Sliding it along its rail";
      if (editor.gaPlace) return "Placing";
      if (editor.tool === "ga-dim") return "A dimension";
      const it = pointer ? hitGa(pointer) : null;
      const sp = pointer ? hitStrip(pointer, it) : null;
      if (sp) return `Strip ${sp.rs.strip}`;
      return it ? (isGeneric(it) ? "A generic part" : ({ rail: "DIN rail", trunking: "Trunking", device: "A device", label: "A label plate", dim: "A dimension", detail: "A detail", frame: "A detail frame", earthbar: "An earth bar", assembly: "A pan assembly" } as const)[it.kind]) : row();
    }
    if (g?.kind === "drag") return "Moving";
    if (g?.kind === "wireend") return "A wire's end";
    if (g?.kind === "labelblock" || g?.kind === "ratingblock" || g?.kind === "endname" || g?.kind === "table") return "A label";
    if (g?.kind === "railcode") return "A rail's colour code";
    if (g?.kind === "wiretext") return "A wire's text";
    if (editor.tool === "place" && editor.placeSymbol) return `Placing ${getSymbol(editor.placeSymbol)?.name ?? editor.placeSymbol}`;
    if (editor.tool === "wire") return "Drawing a wire";
    if (editor.tool === "shot") return "Draw a box for the picture";
    if (editor.tool === "polygon") return "Drawing a polygon";
    if (!pointer) return "";
    const hit = (sim ? (hitElement(pointer) ?? doorPartAt(pointer)) : (hitBody(pointer) ?? hitElement(pointer))) ?? null;
    return row() || (hit ? named(hit) : hitWire(pointer) ? "A wire" : "");
  });
  /** Where the pointer is (v0.8 E289): sheet-column on a schematic (*2-30*), millimetres on a layout. */
  const pointerPlace = $derived.by((): string => {
    if (!pointer) return "";
    if (page.ga && frame) {
      const mm = sheetToGa(frame, pointer);
      return `${Math.round(mm[0])}, ${Math.round(mm[1])} mm`;
    }
    return `${editor.pageIndex + 1}-${columnOf(pointer[0])}`;
  });
  // The bottom bar reads the active tile's canvas (v0.8 E289).
  $effect(() => {
    if (!isActive) return;
    editor.bar = {
      title: hintTitle,
      rows: hintRows.map((r) => ({ id: r.id, key: r.key, does: r.does, lit: lit(mods, r) })),
      place: pointerPlace,
      zoom: `${Math.round(((SHEET_MM.w + 10) / view.w) * 100)}%`,
    };
  });

  /** Alt as the pointer last moved: a device dropped with it goes where it's dropped (v0.8 E195). */
  let altHeld = false;
  function onPointerMove(e: PointerEvent) {
    altHeld = held(e, "layout-free");
    keepMods(e);
    pointer = toUnits(e);
    if (surfDrag) {
      surfDrag = { ...surfDrag, at: pointer };
      return;
    }
    const g = gesture;
    if (!g) return;
    if (g.kind === "pan") {
      const k = view.w / box.w;
      view = { ...view, x: g.start.x - (e.clientX - g.client[0]) * k, y: g.start.y - (e.clientY - g.client[1]) * k };
    } else if (g.kind === "drag") {
      // A Text dragged by itself moves freely, Ctrl snapping it to half units, as a label does (v0.8 E357).
      const texts = g.ids.length > 0 && g.ids.every((id) => page.elements.find((x) => x.id === id)?.symbol === "text");
      let d = texts ? labelDrag(held(e, "label-snap"), pointer, g.start) : snapVec([pointer[0] - g.start[0], pointer[1] - g.start[1]]);
      // Annotate places things freely: edges and centre lines snap to others' close by, a guide drawn (v0.8 E91).
      // Draft keeps its grid. Whole units, as a drag always moves.
      if (bench === "annotate" && guidesOn(e)) {
        const s = annotateSnap(g.ids, d);
        d = [d[0] + s.dx, d[1] + s.dy];
        g.guides = s.guides;
      } else g.guides = [];
      if (d[0] !== g.delta[0] || d[1] !== g.delta[1]) g.delta = d;
      // A wire's loose end (v0.9 E233): what its tip is on, or the pointer, it would join.
      const loose = looseEnd(g.ids);
      const over = loose && (d[0] || d[1]) ? (endTarget([loose.tip[0] + d[0], loose.tip[1] + d[1]], loose.seg, loose.end, 0.8) ?? endTarget(pointer, loose.seg, loose.end, 0.8)) : null;
      if (over || g.over) g.over = over;
    } else if (g.kind === "wireend") {
      const g1 = g;
      const seg = page.segments.find((s) => s.id === g1.seg);
      if (!g.moved && Math.hypot(pointer[0] - g.start[0], pointer[1] - g.start[1]) < 0.5) return;
      g.moved = true;
      g.over = seg ? endTarget(pointer, seg, g.end) : null;
      g.at = g.over?.at ?? clampToArea(snapVec(pointer));
    } else if (g.kind === "leg") {
      const d = snapVec([pointer[0] - g.start[0], pointer[1] - g.start[1]]);
      // The leg that lands on a rail takes its landing along it (E750); any other keeps the wire on both its ends.
      const seg = page.segments.find((s) => s.id === (g as { seg: string }).seg);
      const tap = seg && railTap(page, seg);
      const lands = tap && g.leg === (tap.end === "to" ? g.original.length - 2 : 0);
      g.points = lands ? dragTapLeg(g.original, tap.end === "to", d) : dragLeg(g.original, g.leg, d);
      g.tap = !!lands;
    } else if (g.kind === "band") {
      g.cur = pointer;
    } else if (g.kind === "secnew") {
      g.cur = snapVec(pointer);
    } else if (g.kind === "secmove" || g.kind === "secsize" || g.kind === "cloudmove" || g.kind === "cloudsize") {
      g.delta = snapVec([pointer[0] - g.start[0], pointer[1] - g.start[1]]);
    } else if (g.kind === "gadrag" || g.kind === "gasize") {
      if (!frame) return;
      const mm = g.through ? toSourceMm(g.through, sheetToGa(frame, pointer)) : sheetToGa(frame, pointer);
      // 5 mm steps, 1 mm with Ctrl (v0.8 E206; it was Shift).
      g.delta = [snapMm(mm[0] - g.start[0], held(e, "layout-fine")), snapMm(mm[1] - g.start[1], held(e, "layout-fine"))];
      // From the door's inside (v0.9 E12): a front's part moves the other way across, as seen from behind.
      if (g.kind === "gadrag" && g.mirror) {
        g.delta = [-g.delta[0], g.delta[1]];
        g.guides = [];
        g.gaps = false;
        return;
      }
      // Layout: the selection's edges and centre lines snap to other items' close by, a guide drawn (v0.8 E91).
      if (g.kind === "gadrag" && guidesOn(e)) {
        const s = layoutSnap(g.ids, g.delta, g.through);
        g.delta = [g.delta[0] + s.dx, g.delta[1] + s.dy];
        g.guides = s.guides;
      } else if (g.kind === "gadrag") g.guides = [];
      // Distances to what's about, with the guides (v0.8 E198).
      if (g.kind === "gadrag") g.gaps = guidesOn(e);
      // A rail dragged alone is held midway between two runs (v0.8 E201), over any guide.
      if (g.kind === "gadrag" && !g.through && g.ids.length === 1 && !held(e, "layout-free")) {
        const it = (page.gaItems ?? []).find((i) => i.id === g.ids[0] && i.kind === "rail");
        const m = it ? railMidway(page, { x: it.x + g.delta[0], y: it.y + g.delta[1], w: it.w, h: it.h, ...(it.upright ? { upright: true as const } : {}) }, layoutArea(), mmReach(), [it.id]) : null;
        if (m) {
          g.delta = m.axis === "x" ? [g.delta[0] + m.d, g.delta[1]] : [g.delta[0], g.delta[1] + m.d];
          g.guides = [];
        }
      }
      // It can't be lost off the sheet (v0.8 E186): a drag stops at the drawing area, as a part's does in Draft.
      if (g.kind === "gadrag" && !g.through) {
        const moving = (page.gaItems ?? []).filter((i) => g.ids.includes(i.id) && !i.dim);
        const rs = moving.flatMap((i) => gaRect({ ...i, x: i.x + g.delta[0], y: i.y + g.delta[1] }) ?? []);
        if (rs.length) {
          const k = Math.abs(sheetToGa(frame, [1, 0])[0] - sheetToGa(frame, [0, 0])[0]);
          const x0 = Math.min(...rs.map((r) => r.x));
          const y0 = Math.min(...rs.map((r) => r.y));
          const x1 = Math.max(...rs.map((r) => r.x + r.w));
          const y1 = Math.max(...rs.map((r) => r.y + r.h));
          // On the panel's canvas (v0.9 E12) there's no sheet: it stops at its surface's own paper.
          const b = dragBounds();
          const fx = x0 < b.x0 ? b.x0 - x0 : x1 > b.x1 ? b.x1 - x1 : 0;
          const fy = y0 < b.y0 ? b.y0 - y0 : y1 > b.y1 ? b.y1 - y1 : 0;
          if (fx || fy) g.delta = [g.delta[0] + Math.round(fx * k * 2) / 2, g.delta[1] + Math.round(fy * k * 2) / 2];
        }
      }
    } else if (g.kind === "stripslide") {
      // Along its rail (v0.9 E410), 5 mm steps, 1 mm with Ctrl, as a part's drag; kept on the rail. Its body over another
      // rail (v0.9 E461), its surface's or another's on the canvas (v0.9 E546), it goes onto that one, where it fits; well
      // clear of any rail it comes off. Its own line is read, where its body is drawn, not the pointer (v0.9 E546).
      if (!frame) return;
      const mm = sheetToGa(frame, pointer);
      const fine = held(e, "layout-fine");
      const own = (page.gaItems ?? []).find((i) => i.id === g.rail);
      const d = own ? stripDrop(g.rails, own, { along: g.grab, across: g.across }, g.w, mm, (v) => snapMm(v, fine)) : null;
      if (d && "onto" in d) {
        g.to = { page: d.onto.page, rail: d.onto.rail.id, at: d.at, name: d.onto.name, fits: d.fits };
        g.off = null;
      } else if (d) {
        g.to = null;
        g.off = [snapMm(mm[0] - g.start[0], fine), snapMm(mm[1] - g.start[1], fine)];
      } else {
        g.to = null;
        g.off = null;
        const d = snapMm(g.upright ? mm[1] - g.start[1] : mm[0] - g.start[0], fine);
        g.at = Math.round(Math.max(0, Math.min(g.max, g.at0 + d)) * 10) / 10;
      }
    } else if (g.kind === "ganew") {
      if (!frame) return;
      const mm = g.through ? toSourceMm(g.through, sheetToGa(frame, pointer)) : sheetToGa(frame, pointer);
      g.cur = [snapMm(mm[0], held(e, "layout-fine")), snapMm(mm[1], held(e, "layout-fine"))];
    } else if (g.kind === "point") {
      g.delta = snapVec([pointer[0] - g.start[0], pointer[1] - g.start[1]]);
    } else if (g.kind === "elsize") {
      let d = snapVec([pointer[0] - g.start[0], pointer[1] - g.start[1]]);
      // A label plate's corner goes along its own diagonal, to where the pointer's nearest it (v0.9 E926, ruled 17:09).
      if (g.plate) {
        const wide = shownWidth(g.size, [pointer[0] - g.start[0], pointer[1] - g.start[1]]);
        d = [wide - g.size[0], ((wide - g.size[0]) * g.size[1]) / g.size[0]];
      }
      // A picture keeps its shape (hold Shift to stretch it).
      if (g.keepShape && !held(e, "picture-stretch")) d = [d[0], Math.round(((g.size[0] + d[0]) * g.size[1]) / g.size[0]) - g.size[1]];
      g.delta = d;
    } else if (g.kind === "mark") {
      const el = page.elements.find((x) => x.id === g.id);
      if (el) {
        const lay = viewLayout(el);
        // Freely round the outline, and in half units with Ctrl, as every label (v0.8 E217's sweep).
        const at: Vec = [pointer[0] - el.pos[0], pointer[1] - el.pos[1]];
        g.t = nearestOnOutline(lay, held(e, "mark-snap") ? [Math.round(at[0] * 2) / 2, Math.round(at[1] * 2) / 2] : at);
      }
    } else if (g.kind === "labelblock" || g.kind === "ratingblock" || g.kind === "endname") {
      g.delta = labelDrag(held(e, "label-snap"), pointer, g.start);
    } else if (g.kind === "railcode") {
      // Along the rail and nowhere else, freely, and in half units with Ctrl, as every label (v0.8 E217, turning round
      // E155's halves and quarters).
      const d = (pointer[0] - g.start[0]) * g.dir[0] + (pointer[1] - g.start[1]) * g.dir[1];
      g.along = held(e, "rail-code-snap") ? Math.round(d * 2) / 2 : Math.round(d * 100) / 100;
    } else if (g.kind === "wiretext") {
      // Freely along its wire, and in half units along it with Ctrl (v0.8 E217).
      const seg = page.segments.find((x) => x.id === g.seg);
      if (seg) g.f = snapAlong(routeOf(page, seg), fractionAlong(routeOf(page, seg), pointer), held(e, "wire-text-snap"));
    } else if (g.kind === "table") {
      // As a label is (v0.8 E42); nothing moves until its coil is selected (E46).
      if (Math.hypot(pointer[0] - g.start[0], pointer[1] - g.start[1]) > 0.3) g.moved = true;
      if (g.movable) g.delta = labelDrag(held(e, "label-snap"), pointer, g.start);
    } else if (g.kind === "boundary") {
      g.y = Math.round(Math.max(0, Math.min(AREA_UNITS.h, pointer[1])));
    }
  }

  /**
   * Simulate on a door (v0.8 E223): each door device whose schematic part is worked in Simulate (a push button, a
   * selector, an isolator's handle, an emergency stop), where it's drawn on the panel's canvas: every surface's it
   * shows, whichever is worked on (v0.9 E115), and nowhere else (v0.9 E205). A click on one is a click on its part: the
   * door has no logic of its own.
   */
  const doorInputs = $derived.by((): { el: Element; r: { x: number; y: number; w: number; h: number } }[] => {
    if (!sim || !page.ga) return [];
    const out: { el: Element; r: { x: number; y: number; w: number; h: number } }[] = [];
    const take = (it: GaItem, r: { x: number; y: number; w: number; h: number } | null) => {
      const dp = it.kind === "device" ? doorDevicePart(editor.project, it) : null;
      if (dp && r && dp.kind !== "lamp" && sim!.isInput(dp.el.id)) out.push({ el: dp.el, r });
    };
    const els = new Map(editor.project.pages.flatMap((p) => p.elements.map((e) => [e.id, e] as const)));
    const surface = (pg: Page, at: (it: GaItem) => { x: number; y: number; w: number; h: number } | null) => {
      if (pg.ga!.view === "door-front") for (const it of pg.gaItems ?? []) take(it, at(it));
      // On a backplate, inside the door or on a wall (v0.9 E11): a breaker, a fuse, an isolator, a coil's flag, clicked as
      // on the schematic.
      else if (pg.ga!.view !== "detail")
        for (const it of pg.gaItems ?? []) {
          if (it.kind !== "device" || it.part || it.refs?.length !== 1) continue;
          const el = els.get(it.refs[0]!);
          const r = at(it);
          if (el && r && (sim!.isInput(el.id) || sim!.isFlaggable(el.id) || sim!.pushCoil(el.id))) out.push({ el, r });
        }
    };
    surface(page, gaRect);
    for (const s of picture ?? []) if (s.page.id !== page.id && s.page.ga) surface(s.page, (it) => partBox(s, it));
    return out;
  });
  /** Whether what operates is shown on (SM-1): a selector in any position but OFF (v0.9 E114); a coil or poles, flagged by hand. */
  const shownOn = (el: Element): boolean =>
    !!sim && (!sim.isInput(el.id) ? !!sim.flagOf(sim.pushCoil(el.id) ?? el.id) : el.symbol === "selector" ? selectorOn(el, sim.value(el.id)) : sim.value(el.id) === 1);
  /** The schematic part a door device under the pointer works, in Simulate (v0.8 E223). */
  const doorPartAt = (pt: Vec): Element | null => doorInputs.find((d) => pointInRect(pt, d.r, 0))?.el ?? null;

  /** The simulator input under the pointer on an element: the element, or a plant view's clicked output. */
  function simInputAt(el: Element, pt: Vec): string | null {
    if (!sim) return null;
    if (sim.isInput(el.id)) return el.id;
    if (el.symbol !== "plant-view") return null;
    const item = editor.project.plant.find((p) => p.id === el.params.plant);
    const g = geoms.get(el.id);
    if (!item || !g) return null;
    // The clicked output whose pins are nearest.
    let best: { ref: string; d: number } | null = null;
    for (const t of g.terminals) {
      const p = item.points?.find((x) => x.pins.includes(t.name));
      if (!p) continue;
      const ref = pointRef(item.id, p.name);
      if (!sim.isInput(ref)) continue;
      const d = Math.hypot(pt[0] - el.pos[0] - t.at[0], pt[1] - el.pos[1] - t.at[1]);
      if (!best || d < best.d) best = { ref, d };
    }
    return best && best.d < 6 ? best.ref : null;
  }

  /** The terminals crossed out on this sheet (v0.9 E232), each saying on hover what it isn't on any more. */
  const goneBoxes = $derived(
    page.elements.flatMap((el) => {
      const gone = goneOn(el);
      if (!gone.length) return [];
      const lay = viewLayout(el);
      const [dx, dy] = [el.pos[0], el.pos[1]];
      return lay.terms
        .filter((t) => gone.includes(t.id))
        .map((t) => {
          const b = terminalBox(lay, t, el.params.phide === true && !!t.pinId);
          return { key: `${el.id}:${t.id}`, r: { x: dx + b.x, y: dy + b.y, w: b.w, h: b.h }, text: goneText(editor.project, el, t.id) };
        });
    }),
  );

  /**
   * Simulate: a plant view's terminal boxes coloured by state (controller.md §6):
   * filled in blue while it's on (v0.9 E866: green or red for what was expected of it went with expectations).
   */
  const simPins = $derived.by(() => {
    if (!sim) return [];
    void sim.state;
    const out: { key: string; x: number; y: number; w: number; h: number; on: boolean; clicked: boolean; dead: string | null }[] = [];
    for (const el of page.elements) {
      if (el.symbol !== "plant-view") continue;
      const item = editor.project.plant.find((p) => p.id === el.params.plant);
      const g = geoms.get(el.id);
      if (!item || !g) continue;
      // What does nothing in Simulate, crossed out with why (v0.8 E98).
      const dead = deadPins(item);
      // How deep a terminal's boxes are, into the view from its edge (v0.7 E4).
      const lay = viewLayout(el);
      for (const t of g.terminals) {
        const p = item.points?.find((x) => x.pins.includes(t.name));
        if (!p) continue;
        const ref = pointRef(item.id, p.name);
        const carries = carryingPins(p).includes(t.name);
        // The box runs inwards from the terminal, against the way its wire leaves.
        const inward: Vec = t.dir === "up" ? [0, 1] : t.dir === "down" ? [0, -1] : t.dir === "left" ? [1, 0] : [-1, 0];
        const termH = inward[0] ? lay.rowW : lay.rowH;
        const cx = el.pos[0] + t.at[0] + (inward[0] * termH) / 2;
        const cy = el.pos[1] + t.at[1] + (inward[1] * termH) / 2;
        // The whole box (v0.6 E17): its width across, its height along.
        const w = inward[0] ? termH : PLANT.box;
        const h = inward[1] ? termH : PLANT.box;
        out.push({
          key: `${el.id}:${t.name}`,
          x: cx - w / 2,
          y: cy - h / 2,
          w,
          h,
          // Only the terminals that carry the point fill (v0.6 E27): one with no role, or Earth, does nothing.
          on: carries && sim.isOn(ref),
          clicked: sim.isInput(ref),
          dead: dead.get(t.name) ?? null,
        });
      }
    }
    return out;
  });

  /** What a *never on while* is about, and what it's asked against, where that's come true (v0.9 E866): ringed red. */
  const simNever = $derived(sim ? new Set(happened(editor.project, sim.circuit, sim.state).flatMap((n) => [n.ref, ...n.while.map((w) => w.ref)]).flatMap((ref) => partsFor(editor.project, ref))) : new Set<string>());
  let heldButton: string | null = null;
  /** A contactor held in at its poles while the mouse is down (v0.8 E119). */
  let heldPush: string | null = null;

  function onPointerUp() {
    if (surfDrag) {
      // A surface let go (v0.9 E12): placed there, to the whole mm; one move undone in one.
      const d = surfDrag;
      surfDrag = null;
      const s = picture?.find((q) => q.page.id === d.id);
      if (s && page.ga && (d.at[0] !== d.from[0] || d.at[1] !== d.from[1])) {
        const k = UNIT_MM * page.ga.scale;
        editor.apply((p) => placeSurface(p, d.id, s.x + (d.at[0] - d.from[0]) * k, s.y + (d.at[1] - d.from[1]) * k));
      }
      return;
    }
    if (heldButton && sim) {
      sim.hold(heldButton, false);
      heldButton = null;
    }
    if (heldPush && sim) {
      sim.push(heldPush, false);
      heldPush = null;
    }
    const g = gesture;
    // Read while the gesture's still on: a rail held midway (v0.8 E201), for where it goes and its toast (E209).
    const midNow = railMid;
    gesture = null;
    if (!g) return;
    // A picked part pressed with Shift or Ctrl (v0.8 E237): taken out now, on release, as it wasn't dragged.
    if ((g.kind === "drag" || g.kind === "gadrag" || g.kind === "leg") && g.drop) {
      const moved = g.kind === "leg" ? JSON.stringify(g.points) !== JSON.stringify(g.original) : !!(g.delta[0] || g.delta[1]);
      if (!moved) {
        const d = g.drop;
        editor.selection = editor.selection.filter((x) => x !== d);
        return;
      }
    }
    if (g.kind === "labelblock") {
      if (g.delta[0] || g.delta[1]) editor.apply((p) => updateElement(p, editor.pageId, g.id, { labelAt: [g.from[0] + g.delta[0], g.from[1] + g.delta[1]] }));
      return;
    }
    if (g.kind === "ratingblock") {
      const at: Vec = [g.from[0] + g.delta[0], g.from[1] + g.delta[1]];
      if (g.delta[0] || g.delta[1]) editor.apply((p) => updateElement(p, editor.pageId, g.id, g.tag ? { tagAt: at } : { ratingAt: at }));
      return;
    }
    if (g.kind === "mark") {
      const { id, t } = g;
      editor.apply((p) => setViewMarkAt(p, editor.pageId, id, t));
      return;
    }
    if (g.kind === "endname") {
      if (g.delta[0] || g.delta[1]) editor.apply((p) => updateElement(p, editor.pageId, g.id, { nameAt: { end: g.end, at: [g.from[0] + g.delta[0], g.from[1] + g.delta[1]] } }));
      return;
    }
    if (g.kind === "railcode") {
      if (g.along) editor.apply((p) => updateElement(p, editor.pageId, g.id, { codeAt: { end: g.end, at: g.from + g.along } }));
      return;
    }
    if (g.kind === "wiretext") {
      editor.apply((p) => (g.part === "colour" ? setWireColourAt : setWireLabelAt)(p, editor.pageId, g.seg, g.f));
      return;
    }
    if (g.kind === "wireend") {
      const seg = page.segments.find((s) => s.id === g.seg);
      if (!seg) return;
      // Pressed and let go: what's under the square is picked, as it would be without it.
      if (!g.moved) {
        const under = hitElement(g.start);
        if (under) editor.selection = [under.id];
        return;
      }
      const on = g.over ? null : hitElement(g.at);
      if (on && on.id !== seg[g.end][0]) return editor.flash(goneBoxes.find((b) => pointInRect(g.at, b.r, 0.3))?.text ?? "Drop it on a terminal, a wire or bare paper");
      const loose = page.elements.find((x) => x.id === seg[g.end][0] && x.symbol === "link");
      // Linked with another sheet's end (v0.9 E233): joining it would break the pair, so it moves and says so.
      if (g.over && loose?.links.length) editor.flash(PAIRED);
      const to: WireEnd = g.over && !loose?.links.length ? g.over.end : { free: g.at };
      // Back where it was: nothing done, and no undo step.
      const [was, term] = seg[g.end];
      if ("terminal" in to && to.terminal[0] === was && to.terminal[1] === term) return;
      editor.apply((p) => (moveWireEnd(p, editor.pageId, g.seg, g.end, to), keepLanding(p, editor.pageId, g.seg)));
      return;
    }
    if (g.kind === "drag" && g.over && (g.delta[0] || g.delta[1])) {
      const loose = looseEnd(g.ids);
      const to = g.over.end;
      if (loose && !loose.link.links.length) {
        if (editor.apply((p) => moveWireEnd(p, editor.pageId, loose.seg.id, loose.end, to))) editor.selection = [loose.seg.id];
        return;
      }
      if (loose) editor.flash(PAIRED);
    }
    if (g.kind === "drag" && (g.delta[0] || g.delta[1])) {
      const cutting = movedCut(g.ids, g.delta);
      editor.apply((p) => {
        moveElements(p, editor.pageId, g.ids, g.delta);
        // Moved onto a wire with none of its terminals wired, it's cut into it (v0.9 E393), as one undo with its move.
        if (cutting) {
          const pg = p.pages.find((x) => x.id === editor.pageId)!;
          const cut = cutFor(pg, pg.elements.find((x) => x.id === g.ids[0]));
          if (cut) cutIntoWire(p, editor.pageId, g.ids[0]!, cut);
        }
      });
    } else if (g.kind === "leg") {
      const pts = simplifyRoute(g.points);
      if (JSON.stringify(pts) !== JSON.stringify(simplifyRoute(g.original))) {
        editor.apply((p) => (g.tap ? setTapRoute : setManualRoute)(p, editor.pageId, g.seg, pts));
      }
    } else if (g.kind === "secnew" && g.shot) {
      // A picture of the 3D view in the box drawn (v0.9 E159), as large as it goes.
      const r = bandRect(g.start, g.cur);
      const held = editor.shot;
      if (r.w < 4 || r.h < 4 || !held) return;
      let id = "";
      editor.apply((p) => void (id = placeShot(p, editor.pageId, held.asset, held.shot, r).id));
      editor.shot = null;
      editor.tool = "select";
      if (id) editor.selection = [id];
      held.placed?.();
    } else if (g.kind === "secnew" && g.cloud) {
      const r = bandRect(g.start, g.cur);
      if (r.w < 2 || r.h < 2) return;
      editor.apply((p) => addCloud(p, editor.pageId, [r.x, r.y, r.w, r.h]));
      editor.tool = "select";
    } else if (g.kind === "secnew") {
      const r = bandRect(g.start, g.cur);
      if (r.w < 4 || r.h < 4) return;
      let id = "";
      editor.apply((p) => {
        id = addSection(p, editor.pageId, "", [r.x, r.y, r.w, r.h]).id;
      });
      editor.tool = "select";
      if (id) editor.selection = [id];
    } else if ((g.kind === "secmove" || g.kind === "secsize") && (g.delta[0] || g.delta[1])) {
      const rect = sectionPreview(g);
      editor.apply((p) => updateSection(p, editor.pageId, g.id, { rect }));
    } else if (g.kind === "stripslide" && g.to) {
      // Dropped on another rail (v0.9 E461): moved there with its blocks, one edit, picked there; on another surface's
      // (v0.9 E546), that surface worked on in place. Where it doesn't fit, it stays where it was, the op saying why.
      const to = g.to;
      const there = to.page !== editor.pageId ? picture?.find((s) => s.page.id === to.page) : undefined;
      if (editor.apply((p) => void moveStripToRail(p, editor.pageId, g.rail, g.strip, to.rail, to.at, to.page))) {
        if (there) workOn(there);
        editor.selection = [`strip:${to.rail}:${g.strip}`];
      }
    } else if (g.kind === "stripslide" && g.off) {
      // Dropped clear of any rail (v0.9 E461): off, unplaced, its blocks kept till it's laid again, one edit.
      const strip = g.strip;
      if (editor.apply((p) => takeStripOff(p, editor.pageId, g.rail, strip))) {
        editor.selection = [];
        editor.flash(`${strip} is off its rail, its blocks kept: lay it on a rail again from Terminals…`);
      }
    } else if (g.kind === "stripslide" && g.at !== g.at0) {
      // Slid along its rail (v0.9 E410): one edit, as typing *Starts at* is; the Terminals window follows.
      const to = g.at;
      editor.apply((p) => slideStrip(p, editor.pageId, g.rail, g.strip, to));
    } else if (g.kind === "gadrag" && (g.delta[0] || g.delta[1])) {
      const moved = gaPreview;
      const pid = g.pageId ?? editor.pageId;
      const onPg = editor.project.pages.find((x) => x.id === pid);
      const one = g.ids.length === 1 ? onPg?.gaItems?.find((i) => i.id === g.ids[0] && i.kind === "device") : undefined;
      // A lone device dropped on a rail goes against its neighbour or between two (v0.8 E195); lifted out of a row, the
      // gap it leaves is offered to close up.
      const gap = one && onPg && !g.through ? rowGap(onPg, one) : null;
      const was = one ? { x: one.x, y: one.y } : null;
      const before = devicesAt(pid);
      // What goes with a rail or a pan assembly dragged (v0.9 E153): moved, not pushed.
      const went = onPg && !altHeld ? withRailKit(onPg, g.ids, editor.project) : g.ids;
      const ok = editor.apply((p) => {
        if (one && !g.through) {
          const to = moved?.get(one.id);
          dropGaDevice(p, pid, one.id, { x: one.x + g.delta[0], y: to?.y ?? one.y + g.delta[1] }, { free: altHeld });
          return;
        }
        moveGaItems(p, pid, g.ids, g.delta, { alone: altHeld });
        // Keep a device's snap onto a rail.
        if (g.ids.length === 1 && moved?.get(g.ids[0]!)) updateGaItem(p, pid, g.ids[0]!, { y: moved.get(g.ids[0]!)!.y });
      });
      const now = one ? editor.project.pages.find((x) => x.id === pid)?.gaItems?.find((i) => i.id === one.id) : undefined;
      // What moved by itself is said (v0.8 E209): parts pushed along the rail, a rail held midway.
      const pushed = ok ? pushedLine(pid, before, went) : null;
      if (pushed) editor.flash(pushed);
      else if (ok && midNow && g.ids.length === 1) editor.flash(midwayLine(midNow.m.gap, midNow.m.pair));
      if (ok && gap && now && was && (Math.abs(now.x - was.x) > 0.6 || Math.abs(now.y - was.y) > 0.6)) offerCloseUp(pid, gap);
    } else if (g.kind === "gasize" && g.fromStart && g.at0 && (g.delta[0] || g.delta[1])) {
      const it = (page.gaItems ?? []).find((x) => x.id === g.id);
      if (it) {
        const n = startSized(it, g.size, g.at0, g.delta);
        editor.apply((p) => updateGaItem(p, g.pageId ?? editor.pageId, g.id, it.upright ? { y: n.y, h: n.h } : { x: n.x, w: n.w }));
      }
    } else if (g.kind === "gasize" && (g.delta[0] || g.delta[1])) {
      const w = Math.max(5, g.size[0] + g.delta[0]);
      const h = Math.max(5, g.size[1] + g.delta[1]);
      editor.apply((p) => updateGaItem(p, g.pageId ?? editor.pageId, g.id, { w, h }));
    } else if (g.kind === "ganew" && g.what === "detail") {
      // A detail: the dashed box as dragged, lettered (design-v0.3 §6). A click on an item makes one round it, 5 mm
      // clear each side (v0.8 E185); a click on bare sheet makes none.
      let title = "";
      let around = "";
      let x = Math.min(g.start[0], g.cur[0]);
      let y = Math.min(g.start[1], g.cur[1]);
      let w = Math.max(10, Math.abs(g.cur[0] - g.start[0]));
      let h = Math.max(10, Math.abs(g.cur[1] - g.start[1]));
      if (Math.abs(g.cur[0] - g.start[0]) < 2 && Math.abs(g.cur[1] - g.start[1]) < 2) {
        const on = hitGa(pointer ?? [0, 0]);
        const r = on && detailAround(editor.project, page, on);
        if (!r) {
          editor.flash("Drag to draw a detail, or click on an item to make one round it");
          return;
        }
        ({ x, y, w, h } = r);
        // Round a label plate, titled with its tag (v0.8 E4): *A · LP2*.
        if (on.kind === "label") title = plateTag(on);
        around = on.id;
      }
      let id = "";
      // Made on an item, it's the item's (v0.8 E376): it follows it as it moves or changes size.
      editor.apply((p) => (id = addGaItem(p, editor.pageId, { kind: "detail", x, y, w, h, text: title, ...(around ? { around } : {}) }).id));
      if (id) {
        editor.selection = [id];
        editor.tool = "select";
      }
    } else if (g.kind === "ganew") {
      const what = g.what as "rail" | "trunking";
      const x = Math.min(g.start[0], g.cur[0]);
      const y = Math.min(g.start[1], g.cur[1]);
      const dx = Math.abs(g.cur[0] - g.start[0]);
      const dy = Math.abs(g.cur[1] - g.start[1]);
      // A rail is 35 mm across; trunking the width last used (v0.8 E190), its drag its length.
      const horizontal = dx >= dy;
      const across = what === "rail" ? 35 : editor.trunkingWidth;
      const len = Math.max(20, horizontal ? dx : dy);
      let id = "";
      const onPage = g.through?.page.id ?? editor.pageId;
      // Held midway between two runs (v0.8 E201).
      const mid = what === "rail" ? midNow?.m : null;
      const made = editor.apply((p) => {
        id = addGaItem(p, onPage, {
          kind: what,
          x: (horizontal ? x : (what === "rail" ? x : g.start[0]) - across / 2) + (mid?.axis === "x" ? mid.d : 0),
          y: (horizontal ? (what === "rail" ? y : g.start[1]) - across / 2 : y) + (mid?.axis === "y" ? mid.d : 0),
          w: horizontal ? len : across,
          h: horizontal ? across : len,
          // Its way as it was drawn (v0.8 E286), said either way, so a short level rail isn't taken for an upright one.
          upright: horizontal ? undefined : true,
        }).id;
      });
      if (id) editor.selection = [id];
      // Said, as anything that moves by itself is (v0.8 E209).
      if (made && mid) editor.flash(midwayLine(mid.gap, mid.pair));
    } else if (g.kind === "point" && (g.delta[0] || g.delta[1])) {
      const pts = pointPreview(g);
      editor.apply((p) => setPartPoints(p, editor.pageId, g.id, pts));
    } else if (g.kind === "elsize" && (g.delta[0] || g.delta[1])) {
      const w = Math.max(2, g.size[0] + g.delta[0]);
      const h = Math.max(2, g.size[1] + g.delta[1]);
      editor.apply((p) => updateElement(p, editor.pageId, g.id, { params: g.plate ? { w } : { w, h } }));
    } else if ((g.kind === "cloudmove" || g.kind === "cloudsize") && (g.delta[0] || g.delta[1])) {
      const rect = sectionPreview({ ...g, kind: g.kind === "cloudsize" ? "secsize" : "secmove" });
      editor.apply((p) => updateCloud(p, g.id, { rect }));
    } else if (g.kind === "table") {
      const done = tableRelease(g);
      if (done === "move") {
        // Kept to the hundredth, as a label's place is (v0.8 E37, E42).
        const at: Vec = [Math.round((g.at[0] + g.delta[0]) * 100) / 100, Math.round((g.at[1] + g.delta[1]) * 100) / 100];
        editor.apply((p) => updateElement(p, editor.pageId, g.coil, { params: { xrefDx: at[0], xrefDy: at[1] } }));
      } else if (done === "go") {
        // A click on a row goes to its contact (v0.9 E362); a spare pole's row (v0.8 E154) has none to go to.
        goToRow(g.coil, g.row);
      }
    } else if (g.kind === "boundary" && g.y !== page.boundaryY) {
      const y = g.y;
      editor.apply((p) => setBoundary(p, editor.pageId, y));
    } else if (g.kind === "band" && g.ga) {
      // Layout's box (v0.8 E182): only what's wholly inside it, so a rail or the trunking it's drawn across isn't
      // caught with the parts on it. A Shift and click on a part adds or takes away that part.
      const r = bandRect(g.start, g.cur);
      if (r.w < 0.2 && r.h < 0.2) {
        if (g.hit) editor.selection = selected.has(g.hit) ? editor.selection.filter((x) => x !== g.hit) : [...editor.selection, g.hit];
        return;
      }
      const inside = (q: { x: number; y: number; w: number; h: number } | null) => !!q && q.x >= r.x && q.y >= r.y && q.x + q.w <= r.x + r.w && q.y + q.h <= r.y + r.h;
      const hits: GaItem[] = (page.gaItems ?? []).filter((it) => inside(gaRect(it)));
      editor.selection = g.add ? [...new Set([...editor.selection, ...hits.map((x) => x.id)])] : hits.map((x) => x.id);
      editor.boxPicked = [...editor.selection];
    } else if (g.kind === "band") {
      const r = bandRect(g.start, g.cur);
      if (r.w < 0.2 && r.h < 0.2) return;
      const hitEls = page.elements
        .filter((el) => {
          if (el.symbol === "junction" || benchOf(el) !== bench) return false;
          const gm = geoms.get(el.id);
          return gm && rectsIntersect(r, offsetRect(gm.bbox, el.pos));
        })
        .map((el) => el.id);
      // Wires are boxed only when they lie wholly inside.
      const hitSegs = bench === "draft" ? page.segments.filter((s) => routeOf(page, s).every((p) => pointInRect(p, r))).map((s) => s.id) : [];
      const inside = (q: Rect4) => q[0] >= r.x && q[1] >= r.y && q[0] + q[2] <= r.x + r.w && q[1] + q[3] <= r.y + r.h;
      const hitBoxes =
        bench === "annotate"
          ? [...page.sections.filter((x) => inside(x.rect)).map((x) => x.id), ...clouds.filter((c) => inside(c.rect)).map((c) => c.id)]
          : [];
      const notes = [...hitEls, ...hitSegs, ...hitBoxes];
      // On a Layout sheet with no annotation in it, the views, details and dimensions wholly inside (v0.9 E119).
      const laid = !notes.length && editor.onLayoutSheet ? (page.gaItems ?? []).filter((i) => { const q = gaRect(i); return !!q && inside([q.x, q.y, q.w, q.h]); }).map((i) => i.id) : [];
      const hits = notes.length ? notes : laid;
      editor.selection = g.add ? [...new Set([...editor.selection, ...hits])] : hits;
      // Picked with a box: there's no first one to align to (design-v0.3 §5).
      editor.boxPicked = [...editor.selection];
    }
  }

  function pointPreview(g: { index: number; points: Vec[]; delta: Vec }): Vec[] {
    return g.points.map((q, i): Vec => (i === g.index ? clampToArea([q[0] + g.delta[0], q[1] + g.delta[1]]) : q));
  }
  /** An arrow or polygon while a corner is dragged: drawn from the moved corners. */
  const pointGhost = $derived.by((): Element | null => {
    const g = gesture as Gesture;
    if (g?.kind !== "point") return null;
    const el = page.elements.find((e) => e.id === g.id);
    if (!el) return null;
    const pts = pointPreview(g);
    const o = pts[0]!;
    return { ...el, id: "ghost", pos: o, params: { ...el.params, pts: formatPoints(pts.slice(1).map((q) => [q[0] - o[0], q[1] - o[1]])) } };
  });

  function bandRect(a: Vec, b: Vec) {
    return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), h: Math.abs(a[1] - b[1]) };
  }

  function sectionPreview(g: { kind: string; rect: Rect4; delta: Vec; edges?: string }): Rect4 {
    let [x, y, w, h] = g.rect;
    const [dx, dy] = g.delta;
    if (g.kind !== "secsize") return [x + dx, y + dy, w, h];
    const e = g.edges ?? "se";
    // Each dragged edge moves; the opposite edge stays put. Never smaller than 4 units.
    if (e.includes("w")) {
      const nx = Math.min(x + dx, x + w - 4);
      w += x - nx;
      x = nx;
    }
    if (e.includes("e")) w = Math.max(4, w + dx);
    if (e.includes("n")) {
      const ny = Math.min(y + dy, y + h - 4);
      h += y - ny;
      y = ny;
    }
    if (e.includes("s")) h = Math.max(4, h + dy);
    return [x, y, w, h];
  }

  /** A part from Draft's or Annotate's list being dragged over the sheet, to place where it's let go (v0.9 E76). */
  function takesPart(): { bench: "draft" | "annotate"; key: string; params?: Record<string, string> } | null {
    const d = hot.drag;
    if (!d || d.from !== "list" || (d.bench !== "draft" && d.bench !== "annotate") || d.bench !== editor.mode) return null;
    const it = paletteItems(d.bench).find((x) => x.key === d.key);
    return it && !it.tool && !it.opens && it.symbol ? { bench: d.bench, key: d.key, ...(d.params ? { params: d.params } : {}) } : null;
  }

  /** Where what's held goes: a network's block lines up under what it's wired to (`lineUp`); anything else is at the pointer. */
  const placeAt = (p: typeof editor.project, symbol: string, at: Vec): Vec => {
    const pg = symbol === "sitelan" || symbol === "run" ? p.pages.find((x) => x.id === editor.pageId) : undefined;
    return pg ? lineUp(p, pg, symbol, editor.placeParams, at) : at;
  };
  /** The part held, placed at `pt` (a click, or a part dropped from the list, v0.9 E76). */
  function placeHeld(pt: Vec, e: MouseEvent) {
    if (!editor.placeSymbol) return;
    const symbol = editor.placeSymbol;
    const params = { ...editor.placeParams };
    let id = "";
    editor.apply((p) => {
      const at = placeAt(p, symbol, clampToArea(snapVec(pt)));
      // A new isolator, breaker or contactor takes the poles last set for its function, 2 the first time (v0.8 E369,
      // v0.9 E602): placed with the settings its preview shows.
      if (symbol === "isolator" && params.poles === undefined) params.poles = placingParams(p, symbol, params).poles!;
      id =
        symbol === "plant-view"
          ? // Plant shows what of it isn't drawn (v0.8 E88, E112), and so does a module (v0.9 E227).
            placePlantView(p, editor.pageId, String(params.plant), at, undefined, editor.placePoints ?? undefined).id
          : symbol === "run"
            ? // A network's Networked Devices block (v0.8 E295, E299), placed once.
              placeSetBlock(p, editor.pageId, String(params.run), at).id
          : symbol === "sitelan"
            ? placeSite(p, editor.pageId, String(params.net), at).id
            : addElement(p, editor.pageId, symbol, at, { params, rot: editor.placeRot }).id;
      // Dropped on a wire with two of its terminals on its run, it's cut into it (v0.9 E393), as one undo with its
      // placing; with Alt, it's placed as before, the wire jogging out of its way.
      const pg = p.pages.find((x) => x.id === editor.pageId)!;
      const made = pg.elements.find((x) => x.id === id);
      const cut = !held(e, "place-uncut") ? cutFor(pg, made) : null;
      if (cut) cutIntoWire(p, editor.pageId, id, cut);
    });
    if (id) editor.selection = [id];
    // Place one, then back to Select (note 72), unless the setting says keep placing or
    // Alt is held: each Alt+click keeps the part for the next (A14, v0.8 E206; it was Ctrl). A plant view is always
    // placed once.
    if (symbol === "plant-view" || symbol === "run" || symbol === "sitelan" || (!settings.keepPlacing && !held(e, "keep-placing"))) {
      editor.tool = "select";
      editor.placeSymbol = null;
      editor.placeParams = {};
      // To draw's next one, where it's going one after another (E744).
      const next = id && symbol === "plant-view" ? editor.afterPlaced : null;
      editor.afterPlaced = null;
      next?.();
    }
  }

  /** Pictures dropped on the sheet go where they're dropped (Annotate workbench). */
  /** A view or a detail dragged from *Place views and details* (v0.9 E535), over a layout sheet. */
  const takesFrame = () => (editor.placeDrag && page.ga?.view === "detail" && !page.surface ? editor.placeDrag : null);
  async function onDrop(e: DragEvent) {
    if (live) return;
    if (!isActive) editor.activateTile(tile);
    // A row of *Place views and details* let go on a layout sheet (v0.9 E535): its frame there, as a click puts it.
    const fr = takesFrame();
    if (fr && frame) {
      e.preventDefault();
      editor.placeDrag = null;
      placeFrameAt(fr, sheetToGa(frame, toUnits(e)));
      return;
    }
    // A part dragged from Draft's or Annotate's list is placed where it's let go (v0.9 E76).
    const d = takesPart();
    if (d) {
      e.preventDefault();
      hot.drag = null;
      pickItem(editor, d.bench, d.key, { params: d.params });
      placeHeld(toUnits(e), e);
      return;
    }
    const files = [...(e.dataTransfer?.files ?? [])].filter((f) => f.type.startsWith("image/"));
    if (!files.length) return;
    e.preventDefault();
    const at = clampToArea(snapVec(toUnits(e)));
    await placePictures(files, at);
  }

  /** Put pictures on the sheet, top-left at `at`, and switch to Annotate where they're edited. */
  export async function placePictures(files: Blob[], at?: Vec): Promise<void> {
    const where = at ?? clampToArea(snapVec(pointer ?? [AREA_UNITS.w / 2 - 20, AREA_UNITS.h / 2 - 10]));
    const ids: string[] = [];
    for (const [i, f] of files.entries()) {
      let img;
      try {
        img = await readImage(f);
      } catch (err) {
        editor.flash((err as Error).message);
        continue;
      }
      editor.apply((p) => {
        const asset = addAsset(p, img);
        ids.push(addImage(p, editor.pageId, asset, [where[0] + i * 4, where[1] + i * 4]).id);
      });
    }
    if (ids.length) {
      editor.mode = "annotate";
      editor.tool = "select";
      editor.selection = ids;
      editor.flash(ids.length === 1 ? "Picture added. Drag its corner to size it." : `${ids.length} pictures added.`);
    }
  }

  function onDblClick(e: MouseEvent) {
    // A dimension is finished by the double-click's second press (gaPointerDown).
    if (editor.onLayout && editor.tool === "ga-dim") return;
    if (editor.tool === "polygon") {
      finishPolygon();
      return;
    }
    if (editor.tool !== "select") return;
    // A strip on its rail (v0.9 E410): opened in the Terminals window, on it.
    if (editor.onLayout && page.ga) {
      const sp = hitStrip(toUnits(e));
      if (sp) return editor.openStrips(page.id, sp.rail.id, sp.rs.strip);
    }
    // On the panel a double-click on a part opens its Properties (v0.9 E97), folded away or not.
    if (editor.onLayout && editor.selection.length) editor.propsAsk++;
    const pt = toUnits(e);
    // A plant view's words beside a section's break (v0.8 E120) follow them, as a link end is followed. They sit
    // outside the view's box, so they're looked for on every plant view first.
    for (const el of page.elements) {
      const words = breakWordsAt(el, pt);
      if (words) {
        editor.goTo(words);
        return;
      }
    }
    // A row of a Contents table: its sheet, in Draft and in Annotate alike (v0.9 E858).
    const listed = contentsAt(pt);
    if (listed) return editor.setPage(listed.id);
    // A coil's contact table: a single click went to its row's contact already (v0.9 E362).
    if (hitTable(pt)) return;
    const hit = hitElement(pt);
    if (!hit) return;
    const target = linkedTarget(editor.project, hit);
    if (target) editor.goTo(target);
  }
  /** The sheet a *Contents* table on this one has in the row at `pt` (v0.9 E858). */
  function contentsAt(pt: Vec): Page | undefined {
    const el = page.elements.find((e) => e.symbol === "contents" && contentsSheetAt(e, contentsRows(editor.project), pt) >= 0);
    return el && sheetsOf(editor.project)[contentsSheetAt(el, contentsRows(editor.project), pt)];
  }
  /** A row of a coil's contact table: its contact, gone to (v0.9 E362: on a click, as a link end goes to its partner). */
  function goToRow(coilId: string, rowNo: number) {
    const coil = page.elements.find((x) => x.id === coilId);
    const row = coil && rowNo >= 0 ? contactRows(editor.project, coil)[rowNo] : undefined;
    if (row?.id) editor.goTo(row.id);
  }
  /** The other section's view, where `pt` is on a plant view's words saying where it is (v0.8 E120). */
  function breakWordsAt(el: Element, pt: [number, number]): string | null {
    if (el.symbol !== "plant-view") return null;
    const away = otherSection(editor.project, el);
    // Or on a line under a piece's tag, saying where another of its pieces is (E743).
    const rest = away?.at ? [] : otherPieces(editor.project, el);
    if (!away?.at && !rest.some((x) => x.at)) return null;
    const g = geoms.get(el.id);
    const hit = g?.prims.find((x) => {
      if (x.t !== "text" || !x.breakWords) return false;
      const b = textBounds(x);
      return !!b && pt[0] >= el.pos[0] + b.x - 0.3 && pt[0] <= el.pos[0] + b.x + b.w + 0.3 && pt[1] >= el.pos[1] + b.y - 0.3 && pt[1] <= el.pos[1] + b.y + b.h + 0.3;
    });
    return hit?.t !== "text" ? null : (away?.at ?? rest[hit.piece ?? -1]?.at)?.el.id ?? null;
  }

  // Centre whatever we've jumped to (a part, a wire or a GA item), at the
  // current zoom, in the part of the canvas the browser doesn't cover. Only a
  // new jump (focusRequest) or the sheet appearing runs this: reading the view
  // here would pull you back to it every time you zoom or pan.
  $effect(() => {
    void editor.focusRequest;
    void page.id;
    const ready = sized;
    untrack(() => {
      const id = editor.highlight;
      if (!ready || !id || !svg || !isActive) return;
      if (framePicked()) return;
      if (editor.logic.lit?.at === id) return keepLit();
      const at = focusPoint(id);
      if (!at) return;
      const cx = AREA_MM.x + at[0] * UNIT_MM;
      const cy = AREA_MM.y + at[1] * UNIT_MM;
      const v = $state.snapshot(view);
      const mmPerPx = v.w / Math.max(1, box.w);
      const h = box.h * mmPerPx;
      const inset = covered() < box.w * 0.5 ? covered() : 0;
      // The middle of the uncovered area, in mm from the view's left edge.
      const midX = (inset + (box.w - inset) / 2) * mmPerPx;
      view = { ...v, x: cx - midX, y: cy - h / 2 };
    });
  });

  /**
   * On the panel, what was gone to brought into view with room round it (v0.9 E121): every part picked, on whichever
   * surface. A part is small on the whole canvas, so the view goes in to it, to a third of the canvas at most.
   */
  function framePicked(): boolean {
    if (!picture) return false;
    const boxes = picture.flatMap((s) => (s.page.gaItems ?? []).filter((i) => editor.selection.includes(i.id) && i.kind !== "dim").map((i) => partBox(s, i)));
    if (!boxes.length) return false;
    const x0 = Math.min(...boxes.map((b) => b.x));
    const y0 = Math.min(...boxes.map((b) => b.y));
    const w = Math.max(...boxes.map((b) => b.x + b.w)) - x0;
    const h = Math.max(...boxes.map((b) => b.y + b.h)) - y0;
    const pad = Math.max(w, h, mmToUnits(page.ga!, 120));
    fitBox({ x0: AREA_MM.x + (x0 - pad) * UNIT_MM, y0: AREA_MM.y + (y0 - pad) * UNIT_MM, x1: AREA_MM.x + (x0 + w + pad) * UNIT_MM, y1: AREA_MM.y + (y0 + h + pad) * UNIT_MM });
    return true;
  }
  /** Everything lit from the logic brought into sight (v0.9 E863), the sheet left as close as it is, or the whole sheet where it's more than that shows; in sight already, nothing moves. */
  function keepLit(): void {
    const pts = [...litHere.wires.flat(), ...litHere.parts.flatMap(({ el, g, bar }) => (bar ? [] : [[el.pos[0] + g.body.x, el.pos[1] + g.body.y], [el.pos[0] + g.body.x + g.body.w, el.pos[1] + g.body.y + g.body.h]] as [number, number][]))];
    if (!pts.length) return;
    const [xs, ys] = [pts.map((p) => AREA_MM.x + p[0] * UNIT_MM), pts.map((p) => AREA_MM.y + p[1] * UNIT_MM)];
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const v = $state.snapshot(view);
    const mmPerPx = v.w / Math.max(1, box.w);
    const inset = covered() < box.w * 0.5 ? covered() : 0;
    const px = (x: number) => (x - v.x) / mmPerPx;
    const py = (y: number) => (y - v.y) / mmPerPx;
    if (px(x0) > inset + 8 && px(x1) < box.w - 8 && py(y0) > 8 && py(y1) < box.h - 8) return;
    if ((x1 - x0) / mmPerPx > box.w - inset - 40 || (y1 - y0) / mmPerPx > box.h - 40) return fit();
    view = { ...v, x: (x0 + x1) / 2 - (inset + (box.w - inset) / 2) * mmPerPx, y: (y0 + y1) / 2 - (box.h * mmPerPx) / 2 };
  }
  /** Where to centre for an element, a wire (the middle of its route) or a GA item, in sheet units. */
  function focusPoint(id: string): [number, number] | null {
    const el = page.elements.find((x) => x.id === id);
    if (el) return [el.pos[0], el.pos[1]];
    const seg = page.segments.find((x) => x.id === id);
    if (seg) {
      const pts = routeOf(page, seg);
      if (!pts.length) return null;
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    }
    const it = page.ga && page.gaItems?.find((x) => x.id === id);
    const r = it ? gaRect(it) : null;
    if (r) return [r.x + r.w / 2, r.y + r.h / 2];
    return null;
  }

  // The highlight lasts until the selection moves on.
  $effect(() => {
    if (editor.highlight && !(editor.shownOnly && !editor.selection.length) && !editor.selection.includes(editor.highlight)) editor.highlight = null;
    if (editor.logic.lit && editor.logic.lit.at !== editor.highlight) editor.logic.lit = null;
  });

  /** The overview on the panel's canvas (v0.9 E89): everything placed, each surface with its parts' boxes, in sheet mm. */
  const overview = $derived.by(() => {
    const b = pictureBox();
    if (!b || !picture) return null;
    const mm = (r: { x: number; y: number; w: number; h: number }) => ({ x: AREA_MM.x + r.x * UNIT_MM, y: AREA_MM.y + r.y * UNIT_MM, w: r.w * UNIT_MM, h: r.h * UNIT_MM });
    return {
      box: b,
      surfaces: picture.map((s) => {
        const [x, y] = panelUnits(s.x, s.y);
        return {
          id: s.page.id,
          here: s.page.id === page.id,
          rect: mm({ x, y, w: mmToUnits(page.ga!, s.w), h: mmToUnits(page.ga!, s.h) }),
          parts: (s.page.gaItems ?? []).filter((i) => i.kind === "device" || i.kind === "rail" || i.kind === "trunking" || i.kind === "label").map((i) => mm(partBox(s, i))),
        };
      }),
    };
  });
  /** A part whose row is hovered in Simulate's panel (v0.8 E113): ringed where it's shown, the view left as it is. */
  const hovered = $derived.by(() => {
    const id = editor.hoverRing;
    // What's lit already is ringed no more.
    if (id && editor.logic.lit?.parts.includes(id)) return null;
    const el = id ? page.elements.find((x) => x.id === id) : null;
    const g = el ? geoms.get(el.id) : null;
    return el && g ? { el, g } : null;
  });
  /** Some parts on this sheet, each with its shape; a rail by its bar. */
  const drawnOf = (ids: readonly string[]) => (ids.length ? page.elements.flatMap((el) => { const g = ids.includes(el.id) ? geoms.get(el.id) : undefined; return g ? [{ el, g, bar: isBar(el) }] : []; }) : []);
  /** What's lit here from the logic (v0.9 E863, ruled 31 Dec 2026, 18:26 and 19:16): its parts, the link arrows it's by, and the wires as they run. */
  const litHere = $derived.by(() => {
    const x = isActive ? editor.logic.lit : null;
    return { parts: drawnOf(x?.parts ?? []), arrows: drawnOf(x?.arrows ?? []), wires: x ? page.segments.filter((q) => x.segs.includes(q.id)).map((q) => routeOf(page, q)) : [] };
  });
  /** What the line of logic you're on works, where it's here. */
  const aimed = $derived(isActive ? drawnOf(editor.logic.aim) : []);
  const highlighted = $derived.by(() => {
    const id = isActive && !editor.logic.lit ? editor.highlight : null;
    const el = id ? page.elements.find((x) => x.id === id) : null;
    const g = el ? geoms.get(el.id) : null;
    return el && g ? { el, g } : null;
  });

  /** The one selected part's label block, if it has one (v0.4.x T14). */
  function selectedLabelBlock(): { el: Element; r: { x: number; y: number; w: number; h: number } } | null {
    if (bench !== "draft" || page.ga || editor.selection.length !== 1) return null;
    const el = page.elements.find((x) => x.id === editor.selection[0]);
    const g = el ? geoms.get(el.id) : undefined;
    if (!el || !g) return null;
    const r = labelBlockRect(el, g);
    return r ? { el, r } : null;
  }
  /** The one selected part's rating, a block of its own (v0.8 E40). */
  function selectedRatingBlock(): { el: Element; r: { x: number; y: number; w: number; h: number } } | null {
    if (bench !== "draft" || page.ga || editor.selection.length !== 1) return null;
    const el = page.elements.find((x) => x.id === editor.selection[0]);
    const g = el ? geoms.get(el.id) : undefined;
    if (!el || !g) return null;
    const r = ratingBlockRect(el, g);
    return r ? { el, r } : null;
  }
  const ratingBlock = $derived.by(() => {
    void editor.selection;
    const g = gesture as Gesture;
    const tagDrag = g?.kind === "ratingblock" && !!g.tag;
    const rb = tagDrag ? selectedTagBlock() : selectedRatingBlock();
    if (!rb) return null;
    const d = g?.kind === "ratingblock" ? g.delta : [0, 0];
    return { x: rb.r.x + d[0], y: rb.r.y + d[1], w: rb.r.w, h: rb.r.h, moving: g?.kind === "ratingblock" };
  });
  /** The one selected coil's tag, a block of its own (v0.8 E136). */
  function selectedTagBlock(): { el: Element; r: { x: number; y: number; w: number; h: number } } | null {
    if (bench !== "draft" || page.ga || editor.selection.length !== 1) return null;
    const el = page.elements.find((x) => x.id === editor.selection[0]);
    const g = el ? geoms.get(el.id) : undefined;
    if (!el || !g) return null;
    const r = tagBlockRect(el, g);
    return r ? { el, r } : null;
  }
  /** The one selected plant view's mark (v0.7 E6): where it is on the sheet, and its place round the outline. */
  function selectedMark(): { el: Element; at: Vec; t: number } | null {
    if (bench !== "draft" || page.ga || editor.selection.length !== 1) return null;
    const el = page.elements.find((x) => x.id === editor.selection[0]);
    if (!el || el.symbol !== "plant-view") return null;
    const lay = viewLayout(el);
    if (!lay.mark) return null;
    const g = gesture as Gesture;
    const t = g?.kind === "mark" && g.id === el.id ? g.t : nearestOnOutline(lay, lay.mark.at);
    const at = outlinePoint(lay, t).at;
    return { el, at: [el.pos[0] + at[0], el.pos[1] + at[1]], t };
  }
  const markHandle = $derived.by(() => {
    void editor.selection;
    void gesture;
    const m = selectedMark();
    return m ? { x: m.at[0], y: m.at[1], moving: (gesture as Gesture)?.kind === "mark" } : null;
  });
  /** The one selected rail's or block's names at its ends (v0.7 E13). */
  function selectedEndNames(): { el: Element; end: "left" | "right"; r: { x: number; y: number; w: number; h: number } }[] {
    if (bench !== "draft" || page.ga || editor.selection.length !== 1) return [];
    const el = page.elements.find((x) => x.id === editor.selection[0]);
    const g = el && isBar(el) ? geoms.get(el.id) : undefined;
    if (!el || !g) return [];
    return endNameRects(el, g).map((n) => ({ el, ...n }));
  }
  /** A selected rail's colour codes (v0.8 E155), each slid along it by itself. */
  function selectedCodes(): { el: Element; end: "left" | "right"; r: { x: number; y: number; w: number; h: number } }[] {
    if (bench !== "draft" || page.ga || editor.selection.length !== 1) return [];
    const el = page.elements.find((x) => x.id === editor.selection[0]);
    const g = el && isBar(el) ? geoms.get(el.id) : undefined;
    if (!el || !g) return [];
    return codeRects(el, g).map((n) => ({ el, ...n }));
  }
  const railCodes = $derived.by(() => {
    void editor.selection;
    const g = gesture as Gesture;
    return selectedCodes().map((n) => {
      const moving = g?.kind === "railcode" && g.end === n.end;
      const d = moving ? [g.dir[0] * g.along, g.dir[1] * g.along] : [0, 0];
      return { x: n.r.x + d[0], y: n.r.y + d[1], w: n.r.w, h: n.r.h, moving };
    });
  });
  const endNames = $derived.by(() => {
    void editor.selection;
    const g = gesture as Gesture;
    return selectedEndNames().map((n) => {
      const moving = g?.kind === "endname" && g.end === n.end;
      const d = moving ? g.delta : [0, 0];
      return { x: n.r.x + d[0], y: n.r.y + d[1], w: n.r.w, h: n.r.h, moving };
    });
  });
  const labelBlock = $derived.by(() => {
    void editor.selection;
    const lb = selectedLabelBlock();
    if (!lb) return null;
    const g = gesture as Gesture;
    const d = g?.kind === "labelblock" ? g.delta : [0, 0];
    return { x: lb.r.x + d[0], y: lb.r.y + d[1], w: lb.r.w, h: lb.r.h, moving: g?.kind === "labelblock" };
  });
  /** A wire text being slid: where it shows while dragged. */
  const wireTextAt = (seg: { id: string }) => {
    const g = gesture as Gesture;
    return g?.kind === "wiretext" && g.part === "number" && g.seg === seg.id ? g.f : null;
  };
  /** A wire's colour being slid on its own (v0.8 E276): where it shows while dragged. */
  const wireColourAt = (seg: { id: string }) => {
    const g = gesture as Gesture;
    return g?.kind === "wiretext" && g.part === "colour" && g.seg === seg.id ? g.f : null;
  };

  /** The selected coil's contact table, boxed as a label block is (v0.8 E64), and moving with it as it's dragged. */
  const tableBlock = $derived.by(() => {
    void editor.selection;
    if (bench !== "draft" || page.ga || editor.selection.length !== 1) return null;
    const coil = page.elements.find((e) => e.id === editor.selection[0]);
    const geo = coil && isMaster(coil) ? geoms.get(coil.id) : undefined;
    const rows = coil ? contactRows(editor.project, coil).length : 0;
    if (!coil || !geo || !rows) return null;
    const g = gesture as Gesture;
    const moving = g?.kind === "table" && g.coil === coil.id && !!(g.delta[0] || g.delta[1]);
    const at = contactTableAt(coil, geo.body, rows);
    const r = contactTableRect(rows, moving ? [g.at[0] + g.delta[0], g.at[1] + g.delta[1]] : at, contactTableW(coil));
    return { x: coil.pos[0] + r.x, y: coil.pos[1] + r.y, w: r.w, h: r.h, moving };
  });

  /** Resize cursors over section edges, a move cursor over labels and contact tables. */
  const hoverCursor = $derived.by(() => {
    if (live || editor.tool !== "select" || !pointer || gesture) return "";
    const sz = resizable();
    if (sz && Math.abs(pointer[0] - sz.corner[0]) < 0.9 && Math.abs(pointer[1] - sz.corner[1]) < 0.9) return "nwse";
    if (hitPoint(pointer) || hitWireEnd(pointer)) return "move";
    const tb = hitTable(pointer);
    if (tb && editor.selection.includes(tb.coil.id)) return "move";
    const s = hitCloud(pointer) ?? hitSection(pointer);
    if (!s) return "";
    if (s.part === "move") return "move";
    const e = s.edges;
    if ((e.includes("n") && e.includes("w")) || (e.includes("s") && e.includes("e"))) return "nwse";
    if ((e.includes("n") && e.includes("e")) || (e.includes("s") && e.includes("w"))) return "nesw";
    return e === "n" || e === "s" ? "ns" : "ew";
  });

  const sectionRects = $derived.by(() => {
    const g = gesture as Gesture;
    if (g?.kind !== "secmove" && g?.kind !== "secsize") return null;
    return new Map([[g.id, sectionPreview(g)]]);
  });
  const cloudPreview = $derived.by(() => {
    const g = gesture as Gesture;
    if (g?.kind !== "cloudmove" && g?.kind !== "cloudsize") return null;
    return sectionPreview({ ...g, kind: g.kind === "cloudsize" ? "secsize" : "secmove" });
  });
  const boundaryPreview = $derived.by(() => {
    const g = gesture as Gesture;
    return g?.kind === "boundary" ? g.y : null;
  });
  const newSection = $derived.by(() => {
    const g = gesture as Gesture;
    return g?.kind === "secnew" ? bandRect(g.start, g.cur) : null;
  });

  function offset(id: string): Vec | null {
    const g = gesture;
    // A loose end dragged by its wire's square (v0.9 E233): its arrow goes with it.
    if (g?.kind === "wireend" && g.moved) {
      const seg = page.segments.find((s) => s.id === g.seg);
      const el = seg?.[g.end][0] === id ? page.elements.find((x) => x.id === id && x.symbol === "link") : undefined;
      const tip = el && terminalPoint(el, "1");
      return tip ? [g.at[0] - tip[0], g.at[1] - tip[1]] : null;
    }
    return g?.kind === "drag" && g.ids.includes(id) ? g.delta : null;
  }

  /** Live routes while something is being dragged. */
  const previewRoutes = $derived.by((): Map<string, Vec[]> | null => {
    const g = gesture as Gesture;
    if (g?.kind === "leg") return new Map([[g.seg, g.points]]);
    if (g?.kind === "wireend") {
      const seg = g.moved ? page.segments.find((s) => s.id === g.seg) : undefined;
      const still = seg && endsOf(seg).find((e) => e.end !== g.end)?.at;
      return still ? new Map([[g.seg, g.end === "to" ? simpleRoute(still, g.at) : simpleRoute(g.at, still)]]) : null;
    }
    if (g?.kind !== "drag" || (!g.delta[0] && !g.delta[1])) return null;
    const moved = new Set(g.ids);
    const tmp: Page = JSON.parse(JSON.stringify($state.snapshot(page)));
    const touched = tmp.segments.filter((s) => moved.has(s.from[0]) || moved.has(s.to[0]));
    if (!touched.length) return null;
    for (const el of tmp.elements) {
      if (moved.has(el.id)) el.pos = clampToArea([el.pos[0] + g.delta[0], el.pos[1] + g.delta[1]]);
    }
    routePage(getAvoid(), tmp, { only: new Set(touched.map((s) => s.id)) });
    return new Map(tmp.segments.map((s) => [s.id, s.points]));
  });
  /** Wires drawn fanned in where they share a terminal (v0.6 E46): the outline and picking follow the drawn line. */
  const fans = $derived(fanIn(page, (s) => previewRoutes?.get(s.id) ?? routeOf(page, s)));

  // A new part to place starts upright (R and F turn and flip it before it's placed).
  $effect(() => {
    void editor.placeSymbol;
    editor.placeRot = 0;
  });

  const ghost = $derived.by((): Element | null => {
    if (editor.tool !== "place" || !editor.placeSymbol || !pointer) return null;
    return {
      id: "ghost",
      symbol: editor.placeSymbol,
      tag: "",
      label: "",
      pos: placeAt(editor.project, editor.placeSymbol, clampToArea(snapVec(pointer))),
      rot: editor.placeRot,
      zone: "internal",
      // Made the way it'll be placed (v0.9 E602): its settings tidied as placing tidies them, and an isolator's poles
      // those it'll take, so the preview shows what goes down.
      params: placingParams(editor.project, editor.placeSymbol, editor.placeParams),
      links: [],
    };
  });

  /**
   * A part moved onto a wire is cut into it (v0.9 E393) where it's moved alone, in Draft, with none of its terminals
   * wired, Alt not held, and two of its terminals land on one wire's run.
   */
  function movedCut(ids: string[], delta: Vec): boolean {
    if (editor.mode !== "draft" || ids.length !== 1 || held(mods, "place-uncut")) return false;
    const el = page.elements.find((x) => x.id === ids[0]);
    if (!el || page.segments.some((s) => s.from[0] === el.id || s.to[0] === el.id)) return false;
    return !!cutFor(page, { ...el, pos: [el.pos[0] + delta[0], el.pos[1] + delta[1]] });
  }
  /**
   * Carried over a wire it can cut into (v0.9 E393), placed new or moved: the wire lit, the piece that goes between
   * its two terminals, and where its ends join them.
   */
  const cutIn = $derived.by((): { pts: Vec[]; gap: Vec[]; ends: Vec[] } | null => {
    if (held(mods, "place-uncut")) return null;
    let el: Element | null = null;
    if (ghost && editor.mode === "draft") el = ghost;
    else {
      const g = gesture as Gesture;
      if (g?.kind === "drag" && (g.delta[0] || g.delta[1]) && movedCut(g.ids, g.delta)) {
        const it = page.elements.find((x) => x.id === g.ids[0])!;
        el = { ...it, pos: [it.pos[0] + g.delta[0], it.pos[1] + g.delta[1]] };
      }
    }
    if (!el) return null;
    const cut = cutFor(page, el);
    const seg = cut && page.segments.find((s) => s.id === cut.seg);
    if (!cut || !seg) return null;
    const pts = routeOf(page, seg);
    const ends = [terminalPoint(el, cut.first), terminalPoint(el, cut.second)].filter((q): q is Vec => !!q);
    return { pts, gap: routeBetween(pts, cut.along[0], cut.along[1]), ends };
  });
  const hover = $derived(editor.tool === "wire" && pointer ? wireTarget(pointer) : null);
  /** A wire's end being dragged (v0.9 E233): what it would join lit, as a wire drawn lights it. */
  const endOver = $derived.by((): { at: Vec | null } | null => {
    const g = gesture as Gesture;
    if (g?.kind === "wireend") return g.moved ? { at: g.over?.at ?? null } : null;
    return g?.kind === "drag" && looseEnd(g.ids) && (g.delta[0] || g.delta[1]) ? { at: g.over?.at ?? null } : null;
  });
  const rubber = $derived.by((): Vec[] | null => {
    if (!pending || !pointer) return null;
    const to = hover?.at ?? snapVec(pointer);
    return simpleRoute(pending.at, to);
  });

  const band = $derived.by(() => {
    const g = gesture as Gesture;
    return g?.kind === "band" ? g : null;
  });

  // Live, as drawn (v0.8 E202): a supply's line side and its return side alike, each in its own colour: mains brown and
  // blue, controls red and black. Dead is what reaches neither.
  // A volt-free input's own loop too, both sides of it, while what reads it is powered (E801).
  const simLive = $derived(sim ? new Set([...sim.state.live, ...sim.state.returns, ...ownLive(sim.circuit, sim.state)]) : null);
  /** The live wires on this sheet: each by its node, its conductor or its piece beside an openable terminal (v0.8 E80). */
  const simLiveWires = $derived(sim && simLive ? new Set(page.segments.filter((x) => simLive.has(sim.circuit.wireNode.get(x.id) ?? x.conductor)).map((x) => x.id)) : null);
  /** Wires carrying current now, and which way (v0.6 E17): dashes move along them. */
  const simFlow = $derived(sim ? flowOnPage(page, sim.circuit, sim.state) : null);
  const simOps = $derived(sim ? sim.ops : null);
  /** Each selector's position, so its legend boxes the one it's in (v0.2.1 note 23). */
  const simPositions = $derived.by(() => {
    if (!sim) return null;
    const out: Record<string, number> = {};
    // Every selector's, so a door sheet's knobs turn too (v0.8 E255).
    for (const pg of editor.project.pages) for (const el of pg.elements) if (el.symbol === "selector") out[el.id] = sim.state.inputs[el.id] ?? 0;
    return out;
  });
  /** Busbars on a live conductor, drawn live in their colour as wires are (v0.8 E202): their own, else their distribution's. */
  /** The lines (distributions) live in Simulate (v0.8 E244): live on any sheet, every rail and feed of that line is. */
  const liveLines = $derived.by(() => {
    const out = new Set<string>();
    if (!sim || !simLive) return out;
    const live = (el: { id: string }) => editor.project.conductors.some((x) => x.terminals.some(([id, t]) => id === el.id && simLive.has(sim.circuit.nodes.get(`${id}:${t}`) ?? x.id)));
    for (const pg of editor.project.pages) for (const el of pg.elements) if (isBar(el) && typeof el.params.dist === "string" && el.params.dist && !out.has(el.params.dist) && live(el)) out.add(el.params.dist);
    return out;
  });
  const liveRails = $derived.by(() => {
    if (!sim || !simLive) return [];
    const out: { x1: number; y1: number; x2: number; y2: number; bar: boolean; css: string[]; light: boolean }[] = [];
    for (const el of page.elements) {
      if (!isBar(el)) continue;
      // Lit by its line (v0.8 E244): a rail with nothing wired to it on this sheet is still its line's.
      const byLine = typeof el.params.dist === "string" && liveLines.has(el.params.dist);
      if (!byLine && !editor.project.conductors.some((x) => x.terminals.some(([id, t]) => id === el.id && simLive.has(sim.circuit.nodes.get(`${id}:${t}`) ?? x.id)))) continue;
      // A feed is a point: nothing to draw along (v0.8 E143).
      if (el.params.drawsAs === "feed") continue;
      const len = Number(el.params.length) || 0;
      const v = el.rot === 90 ? [0, 1] : el.rot === 180 ? [-1, 0] : el.rot === 270 ? [0, -1] : [1, 0];
      const dist = editor.project.distributions.find((d) => d.id === el.params.dist);
      const lc = liveColours(String(el.params.colour ?? "") || dist?.colour);
      out.push({ x1: el.pos[0], y1: el.pos[1], x2: el.pos[0] + v[0]! * len, y2: el.pos[1] + v[1]! * len, bar: el.symbol === "busbar", ...lc });
    }
    return out;
  });
  /** Rails not live in Simulate (v0.8 E228): drawn thin and grey, as a dead wire is. A rail on no supply is dead. */
  const deadRails = $derived.by(() => {
    if (!sim || !simLive) return [];
    const live = new Set(liveRails.map((r) => `${r.x1},${r.y1},${r.x2},${r.y2}`));
    const out: { x1: number; y1: number; x2: number; y2: number; bar: boolean }[] = [];
    for (const el of page.elements) {
      if (!isBar(el) || el.params.drawsAs === "feed" || el.params.dist === EARTH_DIST) continue;
      const len = Number(el.params.length) || 0;
      const v = el.rot === 90 ? [0, 1] : el.rot === 180 ? [-1, 0] : el.rot === 270 ? [0, -1] : [1, 0];
      const r = { x1: el.pos[0], y1: el.pos[1], x2: el.pos[0] + v[0]! * len, y2: el.pos[1] + v[1]! * len, bar: el.symbol === "busbar" };
      if (!live.has(`${r.x1},${r.y1},${r.x2},${r.y2}`)) out.push(r);
    }
    return out;
  });
  const lampColour = lampGlow;
  /** Lamps lit in Simulate, for the door GA (design-v0.3 §4). */
  /** Supplies' loads in Simulate (v0.4.x M12), by supply id; only once the project gives draws or ratings. */
  // Loads and ratings are Simulate's, worked out off the drawing's thread (v0.8 E107).
  /** Each part's figure lines on this sheet in Simulate, as *Figures* picks them (v0.8 E113). */
  const figureLines = $derived.by(() => {
    const out = new Map<string, { lines: string[]; over: boolean; load: boolean; nodraw?: boolean; why?: string }>();
    const L = sim?.loads;
    const show = editor.simFigures;
    if (!L || show === "none") return out;
    const unit = editor.simUnit;
    const here = new Set(page.elements.map((e) => e.id));
    const add = (id: string, lines: string[], over: boolean, load = false, why?: string, nodraw = false) => {
      if (!here.has(id) || !lines.length) return;
      const was = out.get(id);
      // Why a figure is *-- A* (v0.8 E118), said on hovering it.
      const w = lines.some((l) => l.includes("-- A")) ? why : undefined;
      out.set(id, was ? { lines: [...was.lines, ...lines], over: was.over || over, load: false, ...((was.why ?? w) ? { why: was.why ?? w } : {}) } : { lines, over, load, ...(w ? { why: w } : {}), ...(nodraw ? { nodraw } : {}) });
    };
    if (show === "all" || show === "supplies")
      for (const x of L.supplies) {
        const o = overRating(x);
        if (!x.dead) add(x.id, supplyFigureLines(x, unit), o.live || o.max, false, x.why);
      }
    if (show === "all" || show === "protection")
      for (const d of L.devices) {
        const o = deviceOver(d);
        add(d.id, deviceFigureLines(d, unit), o.live || o.max, false, d.why);
      }
    // A load shows its draw once (v0.8 E118); one with no draw, *no draw set*, grey.
    if (show === "all" || show === "loads") for (const l of L.loads) add(l.id, loadFigureLines(l, unit, true), false, true, l.why, !!l.unset);
    return out;
  });
  /** Where each block of figures goes: under its part, or where it's free of other parts and figures (v0.8 E113). */
  const figurePlaces = $derived.by(() => {
    if (!figureLines.size) return new Map<string, { x: number; y: number; anchor: "start" | "middle"; lines: string[] }>();
    const abs = (el: Element, r: { x: number; y: number; w: number; h: number }) => ({ x: el.pos[0] + r.x, y: el.pos[1] + r.y, w: r.w, h: r.h });
    const bodies = new Map<string, { body: { x: number; y: number; w: number; h: number }; bbox: { x: number; y: number; w: number; h: number } }>();
    for (const el of page.elements) {
      const g = geoms.get(el.id);
      if (g) bodies.set(el.id, { body: abs(el, g.body), bbox: abs(el, localGeometry(el, elementTexts(el, editor.project)).bbox) });
    }
    const blocks = [...figureLines].flatMap(([id, f]) => {
      const b = bodies.get(id);
      return b ? [{ id, lines: f.lines, centre: f.load, ...b }] : [];
    });
    const parts = page.elements.flatMap((el) => {
      const b = bodies.get(el.id);
      const g = geoms.get(el.id);
      const r = g ? ratingBlockRect(el, g) : null;
      const t = g ? labelBlockRect(el, g) : null;
      return [...(t ? [{ id: el.id, box: t }] : []), ...(b ? [{ id: el.id, box: { x: Math.min(b.body.x, b.bbox.x), y: Math.min(b.body.y, b.bbox.y), w: Math.max(b.body.x + b.body.w, b.bbox.x + b.bbox.w) - Math.min(b.body.x, b.bbox.x), h: Math.max(b.body.y + b.body.h, b.bbox.y + b.bbox.h) - Math.min(b.body.y, b.bbox.y) } }] : []), ...(r ? [{ id: el.id, box: r, own: true }] : [])];
    });
    return placeFigures(blocks, parts, DETAIL_UNITS * 1.3, DETAIL_UNITS * 0.62);
  });
  const litLamps = $derived(sim ? new Set(Object.entries(sim.state.lamps).filter(([, on]) => on).map(([id]) => id)) : null);
  /**
   * The panel live in Simulate (v0.9 E11): coils energised and flagged, and each breaker's, fuse's and isolator's state,
   * for what's laid out on this surface and those drawn round it. Read from the simulation; the panel has no logic.
   */
  const simParts = $derived.by(() => {
    if (!sim || !page.ga) return null;
    const on = new Set(Object.entries(sim.state.energised).filter(([, v]) => v).map(([id]) => id));
    const closed = new Map<string, boolean>();
    const els = new Map(editor.project.pages.flatMap((p) => p.elements).map((e) => [e.id, e] as const));
    for (const p of [page, ...(around ?? []).map((a) => a.page)])
      for (const it of p.gaItems ?? [])
        for (const r of it.kind === "device" ? (it.refs ?? []) : []) {
          const el = els.get(r);
          // A fuse is *on* to the simulation when it's operated, so open (v0.9 E154): its setting says which.
          if (el && (el.symbol === "isolator" || el.symbol === "fuse") && !closed.has(r)) closed.set(r, el.symbol === "fuse" ? sim.value(r) !== 0 : sim.isOn(r));
        }
    return { on, flags: sim.state.flags, closed };
  });

  const cursorClass = $derived(
    gesture?.kind === "pan" || spaceDown
      ? "grab"
      : editor.tool !== "select" || editor.gaPlace
        ? "crosshair"
        : hoverCursor || "default",
  );
</script>

<svelte:window
  onblur={() => (mods = null)}
  onkeydown={(e) => {
    keepMods(e);
    if (e.key === "Enter" && isActive && polyDraft.length && !isTyping(e.target)) {
      e.preventDefault();
      finishPolygon();
    }
    if (e.key === "Enter" && isActive && dimDraft.length && !isTyping(e.target)) {
      e.preventDefault();
      const it = dimFrom(dimDraft, null);
      const mm = pointer && frame ? sheetToGa(frame, pointer) : null;
      finishDim(it && mm ? (it.dim!.axis === "h" ? mm[1] : mm[0]) : null);
    }
    if (e.code === "Space" && !isTyping(e.target)) {
      if (!spaceDown && !e.repeat) {
        spaceAt = performance.now();
        spacePanned = false;
      }
      spaceDown = true;
      e.preventDefault();
    }
  }}
  onkeyup={(e) => {
    keepMods(e);
    if (e.code !== "Space") return;
    const tapped = spaceDown && !spacePanned && performance.now() - spaceAt < 400 && !isTyping(e.target);
    spaceDown = false;
    if (tapped && isActive) fit();
  }}
/>

<div class="wrap" bind:this={wrapEl} style:--paper={paperColour(settings)}>
<svg
  bind:this={svg}
  class="canvas {cursorClass}"
  class:panelled={!!picture}
  viewBox="{view.x} {view.y} {view.w} {viewH}"
  onwheel={onWheel}
  onpointerdown={onPointerDown}
  onpointermove={onPointerMove}
  onpointerup={onPointerUp}
  ondblclick={onDblClick}
  ondragover={(e) => {
    if (!live && e.dataTransfer?.types.includes("Files")) e.preventDefault();
    else if (!live && (takesPart() || takesFrame())) {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    }
  }}
  ondrop={(e) => void onDrop(e)}
  onpointerleave={() => (pointer = null)}
  oncontextmenu={(e) => {
    e.preventDefault();
    sheetMenuAt = null;
    // Layout's right-click menu (v0.8 E199): align and distribute what's selected.
    const own = (page.gaItems ?? []).filter((i) => editor.selection.includes(i.id) && !i.dim);
    ctxMenu = editor.onLayout && own.length >= 2 ? { x: e.clientX, y: e.clientY, n: own.length } : null;
    // Draft's and Annotate's (v0.9 E497): a menu for what's under the pointer. Not while Simulate runs, nor in Panel.
    if (!editor.onLayout && !page.ga && !sim && !live && (bench === "draft" || bench === "annotate")) openSheetMenu(e, toUnits(e));
  }}
  role="application"
  aria-label="Drawing canvas"
>
  <defs>
    <pattern id="ferrule-grid" width="2" height="2" patternUnits="userSpaceOnUse">
      <circle cx="0" cy="0" r="0.09" fill="#9aa" />
      <circle cx="1" cy="0" r="0.05" fill="#cdd" />
      <circle cx="0" cy="1" r="0.05" fill="#cdd" />
      <circle cx="1" cy="1" r="0.05" fill="#cdd" />
    </pattern>
  </defs>
  <rect class="desk" x={view.x - 1000} y={view.y - 1000} width={view.w + 2000} height={viewH + 2000} />
  <Sheet
    project={editor.project}
    {page}
    grid={!live}
    {offset}
    routes={previewRoutes}
    {sectionRects}
    boundary={boundaryPreview}
    live={simLiveWires}
    flow={simFlow}
    ops={simOps}
    positions={simPositions}
    colourCheck={editor.colourCheck && editor.mode === "draft" && !live}
    gaNames={editor.gaNames && !!page.ga}
    gaScreen={picture ? px : undefined}
    {gaPreview}
    {around}
    {simParts}
    focus={live || page.ga ? null : bench}
    faint={editor.cut?.page === page.id ? editor.cut.ids : undefined}
    {litLamps}
    textAt={wireTextAt}
    colourTextAt={wireColourAt}
  >
    {#snippet under()}
      {#if sim}
        {#each liveRails as r, i (i)}
          <!-- A live rail's pale glow (v0.8 E202), under the wires and their dots. -->
          <line class="sim-rail-glow" class:bar={r.bar} x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2} />
        {/each}
        {#each page.elements as el (el.id)}
          {@const g = geoms.get(el.id)}
          {#if g}
            {#if el.symbol === "lamp" && sim.state.lamps[el.id]}
              <!-- A lit lamp glows in its own colour. -->
              <circle class="sim-glow" cx={el.pos[0]} cy={el.pos[1]} r="2.6" style:fill={lampColour(lampColourOf(editor.project, el))} />
              <circle class="sim-ring" cx={el.pos[0]} cy={el.pos[1]} r="1.9" />
              <circle cx={el.pos[0]} cy={el.pos[1]} r="1.3" style:fill={lampColour(lampColourOf(editor.project, el))} />
            {:else if sim.state.energised[el.id]}
              <!-- An energised coil (or transformer) is filled. -->
              <rect class="sim-on" x={el.pos[0] + g.body.x} y={el.pos[1] + g.body.y} width={g.body.w} height={g.body.h} />
            {/if}
            {#if simNever.has(el.id)}
              <rect class="sim-never" x={el.pos[0] + g.bbox.x - 0.8} y={el.pos[1] + g.bbox.y - 0.8} width={g.bbox.w + 1.6} height={g.bbox.h + 1.6} rx="0.8" />
            {/if}
            {#if sim.isInput(el.id) || sim.isFlaggable(el.id) || sim.pushCoil(el.id)}
              <!-- What operates is outlined in orange (SM-1): a contactor's poles too, pushed in by hand (v0.8 E119). -->
              <rect
                class="sim-input"
                class:active={shownOn(el)}
                x={el.pos[0] + g.bbox.x - 0.4}
                y={el.pos[1] + g.bbox.y - 0.4}
                width={g.bbox.w + 0.8}
                height={g.bbox.h + 0.8}
              />
            {/if}
          {/if}
        {/each}
        {#each simPins as b (b.key)}
          <rect class="sim-pin" class:on={b.on} x={b.x} y={b.y} width={b.w} height={b.h} />
          <!-- A point that's been clicked: an amber ring round its box, whatever its colour. -->
          {#if b.clicked}<rect class="sim-ring" x={b.x - 0.35} y={b.y - 0.35} width={b.w + 0.7} height={b.h + 0.7} />{/if}
          <!-- A terminal that does nothing in Simulate: a red X over its box, saying why on hover (v0.8 E98). -->
          {#if b.dead}
            <g class="sim-dead">
              <line x1={b.x} y1={b.y} x2={b.x + b.w} y2={b.y + b.h} />
              <line x1={b.x + b.w} y1={b.y} x2={b.x} y2={b.y + b.h} />
              <rect class="sim-dead-hit" x={b.x} y={b.y} width={b.w} height={b.h}><title>{b.dead}</title></rect>
            </g>
          {/if}
        {/each}
      {/if}
      {#each page.elements as el (el.id)}
        {#if selected.has(el.id)}
          {@const g = geoms.get(el.id)}
          {@const o = offset(el.id) ?? [0, 0]}
          {#if g}
            <rect
              class="sel"
              x={el.pos[0] + o[0] + g.bbox.x - 0.5}
              y={el.pos[1] + o[1] + g.bbox.y - 0.5}
              width={g.bbox.w + 1}
              height={g.bbox.h + 1}
            />
          {/if}
        {/if}
      {/each}
      {#each page.sections as sec (sec.id)}
        {#if selected.has(sec.id)}
          {@const r = sectionRects?.get(sec.id) ?? sec.rect}
          <rect class="sel" x={r[0] - 0.3} y={r[1] - 0.3} width={r[2] + 0.6} height={r[3] + 0.6} />
          {#each [[0, 0], [1, 0], [0, 1], [1, 1]] as [fx, fy] (`${fx}${fy}`)}
            <rect class="handle" x={r[0] + fx * r[2] - 0.5} y={r[1] + fy * r[3] - 0.5} width="1" height="1" />
          {/each}
        {/if}
      {/each}
      {#each clouds as c (c.id)}
        {#if selected.has(c.id)}
          {@const r = c.rect}
          <rect class="sel" x={r[0] - 0.8} y={r[1] - 0.8} width={r[2] + 1.6} height={r[3] + 1.6} />
          {#each [[0, 0], [1, 0], [0, 1], [1, 1]] as [fx, fy] (`${fx}${fy}`)}
            <rect class="handle" x={r[0] + fx * r[2] - 0.5} y={r[1] + fy * r[3] - 0.5} width="1" height="1" />
          {/each}
        {/if}
      {/each}
      {#each page.segments as seg (seg.id)}
        {#if selected.has(seg.id)}
          {@const pts = fans.get(seg.id)?.points ?? previewRoutes?.get(seg.id) ?? routeOf(page, seg)}
          <polyline class="sel-wire" points={pts.map((p) => p.join(",")).join(" ")} />
        {/if}
      {/each}
    {/snippet}
    {#snippet over()}
      {#if sim}
        {#each doorInputs as d, i (i)}
          <!-- A door device that works its part (v0.8 E223), outlined in orange as the part is (SM-1), over the door so a
               plate doesn't hide it. -->
          <rect class="sim-input door" class:active={shownOn(d.el)} x={d.r.x - 0.3} y={d.r.y - 0.3} width={d.r.w + 0.6} height={d.r.h + 0.6} />
        {/each}
      {/if}
      {#each page.gaItems ?? [] as it (it.id)}
        {#if selected.has(it.id)}
          {@const r = gaRect(gaPreview?.get(it.id) ?? it)}
          {#if r}
            <!-- Over the layout (v0.8 E225), so a label plate doesn't hide the outlines of the devices on it. -->
            <rect class="sel through" x={r.x - 0.3} y={r.y - 0.3} width={r.w + 0.6} height={r.h + 0.6} />
            <!-- No corner square on a door device: it's its device's size (v0.8 E189); nor on an earth bar (E254), a terminal strip (v0.9 E123) or any other part with a device (v0.9 E92). -->
            {#if editor.selection.length === 1 && it.kind !== "frame" && it.kind !== "dim" && it.kind !== "earthbar" && !doorDevicePart(editor.project, it) && !partDeviceSize(editor.project, it)}
              {@const at = handleAt(it, r)}
              <rect class="handle" x={at[0] - grip / 2} y={at[1] - grip / 2} width={grip} height={grip} />
              <!-- A rail's or trunking's second handle, at its start (v0.8 E379). -->
              {@const st = startHandleAt(it, r)}
              {#if st}<rect class="handle" x={st[0] - grip / 2} y={st[1] - grip / 2} width={grip} height={grip} />{/if}
            {/if}
          {/if}
        {/if}
      {/each}
      {#each stripsPicked as s (s.id)}
        <!-- A strip picked on its rail (v0.9 E410): outlined as a picked part is, over what's on it, where it's going. -->
        <rect class="sel through" x={s.r.x - 0.3} y={s.r.y - 0.3} width={s.r.w + 0.6} height={s.r.h + 0.6} />
      {/each}
      {#each frameViews as v (v.frame.id)}
        <!-- What's picked through a frame (v0.8 E225): outlined over what the frame shows, so a plate doesn't hide its
             devices' outlines, and only in a frame that shows it, cut off at its edge. -->
        {#each throughItems(v) as it (it.id)}
          {#if selected.has(it.id)}
            {@const o = throughOutline(v, gaPreview?.get(it.id) ?? it)}
            {#if o}
              <rect class="sel through" x={o.x} y={o.y} width={o.w} height={o.h} />
            {/if}
          {/if}
        {/each}
      {/each}
      {#if labelBlock}
        <!-- The selected part's label block: drag it to move it (v0.4.x T14). -->
        <rect class="labelblock" class:moving={labelBlock.moving} x={labelBlock.x - 0.25} y={labelBlock.y - 0.2} width={labelBlock.w + 0.5} height={labelBlock.h + 0.4} />
      {/if}
      {#if markHandle}
        <!-- A selected plant view's mark: drag it round the box's outline (v0.7 E6). -->
        <circle class="labelblock" class:moving={markHandle.moving} cx={markHandle.x} cy={markHandle.y} r="1.6" />
      {/if}
      {#if tableBlock}
        <!-- A selected coil's contact table: drag it by itself (v0.8 E46, E64). -->
        <rect class="labelblock" class:moving={tableBlock.moving} x={tableBlock.x - 0.25} y={tableBlock.y - 0.2} width={tableBlock.w + 0.5} height={tableBlock.h + 0.4} />
      {/if}
      {#if ratingBlock}
        <!-- A selected part's rating: drag it by itself (v0.8 E40). -->
        <rect class="labelblock" class:moving={ratingBlock.moving} x={ratingBlock.x - 0.25} y={ratingBlock.y - 0.2} width={ratingBlock.w + 0.5} height={ratingBlock.h + 0.4} />
      {/if}
      {#each endNames as n, i (i)}
        <!-- A selected rail's or block's name at an end: drag it by itself (v0.7 E13). -->
        <rect class="labelblock" class:moving={n.moving} x={n.x - 0.25} y={n.y - 0.2} width={n.w + 0.5} height={n.h + 0.4} />
      {/each}
      {#each railCodes as n, i (i)}
        <!-- A selected rail's colour code at an end: slide it along the rail (v0.8 E155). -->
        <rect class="labelblock code" class:moving={n.moving} x={n.x - 0.15} y={n.y - 0.1} width={n.w + 0.3} height={n.h + 0.2} />
      {/each}
      {#each deadRails as r, i (i)}
        <!-- A dead rail thin and grey (v0.8 E228), as a dead wire is: a rail on no supply is dead. -->
        <line class="sim-rail-blank" class:bar={r.bar} x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2} />
        <line class="sim-rail-dead" x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2} />
      {/each}
      {#each liveRails as r, i (i)}
        <!-- Live in its own colour, edged mid-grey where it's light (v0.8 E202, E228); its glow is under the wires. -->
        {#if r.light}<line class="sim-rail-edge" class:bar={r.bar} x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2} />{/if}
        <line class="sim-rail" class:bar={r.bar} x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2} style:stroke={r.css[0]} />
        {#if r.css[1]}<line class="sim-rail second" class:bar={r.bar} x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2} style:stroke={r.css[1]} />{/if}
      {/each}
      {#if sim && figureLines.size}
        <!-- Simulate's load figures (v0.8 E103, E107, E113), each at 1.8 mm under its part, in the unit picked,
             amber over its rating: a supply's, a protective or switching device's, a load's own, as *Figures* says. -->
        {#each page.elements as el (el.id)}
          {@const f = figureLines.get(el.id)}
          {@const at = figurePlaces.get(el.id)}
          {#if f && at}
            {#each at.lines as line, i (i)}
              <text class="supplyload" class:over={f.over} class:nodraw={f.nodraw} style="font-size: {DETAIL_UNITS}px" text-anchor={at.anchor} x={at.x} y={at.y + i * DETAIL_UNITS * 1.3}>{#if f.why && line.includes("-- A")}<title>{f.why}</title>{/if}{line}</text>
            {/each}
          {/if}
        {/each}
      {/if}
      {#if sim}
        {#each page.elements as el (el.id)}
          {@const flagged = sim.flagOf(el.id)}
          {#if flagged}
            {@const g = geoms.get(el.id)}
            {#if g}
              <!-- Flagged by hand (v0.8 E22): a small flag at the body's top left corner, clear of the
                   contact table. Filled when its contacts are over now; outlined on a timer flagged to
                   run its time. -->
              {@const fx = el.pos[0] + g.body.x - 0.3}
              {@const fy = el.pos[1] + g.body.y - 0.3}
              <g class="sim-flag" class:running={flagged === "run" && isTimerCoil(el)}>
                <line x1={fx} y1={fy} x2={fx} y2={fy - 3} />
                <path d="M {fx} {fy - 3} L {fx - 2.2} {fy - 2.3} L {fx} {fy - 1.6} Z" />
              </g>
            {/if}
          {/if}
          {#if isTimerCoil(el)}
            {@const left = sim.remaining(el.id)}
            {#if left !== null}
              <!-- A timer that's timing shows its count down above it. -->
              <g class="countdown">
                <rect x={el.pos[0] - 3.2} y={el.pos[1] - 6.4} width="6.4" height="2.2" rx="0.5" />
                <text x={el.pos[0]} y={el.pos[1] - 4.75} text-anchor="middle">{left >= 10 ? left.toFixed(0) : left.toFixed(1)} s</text>
              </g>
            {/if}
          {/if}
        {/each}
      {/if}
      {#if hovered}
        {@const { el, g } = hovered}
        <rect class="hovered" x={el.pos[0] + g.body.x - 1.2} y={el.pos[1] + g.body.y - 1.2} width={g.body.w + 2.4} height={g.body.h + 2.4} rx="1" />
      {/if}
      {#each aimed as { el, g, bar } (el.id)}
        <!-- What the line of logic you're on works, for as long as you're on it (v0.9 E863). -->
        <rect class="aimed" x={el.pos[0] + g.body.x - (bar ? 0 : 1.6)} y={el.pos[1] + g.body.y - (bar ? 0.5 : 1.6)} width={g.body.w + (bar ? 0 : 3.2)} height={g.body.h + (bar ? 1 : 3.2)} rx="1" />
      {/each}
      {#if editor.logic.lit}
        <!-- Lit from the logic: the wires banded, a rail along its bar, what they go through ringed. -->
        <g class="lit">
          {#each litHere.parts.filter((x) => x.bar) as { el, g } (el.id)}<path d="M{el.pos[0] + g.body.x} {el.pos[1] + g.body.y + g.body.h / 2} h{g.body.w}" />{/each}
          {#each litHere.wires as pts}<path d="M{pts.map((p) => p.join(" ")).join("L")}" />{/each}
        </g>
        {#key editor.logic.lit}
          {#each [...litHere.parts.filter((x) => !x.bar), ...litHere.arrows] as { el, g } (el.id)}
            <rect class="jumped" x={el.pos[0] + g.body.x - 1.2} y={el.pos[1] + g.body.y - 1.2} width={g.body.w + 2.4} height={g.body.h + 2.4} rx="1" />
          {/each}
        {/key}
      {/if}
      {#if highlighted}
        {@const { el, g } = highlighted}
        <!-- Round the part's body, as the alignment tools see its edges (design-v0.3 §5). -->
        <rect
          class="jumped"
          x={el.pos[0] + g.body.x - 1.2}
          y={el.pos[1] + g.body.y - 1.2}
          width={g.body.w + 2.4}
          height={g.body.h + 2.4}
          rx="1"
        />
      {/if}
      {#if !gesture || gesture.kind === "elsize"}
        {@const sz = resizable()}
        {#if sz}
          {@const g = gesture?.kind === "elsize" ? gesture : null}
          {@const w = Math.max(2, sz.size[0] + (g?.delta[0] ?? 0))}
          {@const h = Math.max(g?.plate || sz.el.symbol === SHOWN_PLATE ? 0 : 2, sz.size[1] + (g?.delta[1] ?? 0))}
          {#if g?.plate}<g class="ghost"><ElementView el={{ ...sz.el, id: "ghost", params: { ...sz.el.params, w } }} project={editor.project} /></g>{/if}
          {#if g}<rect class="band" x={sz.el.pos[0]} y={sz.el.pos[1]} width={w} height={h} />{/if}
          <rect class="handle corner" x={sz.el.pos[0] + w - 0.6} y={sz.el.pos[1] + h - 0.6} width="1.2" height="1.2" />
        {/if}
      {/if}
      {#if !gesture || gesture.kind === "point"}
        {@const pp = pointed()}
        {#if pp}
          {#if pointGhost}<g class="ghost"><ElementView el={pointGhost} project={editor.project} /></g>{/if}
          {#each pointGhost ? partPoints(pointGhost)! : pp.points as q, i (i)}
            <rect class="handle corner" x={q[0] - 0.6} y={q[1] - 0.6} width="1.2" height="1.2" />
          {/each}
        {/if}
      {/if}
      {#if polyDraft.length}
        {@const to = pointer ? clampToArea(snapVec(pointer)) : null}
        <polyline class="rubber" points={[...polyDraft, ...(to ? [to] : [])].map((q) => q.join(",")).join(" ")} />
        {#each polyDraft as q, i (i)}
          <circle class="hover" class:start={i === 0} cx={q[0]} cy={q[1]} r="0.5" />
        {/each}
      {/if}
      {#if gaNew}
        <rect class="band" x={gaNew.x} y={gaNew.y} width={Math.max(0.2, gaNew.w)} height={Math.max(0.2, gaNew.h)} />
      {/if}
      {#if picture && here}
        <!-- The panel's canvas (v0.9 E12): each surface's name over its top left, dragged to move it on the net (not in
             Simulate), a padlock by one that's locked, a click on it locking and unlocking it (v0.9 E82, E84). -->
        {#each tags as g (g.s.page.id)}
          {@const s = g.s}
          {@const moved = surfDrag?.id === s.page.id ? surfDrag : null}
          {@const dx = moved ? moved.at[0] - moved.from[0] : 0}
          {@const dy = moved ? moved.at[1] - moved.from[1] : 0}
          {#if moved}
            {@const [x1, y1] = panelUnits(s.x + s.w, s.y + s.h)}
            <rect class="band" x={g.x + dx} y={g.y + dy} width={x1 - g.x} height={y1 - g.y} />
          {/if}
          <g transform="translate({g.x + dx - 6} {g.y + dy - 9}) scale({px})">
            {#if g.own}<rect class="surface-box" x="-5" y={-TAG - 10} width={g.text.length * TAG * 0.58 + 10 + (g.lock ? 17 : 0)} height={TAG + 8} rx="3" />{/if}
            <text
              class="surface-tag"
              class:here={g.own}
              x={g.lock ? 17 : 0}
              y="-7"
              font-size={TAG}
              role="button"
              tabindex="-1"
              class:locked={!!s.page.locked || editor.panelView !== "net"}
              onpointerdown={(e) => {
                if (e.button !== 0 || sim) return;
                e.stopPropagation();
                // A preset shows its surfaces together (v0.9 E116): they're moved on the net.
                if (editor.panelView !== "net") {
                  if (!g.own) workOn(s);
                  else editor.flash("Surfaces are moved on the Net");
                  return;
                }
                // Locked in place (v0.9 E12): it isn't moved; it's said why.
                if (s.page.locked) {
                  editor.flash(`${g.name} is locked in place: click the padlock by its name to move it`);
                  return;
                }
                const at = toUnits(e);
                surfDrag = { id: s.page.id, from: at, at };
              }}
            ><title>{g.name}</title>{g.text}</text>
            {#if g.lock}
              <!-- svelte-ignore a11y_click_events_have_key_events -->
              <g
                class="padlock"
                class:open={!s.page.locked}
                transform="translate(0 {-TAG - 5})"
                role="button"
                tabindex="-1"
                aria-label={s.page.locked ? `Unlock ${g.name}` : `Lock ${g.name} in place`}
                onpointerdown={(e) => e.stopPropagation()}
                onclick={() => !sim && editor.apply((p) => lockSurface(p, s.page.id, !s.page.locked))}
              >
                <title>{s.page.locked ? "Locked in place: click to unlock it" : "Click to lock it in place"}</title>
                <rect class="hitbox" x="-2" y="-2" width="17" height="17" />
                <path d={s.page.locked ? "M4 6 V4 a2.5 2.5 0 0 1 5 0 V6" : "M4 6 V4 a2.5 2.5 0 0 1 5 0"} />
                <rect class="body" x="2" y="6" width="9" height="6.5" rx="1" />
              </g>
            {/if}
          </g>
        {/each}
        <!-- What a finding names on the other surfaces (v0.9 E121), picked with the one gone to. -->
        {#each picture as s (s.page.id)}
          {#if s.page.id !== page.id}
            {#each (s.page.gaItems ?? []).filter((i) => selected.has(i.id)) as it (it.id)}
              {@const r = partBox(s, it)}
              <rect class="sel through" x={r.x - 0.3} y={r.y - 0.3} width={r.w + 0.6} height={r.h + 0.6} />
            {/each}
          {/if}
        {/each}
      {/if}
      {#if levelGuide}
        <!-- Level with a part on the next surface (v0.9 E8): offered, nothing moves to it (R31). -->
        <line class="snap-guide level-across" x1={levelGuide[0]} y1={levelGuide[1]} x2={levelGuide[2]} y2={levelGuide[3]} />
      {/if}
      {#each guideLines as q, i (i)}
        <!-- What's snapped to, outlined; the guide to it, ticked where it ends on it (v0.8 E177). -->
        <rect class="snap-target" x={q.target.x - 0.25} y={q.target.y - 0.25} width={q.target.w + 0.5} height={q.target.h + 0.5} />
        <line class="snap-guide" x1={q.l[0]} y1={q.l[1]} x2={q.l[2]} y2={q.l[3]} />
        <line class="snap-guide" x1={q.tick[0]} y1={q.tick[1]} x2={q.tick[2]} y2={q.tick[3]} />
      {/each}
      {#if dimPreview}
        {#if dimPreview.layout}
          <g class="dim-ghost">
            {#each dimPreview.layout.lines as l, i (i)}<line x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} />{/each}
            {#each dimPreview.layout.texts as t, i (i)}
              <text x={t.at[0]} y={t.at[1]} text-anchor="middle" transform={t.vertical ? `rotate(-90 ${t.at[0]} ${t.at[1]})` : undefined}>{t.text}</text>
            {/each}
          </g>
        {/if}
        {#if frame}
          {#each dimDraft as c, i (i)}
            {@const p0 = { x: c.h?.v ?? c.mm[0], y: c.v?.v ?? c.mm[1], w: 0, h: 0 }}
            {@const at = gaRect(dimThrough ? toFrameMm(dimThrough, p0) : p0)}
            {#if at}<circle class="hover start" cx={at.x} cy={at.y} r="0.5" />{/if}
          {/each}
          {@const sn = dimPreview.snap}
          {@const s0 = { x: sn.h?.v ?? sn.mm[0], y: sn.v?.v ?? sn.mm[1], w: 0, h: 0 }}
          {@const sp = gaRect(dimThrough ? toFrameMm(dimThrough, s0) : s0)}
          {#if sp && (sn.h || sn.v)}<circle class="hover" cx={sp.x} cy={sp.y} r="0.5" />{/if}
        {/if}
      {/if}
      {#if editor.gaPlace && frame && offered && !(pointer && !onOffered(sheetToGa(frame, pointer)))}
        <!-- The place offered (v0.8 E196, E197), until the pointer moves off it; a door device's pitch measured. -->
        {@const r = gaRect({ id: "", kind: "device", ...offered })}
        {#if r}<rect class="stamp offered" x={r.x} y={r.y} width={r.w} height={r.h} />{/if}
        {#if offered.pitch}
          {@const a = gaRect({ id: "", kind: "device", x: offered.pitch.from[0], y: offered.pitch.from[1], w: 0, h: 0 })}
          {@const b = gaRect({ id: "", kind: "device", x: offered.pitch.to[0], y: offered.pitch.to[1], w: 0, h: 0 })}
          {#if a && b}
            <line class="pitch" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
            <text class="pitch-text" x={(a.x + b.x) / 2 + (a.x === b.x ? 0.8 : 0)} y={(a.y + b.y) / 2 - (a.y === b.y ? 0.8 : 0)} text-anchor={a.x === b.x ? "start" : "middle"}>{Number(offered.pitch.mm.toFixed(1))}</text>
          {/if}
        {/if}
      {:else if trunkPreview}
        <!-- A run being drawn (v0.8 E194), from its first click to the pointer, butted to what it meets. -->
        {@const r = gaRect({ id: "", kind: "trunking", ...trunkPreview })}
        {#if r}<rect class="stamp" x={r.x} y={r.y} width={r.w} height={r.h} />{/if}
      {:else if editor.gaPlace && pointer && frame}
        {@const pl = editor.gaPlace}
        {@const mm = sheetToGa(frame, pointer)}
        {@const r = gaRect({ id: "", kind: "device", x: mm[0] - pl.w / 2, y: mm[1] - pl.h / 2, w: pl.w, h: pl.h })}
        {#if r}<rect class="stamp" x={r.x} y={r.y} width={r.w} height={r.h} />{/if}
      {/if}
      {#each gaOnTrunk as t (t.id)}
        <!-- It would land on trunking (v0.8 E287): amber, a warning, as it's carried. -->
        {@const r = gaRect(t)}
        {#if r}<rect class="ontrunk" x={r.x} y={r.y} width={r.w} height={r.h} />{/if}
      {/each}
      {#each pickedGaps as q, i (i)}
        <!-- The picked item's distances (v0.8 E216): click one, type a figure in mm, Enter to move it there. -->
        {@const a = gaRect({ id: "", kind: "rail", x: q.from[0], y: q.from[1], w: 0, h: 0 })}
        {@const b = gaRect({ id: "", kind: "rail", x: q.to[0], y: q.to[1], w: 0, h: 0 })}
        {#if a && b && (Math.abs(a.x - b.x) > 0.3 || Math.abs(a.y - b.y) > 0.3)}
          <line class="pitch" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
          <!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
          <text class="pitch-text typable" x={(a.x + b.x) / 2 + (a.x === b.x ? 0.6 : 0)} y={(a.y + b.y) / 2 - (a.y === b.y ? 0.6 : 0)} text-anchor={a.x === b.x ? "start" : "middle"} dominant-baseline="central" onpointerdown={(e) => (e.stopPropagation(), e.preventDefault())} onclick={(e) => openGapEdit(q, e)}>{q.gap}</text>
        {/if}
      {/each}
      {#each dragDistances as q, i (i)}
        <!-- A distance while dragging (v0.8 E198): a thin measuring line and its figure, gone when the drag ends. -->
        {@const a = gaRect({ id: "", kind: "rail", x: q.from[0], y: q.from[1], w: 0, h: 0 })}
        {@const b = gaRect({ id: "", kind: "rail", x: q.to[0], y: q.to[1], w: 0, h: 0 })}
        {#if a && b && (Math.abs(a.x - b.x) > 0.3 || Math.abs(a.y - b.y) > 0.3)}
          <line class="pitch" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
          <text class="pitch-text" x={(a.x + b.x) / 2 + (a.x === b.x ? 0.6 : 0)} y={(a.y + b.y) / 2 - (a.y === b.y ? 0.6 : 0)} text-anchor={a.x === b.x ? "start" : "middle"} dominant-baseline="central">{q.gap}</text>
        {/if}
      {/each}
      {#if railMid}
        <!-- Held midway (v0.8 E201): the two gaps, equal, measured; to the outside of a rail and its earth bar (E208). -->
        {@const { m, r } = railMid}
        {@const along = m.axis === "y" ? r.x + r.w / 2 : r.y + r.h / 2}
        {#each [[m.a, m.lo], [m.hi, m.b]] as [p, q], i (i)}
          {@const s0 = gaRect(m.axis === "y" ? { id: "", kind: "rail", x: along, y: p!, w: 0, h: q! - p! } : { id: "", kind: "rail", x: p!, y: along, w: q! - p!, h: 0 })}
          {#if s0}
            <line class="pitch" x1={s0.x} y1={s0.y} x2={s0.x + s0.w} y2={s0.y + s0.h} />
            <text class="pitch-text" x={s0.x + s0.w / 2 + (m.axis === "y" ? 0.6 : 0)} y={s0.y + s0.h / 2 - (m.axis === "x" ? 0.6 : 0)} text-anchor={m.axis === "y" ? "start" : "middle"} dominant-baseline="central">{m.gap}</text>
          {/if}
        {/each}
      {/if}
      {#if cloudPreview}
        <path class="cloud-ghost" d={cloudPath(cloudPreview)} />
      {/if}
      {#if cutIn}
        <!-- The cut, while it's carried (v0.9 E393): the wire lit, the piece that goes, where its ends join. -->
        <polyline class="cutwire" points={cutIn.pts.map((q) => q.join(",")).join(" ")} />
        <polyline class="cutgap" points={cutIn.gap.map((q) => q.join(",")).join(" ")} />
        {#each cutIn.ends as q, i (i)}<circle class="cutend" cx={q[0]} cy={q[1]} r="0.55" />{/each}
      {/if}
      {#if ghost}
        <g class="ghost"><ElementView el={ghost} project={editor.project} /></g>
      {/if}
      {#each goneBoxes as b (b.key)}
        <rect class="sim-dead-hit" x={b.r.x} y={b.r.y} width={b.r.w} height={b.r.h}><title>{b.text}</title></rect>
      {/each}
      {#if pickedWire && !endOver}
        <!-- A picked wire's two ends (v0.9 E233): each dragged to another terminal. -->
        {#each endsOf(pickedWire) as e (e.end)}
          <rect class="handle" x={e.at[0] - 0.45} y={e.at[1] - 0.45} width="0.9" height="0.9" />
        {/each}
      {/if}
      {#if editor.tool === "wire" || endOver}
        {#each page.elements as el (el.id)}
          {@const g = geoms.get(el.id)}
          {#if g && !isBar(el) && !offset(el.id)}
            <!-- By position, not name: a part with two terminals of one number mustn't blank the tool (A43). -->
            {#each g.terminals.filter((x) => !isGone(x.name)) as t, ti (ti)}
              <circle class="term" cx={el.pos[0] + t.at[0]} cy={el.pos[1] + t.at[1]} r="0.3" />
            {/each}
          {/if}
        {/each}
        {#if rubber}
          <polyline class="rubber" points={rubber.map((p) => p.join(",")).join(" ")} />
        {/if}
        {#if hover}
          <circle class="hover" cx={hover.at[0]} cy={hover.at[1]} r="0.6" />
        {/if}
        {#if endOver?.at}
          <circle class="hover" cx={endOver.at[0]} cy={endOver.at[1]} r="0.6" />
        {/if}
        {#if pending}
          <circle class="hover start" cx={pending.at[0]} cy={pending.at[1]} r="0.6" />
        {/if}
      {/if}
      {#if editor.tool === "stamp" && editor.stamp && pointer}
        {@const at = snapVec(pointer)}
        <rect class="stamp" x={at[0]} y={at[1]} width={editor.stamp.size[0]} height={editor.stamp.size[1]} />
      {/if}
      {#if newSection}
        <rect class="band" x={newSection.x} y={newSection.y} width={newSection.w} height={newSection.h} />
      {/if}
      {#if band}
        {@const r = bandRect(band.start, band.cur)}
        <rect class="band" x={r.x} y={r.y} width={r.w} height={r.h} />
      {/if}
    {/snippet}
  </Sheet>
</svg>
{#if ctxMenu}
  <!-- Align and distribute on the right-click menu (v0.8 E199); a click anywhere else closes it. -->
  <div class="ctx-menu" style:left="{ctxMenu.x}px" style:top="{ctxMenu.y}px" role="menu">
    {#each CTX_ALIGN as [how, name] (how)}<button role="menuitem" onclick={() => ctxDo((p) => alignGaItems(p, editor.pageId, ctxIds(), how, editor.pickedByBox))}>{name}</button>{/each}
    {#if ctxMenu.n >= 3}
      <hr />
      <button role="menuitem" onclick={() => ctxDo((p) => distributeGaItems(p, editor.pageId, ctxIds(), "across"))}>Distribute across</button>
      <button role="menuitem" onclick={() => ctxDo((p) => distributeGaItems(p, editor.pageId, ctxIds(), "down"))}>Distribute down</button>
    {/if}
  </div>
  <div class="ctx-veil" role="presentation" onpointerdown={() => (ctxMenu = null)} oncontextmenu={(e) => { e.preventDefault(); ctxMenu = null; }}></div>
{/if}
{#if sheetMenuAt}
  <!-- The sheet's right-click menu (v0.9 E497): what was under the pointer, each item with its key; a click anywhere else
       or Esc closes it, Esc taken by the menu alone, so what's picked stays picked. -->
  <div class="ctx-menu sheet-menu" style:left="{Math.max(4, Math.min(sheetMenuAt.x, window.innerWidth - 260))}px" style:top="{Math.max(4, Math.min(sheetMenuAt.y, window.innerHeight - 16 - sheetMenuAt.items.length * 27))}px" role="menu" use:dismiss={{ isOpen: () => !!sheetMenuAt, close: () => (sheetMenuAt = null) }}>
    {#each sheetMenuAt.items as it (it.id)}
      {#if it.sep && it !== sheetMenuAt.items[0]}<hr />{/if}
      {#if it.head}<span class="ctx-head">{it.head}</span>{/if}
      <button role="menuitem" class:sub={it.id.startsWith("align:")} onclick={() => sheetMenuDo(it.id)}><span>{it.label}</span>{#if it.key}<kbd>{it.key}</kbd>{/if}</button>
    {/each}
  </div>
  <div class="ctx-veil" role="presentation" onpointerdown={() => (sheetMenuAt = null)} oncontextmenu={(e) => { e.preventDefault(); sheetMenuAt = null; }}></div>
{/if}
  {#if gapEdit}
    <!-- A distance typed (v0.8 E216): Enter moves the item so the gap is this, Esc leaves it. -->
    <!-- svelte-ignore a11y_autofocus -->
    <input class="gap-edit" style:left="{gapEdit.left}px" style:top="{gapEdit.top}px" bind:value={gapEdit.text} onkeydown={gapKey} onblur={() => (gapEdit = null)} autofocus aria-label="Distance in mm" />
  {/if}
<!-- The hint box (v0.8 E207) is gone (E289): hints are the bottom bar's left side, one place (R6). -->
{#if atlas && isActive}
  <Atlas
    bind:away={editor.logic.overviewAway}
    project={editor.project}
    {page}
    {view}
    {viewH}
    sheet={page.surface ? page.title : `${page.number} / ${sheetCount(editor.project)}`}
    panel={overview}
    onmove={(x, y) => (view = { ...view, x, y })}
  />
{/if}
</div>

<style>
  .ctx-menu {
    position: fixed;
    z-index: calc(var(--z-popup) + 1); /* v0.9 E64 */
    display: flex;
    flex-direction: column;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 4px;
    box-shadow: 0 4px 14px var(--shadow);
    padding: 4px 0;
    min-width: 150px;
  }
  .ctx-menu button {
    border: none;
    background: none;
    text-align: left;
    padding: 4px 12px;
    font-size: 13px;
    border-radius: 0;
  }
  .ctx-menu button:hover {
    background: var(--picked);
  }
  /* The sheet's menu (v0.9 E497): each item's key at its right, as a key; Align's six under its heading. */
  .sheet-menu button {
    display: flex;
    align-items: center;
    gap: 18px;
    justify-content: space-between;
  }
  .sheet-menu button.sub {
    padding-left: 22px;
  }
  .sheet-menu kbd {
    font-size: 11px;
    color: var(--text-3);
  }
  .ctx-head {
    padding: 2px 12px;
    font-size: 11px;
    color: var(--text-3);
  }
  .ctx-menu hr {
    border: none;
    border-top: 1px solid var(--line);
    margin: 3px 0;
  }
  .ctx-veil {
    position: fixed;
    inset: 0;
    z-index: var(--z-popup); /* v0.9 E64 */
  }
  .wrap {
    position: relative;
    width: 100%;
    height: 100%;
  }
  /* The hint box (v0.8 E207): small, bottom right of the sheet, passing clicks through. */
  /* A distance being typed (v0.8 E216), over its figure. */
  .gap-edit {
    position: absolute;
    transform: translate(-50%, -50%);
    width: 64px;
    padding: 2px 4px;
    border: 1px solid var(--accent);
    border-radius: 3px;
    font: 12px system-ui, sans-serif;
    text-align: center;
    box-shadow: 0 1px 4px var(--shadow);
    z-index: 5;
  }
  .pitch-text.typable {
    pointer-events: auto;
    cursor: text;
  }
  .canvas {
    /* On screen the sheet is the paper chosen in Settings (v0.6 E42; warm off-white to start, note 63) on .wrap, for the overview too; print and PDF stay white. */
    width: 100%;
    height: 100%;
    display: block;
    touch-action: none;
    user-select: none;
  }
  /* Drawing and placing (v0.9 E118): a light cross with a dark edge, seen on any colour of sheet; the system's crosshair was lost on *Dim*. */
  .canvas.crosshair {
    cursor: var(--draw-cursor), crosshair;
  }
  .canvas.grab {
    cursor: grab;
  }
  .canvas.move {
    cursor: move;
  }
  .canvas.ns {
    cursor: ns-resize;
  }
  .canvas.ew {
    cursor: ew-resize;
  }
  .canvas.nwse {
    cursor: nwse-resize;
  }
  .canvas.nesw {
    cursor: nesw-resize;
  }
  .dim-ghost line {
    stroke: var(--accent);
    stroke-width: 0.1;
  }
  .dim-ghost text {
    fill: var(--accent);
    font-size: var(--detail);
    font-family: var(--drawing-font);
  }
  .cloud-ghost {
    fill: none;
    stroke: var(--accent);
    stroke-width: 0.25;
    stroke-dasharray: 0.8 0.5;
  }
  .hovered {
    fill: color-mix(in srgb, var(--accent) 8%, transparent);
    stroke: var(--accent);
    stroke-width: 0.35;
    stroke-dasharray: 0.8 0.5;
    pointer-events: none;
  }
  /* Lit from the logic (v0.9 E863): a wide amber band along each wire and rail, the ink over it still read. */
  .lit path {
    fill: none;
    stroke: var(--logic-band);
    stroke-width: 1.9;
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  /* See-through as one, so where two cross it's no darker. */
  .lit {
    opacity: 0.55;
    pointer-events: none;
    animation: lit 0.9s ease-in-out 3;
  }
  @keyframes lit {
    50% {
      opacity: 0.2;
    }
  }
  /* What the line you're on works: a steady ring, under what's lit. */
  .aimed {
    fill: color-mix(in srgb, var(--accent) 10%, transparent);
    stroke: var(--accent);
    stroke-width: 0.45;
    pointer-events: none;
  }
  .jumped {
    fill: color-mix(in srgb, var(--warn) 12%, transparent);
    stroke: var(--warn);
    stroke-width: 0.35;
    pointer-events: none;
    animation: jumped 0.9s ease-in-out 4;
  }
  @keyframes jumped {
    50% {
      stroke-width: 0.9;
      fill: color-mix(in srgb, var(--warn) 35%, transparent);
    }
  }
  .desk {
    fill: var(--line);
  }
  .sel {
    fill: color-mix(in srgb, var(--accent) 8%, transparent);
    stroke: var(--accent);
    stroke-width: 0.12;
    stroke-dasharray: 0.5 0.3;
  }
  /* A layout's outlines, over it (v0.8 E225): the outline only, so the drawing under it isn't tinted. */
  .sel.through {
    fill: none;
  }
  .sel-wire {
    fill: none;
    stroke: color-mix(in srgb, var(--accent) 35%, transparent);
    stroke-width: 0.9;
    stroke-linejoin: round;
  }
  .ontrunk {
    fill: color-mix(in srgb, var(--warn) 12%, transparent);
    stroke: var(--warn);
    stroke-width: 0.25;
  }
  .stamp {
    fill: color-mix(in srgb, var(--good) 8%, transparent);
    stroke: var(--good);
    stroke-width: 0.15;
    stroke-dasharray: 0.8 0.4;
  }
  .stamp.offered {
    fill: color-mix(in srgb, var(--accent) 10%, transparent);
    stroke: var(--accent);
  }
  .pitch {
    stroke: var(--accent);
    stroke-width: 0.12;
    stroke-dasharray: 0.5 0.3;
  }
  .pitch-text {
    fill: var(--accent);
    font-size: 1.6px;
  }
  .sim-pin {
    fill: none;
    stroke: none;
  }
  /* A point that's on fills its whole box in blue (v0.6 E17): red is live, amber clicked. */
  .sim-pin {
    mix-blend-mode: multiply;
    stroke-dasharray: none;
  }
  .sim-pin.on {
    fill: var(--sim-pin-on);
    stroke: var(--sim-pin-edge);
    stroke-width: 0.15;
  }
  .sim-ring {
    fill: none;
    stroke: var(--sim-ring);
    stroke-width: 0.15;
    stroke-dasharray: none;
  }
  .sim-dead line {
    stroke: var(--sim-dead);
    stroke-width: 0.22;
    stroke-linecap: round;
    pointer-events: none;
  }
  .sim-dead-hit {
    fill: transparent;
    stroke: none;
    pointer-events: all;
  }
  .sim-never {
    fill: none;
    stroke: var(--sim-bad);
    stroke-width: 0.3;
    stroke-dasharray: 0.8 0.4;
  }
  /* An energised coil or transformer: filled with the live glow, not red (v0.8 E202). */
  .sim-on {
    fill: var(--sim-on);
    stroke: none;
  }
  .sim-glow {
    opacity: 0.45;
    filter: blur(0.6px);
  }
  .sim-ring {
    fill: none;
    stroke: var(--sim-ring);
    stroke-width: 0.15;
    stroke-dasharray: 0.4 0.3;
  }
  .sim-rail {
    stroke-width: 0.3;
    stroke-linecap: square;
  }
  .sim-rail.bar {
    stroke-width: 0.6;
  }
  .sim-rail.second {
    stroke-dasharray: 1 1;
    stroke-linecap: butt;
  }
  /* E228: as a wire's (Sheet.svelte, SIM_LOOK): a fainter, narrower glow; a light rail's edge thin and mid-grey. */
  .sim-rail-glow {
    stroke: var(--sim-glow);
    stroke-opacity: 0.4;
    stroke-width: 0.8;
    stroke-linecap: round;
  }
  .sim-rail-glow.bar {
    stroke-width: 1.3;
  }
  .sim-rail-edge {
    stroke: var(--sim-edge);
    stroke-width: 0.36;
    stroke-linecap: square;
  }
  .sim-rail-edge.bar {
    stroke-width: 0.66;
  }
  /* A dead rail thin and grey, as a dead wire is (E228): the paper first, so the drafted heavy line doesn't show. */
  .sim-rail-blank {
    stroke: var(--paper);
    stroke-width: 0.75;
    stroke-linecap: square;
  }
  .sim-rail-blank.bar {
    stroke-width: 1.05;
  }
  .sim-rail-dead {
    stroke: var(--sim-dead-rail);
    stroke-width: 0.135;
    stroke-linecap: square;
  }
  .countdown rect {
    fill: var(--sim-countdown);
    opacity: 0.85;
  }
  .countdown text {
    fill: var(--sim-countdown-text);
    font-size: 1.4px;
    font-family: var(--drawing-font);
  }
  .sim-input {
    fill: none;
    stroke: var(--sim-input);
    stroke-width: 0.15;
    stroke-dasharray: 0.5 0.3;
    cursor: pointer;
  }
  .sim-flag line {
    stroke: var(--sim-input);
    stroke-width: 0.25;
  }
  .sim-flag path {
    fill: var(--sim-input);
    stroke: var(--sim-input);
    stroke-width: 0.2;
  }
  .sim-flag.running path {
    fill: none;
  }
  .sim-input.active {
    fill: var(--sim-input-on);
    stroke-dasharray: none;
  }
  .labelblock {
    fill: none;
    stroke: var(--accent);
    stroke-width: 0.1;
    stroke-dasharray: 0.4 0.3;
    cursor: move;
  }
  .labelblock.moving {
    stroke-width: 0.15;
  }
  /* A rail's colour code slides along its rail (v0.8 E155). */
  .labelblock.code {
    cursor: ew-resize;
  }
  .handle {
    fill: var(--panel);
    stroke: var(--accent);
    stroke-width: 0.15;
  }
  /* A snap guide while an edge or centre line matches (v0.8 E91). */
  /* A surface's name on the panel's canvas (v0.9 E12): grabbed to move it. */
  .surface-tag {
    fill: var(--text-3);
    font-weight: 600;
    cursor: grab;
    user-select: none;
  }
  .surface-tag.locked {
    cursor: default;
  }
  .surface-tag:focus,
  .padlock:focus {
    outline: none;
  }
  /* On the panel, drawn at 1 to 1 and looked at from far out, what's picked is outlined at one width on screen (v0.9 E84, E121). */
  .panelled .sel,
  .panelled .handle,
  .panelled .snap-guide {
    vector-effect: non-scaling-stroke;
    stroke-width: 1.5px;
  }
  .panelled .sel {
    stroke-dasharray: 5px 3px;
  }
  .panelled .sim-input {
    vector-effect: non-scaling-stroke;
    stroke-width: 1.5px;
    stroke-dasharray: 5px 3px;
  }
  .panelled .sim-input.active {
    stroke-dasharray: none;
  }
  .surface-box {
    fill: var(--panel);
    stroke: var(--accent);
    stroke-width: 1;
    pointer-events: none;
  }
  .padlock {
    cursor: pointer;
    fill: none;
    stroke: var(--text-2);
    stroke-width: 1.4;
  }
  .padlock .body {
    fill: var(--text-2);
  }
  .padlock.open .body {
    fill: none;
  }
  .padlock .hitbox {
    fill: transparent;
    stroke: none;
  }
  .padlock:hover {
    stroke: var(--accent);
  }
  .surface-tag.here {
    fill: var(--accent);
  }
  .snap-guide {
    stroke: var(--guide);
    stroke-width: 0.12;
    pointer-events: none;
  }
  .snap-target {
    fill: none;
    stroke: var(--guide);
    stroke-width: 0.1;
    stroke-dasharray: 0.4 0.3;
    pointer-events: none;
  }
  .band {
    fill: color-mix(in srgb, var(--accent) 6%, transparent);
    stroke: var(--accent);
    stroke-width: 0.1;
  }
  .ghost {
    opacity: 0.45;
    pointer-events: none;
  }
  .term {
    fill: none;
    stroke: var(--accent);
    stroke-width: 0.08;
  }
  .hover {
    fill: color-mix(in srgb, var(--warn) 25%, transparent);
    stroke: var(--warn);
    stroke-width: 0.12;
  }
  .hover.start {
    fill: color-mix(in srgb, var(--good) 30%, transparent);
    stroke: var(--good);
  }
  /* A part carried over a wire it cuts into (v0.9 E393): the wire lit, the piece that goes dashed, its new ends dots. */
  .cutwire {
    fill: none;
    stroke: var(--accent);
    stroke-width: 0.45;
    opacity: 0.55;
    pointer-events: none;
  }
  .cutgap {
    fill: none;
    stroke: var(--error);
    stroke-width: 0.3;
    stroke-dasharray: 0.5 0.4;
    pointer-events: none;
  }
  .cutend {
    fill: var(--accent);
    pointer-events: none;
  }
  .rubber {
    fill: none;
    stroke: var(--warn);
    stroke-width: 0.15;
    stroke-dasharray: 0.6 0.4;
  }
  /* Simulate's load figures (v0.8 E281): 1.8 mm, regular, ink blue, with a hairline of the paper round each so a line
     under it reads past it, and no slab. The drawing's colours, not the theme's. */
  .supplyload {
    font-size: 1.8px;
    font-weight: 400;
    fill: var(--sim-figure);
    paint-order: stroke;
    stroke: var(--paper);
    stroke-width: 0.18px;
  }
  /* Over its rating: a warning, dark amber; red is kept for faults (v0.8 E107's rule). */
  .supplyload.over {
    fill: var(--sim-figure-warn);
  }
  /* A load with no draw (v0.8 E118, E281): dark amber at the same weight, readable, as it's a warning. */
  .supplyload.nodraw {
    fill: var(--sim-figure-warn);
  }
</style>
