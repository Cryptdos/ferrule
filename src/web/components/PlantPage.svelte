<script lang="ts">
  /**
   * A plant's page in Equipment (v0.8 E265), edited in place (v0.8 E292): its heading (tag, description, and
   * *Duplicate ×n…*, *Save as template…*, *Delete*, E278); a block of its settings, its device first; its points, each
   * a row of the Points table where its channel is allocated; its terminals a line at the page's foot that folds open
   * over the points (E320; E277's table, never a pop-up), open by itself where they differ from its device's or a
   * point has none. A point picked opens in a panel at the right, over the page (E321; ✕ or Esc closes it); the table
   * keeps its width. Several picked: what can be done to them all. A system picked: its name and its plant.
   */
  import { addDesignPoint, designTemplateOf, setPlantDesign } from "../../core/design";
  import { api } from "../api";
  import { viewsOf } from "../../core/modules";
  import { deletePlant, plantDiffersFromDevice, plantLabel } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import DesignProps from "./DesignProps.svelte";
  import PlantSetUp from "./PlantSetUp.svelte";
  import DesignTable from "./DesignTable.svelte";
  import TerminalsBody from "./TerminalsBody.svelte";
  import Flyout from "./Flyout.svelte";
  import Icon from "./Icon.svelte";
  import { dismiss } from "../dismiss";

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
  /** Save as template (v0.8 E348): in the fly-out, in place of the Templates window. */
  let saving = $state(false);
  let tplName = $state("");
  async function saveTemplate(e: SubmitEvent) {
    e.preventDefault();
    try {
      const t = designTemplateOf($state.snapshot(editor.project) as typeof editor.project, many.map((p) => p.id), tplName);
      await api.saveDesignTemplate(t);
      editor.flash(`Saved "${t.name}" as a template: New plant's A template makes plant from it`);
      saving = false;
      tplName = "";
    } catch (err) {
      editor.flash((err as Error).message);
    }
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
  /**
   * *Set up* (v0.8 E348): the plant's settings in the fly-out, for the plant it was opened on; a point picked takes
   * the fly-out's place.
   */
  let setUpFor = $state("");
  // Check's Show (v0.8 E348): its set-up opened on the plant it picked.
  $effect(() => {
    if (editor.setUpAsk && plant?.id === editor.setUpAsk) {
      setUpFor = editor.setUpAsk;
      editor.setUpAsk = "";
    }
  });
  const setUp = $derived(!!plant && setUpFor === plant.id && !point);
  let menu = $state(false);
  /** The line under its tag (v0.8 E348): what it is, its system, its points. */
  /** Not drawn (v0.8 E348: To draw is the list's chip in Design): placed from Draft's To draw, opened from here. */
  function placeIt() {
    editor.mode = "draft";
    editor.open.todraw = true;
  }
  /** Check's dot on its terminals' line (v0.8 E348): a finding about this plant that names a terminal. */
  const termFlag = $derived.by(() => {
    if (!plant) return undefined;
    const fs = editor.findings.filter((f) => f.level !== "info" && f.design?.plant === plant.id && /terminal/i.test(f.message));
    return fs.length ? { level: fs.some((f) => f.level === "error") ? "error" : "warning", text: fs.map((f) => f.message).join("\n") } : undefined;
  });
  const said = $derived(plant ? [plant.description, plant.system, `${plant.points?.length ?? 0} point${plant.points?.length === 1 ? "" : "s"}`].filter(Boolean).join(" · ") : "");
</script>

<div class="prow">
<div class="ppage" class:withfoot={!!plant}>
  <div class="scroll">
    {#if plant}
      <!-- Its head (v0.8 E348): its tag, a line saying what it is, and its icon buttons. -->
      <div class="phead">
        <span class="tile"><Icon name="plant" size={18} /></span>
        <div class="ptitle">
          <strong class="tag">{plantLabel(plant)}</strong>
          <span class="sub">{said}{#if plant && !sheets.length} · <span class="nd">not drawn</span> <button class="link" onclick={placeIt} title="Draft's To draw, to place its view on a sheet">Place it in Draft →</button>{/if}</span>
        </div>
        <span class="grow"></span>
        <button class="icon" class:active={setUp} onclick={() => ((setUpFor = setUp ? "" : plant.id), point && (editor.designPick = { plant: [plant.id] }))} title="Set up: its description, device, tag, system and the rest"><Icon name="setup" /></button>
        <button class="icon" class:active={termsOpen} onclick={() => (termsHand = { id: plant.id, open: !termsOpen })} title="Terminals: open its table at the page's foot"><Icon name="terminals" /></button>
        <span class="menu" use:dismiss={{ isOpen: () => menu, close: () => (menu = false) }}>
          <button class="icon" aria-label="More" title="Duplicate, save as a template, delete" onclick={() => (menu = !menu)}><Icon name="more" /></button>
          {#if menu}
            <span class="items" role="menu">
              <!-- Once, here, in this order (v0.8 E278). -->
              <button role="menuitem" onclick={() => ((menu = false), (editor.open.designDuplicate = true))}>Duplicate ×n…</button>
              <button role="menuitem" onclick={() => ((menu = false), (saving = true))}>Save as template…</button>
              <button role="menuitem" class="danger" onclick={() => ((menu = false), remove())}>Delete</button>
            </span>
          {/if}
        </span>
      </div>
      <!-- Its points (v0.8 E348): a card, its own table not saying the plant's tag again. -->
      <div class="card points">
        <div class="chead">
          <span class="tile sm"><Icon name="points" size={14} /></span>
          <strong>Points</strong>
          <span class="q" title="Each point the plant has: what it is, its signal, the controller's side it needs, and the channel it's on. Pick one to set it up in the fly-out">?</span>
          <span class="grow"></span>
          <button onclick={newPoint} title="An empty point, picked to set up in the fly-out">+ New point</button>
        </div>
        <DesignTable {editor} only={[plant.id]} bare />
      </div>
    {:else if many.length > 1}
      <div class="phead">
        <strong class="tag">{many.length} plant picked</strong> <span class="who">{many.map(plantLabel).join(", ")}</span>
        <span class="grow"></span>
        <button onclick={() => (editor.open.designDuplicate = true)}>Duplicate ×n…</button>
        <button onclick={() => (saving = true)}>Save as template…</button>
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
        {#if termFlag}<span class="tdot {termFlag.level}" title={termFlag.text}></span>{/if}
        {#if !termsOpen}
          <span class="chips">{#each plant.terminals.slice(0, 24) as t (t)}<span class="chip">{t}</span>{/each}{#if plant.terminals.length > 24}<span class="more">+{plant.terminals.length - 24}</span>{/if}</span>
        {/if}
      </button>
    </div>
  {/if}
</div>
  {#if saving && many.length}
    <!-- Save as template (v0.8 E348, once in the Templates window): its name, kept in the library for every project. -->
    <Flyout title="Save as template" hint="{many.map(plantLabel).join(', ')} · Esc closes it" icon="points" onclose={() => (saving = false)}>
      <form class="save" onsubmit={saveTemplate}>
        <label class="k">Its name <input bind:value={tplName} placeholder="e.g. Pump pair, flow proved" /></label>
        <p class="hint">Its points, device and settings, without channels, module or system. Kept in the library beside your projects, for every project: New plant's <strong>A template</strong> makes plant from it, and renames or deletes it.</p>
        <button class="primary" type="submit" disabled={!tplName.trim()}>Save</button>
      </form>
    </Flyout>
  {:else if plant && point}
    <!-- The picked point's settings, in the fly-out (v0.8 E348; E321's panel): beside the page where there's room. -->
    <Flyout title="Point: {point.name}" hint="of {plantLabel(plant)} · another point changes it · Esc closes it" icon="points" onclose={closePoint}>
      <DesignProps {editor} part="point" />
    </Flyout>
  {:else if plant && setUp}
    <!-- Set up (v0.8 E348): its settings as steps, in the fly-out. -->
    <Flyout title="Set up: {plantLabel(plant)}" hint="{plant.description || 'its settings'} · Esc closes it" icon="setup" onclose={() => (setUpFor = "")}>
      {#key plant.id}<PlantSetUp {editor} {plant} />{/key}
    </Flyout>
  {/if}
</div>

<style>
  .tdot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex: none;
  }
  .tdot.error {
    background: var(--error);
  }
  .tdot.warning {
    background: var(--warn);
  }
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
  .tag {
    font-size: 16px;
  }
  .ptitle {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .sub {
    font-size: 12px;
    color: var(--text-2);
  }
  /* Icon tiles only on heads (v0.8 E348): accent on picked. */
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
  /* What a card is, on hover (v0.8 E348, R21): a hint, nothing opened. */
  .q {
    display: inline-grid;
    place-items: center;
    width: 16px;
    height: 16px;
    border: 1px solid var(--line-strong);
    border-radius: 50%;
    font-size: 11px;
    color: var(--text-3);
    cursor: help;
  }
  .menu {
    position: relative;
  }
  .items {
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
  .items button {
    text-align: left;
    border: none;
    background: none;
  }
  .items button:hover {
    background: var(--hover);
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
