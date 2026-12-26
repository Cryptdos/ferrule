<script lang="ts">
  import { plateCut, platePath } from "../../core/plateshape";
  import ElementView from "./ElementView.svelte";
  import { moduleTypeName } from "../../core/modules";
  import type { Element, GaItem, Page, Project } from "../../core/model";
  import { plantLabel } from "../../core/model";
  import {
    GA_ORIGIN,
    cutoutText,
    cutoutString,
    deviceCutout,
    dimLayout,
    doorOwner,
    drawnGaItems,
    gaFrame,
    gaSize,
    plateRect,
    detailLabel,
    frameCaption,
    frameView,
    buttonColourOf,
    isDoorMeter,
    isLitButton,
    isDoorView,
    isSideView,
    isWallView,
    frameMembers,
    throughPage,
    leverOf,
    camSize,
    earthBarHoles,
    railSlots,
    RAIL_SLOT,
    mmToUnits,
    parseCutout,
    scaleText,
    paneName,
    panelPlates,
    plateCell,
    plateNames,
    sheetLeaves,
    sheetPanes,
    shownPane,
    plateTextLayout,
    doorDeviceLayout,
    throughPlate,
    doorDevicePart,
    doorCode,
    doorLegendText,
    plateUnder,
    legendLines,
    legendTextMm,
    legendMm,
    legendSizes,
    legendSymbolRoom,
    legendText,
    legendPad,
    selectorPlate,
    selectorAngle,
    handleAngles,
    handlePoints,
    plateShowsText,
    plateTag,
    type DrawnGaItem, plateCutBand } from "../../core/ga";
  import { textUnits } from "../../core/geometry";
  import { CAP_HEIGHT, textWidth } from "../../core/textwidth";
  import { displayTag } from "../../core/tags";
  import { fitPlateText, fitPlateWords, plateRoom, legendPlateBox, plateColours, plateHoles, plateLineSizes, plateLinesLayout, plateTextBox, symbolBox, symbolPaths } from "../../core/plates";
  import { resolveFields } from "../../core/fields";
  import { lampIn } from "../../core/xref";
  import { PAN_LINE, PAN_NUMBER, lineAt, numberAt, panFreePoles, panName, panOf, panParts, panSeats, wayCoverBox } from "../../core/pan";
  import { labelPlaces } from "../../core/devicelabels";
  import { lampGlow } from "../lamps";
  import { deviceById, doorCutout, gaWords, lampColourOf, railNumber } from "../../core/ga";
  import { LAYOUT_COLOURS, inkFor } from "../../core/models3d";
  import { jumperSpan, placedStripOf, placedStrips, stripItem, stripSettingsOf, type PlacedStrip, PARTITION_PROUD } from "../../core/strips";
  import { jumpersOn } from "../../core/jumpers";
  import { stripFieldSide, stripPieceShapes, type StripSide, type TermShape } from "../../core/termdraw";
  import { stripHasField } from "../../core/strips";
  import { stripClear } from "../../core/termtable";
  import { blockLine, stripLine, lowerFirst } from "../../core/stripnums";
  import { barColour } from "../../core/wirecolours";
  import GaLayer from "./GaLayer.svelte";

  /** A GA sheet's enclosure (or door) and items, drawn at its scale (grid units, like the rest of the sheet). */
  let {
    project,
    page: sheet,
    preview = null,
    lit = null,
    ops = null,
    positions = null,
    live = null,
    zoomScale,
    frameDims = [],
    names = false,
    whole,
    screen,
  }: {
    project: Project;
    page: Page;
    /**
     * Drawn inside a detail frame (design-v0.3 §6): the sheet at this scale
     * instead of its own, without its title, size, dimensions or detail boxes.
     */
    zoomScale?: number;
    /** In a frame: the dimensions that belong to it, measuring this sheet (its mm). */
    frameDims?: GaItem[];
    /** Items being dragged or sized: their temporary place, by id. */
    preview?: Map<string, GaItem> | null;
    /**
     * Simulate: schematic lamps that are lit (design-v0.3 §4). Their door
     * lamps glow in their colour; for seeing only, nothing here is clicked.
     */
    lit?: Set<string> | null;
    /** Simulate: parts operated (an isolator switched on): its handle on the door turned to I (v0.8 E173). */
    ops?: Record<string, boolean> | null;
    /** Simulate: the position each selector is in (v0.8 E255), its knob turned to it on the door. */
    positions?: Record<string, number> | null;
    /**
     * Simulate on a backplate or a side (v0.9 E11): coils energised (a relay, a contactor, a timer drawn lit), coils
     * flagged by hand (with their flag), and each breaker's, fuse's and isolator's state (closed or open).
     */
    live?: { on: Set<string>; flags: Record<string, "run" | "now">; closed: Map<string, boolean> } | null;
    /** *Names* (v0.8 E381): a device reads its part's label (or its legend) in place of its tag; on screen only. */
    names?: boolean;
    /**
     * A view (v0.9 E1): the whole surface at `zoomScale`, drawn as its own page draws it (its outline, title and size),
     * its dimensions and detail boxes too unless it's `plain`.
     */
    whole?: { plain: boolean };
    /**
     * On the panel's canvas, drawn at 1 to 1 (v0.9 E117): one screen pixel in units. A part's tag and its marks (its
     * state, its flag, a terminal's number) are then a set size on screen, kept inside its outline; what it physically
     * carries (a plate's words, a legend) stays true to scale. Unset anywhere else: a print, a sheet, a detail.
     */
    screen?: number;
  } = $props();

  const inFrame = $derived(zoomScale !== undefined && !whole);
  /** Its dimensions and detail boxes left out: in a detail's frame, or a view ticked off (v0.9 E1). */
  const bare = $derived(inFrame || !!whole?.plain);
  const page = $derived(zoomScale !== undefined ? { ...sheet, ga: { ...sheet.ga!, scale: zoomScale } } : sheet);
  const ga = $derived(page.ga!);
  const detailView = $derived(ga.view === "detail");
  const frame = $derived(gaFrame(project, page));
  const size = $derived(gaSize(project, page));
  const u = (mm: number) => mmToUnits(frame, mm);
  const X = (mm: number) => GA_ORIGIN[0] + u(mm - frame.x0);
  const Y = (mm: number) => GA_ORIGIN[1] + u(mm - (frame.y0 ?? 0));
  const W = $derived(u(frame.w));
  const H = $derived(u(frame.h));
  const byId = $derived(new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e]))));
  const drawn = $derived.by(() => {
    const items = drawnGaItems(project, page).map((d): DrawnGaItem => {
      const p = preview?.get(d.it.id);
      if (!p) return d;
      if (d.own) return { ...d, it: p };
      // A front's part moved from the door's inside (v0.9 E12): drawn where it's going, mirrored as it's seen there.
      if (d.back) {
        const W = doorOwner(project, page)?.ga?.enclosure.w ?? 0;
        return { ...d, it: { ...d.it, x: W - p.x - p.w, y: p.y } };
      }
      return d;
    });
    // Each rail's terminal strips (v0.9 E397), drawn with the parts, over their rails: from the rail. One slid on the canvas
    // (v0.9 E410) is drawn where it's going, its pieces with it.
    const strips = placedStrips(project, page).map((ps): DrawnGaItem => {
      const it = stripItem(ps);
      const p = preview?.get(it.id);
      if (!p) return { it, own: false, back: false };
      // Onto another rail, or off its own (v0.9 E461): the strip as it would be there.
      const moved = placedStripOf(p);
      if (moved) return { it: stripItem(moved), own: false, back: false };
      const d = ps.upright ? p.y - ps.y : p.x - ps.x;
      return { it: stripItem({ ...ps, x: p.x, y: p.y, pieces: ps.pieces.map((q) => ({ ...q, at: q.at + d })) }), own: false, back: false };
    });
    const at = items.findIndex((d) => d.it.kind !== "label" && d.it.kind !== "trunking" && d.it.kind !== "rail" && d.it.kind !== "earthbar" && d.it.kind !== "assembly");
    return at < 0 ? [...items, ...strips] : [...items.slice(0, at), ...strips, ...items.slice(at)];
  });
  /**
   * Where a strip is over another part or strip on its rail (v0.9 E410): hatched in red on the canvas, as Check says it
   * (E411), where it's going while it's slid. Never on paper.
   */
  const stripsOver = $derived.by(() => {
    if (!screen) return [];
    const out: { x: number; y: number; w: number; h: number }[] = [];
    for (const d of drawn) {
      const ps = placedStripOf(d.it);
      if (!ps) continue;
      for (const o of stripClear(project, ps).over)
        out.push(ps.upright ? { x: d.it.x, y: ps.rail.y + o.from, w: d.it.w, h: o.to - o.from } : { x: ps.rail.x + o.from, y: d.it.y, w: o.to - o.from, h: d.it.h });
    }
    return out;
  });
  const door = $derived(isDoorView(ga.view));
  /** A side (v0.9 E4), seen from outside: the panel's front at its left on the right side, at its right on the left. */
  const side = $derived(isSideView(ga.view));
  /** Any wall of the panel (v0.9 E150): a side, its top or bottom, an internal wall's face. */
  const wall = $derived(isWallView(ga.view));
  /** A mounting frame's posts and rails on a side or the top (v0.9 E267): what's over one is fixed to it. */
  const frameBars = $derived(frameMembers(project, page));
  /** Whether a part goes through this surface (v0.9 E5): a door laid out here, or a side; on the top, the bottom or an internal wall, only one with a cut-out (v0.9 E150). */
  const goesThrough = (it: GaItem) => throughPage(project, page, it);
  const owner = $derived(doorOwner(project, page));
  // Each door (a leaf, or one door of a modular door) the sheet shows, as it sees it (v0.4.x M13).
  const fy0 = $derived(frame.y0 ?? 0);
  const panes = $derived(
    sheetPanes(project, page).filter((p) => p.x + p.w > frame.x0 + 0.01 && p.x < frame.x0 + frame.w - 0.01 && p.y + p.h > fy0 + 0.01 && p.y < fy0 + frame.h - 0.01),
  );
  const modular = $derived(!!owner?.ga?.doors?.length);
  // The compartments' backplates behind the doors, where there's more than one (v0.9 E91): each named on the door where its
  // compartment's foot is.
  const plates = $derived(owner && panelPlates(project).length > 1 ? panelPlates(project).map((pg) => ({ pg, c: plateCell(pg) })) : []);

  /** What a device says: its tag(s), or its own text. */
  function label(it: GaItem): string {
    // A device with no schematic part (v0.4.x M5) prints its tag.
    // Short codes filled in (v0.9 E36), on screen and in print.
    if (it.kind === "device" && !it.refs?.length && !it.module && it.tag) return gaWords(project, it.tag, page);
    // A device's label isn't typed on a layout (v0.9 E28): its part's, by *Names*; text kept from before is ignored.
    if (it.text && !(it.kind === "device" && (it.refs?.length || it.module))) return gaWords(project, it.text, page);
    // A controller's module: its tag and type.
    if (it.module) {
      const m = project.plant.find((p) => p.id === it.module);
      if (m && !m.module) return plantLabel(m); // plant in the panel (v0.4.x T3)
      return m?.module ? `${m.tag || `${m.prefix || "A"}?`} ${moduleTypeName(m.module)}` : "(deleted)";
    }
    // A strip on its rail (v0.9 E397): its name.
    const ps = placedStripOf(it);
    if (ps) return ps.rs.strip;
    const els = (it.refs ?? []).map((r) => byId.get(r)).filter((e) => !!e);
    if (!els.length) return it.refs?.length ? "(deleted)" : "";
    // By its name with *Names* on (v0.8 E381): its legend, else its label, else its tag.
    // A door device is as it is either way: its text is its legend or label already (R13, E375).
    if (names && !doorDevicePart(project, it)) {
      const own = typeof els[0]!.params.legend === "string" ? els[0]!.params.legend.trim() : "";
      const nm = own || resolveFields(els[0]!.label ?? "", project).replace(/\s*\n\s*/g, " ").trim();
      if (nm) return nm;
    }
    return displayTag(els[0]!, project);
  }
  /** What's on a pan assembly, by its item (v0.9 E153). */
  const seats = $derived(new Map(panSeats(project).map((s) => [s.it.id, s.seat] as const)));
  /** A terminal's number on its strip, as it's marked: without its strip's name, which the strip itself has. */
  const terminalWord = (t: Element) => displayTag(t, project).replace(/^.*[:.]/, "");
  /** The schematic part a door device is drawn from, if it's one. */
  function doorPart(it: GaItem): { el: Element; kind: "lamp" | "pushbutton" | "selector" | "handle" } | null {
    return doorDevicePart(project, it);
  }
  /**
   * How a device's label fits: centred, across the longer side if it won't fit
   * across the box. Small boxes get smaller text so no line runs through it,
   * down to a smallest size still readable on an A4 print; below that it stays
   * at that size and knocks the lines behind it out instead.
   */
  const CHAR = 0.62;
  const BEST = $derived(screen ? 12 * screen : textUnits("tag"));
  const SMALLEST = $derived(screen ? 10 * screen : textUnits("detail"));
  /** Earth stripes for a strip's pieces, drawn in their own mm (v0.9 E413): as wide on the sheet as the layout's. */
  const GNYE_MM = $derived(1.2 / u(1));
  /** A mark's size: on the canvas (v0.9 E117) no larger than the room it has in its part; else as it's printed. */
  const markIn = (room: number) => (screen ? Math.min(SMALLEST, room) : SMALLEST);
  /** The least a door device's code is written at: on the canvas whatever fits, as its part is read by zooming in. */
  const CODE_MIN = $derived(screen ? 0 : SMALLEST);
  /** The most: a tag's set size on the canvas; on paper as large as its lens or cap holds (v0.8 E231). */
  const CODE_MAX = $derived(screen ? BEST : Infinity);
  /** A part's tag at its foot, inside its outline, on the canvas (v0.9 E117: it's under the part on paper). */
  const footTag = (text: string, w: number, h: number) => Math.min(BEST, (w * 0.92) / (Math.max(1, text.length) * CHAR), h * 0.3);
  /** Where a name's baseline goes to have its capitals' middle at `cy` (v0.9 E245): the font's own middle line is higher, so a tag sat high in its box. */
  const onCaps = (cy: number, size: number) => cy + (size * CAP_HEIGHT) / 2;
  /** A name at the smallest size that's still inside its box (v0.9 E245), its capitals clear of the box's lines: nothing's knocked out round it. */
  const insideAt = (text: string, size: number, len: number, across: number) => size * CAP_HEIGHT <= across * 0.86 && Math.max(1, text.length) * CHAR * size <= len * 0.98;
  /** A cam switch's body (v0.9 E378), where the item is one: drawn as itself on a layout (v0.9 E369). */
  const camOf = (it: GaItem) => camSize(project, it);
  /** A tag's width as the canvas measures it (`fitLabel`'s). */
  const measureTag = (t: string, size: number) => Math.max(1, t.length) * CHAR * size;
  /** A strip's piece as it's drawn on a layout (v0.9 E397): what it is, its length along the rail, each level's number,
   * kind and jumpers (v0.9 E375), and its colour. A bracket is drawn as an end was. */
  interface DrawPiece {
    kind: "clamp" | "plate" | "gap" | "block";
    w: number;
    levels: number;
    terminals: (Element | undefined)[];
    kinds: string[];
    colour: string;
    jumps: { level: number; first: boolean; last: boolean }[];
    /** A partition plate (v0.9 E406): drawn standing proud of the strip, by how much each side, mm. */
    proud?: number;
  }
  const KIND_OF: Record<string, string> = { feed: "terminal", fuse: "fuseTerminal", disconnect: "disconnectTerminal", earth: "earthTerminal" };
  /** A strip's runs, gap to gap: where each starts along it and its length, in the pieces' mm. */
  function runsOf(sp: DrawPiece[]): { from: number; len: number }[] {
    const out: { from: number; len: number }[] = [];
    let at = 0;
    for (const q of sp) {
      if (q.kind === "gap") at += q.w;
      else {
        const last = out[out.length - 1];
        if (last && Math.abs(last.from + last.len - at) < 1e-6) last.len += q.w;
        else out.push({ from: at, len: q.w });
        at += q.w;
      }
    }
    return out;
  }
  function stripPieces(ps: PlacedStrip): DrawPiece[] {
    return ps.pieces.map((p) => {
      const b = p.piece?.kind === "block" ? p.piece : undefined;
      const jumps = b
        ? jumpersOn(ps.rs, b.id).map((j) => {
            const span = jumperSpan(ps.rs, j).blocks;
            return { level: j.level, first: span[0]?.id === b.id, last: span[span.length - 1]?.id === b.id };
          })
        : [];
      return { kind: p.kind === "bracket" ? "clamp" : p.kind, w: p.w, levels: Math.max(1, b?.levels.length ?? 1), terminals: p.terminals, kinds: p.fns.map((f) => KIND_OF[f] ?? "terminal"), colour: p.colour, jumps, ...(p.partition ? { proud: PARTITION_PROUD } : {}) };
    });
  }
  function fitLabel(text: string, w: number, h: number, best = BEST): { size: number; vertical: boolean; halo: boolean } {
    const n = Math.max(1, text.length);
    const fits = (len: number, across: number) => Math.min(best, (len * 0.9) / (n * CHAR), across * 1.15);
    const flat = fits(w, h);
    const up = fits(h, w);
    const vertical = up > flat + 0.05;
    const size = vertical ? up : flat;
    if (screen) return { size, vertical, halo: false };
    return { size: Math.max(SMALLEST, size), vertical, halo: size < SMALLEST && !insideAt(text, SMALLEST, vertical ? h : w, vertical ? w : h) };
  }
  /**
   * Each DIN rail's number on its surface (v0.9 E17), as Check's capacity lines name it (*Rail 3: 313.4 of 330 mm*): the
   * badge that was a cut piece's number (v0.8 E382), which is the cut list's and the pack's alone now.
   */
  const railNo = $derived(new Map(project.pages.flatMap((pg) => (pg.gaItems ?? []).filter((r) => r.kind === "rail").map((r) => [r.id, railNumber(pg, r)] as const))));
  /** A name read up its box (v0.8 E378: a device turned onto an upright rail), as large as fits; where it's too long to, across it if it's inside it so (v0.9 E245). */
  function fitUp(text: string, w: number, h: number): { size: number; vertical: boolean; halo: boolean } {
    const size = Math.min(BEST, (h * 0.9) / (Math.max(1, text.length) * CHAR), w * 1.15);
    if (size < SMALLEST && !insideAt(text, SMALLEST, h, w)) {
      const flat = fitLabel(text, w, h);
      if (!flat.vertical && !flat.halo && flat.size > size) return flat;
    }
    if (screen) return { size, vertical: true, halo: false };
    return { size: Math.max(SMALLEST, size), vertical: true, halo: size < SMALLEST && !insideAt(text, SMALLEST, h, w) };
  }
  /**
   * A strip's tag (v0.9 E413, B, ruled 07:29 to 07:38, over v0.9 E245's plate): its name and *field* in one tag, a point
   * to its field side; always reading level (turning E245 round for a strip on an upright rail, where its name read up
   * it); *field* next to the side it names, on top when it points up, under the name when it points right. With no field
   * side, its name alone on a plate, level. In its middle, or on its first bracket where it shows its name there (v0.9
   * E405), kept on the strip, by its field side (its up) clear of the numbers' line (E361); on paper at a tag's full size,
   * on the canvas no deeper than the strip leaves. A strip turned (v0.9 E479) has it by its bottom, or its left on an
   * upright rail, pointing there.
   */
  function stripTag(it: GaItem): { text: string; field: StripSide | null; cx: number; cy: number; w: number; h: number; pt: number; size: number; small: number; points: string } | null {
    const ps = placedStripOf(it);
    const pieces = ps ? stripPieces(ps) : [];
    const text = label(it);
    if (!ps || !pieces.length || !text) return null;
    const up = !!it.upright;
    const turned = !!ps.rs.turned;
    const field = stripFieldSide(up, stripHasField(project, ps.rs.strip), turned);
    const [len, deep] = up ? [u(it.h), u(it.w)] : [u(it.w), u(it.h)];
    // Its parts at a size of 1: the name's line, *field*'s, the point.
    const box = (size: number, small: number) => {
      const w = Math.max(textWidth(text, size), field ? textWidth("field", small) : 0) + size * 0.8;
      const h = size * (CAP_HEIGHT + 0.5) + (field ? small * (CAP_HEIGHT + 0.4) : 0);
      return { w, h, pt: field ? Math.min(h, w) * 0.34 : 0 };
    };
    const one = box(1, 0.78);
    // Across the strip: its height and point on a level rail, its width and point on an upright one.
    const fit = screen ? Math.min(BEST, (deep * 0.5) / (up ? one.w + one.pt : one.h + one.pt)) : BEST;
    const size = fit;
    const small = screen ? size * 0.78 : Math.max(SMALLEST, size * 0.78);
    const b = box(size, small);
    const total = pieces.reduce((a, q) => a + q.w, 0) || 1;
    const at = stripSettingsOf(project, ps.rs.strip).group ? pieces.findIndex((q) => q.kind === "clamp") : -1;
    const mid = at < 0 ? len / 2 : (len * (pieces.slice(0, at).reduce((a, q) => a + q.w, 0) + pieces[at]!.w / 2)) / total;
    const ext = up ? b.h : b.w;
    const along = ext >= len ? len / 2 : Math.max(ext / 2, Math.min(len - ext / 2, mid));
    // From its up edge: its top on a level rail, its right on an upright one; turned (v0.9 E479), its bottom or its left.
    const reach = (up ? b.w / 2 : b.h / 2) + b.pt;
    const fromUp = Math.min(deep / 2, reach + deep * 0.06);
    const cx = X(it.x) + (up ? (turned ? fromUp - b.pt / 2 : u(it.w) - fromUp + b.pt / 2) : along);
    const cy = Y(it.y) + (up ? along : turned ? u(it.h) - fromUp - b.pt / 2 : fromUp + b.pt / 2);
    const [x0, x1, y0, y1] =
      field === "right"
        ? [cx - b.w / 2 - b.pt / 2, cx + b.w / 2 - b.pt / 2, cy - b.h / 2, cy + b.h / 2]
        : field === "left"
          ? [cx - b.w / 2 + b.pt / 2, cx + b.w / 2 + b.pt / 2, cy - b.h / 2, cy + b.h / 2]
          : field === "up"
            ? [cx - b.w / 2, cx + b.w / 2, cy - b.h / 2 + b.pt / 2, cy + b.h / 2 + b.pt / 2]
            : field === "down"
              ? [cx - b.w / 2, cx + b.w / 2, cy - b.h / 2 - b.pt / 2, cy + b.h / 2 - b.pt / 2]
              : [cx - b.w / 2, cx + b.w / 2, cy - b.h / 2, cy + b.h / 2];
    const points =
      field === "right"
        ? `${x0},${y0} ${x1},${y0} ${x1 + b.pt},${(y0 + y1) / 2} ${x1},${y1} ${x0},${y1}`
        : field === "left"
          ? `${x1},${y0} ${x0},${y0} ${x0 - b.pt},${(y0 + y1) / 2} ${x0},${y1} ${x1},${y1}`
          : field === "up"
            ? `${x0},${y1} ${x0},${y0} ${(x0 + x1) / 2},${y0 - b.pt} ${x1},${y0} ${x1},${y1}`
            : field === "down"
              ? `${x0},${y0} ${x0},${y1} ${(x0 + x1) / 2},${y1 + b.pt} ${x1},${y1} ${x1},${y0}`
              : `${x0},${y0} ${x1},${y0} ${x1},${y1} ${x0},${y1}`;
    return { text, field, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: b.w, h: b.h, pt: b.pt, size, small, points };
  }
  const LENS: Record<string, string> = { Rd: "#e03131", Ye: "#fcc419", Gn: "#2f9e44", Bu: "#1c7ed6", Wh: "#ffffff", Cl: "#f1f3f5" };
  /** A backplate sheet's plate, in its own mm (it's measured from its corner). */
  const plate = $derived(ga.view === "backplate" && !inFrame ? { w: plateRect(ga, project.panel).w, h: plateRect(ga, project.panel).h } : null);
  /** Where a door or a plate is (v0.9 E1): a surface by its name, a sheet by its number. */
  const where = (pg: Page) => (pg.surface ? pg.title.toUpperCase() : `DOOR ON SHEET ${pg.number}`);
  const title = $derived.by(() => {
    const WHAT: Partial<Record<typeof ga.view, string>> = {
      "door-front": "DOOR FRONT",
      "door-back": "DOOR BACK, FROM INSIDE",
      "side-right": "RIGHT SIDE, FROM OUTSIDE",
      "side-left": "LEFT SIDE, FROM OUTSIDE",
      top: "TOP, FROM ABOVE",
      bottom: "BOTTOM, FROM BELOW",
      wall: page.title.toUpperCase(),
    };
    const one = shownPane(project, page);
    const leaf = modular && one ? ` · ${paneName(one).toUpperCase()}` : ga.leaf !== undefined && sheetLeaves(project, page).length > 1 ? (ga.leaf === 0 ? " · LEFT LEAF" : " · RIGHT LEAF") : "";
    const of = owner && owner !== page ? ` · ${where(owner)}` : "";
    // A compartment's plate says which (v0.9 E91); the panel's one backplate is just that.
    const p = ga.view === "backplate" ? plateRect(ga, project.panel) : null;
    const cell = p ? plateNames(project).get(page.id) : "";
    const across = ga.view === "top" || ga.view === "bottom" || (ga.view === "wall" && ga.wall?.face !== "left" && ga.wall?.face !== "right");
    const sizes = p ? `${p.w} W × ${p.h} H mm IN ${cell ? "A COMPARTMENT" : "AN ENCLOSURE"} ${frame.w} × ${frame.h} mm` : wall ? (across ? `${frame.w} W × ${frame.h} DEEP mm` : `${frame.w} DEEP × ${frame.h} H mm`) : `${frame.w} W × ${frame.h} H mm`;
    return `${WHAT[ga.view] ?? `BACKPLATE${cell ? ` ${cell}` : ""}`}${leaf}${of}: ${sizes} · SCALE ${scaleText(ga.scale)}`;
  });
</script>

{#snippet tshape(s: TermShape, k: number)}
  <!-- One of the one geometry's shapes (v0.9 E413), in mm under its piece's scale: a line never thinner than a print or a
       screen shows. The window's earth stripes are the layout's own. -->
  {@const thin = (screen ? screen * 0.5 : 0.025) / k}
  {#if s.t === "rect"}
    <rect x={s.x} y={s.y} width={s.w} height={s.h} fill={s.fill === "url(#gnye)" ? "url(#ga-gnye-mm)" : s.fill} stroke={s.stroke ?? "none"} stroke-width={s.stroke ? Math.max(s.sw ?? 0, thin) : 0} rx={s.rx ?? 0} />
  {:else if s.t === "circle"}
    <circle cx={s.cx} cy={s.cy} r={s.r} fill={s.fill} stroke={s.stroke ?? "none"} stroke-width={s.stroke ? Math.max(s.sw ?? 0, thin) : 0} />
  {:else if s.t === "line"}
    <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={s.stroke} stroke-width={Math.max(s.sw, thin)} />
  {:else if s.t === "poly"}
    <polygon points={s.pts.map(([x, y]) => `${x},${y}`).join(" ")} fill={s.fill} stroke={s.stroke ?? "none"} stroke-width={s.stroke ? Math.max(s.sw ?? 0, thin) : 0} />
  {/if}
{/snippet}

<defs>
  <!-- A strip over a part (v0.9 E410): red stripes, on the canvas only. -->
  {#if screen}
    <pattern id="ga-over" width={screen * 8} height={screen * 8} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect class="overstripe" width={screen * 2.5} height={screen * 8} />
    </pattern>
  {/if}
  <!-- Green-yellow stripes, for earth terminals. -->
  <pattern id="ga-gnye" width="1.2" height="1.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="1.2" height="1.2" fill="#f2d21b" />
    <rect width="0.6" height="1.2" fill="#2f9e44" />
  </pattern>
  <!-- The same, for a strip's pieces drawn in their own mm (v0.9 E413): the same stripes on the sheet. -->
  <pattern id="ga-gnye-mm" width={GNYE_MM} height={GNYE_MM} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width={GNYE_MM} height={GNYE_MM} fill="#f2d21b" />
    <rect width={GNYE_MM / 2} height={GNYE_MM} fill="#2f9e44" />
  </pattern>
</defs>
<!-- A door device's tag: under it on paper; on the canvas at its foot, inside its outline (v0.9 E117). -->
{#snippet under(text: string, cx: number, x: number, y: number, w: number, h: number)}
  {#if screen}
    {@const s = footTag(text, w, h)}
    <text class="tag halo" x={cx} y={y + h - s * 0.35} font-size={s} text-anchor="middle">{text}</text>
  {:else}
    <text class="tag halo" x={cx} y={y + h + SMALLEST * 1.05} font-size={SMALLEST} text-anchor="middle">{text}</text>
  {/if}
{/snippet}
<g class="ga" class:onscreen={!!screen} data-dxf="LAYOUT">
  {#if !inFrame && !detailView}
  <!-- The enclosure (or door), with its size. A backplate's enclosure is for reference: its plate inside is what's measured (v0.5 A58). -->
  <rect class="encl" class:ref={!!plate} x={GA_ORIGIN[0]} y={GA_ORIGIN[1]} width={W} height={H} />
  {#if plate}
    <!-- Its size is in the title: nothing's written on it, where parts go. -->
    <!-- Its corners cut off (v0.9 E260), as one's made. -->
    <path class="encl" d={platePath(X(0), Y(0), u(plate.w), u(plate.h), plateCut(plate.w, plate.h), undefined, u(1))} />
  {/if}
  <text class="title" x={GA_ORIGIN[0]} y={GA_ORIGIN[1] - 5.5}>{title}</text>
  <line class="dim" x1={GA_ORIGIN[0]} y1={GA_ORIGIN[1] - 2} x2={GA_ORIGIN[0] + W} y2={GA_ORIGIN[1] - 2} />
  <line class="tick" x1={GA_ORIGIN[0]} y1={GA_ORIGIN[1] - 3} x2={GA_ORIGIN[0]} y2={GA_ORIGIN[1] - 1} />
  <line class="tick" x1={GA_ORIGIN[0] + W} y1={GA_ORIGIN[1] - 3} x2={GA_ORIGIN[0] + W} y2={GA_ORIGIN[1] - 1} />
  <text class="dimtext" x={GA_ORIGIN[0] + W / 2} y={GA_ORIGIN[1] - 2.5} text-anchor="middle">{frame.w}</text>
  <line class="dim" x1={GA_ORIGIN[0] - 2} y1={GA_ORIGIN[1]} x2={GA_ORIGIN[0] - 2} y2={GA_ORIGIN[1] + H} />
  <line class="tick" x1={GA_ORIGIN[0] - 3} y1={GA_ORIGIN[1]} x2={GA_ORIGIN[0] - 1} y2={GA_ORIGIN[1]} />
  <line class="tick" x1={GA_ORIGIN[0] - 3} y1={GA_ORIGIN[1] + H} x2={GA_ORIGIN[0] - 1} y2={GA_ORIGIN[1] + H} />
  <text class="dimtext" transform="rotate(-90 {GA_ORIGIN[0] - 2.5} {GA_ORIGIN[1] + H / 2})" x={GA_ORIGIN[0] - 2.5} y={GA_ORIGIN[1] + H / 2} text-anchor="middle"
    >{frame.h}</text
  >
  {/if}

  {#if wall && !inFrame && (ga.view === "top" || ga.view === "bottom" || ga.wall?.face === "above" || ga.wall?.face === "below")}
    <!-- Which edge is the front (v0.9 E150): the top's and a level wall's upper face's at its foot, seen from above; the
         bottom's and a lower face's at its head, seen from below. -->
    {@const foot = ga.view === "top" || ga.wall?.face === "above"}
    {@const fs = markIn(Math.min(W, H) * 0.15)}
    <text class="panename" x={GA_ORIGIN[0] + W / 2} y={foot ? GA_ORIGIN[1] + H - fs * 0.6 : GA_ORIGIN[1] + fs * 1.4} text-anchor="middle" font-size={fs}>FRONT</text>
  {:else if wall && !inFrame}
    <!-- Which edge is the front (v0.9 E4): FRONT up that edge, inside it. -->
    {@const fs = markIn(Math.min(W, H) * 0.15)}
    {@const fx = ga.view === "side-right" || ga.wall?.face === "right" ? GA_ORIGIN[0] + fs * 1.4 : GA_ORIGIN[0] + W - fs * 0.6}
    <text class="panename" transform="rotate(-90 {fx} {GA_ORIGIN[1] + H / 2})" x={fx} y={GA_ORIGIN[1] + H / 2} text-anchor="middle" font-size={fs}>FRONT</text>
  {/if}
  {#if frameBars.length}
    <!-- The mounting frame (v0.9 E267): its posts and rails as light outlines, where the 3D view has them. A door switch,
         a light or a generic part over one is fixed to it. -->
    {#each frameBars as m, i (i)}
      <rect class="framebar" x={X(m.x)} y={Y(m.y)} width={u(m.w)} height={u(m.h)} />
    {/each}
  {/if}
  {#if door}
    <!-- Each door: its outline where it meets another, and the hinge side shown by the usual converging swing lines. -->
    {#each panes as l (l.col + ":" + l.row)}
      {@const x0 = X(Math.max(l.x, frame.x0))}
      {@const top = Math.max(l.y, fy0)}
      {@const hingeX = l.hinge === "left" ? X(l.x) : X(l.x + l.w)}
      {@const openX = l.hinge === "left" ? X(l.x + l.w) : X(l.x)}
      <polyline class="swing" points="{openX},{Y(l.y)} {hingeX},{Y(l.y + l.h / 2)} {openX},{Y(l.y + l.h)}" />
      {#each !modular || l.h > 300 ? [0.15, 0.85] : [0.25, 0.75] as f (f)}
        <rect class="hinge" x={hingeX - 0.35} y={Y(l.y + l.h * f) - 1.2} width="0.7" height="2.4" />
      {/each}
      {#if l.x > 0.01 && l.x > frame.x0 + 0.01}
        <line class="split" x1={x0} y1={Y(top)} x2={x0} y2={Y(Math.min(l.y + l.h, fy0 + frame.h))} />
      {/if}
      {#if l.y > 0.01 && l.y > fy0 + 0.01}
        <line class="split" x1={X(Math.max(l.x, frame.x0))} y1={Y(l.y)} x2={X(Math.min(l.x + l.w, frame.x0 + frame.w))} y2={Y(l.y)} />
      {/if}
      {#if modular && l.name}
        {@const ns = markIn((u(l.w) * 0.8) / (l.name.length * CHAR))}
        <text class="panename" x={X(Math.max(l.x, frame.x0)) + 0.8} y={Y(top) + ns * 1.6} font-size={ns}>{l.name}</text>
      {/if}
    {/each}
    {#each plates as q (q.pg.id)}
      {@const px = ga.view === "door-back" ? owner!.ga!.enclosure.w - q.c.x - q.c.w : q.c.x}
      {#if px + q.c.w > frame.x0 + 0.01 && px < frame.x0 + frame.w - 0.01}
        {@const ns = markIn((u(q.c.w) * 0.8) / (q.pg.title.length * CHAR))}
        <text class="panename" x={X(Math.max(px, frame.x0)) + 0.8} y={Y(Math.min(q.c.y + q.c.h, fy0 + frame.h)) - ns * 0.8} font-size={ns}>{q.pg.title.toUpperCase()}</text>
      {/if}
    {/each}
  {/if}

  {#each drawn.filter((d) => (!bare || (d.it.kind !== "dim" && d.it.kind !== "detail")) && !(d.it.kind === "dim" && d.it.frame)) as d (d.it.id + (d.own ? "" : "~"))}
    {@const it = d.it}
    {@const x = X(it.x)}
    {@const y = Y(it.y)}
    {@const w = u(it.w)}
    {@const h = u(it.h)}
    {#if it.kind === "detail"}
      <!-- An area shown on a detail sheet: dashed, with its letter and where it's shown, A (12). -->
      <rect class="detailbox" {x} {y} width={w} height={h} />
      <text class="detaillabel halo" x={x} y={y - 0.6}>{detailLabel(project, it)}</text>
    {:else if it.kind === "frame" && it.surface}
      <!-- A view (v0.9 E1): the whole surface at the view's scale, drawn as its own page draws it (outline, title, size)
           with no frame of its own; its dimensions and notes too, unless it's ticked off. Its notes are drawn at the
           view's scale with the layout. -->
      {@const fv = frameView(project, it)}
      {#if fv}
        <g transform="{fv.turn ? `rotate(90 ${fv.turn[0]} ${fv.turn[1]}) ` : ''}translate({fv.dx} {fv.dy})">
          <GaLayer {project} page={fv.page} zoomScale={1 / fv.k} whole={{ plain: !!it.plain }} {lit} {ops} {positions} {live} {preview} {names} frameDims={(page.gaItems ?? []).filter((x) => x.kind === "dim" && x.frame === it.id).map((x) => preview?.get(x.id) ?? x)} />
          {#if !it.plain}
            {@const k = fv.page.ga!.scale * fv.k}
            <g transform="translate({GA_ORIGIN[0]} {GA_ORIGIN[1]}) scale({k}) translate({-GA_ORIGIN[0]} {-GA_ORIGIN[1]})">
              {#each fv.page.elements as el (el.id)}<ElementView {el} {project} />{/each}
            </g>
          {/if}
        </g>
      {:else}
        <rect class="frame" {x} {y} width={w} height={h} />
        <text class="caption" x={x + w / 2} y={y + h + 3.2} text-anchor="middle">VIEW (deleted)</text>
      {/if}
    {:else if it.kind === "frame"}
      <!-- What's inside the detail, at the frame's scale, cut off at its edge (design-v0.3 §6). -->
      {@const fv = frameView(project, it)}
      {#if fv}
        <clipPath id="frame-clip-{it.id}"><rect {x} {y} width={w} height={h} /></clipPath>
        <g clip-path="url(#frame-clip-{it.id})">
          <!-- A frame turned a quarter turn (v0.8 E187): its detail drawn on its side, about the frame's middle. -->
          <g transform="{fv.turn ? `rotate(90 ${fv.turn[0]} ${fv.turn[1]}) ` : ''}translate({fv.dx} {fv.dy})">
            <!-- Edits made through the frame show while they're dragged; its own dimensions are drawn with it. -->
            <GaLayer {project} page={fv.page} zoomScale={1 / fv.k} {lit} {ops} {positions} {live} {preview} {names} frameDims={(page.gaItems ?? []).filter((x) => x.kind === "dim" && x.frame === it.id).map((x) => preview?.get(x.id) ?? x)} />
          </g>
        </g>
      {/if}
      <rect class="frame" {x} {y} width={w} height={h} />
      <text class="caption" x={x + w / 2} y={y + h + 3.2} text-anchor="middle">{frameCaption(project, it)}</text>
    {:else if it.kind === "dim"}
      {@const lay = dimLayout(project, page, it, drawn)}
      <g class="dimension">
        {#each lay.lines as l, i (i)}<line x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} />{/each}
        {#each lay.texts as t, i (i)}
          <text
            class="dimtext"
            x={t.at[0]}
            y={t.at[1]}
            text-anchor="middle"
            transform={t.vertical ? `rotate(-90 ${t.at[0]} ${t.at[1]})` : undefined}>{t.text}</text
          >
        {/each}
      </g>
    {:else if it.kind === "rail"}
      <!-- DIN rail (v0.8 E286): perforated rail along its own way, however short: a line for each lip, 4 mm in from each
           long edge, and its round-ended slots along its centre line, every 25 mm, centred on its length. -->
      {@const up = !!it.upright}
      {@const rs = railSlots(it)}
      {@const lip = u(RAIL_SLOT.lip)}
      {@const sw = u(RAIL_SLOT.width)}
      <rect class="rail" {x} {y} width={w} height={h} />
      {#if up}
        <line class="lip" x1={x + lip} y1={y} x2={x + lip} y2={y + h} />
        <line class="lip" x1={x + w - lip} y1={y} x2={x + w - lip} y2={y + h} />
      {:else}
        <line class="lip" x1={x} y1={y + lip} x2={x + w} y2={y + lip} />
        <line class="lip" x1={x} y1={y + h - lip} x2={x + w} y2={y + h - lip} />
      {/if}
      {#each rs.slots as q, i (i)}
        {@const sl = u(q.length)}
        {@const c = u(q.along)}
        <rect class="slot" x={up ? x + w / 2 - sw / 2 : x + c - sl / 2} y={up ? y + c - sl / 2 : y + h / 2 - sw / 2} width={up ? sw : sl} height={up ? sl : sw} rx={sw / 2} ry={sw / 2} />
      {/each}
    {:else if it.kind === "earthbar"}
      <!-- An earth bar (v0.8 E149, E254), to size: its ways along it at the pitch, centred, a fixing slot at each end. No tag. -->
      {@const holes = earthBarHoles(it)}
      {@const r = Math.max(0.12, u(holes.d) / 2)}
      {@const along = it.w >= it.h}
      <rect class="ebar" {x} {y} width={w} height={h} />
      {#each holes.points as q, i (i)}<circle class="ebarhole" cx={x + u(q[0])} cy={y + u(q[1])} {r} />{/each}
      {#each holes.slots as q, i (i)}
        {@const sl = Math.max(0.3, u(holes.slot))}
        {@const sw = Math.max(0.2, u(holes.d + 1))}
        {@const sx = along ? sl : sw}
        {@const sy = along ? sw : sl}
        <rect class="ebarfix" x={x + u(q[0]) - sx / 2} y={y + u(q[1]) - sy / 2} width={sx} height={sy} rx={sw / 2} ry={sw / 2} />
      {/each}
    {:else if it.kind === "assembly"}
      <!-- A pan assembly (v0.9 E153), one piece: its outline and its fixings, its two rails, each way's poles, its incomer's
           place, and its neutral and earth bars; between the rails, the busbar under its cover (v0.9 E208), a line down its
           middle and one between ways, each way's number on it and, by the ways, each pole's line, so a breaker hides
           neither. Too small on paper for them, the numbers are beside the ways. What's on it is drawn over it. -->
      {@const s = panOf(project, it)}
      {@const pp = panParts(s, it.w, it.h)}
      {@const at = (b: { x: number; y: number; w: number; h: number }) => ({ x: X(it.x + b.x), y: Y(it.y + b.y), width: u(b.w), height: u(b.h) })}
      <rect class="device" {x} {y} width={w} height={h} />
      {#each pp.fixings as q, i (i)}<circle class="ebarhole" cx={X(it.x + q[0])} cy={Y(it.y + q[1])} r={Math.max(0.12, u(3))} />{/each}
      {#each pp.rails as r, i (i)}<rect class="rail" {...at(r)} />{/each}
      {#each pp.poles as q, i (i)}
        <rect class="pole" {...at(q)} />
        {#if q.line === 0}<line class="wayline" x1={X(it.x + q.x)} y1={Y(it.y + q.y)} x2={X(it.x + q.x + q.w)} y2={Y(it.y + q.y)} />{/if}
      {/each}
      <rect class="busbar" {...at(pp.bus)} />
      <rect class="cover" {...at(pp.cover)} />
      {@const mid = X(it.x + pp.cover.x + pp.cover.w / 2)}
      <line class="wayline" x1={mid} y1={Y(it.y + pp.cover.y)} x2={mid} y2={Y(it.y + pp.cover.y + pp.cover.h)} />
      {@const wh = u(s.poles * s.pitch)}
      <!-- The most a number and a line can be where they go: on paper they're as small as any words, or not there. -->
      {@const wr = Math.min(wh * 0.6, (u(PAN_NUMBER) * 0.95) / (String(s.ways).length * CHAR))}
      {@const lr = Math.min(u(s.pitch) * 0.85, u(PAN_LINE) / (2 * CHAR))}
      {@const ws = markIn(wr)}
      {@const ls = markIn(lr)}
      {@const inside = !!screen || wr >= SMALLEST}
      {#each pp.poles as q, i (i)}
        {#if q.line === 0}
          {@const n = numberAt(s, pp.cover, q)}
          {#if q.way > 2}<line class="wayline" x1={q.side === "left" ? X(it.x + pp.cover.x) : mid} y1={Y(it.y + q.y)} x2={q.side === "left" ? mid : X(it.x + pp.cover.x + pp.cover.w)} y2={Y(it.y + q.y)} />{/if}
          {#if !(screen && ws < 5 * screen)}<text class="panename" x={inside ? X(it.x + n[0]) : X(it.x + q.x + (q.side === "left" ? -3 : q.w + 3))} y={Y(it.y + n[1])} font-size={ws} text-anchor={inside ? "middle" : q.side === "left" ? "end" : "start"} dominant-baseline="central">{q.way}</text>{/if}
        {/if}
        {#if s.poles === 3 && (screen ? ls >= 5 * screen : lr >= SMALLEST)}
          {@const n = lineAt(pp.cover, q)}
          <text class="panename" x={X(it.x + n[0])} y={Y(it.y + n[1])} font-size={ls} text-anchor="middle" dominant-baseline="central">L{q.line + 1}</text>
        {/if}
      {/each}
      <!-- A way cover over each pole with nothing on it (v0.9 E284): an outline with its danger triangle, not filled, so the
           layout isn't crowded with colour; yellow in 3D. Too small on paper for the triangle, the outline alone. -->
      {#each panFreePoles(project, it) as q (`${q.way}:${q.line}`)}
        {@const b = wayCoverBox(pp, q)}
        <rect class="waycover" {...at(b)} />
        {@const sz = Math.min(b.w, b.h) * 0.8}
        {#if screen ? u(sz) >= 5 * screen : u(sz) >= SMALLEST}
          {@const k = u(sz) / 100}
          <g transform="translate({X(it.x + b.x + (b.w - sz) / 2)} {Y(it.y + b.y + (b.h - sz) / 2)}) scale({k})">
            {#each symbolPaths("electricity") as sp, i (i)}<path d={sp.d} class="psym" style:fill={sp.fill ? "#000" : "none"} style:stroke="#000" style:stroke-width={Math.max(4, 0.08 / k)} />{/each}
          </g>
        {/if}
      {/each}
      <!-- Its n-shaped shroud under the ways (v0.9 E379): the band across, a leg each side of the incomer; the neutral bars
           under the legs drawn over them, so they're seen. -->
      <rect class="shroud" {...at(pp.shroud.band)} />
      {#each pp.shroud.legs as l, i (i)}<rect class="shroud" {...at(l)} />{/each}
      <rect class="pole slot" {...at(pp.slot)} />
      {#each [...pp.neutral.map((b) => ["N", b] as const), ...pp.earth.map((b) => ["E", b] as const)] as [nm, b], i (i)}
        <rect class={nm === "N" ? "busbar" : "ebar"} {...at(b)} />
        {@const bs = markIn(u(b.w) * 0.8)}
        <text class="tag halo" x={X(it.x + b.x + b.w / 2)} y={onCaps(Y(it.y + b.y + b.h / 2), Math.min(bs, u(b.w)))} font-size={Math.min(bs, u(b.w))} text-anchor="middle">{nm}</text>
      {/each}
      <text class="tag halo" x={x + w / 2} y={y + h - SMALLEST * 0.6} font-size={markIn(w * 0.1)} text-anchor="middle">{panName(it)}</text>
    {:else if it.kind === "trunking"}
      <rect class="trunking" {x} {y} width={w} height={h} />
      <rect class="trunking-in" x={x + Math.min(w, h) * 0.15} y={y + Math.min(w, h) * 0.15} width={Math.max(0, w - Math.min(w, h) * 0.3)} height={Math.max(0, h - Math.min(w, h) * 0.3)} />
    {:else if it.kind === "label"}
      {#if !d.back}
        <!-- A label plate at true size and in its true place: its engraving, as large as it really is where that reads;
             where its words won't fit at their engraved height (never under 1.8 mm on paper), its tag in their place (v0.8 E1). -->
        <!-- In its colours (v0.8 E23): its back, and its symbol and holes in its text's colour. -->
        {@const pc = plateColours(it)}
        <rect class="plate" {x} {y} width={w} height={h} style:fill={pc.fill} />
        <rect class="plate-in" x={x + Math.min(0.3, w * 0.05)} y={y + Math.min(0.3, h * 0.08)} width={Math.max(0, w - 2 * Math.min(0.3, w * 0.05))} height={Math.max(0, h - 2 * Math.min(0.3, h * 0.08))} style:stroke={pc.text} />
        {@const sb = symbolBox(it, ga.view === "door-back")}
        {#if sb}
          {@const k = u(sb.size) / 100}
          <g transform="translate({X(it.x + sb.x)} {Y(it.y + sb.y)}) scale({k})">
            {#each symbolPaths(it.symbol, it.arrow) as sp, i (i)}<path d={sp.d} class="psym" style:fill={sp.fill ? pc.text : "none"} style:stroke={pc.text} style:stroke-width={Math.max(4, 0.12 / k)} />{/each}
          </g>
        {/if}
        {@const hs = plateHoles(it, ga.view === "door-back")}
        {#each hs.at as q, i (i)}<circle class="phole" cx={X(it.x + q[0])} cy={Y(it.y + q[1])} r={Math.max(0.1, u(hs.d) / 2)} style:stroke={pc.text} />{/each}
        <!-- Its words are drawn after the devices (v0.8 E252), below. -->
      {/if}
    {:else if it.kind === "device"}
      {@const text = label(it)}
      {@const dp = door && !d.back && ga.view === "door-front" ? doorPart(it) : null}
      {@const bp = d.back ? doorPart(it) : null}
      {#if dp}
        <!-- A door device drawn from its schematic part (v0.8 E141, E173, E184, E189): the device at its own size, its
             legend outside it on its side, its part's label written in it; inside only a lamp's colour code, PB over a
             push button's colour, or ES. A labelled device shows no tag (E184). -->
        {@const cx = x + w / 2}
        {@const cy = y + h / 2}
        <!-- Its face and its cut-out (v0.8 E377): the item's box is its face; its lens, cap or knob at its cut-out's size
             (never larger than its face), centred on it. -->
        {@const cut = dp.kind === "handle" ? null : doorCutout(project, it)}
        {@const cutD = cut ? ("d" in cut ? cut.d : Math.min(cut.w, cut.h)) : Math.min(it.w, it.h)}
        {@const r = (Math.min(w, h, u(cutD)) / 2) * 0.95}
        {@const ownPlate = dp.kind !== "handle" && deviceById(project, dp.el.device)?.ownPlate === true}
        {@const bigFace = dp.kind !== "handle" && Math.min(it.w, it.h) > cutD + 2}
        <!-- At its legend plate's text height (v0.9 E27), its second line at its own. -->
        {@const tm = legendTextMm(ga.scale, legendMm(it))}
        {@const lsz = legendSizes(it, 8, tm)}
        {@const lines = dp.kind === "handle" || dp.kind === "selector" ? [] : legendLines(doorLegendText(project, dp.el), it.w, tm)}
        <!-- With its own legend plate (E377) its words go on its face, under its lens or cap: nothing round it. -->
        {@const ownH = lines.length * tm * 1.3 + legendPad(tm) * 2 - tm * 0.3}
        {@const lgm = ownPlate ? { x: it.x, y: it.y + it.h - ownH, w: it.w, h: ownH } : doorDeviceLayout(it, lines, tm).legend}
        <!-- What's written inside it (a lamp's code, PB, ES) as large as fits its lens or cap (E231), its capitals centred
             (E224); none where it won't fit at 1.8 mm: at a small scale the device is too small, and its detail shows it. -->
        <!-- Where it won't fit its lens or cap at 1.8 mm it may run over the rings, within the bezel, on its halo, as it did. -->
        {@const codeIn = (ls: string[], ri: number) => doorCode(ls, ri, CODE_MIN, CODE_MAX) ?? doorCode(ls, r, CODE_MIN, CODE_MAX)}
        <!-- The bezel's weight (E231), kept to a third of its radius on a small door so its lens still shows. -->
        {@const bezelW = Math.min(0.25, r * 0.33)}
        <!-- A legend on a label plate is the plate's engraving: words alone, no box (E226), as a selector's (E192). -->
        {@const onPlate = ownPlate || !!plateUnder(page, it, lgm ? { x: lgm.x, y: lgm.y, w: lgm.w, h: lgm.h } : null)}
        {#if ownPlate || bigFace}<rect class="face" {x} {y} width={w} height={h} />{/if}
        {#if dp.kind === "handle"}
          <!-- An isolator's handle (v0.9 E94, in place of E39's dark base and E7's black bar): line only, in the door
               devices' style: its plate; its collar the heavy ring a lamp, a button or a selector has; its pointer a solid
               bar, as a selector's knob is; 0 and I ticked from the ring at its device's angles (v0.9 E26). A rotary's grip
               is its two sides across the collar, narrowing to where it points. A lever is an outlined taper from its
               collar at its device's length, pointing away from its mark (v0.9 E189), its swing a dashed arc at its tip. In
               Simulate it's on while its isolator is. -->
          {@const lv = leverOf(project, it)}
          {@const on = !!ops?.[dp.el.id]}
          {@const [a0, a1] = handleAngles(project, dp.el)}
          {@const m = Math.min(w, h)}
          {@const R = m * (lv ? 0.2 : 0.28)}
          {@const dir = (a: number): [number, number] => [Math.sin((a * Math.PI) / 180), -Math.cos((a * Math.PI) / 180)]}
          {@const [p0, p1] = handlePoints(project, dp.el)}
          {@const ax = dir(on ? p1 : p0)}
          <!-- A point along the way it points, and off to one side of it. -->
          {@const P = (t: number, s: number) => `${cx + ax[0] * t - ax[1] * s},${cy + ax[1] * t + ax[0] * s}`}
          {@const ms = markIn(m * 0.16)}
          {@const ringW = Math.min(0.25, R * 0.33)}
          <!-- 0 and I just past their ticks, on the plate, or past its edge where it's too small on paper to hold them. -->
          {@const at = m / 2 - R < ms * 0.95 ? m / 2 + ms * 0.65 : Math.min(R * 1.65, m / 2 - ms * 0.5)}
          <!-- By its device's Handle colours (v0.9 E270, shown in 3D before): its collar, red on yellow or black and grey. -->
          {@const hc = LAYOUT_COLOURS.handle(deviceById(project, dp.el.device)?.handleColours === "black-grey")}
          <rect class="device" {x} {y} width={w} height={h} />
          <circle class="collar" {cx} {cy} r={m / 2} style:fill={hc.collar} />
          {#each [a0, a1] as a, i (i)}
            {@const d = dir(a)}
            {@const far = Math.min(R * 1.35, at - ms * 0.45)}
            <line class="tick" x1={cx + d[0] * R} y1={cy + d[1] * R} x2={cx + d[0] * far} y2={cy + d[1] * far} />
            <text class="mark" x={cx + d[0] * at} y={cy + d[1] * at + ms * 0.35} style:font-size="{ms}px" style:fill={at < m / 2 ? hc.ink : undefined} text-anchor="middle">{i ? "I" : "0"}</text>
          {/each}
          {#if lv}
            {@const L = u(lv.length)}
            {@const d0 = dir(p0)}
            {@const d1 = dir(p1)}
            <path class="lever-swing" d="M {cx + d0[0] * L} {cy + d0[1] * L} A {L} {L} 0 {Math.abs(p1 - p0) > 180 ? 1 : 0} {p1 > p0 ? 1 : 0} {cx + d1[0] * L} {cy + d1[1] * L}" />
            <polygon class="lever" points="{P(0, -R * 0.5)} {P(Math.max(R, L - R * 0.35), -R * 0.32)} {P(L, 0)} {P(Math.max(R, L - R * 0.35), R * 0.32)} {P(0, R * 0.5)}" style:fill={hc.grip} />
            <circle class="bezel" {cx} {cy} r={R} style:stroke-width={ringW} style:fill={hc.grip} />
          {:else}
            <circle class="bezel" {cx} {cy} r={R} style:stroke-width={ringW} style:fill={hc.grip} />
            <!-- Each side from the ring to the ring: where a line that far off the middle meets it. -->
            {@const on2 = (s: number) => Math.sqrt(Math.max(0, 1 - s * s)) * R}
            <polyline class="grip" points="{P(on2(0.17), -R * 0.17)} {P(-on2(0.38), -R * 0.38)}" />
            <polyline class="grip" points="{P(on2(0.17), R * 0.17)} {P(-on2(0.38), R * 0.38)}" />
          {/if}
          <polygon class="knob" points="{P(R * 0.78, -R * 0.11)} {P(R * 0.78, R * 0.11)} {P(-R * 0.2, R * 0.11)} {P(-R * 0.2, -R * 0.11)}" />
          {@render under(text, cx, x, y, w, h)}
        {:else}
          {#if lines.length}
            <!-- Its legend (v0.8 E184), sized to its text, on whichever side it is; no box on a label plate (E226). -->
            <!-- Through its plate (v0.8 E296): one plate round the device and its legend, not a box of its own. -->
            {@const tp = it.through && !onPlate ? throughPlate(it, lgm, legendPad(tm)) : null}
            {@const own = tp ?? (!onPlate ? lgm : null)}
            {#if own}
              <!-- Its own legend plate (v0.8 E307): in its colour, its holes at its ends or corners where it has them. -->
              {@const lpc = plateColours({ colour: it.legendPlate?.colour })}
              {@const lb = legendPlateBox(it, own)}
              <rect class="legend" x={X(lb.x)} y={Y(lb.y)} width={u(lb.w)} height={u(lb.h)} style:fill={it.legendPlate?.colour ? lpc.fill : undefined} />
              {#each lb.holes as q, i (i)}<circle class="phole" cx={X(q[0])} cy={Y(q[1])} r={Math.max(0.1, u(q[2]) / 2)} style:stroke={lpc.text} />{/each}
            {/if}
            <!-- Never left without its words (v0.8 E373): at a scale too small for 1.8 mm on paper, at their engraved size,
                 to scale, as a plate's are (E374). -->
            <!-- Its symbol at its left (v0.9 E27), as a label plate's: two thirds of its height, a sixth in. -->
            {@const sroom = legendSymbolRoom(it, lgm.h)}
            {#if it.legendPlate?.symbol}
              {@const ss = (lgm.h * 2) / 3}
              {@const stc = plateColours({ colour: it.legendPlate.colour }).text}
              <g transform="translate({X(lgm.x + lgm.h / 6)} {Y(lgm.y + lgm.h / 6)}) scale({u(ss) / 100})">
                {#each symbolPaths(it.legendPlate.symbol, it.legendPlate.arrow) as sp, i (i)}<path d={sp.d} class="psym" style:fill={sp.fill ? stc : "none"} style:stroke={stc} style:stroke-width={6} />{/each}
              </g>
            {/if}
            {#each lines as line, i (i)}
              {@const yi = lsz.slice(0, i).reduce((a, s) => a + s * 1.3, 0) + (lsz[i] ?? tm) / 2}
              <text class="tag" x={X(lgm.x + sroom + (lgm.w - sroom) / 2)} y={Y(lgm.y + legendPad(tm) + yi)} font-size={u(lsz[i] ?? tm)} text-anchor="middle" dominant-baseline="central">{line}</text>
            {/each}
          {/if}
          <!-- Its bezel, a heavy outer ring (E231). An emergency stop's mushroom head is a dashed ring outside its bezel, wider
               than its hole: at the device's edge, its bezel inside it, so it keeps off its legend. -->
          {@const estop = dp.kind === "pushbutton" && dp.el.params.head === "estop"}
          <!-- Its head red (v0.9 E270): what has a colour to set is drawn in it, as it's made. -->
          {#if estop}<circle class="head" {cx} {cy} r={Math.min(w, h) / 2} pathLength="100" style:fill={LAYOUT_COLOURS.estop} />{/if}
          <circle class="bezel" {cx} {cy} r={estop ? r * 0.85 : r} style:stroke-width={bezelW} style:fill={estop ? LAYOUT_COLOURS.estop : undefined} />
          {#if dp.kind === "lamp"}
            {@const code = lampColourOf(project, dp.el)}
            {@const on = !!lit?.has(dp.el.id)}
            {#if on}
              <!-- Lit in Simulate: it glows in its colour, as the schematic lamp does, and shows no code (E224). -->
              <circle class="glow" {cx} {cy} r={r * 1.9} style:fill={lampGlow(lampColourOf(project, dp.el))} />
              <circle class="lens lit" {cx} {cy} r={r * 0.72} style:fill={lampGlow(lampColourOf(project, dp.el))} />
            {:else}
              <!-- In its colour, unlit (v0.9 E270, in place of v0.8 E141's hatch), its code on it in black or white, whichever
                   reads, so printed in black and white nothing's lost. In Simulate an unlit lamp is drawn dim, its code too. -->
              {@const lc = LAYOUT_COLOURS.lens(code)}
              <circle class="lens" class:off={!!lit} {cx} {cy} r={r * 0.72} style:fill={lc} />
              {@const c = codeIn([code], r * 0.72)}
              {#if c}<text class="code halo" class:off={!!lit} x={cx} y={cy + c.baselines[0]!} font-size={c.size} style:stroke-width={c.size * 0.2} style:fill={inkFor(lc)} style:stroke={lc} text-anchor="middle">{code}</text>{/if}
            {/if}
          {:else if dp.kind === "pushbutton"}
            {#if estop}
              <!-- An emergency stop is identified only (v0.8 E141): ES, large, inside its bezel (E231). -->
              {@const c = doorCode(["ES"], r * 0.85 - 0.16, CODE_MIN, CODE_MAX) ?? doorCode(["ES"], r * 0.85, CODE_MIN, CODE_MAX)}
              {#if c}<text class="code halo" x={cx} y={cy + c.baselines[0]!} font-size={c.size} style:stroke-width={c.size * 0.2} style:fill={inkFor(LAYOUT_COLOURS.estop)} style:stroke={LAYOUT_COLOURS.estop} text-anchor="middle">ES</text>{/if}
            {:else}
              <!-- PB over its device's colour, black with none (v0.8 E141); a second thin ring inside the first, its cap
                   (E231), so a button is told from a lamp even where the code won't fit. -->
              <!-- An illuminated one (v0.9 E156) has its head hatched as a lamp's lens is, and lights when its lamp does,
                   pressed or not. -->
              {@const pc = buttonColourOf(project, dp.el)}
              {@const lens = isLitButton(project, dp.el)}
              {@const on = lens && !!lit?.has(lampIn(project, dp.el)?.el.id ?? "")}
              <circle class="button" {cx} {cy} r={r * 0.72} />
              {#if on}
                <circle class="glow" {cx} {cy} r={r * 1.9} style:fill={lampGlow(pc)} />
                <circle class="lens lit" {cx} {cy} r={r * 0.72} style:fill={lampGlow(pc)} />
              {/if}
              <!-- Its cap in its device's colour, an illuminated one's lens in its lens's, unlit (v0.9 E270); PB and the code on
                   it in black or white, whichever reads. -->
              {@const capc = lens ? LAYOUT_COLOURS.lens(pc) : LAYOUT_COLOURS.cap(pc)}
              <circle class="button-in" class:clear={on} class:off={lens && !!lit && !on} {cx} {cy} r={r * 0.58} style:fill={on ? undefined : capc} />
              {@const c = on ? null : codeIn(["PB", pc], r * 0.58)}
              {#if c}
                {#each ["PB", pc] as t, i (i)}
                  <text class="code halo" class:off={lens && !!lit} x={cx} y={cy + c.baselines[i]!} font-size={c.size} style:stroke-width={c.size * 0.2} style:fill={inkFor(capc)} style:stroke={capc} text-anchor="middle">{t}</text>
                {/each}
              {/if}
            {/if}
          {:else}
            <!-- A selector's legend plate (v0.8 E192): a square it goes through, a word at each position round its top
                 with a tick, turned along its direction, and its label under it; where it sits on a label plate, no
                 plate of its own, the words engraved on that one. -->
            {@const sp = selectorPlate(project, page, it)}
            {#if sp}
              {#if !sp.onPlate && !ownPlate}
                {@const lpc = plateColours({ colour: it.legendPlate?.colour })}
                {@const lb = legendPlateBox(it, sp)}
                <rect class="legend" x={X(lb.x)} y={Y(lb.y)} width={u(lb.w)} height={u(lb.h)} style:fill={it.legendPlate?.colour ? lpc.fill : undefined} />
                {#each lb.holes as q, i (i)}<circle class="phole" cx={X(q[0])} cy={Y(q[1])} r={Math.max(0.1, u(q[2]) / 2)} style:stroke={lpc.text} />{/each}
              {/if}
              {#if camOf(it)}
                <!-- A cam switch as itself (v0.9 E369, as its 3D model is): its square front plate, its words round it. -->
                <rect class="camplate" {x} {y} width={w} height={h} />
              {:else}
              <circle class="bezel" {cx} {cy} {r} style:stroke-width={bezelW} />
              {/if}
              {#each sp.ticks as t, i (i)}
                {@const a = (t.angle * Math.PI) / 180}
                <line class="tick" x1={cx + Math.sin(a) * r} y1={cy - Math.cos(a) * r} x2={cx + Math.sin(a) * r * 1.35} y2={cy - Math.cos(a) * r * 1.35} />
              {/each}
              <!-- Its words always (v0.8 E373): at its engraved size, to scale, where the layout is small. -->
              {#if true}
                {#each sp.words as wd, i (i)}
                  {#if wd.text}<text class="tag" x={X(wd.at[0])} y={Y(wd.at[1])} font-size={u(sp.textMm)} text-anchor="middle" dominant-baseline="central" transform="rotate({wd.angle} {X(wd.at[0])} {Y(wd.at[1])})">{wd.text}</text>{/if}
                {/each}
                {#each sp.labels as line, i (i)}
                  <text class="tag" x={X(sp.labelAt[0])} y={Y(sp.labelAt[1] + i * sp.textMm * 1.3)} font-size={u(sp.textMm)} text-anchor="middle" dominant-baseline="central">{line}</text>
                {/each}
              {/if}
            {/if}
            {#if !camOf(it)}<circle class="button" {cx} {cy} r={r * 0.72} />{/if}
            <!-- In Simulate the knob points at the position it's stepped to, by E192's directions (v0.8 E255); on the
                 drawing it points as it always has. -->
            {@const turn = positions && positions[dp.el.id] !== undefined ? selectorAngle(dp.el, positions[dp.el.id]!, project) : 0}
            {#if camOf(it)}
              <!-- Its lever on its hub, a pointer, turned as the knob is (v0.9 E369): kept to the hub's height, clear of the
                   plate's words under it. -->
              {@const m = Math.min(w, h)}
              <circle class="button" {cx} {cy} r={m * 0.18} />
              <polygon class="knob" points="{cx - m * 0.04},{cy - m * 0.27} {cx + m * 0.04},{cy - m * 0.27} {cx + m * 0.08},{cy + m * 0.13} {cx - m * 0.08},{cy + m * 0.13}" transform={turn ? `rotate(${turn} ${cx} ${cy})` : undefined} />
            {:else if dp.el.params.head === "key"}
              <rect class="knob" x={cx - r * 0.08} y={cy - r * 0.35} width={r * 0.16} height={r * 0.7} transform={turn ? `rotate(${turn} ${cx} ${cy})` : undefined} />
            {:else}
              <rect class="knob" x={cx - r * 0.14} y={cy - r * 0.68} width={r * 0.28} height={r * 1.36} rx={r * 0.1} transform={turn ? `rotate(${turn} ${cx} ${cy})` : undefined} />
            {/if}
          {/if}
        {/if}
      {:else if d.back}
        <!-- Seen from inside: what's mounted through the door (dashed), and its cut-out. -->
        <!-- Its device's where it gives one (v0.8 E297), else as typed: one cut-out, read everywhere alike. -->
        <!-- A lamp's, push button's or selector's as its device or the item gives it, as before; any other part through
             the door, a handle or a meter (v0.9 E5, E6), its cut-out where it's set, none where it isn't. -->
        {@const own = bp && bp.kind !== "handle" ? (deviceCutout(project, it) ?? it.cutout) : undefined}
        {@const oc = bp && bp.kind !== "handle" ? null : doorCutout(project, it)}
        {@const cs = own ?? (oc ? cutoutString(oc) : undefined)}
        {@const c = parseCutout(cs)}
        <!-- The cut-out round the hole's centre, wherever the legend is (v0.8 E5). -->
        <!-- The device is its own size (v0.8 E189): its cut-out round its middle. -->
        {@const hole = { x, y, w, h }}
        {@const top = hole.h}
        {@const cx = hole.x + hole.w / 2}
        {@const cy = hole.y + hole.h / 2}
        {@const cam = camOf(it)}
        {#if cam}
          <!-- A cam switch's body behind the door (v0.9 E369, E378): square, at its size; no fixing screws. -->
          <rect class="behind" x={cx - u(cam.w) / 2} y={cy - u(cam.h) / 2} width={u(cam.w)} height={u(cam.h)} />
        {:else}
        <rect class="behind" {x} {y} width={w} height={h} />
        {/if}
        {#if c && "d" in c}
          <circle class="cutout" {cx} {cy} r={u(c.d) / 2} />
        {:else if c}
          <!-- An oval's ends round (v0.9 E279). -->
          {@const r = c.oval ? Math.min(u(c.w), u(c.h)) / 2 : 0}
          <rect class="cutout" x={cx - u(c.w) / 2} y={cy - u(c.h) / 2} width={u(c.w)} height={u(c.h)} rx={r} ry={r} />
        {/if}
        {@const lamp = bp?.kind === "lamp" ? bp.el : bp?.kind === "pushbutton" ? lampIn(project, bp.el)?.el : undefined}
        {#if lamp && lit?.has(lamp.id)}
          <!-- Lit in Simulate: the glow shows from inside too. -->
          <circle class="glow" {cx} {cy} r={Math.min(w, top) * 0.45} style:fill={lampGlow(lampColourOf(project, lamp))} />
        {/if}
        {#if screen}
          <!-- On the canvas (v0.9 E117) its tag, with its cut-out's size under it, inside its outline. -->
          {@const cw = c ? cutoutText(cs) : ""}
          {@const ts = fitLabel(text, w, c ? h * 0.45 : h)}
          {@const cz = c ? Math.min(SMALLEST, (w * 0.9) / (cw.length * CHAR), h * 0.3) : 0}
          <text class="tag halo" x={cx} y={onCaps(c ? cy - ts.size * 0.55 : cy, ts.size)} font-size={ts.size} text-anchor="middle" transform={ts.vertical ? `rotate(-90 ${cx} ${cy})` : undefined}>{text}</text>
          {#if c}<text class="tag halo" x={cx} y={onCaps(cy + cz * 0.65, cz)} font-size={cz} text-anchor="middle">{cw}</text>{/if}
        {:else}
          <text class="tag halo" x={cx} y={y + h + SMALLEST * 1.05} font-size={SMALLEST} text-anchor="middle">{text}</text>
          {#if c}
            <text class="dimtext halo" x={cx} y={y + h + SMALLEST * 2.3} text-anchor="middle">{cutoutText(cs)}</text>
          {/if}
        {/if}
      {:else if isDoorMeter(project, page, it)}
        <!-- An energy meter through the door (v0.9 E157), line only: its square front, its display and its four buttons;
             its name under it, or on the panel's canvas on its display. Its cut-out is on the door's drilling. -->
        <rect class="device" {x} {y} width={w} height={h} />
        <rect class="button" x={x + w * 0.12} y={y + h * 0.13} width={w * 0.76} height={h * 0.5} />
        {#each [0.2, 0.4, 0.6, 0.8] as f (f)}<circle class="button" cx={x + w * f} cy={y + h * 0.81} r={Math.min(w, h) * 0.055} />{/each}
        {#if screen}
          {@const ts = fitLabel(text, w * 0.76, h * 0.5)}
          <text class="tag" x={x + w / 2} y={onCaps(y + h * 0.38, ts.size)} font-size={ts.size} text-anchor="middle">{text}</text>
        {:else}
          <text class="tag halo" x={x + w / 2} y={y + h + SMALLEST * 1.05} font-size={SMALLEST} text-anchor="middle">{text}</text>
        {/if}
      {:else}
        {@const n = it.refs?.length ?? 0}
        <!-- Turned onto an upright rail (v0.8 E378), its name reads up the rail. -->
        <!-- On a pan assembly's way (v0.9 E153) it reads across, as its devices' fronts do. -->
        {@const seat = seats.get(it.id)}
        {@const fit = it.upright && !seat?.pole ? fitUp(text, w, h) : fitLabel(text, w, h)}
        {@const ps = placedStripOf(it)}
        {@const sp = ps ? stripPieces(ps) : null}
        <!-- A distribution block in the colour of what it carries (v0.9 E273), as in 3D: it has one to set. -->
        {@const one = n === 1 && !sp?.length ? byId.get(it.refs![0]!) : undefined}
        {@const bc = one?.symbol === "busbar" ? LAYOUT_COLOURS.conductor(barColour(project, one)) : undefined}
        {#if !sp}<rect class="device" {x} {y} width={w} height={h} style:fill={bc} />{/if}
        {#if live}
          <!-- Live in Simulate (v0.9 E11): its coil energised, lit; flagged by hand, its flag; a breaker's, fuse's or
               isolator's body, I where it's closed and 0 where it's open, its box greyed open. Nothing of its own: it's
               its schematic part's. -->
          {@const refs = it.refs ?? []}
          {@const on = refs.some((r) => live.on.has(r))}
          {@const flag = refs.map((r) => live.flags[r]).find((f) => !!f)}
          {@const st = refs.map((r) => live.closed.get(r)).find((c) => c !== undefined)}
          {#if on}<rect class="sim-energised" {x} {y} width={w} height={h} />{/if}
          {#if st === false}<rect class="sim-open" {x} {y} width={w} height={h} />{/if}
          {#if st !== undefined}
            {@const bs = Math.min(SMALLEST * 1.6, w * 0.4, h * 0.4)}
            <rect class="sim-state" class:closed={st} x={x + w - bs} {y} width={bs} height={bs} />
            <text class="sim-state-t" x={x + w - bs / 2} y={y + bs * 0.72} font-size={bs * 0.75} text-anchor="middle">{st ? "I" : "0"}</text>
          {/if}
          {#if flag}
            {@const fs = Math.min(SMALLEST * 1.6, w * 0.4, h * 0.4)}
            <polygon class="sim-flag" points="{x},{y} {x + fs},{y} {x},{y + fs}" />
            <text class="sim-flag-t" x={x + fs * 0.28} y={y + fs * 0.5} font-size={fs * 0.5} text-anchor="middle">{flag === "now" ? "N" : "F"}</text>
          {/if}
        {/if}
        {#if goesThrough(it) && !d.back}
          <!-- Through a door or a side (v0.9 E5): its face is its box, its cut-out drawn inside it, centred, where it's set. -->
          {@const c = doorCutout(project, it)}
          {#if c && "d" in c}
            <circle class="cutout" cx={x + w / 2} cy={y + h / 2} r={u(c.d) / 2} />
          {:else if c}
            {@const r = c.oval ? Math.min(u(c.w), u(c.h)) / 2 : 0}
            <rect class="cutout" x={x + w / 2 - u(c.w) / 2} y={y + h / 2 - u(c.h) / 2} width={u(c.w)} height={u(c.h)} rx={r} ry={r} />
          {/if}
        {/if}
        <!-- The way up it's fitted (v0.8 E378): a small arrow at its top edge, at its left where it's turned onto an
             upright rail. On screen and in the build pack; not on a layout's own print. -->
        {@const ah = Math.min(SMALLEST * 0.9, w * 0.3, h * 0.3)}
        {#if ps && stripHasField(project, ps.rs.strip)}
          <!-- A strip with a field side says it on its tag (v0.9 E413): no arrow. -->
        {:else if ps && it.upright && ps.rs.turned}
          <!-- Turned (v0.9 E479), its up is to its left. -->
          <polygon class="uparrow" points="{x + ah * 0.2},{y + h / 2} {x + ah},{y + h / 2 - ah * 0.5} {x + ah},{y + h / 2 + ah * 0.5}" />
        {:else if ps && it.upright}
          <!-- A strip's up on an upright rail is to its right (v0.9 E413, B). -->
          <polygon class="uparrow" points="{x + w - ah * 0.2},{y + h / 2} {x + w - ah},{y + h / 2 - ah * 0.5} {x + w - ah},{y + h / 2 + ah * 0.5}" />
        {:else if ps?.rs.turned}
          <!-- Turned on a level rail (v0.9 E479), its up is down. -->
          <polygon class="uparrow" points="{x + w / 2},{y + h - ah * 0.2} {x + w / 2 - ah * 0.5},{y + h - ah} {x + w / 2 + ah * 0.5},{y + h - ah}" />
        {:else if seat?.pole?.side === "left"}
          <!-- Left of the busbar, its top is towards it: at its right. -->
          <polygon class="uparrow" points="{x + w - ah * 0.2},{y + h / 2} {x + w - ah},{y + h / 2 - ah * 0.5} {x + w - ah},{y + h / 2 + ah * 0.5}" />
        {:else if it.upright}
          <polygon class="uparrow" points="{x + ah * 0.2},{y + h / 2} {x + ah},{y + h / 2 - ah * 0.5} {x + ah},{y + h / 2 + ah * 0.5}" />
        {:else}
          <polygon class="uparrow" points="{x + w / 2},{y + ah * 0.2} {x + w / 2 - ah * 0.5},{y + ah} {x + w / 2 + ah * 0.5},{y + ah}" />
        {/if}
        {#if sp?.length}
          <!-- A strip as it's built (v0.8 E316): each piece at its width along it, an end, a marker or a plate shaded,
               earth blocks green-yellow; a block of levels is one piece. Along its rail, however short it is (v0.9 E122):
               its own way, not its longer side. -->
          {@const across = !it.upright}
          {@const along = across ? w : h}
          {@const total = sp.reduce((a, q) => a + q.w, 0) || 1}
          <!-- The strip's numbers read one way (v0.9 E361): turned along its blocks where any must. -->
          {@const line = stripLine(sp.filter((q) => q.kind === "block").map((q) => ({ words: q.terminals.map((t) => (t ? terminalWord(t) : "")), kinds: [], along: ((across ? w : h) * q.w) / total })), across ? h : w, measureTag, BEST)}
          <!-- Each piece drawn from the one geometry (v0.9 E413, ruled 09:03), as the Terminals window draws it: a block's
               body, its levels stepped, its decks with their markers, wire entries and releases or screws; a bracket by
               its connection, a plate in its block's profile, a partition standing proud. Its middle is the numbers'
               line (E361), and a marker's words are too small to print: both left out here. On an upright rail turned
               a quarter clockwise, its start at the rail's top and its up (its field side) to its right (B). -->
          {@const k = along / total}
          <!-- Turned (v0.9 E479), each piece end for end where it is, its first still at the rail's start: what's across
               it (its fuse, its knife, its jumpers, its numbers) the other side of the strip's middle, its words still
               reading as they did. -->
          {@const turn = !!ps?.rs.turned}
          {@const s1 = turn ? -1 : 1}
          {#each sp as q, i (i)}
            {@const a = (along * sp.slice(0, i).reduce((acc, r) => acc + r.w, 0)) / total}
            {@const len = (along * q.w) / total}
            {@const tc = q.kind === "block" ? LAYOUT_COLOURS.terminal(q.colour) : undefined}
            {@const p = ps?.pieces[i]}
            {#if p && p.kind !== "gap"}
              <g transform={`${across ? `translate(${x + a} ${y + h / 2}) scale(${k})` : `translate(${x + w / 2} ${y + a}) scale(${k}) rotate(90)`}${turn ? ` rotate(180 ${p.w / 2} 0)` : ""}`}>
                {#each stripPieceShapes(project, ps!, p, { middle: false, text: false }) as s, n (n)}{@render tshape(s, k)}{/each}
              </g>
            {/if}
            {#if q.kind === "block"}
              <!-- On one line along the strip's middle (v0.9 E361): a block's levels together, the lower first (09:45: the
                   lower level takes the lower number), a line between; a level's fuse or knife against its own number;
                   nothing at its ends. Turned with it on an upright rail. Each level in its own colour on its own step. -->
              {@const deep = across ? h : w}
              {@const cx = across ? x + a + len / 2 : x + w / 2}
              {@const cy = across ? y + h / 2 : y + a + len / 2}
              {@const kinds = lowerFirst(q.kinds)}
              {@const lv = (k: number) => q.kinds.length - 1 - k}
              {@const bl = blockLine({ words: lowerFirst(q.terminals.map((t) => (t ? terminalWord(t) : ""))), kinds, along: len, jumped: kinds.map((_, k) => q.jumps.some((j) => j.level === lv(k))), deep }, line.size, line.turned, measureTag)}
              <!-- Turned with its blocks on an upright rail, its up to the right (v0.9 E413); its words still read up or level. -->
              <g transform={across ? undefined : `rotate(90 ${cx} ${cy})`}>
                {#each bl.jumps as j (j.level)}
                  <!-- Its jumper (v0.9 E375, E398): a red bar across the blocks it joins on its level, inset at its ends. -->
                  {@const e = q.jumps.find((x) => x.level === lv(j.level))!}
                  {@const x0 = cx - len / 2 + (e.first ? len * 0.15 : 0)}
                  {@const x1 = cx + len / 2 - (e.last ? len * 0.15 : 0)}
                  <rect class="lv-jumper" x={x0} y={cy + s1 * j.at - j.h / 2} width={Math.max(0, x1 - x0)} height={j.h} />
                {/each}
                {#each bl.marks as m (m.level)}
                  {#if m.kind === "fuseTerminal"}
                    <rect class="lv-carrier" x={cx - m.w / 2} y={cy + s1 * m.at - m.len / 2} width={m.w} height={m.len} rx={m.w * 0.12} />
                    <rect class="lv-fuse" x={cx - m.w * 0.3} y={cy + s1 * m.at - m.len * 0.32} width={m.w * 0.6} height={m.len * 0.64} />
                  {:else}
                    <rect class="lv-knife" x={cx - m.w / 2} y={cy + s1 * m.at - m.len / 2} width={m.w} height={m.len} />
                  {/if}
                {/each}
                {#if screen && line.size > 4 * screen}
                  {#each bl.words as t, n (n)}
                    <text class="tag" x={cx} y={onCaps(cy + s1 * t.at, line.size)} font-size={line.size} text-anchor="middle" transform={line.turned ? `rotate(-90 ${cx} ${cy + s1 * t.at})` : across ? undefined : `rotate(180 ${cx} ${cy + s1 * t.at})`} style:fill={tc ? inkFor(tc) : undefined} style:stroke={tc}>{t.text}</text>
                  {/each}
                  {#each bl.seps as sy, n (n)}
                    <line class="lv-sep" x1={cx - bl.sepHalf} y1={cy + s1 * sy} x2={cx + bl.sepHalf} y2={cy + s1 * sy} style:stroke={tc ? inkFor(tc) : undefined} />
                  {/each}
                {/if}
              </g>
            {/if}
          {/each}
        {:else}
        <!-- Earth terminals are green-yellow, in their place in the strip (9). -->
        {#each (it.refs ?? []).map((r) => byId.get(r)) as t, i (i)}
          {#if t?.symbol === "terminal" && t.params.function === "earth"}
            {#if w >= h}
              <rect class="earth" x={x + (w / n) * i} {y} width={w / n} height={h} />
            {:else}
              <rect class="earth" {x} y={y + (h / n) * i} width={w} height={h / n} />
            {/if}
          {/if}
        {/each}
        {#if n > 1}
          <!-- A terminal strip: each terminal. -->
          {#each Array.from({ length: n - 1 }, (_, i) => i + 1) as i (i)}
            {#if w >= h}
              <line class="slice" x1={x + (w / n) * i} y1={y} x2={x + (w / n) * i} y2={y + h} />
            {:else}
              <line class="slice" x1={x} y1={y + (h / n) * i} x2={x + w} y2={y + (h / n) * i} />
            {/if}
          {/each}
        {/if}
        {/if}
        {#if !sp?.length}
        <text
          class="tag"
          class:halo={fit.halo}
          x={x + w / 2}
          y={onCaps(y + h / 2, fit.size)}
          font-size={fit.size}
          text-anchor="middle"
          style:fill={bc ? inkFor(bc) : undefined}
          style:stroke={bc}
          transform={fit.vertical ? `rotate(-90 ${x + w / 2} ${y + h / 2})` : undefined}>{text}</text
        >
        {/if}
      {/if}
    {/if}
  {/each}
  {#each stripsOver as o, i (i)}
    <!-- Over another part on its rail (v0.9 E410): hatched, outlined, over both, so it's seen whichever is on top. -->
    <rect class="stripover" x={X(o.x)} y={Y(o.y)} width={u(o.w)} height={u(o.h)} stroke-width={(screen ?? 0) * 1.5} />
  {/each}
  <!-- Each terminal strip's tag (v0.9 E413, B, over E245's plate), over the strips: its name and *field*, pointing to its
       field side, always level; its name alone where it has none. -->
  {#each drawn.filter((d) => d.it.kind === "device" && !d.back && placedStripOf(d.it)) as d (d.it.id + (d.own ? "" : "~") + "strip")}
    {@const q = stripTag(d.it)}
    {#if q}
      {@const nameY = q.field === "up" ? q.cy + q.h / 2 - (q.size * (CAP_HEIGHT + 0.5)) / 2 : q.field ? q.cy - q.h / 2 + (q.size * (CAP_HEIGHT + 0.5)) / 2 : q.cy}
      {@const fieldY = q.field === "up" ? q.cy - q.h / 2 + (q.small * (CAP_HEIGHT + 0.4)) / 2 + q.size * 0.12 : q.cy + q.h / 2 - (q.small * (CAP_HEIGHT + 0.4)) / 2 - q.size * 0.12}
      <g class="striptag">
        <polygon class="stripplate" points={q.points} />
        <text class="tag" x={q.cx} y={onCaps(nameY, q.size)} font-size={q.size} text-anchor="middle">{q.text}</text>
        {#if q.field}<text class="fieldword" x={q.cx} y={onCaps(fieldY, q.small)} font-size={q.small} text-anchor="middle">field</text>{/if}
      </g>
    {/if}
  {/each}
  <!-- Each device's label (v0.9 E345, over E286): on the lid of the run above it, or turned on the upright run to its
       left, or with neither on the surface above it (the inside of the door for a door device); no wider than its device,
       its tag fitted, to scale. It moves with its device and is never placed by hand. -->
  {#each labelPlaces(project, page) as l (l.id + "tag2")}
    {@const moved = preview?.get(l.id)}
    {@const own = page.gaItems?.find((x) => x.id === l.id)}
    {@const dx = moved && own ? moved.x - own.x : 0}
    {@const dy = moved && own ? moved.y - own.y : 0}
    {@const cx = X(l.x + dx + l.w / 2)}
    {@const cy = Y(l.y + dy + l.h / 2)}
    <g class="tag2">
      <rect class="stripplate" x={X(l.x + dx)} y={Y(l.y + dy)} width={u(l.w)} height={u(l.h)} />
      <text class="tag" x={cx} y={onCaps(cy, u(l.mm))} font-size={u(l.mm)} text-anchor="middle" transform={l.up ? `rotate(-90 ${cx} ${cy})` : undefined}>{l.tag}</text>
    </g>
  {/each}
  <!-- Label plates' words, over what's on them (v0.8 E252): in one of nine places (v0.4.x T12), clear of the edge by
       half their height; a tag in the middle where they won't fit. -->
  {#each drawn.filter((d) => d.it.kind === "label" && !d.back) as d (d.it.id + (d.own ? "" : "~") + "words")}
    {@const it = d.it}
    {@const x = X(it.x)}
    {@const y = Y(it.y)}
    {@const w = u(it.w)}
    {@const h = u(it.h)}
    <!-- Its fields filled in (v0.8 E23), each line at its own height, in the room its symbol leaves (as if the plate began past it). -->
    {@const words = (resolveFields(it.text || "LABEL", project, { page }) || "LABEL").split("\n")}
    {@const tb = plateTextBox(it, ga.view === "door-back")}
    {@const tx = X(it.x + tb.x)}
    {@const tw = u(tb.w)}
    <!-- Wrapped at its spaces to the plate (v0.8 E373), each line at its engraved height, to scale (E374): a drawing of
         what's made, so under 1.8 mm on paper where the layout is small, as a detail shows it larger. Where it won't fit
         the plate it's drawn anyway, amber on screen. Its tag is no longer drawn in its words' place. -->
    <!-- Split above and below its cut-out (v0.9 E287), at a blank line in its text. -->
    {@const fitted = fitPlateWords(it, words, plateRoom(it, ga.view === "door-back"), textWidth)}
    {@const sizes = fitted.sizes.map((m) => u(m))}
    {@const showWords = true}
    {@const lines = showWords ? fitted.lines : [plateTag(it)]}
    {@const fit = showWords ? { size: sizes[0]!, halo: false } : fitLabel(lines[0]!, tw * 0.92, h, SMALLEST)}
    {@const lineSizes = showWords ? sizes : [fit.size]}
    {@const cb = it.textAt === "split" ? plateCutBand(project, page, it) : null}
    {@const at = plateLinesLayout(showWords ? it.textAt : undefined, { x: tx, y, w: tw, h }, lineSizes, Math.max(0.6, Math.min(Math.max(...lineSizes) * 0.5, tw * 0.1, h * 0.1)), it.textAt === "split" ? { above: fitted.above ?? 1, band: cb ? { top: Y(it.y + cb.top), bottom: Y(it.y + cb.bottom) } : null } : undefined)}
    {#each lines as line, i (i)}
      <text class="tag" class:halo={fit.halo} class:overfit={!fitted.fits} x={at.x} y={at.ys[i]} font-size={lineSizes[i]} text-anchor={at.anchor} dominant-baseline="central" style:fill={fitted.fits ? plateColours(it).text : undefined} style:stroke={plateColours(it).fill}>{line}</text>
    {/each}
  {/each}
  <!-- Each DIN rail's number in a circle at its left end (v0.9 E17), on screen only, as Check names it. -->
  {#each drawn.filter((d) => railNo.has(d.it.id)) as d (d.it.id + (d.own ? "" : "~") + "railno")}
    {@const it = d.it}
    {@const rn = markIn(Math.min(u(it.w), u(it.h)) / 3)}
    <g class="railno">
      <circle cx={X(it.x) + rn * 0.9} cy={Y(it.y) + rn * 0.9} r={rn * 0.75} />
      <text x={X(it.x) + rn * 0.9} y={Y(it.y) + rn * 0.9} font-size={rn * 0.85} text-anchor="middle" dominant-baseline="central">{railNo.get(it.id)}</text>
    </g>
  {/each}
  {#each frameDims as it (it.id)}
    {@const lay = dimLayout(project, page, it, drawn)}
    <g class="dimension">
      {#each lay.lines as l, i (i)}<line x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} />{/each}
      {#each lay.texts as t, i (i)}
        <text class="dimtext" x={t.at[0]} y={t.at[1]} text-anchor="middle" transform={t.vertical ? `rotate(-90 ${t.at[0]} ${t.at[1]})` : undefined}>{t.text}</text>
      {/each}
    </g>
  {/each}
</g>

<style>
  /* A rail's number (v0.9 E17; a cut piece's, v0.8 E382, before it): on screen only. */
  .ga .railno circle {
    fill: var(--panel, #fff);
    stroke: var(--accent);
    stroke-width: 0.2;
  }
  .ga .railno text {
    fill: var(--accent);
  }
  :global(body.printing) .ga .railno {
    display: none;
  }
  /* The way up a device is fitted (v0.8 E378): on screen only, not on a layout's own print. */
  .ga .uparrow {
    fill: var(--accent);
    stroke: none;
  }
  :global(body.printing) .ga .uparrow {
    display: none;
  }
  /* A plate's text too big for it (v0.8 E373): amber on screen, black when printed. */
  .ga text.overfit {
    fill: var(--warn);
  }
  :global(body.printing) .ga text.overfit {
    fill: #000;
  }
  /* A door device's face where it's larger than its cut-out, or carries its own plate (v0.8 E377). */
  .ga .face {
    fill: none;
    stroke: #000;
    stroke-width: 0.25;
  }
  .shroud {
    fill: #ecece8;
    stroke: #000;
    stroke-width: 0.06;
  }
  .ga .earth {
    fill: url(#ga-gnye);
    stroke: none;
    opacity: 0.85;
  }
  /* A strip's brackets and plates grey (v0.8 E316, v0.9 E397). */
  .ga .stripend {
    fill: #8a8f94;
    stroke: none;
  }
  .ga .partition {
    fill: #5f666b;
    stroke: #2f3337;
    stroke-width: 0.15;
  }
  .ga text {
    font-family: var(--drawing-font);
    fill: #000;
  }
  .encl {
    fill: none;
    stroke: #000;
    stroke-width: 0.35;
  }
  .encl.ref {
    stroke-width: 0.18;
    stroke-dasharray: 1.2 0.6;
  }
  /* A mounting frame's post or rail (v0.9 E267): light, behind what's on it. */
  .framebar {
    fill: none;
    stroke: #8a8f94;
    stroke-width: 0.12;
    stroke-dasharray: 0.8 0.5;
  }
  .title {
    font-size: var(--tag);
  }
  .dim,
  .tick,
  .dimension line {
    stroke: #000;
    stroke-width: 0.1;
  }
  .dimtext {
    font-size: var(--detail);
  }
  .swing {
    fill: none;
    stroke: #000;
    stroke-width: 0.07;
    stroke-dasharray: 1.2 0.5 0.2 0.5;
  }
  .panename {
    fill: #333;
  }
  .hinge {
    fill: #000;
  }
  .split {
    stroke: #000;
    stroke-width: 0.3;
  }
  .rail {
    fill: #eef0f2;
    stroke: #000;
    stroke-width: 0.12;
  }
  .lip {
    stroke: #000;
    stroke-width: 0.06;
  }
  .slot {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.06;
  }
  .ebar {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.15;
  }
  .ebarhole,
  .ebarfix {
    fill: none;
    stroke: #000;
    stroke-width: 0.08;
  }
  /* A pan assembly's parts (v0.9 E153): each way's poles and its incomer's place dashed, its busbar and neutral grey, the busbar's cover plain. */
  /* A way cover (v0.9 E284): an outline, not filled. */
  .waycover {
    fill: none;
    stroke: #000;
    stroke-width: 0.08;
  }
  .pole {
    fill: none;
    stroke: #000;
    stroke-width: 0.05;
    stroke-dasharray: 0.5 0.35;
  }
  .pole.slot {
    stroke-width: 0.1;
  }
  .wayline {
    stroke: #000;
    stroke-width: 0.1;
  }
  .cover {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.1;
  }
  .busbar {
    fill: #c9ccd1;
    stroke: #000;
    stroke-width: 0.1;
  }
  .trunking {
    fill: #f7f7f7;
    stroke: #000;
    stroke-width: 0.15;
  }
  .trunking-in {
    fill: none;
    stroke: #888;
    stroke-width: 0.08;
  }
  .device,
  .legend,
  .plate {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.15;
  }
  .plate-in {
    fill: none;
    stroke: #000;
    stroke-width: 0.06;
  }
  .phole {
    fill: #fff;
    stroke-width: 0.06;
  }
  .psym {
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  /* A door device's bezel, a heavy outer ring (v0.8 E231), about twice its rings' weight before; inside it thin ones. */
  .bezel {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.25;
  }
  .button,
  .button-in {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.07;
  }
  .button-in.clear {
    fill: none;
  }
  /* An emergency stop's mushroom head, wider than its hole (E231). */
  .head {
    fill: none;
    stroke: #000;
    stroke-width: 0.08;
    stroke-dasharray: 5.5 2.83;
  }
  .detailbox {
    fill: none;
    stroke: #000;
    stroke-width: var(--thin, 0.14);
    stroke-dasharray: 1.2 0.6;
  }
  .detaillabel {
    font-family: var(--drawing-font);
    font-size: var(--tag, 1.35px);
  }
  .frame {
    fill: none;
    stroke: #000;
    stroke-width: var(--thick, 0.27);
  }
  .caption {
    font-family: var(--drawing-font);
    font-size: var(--tag, 1.35px);
  }
  .lens {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.07;
  }
  /* An illuminated button's lens unlit in Simulate (v0.9 E270): dim, as a lamp's is. */
  .button-in.off {
    fill-opacity: 0.25;
  }
  .code {
    font-weight: 600;
  }
  .code.off {
    opacity: 0.4;
  }
  .tick {
    stroke: #000;
    stroke-width: 0.1;
  }
  /* A lamp lit in Simulate (design-v0.3 §4). */
  .glow {
    opacity: 0.6;
    filter: blur(0.5px);
  }
  .lens.off {
    fill-opacity: 0.25;
  }
  .knob {
    fill: #444;
    stroke: #000;
    stroke-width: 0.06;
  }
  .behind {
    fill: none;
    stroke: #000;
    stroke-width: 0.1;
    stroke-dasharray: 0.6 0.4;
  }
  .cutout {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.18;
  }
  /* A strip's tag (v0.9 E413, over E245's plate): its name, and *field* smaller, in the tag's own ink. */
  .fieldword {
    fill: #000;
  }
  /* A strip over a part (v0.9 E410), on the canvas only: the error colour, hatched. */
  .overstripe {
    fill: var(--error);
  }
  .stripover {
    fill: url(#ga-over);
    stroke: var(--error);
  }
  .stripplate {
    fill: var(--paper, #fff);
    stroke: #000;
    stroke-width: 0.18;
  }
  .slice {
    stroke: #000;
    stroke-width: 0.06;
  }
  /* A terminal's colour (v0.9 E273); a strip's edge drawn again over its colours. */
  .camplate {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.12;
  }
  .tcol {
    stroke: none;
  }
  /* A level's fuse carrier, its fuse, and a disconnect's knife, a blade along the block (v0.9 E361). */
  .lv-carrier {
    fill: #26292d;
    stroke: #5b6168;
    stroke-width: 0.06;
  }
  .lv-fuse {
    fill: #f4f4f2;
    stroke: none;
  }
  .lv-knife {
    fill: #ef7d1d;
    stroke: #9a4a0c;
    stroke-width: 0.06;
  }
  .lv-jumper {
    fill: #d22a1f;
    stroke: #7a1610;
    stroke-width: 0.05;
  }
  .lv-sep {
    stroke: #222;
    stroke-width: 0.08;
  }
  .edge-over {
    fill: none;
    stroke: #000;
    stroke-width: 0.15;
  }
  .tag,
  .halo {
    /* A thin white edge keeps it clean where it crosses a terminal's slice line. */
    paint-order: stroke;
    stroke: #fff;
    stroke-width: 0.12;
    stroke-linejoin: round;
  }
  .halo {
    stroke-width: 0.35;
  }
  .mark {
    font-size: var(--detail);
  }
  /* An isolator's handle in line only (v0.9 E94): a rotary's grip, a lever and the dashed arc its tip swings on. */
  .grip,
  .lever {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.07;
    stroke-linejoin: round;
  }
  .grip {
    fill: none;
  }
  /* A handle's collar (v0.9 E270): in its colour, under its marks. */
  .collar {
    stroke: #000;
    stroke-width: 0.07;
  }
  .lever-swing {
    fill: none;
    stroke: #000;
    stroke-width: 0.07;
    stroke-dasharray: 0.5 0.35;
  }
  /* Live in Simulate (v0.9 E11). */
  .sim-energised {
    fill: rgba(255, 170, 0, 0.45);
    stroke: #c77700;
    stroke-width: 0.35;
  }
  .sim-open {
    fill: rgba(120, 120, 120, 0.25);
    stroke: none;
  }
  .sim-state {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.12;
  }
  .sim-state.closed {
    fill: #2f9e44;
  }
  .sim-state-t {
    fill: #000;
    font-weight: bold;
  }
  .sim-state.closed + .sim-state-t {
    fill: #fff;
  }
  .sim-flag {
    fill: #1c7ed6;
  }
  .sim-flag-t {
    fill: #fff;
    font-weight: bold;
  }
</style>
