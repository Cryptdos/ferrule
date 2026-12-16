<script lang="ts">
  /**
   * A part's page in Equipment (v0.8 E265): what it is, its device picked here, and what its device says (takes, draw,
   * poles, rating, size, colour). Ticked parts are set together with *Set picked to…*. Parts are made and deleted in
   * Draft only; a device is edited in the Devices window (E266).
   */
  import { deviceRows, deviceSuits, rowTarget } from "../../core/devicerows";
  import { deviceCell, kindColumns, sizeText, DEVICE_COL_LABELS } from "../../core/devices";
  import { setDevices } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import DeviceProps from "./DeviceProps.svelte";
  import DeviceSetUp from "./DeviceSetUp.svelte";
  import Flyout from "./Flyout.svelte";
  import Icon from "./Icon.svelte";
  import { dismiss } from "../dismiss";

  let { editor }: { editor: Editor } = $props();

  const rows = $derived(deviceRows(editor.project));
  const row = $derived(editor.designPick.row ? rows.find((r) => r.key === editor.designPick.row) : undefined);
  const dev = $derived(row?.device);
  const offered = $derived(row ? [...(editor.project.devices ?? [])].filter((d) => deviceSuits(d, row) || d.id === dev?.id).sort((a, b) => a.name.localeCompare(b.name)) : []);
  const says = $derived(dev ? kindColumns(dev.kind, [dev]).map((c) => ({ label: DEVICE_COL_LABELS[c], cell: deviceCell(dev, c, dev.kind) })) : []);
  const at = $derived(row ? rowTarget(editor.project, row.key) : undefined);
  const ticked = $derived(editor.deviceTicks.length);
  /** *Set up* (v0.8 E348): its device in the fly-out, for the part it was opened on. */
  let setUpFor = $state("");
  const setUp = $derived(!!row && setUpFor === row.key);
  const allRows = $derived(deviceRows(editor.project));
  let tab: "steps" | "edit" = $state("steps");
  let menu = $state(false);
</script>

<div class="prow">
<div class="ppage">
  {#if row}
    <!-- Its head (v0.8 E348): its tag, a line saying what it is and its device, and its icon buttons. -->
    <div class="phead">
      <span class="tile"><Icon name="devices" size={18} /></span>
      <div class="ptitle">
        <strong class="tag">{row.tag || row.type}</strong>
        <span class="sub">{[row.what || row.type, dev ? dev.name : "no device yet"].join(" · ")}</span>
      </div>
      <span class="grow"></span>
      <button class="icon" class:active={setUp} onclick={() => ((setUpFor = setUp ? "" : row.key), (tab = "steps"))} title="Set up: its device, as steps"><Icon name="setup" /></button>
      <!-- Its *···* (v0.9 E57, P4, P5): what's needed now and then, not a text button among the icons. -->
      <span class="menu" use:dismiss={{ isOpen: () => menu, close: () => (menu = false) }}>
        <button class="icon" class:active={menu} aria-label="More" title="Go to it on the drawing" aria-haspopup="menu" onclick={() => (menu = !menu)}><Icon name="more" /></button>
        {#if menu}
          <span class="items" role="menu">
            <button role="menuitem" disabled={!at} title={at ? "" : "Not drawn"} onclick={() => { menu = false; if (at) editor.goTo(at, { workbench: true }); }}>Go to it on the drawing</button>
          </span>
        {/if}
      </span>
    </div>
    <div class="card">
      <div class="chead">
        <span class="tile sm"><Icon name="devices" size={14} /></span>
        <strong>Device</strong>
        <span class="q" title="The real device it is: its size on the layout, what it takes and draws in Simulate, what it sets on the part. Pick one that suits it">?</span>
      </div>
      <div class="cbody">
        <div class="line">
          <select value={dev?.id ?? ""} onchange={(e) => {
            const v = e.currentTarget.value;
            const key = row.key;
            editor.apply((p) => setDevices(p, [key], v || null));
          }}>
            <option value="">● none yet</option>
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
        {:else}
          <p class="hint">No device yet: pick one, or tick several in the list and use <em>Set device</em>. A device is made with <em>New device</em> in the list's head, or in the Devices window: <!-- With no device, the Devices window itself (v0.8 E279). --><button class="link" onclick={() => editor.openDevices([])} title="The Devices window: make a device there, then pick it here">Devices →</button></p>
        {/if}
      </div>
    </div>
  {:else}
    <p class="hint">Pick a part in the list to see its page: its device, and what its device says. {#if ticked}{ticked} ticked: <em>Set device</em> in the list's head gives them all one.{/if} Parts are made and deleted in Draft.</p>
  {/if}
</div>
{#if editor.ticksSetUp && editor.deviceTicks.length}
  <!-- The ticked parts' device, set together (v0.8 E348: Set device), as steps. -->
  <Flyout title="Set device: {editor.deviceTicks.length} picked" hint="every ticked part · Esc closes it" icon="devices" onclose={() => (editor.ticksSetUp = false)}>
    <DeviceSetUp {editor} keys={editor.deviceTicks} />
  </Flyout>
{:else if row && setUp}
  <!-- Its device as steps (v0.8 E348), and the device itself edited on its second tab. -->
  <Flyout title="Set up: {row.tag || row.type}" hint="{row.what || row.type} · Esc closes it" icon="devices" onclose={() => (setUpFor = "")}>
    {#snippet tabs()}
      <button class="ftab" class:on={tab === "steps"} onclick={() => (tab = "steps")}>Its device</button>
      {#if dev}<button class="ftab" class:on={tab === "edit"} onclick={() => (tab = "edit")} title="Every part given it follows">Edit {dev.name}</button>{/if}
    {/snippet}
    {#if tab === "edit" && dev}
      <DeviceProps {editor} rows={allRows} pick={{ device: dev.id }} />
    {:else}
      {#key row.key}<DeviceSetUp {editor} keys={[row.key]} />{/key}
    {/if}
  </Flyout>
{/if}
</div>

<style>
  button.ftab {
    border: none;
    border-bottom: 2px solid transparent;
    border-radius: 0;
    background: none;
    padding: 6px 10px;
    color: var(--text-2);
  }
  button.ftab.on {
    color: var(--accent);
    border-bottom-color: var(--accent);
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
  .items {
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
  .items button {
    text-align: left;
    border: none;
    background: none;
  }
  .items button:hover:not(:disabled) {
    background: var(--hover);
  }
  .phead {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .ptitle {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .tag {
    font-size: 16px;
  }
  .sub {
    font-size: 12px;
    color: var(--text-2);
  }
  /* Icon tiles only on heads (v0.8 E348): accent on picked. */
  .tile {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 6px;
    background: var(--picked);
    color: var(--accent);
    flex: none;
  }
  .tile.sm {
    width: 22px;
    height: 22px;
    border-radius: 5px;
  }
  .card {
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
  }
  .chead {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    border-bottom: 1px solid var(--line);
  }
  .cbody {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 8px 10px;
  }
  .q {
    display: inline-grid;
    place-items: center;
    width: 16px;
    height: 16px;
    border: 1px solid var(--line-strong);
    border-radius: 50%;
    font-size: 11px;
    color: var(--text-3);
    cursor: help;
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
