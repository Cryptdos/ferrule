<script lang="ts">
  import { held } from "../keys";
  import { listKeys, onHead, revealPicked } from "../listkeys";
  import { tick as settled, untrack, type Snippet } from "svelte";
  /**
   * Equipment's *Parts* list (v0.8 E265, once Design's Devices view, v0.5 A70): everything drawn that needs a device,
   * grouped by kind (plant has its own list, *Plant*). A device is picked in a line's drop-down, or for the ticked lines
   * at once with *Set picked to…*; a line picked shows its page. Parts are made and deleted in Draft only. The devices
   * themselves are in the Devices window (v0.8 E266).
   */
  import { DEVICE_GROUPS, deviceRows, rowHasDevice, rowLeft, rowPlaced, stripDevices, type DeviceGroup, type DeviceRow } from "../../core/devicerows";
  import { markOf, type Mark } from "../checkdots";
  import { elementFlags } from "../checkdots";
  import type { Editor } from "../editor.svelte";
  import SortMenu from "./SortMenu.svelte";
  import CompactSwitch from "./CompactSwitch.svelte";
  import { natural } from "../../core/plantsort";

  let { editor, actions }: { editor: Editor; actions?: Snippet } = $props();

  /** Every row but plant, which is Equipment's *Plant* list (v0.8 E265). */
  const every = $derived(deviceRows(editor.project).filter((r) => r.group !== "plant"));
  /** Find, and *No device* or *Not placed* (v0.8 E265). */
  let q = $state("");
  let filter: "" | "nodevice" | "notplaced" | "check" = $state("");
  /** Check's dot on a part (v0.8 E348): a finding that picks it. */
  const flags = $derived(elementFlags(editor.findings));
  const flagOf = (r: DeviceRow) => (r.key.startsWith("el:") ? flags.get(r.key.slice(3)) : undefined);
  /**
   * Its row's mark, the one every list has (v0.9 E326; E68, E131's `markOf()`): *1*, amber, with no device yet; a finding
   * in its colour; *!* where Check's is all that's left. Before E326 a part's was a plain dot, its device *● none yet*.
   */
  function markFor(r: DeviceRow): Mark | undefined {
    const f = flagOf(r);
    const id = r.key.startsWith("el:") ? r.key.slice(3) : "";
    const said = f ? editor.findings.filter((x) => x.level !== "info" && (x.ids ?? []).includes(id)).map((x) => x.message).join("\n") : "";
    return markOf(rowLeft(r) ? 1 : 0, rowLeft(r) ? ["No device yet: pick one on its page, or tick it and Set device"] : [], f ? { level: f, said } : undefined);
  }
  const counts = $derived({ nodevice: every.filter(rowLeft).length, notplaced: every.filter((r) => !rowPlaced(editor.project, r.key)).length, check: every.filter((r) => flagOf(r)).length });
  const rows = $derived(
    every.filter((r) => {
      if (filter === "nodevice" && !rowLeft(r)) return false;
      if (filter === "notplaced" && rowPlaced(editor.project, r.key)) return false;
      if (filter === "check" && !flagOf(r)) return false;
      const t = q.trim().toLowerCase();
      return !t || [r.tag, r.what, r.type, r.device?.name ?? ""].join(" ").toLowerCase().includes(t);
    }),
  );
  const devices = $derived([...(editor.project.devices ?? [])].sort((a, b) => a.name.localeCompare(b.name)));
  const left = $derived(every.filter(rowLeft).length);
  /**
   * Parts as the plant list (v0.9 E367): *Sort by* its tag, what it is or its device, the same again reversing it, and
   * *Compact*, on to start (E363); kept on this machine, never in the project. Its kinds are its headings.
   */
  const PREFS = "ferrule.partsList";
  const SORTS = [
    { key: "tag", label: "Tag", hint: "By its tag, numbers as numbers" },
    { key: "what", label: "What it is", hint: "By what it is, then its tag" },
    { key: "device", label: "Device", hint: "By its device, none first, then its tag" },
  ] as const;
  type Prefs = { sort: string; desc: boolean; compact: boolean };
  function loadPrefs(): Prefs {
    try {
      const v = JSON.parse(localStorage.getItem(PREFS) ?? "{}");
      return { sort: SORTS.some((x) => x.key === v.sort) ? v.sort : "tag", desc: v.desc === true, compact: v.compact !== false };
    } catch {
      return { sort: "tag", desc: false, compact: true };
    }
  }
  let prefs: Prefs = $state(loadPrefs());
  function savePrefs() {
    try {
      localStorage.setItem(PREFS, JSON.stringify(prefs));
    } catch {
      /* kept for this session only */
    }
  }
  const sortBy = (k: string) => ((prefs = { ...prefs, desc: prefs.sort === k ? !prefs.desc : false, sort: k }), savePrefs());
  function order(a: DeviceRow, b: DeviceRow): number {
    const by = prefs.sort === "what" ? natural(a.what, b.what) : prefs.sort === "device" ? natural(a.device?.name ?? "", b.device?.name ?? "") : 0;
    const n = by || natural(a.tag, b.tag);
    return prefs.desc ? -n : n;
  }
  const groups = $derived(DEVICE_GROUPS.map((g) => ({ ...g, rows: rows.filter((r) => r.group === g.key).sort(order) })).filter((g) => g.rows.length));

  /** Folded groups, by key. Not saved. */
  let folded: string[] = $state([]);
  const allFolded = $derived(groups.length > 0 && groups.every((g) => folded.includes(g.key)));
  const fold = (k: string) => (folded = folded.includes(k) ? folded.filter((x) => x !== k) : [...folded, k]);
  /** The pick in sight (v0.9 E336): a part picked from outside the list unfolds its group and is scrolled to. */
  let scrollBox: HTMLElement | undefined = $state();
  $effect(() => {
    const key = editor.designPick.row;
    untrack(() => {
      const g = key ? every.find((r) => r.key === key)?.group : undefined;
      // A filter hiding its row is cleared, saying so (v0.9 E336, ruled 22 Dec 2026).
      const row = key ? every.find((r) => r.key === key) : undefined;
      if (row && !rows.includes(row) && (filter || q.trim())) {
        filter = "";
        q = "";
        editor.flash(`Filter cleared to show ${row.tag || row.what}`);
      }
      if (g && folded.includes(g)) fold(g);
      void settled().then(() => revealPicked(scrollBox));
    });
  });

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

  /**
   * A row clicked (v0.9 E325, P18): picked and its page opened; with Ctrl, ticked or unticked; with Shift, the range from
   * the last one ticked ticked, along the rows as they're shown. A strip's rows are never ticked (v0.9 E214).
   */
  let anchor = "";
  const shownKeys = $derived(groups.filter((g) => g.key !== "strips" && !folded.includes(g.key)).flatMap((g) => g.rows.map((r) => r.key)));
  function pickRow(r: DeviceRow, e?: MouseEvent) {
    const tickable = !r.key.startsWith("strip:");
    if (e && tickable && held(e, "list-tick")) {
      tick(r.key, !ticked(r.key));
      anchor = r.key;
      return;
    }
    if (e && tickable && held(e, "list-range")) {
      const from = shownKeys.indexOf(anchor || editor.designPick.row || r.key);
      const to = shownKeys.indexOf(r.key);
      if (from >= 0 && to >= 0) editor.deviceTicks = [...new Set([...editor.deviceTicks, ...shownKeys.slice(Math.min(from, to), Math.max(from, to) + 1)])];
      return;
    }
    editor.designPick = { plant: [], row: r.key };
    anchor = r.key;
  }
  /**
   * The ticked rows (v0.8 E348): *n picked · Set device · Like these · Clear* in the list's head. *Set device* gives them
   * all one device (those that suit every ticked row); *Like these* ticks every row of a type ticked; *Clear* lets go.
   */
  const tickedRows = $derived(every.filter((r) => ticked(r.key)));
  function likeThese() {
    const types = new Set(tickedRows.map((r) => r.type));
    editor.deviceTicks = [...new Set([...editor.deviceTicks, ...every.filter((r) => types.has(r.type)).map((r) => r.key)])];
  }
</script>

<div class="plist" class:compact={prefs.compact}>
  <!-- Parts' own, from the bar (v0.8 E348): with the list they act on. -->
  {#if actions}<div class="bar acts">{@render actions()}</div>{/if}
  {#if tickedRows.length}
    <!-- The ticked rows (v0.8 E348): set together, or more like them ticked. -->
    <div class="bar picked">
      <strong>{tickedRows.length} picked</strong>
      <button class:active={editor.ticksSetUp} onclick={() => (editor.ticksSetUp = !editor.ticksSetUp)} title="Give every ticked part the same device, as steps in the fly-out: its kind, what it says, then the device">Set device</button>
      <button onclick={likeThese} title="Tick every row of the kinds ticked">Like these</button>
      <button onclick={() => (editor.deviceTicks = [])} title="Let go of every ticked row">Clear</button>
    </div>
  {/if}
  <div class="bar find">
    <input type="search" placeholder="Find a part…" bind:value={q} aria-label="Find a part" />
    <span class="hint">{left} left of {every.length}</span>
    <SortMenu options={SORTS} sort={prefs.sort} desc={prefs.desc} onpick={sortBy} />
    <CompactSwitch checked={prefs.compact} onchange={(on) => ((prefs = { ...prefs, compact: on }), savePrefs())} />
    <!-- As the Devices window's (v0.9 E137). -->
    <button class="small foldall" disabled={!groups.length} onclick={() => (folded = allFolded ? [] : groups.map((g) => g.key))} title="Fold every group away, or open them all again">{allFolded ? "Expand all" : "Collapse all"}</button>
  </div>
  <!-- Its filters as chips (v0.8 E348). -->
  <div class="bar chips" role="group" aria-label="Show">
    <button class="chip" class:on={filter === ""} onclick={() => (filter = "")}>All</button>
    <button class="chip" class:on={filter === "nodevice"} onclick={() => (filter = "nodevice")}>No device {counts.nodevice}</button>
    <button class="chip" class:on={filter === "notplaced"} onclick={() => (filter = "notplaced")}>Not placed {counts.notplaced}</button>
    <button class="chip" class:on={filter === "check"} onclick={() => (filter = "check")} title="Check flags them">Check {counts.check}</button>
  </div>
  <div class="scroll" use:listKeys={{ editor, name: "Parts" }} bind:this={scrollBox}>
    {#if !every.length}
      <p class="hint pad">Nothing yet. Parts show here once they're drawn in Draft, modules once they're made.</p>
    {:else if !rows.length}
      <p class="hint pad">Nothing matches.</p>
    {/if}
    {#each groups as g (g.key)}
      <!-- A strip is given nothing itself (v0.9 E214): its terminals are, in its window, so its rows aren't ticked. -->
      {@const ticks = g.key !== "strips"}
      {@const all = g.rows.every((r) => ticked(r.key))}
      {@const some = g.rows.some((r) => ticked(r.key))}
      {@const gleft = g.rows.filter(rowLeft).length}
      <!-- A group's count of what's left (v0.9 E326): amber, red only where one of them is an error. -->
      {@const gerr = g.rows.some((r) => flagOf(r) === "error")}
      <!-- A click anywhere on it folds it (v0.9 E307), lit on hover as one button; its tick box does its own. -->
      <div class="ghead" role="button" tabindex="-1" aria-expanded={!folded.includes(g.key)} title={folded.includes(g.key) ? "Show its rows" : "Fold it away"} onclick={onHead(() => fold(g.key))} onkeydown={() => {}}>
        <span class="fold" aria-hidden="true">{folded.includes(g.key) ? "▸" : "▾"}</span>
        {#if ticks}<input type="checkbox" checked={all} indeterminate={some && !all} onchange={(e) => tickGroup(g.key, e.currentTarget.checked)} title="Tick every line in the group" />{:else}<span class="notick"></span>{/if}
        <span class="gname">{g.label} ({g.rows.length})</span>
        {#if gleft}<span class="left" class:error={gerr}>{gleft} left</span>{/if}
      </div>
      {#if !folded.includes(g.key)}
        {#each g.rows as r (r.key)}
          <div class="row" class:picked={editor.designPick.row === r.key} class:ticked={ticked(r.key)} role="button" tabindex="-1" onclick={(e) => pickRow(r, e)} onkeydown={() => {}}>
            {#if ticks}<input type="checkbox" tabindex="-1" checked={ticked(r.key)} onclick={(e) => ((anchor = r.key), e.stopPropagation())} onchange={(e) => tick(r.key, e.currentTarget.checked)} aria-label="Tick {r.tag}" />{:else}<span class="notick"></span>{/if}
            <span class="tag">{r.tag}</span>
            <span class="what">{r.what}</span>
            {#if r.key.startsWith("strip:")}
              <!-- A strip's devices are its terminals' (v0.8 E316): its row opens its window. -->
              {@const none = stripDevices(editor.project, r.tag).none}
              <button class="strip" onclick={(e) => (e.stopPropagation(), editor.openStrip(r.key.slice(6)))} title="Its terminals' devices, and its ends and markers, in the strip's window"
                >{rowHasDevice(r) ? (r.device?.name ?? "Terminals…") : `Terminals… (${none} with none)`}</button
              >
            {:else if !r.device && !rowLeft(r)}
              <!-- An earth bar needs none (v0.9 E213): its size is worked out. -->
              <span class="dev" title="Its size is worked out from its thread and its ways: a device is only for a bar of a size of its own">by its size</span>
            {:else}
              <!-- Its device as text (v0.8 E348): picked on its page. -->
              <span class="dev" class:none={!r.device} title={r.device ? r.device.name : "No device yet: pick one on its page, or tick it and Set device"}>{r.device ? r.device.name : "none yet"}</span>
            {/if}
            {#if markFor(r)}<span class="dot {markFor(r)!.level}" title={markFor(r)!.said}>{markFor(r)!.text}</span>{/if}
          </div>
        {/each}
      {/if}
    {/each}
  </div>
</div>

<style>
  /* Where a row has no tick (a strip), the column's kept. */
  .notick {
    flex: none;
    width: 13px;
    margin: 3px;
  }
  .foldall {
    flex: none;
    font-size: 12px;
    padding: 3px 8px;
  }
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
  .bar.acts,
  .bar.find {
    flex-wrap: wrap;
  }
  .bar input[type="search"] {
    flex: 1;
    min-width: 0;
  }
  /* The search on a line of its own (v0.9 E367), its count, order and Compact under it. */
  .bar.find input[type="search"] {
    flex: 1 1 100%;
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
    background: color-mix(in srgb, var(--raised) 60%, var(--panel)); /* reads as one scroll area (v0.9 E46): a tint off its panel */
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
    cursor: pointer;
  }
  /* Lit on hover as one button (v0.9 E307): the rows' hover over its own tint. */
  .ghead:hover {
    background-image: linear-gradient(var(--hover), var(--hover));
  }
  .fold {
    color: var(--text-2);
  }
  .gname {
    font-weight: 600;
  }
  .left {
    justify-self: end;
    color: var(--warn);
    font-size: 12px;
  }
  .left.error {
    color: var(--error);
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
  .dev.none {
    color: var(--text-3);
  }
  button.strip {
    text-align: left;
    justify-self: start;
  }
  /* Compact (v0.9 E367): a row on one line, its tag, what it is and its device in columns. */
  .compact .row {
    grid-template-columns: 22px minmax(70px, 0.8fr) minmax(0, 1.2fr) minmax(0, 1fr) auto;
    padding-top: 3px;
    padding-bottom: 3px;
  }
  .compact .row > input[type="checkbox"] {
    grid-row: auto;
    margin-top: 0;
    align-self: center;
  }
  .compact .row .what,
  .compact .row .dev,
  .compact .row button.strip {
    grid-column: auto;
  }
  .compact .row .dot {
    grid-column: 5;
  }
  /* The one mark (v0.9 E326), as the plant list's: a count in Check's colour, or *!*. */
  .dot {
    grid-column: 3;
    grid-row: 1;
    min-width: 16px;
    height: 16px;
    border-radius: 8px;
    padding: 0 4px;
    font-size: 10px;
    line-height: 16px;
    text-align: center;
    color: var(--on-accent);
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
