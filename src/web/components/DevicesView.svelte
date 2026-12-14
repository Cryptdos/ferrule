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
  import type { Editor } from "../editor.svelte";

  let { editor, actions }: { editor: Editor; actions?: Snippet } = $props();

  /** Every row but plant, which is Equipment's *Plant* list (v0.8 E265). */
  const every = $derived(deviceRows(editor.project).filter((r) => r.group !== "plant"));
  /** Find, and *No device* or *Not placed* (v0.8 E265). */
  let q = $state("");
  let filter: "" | "nodevice" | "notplaced" = $state("");
  const rows = $derived(
    every.filter((r) => {
      if (filter === "nodevice" && rowHasDevice(r)) return false;
      if (filter === "notplaced" && rowPlaced(editor.project, r.key)) return false;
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
  function setOne(r: DeviceRow, value: string) {
    let took: TookTerminals[] = [];
    editor.apply((p) => (took = setDevices(p, [r.key], value || null)));
    editor.designPick = { plant: [], row: r.key };
    // A plant given a device with terminals took them (v0.8 E267): a toast says what was done.
    if (took.length) editor.flash(took.map(tookTerminalsText).join("; "));
  }
  /** The devices offered in a row: those that suit it, and the one it has. */
  const offered = (r: DeviceRow) => devices.filter((d) => deviceSuits(d, r) || d.id === r.device?.id);
</script>

<div class="plist">
  <!-- Parts' own, from the bar (v0.8 E348): with the list they act on. -->
  {#if actions}<div class="bar acts">{@render actions()}</div>{/if}
  <div class="bar">
    <input type="search" placeholder="Find a part…" bind:value={q} aria-label="Find a part" />
    <select bind:value={filter} aria-label="Show">
      <option value="">All</option>
      <option value="nodevice">No device</option>
      <option value="notplaced">Not placed</option>
    </select>
    <span class="hint">{left} left of {every.length}</span>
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
              <select class:none={!r.device} value={r.device?.id ?? ""} onclick={(e) => e.stopPropagation()} onchange={(e) => setOne(r, e.currentTarget.value)}>
                <option value="">● none yet</option>
                {#each offered(r) as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
              </select>
            {/if}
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
  .row {
    display: grid;
    grid-template-columns: 22px minmax(7em, 12em) minmax(0, 1fr) minmax(12em, 18em);
    align-items: center;
    gap: 8px;
    padding: 4px 12px 4px 34px;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
    cursor: pointer;
  }
  .row.ticked {
    background: var(--raised);
  }
  .row.picked {
    background: var(--picked);
  }
  .tag {
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .what {
    color: var(--text-2);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  select.none,
  button.strip.none {
    color: var(--error);
  }
  button.strip {
    text-align: left;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
