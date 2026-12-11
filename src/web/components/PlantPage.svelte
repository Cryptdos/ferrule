<script lang="ts">
  import FieldInput from "./FieldInput.svelte";
  /**
   * A plant's page in Equipment (v0.8 E265), edited in place (v0.8 E292): its heading (tag, description, and
   * *Duplicate ×n…*, *Save as template…*, *Delete*, E278); a block of its settings, its device first; its points, each
   * a row of the Points table where its channel is allocated; its terminals, edited in their table (E277). A point
   * picked opens its strip at the foot of the page (✕ or Esc closes it); the table doesn't move. Several picked: what
   * can be done to them all. A system picked: its name and its plant.
   */
  import { addDesignPoint, setPlantDesign } from "../../core/design";
  import { viewsOf } from "../../core/modules";
  import { deletePlant, plantDiffersFromDevice, plantLabel, updatePlant } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import DesignProps from "./DesignProps.svelte";
  import DesignTable from "./DesignTable.svelte";
  import TerminalsBody from "./TerminalsBody.svelte";

  let { editor }: { editor: Editor } = $props();

  const pick = $derived(editor.designPick);
  const many = $derived(pick.plant.map((id) => editor.project.plant.find((p) => p.id === id)).filter((p) => !!p));
  const plant = $derived(many.length === 1 ? many[0] : undefined);
  const dev = $derived(plant?.device ? editor.project.devices?.find((d) => d.id === plant.device) : undefined);
  const point = $derived(plant && pick.point ? plant.points?.find((q) => q.name === pick.point) : undefined);
  const sheets = $derived(plant ? [...new Set(viewsOf(editor.project, plant.id).map((v) => v.page.number))] : []);
  const systems = $derived(editor.project.systems ?? []);

  function remove() {
    const list = many;
    const where = list.length === 1 && sheets.length ? ` It's drawn on sheet ${sheets.join(", ")}: its views go too.` : "";
    if (!confirm(`Delete ${list.map(plantLabel).join(", ")}?${where}`)) return;
    editor.apply((p) => list.forEach((it) => deletePlant(p, it.id)));
    editor.designPick = { plant: [] };
  }
  function newPoint() {
    if (!plant) return;
    const id = plant.id;
    let name = "";
    if (editor.apply((p) => (name = addDesignPoint(p, id).name))) editor.designPick = { plant: [id], point: name };
  }
  function moveTo(system: string) {
    const ids = many.map((p) => p.id);
    editor.apply((p) => ids.forEach((id) => setPlantDesign(p, id, { system })));
  }
  /** ✕ (or Esc, in EditorView): the point's strip closes, its plant still picked. */
  function closePoint() {
    if (plant) editor.designPick = { plant: [plant.id] };
  }
</script>

<div class="ppage" class:withstrip={!!point}>
  <div class="scroll">
    {#if plant}
      <div class="phead">
        <strong class="tag">{plantLabel(plant)}</strong>
        <!-- It prints on the plant's views: with the picker (v0.8 E306). -->
        <span class="desc"><FieldInput {editor} fields={false} value={plant.description} placeholder="Description" onchange={(v) => editor.apply((p) => updatePlant(p, plant.id, { description: v }))} /></span>
        <span class="grow"></span>
        <!-- Once, here, in this order (v0.8 E278). -->
        <button onclick={() => (editor.open.designDuplicate = true)} title="Copy it n times, tags stepping on">Duplicate ×n…</button>
        <button onclick={() => (editor.open.designTemplates = true)} title="Keep it as a template to add again">Save as template…</button>
        <button class="danger" onclick={remove}>Delete</button>
      </div>
      <!-- Its settings, a block under its name (v0.8 E292): its device first. -->
      <div class="block"><DesignProps {editor} part="plant" /></div>
      <!-- Its points: the table has its own heading; *New point* over it. -->
      <div class="shead"><span class="grow"></span><button onclick={newPoint} title="An empty point, picked to fill in in its strip">New point</button></div>
      <div class="points"><DesignTable {editor} only={[plant.id]} /></div>
      <!-- Its terminals, edited in their table (v0.8 E277): under Points, never a pop-up. -->
      <div class="shead">
        <span>Terminals</span>
        <span class="n">{plant.terminals.length}{dev?.terminals?.length ? (plantDiffersFromDevice(plant, dev) ? " · not as its device's" : " · the same as its device's") : ""}</span>
      </div>
      <div class="terms"><TerminalsBody {editor} id={plant.id} /></div>
    {:else if many.length > 1}
      <div class="phead">
        <strong class="tag">{many.length} plant picked</strong> <span class="who">{many.map(plantLabel).join(", ")}</span>
        <span class="grow"></span>
        <button onclick={() => (editor.open.designDuplicate = true)}>Duplicate ×n…</button>
        <button onclick={() => (editor.open.designTemplates = true)}>Save as template…</button>
        <button class="danger" onclick={remove}>Delete</button>
      </div>
      <div class="block line">
        <span class="k">System</span>
        <select value="" onchange={(e) => moveTo(e.currentTarget.value)}>
          <option value="" disabled>Move them to…</option>
          <option value="">No system</option>
          {#each systems as s (s)}<option value={s}>{s}</option>{/each}
        </select>
      </div>
      <div class="points"><DesignTable {editor} only={many.map((p) => p.id)} /></div>
    {:else if pick.system}
      {@const name = pick.system}
      {@const its = editor.project.plant.filter((p) => !p.module && p.system === name)}
      <div class="phead"><strong class="tag">{name}</strong> <span class="who">System · {its.length} plant</span></div>
      <div class="block"><DesignProps {editor} part="system" /></div>
      <p class="hint">Deleting it puts its plant under <em>No system</em>.</p>
      {#if its.length}<div class="points"><DesignTable {editor} only={its.map((p) => p.id)} /></div>{/if}
    {:else}
      <p class="hint pad">Pick a plant in the list to see its page: its settings, its points, each allocated to its channel here, and its terminals. <em>New plant</em> adds one.</p>
    {/if}
  </div>
  {#if plant && point}
    <!-- The picked point's details, at the foot of the page (v0.8 E292, option B): the table above doesn't move. -->
    <div class="strip" role="region" aria-label="Point">
      <div class="stitle"><strong>Point: {point.name}</strong> <span class="hint">of {plantLabel(plant)} · click another point to change which is open · Esc closes it</span><span class="grow"></span><button class="x" title="Close (Esc)" onclick={closePoint}>✕</button></div>
      <div class="sbody"><DesignProps {editor} part="point" /></div>
    </div>
  {/if}
</div>

<style>
  .ppage {
    display: grid;
    grid-template-rows: minmax(0, 1fr);
    height: 100%;
    min-height: 0;
  }
  .ppage.withstrip {
    grid-template-rows: minmax(0, 1fr) auto;
  }
  .scroll {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 10px 12px;
    min-height: 0;
    overflow: auto;
  }
  .phead {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .tag {
    font-size: 16px;
  }
  .desc {
    flex: 0 1 320px;
    min-width: 120px;
  }
  .who {
    color: var(--text-2);
  }
  .grow {
    flex: 1;
  }
  .block {
    border: 1px solid var(--line);
    border-radius: 6px;
    padding: 10px 12px;
    background: var(--panel);
  }
  .block.line {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .k {
    color: var(--text-2);
    font-size: 12px;
  }
  /* A section's heading (v0.8 E292): Points, Terminals. */
  .shead {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-2);
    margin-top: 4px;
  }
  .shead .n {
    font-weight: normal;
    letter-spacing: 0;
    text-transform: none;
    color: var(--text-3);
    font-size: 12px;
  }
  .shead button {
    text-transform: none;
    letter-spacing: 0;
    font-weight: normal;
  }
  .points {
    min-height: 160px;
    display: flex;
    flex-direction: column;
  }
  .terms {
    border: 1px solid var(--line);
    border-radius: 6px;
    padding: 8px 10px;
    background: var(--panel);
  }
  /* The point's strip (v0.8 E292): the accent along its top, its height its own, scrolled where it's tall. */
  .strip {
    border-top: 2px solid var(--accent);
    background: var(--panel);
    display: flex;
    flex-direction: column;
    max-height: 40vh;
    min-height: 0;
  }
  .stitle {
    display: flex;
    align-items: baseline;
    gap: 8px;
    padding: 8px 12px 4px;
  }
  .sbody {
    overflow: auto;
    padding: 4px 12px 10px;
  }
  .x {
    border: none;
    background: none;
    color: var(--text-2);
    cursor: pointer;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
  }
  .pad {
    margin: 0;
  }
  .danger {
    color: var(--error);
  }
</style>
