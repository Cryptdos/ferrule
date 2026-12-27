<script lang="ts">
  /**
   * *Expand all* and *Collapse all* (v0.9 E582, E583, ruled 27 Dec 2026, 08:43; the text button of v0.9 E469, P24, before):
   * a small icon button, the same in every list, grid and the property grid, its name on hover and for a screen reader,
   * *Expand all* where it opens the groups and *Collapse all* where it folds them, doing what each one's did. Its drawing
   * says which (10:26): two chevrons pointing apart to expand, together to collapse. An ordinary button, as *Type ▾* beside it
   * in To draw is, square at a button's height.
   */
  import Icon from "./Icon.svelte";

  /** `compact`: at the property grid's head, as tall as its *☰* and *A↓* (24 px; a button's 26 elsewhere). */
  let { expands, disabled = false, onclick, compact = false }: { expands: boolean; disabled?: boolean; onclick: () => void; compact?: boolean } = $props();
  const name = $derived(expands ? "Expand all" : "Collapse all");
</script>

<button class="foldall" class:compact type="button" {disabled} title={name} aria-label={name} {onclick}><Icon name={expands ? "foldAll" : "foldIn"} size={16} /></button>

<style>
  /* The app's own button (style.css): its border, background and hover; square, its icon filling a line's height. */
  .foldall {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    padding: 4px;
  }
  .foldall.compact {
    padding: 3px;
    border-radius: 3px;
  }
</style>
