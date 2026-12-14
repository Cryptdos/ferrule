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
  import DevicesWindow from "./DevicesWindow.svelte";
  import NewPlant from "./NewPlant.svelte";
  import PartPage from "./PartPage.svelte";

  let { editor, plantActions, partsActions, controllerActions, networkActions, networkPageActions }: { editor: Editor; plantActions?: Snippet; partsActions?: Snippet; controllerActions?: Snippet; networkActions?: Snippet; networkPageActions?: Snippet } = $props();
</script>

<div class="design">
  {#if editor.designView === "controller"}
    <div class="views one"><ControllerView {editor} actions={controllerActions} /></div>
  {:else if editor.designView === "network"}
    <div class="views one"><NetworkView {editor} listActions={networkActions} pageActions={networkPageActions} /></div>
  {:else if editor.designView === "parts" && editor.partsShow === "devices"}
    <!-- Parts' devices (v0.8 E348: Devices… is the Parts view): the project's and the library's, a list and a page. -->
    <div class="views one">
      <div class="panel">
        <div class="seg" role="tablist" aria-label="Parts or devices">
          <button role="tab" aria-selected="false" onclick={() => (editor.partsShow = "parts")}>Parts</button>
          <button role="tab" class="on" aria-selected="true">Devices</button>
        </div>
        <DevicesWindow {editor} inline onclose={() => (editor.partsShow = "parts")} />
      </div>
    </div>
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
  .seg {
    display: flex;
    gap: 2px;
    padding: 8px 12px 0;
    border-bottom: 1px solid var(--line);
  }
  .seg button {
    border: none;
    border-bottom: 2px solid transparent;
    border-radius: 0;
    background: none;
    padding: 6px 12px;
    color: var(--text-2);
  }
  .seg button.on {
    color: var(--accent);
    border-bottom-color: var(--accent);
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
