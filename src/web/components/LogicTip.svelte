<script lang="ts">
  /** What a block is, on a card by it (v0.9 E863, ruled 31 Dec 2026, 19:00: "a custom hover pop up for much easier reading"). */
  import type { LogicCard } from "../logiccards";
  import { portal } from "../portal";
  let { card, at }: { card: LogicCard; at: DOMRect } = $props();
  /** Under the block, or over it where there's no room; kept in the window. */
  function placed(node: HTMLElement, r: DOMRect) {
    const put = (a: DOMRect) => {
      const b = node.getBoundingClientRect();
      const up = a.bottom + b.height + 12 > window.innerHeight;
      node.style.left = `${Math.max(6, Math.min(a.left, window.innerWidth - b.width - 6))}px`;
      node.style.top = `${up ? a.top - b.height - 6 : a.bottom + 6}px`;
    };
    put(r);
    return { update: put };
  }
</script>

<div class="card" role="tooltip" use:portal use:placed={at}>
  <p class="name">{card.name}{#if card.not}<i>{card.not}</i>{:else if card.state}{" "}{/if}{card.state ?? ""}</p>
  {#each card.lines as l (l)}<p>{l}</p>{/each}
  {#if card.by}<p class="by"><span>In this line</span> {card.by}</p>{/if}
  {#if card.now}<p class="by"><span>Now</span> {card.now}</p>{/if}
</div>

<style>
  .card { position: fixed; z-index: calc(var(--z-popup) + 2); max-width: 320px; padding: 8px 11px; background: var(--panel); border: 1px solid var(--line-strong); border-radius: 6px; box-shadow: 0 6px 18px var(--shadow); font-size: 12.5px; line-height: 1.45; color: var(--text-2); pointer-events: none; }
  p { margin: 0; }
  .name { font-size: 13.5px; font-weight: 600; color: var(--text); }
  .name i { margin: 0 4px; font-style: normal; font-weight: 700; color: var(--error); }
  .by { margin-top: 4px; padding-top: 4px; border-top: 1px solid var(--line); color: var(--text); }
  .by span { color: var(--text-3); }
</style>
