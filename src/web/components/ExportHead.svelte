<script lang="ts">
  /**
   * The head of a page of an export that isn't the drawing set (v0.8 E385: the label plates, the build pack, the
   * network diagram by itself), in place of the title block at its foot: its title at the left, and at the right the
   * set's details in two columns (*Project*, *Date exported*, *Panel*, *Client*, *Revision*, *Serial no.*), an empty one
   * left out; right of them the company's logo, where there is one (v0.9 E174): the title block's own.
   * Drawn in page millimetres, its rule at `EXPORT_HEAD_H`.
   */
  import type { Project } from "../../core/model";
  import { EXPORT_HEAD_H, exportDetails } from "../../core/titleblock";

  let { project, title, sub = "", width, date = new Date() }: { project: Project; title: string; sub?: string; width: number; date?: Date } = $props();
  const lines = $derived(exportDetails(project, date));
  const T = 2.4;
  const LINE = 4.2;
  /** Its details in two columns, clear of the rule and the border (v0.9 E107): six in one ran over them. */
  const rows = $derived(Math.ceil(lines.length / 2));
  const logo = $derived(project.logo ? project.assets?.[project.logo] : undefined);
  const LOGO = { w: 40, h: 14 };
  const COL = $derived(logo ? 54 : 62);
  const VALUE_W = $derived(logo ? 33 : 40);
  const right = $derived(width - 10 - (logo ? LOGO.w + 4 : 0));
  const at = (i: number) => ({ x: right - 2 * COL + Math.floor(i / rows) * COL + (COL - VALUE_W), y: top + (i % rows) * LINE });
  const fit = (text: string) => (text.length * T * 0.5 > VALUE_W ? VALUE_W : undefined);
  const top = $derived(5 + (EXPORT_HEAD_H - 5 - (rows - 1) * LINE) / 2 + T * 0.35);
</script>

<g class="xhead">
  <text class="title" x="10" y="15">{title}</text>
  {#if sub}<text class="sub" x="10" y="21">{sub}</text>{/if}
  {#each lines as l, i (l.label)}
    {@const p = at(i)}
    <text class="label" x={p.x - 2} y={p.y} text-anchor="end">{l.label}</text>
    <text class="value" x={p.x} y={p.y} textLength={fit(l.value)} lengthAdjust="spacingAndGlyphs">{l.value}</text>
  {/each}
  {#if logo}<image href={logo.data} x={width - 10 - LOGO.w} y={5 + (EXPORT_HEAD_H - 5 - LOGO.h) / 2} width={LOGO.w} height={LOGO.h} preserveAspectRatio="xMaxYMid meet" />{/if}
  <line x1="5" y1={EXPORT_HEAD_H} x2={width - 5} y2={EXPORT_HEAD_H} />
</g>

<style>
  text {
    fill: #000;
    font-family: var(--drawing-font);
  }
  .title {
    font-size: 5px;
    font-weight: bold;
  }
  .sub {
    font-size: 2.8px;
  }
  .label {
    font-size: 2.2px;
    fill: #555;
  }
  .value {
    font-size: 2.4px;
  }
  line {
    stroke: #000;
    stroke-width: 0.25;
  }
</style>
