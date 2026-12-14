<script lang="ts">
  import type { Snippet } from "svelte";
  /**
   * Equipment's *Parts* list (v0.8 E265, once Design's Devices view, v0.5 A70): everything drawn that needs a device,
   * grouped by kind (plant has its own list, *Plant*). A device is picked in a line's drop-down, or for the ticked lines
   * at once with *Set picked to…*; a line picked shows its page. Parts are made and deleted in Draft only. The devices
   * themselves are in the Devices window (v0.8 E266).
   */
  import { DEVICE_GROUPS, deviceRows, deviceSuits, rowHasDevice, rowPlaced, type DeviceGroup, type DeviceRow } from "../../core/devicerows";
  import { setDevices, tookTerminalsText, type TookTerminals } from "../../core/ops";
  import { elementFlags } from "../checkdots";
  import type { Editor } from "../editor.svelte";

  let { editor, actions }: { editor: Editor; actions?: Snippet } = $props();

  /** Every row but plant, which is Equipment's *Plant* list (v0.8 E265). */
  const every = $derived(deviceRows(editor.project).filter((r) => r.group !== "plant"));
  /** Find, and *No device* or *Not placed* (v0.8 E265). */
  let q = $state("");
  let filter: "" | "nodevice" | "notplaced" | "check" = $state("");
  /** Check's dot on a part (v0.8 E348): a finding that picks it. */
  const flags = $derived(elementFlags(editor.findings));
  const flagOf = (r: DeviceRow) => (r.key.startsWith("el:") ? flags.get(r.key.slice(3)) : undefined);
  const counts = $derived({ nodevice: every.filter((r) => !rowHasDevice(r)).length, notplaced: every.filter((r) => !rowPlaced(editor.project, r.key)).length, check: every.filter((r) => flagOf(r)).length });
  const rows = $derived(
    every.filter((r) => {
      if (filter === "nodevice" && rowHasDevice(r)) return false;
      if (filter === "notplaced" && rowPlaced(editor.project, r.key)) return false;
      if (filter === "check" && !flagOf(r)) return false;
      const t = q.trim().toLowerCase();
      return !t || [r.tag, r.what, r.type, r.device?.name ?? ""].join(" ").toLowerCase().includes(t);
    }),
  );
  const devices = $derived([...(editor.project.devices ?? [])].sort((a, b) => a.name.localeCompare(b.name)));
  const left = $derived(every.filter((r) => !rowHasDevice(r)).length);
  const groups = $derived(DEVICE_GROUPS.map((g) => ({ ...g, rows: rows.filter((r) => r.group === g.key) })).filter((g) => g.rows.length));

  /** Folded groups, by key. Not saved. */
  let folded: string[] = $state([]);
  const fold = (k: string) => (folded = folded.includes(k) ? folded.filter((x) => x !== k) : [...folded, k]);

  const ticked = (k: string) => editor.deviceTicks.includes(k);
  function tick(k: string, on: boolean) {
    editor.deviceTicks = on ? [...new Set([...editor.deviceTicks, k])] : editor.deviceTicks.filter((x) => x !== k);
  }
  function tickGroup(g: DeviceGroup, on: boolean) {
    const keys = rows.filter((r) => r.group === g).map((r) => r.key);
    editor.deviceTicks = on ? [...new Set([...editor.deviceTicks, ...keys])] : editor.deviceTicks.filter((x) => !keys.includes(x));
  }
  // Ticks for rows that have gone (a part deleted) drop off.
  $effect(() => {
    const keys = new Set(every.map((r) => r.key));
    if (editor.deviceTicks.some((k) => !keys.has(k))) editor.deviceTicks = editor.deviceTicks.filter((k) => keys.has(k));
  });

  function pickRow(r: DeviceRow) {
    editor.designPick = { plant: [], row: r.key };
  }
  /**
   * The ticked rows (v0.8 E348): *n picked · Set device · Like these · Clear* in the list's head. *Set device* gives them
   * all one device (those that suit every ticked row); *Like these* ticks every row of a type ticked; *Clear* lets go.
   */
  const tickedRows = $derived(every.filter((r) => ticked(r.key)));
  const forTicked = $derived(devices.filter((d) => tickedRows.length && tickedRows.every((r) => deviceSuits(d, r))));
  function setTicked(value: string) {
    if (!value) return;
    let took: TookTerminals[] = [];
    // Setting ticked rows lets them go (v0.8 E109).
    if (editor.apply((p) => (took = setDevices(p, tickedRows.map((r) => r.key), value === "-" ? null : value)))) editor.deviceTicks = [];
    // A plant given a device with terminals took them (v0.8 E267): a toast says what was done.
    if (took.length) editor.flash(took.map(tookTerminalsText).join("; "));
  }
  function likeThese() {
    const types = new Set(tickedRows.map((r) => r.type));
    editor.deviceTicks = [...new Set([...editor.deviceTicks, ...every.filter((r) => types.has(r.type)).map((r) => r.key)])];
  }
</script>

<div class="plist">
  <!-- Parts' own, from the bar (v0.8 E348): with the list they act on. -->
  {#if actions}<div class="bar acts">{@render actions()}</div>{/if}
  {#if tickedRows.length}
    <!-- The ticked rows (v0.8 E348): set together, or more like them ticked. -->
    <div class="bar picked">
      <strong>{tickedRows.length} picked</strong>
      <select value="" onchange={(e) => (setTicked(e.currentTarget.value), (e.currentTarget.value = ""))} title="Give every ticked row the same device: those that suit them all">
        <option value="">Set device ▾</option>
        {#each forTicked as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
        <option value="-">No device</option>
      </select>
      <button onclick={likeThese} title="Tick every row of the kinds ticked">Like these</button>
      <button onclick={() => (editor.deviceTicks = [])} title="Let go of every ticked row">Clear</button>
    </div>
  {/if}
  <div class="bar">
    <input type="search" placeholder="Find a part…" bind:value={q} aria-label="Find a part" />
    <span class="hint">{left} left of {every.length}</span>
  </div>
  <!-- Its filters as chips (v0.8 E348). -->
  <div class="bar chips" role="group" aria-label="Show">
    <button class="chip" class:on={filter === ""} onclick={() => (filter = "")}>All</button>
    <button class="chip" class:on={filter === "nodevice"} onclick={() => (filter = "nodevice")}>No device {counts.nodevice}</button>
    <button class="chip" class:on={filter === "notplaced"} onclick={() => (filter = "notplaced")}>Not placed {counts.notplaced}</button>
    <button class="chip" class:on={filter === "check"} onclick={() => (filter = "check")} title="Check flags them">Check {counts.check}</button>
  </div>
  <div class="scroll">
    {#if !every.length}
      <p class="hint pad">Nothing yet. Parts show here once they're drawn in Draft, modules once they're made.</p>
    {:else if !rows.length}
      <p class="hint pad">Nothing matches.</p>
    {/if}
    {#each groups as g (g.key)}
      {@const all = g.rows.every((r) => ticked(r.key))}
      {@const some = g.rows.some((r) => ticked(r.key))}
      {@const gleft = g.rows.filter((r) => !rowHasDevice(r)).length}
      <div class="ghead">
        <button class="fold" onclick={() => fold(g.key)} title={folded.includes(g.key) ? "Show its rows" : "Fold it away"}>{folded.includes(g.key) ? "▸" : "▾"}</button>
        <input type="checkbox" checked={all} indeterminate={some && !all} onchange={(e) => tickGroup(g.key, e.currentTarget.checked)} title="Tick every line in the group" />
        <button class="gname" onclick={() => fold(g.key)}>{g.label} ({g.rows.length})</button>
        {#if gleft}<span class="left">{gleft} left</span>{/if}
      </div>
      {#if !folded.includes(g.key)}
        {#each g.rows as r (r.key)}
          <div class="row" class:picked={editor.designPick.row === r.key} class:ticked={ticked(r.key)} role="button" tabindex="-1" onclick={() => pickRow(r)} onkeydown={() => {}}>
            <input type="checkbox" checked={ticked(r.key)} onclick={(e) => e.stopPropagation()} onchange={(e) => tick(r.key, e.currentTarget.checked)} />
            <span class="tag">{r.tag}</span>
            <span class="what">{r.what}</span>
            {#if r.key.startsWith("strip:")}
              <!-- A strip's devices are its terminals' (v0.8 E316): its row opens its window. -->
              <button class="strip" class:none={!rowHasDevice(r)} onclick={(e) => (e.stopPropagation(), editor.openStrip(r.key.slice(6)))} title="Its terminals' devices, and its ends and markers, in the strip's window"
                >{rowHasDevice(r) ? (r.device?.name ?? "Terminals…") : "● Terminals…"}</button
              >
            {:else}
              <!-- Its device as text (v0.8 E348): picked on its page. -->
              <span class="dev" class:none={!r.device} title={r.device ? r.device.name : "No device yet: pick one on its page, or tick it and Set device"}>{r.device ? r.device.name : "● none yet"}</span>
            {/if}
            {#if flagOf(r)}<span class="dot {flagOf(r)}" title="Check flags it"></span>{/if}
          </div>
        {/each}
      {/if}
    {/each}
  </div>
</div>

<style>
  .plist {
    display: flex;
    flex-direction: column;
    min-height: 0;
    height: 100%;
  }
  .bar {
    display: flex;
    gap: 6px;
    align-items: center;
    padding: 8px 10px;
    border-bottom: 1px solid var(--line);
  }
  .bar.acts {
    flex-wrap: wrap;
  }
  .bar input[type="search"] {
    flex: 1;
    min-width: 0;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
  }
  .pad {
    padding: 10px 12px;
    margin: 0;
  }
  .scroll {
    overflow: auto;
    flex: 1;
  }
  .ghead {
    display: grid;
    grid-template-columns: 18px 22px auto 1fr;
    align-items: center;
    gap: 4px;
    padding: 5px 12px;
    background: var(--raised);
    border-bottom: 1px solid var(--line);
    font-size: 13px;
  }
  .fold,
  .gname {
    border: none;
    background: none;
    padding: 0;
    cursor: pointer;
    text-align: left;
    font: inherit;
  }
  .gname {
    font-weight: 600;
  }
  .left {
    justify-self: end;
    color: var(--error);
    font-size: 12px;
  }
  /* A part's row (v0.8 E348): its tick, its tag, what it is under it, then its device as text; Check's dot at its right. */
  .row {
    display: grid;
    grid-template-columns: 22px minmax(0, 1fr) auto;
    align-items: center;
    gap: 1px 8px;
    padding: 5px 12px 5px 26px;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
    cursor: pointer;
  }
  .row > input[type="checkbox"] {
    grid-row: 1 / span 3;
    align-self: start;
    margin-top: 3px;
  }
  .row.ticked {
    background: var(--raised);
  }
  .row.picked {
    background: var(--picked);
    box-shadow: inset 3px 0 0 var(--accent);
  }
  .tag {
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .what,
  .dev,
  button.strip {
    grid-column: 2 / -1;
    font-size: 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .what {
    color: var(--text-2);
  }
  .dev {
    color: var(--text);
  }
  .dev.none,
  button.strip.none {
    color: var(--warn);
  }
  button.strip {
    text-align: left;
    justify-self: start;
  }
  .dot {
    grid-column: 3;
    grid-row: 1;
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
  .dot.error {
    background: var(--error);
  }
  .dot.warning {
    background: var(--warn);
  }
  .bar.picked {
    background: var(--picked);
    flex-wrap: wrap;
  }
  .chips {
    flex-wrap: wrap;
    gap: 4px;
  }
  .chip {
    border-radius: 12px;
    padding: 1px 9px;
    font-size: 12px;
  }
  .chip.on {
    border-color: var(--accent);
    background: var(--picked);
    color: var(--accent);
  }
</style>
