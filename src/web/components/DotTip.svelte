<script lang="ts">
  /** The list a dot opens as it's hovered (ruled 30 Dec 2026, 13:27): one for the page, under the dot, kept in the window. */
  import { dotTip } from "../dottip.svelte";
  import { portal } from "../portal";

  function placed(node: HTMLElement, at: { x: number; y: number; h: number }) {
    const put = (a: typeof at) => {
      const r = node.getBoundingClientRect();
      const up = a.y + r.height + 10 > window.innerHeight && a.y - a.h - r.height > 0;
      node.style.left = `${Math.max(6, Math.min(a.x - 14, window.innerWidth - r.width - 6))}px`;
      node.style.top = `${up ? a.y - a.h - r.height - 4 : a.y + 4}px`;
    };
    put(at);
    return { update: put };
  }
</script>

<svelte:window onpointerdown={(e) => dotTip.at && !(e.target as HTMLElement).closest(".dottip") && dotTip.shut()} onkeydown={(e) => e.key === "Escape" && dotTip.shut()} />
{#if dotTip.at}
  <div class="dottip" role="tooltip" use:portal use:placed={dotTip.at} onpointerenter={() => dotTip.stay()} onpointerleave={() => dotTip.leave()}>
    {#each dotTip.lines as l, i (i)}
      <div class="ln" class:head={l.head}>
        {#if !l.head}<span class="d" class:err={l.level === "error"}></span>{/if}
        <span class="t">{l.text}</span>
        {#if l.go}<button type="button" class="go" title="Go to it" aria-label="Go to it" onclick={l.go}>↗</button>{/if}
      </div>
    {/each}
  </div>
{/if}

<style>
  .dottip {
    position: fixed;
    z-index: calc(var(--z-popup) + 2);
    max-width: min(460px, 90vw);
    max-height: 50vh;
    overflow: auto;
    padding: 4px 0;
    background: var(--panel);
    border: 1px solid var(--line-strong);
    border-radius: 5px;
    box-shadow: 0 6px 18px var(--shadow);
    font-size: 12.5px;
    color: var(--text);
  }
  .ln {
    display: flex;
    align-items: baseline;
    gap: 8px;
    padding: 4px 8px 4px 10px;
  }
  .ln.head {
    font-weight: 600;
  }
  .ln:not(.head):has(.go):hover {
    background: var(--hover);
  }
  .d {
    flex: none;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--warn);
  }
  .d.err {
    background: var(--error);
  }
  .t {
    flex: 1;
    white-space: normal;
  }
  .go {
    flex: none;
    height: 20px;
    padding: 0 5px;
    border: 0;
    background: none;
    color: var(--accent);
  }
</style>
