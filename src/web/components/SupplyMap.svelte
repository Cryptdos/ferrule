<script lang="ts">
  /**
   * Every supply in the panel and what each is made from (v0.9 E868): from the incomer down, a transformer or a power supply at
   * each step, its conductors as spots of their own colours. What's there with *Earth* picked, or nothing. A press on one picks it.
   */
  import { supplyMap, type SupplyPic } from "../../core/supplypicture";
  import { swatchCss } from "../../core/wirecolours";

  let { pics, onsupply, onpart }: { pics: ReadonlyMap<string, SupplyPic>; onsupply: (id: string) => void; onpart: (ref: string) => void } = $props();
</script>

<div class="map">
  <div class="head">The panel's supplies</div>
  {#each supplyMap(pics) as { pic: p, depth } (p.supply.id)}
    <div class="row" style:padding-left="{depth * 20 + 6}px">
      {#if depth}<i>└</i>{/if}
      {#if p.source}<button class="by" onclick={() => onpart(p.source!.part.ref)} title="Go to it">{p.source.part.tag}</button><i>→</i>{/if}
      <button onclick={() => onsupply(p.supply.id)} title="Pick it"><strong>{p.supply.name}</strong><span class="volts">{p.supply.voltage ? `${p.supply.voltage} V` : "no voltage"}</span></button>
      <span class="grow"></span>
      {#each p.lines as l (l.id)}<span class="spot" class:bare={!l.colour} style:background={swatchCss(l.colour) ?? undefined} title="{l.name}{l.number ? `, ${l.number}` : ''}"></span>{/each}
    </div>
  {/each}
</div>

<style>
  .map {
    flex: none;
    max-height: 70%;
    overflow: auto;
    padding: 10px 12px;
    border-bottom: 1px solid var(--line);
  }
  .head {
    margin-bottom: 6px;
    font-size: 13px;
    font-weight: 600;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 28px;
    padding-right: 6px;
    font-size: 12.5px;
  }
  button {
    border: 0;
    background: none;
    padding: 0;
    font-size: 12.5px;
  }
  button:hover {
    text-decoration: underline;
  }
  i {
    font-style: normal;
    color: var(--text-3);
  }
  .by {
    color: var(--text-2);
  }
  .volts {
    margin-left: 5px;
    color: var(--text-3);
  }
  .grow {
    flex: 1;
  }
  .spot {
    width: 11px;
    height: 11px;
    border-radius: 50%;
    border: 1px solid var(--line-strong);
  }
  .spot.bare {
    border-style: dashed;
  }
</style>
