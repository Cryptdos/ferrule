<script lang="ts">
  import { SHEET_MM } from "../../core/geometry";
  import type { Project } from "../../core/model";
  import PlatesPrint from "./PlatesPrint.svelte";
  import PackPrint from "./PackPrint.svelte";
  import Sheet from "./Sheet.svelte";

  /** `solo`: show just that sheet, filling the window (for screenshots). */
  /** `only`: print those sheets alone (v0.8 E294: the network diagram's own PDF, a page a part since E325). */
  /** `plates`: the label plates for the engraver in place of the sheets (v0.8 E4). */
  /** `pack`: the build pack in place of the sheets (v0.8 E383). */
  let { project, autoprint = false, solo = 0, only = [], plates = false, pack = false }: { project: Project; autoprint?: boolean; solo?: number; only?: string[]; plates?: boolean; pack?: boolean } = $props();

  const pages = $derived(only.length ? project.pages.filter((p) => only.includes(p.id)) : solo ? project.pages.filter((p) => p.number === solo) : project.pages);

  $effect(() => {
    document.title = `${project.project.drawingNo || project.project.title}${plates ? " label plates" : pack ? " build pack" : ""} — print`;
    document.body.classList.add("printing");
    // Wait for the drawing font, then a frame to lay out, before printing.
    void document.fonts
      .load('10px "osifont"')
      .catch(() => {})
      .then(() =>
        requestAnimationFrame(() => {
          document.body.dataset.ready = "1";
          if (autoprint) setTimeout(() => window.print(), 200);
        }),
      );
  });
</script>

{#if plates}
  <PlatesPrint {project} />
{:else if pack}
  <PackPrint {project} />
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
