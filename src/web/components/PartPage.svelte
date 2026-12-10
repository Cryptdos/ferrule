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

  let { editor }: { editor: Editor } = $props();

  const rows = $derived(deviceRows(editor.project));
  const row = $derived(editor.designPick.row ? rows.find((r) => r.key === editor.designPick.row) : undefined);
  const dev = $derived(row?.device);
  const offered = $derived(row ? [...(editor.project.devices ?? [])].filter((d) => deviceSuits(d, row) || d.id === dev?.id).sort((a, b) => a.name.localeCompare(b.name)) : []);
  const says = $derived(dev ? kindColumns(dev.kind, [dev]).map((c) => ({ label: DEVICE_COL_LABELS[c], cell: deviceCell(dev, c, dev.kind) })) : []);
  const at = $derived(row ? rowTarget(editor.project, row.key) : undefined);
  const ticked = $derived(editor.deviceTicks.length);
</script>

<div class="ppage">
  {#if row}
    <div class="phead">
      <div class="who"><strong>{row.tag || row.type}</strong> <span>{row.what || row.type}</span></div>
      <span class="grow"></span>
      {#if at}<button onclick={() => editor.goTo(at, { workbench: true })} title="Go to it on the drawing">Go to it</button>{/if}
    </div>
    <div class="line">
      <span class="k">Device</span>
      <select value={dev?.id ?? ""} onchange={(e) => {
        const v = e.currentTarget.value;
        const key = row.key;
        editor.apply((p) => setDevices(p, [key], v || null));
      }}>
        <option value="">● none yet</option>
        {#each offered as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
      </select>
      {#if dev}<button class="link" onclick={() => editor.goToDevice(dev.id)} title="The Devices window with its device picked, to edit it">Go to device</button>{/if}
    </div>
    {#if dev}
      <!-- What its device says (v0.8 E265): read here, edited in the Devices window. -->
      <div class="says">
        {#each says as s (s.label)}<div class="kv"><span class="k">{s.label}</span><span class:unset={s.cell.unset}>{s.cell.text || "–"}</span></div>{/each}
        <div class="kv"><span class="k">Size mm</span><span>{sizeText(dev)}</span></div>
        {#if dev.colour}<div class="kv"><span class="k">Colour</span><span>{dev.colour}</span></div>{/if}
        {#if dev.maker || dev.part}<div class="kv"><span class="k">Maker · Part</span><span>{[dev.maker, dev.part].filter(Boolean).join(" · ")}</span></div>{/if}
      </div>
    {:else}
      <p class="hint">No device yet: pick one, or tick several in the list and use <em>Set picked to…</em>. A device is made in the Devices window: <!-- With no device, the Devices window itself (v0.8 E279). --><button class="link" onclick={() => editor.openDevices([])} title="The Devices window: make a device there, then pick it here">Devices →</button></p>
    {/if}
  {:else}
    <p class="hint">Pick a part in the list to see its page: its device, and what its device says. {#if ticked}{ticked} ticked: <em>Set picked to…</em> gives them all one.{/if} Parts are made and deleted in Draft.</p>
  {/if}
</div>

<style>
  .ppage {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px;
    overflow: auto;
    height: 100%;
  }
  .phead {
    display: flex;
    align-items: center;
    gap: 6px;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--line);
  }
  .who strong {
    font-size: 15px;
  }
  .who span {
    color: var(--text-2);
    margin-left: 4px;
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
