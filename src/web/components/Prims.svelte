<script lang="ts">
  import type { Prim } from "../../core/symbols";
  import { lineUnits } from "../../core/geometry";

  const THIN = lineUnits("thin");

  /** `pick` (v0.8 E326): a network's id; its prims are drawn in the accent. Interface only: a sheet never passes it. */
  let { prims, x = 0, y = 0, pick }: { prims: Prim[]; x?: number; y?: number; pick?: string } = $props();

  const pts = (p: [number, number][]) => p.map(([a, b]) => `${a},${b}`).join(" ");
</script>

<g transform="translate({x} {y})">
  {#each prims as p, i (i)}
    {#if p.t === "line"}
      <polyline
        class:hl={pick !== undefined && p.net === pick}
        points={pts(p.pts)}
        stroke-width={p.w ?? THIN}
        stroke-dasharray={p.dash === "dashdot" ? "1.6 0.45 0.15 0.45" : p.dash ? "0.6 0.4" : undefined}
      />
    {:else if p.t === "poly"}
      {#if p.tint}
        <!-- A highlight: a translucent marker band, multiplied so the drawing under it stays black. -->
        <polygon points={pts(p.pts)} class="tint" style:fill={p.tint} />
      {:else}
        <polygon points={pts(p.pts)} class:filled={p.fill} class:bg={p.bg} class:hl={pick !== undefined && p.net === pick} />
      {/if}
    {:else if p.t === "circle"}
      <circle cx={p.c[0]} cy={p.c[1]} r={p.r} class:filled={p.fill} class:hl={pick !== undefined && p.net === pick} />
    {:else if p.t === "ellipse"}
      <ellipse cx={p.c[0]} cy={p.c[1]} rx={p.rx} ry={p.ry} stroke-dasharray={p.dash ? "0.6 0.4" : undefined} />
    {:else if p.t === "arc"}
      <path d="M {p.from[0]} {p.from[1]} A {p.r} {p.r} 0 0 {p.sweep} {p.to[0]} {p.to[1]}" />
    {:else if p.t === "text" && p.text}
      <text
        x={p.at[0]}
        y={p.at[1]}
        font-size={p.size}
        text-anchor={p.anchor}
        class={p.role}
        class:bold={p.bold}
        class:hl={pick !== undefined && p.net === pick}
        font-style={p.italic ? "italic" : undefined}
        transform={p.vertical ? `rotate(-90 ${p.at[0]} ${p.at[1]})` : undefined}>{p.text}</text
      >
    {/if}
  {/each}
</g>

<style>
  /* Ink is black on the sheet, as drawn and printed (R47: the sheet isn't themed). A part's icon in a list and the
     Network view are interface, not sheet: they set --prim-ink to the palette's text (v0.8 E274, E275). */
  polyline,
  polygon,
  circle,
  ellipse,
  path {
    fill: none;
    stroke: var(--prim-ink, #000);
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  polygon,
  circle,
  ellipse,
  path {
    stroke-width: var(--thin, 0.135);
  }
  .filled {
    fill: var(--prim-ink, #000);
  }
  /* Paper-white and no outline (v0.7 E6): what's under it doesn't show. */
  polygon.bg {
    fill: var(--paper, #fff);
    stroke: none;
  }
  polygon.tint {
    stroke: none;
    mix-blend-mode: multiply;
  }
  text {
    fill: var(--prim-ink, #000);
    stroke: none;
    font-family: var(--drawing-font);
  }
  /* osifont has one weight: a thin outline in the text colour makes it read bold. */
  /* The picked network (v0.8 E326): its lines, boxes and words in the accent. */
  .hl {
    --prim-ink: var(--accent);
  }
  text.bold {
    stroke: var(--prim-ink, #000);
    stroke-width: 0.07;
    paint-order: stroke;
  }
</style>
