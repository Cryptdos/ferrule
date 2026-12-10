<script lang="ts">
  /**
   * The Design workbench (design-v0.4): what the panel has, before and beside what's drawn. Its views are *Equipment*,
   * *Controller* and *Network* (v0.8 E265, E263), drawn as tabs; they share the Needs line along the bottom.
   *
   * *Equipment* (v0.8 E265) is three columns: a list, its *Plant* or its *Parts*; the picked thing's page; and
   * Properties for what's picked (a plant, one of its points, a system, or a part's device).
   */
  import type { Editor } from "../editor.svelte";
  import DesignProps from "./DesignProps.svelte";
  import DeviceProps from "./DeviceProps.svelte";
  import DevicesView from "./DevicesView.svelte";
  import NeedsLine from "./NeedsLine.svelte";
  import ControllerView from "./ControllerView.svelte";
  import ToDrawView from "./ToDrawView.svelte";
  import NetworkView from "./NetworkView.svelte";
  import PlantList from "./PlantList.svelte";
  import PlantPage from "./PlantPage.svelte";
  import PartPage from "./PartPage.svelte";
  import { deviceRows } from "../../core/devicerows";

  let { editor }: { editor: Editor } = $props();
</script>

<div class="design">
  {#if editor.designView === "controller"}
    <div class="views one"><ControllerView {editor} /></div>
  {:else if editor.designView === "network"}
    <div class="views one"><NetworkView {editor} /></div>
  {:else if editor.designView === "todraw"}
    <div class="views one"><ToDrawView {editor} /></div>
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
      <div class="side">
        {#if editor.equipList === "plant"}
          <DesignProps {editor} />
        {:else}
          <div class="panel props">
            <div class="head"><span class="title">Properties</span></div>
            <div class="pbody"><DeviceProps {editor} rows={deviceRows(editor.project)} /></div>
          </div>
        {/if}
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
  /* Three columns (v0.8 E265): the list, the page, Properties. */
  .views.equip {
    grid-template-columns: minmax(280px, 360px) minmax(0, 1fr) 340px;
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
  .side {
    min-height: 0;
    min-width: 0;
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
  .props {
    height: 100%;
  }
  .head {
    padding: 8px 12px;
    border-bottom: 1px solid var(--line);
  }
  .title {
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .pbody {
    overflow: auto;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
</style>
