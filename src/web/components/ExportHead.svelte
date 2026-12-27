<script lang="ts">
  /**
   * The head of a page of an export that isn't the drawing set (v0.8 E385: the label plates, the build pack, the
   * network diagram by itself), in place of the title block at its foot: its title at the left, and at the right the
   * set's details in two columns (*Project*, *Date exported*, *Panel*, *Client*, *Revision*, *Serial no.*), an empty one
   * left out; right of them the company's logo, where there is one (v0.9 E174): the title block's own. A build pack
   * page a builder works through has *Initial when done* in its top right corner, right of all (v0.9 E578): its box, and
   * under it *All steps completed as stated*. Drawn in page millimetres, its rule at `EXPORT_HEAD_H`.
   */
  import type { Project } from "../../core/model";
  import { EXPORT_HEAD_H, EXPORT_HEAD_T, EXPORT_INITIAL, EXPORT_LOGO, exportDetails, exportHeadPlace } from "../../core/titleblock";

  let { project, title, sub = "", width, date = new Date(), initial = false }: { project: Project; title: string; sub?: string; width: number; date?: Date; initial?: boolean } = $props();
  const lines = $derived(exportDetails(project, date));
  const T = 2.4;
  const LINE = 4.2;
  /** Its details in two columns, clear of the rule and the border (v0.9 E107): six in one ran over them. */
  const rows = $derived(Math.ceil(lines.length / 2));
  const logo = $derived(project.logo ? project.assets?.[project.logo] : undefined);
  const place = $derived(exportHeadPlace(width, { logo: !!logo, initial, title, labels: lines.map((l) => l.label), rows }));
  const at = (i: number) => ({ x: place.right - 2 * place.col + Math.floor(i / rows) * place.col + (place.col - place.valueW), y: top + (i % rows) * LINE });
  const fit = (text: string) => (text.length * T * 0.5 > place.valueW ? place.valueW : undefined);
  const top = $derived(5 + (EXPORT_HEAD_H - 5 - (rows - 1) * LINE) / 2 + T * 0.35);
</script>

<g class="xhead">
  <text class="title" x="10" y="15" font-size={place.title} style:font-size="{place.title}px">{title}</text>
  {#if sub}<text class="sub" x="10" y="21">{sub}</text>{/if}
  {#each lines as l, i (l.label)}
    {@const p = at(i)}
    <text class="label" x={p.x - 2} y={p.y} text-anchor="end" style:font-size="{EXPORT_HEAD_T.label}px">{l.label}</text>
    <text class="value" x={p.x} y={p.y} textLength={fit(l.value)} lengthAdjust="spacingAndGlyphs">{l.value}</text>
  {/each}
  {#if logo}<image href={logo.data} x={place.logoX} y={5 + (EXPORT_HEAD_H - 5 - EXPORT_LOGO.h) / 2} width={EXPORT_LOGO.w} height={EXPORT_LOGO.h} preserveAspectRatio="xMaxYMid meet" />{/if}
  {#if initial}
    <!-- *Initial when done* (v0.9 E578): in the top right corner, no tick box; the builder's initials once every step on
         the page is done as stated. -->
    <line class="split" x1={place.initialX - 2} y1="7" x2={place.initialX - 2} y2={EXPORT_HEAD_H - 2} />
    <text class="ititle" x={place.initialX} y="10.4">Initial when done</text>
    <rect class="ibox" x={place.initialX} y="12" width={EXPORT_INITIAL.box.w} height={EXPORT_INITIAL.box.h} />
    <text class="inote" x={place.initialX} y="22.6">All steps completed as stated</text>
  {/if}
  <line x1="5" y1={EXPORT_HEAD_H} x2={width - 5} y2={EXPORT_HEAD_H} />
</g>

<style>
  text {
    fill: #000;
    font-family: var(--drawing-font);
  }
  .title {
    font-weight: bold;
  }
  .sub {
    font-size: 2.8px;
  }
  .label {
    fill: #555;
  }
  .value {
    font-size: 2.4px;
  }
  .ititle {
    font-size: 2.6px;
    font-weight: bold;
  }
  .inote {
    font-size: 2px;
  }
  .ibox {
    fill: none;
    stroke: #000;
    stroke-width: 0.25;
  }
  line {
    stroke: #000;
    stroke-width: 0.25;
  }
  line.split {
    stroke: #bbb;
    stroke-width: 0.2;
  }
</style>
