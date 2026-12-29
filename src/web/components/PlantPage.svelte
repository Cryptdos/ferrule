<script lang="ts">
  import { netOf, wiredOn } from "../../core/network";
  import { equipmentIcon, equipmentLabel, portsText } from "../../core/equipment";
  import ManyPlantProps from "./ManyPlantProps.svelte";
  import PartDevice from "./PartDevice.svelte";
  import PickedCard from "./PickedCard.svelte";
  import PickedHead from "./PickedHead.svelte";
  import SystemPick from "./SystemPick.svelte";
  /**
   * A plant's page in Equipment (v0.8 E265), edited in place (v0.8 E292): its heading (tag, description, and
   * *Duplicate ×n…*, *Save as template…*, *Delete*, E278); a block of its settings, its device first; its points, each
   * a row of the Points table where its channel is allocated; its terminals a line at the page's foot that folds open
   * over the points (E320; E277's table, never a pop-up), open by itself where they differ from its device's or a
   * point has none. A point picked opens in a panel at the right, over the page (E321; ✕ or Esc closes it); the table
   * keeps its width. Several picked: what can be done to them all. A system picked: its name and its plant.
   */
  import { addDesignPoint, addSystem, designTemplateOf, movePlantToSystem, notDrawn } from "../../core/design";
  import { api } from "../api";
  import { viewsOf } from "../../core/modules";
  import { deletePlant, plantLabel } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import DesignProps from "./DesignProps.svelte";
  import PlantSetUp from "./PlantSetUp.svelte";
  import PointFly from "./PointFly.svelte";
  import DesignTable from "./DesignTable.svelte";
  import TermFoot from "./TermFoot.svelte";
  import Flyout from "./Flyout.svelte";
  import Icon from "./Icon.svelte";
  import { dismiss } from "../dismiss";

  let { editor }: { editor: Editor } = $props();

  const pick = $derived(editor.designPick);
  // Plant only (v0.8 E349): a module is never opened here; it's Controller's.
  const many = $derived(pick.plant.map((id) => editor.project.plant.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p && !p.module));
  const plant = $derived(many.length === 1 ? many[0] : undefined);
  const point = $derived(plant && pick.point ? plant.points?.find((q) => q.name === pick.point) : undefined);
  /** What of it isn't on a sheet yet (v0.9 E221), as *To draw* has it. */
  const left = $derived(plant ? notDrawn(editor.project, plant) : "");
  /**
   * Where it's drawn (v0.9 E598, as drafted): its views in drawing order, and a view a sheet, for its head's *Go to it on
   * the drawing* (Parts' page's icon, v0.9 E474) and, drawn on more than one sheet, its line's sheet numbers.
   */
  const views = $derived(plant ? viewsOf(editor.project, plant.id) : []);
  const drawnAt = $derived([...new Map(views.map((v) => [v.page.number, v] as const)).values()]);
  const systems = $derived(editor.project.systems ?? []);

  /**
   * Delete: the picked plant, or one of them from its row's ··· (v0.9 E385), the rest staying picked. One plant's
   * sheets are named, as its views go with it.
   */
  function remove(ids = many.map((p) => p.id)) {
    const list = many.filter((p) => ids.includes(p.id));
    if (!list.length) return;
    const on = list.length === 1 ? [...new Set(viewsOf(editor.project, list[0]!.id).map((v) => v.page.number))] : [];
    const where = on.length ? ` It's drawn on sheet ${on.join(", ")}: its views go too.` : "";
    if (!confirm(`Delete ${list.map(plantLabel).join(", ")}?${where}`)) return;
    editor.apply((p) => list.forEach((it) => deletePlant(p, it.id)));
    editor.designPick = { plant: pick.plant.filter((id) => !ids.includes(id)) };
  }
  function newPoint() {
    if (!plant) return;
    const id = plant.id;
    let name = "";
    if (editor.apply((p) => (name = addDesignPoint(p, id).name))) editor.designPick = { plant: [id], point: name };
  }
  /** Save as template (v0.8 E348): in the fly-out, in place of the Templates window. */
  let saving = $state(false);
  let tplName = $state("");
  /** The plant it saves: the picked, or one of them from its row's ··· (v0.9 E385). */
  let saveOf: string[] = $state([]);
  const saved = $derived(saveOf.length ? many.filter((p) => saveOf.includes(p.id)) : many);
  async function saveTemplate(e: SubmitEvent) {
    e.preventDefault();
    try {
      const t = designTemplateOf($state.snapshot(editor.project) as typeof editor.project, saved.map((p) => p.id), tplName);
      await api.saveDesignTemplate(t);
      editor.flash(`Saved "${t.name}" as a template: New plant's A template makes plant from it`);
      saving = false;
      saveOf = [];
      tplName = "";
    } catch (err) {
      editor.flash((err as Error).message);
    }
  }
  /** *Move to* (v0.9 E315): every system, *No system* and *New system…* (E302), the picked plant moved in, one undo. */
  function moveTo(system: string, made = false) {
    const ids = many.map((p) => p.id);
    editor.apply((p) => {
      if (made) addSystem(p, system);
      movePlantToSystem(p, ids, system);
    });
  }
  /** ✕ (or Esc, in EditorView): the point's panel closes, its plant still picked. */
  function closePoint() {
    if (plant) editor.designPick = { plant: [plant.id] };
  }
  /** Its terminals (v0.8 E320): folded at the foot; how they stand is the foot's to work out (v0.9 E395). */
  let foot: TermFoot | undefined = $state();
  let termsOpen = $state(false);
  /**
   * *Set up* (v0.8 E348): the plant's settings in the fly-out, for the plant it was opened on, from its page or from
   * its row on the Picked page (v0.9 E385), over that page, the pick kept; a point picked takes the fly-out's place.
   */
  let setUpFor = $state("");
  const fly = $derived(!point && setUpFor ? many.find((p) => p.id === setUpFor) : undefined);
  // Check's Show (v0.8 E348): its set-up opened on the plant it picked.
  $effect(() => {
    if (editor.setUpAsk && plant?.id === editor.setUpAsk) {
      setUpFor = editor.setUpAsk;
      editor.setUpAsk = "";
    }
  });
  const setUp = $derived(!!plant && fly?.id === plant.id);
  let menu = $state(false);
  /** The line under its tag (v0.8 E348): what it is, its system, its points. */
  /** Not drawn (v0.8 E348: To draw is the list's chip in Design): placed from Draft's To draw, opened from here. */
  function placeIt() {
    editor.mode = "draft";
    editor.open.todraw = true;
  }
  /** The line under its tag (v0.8 E348; its device named, v0.9 E531). */
  const devName = $derived(plant?.device ? editor.project.devices?.find((d) => d.id === plant.device)?.name : undefined);
  const said = $derived(plant ? [plant.description, devName ?? "no device yet", plant.system, `${plant.points?.length ?? 0} point${plant.points?.length === 1 ? "" : "s"}`].filter(Boolean).join(" · ") : "");
  /** A plant that uses its device, clicked on the card (v0.9 E531): picked, its page shown. */
  const pickPlant = (key: string) => (editor.designPick = { plant: [key.replace(/^plant:/, "")] });
  /** A system's page's ··· (v0.9 E327). */
  let sysMenu = $state(false);
  /** The network it's on (v0.9 E368, E376): *Go to network* on its head. */
  const onNet = $derived(plant ? netOf(plant, wiredOn(editor.project)) : undefined);
</script>

<div class="prow">
<div class="ppage" class:withfoot={!!plant}>
  <div class="scroll">
    {#if plant && plant.equipment}
      <!-- Network equipment's page (v0.9 E676): as any part's, its device and terminals; its set-up the Network view's. -->
      <div class="phead">
        <span class="pt-tile"><Icon name={equipmentIcon(plant.equipment)} size={18} /></span>
        <div class="pt-ptitle">
          <strong class="pt-tag">{plantLabel(plant)}</strong>
          <span class="pt-sub">{[plant.description, equipmentLabel(plant.equipment), devName ?? "no device yet", portsText(plant)].filter(Boolean).join(" · ")}</span>
        </div>
        <span class="grow"></span>
        <button class="icon" aria-label="Go to it on the drawing" title={views.length ? "Go to it on the drawing" : "Not drawn: To draw places its block"} disabled={!views.length} onclick={() => views[0] && editor.goTo(views[0].el.id)}><Icon name="goTo" /></button>
        <button class="icon" class:active={termsOpen} onclick={() => foot?.toggle()} title="Terminals: open its table at the page's foot"><Icon name="terminals" /></button>
      </div>
      <p class="hint pad">Network equipment is set up in the Network view: its kind, its device, its description and its interfaces. <button class="link" onclick={() => editor.goToEquipment(plant.id)} title="Design's Network view with it picked">Set it up in Network →</button></p>
      {#key plant.id}<PartDevice {editor} keys={[`plant:${plant.id}`]} onuser={pickPlant} />{/key}
    {:else if plant}
      <!-- Its head (v0.8 E348): its tag, a line saying what it is, and its icon buttons. -->
      <div class="phead">
        <span class="pt-tile"><Icon name="plant" size={18} /></span>
        <div class="pt-ptitle">
          <strong class="pt-tag">{plantLabel(plant)}</strong>
          <span class="pt-sub">{said}{#if drawnAt.length > 1} · drawn on sheets {#each drawnAt as v, i (v.page.id)}{i ? ", " : ""}<button class="link sheetno" onclick={() => editor.goTo(v.el.id)} title="Go to it on sheet {v.page.number}">{v.page.number}</button>{/each}{/if}{#if plant && left} · <span class="nd">{left}</span> <button class="link" onclick={placeIt} title="Draft's To draw, to place its view on a sheet">Place it in Draft →</button>{/if}{#if onNet} · <button class="link" onclick={() => editor.goToNetwork(plant.id, onNet)} title="Design's Network view on its network, its row picked">Go to network →</button>{/if}</span>
        </div>
        <span class="grow"></span>
        <!-- ↗ straight to it where it's drawn (v0.9 E598, as Parts' page's, v0.9 E474): its first view; greyed, not drawn. -->
        <button class="icon" aria-label="Go to it on the drawing" title={views.length ? "Go to it on the drawing" : "Not drawn: Place it in Draft →, on its line"} disabled={!views.length} onclick={() => views[0] && editor.goTo(views[0].el.id)}><Icon name="goTo" /></button>
        <button class="icon" class:active={setUp} onclick={() => ((setUpFor = setUp ? "" : plant.id), point && (editor.designPick = { plant: [plant.id] }))} title="Set up: its tag, description, system and the rest (its device is the Device card's)"><Icon name="setup" /></button>
        <button class="icon" class:active={termsOpen} onclick={() => foot?.toggle()} title="Terminals: open its table at the page's foot"><Icon name="terminals" /></button>
        <span class="menu" use:dismiss={{ isOpen: () => menu, close: () => (menu = false) }}>
          <button class="icon" aria-label="More" title="Duplicate, save as a template, delete" onclick={() => (menu = !menu)}><Icon name="more" /></button>
          {#if menu}
            <span class="pt-items" role="menu">
              <!-- Once, here, in this order (v0.8 E278). -->
              <button role="menuitem" onclick={() => ((menu = false), (editor.open.designDuplicate = true))}>Duplicate ×n…</button>
              <button role="menuitem" onclick={() => ((menu = false), (saveOf = []), (saving = true))}>Save as template…</button>
              <button role="menuitem" class="danger" onclick={() => ((menu = false), remove())}>Delete</button>
            </span>
          {/if}
        </span>
      </div>
      <!-- Its device (v0.9 E531, ruled 23:43, on mock-up 04): Parts' Device card, the one place a plant's device is set,
           folded once it has one. -->
      {#key plant.id}<PartDevice {editor} keys={[`plant:${plant.id}`]} onuser={pickPlant} />{/key}
      <!-- Its points (v0.8 E348): a card, its own table not saying the plant's tag again. -->
      <div class="card points">
        <div class="pt-chead">
          <span class="pt-tile sm"><Icon name="points" size={14} /></span>
          <strong>Points</strong>
          <span class="pt-q" title="Each point the plant has: what it is, its signal, the controller's side it needs, and the channel it's on. Pick one to set it up in the fly-out">?</span>
          <span class="grow"></span>
          <button onclick={newPoint} title="An empty point, picked to set up in the fly-out">+ New point</button>
        </div>
        <DesignTable {editor} only={[plant.id]} bare />
      </div>
    {:else if many.length > 1}
      <!-- The one Picked page's head (v0.9 E383), as Parts' is; the plant's own buttons at its right. -->
      <PickedHead count={many.length} noun="plant" who={many.map(plantLabel).join(", ")}>
        {#snippet actions()}
          <button onclick={() => (editor.open.designDuplicate = true)}>Duplicate ×n…</button>
          <button onclick={() => ((saveOf = []), (saving = true))}>Save as template…</button>
          <button class="danger" onclick={() => remove()}>Delete</button>
        {/snippet}
      </PickedHead>
      <!-- Move to (v0.9 E315), as a plant's System step has it (E302): theirs lit where they share one. -->
      {@const theirs = many.every((x) => (x.system ?? "") === (many[0]!.system ?? "")) ? (many[0]!.system ?? "") : "\u0000"}
      <div class="block line">
        <span class="k">Move to</span>
        <SystemPick {systems} value={theirs} onpick={(name) => moveTo(name)} onnew={(name) => moveTo(name, true)} />
      </div>
      <!-- Their device (v0.9 E531): the same card, one device given to them all, folded where they share one, (mixed) and
           open where they differ; then what else they share (v0.9 E316): one network, their other settings. -->
      {#key many.map((p) => p.id).join(",")}<PartDevice {editor} keys={many.map((p) => `plant:${p.id}`)} onuser={pickPlant} />{/key}
      <ManyPlantProps {editor} {many} />
      <!-- Each picked one a row (v0.9 E364), under What they share; its buttons work here (v0.9 E385). -->
      <PickedCard
        {editor}
        {many}
        onsetup={(id) => (setUpFor = id)}
        onduplicate={(id) => ((editor.duplicateOf = [id]), (editor.open.designDuplicate = true))}
        onsave={(id) => ((saveOf = [id]), (saving = true))}
        ondelete={(id) => remove([id])}
      />
      <div class="points"><DesignTable {editor} only={many.map((p) => p.id)} /></div>
    {:else if pick.system}
      {@const name = pick.system}
      {@const its = editor.project.plant.filter((p) => !p.module && p.system === name)}
      <!-- A system's page as every page (v0.9 E327, R54's P4 and P5): its head, its name in place, Delete in its ···. -->
      <div class="phead">
        <span class="pt-tile"><Icon name="system" size={18} /></span>
        <div class="pt-ptitle">
          <strong class="pt-tag">{name}</strong>
          <span class="pt-sub">System · {its.length} plant</span>
        </div>
        <span class="grow"></span>
        <span class="menu" use:dismiss={{ isOpen: () => sysMenu, close: () => (sysMenu = false) }}>
          <button class="icon" aria-label="More" title="Delete" onclick={() => (sysMenu = !sysMenu)}><Icon name="more" /></button>
          {#if sysMenu}
            <span class="pt-items" role="menu">
              <button role="menuitem" class="danger" title="With plant in it, it asks what becomes of its plant" onclick={() => ((sysMenu = false), editor.askDeleteSystem(name))}>Delete</button>
            </span>
          {/if}
        </span>
      </div>
      <div class="block"><DesignProps {editor} part="system" /></div>
      {#if its.length}<div class="points"><DesignTable {editor} only={its.map((p) => p.id)} /></div>{/if}
    {:else}
      <p class="hint pad">Pick a plant in the list to see its page: its settings, its points, each allocated to its channel here, and its terminals. <em>New plant</em> adds one.</p>
    {/if}
  </div>
  {#if plant}
    <!-- Its terminals, folded at the page's foot (v0.8 E320): a click opens the table upward, over the points. Edited
         in the table, never a pop-up (E277). One piece of code with a module's (R8, v0.9 E136). -->
    <TermFoot bind:this={foot} bind:open={termsOpen} {editor} item={plant} />
  {/if}
</div>
  {#if saving && saved.length}
    <!-- Save as template (v0.8 E348, once in the Templates window): its name, kept in the library for every project. -->
    <Flyout title="Save as template" hint="{saved.map(plantLabel).join(', ')} · Esc closes it" icon="points" onclose={() => ((saving = false), (saveOf = []))}>
      <form class="save" onsubmit={saveTemplate}>
        <label class="k">Its name <input bind:value={tplName} placeholder="e.g. Pump pair, flow proved" /></label>
        <p class="hint">Its points, device and settings, without channels, module or system. Kept in the library beside your projects, for every project: New plant's <strong>A template</strong> makes plant from it, and renames or deletes it.</p>
        <button class="primary" type="submit" disabled={!tplName.trim()}>Save</button>
      </form>
    </Flyout>
  {:else if plant && point}
    <!-- The picked point's settings, in the fly-out (v0.8 E348; E321's panel): beside the page where there's room. -->
    <PointFly {editor} {plant} {point} onclose={closePoint} />
  {:else if fly}
    <!-- Set up (v0.8 E348): its settings as steps, in the fly-out; over the Picked page too (v0.9 E385). -->
    <Flyout title="Plant: {plantLabel(fly)}" hint="{fly.description || 'its settings'} · Esc closes it" icon="setup" onclose={() => (setUpFor = "")} done>
      {#key fly.id}<PlantSetUp {editor} plant={fly} />{/key}
    </Flyout>
  {/if}
</div>

<style>
  .nd {
    color: var(--warn);
  }
  .link {
    border: none;
    background: none;
    padding: 0;
    color: var(--accent);
    cursor: pointer;
    font-size: 12px;
  }
  .save {
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: flex-start;
  }
  .save label {
    display: flex;
    flex-direction: column;
    gap: 2px;
    width: 100%;
  }
  /* The page and its fly-out (v0.8 E348): a row; the fly-out beside it, or over it in a narrow window. */
  .prow {
    position: relative;
    display: flex;
    height: 100%;
    min-height: 0;
  }
  .ppage {
    flex: 1;
    min-width: 0;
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
  .card {
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    overflow: hidden;
  }
  .menu {
    position: relative;
  }
  .pt-items {
    position: absolute;
    right: 0;
    top: 100%;
    z-index: 6;
    display: flex;
    flex-direction: column;
    min-width: 170px;
    padding: 4px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    box-shadow: 0 6px 16px var(--shadow);
  }
  .pt-items button:hover {
    background: var(--hover);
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
  .points {
    min-height: 160px;
    display: flex;
    flex-direction: column;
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
