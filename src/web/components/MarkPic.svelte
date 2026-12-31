<script lang="ts">
  /** A mark's picture beside its words in a drop-down, by those words: one of the list's, or letters of its own. */
  import { PLANT_MARKS } from "../../core/model";
  import MarkTile from "./MarkTile.svelte";

  let { says }: { says: string } = $props();
  const mark = $derived(PLANT_MARKS.find((m) => m.value !== "other" && m.label === says)?.value ?? "other");
</script>

{#if says}<span class="mk"><MarkTile {mark} letters={mark === "other" ? says : ""} size={18} /></span>{/if}

<style>
  .mk {
    display: inline-flex;
    flex: none;
    width: 18px;
    margin: 0 4px 0 2px;
  }
</style>
