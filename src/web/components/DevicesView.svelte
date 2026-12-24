<script lang="ts">
  import { held } from "../keys";
  import { revealPicked } from "../listkeys";
  import { tick as settled, untrack, type Snippet } from "svelte";
  /**
   * Equipment's *Parts* list (v0.8 E265, once Design's Devices view, v0.5 A70): everything drawn that needs a device,
   * grouped by kind (plant has its own list, *Plant*). A device is picked in a line's drop-down, or for the ticked lines
   * at once with *Set picked to…*; a line picked shows its page. Parts are made and deleted in Draft only. The devices
   * themselves are in the Devices window (v0.8 E266).
   */
  import { DEVICE_GROUPS, deviceRows, rowLeft, rowPlaced, type DeviceRow } from "../../core/devicerows";
  import { markOf, type Mark } from "../checkdots";
  import { elementFlags } from "../checkdots";
  import type { Editor } from "../editor.svelte";
  import DesignList, { type ListGroup, type ListRow } from "./DesignList.svelte";
  import { natural } from "../../core/plantsort";
  import { stripPlacedSaid, stripsPlaced, type StripPlaced } from "../../core/termtable";

  let { editor, actions }: { editor: Editor; actions?: Snippet } = $props();

  /** Every row but plant, which is Equipment's *Plant* list (v0.8 E265). */
  const every = $derived(deviceRows(editor.project).filter((r) => r.group !== "plant"));
  /** Find, and *No device* or *Not placed* (v0.8 E265). */
  let q = $state("");
  let filter = $state("");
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
  /**
   * Its terminal strips (v0.9 E411, ruled 13:27): a row each, how many of its numbers are placed on its blocks and the
   * rails it's on (*15 of 17 placed, rail 5*), with *Terminals…*; never ticked, as no device is picked for one.
   */
  const strips = $derived(stripsPlaced(editor.project));
  const stripLeft = (s: StripPlaced) => s.numbers - s.placed;
  const stripsShown = $derived(
    strips.filter((s) => {
      if (filter === "nodevice" || filter === "check") return false;
      if (filter === "notplaced" && !stripLeft(s)) return false;
      const t = q.trim().toLowerCase();
      return !t || [s.strip, stripPlacedSaid(s)].join(" ").toLowerCase().includes(t);
    }),
  );
  /** A strip's Terminals… (v0.9 E411): the window on its rail, else asking for one. */
  function openStrip(s: StripPlaced) {
    const r = s.rails[0];
    editor.openStrips(r?.page.id ?? "", r?.rail.id ?? "", s.strip);
  }
  const counts = $derived({ nodevice: every.filter(rowLeft).length, notplaced: every.filter((r) => !rowPlaced(editor.project, r.key)).length + strips.filter(stripLeft).length, check: every.filter((r) => flagOf(r)).length });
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

  /** Its groups and rows for the parent list (v0.9 E383). */
  const listGroups: ListGroup[] = $derived([
    ...groups.map((g) => ({
      key: g.key,
      tickable: true,
      tickTitle: "Tick every line in the group",
      rows: g.rows.map((r) => ({ key: r.key, tag: r.tag, what: r.what, mark: markFor(r), picked: editor.designPick.row === r.key, ticked: ticked(r.key), tickable: true })),
    })),
    ...(stripsShown.length
      ? [
          {
            key: "strips",
            tickable: false,
            rows: stripsShown.map((s) => ({
              key: `strip:${s.strip}`,
              tag: s.strip,
              what: stripPlacedSaid(s),
              mark: markOf(stripLeft(s), stripLeft(s) ? [`${stripLeft(s)} of its numbers on no block yet: place them in Terminals`] : []),
              picked: editor.designPick.row === `strip:${s.strip}`,
              ticked: false,
              tickable: false,
            })),
          },
        ]
      : []),
  ]);
  /** Folded groups, by key. Not saved. */
  let folded: string[] = $state([]);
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
  /** A group's box, or Compact's over every row shown (v0.9 E325): those rows ticked, or let go. */
  function tickKeys(keys: string[], on: boolean) {
    editor.deviceTicks = on ? [...new Set([...editor.deviceTicks, ...keys])] : editor.deviceTicks.filter((x) => !keys.includes(x));
  }
  // Ticks for rows that have gone (a part deleted) drop off.
  $effect(() => {
    const keys = new Set(every.map((r) => r.key));
    if (editor.deviceTicks.some((k) => !keys.has(k))) editor.deviceTicks = editor.deviceTicks.filter((k) => keys.has(k));
  });

  /**
   * A row clicked (v0.9 E325, P18): picked and its page opened; with Ctrl, ticked or unticked; with Shift, the range from
   * the last one ticked ticked, along the rows as they're shown.
   */
  let anchor = "";
  const shownKeys = $derived(groups.filter((g) => !folded.includes(g.key)).flatMap((g) => g.rows.map((r) => r.key)));
  function pickRow(key: string, e?: MouseEvent) {
    // A strip's row (v0.9 E411): its page, nothing ticked.
    if (key.startsWith("strip:")) {
      editor.deviceTicks = [];
      editor.designPick = { plant: [], row: key };
      return;
    }
    const r = every.find((x) => x.key === key)!;
    if (e && held(e, "list-tick")) {
      tick(r.key, !ticked(r.key));
      anchor = r.key;
      return;
    }
    if (e && held(e, "list-range")) {
      const from = shownKeys.indexOf(anchor || editor.designPick.row || r.key);
      const to = shownKeys.indexOf(r.key);
      if (from >= 0 && to >= 0) editor.deviceTicks = [...new Set([...editor.deviceTicks, ...shownKeys.slice(Math.min(from, to), Math.max(from, to) + 1)])];
      return;
    }
    // A plain click (v0.9 E386): the ticks let go, that one ticked and its page open, as the plant list's (E325). It
    // left the ticks, so the Picked page stayed.
    editor.deviceTicks = [r.key];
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

<!-- On the one parent list (v0.9 E383), as Equipment's is: its head, search, chips, rows and Compact are DesignList's;
     Parts' own are its kinds' headings with what's left, a part's device as its third cell, and its ticked rows' bar. -->
<DesignList
  {editor}
  name="Parts"
  groups={listGroups}
  columns={["Tag", "What it is", "Device", "Check"]}
  chips={[
    { key: "", label: "All" },
    { key: "nodevice", label: `No device ${counts.nodevice}` },
    { key: "notplaced", label: `Not placed ${counts.notplaced}` },
    { key: "check", label: `Check ${counts.check}`, title: "Check flags them" },
  ]}
  bind:filter
  bind:q
  placeholder="Find a part…"
  {prefs}
  sorts={SORTS}
  onsort={sortBy}
  oncompact={(on) => ((prefs = { ...prefs, compact: on }), savePrefs())}
  folded={(k) => folded.includes(k)}
  onfold={fold}
  onfoldall={(ks, f) => (folded = f ? [...ks] : [])}
  onrow={(e, r) => pickRow(r.key, e)}
  ontick={(r) => tick(r.key, !ticked(r.key))}
  ontickall={tickKeys}
  thirdShrinks
  markWidth={40}
  tickAllTitle="Tick every part shown"
  bind:scrollBox
>
  {#snippet head()}
    <!-- Parts' own, from the bar (v0.8 E348): with the list they act on. -->
    {#if actions}{@render actions()}{/if}
  {/snippet}
  {#snippet bars()}
    {#if tickedRows.length}
      <!-- The ticked rows (v0.8 E348): more like them ticked, or let go. Their device is set in what they share, on the
           Picked page (v0.9 E383, F24). -->
      <div class="bar picked">
        <strong>{tickedRows.length} picked</strong>
        <button onclick={likeThese} title="Tick every row of the kinds ticked">Like these</button>
        <button onclick={() => (editor.deviceTicks = [])} title="Let go of every ticked row">Clear</button>
      </div>
    {/if}
  {/snippet}
  {#snippet find()}
    <span class="hint">{left} left of {every.length}</span>
  {/snippet}
  {#snippet empty()}
    {#if !every.length}
      <p class="hint pad">Nothing yet. Parts show here once they're drawn in Draft, modules once they're made.</p>
    {:else if !rows.length}
      <p class="hint pad">Nothing matches.</p>
    {/if}
  {/snippet}
  {#snippet ghead(lg: ListGroup)}
    {#if lg.key === "strips"}
      <!-- Its terminal strips (v0.9 E411): what's left, the numbers on no block yet. -->
      {@const sleft = stripsShown.reduce((a, s) => a + stripLeft(s), 0)}
      <span class="gname">Terminal strips ({stripsShown.length})</span>
      {#if sleft}<span class="left">{sleft} not placed</span>{/if}
    {:else}
    {@const g = groups.find((x) => x.key === lg.key)!}
    {@const gleft = g.rows.filter(rowLeft).length}
    <!-- A group's count of what's left (v0.9 E326): amber, red only where one of them is an error. -->
    <span class="gname">{g.label} ({g.rows.length})</span>
    {#if gleft}<span class="left" class:error={g.rows.some((r) => flagOf(r) === "error")}>{gleft} left</span>{/if}
    {/if}
  {/snippet}
  {#snippet third(lr: ListRow)}
    {@const s = lr.key.startsWith("strip:") ? strips.find((x) => `strip:${x.strip}` === lr.key) : undefined}
    {@const r = every.find((x) => x.key === lr.key)}
    {#if s}
      <!-- A strip's (v0.9 E411): no device; its Terminals… in its place. -->
      <button class="termb" title="This strip in the Terminals window, where its blocks are edited" onclick={(e) => { e.stopPropagation(); openStrip(s); }}>Terminals…</button>
    {:else if !r}
      <span></span>
    {:else if !r.device && !rowLeft(r)}
      <!-- An earth bar needs none (v0.9 E213): its size is worked out. -->
      <span class="dev" title="Its size is worked out from its thread and its ways: a device is only for a bar of a size of its own">by its size</span>
    {:else}
      <!-- Its device as text (v0.8 E348): picked on its page. -->
      <span class="dev" class:none={!r.device} title={r.device ? r.device.name : "No device yet: pick one on its page, or tick it and set it in what they share"}>{r.device ? r.device.name : "none yet"}</span>
    {/if}
  {/snippet}
</DesignList>

<style>
  .hint {
    font-size: 12px;
    color: var(--text-3);
  }
  .pad {
    padding: 10px 12px;
    margin: 0;
  }
  .gname {
    font-weight: 600;
  }
  .left {
    margin-left: auto;
    color: var(--warn);
    font-size: 12px;
  }
  .left.error {
    color: var(--error);
  }
  /* A strip's Terminals… (v0.9 E411), in its third cell, small. */
  .termb {
    padding: 0 6px;
    font-size: 11px;
    line-height: 18px;
  }
  /* Its third cell: its device as text, cut short in its column. */
  .dev {
    min-width: 0;
    font-size: 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .dev {
    color: var(--text);
  }
  .dev.none {
    color: var(--text-3);
  }
  /* The ticked rows' bar (v0.8 E348), under the list's head. */
  .bar.picked {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    padding: 8px 10px;
    border-bottom: 1px solid var(--line);
    background: var(--picked);
  }
</style>
