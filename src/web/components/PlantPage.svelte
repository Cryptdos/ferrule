<script lang="ts">
  import FieldInput from "./FieldInput.svelte";
  /**
   * A plant's page in Equipment (v0.8 E265), edited in place (v0.8 E292): its heading (tag, description, and
   * *Duplicate ×n…*, *Save as template…*, *Delete*, E278); a block of its settings, its device first; its points, each
   * a row of the Points table where its channel is allocated; its terminals a line at the page's foot that folds open
   * over the points (E320; E277's table, never a pop-up), open by itself where they differ from its device's or a
   * point has none. A point picked opens in a panel at the right, over the page (E321; ✕ or Esc closes it); the table
   * keeps its width. Several picked: what can be done to them all. A system picked: its name and its plant.
   */
  import { addDesignPoint, setPlantDesign } from "../../core/design";
  import { viewsOf } from "../../core/modules";
  import { deletePlant, plantDiffersFromDevice, plantLabel, updatePlant } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import DesignProps from "./DesignProps.svelte";
  import DesignTable from "./DesignTable.svelte";
  import TerminalsBody from "./TerminalsBody.svelte";
  import PointPanel from "./PointPanel.svelte";

  let { editor }: { editor: Editor } = $props();

  const pick = $derived(editor.designPick);
  // Plant only (v0.8 E349): a module is never opened here; it's Controller's.
  const many = $derived(pick.plant.map((id) => editor.project.plant.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p && !p.module));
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
  /** ✕ (or Esc, in EditorView): the point's panel closes, its plant still picked. */
  function closePoint() {
    if (plant) editor.designPick = { plant: [plant.id] };
  }
  /** Its terminals (v0.8 E320): folded, but open by themselves where they differ from its device's or a point has none. */
  const differs = $derived(!!plant && !!dev?.terminals?.length && plantDiffersFromDevice(plant, dev));
  const pointBare = $derived(!!plant && (plant.points ?? []).some((q) => q.form !== "none" && !q.pins.length));
  const termsAuto = $derived(differs || pointBare);
  /** Opened or folded by hand, for the plant it was done on; another plant picked goes back to what it says itself. */
  let termsHand = $state<{ id: string; open: boolean } | null>(null);
  const termsOpen = $derived(!!plant && (termsHand?.id === plant.id ? termsHand.open : termsAuto));
  const termsSaid = $derived(
    plant ? `${plant.terminals.length}${dev?.terminals?.length ? (differs ? " · not as its device's" : " · the same as its device's") : ""}${pointBare ? " · a point has none" : ""}` : "",
  );
  /** Where the point's panel starts: under the page's heading (v0.8 E321). */
  let headEl: HTMLDivElement | undefined = $state();
  let headBottom = $state(0);
  $effect(() => {
    void plant;
    void point;
    if (headEl) headBottom = headEl.offsetTop + headEl.offsetHeight + 6;
  });
</script>

<div class="ppage" class:withfoot={!!plant}>
  <div class="scroll">
    {#if plant}
      <div class="phead" bind:this={headEl}>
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
  {#if plant}
    <!-- Its terminals, folded at the page's foot (v0.8 E320): one line, each id a chip; a click opens the table upward,
         over the points, and folds it again. Edited in the table, never a pop-up (E277). -->
    <div class="tfoot" class:open={termsOpen}>
      {#if termsOpen}
        <div class="tpanel" role="region" aria-label="Terminals"><TerminalsBody {editor} id={plant.id} /></div>
      {/if}
      <button class="tline" class:warn={differs || pointBare} aria-expanded={termsOpen} onclick={() => (termsHand = { id: plant.id, open: !termsOpen })} title={termsOpen ? "Fold its terminals away" : "Open its terminals, over the points"}>
        <span class="caret">{termsOpen ? "▾" : "▸"}</span>
        <span class="tk">Terminals</span>
        <span class="n">{termsSaid}</span>
        {#if !termsOpen}
          <span class="chips">{#each plant.terminals.slice(0, 24) as t (t)}<span class="chip">{t}</span>{/each}{#if plant.terminals.length > 24}<span class="more">+{plant.terminals.length - 24}</span>{/if}</span>
        {/if}
      </button>
    </div>
  {/if}
  {#if plant && point}
    <!-- The picked point's settings, in a panel at the right over the page (v0.8 E321): the table keeps its width. -->
    <PointPanel title="Point: {point.name}" hint="of {plantLabel(plant)} · click another point to change which is open · Esc closes it" top={headBottom} onclose={closePoint}>
      <DesignProps {editor} part="point" />
    </PointPanel>
  {/if}
</div>

<style>
  .ppage {
    position: relative;
    display: grid;
    grid-template-rows: minmax(0, 1fr);
    height: 100%;
    min-height: 0;
  }
  .ppage.withfoot {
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
  /* Its terminals at the foot (v0.8 E320): one line; open, the table rises over the points from it. */
  .tfoot {
    position: relative;
    border-top: 1px solid var(--line);
    background: var(--panel);
  }
  .tpanel {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 100%;
    max-height: min(60vh, 520px);
    overflow: auto;
    padding: 8px 12px;
    background: var(--panel);
    border-top: 2px solid var(--accent);
    box-shadow: 0 -6px 16px var(--shadow);
    z-index: 4;
  }
  .tline {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 6px 12px;
    border: none;
    border-radius: 0;
    background: none;
    color: var(--text-2);
    cursor: pointer;
    text-align: left;
    overflow: hidden;
    white-space: nowrap;
  }
  .tline .tk {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .tline .n {
    font-size: 12px;
    color: var(--text-3);
  }
  .tline.warn .n {
    color: var(--warn);
  }
  .caret {
    font-size: 10px;
    width: 10px;
  }
  .chips {
    display: flex;
    gap: 4px;
    overflow: hidden;
  }
  .chip {
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 0 7px;
    font-size: 12px;
    color: var(--text);
  }
  .more {
    font-size: 12px;
    color: var(--text-3);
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
