<script lang="ts">
  import { tick as settle, untrack } from "svelte";
  /**
   * *Devices…* (v0.8 E114, docs/design-device-management.md): one window, two tabs, *Project* the project's devices and
   * *Library* the shared library's, each on the grid (E811, ruled 30 Dec 2026, 21:18: "Does all tables run off of the same
   * GRID code?"): a row a device under its kind, its name, kind, maker and part number typed in their cells, a new one in
   * the empty row. The picked one's page is beside it, where the rest of it is edited in the place it lives; several's,
   * what they share. A device and its twin on the other side (the same serial) are brought together only by hand: each
   * sync shows its rundown first (`RundownDialog`).
   *
   * The library is read when this window opens, never before: a project opens with its own devices.
   */
  import { SUITS, suitsGrouped, suitsFirst } from "../../core/ga";
  import { deviceRows, rowDevices, rowsUsing } from "../../core/devicerows";
  import { deviceFrom } from "../../core/devicefrom";
  import { deviceKeyOf, newDevice as newDeviceOf } from "../newdevice";
  import { viewsOf } from "../../core/modules";
  import { deviceDiff, deviceFields, nextName, type DeviceEntry, type ProjectDevice } from "../../core/devices";
  import { deviceAs } from "../../core/devicefrom";
  import { deviceChips } from "../../core/drives";
  import { leftSaid } from "../checkdots";
  import { addProjectDevice, duplicateProjectDevice, removeProjectDevice, updateProjectDevice, useLibraryDevice } from "../../core/ops";
  import { api } from "../api";
  import { deviceLibrary } from "../devices.svelte";
  import type { Editor } from "../editor.svelte";
  import DataGrid, { type GChoices, type GCol, type GGroup, type GPick, type GRow } from "./DataGrid.svelte";
  import DeviceProps from "./DeviceProps.svelte";
  import DevicesMany from "./DevicesMany.svelte";
  import GridShell from "./GridShell.svelte";
  import GroupBy from "./GroupBy.svelte";
  import Modal from "./Modal.svelte";
  import RundownDialog, { type SyncStep } from "./RundownDialog.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();
  /** Its window, folded to its bar when what uses a device is gone to on the drawing (v0.9 E527). */
  let win: { fold: () => void; focusIt: () => void } | undefined = $state();
  // Opened, it takes the keyboard from the button that asked (v0.9 E513: Properties' *Go to device ↗* kept it, so Esc
  // closed the window and Enter pressed the button again, opening it on the device still picked).
  $effect(() => {
    if (win) void settle().then(() => win?.focusIt());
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
    /** The device itself, for its figures by kind (v0.8 E125). */
    dev: Partial<ProjectDevice>;
    used: number | null;
    /** Where it's used, by tag, listed on hovering *Used* (v0.8 E125). */
    tags: string[];
    status: Status;
  }
  /** A kind's name, what's in brackets after it said beside it in its list alone (*Relay coil (plug-in relay)*). */
  const kindLabel = (k: string) => brief(SUITS.find((x) => x.key === k)?.label ?? "Anything");
  const brief = (label: string) => label.replace(/ \(.*\)$/, "");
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
      return projectDevices.map((d) => ({ id: d.id, serial: d.serial, name: d.name, maker: d.maker, part: d.part, kind: d.kind, kindLabel: kindLabel(d.kind), dev: deviceAs(editor.project, d), used: usedBy.get(d.id) ?? 0, tags: tagsBy.get(d.id) ?? [], status: useLib ? status(d, deviceLibrary.bySerial(d.serial)) : "" }));
    return deviceLibrary.list.map((e) => {
      const twin = twinInProject(e);
      return { id: e.id, serial: e.serial, name: e.name, maker: e.maker, part: e.part, kind: e.kind, kindLabel: kindLabel(e.kind), dev: e, used: twin ? (usedBy.get(twin.id) ?? 0) : null, tags: twin ? (tagsBy.get(twin.id) ?? []) : [], status: status(e, twin) };
    });
  });

  // --- The grid -------------------------------------------------------------------------------------------
  /**
   * Over it, only what no column says by itself (30 Dec 2026, 11:42): the devices it was opened on (v0.8 E164: the draws not
   * set, from Simulate), and those with something their kind reads left unset.
   */
  let quick: string[] = $state([]);
  let panel = $state(true);
  $effect(() => {
    const n = editor.devicesFirst.length;
    untrack(() => (quick = n ? ["first"] : quick.filter((k) => k !== "first")));
  });
  const unsetOf = (l: Line) => deviceChips(l.dev, l.kind).filter((c) => c.unset);
  const isFirst = (l: Line) => tab === "project" && editor.devicesFirst.includes(l.id);
  const byName = $derived([...lines].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })));
  const shown = $derived(byName.filter((l) => (!quick.includes("first") || !editor.devicesFirst.length || isFirst(l)) && (!quick.includes("unset") || unsetOf(l).length > 0)));
  const tests = $derived([
    ...(tab === "project" && editor.devicesFirst.length ? [{ key: "first", label: "These", title: "The ones it was opened on", n: lines.filter(isFirst).length }] : []),
    { key: "unset", label: "Not set", title: "Something its kind reads left unset: a draw, a rating, AC or DC", n: lines.filter((l) => unsetOf(l).length).length },
  ]);
  const twinCol = $derived(tab === "project" ? "Library" : "This project");
  const COLS = $derived<GCol[]>([
    { key: "name", label: "Name", w: 200 },
    { key: "kind", label: "Kind", w: 170, drop: true },
    { key: "maker", label: "Maker", w: 110 },
    { key: "part", label: "Part number", w: 130 },
    { key: "figures", label: "Figures", w: 230 },
    { key: "used", label: "Used by", w: 80 },
    ...(useLib ? [{ key: "twin", label: twinCol, w: 110 }] : []),
  ]);
  const TWIN_SAYS = { project: { same: "The same as the library's", differs: "Differs from the library's: Sync to the library… shows each field", missing: "The library hasn't it: To library… puts it there" }, library: { same: "The same as this project's", differs: "Differs from this project's: Sync to this project… shows each field", missing: "This project hasn't it: Use in this project brings it in" } };
  const groups = $derived<GGroup[]>([
    {
      key: "all",
      rows: shown.map((l): GRow => {
        const unset = unsetOf(l);
        return {
          id: l.id,
          cells: {
            name: { text: l.name, strong: true },
            kind: { text: l.kindLabel },
            maker: { text: l.maker },
            part: { text: l.part },
            figures: { text: deviceChips(l.dev, l.kind).filter((c) => !c.unset && c.text !== "–").map((c) => (c.text ? `${c.label} ${c.text}` : c.label)).join(" · ") },
            used: { text: l.used === null ? "" : String(l.used), title: l.tags.length ? `Used by ${l.tags.join(", ")}` : l.used === null ? "Not in this project" : "Not used" },
            twin: l.status ? { text: l.status === "same" ? "Same" : l.status === "differs" ? "Differs" : "Not in it", title: TWIN_SAYS[tab][l.status], ...(l.status === "differs" ? { dot: { level: "differs" as const, title: TWIN_SAYS[tab].differs } } : {}) } : { text: "" },
          },
          ...(unset.length ? { mark: { level: "warning" as const, n: unset.length, title: leftSaid(unset.map((c) => c.label), l.name), dot: true } } : {}),
        };
      }),
      empty: { hint: "", cols: { name: tab === "project" ? "A new device in this project: type its name" : "A new device in the library: type its name" }, ghost: { name: "<name>" } },
    },
  ]);
  /** Under its kind's heading. */
  const bucket = (r: GRow, col: string) => (col === "kind" ? kindLabel(lineOf(r.id)?.kind ?? "") : undefined);
  const BY = $derived([{ key: "", label: "Nothing" }, { key: "kind", label: "Kind" }, { key: "maker", label: "Maker" }, ...(useLib ? [{ key: "twin", label: twinCol }] : [])]);
  const lineOf = (id: string) => lines.find((l) => l.id === id);
  type Typed = "name" | "kind" | "maker" | "part";
  const TYPED: readonly string[] = ["name", "kind", "maker", "part"];
  const editable = (_r: GRow, c: string) => TYPED.includes(c);
  const asKind = (k: { label: string }) => ({ text: brief(k.label), says: /\((.*)\)$/.exec(k.label)?.[1] });
  const kindList = [{ text: "Anything", says: "for what has no kind of its own" }, ...suitsFirst().map(asKind), ...suitsGrouped().flatMap((g) => g.kinds.map((k) => ({ ...asKind(k), group: g.group })))];
  /** The kinds by name, *Anything* last (v0.9 E470). */
  const kindOrder = SUITS.map((k) => brief(k.label)).sort((a, b) => a.localeCompare(b));
  const rank = (c: string, t: string) => (c !== "kind" ? undefined : t === "Anything" ? 999 : kindOrder.indexOf(t));
  function choices(_r: GRow, c: string): GChoices | undefined {
    if (c === "kind") return { strict: true, list: kindList };
    if (c === "maker") { const l = [...new Set(lines.map((x) => x.maker).filter(Boolean))].sort((a, b) => a.localeCompare(b)); return l.length ? { list: l.map((text) => ({ text })) } : undefined; }
    return undefined;
  }
  /** A kind as it's typed: by its label, or the start of it. */
  function kindFrom(v: string): string | undefined {
    const t = v.trim().toLowerCase();
    if (!t || t === "anything") return "";
    return (SUITS.find((k) => [k.label, brief(k.label)].some((x) => x.toLowerCase() === t)) ?? SUITS.find((k) => k.label.toLowerCase().startsWith(t)))?.key;
  }
  type Fields = Partial<Record<Typed, string>>;
  /** Cells set, each device changed where it lives: the project's as one undo, the library's sent to it. */
  function set(sets: { row: GRow; col: string; value: string }[]) {
    const by = new Map<string, Fields>();
    let said = "";
    for (const x of sets) {
      if (!TYPED.includes(x.col)) continue;
      const v = x.col === "kind" ? kindFrom(x.value) : x.value.trim();
      if (v === undefined) said ||= `${x.value.trim()} isn't a kind of device here: pick one from its list`;
      else if (x.col === "name" && !v) said ||= "A device needs a name";
      else by.set(x.row.id, { ...by.get(x.row.id), [x.col]: v });
    }
    if (said) editor.flash(said, undefined, { tone: "warning" });
    if (!by.size) return;
    if (tab === "project") editor.apply((p) => by.forEach((f, id) => void updateProjectDevice(p, id, f)));
    else void run(async () => { for (const [id, f] of by) deviceLibrary.put(await api.devices.update(id, f)); });
  }
  /** New ones, from the empty row or lines pasted past the last. */
  function make(list: Fields[]): string | undefined {
    const taken = lines.map((l) => l.name);
    const named = list.map((f) => { const n = newName(f.name!.trim(), taken); taken.push(n); return { ...f, name: n }; });
    if (tab === "project") {
      let id = "";
      return editor.apply((p) => named.forEach((f) => (id = addProjectDevice(p, { ...deviceFrom(p, undefined), ...f }).id))) ? id : undefined;
    }
    void run(async () => { for (const f of named) { const e = await api.devices.add({ w: 18, h: 90, ...f }); deviceLibrary.put(e); pick(e.id); } });
    return undefined;
  }
  /**
   * Lines pasted that are more rows: a new device each, those with a name. A row has its name, kind, maker and part number
   * alone, so what it hasn't, the rest of a device copied elsewhere, is said, and what brings one whole.
   */
  function more(lines: Record<string, string>[]) {
    const list = lines.filter((l) => l.name).map((l): Fields => ({ name: l.name, ...(l.maker ? { maker: l.maker } : {}), ...(l.part ? { part: l.part } : {}), ...(l.kind && kindFrom(l.kind) ? { kind: kindFrom(l.kind) } : {}) }));
    if (!list.length) return editor.flash("Nothing pasted: a new device starts with its name");
    const odd = lines.find((l) => l.name && l.kind && kindFrom(l.kind) === undefined)?.kind;
    make(list);
    editor.flash(`${list.length} device${list.length === 1 ? "" : "s"} added, by name, kind, maker and part number: a row hasn't the rest, ${list.length === 1 ? "its" : "their"} terminals and figures.${useLib ? " The library brings one whole: To library, then Use in this project." : ""}${odd ? ` ${odd} isn't a kind here: pick one from its list` : ""}`, undefined, { heading: "Pasted" });
  }

  // --- Picking --------------------------------------------------------------------------------------------
  let gridOf: DataGrid | undefined = $state();
  /** The rows picked in the grid: one, its page; several, what they share. */
  let picks: string[] = $state([]);
  let gridKey = "";
  $effect(() => {
    void tab;
    untrack(() => ((picks = []), (gridKey = "")));
  });
  $effect(() => {
    const ids = new Set(lines.map((l) => l.id));
    if (picks.some((t) => !ids.has(t))) picks = picks.filter((t) => ids.has(t));
  });
  const picked = $derived(tab === "project" ? editor.devicePick.device : editor.devicePick.libDevice);
  // A project device picked from outside opens the Project tab on it; a library one (v0.9 E525: Parts' ↗) the Library tab.
  $effect(() => {
    if (editor.devicePick.device && untrack(() => tab) === "library") tab = "project";
    if (editor.devicePick.libDevice && untrack(() => tab) === "project") tab = "library";
  });
  // Picked from outside (*Go to device*), its row's picked in the grid and brought into sight, what hides it let go.
  $effect(() => {
    const id = picked;
    if (!id || !gridOf || id === gridKey) return;
    untrack(() => {
      if (!lineOf(id)) return;
      if (!shown.some((l) => l.id === id)) quick = [];
      gridKey = id;
      void settle().then(() => gridOf?.pickRow(id));
    });
  });
  const pick = (id: string) => void (editor.devicePick = tab === "project" ? { device: id } : { libDevice: id });
  function onpick(p: GPick) {
    const ids = [...new Set(p.rows.map((x) => x.row.id))];
    if (!ids.length) return;
    picks = ids;
    gridKey = ids[0]!;
    if (picked !== ids[0]) pick(ids[0]!);
  }
  /** Several picked (v0.9 E514): their shared page in place of one device's, in the grid's order; and what uses each. */
  const several = $derived(picks.length > 1 ? picks.flatMap((id) => { const l = lineOf(id); return l ? [{ id, name: l.name, kind: l.kind ?? "" }] : []; }) : []);
  const usersOf = (id: string) => {
    const pid = tab === "project" ? id : twinInProject(libDevice(id) ?? ({} as DeviceEntry))?.id;
    return pid ? rowsUsing(deviceRows(editor.project), pid) : [];
  };
  /** What a button acts on: the rows picked. */
  const targets = $derived(lines.filter((l) => (picks.length > 1 ? picks.includes(l.id) : l.id === picked)));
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

  /** The part picked on the sheet with no device yet (v0.9 E225): one made from it, and given to it. */
  const partFor = $derived.by(() => { const key = tab === "project" ? partPicked() : null; return key ? deviceRows(editor.project).find((r) => r.key === key) : undefined; });
  /** A name, or its next (*Relay (2)*) where that's taken. */
  const newName = (n: string, names: string[]) => (names.includes(n) ? nextName(n, names) : n);
  function duplicate(list = targets) {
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
  function remove(list = targets) {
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
  /** What a right-click offers for the rows picked: what its page's buttons do between the project and the library. */
  const menuItems = () => {
    if (!useLib) return [];
    const [a, d] = [alone.length, differing.length];
    return tab === "project"
      ? [{ label: `To library…${count(a)}`, run: toLibrary, off: !a, title: "Put it in the library, with its serial" }, { label: `Sync to the library…${count(d)}`, run: syncToLibrary, off: !d, title: "The library's takes this one's changes, each field shown first" }]
      : [{ label: `Use in this project${count(a + d)}`, run: useHere, off: !(a + d), title: "Bring it into this project, with its serial" }, { label: `Sync to this project…${count(d)}`, run: syncToProject, off: !d, title: "This project's takes the library's changes, each field shown first" }];
  };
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

<Modal bind:this={win} title="Devices" store="devices" width={1440} onclose={() => ((editor.devicesFirst = []), onclose())}>{@render content()}</Modal>

<!-- What a device page's buttons do (the picked one's, or several's: `targets`), on one page or several's (v0.9 E514). -->
{#snippet pageActions()}
  <button disabled={busy || !targets.length} onclick={() => duplicate()} title="A new device like the picked one, or each of them, with a serial of its own">Duplicate{count(targets.length)}</button>
  {#if tab === "project"}
    {#if useLib}
      <button disabled={busy || !alone.length} onclick={toLibrary} title="Put it in the library, with its serial: the library hasn't it">To library…{count(alone.length)}</button>
      {#if differing.length}<button disabled={busy} onclick={syncToLibrary} title="The library's device with its serial takes this one's changes: each field shown first, to untick any to leave">Sync to the library…{count(differing.length)}</button>{/if}
    {/if}
  {:else}
    <button disabled={busy || !(alone.length || differing.length)} onclick={useHere} title="Bring it into this project, with its serial. One the project has already is never overwritten: its rundown is shown, or bring it in as new">Use in this project{count(alone.length + differing.length)}</button>
    {#if differing.length}<button disabled={busy} onclick={syncToProject} title="This project's device with its serial takes the library's changes: each field shown first, to untick any to leave">Sync to this project…{count(differing.length)}</button>{/if}
  {/if}
  <button class="danger" disabled={busy || !targets.length} onclick={() => remove()} title={tab === "project" ? "Take it out of this project: refused while anything has it, naming what" : "Take it out of the library, with its pictures: projects keep their own"}>Delete{count(targets.length)}</button>
{/snippet}

{#snippet content()}
  <div class="view">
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
      {#if error || (tab === "library" && deviceLibrary.error)}<span class="error">{error || deviceLibrary.error}</span>{/if}
      {#if partFor}<button onclick={() => newDeviceOf(editor, [partFor.key])} title="A device made from the part picked on the sheet, and given to it">+ Device from {partFor.tag || partFor.what}</button>{/if}
    </div>
    <div class="shell">
      <GridShell store="devices" wide={520} {tests} bind:quick bind:panel onclear={() => ((quick = []), gridOf?.clearFilters())}>
        {#snippet tools()}<GroupBy grid={gridOf} by={BY} />{/snippet}
        {#snippet grid()}{@render rows()}{/snippet}
        {#snippet side()}<div class="page">{@render page()}</div>{/snippet}
      </GridShell>
    </div>
  </div>
  <!-- Its sync rundown stays a pop-up over it (v0.8 E222): inside the window, which makes what it opens float, docked
       in a tile or not. -->
  {#if steps.length}
    <RundownDialog {editor} {steps} onclose={() => (steps = [])} />
  {/if}
{/snippet}

{#snippet rows()}
  {#if tab === "library" && !deviceLibrary.loaded}
    <p class="hint pad">Opening the library…</p>
  {:else}
    {#key tab}
      <DataGrid
        bind:this={gridOf}
        {groups}
        cols={COLS}
        label="Devices"
        store="devices"
        freeze="name"
        groupBy="kind"
        {bucket}
        {rank}
        {editable}
        {choices}
        onset={set}
        onpast={more}
        together={(fn) => editor.together(fn)}
        onempty={(_g, c, v) => (c === "name" && v.trim() ? make([{ name: v }]) : undefined)}
        onduplicate={(rs) => duplicate(lines.filter((l) => rs.some((r) => r.id === l.id)))}
        ondeleterows={(rs) => remove(lines.filter((l) => rs.some((r) => r.id === l.id)))}
        ondetails={() => (panel = !panel)}
        {menuItems}
        {onpick}
        undo={tab === "project" ? () => editor.undo() : undefined}
        redo={tab === "project" ? () => editor.redo() : undefined}
        count="{lines.length} device{lines.length === 1 ? '' : 's'}"
        outOf={lines.length}
        flash={(m) => editor.flash(m)} />
    {/key}
  {/if}
{/snippet}

{#snippet page()}
  {#if several.length > 1}
    <!-- Several picked (v0.9 E514): their shared page, each a chip, and what uses each. -->
    <DevicesMany {editor} rows={deviceRows(editor.project)} picked={several} {tab} actions={pageActions} users={usersOf} drop={(id) => gridOf?.pickRows(picks.filter((x) => x !== id))} {goTo} {targetOf} />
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
    <p class="hint pad">Pick a device to see its page: the rest of it, edited here, and what uses it.</p>
  {/if}
{/snippet}

<style>
  .view {
    display: flex;
    flex-direction: column;
    height: min(76vh, 800px);
    min-height: 420px;
  }
  .shell {
    flex: 1;
    min-height: 0;
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: hidden;
  }
  .tabrow {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    margin-bottom: 8px;
  }
  .tabs {
    display: flex;
    gap: 2px;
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
    font-weight: 600;
  }
  .n {
    font-size: 11px;
    color: var(--text-3);
    font-weight: normal;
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
  }
  .danger {
    color: var(--error);
  }
  /* The page (v0.9 E415): its heading, then its grid filling what's left of the column. */
  .page {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    overflow: auto;
    padding: 10px 12px;
    box-sizing: border-box;
  }
  .usedby {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 10px;
    align-items: baseline;
  }
  .usedby .link {
    padding: 0;
  }
</style>
