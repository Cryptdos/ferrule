<script lang="ts" module>
  /** One item of a right-click menu (v0.9 E528, E557): its words, its key where one does it, and what it does. */
  export interface MenuItem {
    label: string;
    key?: string;
    run: () => void;
    /** Greyed, with why on hover. */
    off?: boolean;
    title?: string;
    /** A line over it, setting it off from the items before. */
    sep?: boolean;
  }
</script>

<script lang="ts">
  import { portal } from "../portal";
  import { dismiss } from "../dismiss";

  /**
   * A right-click menu (v0.9 E528's, the grids'; E557's, the property grids'): short, each item with its key, on the page's
   * body at the pointer and kept in the window; a click off it, `Esc` or an item closes it.
   */
  let { at, items, onclose }: { at: { x: number; y: number }; items: MenuItem[]; onclose: () => void } = $props();
  function run(m: MenuItem) {
    onclose();
    if (!m.off) m.run();
  }
</script>

<!-- Esc and a press off it closed by `dismiss`, as every menu of Ferrule's own: Esc taken by the menu alone, so the grid's
     copied cells and what's picked stay as they were. -->
<div class="cmenu" use:dismiss={{ isOpen: () => true, close: onclose }} use:portal style:left="{Math.max(4, Math.min(at.x, window.innerWidth - 250))}px" style:top="{Math.max(4, Math.min(at.y, window.innerHeight - 16 - items.length * 27))}px" role="menu">
  {#each items as m, k (k)}
    {#if m.sep && k}<hr />{/if}
    <button type="button" role="menuitem" disabled={m.off} title={m.title ?? ""} onclick={() => run(m)}><span>{m.label}</span>{#if m.key}<kbd>{m.key}</kbd>{/if}</button>
  {/each}
</div>
<div class="cveil" use:portal role="presentation" onpointerdown={onclose} oncontextmenu={(e) => (e.preventDefault(), onclose())}></div>

<style>
  .cveil {
    position: fixed;
    inset: 0;
    z-index: var(--z-popup);
  }
  .cmenu {
    position: fixed;
    z-index: calc(var(--z-popup) + 1);
    display: flex;
    flex-direction: column;
    min-width: 200px;
    max-width: 320px;
    padding: 4px 0;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 4px;
    box-shadow: 0 4px 14px var(--shadow);
  }
  .cmenu button {
    display: flex;
    justify-content: space-between;
    gap: 18px;
    border: none;
    background: none;
    border-radius: 0;
    text-align: left;
    padding: 4px 12px;
    font-size: 13px;
  }
  .cmenu button span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .cmenu button:hover:not(:disabled) {
    background: var(--picked);
  }
  .cmenu kbd {
    font-size: 11px;
    color: var(--text-3);
  }
  .cmenu hr {
    border: none;
    border-top: 1px solid var(--line);
    margin: 3px 0;
  }
</style>
