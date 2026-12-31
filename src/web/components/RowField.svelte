<script lang="ts">
  /** *Characters and fields*' box (`FieldInput`) in a property list's row, held there as the list's own are: plain until it's hovered or typed in. */
  import type { ComponentProps } from "svelte";
  import FieldInput from "./FieldInput.svelte";

  let props: ComponentProps<typeof FieldInput> = $props();
</script>

<span class="hed"><FieldInput {...props} /></span>

<style>
  /* The box, and under it what its fields show (FieldInput's *Shows:*), so neither squeezes the other. */
  .hed {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }
  .hed :global(.field) {
    min-width: 0;
  }
  .hed :global(.field input),
  .hed :global(.field textarea) {
    padding: 0 4px;
    font-size: 12px;
    border-color: transparent;
    background: transparent;
  }
  .hed :global(.field input) {
    height: 22px;
  }
  .hed :global(.field textarea) {
    padding: 2px 4px;
  }
  :global(.row:hover) .hed :global(.field input),
  :global(.row:hover) .hed :global(.field textarea) {
    border-color: var(--line-strong);
  }
  .hed :global(.field input:focus),
  .hed :global(.field textarea:focus) {
    border-color: var(--accent);
    background: var(--field);
  }
  .hed :global(.chars) {
    padding: 2px;
  }
</style>
