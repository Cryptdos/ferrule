<script lang="ts">
  /**
   * A plant's page in Equipment (v0.8 E265): its heading with *Duplicate ×n…* and *Delete*; its device on a line, picked
   * here, with *Take the device's* where its terminals differ (E267); its terminals; its points, each a row of the Points
   * table where its channel is allocated (with *Suggest*). Several picked: what can be done to them all. A system
   * picked: its plant.
   */
  import { addDesignPoint, setPlantDesign } from "../../core/design";
  import { deviceRows, deviceSuits } from "../../core/devicerows";
  import { viewsOf } from "../../core/modules";
  import { deletePlant, plantDiffersFromDevice, plantLabel, setDevices, takeDeviceTerminals, tookTerminalsText, type TookTerminals } from "../../core/ops";
  import { terminalLabel } from "../../core/terminals";
  import type { Editor } from "../editor.svelte";
  import DesignTable from "./DesignTable.svelte";

  let { editor }: { editor: Editor } = $props();

  const pick = $derived(editor.designPick);
  const many = $derived(pick.plant.map((id) => editor.project.plant.find((p) => p.id === id)).filter((p) => !!p));
  const plant = $derived(many.length === 1 ? many[0] : undefined);
  const dev = $derived(plant?.device ? editor.project.devices?.find((d) => d.id === plant.device) : undefined);
  const row = $derived(plant ? deviceRows(editor.project).find((r) => r.key === `plant:${plant.id}`) : undefined);
  const offered = $derived(row ? [...(editor.project.devices ?? [])].filter((d) => deviceSuits(d, row) || d.id === dev?.id).sort((a, b) => a.name.localeCompare(b.name)) : []);
  const sheets = $derived(plant ? [...new Set(viewsOf(editor.project, plant.id).map((v) => v.page.number))] : []);
  const systems = $derived(editor.project.systems ?? []);

  function giveDevice(id: string) {
    if (!plant) return;
    let took: TookTerminals[] = [];
    const key = `plant:${plant.id}`;
    editor.apply((p) => (took = setDevices(p, [key], id || null)));
    if (took.length) editor.flash(took.map(tookTerminalsText).join("; "));
  }
  function takeAgain() {
    if (!plant) return;
    const id = plant.id;
    let took: TookTerminals | undefined;
    if (editor.apply((p) => (took = takeDeviceTerminals(p, id))) && took) editor.flash(tookTerminalsText(took));
  }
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
</script>

<div class="ppage">
  {#if plant}
    <div class="phead">
      <div class="who"><strong>{plantLabel(plant)}</strong> <span>{plant.description}</span></div>
      <span class="grow"></span>
      <button onclick={() => (editor.open.designDuplicate = true)} title="Copy it n times, tags stepping on">Duplicate ×n…</button>
      <button class="danger" onclick={remove}>Delete</button>
    </div>
    <div class="line">
      <span class="k">Device</span>
      <select value={dev?.id ?? ""} onchange={(e) => giveDevice(e.currentTarget.value)} title="The real device it is: given one with terminals, it takes them in order (E267)">
        <option value="">● none yet</option>
        {#each offered as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
      </select>
      {#if dev}<button class="link" onclick={() => editor.goToDevice(dev.id)} title="The Devices window with its device picked, to edit it">Go to device</button>{/if}
    </div>
    {#if dev && plantDiffersFromDevice(plant, dev)}
      <!-- One way only (R48): its device's terminals taken again, by hand. -->
      <p class="differs">Its terminals differ from its device's. <button class="link" onclick={takeAgain} title="Overwrite its terminals with its device's, in order: wires and points stay on by place">Take the device's</button></p>
    {/if}
    <div class="line">
      <span class="k">Terminals</span>
      <span class="terms">{plant.terminals.length ? plant.terminals.map((t) => terminalLabel(plant, t)).join(" · ") : "none yet"}</span>
      <button onclick={() => editor.openTerminals(plant.id)} title="Its terminals, and the points they make">Terminals…</button>
    </div>
    <div class="line">
      <span class="k">Drawn</span>
      <span class:off={!sheets.length}>{sheets.length ? `on sheet ${sheets.join(", ")}` : "not yet: To draw places it"}</span>
    </div>
    <div class="points">
      <div class="pbar"><button onclick={newPoint} title="An empty point, picked to fill in in Properties">New point</button></div>
      <DesignTable {editor} only={[plant.id]} />
    </div>
  {:else if many.length > 1}
    <div class="phead"><div class="who"><strong>{many.length} plant picked</strong> <span>{many.map(plantLabel).join(", ")}</span></div></div>
    <div class="line">
      <span class="k">Move to</span>
      <select value="" onchange={(e) => moveTo(e.currentTarget.value)}>
        <option value="" disabled>Choose a system…</option>
        <option value="">No system</option>
        {#each systems as s (s)}<option value={s}>{s}</option>{/each}
      </select>
    </div>
    <div class="line">
      <button onclick={() => (editor.open.designDuplicate = true)}>Duplicate ×n…</button>
      <button onclick={() => (editor.open.designTemplates = true)}>Save as template…</button>
      <button class="danger" onclick={remove}>Delete</button>
    </div>
    <div class="points"><DesignTable {editor} only={many.map((p) => p.id)} /></div>
  {:else if pick.system}
    {@const name = pick.system}
    {@const its = editor.project.plant.filter((p) => !p.module && p.system === name)}
    <div class="phead"><div class="who"><strong>{name}</strong> <span>System · {its.length} plant</span></div></div>
    <p class="hint">Rename, move or delete it from its menu in the list, or in Properties. Deleting it puts its plant under <em>No system</em>.</p>
    {#if its.length}<div class="points"><DesignTable {editor} only={its.map((p) => p.id)} /></div>{/if}
  {:else}
    <p class="hint pad">Pick a plant in the list to see its page: its device, its terminals and its points, each allocated to its channel here. <em>New plant</em> adds one.</p>
  {/if}
</div>

<style>
  .ppage {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px;
    min-height: 0;
    height: 100%;
    overflow: auto;
  }
  .phead {
    display: flex;
    align-items: center;
    gap: 6px;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--line);
  }
  .who strong {
    font-size: 15px;
  }
  .who span {
    color: var(--text-2);
    margin-left: 4px;
  }
  .grow {
    flex: 1;
  }
  .line {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .k {
    width: 70px;
    color: var(--text-2);
    font-size: 12px;
  }
  .terms {
    flex: 1;
    min-width: 0;
    font-size: 13px;
  }
  .off {
    color: var(--warn);
  }
  .differs {
    color: var(--warn);
    margin: 0;
    font-size: 12px;
  }
  .points {
    flex: 1;
    min-height: 220px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .pbar {
    display: flex;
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
