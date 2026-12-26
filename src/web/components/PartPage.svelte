<script lang="ts">
  /**
   * Parts' right section (v0.9 E473, ruled 25 Dec 2026, 16:58, on mock-up 09; once a part's page and its fly-out, v0.8
   * E265, E348): the part picked in its grid, its head saying what it is and its device, then its device's card
   * (`PartDevice`); several picked, one device given to them all there. No fly-out: it was only for picking a device.
   * Parts are made and deleted in Draft only; a device is edited in the Devices window (E266).
   */
  import { deviceRows, rowNeedsDevice, rowTarget } from "../../core/devicerows";
  import type { Editor } from "../editor.svelte";
  import PartDevice from "./PartDevice.svelte";
  import Icon from "./Icon.svelte";
  import { dismiss } from "../dismiss";
  import { railTitle, stripPlacedSaid, stripsPlaced } from "../../core/termtable";
  import { stripTerminals, numberSeats } from "../../core/strips";
  import { displayTag } from "../../core/tags";

  let { editor }: { editor: Editor } = $props();

  const rows = $derived(deviceRows(editor.project));
  const row = $derived(editor.designPick.row ? rows.find((r) => r.key === editor.designPick.row) : undefined);
  const dev = $derived(row?.device);
  const at = $derived(row ? rowTarget(editor.project, row.key) : undefined);
  /** Several picked in the grid (v0.9 E473): one device given to them all. */
  const several = $derived(editor.deviceTicks.length > 1 ? rows.filter((r) => editor.deviceTicks.includes(r.key)) : []);
  const kindsOf = $derived([...new Set(several.map((r) => r.type))]);
  /** *Like these* (v0.8 E348): every part of the kinds picked picked too. */
  function likeThese() {
    const types = new Set(several.map((r) => r.type));
    editor.deviceTicks = rows.filter((r) => r.group !== "plant" && types.has(r.type)).map((r) => r.key);
  }
  /** An earth bar (v0.9 E213): its size is worked out, and a device is only for one of a size of its own. */
  const bySize = $derived(!!row && !rowNeedsDevice(row));
  let menu = $state(false);
  /** A terminal strip's row (v0.9 E411): its numbers placed, where it's laid, and Terminals…. */
  const stripRow = $derived(editor.designPick.row?.startsWith("strip:") ? stripsPlaced(editor.project).find((s) => `strip:${s.strip}` === editor.designPick.row) : undefined);
  const unplaced = $derived.by(() => {
    if (!stripRow) return [];
    const seats = numberSeats(editor.project);
    return stripTerminals(editor.project, stripRow.strip).filter((e) => !seats.has(e.id)).map((e) => displayTag(e, editor.project));
  });
</script>

<div class="prow">
<div class="ppage">
  {#if several.length > 1}
    <!-- Several picked in the grid (v0.9 E473): what they are, and one device given to them all. -->
    <div class="pt-phead">
      <span class="pt-tile"><Icon name="devices" size={18} /></span>
      <div class="pt-ptitle">
        <strong class="pt-tag">{several.length} parts picked</strong>
        <span class="pt-sub">{kindsOf.join(" · ")}</span>
      </div>
      <span class="grow"></span>
      <button onclick={likeThese} title="Pick every part of the kinds picked">Like these</button>
    </div>
    {#key several.map((r) => r.key).join(",")}<PartDevice {editor} keys={several.map((r) => r.key)} />{/key}
  {:else if stripRow}
    {@const s = stripRow}
    <!-- A terminal strip (v0.9 E411, ruled 13:27): its numbers are Draft's, its blocks the Terminals window's. -->
    <div class="pt-phead">
      <span class="pt-tile"><Icon name="terminals" size={18} /></span>
      <div class="pt-ptitle">
        <strong class="pt-tag">{s.strip}</strong>
        <span class="pt-sub">Terminal strip · {stripPlacedSaid(s)}</span>
      </div>
      <span class="grow"></span>
      <button onclick={() => editor.openStrips(s.rails[0]?.page.id ?? "", s.rails[0]?.rail.id ?? "", s.strip)} title="This strip in the Terminals window, where its blocks are edited">Terminals…</button>
    </div>
    <div class="pt-card">
      <div class="cbody">
        <div class="kv"><span class="k">Laid on</span><span>{s.rails.length ? s.rails.map((r) => railTitle(editor.project, r.page, r.rail)).join("; ") : "No rail yet: Terminals… lays it"}</span></div>
        <div class="kv"><span class="k">Numbers</span><span>{s.placed} of {s.numbers} placed on its blocks</span></div>
        {#if unplaced.length}<div class="kv"><span class="k">Not placed</span><span>{unplaced.join(", ")}</span></div>{/if}
        <p class="hint">Its numbers, strip and functions are Draft's; its blocks are set up in Terminals. No device is picked for it.</p>
      </div>
    </div>
  {:else if row}
    <!-- Its head (v0.8 E348): its tag, a line saying what it is and its device, and its icon buttons. -->
    <div class="pt-phead">
      <span class="pt-tile"><Icon name="devices" size={18} /></span>
      <div class="pt-ptitle">
        <strong class="pt-tag">{row.tag || row.type}</strong>
        <span class="pt-sub">{[row.what || row.type, dev ? dev.name : bySize ? "by its size" : "no device yet"].join(" · ")}</span>
      </div>
      <span class="grow"></span>
      <!-- Its *···* (v0.9 E57, P4, P5): what's needed now and then, not a text button among the icons. -->
      <span class="menu" use:dismiss={{ isOpen: () => menu, close: () => (menu = false) }}>
        <button class="icon" class:active={menu} aria-label="More" title="Go to it on the drawing" aria-haspopup="menu" onclick={() => (menu = !menu)}><Icon name="more" /></button>
        {#if menu}
          <span class="pt-items" role="menu">
            <button role="menuitem" disabled={!at} title={at ? "" : "Not drawn"} onclick={() => { menu = false; if (at) editor.goTo(at); }}>Go to it on the drawing</button>
          </span>
        {/if}
      </span>
    </div>
    {#key row.key}<PartDevice {editor} keys={[row.key]} />{/key}
  {:else}
    <p class="hint">Pick a part in the grid to see its device here; pick several to give them one device at once. Parts are made and deleted in Draft, devices edited in the Devices window.</p>
  {/if}
</div>
</div>

<style>
  /* The page and its fly-out (v0.8 E348). */
  .prow {
    position: relative;
    display: flex;
    height: 100%;
    min-height: 0;
  }
  .ppage {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 10px 12px;
    overflow: auto;
  }
  .menu {
    position: relative;
  }
  .pt-items {
    position: absolute;
    right: 0;
    top: 100%;
    z-index: 6;
    display: flex;
    flex-direction: column;
    min-width: 190px;
    padding: 4px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    box-shadow: 0 6px 16px var(--shadow);
  }
  .pt-items button:hover:not(:disabled) {
    background: var(--hover);
  }
  .cbody {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 8px 10px;
  }
  .grow {
    flex: 1;
  }
  .k {
    width: 90px;
    color: var(--text-2);
    font-size: 12px;
  }
  .kv {
    display: flex;
    gap: 8px;
    font-size: 13px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
</style>
