<script lang="ts">
  /**
   * A question with named answers, each its own change (v0.6 E4's colour
   * pop-up). Esc or × leaves everything as it was.
   */
  import type { Editor } from "../editor.svelte";

  let { editor }: { editor: Editor } = $props();
  const q = $derived(editor.ask!);

  function answer(run: () => void) {
    editor.ask = null;
    run();
  }
  function onKey(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.stopPropagation();
      editor.ask = null;
    }
  }
</script>

<svelte:window onkeydown={onKey} />
<div class="ask" role="dialog" aria-label="Question">
  <button class="x" title="Leave it as it was" onclick={() => (editor.ask = null)}>×</button>
  <p>{q.text}</p>
  <div class="answers">
    {#each q.answers as a, i (a.label)}
      <!-- The first answer bold (v0.6 E4), never blue: it can be any answer (v0.9 E304: blue keeps your work). -->
      <button class:lead={i === 0} onclick={() => answer(a.run)}>{a.label}</button>
    {/each}
  </div>
</div>

<style>
  .ask {
    position: fixed;
    left: 50%;
    top: 30%;
    transform: translate(-50%, -50%);
    width: 340px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    box-shadow: 0 4px 18px var(--shadow);
    padding: 12px 14px 10px;
    font-size: 13px;
    z-index: var(--z-ask); /* v0.9 E64 */
  }
  p {
    margin: 0 18px 10px 0;
  }
  .answers {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
  }
  .lead {
    font-weight: 600;
  }
  .x {
    position: absolute;
    right: 6px;
    top: 4px;
    border: none;
    background: none;
    font-size: 16px;
    cursor: pointer;
  }
</style>
