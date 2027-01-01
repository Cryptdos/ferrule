<script lang="ts">
  import type { Element, Project } from "../../core/model";
  import { localGeometry } from "../../core/symbols";
  import { displayTag, elementTexts } from "../../core/tags";
  import { contactTable, contactTableAt, contactTablePrims, contactTableW, isMaster, positionTablePrims } from "../../core/xref";
  import { shownPlate } from "../../core/shownplate";
  import PlateFace from "./PlateFace.svelte";
  import Prims from "./Prims.svelte";

  let {
    el,
    project,
    texts,
    rows: given,
    dx = 0,
    dy = 0,
    aids = false,
  }: {
    el: Element;
    project: Project;
    /** Its texts and contact table, worked out by the sheet with an index (v0.8 E213); else here. */
    texts?: ReturnType<typeof elementTexts>;
    rows?: ReturnType<typeof contactTable>;
    dx?: number;
    dy?: number;
    /** In Draft on screen: its helps to wire by, drawn faint (E771). */
    aids?: boolean;
  } = $props();

  const geom = $derived(localGeometry(el, texts ?? elementTexts(el, project), aids));
  const table = $derived.by(() => {
    if (!isMaster(el)) return [];
    const rows = given ?? contactTable(project, el);
    // A selector's positions table (v0.8 E363), drawn as a coil's table is.
    if (el.symbol === "selector") return positionTablePrims(rows, contactTableAt(el, geom.body, rows.length), displayTag(el, project), contactTableW(el));
    return contactTablePrims(rows, contactTableAt(el, geom.body, rows.length), displayTag(el, project));
  });
  // "@logo" shows the project's title block logo, wherever it's wanted (a cover sheet).
  const asset = $derived.by(() => {
    if (el.symbol !== "image") return undefined;
    const id = String(el.params.asset ?? "");
    return project.assets?.[id === "@logo" ? (project.logo ?? "") : id];
  });
  // One of the panel's label plates, shown here (v0.9 E926): drawn as its own surface draws it.
  const plate = $derived(shownPlate(project, el));
</script>

{#if el.symbol === "image"}
  {#if asset}
    <image
      href={asset.data}
      x={el.pos[0] + dx}
      y={el.pos[1] + dy}
      width={geom.body.w}
      height={geom.body.h}
      preserveAspectRatio="xMidYMid meet"
    />
  {:else}
    <rect class="missing" x={el.pos[0] + dx} y={el.pos[1] + dy} width={geom.body.w} height={geom.body.h} />
    <text class="missing-text" x={el.pos[0] + dx + geom.body.w / 2} y={el.pos[1] + dy + geom.body.h / 2} text-anchor="middle"
      >{el.params.asset === "@logo" ? "Logo: add one under Project…" : el.params.asset ? "Picture missing" : "Picture: choose its file in Properties"}</text
    >
  {/if}
{:else if plate}
  <PlateFace {project} page={plate.page} it={plate.it} x={el.pos[0] + dx} y={el.pos[1] + dy} k={geom.body.w / plate.it.w} />
{:else}
  <Prims prims={table.length ? [...geom.prims, ...table] : geom.prims} x={el.pos[0] + dx} y={el.pos[1] + dy} />
{/if}

<style>
  .missing-text {
    font-size: 1.4px;
    fill: #99a;
    font-family: var(--drawing-font);
  }
  @media print {
    .missing,
    .missing-text {
      display: none;
    }
  }
  .missing {
    fill: #f4f4f6;
    stroke: #aab;
    stroke-width: 0.15;
    stroke-dasharray: 0.6 0.4;
  }
</style>
