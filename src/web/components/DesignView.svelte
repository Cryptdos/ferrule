<script lang="ts">
  /**
   * The Design workbench (design-v0.4): what the panel has, before and beside what's drawn. Its views are *Equipment*,
   * *Controller* and *Network* (v0.8 E265, E263), drawn as tabs; they share the Needs line along the bottom.
   *
   * *Equipment* (v0.8 E265) is two columns: a list, its *Plant* or its *Parts*, and the picked thing's page, where it's
   * edited in place (v0.8 E292: Design has no Properties column; a plant's settings are a block on its page, a point's a
   * strip at the page's foot).
   */
  import type { Editor } from "../editor.svelte";
  import DevicesView from "./DevicesView.svelte";
  import NeedsLine from "./NeedsLine.svelte";
  import ControllerView from "./ControllerView.svelte";
  import NetworkView from "./NetworkView.svelte";
  import PlantList from "./PlantList.svelte";
  import PlantPage from "./PlantPage.svelte";
  import PartPage from "./PartPage.svelte";

  let { editor }: { editor: Editor } = $props();
</script>

<div class="design">
  {#if editor.designView === "controller"}
    <div class="views one"><ControllerView {editor} /></div>
  {:else if editor.designView === "network"}
    <div class="views one"><NetworkView {editor} /></div>
  {:else}
    <div class="views equip">
      <div class="panel list">
        <!-- The list's *Plant* and *Parts* (v0.8 E265). -->
        <div class="ltabs" role="tablist" aria-label="Equipment's list">
          <button role="tab" class:on={editor.equipList === "plant"} aria-selected={editor.equipList === "plant"} onclick={() => ((editor.equipList = "plant"), (editor.designPick = { plant: [] }))}>Plant</button>
          <button role="tab" class:on={editor.equipList === "parts"} aria-selected={editor.equipList === "parts"} onclick={() => ((editor.equipList = "parts"), (editor.designPick = { plant: [] }))}>Parts</button>
        </div>
        {#if editor.equipList === "plant"}<PlantList {editor} />{:else}<DevicesView {editor} />{/if}
      </div>
      <div class="panel page">
        {#if editor.equipList === "plant"}<PlantPage {editor} />{:else}<PartPage {editor} />{/if}
      </div>
    </div>
  {/if}
  <NeedsLine {editor} />
</div>

<style>
  .design {
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
    height: 100%;
    min-height: 0;
    background: var(--raised);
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
  .ltabs {
    display: flex;
    gap: 2px;
    padding: 6px 8px 0;
    border-bottom: 1px solid var(--line);
  }
  .ltabs button {
    border: 1px solid transparent;
    border-bottom: none;
    background: none;
    padding: 4px 14px;
    border-radius: 4px 4px 0 0;
    color: var(--text-2);
  }
  .ltabs button.on {
    border-color: var(--line);
    background: var(--panel);
    color: var(--text);
    font-weight: 600;
    margin-bottom: -1px;
  }
</style>
