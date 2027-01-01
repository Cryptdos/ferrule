<script lang="ts">
  /**
   * A label plate as it's made, to scale: its colours, its symbol, its holes and its engraving (v0.8 E23, E373, E374). One
   * drawing of it, for the surface it's on (`GaLayer`, its face under what's fitted to it and its words over) and for any
   * sheet it's shown on (v0.9 E926): there by itself, with the legends engraved on it for what goes through it and the
   * holes they go through, which on its surface are drawn with each part.
   */
  import { resolveFields } from "../../core/fields";
  import { plateCutBand } from "../../core/ga";
  import type { GaItem, Page, Project } from "../../core/model";
  import { labelPlate } from "../../core/platemake";
  import { fitPlateWords, plateColours, plateHoles, plateLinesLayout, plateRoom, plateTextBox, symbolBox, symbolPaths } from "../../core/plates";
  import { textWidth } from "../../core/textwidth";

  let {
    project,
    page,
    it,
    x,
    y,
    k,
    part,
  }: {
    project: Project;
    /** The surface it's on: its fields are filled in from there, and a plate on a door's back is the other way round. */
    page: Page;
    it: GaItem;
    /** Its top left on the sheet, in units, and units a mm. */
    x: number;
    y: number;
    k: number;
    /** Its face alone or its words alone, where what's fitted to it goes between; unset, all of it, by itself. */
    part?: "face" | "words";
  } = $props();

  const u = (mm: number) => mm * k;
  const w = $derived(u(it.w));
  const h = $derived(u(it.h));
  const back = $derived(page.ga?.view === "door-back");
  const pc = $derived(plateColours(it));
  const sb = $derived(symbolBox(it, back));
  const holes = $derived(plateHoles(it, back));
  // Its fields filled in (v0.8 E23), wrapped at its spaces to the plate (v0.8 E373), each line at its engraved height, to
  // scale (E374): a drawing of what's made, so under 1.8 mm on paper where it's drawn small. In the room its symbol leaves
  // (as if the plate began past it); split above and below its cut-out (v0.9 E287), at a blank line in its text.
  const words = $derived.by(() => {
    const tb = plateTextBox(it, back);
    const tw = u(tb.w);
    const fitted = fitPlateWords(it, (resolveFields(it.text || "LABEL", project, { page }) || "LABEL").split("\n"), plateRoom(it, back), textWidth);
    const sizes = fitted.sizes.map(u);
    const cb = it.textAt === "split" ? plateCutBand(project, page, it) : null;
    const at = plateLinesLayout(it.textAt, { x: x + u(tb.x), y, w: tw, h }, sizes, Math.max(0.6, Math.min(Math.max(...sizes) * 0.5, tw * 0.1, h * 0.1)), it.textAt === "split" ? { above: fitted.above ?? 1, band: cb ? { top: y + u(cb.top), bottom: y + u(cb.bottom) } : null } : undefined);
    return { fitted, sizes, at };
  });
  const own = $derived(part ? null : labelPlate(project, page, it));
</script>

{#if part !== "words"}
  <!-- In its colours (v0.8 E23): its back, and its symbol and holes in its text's colour. -->
  <rect class="plate" {x} {y} width={w} height={h} style:fill={pc.fill} />
  <rect class="plate-in" x={x + Math.min(0.3, w * 0.05)} y={y + Math.min(0.3, h * 0.08)} width={Math.max(0, w - 2 * Math.min(0.3, w * 0.05))} height={Math.max(0, h - 2 * Math.min(0.3, h * 0.08))} style:stroke={pc.text} />
  {#if sb}
    {@const s = u(sb.size) / 100}
    <g transform="translate({x + u(sb.x)} {y + u(sb.y)}) scale({s})">
      {#each symbolPaths(it.symbol, it.arrow) as sp, i (i)}<path d={sp.d} class="psym" style:fill={sp.fill ? pc.text : "none"} style:stroke={pc.text} style:stroke-width={Math.max(4, 0.12 / s)} />{/each}
    </g>
  {/if}
  {#each holes.at as q, i (i)}<circle class="phole" cx={x + u(q[0])} cy={y + u(q[1])} r={Math.max(0.1, u(holes.d) / 2)} style:stroke={pc.text} />{/each}
{/if}
{#if part !== "face"}
  <!-- Where its words won't fit the plate they're drawn anyway, amber on screen. -->
  {#each words.fitted.lines as line, i (i)}
    <text class="word" class:overfit={!words.fitted.fits} x={words.at.x} y={words.at.ys[i]} font-size={words.sizes[i]} text-anchor={words.at.anchor} dominant-baseline="central" style:fill={words.fitted.fits ? pc.text : undefined} style:stroke={pc.fill}>{line}</text>
  {/each}
{/if}
{#if own}
  {#each own.captions as t, i (i)}
    {@const [cx, cy] = [x + u(t.at[0]), y + u(t.at[1])]}
    <text class="word" x={cx} y={cy} font-size={u(t.mm)} text-anchor={t.anchor} dominant-baseline="central" style:fill={pc.text} style:stroke={pc.fill} transform={t.angle ? `rotate(${t.angle} ${cx} ${cy})` : undefined}>{t.text}</text>
  {/each}
  {#each own.cutouts as c, i (i)}
    {@const [cx, cy] = [x + u(c.at[0]), y + u(c.at[1])]}
    {#if c.d}<circle class="cut" {cx} {cy} r={u(c.d) / 2} />{:else}<rect class="cut" x={cx - u(c.w ?? 0) / 2} y={cy - u(c.h ?? 0) / 2} width={u(c.w ?? 0)} height={u(c.h ?? 0)} />{/if}
  {/each}
{/if}

<style>
  .plate {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.15;
  }
  .plate-in {
    fill: none;
    stroke: #000;
    stroke-width: 0.06;
  }
  .phole {
    fill: #fff;
    stroke-width: 0.06;
  }
  .cut {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.1;
  }
  .psym {
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  .word {
    font-family: var(--drawing-font);
    fill: #000;
    /* A thin edge of the plate's own colour keeps it clean over what's on the plate. */
    paint-order: stroke;
    stroke-width: 0.12;
    stroke-linejoin: round;
  }
  /* A plate's text too big for it (v0.8 E373): amber on screen, black when printed. */
  .word.overfit {
    fill: var(--warn);
  }
  :global(body.printing) .word.overfit {
    fill: #000;
  }
</style>
