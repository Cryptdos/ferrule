<script lang="ts">
  import { sheetsOf } from "../../core/panel";
  import { SHEET_MM } from "../../core/geometry";
  import type { Project } from "../../core/model";
  import PlatesPrint from "./PlatesPrint.svelte";
  import PackPrint from "./PackPrint.svelte";
  import Sheet from "./Sheet.svelte";
  import ExportHead from "./ExportHead.svelte";
  import { EXPORT_HEAD_H } from "../../core/titleblock";
  import { resolveFields } from "../../core/fields";
  import { AREA_MM, AREA_UNITS, TITLE_BLOCK_MM, UNIT_MM } from "../../core/geometry";
  import { GA_ORIGIN, scaleText } from "../../core/ga";
  import { layoutsToExport } from "../../core/layoutsexport";

  /** `solo`: show just that sheet, filling the window (for screenshots). */
  /** `only`: print those sheets alone (v0.8 E294: the network diagram's own PDF, a page a part since E325). */
  /** `plates`: the label plates for the engraver in place of the sheets (v0.8 E4). */
  /** `pack`: the build pack in place of the sheets (v0.8 E383); `shots`: the finished panel's pictures, for its front page (v0.9 E160). */
  /** `layouts`: each of the panel's surfaces on a page of its own (v0.9 E1), with its dimensions and notes or `plain`. */
  let { project, autoprint = false, solo = 0, only = [], plates = false, pack = false, shots = [], layouts }: { project: Project; autoprint?: boolean; solo?: number; only?: string[]; plates?: boolean; pack?: boolean; shots?: string[]; layouts?: "notes" | "plain" } = $props();
  const layoutPages = $derived(layouts ? layoutsToExport(project, layouts === "notes", { w: (AREA_UNITS.w - GA_ORIGIN[0]) * UNIT_MM, h: (AREA_UNITS.h - GA_ORIGIN[1]) * UNIT_MM - 6 }) : []);

  const pages = $derived(only.length ? project.pages.filter((p) => only.includes(p.id)) : solo ? project.pages.filter((p) => p.number === solo) : sheetsOf(project));

  let taken = $state<string[]>([]);
  const pictures = $derived(shots.length ? shots : taken);
  $effect(() => {
    document.title = `${project.project.drawingNo || project.project.title}${plates ? " label plates" : pack ? " build pack" : layouts ? " layouts" : ""} — print`;
    document.body.classList.add("printing");
    // Wait for the drawing font, then a frame to lay out, before printing.
    // A pack printed from the browser by hand, with no pictures sent, takes its own (v0.9 E160); then they're drawn in full.
    void document.fonts
      .load('10px "osifont"')
      .catch(() => {})
      .then(async () => {
        if (pack && autoprint && !shots.length) taken = await (await import("../scene3d")).packPictures(project);
        await Promise.all(pictures.map((src) => Object.assign(new Image(), { src }).decode().catch(() => {})));
      })
      .then(() =>
        requestAnimationFrame(() => {
          document.body.dataset.ready = "1";
          if (autoprint) setTimeout(() => window.print(), 200);
        }),
      );
  });
</script>

{#if layouts}
  <!-- The panel's layouts apart from the set (v0.9 E1): a surface a page, as a view at the largest layout scale that
       fits, under the head every export but the set has (v0.8 E385), no title block. -->
  {#each layoutPages as page, n (page.id)}
    {@const top = AREA_MM.y - 4}
    {@const h = TITLE_BLOCK_MM.y - top}
    <svg class="sheet" xmlns="http://www.w3.org/2000/svg" width="{SHEET_MM.w}mm" height="{SHEET_MM.h}mm" viewBox="0 0 {SHEET_MM.w} {SHEET_MM.h}">
      <rect x="0" y="0" width={SHEET_MM.w} height={SHEET_MM.h} fill="#fff" />
      <ExportHead {project} title={page.title} sub="Layouts{page.gaItems?.length ? ` · ${scaleText(1 / (page.gaItems[0]!.zoom ?? 1))}` : ''}{layoutPages.length > 1 ? ` · page ${n + 1} of ${layoutPages.length}` : ''}" width={SHEET_MM.w} />
      <svg x="0" y={EXPORT_HEAD_H + 1} width={SHEET_MM.w} height={SHEET_MM.h - EXPORT_HEAD_H - 4} viewBox="0 {top} {SHEET_MM.w} {h}" preserveAspectRatio="xMidYMin meet">
        <Sheet {project} {page} bare />
      </svg>
      <!-- The export's border (v0.9 E148), over the sheet's white. -->
      <rect x="5" y="5" width={SHEET_MM.w - 10} height={SHEET_MM.h - 10} fill="none" stroke="#000" stroke-width="0.25" />
    </svg>
  {/each}
{:else if plates}
  <PlatesPrint {project} />
{:else if pack}
  <PackPrint {project} shots={pictures} />
{:else if only.length}
  <!-- The network diagram by itself (v0.8 E294, E385): a head of the set's details in place of the title block, the
       sheet's frame and drawing under it, at the scale that fits (all but 1:1). -->
  {#each pages as page, n (page.id)}
    {@const top = AREA_MM.y - 4}
    {@const h = TITLE_BLOCK_MM.y - top}
    <svg class="sheet" xmlns="http://www.w3.org/2000/svg" width="{SHEET_MM.w}mm" height="{SHEET_MM.h}mm" viewBox="0 0 {SHEET_MM.w} {SHEET_MM.h}">
      <rect x="0" y="0" width={SHEET_MM.w} height={SHEET_MM.h} fill="#fff" />
      <ExportHead {project} title={resolveFields(page.title, project, { page }) || "Network diagram"} sub={pages.length > 1 ? `Page ${n + 1} of ${pages.length}` : ""} width={SHEET_MM.w} />
      <svg x="0" y={EXPORT_HEAD_H + 1} width={SHEET_MM.w} height={SHEET_MM.h - EXPORT_HEAD_H - 4} viewBox="0 {top} {SHEET_MM.w} {h}" preserveAspectRatio="xMidYMin meet">
        <Sheet {project} {page} bare />
      </svg>
      <!-- The export's border (v0.9 E148), over the sheet's white. -->
      <rect x="5" y="5" width={SHEET_MM.w - 10} height={SHEET_MM.h - 10} fill="none" stroke="#000" stroke-width="0.25" />
    </svg>
  {/each}
{:else}
{#each pages as page (page.id)}
  <svg
    class="sheet"
    class:solo={!!solo}
    xmlns="http://www.w3.org/2000/svg"
    width={solo ? "100%" : `${SHEET_MM.w}mm`}
    height={solo ? "100%" : `${SHEET_MM.h}mm`}
    viewBox="0 0 {SHEET_MM.w} {SHEET_MM.h}"
  >
    <Sheet {project} {page} />
  </svg>
{/each}
{/if}

<style>
  /* Empty picture frames are an on-screen hint only. */
  .sheet :global(.missing),
  .sheet :global(.missing-text) {
    display: none;
  }
  :global(body.printing) {
    background: #888;
  }
  .sheet {
    display: block;
    margin: 8mm auto;
    background: #fff;
    box-shadow: 0 1px 6px rgba(0, 0, 0, 0.4);
  }
  .sheet.solo {
    position: fixed;
    inset: 0;
    margin: 0;
    box-shadow: none;
  }
  @media print {
    :global(body.printing) {
      background: #fff;
    }
    .sheet {
      margin: 0;
      box-shadow: none;
      break-after: page;
    }
    .sheet:last-child {
      break-after: auto;
    }
  }
  @page {
    size: A4 landscape;
    margin: 0;
  }
</style>
