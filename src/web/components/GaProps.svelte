<script lang="ts">
  import { sheetName } from "../../core/panel";
  /** Where something is (v0.9 E1): *sheet 3*, or a surface by its name. */
  const where = (pg: { number: number; title: string; surface?: true }) => (pg.surface ? pg.title : sheetName(pg).toLowerCase());
  import { panOf, panSeats, seatOf } from "../../core/pan";
  import { canStand, isGeneric, standingOn, standsFor } from "../../core/stands";
  import { gaItemName, gaTurn } from "../../core/ga";
  import FieldInput from "./FieldInput.svelte";
  import PropGrid from "./PropGrid.svelte";
  import CheckDot from "./CheckDot.svelte";
  import Icon from "./Icon.svelte";
  import { gridMerged, type GridOption, type GridRow, withChecks } from "../../core/grid";
  import { chooserFor } from "../../core/partpage";
  import { placedStrips } from "../../core/strips";
  import { applyPlacedStripRow, placedStripRows } from "../../core/termpage";
  import { moduleTypeName } from "../../core/modules";
  import { FIXING_NAMES, PLATE_COLOURS, PLATE_HOLE_MM, PLATE_SYMBOLS, plateColours, plateFixing, type PlateArrow, type PlateColour } from "../../core/plates";
  import { lockSurface, setHandleFree, setTrunkingWidth, setTrunkingDepth, deleteGaItems, rotateGaItems, setDevices, setGaSettings, setGaSize, setGenericShape, setLayoutRules, setPocketPaper, updateGaItem, updateElementAnywhere, takeEarthBarDevice } from "../../core/ops";
  import { earthBarDiffers, earthBarDriven } from "../../core/drives";
  import {
    GA_SCALES,
    VIEW_NAMES,
    isWallView,
    gaItemDevice,
    partDevice,
    plateRect,
    doorLeaves,
    doorPanes,
    doorOwner,
    paneName,
    sheetPanes,
    fitScale,
    gaFrame,
    gaSizes,
    layoutRules,
    gaSize,
    isDoorDevice,
    railFill,
    DIN_RAIL_MM,
    railNumber,
    sheetLeaves,
    suitsKey,
    DETAIL_ZOOMS,
    placedAs,
    onFrame,
    frameSaid,
    framesTo,
    surfaceIn,
    viewScales,
    scaleText,
    detailOf,
    frameCaption,
    frameOf,
    zoomText,
    fitZoom,
    plateTag,
  } from "../../core/ga";
  import type { DoorLegend, GaItem, GaView, Project, TextPlace } from "../../core/model";
  import { earthPointsLine } from "../../core/checks";
  import { clockText, handleAngles, throughPage, deviceCutout, doorDevicePart, doorDeviceSize, partDeviceSize, earthBarPitch, earthBarSize, handleTie, hasDoorHandle, placedParts, TRUNKING_WIDTHS, trunkingSize } from "../../core/ga";
  import { DOOR_LEGENDS, EARTH_BAR_THREADS, EARTH_BAR_WAYS, GENERIC_SHAPES, SHAPE_NAMES, type GenericShape } from "../../core/model";
  /** The nine places for a label plate's text, row by row. */
  const PLACES: (TextPlace | "middle")[] = ["top-left", "top", "top-right", "left", "middle", "right", "bottom-left", "bottom", "bottom-right"];
  import { deviceLabel } from "../../core/devices";
  import { api } from "../api";
  import { deviceLibrary } from "../devices.svelte";
  import { displayTag } from "../../core/tags";
  import { plateTooBig } from "../../core/platemake";
  import type { Editor } from "../editor.svelte";

  /** Layout workbench (GA sheets), right side: the selected item, or the sheet's enclosure and the size library. */
  let { editor }: { editor: Editor } = $props();

  const page = $derived(editor.page);
  /** The sheet the picked items are on: this one, or one a frame shows (design-v0.3 §6). */
  const ip = $derived(editor.gaSelectionPage);
  const items = $derived((ip.gaItems ?? []).filter((i) => editor.selection.includes(i.id)));
  const one = $derived(items.length === 1 ? items[0]! : null);
  /** A strip picked on its rail (v0.9 E410): `strip:<rail>:<strip>`, never one of the sheet's items. */
  const stripPicked = $derived.by(() => {
    const m = editor.selection.length === 1 ? /^strip:([^:]+):(.+)$/.exec(editor.selection[0]!) : null;
    return m ? (placedStrips(editor.project, ip).find((q) => q.rail.id === m[1] && q.rs.strip === m[2]) ?? null) : null;
  });
  const byId = $derived(new Map(editor.project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, { e, pg }]))));
  const sizes = $derived(gaSizes(editor.project));
  let showSizes = $state(false);


  // Its library device's pictures, once the library's been opened (v0.8 E114: a project reads nothing from it before).
  const useLib = $derived(editor.project.useDeviceLibrary !== false);
  const num = (v: string) => Number(v);

  // The sheet: its view, its door (one or two leaves, or another sheet's door) and what it shows.
  const owner = $derived(page.ga ? doorOwner(editor.project, page) : null);
  const ownDoor = $derived(!!owner && owner.id === page.id);
  const leaves = $derived(owner ? doorLeaves(owner) : []);
  // A modular door (v0.4.x M13).
  const modular = $derived(!!owner?.ga?.doors?.length);
  const panes = $derived(owner ? sheetPanes(editor.project, owner) : []);
  const frame = $derived(page.ga ? gaFrame(editor.project, page) : null);
  const fits = $derived(frame ? fitScale(frame.w, frame.h) : 1);
  /** Which way a wall is seen, and where the panel's front is on it (v0.9 E4, E150). */
  const WALL_SEEN: Partial<Record<GaView, string>> = {
    "side-left": "Seen from outside, the front of the panel is at its right.",
    "side-right": "Seen from outside, the front of the panel is at its left.",
    top: "Seen from above, the front of the panel is at its foot.",
    bottom: "Seen from below, the front of the panel is at its head.",
  };
  const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

  // ---------------------------------------------------------------------------------------------------------------------
  // Panel's Properties as the property grid's rows (v0.9 E414, N11: each kind of part placed on a surface, the same way as
  // Draft's): in categories, *Part* (where it's edited, what it's of), the kind's own (a detail's, a frame's, a rail's, a
  // label plate's, a handle's, a door device's legend and its plate, a generic part's, a pan assembly's, an earth bar's),
  // *Device*, *Place and size* and *Look*; values only, the why in the grid's pane; ■ set here, □ from elsewhere. Several
  // picked share the rows they all have, *(mixed)* where they differ, each change made to every one (18:05).

  const gopt = (value: string, label: string): GridOption => ({ value, label });
  const plateSwatches = PLATE_COLOURS.map((x): GridOption => ({ value: x.value, label: x.label, swatch: x.fill }));
  const arrows = ["up", "down", "left", "right"].map((a) => gopt(a, a[0]!.toUpperCase() + a.slice(1)));
  // A plate's symbols as a drop-down under their four headings (ruled 25 Dec 2026, 08:24: Where, Fixing and Symbol drop-downs,
  // as selections they took too much room), *None* first.
  const symbols: GridOption[] = [gopt("", "None"), ...PLATE_SYMBOLS.map((x) => ({ value: x.value, label: x.label, group: x.group }))];
  const dd = (options: GridOption[]) => ({ kind: "select" as const, options });

  /** What a picked item's rows read: its part, its device and what it is, worked out once for each. */
  function ctxOf(it: GaItem) {
    const proj = editor.project;
    const first = it.refs?.[0] ? byId.get(it.refs[0])?.e : undefined;
    const mod = it.module ? proj.plant.find((x) => x.id === it.module) : undefined;
    // Its row in Design's Devices view: an earth bar's and a pan assembly's their own (v0.8 E149, v0.9 E153).
    const rowKey = it.kind === "earthbar" ? `ebar:${it.id}` : it.kind === "assembly" ? `asm:${it.id}` : it.kind !== "device" || it.part ? "" : mod ? `plant:${mod.id}` : first && suitsKey(proj, first) ? `el:${first.id}` : "";
    const dev = gaItemDevice(proj, it);
    const doorDevice = !!first && it.kind === "device" && (it.part === "handle" || isDoorDevice(proj, first));
    const legendable = it.kind === "device" && it.part !== "handle" && !!first && (first.symbol === "lamp" || first.symbol === "pushbutton");
    return {
      first,
      mod,
      rowKey,
      dev,
      // Its library device's pictures, once the library's been opened (v0.8 E114).
      libEntry: dev && useLib ? deviceLibrary.bySerial(dev.serial) : undefined,
      // The size it takes from its device (v0.9 E92), as it's turned: shown, not typed.
      devSize: partDeviceSize(proj, it),
      fill: it.kind === "rail" ? railFill(ip, proj).find((f) => f.rail.id === it.id) : undefined,
      // A door device's size and where it's from (v0.8 E189): its device's, or the default.
      doorSize: doorDeviceSize(proj, it),
      doorDevice,
      // Any other part through a door or a side (v0.9 E5): its cut-out from its device, as a lamp's.
      throughPart: !doorDevice && it.kind === "device" && !!(it.refs?.length || it.module) && throughPage(proj, ip, it),
      legendable,
      legendEl: legendable ? doorDevicePart(proj, it)?.el : undefined,
    };
  }
  /** Turned by R (v0.8 E189): not a door device, whose legend's side is its Legend, nor a dimension, a detail, a pan or a part standing on another. */
  const turns = (it: GaItem) => it.kind !== "dim" && it.kind !== "detail" && it.kind !== "assembly" && !it.stands && !doorDeviceSize(editor.project, it);

  function gaRowsOf(it: GaItem): GridRow[] {
    if (!page.ga) return [];
    const proj = editor.project;
    const x = ctxOf(it);
    const { first, dev } = x;
    const out: GridRow[] = [];
    const add = (r: GridRow) => out.push(r);
    const here = (set: unknown) => (set !== undefined && set !== null && set !== "" ? { from: "here" } : {});
    const mm = (id: string, category: string, label: string, value: number | undefined | null, extra: Partial<GridRow> = {}, ed: { min?: number; step?: number; placeholder?: string } = {}): GridRow => ({
      id,
      category,
      label,
      value: value === undefined || value === null ? "" : String(value),
      editor: { kind: "number", unit: "mm", step: ed.step ?? 5, ...(ed.min !== undefined ? { min: ed.min } : {}), ...(ed.placeholder ? { placeholder: ed.placeholder } : {}) },
      ...extra,
    });

    // What it's of, under no heading (v0.9 E430): no *Part* group, as the head says what it is and where it's edited.
    let c = "";
    if (it.kind === "device" && it.refs?.length) {
      // Its parts on the schematic, each a link to it (a coil's contacts are so, v0.9 E414).
      const refs = it.refs;
      const name = (r: string) => {
        const e = byId.get(r);
        return e ? displayTag(e.e, proj) || e.e.symbol : r;
      };
      add({
        id: "refs",
        category: c,
        label: "On the schematic",
        value: String(refs.length),
        shown: refs.slice(0, 3).map(name).join(", ") + (refs.length > 3 ? ` and ${refs.length - 3} more` : ""),
        editor: {
          kind: "collection",
          rows: [
            ...refs.slice(0, 12).map((r): GridRow => {
              const e = byId.get(r);
              return e
                ? { id: `ref:${r}`, category: c, label: name(r), value: `sheet ${e.pg.number}`, editor: { kind: "link", to: `goto:${r}` }, why: "Show it on the schematic", indent: true }
                : { id: `ref:${r}`, category: c, label: r, value: "no longer on the schematic", editor: { kind: "read" }, alert: true, indent: true };
            }),
            ...(refs.length > 12 ? [{ id: "ref:more", category: c, label: "More", value: `and ${refs.length - 12} more`, editor: { kind: "read" as const }, indent: true }] : []),
          ],
        },
        why: "Its parts on the schematic: each goes to it",
      });
    }
    if (x.mod?.module) add({ id: "module", category: c, label: "Module", value: `${x.mod.tag || `${x.mod.prefix || "A"}?`} · ${moduleTypeName(x.mod.module)}`, editor: { kind: "read" }, why: "A controller's module, set up in Design's Controller view" });
    // A device's label isn't changed on a layout (v0.9 E28): its part's, edited in Draft.
    if (it.kind === "device" && (it.refs?.length || it.module) && !x.doorDevice) add({ id: "itsLabel", category: c, label: "Its label", value: "its part's", editor: { kind: "read" }, from: "its part", why: "Its label is its part's, set in Draft: Names on the bar shows labels or tags" });

    // A detail (v0.9 E1): its letter and title, and where it's shown.
    if (it.kind === "detail") {
      c = "Detail";
      const f = frameOf(proj, it.id);
      add({ id: "letter", category: c, label: "Letter", value: it.letter ?? "", editor: { kind: "text" }, ...here(it.letter) });
      add({ id: "detailTitle", category: c, label: "Title", value: it.text ?? "", editor: { kind: "held" }, why: "Its title (SUPPLY FAN, say): drafting characters offered", ...here(it.text) });
      if (f) add({ id: "detailShown", category: c, label: "Shown", value: `sheet ${f.page.number} at ${zoomText(f.it.zoom ?? 1)}`, editor: { kind: "link", to: `goto:${f.it.id}` }, why: "Show its frame on its sheet" });
      else add({ id: "detailShown", category: c, label: "Shown", value: "not yet", editor: { kind: "read" }, warn: true, why: "Not shown yet: add a detail sheet and use Place detail… there" });
    }
    // A view of a whole surface (v0.9 E1): its scale, and whether its dimensions and notes show; or a detail's frame.
    if (it.kind === "frame") {
      c = it.surface ? "View" : "Detail frame";
      add({ id: "caption", category: c, label: "Of", value: frameCaption(proj, it), editor: { kind: "read" } });
      if (it.surface) {
        const s = proj.pages.find((p) => p.id === it.surface);
        if (s) {
          add({ id: "zoom", category: c, label: "Scale", value: String(it.zoom ?? 1), editor: { kind: "select", options: viewScales(s).map((n) => gopt(String(1 / n), `${scaleText(n)}${n === s.ga?.scale ? " (its own)" : ""}`)) }, why: "Its scale on this sheet" });
          add({ id: "plain", category: c, label: "Show dimensions and notes", value: it.plain ? "0" : "1", editor: { kind: "tick" } });
          add({ id: "gotoSurface", category: c, label: "Its surface", value: s.title, editor: { kind: "link", to: `page:${s.id}` }, why: `Go to ${s.title}` });
        }
      } else {
        const d = detailOf(proj, it);
        add({ id: "zoom", category: c, label: "Scale", value: String(it.zoom ?? 1), editor: { kind: "select", options: DETAIL_ZOOMS.map((k) => gopt(String(k), zoomText(k))) }, why: "Its detail's scale on this sheet" });
        if (d) {
          const best = fitZoom(d.it.w, d.it.h);
          add({ id: "fitZoom", category: c, label: "Fit", value: `Fit, ${zoomText(best)}`, editor: { kind: "link", to: "fitZoom", act: true }, why: `The largest that fits the sheet, as a new frame starts: ${zoomText(best)}` });
          add({ id: "gotoDetail", category: c, label: "Its detail", value: `${d.it.letter} on ${where(d.page)}`, editor: { kind: "link", to: `goto:${d.it.id}` }, why: "Show the detail it frames" });
        }
      }
    }
    // A rail's fill (v0.8 E75), and its strips in the Terminals window (v0.9 E400), the one place they're edited.
    if (x.fill) {
      const fill = x.fill;
      c = "Rail";
      const over = [fill.overlaps.length ? `${fill.overlaps.length} overlap${fill.overlaps.length === 1 ? "" : "s"}` : "", fill.overhang.length ? `${fill.overhang.length} run${fill.overhang.length === 1 ? "" : "s"} off the end` : ""].filter(Boolean).join(", ");
      add({
        id: "fill",
        category: c,
        label: "Fill",
        value: `${fill.used} of ${fill.length} mm (${pct(fill.used, fill.length)}%), ${fill.devices.length} device${fill.devices.length === 1 ? "" : "s"}${fill.strips.length ? `, ${fill.strips.map((q) => q.rs.strip).join(", ")}` : ""}`,
        editor: { kind: "read" },
        ...(over ? { alert: true, hint: over } : {}),
        why: "What's on it, and how much of its length it takes",
      });
      add({ id: "rterms", category: c, label: "Its terminal strips", value: "Terminals…", editor: { kind: "link", to: "rterms" }, why: "This rail's terminal strips as a table, the rail under it in 2D and 3D" });
    }
    if (it.kind === "dim" && it.dim) {
      c = "Dimension";
      const dim = it.dim;
      add({ id: "dimStyle", category: c, label: "Style", value: dim.style, editor: chooserFor([gopt("chain", "Chain"), gopt("baseline", "Baseline")]), why: "Chain: the gaps along a run. Baseline: each distance from the first point" });
      add({ id: "dimSays", category: c, label: "Measures", value: `${dim.axis === "h" ? "Horizontal" : "Vertical"}, ${dim.points.length} points, ${dim.points.filter((p) => p.item).length} on items`, editor: { kind: "read" }, why: "It follows the items it's on when they move. Drag it to move its line" });
    }
    if (it.kind === "label") labelPlateRows(it, add);
    if (it.kind === "device" && it.part === "handle") {
      // Its type, a lever's length and its positions (v0.9 E40, E26): its isolator's device's, read only here.
      c = "Handle";
      const hdev = partDevice(proj, it);
      const hel = doorDevicePart(proj, it)?.el;
      const [ha0, ha1] = hel ? handleAngles(proj, hel) : [0, 90];
      add({ id: "handleIs", category: c, label: "Handle", value: hdev?.handle === "lever" ? `Lever, ${hdev.leverLength ?? "its own"} mm` : "Rotary", editor: { kind: "link", to: hdev ? `device:${hdev.id}` : "devices" }, from: hdev ? "its device" : "its kind", why: hdev ? "Its isolator's device says: change it in Devices, and the door's handle is redrawn" : "Its isolator has no device yet: the Devices window" });
      add({ id: "handleAt", category: c, label: "Positions", value: `0 at ${clockText(ha0)}, I at ${clockText(ha1)}`, editor: { kind: "read" }, ...(hdev?.angles ? { from: "its device" } : {}), why: `${hdev?.angles ? "As its device sets them" : "Its kind's usual"}${hdev?.handle === "lever" ? "; the lever points away from each" : ""}` });
    }
    if (it.kind === "device" && first && hasDoorHandle(first)) {
      // An isolator worked through the door (v0.8 E115): its body and its handle kept in line, or freed.
      c = it.part === "handle" ? "Handle" : "Its handle";
      const parts = placedParts(proj, first.id);
      const tie = handleTie(proj, first.id);
      const other = it.part === "handle" ? parts.body : parts.handle;
      const whose = it.part === "handle" ? "Its body" : "Its handle";
      if (tie) add({ id: "tie", category: c, label: "In line", value: "Free its handle", editor: { kind: "link", to: "freeHandle", act: true }, why: `${whose} is on ${where(other!.page)}, in line through the door: moving one moves the other. Free its handle to place and move them apart, as on an offset shaft kit` });
      else if (parts.handle?.it.free)
        add(
          parts.body
            ? { id: "tie", category: c, label: "Freed", value: "Line up again", editor: { kind: "link", to: "lineUp", act: true }, why: `Its handle is freed: ${it.part === "handle" ? "its body" : "it"} moves alone${other ? ` (on ${where(other.page)})` : ""}. Line up again brings the handle back in front of the body` }
            : { id: "tie", category: c, label: "Freed", value: "its body isn't placed", editor: { kind: "read" }, why: "Its handle is freed, and its body isn't on the panel yet: Place parts… offers it" },
        );
      else if (!other) add({ id: "tie", category: c, label: whose, value: "not placed yet", editor: { kind: "read" }, why: `${it.part === "handle" ? "Its body isn't" : "Its handle isn't"} on the panel yet: Place parts… offers it, and it lines up` });
      else add({ id: "tie", category: c, label: "In line", value: "each alone", editor: { kind: "read" }, why: `${whose} is on ${where(other.page)}, with no backplate behind the door between them: each is placed and moved alone` });
      // A link to the part it works or is worked by (v0.9 E29).
      if (other) add({ id: "gotoOther", category: c, label: whose, value: `on ${where(other.page)}`, editor: { kind: "link", to: `goto:${other.it.id}` }, why: it.part === "handle" ? "Its isolator's body, on the backplate" : "Its handle, on the door" });
    }
    if (x.legendable) {
      // A door device's legend (v0.8 E5, E180, E184; its words v0.9 E28): its words, where it is, and its plate.
      c = "Legend";
      const lel = x.legendEl;
      if (lel && lel.symbol !== "isolator") {
        const typed = typeof lel.params.legend === "string" && lel.params.legend.trim() ? lel.params.legend : "";
        add({ id: "legendWords", category: c, label: "Words", value: typed, editor: { kind: "held" }, ...(typed ? { from: "here" } : { from: "its label" }), why: typed ? `Typed over: its label reads ${lel.label ? `“${lel.label}”` : "nothing"}` : "Follows its label: change the label on its sheet and the legend follows" });
        if (typed) add({ id: "legendBack", category: c, label: "Typed over", value: "Back to its label", editor: { kind: "link", to: "legendBack", act: true }, why: "Its legend follows its part's label again" });
      }
      add({ id: "legendAt", category: c, label: "Where", value: it.legend ?? "above", editor: dd(DOOR_LEGENDS.map((l) => gopt(l.value, l.label))), ...here(it.legend), why: "Where its legend is: the device stays where it is" });
      add({ id: "through", category: c, label: "Through its plate", value: it.through ? "1" : "0", editor: { kind: "tick" }, ...(it.through ? { from: "here" } : {}), why: "One plate the device goes through, its legend on the side Where says: held by the device, adhesive, no holes. Unticked, its legend is a plate of its own beside it" });
    }
    if (x.doorDevice && it.part !== "handle") legendPlateRows(it, add);

    // *Device*: shown, not set (v0.5 A70): a device is picked in Design.
    c = "Device";
    if (x.rowKey) {
      add({ id: "gaDevice", category: c, label: "Device", value: dev ? deviceLabel(dev) : it.kind === "earthbar" ? "none yet: listed by its thread and ways" : "none yet: its generic size", editor: { kind: "link", to: "inDesign" }, ...(dev ? { from: "Design" } : {}), why: "Its row in Design's Devices view, where its device is picked" });
      if (dev && proj.devices?.some((d) => d.id === dev.id)) add({ id: "gotoDevice", category: c, label: "Edit it", value: "Go to device", editor: { kind: "link", to: `device:${dev.id}` }, why: "Devices… on the Project tab with this device picked, to edit it" });
      // Its library device's pictures, shown and opened full size: added and taken off in the Devices window's Library tab.
      if (x.libEntry?.files.length) {
        const lib = x.libEntry;
        add({ id: "libFiles", category: c, label: "Its pictures", value: "", editor: { kind: "pictures", items: lib.files.map((f) => ({ id: f.name, name: f.name, src: api.devices.fileUrl(lib.id, f.name) })) }, from: "the library", why: "Its library device's pictures: added and taken off in the Devices window's Library tab" });
      }
    }
    if (it.kind === "device" && !x.doorDevice && !it.stands && (dev?.mounting ?? []).filter((m) => m === "din" || m === "backplate").length > 1) {
      // A part whose device can go on a rail or be screwed down (v0.9 E3): where it's placed, or as set here by hand.
      const as = placedAs(proj, ip, it);
      add({ id: "mount", category: c, label: "Mounting", value: it.mount ?? "", editor: { kind: "select", options: [gopt("", `By where it's placed: ${as === "din" ? "DIN rail" : "Backplate"}`), gopt("din", "DIN rail"), gopt("backplate", "Backplate")] }, ...here(it.mount), why: "On a DIN rail or screwed to the backplate: by where it's placed, or as set here" });
    }
    if (proj.panel?.frame && (ip.ga?.view === "side-left" || ip.ga?.view === "side-right" || ip.ga?.view === "top") && framesTo(proj, it)) {
      // What it's fixed to (v0.9 E267), by where it's placed: over a post or a rail, the frame; anywhere else, the side.
      const fr = onFrame(proj, ip, it);
      add({ id: "fixedTo", category: c, label: "Fixed to", value: fr ? `the frame, ${frameSaid(fr)}` : `${surfaceIn(ip.ga?.view)}, not the frame`, editor: { kind: "read" }, why: `Placed over a post or a rail, it's fixed to the frame's own holes, in 25 mm steps along it; anywhere else, to the panel's ${ip.ga?.view === "top" ? "top" : "side"}` });
    }
    if (x.doorDevice || x.throughPart) {
      // Its cut-out from its device (v0.8 E297, v0.9 E34): read only here; one change to the device changes every copy.
      const fromDevice = deviceCutout(proj, it);
      const pdev = partDevice(proj, it);
      if (fromDevice) add({ id: "cutout", category: c, label: "Door cut-out", value: fromDevice, shown: `${fromDevice} mm`, editor: { kind: "link", to: pdev ? `device:${pdev.id}` : "devices" }, from: "its device", why: "Its device gives its cut-out: change it in Devices, and every door device given it follows" });
      else if (pdev) {
        const std = it.part !== "handle" && x.doorDevice ? "22.3" : "";
        add({ id: "cutout", category: c, label: "Door cut-out", value: std, shown: std ? "22.3 mm, until its device has one" : "not set", editor: { kind: "link", to: `device:${pdev.id}` }, warn: true, hint: "Not set: set it in Devices", why: `Its device gives its cut-out, and has none: set it in Devices, and every part given that device follows.${std ? " Drawn at 22.3 round, a door device's standard, until its device has one." : ""}` });
      } else
        add({
          id: "doorCutout",
          category: c,
          label: "Door cut-out",
          value: it.cutout ?? "",
          editor: { kind: "text", placeholder: "e.g. 22.3" },
          ...here(it.cutout),
          ...((x.throughPart || it.part === "handle") && !it.cutout ? { warn: true, hint: "No cut-out set: give its device one (Check says so; no hole is marked out for it)" } : {}),
          why: "In mm: 22.3 round, or 92 x 92",
        });
    }
    if (it.kind === "device" && !x.doorDevice && canStand(ip, it) && !seatOf(proj, ip, it)) {
      // On a generic part (v0.9 E196, E226), a tray say, not screwed down: its foot's on it, and it goes with it.
      add({ id: "stands", category: c, label: "Stands on", value: it.stands ?? "", editor: { kind: "select", options: [gopt("", "Nothing: it's fitted"), ...standsFor(ip, it).map((s) => gopt(s.id, gaItemName(proj, s)))] }, ...here(it.stands), why: "On another part it only stands: its foot's on the part's top edge, it goes with it, and the pack doesn't mark it out" });
    }
    if (it.kind === "device" && !it.refs?.length && !it.module) {
      // The generic part (v0.4.x M5, v0.9 E226): its name, tag, depth and cut-out; its size with its place, as any part's.
      c = "Generic part";
      add({ id: "genName", category: c, label: "Name", value: it.text ?? "", editor: { kind: "text" }, ...here(it.text), why: "Its name on the bill of materials" });
      add({ id: "genTag", category: c, label: "Tag", value: it.tag ?? "", editor: { kind: "text", placeholder: "e.g. HMI1", tag: true }, ...here(it.tag), why: "Printed on it: capitals, a space a hyphen" });
      // An oval too (v0.9 E279): its width by its height, its ends round, edged with a grommet strip where nothing's in it.
      add({ id: "genCutout", category: c, label: "Cut-out", value: it.cutout ?? "", editor: { kind: "text", placeholder: "e.g. 186 x 138" }, ...here(it.cutout), why: "In mm: 22.3 round, 92 x 92, or 120 x 40 oval" });
      add(mm("genDepth", c, "Depth", it.depth, { ...here(it.depth), why: "How far out it comes: the 3D view draws it so, and Check reads it for parts that meet. Empty, it isn't known and it's passed over" }, { min: 1, step: 1, placeholder: "Not set" }));
      // How it's drawn in 3D (v0.9 E285): a box, a drawing pocket or a UPS sled. Only how it's drawn: still the generic part.
      add({ id: "genShape", category: c, label: "Shape", value: it.shape ?? "", editor: chooserFor([gopt("", SHAPE_NAMES.box), ...GENERIC_SHAPES.map((sh) => gopt(sh, SHAPE_NAMES[sh]))]), ...here(it.shape), why: "How it's drawn in 3D: still a generic part, with its size, its depth and its cut-out, on the bill by its name" });
      if (it.shape === "pocket") add({ id: "paper", category: c, label: "Its paper", value: it.h >= it.w ? "portrait" : "landscape", editor: dd([gopt("portrait", "A4 portrait"), gopt("landscape", "A4 landscape")]), why: "An A4 pocket, portrait (240 × 320 mm) or landscape (320 × 240 mm)" });
      else if (it.shape === "sled") add({ id: "sledIs", category: c, label: "A sled", value: "a steel tray along its top", editor: { kind: "read" }, why: "A steel tray along its top edge, braced to the plate under each end: what stands on it stands on the tray" });
      const on = standingOn(ip, it);
      if (on.length) add({ id: "standingOn", category: c, label: on.length === 1 ? "Stands on it" : "Stand on it", value: on.map((s) => gaItemName(proj, s)).join(", "), editor: { kind: "read" } });
    }
    if (it.kind === "assembly") {
      // A pan assembly (v0.9 E153): its tag, what's on its ways, and what it's made of, its device's; what's on it is Draft's (v0.9 E277).
      c = "Pan assembly";
      const s = panOf(proj, it);
      const on = panSeats(proj).filter((q) => q.seat.asm.id === it.id);
      const poles = on.filter((q) => q.seat.pole).length;
      add({ id: "asmTag", category: c, label: "Tag", value: it.tag ?? "", editor: { kind: "text", placeholder: "e.g. PAN1", tag: true }, ...here(it.tag) });
      add({ id: "asmWays", category: c, label: "Ways", value: `${s.ways} of ${s.poles} pole${s.poles === 1 ? "" : "s"} at ${s.pitch} mm, ${poles} part${poles === 1 ? "" : "s"} on them`, editor: { kind: "read" }, from: "its device", why: "Each breaker's way is set in Draft, its Pan way in its Properties: Panel puts each in place by itself, and they move with it. Each is wired on the sheets as any part is; its way says which hole its neutral and earth go in" });
      add({ id: "asmIncomer", category: c, label: "Its incomer", value: on.some((q) => q.seat.slot) ? on.filter((q) => q.seat.slot).map((q) => gaItemName(proj, q.it)).join(", ") : `not marked yet: a ${s.incomerPoles} pole ${s.incomer === "terminals" ? "terminal block" : "modular switch disconnector"}`, editor: { kind: "read" }, why: "The device that switches a supply onto its lines is marked its Pan incomer in Draft" });
    }
    if (it.kind === "earthbar") earthBarRows(it, add);

    // *Place and size*, as each kind is sized (v0.8 E189, E190, E251; v0.9 E18, E92).
    if (it.kind !== "dim") {
      c = "Place and size";
      const dragWhy = `Drag to move (5 mm steps, Ctrl for 1 mm)${it.kind === "frame" ? ". Its size is its detail's at its scale" : x.doorSize || x.devSize ? "" : it.kind === "trunking" ? "; drag the square at its end for its length" : it.kind === "earthbar" ? "; its size comes from its thread and ways" : "; drag the corner square to size it"}.${it.kind === "assembly" ? " What's on it goes with it." : it.kind !== "device" && it.kind !== "detail" && it.kind !== "frame" ? " Ctrl+D makes a copy." : ""}`;
      add(mm("x", c, "X", it.x, { why: dragWhy }));
      add(mm("y", c, "Y", it.y, { why: dragWhy }));
      if (it.kind === "frame" || it.kind === "earthbar") {
        // A frame's size is its detail's at its scale; an earth bar's, its thread's and its ways' (above).
      } else if (x.doorSize) {
        // A door device is its device's size, or its kind's default (v0.8 E189): read only here.
        const dd = it.part === "handle" ? partDevice(proj, it) : dev;
        const fromDev = x.doorSize.from === "device";
        const said = fromDev ? "From its device: its size is its device's, not sized here" : it.part === "handle" ? "Default: a door handle's size, until its isolator's device has one" : "Default: a door device's generic size until it has a device, not sized here";
        add({ id: "w", category: c, label: "Width", value: String(it.w), shown: `${it.w} mm`, editor: { kind: "read" }, from: fromDev ? "its device" : "its kind", why: said });
        add({ id: "h", category: c, label: "Height", value: String(it.h), shown: `${it.h} mm`, editor: { kind: "read" }, from: fromDev ? "its device" : "its kind", why: said });
        if (it.part !== "handle" || dd) add({ id: "sizeDevices", category: c, label: "Its size", value: "Devices…", editor: { kind: "link", to: dd ? `device:${dd.id}` : "devices" }, why: dd ? "The Devices window with its device picked, to edit it" : "The Devices window: make a device there, then give it this part in Design" });
      } else if (it.kind === "trunking") {
        // Trunking comes in standard widths, picked on a bar as a wire's size is (05:58); only its length is typed or dragged (v0.8 E190).
        const ts = trunkingSize(it);
        const std = TRUNKING_WIDTHS.includes(ts.width);
        const widths = [...new Set([...TRUNKING_WIDTHS, ts.width])].sort((a, b) => a - b);
        add({ id: "tWidth", category: c, label: "Width", value: String(ts.width), editor: { kind: "steps", unit: "mm", options: widths.map((w) => ({ value: String(w), label: String(w), ...(TRUNKING_WIDTHS.includes(w) ? {} : { off: "Not a standard width: pick one of them" }) })) }, ...(std ? {} : { warn: true, hint: "Not a standard width" }), why: "Trunking comes in standard widths, picked here" });
        // Its depth (v0.9 E18), beside its width: the cut list gives 40 × 60, the 3D view and Check read it.
        add(mm("tDepth", c, "Depth", it.depth, { ...here(it.depth), why: "Its depth, for the cut list, the 3D view and Check's parts that meet. Empty: none is known" }, { min: 5, placeholder: "none" }));
        add(mm("tLength", c, "Length", ts.length, { why: dragWhy }, { min: 5 }));
      } else if (it.kind === "rail") {
        // A DIN rail is 35 mm (v0.8 E251): only its length is typed or dragged.
        add({ id: "rWidth", category: c, label: "Width", value: String(DIN_RAIL_MM), shown: `${DIN_RAIL_MM} mm`, editor: { kind: "read" }, why: "All DIN rail is 35 mm" });
        add(mm("rLength", c, "Length", !it.upright ? it.w : it.h, { why: dragWhy }, { min: 5 }));
      } else if (x.devSize) {
        // A part with a device is its device's size (v0.9 E92): read only here, its depth with it.
        const from = { from: "its device", why: "Its size is from its device: change it in Devices" };
        add({ id: "w", category: c, label: "Width", value: String(it.w), shown: `${it.w} mm`, editor: { kind: "read" }, ...from });
        add({ id: "h", category: c, label: "Height", value: String(it.h), shown: `${it.h} mm`, editor: { kind: "read" }, ...from });
        add({ id: "d", category: c, label: "Depth", value: String(x.devSize.d || ""), shown: x.devSize.d ? `${x.devSize.d} mm` : "not set", editor: { kind: "read" }, ...from });
        if (dev) add({ id: "sizeDevices", category: c, label: "Its size", value: "Devices…", editor: { kind: "link", to: `device:${dev.id}` }, why: "The Devices window with its device picked" });
      } else {
        add(mm("w", c, "Width", it.w, { why: dragWhy }));
        add(mm("h", c, "Height", it.h, { why: dragWhy }));
      }
    }
    // *Look*: its turn, a drop-down of the turns it takes (v0.9 E440: 0° or 90°, as R turns it a quarter and back); none on
    // a door device (v0.8 E189: its legend's side is its Legend), nor on what doesn't turn.
    if (turns(it)) add(rotationRow([it]));
    return out;
  }

  /** A label plate's rows (v0.8 E1, E23, E372, E373; v0.4.x T12; v0.9 E287). */
  function labelPlateRows(it: GaItem, add: (r: GridRow) => void) {
    const c = "Label plate";
    const set = (v: unknown) => (v !== undefined && v !== null && v !== "" ? { from: "here" } : {});
    // Its tag (v0.8 E1, E372): given when it's placed, never typed, never reused.
    add({ id: "plateTag", category: c, label: "Tag", value: plateTag(it), editor: { kind: "read" }, from: "when it's placed", why: "Given when the plate is placed, counting on: it's never reused, so it can't come to mean another plate" });
    // Its words too big for it (v0.8 E373): drawn anyway, amber, and said here with what would fit.
    const big = plateTooBig(editor.project, editor.page, it);
    // Across the row (wide), its lines and its fields' preview having the room they need.
    add({ id: "plateText", category: c, label: "Text", value: it.text ?? "", editor: { kind: "held", wide: true }, ...set(it.text), ...(big ? { warn: true, hint: big } : {}), why: "Its words, a line break for a second line; a field (its serial number, say) or a drafting character where the caret is. Long lines wrap at their spaces to fit" });
    // A text height a line (v0.8 E23): the second line's beside the first's, the first's unless typed.
    add({ id: "textMm", category: c, label: "Engraved text height", value: String(it.textMm ?? 5), editor: { kind: "number", unit: "mm", min: 1, step: 0.5 }, ...set(it.textMm), why: "Its lines are drawn at their heights, to scale, on the layout, in a detail and in the export" });
    add({ id: "text2Mm", category: c, label: "Second line", value: it.text2Mm === undefined ? "" : String(it.text2Mm), editor: { kind: "number", unit: "mm", min: 1, step: 0.5, placeholder: String(it.textMm ?? 5) }, ...set(it.text2Mm), why: "The second line's height: the first's unless typed" });
    // Its colours (v0.8 E23): the back picked, its text black or white by it, shown, never set.
    add({ id: "plateColour", category: c, label: "Colour", value: it.colour ?? "white", editor: { kind: "colour", options: plateSwatches }, ...set(it.colour) });
    add({ id: "plateTextColour", category: c, label: "Its text", value: plateColours(it).text === "black" ? "Black" : "White", editor: { kind: "read" }, from: "its colour", why: "Worked out from its colour: black on White and Yellow, white on the rest" });
    // Its symbol (v0.8 E23): from the library of sixteen, in four groups, at its left.
    add({ id: "plateSymbol", category: c, label: "Symbol", value: it.symbol ?? "", editor: dd(symbols), ...set(it.symbol), why: "A symbol at its left, from the library of sixteen, under its four headings" });
    if (it.symbol === "arrow") add({ id: "plateArrow", category: c, label: "Arrow", value: it.arrow ?? "up", editor: dd(arrows), ...set(it.arrow) });
    // Its fixing (v0.8 E23): 2 holes to start (ruled), 4, or adhesive; a door back's adhesive only.
    if (ip.ga?.view === "door-back") add({ id: "plateFixing", category: c, label: "Fixing", value: "Adhesive", editor: { kind: "read" }, why: "Adhesive: on a door back its fixings would show on the front of the door, so holes aren't offered" });
    else {
      add({ id: "plateFixing", category: c, label: "Fixing", value: plateFixing(it, false), editor: dd((["2", "4", "adhesive"] as const).map((f) => gopt(f, FIXING_NAMES[f]))), ...set(it.fixing) });
      if (plateFixing(it, false) !== "adhesive") add({ id: "plateHole", category: c, label: "Hole Ø", value: String(it.holeMm ?? PLATE_HOLE_MM), editor: { kind: "number", unit: "mm", min: 1, step: 0.5 }, ...set(it.holeMm) });
    }
    // Where the text sits on the plate (v0.4.x T12); split above and below its cut-out (v0.9 E287).
    add({ id: "textAt", category: c, label: "Text position", value: it.textAt ?? "middle", editor: { kind: "held" }, ...set(it.textAt), why: "Where its text sits on the plate, or Split: its text above its cut-out and below it, or at its top and its foot where it has none. A blank line in its text marks where it's split; with none, its first line goes above and the rest below" });
  }

  /** A door device's own legend plate's rows (v0.8 E307; v0.9 E27): a label plate's, white, black text, adhesive to start. */
  function legendPlateRows(it: GaItem, add: (r: GridRow) => void) {
    const c = "Legend plate";
    const lp = it.legendPlate ?? {};
    const set = (v: unknown) => (v !== undefined && v !== null && v !== "" ? { from: "here" } : {});
    add({ id: "lpColour", category: c, label: "Colour", value: lp.colour ?? "white", editor: { kind: "colour", options: plateSwatches }, ...set(lp.colour), why: "The plate its legend is made on, when it isn't on a label plate: in the label plates export" });
    add({ id: "lpTextColour", category: c, label: "Its text", value: plateColours({ colour: lp.colour }).text === "black" ? "Black" : "White", editor: { kind: "read" }, from: "its colour", why: "Worked out from its colour: black on White and Yellow, white on the rest" });
    add({ id: "lpFixing", category: c, label: "Fixing", value: lp.fixing ?? "adhesive", editor: dd((["adhesive", "2", "4"] as const).map((f) => gopt(f, FIXING_NAMES[f]))), ...set(lp.fixing), why: "Adhesive to start: held by the device through its hole. Given holes, the plate grows to keep its words clear of them" });
    if (lp.fixing) add({ id: "lpHole", category: c, label: "Hole Ø", value: String(lp.holeMm ?? PLATE_HOLE_MM), editor: { kind: "number", unit: "mm", min: 1, step: 0.5 }, ...set(lp.holeMm) });
    add({ id: "lpTextMm", category: c, label: "Engraved text height", value: String(lp.textMm ?? 5), editor: { kind: "number", unit: "mm", min: 1, step: 0.5 }, ...set(lp.textMm), why: "Its legend's engraved height: on the door, in a detail and in the export" });
    add({ id: "lpText2Mm", category: c, label: "Second line", value: lp.text2Mm === undefined ? "" : String(lp.text2Mm), editor: { kind: "number", unit: "mm", min: 1, step: 0.5, placeholder: String(lp.textMm ?? 5) }, ...set(lp.text2Mm), why: "Its second line's height: the first's unless typed" });
    add({ id: "lpSymbol", category: c, label: "Symbol", value: lp.symbol ?? "", editor: dd(symbols), ...set(lp.symbol), why: "A symbol at its left, from the library of sixteen, under its four headings" });
    if (lp.symbol === "arrow") add({ id: "lpArrow", category: c, label: "Arrow", value: lp.arrow ?? "up", editor: dd(arrows), ...set(lp.arrow) });
  }

  /** An earth bar's rows (v0.8 E149, E254, E291; E230): its thread and its ways picked, or its device's; its size worked out. */
  function earthBarRows(it: GaItem, add: (r: GridRow) => void) {
    const c = "Earth bar";
    const z = earthBarSize(it);
    const byDev = new Map(earthBarDriven(editor.project, it).map((q) => [q.field, q]));
    const devWhy = "Its device's, set in Devices: Take the device's sizes the bar to it";
    const th = byDev.get("thread");
    if (th) add({ id: "thread", category: c, label: "Thread", value: String(th.value), editor: { kind: "read" }, from: "its device", why: devWhy });
    else add({ id: "thread", category: c, label: "Thread", value: z.hole, editor: chooserFor(EARTH_BAR_THREADS.map((t) => gopt(t, t))), ...(it.hole ? { from: "here" } : {}) });
    const wy = byDev.get("ways");
    if (wy) add({ id: "points", category: c, label: "Ways", value: String(wy.value), editor: { kind: "read" }, from: "its device", why: devWhy });
    else add({ id: "points", category: c, label: "Ways", value: String(z.points), editor: { kind: "number", min: EARTH_BAR_WAYS[0], max: EARTH_BAR_WAYS[1], step: 1 }, ...(it.points ? { from: "here" } : {}) });
    const differs = earthBarDiffers(editor.project, it);
    if (differs.length) add({ id: "takeBarDevice", category: c, label: "Not as its device", value: "Take the device's", editor: { kind: "link", to: "takeBarDevice", act: true }, warn: true, hint: `Drawn with ${differs.map((q) => `${q.label.toLowerCase()} ${q.own}`).join(" and ")}: not as its device has it`, why: "Size the bar to its device's thread and ways" });
    add({ id: "barSize", category: c, label: "Size", value: `${z.length} × ${z.width} mm`, editor: { kind: "read" }, from: "its thread and ways", why: `From its thread and ways: ${z.points} holes ${earthBarPitch(z.hole)} mm apart, a fixing slot at each end` });
    // The earth points the job needs (v0.8 E230).
    const need = earthPointsLine(editor.project);
    if (need) add({ id: "barNeed", category: c, label: "The job needs", value: need, editor: { kind: "read" } });
  }

  const gaRows = $derived(one ? gaRowsOf(one) : []);
  /** Several picked (v0.9 E414, 18:05): the rows they all have, *(mixed)* where they differ; Rotate where every one turns. */
  const manyGaRows = $derived.by((): GridRow[] => {
    if (items.length < 2 || !page.ga) return [];
    const shared = gridMerged(items.map(gaRowsOf)).filter((r) => r.id !== "editedOn");
    return [...shared, ...(items.every(turns) ? [rotationRow(items)] : [])];
  });

  /** Their *Rotation* (v0.9 E440): 0° or 90°, (mixed) where several differ. */
  function rotationRow(its: GaItem[]): GridRow {
    const at = its.map((it) => gaTurn(editor.project, it));
    const alike = at.every((t) => t === at[0]);
    return { id: "rotation", category: "Look", label: "Rotation", value: alike ? String(at[0]) : "", ...(alike ? {} : { mixed: true }), editor: { kind: "select", options: [gopt("0", "0°"), gopt("90", "90°")] }, why: "Its turn on the surface, a quarter at a time: R turns it a quarter and back too" };
  }
  /** A row changed on one item: where it's kept, as each box of Panel's Properties did. Called inside `editor.apply`. */
  function gaChangeOn(p: Project, it: GaItem, id: string, value: string) {
    const pid = ip.id;
    const n = Number(value);
    const set = (patch: Parameters<typeof updateGaItem>[3]) => updateGaItem(p, pid, it.id, patch);
    // Its legend plate, from the project as it now is, so several picked each keep their own.
    const lp = (patch: NonNullable<GaItem["legendPlate"]>) => set({ legendPlate: { ...(p.pages.find((pg) => pg.id === pid)?.gaItems?.find((g) => g.id === it.id)?.legendPlate ?? {}), ...patch } });
    // Its turn (v0.9 E440): a quarter, only where it isn't at the turn picked already.
    if (id === "rotation") return void (Number(value) !== gaTurn(p, it) && rotateGaItems(p, pid, [it.id]));
    switch (id) {
      case "letter":
        return set({ letter: value });
      case "zoom":
        return set({ zoom: n });
      case "plain":
        return set({ plain: value !== "1" });
      case "dimStyle":
        return it.dim ? set({ dim: { ...it.dim, style: value as "chain" | "baseline" } }) : undefined;
      case "textMm":
        return set({ textMm: n });
      case "text2Mm":
        return set({ text2Mm: value ? n : undefined });
      case "plateColour":
        return set({ colour: value as PlateColour });
      case "plateArrow":
        return set({ arrow: value as PlateArrow });
      case "plateSymbol":
        return set({ symbol: (value || undefined) as GaItem["symbol"] });
      case "plateFixing":
        return set({ fixing: value === "2" ? undefined : (value as "4" | "adhesive") });
      case "plateHole":
        return set({ holeMm: n });
      case "legendAt":
        return set({ legend: value === "above" ? undefined : (value as DoorLegend) });
      case "through":
        return set({ through: value === "1" || undefined });
      case "lpColour":
        return lp({ colour: value as PlateColour });
      case "lpFixing":
        return lp({ fixing: value === "adhesive" ? undefined : (value as "2" | "4") });
      case "lpHole":
        return lp({ holeMm: n });
      case "lpTextMm":
        return lp({ textMm: n });
      case "lpText2Mm":
        return lp({ text2Mm: value ? n : undefined });
      case "lpArrow":
        return lp({ arrow: value as PlateArrow });
      case "lpSymbol":
        return lp({ symbol: (value || undefined) as NonNullable<GaItem["legendPlate"]>["symbol"] });
      case "mount":
        return set({ mount: (value || undefined) as "din" | "backplate" | undefined });
      case "genName":
        return set({ text: value });
      case "genTag":
      case "asmTag":
        // Capitals and hyphens (v0.9 E301), as the op keeps a tag.
        return set({ tag: value });
      case "genCutout":
      case "doorCutout":
        return set({ cutout: value });
      case "genDepth":
        return set({ depth: value ? n : undefined });
      case "genShape":
        return setGenericShape(p, pid, it.id, (value || null) as GenericShape | null);
      case "paper":
        return setPocketPaper(p, pid, it.id, value as "portrait" | "landscape");
      case "stands":
        return set({ stands: value || undefined });
      case "thread":
        return set({ hole: value });
      case "points":
        return set({ points: n });
      case "x":
        return set({ x: n });
      case "y":
        return set({ y: n });
      case "w":
        return set({ w: n });
      case "h":
        return set({ h: n });
      case "tWidth":
        return setTrunkingWidth(p, pid, it.id, n);
      case "tDepth":
        return setTrunkingDepth(p, pid, it.id, value === "" ? null : n);
      case "tLength":
        return set(it.upright ? { h: n } : { w: n });
      case "rLength":
        return set(!it.upright ? { w: n } : { h: n });
    }
  }
  function gaChange(id: string, value: string) {
    const it = one;
    if (!it) return;
    // The width new trunking starts at follows the last picked (v0.8 E190).
    if (id === "tWidth") editor.trunkingWidth = Number(value);
    editor.apply((p) => gaChangeOn(p, it, id, value));
  }
  function gaChangeMany(id: string, value: string) {
    // One whose device sets the row keeps its device's (v0.9 E493, R46): the change goes to each whose own it is.
    const its = items.filter((it) => {
      const own = gaRowsOf(it).find((r) => r.id === id);
      return !(own?.editor.kind === "read" && own.from === "its device");
    });
    if (id === "tWidth") editor.trunkingWidth = Number(value);
    editor.apply((p) => {
      for (const it of its) gaChangeOn(p, it, id, value);
    });
  }
  /** A link or an action in a row. */
  function gaLink(to: string) {
    if (to.startsWith("goto:")) return editor.goTo(to.slice(5));
    if (to.startsWith("device:")) return editor.goToDevice(to.slice(7));
    if (to.startsWith("page:")) return editor.setPage(to.slice(5));
    if (to === "devices") return editor.openDevices([]);
    const it = one;
    if (!it) return;
    const pid = ip.id;
    const x = ctxOf(it);
    const first = x.first;
    switch (to) {
      case "fitZoom": {
        const d = detailOf(editor.project, it);
        if (d) editor.apply((p) => updateGaItem(p, pid, it.id, { zoom: fitZoom(d.it.w, d.it.h) }));
        return;
      }
      case "rterms":
        return editor.openStrips(pid, it.id);
      case "freeHandle":
        return first && editor.apply((p) => setHandleFree(p, first.id, true));
      case "lineUp":
        return first && editor.apply((p) => setHandleFree(p, first.id, false));
      case "legendBack": {
        const lel = x.legendEl;
        return lel && editor.apply((p) => updateElementAnywhere(p, lel.id, { params: { legend: "" } }));
      }
      case "inDesign":
        return editor.showDevice(x.rowKey);
      case "takeBarDevice":
        return editor.apply((p) => takeEarthBarDevice(p, pid, it.id));
      case "rotate":
        return editor.apply((p) => rotateGaItems(p, pid, [it.id]));
    }
  }
  /**
   * What a placed item is, for its head (v0.9 E430): its kind, and with a part's or a generic part's name after it as a
   * fly-out's is (*Device: R1-30*, P9).
   */
  function headOf(it: GaItem): string {
    const kind = it.kind === "rail" ? `DIN rail ${railNumber(ip, it)}` : it.kind === "trunking" ? "Trunking" : it.kind === "earthbar" ? "Earth bar" : it.kind === "assembly" ? "Pan assembly" : it.kind === "label" ? "Label plate" : it.kind === "dim" ? "Dimension" : it.kind === "detail" ? `Detail ${it.letter ?? ""}` : it.kind === "frame" ? (it.surface ? "View" : "Detail frame") : it.part === "handle" ? "Door handle" : isGeneric(it) ? "Generic part" : "Device";
    if (it.kind !== "device" || it.part === "handle") return kind;
    const name = gaItemName(editor.project, it);
    return name && name !== "A device" ? `${kind}: ${name}` : kind;
  }
  function gaLinkMany(to: string) {
    const ids = items.map((i) => i.id);
    const pid = ip.id;
    if (to === "rotate") editor.apply((p) => rotateGaItems(p, pid, ids));
  }
</script>

<div class="props">
  {#if !page.ga}
    <h3>Panel</h3>
  {:else if stripPicked}
    {@const ps = stripPicked}
    <!-- A strip picked on its rail (v0.9 E410, ruled 10:11; shown at a click since v0.9 E459): the property grid, as the
         Terminals window's, with *Open in Terminals* a link. -->
    <h3>Strip {ps.rs.strip} on rail {railNumber(ip, ps.rail)}</h3>
    <div class="stripgrid">
      <PropGrid rows={placedStripRows(editor.project, ps)} label="The strip's properties" onchange={(id, v) => editor.apply((p) => applyPlacedStripRow(p, ip.id, ps.rail.id, ps.rs.strip, id, v))} />
    </div>
    <p class="hint"><button class="link" onclick={() => editor.openStrips(ip.id, ps.rail.id, ps.rs.strip)} title="This strip in the Terminals window, the one place its blocks are edited">Open in Terminals →</button> Drag it along its rail, onto another or off it, or double-click it for the Terminals window.</p>
  {:else if one}
    <!-- The head says what it is, and under it where it is (v0.9 E430: once the *Part* group's *Edited on*). -->
    {@const title = headOf(one)}
    <div class="phead">
      <h3 title={title}>{title}</h3>
      <!-- What Check has about it (v0.9 E495), as in Draft's Properties. -->
      <CheckDot {editor} ids={[one.id]} />
      <!-- Delete beside the head (v0.9 E432): it isn't a property. Del still deletes. -->
      <button type="button" class="danger del" title="Delete {title} (Del)" aria-label="Delete" onclick={() => { editor.apply((p) => deleteGaItems(p, ip.id, [one.id])); editor.selection = []; }}><Icon name="trash" size={15} /></button>
    </div>
    <p class="psub" title={ip.id !== page.id ? `It's on ${where(ip)}: changes are made there` : `On ${where(ip)}`}>On {where(ip)}{ip.id !== page.id ? " · edited there" : ""}</p>
    <!-- As the property grid's rows (v0.9 E414, N11), Draft's and Devices' way: values only, the why in its pane. -->
    <div class="gagrid"><PropGrid rows={withChecks(gaRows, editor.findings, [one.id])} onchange={gaChange} onlink={gaLink} held={heldGa} label="Properties" /></div>
  {:else if items.length > 1}
    <div class="phead">
      <h3>{items.length} items</h3>
      <CheckDot {editor} ids={items.map((i) => i.id)} />
      <!-- Delete beside the head, as for one (v0.9 E432). Del still deletes. -->
      <button type="button" class="danger del" title="Delete the {items.length} items (Del)" aria-label="Delete" onclick={() => { const ids = items.map((i) => i.id); editor.apply((p) => deleteGaItems(p, ip.id, ids)); editor.selection = []; }}><Icon name="trash" size={15} /></button>
    </div>
    <!-- What they have in common (v0.9 E414, 18:05), (mixed) where they differ, set on every one. -->
    {#if manyGaRows.length}<div class="gagrid"><PropGrid rows={manyGaRows} onchange={gaChangeMany} onlink={gaLinkMany} label="What they have in common" /></div>{/if}
  {:else}
    <h3>{page.surface ? page.title || VIEW_NAMES[page.ga.view] : VIEW_NAMES[page.ga.view]}</h3>
    <div class="grid">
      {#if page.ga.view !== "detail"}
      <!-- A surface is at 1 to 1 on the panel's canvas (v0.9 E12): its scale is its notes' and the views' of it on sheets. -->
      <label title={page.surface ? "On the panel's canvas it's at 1 to 1. Its notes are laid out at this scale, and a view of it on a sheet starts at it" : undefined}>
        {page.surface ? "Scale on paper" : "Scale"}
        <span class="scale">
          1:<input
            type="number"
            min="0.5"
            step="0.5"
            list="ferrule-ga-scales"
            value={page.ga.scale}
            onchange={(e) => editor.apply((p) => setGaSettings(p, editor.pageId, { scale: num(e.currentTarget.value) }))}
          />
          <button title="The largest that fits the sheet: 1:{fits}" onclick={() => editor.apply((p) => setGaSettings(p, editor.pageId, { scale: fits }))}>Fit</button>
        </span>
        <datalist id="ferrule-ga-scales">{#each GA_SCALES as s (s)}<option value={s}></option>{/each}</datalist>
      </label>
      {/if}
    </div>
    {#if page.surface}
      <!-- On the panel's canvas (v0.9 E12): locked, it isn't moved by accident; its parts are still edited. -->
      <label class="tick"><input type="checkbox" checked={!!page.locked} onchange={(e) => editor.apply((p) => lockSurface(p, editor.pageId, e.currentTarget.checked))} /> Locked in place</label>
    {/if}
    {#if page.ga.view === "detail"}
      <p class="hint">Annotations, and views and details of the panel, each at its own scale.</p>
    {:else}
      <!-- Its size is the panel's (v0.9 E14, E85), set in the Panel window. -->
      {@const size = gaSize(editor.project, page)}
      <p class="hint">
        {size.w} × {size.h} mm{page.ga.view === "backplate" ? `, its ${page.ga.at ? "compartment" : "enclosure"}${page.ga.enclosure.d ? `, ${page.ga.enclosure.d} deep` : ""}` : isWallView(page.ga.view) ? ", worked out from the panel's" : ""}: set in the Panel window.
        {#if WALL_SEEN[page.ga.view]}{WALL_SEEN[page.ga.view]}{:else if page.ga.view === "wall"}Seen from the compartment it faces.{/if}
      </p>
    {/if}
    {#if ownDoor}
      <!-- Its doors are set out in the Panel window, drawn (v0.9 E90). -->
      <p class="hint">{panes.length === 1 ? `One door, hinged on the ${panes[0]!.hinge}` : `${panes.length} doors`}: split, merged and hinged in the Panel window.</p>
    {/if}
    {#if owner && modular}
      <label>
        Shows
        <select
          value={page.ga.pane ? page.ga.pane.join(":") : ""}
          onchange={(e) => {
            const v = e.currentTarget.value;
            editor.apply((p) => setGaSettings(p, editor.pageId, { pane: v ? (v.split(":").map(Number) as [number, number]) : null, leaf: null }));
          }}
        >
          <option value="">The whole door</option>
          {#each panes as pn (pn.col + ":" + pn.row)}<option value="{pn.col}:{pn.row}">{paneName(pn)}{pn.name ? ` (${pn.label})` : ""}</option>{/each}
        </select>
      </label>
    {:else if owner && leaves.length > 1}
      <label>
        Shows
        <select
          value={page.ga.leaf === undefined ? "" : String(page.ga.leaf)}
          onchange={(e) => {
            const v = e.currentTarget.value;
            editor.apply((p) => setGaSettings(p, editor.pageId, { leaf: v === "" ? null : (Number(v) as 0 | 1) }));
          }}
        >
          <option value="">Both leaves, side by side</option>
          <option value="0">The left leaf (from the front)</option>
          <option value="1">The right leaf (from the front)</option>
        </select>
      </label>
    {/if}
    {#if page.ga.view === "backplate"}
      <!-- The plate inside the enclosure (v0.5 A58): 25 mm in from each edge unless typed over; positions are measured from its corner. -->
      {@const pr = plateRect(page.ga, editor.project.panel)}
      <div class="grid" title="The backplate is drawn inside the enclosure, 25 mm in from each edge unless typed over here. Positions and dimensions are measured from its top-left corner">
        <label>Backplate width (mm)<input type="number" step="5" value={pr.w} onchange={(e) => editor.apply((p) => setGaSettings(p, editor.pageId, { plate: { w: num(e.currentTarget.value), h: pr.h } }))} /></label>
        <label>Backplate height (mm)<input type="number" step="5" value={pr.h} onchange={(e) => editor.apply((p) => setGaSettings(p, editor.pageId, { plate: { w: pr.w, h: num(e.currentTarget.value) } }))} /></label>
      </div>
      {#if page.ga.plate}<div class="buttons"><button onclick={() => editor.apply((p) => setGaSettings(p, editor.pageId, { plate: null }))} title="Back to 25 mm in from each edge of the enclosure">25 mm in from the enclosure</button></div>{/if}
    {/if}
    {#if page.ga.view === "door-back"}
      <p class="hint">Seen from inside, mirrored: the door's devices are drawn dashed with their cut-outs. Rail and trunking on the door go here.</p>
    {:else if owner && !ownDoor}
      <p class="hint">The door's devices and label plates are laid out on {where(owner)}; dimension them here.</p>
    {/if}
    {#each railFill(page, editor.project) as f (f.rail.id)}
      <p class="fill" class:over={f.overlaps.length || f.overhang.length}>Rail {railNumber(page, f.rail)}: {f.used} of {f.length} mm ({pct(f.used, f.length)}%)</p>
    {/each}
    <p class="hint">
      The Layout tools are in the browser on the left; parts from the schematic in <em>Place parts…</em>.
      Positions are measured from {page.ga.view === "backplate" ? "the backplate's top-left corner" : "the enclosure's top-left corner, as this sheet sees it"}.
    </p>
    {#if page.surface}
      <!-- The panel's rules of thumb (v0.9 E9) and its enclosure are set in the Panel window (v0.9 E14). -->
      <div class="buttons"><button onclick={() => (editor.open.panel = true)} title="The panel's enclosure, rules of thumb, panel data and build notes, in one place">Panel… →</button></div>
    {/if}
    <div class="buttons">
      <button onclick={() => (showSizes = !showSizes)} title="The size each kind of part has when no device is picked">{showSizes ? "Hide generic sizes" : "Generic sizes…"}</button>
    </div>
    {#if showSizes}
      <table class="sizes">
        <thead><tr><th>Part</th><th>W</th><th>H</th></tr></thead>
        <tbody>
          {#each Object.entries(sizes) as [k, v] (k)}
            <tr>
              <td title={k}>{v.label}</td>
              <td><input type="number" step="0.5" value={v.w} onchange={(e) => editor.apply((p) => setGaSize(p, k, { w: num(e.currentTarget.value) }))} /></td>
              <td><input type="number" step="0.5" value={v.h} onchange={(e) => editor.apply((p) => setGaSize(p, k, { h: num(e.currentTarget.value) }))} /></td>
            </tr>
          {/each}
        </tbody>
      </table>
      <p class="hint">Generic sizes for this project, in mm, for parts with no device picked from the table. Parts already placed keep their size.</p>
    {/if}
  {/if}
</div>

<!-- A held row's editor (v0.9 E414): what no simple editor can be, drawn in the grid's row. -->
{#snippet heldGa(r: GridRow)}
  {#if one}
    {@const it = one}
    {#if r.id === "detailTitle"}
      <span class="hed"><FieldInput {editor} fields={false} placeholder="e.g. SUPPLY FAN" value={it.text ?? ""} onchange={(v) => editor.apply((p) => updateGaItem(p, ip.id, it.id, { text: v }))} /></span>
    {:else if r.id === "plateText"}
      <!-- With the picker (v0.8 E306): a field (its serial number, say) or a drafting character where the caret is. -->
      <span class="hed"><FieldInput {editor} multiline value={it.text ?? ""} onchange={(v) => editor.apply((p) => updateGaItem(p, ip.id, it.id, { text: v }))} /></span>
    {:else if r.id === "legendWords"}
      <!-- Its legend's words (v0.9 E28): its part's label until typed over, here or in Draft. -->
      {@const lel = doorDevicePart(editor.project, it)?.el}
      {#if lel}
        {@const typed = typeof lel.params.legend === "string" && lel.params.legend.trim() ? lel.params.legend : ""}
        <span class="hed"><FieldInput {editor} value={typed} placeholder={lel.label ? `as its label: ${lel.label}` : "as its label"} onchange={(v) => editor.apply((p) => updateElementAnywhere(p, lel.id, { params: { legend: v.trim() } }))} /></span>
      {/if}
    {:else if r.id === "textAt"}
      <!-- Where the text sits on the plate (v0.4.x T12), or split above and below its cut-out (v0.9 E287). -->
      <span class="textat">
        <span class="places">
          {#each PLACES as pl (pl)}
            <button class:on={(it.textAt ?? "middle") === pl} title={pl} aria-label={`Text ${pl}`} onclick={() => editor.apply((p) => updateGaItem(p, ip.id, it.id, { textAt: pl === "middle" ? undefined : pl }))}><span class="dot"></span></button>
          {/each}
        </span>
        <button class="split" class:on={it.textAt === "split"} onclick={() => editor.apply((p) => updateGaItem(p, ip.id, it.id, { textAt: "split" }))}>Split</button>
      </span>
    {/if}
  {/if}
{/snippet}

<style>
  /* A picked strip's grid (v0.9 E410): as tall as its rows, its foot pane under them. */
  .stripgrid {
    height: 450px;
    border: 1px solid var(--line);
    border-radius: 3px;
    overflow: hidden;
  }
  /* An item's grid (v0.9 E414): as tall as its rows, to most of the window, its foot pane under them. */
  .gagrid {
    display: flex;
    flex-direction: column;
    max-height: min(72vh, 720px);
    min-height: 0;
    border: 1px solid var(--line);
    border-radius: 3px;
    overflow: hidden;
  }
  /* A held editor as the grid's own (ruled 06:46, WPF's): plain until hovered or edited. */
  /* The box, and under it what its fields show (FieldInput's *Shows:*), so neither squeezes the other. */
  .hed {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }
  .hed :global(.field) {
    min-width: 0;
  }
  .hed :global(.field input),
  .hed :global(.field textarea) {
    padding: 2px 4px;
    font-size: 12px;
    border-color: transparent;
    background: transparent;
  }
  .hed :global(.field input) {
    height: 22px;
  }
  :global(.row:hover) .hed :global(.field input),
  :global(.row:hover) .hed :global(.field textarea) {
    border-color: var(--line-strong);
  }
  .hed :global(.field input:focus),
  .hed :global(.field textarea:focus) {
    border-color: var(--accent);
    background: var(--field);
  }
  /* Where its text sits (v0.4.x T12, v0.9 E287): the plate's nine places, then Split, a box round only the one picked. */
  .textat {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 2px 0;
  }
  .textat .places {
    margin: 0;
    padding: 2px;
    border: 1px dashed var(--line);
  }
  .textat .places button,
  .textat .split {
    background: transparent;
    border: 1px solid transparent;
  }
  .textat .places button:hover,
  .textat .split:hover {
    border-color: var(--line-strong);
  }
  .textat .places button.on,
  .textat .split.on {
    border-color: var(--accent);
    outline: none;
  }
  label.tick {
    flex-direction: row;
    align-items: center;
    gap: 6px;
  }
  label.tick input {
    width: auto;
    margin: 0;
  }






  .scale {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .scale input {
    flex: 1;
    width: 0;
    min-width: 4.5em;
  }
  .scale button {
    padding: 2px 6px;
    font-size: 12px;
  }
  .props {
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: 13px;
  }
  /* The head (v0.9 E430): what it is, and under it where it is, each cut short with the whole on hover. */
  .phead {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }
  .phead h3 {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  /* Delete, an icon beside the head (v0.9 E432). */
  .del {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 26px;
    padding: 0;
  }
  .psub {
    margin: -6px 0 0;
    font-size: 12px;
    color: var(--text-3);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  h3 {
    margin: 0;
    font-size: 14px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
  }
  label input,
  label select {
    width: 100%;
    box-sizing: border-box;
    min-width: 0;
  }
  .grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 6px;
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .danger {
    color: var(--error);
  }
  .fill {
    font-size: 12px;
    margin: 0;
    color: var(--text);
  }
  .fill.over {
    color: var(--warn);
  }
  .sizes {
    font-size: 12px;
    border-collapse: collapse;
  }
  .sizes input {
    width: 4.5em;
  }
  .sizes td {
    padding: 1px 3px;
  }
  .places {
    display: grid;
    grid-template-columns: repeat(3, 22px);
    gap: 3px;
    margin-bottom: 6px;
  }
  .places button {
    width: 22px;
    height: 18px;
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .places .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--line-strong);
  }
  .places .on .dot {
    background: var(--accent);
  }
</style>
