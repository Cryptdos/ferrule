<script lang="ts">
  /**
   * A Picked page's head (v0.9 E383: one for Equipment's and Parts'): how many are picked and which, then the page's own
   * buttons at its right.
   */
  import type { Snippet } from "svelte";

  let { count, noun, who, actions }: { count: number; noun: string; who: string; actions?: Snippet } = $props();
</script>

<div class="phead">
  <strong class="pt-tag">{count} {noun} picked</strong> <span class="who">{who}</span>
  <span class="grow"></span>
  {#if actions}{@render actions()}{/if}
</div>

<style>
  .phead {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .who {
    color: var(--text-2);
  }
  .grow {
    flex: 1;
  }
</style>
