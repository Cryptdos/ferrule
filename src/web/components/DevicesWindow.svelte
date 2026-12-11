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
  import { deviceRows, newDeviceFor, rowDevices, rowsUsing } from "../../core/devicerows";
  import { viewsOf } from "../../core/modules";
  import { DEVICE_COL_LABELS, KIND_COL_MAX, deviceCell, deviceDiff, deviceFields, kindColumns, nextName, sizeText, type DeviceCol, type DeviceEntry, type ProjectDevice } from "../../core/devices";
  import { deviceChips } from "../../core/drives";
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
          { v: "unset", label: "Something not set" },
          ...(libReady ? [{ v: "differs", label: "Differs from the library" }] : []),
        ]
      : [
          { v: "in", label: "In this project" },
          { v: "out", label: "Not in this project" },
          { v: "unset", label: "Something not set" },
          { v: "differs", label: "Differs" },
        ],
  );
  const passes = (l: Line) =>
    !filter ||
    (filter === "used" && !!l.used) ||
    (filter === "unused" && !l.used) ||
    (filter === "differs" && l.status === "differs") ||
    (filter === "in" && (l.status === "same" || l.status === "differs")) ||
    (filter === "out" && l.status === "missing") ||
    // Something its kind says left unset (v0.8 E266): a draw, a rating, AC or DC.
    (filter === "unset" && kindColumns(l.kind, [l.dev]).some((c) => deviceCell(l.dev, c, l.kind).unset));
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
  const picked = $derived(tab === "project" ? editor.devicePick.device : editor.devicePick.libDevice);
  // The picked row is scrolled into view (v0.8 E162), whether it was picked here or from outside (*Devices →*,
  // *Go to device*): its group unfolded if it was folded away, then the row brought into the table's view.
  // A project device picked from outside opens the Project tab on it.
  $effect(() => {
    if (editor.devicePick.device && untrack(() => tab) === "library") tab = "project";
  });
  $effect(() => {
    const id = picked;
    if (!id) return;
    const g = untrack(() => groups.find((x) => x.lines.some((l) => l.id === id)));
    if (g && untrack(() => folded.includes(g.key))) folded = untrack(() => folded.filter((k) => k !== g.key));
    void settle().then(() => document.querySelector(`[data-device-row="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "nearest" }));
  });
  function pick(id: string) {
    editor.devicePick = tab === "project" ? { device: id } : { libDevice: id };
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
    if (kind === "el" || kind === "ebar") return id;
    if (kind === "plant") return viewsOf(editor.project, id)[0]?.el.id;
    if (kind === "strip") return editor.project.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "terminal" && String(e.params.strip ?? "X1") === id)?.id;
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

<Modal title="Devices" store="devices" width={1240} onclose={() => ((editor.devicesFirst = []), onclose())}>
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
        <button class="primary" disabled={busy} onclick={addDevice} title={tab === "project" ? "A device made in this project, picked to edit here" : "A device made in the library, picked to edit here"}>New device</button>
      </div>
      <div class="bar">
        <input type="search" placeholder="Find a device…" bind:value={q} aria-label="Find a device" />
      </div>
      <div class="bar">
        <select bind:value={kindPick} aria-label="Kind">
          <option value="*">Every kind</option>
          {#each kindsHere as k (k)}<option value={k}>{kindLabel(k)}</option>{/each}
        </select>
        <select bind:value={filter} aria-label="Show">
          <option value="">All</option>
          {#each FILTERS as f (f.v)}<option value={f.v}>{f.label}</option>{/each}
        </select>
        <select value={sort.col === "used" ? "used" : "name"} aria-label="Sort" onchange={(e) => (sort = e.currentTarget.value === "used" ? { col: "used", dir: -1 } : { col: "name", dir: 1 })}>
          <option value="name">By name</option>
          <option value="used">Most used</option>
        </select>
        <button class="small" onclick={() => (folded = folded.length >= groups.length ? [] : groups.map((g) => g.key))} title="Fold every group away, or open them all again">{folded.length >= groups.length && groups.length ? "Open all" : "Collapse all"}</button>
      </div>
      {#if ticks.length}<div class="bar"><span class="hint">{ticks.length} ticked</span><button class="small" onclick={() => (ticks = [])}>Untick all</button></div>{/if}
      <div class="body">
        {#if tab === "library" && !deviceLibrary.loaded}
          <p class="hint pad">Opening the library…</p>
        {:else if !lines.length}
          <p class="hint pad">{tab === "project" ? "No devices yet: make one with New device, or bring one in from the Library tab." : "The library is empty: make a device here with New device, or send one with To library."}</p>
        {:else if !shown.length}
          <p class="hint pad">Nothing matches.</p>
        {/if}
        {#each groups as g (g.key)}
          {@const all = g.lines.every((l) => ticks.includes(l.id))}
          {@const some = g.lines.some((l) => ticks.includes(l.id))}
          <!-- A group holds its heading and its rows (v0.8 E318): the heading sticks only while its rows are under it,
               and the next group pushes it off whole. -->
          <section class="grp">
          <div class="ghead">
            <button class="fold" onclick={() => fold(g.key)} title={folded.includes(g.key) ? "Show its devices" : "Fold it away"}>{folded.includes(g.key) ? "▸" : "▾"}</button>
            <input type="checkbox" checked={all} indeterminate={some && !all} onchange={(e) => (ticks = e.currentTarget.checked ? [...new Set([...ticks, ...g.lines.map((l) => l.id)])] : ticks.filter((t) => !g.lines.some((l) => l.id === t)))} title="Tick every device in the group" />
            <button class="gname" onclick={() => fold(g.key)}>{g.label} ({g.lines.length})</button>
          </div>
          {#if !folded.includes(g.key)}
            {#each g.lines as l (l.id)}
              {@const chips = deviceChips(l.dev, l.kind)}
              <!-- A row (v0.8 E290): its name, maker and part quiet beside it, how many use it at the right; under it, what
                   matters for its kind as small labelled chips, amber where one isn't set. Size and where it's kept are
                   on its page. -->
              <div class="item" class:picked={picked === l.id} data-device-row={l.id} role="button" tabindex="-1" onclick={() => pick(l.id)} onkeydown={() => {}}>
                <input type="checkbox" checked={ticks.includes(l.id)} onclick={(e) => e.stopPropagation()} onchange={(e) => tick(l.id, e.currentTarget.checked)} />
                <div class="what">
                  <div class="line1"><span class="name">{l.name}</span> <span class="m">{[l.maker, l.part].filter(Boolean).join(" · ")}</span></div>
                  {#if chips.length}<div class="chips">{#each chips as c (c.key)}<span class="chip" class:unset={c.unset}>{c.label} <b>{c.text}</b></span>{/each}</div>{/if}
                </div>
                <div class="side">
                  <span class="num" title={l.tags.length ? `Used by ${l.tags.join(", ")}` : "Not used"}>{l.used === null ? "–" : `${l.used} used`}</span>
                  {#if useLib && (l.status === "same" || l.status === "differs")}<span class="st {l.status}">{statusText(l.status)}</span>{/if}
                </div>
              </div>
            {/each}
          {/if}
          </section>
        {/each}
      </div>
    </div>
    <div class="page">
      {#if error || (tab === "library" && deviceLibrary.error)}<p class="error">{error || deviceLibrary.error}</p>{/if}
      {#if picked}
        <!-- The picked device's page (v0.8 E266, E290): its heading with what's done to it, then its blocks, edited where
             it lives, *Used by* among them. Over Simulate, a figure changed here moves its figures at once (E158). -->
        <DeviceProps {editor} rows={deviceRows(editor.project)} pick={editor.devicePick} where={whereText}>
          {#snippet actions()}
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
          {#snippet usedBlock()}
            <h4 class="uhead">Used by · {usedRows.length}</h4>
            <div class="usedby">
              {#each usedRows as r (r.key)}
                {@const at = targetOf(r.key)}
                <button class="link" disabled={!at} onclick={() => at && editor.goTo(at, { workbench: true })} title={at ? "Go to it on the drawing" : "Not drawn yet"}>{r.tag || r.what}</button>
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
  /* A list and a page (v0.8 E266). */
  .split {
    display: grid;
    grid-template-columns: minmax(340px, 420px) 1fr;
    gap: 14px;
    min-height: 420px;
  }
  .list {
    display: flex;
    flex-direction: column;
    min-width: 0;
    border-right: 1px solid var(--line);
    padding-right: 12px;
  }
  .list .bar select {
    flex: 1;
    min-width: 0;
  }
  .list .bar input[type="search"] {
    flex: 1;
  }
  .small {
    font-size: 12px;
    padding: 3px 8px;
  }
  .body {
    overflow: auto;
    max-height: 62vh;
  }
  .ghead {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 6px 2px 3px;
    border-bottom: 1px solid var(--line);
    background: var(--raised);
    position: sticky;
    top: 0;
    z-index: 1;
  }
  .item {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 6px;
    align-items: start;
    padding: 5px 4px 5px 22px;
    border-bottom: 1px solid var(--line);
    cursor: pointer;
  }
  .item:hover {
    background: var(--hover);
  }
  .item.picked {
    background: var(--picked);
  }
  .what {
    min-width: 0;
  }
  .what .name {
    font-weight: 600;
  }
  .what .line1 {
    display: flex;
    gap: 8px;
    align-items: baseline;
    flex-wrap: wrap;
  }
  .what .m {
    font-size: 12px;
    color: var(--text-3);
  }
  /* What matters for its kind (v0.8 E290): small labelled chips, amber where one isn't set. */
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-top: 4px;
  }
  .chip {
    font-size: 11px;
    color: var(--text-3);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 0 7px;
    line-height: 17px;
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
  .tabrow .primary {
    margin-bottom: 4px;
    background: var(--fill);
    color: var(--on-fill);
    border-color: var(--fill);
  }
  .side {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
    font-size: 12px;
    white-space: nowrap;
  }
  .page {
    min-width: 0;
    overflow: auto;
    max-height: 72vh;
  }
  .dprops {
    margin-top: 4px;
  }
  .usedby {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 10px;
    align-items: baseline;
  }
  /* *Used by* as the page's other blocks are headed (v0.8 E290). */
  .uhead {
    margin: 0 0 2px;
    padding-bottom: 4px;
    border-bottom: 1px solid var(--line);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-2);
  }
  .usedby .link {
    padding: 0;
  }
  .num {
    color: var(--text-3);
  }
  .fold,
  .gname {
    border: none;
    background: none;
    padding: 0 2px;
    cursor: pointer;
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
