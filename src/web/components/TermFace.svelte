<script lang="ts">
  /**
   * A terminal block's face as a small picture (v0.9 E542): its shapes from the one geometry (`termdraw.ts`, as the
   * Terminals window and the layouts draw it), upright, at `scale` px a mm. Paper white behind it in both themes (R47).
   */
  import type { TermShape } from "../../core/termdraw";

  let { shapes, w, h, scale = 1.1, label }: { shapes: TermShape[]; w: number; h: number; scale?: number; label: string } = $props();
</script>

{#snippet shape(s: TermShape)}
  {#if s.t === "rect"}
    <rect x={s.x} y={s.y} width={s.w} height={s.h} fill={s.fill} stroke={s.stroke ?? "none"} stroke-width={s.sw ?? 0} rx={s.rx ?? 0} />
  {:else if s.t === "circle"}
    <circle cx={s.cx} cy={s.cy} r={s.r} fill={s.fill} stroke={s.stroke ?? "none"} stroke-width={s.sw ?? 0} />
  {:else if s.t === "line"}
    <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={s.stroke} stroke-width={s.sw} />
  {:else if s.t === "poly"}
    <polygon points={s.pts.map(([x, y]) => `${x},${y}`).join(" ")} fill={s.fill} stroke={s.stroke ?? "none"} stroke-width={s.sw ?? 0} />
  {:else}
    <!-- A mark of its face's (an earth's symbol): no numbers are given it. -->
    <text x={s.x} y={s.y} font-size={s.size} fill={s.fill} text-anchor="middle" dominant-baseline="central" transform={s.turn ? `rotate(-90 ${s.x} ${s.y})` : undefined}>{s.text}</text>
  {/if}
{/snippet}

<svg class="face" viewBox="-0.6 -1.6 {w + 1.2} {h + 2.2}" width={(w + 1.2) * scale} height={(h + 2.2) * scale} role="img" aria-label={label}>
  <defs>
    <pattern id="gnye-face" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="2.4" height="2.4" fill="#4f9a3c" /><rect width="1.2" height="2.4" fill="#e2c21e" />
    </pattern>
  </defs>
  <rect x="-0.6" y="-1.6" width={w + 1.2} height={h + 2.2} fill="#fff" />
  {#each shapes as s, i (i)}{@render shape(s.t !== "text" && s.t !== "line" && s.fill === "url(#gnye)" ? { ...s, fill: "url(#gnye-face)" } : s)}{/each}
</svg>

<style>
  .face {
    flex: none;
    display: block;
    border-radius: 2px;
  }
</style>
