<script lang="ts">
  /**
   * The head of a build pack's page (v0.9 E932): its title and the page under it, then *Initial when done* (v0.9 E578),
   * and under them all the set's details, small, on a line or two (v0.9 E942), each at the one place on every page; over the page's lists
   * alone where it draws a piece (`split`: where they end), which has the rest of the page, top to foot, and right across
   * any other, its front page too (v0.9 E958). The company's logo is in the top right corner, or at the end of the details
   * where the piece is there.
   */
  import type { Project } from "../../core/model";
  import { PACK_HEAD, packDetails, packTitle } from "../../core/packplace";
  import { EXPORT_LOGO, exportDetails } from "../../core/titleblock";

  let { project, title, sub, width, split, initial = false, date = new Date() }: { project: Project; title: string; sub: string; width: number; split?: number; initial?: boolean; date?: Date } = $props();
  const logo = $derived(project.logo ? project.assets?.[project.logo] : undefined);
  // A page with no initials on it and nothing drawn beside its head has the page's width for its title.
  const head = $derived(packTitle(title, initial || split ? PACK_HEAD.room : width - 10 - (logo ? EXPORT_LOGO.w + 4 : 0) - PACK_HEAD.x));
  const two = $derived(head.lines.length > 1);
  const SMALL = { w: 14, h: 3.4 };
  const details = $derived(packDetails(exportDetails(project, date), (split ?? width - 5) - PACK_HEAD.x - 3 - (logo && split ? SMALL.w + 2 : 0)));
</script>

<g>
  {#each head.lines as l, i (i)}<text class="title" x={PACK_HEAD.x} y={two ? 10.4 + i * head.size * 1.08 : 12.4} font-size={head.size}>{l}</text>{/each}
  <text class="sub" x={PACK_HEAD.x} y={two ? 19.2 : 17.8}>{sub}</text>
  {#if initial}
    {@const B = PACK_HEAD.box}
    <!-- The builder's initials once every step on the page is done as stated: no tick box (v0.9 E578). -->
    <line class="split" x1={B.x - 2} y1="7" x2={B.x - 2} y2={B.y + B.h + 2.4} />
    <text class="ititle" x={B.x} y={B.y - 1.3}>Initial when done</text>
    <rect class="ibox" x={B.x} y={B.y} width={B.w} height={B.h} />
    <text class="inote" x={B.x} y={B.y + B.h + 2.2}>All steps completed as stated</text>
  {/if}
  {#if logo && !split}<image href={logo.data} x={width - 10 - EXPORT_LOGO.w} y={5 + (PACK_HEAD.h - 5 - EXPORT_LOGO.h) / 2} width={EXPORT_LOGO.w} height={EXPORT_LOGO.h} preserveAspectRatio="xMaxYMid meet" />
  {:else if logo}<image href={logo.data} x={split! - 3 - SMALL.w} y={PACK_HEAD.h - 0.9 - SMALL.h} width={SMALL.w} height={SMALL.h} preserveAspectRatio="xMaxYMid meet" />{/if}
  <line x1="5" y1={PACK_HEAD.h} x2={split ?? width - 5} y2={PACK_HEAD.h} />
  {#if split}<line x1={split} y1="5" x2={split} y2="205" />{/if}
  {#each details.lines as l, i (i)}<text class="details" x={PACK_HEAD.x} y={details.lines.length > 1 ? PACK_HEAD.details.two[i] : PACK_HEAD.details.one} font-size={details.size}>{l}</text>{/each}
</g>

<style>
  text {
    fill: #000;
    font-family: var(--drawing-font);
  }
  line,
  .ibox {
    fill: none;
    stroke: #000;
    stroke-width: 0.25;
  }
  .split {
    stroke: #999;
    stroke-width: 0.15;
  }
  .title {
    font-weight: bold;
  }
  .sub {
    font-size: 2.6px;
  }
  .ititle {
    font-size: 2.3px;
    font-weight: bold;
  }
  .inote {
    font-size: 2px;
  }
  .details {
    fill: #555;
  }
</style>
