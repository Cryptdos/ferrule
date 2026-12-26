<script lang="ts">
  /**
   * The Design workbench (design-v0.4): what the panel has, before and beside what's drawn. Its views are *Equipment*,
   * *Parts*, *Controller* and *Network* (v0.8 E348, turning E265 round: Parts was a tab of Equipment's list), the
   * bar's tabs; they share the Needs line along the bottom.
   *
   * Each view's own actions live with what they act on (v0.8 E348): its list's head (*New plant*, *New device*,
   * *+ Module*, *+ Network*, *Suggest…*), or its page's (*Place as sheet*, *Export PDF*). The bar has the views, and
   * *Check* and *Schedules*, and nothing else.
   */
  import type { Snippet } from "svelte";
  import type { Editor } from "../editor.svelte";
  import DevicesView from "./DevicesView.svelte";
  import NeedsLine from "./NeedsLine.svelte";
  import ControllerView from "./ControllerView.svelte";
  import NetworkView from "./NetworkView.svelte";
  import PlantList from "./PlantList.svelte";
  import PlantPage from "./PlantPage.svelte";
  import NewPlant from "./NewPlant.svelte";
  import PartPage from "./PartPage.svelte";

  let { editor, plantActions, partsActions, controllerActions, networkActions }: { editor: Editor; plantActions?: Snippet; partsActions?: Snippet; controllerActions?: Snippet; networkActions?: Snippet } = $props();

  function backToCheck() {
    editor.checkBack = null;
    editor.open.checks = true;
  }

  /**
   * The lists' width (v0.9 E318): their bar's edge dragged wider, every Design view's list the one width (v0.9 E57),
   * 280 px at least and room left for the page; remembered on this machine, as the sheet browser's is, never in the project.
   */
  const LIST_KEY = "ferrule.designList";
  const LIST_LEAST = 280;
  function loadW(): number {
    try {
      const v = Number(JSON.parse(localStorage.getItem(LIST_KEY) ?? "{}").w);
      return Number.isFinite(v) && v >= LIST_LEAST ? v : 360;
    } catch {
      return 360;
    }
  }
  let listW = $state(loadW());
  /**
   * Parts' grid's width (v0.9 E473): a width of its own, as its columns don't fit a list's, 760 px to start (mock-up 09),
   * dragged by the same edge and kept on this machine apart from the lists'.
   */
  const GRID_KEY = "ferrule.partsGrid";
  const GRID_LEAST = 480;
  function loadGridW(): number {
    try {
      const v = Number(JSON.parse(localStorage.getItem(GRID_KEY) ?? "{}").w);
      return Number.isFinite(v) && v >= GRID_LEAST ? v : 760;
    } catch {
      return 760;
    }
  }
  let gridW = $state(loadGridW());
  const parts = $derived(editor.designView === "parts");
  let row: HTMLDivElement | undefined = $state();
  function dragEdge(e: PointerEvent) {
    e.preventDefault();
    const left = row?.getBoundingClientRect().left ?? 0;
    const least = parts ? GRID_LEAST : LIST_LEAST;
    const most = () => Math.max(least, (row?.clientWidth ?? 1200) - 420);
    const to = (m: PointerEvent) => Math.round(Math.min(most(), Math.max(least, m.clientX - left - 15)));
    const move = (m: PointerEvent) => (parts ? (gridW = to(m)) : (listW = to(m)));
    // On the window while it's dragged, so the edge never loses the pointer as it moves under it.
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      try {
        localStorage.setItem(parts ? GRID_KEY : LIST_KEY, JSON.stringify({ w: parts ? gridW : listW }));
      } catch {
        /* storage may be unavailable */
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }
</script>

<div class="design" style:--design-list="{listW}px" style:--parts-grid="{gridW}px">
  {#if editor.checkBack && !editor.open.checks}
    <!-- The finding Check's Show came from (v0.8 E348), beside the thing it picked, with Back. -->
    <div class="back {editor.checkBack.level}">
      <span>{editor.checkBack.level === "error" ? "✕" : editor.checkBack.level === "warning" ? "⚠" : "ⓘ"} {editor.checkBack.message}</span>
      <span class="grow"></span>
      <button onclick={backToCheck}>← Back to Check</button>
      <button class="x" title="Dismiss" onclick={() => (editor.checkBack = null)}>✕</button>
    </div>
  {/if}
  <div class="vrow" bind:this={row}>
  <!-- The lists' bar's edge (v0.9 E318): dragged wider, its width kept on this machine. -->
  {#if !(editor.designView === "equipment" && editor.plantGrid)}<div class="edge" role="separator" aria-orientation="vertical" aria-label="The list's width" title="Drag: the list wider or narrower" style:left="calc({parts ? gridW : listW}px + 12px)" onpointerdown={dragEdge}></div>{/if}
  {#if editor.designView === "controller"}
    <div class="views one"><ControllerView {editor} actions={controllerActions} /></div>
  {:else if editor.designView === "network"}
    <div class="views one"><NetworkView {editor} listActions={networkActions} /></div>
  {:else if editor.designView === "parts"}
    <div class="views equip parts">
      <div class="panel list"><DevicesView {editor} actions={partsActions} /></div>
      <div class="panel page"><PartPage {editor} /></div>
    </div>
  {:else}
    <!-- As a grid (v0.9 E419): a view of its own, the whole width; the list and its page for everything else. -->
    <div class="views equip" class:wide={editor.plantGrid}>
      <div class="panel list"><PlantList {editor} actions={plantActions} /></div>
      {#if !editor.plantGrid}<div class="panel page">{#if editor.newPlant}<NewPlant {editor} />{:else}<PlantPage {editor} />{/if}</div>{/if}
    </div>
  {/if}
  </div>
  <div class="needs"><NeedsLine {editor} /></div>
</div>

<style>
  .design {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
    height: 100%;
    min-height: 0;
    background: var(--raised);
  }
  /* The views and Check beside them (v0.8 E348): a row; Check over the right in a narrow window. */
  .vrow {
    position: relative;
    display: flex;
    min-height: 0;
    grid-row: 2;
  }
  .vrow > :global(.views) {
    flex: 1;
    min-width: 0;
  }
  .hint {
    font-size: 12px;
    color: var(--text-2);
  }
  .grow {
    flex: 1;
  }
  .x {
    border: none;
    background: none;
    cursor: pointer;
    color: var(--text-2);
  }
  .back {
    grid-row: 1;
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 10px 10px 0;
    padding: 6px 10px;
    border-radius: 6px;
    font-size: 13px;
    background: var(--picked);
    color: var(--accent);
  }
  .back.error {
    background: var(--error-bg);
    color: var(--error);
  }
  .back.warning {
    background: var(--warn-bg);
    color: var(--warn);
  }
  .needs {
    grid-row: 3;
  }
  .views {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 340px;
    gap: 10px;
    padding: 10px;
    min-height: 0;
  }
  .views.one {
    grid-template-columns: minmax(0, 1fr);
  }
  /* Two columns (v0.8 E265, E292): the list and the page. */
  .views.equip {
    grid-template-columns: var(--design-list, 360px) minmax(0, 1fr);
  }
  /* Parts' grid (v0.9 E473): a width of its own, the picked part's device at its right. */
  .views.equip.parts {
    grid-template-columns: var(--parts-grid, 760px) minmax(0, 1fr);
  }
  /* The plant as a grid (v0.9 E419): the whole width. */
  .views.equip.wide {
    grid-template-columns: minmax(0, 1fr);
  }
  /* The lists' edge (v0.9 E318): in the gap between the list and the page, the whole height. */
  .edge {
    position: absolute;
    top: 10px;
    bottom: 10px;
    width: 6px;
    z-index: 4;
    cursor: col-resize;
    border-radius: 3px;
  }
  .edge:hover {
    background: var(--accent);
    opacity: 0.4;
  }
  .panel {
    display: flex;
    flex-direction: column;
    min-height: 0;
    min-width: 0;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: hidden;
  }
</style>
