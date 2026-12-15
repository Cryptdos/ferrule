<script lang="ts">
  /**
   * *Export build pack…* (v0.8 E383, as steps since E386): A4 landscape, laid out by `buildpack.ts`. The first page is
   * what's in the box; then a step a page: its box of what to take at the top left, and the plate or door as it stands
   * by then beside it, what's fitted already light, the step's things heavy and numbered, each placed by dimension lines
   * beside what they measure, a level further out where a figure would touch another (`dimLevels`). Each device's
   * arrow, the way up it's fitted (E378), is drawn here as on screen.
   */
  import type { Project } from "../../core/model";
  import { buildPack, dimLevels, DIM_GAP, DIM_STEP, type PackDim, type PackPage } from "../../core/buildpack";
  import ExportHead from "./ExportHead.svelte";
  import { PLATES_BOTTOM, PLATES_PAGE, PLATES_TOP } from "../../core/platesheet";

  let { project }: { project: Project } = $props();
  const pages = $derived(buildPack(project));
  const T = 2.4;
  const LINE = T * 1.35;
  /** The step's box: what to take for it, at the top left. */
  const BOX = { x: 10, y: PLATES_TOP, w: 100 };
  const boxCols = [
    { title: "No.", w: 8 },
    { title: "What", w: 66 },
    { title: "Size, mm", w: 26 },
  ];
  const boxX = boxCols.reduce<number[]>((a, _c, i) => [...a, i ? a[i - 1]! + boxCols[i - 1]!.w : 0], []);
  /** The drawing's room: the page's width, under the step's box, down to the foot; a margin round it for dimensions
   *  that run out past the plate's edges. */
  const ROOM = { x: 10, r: PLATES_PAGE.w - 10, b: PLATES_BOTTOM, margin: 12 };
  const DIM_T = 2;
  const boxLines = (pg: PackPage) => pg.rows.reduce((a, r) => a + (r.note ? 2 : 1), 0);

  /** The drawing's place and scale, and each dimension's level. */
  function frame(pg: PackPage): { x: number; y: number; k: number; levels: number[] } | null {
    if (!pg.area) return null;
    const top = BOX.y + (boxLines(pg) + 1) * LINE + 4;
    const w = ROOM.r - ROOM.x - 2 * ROOM.margin;
    const h = ROOM.b - top - ROOM.margin;
    const k = Math.min(w / pg.area.w, h / pg.area.h);
    return { x: ROOM.x + ROOM.margin + (w - pg.area.w * k) / 2, y: top + ROOM.margin, k, levels: dimLevels(pg.dims, k) };
  }
  const clip = (s: string, w: number, t = T) => (s.length * t * 0.55 > w - 1 ? s.slice(0, Math.max(1, Math.floor((w - 1) / (t * 0.55)) - 1)) + "…" : s);
  /**
   * A dimension in page mm (v0.8 E386): its line beside what it measures, above it (`h`) or left of it (`v`), a level
   * further out for each `level`; its extension lines from the two points; its figure over the line's middle (a third of
   * the way down an upright one, clear of the figures over a row at its foot), or past its end where it's too short.
   */
  function drawn(d: PackDim, level: number, f: { x: number; y: number; k: number }) {
    const X = (x: number) => f.x + x * f.k;
    const Y = (y: number) => f.y + y * f.k;
    const tw = d.text.length * DIM_T * 0.55;
    if (d.dir === "h") {
      const y = Y(d.b[1]) - DIM_GAP - level * DIM_STEP;
      const [x1, x2] = [X(d.a[0]), X(d.b[0])].sort((p, q) => p - q) as [number, number];
      const short = x2 - x1 < tw + 2;
      return { line: [x1, y, x2, y], ext: [[X(d.a[0]), Y(d.a[1]), X(d.a[0]), y - 0.8], [X(d.b[0]), Y(d.b[1]), X(d.b[0]), y - 0.8]], text: { x: short ? x2 + 1 + tw / 2 : (x1 + x2) / 2, y: y - 0.7, rot: 0 }, h: true };
    }
    const x = X(d.b[0]) - DIM_GAP - level * DIM_STEP;
    const [y1, y2] = [Y(d.a[1]), Y(d.b[1])].sort((p, q) => p - q) as [number, number];
    const short = y2 - y1 < tw + 2;
    return { line: [x, y1, x, y2], ext: [[X(d.a[0]), Y(d.a[1]), x - 0.8, Y(d.a[1])], [X(d.b[0]), Y(d.b[1]), x - 0.8, Y(d.b[1])]], text: { x: x - 0.7, y: short ? y2 + 1 + tw / 2 : y1 + Math.max(tw / 2 + 1, (y2 - y1) * 0.35), rot: -90 }, h: false };
  }
  /** An arrowhead at (x, y) pointing along +1 or -1 of its axis. */
  const arrow = (x: number, y: number, h: boolean, s: 1 | -1) => (h ? `${x},${y} ${x - s * 1.2},${y - 0.4} ${x - s * 1.2},${y + 0.4}` : `${x},${y} ${x - 0.4},${y - s * 1.2} ${x + 0.4},${y - s * 1.2}`);
</script>

{#each pages as pg, n (n)}
  {@const f = frame(pg)}
  <svg class="sheet" xmlns="http://www.w3.org/2000/svg" width="{PLATES_PAGE.w}mm" height="{PLATES_PAGE.h}mm" viewBox="0 0 {PLATES_PAGE.w} {PLATES_PAGE.h}">
    <rect class="border" x="5" y="5" width={PLATES_PAGE.w - 10} height={PLATES_PAGE.h - 10} />
    <!-- The head (v0.8 E385): the step and its stage, the build pack and where it is, the set's details at the right. -->
    <ExportHead {project} title={pg.step ? `Step ${pg.step} · ${pg.title}` : pg.title} sub="Build pack{pg.of ? ` · ${pg.of}` : ''} · page {n + 1} of {pages.length}" width={PLATES_PAGE.w} />

    {#if pg.cut}
      <!-- What's in the box: the cut list, then the parts to fit, counted by device. -->
      {@const half = (PLATES_PAGE.w - 30) / 2}
      {#if pg.cut.length}
        <text class="b cell" x="10" y={PLATES_TOP}>Cut to length</text>
        {#each [["Section", "Length", "Qty", "Pieces"], ...pg.cut] as r, i (i)}
          {#each r as c, j (j)}<text class="cell" class:b={i === 0 || r[0]!.startsWith("Total")} x={10 + [0, 52, 72, 84][j]!} y={PLATES_TOP + (i + 1.4) * LINE}>{clip(c, [52, 20, 12, half - 84][j]!)}</text>{/each}
        {/each}
      {/if}
      {#if pg.parts?.length}
        <text class="b cell" x={20 + half} y={PLATES_TOP}>Parts to fit</text>
        {#each [["Item", "Maker and part", "Qty", "Unit"], ...pg.parts] as r, i (i)}
          {#each r.slice(0, 4) as c, j (j)}<text class="cell" class:b={i === 0} x={20 + half + [0, 62, 104, 114][j]!} y={PLATES_TOP + (i + 1.4) * LINE}>{clip(c, [62, 42, 10, 16][j]!)}</text>{/each}
        {/each}
      {/if}
    {:else if f && pg.area}
      <!-- What to take for this step (v0.8 E386): its number, its tag and name, its size or cut length. -->
      <rect class="box" x={BOX.x} y={BOX.y - LINE} width={BOX.w} height={(boxLines(pg) + 1.6) * LINE} />
      {#each boxCols as col, j (j)}<text class="cell b" x={BOX.x + 1.5 + boxX[j]!} y={BOX.y}>{col.title}</text>{/each}
      {#each pg.rows as r, i (i)}
        {@const y = BOX.y + (1 + pg.rows.slice(0, i).reduce((a, q) => a + (q.note ? 2 : 1), 0)) * LINE}
        {#each [String(r.no), r.what, r.size] as v, j (j)}<text class="cell" class:b={j === 0} x={BOX.x + 1.5 + boxX[j]!} {y}>{clip(v, boxCols[j]!.w)}</text>{/each}
        {#if r.note}<text class="note" x={BOX.x + 1.5 + boxX[1]!} y={y + LINE}>{r.note}</text>{/if}
      {/each}

      <!-- The plate or the door as it stands by now. -->
      <g transform="translate({f.x} {f.y}) scale({f.k})">
        <rect class="area" x="0" y="0" width={pg.area.w} height={pg.area.h} style:stroke-width={0.35 / f.k} />
        {#each pg.items as it (it.id)}
          {#if it.kind === "cutout" && it.unset}
            <!-- No cut-out set (v0.9 E6): a cross at its centre and the words, in place of a hole. -->
            {@const c = 2.5 / f.k}
            <line class="item" class:heavy={it.heavy} x1={it.x - c} y1={it.y - c} x2={it.x + c} y2={it.y + c} style:stroke-width={0.25 / f.k} />
            <line class="item" class:heavy={it.heavy} x1={it.x - c} y1={it.y + c} x2={it.x + c} y2={it.y - c} style:stroke-width={0.25 / f.k} />
            {#if it.heavy}<text class="unset" x={it.x} y={it.y + c + 3.2 / f.k} font-size={2.6 / f.k} text-anchor="middle">cut-out not set</text>{/if}
            {#if it.no !== undefined}
              <circle class="noc" cx={it.x} cy={it.y - c - 2.6 / f.k} r={2.2 / f.k} style:stroke-width={0.2 / f.k} />
              <text class="no" x={it.x} y={it.y - c - 2.6 / f.k} font-size={2.6 / f.k} text-anchor="middle" dominant-baseline="central">{it.no}</text>
            {/if}
          {:else if it.kind === "cutout" && it.d}
            <circle class="item" class:heavy={it.heavy} cx={it.x + it.w / 2} cy={it.y + it.h / 2} r={it.d / 2} style:stroke-width={(it.heavy ? 0.35 : 0.15) / f.k} />
          {:else}
            <rect class="item" class:heavy={it.heavy} class:rail={it.kind === "rail"} class:trunking={it.kind === "trunking"} x={it.x} y={it.y} width={it.w} height={it.h} style:stroke-width={(it.heavy ? 0.35 : 0.15) / f.k} />
          {/if}
          {#if it.kind === "device" && it.heavy}
            <!-- The way up it's fitted (E378). -->
            {@const ah = Math.min(it.w, it.h) * 0.25}
            <polygon class="up" points="{it.x + it.w / 2},{it.y + ah * 0.2} {it.x + it.w / 2 - ah * 0.5},{it.y + ah} {it.x + it.w / 2 + ah * 0.5},{it.y + ah}" />
          {/if}
          {#if it.no !== undefined && !it.unset}
            <circle class="noc" cx={it.x + it.w / 2} cy={it.y + it.h / 2} r={2.2 / f.k} style:stroke-width={0.2 / f.k} />
            <text class="no" x={it.x + it.w / 2} y={it.y + it.h / 2} font-size={2.6 / f.k} text-anchor="middle" dominant-baseline="central">{it.no}</text>
          {/if}
        {/each}
      </g>

      <!-- Each of the step's things placed by dimension lines (v0.8 E386), in mm. -->
      {#each pg.dims as d, i (i)}
        {@const g = drawn(d, f.levels[i]!, f)}
        {#each g.ext as e, j (j)}<line class="ext" x1={e[0]} y1={e[1]} x2={e[2]} y2={e[3]} />{/each}
        <line class="dim" x1={g.line[0]} y1={g.line[1]} x2={g.line[2]} y2={g.line[3]} />
        <polygon class="arrow" points={arrow(g.line[0]!, g.line[1]!, g.h, -1)} />
        <polygon class="arrow" points={arrow(g.line[2]!, g.line[3]!, g.h, 1)} />
        <text class="fig" x={g.text.x} y={g.text.y} text-anchor="middle" transform={g.text.rot ? `rotate(${g.text.rot} ${g.text.x} ${g.text.y})` : undefined} font-size={DIM_T}>{d.text}</text>
      {/each}
    {/if}
  </svg>
{/each}

<style>
  .sheet {
    display: block;
    margin: 8mm auto;
    background: #fff;
    box-shadow: 0 1px 6px rgba(0, 0, 0, 0.4);
    font-family: var(--drawing-font);
  }
  .border,
  .area,
  .box {
    fill: none;
    stroke: #000;
    stroke-width: 0.25;
  }
  text {
    fill: #000;
  }
  .cell {
    font-size: 2.4px;
  }
  .note {
    font-size: 2px;
    fill: #555;
  }
  .b {
    font-weight: bold;
  }
  .item {
    fill: none;
    stroke: #999;
  }
  .item.heavy {
    stroke: #000;
  }
  .item.rail:not(.heavy),
  .item.trunking:not(.heavy) {
    fill: #f2f2f2;
  }
  .up {
    fill: #000;
  }
  .unset {
    fill: #000;
    font-style: italic;
  }
  .noc {
    fill: #fff;
    stroke: #000;
  }
  .no {
    font-weight: bold;
  }
  .ext {
    stroke: #777;
    stroke-width: 0.12;
  }
  .dim {
    stroke: #000;
    stroke-width: 0.18;
  }
  .arrow {
    fill: #000;
  }
  @media print {
    .sheet {
      margin: 0;
      box-shadow: none;
      break-after: page;
    }
    .sheet:last-child {
      break-after: auto;
    }
  }
</style>
