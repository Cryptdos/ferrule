<script lang="ts">
  /**
   * A part's page in Equipment (v0.8 E265): what it is, its device picked here, and what its device says (takes, draw,
   * poles, rating, size, colour). Ticked parts are set together with *Set picked to…*. Parts are made and deleted in
   * Draft only; a device is edited in the Devices window (E266).
   */
  import { deviceRows, deviceSuits, rowNeedsDevice, rowTarget } from "../../core/devicerows";
  import { deviceCell, kindColumns, sizeText, DEVICE_COL_LABELS } from "../../core/devices";
  import { setDevices } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import DeviceSetUp from "./DeviceSetUp.svelte";
  import PartsPicked from "./PartsPicked.svelte";
  import Flyout from "./Flyout.svelte";
  import Icon from "./Icon.svelte";
  import { dismiss } from "../dismiss";
  import { railTitle, stripPlacedSaid, stripsPlaced } from "../../core/termtable";
  import { stripTerminals, numberSeats } from "../../core/strips";
  import { displayTag } from "../../core/tags";

  let { editor }: { editor: Editor } = $props();

  const rows = $derived(deviceRows(editor.project));
  const row = $derived(editor.designPick.row ? rows.find((r) => r.key === editor.designPick.row) : undefined);
  const dev = $derived(row?.device);
  const offered = $derived(row ? [...(editor.project.devices ?? [])].filter((d) => deviceSuits(d, row) || d.id === dev?.id).sort((a, b) => a.name.localeCompare(b.name)) : []);
  const says = $derived(dev ? kindColumns(dev.kind, [dev]).map((c) => ({ label: DEVICE_COL_LABELS[c], cell: deviceCell(dev, c, dev.kind) })) : []);
  const at = $derived(row ? rowTarget(editor.project, row.key) : undefined);
  const ticked = $derived(editor.deviceTicks.length);
  /** An earth bar (v0.9 E213): its size is worked out, and a device is only for one of a size of its own. */
  const bySize = $derived(!!row && !rowNeedsDevice(row));
  /**
   * *Set up* (v0.8 E348): its device in the fly-out, for the part it was opened on: from its page, or from the Picked
   * page (v0.9 E384), over it, the ticks kept, so closing it comes back to the Picked list.
   */
  let setUpFor = $state("");
  const setUp = $derived(!!row && setUpFor === row.key);
  const fly = $derived(setUpFor ? rows.find((r) => r.key === setUpFor) : undefined);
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
  {#if editor.deviceTicks.length > 1}
    <!-- Several ticked (v0.9 E364, E367): the page lists them, a row each. -->
    <PartsPicked {editor} onsetup={(k) => (setUpFor = k)} />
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
      <button class="icon" class:active={setUp} onclick={() => (setUpFor = setUp ? "" : row.key)} title="Set up: its device, as steps"><Icon name="setup" /></button>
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
    <div class="pt-card">
      <div class="pt-chead">
        <span class="pt-tile sm"><Icon name="devices" size={14} /></span>
        <strong>Device</strong>
        <span class="pt-q" title="The real device it is: its size on the layout, what it takes and draws in Simulate, what it sets on the part. Pick one that suits it">?</span>
      </div>
      <div class="cbody">
        <div class="line">
          <select value={dev?.id ?? ""} onchange={(e) => {
            const v = e.currentTarget.value;
            const key = row.key;
            editor.apply((p) => setDevices(p, [key], v || null));
          }}>
            <option value="">{bySize ? "By its size" : "● none yet"}</option>
            {#each offered as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
          </select>
        </div>
        {#if dev}
          <!-- What its device says (v0.8 E265): read here, edited in the fly-out (v0.8 E348). -->
          <div class="says">
            {#each says as s (s.label)}<div class="kv"><span class="k">{s.label}</span><span class:unset={s.cell.unset}>{s.cell.text || "–"}</span></div>{/each}
            <div class="kv"><span class="k">Size mm</span><span>{sizeText(dev)}</span></div>
            {#if dev.colour}<div class="kv"><span class="k">Colour</span><span>{dev.colour}</span></div>{/if}
            {#if dev.maker || dev.part}<div class="kv"><span class="k">Maker · Part</span><span>{[dev.maker, dev.part].filter(Boolean).join(" · ")}</span></div>{/if}
          </div>
        {:else if bySize}
          <p class="hint">Its size is worked out from its thread and its ways, and it's on the bill by it. Pick a device only for a bar of a size of its own, which it then takes.</p>
        {:else}
          <p class="hint">No device yet: pick one, or tick several in the list and give them one in <em>What they share</em>. A device is made with <em>New device</em> in the list's head, or in the Devices window: <!-- With no device, the Devices window itself (v0.8 E279). --><button class="link" onclick={() => editor.openDevices([])} title="The Devices window: make a device there, then pick it here">Devices →</button></p>
        {/if}
      </div>
    </div>
  {:else}
    <p class="hint">Pick a part in the list to see its page: its device, and what its device says. {#if ticked}{ticked} ticked: with more ticked, <em>What they share</em> on their page gives them all one device.{/if} Parts are made and deleted in Draft.</p>
  {/if}
</div>
{#if fly}
  <!-- Its device as steps (v0.8 E348), and only them (v0.9 E334: no tab bar; its device was edited on a second tab, a
       second place for what's the Devices window's, R48). Once one is picked, *Edit in Devices →*, as a point's says. -->
  <Flyout title="Part: {fly.tag || fly.type}" hint="{fly.what || fly.type} · Esc closes it" icon="devices" onclose={() => (setUpFor = "")} done>
    {#key fly.key}<DeviceSetUp {editor} keys={[fly.key]} />{/key}
    {#if fly.device}{@const fd = fly.device}<p class="note">What it takes, draws and sets are its device's, {fd.name}. Set on its device. <button class="link" onclick={() => editor.goToDevice(fd.id)} title="The Devices window with its device picked, to edit it: every part given it follows">Edit in Devices →</button></p>{/if}
  </Flyout>
{/if}
</div>

<style>
  /* Under its steps (v0.9 E334): whose its device's figures are, and where it's edited. */
  .note {
    margin: 10px 2px 0;
    font-size: 12px;
    color: var(--text-2);
  }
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
  .line {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .k {
    width: 90px;
    color: var(--text-2);
    font-size: 12px;
  }
  .says {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .kv {
    display: flex;
    gap: 8px;
    font-size: 13px;
  }
  .unset {
    color: var(--warn);
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
</style>
