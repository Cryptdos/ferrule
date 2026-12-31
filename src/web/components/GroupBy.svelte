<script lang="ts">
  /** A grid's *Group by* and, grouped, its fold button (E761, E811): over Parts' grid and the Devices window's. */
  import type DataGrid from "./DataGrid.svelte";
  import FoldAllButton from "./FoldAllButton.svelte";

  let { grid, by }: { grid: ReturnType<typeof DataGrid> | undefined; by: { key: string; label: string }[] } = $props();
</script>

{#if grid?.groupedBy()}<FoldAllButton expands={grid.anyShut()} onclick={() => grid?.foldEvery(grid.anyShut())} />{/if}
<label class="by">Group by
  <select value={grid?.groupedBy() ?? ""} onchange={(e) => grid?.groupOn(e.currentTarget.value)}>
    {#each by as b (b.key)}<option value={b.key}>{b.label}</option>{/each}
  </select>
</label>

<style>
  .by {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--text-2);
  }
</style>
