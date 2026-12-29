<script lang="ts">
  import { Opened } from "../opened.svelte";
  import { tick as settle, untrack } from "svelte";
  /**
   * *Devices…* (v0.8 E114, docs/design-device-management.md): one window, two tabs. *Project* lists the
   * project's devices, *Library* the shared library's, on the one parent list (v0.9 E415, E383): a row a device,
   * grouped by what it suits, with a search, its filters as chips with counts, a kind drop-down and *Sort by*, a device
   * a line under its columns' names where the list is wide enough (v0.9 E428: no *Compact* toggle). Picking a row opens the device's page, as the property grid's rows, where
   * it's edited in the place it lives. A device and its twin on the other side (the same serial) are brought
   * together only by hand: each sync shows its rundown first (`RundownDialog`).
   *
   * The library is read when this window opens, never before: a project opens with its own devices.
   */
  import { SUITS, deviceCategory, suitsGrouped, suitsFirst } from "../../core/ga";
  import { deviceRows, rowDevices, rowsUsing } from "../../core/devicerows";
  import { deviceKeyOf, newDevice as newDeviceOf, plainDevice } from "../newdevice";
  import { viewsOf } from "../../core/modules";
  import { KIND_COL_MAX, deviceCell, deviceDiff, deviceFields, kindColumns, nextName, sizeText, type DeviceEntry, type ProjectDevice } from "../../core/devices";
  import { deviceChips } from "../../core/drives";
  import { leftSaid, markOf } from "../checkdots";
  import { held } from "../keys";
  import { revealPicked } from "../listkeys";
  import { duplicateProjectDevice, removeProjectDevice, useLibraryDevice } from "../../core/ops";
  import { api } from "../api";
  import { deviceLibrary } from "../devices.svelte";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";
  import RundownDialog, { type SyncStep } from "./RundownDialog.svelte";
  import DeviceProps from "./DeviceProps.svelte";
  import DevicesMany from "./DevicesMany.svelte";
  import DesignList, { type ListGroup, type ListRow } from "./DesignList.svelte";

  let { editor, onclose, inline = false }: { editor: Editor; onclose: () => void; inline?: boolean } = $props();
  /** Its window, folded to its bar when what uses a device is gone to on the drawing (v0.9 E527). */
  let win: { fold: () => void; focusIt: () => void } | undefined = $state();
  // Opened, it takes the keyboard from the button that asked (v0.9 E513: Properties' *Go to device ↗* kept it, so Esc
  // closed the window and Enter pressed the button again, opening it on the device still picked).
  $effect(() => {
    if (!inline && win) void settle().then(() => win?.focusIt());
  });
  const goTo = (id: string) => (editor.goTo(id), win?.fold());

  const useLib = $derived(editor.project.useDeviceLibrary !== false);
  let tab: "project" | "library" = $state("project");
  // The library is read now, fresh (another project may have changed it), and only now.
  $effect(() => {
    if (useLib) void deviceLibrary.load(true);
  });
  $effect(() => {
    if (!useLib && tab === "library") tab = "project";
  });

  type Status = "same" | "differs" | "missing" | "";
  interface Line {
    id: string;
    serial: string;
    name: string;
    maker: string;
    part: string;
    kind: string;
    kindLabel: string;
    /** The device itself, for its values by kind (v0.8 E125). */
    dev: Partial<ProjectDevice>;
    size: string;
    used: number | null;
    /** Where it's used, by tag, listed on hovering *Used* (v0.8 E125). */
    tags: string[];
    status: Status;
  }
  /** A category's name (v0.9 E141): the terminals' *Terminals*, any other its kind's. */
  const categoryLabel = (k: string) => (k === "terminal" ? "Terminals" : kindLabel(k));
  const kindLabel = (k: string) => SUITS.find((x) => x.key === k)?.label ?? "Anything";
  const usedBy = $derived.by(() => {
    const m = new Map<string, number>();
    for (const r of deviceRows(editor.project)) for (const id of rowDevices(r)) m.set(id, (m.get(id) ?? 0) + 1);
    return m;
  });
  /** Each device's tags, for hovering *Used* (v0.8 E125). */
  const tagsBy = $derived.by(() => {
    const m = new Map<string, string[]>();
    for (const r of deviceRows(editor.project)) for (const id of rowDevices(r)) m.set(id, [...(m.get(id) ?? []), r.tag]);
    return m;
  });
  const projectDevices = $derived(editor.project.devices ?? []);
  const libReady = $derived(useLib && deviceLibrary.loaded);
  /** Same, Differs, or not on the other side: worked out only while this window is open (ruled 5 Dec 2026). */
  function status(a: object, b: object | undefined): Status {
    if (!libReady) return "";
    if (!b) return "missing";
    return deviceDiff(a, b).length ? "differs" : "same";
  }
  const twinInProject = (e: DeviceEntry) => projectDevices.find((d) => d.serial === e.serial);
  const lines = $derived.by((): Line[] => {
    if (tab === "project")
      return projectDevices.map((d) => ({ id: d.id, serial: d.serial, name: d.name, maker: d.maker, part: d.part, kind: d.kind, kindLabel: kindLabel(d.kind), dev: d, size: sizeText(d), used: usedBy.get(d.id) ?? 0, tags: tagsBy.get(d.id) ?? [], status: useLib ? status(d, deviceLibrary.bySerial(d.serial)) : "" }));
    return deviceLibrary.list.map((e) => {
      const twin = twinInProject(e);
      return { id: e.id, serial: e.serial, name: e.name, maker: e.maker, part: e.part, kind: e.kind, kindLabel: kindLabel(e.kind), dev: e, size: sizeText(e), used: twin ? (usedBy.get(twin.id) ?? 0) : null, tags: twin ? (tagsBy.get(twin.id) ?? []) : [], status: status(e, twin) };
    });
  });
  const statusText = (s: Status) => (s === "same" ? "Same" : s === "differs" ? "Differs" : s === "missing" ? (tab === "project" ? "Not in the library" : "Not in this project") : "");

  // --- Finding and sorting -----------------------------------------------------------------------------
  let q = $state("");
  let kindPick = $state("*");
  let filter = $state("");
  // No *Sort by* (v0.9 E470, ruled 15:43, narrowing P17): it sorted within each folded kind alone. Its kinds are in
  // alphabetical order, each kind's devices by name.
  $effect(() => {
    void tab;
    filter = "";
    kindPick = "*";
  });
  const FILTERS = $derived(
    tab === "project"
      ? [
          // Their names short so the six fit one line, each with its count (v0.9 E592, ruled B: R40), what each shows on hover.
          { v: "used", label: "Used", title: "Used by something in the project" },
          { v: "unused", label: "Not used", title: "Used by nothing in the project" },
          { v: "warn", label: "Warning", title: "With Check's mark: something its kind reads is left unset" },
          { v: "unset", label: "Not set", title: "Something its kind says left unset: a draw, a rating, AC or DC" },
          ...(libReady ? [{ v: "differs", label: "Differs", title: "Differs from the library's" }] : []),
        ]
      : [
          { v: "in", label: "In this project" },
          { v: "out", label: "Not in this project" },
          { v: "unset", label: "Not set", title: "Something its kind says left unset: a draw, a rating, AC or DC" },
          { v: "differs", label: "Differs", title: "Differs from this project's" },
        ],
  );
  const passesWith = (l: Line, f: string) =>
    !f ||
    (f === "used" && !!l.used) ||
    (f === "unused" && !l.used) ||
    (f === "differs" && l.status === "differs") ||
    (f === "in" && (l.status === "same" || l.status === "differs")) ||
    (f === "out" && l.status === "missing") ||
    // A device whose row has Check's mark (v0.9 E470): what its kind reads left unset.
    (f === "warn" && unsetOf(l).length > 0) ||
    // Something its kind says left unset (v0.8 E266): a draw, a rating, AC or DC.
    (f === "unset" && kindColumns(l.kind, [l.dev]).some((c) => deviceCell(l.dev, c, l.kind).unset));
  const passes = (l: Line) => passesWith(l, filter);
  const shown = $derived.by(() => {
    const t = q.trim().toLowerCase();
    // Each kind's devices by name, numbers as numbers (v0.9 E470).
    const cmp = (a: Line, b: Line) => a.name.localeCompare(b.name, undefined, { numeric: true });
    // A jumper is found by *bridge* and *link* too (v0.9 E75), as others call it.
    const says = (l: Line) => kindColumns(l.kind, [l.dev]).map((c) => deviceCell(l.dev, c, l.kind).text);
    // Opened on some devices (v0.8 E164, the draws not set): those first, on the Project tab.
    const first = tab === "project" ? editor.devicesFirst : [];
    const firstCmp = (a: Line, b: Line) => Number(first.includes(b.id)) - Number(first.includes(a.id)) || cmp(a, b);
    return lines.filter((l) => (kindPick === "*" || deviceCategory(l.kind) === kindPick) && passes(l) && (!t || [l.name, l.maker, l.part, l.kindLabel, l.kind === "jumper" ? "bridge link" : "", ...says(l), l.size, statusText(l.status), l.serial].join(" ").toLowerCase().includes(t))).sort(firstCmp);
  });
  /**
   * Its heads sort it (v0.9 E506, turning round E470's *no Sort by*, P17): *Name*, *Description*, *Used by* or *Check*, up,
   * then down, then by name again, within each kind; the kinds stay in alphabetical order.
   */
  let headSort: { col: number; dir: 1 | -1 } | null = $state(null);
  const cycleHead = (col: number) => (headSort = headSort?.col !== col ? { col, dir: 1 } : headSort.dir === 1 ? { col, dir: -1 } : null);
  function byHead(ls: Line[]): Line[] {
    const h = headSort;
    if (!h) return ls;
    const key = (l: Line): string | number => (h.col === 0 ? l.name : h.col === 1 ? [l.maker, l.part].filter(Boolean).join(" ") : h.col === 2 ? (l.used ?? -1) : unsetOf(l).length);
    return [...ls].sort((a, b) => {
      const x = key(a);
      const y = key(b);
      const n = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true });
      return h.dir * n || a.name.localeCompare(b.name, undefined, { numeric: true });
    });
  }
  /** Grouped by what they suit, the kinds in alphabetical order (v0.9 E469, ruled 16:56; E470), *Anything* last. */
  const groups = $derived.by(() => {
    const of = (l: Line) => deviceCategory(l.kind);
    // A group with a device listed first (v0.8 E164) comes first.
    const lead = (k: string) => Number(shown.some((l) => of(l) === k && tab === "project" && editor.devicesFirst.includes(l.id)));
    const keys = [...new Set(shown.map(of))].sort((a, b) => lead(b) - lead(a) || Number(a === "") - Number(b === "") || categoryLabel(a).localeCompare(categoryLabel(b)));
    return keys.map((k) => {
      const ls = byHead(shown.filter((l) => of(l) === k));
      // Its kind's columns (v0.8 E125), named in its heading; any other kind, every one its devices have set.
      return { key: k, label: categoryLabel(k), lines: ls, cols: kindColumns(k, ls.map((l) => l.dev)) };
    });
  });
  /**
   * The groups as the parent list shows them (v0.9 E415, E383): a row's name bold; what it is under it, its maker and part
   * then its kind's figures (once chips, v0.8 E290); how many use it; and Check's mark, a count of the figures its kind
   * reads that aren't set, amber, as its chips were. Same or Differs, beside its name.
   */
  const unsetOf = (l: Line) => deviceChips(l.dev, l.kind).filter((c) => c.unset);
  const listGroups = $derived<ListGroup[]>(
    groups.map((g) => ({
      key: g.key,
      tickable: true,
      tickTitle: "Tick every device in the group",
      rows: g.lines.map((l) => {
        // Under *Terminals*, which terminal it is comes first (v0.9 E141).
        const sub = [g.key === "terminal" ? (l.kind === "terminal" ? "Feed-through" : l.kindLabel) : "", l.maker, l.part].filter(Boolean);
        const what = [...sub, ...deviceChips(l.dev, l.kind).map((c) => (c.text ? `${c.label} ${c.text}` : c.label))].join(" · ");
        const unset = unsetOf(l);
        return {
          key: l.id,
          tag: l.name,
          ...(useLib && (l.status === "same" || l.status === "differs") ? { note: { text: ` · ${statusText(l.status).toLowerCase()}`, title: l.status === "same" ? (tab === "project" ? "The same as the library's" : "The same as this project's") : tab === "project" ? "Differs from the library's: Sync to the library… shows each field" : "Differs from this project's: Sync to this project… shows each field" } } : {}),
          what,
          whatTitle: what,
          mark: markOf(unset.length, unset.length ? [leftSaid(unset.map((c) => c.label), l.name)] : []),
          picked: picked === l.id,
          ticked: ticks.includes(l.id),
          tickable: true,
        };
      }),
    })),
  );
  /**
   * Its filters as chips, each with how many it shows (v0.9 E415, P2): of the tab's devices of the kind picked, so the
   * kind narrows what's under it (the hierarchy trickling down, ruled 06:26).
   */
  const ofKind = $derived(lines.filter((l) => kindPick === "*" || deviceCategory(l.kind) === kindPick));
  // Its chips a row of their own under the search, its kind and its fold button (mock-up 08; v0.9 E592), on one line.
  const chips = $derived([{ key: "", label: `All ${ofKind.length}`, br: true }, ...FILTERS.map((f) => ({ key: f.v, label: `${f.label} ${ofKind.filter((l) => passesWith(l, f.v)).length}`, ...("title" in f && f.title ? { title: f.title } : {}) }))]);
  const kindsHere = $derived([...new Set(lines.map((l) => deviceCategory(l.kind)))].sort((a, b) => categoryLabel(a).localeCompare(categoryLabel(b))));
  /** Its kinds opened (v0.9 E469, P24): every kind folded when the window opens, as it was asked to stay. */
  const open = new Opened();

  // --- Picking and ticking ----------------------------------------------------------------------------
  let ticks: string[] = $state([]);
  $effect(() => {
    void tab;
    ticks = [];
  });
  $effect(() => {
    const ids = new Set(lines.map((l) => l.id));
    if (ticks.some((t) => !ids.has(t))) ticks = ticks.filter((t) => ids.has(t));
  });
  const picked = $derived(tab === "project" ? editor.devicePick.device : editor.devicePick.libDevice);
  // The picked row is scrolled into view (v0.8 E162), whether it was picked here or from outside (*Devices →*,
  // *Go to device*): its group unfolded if it was folded away, then the row brought into the table's view.
  // A project device picked from outside opens the Project tab on it.
  $effect(() => {
    if (editor.devicePick.device && untrack(() => tab) === "library") tab = "project";
    // A library device asked for from outside (v0.9 E525: Parts' ↗) opens the Library tab on it.
    if (editor.devicePick.libDevice && untrack(() => tab) === "project") tab = "library";
  });
  $effect(() => {
    const id = picked;
    if (!id) return;
    const g = untrack(() => groups.find((x) => x.lines.some((l) => l.id === id)));
    if (g && untrack(() => open.folded(g.key))) untrack(() => open.open(g.key));
    void settle().then(() => revealPicked(scrollBox));
  });
  let scrollBox: HTMLElement | undefined = $state();
  function pick(id: string) {
    editor.devicePick = tab === "project" ? { device: id } : { libDevice: id };
  }
  const tick = (id: string, on: boolean) => (ticks = on ? [...new Set([...ticks, id])] : ticks.filter((t) => t !== id));
  /** A group's box, or the column head's over every row shown (v0.9 E325): those rows ticked, or let go. */
  const tickKeys = (keys: string[], on: boolean) => (ticks = on ? [...new Set([...ticks, ...keys])] : ticks.filter((t) => !keys.includes(t)));
  /**
   * A row clicked (P18, v0.9 E415 on the parent list): **a plain click picks it alone and lets the ticks go** (v0.9 E515:
   * it left them, so several stayed ticked and the shared page stayed up); with Ctrl, ticked or unticked, the picked one
   * ticked with it where nothing was yet, as a grid's rows take a Ctrl+click; with Shift, the range from the last one
   * ticked, along the rows as they're shown. A row's own box ticks it and lets nothing go.
   */
  let anchor = "";
  const shownIds = $derived(groups.filter((g) => !open.folded(g.key)).flatMap((g) => g.lines.map((l) => l.id)));
  function rowClicked(e: MouseEvent, r: ListRow) {
    if (held(e, "list-tick")) {
      if (!ticks.length && picked && picked !== r.key && lines.some((l) => l.id === picked)) ticks = [picked];
      tick(r.key, !ticks.includes(r.key));
      anchor = r.key;
      return;
    }
    if (held(e, "list-range")) {
      const from = shownIds.indexOf(anchor || picked || r.key);
      const to = shownIds.indexOf(r.key);
      if (from >= 0 && to >= 0) ticks = [...new Set([...ticks, ...shownIds.slice(Math.min(from, to), Math.max(from, to) + 1)])];
      return;
    }
    ticks = [];
    pick(r.key);
    anchor = r.key;
  }
  /**
   * Several ticked (v0.9 E514): their shared page in place of one device's, in the list's order as it's shown, each with
   * its kind; and what uses each in this project (a library device's, its twin's).
   */
  const ticked = $derived(ticks.length > 1 ? [...shownIds, ...lines.map((l) => l.id).filter((id) => !shownIds.includes(id))].filter((id) => ticks.includes(id)).flatMap((id) => { const l = lines.find((x) => x.id === id); return l ? [{ id, name: l.name, kind: l.kind ?? "" }] : []; }) : []);
  const usersOf = (id: string) => {
    const pid = tab === "project" ? id : twinInProject(libDevice(id) ?? ({} as DeviceEntry))?.id;
    return pid ? rowsUsing(deviceRows(editor.project), pid) : [];
  };
  /** What a button acts on: the ticked rows, or the picked one. */
  const targets = $derived(ticks.length ? lines.filter((l) => ticks.includes(l.id)) : lines.filter((l) => l.id === picked));
  const withTwin = $derived(targets.filter((l) => l.status === "same" || l.status === "differs"));
  const differing = $derived(targets.filter((l) => l.status === "differs"));
  const alone = $derived(targets.filter((l) => l.status === "missing"));

  // --- Doing ------------------------------------------------------------------------------------------
  let busy = $state(false);
  let error = $state("");
  async function run(fn: () => Promise<void> | void) {
    busy = true;
    error = "";
    try {
      await fn();
    } catch (e) {
      error = (e as Error).message;
    } finally {
      busy = false;
    }
  }
  const libDevice = (id: string) => deviceLibrary.get(id);
  const projDevice = (id: string) => projectDevices.find((d) => d.id === id);

  function partPicked(): string | null {
    const el = editor.mode === "draft" && editor.selectedElements.length === 1 ? editor.selectedElements[0] : undefined;
    const key = editor.mode === "design" ? (editor.designPick.row ?? null) : el ? deviceKeyOf(editor.project, el) : null;
    return key && !deviceRows(editor.project).find((r) => r.key === key)?.device ? key : null;
  }
  // A part picked on the sheet shows its device here (v0.9 E225), so the two work side by side.
  const partDevice = $derived.by(() => {
    const el = editor.mode === "draft" && editor.selectedElements.length === 1 ? editor.selectedElements[0] : undefined;
    return el ? (el.device ?? (el.symbol === "plant-view" ? editor.project.plant.find((x) => x.id === el.params.plant)?.device : undefined)) : undefined;
  });
  $effect(() => {
    const id = partDevice;
    if (id && untrack(() => editor.devicePick.device) !== id) editor.devicePick = { device: id };
  });

  function addDevice() {
    if (tab === "project") {
      // From the part picked on the sheet, or in Design's Parts, where it has none yet (v0.9 E225), and given to it.
      const key = partPicked();
      if (key) newDeviceOf(editor, [key]);
      else plainDevice(editor);
      return;
    }
    void run(async () => {
      const e = await api.devices.add({ name: newName("New device", deviceLibrary.list.map((d) => d.name)), w: 18, h: 90 });
      deviceLibrary.put(e);
      pick(e.id);
    });
  }
  /** *New device*, or *New device (2)* where that's taken. */
  const newName = (n: string, names: string[]) => (names.includes(n) ? nextName(n, names) : n);
  function duplicate() {
    const list = targets;
    if (tab === "project") {
      let last = "";
      if (editor.apply((p) => list.forEach((l) => (last = duplicateProjectDevice(p, l.id).id)))) pick(last);
      return;
    }
    void run(async () => {
      for (const l of list) {
        const e = libDevice(l.id);
        if (!e) continue;
        const copy = await api.devices.add({ ...deviceFields(e), notes: e.notes, name: nextName(e.name, deviceLibrary.list.map((d) => d.name)) });
        deviceLibrary.put(copy);
        pick(copy.id);
      }
    });
  }
  function remove() {
    const list = targets;
    if (!list.length) return;
    if (tab === "project") {
      // Refused while it's used, naming what has it (v0.8 E266): its parts are given another device or none by hand first.
      const used = list.filter((l) => l.used);
      if (used.length) {
        const tags = used.flatMap((l) => l.tags);
        const say = tags.length <= 4 ? tags.join(", ") : `${tags.slice(0, 3).join(", ")} and ${tags.length - 3} more`;
        editor.flash(`${used.length === 1 ? used[0]!.name : `${used.length} of them`} ${used.length === 1 ? "is" : "are"} used by ${say}: give ${tags.length === 1 ? "it" : "them"} another device or none first, then delete it`, undefined, { tone: "warning", heading: "Not deleted" });
        return;
      }
      if (editor.apply((p) => list.forEach((l) => removeProjectDevice(p, l.id)))) editor.devicePick = {};
      return;
    }
    const what = list.length === 1 ? `“${list[0]!.name}”` : `${list.length} devices`;
    if (!confirm(`Delete ${what} from the shared library, with ${list.length === 1 ? "its" : "their"} pictures? Projects that have ${list.length === 1 ? "it" : "them"} keep their own.`)) return;
    void run(async () => {
      for (const l of list) {
        await api.devices.remove(l.id);
        deviceLibrary.drop(l.id);
      }
      editor.devicePick = {};
    });
  }
  /**
   * *Used by* (v0.8 E266): what has the picked device, each a link to its part or plant on the drawing (a plant's first
   * view, a strip's first terminal, an earth bar on its layout).
   */
  const usedRows = $derived.by(() => {
    const id = tab === "project" ? picked : picked ? twinInProject(libDevice(picked) ?? ({} as DeviceEntry))?.id : undefined;
    return id ? rowsUsing(deviceRows(editor.project), id) : [];
  });
  function targetOf(key: string): string | undefined {
    const [kind, ...rest] = key.split(":");
    const id = rest.join(":");
    if (kind === "el" || kind === "ebar" || kind === "asm") return id;
    if (kind === "plant") return viewsOf(editor.project, id)[0]?.el.id;
    return undefined;
  }
  /** *To library*: a project device the library hasn't, sent with its serial. */
  function toLibrary() {
    const list = alone;
    void run(async () => {
      for (const l of list) {
        const d = projDevice(l.id);
        if (d) deviceLibrary.put(await api.devices.add({ ...deviceFields(d), serial: d.serial }));
      }
      editor.flash(`${list.length === 1 ? list[0]!.name : `${list.length} devices`} put in the library`);
    });
  }
  /** *Use in this project*: a library device the project hasn't comes in with its serial; one it has offers its rundown. */
  function useHere() {
    const fresh = alone;
    const have = withTwin.filter((l) => l.status === "differs");
    if (fresh.length) {
      let last = "";
      editor.apply((p) => fresh.forEach((l) => (last = useLibraryDevice(p, libDevice(l.id)!).id)));
      if (!have.length && last) editor.flash(`${fresh.length === 1 ? fresh[0]!.name : `${fresh.length} devices`} brought into this project`);
    }
    if (have.length) steps = have.map((l) => ({ dir: "toProject", lib: l.id, project: twinInProject(libDevice(l.id)!)!.id }));
  }
  function syncToLibrary() {
    steps = differing.map((l) => ({ dir: "toLibrary", project: l.id, lib: deviceLibrary.bySerial(l.serial)!.id }));
  }
  function syncToProject() {
    steps = differing.map((l) => ({ dir: "toProject", lib: l.id, project: twinInProject(libDevice(l.id)!)!.id }));
  }
  /** Where the picked device is kept, as its page's quiet line says it (v0.8 E290). */
  const whereText = $derived.by(() => {
    const l = lines.find((x) => x.id === picked);
    if (!l) return "";
    if (tab === "project") return !useLib ? "in this project" : l.status === "missing" ? "in this project, not in the library" : l.status === "differs" ? "in this project, differs from the library" : l.status === "same" ? "in this project and the library" : "in this project";
    return l.status === "missing" ? "in the library, not in this project" : l.status === "differs" ? "in the library, differs from this project's" : "in the library and this project";
  });
  let steps: SyncStep[] = $state([]);
  const count = (n: number) => (n > 1 ? ` (${n})` : "");
</script>

<!-- In Design, Parts' devices (v0.8 E348: *Devices…* is the Parts view): the same list and page, in the view, not a window. -->
{#if inline}
  <div class="inline">{@render content()}</div>
{:else}
  <Modal bind:this={win} title="Devices" store="devices" width={1240} onclose={() => ((editor.devicesFirst = []), onclose())}>{@render content()}</Modal>
{/if}

<!-- What a device page's buttons do (the picked one's, or the ticked ones': `targets`), on one page or several's (v0.9 E514). -->
{#snippet pageActions()}
  <button disabled={busy || !targets.length} onclick={duplicate} title="A new device like the picked one (or each ticked one), with a serial of its own">Duplicate{count(targets.length)}</button>
  {#if tab === "project"}
    {#if useLib}
      <button disabled={busy || !alone.length} onclick={toLibrary} title="Put it in the library, with its serial: the library hasn't it">To library…{count(alone.length)}</button>
      {#if differing.length}<button disabled={busy} onclick={syncToLibrary} title="The library's device with its serial takes this one's changes: each field shown first, to untick any to leave">Sync to the library…{count(differing.length)}</button>{/if}
    {/if}
  {:else}
    <button disabled={busy || !(alone.length || differing.length)} onclick={useHere} title="Bring it into this project, with its serial. One the project has already is never overwritten: its rundown is shown, or bring it in as new">Use in this project{count(alone.length + differing.length)}</button>
    {#if differing.length}<button disabled={busy} onclick={syncToProject} title="This project's device with its serial takes the library's changes: each field shown first, to untick any to leave">Sync to this project…{count(differing.length)}</button>{/if}
  {/if}
  <button class="danger" disabled={busy || !targets.length} onclick={remove} title={tab === "project" ? "Take it out of this project: refused while anything has it, naming what" : "Take it out of the library, with its pictures: projects keep their own"}>Delete{count(targets.length)}</button>
{/snippet}

{#snippet content()}
  <!-- A list and a page (v0.8 E266): the list on the left, the picked device's page on the right, where it's made,
       copied, sent to the library, synced and deleted. -->
  <div class="split">
    <div class="list">
      <div class="tabrow">
        {#if useLib}
          <div class="tabs" role="tablist">
            <button role="tab" class:on={tab === "project"} aria-selected={tab === "project"} onclick={() => (tab = "project")}>Project <span class="n">{projectDevices.length}</span></button>
            <button role="tab" class:on={tab === "library"} aria-selected={tab === "library"} onclick={() => (tab = "library")}>Library <span class="n">{deviceLibrary.loaded ? deviceLibrary.list.length : "…"}</span></button>
          </div>
        {:else}
          <p class="hint">This project doesn't use the shared library (Project settings): its devices are its own.</p>
        {/if}
        <span class="grow"></span>
        <!-- Plain (v0.9 E331, P13): making one changes nothing yet, as New plant and + Network are plain. -->
        <button disabled={busy} onclick={addDevice} title={tab === "project" ? "A device made in this project, picked to edit here" : "A device made in the library, picked to edit here"}>New device</button>
      </div>
      <!-- On the one parent list (v0.9 E415, E383), as Parts' is: its head (the kind and *Expand all*; no *Sort by*, E470), the
           search and its filters as chips with counts (P2), its rows under their kinds' headings (P3), on one line in
           columns named Name, Description, Used by and Check where the list is wide enough (v0.9 E428, P21; *Description*
           ruled 07:21). -->
      <div class="dlist">
        <DesignList
          {editor}
          name="Devices"
          groups={listGroups}
          columns={["Name", "Description", "Used by", "Check"]}
          {headSort}
          onheadsort={cycleHead}
          {chips}
          bind:filter
          bind:q
          placeholder="Find a device…"
          folded={open.folded}
          onfold={open.toggle}
          onfoldall={open.all}
          onrow={rowClicked}
          ontick={(r) => tick(r.key, !ticks.includes(r.key))}
          ontickall={tickKeys}
          thirdShrinks
          markWidth={40}
          thirdWidth={64}
          showTitle="Show its devices"
          tickAllTitle="Tick every device shown"
          foldOnSearch
          bind:scrollBox
        >
          {#snippet find()}
            <select class="kind" bind:value={kindPick} aria-label="Kind">
              <option value="*">Every kind</option>
              <!-- In the order and under the headings of a device's Suits (v0.9 E45), Plant first (v0.9 E303). -->
              {#each suitsFirst(kindsHere.filter((k) => k), categoryLabel) as k (k.key)}<option value={k.key}>{k.label}</option>{/each}
              {#each suitsGrouped(kindsHere.filter((k) => k), categoryLabel) as g (g.group)}<optgroup label={g.group}>{#each g.kinds as k (k.key)}<option value={k.key}>{k.label}</option>{/each}</optgroup>{/each}
              {#if kindsHere.includes("")}<option value="">{kindLabel("")}</option>{/if}
            </select>
          {/snippet}
          {#snippet bars()}
            {#if ticks.length}<div class="bar ticked"><span class="hint">{ticks.length} ticked</span><button class="small" onclick={() => (ticks = [])}>Untick all</button></div>{/if}
          {/snippet}
          {#snippet empty()}
            {#if tab === "library" && !deviceLibrary.loaded}
              <p class="hint pad">Opening the library…</p>
            {:else if !lines.length}
              <p class="hint pad">{tab === "project" ? "No devices yet: make one with New device, or bring one in from the Library tab." : "The library is empty: make a device here with New device, or send one with To library."}</p>
            {:else if !shown.length}
              <p class="hint pad">Nothing matches.</p>
            {/if}
          {/snippet}
          {#snippet ghead(lg: ListGroup)}
            {@const g = groups.find((x) => x.key === lg.key)}
            <span class="gname">{g?.label ?? ""} <span class="gn">{lg.rows.length}</span></span>
          {/snippet}
          {#snippet third(lr: ListRow)}
            {@const l = lines.find((x) => x.id === lr.key)}
            <!-- How many use it (v0.8 E266), its tags on hover; a library device this project hasn't, –. -->
            <span class="used" title={l?.tags.length ? `Used by ${l.tags.join(", ")}` : "Not used"}>{!l || l.used === null ? "–" : `${l.used} used`}</span>
          {/snippet}
        </DesignList>
      </div>
    </div>
    <div class="page">
      {#if error || (tab === "library" && deviceLibrary.error)}<p class="error">{error || deviceLibrary.error}</p>{/if}
      {#if ticked.length > 1}
        <!-- Several ticked (v0.9 E514): their shared page, each ticked device a chip, and what uses each. -->
        <DevicesMany {editor} rows={deviceRows(editor.project)} {ticked} {tab} actions={pageActions} users={usersOf} untick={(id) => tick(id, false)} {goTo} {targetOf} />
      {:else if picked}
        <!-- The picked device's page (v0.8 E266, E290): its heading with what's done to it, then its blocks, edited where
             it lives, *Used by* among them. Over Simulate, a figure changed here moves its figures at once (E158). -->
        <DeviceProps {editor} rows={deviceRows(editor.project)} pick={editor.devicePick} where={whereText} usedCount={usedRows.length} actions={pageActions}>

          {#snippet usedBlock()}
            <!-- Its own row of the page's grid (v0.9 E415), how many in its category's note. -->
            <div class="usedby">
              {#each usedRows as r (r.key)}
                {@const at = targetOf(r.key)}
                <button class="link" disabled={!at} onclick={() => at && goTo(at)} title={at ? "Go to it on the drawing" : "Not drawn yet"}>{r.tag || r.what}</button>
              {/each}
              {#if !usedRows.length}<span class="hint">{tab === "project" ? "Nothing yet." : "Nothing in this project."}</span>{/if}
            </div>
            {#if tab === "project" && usedRows.length}<p class="hint">Delete is refused while it's used.</p>{/if}
          {/snippet}
        </DeviceProps>
      {:else}
        <p class="hint pad">Pick a device in the list to see its page: its fields, edited here, and what uses it.</p>
      {/if}
    </div>
  </div>
  <!-- Its sync rundown stays a pop-up over it (v0.8 E222): inside the window, which makes what it opens float, docked
       in a tile or not. -->
  {#if steps.length}
    <RundownDialog {editor} {steps} onclose={() => (steps = [])} />
  {/if}
{/snippet}

<style>
  .inline {
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  .tabs {
    display: flex;
    gap: 2px;
    border-bottom: 1px solid var(--line);
    margin-bottom: 8px;
  }
  .tabs button {
    border: 1px solid transparent;
    border-bottom: none;
    background: none;
    padding: 4px 14px;
    border-radius: 4px 4px 0 0;
    cursor: pointer;
    color: var(--text-2);
  }
  .tabs button.on {
    border-color: var(--line);
    background: var(--button);
    color: var(--text);
    margin-bottom: -1px;
    font-weight: 600;
  }
  .n {
    font-size: 11px;
    color: var(--text-3);
    font-weight: normal;
  }
  .bar {
    display: flex;
    gap: 6px;
    align-items: center;
    margin-bottom: 6px;
    flex-wrap: wrap;
  }
  .grow {
    flex: 1;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
  }
  .pad {
    padding: 8px;
  }
  .error {
    color: var(--error);
    font-size: 13px;
    margin: 0 0 6px;
  }
  .danger {
    color: var(--error);
  }
  /* A list and a page (v0.8 E266). */
  .split {
    display: grid;
    /* The list wide enough for its columns on one line (v0.9 E415, E428), the page beside it. */
    grid-template-columns: minmax(380px, 1fr) minmax(460px, 1.1fr);
    gap: 14px;
    height: min(76vh, 800px);
    min-height: 420px;
  }
  .list {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }
  .small {
    font-size: 12px;
    padding: 3px 8px;
  }
  /* The parent list (v0.9 E415): its own head, search, chips and rows, filling the list's column. */
  .dlist {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    border: 1px solid var(--line);
    border-radius: 4px;
    overflow: hidden;
  }
  .kind {
    max-width: 150px;
    font-size: 12px;
  }
  .gname {
    font-weight: 600;
  }
  .gn {
    font-weight: 400;
    color: var(--text-3);
    font-size: 12px;
  }
  .used {
    font-size: 12px;
    color: var(--text-2);
    white-space: nowrap;
  }
  .bar.ticked {
    padding: 4px 10px;
    margin: 0;
    border-bottom: 1px solid var(--line);
  }
  .tabrow {
    display: flex;
    align-items: flex-end;
    gap: 6px;
    margin-bottom: 8px;
    border-bottom: 1px solid var(--line);
  }
  .tabrow .tabs {
    border-bottom: none;
    margin-bottom: -1px;
  }
  /* New device, plain (v0.9 E331), sat on the tabs' line as it was. */
  .tabrow > button {
    margin-bottom: 4px;
  }
  /* The page (v0.9 E415): its heading, then its grid filling what's left of the column. */
  .page {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    overflow: auto;
  }
  .usedby {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 10px;
    align-items: baseline;
  }
  /* Tiled beside a sheet (v0.9 E225) there's no room for both across: the list over the page, the window scrolling. */
  @container (max-width: 820px) {
    .split {
      grid-template-columns: minmax(0, 1fr);
      height: auto;
      min-height: 0;
    }
    .list {
      height: 40vh;
    }
    .page {
      overflow: visible;
    }
  }
  .usedby .link {
    padding: 0;
  }
</style>
