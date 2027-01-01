<script lang="ts">
  import type { Editor } from "../editor.svelte";
  import Icon from "./Icon.svelte";
  import SymbolIcon from "./SymbolIcon.svelte";
  import { isHeld, partKeys, pickItem } from "../partkeys";
  import { findParts, type Found } from "../partfind";
  import { settings } from "../settings.svelte";
  import { hot, startDrag } from "../hotbar.svelte";

  let { editor, onbench }: { editor: Editor; /** To another workbench, as its button goes there. */ onbench: (bench: "draft" | "annotate" | "ga") => void } = $props();

  let filter = $state("");

  const bench = $derived(editor.mode === "annotate" ? "annotate" : "draft");
  /** Shown by name first: the name says what a part is; the small picture is a reminder. Found by its name or a use (v0.9 E229). */
  const found = $derived(findParts(bench, filter));
  const groups = $derived(found.groups);
  /** The number key that picks each part (v0.6 E20), shown beside it. */
  const keys = $derived(partKeys(bench, settings.bar));

  function isActive({ item, params, use }: Found): boolean {
    if (item.opens) return !!editor.open[item.opens] || (editor.tool === "place" && editor.placeSymbol === item.symbol);
    if (item.tool) return editor.tool === item.tool;
    return use || filter.trim() ? isHeld(editor, item, params) : editor.tool === "place" && editor.placeSymbol === item.symbol;
  }

  function pick({ item, params }: Found) {
    pickItem(editor, bench, item.key, { toggle: true, params });
  }
  /** *New plant…* from here (v0.9 E229): Design's Equipment, its set-up open. */
  function newPlant() {
    editor.mode = "design";
    editor.designView = "equipment";
    editor.newPlant = { system: "" };
  }
</script>

<div class="palette">
  <input
    class="filter"
    type="search"
    placeholder="Find a part…"
    bind:value={filter}
    onkeydown={(e) => {
      if (e.key === "Enter") {
        if (found.first) pick(found.first);
      } else if (e.key === "Escape") {
        filter = "";
        e.currentTarget.blur();
      }
    }}
  />
  {#each groups as [group, symbols] (group)}
    <div class="title">{group}</div>
    {#each symbols as f (`${f.item.key} ${f.use ?? ""}`)}
      {@const s = f.item}
      <button
        class="sym"
        class:active={isActive(f)}
        disabled={s.tool === "ga-dim" && !editor.onLayoutSheet}
        title={s.tool === "ga-dim" ? (editor.onLayoutSheet ? "Draw: Dimension, of a view or a detail: click each point (it snaps to edges and middles), then double-click where the line goes. Drag it onto the hotbar to give it a key" : "Dimension goes on a layout sheet: drag it onto the hotbar to give it a key") : s.tool ? `Draw: ${s.name}. Drag it onto the hotbar to give it a key` : s.opens ? "Show one of the panel's label plates on this sheet, as it's made: pick it from a list, then click where it goes. Drag this onto the hotbar to give it a key" : f.use ? `Place: ${s.name}, as ${f.use}. Or drag it onto the sheet` : `Place: ${s.name}. Or drag it onto the sheet, or onto the hotbar to give it a key`}
        draggable="true"
        ondragstart={(e) => startDrag(e, { bench, key: s.key, from: "list", ...(f.params ? { params: f.params } : {}) })}
        ondragend={() => (hot.drag = null)}
        onclick={() => pick(f)}>
        <span class="icon">{#if s.icon}<Icon name={s.icon} size={16} />{:else}<SymbolIcon symbol={s.symbol!} size={18} />{/if}</span>
        <span class="name" class:used={!!f.use} title={f.use ? `${s.name}: ${f.use}` : undefined}>{s.name}{#if f.use}: <b>{f.use}</b>{/if}</span>
        {#if !f.use && keys.includes(s.key)}<span class="key" title="Press {keys.indexOf(s.key) + 1} to pick it">{keys.indexOf(s.key) + 1}</span>{/if}
      </button>
      {#if s.tool === "ga-dim" && editor.tool === "ga-dim"}
        <!-- Its style (v0.9 E536, as Panel's Dimension has it): the gaps along a run, or each distance from the first. -->
        <div class="styles" role="group" aria-label="Dimension style">
          <button class:active={editor.gaDimStyle === "chain"} onclick={() => (editor.gaDimStyle = "chain")} title="The gaps along a run">Chain</button>
          <button class:active={editor.gaDimStyle === "baseline"} onclick={() => (editor.gaDimStyle = "baseline")} title="Each distance from the first point, stacked">Baseline</button>
        </div>
      {/if}
    {/each}
  {/each}
  {#if found.where}
    <!-- What isn't a part says where it is (v0.9 E229). -->
    <p class="none">
      {found.where.text}
      {#if found.where.go === "plant"}<button class="link-btn" onclick={newPlant}>New plant…</button>
      {:else if found.where.go === "panel"}<button class="link-btn" onclick={() => onbench("ga")}>Panel</button>
      {:else if found.where.go === "symbols"}<button class="link-btn" onclick={() => ((editor.charsTab = "symbols"), (editor.open.chars = true))}>Symbols</button>
      {:else if found.where.go}<button class="link-btn" onclick={() => onbench(found.where!.go as "draft" | "annotate")}>{found.where.go === "draft" ? "Draft" : "Annotate"}</button>{/if}
    </p>
  {:else if !groups.length}<p class="none">No part matches “{filter}”.</p>{/if}
</div>

<style>
  .palette {
    padding: 6px 6px 10px;
    display: flex;
    flex-direction: column;
  }
  .filter {
    margin: 0 0 4px;
    font-size: 12px;
    padding: 3px 6px;
  }
  .title {
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-3);
    margin: 6px 2px 1px;
  }
  .sym {
    display: flex;
    align-items: center;
    gap: 6px;
    width: 100%;
    padding: 1px 4px;
    min-height: 22px;
    background: none;
    border: 1px solid transparent;
    border-radius: 3px;
    cursor: pointer;
    text-align: left;
  }
  .sym:disabled {
    opacity: 0.45;
  }
  /* Dimension's style under it (v0.9 E536), as Panel's list has it. */
  .styles {
    display: flex;
    gap: 4px;
    margin: 0 0 2px 24px;
  }
  .styles button {
    font-size: 11px;
    padding: 1px 6px;
  }
  .styles button.active {
    border-color: var(--accent);
    background: var(--picked);
  }
  .sym:hover {
    background: var(--panel);
    border-color: var(--line);
  }
  .sym.active {
    border-color: var(--accent);
    background: var(--picked);
  }
  .icon {
    flex: none;
    width: 18px;
    height: 18px;
    display: grid;
    place-items: center;
  }
  .name {
    font-size: 12px;
    line-height: 1.2;
    color: var(--text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  /* Found by a use (v0.9 E229): all of it's read, on a second line where the list is narrow. */
  .name.used {
    white-space: normal;
  }
  .name b {
    font-weight: 600;
  }
  .none {
    font-size: 12px;
    color: var(--text-3);
  }
  .key {
    margin-left: auto;
    min-width: 14px;
    padding: 0 3px;
    border: 1px solid var(--line);
    border-radius: 3px;
    font-size: 10px;
    line-height: 14px;
    text-align: center;
    color: var(--text-3);
  }
</style>
