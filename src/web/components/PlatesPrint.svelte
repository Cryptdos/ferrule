<script lang="ts">
  /**
   * *Export label plates…* (v0.8 E4): every plate in the project for the engraver, A4 landscape, the schedule first and
   * then each plate's drawing, dimensioned from its top left corner. Laid out by `platesheet.ts`; this only draws it.
   */
  import type { Project } from "../../core/model";
  import { platesToMake } from "../../core/platemake";
  import { symbolPaths } from "../../core/plates";
  import TitleBlock from "./TitleBlock.svelte";
  import { cutoutLabel, layoutPlates, ordinates, plateNote, plateSizeNote, spread, PLATES_BOTTOM, PLATES_PAGE, scaleNote, SCHEDULE_COLUMNS, SCHEDULE_HEAD_H, SCHEDULE_TEXT } from "../../core/platesheet";

  let { project }: { project: Project } = $props();
  /** The title block's page: the set's first sheet, titled *Label plates* (v0.8 E311). */
  const titlePage = $derived(project.pages[0] ? { ...project.pages[0], title: "Label plates", alone: undefined } : null);

  const plates = $derived(platesToMake(project));
  const pages = $derived(layoutPlates(plates));
  const info = $derived(project.project);
  const colX = SCHEDULE_COLUMNS.reduce<number[]>((a, c, i) => [...a, i ? a[i - 1]! + SCHEDULE_COLUMNS[i - 1]!.w : 10], []);
  const tableW = SCHEDULE_COLUMNS.reduce((a, c) => a + c.w, 0);
  const LINE = SCHEDULE_TEXT * 1.3;
  const r1 = (v: number) => String(Math.round(v * 10) / 10);
</script>

{#each pages as pg, n (n)}
  <svg class="sheet" xmlns="http://www.w3.org/2000/svg" width="{PLATES_PAGE.w}mm" height="{PLATES_PAGE.h}mm" viewBox="0 0 {PLATES_PAGE.w} {PLATES_PAGE.h}">
    <rect class="border" x="5" y="5" width={PLATES_PAGE.w - 10} height={PLATES_PAGE.h - 10} />
    <!-- The head: what it is and the set's project and panel. -->
    <text class="title" x="10" y="15">Label plates</text>
    <text class="head" x="10" y="21">{info.title}{info.panelName ? ` · ${info.panelName}` : ""}</text>
    <text class="head" x={PLATES_PAGE.w - 10} y="15" text-anchor="end">{plates.length} {plates.length === 1 ? "plate" : "plates"}</text>
    <line class="rule" x1="5" y1="24" x2={PLATES_PAGE.w - 5} y2="24" />
    <!-- The foot: the set's title block strip, as on a drawing sheet (v0.8 E311), its sheet the page and its drawing
         ref. with *label plates*; the serial under it. -->
    {#if titlePage}<TitleBlock {project} page={titlePage} sheet="{n + 1} of {pages.length}" refSuffix="label plates" />{/if}

    {#if pg.schedule}
      {@const s = pg.schedule}
      <rect class="th" x="10" y={s.y} width={tableW} height={SCHEDULE_HEAD_H} />
      {#each SCHEDULE_COLUMNS as c, i (c.key)}<text class="cell b" x={colX[i]! + 1.4} y={s.y + 1.4 + SCHEDULE_TEXT}>{c.label}</text>{/each}
      {#each s.rows as row, ri (ri)}
        {@const y = s.y + SCHEDULE_HEAD_H + s.rows.slice(0, ri).reduce((a, r) => a + r.h, 0)}
        <rect class="tr" x="10" {y} width={tableW} height={row.h} />
        {#each row.cells as cell, ci (ci)}
          {#each cell as line, li (li)}<text class="cell" class:b={ci === 0} x={colX[ci]! + 1.4} y={y + 1.4 + SCHEDULE_TEXT + li * LINE}>{line}</text>{/each}
        {/each}
      {/each}
      {#each colX.slice(1) as x, i (i)}
        <line class="col" x1={x} y1={s.y} x2={x} y2={s.y + SCHEDULE_HEAD_H + s.rows.reduce((a, r) => a + r.h, 0)} />
      {/each}
    {/if}

    {#each pg.cells as cell (cell.plate.tag)}
      {@const p = cell.plate}
      {@const k = 1 / cell.scale}
      {@const o = ordinates(p)}
      {@const fx = spread(o.xs.map((x) => x * k))}
      {@const fy = spread(o.ys.map((y) => y * k))}
      <g transform="translate({cell.x} {cell.y})">
        <text class="tag" x="0" y="-10.5">{p.tag}</text>
        <text class="scale" x={cell.w} y="-10.5" text-anchor="end">{scaleNote(cell.scale)}</text>
        <rect class="plate" x="0" y="0" width={p.w * k} height={p.h * k} style:fill={p.colour.fill} />
        {#if p.symbol}
          {@const sk = (p.symbol.size * k) / 100}
          <g transform="translate({p.symbol.x * k} {p.symbol.y * k}) scale({sk})">
            {#each symbolPaths(p.symbol.value, p.symbol.arrow) as sp, i (i)}<path d={sp.d} style:fill={sp.fill ? p.colour.text : "none"} style:stroke={p.colour.text} style:stroke-width={Math.max(3, 0.25 / sk)} />{/each}
          </g>
        {/if}
        {#each [...p.lines, ...p.captions] as t, i (i)}
          <text class="engr" x={t.at[0] * k} y={t.at[1] * k} font-size={t.mm * k} text-anchor={t.anchor} dominant-baseline="central" style:fill={p.colour.text} transform={t.angle ? `rotate(${t.angle} ${t.at[0] * k} ${t.at[1] * k})` : undefined}>{t.text}</text>
        {/each}
        {#each p.cutouts as c, i (i)}
          {#if c.d}<circle class="cut" cx={c.at[0] * k} cy={c.at[1] * k} r={(c.d * k) / 2} />
          {:else}<rect class="cut" x={(c.at[0] - (c.w ?? 0) / 2) * k} y={(c.at[1] - (c.h ?? 0) / 2) * k} width={(c.w ?? 0) * k} height={(c.h ?? 0) * k} />{/if}
          <line class="ctr" x1={c.at[0] * k - 2} y1={c.at[1] * k} x2={c.at[0] * k + 2} y2={c.at[1] * k} />
          <line class="ctr" x1={c.at[0] * k} y1={c.at[1] * k - 2} x2={c.at[0] * k} y2={c.at[1] * k + 2} />
          <!-- Its size clear of the centre mark (v0.8 E308): inside the hole where it fits, else on a short leader. -->
          {@const ct = c.d ? `Ø${r1(c.d)}` : `${r1(c.w ?? 0)} × ${r1(c.h ?? 0)}`}
          {@const cl = cutoutLabel(c, k, ct)}
          {#if cl.leader}<line class="ctr" x1={cl.leader[0]} y1={cl.leader[1]} x2={cl.leader[2]} y2={cl.leader[3]} />{/if}
          <text class="dim" x={cl.x} y={cl.y}>{ct}</text>
        {/each}
        {#each p.holes.at as q, i (i)}<circle class="hole" cx={q[0] * k} cy={q[1] * k} r={Math.max(0.3, (p.holes.d * k) / 2)} />{/each}
        <!-- Ordinates from its top left corner: along its top, then down its left. -->
        {#each o.xs as x, i (x)}
          <polyline class="ord" points="{x * k},-0.8 {x * k},-2 {fx[i]},-2.8" />
          <text class="dim" x={fx[i]! + 0.65} y="-3.4" transform="rotate(-90 {fx[i]! + 0.65} -3.4)">{r1(x)}</text>
        {/each}
        {#each o.ys as y, i (y)}
          <polyline class="ord" points="-0.8,{y * k} -2,{y * k} -2.8,{fy[i]}" />
          <text class="dim" x="-3.4" y={fy[i]} text-anchor="end" dominant-baseline="central">{r1(y)}</text>
        {/each}
        <text class="note" x="0" y={p.h * k + 4}>{plateSizeNote(p)}</text>
        <text class="note" x="0" y={p.h * k + 7.4}>{plateNote(p)}</text>
      </g>
    {/each}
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
  .tr,
  .th,
  .col,
  .rule {
    fill: none;
    stroke: #000;
    stroke-width: 0.25;
  }
  .th {
    fill: #eee;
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
    font-size: 2.5px;
  }
  .b,
  .tag {
    font-weight: bold;
  }
  .tag {
    font-size: 3.5px;
  }
  .scale,
  .note {
    font-size: 2.4px;
  }
  .dim {
    font-size: 1.9px;
  }
  .plate {
    stroke: #000;
    stroke-width: 0.35;
  }
  .cut,
  .hole {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.25;
  }
  .ord {
    fill: none;
  }
  .ctr,
  .ord {
    stroke: #000;
    stroke-width: 0.15;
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
