<script lang="ts">
  /**
   * A picked point's settings, in a panel at the right, over the page (v0.8 E321, R49): its boxes one under another.
   * It's there only while a point is open; the page under it keeps its width. It starts under the page's heading and
   * stands on the page's foot, so nothing under the page is covered (E289's bottom bar among it). ✕ or Esc closes it
   * (Esc in EditorView, as before); another point picked changes it. The same panel in Equipment and in Controller.
   */
  import type { Snippet } from "svelte";

  let { title, hint = "", top = 0, onclose, children }: { title: string; hint?: string; top?: number; onclose: () => void; children: Snippet } = $props();
</script>

<div class="ppanel" role="region" aria-label="Point" style:top="{top}px">
  <div class="ptitle">
    <strong>{title}</strong>
    <span class="grow"></span>
    <button class="x" title="Close (Esc)" onclick={onclose}>✕</button>
  </div>
  {#if hint}<p class="phint">{hint}</p>{/if}
  <div class="pbody">{@render children()}</div>
</div>

<style>
  .ppanel {
    position: absolute;
    right: 0;
    bottom: 0;
    width: min(400px, 90%);
    z-index: 5;
    display: flex;
    flex-direction: column;
    min-height: 0;
    background: var(--panel);
    border-left: 2px solid var(--accent);
    box-shadow: -6px 0 16px var(--shadow);
  }
  .ptitle {
    display: flex;
    align-items: baseline;
    gap: 8px;
    padding: 10px 12px 2px;
  }
  .phint {
    margin: 0;
    padding: 0 12px 4px;
    font-size: 12px;
    color: var(--text-3);
  }
  .pbody {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding: 6px 12px 12px;
  }
  .grow {
    flex: 1;
  }
  .x {
    border: none;
    background: none;
    color: var(--text-2);
    cursor: pointer;
  }
</style>
