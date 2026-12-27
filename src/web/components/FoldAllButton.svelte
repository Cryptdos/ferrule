<script lang="ts">
  /**
   * *Expand all* and *Collapse all* (v0.9 E582, E583, ruled 27 Dec 2026, 08:43; the text button of v0.9 E469, P24, before):
   * a small ⇕ icon button, the same in every list, grid and the property grid, its name on hover and for a screen reader,
   * *Expand all* where it opens the groups and *Collapse all* where it folds them, doing what each one's did.
   */
  import Icon from "./Icon.svelte";

  let { expands, disabled = false, onclick }: { expands: boolean; disabled?: boolean; onclick: () => void } = $props();
  const name = $derived(expands ? "Expand all" : "Collapse all");
</script>

<button class="foldall" type="button" {disabled} title={name} aria-label={name} {onclick}><Icon name="foldAll" size={14} /></button>

<style>
  .foldall {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 22px;
    height: 22px;
    padding: 0;
    border: 1px solid var(--line);
    border-radius: 4px;
    background: transparent;
    color: var(--ink);
    cursor: pointer;
  }
  .foldall:hover:not(:disabled) {
    background: var(--hover, rgba(127, 127, 127, 0.15));
  }
  .foldall:disabled {
    opacity: 0.45;
    cursor: default;
  }
</style>
