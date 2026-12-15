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
</script>

<div class="design">
  {#if editor.checkBack && !editor.open.checks}
    <!-- The finding Check's Show came from (v0.8 E348), beside the thing it picked, with Back. -->
    <div class="back {editor.checkBack.level}">
      <span>{editor.checkBack.level === "error" ? "✕" : editor.checkBack.level === "warning" ? "⚠" : "ⓘ"} {editor.checkBack.message}</span>
      <span class="grow"></span>
      <button onclick={backToCheck}>← Back to Check</button>
      <button class="x" title="Dismiss" onclick={() => (editor.checkBack = null)}>✕</button>
    </div>
  {/if}
  <div class="vrow">
  {#if editor.designView === "controller"}
    <div class="views one"><ControllerView {editor} actions={controllerActions} /></div>
  {:else if editor.designView === "network"}
    <div class="views one"><NetworkView {editor} listActions={networkActions} /></div>
  {:else if editor.designView === "parts"}
    <div class="views equip">
      <div class="panel list"><DevicesView {editor} actions={partsActions} /></div>
      <div class="panel page"><PartPage {editor} /></div>
    </div>
  {:else}
    <div class="views equip">
      <div class="panel list"><PlantList {editor} actions={plantActions} /></div>
      <div class="panel page">{#if editor.newPlant}<NewPlant {editor} />{:else}<PlantPage {editor} />{/if}</div>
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
    grid-template-columns: minmax(280px, 360px) minmax(0, 1fr);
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
