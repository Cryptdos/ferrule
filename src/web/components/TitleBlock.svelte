<script lang="ts">
  import { LINE_MM, TEXT_MM, TITLE_BLOCK_MM } from "../../core/geometry";
  import type { Page, Project } from "../../core/model";
  import { REVISION_ROWS, titleBlock } from "../../core/titleblock";
  import { textWidth } from "../../core/textwidth";

  /** `sheet` and `refSuffix`: on a page that isn't a sheet of the set (v0.8 E311, the label plates export). */
  let { project, page, sheet, refSuffix }: { project: Project; page: Page; sheet?: string; refSuffix?: string } = $props();

  const tb = $derived(titleBlock(project, page, { sheet, refSuffix }));
  const rv = $derived(tb.revisions);
  /**
   * The margin below the title block, right-aligned to the frame's edge: the panel's serial on every sheet (v0.8 E7),
   * *S/N 482-1390-576*. Never in *Status*.
   */
  const footer = $derived(project.project.serialNo ? `S/N ${project.project.serialNo}` : "");

  /**
   * How far down its cell a label's baseline is; along the top, as far from the frame's thick line as the rest are from
   * their thin ones (E775; put back in line, his picture of 30 Dec 2026, 19:58).
   */
  const LABEL = 1.8;
  const LABEL_TOP = LABEL + (LINE_MM.frame - LINE_MM.thin) / 2;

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
    <text class="label" x={c.x + 0.8} y={c.y ? c.y + LABEL : LABEL_TOP}>{c.label}</text>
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
  <!-- The drawing's status as dots (v0.9 E377): the five, a dot each, the latest revision's filled, each with the issues
       that went out at it, in line with the revisions' rows. -->
  <rect x={tb.status.x} y="0" width={tb.status.w} height={tb.h} />
  <text class="label" x={tb.status.x + 0.8} y={LABEL_TOP}>Status</text>
  {#each tb.status.dots as d, i (d.status)}
    {@const cy = rv.headH + rv.rowH * (i + 0.5)}
    {@const room = tb.status.w - 4.4 - (d.issues ? textWidth(d.issues, TEXT_MM.detail) + 1 : 0)}
    <circle class="dot" class:filled={d.filled} cx={tb.status.x + 1.9} cy={cy} r={0.9} />
    <text class="label" x={tb.status.x + 3.4} y={cy + 0.65} textLength={textWidth(d.status, TEXT_MM.detail) > room ? room : undefined} lengthAdjust="spacingAndGlyphs">{d.status}</text>
    {#if d.issues}<text class="label" x={tb.status.x + tb.status.w - 0.8} y={cy + 0.65} text-anchor="end">{d.issues}</text>{/if}
  {/each}
  <!-- The revisions (v0.9 E377): their columns named along the top, five rows of 3.6 mm under them, the oldest dropping off
       the top; each issue's description at 1.8 mm, squeezed by a fifth at most, else cut at a word. -->
  <line x1={rv.x} y1={rv.headH} x2={tb.w} y2={rv.headH} />
  {#each Array.from({ length: REVISION_ROWS - 1 }) as _, i (i)}
    {@const y = rv.headH + (i + 1) * rv.rowH}
    <line x1={rv.x} y1={y} x2={tb.w} y2={y} />
  {/each}
  {#each rv.cols as col, i (col.label)}
    {@const x = rv.x + rv.cols.slice(0, i).reduce((s, c) => s + c.w, 0)}
    {#if i}<line x1={x} y1={0} x2={x} y2={tb.h} />{/if}
    <text class="label" x={x + 0.6} y={LABEL_TOP}>{col.label}</text>
    {#each rv.rows as row, r (r)}
      {@const y = rv.headH + rv.rowH * (r + 1 + REVISION_ROWS - rv.rows.length) - 0.9}
      {#if col.label === "Description"}
        {@const d = rv.desc[r]!}
        <text class="label" x={x + 0.8} y={y} textLength={d.squeeze} lengthAdjust="spacingAndGlyphs">{d.text}</text>
      {:else}
        {@const v = row[i] ?? ""}
        <text class="rev" x={x + 0.8} y={y} textLength={fit(v, TEXT_MM.note, col.w - 1.4)} lengthAdjust="spacingAndGlyphs">{v}</text>
      {/if}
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
  circle.dot {
    fill: none;
    stroke: #000;
    stroke-width: var(--thin);
  }
  circle.dot.filled {
    fill: #000;
  }
</style>
