<script lang="ts">
  /**
   * *Export build pack…* (v0.8 E383): the panel a stage a page, A4 landscape, laid out by `buildpack.ts`. Each page
   * draws the plate or door as it stands by then, what's fitted already light, what's fitted in this stage heavy and
   * numbered, with its list under it; the first page is the cut list and the parts to fit. Each device's arrow, the way
   * up it's fitted (E378), is drawn here as on screen.
   */
  import type { Project } from "../../core/model";
  import { buildPack, PACK_LIST_ROWS, type PackPage } from "../../core/buildpack";
  import TitleBlock from "./TitleBlock.svelte";
  import { PLATES_BOTTOM, PLATES_PAGE, PLATES_TOP } from "../../core/platesheet";

  let { project }: { project: Project } = $props();
  const titlePage = $derived(project.pages[0] ? { ...project.pages[0], title: "Build pack", alone: undefined } : null);
  const pages = $derived(buildPack(project));
  const info = $derived(project.project);
  const T = 2.4;
  const LINE = T * 1.35;
  /** A column's lines: half the page's list, which `buildPack` keeps to two columns of nine. */
  const perCol = (pg: PackPage) => Math.ceil(Math.min(pg.rows.length, PACK_LIST_ROWS) / 2);

  /** The drawing's box on the page and its scale: across the page, above its list. */
  function frame(pg: PackPage): { x: number; y: number; k: number } | null {
    if (!pg.area) return null;
    const listH = (perCol(pg) + 1) * LINE + 4;
    const room = { w: PLATES_PAGE.w - 20, h: PLATES_BOTTOM - PLATES_TOP - listH - 4 };
    const k = Math.min(room.w / pg.area.w, room.h / pg.area.h);
    return { x: 10 + (room.w - pg.area.w * k) / 2, y: PLATES_TOP, k };
  }
  const cols = [
    { title: "No.", w: 7 },
    { title: "What", w: 56 },
    { title: "Size, mm", w: 18 },
    { title: "Where, mm", w: 56 },
  ];
  const colX = cols.reduce<number[]>((a, _c, i) => [...a, i ? a[i - 1]! + cols[i - 1]!.w : 0], []);
  const clip = (s: string, w: number) => (s.length * T * 0.55 > w - 1 ? s.slice(0, Math.max(1, Math.floor((w - 1) / (T * 0.55)) - 1)) + "…" : s);
</script>

{#each pages as pg, n (n)}
  {@const f = frame(pg)}
  <svg class="sheet" xmlns="http://www.w3.org/2000/svg" width="{PLATES_PAGE.w}mm" height="{PLATES_PAGE.h}mm" viewBox="0 0 {PLATES_PAGE.w} {PLATES_PAGE.h}">
    <rect class="border" x="5" y="5" width={PLATES_PAGE.w - 10} height={PLATES_PAGE.h - 10} />
    <text class="title" x="10" y="15">{n + 1}. {pg.title}</text>
    <text class="head" x="10" y="21">{info.title}{info.panelName ? ` · ${info.panelName}` : ""}{pg.of ? ` · ${pg.of}` : ""}</text>
    <text class="head" x={PLATES_PAGE.w - 10} y="15" text-anchor="end">Build pack</text>
    <line class="rule" x1="5" y1="24" x2={PLATES_PAGE.w - 5} y2="24" />
    {#if titlePage}<TitleBlock {project} page={titlePage} sheet="{n + 1} of {pages.length}" refSuffix="build pack" />{/if}

    {#if pg.cut}
      <!-- What's in the box: the cut list, then the parts to fit, counted by device. -->
      {@const half = (PLATES_PAGE.w - 30) / 2}
      {#if pg.cut.length}<text class="b cell" x="10" y={PLATES_TOP}>Cut to length</text>{/if}
      {#each [["Section", "Length", "Qty", "Pieces"], ...pg.cut] as r, i (i)}
        {#each r as c, j (j)}<text class="cell" class:b={i === 0 || r[0]!.startsWith("Total")} x={10 + [0, 52, 72, 84][j]!} y={PLATES_TOP + (i + 1.4) * LINE}>{clip(c, [52, 20, 12, half - 84][j]!)}</text>{/each}
      {/each}
      <text class="b cell" x={20 + half} y={PLATES_TOP}>Parts to fit</text>
      {#each [["Item", "Maker and part", "Qty", "Unit"], ...(pg.parts ?? [])] as r, i (i)}
        {#each r.slice(0, 4) as c, j (j)}<text class="cell" class:b={i === 0} x={20 + half + [0, 62, 104, 114][j]!} y={PLATES_TOP + (i + 1.4) * LINE}>{clip(c, [62, 42, 10, 16][j]!)}</text>{/each}
      {/each}
    {:else if f && pg.area}
      <!-- The plate or the door as it stands by now. -->
      <g transform="translate({f.x} {f.y}) scale({f.k})">
        <rect class="area" x="0" y="0" width={pg.area.w} height={pg.area.h} style:stroke-width={0.35 / f.k} />
        {#each pg.items as it (it.id)}
          {#if it.kind === "cutout" && it.d}
            <circle class="item" class:heavy={it.heavy} cx={it.x + it.w / 2} cy={it.y + it.h / 2} r={it.d / 2} style:stroke-width={(it.heavy ? 0.35 : 0.15) / f.k} />
          {:else}
            <rect class="item" class:heavy={it.heavy} class:rail={it.kind === "rail"} class:trunking={it.kind === "trunking"} x={it.x} y={it.y} width={it.w} height={it.h} style:stroke-width={(it.heavy ? 0.35 : 0.15) / f.k} />
          {/if}
          {#if it.kind === "device" && it.heavy}
            <!-- The way up it's fitted (E378). -->
            {@const ah = Math.min(it.w, it.h) * 0.25}
            <polygon class="up" points="{it.x + it.w / 2},{it.y + ah * 0.2} {it.x + it.w / 2 - ah * 0.5},{it.y + ah} {it.x + it.w / 2 + ah * 0.5},{it.y + ah}" />
          {/if}
          {#if it.no !== undefined}
            <circle class="noc" cx={it.x + it.w / 2} cy={it.y + it.h / 2} r={2.2 / f.k} style:stroke-width={0.2 / f.k} />
            <text class="no" x={it.x + it.w / 2} y={it.y + it.h / 2} font-size={2.6 / f.k} text-anchor="middle" dominant-baseline="central">{it.no}</text>
          {/if}
        {/each}
      </g>
      <!-- Its list: number, what it is, its size or cut length, where it goes; two columns where it's long. -->
      {@const top = f.y + pg.area.h * f.k + 6}
      {#each [0, 1] as c (c)}
        {@const part = pg.rows.slice(c * perCol(pg), (c + 1) * perCol(pg))}
        {#if part.length}
          {@const x0 = 10 + c * 140}
          {#each cols as col, j (j)}<text class="cell b" x={x0 + colX[j]!} y={top}>{col.title}</text>{/each}
          {#each part as r, i (i)}
            {#each [String(r.no), r.what, r.size, r.place] as v, j (j)}<text class="cell" x={x0 + colX[j]!} y={top + (i + 1) * LINE}>{clip(v, cols[j]!.w)}</text>{/each}
          {/each}
        {/if}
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
  .rule,
  .area {
    fill: none;
    stroke: #000;
    stroke-width: 0.25;
  }
  text {
    fill: #000;
  }
  .title {
    font-size: 5px;
    font-weight: bold;
  }
  .head {
    font-size: 2.8px;
  }
  .cell {
    font-size: 2.4px;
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
  .noc {
    fill: #fff;
    stroke: #000;
  }
  .no {
    font-weight: bold;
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
