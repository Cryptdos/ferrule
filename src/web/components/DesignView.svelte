<script lang="ts">
  /**
   * The Design workbench (design-v0.4): what the panel has, before and beside what's drawn. Its views are *Equipment*,
   * *Parts*, *Controller* and *Network* (v0.8 E348, turning E265 round: Parts was a tab of Equipment's list), the
   * bar's tabs; they share the Needs line along the bottom.
   *
   * Each view is one page (v0.9 E705, E730, E792): a grid, Controller's modules or Network's concept, with the picked
   * thing's settings at its right, and its own actions with it (v0.8 E348).
   */
  import type { Snippet } from "svelte";
  import type { Editor } from "../editor.svelte";
  import DevicesView from "./DevicesView.svelte";
  import NeedsLine from "./NeedsLine.svelte";
  import ControllerSheet from "./ControllerSheet.svelte";
  import NetworkView from "./NetworkView.svelte";
  import PlantSheet from "./PlantSheet.svelte";

  let { editor, controllerActions }: { editor: Editor; controllerActions?: Snippet } = $props();

  function backToCheck() {
    editor.checkBack = null;
    editor.openWindow("checks");
  }
</script>

<div class="design">
  {#if editor.checkBack && !editor.inSight("checks")}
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
    <!-- Controller is one page (E730): what's to allocate, every module a property list, the picked one's beside them. -->
    <div class="views"><div class="panel"><ControllerSheet {editor} actions={controllerActions} /></div></div>
  {:else if editor.designView === "network"}
    <div class="views"><NetworkView {editor} /></div>
  {:else if editor.designView === "parts"}
    <div class="views"><div class="panel"><DevicesView {editor} /></div></div>
  {:else}
    <!-- Equipment is a grid (E705): one table, its picked row's panel beside it. -->
    <div class="views"><div class="panel"><PlantSheet {editor} /></div></div>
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
    color: var(--on-picked);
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
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
    padding: 10px;
    min-height: 0;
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
