<script lang="ts">
  /**
   * A terminal strip drawn as it's built (v0.8 E316), left to right, to scale: a drawing of the strip, as a sheet is,
   * so its colours are its own (E260 exempts drawing components): grey an end clamp or plate, white the marker
   * carrier with the strip's tag, beige a terminal of one level, blue one of two or three, green an earth. A click on a
   * piece picks its row.
   */
  import { terminalSuits, type StripPiece, type StripRow } from "../../core/strips";
  import type { Element } from "../../core/model";

  let {
    pieces,
    name,
    picked,
    rowOf,
    onpick,
    tag,
  }: { pieces: StripPiece[]; name: string; picked: number[]; rowOf: (i: number) => StripRow | undefined; onpick: (r: StripRow, e: MouseEvent) => void; tag: (e: Element) => string } = $props();

  const DRAW_W = 1000;
  const DRAW_H = 120;
  const total = $derived(pieces.reduce((a, p) => a + p.w, 0));
  const scale = $derived(total ? Math.min(8, (DRAW_W - 20) / total) : 1);
  const xs = $derived.by(() => {
    let x = 10;
    return pieces.map((p) => {
      const at = x;
      x += p.w * scale;
      return at;
    });
  });
  const fillOf = (p: StripPiece) =>
    p.kind === "clamp" || p.kind === "plate" ? "#6e7378" : p.kind === "carrier" ? "#ffffff" : terminalSuits(p.terminals[0]!) === "earthTerminal" ? "#a9cf8e" : p.levels > 1 ? "#bcd0ea" : "#d9d4c4";
</script>

<svg viewBox="0 0 {DRAW_W} {DRAW_H}" width="100%" role="img" aria-label="Terminal strip {name}, as it's built">
  {#each pieces as p, i (i)}
    {@const x = xs[i]!}
    {@const w = p.w * scale}
    {@const row = rowOf(i)}
    {@const on = !!row && picked.includes(row.from)}
    <g
      class="piece"
      role="button"
      tabindex="-1"
      onclick={(e) => row && onpick(row, e)}
      onkeydown={() => {}}>
      <rect {x} y={10} width={w} height={DRAW_H - 30} fill={fillOf(p)} class:on />
      {#if p.kind === "block" && p.levels > 1}
        {#each Array.from({ length: p.levels }, (_, k) => k) as k (k)}
{@const lh = (DRAW_H - 30) / p.levels}
{#if k > 0}<line class="level" x1={x} y1={10 + lh * k} x2={x + w} y2={10 + lh * k} />{/if}
<text x={x + w / 2} y={10 + lh * k + lh / 2} class="num" text-anchor="middle" dominant-baseline="central">{p.terminals[k] ? tag(p.terminals[k]!) : "spare"}</text>
        {/each}
      {:else if w > 7}
        <text x={x + w / 2} y={10 + (DRAW_H - 30) / 2} class="num" text-anchor="middle" dominant-baseline="central" transform="rotate(90 {x + w / 2} {10 + (DRAW_H - 30) / 2})"
>{p.kind === "block" ? tag(p.terminals[0]!) : p.kind === "carrier" ? name : p.kind === "clamp" ? "clamp" : ""}</text
        >
      {/if}
    </g>
  {/each}
  <!-- The rail under it. -->
  <rect class="rail" x={6} y={DRAW_H - 16} width={Math.max(0, (xs.at(-1) ?? 10) + (pieces.at(-1)?.w ?? 0) * scale + 4 - 6)} height={6} />
</svg>

<style>
  rect {
    stroke: #3b3f44;
    stroke-width: 0.8;
  }
  rect.on {
    stroke: #1e6ee6;
    stroke-width: 2.5;
  }
  .rail {
    fill: #a9adb1;
  }
  .level {
    stroke: #3b3f44;
    stroke-width: 0.8;
  }
  .num {
    font-size: 11px;
    fill: #1c1f24;
    pointer-events: none;
  }
  .piece {
    cursor: pointer;
  }
</style>
