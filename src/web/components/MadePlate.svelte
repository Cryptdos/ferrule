<script lang="ts">
  /**
   * A plate as it's made (`platemake.ts`), a label plate or a part's own legend plate, drawn to scale: its colour, its
   * symbol, its engraving, and the holes in it. One drawing of it for the engraver's export (v0.8 E4) and the build pack's
   * inventory, where it's picked out by what it looks like (v0.9 E933).
   */
  import type { PlateToMake } from "../../core/platemake";
  import { symbolPaths } from "../../core/plates";

  let { p, x = 0, y = 0, k }: { p: PlateToMake; /** Its top left on the page, and page mm a mm. */ x?: number; y?: number; k: number } = $props();
</script>

<g transform="translate({x} {y})">
  <rect class="plate" x="0" y="0" width={p.w * k} height={p.h * k} style:fill={p.colour.fill} />
  {#if p.symbol}
    {@const sk = (p.symbol.size * k) / 100}
    <g transform="translate({p.symbol.x * k} {p.symbol.y * k}) scale({sk})">
      {#each symbolPaths(p.symbol.value, p.symbol.arrow) as sp, i (i)}<path d={sp.d} style:fill={sp.fill ? p.colour.text : "none"} style:stroke={p.colour.text} style:stroke-width={Math.max(3, 0.25 / sk)} />{/each}
    </g>
  {/if}
  {#each [...p.lines, ...p.captions] as t, i (i)}
    <text class="engr" x={t.at[0] * k} y={t.at[1] * k} font-size={t.mm * k} text-anchor={t.anchor} dominant-baseline="central" style:fill={p.colour.text} transform={t.angle ? `rotate(${t.angle} ${t.at[0] * k} ${t.at[1] * k})` : undefined}>{t.text}</text>
  {/each}
  {#each p.cutouts as c, i (i)}
    {#if c.d}<circle class="cut" cx={c.at[0] * k} cy={c.at[1] * k} r={(c.d * k) / 2} />
    {:else}<rect class="cut" x={(c.at[0] - (c.w ?? 0) / 2) * k} y={(c.at[1] - (c.h ?? 0) / 2) * k} width={(c.w ?? 0) * k} height={(c.h ?? 0) * k} />{/if}
  {/each}
  {#each p.holes.at as q, i (i)}<circle class="cut" cx={q[0] * k} cy={q[1] * k} r={Math.max(0.3, (p.holes.d * k) / 2)} />{/each}
</g>

<style>
  .plate {
    stroke: #000;
    stroke-width: 0.35;
  }
  .cut {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.25;
  }
  .engr {
    font-family: var(--drawing-font);
  }
</style>
