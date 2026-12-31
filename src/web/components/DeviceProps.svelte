<script lang="ts">
  import { MODELS_3D, MOUNTINGS, MOUNTING_NAMES, cutoutFields, hasFront, noShaft } from "../../core/devices";
  import type { Snippet } from "svelte";
    import { hasOf } from "../../core/devicefrom";
  import { spareTerms } from "../../core/devicestand";
  import DevicePoints from "./DevicePoints.svelte";
  import { deviceChips, goesThrough, kindDrives, kindSection, type Drive } from "../../core/drives";
  import { positionCode } from "../../core/symbols";
  import { digitalLines, digitalPatch } from "../digitalinputs";
  import DeviceInterfaces from "./DeviceInterfaces.svelte";
  import { EQUIPMENT_KINDS, deviceKind, equipmentLabel } from "../../core/equipment";
  import { deviceLinkNames } from "../../core/devices";
  import PositionsGrid from "./PositionsGrid.svelte";
  import type { DrivenField } from "../../core/devices";
  import { EARTH_BAR_THREADS } from "../../core/model";
  import type { DeviceComms } from "../../core/addresses";
  /**
   * A device's Properties in Design's Devices view (v0.5 A70): the device the picked row has, a device picked
   * in the Devices window's Project tab, or one picked in its Library tab. This is where a device is edited,
   * in the place it lives (v0.8 E114): a project's device in the project, a library device in the library.
   * Editing one never changes the other; they're brought together only by a sync, from the Devices window.
   */
  import { ANGLE_STEP, SELECTOR_ANGLES, SUITS, clockText, gaSizes, layoutRules, suitsFirst, suitsGrouped, usualHandleAngles } from "../../core/ga";
  import { rowsUsing, type DeviceRow } from "../../core/devicerows";
  import { BUTTON_COLOURS, deviceHas, deviceSays, editGives, editTakes, everyCap, givesPower, givingDraw, givingEfficiency, type ChannelCaps, type ChannelCapsSet, type DeviceEntry, type DeviceTerminal, type ProjectDevice, type Takes } from "../../core/devices";
  import { usualProud } from "../../core/panel3d";
  import { PAN_HOLES, PAN_START, PAN_WAYS, panRailLength, panSize, panSlot, parsePan, type PanSpec } from "../../core/pan";
  import { LAMP_COLOURS, LAMP_COLOUR_USES } from "../../core/symbols";
  import { DRIVEN_SIGNALS, MARK_LETTERS, OUTPUT_TYPES, PLANT_MARKS, READ_SIGNALS, type IoPoint, type OutputType } from "../../core/model";
  import { universalChannels } from "../../core/design";
  import { updateProjectDevice } from "../../core/ops";
  import { api } from "../api";
  import { deviceLibrary } from "../devices.svelte";
  import type { Editor } from "../editor.svelte";
  import { smallPicture } from "../pictures";
  import PropGrid from "./PropGrid.svelte";
  import type { GridOption, GridRow } from "../../core/grid";
  import { coreCss } from "../../core/wirecolours";
  import { AC_ONLY, deviceList, figureTyped, type ListField } from "../../core/devicelists";

  /** `pick`: the Devices window's own pick (v0.8 E246: it never moves Design's); else Design's picked row or device. */
  /**
   * `where`: where it's kept, as its page's quiet line says it (v0.8 E290); `actions`: the page's buttons, at the
   * heading's right; `usedBlock`: its *Used by* block. The Devices window gives all three.
   */
  /**
   * `headless`: none of it drawn, its rows and its changes lent to the Devices window's shared page for several ticked
   * (v0.9 E514: `rowsNow`, `changeIt`), one instance a device, so each keeps its own rules for what a row sets.
   */
  let { editor, rows, pick, where, actions, usedBlock, usedCount, headless = false }: { editor: Editor; rows: DeviceRow[]; pick?: { device?: string; libDevice?: string }; where?: string; actions?: Snippet; usedBlock?: Snippet; usedCount?: number; headless?: boolean } = $props();
  /** Its rows as its page has them (v0.9 E514): for the shared page of several ticked. */
  export function rowsNow(): GridRow[] {
    return unsetMarked;
  }
  /** One undo for a change made on several (v0.9 E514): the key their project changes merge under, while one's made. */
  let mergeKey = "";
  /** A row changed on the shared page of several ticked (v0.9 E514), as on its own page; `merge` makes them one undo. */
  export function changeIt(id: string, value: string, merge = ""): void {
    mergeKey = merge;
    try {
      change(id, value);
    } finally {
      mergeKey = "";
    }
  }

  /** One just made (v0.9 E225): its name picked in the grid, ready to type over. */
  let page = $state<HTMLElement | null>(null);
  $effect(() => {
    if (!dev || lib || editor.deviceToName !== dev.id || !page) return;
    editor.deviceToName = "";
    const at = page;
    setTimeout(() => {
      const box = at.querySelector<HTMLInputElement>('input[aria-label="Name"]');
      box?.focus();
      box?.select();
    });
  });
  const at = $derived(pick ?? editor.designPick);

  const row = $derived(!pick && editor.designPick.row ? rows.find((r) => r.key === editor.designPick.row) : undefined);
  /** A library device picked in the Devices window: edited in the library. */
  const lib = $derived(at.libDevice ? deviceLibrary.get(at.libDevice) : undefined);
  const own = $derived(row ? row.device : at.device ? editor.project.devices?.find((d) => d.id === at.device) : undefined);
  const dev: ProjectDevice | DeviceEntry | undefined = $derived(lib ?? own);
  const users = $derived(own ? rowsUsing(rows, own.id) : []);

  /** The panel's clearance, a device's own until it has one (v0.9 E142); and a handle's usual size (v0.9 E93). */
  const panelClear = $derived(layoutRules(editor.project).trunkingRoom);
  const usualHandle = $derived(gaSizes(editor.project).handle!);
  /** A clearance typed: empty, the panel's; 0, none. */
  const clearOf = (v: string) => (v.trim() === "" ? undefined : Math.max(0, Number(v) || 0));

  // What its universal channels can be (v0.8 E340, E341): for all of them, or one channel apart.
  let capsFor = $state("");
  const uniNames = $derived(dev ? universalChannels(lib ? null : editor.project, dev) : []);
  const capsShown = $derived.by((): ChannelCaps => {
    const set = dev?.channelCaps;
    return (capsFor ? set?.by?.[capsFor] : undefined) ?? set?.all ?? everyCap();
  });
  function setCap(patch: Partial<ChannelCaps>) {
    const set: ChannelCapsSet = dev?.channelCaps ? $state.snapshot(dev.channelCaps) : { all: everyCap() };
    const cur = { ...capsShown, ...patch };
    if (capsFor) set.by = { ...(set.by ?? {}), [capsFor]: cur };
    else set.all = cur;
    save({ channelCaps: set });
  }
  function tickSignal(list: "ai" | "ao", s: string, on: boolean) {
    const cur = capsShown[list];
    setCap({ [list]: (list === "ai" ? READ_SIGNALS : DRIVEN_SIGNALS).filter((x) => (x === s ? on : cur.includes(x))) });
  }
  function sameAsAll() {
    if (!dev?.channelCaps?.by?.[capsFor]) return;
    const set: ChannelCapsSet = $state.snapshot(dev.channelCaps);
    delete set.by![capsFor];
    if (!Object.keys(set.by!).length) delete set.by;
    save({ channelCaps: set });
  }

  let busy = $state("");
  let error = $state("");
  /** A value refused, saying why (v0.9 E668): under the library's page, or flashed on a project's. */
  const refuse = (m: string) => (lib ? (error = m) : editor.flash(m));
  async function run(what: string, fn: () => Promise<void>) {
    busy = what;
    error = "";
    try {
      await fn();
    } catch (e) {
      error = (e as Error).message;
    } finally {
      busy = "";
    }
  }

  type Patch = Partial<Pick<DeviceEntry, "name" | "maker" | "part" | "kind" | "pan" | "w" | "h" | "d" | "va" | "ways" | "takes" | "gives" | "ratingVa" | "efficiency" | "poles" | "ratedA" | "prints" | "notes" | "comms" | "colour" | "cutout" | "terminals" | "points" | "mark" | "markText" | "hideNumbers" | "has" | "mounting" | "ownPlate" | "model3d" | "handle" | "angles" | "leverLength" | "style" | "illuminated" | "handleW" | "proud" | "handleH" | "handleColours" | "builtInAux" | "auxBlockD" | "auxBlockPart" | "clearAbove" | "clearBelow" | "channelCaps" | "doType" | "diWets" | "diReads" | "commons" | "doMaxA" | "outMaxA" | "ports" | "equipKind" | "unitLoad" | "bridges" | "ringMost" | "chainMost" | DrivenField>>;
  /** One change, where the device lives: the library's device in the library, the project's in the project. */
  function save(patch: Patch) {
    if (lib) {
      const id = lib.id;
      void run("save", async () => {
        // null clears a value in the library (undefined wouldn't be sent).
        // An auxiliary count of 0 is a value (v0.8 E291): a device with none.
        const sent = Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, v === undefined || (v === 0 && k !== "aux" && k !== "auxNc") ? null : v]));
        deviceLibrary.put(await api.devices.update(id, sent as never));
      });
      return;
    }
    const d = own;
    if (!d) return;
    const { notes: _notes, ...rest } = patch;
    editor.apply((p) => followed(updateProjectDevice(p, d.id, rest as Partial<ProjectDevice>)), mergeKey ? { merge: mergeKey } : {});
  }
  /**
   * A plant device's points and terminals (E719), set together as one change: a power point ticks *Powered*; a point renamed
   * stays the one its plant's are matched to.
   */
  /** What its plant lost with it, where it lost anything: the rest follows without a word. */
  function followed(did: ReturnType<typeof updateProjectDevice>) {
    if (did?.gone.length) editor.flash(`${did.gone.join(", ")} taken off its ${did.plant === 1 ? "plant" : `${did.plant} plant`}${did.freed ? `, ${did.freed} channel${did.freed === 1 ? "" : "s"} free again` : ""}`);
  }
  function setPoints(held: { terminals: DeviceTerminal[]; points: IoPoint[] }, renamed?: { from: string; to: string }) {
    const fed = held.points.some((q) => q.form === "supply-in" || q.form === "supply-io");
    const own_ = own as ProjectDevice | undefined;
    const comms = held.points.some((q) => q.form === "comms");
    const net = comms !== !!dev?.points?.some((q) => q.form === "comms") ? { net: comms } : {};
    const has_ = (fed && dev?.has?.power === "none") || "net" in net ? { has: { ...dev?.has, ...(fed && dev?.has?.power === "none" ? { power: "takes" as const } : {}), ...net }, ...(net.net === false ? { comms: undefined, unitLoad: undefined } : {}) } : {};
    const patch = { terminals: held.terminals.length ? held.terminals : undefined, points: held.points.length ? held.points : undefined, ...has_ };
    if (lib || !own_) return save(patch as never);
    let did: ReturnType<typeof updateProjectDevice>;
    if (editor.apply((p) => void (did = updateProjectDevice(p, own_.id, patch as Partial<ProjectDevice>, renamed)))) followed(did);
  }
  const says = $derived(deviceSays(dev?.kind ?? "", dev?.illuminated === true));
  /** What it sets on its part (v0.8 E291): poles and ways have their own rows; the rest by block. */
  const drives = $derived(kindDrives(dev?.kind ?? "").filter((d) => d.field !== "poles" && d.field !== "ways"));
  /** Of those, what's electrical (v0.8 E290); the rest go in a block named for the kind. */
  const ELECTRICAL = new Set(["aux", "auxNc", "testPin", "safety"]);
  /** What it takes: a value, with AC, DC or Either beside it, nothing picked to start with (v0.6 E30). */
  /**
   * A kind picked before the voltage is typed (v0.8 E351): held here, shown in its box, and saved with the voltage.
   * Each device starts with none; clearing the voltage clears it, so the box never shows a kind that isn't held.
   */
  let takesKindFirst = $state<Takes["kind"]>(undefined);
  let givesAcFirst = $state<boolean | undefined>(undefined);
  /** *Range* ticked before its highest is typed (v0.8 E370). */
  let rangeFirst = $state(false);
  $effect(() => {
    void dev?.id;
    takesKindFirst = undefined;
    givesAcFirst = undefined;
    rangeFirst = false;
  });
  function setTakes(t: Takes | undefined) {
    save({ takes: t && t.v > 0 ? t : undefined });
  }
  /** Its voltage, or a range's lowest, and its kind, in either order (`editTakes`). Cleared, *Takes* goes. */
  function takesV(v: number) {
    const r = editTakes({ held: dev?.takes, first: takesKindFirst }, { v });
    takesKindFirst = r.first;
    if (!r.held) rangeFirst = false;
    setTakes(r.held);
  }
  function takesKind(kind: Takes["kind"]) {
    const r = editTakes({ held: dev?.takes, first: takesKindFirst }, { kind });
    takesKindFirst = r.first;
    if (r.held) setTakes(r.held);
  }
  function takesTo(to: number) {
    const t = dev?.takes;
    if (!t) return;
    const { to: _t, ...rest } = t;
    setTakes(to > t.v ? { ...rest, to } : rest);
  }
  function takesRange(on: boolean) {
    rangeFirst = on;
    const t = dev?.takes;
    if (on || !t) return;
    const { to: _t, dc, ...rest } = t;
    setTakes({ ...rest, ...(dc ? { dc: { v: dc.v } } : {}) });
  }
  function takesSeparate(on: boolean) {
    const t = dev?.takes;
    if (!t) return;
    const { dc: _d, ...rest } = t;
    setTakes(on ? { ...rest, dc: { v: t.v, ...(t.to ? { to: t.to } : {}) } } : rest);
  }
  function takesDc(v: number, to: number | undefined) {
    const t = dev?.takes;
    if (!t || !(v > 0)) return;
    setTakes({ ...t, dc: { v, ...(to && to > v ? { to } : {}) } });
  }
  /** *Gives*, its voltage and AC or DC, in either order (`editGives`). */
  function editGivesBox(e: { v: number } | { ac: boolean | undefined }) {
    const r = editGives({ held: dev?.gives, first: givesAcFirst }, e);
    givesAcFirst = r.first;
    if (r.held || "v" in e) save({ gives: r.held });
  }

  async function addFiles(e: DeviceEntry, files: File[]) {
    await run("files", async () => {
      let x = e;
      // Made small first (v0.8 E14); a file that isn't a picture is refused with the reason.
      for (const f of files) x = await api.devices.addFile(e.id, await smallPicture(f));
      deviceLibrary.put(x);
    });
  }
  const usedBy = (list: DeviceRow[]) => {
    const tags = list.map((r) => r.tag);
    if (!tags.length) return "not used yet";
    if (tags.length <= 3) return `used by ${tags.slice(0, -1).join(", ")}${tags.length > 1 ? " and " : ""}${tags[tags.length - 1]}`;
    return `used by ${tags.slice(0, 2).join(", ")} and ${tags.length - 2} more`;
  };


  // ---------------------------------------------------------------------------------------------------------------
  // Its page as the property grid's rows (v0.9 E415, N11): in its categories, each value in its own editor, the why
  // in the grid's pane; each selector as 25 Dec's ruling has it (05:58, 06:01): a row of buttons for a small fixed set,
  // a drop-down for a longer one or a rating, a tick, a number, swatches for a colour.

  const opt = (value: string, label: string): GridOption => ({ value, label });
  /**
   * Its lists made ready (ruled 06:26): each a combo's, a standard series with what the project's and the library's
   * devices hold, narrowed by what's set above it (`deviceList`).
   */
  const allDevices = $derived([...(editor.project.devices ?? []), ...(deviceLibrary.loaded ? deviceLibrary.list : [])]);
  const listOf = (f: ListField): GridOption[] => (dev ? deviceList(f, dev, allDevices) : []);
  /** A small set of short choices as buttons (05:58), else a drop-down. */
  const chooser = (options: GridOption[]): GridRow["editor"] => (options.length <= 5 && options.every((o) => o.label.length <= 16) ? { kind: "choices", options } : { kind: "select", options });
  const n = (v: number | undefined | null) => (v === undefined || v === null ? "" : String(v));
  const set = (v: unknown) => (v === undefined || v === null || v === "" ? undefined : "here");
  /** A colour list's swatches, from its codes. */
  const swatched = (list: { code: string; label: string; says?: string }[], none?: string): GridOption[] => [
    ...(none !== undefined ? [opt("", none)] : []),
    ...list.map((c) => ({ value: c.code, label: c.label, ...(coreCss(c.code)[0] ? { swatch: coreCss(c.code)[0] } : {}), ...(c.says ? { says: c.says } : {}) })),
  ];
  // As a lamp's own (v0.9 E608): least severe first, each with what it's for.
  const lampColours = LAMP_COLOURS.map((c) => ({ code: c.code, label: `${c.code} ${c.name}`, says: c.use }));
  const kindName = (d: ProjectDevice | DeviceEntry) => (d.kind ? (SUITS.find((k) => k.key === d.kind)?.label.split(/[ (/]/)[0] ?? "Its part") : "Its part");
  const driveTip = (d: Drive) =>
    d.terminals
      ? "Set on the part it's given: greyed there at this, and Check says where it's drawn otherwise (Take the device's). Empty, what Draft sets stands"
      : "Drawn on the part it's given, and simulated: greyed there at this. Empty, what Draft sets stands";

  /** One setting a device gives its part (v0.8 E291), as a row: empty (–), what Draft sets stands. */
  function driveRow(d: Drive, category: string): GridRow {
    const v = dev ? (dev as unknown as Record<string, unknown>)[d.field] : undefined;
    const base = { id: `drive:${d.field}`, category, label: d.label, why: driveTip(d), ...(set(v) ? { from: "here" } : {}) };
    if (d.type === "bool") return { ...base, value: v === true ? "yes" : v === false ? "no" : "", editor: { kind: "choices", options: [opt("", "–"), opt("yes", "Yes"), opt("no", "No")] } };
    if (d.type === "select")
      // A timer's empty choice by name (v0.8 E319): a multifunction timer is set in the field, on the drawing.
      return { ...base, value: v === undefined ? "" : String(v), editor: chooser([opt("", d.field === "timing" ? "Set in the field (multifunction)" : "–"), ...(d.options ?? []).map((o) => opt(o.value, o.label))]) };
    if (d.type === "number")
      return { ...base, value: v === undefined ? "" : String(v), editor: chooser([opt("", "–"), ...Array.from({ length: (d.max ?? 0) - (d.min ?? 0) + 1 }, (_, i) => String((d.min ?? 0) + i)).map((x) => opt(x, x))]) };
    // A selector's positions table on its device (v0.8 E363): held, a row a pole, a click makes or breaks it.
    if (d.field === "made") return { ...base, value: typeof v === "string" ? v : "", shown: typeof v === "string" && v ? "set" : "–", editor: { kind: "held", wide: true } };
    return { ...base, value: String(v ?? ""), editor: { kind: "text", placeholder: "–" } };
  }
  function changeDrive(field: string, value: string) {
    const d = drives.find((x) => x.field === field);
    if (!d) return;
    if (d.type === "bool") return save({ [d.field]: value === "" ? undefined : value === "yes" });
    if (d.type === "select") return save({ [d.field]: value === "" ? undefined : d.field === "positions" ? Number(value) : value });
    if (d.type === "number") return save({ [d.field]: value === "" ? undefined : Number(value) });
    save({ [d.field]: value.trim() || undefined });
  }

  /** The categories' notes, at their right. */
  const catNotes = $derived.by((): Record<string, string> => {
    if (!dev) return {};
    const out: Record<string, string> = {};
    if (usedCount !== undefined) out["Used by"] = String(usedCount);
    if (dev.kind === "module" || dev.module) {
      out["Outputs"] = "set here, every module that's this device takes them; empty, each module's own stand";
      out["Inputs"] = "set here, every module that's this device takes them; empty, each module's own stand";
      out["Commons"] = "set here, every module that's this device takes it; not said, each module's own stands";
    }
    if (uniNames.length || dev.channelCaps) out["Universal channels"] = dev.channelCaps ? "as ticked: a point they don't take isn't offered them" : "nothing set: they take everything";
    if (dev.kind === "plant") {
      const [t, q] = [dev.terminals?.length ?? 0, dev.points?.length ?? 0];
      const spare = spareTerms(dev).length;
      out["Points"] = q ? `${q}: plant given this device takes ${q === 1 ? "it" : "them"}` : "none yet";
      out["Terminals"] = !t ? "none yet" : `${t}, ${!spare ? (t === 1 ? "on a point" : "all on a point") : `${spare} on none`}`;
    }
    return out;
  });

  /**
   * What Simulate reads and isn't set, as its head's amber chip says (*Draw not set*), marked on its row too (v0.9 E468,
   * ruled 16:56, on mock-up 08): a little warning dot by its name, its why in the pane, as Check warns of it.
   */
  /** A plant device's ticks (in the panel, powered, on a network): each opens what follows from it. */
  const has = $derived(dev?.kind === "plant" ? (own ? hasOf(editor.project, own) : deviceHas(dev)) : undefined);
  const PANEL_ONLY = new Set(["w", "h", "d", "cutout", "mounting", "clearAbove", "clearBelow", "proud", "model3d"]);
  const isTakes = (id: string) => id.startsWith("takes.") || id === "va";
  const isGives = (id: string) => id.startsWith("gives.") || id === "ratingVa" || id === "efficiency";
  const isNet = (id: string) => id === "unitLoad" || id.startsWith("comms.") || id.startsWith("br:");
  const shownRows = $derived.by((): GridRow[] => {
    const h = has;
    if (!h) return unsetMarked;
    const tick = (id: string, k: "panel" | "power" | "net", label: string, on: boolean, why: string): GridRow => ({ id, category: k === "power" ? "Power" : k === "panel" ? "Where it goes" : "Network", label, value: on ? "1" : "0", editor: { kind: "tick" }, why, ...(h.from[k] ? { from: h.from[k]! } : {}) });
    // Each trait is a section headed by its tick, what follows from it opening under it.
    const of = (is: (id: string) => boolean, category: string) => unsetMarked.filter((r) => is(r.id)).map((r) => ({ ...r, category }));
    const taken = (id: string) => PANEL_ONLY.has(id) || isTakes(id) || isGives(id) || isNet(id);
    const traits: GridRow[] = [
      tick("has.power", "power", "Powered", h.power !== "none", "Ticked, the voltage it takes and what it draws are asked for. Unticked, it's passive, as a thermistor or a volt-free contact is: it draws nothing"),
      // Fed by others: what it takes is nothing to this panel, so it's not asked; shown still where it's set.
      ...(h.power === "others" ? [{ id: "fedBy", category: "Power", label: "Fed by", value: "", shown: "Others", from: "its plant", editor: { kind: "read" as const }, why: "Every plant that's this device has Power By others, so its voltage and draw aren't asked. Set one's Power to From the panel and they are" }] : []),
      ...(h.power !== "none" ? [...(h.power !== "others" || dev?.va || (own as ProjectDevice | undefined)?.takes ? of(isTakes, "Power") : []), tick("has.gives", "power", "Gives power", h.power === "gives", "Ticked, what it gives is asked for too, as a power supply's output is")] : []),
      ...(h.power === "gives" ? of(isGives, "Power") : []),
      tick("has.panel", "panel", "In the panel", h.panel, "Ticked, its size, cut-out, mounting, clearances and 3D model are asked for. Unticked, it's out in the field and none of them is"),
      ...(h.panel ? of((id) => PANEL_ONLY.has(id), "Where it goes") : []),
      tick("has.net", "net", "On a network", h.net, "Ticked, what it speaks on Ethernet and RS-485 is asked for"),
      ...(h.net ? of(isNet, "Network") : []),
    ];
    const held = (r: GridRow) => r.id === "points" || r.id === "terminals";
    const rest = unsetMarked.filter((r) => !taken(r.id) && !held(r));
    const at = rest.findIndex((r) => r.category !== "Description");
    const mid = [...traits, ...unsetMarked.filter(held)];
    return at < 0 ? [...rest, ...mid] : [...rest.slice(0, at), ...mid, ...rest.slice(at)];
  });
  /** A tick changed: what no longer follows from its power or network is cleared with it, one undo. Its size is kept, unseen. */
  function answer(id: string, on: boolean) {
    if (!has) return;
    const now = { ...((own as ProjectDevice | undefined)?.has ?? {}) };
    const off: Record<string, undefined> = {};
    if (id === "has.panel") now.panel = on;
    if (id === "has.power") now.power = on ? "takes" : "none";
    if (id === "has.gives") now.power = on ? "gives" : "takes";
    if (now.power === "none") Object.assign(off, { takes: undefined, va: undefined });
    const keep = (forms: string[]) => dev?.points?.some((q) => forms.includes(q.form)) && Object.assign(off, { points: dev.points.filter((q) => !forms.includes(q.form)) });
    if (now.power === "none") keep(["supply-in", "supply-out", "supply-io"]);
    else if (now.power === "takes") keep(["supply-out"]);
    if (now.power && now.power !== "gives") Object.assign(off, { gives: undefined, ratingVa: undefined, efficiency: undefined });
    if (id === "has.net") {
      now.net = on;
      // The tick and its COMMS point are one thing (E724): the one brings the other.
      if (!on) Object.assign(off, { comms: undefined, unitLoad: undefined });
      if (on && !dev?.points?.some((q) => q.form === "comms")) Object.assign(off, { points: [...(dev?.points ?? []), { name: dev?.points?.some((q) => q.name === "Comms") ? "Comms 2" : "Comms", form: "comms", pins: [] }] });
      if (!on) keep(["comms"]);
    }
    save({ has: now, ...off } as never);
  }
  const unsetMarked = $derived.by((): GridRow[] => {
    const d = dev;
    if (!d) return gridRows;
    const unset = new Map(deviceChips(has ? { ...d, has } : d, d.kind).filter((c) => c.unset).map((c) => [c.key, c.label]));
    return gridRows.map((r) => (unset.has(r.id) ? { ...r, check: { level: "warning" as const, why: `${unset.get(r.id)} isn't set: Simulate reads it, and Check warns of a part with it unset` } } : r));
  });
  const gridRows = $derived.by((): GridRow[] => {
    const d = dev;
    if (!d) return [];
    const out: GridRow[] = [];
    const add = (r: GridRow) => out.push(r);
    // Its description (ruled 07:21: *What it is* reads better as *Description*): what it suits, name, maker, part number.
    let c = "Description";
    // What it suits first (the hierarchy trickling down, ruled 06:26): it says which rows the page has and what each
    // offers. Plant first, after Anything (v0.9 E303); the rest under their headings, alphabetical (v0.9 E45): held, with its headings.
    add({ id: "kind", category: c, label: "Suits", value: d.kind ?? "", shown: SUITS.find((k) => k.key === d.kind)?.label ?? "Anything", editor: { kind: "held" }, from: "here", why: "What it suits: a part, plant or panel device of this kind is offered it. It says which settings it has, and what each offers" });
    add({ id: "name", category: c, label: "Name", value: d.name, editor: { kind: "text" }, from: "here", why: "Its name, as the lists and the bill show it" });
    add({ id: "maker", category: c, label: "Maker", value: d.maker ?? "", editor: { kind: "combo", options: listOf("maker"), placeholder: "Maker" }, why: "Its maker: typed, or picked from the makers the project's and the library's devices have", ...(set(d.maker) ? { from: "here" } : {}) });
    add({ id: "part", category: c, label: "Part number", value: d.part ?? "", editor: { kind: "combo", options: listOf("part"), placeholder: "Part number" }, why: d.maker ? `Its maker's part number: typed, or picked from ${d.maker}'s, the project's and the library's, its kind's first` : "Its maker's part number: typed, or picked from the project's and the library's devices', a maker's alone once its maker is set", ...(set(d.part) ? { from: "here" } : {}) });
    if (d.kind === "plant") {
      const letters = d.mark === "other" ? (d.markText ?? "") : (PLANT_MARKS.find((m) => m.value === d.mark)?.label ?? "");
      add({ id: "mark", category: c, label: "Mark", value: letters, editor: { kind: "combo", options: PLANT_MARKS.filter((m) => m.value !== "other").map((m) => opt(m.label, m.label)), placeholder: "None" }, why: "What's drawn in its box: Fan, Pump, Damper… or letters of its own (T, RH, CO2). Plant given this device with no mark takes it", ...(d.mark ? { from: "here" } : {}) });
      const bare = (d.terminals ?? []).filter((t) => !t.id && !t.shownAs).length;
      add({ id: "hideNumbers", category: c, label: "Hide terminal numbers", value: d.hideNumbers ? "1" : "0", editor: { kind: "tick" }, ...(bare && !d.hideNumbers ? { off: `${bare} of its terminals ${bare === 1 ? "has" : "have"} no name yet: with numbers hidden, a terminal shows its name alone` } : {}), why: "Each terminal shows its name alone on the drawing, with no numbered box. Every plant that's this device follows, but one set its own way", ...(d.hideNumbers ? { from: "here" } : {}) });
    }
    // Electrical.
    const electrical = drives.filter((x) => ELECTRICAL.has(x.field));
    if (says.takes || says.gives || says.poles || says.rated || says.ways || electrical.length) {
      c = "Electrical";
      // A kind that works on AC alone (ruled 07:44): its why, or nothing.
      const acOnly = AC_ONLY[d.kind ?? ""] ?? "";
      if (says.takes) {
        const tk = d.takes;
        const kind = tk?.kind ?? takesKindFirst;
        const range = !!tk?.to || !!tk?.dc?.to || rangeFirst;
        const tWhy = "What supply it takes. Check warns when it's fed from a supply that gives something else";
        const volts = listOf("takes");
        add({ id: "takes.v", category: c, label: tk?.dc ? (range ? "Voltage AC, from" : "Voltage AC") : range ? "Voltage, from" : "Voltage", value: n(tk?.v), editor: { kind: "combo", unit: "V", options: volts, placeholder: range ? "from" : "–" }, why: `${tWhy}. Typed, or picked from the usual voltages${kind === "ac" ? " AC" : kind === "dc" ? " DC" : ""}`, ...(tk ? { from: "here" } : {}) });
        if (range) add({ id: "takes.to", category: c, label: tk?.dc ? "Voltage AC, to" : "Voltage, to", value: n(tk?.to), editor: { kind: "combo", unit: "V", options: volts, placeholder: "to" }, why: tWhy });
        add({
          id: "takes.kind",
          category: c,
          // *Current flow* (ruled 07:20, for *AC, DC or Either*): what its voltage is.
          label: "Current flow",
          value: kind ?? "",
          // AC alone for a kind that works on nothing else (ruled 07:44: a transformer), DC and Either greyed with why;
          // AC suggested while none is picked, never set for it (V3), and one picked otherwise before said in amber.
          editor: { kind: "choices", options: [opt("", "–"), opt("ac", "AC"), { ...opt("dc", "DC"), ...(acOnly ? { off: acOnly } : {}) }, { ...opt("both", "Either"), ...(acOnly ? { off: acOnly } : {}) }] },
          why: acOnly ? `${tWhy}. ${acOnly}` : tWhy,
          ...(acOnly && !kind ? { suggested: { value: "ac", why: acOnly } } : {}),
          ...(acOnly && (kind === "dc" || kind === "both") ? { hint: `${acOnly}: pick AC.`, warn: true } : tk && !tk.kind ? { hint: acOnly ? "Pick AC: until then it isn't checked." : "Pick AC, DC or Either: until then it isn't checked.", warn: true } : {}),
        });
        if (tk?.dc) {
          const dc = tk.dc;
          add({ id: "takes.dcv", category: c, label: range ? "Voltage DC, from" : "Voltage DC", value: n(dc.v), editor: { kind: "combo", unit: "V DC", options: listOf("takesDc") }, why: tWhy, from: "here" });
          if (range) add({ id: "takes.dcto", category: c, label: "Voltage DC, to", value: n(dc.to), editor: { kind: "combo", unit: "V DC", options: listOf("takesDc"), placeholder: "to" }, why: tWhy });
        }
        // Quiet until wanted (v0.8 E370): most devices take one voltage.
        add({ id: "takes.range", category: c, label: "Range", value: range ? "1" : "0", editor: { kind: "tick" }, why: "It takes a range of voltages, from one to another: Check passes it on any supply within it" });
        if (kind === "both" && tk) add({ id: "takes.sep", category: c, label: "Separate AC and DC", value: tk.dc ? "1" : "0", editor: { kind: "tick" }, why: "It takes one voltage or range on AC and another on DC" });
        // A device that gives power has no Draw box (v0.9 E516, ruled 21:34, on mock-up 03): it draws what it gives ÷ its
        // efficiency, worked out; its own losses are its efficiency, so a draw on top would count them twice.
        if (givesPower(d))
          add({ id: "va", category: c, label: "Draw", value: "", shown: `Worked out: ${givingDraw(d, d.kind ?? "")}`, editor: { kind: "read" }, why: `A device that gives power draws what it gives, divided by its efficiency (${Math.round(givingEfficiency(d, d.kind ?? "") * 100)}%: 85% unless set, a transformer's 100%): it passes its loads on to its supply, so in Simulate 10 VA given at 85% draws 11.8 VA. A controller's power supply module gives what its modules draw. There's nothing to type: its Rating is what it can give, and Simulate warns past it` });
        else add({ id: "va", category: c, label: "Draw", value: n(d.va), editor: { kind: "number", unit: "VA", min: 0, step: 0.1, placeholder: "–" }, why: "Its expected draw from its data sheet, which Simulate adds up on the supply that feeds it", ...(set(d.va) ? { from: "here" } : {}) });
      }
      if (says.gives) {
        const gac = d.gives ? d.gives.ac : givesAcFirst;
        const gWhy = "What it supplies, for a transformer or a power supply: Check compares it with what its loads take";
        add({ id: "gives.v", category: c, label: "Gives", value: n(d.gives?.v), editor: { kind: "combo", unit: "V", options: listOf("gives"), placeholder: "–" }, why: gWhy, ...(d.gives ? { from: "here" } : {}) });
        add({
          id: "gives.ac",
          category: c,
          label: "Current flow",
          value: gac === undefined ? "" : gac ? "ac" : "dc",
          editor: { kind: "choices", options: [opt("", "–"), opt("ac", "AC"), { ...opt("dc", "DC"), ...(acOnly ? { off: acOnly } : {}) }] },
          why: acOnly ? `${gWhy}. ${acOnly}` : gWhy,
          ...(acOnly && gac === undefined ? { suggested: { value: "ac", why: acOnly } } : {}),
          ...(acOnly && gac === false ? { hint: `${acOnly}: pick AC.`, warn: true } : d.gives && d.gives.ac === undefined ? { hint: acOnly ? "Pick AC: until then it isn't checked." : "Pick AC or DC: until then it isn't checked.", warn: true } : {}),
        });
        if (d.gives) {
          add({ id: "ratingVa", category: c, label: "Rating", value: n(d.ratingVa), editor: { kind: "combo", unit: "VA", options: listOf("ratingVa"), placeholder: "–" }, why: "What it can supply; its load in Simulate turns red over this. Typed, or picked from its kind's usual ratings", ...(set(d.ratingVa) ? { from: "here" } : {}) });
          add({ id: "efficiency", category: c, label: "Efficiency", value: d.efficiency ? String(Math.round(d.efficiency * 100)) : "", editor: { kind: "number", unit: "%", min: 1, max: 100, placeholder: String(Math.round(givingEfficiency({}, d.kind ?? "") * 100)) }, why: "What it gives out of what it takes in: its load passes up to what feeds it divided by this", ...(set(d.efficiency) ? { from: "here" } : {}) });
        }
      }
      if (says.poles) {
        const drawn = ["mcb", "isolator", "fuse", "pushbutton", "selector"].includes(d.kind);
        // A selection row, as AC, DC or Either is (ruled 07:20: poles boxed), 1 to 4, and its own where it has more.
        add({
          id: "poles",
          category: c,
          label: "Poles",
          value: n(d.poles),
          editor: { kind: "choices", options: [opt("", "–"), ...listOf("poles")] },
          why: drawn ? "How many poles it has: its part is greyed at this, and Check says where it's drawn with another (Take the device's, in its Properties)" : "How many poles (changeover contacts) it has. Draft numbers a relay's terminals; only Check reads this, warning when its contacts use more",
          ...(set(d.poles) ? { from: "here" } : {}),
        });
      }
      if (says.rated)
        // A protective or switching device's rated current (v0.8 E107), typed (06:01: makers' ratings vary).
        add({ id: "ratedA", category: c, label: "Rated current", value: n(d.ratedA), editor: { kind: "combo", unit: "A", options: listOf("ratedA"), placeholder: "–" }, why: "Its rated current, which Simulate reads the load through it against: over it is a warning, in amber. The part prints it in place of what's typed on it. Typed, or picked from its kind's usual ratings", ...(set(d.ratedA) ? { from: "here" } : {}) });
      if (says.ways)
        add({
          id: "ways",
          category: c,
          label: d.kind === "connBlock" ? "Terminals" : "Ways",
          value: n(d.ways),
          editor: { kind: "number", min: 0, step: 1, placeholder: "–" },
          why: d.kind === "block" ? "How many wires it takes. Each wire drawn onto a distribution block needs a way, and Check warns when the block's device has fewer" : "How many ways or terminals it has: its part is greyed at this, and Check says where it's drawn with another (Take the device's)",
          ...(set(d.ways) ? { from: "here" } : {}),
        });
      for (const x of electrical) add(driveRow(x, c));
    }
    // Size and print.
    c = "Size and print";
    const sizeWhy = "Width × height as seen on the backplate (along the rail × up the panel), and depth, from the datasheet's dimensions";
    const body = hasFront(d);
    add({ id: "w", category: c, label: body ? "Body width" : "Width", value: n(d.w), editor: { kind: "number", unit: "mm", min: 1, step: 0.1 }, why: sizeWhy, from: "here" });
    add({ id: "h", category: c, label: body ? "Body height" : "Height", value: n(d.h), editor: { kind: "number", unit: "mm", min: 1, step: 0.1 }, why: sizeWhy, from: "here" });
    add({ id: "d", category: c, label: body ? "Body depth" : "Depth", value: n(d.d), editor: { kind: "number", unit: "mm", min: 0, step: 0.1 }, why: sizeWhy, from: "here" });
    if (says.rated) add({ id: "prints", category: c, label: "Prints", value: d.prints ?? "", editor: { kind: "combo", options: listOf("prints"), placeholder: "e.g. type B" }, why: "What else prints with its rated current on the part: a curve, a breaking capacity", ...(set(d.prints) ? { from: "here" } : {}) });
    if (d.kind === "contactor") {
      // Its auxiliaries built in (v0.9 E276): only its 3D model reads them; its contacts drawn past them go on a block.
      add({
        id: "builtInAux",
        category: c,
        label: "Built-in auxiliaries",
        value: d.builtInAux ?? "",
        editor: { kind: "choices", options: [opt("", "None"), opt("no", "1 NO"), opt("nc", "1 NC"), opt("nonc", "1 NO + 1 NC")] },
        why: "The auxiliary contacts built into it, as its range and size have them (1 NO is 13 14, 1 NC 21 22): its body in 3D marks these, and any more drawn on the schematic go on a block on its front",
        ...(set(d.builtInAux) ? { from: "here" } : {}),
      });
      // Its added contact block (v0.9 E276, ruled 22 Dec 2026): a setting of the contactor's, its size and its part.
      add({ id: "auxBlockD", category: c, label: "Contact block, proud", value: n(d.auxBlockD), editor: { kind: "number", unit: "mm", min: 1, step: 0.5, placeholder: "34" }, why: "The block on its front for contacts drawn past those built in: how far it stands proud of the contactor, drawn so in 3D and counted in Check's depth test. Empty, 34 mm", ...(set(d.auxBlockD) ? { from: "here" } : {}) });
      add({ id: "auxBlockPart", category: c, label: "Contact block's part", value: d.auxBlockPart ?? "", editor: { kind: "combo", options: listOf("auxBlockPart") }, why: "Its maker's part, so the bill lists the block under the contactor, as it's ordered on its own", ...(set(d.auxBlockPart) ? { from: "here" } : {}) });
    }
    if (usedBlock) add({ id: "used", category: "Used by", label: "What has it", value: "", editor: { kind: "held", wide: true }, why: "What has it: a click goes to it on the drawing" });
    // A pan assembly's make-up (v0.9 E153): its ways, its incomer's place and its bars. Its outer size, typed above,
    // follows these until it's another: each maker's surround is its own.
    if (d.kind === "assembly") {
      c = "Pan assembly";
      const s = d.pan ?? PAN_START;
      const z = panSize(s);
      add({ id: "pan.ways", category: c, label: "Ways", value: String(s.ways), editor: { kind: "number", min: PAN_WAYS[0], max: PAN_WAYS[1], step: 1 }, why: "How many ways: 1 at the top left, 2 at the top right, and so on down, odds on the left and evens on the right. Its rails' length comes from these", from: "here" });
      add({ id: "pan.poles", category: c, label: "Poles a way", value: String(s.poles), editor: { kind: "choices", options: [opt("3", "3: L1, L2, L3"), opt("1", "1")] }, why: "Poles a way: three (L1, L2, L3) on a three-phase board", from: "here" });
      add({ id: "pan.pitch", category: c, label: "Pitch", value: String(s.pitch), editor: { kind: "choices", options: [opt("18", "18 mm"), opt("9", "9 mm")] }, why: "The busbar's pitch, from a pole to the next", from: "here" });
      add({ id: "pan.incomer", category: c, label: "Incomer", value: s.incomer, editor: { kind: "select", options: [opt("switch", "Modular switch disconnector"), opt("block", "Block switch disconnector"), opt("terminals", "Terminal block")] }, why: "What its incomer's place takes: nothing else is placed there", from: "here" });
      add({ id: "pan.incomerPoles", category: c, label: "Incomer's poles", value: String(s.incomerPoles), editor: { kind: "choices", options: [opt("4", "4: with the neutral"), opt("3", "3")] }, why: "How many poles its incomer switches", from: "here" });
      for (const [bars, holes, label] of [["nBars", "nHoles", "Neutral bars"], ["eBars", "eHoles", "Earth bars"]] as const) {
        const barWhy = "How many: one on its left, or one each side; and the holes in each, which give its length";
        add({ id: `pan.${bars}`, category: c, label, value: String(s[bars]), editor: { kind: "choices", options: [opt("0", "None"), opt("1", "1"), opt("2", "2")] }, why: barWhy, from: "here" });
        if (s[bars]) add({ id: `pan.${holes}`, category: c, label: `${label}' holes`, value: String(s[holes]), editor: { kind: "number", min: PAN_HOLES[0], max: PAN_HOLES[1], step: 1 }, why: barWhy, from: "here", indent: true });
      }
      add({ id: "pan.fix", category: c, label: "Fixings in from edges", value: String(s.fix), editor: { kind: "number", unit: "mm", min: 5, max: 100, step: 0.5 }, why: "Its four fixing holes, in from its edges", from: "here" });
      add({ id: "pan.rails", category: c, label: "Its rails", value: `${panRailLength(s)} mm`, editor: { kind: "read" }, why: "Its rails' length, from its ways" });
      add({ id: "pan.needs", category: c, label: "Its parts need", value: `about ${z.w} × ${z.h} mm`, editor: { kind: "read" }, why: "What its ways, its incomer's place and its bars need. Type the maker's own outer size under Size and print" });
      if (d.w !== z.w || d.h !== z.h) add({ id: "pan.size", category: c, label: "Outer size", value: "Size from its parts", editor: { kind: "link", to: "pan.size", act: true }, why: "Its outer size from its ways, its incomer's place and its bars" });
    }
    // What it sets on its part that isn't electrical (v0.8 E291): a block named for its kind, on every kind's page
    // (v0.9 E44: an isolator's handle, every kind's mountings and clearances).
    if (kindSection(d).length) {
      c = kindName(d);
      for (const x of drives.filter((y) => !ELECTRICAL.has(y.field))) add(driveRow(x, c));
      if (d.kind === "lamp")
        // A lamp's colour (v0.8 E264, R46).
        add({ id: "colour", category: c, label: "Colour", value: d.colour ?? "", editor: { kind: "colour", options: swatched(lampColours, "None: each lamp's own") }, why: `Set, every lamp given this device is this colour, its own colour greyed in Draft and kept under it. Empty, each lamp's own stands. ${LAMP_COLOUR_USES}`, ...(set(d.colour) ? { from: "here" } : {}) });
      const door = d.kind === "lamp" || d.kind === "pushbutton" || d.kind === "selector";
      if (door) {
        // Its door cut-out (v0.8 E297): set, every door device given it takes it; empty, each one's own or 22.3 round.
        // Set in its Values window since v0.9 E570: Shape, then Diameter, or Width and Height, shown joined as it's kept.
        const dc = cutoutFields(d.cutout, true);
        add({ id: "cutout", category: c, label: "Door cut-out", value: dc.join(dc.values), editor: { kind: "fields", fields: dc, placeholder: "Not set: each one's own" }, why: "Set, every door device given this device has this cut-out on the door, in details, the label plates export and Check, read only in Panel. Empty, each one's own stands (22.3 round to start)", ...(set(d.cutout) ? { from: "here" } : {}) });
        // Its own legend plate (v0.8 E377): its face its width and height; its words on its face, and no plate made for it.
        add({ id: "ownPlate", category: c, label: "Has its own legend plate", value: d.ownPlate ? "1" : "0", editor: { kind: "tick" }, why: "Ticked: it comes with its own legend plate, its width and height its face. Its words are drawn on its face, nothing is added round it, and no plate is made for it in the export", ...(d.ownPlate ? { from: "here" } : {}) });
        add({ id: "mountingDoor", category: c, label: "Mounting", value: "Door", editor: { kind: "read" }, why: "A lamp, push button or selector is a door device by its part" });
      } else {
        // Its cut-out (v0.9 E5, E6): any part of it through a door or a side takes it; empty, none is set. Only on what can go
        // through (v0.9 E441: not a relay's): plant, an isolator, a socket, a panel switch, any kind, or one offered for a door;
        // one set before on anything else stays, warned.
        const through = !d.kind || ["plant", "isolator", "plugSocket", "panelSwitch"].includes(d.kind) || (d.mounting ?? []).includes("door");
        // Set in its Values window since v0.9 E570, as a door device's is.
        const oc = cutoutFields(d.cutout, false);
        if (through || set(d.cutout)) add({ id: "cutout", category: c, label: "Cut-out", ...(through ? {} : { warn: true, hint: `A ${kindName(d).toLowerCase()} doesn't go through a door or a side: kept from before` }), value: oc.join(oc.values), editor: { kind: "fields", fields: oc, placeholder: "Not set" }, why: "Set, a part of it through a door or a side has this cut-out, drawn inside its face and read by the label plates, the pack and Check; for an isolator, its door handle's. Empty, none: Check says so where it's through a door or a side", ...(set(d.cutout) ? { from: "here" } : {}) });
        // How it can be mounted (v0.9 E3, ticks): placed one of the ways ticked; with more than one, where it's put.
        const mWhy = "DIN rail: placed on a rail, turned on an upright one. Backplate: screwed down where it's put, clear of rails. Door: offered for a door. None ticked: placed as before";
        add({
          id: "mounting",
          category: c,
          label: "Mounting",
          value: (d.mounting ?? []).join(","),
          shown: d.mounting?.length ? d.mounting.map((m) => MOUNTING_NAMES[m]).join(", ") : "none ticked",
          editor: { kind: "collection", rows: MOUNTINGS.map((m) => ({ id: `mount:${m}`, category: c, label: MOUNTING_NAMES[m], value: d.mounting?.includes(m) ? "1" : "0", editor: { kind: "tick" as const }, why: mWhy })) },
          why: mWhy,
          ...(d.mounting?.length ? { from: "here" } : {}),
        });
        // Its clearances (v0.9 E9): until it has its own, the panel's is shown as its (v0.9 E142).
        const cWhy = "Room kept clear above and below it on a layout (a drive's 100 mm, for its air). Check says what's fitted there, an info line. Empty, the panel's own, its Rules of thumb's Room from trunking; 0, none";
        add({ id: "clearAbove", category: c, label: "Clear above", value: n(d.clearAbove), editor: { kind: "number", unit: "mm", min: 0, step: 5, placeholder: String(panelClear) }, why: cWhy, from: d.clearAbove === undefined ? "the panel's Rules of thumb" : "here" });
        add({ id: "clearBelow", category: c, label: "Clear below", value: n(d.clearBelow), editor: { kind: "number", unit: "mm", min: 0, step: 5, placeholder: String(panelClear) }, why: cWhy, from: d.clearBelow === undefined ? "the panel's Rules of thumb" : "here" });
      }
      if (goesThrough(d))
        // How far it stands in front of the door (v0.9 E127): the 3D view's; its depth under Size and print is behind it.
        add({ id: "proud", category: c, label: "Stands proud", value: n(d.proud), editor: { kind: "number", unit: "mm", min: 0.5, step: 0.5, placeholder: String(usualProud(d)) }, why: "How far it stands in front of the door's face, from its sheet: a 22 mm lamp 13 mm. The 3D view draws it so; its depth, under Size and print, is behind the door. Empty, a usual one for its kind", from: d.proud === undefined ? "its kind's usual" : "here" });
      if (d.kind === "plant")
        // What it's drawn as in 3D (v0.9 E195).
        add({ id: "model3d", category: c, label: "3D model", value: d.model3d ?? "", editor: { kind: "select", options: [opt("", "Not set"), ...MODELS_3D.map(([k, name]) => opt(k, name))] }, why: "What the 3D view draws it as, where nothing on the drawing says: not set, by its mark or what it gives, else a box its size. The drawings are the same", ...(set(d.model3d) ? { from: "here" } : {}) });
      if (d.kind === "netEquipment")
        // Network equipment's style (v0.9 E282): a switch, or a converter; the 3D view's only.
        add({ id: "style", category: c, label: "Style", value: d.style ?? "", editor: { kind: "choices", options: [opt("", "Switch"), opt("converter", "Converter")] }, why: "Switch: dark blue, its ports from its data, two abreast. Converter: a dark module its device's width, its terminals green, its lights for its supply, running and each bus, an Ethernet port at its foot where it has one; a narrow one is an expansion module that clips beside one. The 3D view shows which", ...(set(d.style) ? { from: "here" } : {}) });
      if (d.kind === "selector" || d.kind === "isolator" || d.kind === "mcb") {
        // Its style (v0.9 E151, E158; a breaker's since E268): how the 3D view shows it; on the drawings it's as it was.
        const styles = d.kind === "selector" ? [opt("", "22 mm"), opt("cam", "Cam switch")] : d.kind === "mcb" ? [opt("", "Modular"), opt("mccb", "Moulded case")] : [opt("", "Rotary"), opt("modular", "Modular"), opt("block", "Block")];
        const sWhy =
          d.kind === "selector"
            ? "22 mm: a bezel and a knob with a bar grip, its contact blocks behind the door. Cam switch: a square front plate and a lever. The 3D view shows which; its drawing is the same"
            : d.kind === "mcb"
              ? "Modular: on a DIN rail, 18 mm a pole, a toggle a pole. Moulded case: 3 or 4 pole, screwed to the backplate or to a pan and never on a rail, a toggle in the middle of its front and its trip unit under it; made one, it takes a usual size (76 × 130 × 70 mm for 3 poles, 102 wide for 4), typed over as any size. The 3D view shows which; its drawing is the same"
              : "Rotary: worked by its front handle, or a handle on the door. Modular: on a DIN rail, 18 mm a pole, one toggle across its poles. Block: a moulded case to 250 A, 3 or 4 pole, screwed down (Backplate, under Mounting), a red or black lever on its own front; made one, it takes a usual size (140 × 136 × 96 mm, 3 or 4 pole), typed over as any size. Neither of those is worked through the door. The 3D view shows which";
        add({ id: "style", category: c, label: "Style", value: d.style ?? "", editor: { kind: "choices", options: styles }, why: sWhy, ...(set(d.style) ? { from: "here" } : {}) });
        if (d.style === "cam") {
          // Its front plate on the door, apart from its body behind it (v0.9 E93).
          const fWhy = "Its front plate on the door. Empty, the 48 mm size's (v0.9 E378); W × H under Size and print are its body's behind the door, 43 × 43 where they're empty";
          add({ id: "handleW", category: c, label: "Front plate's width", value: n(d.handleW), editor: { kind: "number", unit: "mm", min: 1, step: 0.1, placeholder: "48" }, why: fWhy, ...(set(d.handleW) ? { from: "here" } : {}) });
          add({ id: "handleH", category: c, label: "Front plate's height", value: n(d.handleH), editor: { kind: "number", unit: "mm", min: 1, step: 0.1, placeholder: "48" }, why: fWhy, ...(set(d.handleH) ? { from: "here" } : {}) });
        }
      }
      if (d.kind === "isolator" && d.style === "block")
        // A block's lever (v0.9 E271): red to start, or black.
        add({ id: "handleColours", category: c, label: "Handle colours", value: d.handleColours ?? "", editor: { kind: "choices", options: [opt("", "Red"), opt("black-grey", "Black")] }, why: "Its lever's colour in the 3D view. The drawings are line only", ...(set(d.handleColours) ? { from: "here" } : {}) });
      if (d.kind === "isolator" && !noShaft(d)) {
        // Its door handle (v0.9 E7): rotary, or a lever on its shaft, its arm's length.
        add({ id: "handle", category: c, label: "Handle", value: d.handle ?? "rotary", editor: { kind: "choices", options: [opt("rotary", "Rotary"), opt("lever", "Lever")] }, why: "How it's worked through the door: a rotary grip, or a lever on a shaft, drawn at its length with its swing between off and on, and Check says where its swing crosses another part or a plate", ...(d.handle ? { from: "here" } : {}) });
        // Its handle on the door has a size of its own (v0.9 E93): W × H × D above is its body's, behind the door.
        const hWhy = "Its handle on the door, its front plate's width and height. Its body, behind the door, is W × H × D under Size and print. Empty, a usual handle's";
        add({ id: "handleW", category: c, label: "Handle's width", value: n(d.handleW), editor: { kind: "number", unit: "mm", min: 1, step: 0.1, placeholder: String(usualHandle.w) }, why: hWhy, from: d.handleW === undefined ? "a usual handle's" : "here" });
        add({ id: "handleH", category: c, label: "Handle's height", value: n(d.handleH), editor: { kind: "number", unit: "mm", min: 1, step: 0.1, placeholder: String(usualHandle.h) }, why: hWhy, from: d.handleH === undefined ? "a usual handle's" : "here" });
        // Its colours (v0.9 E98): the 3D view's; the drawings are line only.
        add({ id: "handleColours", category: c, label: "Handle colours", value: d.handleColours ?? "", editor: { kind: "choices", options: [opt("", "Red on yellow"), opt("black-grey", "Black and grey")] }, why: "Its handle's colours in the 3D view: a door isolator's is red on yellow. The drawings are line only", ...(set(d.handleColours) ? { from: "here" } : {}) });
        if (d.handle === "lever") add({ id: "leverLength", category: c, label: "Length", value: n(d.leverLength), editor: { kind: "number", unit: "mm", min: 1, step: 5, placeholder: "e.g. 90" }, why: "From its shaft to its end, mm", ...(set(d.leverLength) ? { from: "here" } : {}) });
      }
      if (d.kind === "selector" || (d.kind === "isolator" && !noShaft(d))) {
        // Its positions' angles (v0.9 E26), as a clock face, each in 7.5° steps from straight up. Unset, the defaults.
        const count = d.kind === "isolator" ? 2 : (d.positions ?? 2);
        const defaults = d.kind === "isolator" ? usualHandleAngles(d) : (SELECTOR_ANGLES[count] ?? SELECTOR_ANGLES[2]!);
        const cur = d.angles?.length === count ? d.angles : defaults;
        const names = d.kind === "isolator" ? ["0", "I"] : Array.from({ length: count }, (_, i) => `Position ${i + 1}`);
        const aWhy = d.handle === "lever" ? "Where its marks are round its plate, degrees from straight up, in 7.5° steps. The lever points away from each: down when it's off, with 0 at the top" : "Where each position points, degrees from straight up, in 7.5° steps: its drawing on the door, its plate's words and Simulate's follow";
        const angleOptions = Array.from({ length: 360 / ANGLE_STEP + 1 }, (_, k) => -180 + k * ANGLE_STEP).map((a) => opt(String(a), `${a > 0 ? "+" : ""}${a}°, ${clockText(a)}`));
        names.forEach((nm, i) => add({ id: `angle:${i}`, category: c, label: `${d.kind === "isolator" ? "Handle's position" : "Angle,"} ${nm}`, value: String(cur[i]), editor: { kind: "select", options: angleOptions }, why: aWhy, from: d.angles ? "here" : "its kind's usual" }));
        if (d.angles) add({ id: "angles.back", category: c, label: "Angles", value: "Back to the usual", editor: { kind: "link", to: "angles.back", act: true }, why: aWhy });
      }
      if (d.kind === "pushbutton") {
        // A lamp in it (v0.9 E156): its voltage and its draw are under Electrical, as a lamp's are.
        add({ id: "illuminated", category: c, label: "Illuminated", value: d.illuminated ? "1" : "0", editor: { kind: "tick" }, why: "It has a lamp in it, with terminals of its own (X1, X2): in Draft, a Lamp on the rung that lights it, its Lit push button this one. One part, with one tag", ...(d.illuminated ? { from: "here" } : {}) });
        if (d.illuminated)
          add({ id: "colour", category: c, label: "Colour", value: d.colour ?? "", editor: { kind: "colour", options: swatched(LAMP_COLOURS.map((x) => ({ code: x.code, label: x.name[0]!.toUpperCase() + x.name.slice(1) })), "Its lamp's own") }, why: "Its lamp's colour, and its head's, shown on the door as PB over its code. Empty, its lamp's own, as drawn", ...(set(d.colour) ? { from: "here" } : {}) });
        // A push button's colour (v0.8 E141): shown on the door layout as PB over its code; not on the schematic.
        else add({ id: "colour", category: c, label: "Colour", value: d.colour ?? "Bk", editor: { kind: "colour", options: swatched(BUTTON_COLOURS) }, why: "Its colour, shown on the door layout as PB over its code. The schematic doesn't show it", from: "here" });
      }
      if (d.kind === "earthBar" || !d.kind)
        // An earth bar's thread (v0.8 E291); its ways are under Electrical. Taken onto the bar by hand.
        add({ id: "thread", category: c, label: "Thread", value: d.thread ?? "", editor: chooser([opt("", "–"), ...EARTH_BAR_THREADS.map((t) => opt(t, t))]), why: "Its thread: the bar on the layout is greyed at this, and Check says where it's otherwise (Take the device's). Empty, the layout's stands", ...(set(d.thread) ? { from: "here" } : {}) });
    }
    if (d.kind === "netEquipment") {
      // Network equipment's kind and interfaces (v0.9 E669): the product's, held here; equipment given it takes them,
      // read only on the network side.
      c = "Interfaces";
      const shown = deviceKind({ ports: d.ports });
      add({
        id: "equipKind",
        category: c,
        label: "Kind",
        value: d.equipKind ?? "",
        editor: { kind: "select", options: [opt("", `As its interfaces say${shown ? `: ${equipmentLabel(shown).toLowerCase()}` : ""}`), ...EQUIPMENT_KINDS.map((k) => opt(k.value, k.label))] },
        why: "The kind of network equipment it is: a switch is offered switches' devices, a converter converters', a patch point patch points'. Not said, as its interfaces say: three or more, all Ethernet or fibre, a switch; any others, a converter",
        ...(set(d.equipKind) ? { from: "here" } : {}),
      });
      add({ id: "ports", category: c, label: "Its interfaces", value: String(d.ports?.length ?? 0), editor: { kind: "held", wide: true }, why: "Its interfaces, a row each: equipment given it takes them, its terminals with them, and they're read only there. Equipment with no device, or one with none here, keeps its own" });
    }
    // What it can do on a network (v0.7 E22): Check reads it for the networks on its ports.
    if (says.comms) {
      c = "Network";
      const cm = d.comms ?? {};
      // The unit load it puts on a bus (v0.9 E668), a decimal as its data sheet gives it: an RS-485 or M-Bus bus counts it.
      add({ id: "unitLoad", category: c, label: "Unit load", value: n(d.unitLoad), editor: { kind: "number", unit: "UL", min: 0.001, step: 0.001, placeholder: "1" }, why: "What it puts on an RS-485 or M-Bus bus, in unit loads (UL), as its data sheet gives it: 0.5, 0.25 and 0.125 let 64, 128 and 256 on one RS-485 segment; a meter of 3 mA is 2 on M-Bus. A bus counts it against what its master takes. Empty, a whole one", ...(set(d.unitLoad) ? { from: "here" } : {}) });
      add({ id: "comms.ethernet", category: c, label: "Ethernet speaks", value: (cm.ethernet ?? []).join(", "), editor: { kind: "combo", options: listOf("ethernet"), placeholder: "e.g. BACnet/IP, Modbus TCP" }, why: "The protocols its Ethernet port speaks, one or more, comma between: Check warns of a LAN on it with another", ...(cm.ethernet?.length ? { from: "here" } : {}) });
      add({ id: "comms.serial", category: c, label: "RS-485 speaks", value: (cm.serial ?? []).join(", "), editor: { kind: "combo", options: listOf("serial"), placeholder: "e.g. BACnet MS/TP, Modbus RTU" }, why: "The protocols its RS-485 port speaks: Check warns of a bus on it with another", ...(cm.serial?.length ? { from: "here" } : {}) });
      // Each shown once what it needs is set (ruled 25 Dec 2026, 08:00: *only presented once the required option is set*), the
      // hierarchy trickling down (06:26): a bus port's size once its RS-485 port speaks something; a BACnet profile and routing
      // once a port speaks BACnet; a BBMD once its Ethernet port speaks BACnet/IP. One set before what it needs stays, in amber.
      const speaksBus = !!cm.serial?.length;
      const speaksIp = (cm.ethernet ?? []).some((x) => /^bacnet\s*\/\s*ip$/i.test(x.trim()));
      const speaksBacnet = speaksIp || [...(cm.ethernet ?? []), ...(cm.serial ?? [])].some((x) => /bacnet/i.test(x));
      const before = (needs: string) => ({ warn: true, hint: `Kept from before: it means something only once ${needs}` });
      if (speaksBus || set(cm.busMax)) add({ id: "comms.busMax", category: c, label: "Bus port takes", value: n(cm.busMax), editor: { kind: "combo", options: listOf("busMax"), placeholder: "–" }, why: "The most devices a bus port takes: Check warns of a bus with more", ...(set(cm.busMax) ? { from: "here" } : {}), ...(speaksBus ? {} : before("its RS-485 port speaks a protocol")) });
      if (speaksBacnet || set(cm.bacnetProfile)) add({ id: "comms.bacnetProfile", category: c, label: "BACnet profile", value: cm.bacnetProfile ?? "", editor: { kind: "combo", options: listOf("bacnetProfile"), placeholder: "e.g. B-BC" }, why: "Its BACnet device profile, typed or picked from BACnet's own", ...(set(cm.bacnetProfile) ? { from: "here" } : {}), ...(speaksBacnet ? {} : before("a port speaks BACnet")) });
      if (speaksIp || cm.bbmd) add({ id: "comms.bbmd", category: c, label: "Can be a BBMD", value: cm.bbmd ? "1" : "0", editor: { kind: "tick" }, why: "It can be its BACnet/IP network's BBMD, handing broadcasts on between subnets", ...(speaksIp ? {} : before("its Ethernet port speaks BACnet/IP")) });
      if (speaksBacnet || cm.router) add({ id: "comms.router", category: c, label: "Can route between networks", value: cm.router ? "1" : "0", editor: { kind: "tick" }, why: "It can route between the BACnet networks on its ports", ...(speaksBacnet ? {} : before("a port speaks BACnet")) });
    }
    // Its Ethernet ports (v0.9 E677 B): which can be bridged into one LAN, a built-in switch, and the mosts a ring and a
    // chain take, as its data sheet gives them; a switch's are all switched.
    {
      const names = deviceLinkNames(d);
      const aSwitch = d.kind === "netEquipment" && deviceKind(d) === "switch";
      if (names.length >= 2 || (d.kind === "netEquipment" && names.length)) {
        c = "Its Ethernet ports";
        if (!aSwitch && names.length >= 2)
          for (const nm of names)
            add({ id: `br:${nm}`, category: c, label: `${nm} can be bridged`, value: !d.bridges || d.bridges.includes(nm) ? "1" : "0", editor: { kind: "tick" }, why: "Ticked, what's plugged into it is switched into the LAN with its link up, as a built-in switch; unticked, it stands alone, so a LAN of its own can leave it but nothing plugged into it joins the LAN. With none said, all can be, as most products' can" });
        add({ id: "ringMost", category: c, label: "Most in an RSTP ring", value: n(d.ringMost), editor: { kind: "number", min: 2, step: 1, placeholder: "not said" }, why: "The most an RSTP ring closed back into it takes, itself among them, as its data sheet gives it: a ring off it, or one it's in, is counted against it", ...(set(d.ringMost) ? { from: "here" } : {}) });
        if (!aSwitch) add({ id: "chainMost", category: c, label: "Most in a daisy chain", value: n(d.chainMost), editor: { kind: "number", min: 2, step: 1, placeholder: "not said" }, why: "The most of it recommended in one daisy chain, plugged one into the next, as its maker gives it: a chain of them is counted against the least any in it says", ...(set(d.chainMost) ? { from: "here" } : {}) });
      }
    }
    if (d.kind === "module" || d.module) {
      // A controller module's outputs (v0.8 E338, E339): held here, they govern every module that's this device (R46).
      c = "Outputs";
      add({ id: "doType", category: c, label: "Digital outputs", value: d.doType ?? "", editor: { kind: "select", options: [opt("", "Not said"), ...OUTPUT_TYPES.map((t) => opt(t.value, t.label))] }, why: "A changeover relay (IN, NO, NC), a relay with NO only, a transistor (DC only), a triac (24 V AC) or a solid-state relay", ...(set(d.doType) ? { from: "here" } : {}) });
      add({ id: "doMaxA", category: c, label: "Max current", value: n(d.doMaxA), editor: { kind: "combo", unit: "A a channel", options: listOf("doMaxA"), placeholder: "–" }, why: "The most each digital output can switch", ...(set(d.doMaxA) ? { from: "here" } : {}) });
      add({ id: "outMaxA", category: c, label: "24 V out", value: n(d.outMaxA), editor: { kind: "number", unit: "A at most", min: 0, step: 0.1, placeholder: "–" }, why: "The most its power output (a 24 V out for field devices) can give", ...(set(d.outMaxA) ? { from: "here" } : {}) });
      // Its digital inputs (v0.9 E61): what it takes, which varies by maker: held, as its own editor.
      // What its digital inputs take varies by maker: set here, every module that's this device takes it.
      for (const r of digitalLines({ wets: d.diWets, reads: d.diReads ?? [] })) add({ ...r, category: "Inputs" });
      // Its commons (v0.9 E330, R46): linked inside or each its own.
      add({ id: "commons", category: "Commons", label: "Its commons", value: d.commons ?? "", editor: { kind: "choices", options: [opt("", "Not said"), opt("linked", "Linked inside"), opt("each", "Each its own")] }, why: "Its shared returns (C, RET, 0 V): joined inside the module, as most datasheets have them, or each a terminal of its own", ...(set(d.commons) ? { from: "here" } : {}) });
    }
    if (uniNames.length || d.channelCaps) {
      // What its universal channels can be (v0.8 E340), and what an analogue input does with a sensor (E341).
      c = "Universal channels";
      if (uniNames.length) add({ id: "caps.for", category: c, label: "Set for", value: capsFor, editor: { kind: "select", options: [opt("", "All its universal channels"), ...uniNames.map((x) => opt(x, `${x}${d.channelCaps?.by?.[x] ? " (its own)" : ""}`))] }, why: "What the ticks below are set for: all its universal channels, or one apart" });
      add({ id: "caps.di", category: c, label: "Digital input", value: capsShown.di ? "1" : "0", editor: { kind: "tick" }, why: "It can read a contact, open or closed" });
      add({ id: "caps.do", category: c, label: "Digital output", value: capsShown.do ? "1" : "0", editor: { kind: "tick" }, why: "It can switch something on and off" });
      add({
        id: "caps.ai",
        category: c,
        label: "Analogue input",
        why: "It can read a value: what carries it is ticked under this, for the points it's offered to and for Check",
        value: capsShown.ai.join(","),
        shown: capsShown.ai.length ? capsShown.ai.join(", ") : "none",
        editor: {
          kind: "collection",
          rows: [
            ...READ_SIGNALS.map((x) => ({ id: `caps.ai:${x}`, category: c, label: x, value: capsShown.ai.includes(x) ? "1" : "0", editor: { kind: "tick" as const }, why: `It reads a value carried as a ${x.toLowerCase()}` })),
            { id: "caps.loop", category: c, label: "Powers a 4–20 mA loop", value: capsShown.loop ? "1" : "0", editor: { kind: "tick" as const }, why: "It puts out 24 V to power a 2-wire 4–20 mA transmitter on its loop" + (capsShown.ai.includes("Current") ? "" : ". It takes a current first") },
          ],
        },
      });
      add({ id: "caps.ao", category: c, label: "Analogue output", why: "It can give a value: what carries it is ticked under this, for the points it's offered to and for Check", value: capsShown.ao.join(","), shown: capsShown.ao.length ? capsShown.ao.join(", ") : "none", editor: { kind: "collection", rows: DRIVEN_SIGNALS.map((x) => ({ id: `caps.ao:${x}`, category: c, label: x, value: capsShown.ao.includes(x) ? "1" : "0", editor: { kind: "tick" as const }, why: `It gives a value carried as a ${x.toLowerCase()}` })) } });
      if (capsFor && d.channelCaps?.by?.[capsFor]) add({ id: "caps.same", category: c, label: capsFor, value: "Same as all", editor: { kind: "link", to: "caps.same", act: true }, why: "Its own ticks let go: it can be what the rest can" });
      if (d.channelCaps) add({ id: "caps.clear", category: c, label: "Every channel", value: "Clear: take everything", editor: { kind: "link", to: "caps.clear", act: true }, why: "What each can be forgotten: every universal channel takes any point again" });
    }
    // A plant device's terminals (v0.8 E267): a row each, held as its table; a plant given it takes them in order.
    if (d.kind === "plant") {
      add({ id: "points", category: "Points", label: "", value: "", editor: { kind: "held", wide: true }, why: "What it has for the panel: a row a point, in Equipment's own columns, so cells copied there paste here. Plant given this device takes them" });
      add({ id: "terminals", category: "Terminals", label: "", value: "", editor: { kind: "held", wide: true }, why: "As its data sheet lists them: each one's number and name, the point it's on and what it does there. Typing them in Points makes them here. A common can be on two points: Power, Speed" });
    }
    if (lib) {
      c = "Notes and pictures";
      add({ id: "notes", category: c, label: "Notes", value: lib.notes ?? "", editor: { kind: "notes", placeholder: "e.g. coil 24 V DC, 4 changeover" }, why: "What to know about it, kept with the library's device", ...(set(lib.notes) ? { from: "here" } : {}) });
      add({ id: "pictures", category: c, label: busy === "files" ? "Adding…" : "Pictures", value: String(lib.files.length), editor: { kind: "pictures", items: lib.files.map((f) => ({ id: f.name, name: f.name, src: api.devices.fileUrl(lib.id, f.name) })) }, why: "Pictures of the device: each is made small (1024 px at most) as it's added" });
    }
    return out;
  });

  /** The combos that take a figure: words typed there that aren't one change nothing. */
  const FIGURES = new Set(["takes.v", "takes.to", "takes.dcv", "takes.dcto", "gives.v", "ratingVa", "poles", "ratedA", "comms.busMax", "doMaxA"]);
  /** A row changed in the grid: where it's kept, as each box of the page's did. */
  function change(id: string, value: string) {
    const d = dev;
    if (id.startsWith("has.")) return answer(id, value === "1");
    if (id === "hideNumbers") return save({ hideNumbers: value === "1" || undefined } as never);
    if (id === "diWets" || id === "diReads") {
      try {
        return save({ ...digitalPatch(id, value, d?.diWets) } as never);
      } catch (e) {
        return editor.flash((e as Error).message);
      }
    }
    if (id === "mark") {
      const m = PLANT_MARKS.find((x) => x.label.toLowerCase() === value.trim().toLowerCase());
      return save((!value.trim() ? { mark: undefined, markText: undefined } : m ? { mark: m.value, markText: undefined } : { mark: "other", markText: value.trim().slice(0, MARK_LETTERS) }) as never);
    }
    // Which of its Ethernet ports can be bridged (v0.9 E677 B): all ticked is none said, as most products' are.
    if (id.startsWith("br:") && d) {
      const names = deviceLinkNames(d);
      const now = d.bridges ? names.filter((x) => d.bridges!.includes(x)) : names;
      const nm = id.slice(3);
      const next = value === "1" ? [...new Set([...now, nm])] : now.filter((x) => x !== nm);
      return save({ bridges: names.every((x) => next.includes(x)) ? undefined : names.filter((x) => next.includes(x)) });
    }
    if (!d) return;
    // A figure typed into a combo (*2,5*, *24 V*), as a number box's would be; words that aren't one are left.
    const typed = figureTyped(value);
    if (FIGURES.has(id) && typed === undefined) return;
    const v = typed ?? Number(value);
    if (id.startsWith("drive:")) return changeDrive(id.slice(6), value);
    if (id.startsWith("mount:")) {
      const m = id.slice(6);
      return save({ mounting: MOUNTINGS.filter((x) => (x === m ? value === "1" : !!d.mounting?.includes(x))) });
    }
    if (id.startsWith("angle:")) {
      const i = Number(id.slice(6));
      const count = d.kind === "isolator" ? 2 : (d.positions ?? 2);
      const defaults = d.kind === "isolator" ? usualHandleAngles(d) : (SELECTOR_ANGLES[count] ?? SELECTOR_ANGLES[2]!);
      const next = [...(d.angles?.length === count ? d.angles : defaults)];
      next[i] = v;
      return save({ angles: next.every((a, k) => a === defaults[k]) ? undefined : next });
    }
    if (id.startsWith("caps.ai:")) return tickSignal("ai", id.slice(8), value === "1");
    if (id.startsWith("caps.ao:")) return tickSignal("ao", id.slice(8), value === "1");
    if (id.startsWith("pan.")) {
      const s = d.pan ?? PAN_START;
      const z = panSize(s);
      const key = id.slice(4);
      const patch: Partial<PanSpec> = key === "incomer" ? { incomer: value as PanSpec["incomer"] } : { [key]: v };
      const next = parsePan({ ...s, ...patch });
      return save({ pan: next, ...(d.w === z.w && d.h === z.h ? { w: panSize(next).w, h: panSize(next).h, ...(d.d === z.d ? { d: panSize(next).d } : {}) } : {}) });
    }
    if (id.startsWith("comms.")) {
      const cm = d.comms ?? {};
      const split = (x: string) => x.split(",").map((y) => y.trim()).filter(Boolean);
      const key = id.slice(6);
      const patch: Partial<DeviceComms> =
        key === "ethernet" || key === "serial" ? { [key]: split(value) } : key === "busMax" ? { busMax: Math.floor(v || 0) || undefined } : key === "bbmd" || key === "router" ? { [key]: value === "1" } : { bacnetProfile: value };
      return save({ comms: { ...cm, ...patch } });
    }
    switch (id) {
      case "name":
      case "maker":
      case "part":
        return save({ [id]: value });
      case "takes.v":
        return takesV(v);
      case "takes.to":
        return takesTo(v);
      case "takes.kind":
        return takesKind((value || undefined) as Takes["kind"]);
      case "takes.range":
        return takesRange(value === "1");
      case "takes.sep":
        return takesSeparate(value === "1");
      case "takes.dcv":
        return takesDc(v, d.takes?.dc?.to);
      case "takes.dcto":
        return d.takes?.dc ? takesDc(d.takes.dc.v, v) : undefined;
      case "va":
        return save({ va: v || 0 });
      case "gives.v":
        return editGivesBox({ v });
      case "gives.ac":
        return editGivesBox({ ac: value ? value === "ac" : undefined });
      case "ratingVa":
        return save({ ratingVa: v || 0 });
      case "efficiency":
        return save({ efficiency: v / 100 || 0 });
      case "poles":
        return save({ poles: Math.floor(v || 0) });
      case "ratedA":
        return save({ ratedA: v || 0 });
      case "ways":
        return save({ ways: Math.floor(v || 0) });
      case "w":
      case "h":
        return v > 0 ? save({ [id]: v }) : undefined;
      case "d":
        return save({ d: v || 0 });
      case "prints":
        return save({ prints: value });
      case "builtInAux":
        return save({ builtInAux: (value || undefined) as DeviceEntry["builtInAux"] });
      case "auxBlockD":
        return save({ auxBlockD: v || undefined });
      case "auxBlockPart":
        return save({ auxBlockPart: value.trim() || undefined });
      case "colour":
        return save({ colour: value || undefined });
      case "cutout":
        return save({ cutout: value.trim() || undefined });
      case "ownPlate":
        return save({ ownPlate: value === "1" || undefined });
      case "clearAbove":
      case "clearBelow":
        return save({ [id]: clearOf(value) });
      case "proud":
        return save({ proud: v || undefined });
      case "model3d":
        return save({ model3d: (value || undefined) as DeviceEntry["model3d"] });
      case "style":
        return save({ style: (value || undefined) as DeviceEntry["style"] });
      case "unitLoad": {
        // A decimal as typed (v0.9 E668); empty, a whole one; anything else refused, saying why.
        const t = value.trim();
        if (!t) return save({ unitLoad: undefined });
        const u = Number(t);
        if (!(Number.isFinite(u) && u > 0)) return void refuse(`${t} isn't a unit load: a figure above 0, as its data sheet gives it (0.18, say)`);
        return save({ unitLoad: u === 1 ? undefined : u });
      }
      case "ringMost":
      case "chainMost": {
        const t = value.trim();
        const m = Number(t);
        if (t && !(Number.isInteger(m) && m >= 2)) return void refuse(`${t}: a ring or a chain takes 2 or more`);
        return save({ [id]: t ? m : undefined });
      }
      case "equipKind":
        // Its kind (v0.9 E669): not said, as its interfaces say.
        return save({ equipKind: value === "switch" || value === "converter" || value === "patch" ? value : undefined });
      case "handleW":
      case "handleH":
        return save({ [id]: v || undefined });
      case "handleColours":
        return save({ handleColours: value === "black-grey" ? "black-grey" : undefined });
      case "handle":
        return save({ handle: value === "lever" ? "lever" : undefined });
      case "leverLength":
        return save({ leverLength: v || undefined });
      case "illuminated":
        return save({ illuminated: value === "1" || undefined });
      case "thread":
        return save({ thread: value || undefined });
      case "doType":
        return save({ doType: (value || undefined) as OutputType | undefined });
      case "doMaxA":
        return save({ doMaxA: v || undefined });
      case "outMaxA":
        return save({ outMaxA: v || undefined });
      case "commons":
        return save({ commons: (value || undefined) as "linked" | "each" | undefined });
      case "caps.for":
        capsFor = value;
        return;
      case "caps.di":
        return setCap({ di: value === "1" });
      case "caps.do":
        return setCap({ do: value === "1" });
      case "caps.loop":
        return capsShown.ai.includes("4–20 mA") ? setCap({ loop: value === "1" }) : undefined;
      case "notes":
        return save({ notes: value });
    }
  }
  /** A link row: what it does. */
  function link(to: string) {
    const d = dev;
    if (!d) return;
    if (to === "pan.size") {
      const z = panSize(d.pan ?? PAN_START);
      return save({ w: z.w, h: z.h });
    }
    if (to === "angles.back") return save({ angles: undefined });
    if (to === "caps.same") return sameAsAll();
    if (to === "caps.clear") {
      capsFor = "";
      return save({ channelCaps: undefined });
    }
  }
  /** A library device's picture added or taken off (made small first, v0.8 E14). */
  function picture(_id: string, act: { add: File[] } | { remove: string }) {
    const l = lib;
    if (!l) return;
    if ("add" in act) return void addFiles(l, act.add);
    void run("rmf", async () => deviceLibrary.put(await api.devices.removeFile(l.id, act.remove)));
  }
</script>

{#if headless}
  <!-- Lent to the shared page of several ticked (v0.9 E514): nothing of it drawn. -->
{:else if !row && !dev}
  <p class="hint">Pick a row to see its device here. Tick rows, or a whole group, to give them one with <strong>Set picked to…</strong>. Every device, the project's and the library's, is listed in <strong>Devices…</strong>.</p>
{:else if row && !dev}
  <div class="who">
    <strong>{row.tag}</strong>
    <span class="hint">{row.what}</span>
  </div>
  <p class="none">No device yet.</p>
  <p class="hint">Pick one in its row, or make one with <strong>+ Device</strong>: it suits {row.tag} and is given to it. Until it has one, it's drawn and laid out at its generic size, and draws nothing in Simulate.</p>
{:else if dev}
  {@const chips = deviceChips(has ? { ...dev, has } : dev, dev.kind)}
  <!-- Its page (v0.8 E290): a heading (its kind, its name, one quiet line, its chips, and what's done to it), then its
       settings as the property grid's rows (v0.9 E415, N11), in its categories, the why in the grid's pane. -->
  <div class="dhead">
    <div class="dtitle">
      <div class="dkind">{SUITS.find((k) => k.key === dev.kind)?.label ?? "Anything"}</div>
      <div class="dname">{dev.name}</div>
      <div class="quiet">
        {[dev.maker, dev.part].filter(Boolean).join(" · ") || "No maker or part number"} · {where ?? (lib ? "in the library" : `in this project, ${usedBy(users)}`)} ·
        <span title="Its serial: how this device and its twin in the library (or in a project) are matched, never by name">serial {dev.serial}</span>
      </div>
      <div class="chips">
        {#each chips as c (c.key)}<span class="chip" class:unset={c.unset}>{c.label} <b>{c.text}</b></span>{/each}
        {#if !has || has.panel}<span class="chip">Size <b>{dev.w} × {dev.h} × {dev.d} mm</b></span>{/if}
      </div>
    </div>
    {#if actions}<div class="acts">{@render actions()}</div>{/if}
  </div>
  {#if error}<p class="error">{error}</p>{/if}
  {#key (lib ? "lib:" : "") + dev.id}
    <div class="devgrid" bind:this={page}>
      <PropGrid rows={shownRows} notes={catNotes} onchange={change} onlink={link} onpicture={picture} held={heldEditor} label="Device" />
    </div>
    {#if !lib && editor.project.useDeviceLibrary !== false}
      <p class="hint foot">Notes and pictures are kept with its library device: the Library tab.</p>
    {/if}
  {/key}
{/if}

<!-- The editors no simple one can be (v0.9 E415), held in their rows: what it suits, under its headings; what has it;
     a module's digital inputs; a plant device's terminals; a selector's positions table. -->
{#snippet heldEditor(r: GridRow)}
  {#if r.id === "kind" && dev}
    <!-- Plant first, after Anything (v0.9 E303); the rest under their headings, alphabetical (v0.9 E45). -->
    <select class="hsel" value={dev.kind} aria-label="Suits" onchange={(e) => save({ kind: e.currentTarget.value })}>
      <option value="">Anything</option>
      {#each suitsFirst() as k (k.key)}<option value={k.key}>{k.label}</option>{/each}
      {#each suitsGrouped() as g (g.group)}<optgroup label={g.group}>{#each g.kinds as k (k.key)}<option value={k.key}>{k.label}</option>{/each}</optgroup>{/each}
    </select>
  {:else if r.id === "used"}
    {@render usedBlock?.()}
  {:else if r.id === "ports" && dev}
    <!-- Network equipment's interfaces (v0.9 E669): held here, taken by equipment given it. -->
    <DeviceInterfaces ports={dev.ports ?? []} switchOnly={dev.equipKind === "switch"} passive={deviceKind(dev) === "patch"} upstream={deviceKind(dev) === "converter"} onset={(list) => save({ ports: list.length ? list : undefined })} onerror={(m) => (lib ? (error = m) : editor.flash(m))} />
  {:else if (r.id === "points" || r.id === "terminals") && dev}
    <div class="flush"><DevicePoints {editor} {dev} part={r.id} onset={setPoints} /></div>
  {:else if r.id === "drive:made" && dev}
    <!-- A selector's positions table on its device (v0.8 E363): a row a pole on it, a click makes or breaks it; the
         empty row below adds a pole. Empty, what Draft sets stands. -->
    {@const v = (dev as unknown as Record<string, unknown>).made}
    {@const pos = (dev.positions === 3 ? "3" : dev.positions === 4 ? "4" : "2") as "2" | "3" | "4"}
    {@const order = pos === "3" ? [1, 0, 2] : pos === "4" ? [0, 1, 2, 3] : [0, 1]}
    {@const table = typeof v === "string" && v ? v.split(";").map((x) => x.split(",").filter(Boolean).map(Number)) : []}
    {@const put = (rows: number[][]) => save({ made: rows.filter((r) => r.length).map((r) => [...r].sort((x, y) => x - y).join(",")).join(";") || undefined })}
    <div class="made">
      <PositionsGrid
        heads={order.map((i) => ({ pos: i, code: positionCode(pos, i), name: "" }))}
        rows={[...table, []].map((made, k) => ({ label: k < table.length ? `/${k + 1}` : "+", made, toggle: (i: number) => { const next = table.map((r) => [...r]); if (k >= next.length) next.push([]); next[k] = made.includes(i) ? made.filter((x) => x !== i) : [...made, i]; put(next); } }))}
      />
      {#if table.length}<button class="link" onclick={() => save({ made: undefined })}>Clear</button>{/if}
    </div>
  {/if}
{/snippet}

<style>
  /* Its points and terminals, edge to edge under their headings. */
  .flush {
    margin: -4px -8px -6px -18px;
  }
  /* Its page (v0.8 E290): a heading, then the property grid (v0.9 E415). */
  .dhead {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: flex-start;
    margin-bottom: 10px;
  }
  .dtitle {
    flex: 1 1 240px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .dkind {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--accent);
  }
  .dname {
    font-size: 18px;
    font-weight: 600;
    color: var(--text);
    overflow-wrap: anywhere;
  }
  .quiet {
    font-size: 12px;
    color: var(--text-3);
  }
  .acts {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    justify-content: flex-end;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-top: 3px;
  }
  .chip {
    font-size: 11px;
    color: var(--text-3);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 0 7px;
    line-height: 18px;
    white-space: nowrap;
  }
  .chip b {
    font-weight: 500;
    color: var(--text);
  }
  .chip.unset {
    border-color: var(--warn);
  }
  .chip.unset b {
    color: var(--warn);
  }
  /* The grid (v0.9 E415): a height of its own, so its why pane stays in sight under its rows. */
  .devgrid {
    flex: 1 1 auto;
    height: min(64vh, 720px);
    min-height: 320px;
    border: 1px solid var(--line);
    border-radius: 4px;
    overflow: hidden;
  }
  .foot {
    margin-top: 8px;
  }
  /* A held editor as the grid's own (v0.9 E415; ruled 06:46, WPF's): plain until hovered or edited, its value's width. */
  .hsel {
    flex: 1;
    min-width: 0;
    height: 22px;
    padding: 0 4px;
    font-size: 12px;
    border: 1px solid transparent;
    border-radius: 3px;
    background: transparent;
  }
  :global(.row:hover) .hsel {
    border-color: var(--line-strong);
  }
  .hsel:focus {
    border-color: var(--accent);
    background: var(--field);
    outline: none;
  }
  .made {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    width: 100%;
  }
  .x {
    border: none;
    background: none;
    color: var(--error);
    cursor: pointer;
    padding: 2px 6px;
  }
  .link {
    border: 0;
    background: none;
    padding: 0;
    color: var(--accent);
    font-size: 12px;
    cursor: pointer;
  }
  .who {
    display: flex;
    flex-direction: column;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
  .none {
    margin: 0;
    color: var(--error);
  }
  .error {
    color: var(--error);
    font-size: 12px;
    margin: 0 0 6px;
  }
</style>
