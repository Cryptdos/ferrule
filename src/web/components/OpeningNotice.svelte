<script lang="ts">
  /** *Opening CP-02…* over everything (v0.9 E210). Nothing on it moves or counts, as it would stick; there's no Cancel. */
  import { opening } from "../opening.svelte";
</script>

{#if opening.text}
  <div class="cover"><p role="alert" aria-busy="true">{opening.text}</p></div>
{/if}

<style>
  .cover {
    position: fixed;
    inset: 0;
    z-index: var(--z-ask); /* over everything (v0.9 E64) */
    display: flex;
    align-items: center;
    justify-content: center;
    background: color-mix(in srgb, var(--panel) 60%, transparent);
    cursor: wait;
  }
  p {
    margin: 0;
    max-width: 70vw;
    padding: 20px 34px;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--panel);
    color: var(--text);
    box-shadow: 0 6px 28px var(--shadow);
    font-size: 18px;
    overflow-wrap: anywhere;
  }
</style>
