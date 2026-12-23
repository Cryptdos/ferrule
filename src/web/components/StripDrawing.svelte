<script lang="ts">
  /**
   * A terminal strip drawn as it's built (v0.8 E316), left to right, to scale: a drawing of the strip, as a sheet is,
   * so its colours are its own (E260 exempts drawing components). Since v0.9 E74 each kind shows by its look, as the
   * build pack draws it: a feed-through grey, an earth green with its yellow stripe, a fused terminal with its fuse
   * carrier, a disconnect with its orange knife; end clamps and plates dark grey, the marker carrier white with the strip's
   * name. A block's tags are on one marker along the middle, its levels stacked upper first (v0.9 E361), **reading left
   * to right** (v0.9 E101): the strip is drawn as wide as that needs,
   * across the window, and scrolls where it's longer. A terminal with no device is edged in amber (v0.9 E144). Jumpers
   * (v0.9 E75) a red bar across their terminals, those offered dashed. A click on a piece picks its row; a device from
   * the window's list dropped on one is given to it (`ondrop`).
   */
  import { holdsTag, levelKinds, terminalSuits, type StripPiece, type StripRow } from "../../core/strips";
  import type { Element } from "../../core/model";
  import { blockLine } from "../../core/stripnums";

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
    ondrop?: (i: number) => void;
    takes?: () => boolean;
  } = $props();

  const TOP = 4;
  const BODY = 112;
  const PAD = 8;
  /** A marker's height, and how wide a tag needs it to be. */
  const MARK = 17;
  const markW = (s: string) => s.length * 6.6 + 8;
  /** The room across the window, and the most a millimetre is drawn. */
  let room = $state(1000);
  const MOST = 13;
  const total = $derived(pieces.reduce((a, p) => a + p.w, 0));
  /** As wide as fits, but never so narrow that a tag couldn't read across its marker. */
  const scale = $derived.by(() => {
    const need = Math.max(0, ...pieces.filter((p) => p.kind === "block" && p.w > 0).map((p) => (Math.max(24, ...p.terminals.map((e) => markW(tag(e)))) + 4) / p.w));
    return Math.max(need, Math.min(MOST, total ? (room - 2 * PAD) / total : 1));
  });
  const xs = $derived.by(() => {
    let x = PAD;
    return pieces.map((p) => {
      const at = x;
      x += p.w * scale;
      return at;
    });
  });
  const wide = $derived(total * scale + 2 * PAD);
  /** An end clamp's and an end plate's grey: 3 to 1 at least against the window in every theme (v0.9 E179; it was 2.4 in the dark). */
  const END = "#7f858a";
  const kindOf = (p: StripPiece) => (p.kind === "block" ? terminalSuits(p.terminals[0]!) : p.kind);
  const fillOf = (k: string, bare: boolean) => (k === "clamp" || k === "plate" ? END : k === "carrier" ? "#ffffff" : k === "earthTerminal" ? "#7fb069" : bare ? "#dcd3bf" : "#c8ccd1");
  const mid = (i: number) => xs[i]! + (pieces[i]!.w * scale) / 2;
  let over: number | null = $state(null);
  /** A jumper's level on its blocks (`foot`: how far down them its level ends). */
  const levelOf = (j: { from: number; foot: number }) => Math.max(0, Math.round(j.foot * (pieces[j.from]?.levels ?? 1)) - 1);
  const kindsOf = (p: StripPiece) => Array.from({ length: p.levels }, (_, n) => (p.terminals[n] ? terminalSuits(p.terminals[n]!) : p.device ? (levelKinds(p.device)[n] ?? "terminal") : "terminal"));
  /** Each block's line (v0.9 E361), its jumpers placed and offered beside its levels' numbers (v0.9 E375). */
  const lines = $derived(
    pieces.map((p, i) => {
      if (p.kind !== "block") return null;
      const jumped = Array.from({ length: p.levels }, (_, n) => [...jumpers, ...offered].some((j) => i >= j.from && i <= j.to && levelOf(j) === n));
      return blockLine({ words: Array.from({ length: p.levels }, (_, n) => (p.terminals[n] ? tag(p.terminals[n]!) : "spare")), kinds: kindsOf(p), along: Math.min((p.w * scale), 22), jumped, deep: BODY }, 11, false, (t, size) => t.length * 0.6 * size);
    }),
  );
  /** Where a jumper's bar is across the strip: beside its level's numbers on its first block. */
  const jumpY = (j: { from: number; foot: number }) => TOP + BODY / 2 + (lines[j.from]?.jumps.find((x) => x.level === levelOf(j))?.at ?? 0);

  /** The row picked last brought into the strip's view, where the strip scrolls. */
  let box: HTMLDivElement | undefined = $state();
  $effect(() => {
    const i = picked[picked.length - 1];
    if (i === undefined || !box || xs[i] === undefined) return;
    const [a, b] = [xs[i]! - 20, xs[i]! + pieces[i]!.w * scale + 20];
    if (a < box.scrollLeft) box.scrollLeft = a;
    else if (b > box.scrollLeft + box.clientWidth) box.scrollLeft = b - box.clientWidth;
  });
</script>

<div class="scroll" bind:this={box} bind:clientWidth={room}>
  <svg width={Math.max(wide, 10)} height={TOP + BODY + 20} role="img" aria-label="Terminal strip {name}, as it's built">
    {#each pieces as p, i (i)}
      {@const x = xs[i]!}
      {@const w = p.w * scale}
      {@const row = rowOf(i)}
      {@const on = !!row && picked.includes(row.from)}
      {@const bare = p.kind === "block" && !p.device}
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
          ondrop?.(i);
        }}>
        <title>{p.kind === "block" ? p.terminals.map(tag).join(" over ") + (p.device ? ` · ${p.device.name}` : " · no device") : p.kind === "carrier" ? `Marker carrier, ${name}` : p.kind === "clamp" ? `${p.device?.name ?? "End clamp"}${holdsTag(p) ? `, holding ${name}'s marker` : ""}` : "End plate"}</title>
        <rect {x} y={TOP} width={w} height={BODY} fill={fillOf(kindOf(p), bare)} class:on class:bare />
        {#if p.kind === "block"}
          <!-- Its numbers on one line along the middle (v0.9 E361): its levels together on one marker, upper first, a line
               between; a level's fuse or knife against its own number, the upper's above and a lower's below, the knife a
               blade along the block. -->
          {@const kinds = kindsOf(p)}
          {@const bl = lines[i]!}
          {@const cy = TOP + BODY / 2}
          {@const half = (bl.words.length * 11 * 1.35) / 2}
          {#if kinds.includes("earthTerminal")}<rect class="stripe" x={x + w * 0.06} y={TOP + 1} width={w * 0.14} height={BODY - 2} />{/if}
          <rect class="marker" x={x + 3} y={cy - half - 2} width={Math.max(0, w - 6)} height={half * 2 + 4} />
          {#each bl.words as t, n (n)}
            <text x={x + w / 2} y={cy + t.at} class="num" text-anchor="middle" dominant-baseline="central">{t.text}</text>
          {/each}
          {#each bl.seps as sy, n (n)}<line class="level" x1={x + 6} y1={cy + sy} x2={x + w - 6} y2={cy + sy} />{/each}
          {#each bl.marks as m (m.level)}
            {#if m.kind === "fuseTerminal"}
              <!-- Its fuse carrier, its fuse across it. -->
              <rect class="carrier" x={x + w / 2 - m.w / 2} y={cy + m.at - m.len / 2} width={m.w} height={m.len} />
              <rect class="fuse" x={x + w / 2 - m.w * 0.3} y={cy + m.at - m.len * 0.32} width={m.w * 0.6} height={m.len * 0.64} />
            {:else}
              <!-- Its knife, orange, a blade along the block. -->
              <rect class="knife" x={x + w / 2 - m.w / 2} y={cy + m.at - m.len / 2} width={m.w} height={m.len} />
            {/if}
          {/each}
        {:else if holdsTag(p) && w > 7}
          <!-- The strip's own marker: a carrier's, or an end clamp's that holds it (v0.9 E179). -->
          {#if p.kind === "clamp"}<rect class="marker" x={x + 3} y={TOP + 4} width={Math.max(0, w - 6)} height={MARK} />{/if}
          <text x={x + w / 2} y={TOP + 4 + MARK / 2} class="num" text-anchor="middle" dominant-baseline="central">{name}</text>
        {/if}
      </g>
    {/each}
    <!-- Jumpers across their terminals: placed solid, offered dashed. -->
    {#each offered as j, n (n)}
      <rect class="jumper offered" x={mid(j.from) - 4} y={jumpY(j) - 3.5} width={mid(j.to) - mid(j.from) + 8} height={7}><title>{j.title}</title></rect>
    {/each}
    {#each jumpers as j, n (n)}
      <rect class="jumper" x={mid(j.from) - 4} y={jumpY(j) - 3.5} width={mid(j.to) - mid(j.from) + 8} height={7}><title>{j.title}</title></rect>
    {/each}
    <!-- The rail under it. -->
    <rect class="rail" x={PAD - 4} y={TOP + BODY + 6} width={Math.max(0, total * scale + 8)} height={8} />
  </svg>
</div>

<style>
  .scroll {
    overflow-x: auto;
  }
  svg {
    display: block;
  }
  rect {
    stroke: #3b3f44;
    stroke-width: 0.8;
  }
  rect.bare {
    stroke: #d9962b;
    stroke-width: 1.4;
    stroke-dasharray: 4 3;
  }
  rect.on {
    stroke: #1e6ee6;
    stroke-width: 2.5;
    stroke-dasharray: none;
  }
  .over rect:first-of-type {
    stroke: #1e6ee6;
    stroke-width: 2.5;
    stroke-dasharray: 4 3;
  }
  .rail {
    fill: #a9adb1;
  }
  .earth {
    fill: #7fb069;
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
    font-weight: 600;
    fill: #1c1f24;
    pointer-events: none;
  }
  .piece {
    cursor: pointer;
  }
</style>
