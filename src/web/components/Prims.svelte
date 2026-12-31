<script lang="ts">
  import type { Prim } from "../../core/symbols";
  import { lineUnits } from "../../core/geometry";

  const THIN = lineUnits("thin");

  /**
   * `pick` (v0.8 E326): a network's id; its prims are drawn in the accent. `pickOf` (v0.9 E69): a box's tag; its prims
   * too. `onpick` (v0.9 E70): a click on a prim `canPick` allows says what it was (its network, its box's tag). Interface
   * only: a sheet never passes them.
   */
  let {
    prims,
    x = 0,
    y = 0,
    pick,
    pickOf,
    onpick,
    canPick,
  }: { prims: Prim[]; x?: number; y?: number; pick?: string; pickOf?: string; onpick?: (p: { net?: string; of?: string }) => void; canPick?: (p: { net?: string; of?: string }) => boolean } = $props();

  const lit = (p: Prim) => (pick !== undefined && p.net === pick) || (pickOf !== undefined && p.of === pickOf);
  /** What a click can pick (v0.9 E70): a box (clicked anywhere inside it), or a network's line or words. */
  const pk = (p: Prim) => !!onpick && (!!p.net || !!p.of) && (canPick?.({ net: p.net, of: p.of }) ?? true);
  function click(e: MouseEvent) {
    if (!onpick) return;
    const i = Number((e.target as Element).closest("[data-i]")?.getAttribute("data-i") ?? NaN);
    const p = prims[i];
    if (!p || !pk(p)) return;
    e.stopPropagation();
    onpick({ net: p.net, of: p.of });
  }

  const pts = (p: [number, number][]) => p.map(([a, b]) => `${a},${b}`).join(" ");
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<g transform="translate({x} {y})" onclick={onpick ? click : undefined}>
  {#each prims as p, i (i)}
    {#if p.t === "line"}
      {#if pk(p) && !p.of}
        <!-- A network's line is thin: a wider, unseen line over it takes the click (v0.9 E70). -->
        <polyline class="hit" data-i={i} points={pts(p.pts)} />
      {/if}
      <polyline
        class:hl={lit(p)}
        class:pk={pk(p)}
        class:box={!!p.of}
        class:red={p.red}
        data-i={onpick ? i : undefined}
        points={pts(p.pts)}
        stroke-width={p.w ?? THIN}
        stroke-dasharray={p.dash === "dashdot" ? "1.6 0.45 0.15 0.45" : p.dash ? "0.6 0.4" : undefined}
      />
    {:else if p.t === "poly"}
      {#if p.tint}
        <!-- A highlight: a translucent marker band, multiplied so the drawing under it stays black. -->
        <polygon points={pts(p.pts)} class="tint" style:fill={p.tint} />
      {:else}
        <polygon points={pts(p.pts)} class:filled={p.fill} class:bg={p.bg} class:hl={lit(p)} class:pk={pk(p)} data-i={onpick ? i : undefined} />
      {/if}
    {:else if p.t === "circle"}
      <circle cx={p.c[0]} cy={p.c[1]} r={p.r} class:filled={p.fill} class:hl={lit(p)} />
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
        class:hl={lit(p)}
        class:pk={pk(p)}
        class:aid={p.aid}
        data-i={onpick ? i : undefined}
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
  /* A terminal crossed out (v0.9 E232): red on the sheet and in print alike. */
  polyline.red {
    stroke: var(--sim-dead, #d42020);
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
  /* A help to wire by (E771): faint, and never printed. */
  text.aid {
    opacity: 0.35;
  }
  @media print {
    text.aid {
      display: none;
    }
  }
  /* osifont has one weight: a thin outline in the text colour makes it read bold. */
  /* The picked network (v0.8 E326): its lines, boxes and words in the accent. */
  .hl {
    --prim-ink: var(--accent);
  }
  /* What a click picks (v0.9 E70): the hand; a box takes a click anywhere inside it, a line on its wider unseen copy. */
  .pk {
    cursor: pointer;
  }
  polyline.pk.box {
    pointer-events: all;
  }
  polyline.hit {
    stroke: transparent;
    stroke-width: 1.4;
    fill: none;
    pointer-events: stroke;
    cursor: pointer;
  }
  text.bold {
    stroke: var(--prim-ink, #000);
    stroke-width: 0.07;
    paint-order: stroke;
  }
</style>
