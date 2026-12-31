<script lang="ts">
  /**
   * A plant's points as tabs, over what's the picked one's: its name each, *+ Point* after them, and dashed, those its
   * device has that it doesn't use. *Delete* takes the picked one off, where it isn't the only one.
   */
  import type { IoPoint, PlantItem } from "../../core/model";
  import { addDesignPoint } from "../../core/design";
  import { pointsStand } from "../../core/devicepoints";
  import { plantLabel, useDevicePoint } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import { noMore } from "../heldsays";
  import Icon from "./Icon.svelte";

  let { editor, plant, point, ondelete }: { editor: Editor; plant: PlantItem; point?: IoPoint; ondelete: () => void } = $props();
  const dev = $derived(plant.device ? editor.project.devices?.find((d) => d.id === plant.device) : undefined);
  const unused = $derived(dev ? pointsStand(plant, dev).unused.map((q) => q.name) : []);
  const pick = (name: string) => (editor.designPick = { plant: [plant.id], point: name });
  function add() {
    // Its device's points are those it can have (ruled 30 Dec 2026, 12:37).
    if (dev?.points?.length) return noMore(editor, dev);
    let name = "";
    if (editor.apply((p) => (name = addDesignPoint(p, plant.id).name))) pick(name);
  }
  function use(name: string) {
    if (editor.apply((p) => useDevicePoint(p, plant.id, name))) pick(name);
  }
</script>

<div class="ptabs" role="tablist" aria-label="{plantLabel(plant)}'s points">
  {#each plant.points ?? [] as q (q.name)}<button role="tab" aria-selected={q === point} class:on={q === point} onclick={() => pick(q.name)}>{q.name}</button>{/each}
  {#each unused as q (q)}<button class="add off" title="{dev?.name ?? ""} has this too: use it here" onclick={() => use(q)}>+ {q}</button>{/each}
  <button class="add" onclick={add} title="Another point on {plantLabel(plant)}">+ Point</button>
  {#if point && (plant.points?.length ?? 0) > 1}<span class="grow"></span><button class="del" onclick={ondelete} title="Delete {point.name}: taken off {plantLabel(plant)}" aria-label="Delete {point.name}"><Icon name="trash" size={14} /></button>{/if}
</div>

<style>
  .ptabs {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    padding: 4px 6px 0;
    border-bottom: 1px solid var(--line-strong);
    background: var(--raised);
  }
  button {
    height: 28px;
    padding: 0 10px;
    border: none;
    border-bottom: 2px solid transparent;
    border-radius: 0;
    background: none;
    color: var(--text-2);
    font-size: 12.5px;
  }
  /* The picked one and those that add keep their colour under the pointer (v0.9 E888: the picked one went white, its line grey). */
  button:hover:not(.on, .add) {
    color: var(--text);
  }
  .on,
  .on:hover:not(:disabled) {
    color: var(--accent);
    font-weight: 600;
    border-bottom-color: var(--accent);
  }
  .add {
    color: var(--accent);
  }
  .off {
    border: 1px dashed var(--line-strong);
    border-radius: 10px;
    height: 20px;
    margin: 0 3px 5px;
    padding: 0 8px;
    font-size: 12px;
  }
  .grow {
    flex: 1;
  }
  .del {
    color: var(--text-3);
    padding: 0 6px;
  }
  .del:hover {
    color: var(--error);
  }
</style>
