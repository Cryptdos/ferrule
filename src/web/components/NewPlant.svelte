<script lang="ts">
  /**
   * *New plant* (v0.8 E348): its page and its fly-out, as any plant's, while it's set up. The fly-out is its steps,
   * *Start from* first (Blank, a template, Import points, a copy); the page fills in as they're answered, and *Done*
   * adds it to the list, picked. Until then the list leaves it out, and ✕ (or Esc) throws it away. A template of several
   * plant, or a file, adds them all at once and picks them: there's no one plant to set up.
   */
  import { deletePlant } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import DesignTable from "./DesignTable.svelte";
  import Flyout from "./Flyout.svelte";
  import Icon from "./Icon.svelte";
  import PlantSetUp from "./PlantSetUp.svelte";
  import StartFrom from "./StartFrom.svelte";
  import Steps from "./Steps.svelte";

  let { editor }: { editor: Editor } = $props();

  const np = $derived(editor.newPlant!);
  const plant = $derived(np.id ? editor.project.plant.find((p) => p.id === np.id) : undefined);
  let open = $state("start");

  function made(ids: string[], from: "blank" | "template" | "import" | "copy", said: string) {
    const now = editor.newPlant;
    if (!now) return;
    if (ids.length === 1 && from !== "import") {
      editor.newPlant = { ...now, id: ids[0], from, said };
      return;
    }
    editor.newPlant = null;
    editor.designPick = { plant: ids };
    editor.designFolded = editor.designFolded.filter((n) => n !== now.system);
    if (ids.length > 1) editor.flash(`${ids.length} plant added from ${from === "import" ? "the file" : "the template"}, picked`);
  }
  function done() {
    const id = plant?.id;
    const sys = plant?.system ?? np.system;
    editor.newPlant = null;
    if (id) {
      editor.designPick = { plant: [id] };
      editor.designFolded = editor.designFolded.filter((n) => n !== sys);
    }
  }
  function throwAway() {
    const id = plant?.id;
    if (id) editor.apply((p) => deletePlant(p, id));
    editor.newPlant = null;
  }
  const rest = [
    { key: "device", label: "Device", hint: "the real device it is" },
    { key: "tag", label: "Tag", hint: "its family and letters; the number the next free" },
    { key: "system", label: "System", hint: "set by its tag's family" },
    { key: "connects", label: "Connects by", hint: "Hardwired, Comms, or both" },
    { key: "mark", label: "Mark", hint: "Fan, Pump, Damper…" },
    { key: "power", label: "Power" },
    { key: "info", label: "Information" },
  ];
</script>

<!-- Once, at the fly-out's foot (v0.9 E322, R54's P15; before it in the page's head too). Greyed, Done says why. -->
{#snippet buttons()}
  <button class="danger" onclick={throwAway} title="Throw it away: nothing is added">Throw away</button>
  <button class="primary" disabled={!plant} onclick={done} title={plant ? "Add it to the list, picked" : "Pick where it starts from first"}>Done</button>
{/snippet}
{#snippet startBody()}<StartFrom {editor} {made} />{/snippet}
{#snippet only(k: string)}{#if k === "start"}<StartFrom {editor} {made} />{/if}{/snippet}

<div class="prow">
  <div class="npage">
    <div class="phead">
      <span class="tile"><Icon name="plant" size={18} /></span>
      <div class="ptitle">
        <strong class="tag">New plant</strong>
        <span class="sub">being set up{np.said ? ` · from ${np.said.charAt(0).toLowerCase()}${np.said.slice(1)}` : " · pick where it starts from"}</span>
      </div>
    </div>
    {#if plant}
      <div class="card">
        <div class="chead"><span class="tile sm"><Icon name="points" size={14} /></span><strong>Points</strong><span class="dim">{(plant.points ?? []).length}{np.from === "template" ? " from the template" : np.from === "copy" ? " from the copy" : ""}</span></div>
        <DesignTable {editor} only={[plant.id]} bare />
      </div>
    {/if}
    <p class="banner">ⓘ The page fills in as the steps are answered; <strong>Done</strong> adds it to the list, picked.</p>
  </div>
  <Flyout title="New plant" hint={plant ? `${np.said ?? ""}${plant.description ? ` · ${plant.description}` : ""}` : "Start from: Blank, a template, import points or a copy"} icon="plant" onclose={throwAway} foot={buttons}>
    {#if plant}
      {#key plant.id}<PlantSetUp {editor} {plant} fresh start={{ answer: np.said, body: startBody }} />{/key}
    {:else}
      <Steps steps={[{ key: "start", label: "Start from", hint: "Blank, a template, import points or a copy" }, ...rest]} bind:open body={only} />
    {/if}
  </Flyout>
</div>

<style>
  .prow {
    position: relative;
    display: flex;
    height: 100%;
    min-height: 0;
  }
  .npage {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 10px 12px;
    overflow: auto;
  }
  .phead {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .ptitle {
    display: flex;
    flex-direction: column;
  }
  .tag {
    font-size: 16px;
  }
  .sub {
    font-size: 12px;
    color: var(--text-2);
  }
  .tile {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 6px;
    background: var(--picked);
    color: var(--accent);
    flex: none;
  }
  .tile.sm {
    width: 22px;
    height: 22px;
    border-radius: 5px;
  }
  .card {
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    overflow: hidden;
  }
  .chead {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    border-bottom: 1px solid var(--line);
  }
  .dim {
    color: var(--text-3);
    font-size: 12px;
  }
  /* A note (v0.8 E348): a tinted banner with an icon, blue to say. */
  .banner {
    margin: 0;
    padding: 8px 10px;
    border-radius: 6px;
    background: var(--picked);
    color: var(--accent);
    font-size: 13px;
  }
</style>
