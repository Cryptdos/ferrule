<script lang="ts">
  import type { Snippet } from "svelte";
  /**
   * Equipment's *Plant* list (v0.8 E265): plant grouped by system, a line each with its tag, description, points, and
   * whether it's drawn and has a device. *New system* and *New plant* on its heading; each system has a menu: Rename,
   * Move up, Move down, New plant in it, Delete system (its plant then has no system, without asking). Several plant
   * are picked with Shift or Ctrl and a click, for *Duplicate ×n…*, a move or a delete.
   */
  import { held } from "../keys";
  import { dismiss } from "../dismiss";
  import { addDesignPlant, addSystem, deleteSystem, moveSystem, renameSystem, systemGroups } from "../../core/design";
  import { viewsOf } from "../../core/modules";
  import { plantLabel } from "../../core/ops";
  import type { PlantItem } from "../../core/model";
  import type { Editor } from "../editor.svelte";

  let { editor, actions }: { editor: Editor; actions?: Snippet } = $props();

  let q = $state("");
  let filter: "" | "nodevice" | "notdrawn" = $state("");
  const drawn = (p: PlantItem) => viewsOf(editor.project, p.id).length > 0;
  const passes = (p: PlantItem) => {
    if (filter === "nodevice" && p.device) return false;
    if (filter === "notdrawn" && drawn(p)) return false;
    const t = q.trim().toLowerCase();
    return !t || [plantLabel(p), p.description, ...(p.points ?? []).map((x) => x.name)].join(" ").toLowerCase().includes(t);
  };
  const groups = $derived(systemGroups(editor.project).map((g) => ({ ...g, shown: g.plant.filter(passes) })));
  const systems = $derived(editor.project.systems ?? []);
  const folded = (k: string) => editor.designFolded.includes(k);
  const fold = (k: string) => (editor.designFolded = folded(k) ? editor.designFolded.filter((n) => n !== k) : [...editor.designFolded, k]);

  function pick(e: MouseEvent, id: string) {
    const cur = editor.designPick;
    if (held(e, "select-add")) {
      const has = cur.plant.includes(id);
      editor.designPick = { plant: has ? cur.plant.filter((x) => x !== id) : [...cur.plant, id] };
    } else editor.designPick = { plant: [id] };
  }
  function newSystem() {
    let name = "";
    if (editor.apply((p) => (name = addSystem(p)))) {
      editor.designPick = { plant: [], system: name };
      renaming = name;
    }
  }
  function newPlant(system?: string) {
    const pick = editor.designPick;
    const after = system === undefined ? pick.plant[pick.plant.length - 1] : undefined;
    const sys = system ?? pick.system ?? editor.project.plant.find((p) => p.id === after)?.system ?? "";
    let id = "";
    if (editor.apply((p) => (id = addDesignPlant(p, sys, after).id))) {
      editor.designPick = { plant: [id] };
      editor.designFolded = editor.designFolded.filter((n) => n !== sys);
    }
  }
  /** A system being renamed in place (its menu's *Rename*). */
  let renaming = $state("");
  function rename(from: string, to: string) {
    renaming = "";
    const n = to.trim();
    if (!n || n === from) return;
    if (editor.apply((p) => renameSystem(p, from, n))) editor.designPick = { plant: [], system: n };
  }
  let menu = $state("");
</script>

<div class="plist">
  <div class="bar">
    <button onclick={newSystem} title="A name that groups plant: Chilled water, Ventilation">New system</button>
    <button onclick={() => newPlant()} title="An empty plant row, in the picked system (or the picked plant's)">New plant</button>
    <!-- Equipment's own, from the bar (v0.8 E348): with the list they act on. -->
    {#if actions}{@render actions()}{/if}
  </div>
  <div class="bar">
    <input type="search" placeholder="Find plant…" bind:value={q} aria-label="Find plant" />
    <select bind:value={filter} aria-label="Show">
      <option value="">All</option>
      <option value="nodevice">No device</option>
      <option value="notdrawn">Not drawn</option>
    </select>
  </div>
  <div class="scroll">
    {#if !editor.project.plant.some((p) => !p.module)}
      <p class="hint pad">No plant yet. <strong>New system</strong> groups plant ("Chilled water"); <strong>New plant</strong> adds one, to give points on its page.</p>
    {/if}
    {#each groups as g (g.panel ? "\u0000panel" : g.name)}
      {@const gk = g.panel ? "\u0000panel" : g.name}
      {@const named = !!g.name && !g.panel}
      <div class="ghead" class:picked={named && editor.designPick.system === g.name}>
        <button class="fold" onclick={() => fold(gk)} title={folded(gk) ? "Show its plant" : "Fold it away"}>{folded(gk) ? "▸" : "▾"}</button>
        {#if named && renaming === g.name}
          <!-- svelte-ignore a11y_autofocus -->
          <input class="rename" value={g.name} autofocus onkeydown={(e) => (e.key === "Enter" ? rename(g.name, e.currentTarget.value) : e.key === "Escape" ? (renaming = "") : null)} onblur={(e) => rename(g.name, e.currentTarget.value)} />
        {:else if named}
          <button class="gname" onclick={() => (editor.designPick = { plant: [], system: g.name })}>{g.name}</button>
        {:else}
          <span class="gname none">{g.panel ? "Panel" : "No system"}</span>
        {/if}
        <span class="n">{g.plant.length}</span>
        {#if named}
          <span class="menu" use:dismiss={{ isOpen: () => menu === g.name, close: () => (menu = "") }}>
            <button class="dots" aria-label="{g.name}: its menu" title="Rename, move, new plant in it, delete" onclick={() => (menu = menu === g.name ? "" : g.name)}>⋯</button>
            {#if menu === g.name}
              <span class="items" role="menu">
                <button role="menuitem" onclick={() => ((menu = ""), (renaming = g.name))}>Rename</button>
                <button role="menuitem" disabled={systems.indexOf(g.name) <= 0} onclick={() => ((menu = ""), editor.apply((p) => moveSystem(p, g.name, -1)))}>Move up</button>
                <button role="menuitem" disabled={systems.indexOf(g.name) >= systems.length - 1} onclick={() => ((menu = ""), editor.apply((p) => moveSystem(p, g.name, 1)))}>Move down</button>
                <button role="menuitem" onclick={() => ((menu = ""), newPlant(g.name))}>New plant in it</button>
                <!-- Its plant goes under No system, as now, without asking (v0.8 E265). -->
                <button role="menuitem" class="danger" onclick={() => {
                  menu = "";
                  editor.apply((p) => deleteSystem(p, g.name));
                  editor.designPick = { plant: [] };
                }}>Delete system</button>
              </span>
            {/if}
          </span>
        {/if}
      </div>
      {#if !folded(gk)}
        {#each g.shown as p (p.id)}
          {@const isDrawn = drawn(p)}
          <div class="row" class:picked={editor.designPick.plant.includes(p.id)} data-plant={p.id} role="button" tabindex="-1" onclick={(e) => pick(e, p.id)} onkeydown={() => {}}>
            <span class="tag">{plantLabel(p)}</span>
            <span class="what">{p.description || "–"}</span>
            <span class="facts">
              <span>{p.points?.length ?? 0} point{p.points?.length === 1 ? "" : "s"}</span>
              <span class:off={!isDrawn} title={isDrawn ? "Drawn on a sheet" : "Not drawn yet: To draw places it"}>{isDrawn ? "drawn" : "not drawn"}</span>
              <span class:off={!p.device} title={p.device ? "It has a device" : "No device yet: give it one on its page"}>{p.device ? "device" : "no device"}</span>
            </span>
          </div>
        {/each}
        {#if named && !g.plant.length}<p class="hint pad">Empty: its menu's <em>New plant in it</em> adds one.</p>{/if}
      {/if}
    {/each}
  </div>
</div>

<style>
  .plist {
    display: flex;
    flex-direction: column;
    min-height: 0;
    height: 100%;
  }
  .bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    padding: 8px 10px;
    border-bottom: 1px solid var(--line);
  }
  .bar :global(button) {
    white-space: nowrap;
  }
  .bar input[type="search"] {
    flex: 1;
    min-width: 0;
  }
  .scroll {
    overflow: auto;
    flex: 1;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
  }
  .pad {
    padding: 6px 12px;
    margin: 0;
  }
  .ghead {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 5px 10px;
    background: var(--raised);
    border-bottom: 1px solid var(--line);
    font-size: 13px;
  }
  .ghead.picked {
    background: var(--picked);
  }
  .fold,
  .gname {
    border: none;
    background: none;
    padding: 0;
    cursor: pointer;
    color: var(--text);
    font-weight: 600;
  }
  .gname.none {
    font-weight: 500;
    font-style: italic;
    color: var(--text-2);
    cursor: default;
  }
  .rename {
    flex: 1;
    min-width: 0;
  }
  .n {
    color: var(--text-3);
    font-size: 12px;
  }
  .menu {
    margin-left: auto;
    position: relative;
  }
  .dots {
    border: none;
    background: none;
    padding: 0 6px;
    cursor: pointer;
    color: var(--text-2);
  }
  .items {
    position: absolute;
    right: 0;
    top: 100%;
    z-index: 5;
    display: flex;
    flex-direction: column;
    min-width: 150px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 4px;
    box-shadow: 0 4px 14px var(--shadow);
    padding: 3px;
  }
  .items button {
    border: none;
    background: none;
    text-align: left;
    padding: 4px 10px;
  }
  .items button:hover:not(:disabled) {
    background: var(--picked);
  }
  .items .danger {
    color: var(--error);
  }
  .row {
    display: grid;
    grid-template-columns: 70px 1fr;
    gap: 2px 8px;
    padding: 5px 10px 5px 26px;
    border-bottom: 1px solid var(--line);
    cursor: pointer;
    font-size: 13px;
  }
  .row:hover {
    background: var(--hover);
  }
  .row.picked {
    background: var(--picked);
  }
  .tag {
    font-weight: 600;
  }
  .what {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .facts {
    grid-column: 2;
    display: flex;
    gap: 10px;
    font-size: 12px;
    color: var(--text-3);
  }
  .facts .off {
    color: var(--warn);
  }
</style>
