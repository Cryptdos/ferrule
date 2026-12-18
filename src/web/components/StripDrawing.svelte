<script lang="ts">
  /**
   * A terminal strip drawn as it's built (v0.8 E316), left to right, to scale: a drawing of the strip, as a sheet is,
   * so its colours are its own (E260 exempts drawing components). Since v0.9 E74 each kind shows by its look, as the
   * build pack draws it: a feed-through grey, an earth green with its yellow stripe, a fused terminal with its fuse
   * carrier, a disconnect with its orange knife; a block of two or three levels in bands, upper first, each band its
   * marker; each terminal's marker (its tag) at its top; end clamps and plates dark grey, the marker carrier white with
   * the strip's name. Jumpers (v0.9 E75) a red bar across their terminals, those offered dashed. A click on a piece
   * picks its row; a device or a piece from the window's list dropped on one is given to it (`ondrop`).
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
    jumpers = [],
    offered = [],
    ondrop,
    takes,
  }: {
    pieces: StripPiece[];
    name: string;
    picked: number[];
    rowOf: (i: number) => StripRow | undefined;
    onpick: (r: StripRow, e: MouseEvent) => void;
    tag: (e: Element) => string;
    /** Jumpers by the pieces they go from and to, and how far down them the level they're on ends (1 the foot). */
    jumpers?: { from: number; to: number; foot: number; title: string }[];
    offered?: { from: number; to: number; foot: number; title: string }[];
    ondrop?: (i: number, side: "left" | "right", e: DragEvent) => void;
    takes?: () => boolean;
  } = $props();

  const DRAW_W = 1000;
  const TOP = 8;
  const BODY = 110;
  const DRAW_H = TOP + BODY + 26;
  const total = $derived(pieces.reduce((a, p) => a + p.w, 0));
  const scale = $derived(total ? Math.min(12, (DRAW_W - 20) / total) : 1);
  const xs = $derived.by(() => {
    let x = 10;
    return pieces.map((p) => {
      const at = x;
      x += p.w * scale;
      return at;
    });
  });
  const kindOf = (p: StripPiece) => (p.kind === "block" ? terminalSuits(p.terminals[0]!) : p.kind);
  const fillOf = (p: StripPiece) => {
    const k = kindOf(p);
    return k === "clamp" || k === "plate" ? "#5f6469" : k === "carrier" ? "#ffffff" : k === "earthTerminal" ? "#7fb069" : "#c8ccd1";
  };
  const mid = (i: number) => xs[i]! + (pieces[i]!.w * scale) / 2;
  let over: number | null = $state(null);
  let svg: SVGSVGElement | undefined = $state();
  const sideOf = (e: DragEvent): "left" | "right" => {
    const r = svg?.getBoundingClientRect();
    return r && e.clientX > r.left + r.width / 2 ? "right" : "left";
  };
</script>

<svg bind:this={svg} viewBox="0 0 {DRAW_W} {DRAW_H}" width="100%" role="img" aria-label="Terminal strip {name}, as it's built">
  {#each pieces as p, i (i)}
    {@const x = xs[i]!}
    {@const w = p.w * scale}
    {@const row = rowOf(i)}
    {@const on = !!row && picked.includes(row.from)}
    {@const k = kindOf(p)}
    <g
      class="piece"
      class:over={over === i}
      role="button"
      tabindex="-1"
      onclick={(e) => row && onpick(row, e)}
      onkeydown={() => {}}
      ondragover={(e) => {
        if (!takes?.()) return;
        e.preventDefault();
        over = i;
      }}
      ondragleave={() => (over = over === i ? null : over)}
      ondrop={(e) => {
        over = null;
        if (!takes?.()) return;
        e.preventDefault();
        ondrop?.(i, sideOf(e), e);
      }}>
      <title>{p.kind === "block" ? p.terminals.map(tag).join(" over ") + (p.device ? ` · ${p.device.name}` : " · no device") : p.kind === "carrier" ? `Marker carrier, ${name}` : p.kind === "clamp" ? "End clamp" : "End plate"}</title>
      <rect {x} y={TOP} width={w} height={BODY} fill={fillOf(p)} class:on />
      {#if k === "earthTerminal"}
        <rect class="stripe" x={x + w * 0.38} y={TOP + 1} width={w * 0.24} height={BODY - 2} />
      {/if}
      {#if p.kind === "block"}
        {@const lh = BODY / p.levels}
        {#each Array.from({ length: p.levels }, (_, n) => n) as n (n)}
          {@const y0 = TOP + lh * n}
          {#if n > 0}<line class="level" x1={x} y1={y0} x2={x + w} y2={y0} />{/if}
          <!-- Its marker, the terminal's tag, at the top of its band. -->
          {@const mh = Math.min(lh * 0.55, 46)}
          <rect class="marker" x={x + w * 0.15} y={y0 + 3} width={w * 0.7} height={mh} />
          {#if w > 7}
            <text x={x + w / 2} y={y0 + 3 + mh / 2} class="num" text-anchor="middle" dominant-baseline="central" transform="rotate(90 {x + w / 2} {y0 + 3 + mh / 2})"
>{p.terminals[n] ? tag(p.terminals[n]!) : "spare"}</text
            >
          {/if}
        {/each}
        {#if k === "fuseTerminal"}
          <!-- Its fuse carrier, hinged at its foot. -->
          <rect class="carrier" x={x + w * 0.12} y={TOP + BODY * 0.58} width={w * 0.76} height={BODY * 0.3} />
          <rect class="fuse" x={x + w * 0.36} y={TOP + BODY * 0.63} width={w * 0.28} height={BODY * 0.2} />
        {:else if k === "disconnectTerminal"}
          <!-- Its knife, orange. -->
          <rect class="knife" x={x + w * 0.1} y={TOP + BODY * 0.66} width={w * 0.8} height={BODY * 0.1} />
        {/if}
      {:else if p.kind === "carrier" && w > 7}
        <text x={x + w / 2} y={TOP + BODY / 2} class="num" text-anchor="middle" dominant-baseline="central" transform="rotate(90 {x + w / 2} {TOP + BODY / 2})">{name}</text>
      {/if}
    </g>
  {/each}
  <!-- Jumpers across their terminals: placed solid, offered dashed. -->
  {#each offered as j, n (n)}
    <rect class="jumper offered" x={mid(j.from) - 2} y={TOP + BODY * j.foot - 14} width={mid(j.to) - mid(j.from) + 4} height={7}><title>{j.title}</title></rect>
  {/each}
  {#each jumpers as j, n (n)}
    <rect class="jumper" x={mid(j.from) - 2} y={TOP + BODY * j.foot - 14} width={mid(j.to) - mid(j.from) + 4} height={7}><title>{j.title}</title></rect>
  {/each}
  <!-- The rail under it. -->
  <rect class="rail" x={6} y={TOP + BODY + 6} width={Math.max(0, (xs.at(-1) ?? 10) + (pieces.at(-1)?.w ?? 0) * scale + 4 - 6)} height={8} />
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
  .over rect:first-of-type {
    stroke: #1e6ee6;
    stroke-width: 2.5;
    stroke-dasharray: 4 3;
  }
  .rail {
    fill: #a9adb1;
  }
  .stripe {
    fill: #e8d44d;
    stroke: none;
  }
  .marker {
    fill: #fff;
    stroke: #8a8f94;
    stroke-width: 0.6;
  }
  .carrier {
    fill: #2f3337;
  }
  .fuse {
    fill: #f4f4f4;
    stroke: none;
  }
  .knife {
    fill: #e8892b;
    stroke: #a85a12;
  }
  .jumper {
    fill: #b03a2e;
    stroke: #6e1f17;
  }
  .jumper.offered {
    fill: none;
    stroke: #b03a2e;
    stroke-width: 1.4;
    stroke-dasharray: 5 3;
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
