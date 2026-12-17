<script lang="ts">
  import type { Editor } from "../editor.svelte";
  import Icon from "./Icon.svelte";
  import SymbolIcon from "./SymbolIcon.svelte";
  import { paletteItems, partKeys, pickItem, type PaletteItem } from "../partkeys";
  import { settings } from "../settings.svelte";
  import { hot, startDrag } from "../hotbar.svelte";

  let { editor }: { editor: Editor } = $props();

  let filter = $state("");

  const bench = $derived(editor.mode === "annotate" ? "annotate" : "draft");
  const all = $derived(paletteItems(bench));
  /** Shown by name first: the name says what a part is; the small picture is a reminder. */
  const groups = $derived.by(() => {
    const q = filter.trim().toLowerCase();
    const out = new Map<string, PaletteItem[]>();
    for (const s of all) {
      if (q && !`${s.name} ${s.group} ${s.key}`.toLowerCase().includes(q)) continue;
      out.set(s.group, [...(out.get(s.group) ?? []), s]);
    }
    return [...out];
  });
  /** The number key that picks each part (v0.6 E20), shown beside it. */
  const keys = $derived(partKeys(bench, settings.bar));

  function isActive(it: PaletteItem): boolean {
    if (it.tool) return editor.tool === it.tool;
    return editor.tool === "place" && editor.placeSymbol === it.symbol;
  }

  function pick(it: PaletteItem) {
    pickItem(editor, bench, it.key, { toggle: true });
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
        const first = groups[0]?.[1][0];
        if (first) pick(first);
      } else if (e.key === "Escape") {
        filter = "";
        e.currentTarget.blur();
      }
    }}
  />
  {#each groups as [group, symbols] (group)}
    <div class="title">{group}</div>
    {#each symbols as s (s.key)}
      <button
        class="sym"
        class:active={isActive(s)}
        title={s.tool ? `Draw: ${s.name}. Drag it onto the hotbar to give it a key` : `Place: ${s.name}. Or drag it onto the sheet, or onto the hotbar to give it a key`}
        draggable="true"
        ondragstart={(e) => startDrag(e, { bench, key: s.key, from: "list" })}
        ondragend={() => (hot.drag = null)}
        onclick={() => pick(s)}>
        <span class="icon">{#if s.icon}<Icon name={s.icon} size={16} />{:else}<SymbolIcon symbol={s.symbol!} size={18} />{/if}</span>
        <span class="name">{s.name}</span>
        {#if keys.includes(s.key)}<span class="key" title="Press {keys.indexOf(s.key) + 1} to pick it">{keys.indexOf(s.key) + 1}</span>{/if}
      </button>
    {/each}
  {/each}
  {#if !groups.length}<p class="none">No part matches “{filter}”.</p>{/if}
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
