<script lang="ts">
  /**
   * What several picked plant share, edited together (v0.9 E316, E311's rule in Design's lists): *Device*, offering only
   * devices that suit them all; *Put on network*, a LAN or a bus for all of them at once; and the other settings they
   * share, *Connects by*, *Mark* and *Power*. Where theirs differ it says *(mixed)* and nothing is lit. One change sets
   * them all, as one undo. What's one plant's alone (its tag, its points) isn't here.
   */
  import { CONNECTS, PLANT_MARKS, type PlantItem, type PlantMark } from "../../core/model";
  import { setDevices, tookTerminalsText, updatePlant, type TookTerminals } from "../../core/ops";
  import { deviceRows, deviceSuits } from "../../core/devicerows";
  import { setPlantDesign } from "../../core/design";
  import { putOnNetwork } from "../../core/network";
  import type { Editor } from "../editor.svelte";

  let { editor, many }: { editor: Editor; many: PlantItem[] } = $props();
  const MIXED = "\u0000mixed";
  const ids = $derived(many.map((p) => p.id));
  /** One value where they all have it, else MIXED. */
  const shared = <T,>(f: (p: PlantItem) => T): T | typeof MIXED => (many.every((p) => f(p) === f(many[0]!)) ? f(many[0]!) : MIXED);

  const rows = $derived(deviceRows(editor.project).filter((r) => ids.some((id) => r.key === `plant:${id}`)));
  /** Only the devices that suit every one of them. */
  const offered = $derived([...(editor.project.devices ?? [])].filter((d) => rows.length === many.length && rows.every((r) => deviceSuits(d, r))).sort((a, b) => a.name.localeCompare(b.name)));
  const device = $derived(shared((p) => p.device ?? ""));
  function giveDevice(id: string) {
    let took: TookTerminals[] = [];
    editor.apply((p) => (took = setDevices(p, ids.map((x) => `plant:${x}`), id || null)));
    if (took.length) editor.flash(took.map(tookTerminalsText).join("; "));
  }

  const nets = $derived(editor.project.networks ?? []);
  const network = $derived(shared((p) => p.network ?? ""));
  const connects = $derived(shared((p) => p.connects ?? "hardwired"));
  const mark = $derived(shared((p) => p.mark ?? ""));
  const power = $derived(shared((p) => p.power ?? "none"));
  function setPower(v: "none" | "others" | "panel") {
    editor.apply((p) => ids.forEach((id) => updatePlant(p, id, { power: v, ...(v !== "panel" ? { powerPoints: [] } : {}) })));
  }
</script>

<div class="card">
  <div class="chead"><strong>What they share</strong><span class="dim">{many.length} picked · one change sets them all</span></div>
  <div class="cbody">
    <label class="row">
      <span class="k">Device</span>
      <select value={device} onchange={(e) => e.currentTarget.value !== MIXED && giveDevice(e.currentTarget.value)} title="Only the devices that suit them all">
        {#if device === MIXED}<option value={MIXED} disabled>(mixed)</option>{/if}
        <option value="">None yet</option>
        {#each offered as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
      </select>
      {#if !offered.length}<span class="dim">no device suits them all</span>{/if}
    </label>
    <label class="row">
      <span class="k">Put on network</span>
      <select value={network} onchange={(e) => { const v = e.currentTarget.value; if (v !== MIXED) editor.apply((p) => putOnNetwork(p, ids, v)); }} title="Every one of them on this LAN or bus at once">
        {#if network === MIXED}<option value={MIXED} disabled>(mixed)</option>{/if}
        <option value="">None</option>
        {#each nets as n (n.id)}<option value={n.id}>{n.name || "(unnamed)"}{n.protocol ? ` · ${n.protocol}` : ""}</option>{/each}
      </select>
      {#if !nets.length}<span class="dim">no networks yet: + Network in Network</span>{/if}
    </label>
    <div class="row">
      <span class="k">Connects by</span>
      <span class="chips">
        {#each CONNECTS as c (c.value)}<button class="chip" class:on={connects === c.value} onclick={() => editor.apply((p) => ids.forEach((id) => setPlantDesign(p, id, { connects: c.value })))}>{c.label}</button>{/each}
        {#if connects === MIXED}<span class="dim">(mixed)</span>{/if}
      </span>
    </div>
    <label class="row">
      <span class="k">Mark</span>
      <select value={mark} onchange={(e) => { const v = e.currentTarget.value; if (v !== MIXED) editor.apply((p) => ids.forEach((id) => setPlantDesign(p, id, { mark: v as PlantMark | "" }))); }}>
        {#if mark === MIXED}<option value={MIXED} disabled>(mixed)</option>{/if}
        <option value="">No mark</option>
        {#each PLANT_MARKS as m (m.value)}<option value={m.value}>{m.label}</option>{/each}
      </select>
    </label>
    <div class="row">
      <span class="k">Power</span>
      <span class="chips">
        <button class="chip" class:on={power === "none"} onclick={() => setPower("none")}>None</button>
        <button class="chip" class:on={power === "others"} onclick={() => setPower("others")} title="Each view prints POWER BY OTHERS">By others</button>
        <button class="chip" class:on={power === "panel"} onclick={() => setPower("panel")} title="Its power points are ticked on each plant's own set-up">From the panel</button>
        {#if power === MIXED}<span class="dim">(mixed)</span>{/if}
      </span>
    </div>
  </div>
</div>

<style>
  .card {
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
  }
  .chead {
    display: flex;
    align-items: baseline;
    gap: 8px;
    padding: 8px 12px;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
  }
  .cbody {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }
  .k {
    width: 8.5em;
    font-size: 12px;
    color: var(--text-2);
  }
  .dim {
    font-size: 12px;
    color: var(--text-3);
  }
  .chips {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }
  .chip {
    border: 1px solid var(--line-strong);
    border-radius: 14px;
    padding: 2px 10px;
    font-size: 12px;
    background: var(--panel);
  }
  .chip.on {
    border-color: var(--accent);
    background: var(--picked);
    color: var(--accent);
  }
</style>
