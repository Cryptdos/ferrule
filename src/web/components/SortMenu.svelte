<script lang="ts">
  /**
   * *Sort by* (v0.9 E297, given to Parts by v0.9 E367): a menu of a list's orders, the same choice picked again
   * reversing it. As the plant list's.
   */
  import { dismiss } from "../dismiss";

  let { options, sort, desc, onpick }: { options: readonly { key: string; label: string; hint: string }[]; sort: string; desc: boolean; onpick: (key: string) => void } = $props();
  let open = $state(false);
  const label = $derived(options.find((o) => o.key === sort)?.label ?? options[0]?.label ?? "");
</script>

<span class="sortby">
  <span class="k">Sort by</span>
  <span class="menu" use:dismiss={{ isOpen: () => open, close: () => (open = false) }}>
    <button class="small" aria-haspopup="menu" title="The list's order; the same again reverses it" onclick={() => (open = !open)}>{label}{desc ? " ↓" : ""} ▾</button>
    {#if open}
      <span class="items" role="menu">
        {#each options as o (o.key)}
          <button role="menuitemradio" aria-checked={sort === o.key} class:on={sort === o.key} title={o.hint} onclick={() => ((open = false), onpick(o.key))}>{o.label}{sort === o.key ? (desc ? " ↓" : " ↑") : ""}</button>
        {/each}
      </span>
    {/if}
  </span>
</span>

<style>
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
  .small {
    font-size: 12px;
    padding: 3px 8px;
    white-space: nowrap;
  }
  .items {
    position: absolute;
    right: 0;
    top: 100%;
    z-index: 20;
    display: flex;
    flex-direction: column;
    min-width: 140px;
    padding: 4px;
    border: 1px solid var(--line-strong);
    border-radius: 6px;
    background: var(--panel);
    box-shadow: 0 4px 16px var(--shadow);
  }
  .items button {
    border: none;
    background: none;
    text-align: left;
    padding: 4px 8px;
    border-radius: 4px;
  }
  .items button:hover {
    background: var(--hover);
  }
  .items button.on {
    color: var(--accent);
  }
</style>
