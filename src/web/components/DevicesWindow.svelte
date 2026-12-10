<script lang="ts">
  import { tick as settle, untrack } from "svelte";
  /**
   * *Devices…* (v0.8 E114, docs/design-device-management.md): one window, two tabs. *Project* lists the
   * project's devices, *Library* the shared library's, in the same table: a row a device, grouped by what it
   * suits, with a search, a kind drop-down, a filter, and any column to sort by. Picking a row opens the device
   * in Properties, where it's edited in the place it lives. A device and its twin on the other side (the same
   * serial) are brought together only by hand: each sync shows its rundown first (`RundownDialog`).
   *
   * The library is read when this window opens, never before: a project opens with its own devices.
   */
  import { SUITS } from "../../core/ga";
  import { deviceRows, newDeviceFor } from "../../core/devicerows";
  import { DEVICE_COL_LABELS, KIND_COL_MAX, deviceCell, deviceDiff, deviceFields, kindColumns, nextName, sizeText, type DeviceCol, type DeviceEntry, type ProjectDevice } from "../../core/devices";
  import { addProjectDevice, duplicateProjectDevice, removeProjectDevice, useLibraryDevice } from "../../core/ops";
  import { api } from "../api";
  import { deviceLibrary } from "../devices.svelte";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";
  import RundownDialog, { type SyncStep } from "./RundownDialog.svelte";
  import DeviceProps from "./DeviceProps.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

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
  const kindLabel = (k: string) => SUITS.find((x) => x.key === k)?.label ?? "Anything";
  const usedBy = $derived.by(() => {
    const m = new Map<string, number>();
    for (const r of deviceRows(editor.project)) if (r.device) m.set(r.device.id, (m.get(r.device.id) ?? 0) + 1);
    return m;
  });
  /** Each device's tags, for hovering *Used* (v0.8 E125). */
  const tagsBy = $derived.by(() => {
    const m = new Map<string, string[]>();
    for (const r of deviceRows(editor.project)) if (r.device) m.set(r.device.id, [...(m.get(r.device.id) ?? []), r.tag]);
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
  /** Name, maker, size, used, library; or a kind's column, which sorts within each group (v0.8 E125). */
  type Col = "name" | "maker" | "size" | "used" | "status" | DeviceCol;
  const KIND_COLS = new Set<string>(Object.keys(DEVICE_COL_LABELS));
  let sort: { col: Col; dir: 1 | -1 } = $state({ col: "name", dir: 1 });
  function sortBy(col: Col) {
    sort = sort.col === col ? { col, dir: sort.dir === 1 ? -1 : 1 } : { col, dir: 1 };
  }
  $effect(() => {
    void tab;
    filter = "";
    kindPick = "*";
  });
  const FILTERS = $derived(
    tab === "project"
      ? [
          { v: "used", label: "Used" },
          { v: "unused", label: "Not used" },
          ...(libReady ? [{ v: "differs", label: "Differs from the library" }] : []),
        ]
      : [
          { v: "in", label: "In this project" },
          { v: "out", label: "Not in this project" },
          { v: "differs", label: "Differs" },
        ],
  );
  const passes = (l: Line) =>
    !filter ||
    (filter === "used" && !!l.used) ||
    (filter === "unused" && !l.used) ||
    (filter === "differs" && l.status === "differs") ||
    (filter === "in" && (l.status === "same" || l.status === "differs")) ||
    (filter === "out" && l.status === "missing");
  const shown = $derived.by(() => {
    const t = q.trim().toLowerCase();
    const cmp = (a: Line, b: Line) => {
      const val = (l: Line) => (KIND_COLS.has(sort.col) ? deviceCell(l.dev, sort.col as DeviceCol, l.kind).sort : sort.col === "maker" ? `${l.maker} ${l.part}` : (l[sort.col as "name" | "size" | "used" | "status"] ?? ""));
      const x = val(a);
      const y = val(b);
      const c = typeof x === "number" && typeof y === "number" ? x - y : String(sort.col === "status" ? statusText(a.status) : x).localeCompare(String(sort.col === "status" ? statusText(b.status) : y), undefined, { numeric: true });
      return c * sort.dir || a.name.localeCompare(b.name, undefined, { numeric: true });
    };
    const says = (l: Line) => kindColumns(l.kind, [l.dev]).map((c) => deviceCell(l.dev, c, l.kind).text);
    // Opened on some devices (v0.8 E164, the draws not set): those first, on the Project tab.
    const first = tab === "project" ? editor.devicesFirst : [];
    const firstCmp = (a: Line, b: Line) => Number(first.includes(b.id)) - Number(first.includes(a.id)) || cmp(a, b);
    return lines.filter((l) => (kindPick === "*" || l.kind === kindPick) && passes(l) && (!t || [l.name, l.maker, l.part, l.kindLabel, ...says(l), l.size, statusText(l.status), l.serial].join(" ").toLowerCase().includes(t))).sort(firstCmp);
  });
  /** Grouped by what they suit, in the order Suits lists them, *Anything* last. */
  const groups = $derived.by(() => {
    const order = [...SUITS.map((s) => s.key), ""];
    // A group with a device listed first (v0.8 E164) comes first.
    const lead = (k: string) => Number(shown.some((l) => l.kind === k && tab === "project" && editor.devicesFirst.includes(l.id)));
    const keys = [...new Set(shown.map((l) => l.kind))].sort((a, b) => lead(b) - lead(a) || order.indexOf(a) - order.indexOf(b));
    return keys.map((k) => {
      const ls = shown.filter((l) => l.kind === k);
      // Its kind's columns (v0.8 E125), named in its heading; any other kind, every one its devices have set.
      return { key: k, label: kindLabel(k), lines: ls, cols: kindColumns(k, ls.map((l) => l.dev)) };
    });
  });
  const kindsHere = $derived([...new Set(lines.map((l) => l.kind))].sort((a, b) => kindLabel(a).localeCompare(kindLabel(b))));
  let folded: string[] = $state([]);
  const fold = (k: string) => (folded = folded.includes(k) ? folded.filter((x) => x !== k) : [...folded, k]);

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
  const picked = $derived(tab === "project" ? editor.designPick.device : editor.designPick.libDevice);
  // The picked row is scrolled into view (v0.8 E162), whether it was picked here or from outside (*Devices →*,
  // *Go to device*): its group unfolded if it was folded away, then the row brought into the table's view.
  // A project device picked from outside opens the Project tab on it.
  $effect(() => {
    if (editor.designPick.device && untrack(() => tab) === "library") tab = "project";
  });
  $effect(() => {
    const id = picked;
    if (!id) return;
    const g = untrack(() => groups.find((x) => x.lines.some((l) => l.id === id)));
    if (g && untrack(() => folded.includes(g.key))) folded = untrack(() => folded.filter((k) => k !== g.key));
    void settle().then(() => document.querySelector(`[data-device-row="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "nearest" }));
  });
  function pick(id: string) {
    editor.designPick = tab === "project" ? { plant: [], device: id } : { plant: [], libDevice: id };
  }
  const tick = (id: string, on: boolean) => (ticks = on ? [...new Set([...ticks, id])] : ticks.filter((t) => t !== id));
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

  function addDevice() {
    if (tab === "project") {
      let id = "";
      if (editor.apply((p) => void (id = addProjectDevice(p, { name: newName("New device", (p.devices ?? []).map((d) => d.name)), maker: "", part: "", d: 0, ...newDeviceFor(p, undefined) }).id))) pick(id);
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
      const used = list.reduce((n, l) => n + (l.used ?? 0), 0);
      const what = list.length === 1 ? list[0]!.name : `${list.length} devices`;
      if (used && !confirm(`Delete ${what} from this project? ${used === 1 ? "One thing has" : `${used} things have`} ${list.length === 1 ? "it" : "them"}, and will have no device.`)) return;
      if (editor.apply((p) => list.forEach((l) => removeProjectDevice(p, l.id)))) editor.designPick = { plant: [] };
      return;
    }
    const what = list.length === 1 ? `“${list[0]!.name}”` : `${list.length} devices`;
    if (!confirm(`Delete ${what} from the shared library, with ${list.length === 1 ? "its" : "their"} pictures? Projects that have ${list.length === 1 ? "it" : "them"} keep their own.`)) return;
    void run(async () => {
      for (const l of list) {
        await api.devices.remove(l.id);
        deviceLibrary.drop(l.id);
      }
      editor.designPick = { plant: [] };
    });
  }
  /** *Show where it's used*: ticks the rows that have it in the Devices view. */
  function showUsed() {
    const ids = new Set(targets.map((l) => l.id));
    editor.deviceTicks = deviceRows(editor.project)
      .filter((r) => r.device && ids.has(r.device.id))
      .map((r) => r.key);
    editor.designView = "devices";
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
  let steps: SyncStep[] = $state([]);
  const count = (n: number) => (n > 1 ? ` (${n})` : "");
</script>

<Modal title="Devices" store="devices" width={1120} onclose={() => ((editor.devicesFirst = []), onclose())}>
  {#if useLib}
    <div class="tabs" role="tablist">
      <button role="tab" class:on={tab === "project"} aria-selected={tab === "project"} onclick={() => (tab = "project")}>Project <span class="n">{projectDevices.length}</span></button>
      <button role="tab" class:on={tab === "library"} aria-selected={tab === "library"} onclick={() => (tab = "library")}>Library <span class="n">{deviceLibrary.loaded ? deviceLibrary.list.length : "…"}</span></button>
    </div>
  {:else}
    <p class="hint">This project doesn't use the shared library (Project settings): its devices are its own.</p>
  {/if}
  <div class="bar">
    <input type="search" placeholder="Find a device…" bind:value={q} aria-label="Find a device" />
    <select bind:value={kindPick} aria-label="Kind">
      <option value="*">Every kind</option>
      {#each kindsHere as k (k)}<option value={k}>{kindLabel(k)}</option>{/each}
    </select>
    <select bind:value={filter} aria-label="Show">
      <option value="">All</option>
      {#each FILTERS as f (f.v)}<option value={f.v}>{f.label}</option>{/each}
    </select>
    <span class="grow"></span>
    <button disabled={busy} onclick={addDevice} title={tab === "project" ? "A device made in this project, picked to edit in Properties" : "A device made in the library, picked to edit in Properties"}>+ Device</button>
    <button disabled={busy || !targets.length} onclick={duplicate} title="A new device like each ticked one (or the picked one), with a serial of its own">Duplicate{count(targets.length)}</button>
    <button class="danger" disabled={busy || !targets.length} onclick={remove} title={tab === "project" ? "Take it out of this project: what had it has none (the library keeps its own)" : "Take it out of the library, with its pictures: projects keep their own"}>Delete{count(targets.length)}</button>
  </div>
  <div class="bar">
    {#if tab === "project"}
      <button disabled={!targets.length} onclick={showUsed} title="Tick the things that have it in the Devices view">Show where it's used</button>
      {#if useLib}
        <span class="sep"></span>
        <button disabled={busy || !alone.length} onclick={toLibrary} title="Put it in the library, with its serial: the library hasn't it">To library{count(alone.length)}</button>
        <button disabled={busy || !differing.length} onclick={syncToLibrary} title="The library's device with its serial takes this one's changes: each field shown first, to untick any to leave">Sync to the library…{count(differing.length)}</button>
      {/if}
    {:else}
      <button disabled={busy || !(alone.length || differing.length)} onclick={useHere} title="Bring it into this project, with its serial. One the project has already is never overwritten: its rundown is shown, or bring it in as new">Use in this project{count(alone.length + differing.length)}</button>
      <button disabled={busy || !differing.length} onclick={syncToProject} title="This project's device with its serial takes the library's changes: each field shown first, to untick any to leave">Sync to this project…{count(differing.length)}</button>
    {/if}
    {#if ticks.length}<span class="hint">{ticks.length} ticked</span><button onclick={() => (ticks = [])}>Untick all</button>{/if}
  </div>
  {#if error || (tab === "library" && deviceLibrary.error)}<p class="error">{error || deviceLibrary.error}</p>{/if}
  <div class="table">
    <div class="row head" class:lib={useLib}>
      <span></span>
      {#each [["name", "Name"], ["maker", "Maker · Part"]] as [col, label] (col)}
        <button class="th" class:sorted={sort.col === col} onclick={() => sortBy(col as Col)} title="Sort by it; again to turn it round">{label}{sort.col === col ? (sort.dir === 1 ? " ▴" : " ▾") : ""}</button>
      {/each}
      <span class="kinds">What it says, by its kind: each group names its own columns</span>
      {#each [["size", "Size mm"], ["used", "Used"], ...(useLib ? [["status", tab === "project" ? "Library" : "Project"]] : [])] as [col, label] (col)}
        <button class="th" class:num={col === "used"} class:sorted={sort.col === col} onclick={() => sortBy(col as Col)} title="Sort by it; again to turn it round">{label}{sort.col === col ? (sort.dir === 1 ? " ▴" : " ▾") : ""}</button>
      {/each}
    </div>
    <div class="body">
      {#if tab === "library" && !deviceLibrary.loaded}
        <p class="hint pad">Opening the library…</p>
      {:else if !lines.length}
        <p class="hint pad">{tab === "project" ? "No devices yet: make one with + Device, or bring one in from the Library tab." : "The library is empty: make a device here with + Device, or send one with To library."}</p>
      {:else if !shown.length}
        <p class="hint pad">Nothing matches.</p>
      {/if}
      {#each groups as g (g.key)}
        {@const all = g.lines.every((l) => ticks.includes(l.id))}
        {@const some = g.lines.some((l) => ticks.includes(l.id))}
        <!-- A group's heading names its kind's columns (v0.8 E125), each sorting within the group. -->
        <div class="row ghead" class:lib={useLib}>
          <button class="fold" onclick={() => fold(g.key)} title={folded.includes(g.key) ? "Show its devices" : "Fold it away"}>{folded.includes(g.key) ? "▸" : "▾"}</button>
          <span class="gcell">
            <input type="checkbox" checked={all} indeterminate={some && !all} onchange={(e) => (ticks = e.currentTarget.checked ? [...new Set([...ticks, ...g.lines.map((l) => l.id)])] : ticks.filter((t) => !g.lines.some((l) => l.id === t)))} title="Tick every device in the group" />
            <button class="gname" onclick={() => fold(g.key)}>{g.label} ({g.lines.length})</button>
          </span>
          {#each Array.from({ length: KIND_COL_MAX }, (_, i) => g.cols[i]) as c, i (i)}
            {#if c}<button class="th k" class:sorted={sort.col === c} onclick={() => sortBy(c)} title="Sort this group by it; again to turn it round">{DEVICE_COL_LABELS[c]}{sort.col === c ? (sort.dir === 1 ? " ▴" : " ▾") : ""}</button>{:else}<span></span>{/if}
          {/each}
          <span></span><span></span>{#if useLib}<span></span>{/if}
        </div>
        {#if !folded.includes(g.key)}
          {#each g.lines as l (l.id)}
            <div class="row" class:lib={useLib} class:picked={picked === l.id} data-device-row={l.id} role="button" tabindex="-1" onclick={() => pick(l.id)} onkeydown={() => {}}>
              <span></span>
              <!-- Set in under its group's heading, so its tick reads as under the group's (v0.8 E125). -->
              <span class="name inset"><input type="checkbox" checked={ticks.includes(l.id)} onclick={(e) => e.stopPropagation()} onchange={(e) => tick(l.id, e.currentTarget.checked)} /> {l.name}</span>
              <span class="m">{[l.maker, l.part].filter(Boolean).join(" · ") || "–"}</span>
              {#each Array.from({ length: KIND_COL_MAX }, (_, i) => g.cols[i]) as c, i (i)}
                {@const v = c ? deviceCell(l.dev, c, l.kind) : null}
                <span class:unset={!!v?.unset}>{v?.text ?? ""}</span>
              {/each}
              <span>{l.size}</span>
              <span class="num" title={l.tags.length ? l.tags.join(", ") : undefined}>{l.used ?? "–"}</span>
              {#if useLib}<span class="st {l.status}">{statusText(l.status)}</span>{/if}
            </div>
          {/each}
        {/if}
      {/each}
    </div>
  </div>
  {#if picked}
    <!-- The picked device's properties, edited here (v0.8 E160): the same piece of code as the Properties panel's,
         flowed in columns under the table. Over Simulate, a figure changed here moves its figures at once (E158). -->
    <div class="dprops">
      <DeviceProps {editor} rows={deviceRows(editor.project)} />
    </div>
  {/if}
  <!-- Its sync rundown stays a pop-up over it (v0.8 E222): inside the window, which makes what it opens float, docked
       in a tile or not. -->
  {#if steps.length}
    <RundownDialog {editor} {steps} onclose={() => (steps = [])} />
  {/if}
</Modal>

<style>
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
  .bar input[type="search"] {
    flex: 0 1 220px;
  }
  .grow {
    flex: 1;
  }
  .sep {
    width: 1px;
    height: 18px;
    background: var(--line);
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
  .dprops {
    margin-top: 8px;
    padding: 8px 10px;
    border: 1px solid var(--line);
    border-radius: 5px;
    background: var(--raised);
    columns: 3 300px;
    column-gap: 18px;
    font-size: 12px;
  }
  .dprops :global(> *) {
    break-inside: avoid;
  }
  .table {
    border: 1px solid var(--line);
    border-radius: 5px;
    background: var(--panel);
    font-size: 12px;
  }
  /* Name, maker and part, four columns by kind, size, used, and the library's (v0.8 E125). */
  .row {
    display: grid;
    grid-template-columns: 22px minmax(0, 2.1fr) minmax(0, 1.3fr) repeat(4, minmax(0, 0.9fr)) 104px 40px;
    gap: 6px;
    align-items: center;
    padding: 2px 8px;
    border-bottom: 1px solid var(--line);
    cursor: default;
  }
  .row.lib {
    grid-template-columns: 22px minmax(0, 2.1fr) minmax(0, 1.3fr) repeat(4, minmax(0, 0.9fr)) 104px 40px 104px;
  }
  .row .kinds {
    grid-column: span 4;
    color: var(--text-3);
    font-weight: normal;
  }
  .row .inset {
    padding-left: 18px;
  }
  .row .m {
    color: var(--text-3);
  }
  /* A value Simulate reads that isn't set: a warning, amber (v0.8 E125). */
  .row .unset {
    color: var(--warn);
  }
  .th.k {
    font-size: 10px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--text-3);
  }
  .th.num {
    text-align: right;
  }
  /* A group's name across the name and maker columns, which its heading leaves empty. */
  .gcell {
    grid-column: span 2;
    min-width: 0;
    display: flex;
    gap: 4px;
    align-items: center;
  }
  .row > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .row.head {
    background: var(--raised);
    border-bottom: 1px solid var(--line);
  }
  .th {
    border: none;
    background: none;
    padding: 3px 0;
    text-align: left;
    font: inherit;
    font-weight: 600;
    color: var(--text-2);
    cursor: pointer;
  }
  .th.sorted {
    color: var(--accent);
  }
  .body {
    max-height: 420px;
    overflow-y: auto;
  }
  .row.picked {
    background: var(--picked);
  }
  .row:not(.head):hover {
    background: var(--raised);
  }
  .row.picked:hover {
    background: var(--picked);
  }
  .name {
    font-weight: 500;
  }
  .num {
    text-align: right;
  }
  .row.ghead {
    padding: 3px 8px;
    background: var(--raised);
    border-bottom: 1px solid var(--line);
  }
  .row.ghead:hover {
    background: var(--raised);
  }
  .fold,
  .gname {
    border: none;
    background: none;
    padding: 0 2px;
    cursor: pointer;
    font: inherit;
    color: var(--text);
  }
  .gname {
    font-weight: 600;
  }
  .st {
    font-size: 11px;
  }
  .st.same {
    color: var(--good);
  }
  .st.differs {
    color: var(--warn);
    font-weight: 600;
  }
  .st.missing {
    color: var(--text-3);
  }
</style>
