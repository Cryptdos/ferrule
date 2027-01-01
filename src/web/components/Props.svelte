<script lang="ts">
  import { netOf, updateNetwork, wiredOn } from "../../core/network";
  import { blockListing, setUplinks, siteFrom, findGroup, setBlockListing, setTags } from "../../core/runs";
  import { channelLabel, pointOnChannel } from "../../core/design";
  import { markOffers } from "../../core/cables";
  import { resolveFields } from "../../core/fields";
  import { isDrawnPart } from "../../core/drawnparts";
  import { columnOf } from "../../core/geometry";
  import { blockWays, fromIncomer, showsColourByDefault, showsNumberByDefault } from "../../core/wires";
  import {
    addElement,
    deleteElements,
    deleteSegments,
    linkContact,
    tieLamp,
    pairLinkEnds,
    setPlantViewTerminals,
    updateSection,
    deleteSections,
    deleteClouds,
    updateCloud,
    resetRoute,
    setWireKind,
    setWires,
    setViewChannels,
    addWireSizeRow,
    deleteWireSizeRow,
    moveWireSizeRow,
    updateWireSizeRow,
    resetWireTexts,
    setFlip,
    setLampTestFeed,
    setRotation,
    setConductorNumber,
    setConductorReleased,
    updateElement,
    takeDevice,
    clearParams,
    setViewSpan,
    setViewMarkAt,
    followWire,
    setViewSide,
    setGroupSide,
    type ElementPatch,
    plantLabel,
    addAsset,
    updatePoint,
    conductorLabel,
    supplyTree,
    setPlantViewShows,
    newPoles,
    hasWires,
    setContactMade,
    setSelectorPole,
    takeGoneOff,
    deviceKeySuits,
    OpError,
    updateElementAnywhere,
  } from "../../core/ops";
  import { carryStrip, putOnStrips } from "../../core/renumber";
  import { channelItems, channelRuns, channelShown, channelsFree, controllerName, elsewhereByView, goneOn, moduleTitle, otherPieces, otherSection, SECTION_NAMES, viewOfPoint, viewTerminals, wiresOnGone } from "../../core/modules";
  import { channelText, pointType } from "../../core/design";
  import { startPlacing } from "../placing";
  import { asLeft, asTyped } from "../numberbox";
  import { readImage } from "../images";
  import { parseShot, retakeShot, shotName } from "../../core/shots";
  import { plateChoices, SHOWN_PLATE, shownPlate } from "../../core/shownplate";
  import { retaken } from "../scene3d";
  import { stateReader } from "../../core/states3d";
  import type { Simulator } from "../sim.svelte";
  import { address, contactMade, contactMarksIn, linkPlace, contactType, isMaster, isSlave, isTimed, lampIn, masterOf, partnerOf, printedTerminal, slavesOf } from "../../core/xref";
  import PositionsGrid from "./PositionsGrid.svelte";
  import type { Rotation } from "../../core/geometry";
  import { turnsOf } from "../../core/symbols";
  import { arrowOnEnd, canFlip, canRotate, contactPole, isBar, positionCode, selectorNames, selectorPoles, selectorPositions, localGeometry, paramApplies, partName, parsePlantPins, requireSymbol, textDown, viewLayout, viewLeastWidth, viewSides, viewWidth, type ViewSide } from "../../core/symbols";
  import ColourSelect from "./ColourSelect.svelte";
  import DeviceBox from "./DeviceBox.svelte";
  import { deviceKeyOf, newDevice } from "../newdevice";
  import Icon from "./Icon.svelte";
  import { changeBar, changeWireColour, wireColourToAuto } from "../colourask";
  import { arrowSaid, wiredTo } from "../../core/linksaid";
  import { displayTag, mainContactsCoilLabel } from "../../core/tags";
  import { coreCode, coreParts, swatchCss } from "../../core/wirecolours";
  import { AUTO, wireRows, wiresRows } from "../../core/wirepage";
  import { EARTH_DIST, WIRE_SIZES, voltageBand, type ParamValue } from "../../core/model";
  import { isLitButton, panelPlaceOf } from "../../core/ga";
  import { barSaid, canFeedPan, panFeeders, panFeeding, panName, panOf, panWayChoices, panWayFit, panWays, pansOf, parsePanWay, straightTo } from "../../core/pan";
  import { setPanIncomer, setPanWay } from "../../core/ops";
  import { formLabel, isInputForm, isPowerForm, pointRef } from "../../core/points";
  import { terminalLabel } from "../../core/terminals";
  import type { Editor } from "../editor.svelte";
  import { levelName, numberSeats, placedStrips } from "../../core/strips";
  import FieldInput from "./FieldInput.svelte";
  import RowField from "./RowField.svelte";
  import { drivenText, partDiffers, partDriven } from "../../core/drives";
  import SheetProps from "./SheetProps.svelte";
  import PropGrid from "./PropGrid.svelte";
  import CheckDot from "./CheckDot.svelte";
  import { withChecks, type GridOption, type GridRow } from "../../core/grid";
  import type { Element } from "../../core/model";
  import { chooserFor, deviceSets, letterKey, paramKeyOf, paramRows, paramValue, sharedRows, workedRows } from "../../core/partpage";
  import MarkdownEditor from "./MarkdownEditor.svelte";

  /** `sim`, while Simulate runs: a picture of the 3D view's retaken with its parts as they are (v0.9 E275). */
  let { editor, sim = null }: { editor: Editor; sim?: Simulator | null } = $props();
  /** A picture of the 3D view being taken again (v0.9 E159). */
  let retaking = $state(false);

  const page = $derived(editor.page);
  const sel = $derived(page.elements.filter((e) => editor.selection.includes(e.id)));
  const segs = $derived(page.segments.filter((s) => editor.selection.includes(s.id)));
  const describe = (ref: [string, string]) => {
    const el = page.elements.find((e) => e.id === ref[0]);
    if (!el) return "?";
    if (el.symbol === "junction") return "junction";
    const name = el.tag || requireSymbol(el.symbol).name;
    return `${name}:${ref[1]}`;
  };
  const secs = $derived(page.sections.filter((s) => editor.selection.includes(s.id)));
  /** Parts whose terminals aren't drawn (v0.8 E151): Properties names them instead. */
  /** A push button that can't be lit (v0.9 E156, E201): it has a device, and that isn't Illuminated. */
  const notLit = (b: import("../../core/model").Element) => b.symbol === "pushbutton" && !!b.device && editor.project.devices?.find((d) => d.id === b.device)?.illuminated !== true;
  const TERMS_NAMED = new Set(["contact", "coil", "lamp", "pushbutton", "selector", "isolator", "fuse", "transformer", "socket", "plug-socket"]);
  const one = $derived(sel.length === 1 ? sel[0]! : null);
  const def = $derived(one ? requireSymbol(one.symbol) : null);

  function patch(p: ElementPatch) {
    if (!one) return;
    const id = one.id;
    editor.apply((proj) => updateElement(proj, editor.pageId, id, p));
  }
  function setParam(key: string, value: ParamValue, merge?: string) {
    if (!one) return;
    const id = one.id;
    const pageId = editor.pageId;
    // A block's or rail's colour passed on to its wires: ask whether they follow (v0.6 E4).
    if (isBar(one) && (key === "colour" || key === "dist")) return changeBar(editor, pageId, one, { [key]: value });
    // An unwired isolator given a new function takes the poles last set for it (v0.8 E369): a contactor, 2 the first time.
    if (one.symbol === "isolator" && key === "function" && !hasWires(editor.project, id))
      return editor.apply((p) => updateElement(p, pageId, id, { params: { function: value, poles: newPoles(p, String(value)) } }));
    if (one.symbol === "terminal" && key === "strip") return setStrip(id, String(value).trim());
    editor.apply((p) => updateElement(p, pageId, id, { params: { [key]: value } }), merge ? { merge } : {});
  }
  /**
   * A strip typed on a terminal carries the ones after it, up to the next given a strip of its own (NU-12): at once, and
   * said, with a way to keep it to the one (E806, ruled 30 Dec 2026, 21:07: "you updated a terminal to X2 and it asked
   * about updating the following terminals"). At the next Renumber before, unsaid.
   */
  function setStrip(id: string, strip: string) {
    let after: string[] = [];
    const ok = editor.apply((p) => {
      if (!strip) throw new OpError("A terminal is always on a strip: type its name, X2");
      updateElementAnywhere(p, id, { params: { strip } });
      after = carryStrip(p, id);
    });
    const n = after.length;
    if (!ok || !n) return;
    editor.flash(`${strip} from here on: the ${n === 1 ? "terminal" : `${n} terminals`} after it went too, up to the next on a strip of its own`, {
      label: "Only this one",
      run: () => (editor.undo(), editor.apply((p) => putOnStrips(p, [{ id, strip }]))),
    });
  }

  /** A selector's positions in order, each its code and name, for its table (v0.8 E363). */
  function positionHeads(el: import("../../core/model").Element): { pos: number; code: string; name: string }[] {
    return selectorNames(el).map((n) => ({ pos: n.pos, code: positionCode(selectorPositions(el), n.pos), name: n.name }));
  }

  /**
   * Every coil and switch in the project, for what a contact's driven by: its tag, then its label as it prints; its place
   * between them only where the tag doesn't say it already (v0.9 E878: *R8-51 (sheet 8, col 51)* said it twice).
   */
  const coils = $derived(
    editor.project.pages.flatMap((pg) =>
      pg.elements.filter(isMaster).map((el) => {
        const [tag, col] = [displayTag(el, editor.project), columnOf(el.pos[0])];
        const place = new RegExp(`(^|\\D)${pg.number}-${col}(\\D|$)`).test(tag) ? "" : ` (sheet ${pg.number}, col ${col})`;
        return { el, label: `${tag}${place}${el.label ? ` ${resolveFields(el.label, editor.project).replace(/\s*\n\s*/g, " ")}` : ""}` };
      }),
    ),
  );
  const arrows = $derived(
    editor.project.pages.flatMap((pg) =>
      pg.elements
        .filter((e) => e.symbol === "link" && e.id !== one?.id)
        // By its place, then its label, or what its own wire comes to where it has none (v0.9 E860).
        .map((el) => ({ el, label: [linkPlace(pg, el), el.label ? resolveFields(el.label, editor.project) : wiredTo(editor.project, { page: pg, el })].filter(Boolean).join(" ") })),
    ),
  );

  // ---------------------------------------------------------------------------------------------------------------
  // A part's Properties as the property grid's rows (v0.9 E414, N11, ruled 23 Dec 18:05 and 18:17; 25 Dec 05:58, 06:01,
  // 06:26 and 06:46): in categories, *Part* (what it is, where, its kind's settings), *Tag and text*, *Device*, *Terminals*,
  // *Contacts* and the rest its kind has, and *Look*; values only, each in its own editor, the why in the grid's pane;
  // ■ set here, □ from elsewhere (its symbol, its device, Renumber). What no simple editor can be is held in its row.

  const opt = (value: string, label: string): GridOption => ({ value, label });
  const devId = $derived(one ? (one.device ?? (one.symbol === "plant-view" ? editor.project.plant.find((x) => x.id === one.params.plant)?.device : undefined)) : undefined);
  const dev = $derived(devId ? editor.project.devices?.find((d) => d.id === devId) : undefined);
  const devKey = $derived(one ? deviceKeyOf(editor.project, one) : null);
  const master = $derived(one ? masterOf(editor.project, one) : null);
  /**
   * Where it is on the panel (v0.9 E593, ruled 28 Dec 2026, 06:58): at the top of its Properties, *On the panel: door*,
   * clicked, Panel opening on it, picked and in view; *Not on the panel* with *Place parts…* where it isn't placed; nothing
   * where it isn't a thing placed on a panel. A contact's is its coil's.
   */
  const panelPlace = $derived(one ? panelPlaceOf(editor.project, one, master?.el) : undefined);
  /** *Place parts…* from Draft: Panel opened on its first surface, with the window that places them. */
  function placeParts() {
    const surface = editor.project.pages.find((p) => p.surface && p.ga);
    if (!surface) return editor.flash("There's no panel yet: set one up in Panel");
    editor.setPage(surface.id);
    editor.mode = "ga";
    editor.tool = "select";
    editor.placeSymbol = null;
    editor.gaPlace = null;
    editor.selection = [];
    editor.open.place = true;
  }
  const plantItem = $derived(one?.symbol === "plant-view" ? editor.project.plant.find((x) => x.id === one.params.plant) : undefined);
  /** Where its label is shown: every part but a junction and those with words of their own. */
  const labelled = (el: Element) =>
    el.symbol !== "junction" && !["text", "revtable", "legend", "bomtable", "wiresizes", "contents", "image", "arrow", "highlight", "callout", "polygon", SHOWN_PLATE].includes(el.symbol) && !isDrawnPart(el) && !(el.symbol === "plant-view" && !el.label);
  /** What an empty label's box shows: what it prints instead, and whose that is (v0.8 E362, v0.9 E860). */
  function labelFrom(el: Element): string {
    const says = arrowSaid(editor.project, el);
    const coil = mainContactsCoilLabel(editor.project, el);
    return says ? `from its ${says.from}: ${says.text}` : coil ? `from its coil: ${coil}` : "";
  }
  /** The wire on a terminal, its number (v0.9 E414: a terminal's row says what's on it). */
  const wireOn = (el: Element, t: string) => editor.project.conductors.find((c) => c.terminals.some(([e, n]) => e === el.id && n === t));
  /**
   * Where a part is, for its head (v0.9 E430): its sheet and column, and on a sheet with a boundary its zone; its place
   * in units too, on hover. Once the *Part* group's *Where* and *Zone*.
   */
  function whereOf(el: Element): { short: string; long: string } {
    const zone = page.boundaryY !== null ? (el.zone === "external" ? "Field (below boundary)" : "In panel") : "";
    const at = `Sheet ${page.number} · column ${columnOf(el.pos[0])}`;
    return { short: [at, zone].filter(Boolean).join(" · "), long: [at, `(${el.pos[0]}, ${el.pos[1]}) units`, zone].filter(Boolean).join(" · ") };
  }
  /** The parts picked, and the wires picked with them, deleted (v0.9 E432: from beside the head; Del does the same). */
  function removePicked() {
    const ids = sel.map((e) => e.id);
    const segIds = segs.map((s) => s.id);
    editor.apply((p) => {
      deleteSegments(p, editor.pageId, segIds);
      deleteElements(p, editor.pageId, ids);
    });
    editor.selection = [];
  }
  /**
   * A wire's row changed (v0.9 E439): kept where each box of its old form kept it. Its number typed is locked; its colour
   * picked by hand, or given back to *Auto*, asks whether those connected follow (v0.6 E4), as before.
   */
  function wireChange(id: string, value: string) {
    const seg = segs[0];
    if (!seg) return;
    const cond = editor.project.conductors.find((c) => c.id === seg.conductor);
    const pageId = editor.pageId;
    const sid = seg.id;
    const parts = coreParts(seg.colour);
    switch (id) {
      case "number":
        return cond && editor.apply((p) => setConductorNumber(p, cond.id, value, true));
      case "locked":
        return cond && editor.apply((p) => setConductorNumber(p, cond.id, cond.number, value === "1"));
      case "released":
        return cond && editor.apply((p) => setConductorReleased(p, cond.id, value === "1"));
      case "cable":
        return editor.apply((p) => setWires(p, pageId, [sid], { cable: value }));
      case "size":
        return editor.apply((p) => setWires(p, pageId, [sid], { size: value }));
      case "showSize":
        return editor.apply((p) => setWireKind(p, pageId, [sid], { showSize: value === "1" }));
      case "core":
        if (value === AUTO) return wireColourToAuto(editor, pageId, [sid]);
        return changeWireColour(editor, pageId, [sid], coreCode(value, seg.colourSet ? parts.stripe : ""));
      case "stripe":
        return changeWireColour(editor, pageId, [sid], coreCode(parts.main, value));
      case "kind":
        return editor.apply((p) => setWireKind(p, pageId, [sid], { field: value === "auto" ? null : value === "field" }));
      case "showNumber": {
        // Back to the usual rule when it matches it.
        const usual = showsNumberByDefault(editor.project, page, sid);
        const v = value === "1";
        return editor.apply((p) => setWireKind(p, pageId, [sid], { showNumber: v === usual ? null : v }));
      }
      case "numberWay":
        return editor.apply((p) => setWireKind(p, pageId, [sid], { numberWay: value === "auto" ? null : (value as "across" | "along") }));
      case "showColour": {
        const usual = showsColourByDefault(editor.project, page, seg);
        const v = value === "1";
        return editor.apply((p) => setWireKind(p, pageId, [sid], { showColour: v === usual ? null : v }));
      }
    }
  }
  /** Several wires' row changed (v0.9 E439, as E228's boxes did): set on them all, one undo. */
  function wiresChange(id: string, value: string) {
    const ids = segs.map((x) => x.id);
    const pageId = editor.pageId;
    switch (id) {
      case "core":
        return value === AUTO ? wireColourToAuto(editor, pageId, ids) : changeWireColour(editor, pageId, ids, value);
      case "size":
        return editor.apply((p) => setWires(p, pageId, ids, { size: value }));
      case "cable":
        return editor.apply((p) => setWires(p, pageId, ids, { cable: value }));
      case "kind": {
        // An incoming supply's field core keeps its kind (v0.8 E261).
        const free = segs.filter((x) => !fromIncomer(page, x)).map((x) => x.id);
        return editor.apply((p) => setWireKind(p, pageId, free, { field: value === "auto" ? null : value === "field" }));
      }
    }
  }
  /** A wire's action in its row (v0.9 E439): its number and colour back to their place; its route, or theirs, reset. */
  function wireLink(to: string) {
    const ids = segs.map((x) => x.id);
    const pageId = editor.pageId;
    if (to === "textsBack" && ids.length === 1) return editor.apply((p) => resetWireTexts(p, pageId, ids[0]!));
    if (to === "resetRoute") return editor.apply((p) => resetRoute(p, pageId, segs.filter((x) => x.route === "manual").map((x) => x.id)));
  }
  /**
   * A category's own action (v0.9 E432): *New from part…* in the *Device* heading, a device made from the part as it's
   * drawn (v0.9 E522: *New…* didn't say where it came from).
   */
  type CatAction = { label: string; title: string; run: () => void; off?: boolean };
  const oneActions = $derived.by((): Record<string, CatAction> => {
    const key = devKey;
    if (!key) return {};
    return { Device: { label: "New from part…", title: "A device made from this part as it's drawn, given to it, open to be named", run: () => void newDevice(editor, [key]) } };
  });
  /**
   * A supply's conductors as the grid's colour list (v0.9 E436; ConductorSelect's, v0.8 E348): the choices before the
   * supplies, then each supply's conductors under its name, each by its name with its colour's swatch.
   */
  function supplyChoices(top: GridOption[], prefix = ""): GridOption[] {
    const proj = editor.project;
    return [...top, ...proj.supplies.flatMap((s) => supplyTree(proj, s.id).map(({ d }) => ({ value: d.id, label: `${conductorLabel(proj, d)}${d.tag !== undefined ? ` ${d.tag}` : ""}`, group: `${prefix}${s.name}`, ...(swatchCss(d.colour) ? { swatch: swatchCss(d.colour) } : {}) })))];
  }
  /** A side's name, as Terminals on and a group's say it. */
  const SIDE_NAMES: Record<ViewSide, string> = { top: "The top", bottom: "The bottom", left: "The left", right: "The right" };

  const rows = $derived.by((): GridRow[] => {
    const el = one;
    const d = def;
    if (!el || !d) return [];
    const proj = editor.project;
    const out: GridRow[] = [];
    const add = (r: GridRow) => out.push(r);
    // One of the panel's label plates (v0.9 E926): which, and the way to it; its words, colours and shape are set there.
    if (el.symbol === SHOWN_PLATE) {
      const at = shownPlate(proj, el);
      add({ id: "shownPlate", category: "General", label: "Plate", value: String(el.params.plate ?? ""), editor: chooserFor(plateChoices(proj).map((x) => opt(x.id, `${x.tag} · ${x.words || "no words"}`))), ...(at ? { after: { label: "Go to ↗", to: `goto:${at.it.id}`, title: "This plate on the panel, where its words, colours and shape are set" } } : {}), from: "here", why: "The panel's plate shown here, drawn as it is there. Its words, colours, symbol and shape are the plate's, set on the panel: Go to opens it there" });
    }
    // Its own settings (v0.9 E430, ruled 25 Dec 2026, 16:49): no *Part* group, as the head says what it is, where it is
    // and its zone. Its kind's settings come first, **under *General***, folding as every group does (v0.9 E594, ruled 28
    // Dec 2026, 06:44: under no heading before, so they didn't fold); the one that decides its letters first among them
    // (v0.9 E603, ruled 29 Dec 2026, 01:16: it headed *Tag and text*), above what hangs on it.
    let c = "General";
    const lk = letterKey(el);
    const own = paramRows(proj, el, c);
    const lr = lk ? own.find((r) => paramKeyOf(r.id) === lk) : undefined;
    // A contact's first is what works it (v0.9 E878), then *Operated by*, the one that decides its letters.
    if (el.symbol === "contact") out.push(...workedRows(proj, el, coils.map((x) => opt(x.el.id, x.label)), c));
    out.push(...(lr ? [lr, ...own.filter((r) => r !== lr)] : own));
    if (el.symbol === "isolator") {
      const fn = el.params.function;
      add({
        id: "workedBy",
        category: c,
        label: "Worked by",
        value: fn === "contactor" ? "its coil" : fn === "breaker" || fn === "rcd" ? "its own toggle" : "hand",
        editor: { kind: "read" },
        why:
          fn === "contactor"
            ? "Worked by its coil: pick the coil under “Driven by coil”, under Contacts. The handle doesn't apply. Its auxiliaries can be on it, or place a Contact driven by its coil wherever it's wanted."
            : fn === "breaker" || fn === "rcd"
              ? "A breaker trips and resets by hand on its own toggle, so no operator is drawn."
              : "Worked by hand. For poles that a coil works, set the function to contactor main contacts.",
      });
    }
    // Tag and text: the tag, *Tag fixed* and its label (the setting that decides its letters went to *General*, v0.9 E603).
    c = "Tag and text";
    if (d.kind(el) && !master) {
      // Generated, never typed (v0.9 E288, R3, R53): the tag Renumber gives, its letters and its sheet-column; its hover
      // naming the setting its letters follow (v0.9 E603).
      add({ id: "tag", category: c, label: "Tag", value: el.tag, shown: el.tag || (el.symbol === "terminal" ? "numbered by Renumber" : displayTag(el, proj)), editor: { kind: "read" }, from: "Renumber", why: `Given by Renumber: its letters and its sheet-column${lr ? `, its letters following its ${lr.label} (General)` : ""}. Tag fixed keeps it as it is, through Renumber and a move` });
      // A tag is fixed only where there's one (v0.8 E354: Renumber numbers a part with none).
      if (!el.tag && el.params.locked !== true) add({ id: "tagFixed", category: c, label: "Tag fixed", value: "", shown: "–", editor: { kind: "read" }, why: "Renumber gives it a tag first: a part with no tag is numbered by Renumber" });
      else add({ id: "tagFixed", category: c, label: "Tag fixed", value: el.params.locked === true && !!el.tag ? "1" : "0", editor: { kind: "tick" }, why: "Renumber keeps it as it is", ...(el.params.locked === true ? { from: "here" } : {}) });
      // Over the per-item lock (v0.7 E27): while the project's numbering is locked, a part can be let go.
      if (proj.numberingLock && el.tag && el.params.locked !== true) add({ id: "released", category: c, label: "Released from Lock numbering", value: el.params.released === true ? "1" : "0", editor: { kind: "tick" }, why: "Renumber can change it. Kept on it until Lock numbering is turned off" });
    }
    if (el.symbol === "plant-view" && el.label) add({ id: "oldLabel", category: c, label: "Its own label", value: "", shown: "clear it to remove it", editor: { kind: "read" }, alert: true, why: "Plant views no longer have their own label: what it says belongs in the plant's information (Plant) or a Text annotation. Clear it to remove it." });
    if (labelled(el)) {
      // A contactor's main contacts: the empty box shows their coil's label, which they print (v0.8 E362). Held: it offers the fields.
      add({ id: "label", category: c, label: "Label", value: el.label ?? "", editor: { kind: "held" }, why: el.symbol === "link" ? "What it says before its place. With nothing typed, what its wire lands on at its other end, as it's printed there" : "Its label: {fields} read as they print. A contactor's main contacts print their coil's where they have none", ...(el.label ? { from: "here" } : {}) });
      // Its legend on the door (v0.8 E375): empty, it reads the label.
      if ((el.symbol === "lamp" && !master) || el.symbol === "pushbutton" || el.symbol === "selector")
        add({ id: "legend", category: c, label: "Legend", value: typeof el.params.legend === "string" ? el.params.legend : "", editor: { kind: "held" }, why: "What its legend on the door reads. Empty: its label. The door, a detail and the plates' export read this; the schematic, schedules and cross-references keep the label", ...(typeof el.params.legend === "string" && el.params.legend ? { from: "here" } : {}) });
      // Longer labels wrap onto more lines at this width (28); shown before there's a label, so it's found.
      add({ id: "labelWidth", category: c, label: "Label width", value: String(typeof el.params.labelWidth === "number" ? el.params.labelWidth : 0), editor: { kind: "number", unit: "units", min: 0, max: 150, step: 1 }, why: "Longer labels wrap onto more lines at this width. 0: one line", ...(typeof el.params.labelWidth === "number" ? { from: "here" } : {}) });
    }
    if (el.symbol === "text") add({ id: "text", category: "Text", label: "", value: el.label ?? "", editor: { kind: "held", wide: true }, why: "Its words, as markdown: headings, lists, bold and italic" });
    // Device: picked, or made, as it's drawn (v0.9 E225), on what takes a device of its own.
    c = "Device";
    if (devKey) {
      add({ id: "device", category: c, label: "Device", value: devId ?? "", editor: { kind: "held" }, why: "The real device it is: its size, what it takes and draws, what it sets on the part. New… makes one from the part as it's drawn", ...(devId ? { from: "here" } : {}) });
      // *Go to device* (v0.8 E134) a row of its own, beside it: the Devices window on it, to edit it.
      if (dev) add({ id: "gotoDevice", category: c, label: "Edit it", value: "Go to device", editor: { kind: "link", to: `device:${dev.id}` }, why: "Devices… on the Project tab with this device picked, to edit it" });
    }
    else if (dev) add({ id: "device", category: c, label: "Device", value: dev.name, editor: { kind: "link", to: `device:${dev.id}` }, why: "Devices… on the Project tab with this device picked, to edit it" });
    if (partDiffers(proj, el).length) add({ id: "takeDevice", category: c, label: "Drawn otherwise", value: "Take the device's", editor: { kind: "link", to: "takeDevice", act: true }, warn: true, why: "Redraw the part as its device has it: wires on terminals that stay keep their place; one on a terminal that goes is left loose" });
    // Its terminals, not drawn on the part (v0.8 E151): what the wire list calls them, each with what's on it.
    if (TERMS_NAMED.has(el.symbol)) {
      const terms = localGeometry(el, "").terminals.map((t) => ({ t: t.name, name: printedTerminal(proj, el, t.name) ?? t.name }));
      if (terms.length)
        add({
          id: "terminals",
          category: "Terminals",
          label: "Its terminals",
          value: terms.map((x) => x.name).join(" · "),
          editor: { kind: "collection", rows: terms.map((x) => ({ id: `term:${x.t}`, category: "Terminals", label: x.name, value: wireOn(el, x.t)?.number || (wireOn(el, x.t) ? "a wire, not numbered yet" : "–"), editor: { kind: "read" as const }, why: "The wire on it, by its number" })) },
          why: "Its terminals, as the wire list names them: they aren't drawn on the sheet",
        });
    }
    // Contacts: a coil's each a ↗ link to it (ruled 18:05); a contact's coil, or a selector or push button driving it (v0.8 E363).
    if (isMaster(el)) {
      const slaves = slavesOf(proj, el);
      add({
        id: "contacts",
        category: "Contacts",
        label: "Its contacts",
        value: String(slaves.length),
        shown: slaves.length ? `${slaves.length}` : "none yet",
        editor: { kind: "collection", rows: slaves.map((sv) => ({ id: `contact:${sv.el.id}`, category: "Contacts", label: `${sv.el.symbol === "contact" ? `/${contactPole(sv.el, isTimed(proj, sv.el))} ` : ""}${contactType(sv.el)} ${contactMarksIn(proj, sv.el)}`, value: `at ${address(sv.page, sv.el.pos)}`, editor: { kind: "link" as const, to: `goto:${sv.el.id}` }, why: "Go to it on the drawing" })) },
        why: slaves.length ? "Drag the contact table on the drawing to move it; click a row, or double-click a contact, to jump." : "None yet. Select a contact and pick this coil under “Driven by”.",
      });
    }
    if (isSlave(el) && el.symbol !== "contact") out.push(...workedRows(proj, el, coils.filter((x) => x.el.symbol === "coil").map((x) => opt(x.el.id, x.label)), "Contacts"));
    // A lamp in a push button (v0.9 E156): one part with it, its tag and its device the button's.
    if (el.symbol === "lamp") {
      const lits = proj.pages.flatMap((pg) => pg.elements.filter((b) => b.symbol === "pushbutton" && (b.id === master?.el.id || !lampIn(proj, b))).map((b) => ({ b, pg })));
      if (lits.length)
        add({
          id: "litButton",
          category: "Lamp",
          label: "Lit push button",
          value: master?.el.id ?? "",
          // One whose device isn't Illuminated is there, greyed, and says why (v0.9 E201).
          editor: { kind: "select", options: [opt("", "A lamp of its own"), ...lits.map((x) => ({ value: x.b.id, label: `${displayTag(x.b, proj)}  (sheet ${x.pg.number}, col ${columnOf(x.b.pos[0])})${x.b.label ? ` ${resolveFields(x.b.label, proj)}` : ""}${notLit(x.b) ? ": Not illuminated" : ""}`, ...(notLit(x.b) && x.b.id !== master?.el.id ? { off: "Its device isn't ticked Illuminated" } : {}) }))] },
          why: "It's the lamp in an illuminated push button: one part, with the button's tag and device, its terminals X1 and X2",
        });
      if (master) add({ id: "gotoButton", category: "Lamp", label: "Its push button", value: displayTag(master.el, proj), editor: { kind: "link", to: `goto:${master.el.id}` }, why: "Go to it on the drawing" });
    }
    if (el.symbol === "pushbutton" && isLitButton(proj, el)) {
      // Its lamp, on a rung of its own (v0.9 E156).
      const lamp = lampIn(proj, el);
      if (lamp) add({ id: "gotoLamp", category: "Lamp", label: "Its lamp", value: `at ${address(lamp.page, lamp.el.pos)}`, editor: { kind: "link", to: `goto:${lamp.el.id}` }, why: "Go to it on the drawing" });
      else add({ id: "noLamp", category: "Lamp", label: "Its lamp", value: "", shown: "not drawn yet", editor: { kind: "read" }, warn: true, why: "Illuminated, its lamp not drawn yet: place an Indicator lamp on the rung that lights it, and pick this button as its Lit push button." });
    }
    if (el.symbol === "link") {
      c = "Link";
      const partner = partnerOf(proj, el);
      add({ id: "continuesAt", category: c, label: "Continues at", value: partner?.el.id ?? "", editor: { kind: "select", options: [opt("", "Not linked"), ...arrows.map((a) => opt(a.el.id, a.label))] }, why: "The link end it continues at, on any sheet", ...(partner ? { from: "here" } : {}) });
      if (partner) add({ id: "gotoPartner", category: c, label: "Its other end", value: linkPlace(partner.page, partner.el), editor: { kind: "link", to: `goto:${partner.el.id}` }, why: "Go to it on the drawing" });
      // Quicker linking (controller.md §5): click the partner on any sheet, or, from a source, bare paper to carry the wire on there (A27).
      add({ id: "linkTo", category: c, label: "Link to another", value: "Link…", editor: { kind: "link", to: "linkTo", act: true }, why: "Click the link end to link to, on any sheet; or bare paper, to carry the wire on from there to a terminal" });
      if (el.params.source === false && partner && el.params.sameLabel !== false && partner.el.label) add({ id: "sourceLabel", category: c, label: "Its label", value: "its source's", editor: { kind: "read" }, from: "its source", why: "Shows its source's label. Untick Same label as its source to give it its own." });
    }
    if (el.symbol === "revtable" || el.symbol === "legend" || el.symbol === "bomtable")
      add({
        id: "tableSays",
        category: "Table",
        label: "Lists",
        value: el.symbol === "revtable" ? "the project's revisions" : el.symbol === "bomtable" ? "everything placed on the panel" : "one of each part drawn",
        editor: { kind: "read" },
        why: el.symbol === "revtable" ? "Lists the project's revisions: add and edit them under Project settings." : el.symbol === "bomtable" ? "Everything placed on the panel, as the bill of materials in Schedules lists it: each device by the device picked for it in Design, terminals, label plates, DIN rail and trunking. It keeps itself up to date." : "One of each part drawn in the project, by name. It keeps itself up to date.",
      });
    // The supplies' rows keep themselves up to date; under them, rows added here (v0.8 E38): printed text, read by nothing.
    if (el.symbol === "wiresizes") add({ id: "sizeRows", category: "Wire sizes", label: "Rows of your own", value: String(el.sizeRows?.length ?? 0), editor: { kind: "held", wide: true }, why: "Each supply's conductor is listed, and Signals and External voltages where they're set in Supplies, kept up to date. Under them, rows of your own: printed text, read by nothing" });
    if (el.symbol === "image") {
      const shown = String(el.params.asset ?? "");
      const shot = shown === "@logo" ? null : parseShot(el.params.shot);
      c = "Picture";
      // Taken of the 3D view (v0.9 E159): kept as it was till it's taken again.
      if (shot) {
        add({ id: "shot", category: c, label: "Taken of", value: `the panel in 3D: ${shotName(shot).toLowerCase()}`, editor: { kind: "read" }, why: "It doesn't follow the panel as that changes" });
        add({ id: "retake", category: c, label: "Take it again", value: retaking ? "Taking it…" : "Retake", editor: { kind: "link", to: "retake", act: true }, why: sim ? "Take it again from the same view and with its room light as it was, of the panel as it stands now and as Simulate has it. Where it is on the sheet stays" : "Take it again from the same view, of the panel as it stands now, at rest, with the room light on. Where it is on the sheet stays" });
      }
      add({ id: "imageShows", category: c, label: "Shows", value: shown === "@logo" ? "logo" : "picture", editor: chooserFor([opt("picture", "A picture"), opt("logo", "The project's logo")]), why: "A picture, or the project's logo, set under Project…" });
      if (shown !== "@logo") add({ id: "imageFile", category: c, label: "Picture", value: shown, editor: { kind: "held" }, why: "The picture it shows, chosen from a file" });
    }
    if (["arrow", "highlight", "callout", "polygon"].includes(el.symbol))
      add({ id: "shapeHint", category: "General", label: "To change it", value: el.symbol === "polygon" || el.symbol === "arrow" ? "drag a corner's square" : el.symbol === "highlight" ? "drag the corner square" : "numbered by itself", editor: { kind: "read" }, why: el.symbol === "polygon" || el.symbol === "arrow" ? "Drag a corner's square to move it." : el.symbol === "highlight" ? "Drag the corner square to size it." : "Call-outs number 1, 2, 3… on each sheet as they're placed." });
    // Where its terminals are along its top (E771, 16:27): the block moves under them, their wires don't.
    if (el.symbol === "run" && !el.params.ret) add({ id: "blockOut", category: "General", label: "Its terminals", value: String(el.params.out ?? "left"), editor: chooserFor([opt("left", "Left"), opt("mid", "Middle"), opt("right", "Right")]), why: "Where they are along its top. The block moves under them: its wires stay where they are", ...(el.params.out ? { from: "here" } : {}) });
    if (el.symbol === "run" && el.params.ret) add({ id: "blockOut", category: "General", label: "Its terminals", value: String(el.params.out ?? "left"), editor: chooserFor([opt("left", "OUT at the left"), opt("mid", "Both in the middle"), opt("right", "OUT at the right")]), why: "Where OUT and RETURN are along its top. The block moves under OUT: its wires stay where they are", ...(el.params.out ? { from: "here" } : {}) });
    if (el.symbol === "sitelan") {
      const n = proj.networks?.find((x) => x.id === el.params.net);
      if (n) {
        add({ id: "sitename", category: "General", label: "Name", value: n.name, editor: { kind: "text" }, from: "the network", why: "The site's LAN's name. It's the network's: set here or on Network" });
        add({ id: "sitefrom", category: "General", label: "Leaves from", value: siteFrom(n), editor: { kind: "combo", options: [opt("by others", "by others")], placeholder: "nothing printed" }, from: "the network", why: "Printed under its name: by others, or where it comes from in your words (Comms room, level 2). Cleared, nothing's printed. It's the network's: set here or on Network" });
      }
      add({ id: "blockEdge", category: "General", label: "Its uplinks", value: String(el.params.edge ?? "top"), editor: chooserFor([opt("top", "Top"), opt("bottom", "Bottom")]), why: "Which edge its sockets are on", ...(el.params.edge ? { from: "here" } : {}) });
      add({ id: "siteup", category: "General", label: "How many", value: String(n?.uplinks ?? 1), editor: { kind: "number", min: 1, max: 24, step: 1 }, from: "the network", why: "How many links the site gives the panel. It's the network's: set here or on Network" });
    }
    // A Networked Devices block's own settings (v0.8 E337): a row a set on it, *List each* and its *Rows* (E345).
    if (el.symbol === "run" && findGroup(proj, String(el.params.run ?? ""))) add({ id: "runSets", category: "Its sets", label: "List each", value: "", editor: { kind: "held", wide: true }, why: "A row a device on the block, a box to tick by hand as each is wired. Not on the diagram. What each set is, its tags and addresses, is in Design's Network view" });
    // Its rows are the panel's (v0.9 E14), held once and set in the Panel window.
    if (el.symbol === "paneldata") add({ id: "panelData", category: "Table", label: "Its rows", value: el.params.which === "build" ? "the panel's build notes" : "the panel's data", editor: { kind: "link", to: "panel" }, from: "the panel", why: "Its rows are the panel's, set once for the panel in the Panel window: every table showing them follows" });
    if (el.symbol === "ctrlmap") add({ id: "ctrl", category: "Table", label: "Controller", value: String(el.params.ctrl ?? ""), editor: chooserFor([opt("", "The first one"), ...(proj.controllers ?? []).map((x) => opt(x.id, controllerName(proj, x)))]), why: "Its modules in rail order: tag, bus address, maker, model, type and where each is drawn; spare slots dashed. It keeps up by itself" });
    if (isBar(el)) {
      c = "Supply";
      // Each conductor with its colour's swatch (v0.8 E348): Ferrule's own list. The panel's one Earth (v0.8 E149), built in.
      const band = (() => {
        const dd = proj.distributions.find((x) => x.id === el.params.dist);
        const sup = dd ? proj.supplies.find((x) => x.id === dd.supply) : undefined;
        const b = sup ? voltageBand(sup) : undefined;
        return b === "lv" ? `Drawn heavier: ${sup?.name} is low voltage (${sup?.voltage} V)` : b === "elv" ? `Drawn lighter: ${sup?.name} is extra-low voltage (${sup?.voltage} V)` : sup ? `Drawn as extra-low voltage: ${sup.name}'s voltage isn't set` : "Drawn as extra-low voltage until it's on a supply";
      })();
      const n = el.symbol === "busbar" ? blockWays(proj, el) : 0;
      add({
        id: "barSupply",
        category: c,
        label: "Supply",
        value: String(el.params.dist ?? ""),
        // The grid's own colour list (v0.9 E436): each conductor with its swatch, under its supply, kept in the window.
        editor: { kind: "colour", options: supplyChoices([{ value: "", label: "None (local: joins nothing, gives no number)" }, { value: EARTH_DIST, label: "Earth (E)", swatch: swatchCss("GnYe") }]) },
        why: `${!proj.supplies.length && el.params.dist !== EARTH_DIST ? "The project's supplies are set up under Supplies in the top bar. " : ""}${el.symbol === "busbar" ? `${n} wire${n === 1 ? "" : "s"}: needs at least ${n} way${n === 1 ? "" : "s"}` : el.params.dist === EARTH_DIST ? "An earth rail: drawn thin and dash-dot, the earth sign by its name. Every earth symbol, earth terminal and earth block is on the Earth." : `${band}.`}`,
        ...(el.params.dist ? { from: "here" } : {}),
        ...(el.params.dist === EARTH_DIST ? {} : { after: el.params.dist ? { label: "Set up…", to: "supplies", title: "Its supply in Supplies: its voltage, its system and its conductors" } : { label: "New…", to: "supplies", title: "A new supply, set up in Supplies" } }),
      });
      if (el.symbol === "busbar") add({ id: "barWays", category: c, label: "Wires on it", value: `${n}: needs at least ${n} way${n === 1 ? "" : "s"}`, editor: { kind: "read" }, why: "How many wires land on it, a way for each: what its device needs at the least" });
    }
    // An Incoming supply picks a supply, as a rail does (v0.6 E29): its arrows are its conductors.
    if (el.symbol === "supply")
      add({ id: "supply", category: "Supply", label: "Supply", value: String(el.params.supply ?? ""), editor: { kind: "select", options: [opt("", "None yet"), ...proj.supplies.map((x) => opt(x.id, `${x.name}${x.voltage ? ` (${x.voltage} V)` : ""}`)), opt("@new", "New supply…")] }, after: el.params.supply ? { label: "Set up…", to: "supplies", title: "This supply in Supplies: its voltage, its system and its conductors" } : { label: "New…", to: "supplies", title: "A new supply, set up in Supplies, for this" }, why: "Pick its supply: its arrows are counted and named from the supply's conductors, and what Check and Simulate read as its voltage comes from it.", ...(el.params.supply ? { from: "here" } : { hint: "Pick its supply: until then its arrows aren't counted", warn: true }) });
    // Its positions table (v0.8 E363): a row a pole, its own and those drawn apart, a click makes or breaks it.
    if (el.symbol === "selector") add({ id: "positions", category: "Positions table", label: "Its poles", value: "", editor: { kind: "held", wide: true }, why: "A pole made in its rest position is drawn closed. For more, place a Contact and pick this switch under “Driven by”: it takes the next pole, wherever it's drawn." });
    if (el.symbol === "plant-view") plantViewRows(el, add);
    // A pan assembly's way, set here (v0.9 E277): offered only to what's wired straight to a pan's lines.
    if ((el.symbol === "isolator" || el.symbol === "fuse" || el.symbol === "terminal") && pansOf(proj).length) panRows(el, add);
    // Its strip in the Terminals window (v0.9 E411): its number, strip and function are Draft's, its block the window's.
    if (el.symbol === "terminal" && el.zone !== "external") {
      const seat = numberSeats(proj).get(el.id);
      const strip = String(el.params.strip ?? "X1");
      const laid = placedStrips(proj).find((q) => q.rs.strip === strip);
      add({ id: "termBlock", category: "Strip", label: "Its block", value: seat ? `${seat.rs.strip}, block ${seat.no}${seat.block.levels.length > 1 ? `, ${levelName(seat.block.levels.length, seat.level).toLowerCase()} level` : ""}` : laid ? "on no block yet" : `${strip} on no rail yet`, editor: { kind: "link", to: "terminals" }, why: seat ? "Its strip in the Terminals window, where its block is edited" : laid ? `On no block of ${strip} yet: place it in Terminals.` : `${strip} isn't laid on a rail yet: Terminals… lays it.` });
    }
    out.push(...lookRows([el]));
    return out;
  });

  /** A plant view's rows (v0.4.x T2, T15; v0.8 E50, E51, E88, E94, E112, E120; v0.9 E221, E232, E368). */
  function plantViewRows(el: Element, add: (r: GridRow) => void) {
    const proj = editor.project;
    const item = plantItem;
    const c = item?.module ? "Module" : "Plant";
    const shown = new Set(String(el.params.show ?? "").split(",").filter(Boolean));
    add({ id: "plantIs", category: c, label: item?.module ? "Module" : "Plant", value: item ? (item.module ? moduleTitle(proj, el) : `${plantLabel(item)} ${item.description}`) : "Plant item missing", editor: item ? { kind: "link", to: "gotoPlant" } : { kind: "read" }, why: item?.module ? "Open Design's Controller view with this module picked" : "Open Design's Equipment, its Plant list, with this plant picked", ...(item ? {} : { alert: true }) });
    // Beside it, for a plant on a network (v0.9 E368): to its row on its network.
    const onNet = item && !item.module ? netOf(item, wiredOn(proj)) : undefined;
    if (item && onNet) add({ id: "gotoNetwork", category: c, label: "Its network", value: "Go to network", editor: { kind: "link", to: "gotoNetwork" }, why: "Open Design's Network view on its network, its row picked" });
    // Terminals no longer on it (v0.9 E232), crossed out where they're drawn: put right here, or a wire at a time.
    const gone = goneOn(el);
    if (gone.length && item) {
      const on = wiresOnGone(editor.page, el).length;
      add({
        id: "gone",
        category: c,
        label: "Not on it any more",
        value: `Take ${gone.length === 1 ? "it" : "them"} off`,
        editor: { kind: "link", to: "takeGoneOff", act: true },
        warn: true,
        hint: `${gone.length === 1 ? "1 terminal is" : `${gone.length} terminals are`} crossed out`,
        why: `${gone.length === 1 ? "1 terminal is" : `${gone.length} terminals are`} crossed out: ${gone.length === 1 ? "it isn't" : "they aren't"} on ${plantLabel(item)} any more.${on ? ` ${on === 1 ? "1 wire is" : `${on} wires are`} still on ${gone.length === 1 ? "it" : "them"}: pick one and drag its end onto another terminal.` : ""} Take ${gone.length === 1 ? "it" : "them"} off takes the crossed terminals off this view${on ? `, and the ${on === 1 ? "wire" : `${on} wires`} on ${gone.length === 1 ? "it" : "them"}` : ""}.`,
      });
    }
    // A chosen width (v0.4.x T2): its groups spread with equal gaps; it starts at its least (v0.6 E6).
    const least = viewLeastWidth(el);
    // One *Width* row, *Fit to sheet* beside it (v0.9 E441, ruled 16:51): a second row named *Width* said it twice.
    add({ id: "viewWidth", category: c, label: "Width", value: String(viewWidth(el)), editor: { kind: "number", unit: "units", min: least, max: 150, step: 1 }, after: { label: "Fit to sheet", to: "fitToSheet", title: "As wide as the usable sheet from where it stands" }, why: `The width drawn, edge to edge: its groups spread with equal gaps, so each drops straight to what it wires to. At least ${least}. Fit to sheet: as wide as the usable sheet from where it stands`, ...(typeof el.params.span === "number" ? { from: "here" } : {}) });
    if (!item?.module) {
      add({ id: "textWidth", category: c, label: textDown(el) ? "Text width (down)" : "Text width", value: String(typeof el.params.labelWidth === "number" ? el.params.labelWidth : 0), editor: { kind: "number", unit: "units", min: 0, max: 150, step: 1 }, why: textDown(el) ? "How far its description and information run down before wrapping into another column beside it. 0: one line each" : "The width its tag, description and information wrap to. 0: the box's width and a little more" });
      // Which side its terminals are on (v0.4.x T15); a module's are on its bottom edge only (v0.8 E144). Four names don't fit
      // one line: a drop-down, by 08:24's rule (v0.9 E433).
      add({ id: "termsOn", category: c, label: "Terminals on", value: viewSides(el).view, editor: chooserFor((["top", "bottom", "left", "right"] as const).map((x) => opt(x, SIDE_NAMES[x].slice(4).replace(/^./, (m) => m.toUpperCase())))), why: "Which side of the box its terminals are on" });
      const groupNames = [...new Set(parsePlantPins(String(el.params.ppins ?? "")).filter((x) => String(el.params.show ?? "").split(",").includes(x.pin) && x.label).map((x) => x.label))];
      // Each group of terminals on a side of its own (v0.4.x T15), a row a group (v0.8 E59), its *Side* the grid's own
      // drop-down (v0.9 E434): the view's side first, as the table had it. A group faces any side (v0.8 E89).
      // Each port of a group of sockets too (E764): a patch point's one on top, one below. A dozen of them at most.
      const pinsShown = parsePlantPins(String(el.params.ppins ?? "")).filter((x) => String(el.params.show ?? "").split(",").includes(x.pin));
      const socketsOf = (g: string) => { const s = pinsShown.filter((x) => x.label === g && x.shownAs); return s.length > 1 && s.length <= 12 ? s : []; };
      if (groupNames.length > 1 || groupNames.some((g) => socketsOf(g).length)) {
        const sd = viewSides(el);
        const facing = (now: ViewSide, first: ViewSide) => [first, ...(["top", "right", "bottom", "left"] as const).filter((x) => x !== first)].map((x) => opt(x, x[0]!.toUpperCase() + x.slice(1)));
        add({ id: "groups", category: c, label: "Groups", value: String(groupNames.length), shown: `${groupNames.length}: each one's side`, editor: { kind: "read" }, why: "Each group of terminals on a side of its own: power on top, control below. A group faces any side" });
        for (const g of groupNames)
          add({ id: `group:${g}`, category: c, label: g, value: sd.groups[g] ?? sd.view, editor: { kind: "select", options: [sd.view, ...(["top", "right", "bottom", "left"] as const).filter((x) => x !== sd.view)].map((x) => opt(x, x[0]!.toUpperCase() + x.slice(1))) }, indent: true, why: `The side ${g} faces: any side, in any mix`, ...(sd.groups[g] ? { from: "here" } : {}) }),
            socketsOf(g).forEach((x) => { const first = sd.groups[g] ?? sd.view; add({ id: `group:@${x.pin}`, category: c, label: x.id || x.pin, value: sd.groups[`@${x.pin}`] ?? first, editor: { kind: "select", options: facing(first, first) }, indent: true, why: `The side ${x.id || "it"} faces, by itself`, ...(sd.groups[`@${x.pin}`] ? { from: "here" } : {}) }); });
      }
    }
    // Its cores with no *Cable* across them, as the schedule takes them, each a mark away from being one (v0.9 E687); on the piece they're on.
    if (item && !editor.simulating)
      for (const o of markOffers(proj, editor.page, item).filter((x) => x.views.includes(el.id))) {
        const them = o.cores === 1 ? "it" : "them";
        const why = `All of ${plantLabel(item)}'s ${o.what} on this sheet`;
        add({
          id: `mark:${o.key}`,
          category: c,
          label: o.what.replace(/^./, (m) => m.toUpperCase()),
          value: o.at ? `Mark ${them} as a cable` : "Marked by hand",
          editor: o.at ? { kind: "link", to: `mark:${o.key}`, act: true } : { kind: "read" },
          hint: `${o.cores} with no mark`,
          why: o.at
            ? `${why}. Schedules only takes ${them} to be one cable, and gives no size, until a Cable is drawn across ${them}: this puts one there, its type and size to give`
            : `${why}. They don't run side by side far enough for one mark across them all: put a Cable, from the parts, across those that share one`,
        });
      }
    if (item?.module) {
      // A shared common a channel here relies on, drawn on another view, is named there with the channels (v0.8 E85).
      const other = elsewhereByView(proj, el, channelItems(item, el, (t) => terminalLabel(item, t)));
      if (other.lines.length) add({ id: "otherViews", category: c, label: "On its other views", value: "", editor: { kind: "held", wide: true }, why: "What's shown on its other views, one line a view with Go to" });
      if (item.points?.length) {
        const free = channelsFree(proj, item, el);
        const now = typeof el.params.count === "number" ? el.params.count : 0;
        if (free.max || now)
          add({
            id: "channels",
            category: c,
            label: "Channels",
            value: String(now),
            editor: { kind: "select", options: Array.from({ length: Math.max(free.max, now) }, (_, i) => i + 1).map((n) => opt(String(n), `${n}: ${channelRuns(item, Array.from({ length: n }, (_, i) => free.first + i))}`)) },
            why: `In sequence from ${item.points[free.first]?.name ?? "the first channel free"}; up to the next view's first channel or the module's end. What's left goes on another view, from To draw or Ctrl+D. The module keeps one tag, from its first view; points drawn on a later view are referred to with where they are, e.g. A3-23:DO5 (4-10).`,
          });
      }
      const chans = (item.points ?? []).filter((q) => channelShown(item, q, shown));
      if (chans.length)
        add({
          id: "chanLabels",
          category: c,
          label: "Labels",
          value: String(chans.length),
          editor: {
            kind: "collection",
            rows: chans.map((pt) =>
              pointOnChannel(proj, { module: item.id, point: pt.name })
                ? { id: `chan:${pt.name}`, category: c, label: pt.name, value: channelLabel(proj, item, pt), editor: { kind: "read" as const }, from: "the point on it", why: "It follows the point on this channel (Design → Controller)" }
                : { id: `chan:${pt.name}`, category: c, label: pt.name, value: pt.label ?? "", editor: { kind: "text" as const, placeholder: "What it does on this job" }, why: "What it does on this job" },
            ),
          },
          why: "Each channel's label on this job",
        });
    } else if (item) {
      // The points this view draws, a tick each (E743, turning round R28): one unticked is To draw's again, to go under
      // its channel or on a sheet of its own. Each is drawn once, so one on another view is greyed, saying where.
      const drawn = viewTerminals(proj, item);
      const all = (item.points ?? []).filter((q) => q.pins.length);
      const at = new Map(all.map((q) => [q.name, viewOfPoint(proj, item, q, drawn)]));
      const here = all.filter((q) => at.get(q.name)?.el.id === el.id).map((q) => q.name);
      if (all.length)
        add({
          id: "viewShows",
          category: c,
          label: "Shows",
          // By its place in the list, as a name may have a comma in it.
          value: here.map((n) => all.findIndex((q) => q.name === n)).join(", "),
          ...(here.length === all.length ? { shown: "All of it" } : {}),
          editor: {
            kind: "many",
            options: all.map((q, i) => {
              const v = at.get(q.name);
              const away = v && v.el.id !== el.id ? v : undefined;
              const badge = pointType(q.form) ?? (isPowerForm(q.form) ? "PWR" : q.form === "comms" ? "COMMS" : "");
              const on = q.channel ? channelText(proj, q.channel) : "";
              return { value: String(i), label: q.name, says: away ? `on ${away.address}` : [badge, on].filter(Boolean).join(" · "), ...(away ? { off: `Drawn on ${away.address}: take it off there first` } : here.length === 1 && here[0] === q.name ? { off: "A view shows at least one point: delete the view to draw it elsewhere" } : {}) };
            }),
          },
          why: "The points this view draws. Untick one and it comes off, its wires here with it, ready to place somewhere else from To draw: a fan's Fault under its own channel, say. Each view says where the others are",
        });
      // The other views of it, a line each with where it is, and any still to draw, placed from here as from To draw (v0.8 E120, v0.9 E221).
      for (const x of otherPieces(proj, el)) {
        const name = x.points.join(", ");
        if (x.at) add({ id: `piece:${x.at.el.id}`, category: c, label: name, value: `on ${x.at.address}`, editor: { kind: "link", to: `goto:${x.at.el.id}` }, why: "Go to that view" });
        else add({ id: "otherSection", category: c, label: name, value: "not drawn yet: Place…", editor: { kind: "link", to: "placeOther", act: true }, why: `Place ${name}: click where on this sheet, or turn to another first` });
      }
      const away = otherSection(proj, el);
      if (away) {
        const name = SECTION_NAMES[away.other];
        if (away.at) add({ id: "otherSection", category: c, label: name, value: `on ${away.at.address}`, editor: { kind: "link", to: `goto:${away.at.el.id}` }, why: "Go to that view" });
        else add({ id: "otherSection", category: c, label: name, value: "not drawn yet: Place…", editor: { kind: "link", to: "placeOther", act: true }, why: `Place its ${name}: click where on this sheet, or turn to another first` });
      }
      if (item.points?.length)
        add({
          id: "points",
          category: c,
          label: "Points",
          value: String(item.points.length),
          editor: {
            kind: "collection",
            rows: item.points.map((pt) => ({ id: `point:${pt.name}`, category: c, label: pt.name, value: `${formLabel(pt.form)} · ${pt.pins.map((t) => terminalLabel(item, t)).join(" ")}`, editor: { kind: "read" as const }, why: "Its form, and the terminals it's on" })),
          },
          why: "Its points, each with its form and terminals",
        });
    }
  }

  /** What's a pan's way or its incomer (v0.9 E153, E185, E277). */
  function panRows(el: Element, add: (r: GridRow) => void) {
    const proj = editor.project;
    const c = "Pan assembly";
    const fed = panFeeding(proj, el);
    const mine = parsePanWay(el.params.panWay);
    if ((fed && !canFeedPan(proj, el)) || mine) {
      const choices = panWayChoices(proj, el);
      const fit = panWayFit(proj, el);
      add({
        id: "panWay",
        category: c,
        label: "Pan way",
        value: String(el.params.panWay ?? ""),
        editor: { kind: "select", options: [opt("", "Not set"), ...(mine && !choices.some((x) => x.key === el.params.panWay) ? [opt(String(el.params.panWay), `${panWays(proj).get(el.id)?.name ?? "its way"} (as it was)`)] : []), ...choices.map((x) => opt(x.key, x.name))] },
        why: fed ? `Wired straight to ${panName(fed.asm)}'s lines: its free ways on the lines it's wired from. Panel puts it there, and it isn't dragged off` : "Not wired straight to a pan's lines any more: Check says so",
        ...(fit && "why" in fit && !mine ? { hint: `No way of ${panName(fit.asm)} takes it: ${fit.why}.`, warn: true } : fit && !choices.length && !mine ? { hint: `Every way of ${panName(fit.asm)} on its lines is taken.`, warn: true } : {}),
        ...(mine ? { from: "here" } : {}),
      });
    } else if (canFeedPan(proj, el) && (typeof el.params.panIncomer === "string" || straightTo(proj, el, "out").some(Boolean))) {
      const into = typeof el.params.panIncomer === "string" ? el.params.panIncomer : "";
      const strip = el.symbol === "terminal" ? String(el.params.strip ?? "X1") : null;
      add({
        id: "panIncomer",
        category: c,
        label: "Pan incomer",
        value: into,
        editor: { kind: "select", options: [opt("", "None"), ...pansOf(proj).map((q) => ({ value: q.it.id, label: panName(q.it), ...(q.it.id !== into && panFeeders(proj, q.it).some((g) => !g.some((e) => e.id === el.id || (strip !== null && e.symbol === "terminal" && String(e.params.strip ?? "X1") === strip))) ? { off: "Another feeds it" } : {}) }))] },
        why: "The device that switches a supply onto a pan's lines: Panel puts it in the pan's incomer's place, and the place's style and size follow its device. A strip's terminals are marked together, each of them",
        ...(into ? { from: "here" } : {}),
      });
    }
    const on = panWays(proj).get(el.id);
    if (on) add({ id: "panOn", category: c, label: "On", value: `${panName(on.asm)} at ${on.name}`, editor: { kind: "read" }, why: `${barSaid(panOf(proj, on.asm), on.hole)}.` });
  }

  /**
   * *Look* (v0.9 E414, `n11-props.png`): turning, flipping, a plant view's text, a lamp's test feed, and what was dragged
   * clear put back, for one or several picked: what they all have, *(mixed)* where they differ.
   */
  function lookRows(list: Element[]): GridRow[] {
    const out: GridRow[] = [];
    const c = "Look";
    const first = list[0];
    if (!first) return out;
    // *Rotation* a drop-down of the turns it takes (v0.9 E440, ruled 16:49 and 16:51), (mixed) where several differ; R
    // still turns it a quarter. No row where it doesn't turn (a plant view, a coil, a lamp).
    const turns = list.map((e) => turnsOf(e.symbol)).reduce((a, b) => a.filter((t) => b.includes(t)));
    if (list.every((e) => canRotate(e)) && turns.length > 1) {
      const alike = list.every((e) => e.rot === first.rot);
      const text = list.every((e) => requireSymbol(e.symbol).turnsText);
      out.push({ id: "rotation", category: c, label: "Rotation", value: alike ? String(first.rot) : "", ...(alike ? {} : { mixed: true }), editor: { kind: "select", options: turns.map((t) => opt(String(t), text ? (t ? "270°: reads up the page" : "0°: level") : `${t}°`)) }, why: "The turn it takes, a quarter at a time: R turns it a quarter too" });
    }
    if (list.every((e) => canFlip(e))) {
      const all = list.every((e) => !!e.flip);
      const any = list.some((e) => !!e.flip);
      out.push({ id: "flip", category: c, label: "Flip", value: all ? "1" : "0", ...(any && !all ? { mixed: true } : {}), editor: { kind: "tick" }, why: "Turn the symbol over: its tag, label and position names stay where they are", ...(any ? { from: "here" } : {}) });
    }
    if (list.every((e) => e.symbol === "plant-view" && !e.params.pmod)) {
      // A plant view's text (v0.8 E144): under the box, or each line up the page side by side below it; set on several at once.
      const downOk = list.every((e) => { const l = viewLayout(e); return l.view !== "bottom" && !l.terms.some((t) => t.side === "bottom"); });
      const down = list.every((e) => textDown(e));
      out.push({ id: "ptext", category: c, label: "Text", value: down ? "down" : list.some((e) => textDown(e)) ? "" : "under", ...(list.some((e) => textDown(e)) && !down ? { mixed: true } : {}), editor: chooserFor([opt("under", "Under"), { value: "down", label: "Down", ...(downOk ? {} : { off: "Not where a view has terminals on its bottom edge" }) }]), why: "Under: tag, description and information under the box. Down: each up the page, side by side below it" });
    }
    if (list.every((e) => e.symbol === "link")) {
      // A link arrow's words, turned as a plant view's are (v0.9 E861): one, or as many as are picked.
      const ends = list.filter(arrowOnEnd).length;
      out.push({ id: "ptext", category: c, label: "Text", value: ends === list.length ? "down" : ends ? "" : "level", ...(ends && ends < list.length ? { mixed: true } : {}), editor: chooserFor([opt("level", "Level"), opt("down", "On end")]), why: "Level: beside the arrow. On end: reading up the page past its tip, so a close row of them sits side by side", ...(ends === list.length ? { from: "here" } : {}) });
    }
    if (list.every((e) => e.symbol === "lamp" && e.params.testPin === true)) {
      // Wired, or from a rail by its conductor (v0.8 E142), as the grid's colour list (v0.9 E436); several set together.
      const feeds = list.map((e) => String(e.params.testRail ?? ""));
      const alike = feeds.every((f) => f === feeds[0]);
      out.push({ id: "testFeed", category: c, label: "Test feed", value: alike ? feeds[0]! : "", ...(alike ? {} : { mixed: true }), editor: { kind: "colour", options: supplyChoices([{ value: "", label: "Wired" }], "From a rail: ") }, why: "Wired: a wire from its dot. From a rail: the rail's name over its stub, and no wire" });
    }
    if (list.length === 1) {
      const el = first;
      const back = (id: string, label: string, value: string, why: string) => out.push({ id, category: c, label, value, editor: { kind: "link", to: id, act: true }, why });
      // Its label block or its rating was dragged clear (v0.4.x T14, v0.8 E40): both go back.
      if (el.labelAt || el.ratingAt || el.tagAt) back("labelBack", "Its label", "Back to its place", "Its label block, its rating and its tag, dragged clear, go back");
      // Turned by hand (v0.7 E3): it no longer follows its wire until this.
      if (el.symbol === "link" && el.params.turned === true) back("followWire", "Turned by hand", "Follow the wire", "It stays as it was turned: Follow the wire has it turn with its wire again");
      // Its mark slid round the outline by hand (v0.7 E6).
      if (el.symbol === "plant-view" && typeof el.params.markAt === "number") back("markBack", "Its mark", "Back to its place", "Its mark, slid round the outline by hand, goes back");
      // A rail's or block's names at its ends, each dragged by itself (v0.7 E13).
      if (el.namesAt?.left) back("nameBackLeft", "Left name", "Back to its place", "The name at its left end, dragged clear, goes back");
      if (el.namesAt?.right) back("nameBackRight", "Right name", "Back to its place", "The name at its right end, dragged clear, goes back");
      // A rail's colour code at each end, slid along it by itself (v0.8 E155).
      if (el.codesAt?.left !== undefined) back("codeBackLeft", "Left colour", "Back to its place", "The colour code at its left end, slid along it, goes back");
      if (el.codesAt?.right !== undefined) back("codeBackRight", "Right colour", "Back to its place", "The colour code at its right end, slid along it, goes back");
      if (isMaster(el) && (typeof el.params.xrefDx === "number" || typeof el.params.xrefDy === "number")) back("xrefBack", "Its contact table", "Back beside the coil", "Put the contact table back beside the coil");
    }
    return out;
  }

  /** A row changed: where it's kept, as each box of Properties' did. */
  function change(id: string, value: string) {
    const el = one;
    if (!el || !def) return lookChange(sel, id, value);
    const key = paramKeyOf(id);
    if (key) {
      const p = def.params.find((x) => x.key === key);
      if (!p) return;
      if (p.type === "number") {
        // Left, or on Enter: put to its least or its most (v0.9 E223); the box shows what's stored.
        const n = asLeft(value, p);
        if (n !== null && n !== Number(el.params[p.key] ?? p.default)) setParam(p.key, n, `${el.id}:${p.key}`);
        return;
      }
      return setParam(p.key, paramValue(p, value));
    }
    // A group's side (v0.9 E434), as the groups' table set it.
    if (id.startsWith("group:")) {
      const g = id.slice(6);
      return editor.apply((p) => setGroupSide(p, editor.pageId, el.id, g, value as ViewSide));
    }
    if (id.startsWith("chan:") && plantItem) {
      const name = id.slice(5);
      const pid = plantItem.id;
      return editor.apply((p) => updatePoint(p, pid, name, { label: value }));
    }
    const pageId = editor.pageId;
    const eid = el.id;
    switch (id) {
      case "tagFixed":
        return setParam("locked", value === "1");
      case "released":
        return setParam("released", value === "1");
      case "labelWidth":
      case "textWidth":
        return setParam("labelWidth", Math.max(0, Math.min(150, Number(value) || 0)));
      case "drivenBy":
        return editor.apply((p) => linkContact(p, eid, value || null));
      case "pole": {
        const n = Math.round(Number(value));
        if (!(n >= 1 && n <= 9)) return;
        return editor.apply((p) => updateElement(p, pageId, eid, { params: { pole: n, poleByHand: true } }));
      }
      case "litButton":
        return editor.apply((p) => tieLamp(p, eid, value || null));
      case "continuesAt":
        return editor.apply((p) => pairLinkEnds(p, eid, value || null));
      case "blockOut":
      case "blockEdge": {
        const key = id === "blockOut" ? "out" : "edge";
        return editor.apply((p) => updateElement(p, pageId, one!.id, { params: { [key]: value } }));
      }
      case "sitename":
      case "sitefrom": {
        const net = String(one!.params.net ?? "");
        return editor.apply((p) => void updateNetwork(p, net, id === "sitename" ? { name: value } : { beyond: value }));
      }
      case "siteup": {
        const n = Math.round(Number(value));
        const net = String(one!.params.net ?? "");
        return Number.isFinite(n) && n >= 1 ? editor.apply((p) => void setUplinks(p, net, n)) : undefined;
      }
      case "imageShows":
        return setParam("asset", value === "logo" ? "@logo" : "");
      case "shownPlate":
        return setParam("plate", value);
      case "ctrl":
        return setParam("ctrl", value);
      case "supply":
        if (value === "@new") return editor.openSupplies({ add: true, give: { page: pageId, el: eid } });
        return setParam("supply", value);
      case "barSupply":
        return setParam("dist", value);
      case "viewWidth": {
        const v = Number(value);
        const least = viewLeastWidth(el);
        return editor.apply((p) => setViewSpan(p, pageId, eid, v > least ? v : null));
      }
      case "termsOn":
        return editor.apply((p) => setViewSide(p, pageId, eid, value as ViewSide));
      case "channels":
        return editor.apply((p) => setViewChannels(p, pageId, eid, Number(value)));
      case "viewShows":
      {
        const item = editor.project.plant.find((p) => p.id === el.params.plant);
        const all = (item?.points ?? []).filter((q) => q.pins.length);
        const want = value.split(", ").filter(Boolean).map((i) => all[Number(i)]?.name ?? "");
        const off = item ? all.filter((q) => !want.includes(q.name) && viewOfPoint(editor.project, item, q)?.el.id === eid) : [];
        const wires = editor.page.segments.length;
        if (!editor.apply((p) => setPlantViewShows(p, pageId, eid, want))) return;
        const lost = wires - editor.page.segments.length;
        if (off.length) editor.flash(`${off.map((q) => q.name).join(", ")} ${off.length === 1 ? "is" : "are"} off this view${lost ? `, ${lost === 1 ? "its wire" : `${lost} wires`} here with ${off.length === 1 ? "it" : "them"}` : ""}: To draw has ${off.length === 1 ? "it" : "them"} to place`);
        return;
      }
      case "panWay":
        return editor.apply((p) => setPanWay(p, eid, value || null));
      case "panIncomer":
        return editor.apply((p) => setPanIncomer(p, eid, value || null));
    }
    return lookChange([el], id, value);
  }
  /** What *Reset* puts back (v0.9 E437), beside its kind's settings and a group's side: each to what it would be unset. */
  const RESETS = new Set(["tagFixed", "released", "label", "legend", "labelWidth", "textWidth", "viewWidth", "pole", "flip", "barSupply", "supply", "testFeed"]);
  /** A setting set here put back (v0.9 E437): its kind's setting to its own default, the rest unset; one undo. */
  function reset(id: string) {
    const el = one;
    if (!el) return;
    const pageId = editor.pageId;
    const eid = el.id;
    const key = paramKeyOf(id);
    // A rail's or block's colour asks whether its wires follow, as a change does (v0.6 E4).
    if (key && isBar(el) && (key === "colour" || key === "dist")) return setParam(key, "");
    if (key) return editor.apply((p) => clearParams(p, pageId, eid, [key]));
    if (id.startsWith("group:")) return editor.apply((p) => setGroupSide(p, pageId, eid, id.slice(6), viewSides(el).view));
    switch (id) {
      case "tagFixed":
        return setParam("locked", false);
      case "released":
        return setParam("released", false);
      case "label":
        return patch({ label: "" });
      case "legend":
        return editor.apply((p) => clearParams(p, pageId, eid, ["legend"]));
      case "labelWidth":
      case "textWidth":
        return editor.apply((p) => clearParams(p, pageId, eid, ["labelWidth"]));
      case "viewWidth":
        return editor.apply((p) => setViewSpan(p, pageId, eid, null));
      case "pole":
        return editor.apply((p) => clearParams(p, pageId, eid, ["pole", "poleByHand"]));
      case "flip":
        return editor.apply((p) => setFlip(p, pageId, [eid], false));
      case "barSupply":
        return setParam("dist", "");
      case "supply":
        return setParam("supply", "");
      case "testFeed":
        return editor.apply((p) => setLampTestFeed(p, pageId, [eid], null));
    }
  }
  /** A number of its kind's set as it's typed or scrolled (v0.9 E223), where the setting can hold it; one undo for the lot. */
  function live(id: string, value: string) {
    const el = one;
    const key = paramKeyOf(id);
    const p = key && def ? def.params.find((x) => x.key === key) : undefined;
    if (!el || !p) return;
    const n = asTyped(value, p);
    if (n !== null) setParam(p.key, n, `${el.id}:${p.key}`);
  }
  /** *Look*'s rows changed, for one or several. */
  function lookChange(list: Element[], id: string, value: string) {
    const ids = list.map((x) => x.id);
    const pageId = editor.pageId;
    if (id === "flip") return editor.apply((p) => setFlip(p, pageId, ids, value === "1"));
    if (id === "rotation") return editor.apply((p) => setRotation(p, pageId, ids, Number(value) as Rotation));
    if (id === "ptext") return editor.apply((p) => { for (const x of ids) updateElement(p, pageId, x, { params: { ptext: value === "down" ? "down" : "" } }); });
    if (id === "testFeed") return editor.apply((p) => setLampTestFeed(p, pageId, ids, value || null));
  }
  /** A link or an action in a row. */
  async function link(to: string) {
    const el = one;
    if (to.startsWith("goto:")) return editor.goTo(to.slice(5));
    if (to.startsWith("device:")) return editor.goToDevice(to.slice(7));
    if (!el) return;
    const pageId = editor.pageId;
    const eid = el.id;
    // The mark offered across its cores (v0.9 E687): put there and picked, so its type and size are typed next.
    if (to.startsWith("mark:")) {
      const at = plantItem ? markOffers(editor.project, editor.page, plantItem).find((o) => `mark:${o.key}` === to)?.at : undefined;
      if (!at) return;
      let id = "";
      if (editor.apply((p) => void (id = addElement(p, pageId, "screen", at.pos, { rot: at.rot, params: { span: at.span } }).id))) editor.selection = [id];
      return;
    }
    switch (to) {
      case "takeDevice":
        return editor.apply((p) => takeDevice(p, pageId, eid));
      case "supplies": {
        const dist = editor.project.distributions.find((d) => d.id === el.params.dist);
        const id = String(el.params.supply ?? "") || dist?.supply;
        return editor.openSupplies(id ? { id } : { add: true, ...(el.symbol === "supply" ? { give: { page: pageId, el: eid } } : {}) });
      }
      case "linkTo":
        editor.linking = { from: eid, address: linkPlace(editor.page, el) };
        return;
      case "panel":
        editor.open.panel = true;
        return;
      case "gotoPlant": {
        const item = plantItem;
        if (item) editor.goToPlant(item.id);
        return;
      }
      case "gotoNetwork": {
        const item = plantItem;
        const onNet = item && !item.module ? netOf(item, wiredOn(editor.project)) : undefined;
        if (item && onNet) editor.goToNetwork(item.id, onNet);
        return;
      }
      case "takeGoneOff":
        return editor.apply((p) => takeGoneOff(p, pageId, eid));
      case "fitToSheet":
        return editor.apply((p) => setViewSpan(p, pageId, eid, "fit"));
      case "placeOther":
        if (plantItem && !editor.simulating) startPlacing(editor, plantItem);
        return;
      case "terminals": {
        const seat = numberSeats(editor.project).get(eid);
        const strip = String(el.params.strip ?? "X1");
        // On none, its strip's rail, or a rail to lay it on (v0.9 E919).
        return seat ? editor.openStrips(seat.page.id, seat.rail.id, seat.rs.strip) : editor.openStrips("", "", strip);
      }
      case "retake": {
        const shot = parseShot(el.params.shot);
        if (!shot || retaking) return;
        retaking = true;
        // While Simulate runs, its parts as they are now, and the room light the picture had (v0.9 E275).
        const run = sim;
        const asset = await retaken(editor.project, shot, run ? (blocks) => stateReader(editor.project, run.circuit, blocks)(run.state) : null);
        retaking = false;
        if (!asset) editor.flash("The picture couldn't be taken here: no panel, or no 3D");
        else if (editor.apply((p) => retakeShot(p, pageId, eid, asset))) editor.flash("Taken again");
        return;
      }
      case "labelBack":
        return editor.apply((p) => updateElement(p, pageId, eid, { labelAt: null, ratingAt: null, tagAt: null }));
      case "followWire":
        return editor.apply((p) => followWire(p, pageId, eid));
      case "markBack":
        return editor.apply((p) => setViewMarkAt(p, pageId, eid, null));
      case "nameBackLeft":
        return editor.apply((p) => updateElement(p, pageId, eid, { nameAt: { end: "left", at: null } }));
      case "nameBackRight":
        return editor.apply((p) => updateElement(p, pageId, eid, { nameAt: { end: "right", at: null } }));
      case "codeBackLeft":
        return editor.apply((p) => updateElement(p, pageId, eid, { codeAt: { end: "left", at: null } }));
      case "codeBackRight":
        return editor.apply((p) => updateElement(p, pageId, eid, { codeAt: { end: "right", at: null } }));
      case "xrefBack":
        return editor.apply((p) => {
          const x = p.pages.flatMap((pg) => pg.elements).find((e) => e.id === eid);
          if (x) {
            delete x.params.xrefDx;
            delete x.params.xrefDy;
          }
        });
    }
  }

  // Several picked (v0.9 E311, E414, P18): what they have in common, *(mixed)* where they differ, one undo; their Look.
  const sameKind = $derived(sel.length > 1 && new Set(sel.map((e) => e.symbol)).size === 1);
  /** Each picked one's device key, and the kind of device they'd take, where they all take one (v0.9 E225, E438). */
  const manyKeys = $derived(sel.length > 1 ? sel.map((e) => deviceKeyOf(editor.project, e)) : []);
  const manyKind = $derived.by((): string => {
    const kinds = new Set(manyKeys.map((k) => (k ? (deviceKeySuits(editor.project, k)?.[0] ?? "") : "")));
    return kinds.size === 1 && !kinds.has("") ? [...kinds][0]! : "";
  });
  const manyDevices = $derived(sel.map((e) => (e.symbol === "plant-view" ? editor.project.plant.find((x) => x.id === e.params.plant)?.device : e.device)));
  /** A tick shared by several: on where all are, *(mixed)* where some are, set here where any is. */
  const tickMany = (id: string, category: string, label: string, on: boolean[], why: string): GridRow => ({ id, category, label, value: on.every(Boolean) ? "1" : "0", ...(on.some(Boolean) && !on.every(Boolean) ? { mixed: true } : {}), editor: { kind: "tick" }, why, ...(on.some(Boolean) ? { from: "here" } : {}) });
  /** A figure shared by several: *(mixed)* where they differ. */
  const numberMany = (id: string, category: string, label: string, vs: number[], ed: GridRow["editor"], why: string, set: boolean): GridRow => ({ id, category, label, value: vs.every((v) => v === vs[0]) ? String(vs[0]) : "", ...(vs.every((v) => v === vs[0]) ? {} : { mixed: true }), editor: ed, why, ...(set ? { from: "here" } : {}) });
  /**
   * Several picked (v0.9 E438, ruled 16:53, on mock-up 04): the device a row in the grid, *(mixed)* where they differ, *New…*
   * in its heading (E432); every setting all of them have a row, *(mixed)* where they differ, set for them all at once:
   * their kind's under *Common* (v0.9 E594), the one deciding their letters first (v0.9 E603; it headed *Tag and text*,
   * E430), *Tag fixed*, *Released from Lock numbering*, *Label*, *Legend*, *Label width*, a plant view's *Text width* and
   * *Terminals on*; then their *Look*.
   */
  const manyRows = $derived.by((): GridRow[] => {
    if (sel.length < 2) return [];
    const proj = editor.project;
    const out: GridRow[] = [];
    // What they share **under *Common*** (v0.9 E594, ruled 06:44: under no heading before), the one deciding their letters
    // first (v0.9 E603).
    const shared = sameKind ? sharedRows(proj, sel, "Common") : [];
    const lk = sameKind ? letterKey(sel[0]!) : undefined;
    const lr = lk ? shared.find((r) => paramKeyOf(r.id) === lk) : undefined;
    out.push(...(lr ? [lr, ...shared.filter((r) => r !== lr)] : shared));
    const c = "Tag and text";
    const tagged = sel.every((el) => !!requireSymbol(el.symbol).kind(el) && !masterOf(proj, el) && !!el.tag);
    if (tagged) out.push(tickMany("tagFixed", c, "Tag fixed", sel.map((el) => el.params.locked === true), "Renumber keeps them as they are"));
    if (tagged && proj.numberingLock && sel.every((el) => el.params.locked !== true)) out.push(tickMany("released", c, "Released from Lock numbering", sel.map((el) => el.params.released === true), "Renumber can change them. Kept on them until Lock numbering is turned off"));
    if (manyLabelled) out.push(labelMany);
    if (sel.every((el) => (el.symbol === "lamp" && !masterOf(proj, el)) || el.symbol === "pushbutton" || el.symbol === "selector")) {
      const legends = sel.map((el) => (typeof el.params.legend === "string" ? el.params.legend : ""));
      out.push({ id: "legend", category: c, label: "Legend", value: legends.every((x) => x === legends[0]) ? legends[0]! : "", ...(legends.every((x) => x === legends[0]) ? {} : { mixed: true }), editor: { kind: "held" }, why: "What their legends on the door read. Empty: each one's label", ...(legends.some(Boolean) ? { from: "here" } : {}) });
    }
    const widths = sel.map((el) => (typeof el.params.labelWidth === "number" ? el.params.labelWidth : 0));
    const anyWidth = sel.some((el) => typeof el.params.labelWidth === "number");
    const width = { kind: "number" as const, unit: "units", min: 0, max: 150, step: 1 };
    if (manyLabelled) out.push(numberMany("labelWidth", c, "Label width", widths, width, "Longer labels wrap onto more lines at this width. 0: one line", anyWidth));
    if (manyKind) out.push({ id: "device", category: "Device", label: "Device", value: manyDevices.every((d) => d === manyDevices[0]) ? (manyDevices[0] ?? "") : "", ...(manyDevices.every((d) => d === manyDevices[0]) ? {} : { mixed: true }), editor: { kind: "held" }, why: "The real device they are: given to them all. A device is made from one part at a time, with New from part…" });
    if (sel.every((el) => el.symbol === "plant-view" && !el.params.pmod)) {
      const views = "Plant";
      out.push(numberMany("textWidth", views, "Text width", widths, width, "The width their tag, description and information wrap to. 0: the box's width and a little more", anyWidth));
      const sides = sel.map((el) => viewSides(el).view);
      out.push({ id: "termsOn", category: views, label: "Terminals on", value: sides.every((x) => x === sides[0]) ? sides[0]! : "", ...(sides.every((x) => x === sides[0]) ? {} : { mixed: true }), editor: chooserFor((["top", "bottom", "left", "right"] as const).map((x) => opt(x, SIDE_NAMES[x].slice(4).replace(/^./, (m) => m.toUpperCase())))), why: "Which side of each box their terminals are on" });
    }
    out.push(...lookRows(sel));
    return out;
  });
  /** A change on them all, as one undo: an unwired isolator given a function takes its poles (v0.8 E369). */
  function changeMany(id: string, value: string) {
    if (id === "label" || id === "legend" || id === "device") return;
    const ids = sel.map((el) => el.id);
    const pageId = editor.pageId;
    // What they share beside their kind's settings (v0.9 E438), set on them all, one undo.
    if (id === "tagFixed" || id === "released") return editor.apply((pr) => ids.forEach((x) => updateElement(pr, pageId, x, { params: { [id === "tagFixed" ? "locked" : "released"]: value === "1" } })));
    if (id === "labelWidth" || id === "textWidth") {
      if (value === "" || !Number.isFinite(Number(value))) return;
      const w = Math.max(0, Math.min(150, Math.round(Number(value))));
      return editor.apply((pr) => ids.forEach((x) => updateElement(pr, pageId, x, { params: { labelWidth: w } })));
    }
    if (id === "termsOn") return editor.apply((pr) => ids.forEach((x) => setViewSide(pr, pageId, x, value as ViewSide)));
    const key = paramKeyOf(id);
    if (!key) return lookChange(sel, id, value);
    const p = requireSymbol(sel[0]!.symbol).params.find((x) => x.key === key);
    if (!p) return;
    const v: ParamValue = p.type === "number" ? Math.max(p.min ?? -Infinity, Math.min(p.max ?? Infinity, Number(value))) : paramValue(p, value);
    if (p.type === "number" && (value === "" || !Number.isFinite(Number(value)))) return;
    // Several terminals' strip: theirs alone (E806).
    if (key === "strip" && sel.every((el) => el.symbol === "terminal")) return editor.apply((pr) => putOnStrips(pr, ids.map((x) => ({ id: x, strip: String(v) }))));
    editor.apply((pr) => {
      for (const x of ids) {
        const el = pr.pages.find((pg) => pg.id === pageId)?.elements.find((e) => e.id === x);
        // One whose device sets it keeps its device's (v0.9 E493, R46): the change is made on each whose own it is.
        if (el && deviceSets(pr, el, key) !== undefined) continue;
        if (el?.symbol === "isolator" && key === "function" && !hasWires(pr, x)) updateElement(pr, pageId, x, { params: { function: v, poles: newPoles(pr, String(v)) } });
        else updateElement(pr, pageId, x, { params: { [key]: v } });
      }
    });
  }
  /** Their label, where each shows one as one does. */
  const manyLabelled = $derived(sel.length > 1 && sel.every((el) => el.symbol !== "plant-view" && labelled(el)));
  function setLabels(v: string) {
    const ids = sel.map((el) => el.id);
    const pageId = editor.pageId;
    editor.apply((p) => ids.forEach((id) => updateElement(p, pageId, id, { label: v })));
  }
  /** Their label's row (several picked): held, its fields offered, *(mixed)* where they differ. */
  const labelMany = $derived.by((): GridRow => {
    const labels = sel.map((el) => el.label ?? "");
    const alike = labels.every((x) => x === labels[0]);
    return { id: "label", category: "Tag and text", label: "Label", value: alike ? (labels[0] ?? "") : "", ...(alike ? {} : { mixed: true }), editor: { kind: "held" }, why: "Their label: {fields} read as they print" };
  });
</script>

<!-- What's shown on the plant's or module's other views, one line a view with one Go to (v0.8 E51). -->
{#snippet onOtherViews(lines: { at: { el: { id: string }; address: string }; text: string }[])}
  {#each lines as l (l.at.el.id)}
    <div class="elsewhere">
      <span>On {l.at.address}: {l.text}</span>
      <button class="link-btn" title="Go to that view" onclick={() => editor.goTo(l.at.el.id)}>Go to</button>
    </div>
  {/each}
{/snippet}

<!-- A part's editors no simple one can be (v0.9 E414), held in their rows: its label and legend with their fields, its
     device, a positions table, its words, its own rows, its picture, its sets, a supply's conductor, its groups. -->
{#snippet heldOne(r: GridRow)}
  {#if one}
    {#if r.id === "label"}
      <!-- A contactor's main contacts: the empty box shows their coil's label, which they print (v0.8 E362). -->
      <RowField {editor} value={one.label} placeholder={labelFrom(one)} onchange={(v) => patch({ label: v })} />
    {:else if r.id === "legend"}
      <!-- Its legend on the door (v0.8 E375): empty, it reads the label. -->
      <RowField {editor} value={typeof one.params.legend === "string" ? one.params.legend : ""} placeholder={one.label ? `as its label: ${one.label}` : "as its label"} onchange={(v) => setParam("legend", v.trim())} />
    {:else if r.id === "device" && devKey}
      <!-- Picked, or made, as it's drawn (v0.9 E225), on what takes a device of its own. -->
      <DeviceBox {editor} bare noNew keys={[devKey]} devices={[devId]} kind={deviceKeySuits(editor.project, devKey)?.[0] ?? ""}>
        {#snippet after()}{#if notLit(one)}<span class="quiet" title="Its device isn't ticked Illuminated, so it takes no lamp: tick it in Devices where it has one"> Not illuminated</span>{/if}{/snippet}
      </DeviceBox>
    {:else if r.id === "madeIn" && master}
      <!-- Its own row of its switch's positions table (v0.8 E363): a click makes or breaks it there. -->
      {@const made = contactMade(editor.project, one)}
      {@const cid = one.id}
      <PositionsGrid
        heads={positionHeads(master.el)}
        rows={[{ label: `/${contactPole(one, false)}`, made, toggle: (pos) => editor.apply((p) => setContactMade(p, cid, made.includes(pos) ? made.filter((x) => x !== pos) : [...made, pos])) }]}
      />
    {:else if r.id === "text"}
      <MarkdownEditor
        value={one.label}
        oninput={(v) => {
          const id = one.id;
          editor.apply((p) => updateElement(p, editor.pageId, id, { label: v }), { merge: `notes:${id}` });
        }}
      />
    {:else if r.id === "sizeRows"}
      <!-- *Supplies*' rows keep themselves up to date; under them, rows added here (v0.8 E38): printed text, read by nothing. -->
      <div class="sizerows">
        {#each one.sizeRows ?? [] as row, i (i)}
          {@const id = one.id}
          <div class="sizerow">
            <input
              class="name"
              value={row.name}
              placeholder="Comms, Battery leads…"
              title="What the row is"
              onchange={(e) => {
                const v = e.currentTarget.value;
                editor.apply((p) => updateWireSizeRow(p, editor.pageId, id, i, { name: v }));
              }}
            />
            <ColourSelect value={row.colour} onchange={(v) => editor.apply((p) => updateWireSizeRow(p, editor.pageId, id, i, { colour: v }))} />
            <input
              class="size"
              list="wire-sizes-rows"
              value={row.size}
              placeholder="Size"
              title="Its size (mm²), or empty where it varies"
              onchange={(e) => {
                const v = e.currentTarget.value;
                editor.apply((p) => updateWireSizeRow(p, editor.pageId, id, i, { size: v }));
              }}
            />
            <button class="icon-btn" title="Up" disabled={i === 0} onclick={() => editor.apply((p) => moveWireSizeRow(p, editor.pageId, id, i, -1))}>↑</button>
            <button class="icon-btn" title="Down" disabled={i === (one.sizeRows?.length ?? 0) - 1} onclick={() => editor.apply((p) => moveWireSizeRow(p, editor.pageId, id, i, 1))}>↓</button>
            <button class="danger icon-btn" title="Delete the row" onclick={() => editor.apply((p) => deleteWireSizeRow(p, editor.pageId, id, i))}>✕</button>
          </div>
        {/each}
        <datalist id="wire-sizes-rows">{#each WIRE_SIZES as sz (sz)}<option value={sz}></option>{/each}</datalist>
        <div class="buttons">
          <button onclick={() => { const id = one.id; editor.apply((p) => addWireSizeRow(p, editor.pageId, id)); }}>Add row</button>
        </div>
      </div>
    {:else if r.id === "imageFile"}
      <!-- A picture is placed like any part; its file is chosen here (T2). -->
      {@const shown = String(one.params.asset ?? "")}
      <label class="filepick">
        <span class="quiet">{shown && editor.project.assets?.[shown] ? `Picture: ${editor.project.assets[shown]!.name ?? "chosen"}` : "No picture chosen yet"}</span>
        <span class="button">Choose a picture…</span>
        <input
          type="file"
          accept="image/*"
          hidden
          onchange={async (e) => {
            const f = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            if (!f) return;
            try {
              const img = await readImage(f);
              const id = one.id;
              editor.apply((p) => updateElement(p, editor.pageId, id, { params: { asset: addAsset(p, img), shot: "" } }));
            } catch (err) {
              editor.flash((err as Error).message);
            }
          }}
        />
      </label>
    {:else if r.id === "runSets"}
      <!-- A Networked Devices block's own settings (v0.8 E337): a row a set on it, *List each* and its *Rows* (E345). -->
      {@const found = findGroup(editor.project, String(one.params.run ?? ""))}
      {@const listing = blockListing(one)}
      {@const elId = one.id}
      {#if found}
        {#each found.group.sets as set (set.id)}
          <div class="setrow">
            <label class="check" title="A row a device on the block, a box to tick by hand as each is wired. Not on the diagram">
              <input type="checkbox" checked={listing.has(set.id)} onchange={(e) => {
                const on = e.currentTarget.checked;
                const pageId = editor.pageId;
                editor.apply((p) => setBlockListing(p, pageId, elId, set.id, on ? 0 : null));
              }} /> <span>List each <span class="settags">{setTags(set)}</span></span>
            </label>
            {#if listing.has(set.id)}
              <label class="check cols" title="How many down a column; the columns follow. Empty: twelve">
                Rows
                <input type="number" min="1" step="1" placeholder="12" value={listing.get(set.id) || ""} onchange={(e) => {
                  const n = Number(e.currentTarget.value) || 0;
                  const pageId = editor.pageId;
                  editor.apply((p) => setBlockListing(p, pageId, elId, set.id, n));
                }} />
              </label>
            {/if}
          </div>
        {/each}
      {/if}
    {:else if r.id === "positions"}
      <!-- Its positions table (v0.8 E363): a row a pole, its own and those drawn apart, a click makes or breaks it. -->
      {@const sid = one.id}
      {@const own = selectorPoles(one)}
      <PositionsGrid
        heads={positionHeads(one)}
        rows={[
          ...own.map((p, i) => ({ label: `/${i + 1}`, made: p.closed, toggle: (pos: number) => editor.apply((pr) => setSelectorPole(pr, sid, i + 1, p.closed.includes(pos) ? p.closed.filter((x) => x !== pos) : [...p.closed, pos])) })),
          ...slavesOf(editor.project, one).map((s) => {
            const made = contactMade(editor.project, s.el);
            const cid = s.el.id;
            return { label: `/${contactPole(s.el, false)}`, made, where: address(s.page, s.el.pos), go: () => editor.goTo(cid), toggle: (pos: number) => editor.apply((pr) => setContactMade(pr, cid, made.includes(pos) ? made.filter((x) => x !== pos) : [...made, pos])) };
          }),
        ]}
      />
    {:else if r.id === "otherViews" && plantItem}
      {@const item = plantItem}
      {@render onOtherViews(elsewhereByView(editor.project, one, channelItems(item, one, (t) => terminalLabel(item, t))).lines)}
    {/if}
  {/if}
{/snippet}

<!-- Several picked (v0.9 E414): their label and a lamp's test feed, held as for one. -->
{#snippet heldMany(r: GridRow)}
  {#if r.id === "label"}
    {@const labels = sel.map((el) => el.label ?? "")}
    {@const alike = labels.every((x) => x === labels[0])}
    <RowField {editor} value={alike ? labels[0]! : ""} placeholder={alike ? "" : "(mixed)"} onchange={(v) => setLabels(v)} />
  {:else if r.id === "legend"}
    <!-- Their legends on the door, set on them all (v0.9 E438). -->
    <RowField {editor} value={r.mixed ? "" : r.value} placeholder={r.mixed ? "(mixed)" : "as each one's label"} onchange={(v) => { const ids = sel.map((el) => el.id); const pageId = editor.pageId; editor.apply((p) => ids.forEach((x) => updateElement(p, pageId, x, { params: { legend: v.trim() } }))); }} />
  {:else if r.id === "device" && manyKind}
    <!-- Several alike given one device (v0.9 E225), its row in the grid (v0.9 E438), New… in its heading. -->
    <DeviceBox {editor} bare noNew keys={manyKeys.filter((k): k is string => !!k)} devices={manyDevices} kind={manyKind} />
  {/if}
{/snippet}


<div class="props">
  {#if one && def}
    <!-- Its Properties as the property grid (v0.9 E414, N11): the head says what it is, then where it is and its zone
         under it, each whole on hover (v0.9 E430); then its rows in their categories. -->
    {@const at = whereOf(one)}
    <div class="phead">
      <h3 title={partName(one)}>{partName(one)}</h3>
      <!-- What Check has about it (v0.9 E495): E468's dot with how many; clicked, its findings, each ↗ to it in Check. -->
      <CheckDot {editor} ids={[one.id]} />
      <!-- Delete beside the head (v0.9 E432, ruled 15:51): it isn't a property. Del still deletes. -->
      <button type="button" class="icon-btn danger del" title="Delete {partName(one)}{segs.length ? ` and ${segs.length === 1 ? "the wire" : `the ${segs.length} wires`} picked with it` : ""} (Del)" aria-label="Delete" onclick={removePicked}><Icon name="trash" size={15} /></button>
    </div>
    <p class="psub" title={at.long}>{at.short}</p>
    <!-- Where it is on the panel (v0.9 E593): a link to it there, or Place parts… where it isn't placed. -->
    {#if panelPlace}
      <p class="pplace"><button type="button" class="link" title="Open Panel on it, picked and in view" onclick={() => editor.goTo(panelPlace.item)}>On the panel: {panelPlace.where.replace(/^./, (m) => m.toLowerCase())} ↗</button></p>
    {:else if panelPlace === null}
      <p class="pplace"><span class="hint">Not on the panel</span><button type="button" class="link" title="Open Panel with Place parts, to place it" onclick={placeParts}>Place parts…</button></p>
    {/if}
    <div class="pgrid"><PropGrid rows={withChecks(rows, editor.findings, [one.id])} onchange={change} onlive={live} onlink={link} held={heldOne} actions={oneActions} onreset={reset} canReset={(r) => RESETS.has(r.id) || !!paramKeyOf(r.id) || r.id.startsWith("group:")} label="Properties" /></div>
  {:else if secs.length === 1 && sel.length === 0 && segs.length === 0}
    {@const sec = secs[0]!}
    <h3>Section box</h3>
    <label>
      Label
      <FieldInput
        {editor}
        value={sec.label}
        placeholder="e.g. MAIN INCOMING SECTION"
        onchange={(v) => {
          const id = sec.id;
          editor.apply((p) => updateSection(p, editor.pageId, id, { label: v }));
        }}
      />
    </label>
    <div class="pos">Columns {columnOf(sec.rect[0])}–{columnOf(sec.rect[0] + sec.rect[2] - 1)}</div>
    <p class="hint">Drag the label to move it. Drag an edge or a corner to resize just that side.</p>
    <div class="buttons">
      <button
        class="danger"
        onclick={() => {
          const id = sec.id;
          editor.apply((p) => deleteSections(p, editor.pageId, [id]));
          editor.selection = [];
        }}>Delete</button
      >
    </div>
  {:else if segs.length === 1 && sel.length === 0}
    {@const seg = segs[0]!}
    <!-- A wire's Properties as the property grid (v0.9 E439, ruled 16:53, on mock-up 04): its rows in their groups, its
         notes in the pane under them; Delete beside the head and Reset route beside its route, as E432 places them. -->
    {@const ends = `${describe(seg.from)} → ${describe(seg.to)} · sheet ${page.number}`}
    <div class="phead">
      <h3 title="Wire">Wire</h3>
      <button type="button" class="icon-btn danger del" title="Delete the wire (Del)" aria-label="Delete" onclick={removePicked}><Icon name="trash" size={15} /></button>
    </div>
    <p class="psub" title={ends}>{ends}</p>
    <div class="pgrid"><PropGrid rows={withChecks(wireRows(editor.project, page, seg), editor.findings, [seg.id])} onchange={wireChange} onlink={wireLink} label="Wire" /></div>
  {:else if editor.selectedClouds.length === 1 && sel.length === 0}
    {@const cloud = editor.selectedClouds[0]!}
    {@const owner = editor.project.revisions.find((r) => r.clouds.some((c) => c.id === cloud.id))}
    <h3>Revision cloud</h3>
    <p class="hint">
      Marks what changed in a revision. The triangle carries the revision letter. Drag the triangle to move the cloud, an
      edge or corner to resize it. Only the latest revision's clouds print.
    </p>
    <label>
      Revision
      <select
        value={owner?.rev ?? ""}
        onchange={(e) => {
          const rev = e.currentTarget.value;
          const id = cloud.id;
          editor.apply((p) => updateCloud(p, id, { rev }));
        }}
      >
        {#each editor.project.revisions as r (r.rev)}<option value={r.rev}>{r.rev} {r.description}</option>{/each}
      </select>
    </label>
    <div class="buttons">
      <button
        class="danger"
        onclick={() => {
          const id = cloud.id;
          editor.apply((p) => deleteClouds(p, [id]));
          editor.selection = [];
        }}>Delete cloud</button
      >
    </div>
  {:else if sel.length + segs.length > 1}
    {@const picked = [sel.length ? `${sel.length} part${sel.length === 1 ? "" : "s"}` : "", segs.length ? `${segs.length} wire${segs.length === 1 ? "" : "s"}` : ""].filter(Boolean).join(", ")}
    <div class="phead">
      <h3 title="{picked} selected">{picked} selected</h3>
      <CheckDot {editor} ids={[...sel.map((e) => e.id), ...segs.map((x) => x.id)]} />
      <!-- Delete beside the head, as for one (v0.9 E432). Del still deletes. -->
      {#if sel.length}<button type="button" class="icon-btn danger del" title="Delete the {picked} (Del)" aria-label="Delete" onclick={removePicked}><Icon name="trash" size={15} /></button>{/if}
    </div>
    <!-- Several picked (v0.9 E311, E414, P18; E438): every setting they share, their device among them, as for one,
         (mixed) where they differ, one undo; their Look, whatever their kinds. -->
    {#if sel.length > 1 && manyRows.length}
      <div class="pgrid"><PropGrid rows={withChecks(manyRows, editor.findings, sel.map((e) => e.id))} onchange={changeMany} onlink={link} held={heldMany} label="What they have in common" /></div>
    {:else if sel.length > 1}
      <!-- An empty list, with a search over nothing, took half the panel (E891). -->
      <p class="hint">These parts have no settings in common.</p>
    {/if}
    <!-- Several wires as several parts (v0.9 E439, E438): what they share, (mixed) where they differ, one undo; Reset
         routes beside their route where any was drawn by hand. -->
    {#if !sel.length}<div class="pgrid"><PropGrid rows={withChecks(wiresRows(editor.project, page, segs), editor.findings, segs.map((x) => x.id))} onchange={wiresChange} onlink={wireLink} label="What they have in common" /></div>{/if}
  {:else}
    <SheetProps {editor} />
  {/if}
  {#if sel.length > 0 && segs.length > 1}
    <!-- The wires picked with them (v0.9 E228), under the parts' own rows, as their grid (v0.9 E439). Delete is beside the
         head (v0.9 E432). -->
    <p class="psub wsub">{segs.length} wires together</p>
    <div class="pgrid"><PropGrid rows={withChecks(wiresRows(editor.project, page, segs), editor.findings, segs.map((x) => x.id))} onchange={wiresChange} onlink={wireLink} label="The wires picked" /></div>
  {/if}
</div>

<style>
  /* The property grid (v0.9 E414): as tall as its rows up to most of the window, its why pane in sight at its foot. */
  /* One thing scrolls (30 Dec 2026, 16:33): the grid's rows, its head and what it says of the picked one kept in sight. */
  .props:has(> .pgrid) {
    flex: 0 1 auto;
    min-height: 180px;
  }
  .pgrid {
    display: flex;
    flex-direction: column;
    flex: 0 1 auto;
    max-height: min(72vh, 720px);
    min-height: 120px;
    border: 1px solid var(--line);
    border-radius: 3px;
    overflow: hidden;
  }
  /* Said quietly on a line of its own words (v0.9 E201). */
  .quiet {
    color: var(--text-3);
    font-size: 12px;
  }
  .props {
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  h3 {
    margin: 0;
    font-size: 14px;
  }
  /* The head (v0.9 E430): what it is, and under it where it is and its zone, each cut short with the whole on hover. */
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
  /* Where it is on the panel (v0.9 E593), under where it is on the sheet. */
  .pplace {
    display: flex;
    gap: 8px;
    align-items: baseline;
    margin: 0;
    font-size: 12px;
  }
  .pplace .link {
    padding: 0;
    font-size: 12px;
  }
  .psub {
    margin: -6px 0 0;
    font-size: 12px;
    color: var(--text-3);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .pos {
    font-size: 12px;
    color: var(--text-3);
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
    color: var(--text-2);
  }
  /* Nothing in the panel may be wider than the panel. */
  .props :global(label > input:not([type="checkbox"])),
  .props :global(label > select),
  .props :global(label > textarea) {
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
  }
  label.check {
    flex-direction: row;
    align-items: center;
    gap: 6px;
  }
  /* A Wire sizes table's own rows (v0.8 E38): name, colour and stripe, size, then up, down and delete. */
  .sizerows {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .sizerow {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 4.5em auto auto auto;
    gap: 3px;
    align-items: center;
    padding-bottom: 4px;
    border-bottom: 1px solid var(--line);
  }
  /* The name across the top; the colour pair, size and buttons under it. */
  .sizerow .name {
    grid-column: 1 / -1;
  }
  .sizerow .icon-btn {
    padding: 0 5px;
  }
  /* Shown on another view (v0.8 E51): one line a view, with Go to. */
  .elsewhere {
    display: flex;
    gap: 8px;
    align-items: baseline;
    font-size: 12px;
    color: var(--text-3);
    margin: 2px 0;
  }
  .link-btn {
    text-align: left;
    font-size: 12px;
    padding: 3px 8px;
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 4px;
  }
  .filepick .button {
    display: inline-block;
    margin-top: 3px;
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    padding: 3px 10px;
    cursor: pointer;
    font-size: 13px;
    align-self: flex-start;
  }
  .hint {
    font-size: 12px;
    color: var(--text-2);
    line-height: 1.5;
    margin: 0;
  }
  .setrow {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .setrow .cols {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .setrow .cols input {
    width: 56px;
  }
  .setrow .settags {
    color: var(--text-3);
  }
</style>
