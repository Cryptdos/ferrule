<script lang="ts">
  /**
   * The head of a page of an export that isn't the drawing set (v0.8 E385: the label plates, the build pack, the
   * network diagram by itself), in place of the title block at its foot: its title at the left, and at the right the
   * set's details a line each (*Project*, *Date exported*, *Panel*, *Client*, *Revision*), an empty one left out.
   * Drawn in page millimetres, its rule at `EXPORT_HEAD_H`.
   */
  import type { Project } from "../../core/model";
  import { EXPORT_HEAD_H, exportDetails } from "../../core/titleblock";

  let { project, title, sub = "", width, date = new Date() }: { project: Project; title: string; sub?: string; width: number; date?: Date } = $props();
  const lines = $derived(exportDetails(project, date));
  const T = 2.4;
  const LINE = 3;
  /** The details' column: its labels right-aligned to it, its values left-aligned from it. */
  const at = $derived(width - 66);
  const VALUE_W = 54;
  const fit = (text: string) => (text.length * T * 0.5 > VALUE_W ? VALUE_W : undefined);
  const top = $derived(EXPORT_HEAD_H - 3 - lines.length * LINE + T * 0.8);
</script>

<g class="xhead">
  <text class="title" x="10" y="15">{title}</text>
  {#if sub}<text class="sub" x="10" y="21">{sub}</text>{/if}
  {#each lines as l, i (l.label)}
    <text class="label" x={at - 2} y={top + i * LINE} text-anchor="end">{l.label}</text>
    <text class="value" x={at} y={top + i * LINE} textLength={fit(l.value)} lengthAdjust="spacingAndGlyphs">{l.value}</text>
  {/each}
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
