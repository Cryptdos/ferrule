<script lang="ts">
  /**
   * *Sort by* (v0.9 E297, given to Parts by v0.9 E367): a menu of a list's orders, the same choice picked again
   * reversing it. Every Design list's (v0.9 E383), looking as the plant list's own did.
   */
  import { dismiss } from "../dismiss";

  /**
   * `reverses`: the same picked again reverses it; To draw's orders don't (v0.9 E533), so none is shown reversed. `word`
   * is what it's called, *Sort by*, or *Group by* in To draw (v0.9 E567), and `tip` its button's hover.
   */
  let { options, sort, desc, onpick, reverses = true, word = "Sort by", tip }: { options: readonly { key: string; label: string; hint: string }[]; sort: string; desc: boolean; onpick: (key: string) => void; reverses?: boolean; word?: string; tip?: string } = $props();
  let open = $state(false);
  const label = $derived(options.find((o) => o.key === sort)?.label ?? options[0]?.label ?? "");
</script>

<span class="sortby">
  <span class="k">{word}</span>
  <span class="menu" use:dismiss={{ isOpen: () => open, close: () => (open = false) }}>
    <button aria-haspopup="menu" title={tip ?? (reverses ? "The list's order; the same again reverses it" : "The list's order")} onclick={() => (open = !open)}>{label}{desc ? " ↓" : ""} ▾</button>
    {#if open}
      <span class="items" role="menu">
        {#each options as o (o.key)}
          <button role="menuitemradio" aria-checked={sort === o.key} class:on={sort === o.key} title={o.hint} onclick={() => ((open = false), onpick(o.key))}>{o.label}{sort === o.key && reverses ? (desc ? " ↓" : " ↑") : ""}</button>
        {/each}
      </span>
    {/if}
  </span>
</span>

<style>
  /* As the plant list's own menu was (v0.9 E383: one list, so one *Sort by*). */
  .sortby {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .k {
    font-size: 12px;
    color: var(--text-2);
  }
  .menu {
    position: relative;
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
  .items button.on {
    color: var(--accent);
  }
</style>
