<script lang="ts">
  /**
   * A few rows in another's list or window, on the grid (E817, ruled 30 Dec 2026, 21:18): as tall as they are, up to `most`,
   * its columns squeezed into the room there is, and no foot of keys: a right-click has them. What's pressed in it is the
   * grid's, never the page's under it.
   */
  import type { ComponentProps } from "svelte";
  import DataGrid from "./DataGrid.svelte";

  let { most = 460, ...rest }: ComponentProps<typeof DataGrid> & { most?: number } = $props();
  const lines = $derived(rest.groups.reduce((n, g) => n + (g.head ? 1 : 0) + (g.folded ? 0 : g.rows.length + (g.empty ? 1 : 0)), 0));
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="embed" style:height="{30 + Math.max(1, lines) * 26}px" style:max-height="{most}px" onkeydown={(e) => e.key !== "Escape" && e.stopPropagation()}>
  <DataGrid fitted {...rest} />
</div>

<style>
  .embed {
    display: flex;
    flex: none;
    overflow: hidden;
  }
  .embed :global(.foot) {
    display: none;
  }
</style>
