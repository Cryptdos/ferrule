<script lang="ts">
  import { LINE_MM, TEXT_MM, TITLE_BLOCK_MM } from "../../core/geometry";
  import type { Page, Project } from "../../core/model";
  import { REVISION_ROWS, titleBlock } from "../../core/titleblock";

  /** `sheet` and `refSuffix`: on a page that isn't a sheet of the set (v0.8 E311, the label plates export). */
  let { project, page, sheet, refSuffix }: { project: Project; page: Page; sheet?: string; refSuffix?: string } = $props();

  const tb = $derived(titleBlock(project, page, { sheet, refSuffix }));
  const rv = $derived(tb.revisions);
  /**
   * The margin below the title block, right-aligned to the frame's edge: the panel's serial on every sheet (v0.8 E7),
   * *S/N 482-1390-576*. Never in *Status*.
   */
  const footer = $derived(project.project.serialNo ? `S/N ${project.project.serialNo}` : "");

  /** Squeeze text that would overrun its box (osifont averages ~0.45 em per character). */
  function fit(text: string, size: number, room: number): number | undefined {
    return text.length * size * 0.5 > room ? room : undefined;
  }
</script>

<g class="tb" transform="translate({TITLE_BLOCK_MM.x} {TITLE_BLOCK_MM.y})" style="--detail: {TEXT_MM.detail}px; --tag: {TEXT_MM.note}px; --thin: {LINE_MM.thin}; --frame: {LINE_MM.frame}">
  <rect class="outer" x="0" y="0" width={tb.w} height={tb.h} />
  <rect x={tb.logo.x} y={tb.logo.y} width={tb.logo.w} height={tb.logo.h} />
  {#if project.logo && project.assets?.[project.logo]}
    <!-- The company logo, fitted inside its cell with a small margin. -->
    <image
      href={project.assets[project.logo]!.data}
      x={tb.logo.x + 1.5}
      y={tb.logo.y + 1.5}
      width={tb.logo.w - 3}
      height={tb.logo.h - 3}
      preserveAspectRatio="xMidYMid meet"
    />
  {/if}
  {#each tb.cells as c (c.label)}
    {@const size = c.big ? TEXT_MM.heading : TEXT_MM.note}
    <rect x={c.x} y={c.y} width={c.w} height={c.h} />
    <text class="label" x={c.x + 0.8} y={c.y + 1.8}>{c.label}</text>
    {#if c.value}
      <text
        class="value"
        class:big={c.big}
        x={c.x + 1.5}
        y={c.y + c.h - 1.2}
        font-size={size}
        textLength={fit(c.value, size, c.w - 3)}
        lengthAdjust="spacingAndGlyphs">{c.value}</text
      >
    {/if}
  {/each}
  <!-- The latest revision's status, large along the top (v0.7 E31); none with no revisions. -->
  <line x1={rv.x} y1={rv.statusH} x2={tb.w} y2={rv.statusH} />
  <text class="label" x={rv.x + 0.8} y={1.8}>Status</text>
  {#if rv.status}
    {@const room = rv.w - 16}
    <text
      class="value status"
      x={rv.x + 8 + room / 2}
      y={rv.statusH - 1}
      text-anchor="middle"
      font-size={TEXT_MM.heading}
      textLength={fit(rv.status, TEXT_MM.heading, room)}
      lengthAdjust="spacingAndGlyphs">{rv.status}</text
    >
  {/if}
  {#each Array.from({ length: REVISION_ROWS }) as _, i (i)}
    {@const y = rv.statusH + (i + 1) * rv.rowH}
    {#if i < REVISION_ROWS - 1}<line x1={rv.x} y1={y} x2={tb.w} y2={y} />{/if}
  {/each}
  {#each rv.cols as col, i (col.label)}
    {@const x = rv.x + rv.cols.slice(0, i).reduce((s, c) => s + c.w, 0)}
    <line x1={x} y1={i ? rv.statusH : 0} x2={x} y2={tb.h} />
    {#each rv.rows as row, r (r)}
      {@const v = row[i] ?? ""}
      <text
        class="rev"
        x={x + 1}
        y={rv.statusH + rv.rowH * (r + 1 + REVISION_ROWS - rv.rows.length) - 1.1}
        textLength={fit(v, TEXT_MM.note, col.w - 1.6)}
        lengthAdjust="spacingAndGlyphs">{v}</text
      >
    {/each}
  {/each}
  {#if footer}
    <!-- In the margin below the title block, right-aligned to the frame's edge, about 6 mm above the paper's (v0.8 E7, E128). -->
    <text class="label footer" x={tb.w} y={tb.h + 3.2} text-anchor="end">{footer}</text>
  {/if}
</g>

<style>
  rect,
  line {
    fill: none;
    stroke: #000;
    stroke-width: var(--thin);
  }
  rect.outer {
    stroke-width: var(--frame);
  }
  text {
    font-family: var(--drawing-font);
    fill: #000;
  }
  .label {
    font-size: var(--detail);
  }
  .rev {
    font-size: var(--tag);
  }
</style>
