<script lang="ts">
  /**
   * A piece of steel on a page of the build pack (v0.9 E932, E935), the one way on every page: its figures from the datum
   * round its edge, each with its line in to what it's of, and nothing by them; what's on it already light, what's done on
   * the page heavy, each by its number in a ring or its hole's letter. Where everything goes is the core's (`packplace.ts`).
   */
  import { CAP_HEIGHT } from "../../core/textwidth";
  import { cornersIn, platePath } from "../../core/plateshape";
  import { ovalCentres, PACK_NO_R, type PackItem, type PackMark, type PackPage } from "../../core/buildpack";
  import { RAIL_SLOT, railSlots } from "../../core/ga";
  import { LAYOUT_COLOURS } from "../../core/models3d";
  import { pieceNumbers, type PieceFrame } from "../../core/packplace";
  import { EDGE, EDGE_WORD, LETTER_T, markBox, oddSizes, placeLetters, topPlace } from "../../core/packpages";

  let { pg, f }: { pg: PackPage; f: PieceFrame } = $props();
  const v = $derived(f.view);
  const k = $derived(f.k);
  const W = $derived(v.w * k);
  const H = $derived(v.h * k);
  const X = (x: number) => f.x + (x - v.x) * k;
  const Y = (y: number) => f.y + (y - v.y) * k;
  const right = $derived(pg.datum === "right");
  type Box = { x: number; y: number; w: number; h: number };
  /** A thing's box in page mm from the piece's corner. */
  const on = (b: Box): Box => ({ x: (b.x - v.x) * k, y: (b.y - v.y) * k, w: b.w * k, h: b.h * k });

  // What's on it already first, and its plates, so what goes through a plate is over it.
  const items = $derived([...pg.items].sort((a, b) => Number(a.heavy) - Number(b.heavy) || Number(b.kind === "label") - Number(a.kind === "label")));
  const mine = $derived(new Set([...(pg.lines ?? []), ...(pg.outlines ?? [])].map((q) => q.id)));
  const numbers = $derived(pieceNumbers(pg, k));
  const marks = $derived(pg.marks ?? []);
  const drills = $derived(marks.some((m) => m.heavy));

  /** How large a lamp, a button or a switch is drawn on its door (v0.9 E905), mm: its own size, never too small to tell its colour. */
  const lensR = (it: PackItem) => Math.max(1.25, (Math.min(it.w, it.h) / 2) * k * 1.15);
  /** The front edge's word's place, inside the piece: kept clear of by the letters. */
  const front = $derived.by((): Box | undefined => {
    const { w: long, h: deep, in: gap } = EDGE_WORD;
    if (!pg.front) return undefined;
    return pg.front === "left" ? { x: gap, y: (H - long) / 2, w: deep, h: long } : pg.front === "right" ? { x: W - gap - deep, y: (H - long) / 2, w: deep, h: long } : { x: (W - long) / 2, y: pg.front === "top" ? gap : H - gap - deep, w: long, h: deep };
  });
  /** *TOP*'s place (v0.9 E930), clear of what's drawn on the piece; none where it goes by its front, or its top edge isn't on the page. */
  const top = $derived(
    pg.top && !(pg.view && pg.view.y > 0.5)
      ? topPlace(W, [...pg.items.map(on), ...[...(pg.drawn?.lines ?? []), ...(pg.drawn?.outlines ?? [])].map((q) => on(q.box)), ...marks.map((m) => ((b) => ({ x: (m.x - v.x) * k + b.x, y: (m.y - v.y) * k + b.y, w: b.w, h: b.h }))(markBox(m, k)))])
      : undefined,
  );
  /** Each letter by its hole or in its cut-out, or on the plate or the part it goes by, clear of everything else. */
  const letters = $derived.by(() => {
    const by = pg.items.filter((it) => it.mark).map((it): PackMark => (it.look || it.d ? { kind: "hole", x: it.x + it.w / 2, y: it.y + it.h / 2, d: it.look ? (2 * lensR(it) + 0.4) / k : it.d!, letter: it.mark! } : { kind: "rect", x: it.x, y: it.y, w: it.w, h: it.h, letter: it.mark! }));
    const keep = [
      ...pg.items.flatMap((it) => it.holes ?? []).map((h) => ({ x: (h[0] - v.x) * k - 0.6, y: (h[1] - v.y) * k - 0.6, w: 1.2, h: 1.2 })),
      ...numbers.map((q) => ({ x: q.at[0] - PACK_NO_R, y: q.at[1] - PACK_NO_R, w: 2 * PACK_NO_R, h: 2 * PACK_NO_R })),
      ...(top ? [top] : []),
      ...(front ? [front] : []),
    ];
    return placeLetters([...(drills ? oddSizes(marks.filter((m) => m.heavy)) : marks), ...by], k, v, keep);
  });
</script>

{#snippet slotsIn(it: { w: number; h: number; x: number; y: number }, up: boolean, heavy: boolean)}
  <!-- A DIN rail's slots along it, as the layout has them (v0.9 E940), so it's told from trunking. -->
  {@const wide = RAIL_SLOT.width * k}
  {#each railSlots({ w: it.w, h: it.h, ...(up ? { upright: true as const } : {}) }).slots as s (s.along)}
    <rect class="slot" class:heavy x={up ? X(it.x + it.w / 2) - wide / 2 : X(it.x + s.along - s.length / 2)} y={up ? Y(it.y + s.along - s.length / 2) : Y(it.y + it.h / 2) - wide / 2} width={up ? wide : s.length * k} height={up ? s.length * k : wide} rx={wide / 2} />
  {/each}
{/snippet}

<!-- The figures along its top and its side, each at its line or a jog from it, and the line in from each. -->
{#each f.across as a, i (i)}
  <line class="guideline" x1={f.x + a.at} y1={f.y} x2={f.x + a.at} y2={Y(a.run.to)} />
  <polyline class="ext" points="{f.x + a.at},{f.y} {f.x + a.at},{f.y - EDGE.tick} {f.x + a.label},{f.y - EDGE.jog}" />
  <text class="fig" x={f.x + a.label + EDGE.t * 0.37} y={f.y - EDGE.text} transform="rotate(-90 {f.x + a.label + EDGE.t * 0.37} {f.y - EDGE.text})" font-size={EDGE.t}>{a.run.text}</text>
{/each}
{#each f.down as a, i (i)}
  <line class="guideline" x1={f.x} y1={f.y + a.at} x2={X(a.run.to)} y2={f.y + a.at} />
  <polyline class="ext" points="{f.x},{f.y + a.at} {f.x - EDGE.tick},{f.y + a.at} {f.x - EDGE.jog},{f.y + a.label}" />
  <text class="fig" x={f.x - EDGE.text} y={f.y + a.label + EDGE.t * 0.37} text-anchor="end" font-size={EDGE.t}>{a.run.text}</text>
{/each}
<path class="area" class:part={!!pg.view} d={platePath(f.x, f.y, W, H, pg.area!.cut, pg.view ? cornersIn(pg.area!.w, pg.area!.h, v) : undefined, k)} />

<!-- What's fitted: already light, next dashed, on this page heavy. -->
{#each items as it (it.id)}
  {@const [cx, cy] = [X(it.x + it.w / 2), Y(it.y + it.h / 2)]}
  {#if it.heavy && it.look}
    {@const r = lensR(it)}
    <circle class="lens" {cx} {cy} {r} style:fill={it.look === "lamp" ? LAYOUT_COLOURS.lit(it.colour) : undefined} />
    {#if it.look === "button"}<circle class="lens" {cx} {cy} r={r * 0.6} />{:else if it.look === "selector"}<line class="knob" x1={cx} y1={cy - r * 0.8} x2={cx} y2={cy + r * 0.8} />{/if}
  {:else if it.kind === "cutout" && it.d}
    <circle class="item" class:heavy={it.heavy} {cx} {cy} r={Math.max(0.8, (it.d / 2) * k)} />
  {:else}
    <rect class={it.next === undefined ? `item ${it.kind}` : "next"} class:heavy={it.heavy} x={X(it.x)} y={Y(it.y)} width={it.w * k} height={it.h * k} rx={it.oval ? (Math.min(it.w, it.h) / 2) * k : 0} stroke-dasharray={it.stuck ? "1.6 1" : undefined} />
    {#if it.kind === "rail" && it.next === undefined}{@render slotsIn(it, !!it.up, it.heavy)}{/if}
  {/if}
  {#if it.heavy && it.no !== undefined && (it.kind === "device" || it.kind === "assembly")}
    <!-- The way up it's fitted (v0.8 E378): its top, or a strip's field side (v0.9 E413, E479). -->
    {@const a = Math.min(Math.min(it.w, it.h) * k * 0.25, 4)}
    <polygon class="up" transform="translate({cx} {cy}) rotate({{ up: 0, right: 90, down: 180, left: 270 }[it.top ?? 'up']}) translate(0 {((it.top === 'left' || it.top === 'right' ? it.w : it.h) * k) / -2})" points="0,{a * 0.2} {-a / 2},{a} {a / 2},{a}" />
  {/if}
  {#each it.fixings ?? [] as q, i (i)}<circle class="fix" cx={X(q[0])} cy={Y(q[1])} r="0.6" />{/each}
  <!-- A plate's fixing holes (v0.9 E169); a plate with none is dashed, stuck on. -->
  {#each it.holes ?? [] as h, i (i)}<circle class="item heavy" cx={X(h[0])} cy={Y(h[1])} r={Math.max((h[2] / 2) * k, 0.5)} />{/each}
{/each}

<!-- What's marked out (v0.9 E242): a centre line for each length of rail and trunking, past both its ends with a tick where
     it starts and stops, and the corners of what's screwed down; another page's light. -->
{#each pg.drawn?.lines ?? [] as l (l.id)}
  <rect class="box {l.kind}" x={X(l.box.x)} y={Y(l.box.y)} width={l.box.w * k} height={l.box.h * k} />
  {#if l.kind === "rail"}{@render slotsIn(l.box, l.up, false)}{/if}
{/each}
{#each pg.drawn?.outlines ?? [] as o (o.id)}
  {@const b = { x: X(o.box.x), y: Y(o.box.y), w: o.box.w * k, h: o.box.h * k }}
  {@const c = Math.min(4, b.w * 0.3, b.h * 0.3)}
  <rect class="box" x={b.x} y={b.y} width={b.w} height={b.h} />
  <g class="cline" class:light={!mine.has(o.id)}>
    {#each [[b.x, b.y, 1, 1], [b.x + b.w, b.y, -1, 1], [b.x, b.y + b.h, 1, -1], [b.x + b.w, b.y + b.h, -1, -1]] as const as [x, y, sx, sy], i (i)}<polyline points="{x + sx * c},{y} {x},{y} {x},{y + sy * c}" />{/each}
  </g>
  {#each o.fixings ?? [] as q, i (i)}<circle class="box" cx={X(q[0])} cy={Y(q[1])} r="0.8" />{/each}
{/each}
{#each pg.drawn?.lines ?? [] as l (l.id)}
  {@const b = { x: X(l.box.x), y: Y(l.box.y), w: l.box.w * k, h: l.box.h * k }}
  <g class="cline" class:light={!mine.has(l.id)}>
    {#if l.up}
      {@const x = b.x + b.w / 2}
      <line x1={x} y1={b.y - 2} x2={x} y2={b.y + b.h + 2} />
      {#each [b.y, b.y + b.h] as y, i (i)}<line x1={x - 1.7} y1={y} x2={x + 1.7} y2={y} />{/each}
    {:else}
      {@const y = b.y + b.h / 2}
      <line x1={b.x - 2} y1={y} x2={b.x + b.w + 2} y2={y} />
      {#each [b.x, b.x + b.w] as x, i (i)}<line x1={x} y1={y - 1.7} x2={x} y2={y + 1.7} />{/each}
    {/if}
  </g>
{/each}
<!-- Its holes, its cut-outs and what's carried across to it; one that isn't this page's light. -->
{#each marks as m, i (i)}
  {@const [cx, cy] = [X(m.x), Y(m.y)]}
  <g class="mark" class:light={drills ? !m.heavy : m.done}>
    {#if m.kind === "hole" || m.kind === "shaft"}
      {@const r = m.kind === "shaft" ? 1.6 : Math.max(0.5, ((m.d ?? 2) / 2) * k)}
      {@const arm = Math.max(1.2, r + (m.kind === "shaft" ? 0.8 : 0.4))}
      <circle {cx} {cy} {r} /><line x1={cx - arm} y1={cy} x2={cx + arm} y2={cy} /><line x1={cx} y1={cy - arm} x2={cx} y2={cy + arm} />
    {:else if m.kind === "rect"}
      {#if m.face && !drills}<rect class="face" x={X(m.face.x)} y={Y(m.face.y)} width={m.face.w * k} height={m.face.h * k} />{/if}
      <rect class="dash" x={cx} y={cy} width={m.w! * k} height={m.h! * k} />
    {:else if m.kind === "oval"}
      <!-- An oval (v0.9 E279, E938): a centre at each end, which it's marked and drilled by, and its sides between them. -->
      {@const r = (Math.min(m.w!, m.h!) * k) / 2}
      <rect class="dash" x={cx} y={cy} width={m.w! * k} height={m.h! * k} rx={r} ry={r} />
      {#each ovalCentres(m) as [ex, ey], j (j)}
        {#if drills}<circle cx={X(ex)} cy={Y(ey)} {r} />{/if}
        <line x1={X(ex) - 1.2} y1={Y(ey)} x2={X(ex) + 1.2} y2={Y(ey)} /><line x1={X(ex)} y1={Y(ey) - 1.2} x2={X(ex)} y2={Y(ey) + 1.2} />
      {/each}
    {:else if m.kind === "unset"}
      <line x1={cx - 2} y1={cy - 2} x2={cx + 2} y2={cy + 2} /><line x1={cx - 2} y1={cy + 2} x2={cx + 2} y2={cy - 2} />
    {/if}
  </g>
{/each}
<!-- A row at even centres as one (v0.9 E110): its marks joined, the table saying how many and how far apart. -->
{#each pg.centres ?? [] as c, i (i)}<line class="centres" x1={X(c.x1)} y1={Y(c.y)} x2={X(c.x2)} y2={Y(c.y)} />{/each}

<!-- Its front edge (v0.9 E172) or its top (v0.9 E930), and its datum, an arrow each way its figures go from it. -->
{#if pg.front && front}
  <line class="frontline" x1={pg.front === "right" ? f.x + W : f.x} y1={pg.front === "bottom" ? f.y + H : f.y} x2={pg.front === "left" ? f.x : f.x + W} y2={pg.front === "top" ? f.y : f.y + H} />
  <text class="edgeword" x={f.x + front.x + front.w / 2} y={f.y + front.y + front.h / 2} text-anchor="middle" dominant-baseline="central" transform={pg.front === "left" || pg.front === "right" ? `rotate(-90 ${f.x + front.x + front.w / 2} ${f.y + front.y + front.h / 2})` : undefined}>FRONT</text>
{/if}
{#if top}<text class="edgeword" x={f.x + top.x + top.w / 2} y={f.y + top.y + top.h / 2} text-anchor="middle" dominant-baseline="central">TOP</text>{/if}
{#if pg.datum && v.y < 0.5 && (right ? v.x + v.w > pg.area!.w - 0.5 : v.x < 0.5)}
  {@const [x, y, s] = right ? [f.x + W, f.y, -1] : [f.x, f.y, 1]}
  {@const [a, d] = [Math.min(7, W / 3), Math.min(7, H / 3)]}
  <polygon class="up" points="{x},{y} {x - s * 3},{y} {x},{y - 3}" />
  <text class="datum" {x} y={y - 3.9} text-anchor={right ? "start" : "end"}>DATUM</text>
  <line class="waythick" x1={x} y1={y} x2={x + s * (a - 1.6)} y2={y} /><polygon class="up" points="{x + s * a},{y} {x + s * (a - 2.2)},{y - 0.95} {x + s * (a - 2.2)},{y + 0.95}" />
  <line class="waythick" x1={x} y1={y} x2={x} y2={y + d - 1.6} /><polygon class="up" points="{x},{y + d} {x - 0.95},{y + d - 2.2} {x + 0.95},{y + d - 2.2}" />
{/if}

<!-- The numbers over them all, each on its thing or clear beside it (v0.9 E170), then the letters. -->
{#each numbers as q (q.no)}
  {@const [x, y] = [f.x + q.at[0], f.y + q.at[1]]}
  {#if q.line}<line class="lead" x1={x} y1={y} x2={f.x + q.line[0]} y2={f.y + q.line[1]} />{/if}
  {#if q.arrow}
    {@const [a, z] = [q.arrow.from, q.arrow.to]}
    {@const l = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1}
    {@const [ux, uy] = [(z[0] - a[0]) / l, (z[1] - a[1]) / l]}
    <line class="noline" x1={f.x + a[0]} y1={f.y + a[1]} x2={f.x + z[0] - ux * 1.2} y2={f.y + z[1] - uy * 1.2} />
    <polygon class="up" points="{f.x + z[0]},{f.y + z[1]} {f.x + z[0] - ux * 1.2 - uy * 0.48},{f.y + z[1] - uy * 1.2 + ux * 0.48} {f.x + z[0] - ux * 1.2 + uy * 0.48},{f.y + z[1] - uy * 1.2 - ux * 0.48}" />
  {/if}
  <circle class="ring" class:light={q.light} cx={x} cy={y} r={PACK_NO_R} />
  <text class="no" class:light={q.light} {x} y={y + (2.5 * CAP_HEIGHT) / 2} font-size="2.5" text-anchor="middle">{q.no}</text>
{/each}
{#each letters as l, i (i)}
  {#if l.to}<line class="lead" x1={f.x + l.at[0]} y1={f.y + l.at[1]} x2={f.x + l.to[0]} y2={f.y + l.to[1]} />{/if}
  <text class="letter" x={f.x + l.at[0]} y={f.y + l.at[1] + LETTER_T * 0.37} text-anchor="middle" font-size={LETTER_T}>{l.letter}</text>
{/each}

<style>
  text {
    fill: #000;
  }
  .area {
    fill: none;
    stroke: #000;
    stroke-width: 0.3;
  }
  .area.part {
    stroke-dasharray: 2 1;
  }
  .guideline {
    stroke: #b9cbe6;
    stroke-width: 0.15;
    stroke-dasharray: 1.2 0.9;
  }
  .ext {
    fill: none;
    stroke: #777;
    stroke-width: 0.12;
  }
  .item {
    fill: #fff;
    stroke: #999;
    stroke-width: 0.15;
  }
  .item.trunking {
    fill: #f0f0f0;
  }
  .item.heavy {
    stroke: #000;
    stroke-width: 0.3;
  }
  .item.trunking.heavy {
    fill: #e4e4e4;
  }
  circle.item.heavy {
    stroke-width: 0.2;
  }
  /* A pan's way cover (v0.9 E912): yellow, as it is. */
  .item.waycover {
    fill: #f6cf3a;
    stroke-width: 0.15;
  }
  .item:not(.heavy):not(.trunking):not(.rail):not(.frame) {
    fill: none;
  }
  .item.frame {
    fill: #f0f0f0;
  }
  .next {
    fill: none;
    stroke: #999;
    stroke-width: 0.2;
    stroke-dasharray: 1.4 0.9;
  }
  .slot {
    fill: #fff;
    stroke: #999;
    stroke-width: 0.1;
  }
  .slot.heavy {
    stroke: #333;
    stroke-width: 0.15;
  }
  .box {
    fill: none;
    stroke: #bbb;
    stroke-width: 0.15;
  }
  .box.trunking {
    fill: #efefef;
  }
  .cline {
    fill: none;
    stroke: #1f5fa8;
    stroke-width: 0.35;
  }
  .cline.light {
    stroke: #b9cbe6;
    stroke-width: 0.2;
  }
  .mark :global(*) {
    fill: none;
    stroke: #000;
    stroke-width: 0.22;
  }
  .mark.light :global(*) {
    stroke: #aaa;
  }
  .mark .dash {
    stroke-dasharray: 1 0.6;
  }
  .mark .face {
    stroke: #bbb;
  }
  .centres {
    stroke: #000;
    stroke-width: 0.18;
    stroke-dasharray: 1.6 1;
  }
  .lens {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.25;
  }
  .knob {
    stroke: #000;
    stroke-width: 0.6;
  }
  .up,
  .fix {
    fill: #000;
  }
  .frontline {
    stroke: #000;
    stroke-width: 0.9;
  }
  .edgeword {
    font-size: 2.6px;
    font-weight: bold;
    paint-order: stroke;
    stroke: #fff;
    stroke-width: 0.5;
  }
  .datum {
    font-size: 2.4px;
  }
  .waythick {
    stroke: #000;
    stroke-width: 0.6;
  }
  .ring {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.2;
  }
  .ring.light {
    stroke: #bbb;
  }
  .no {
    font-weight: bold;
  }
  .no.light {
    fill: #999;
  }
  .noline {
    stroke: #000;
    stroke-width: 0.2;
  }
  .letter {
    fill: #1f5fa8;
    font-weight: bold;
    paint-order: stroke;
    stroke: #fff;
    stroke-width: 0.5;
  }
  .lead {
    stroke: #1f5fa8;
    stroke-width: 0.12;
  }
</style>
