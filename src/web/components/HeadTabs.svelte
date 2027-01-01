<script lang="ts">
  /**
   * What one thing has several of, as tabs over the picked one's settings: a plant's points, a supply's conductors (v0.9 E868,
   * ruled 31 Dec 2026, 20:43: "Can we use this same header layout from Points for separate conductors on a supply?"). Its name
   * each, dashed after them those it could have, then one more, and at the end the bin for the picked one. One that's made from
   * the picked one has its + straight after it, where the new one goes (20:58).
   */
  import Icon from "./Icon.svelte";

  interface Act {
    title: string;
    run: () => void;
  }
  let {
    tabs,
    on,
    label,
    onpick,
    could = [],
    add,
    next,
    del,
  }: {
    tabs: { key: string; name: string; title?: string }[];
    on: string | undefined;
    label: string;
    onpick: (key: string) => void;
    /** What it could have and doesn't yet: pressed, it has it. */
    could?: (Act & { name: string })[];
    add?: Act & { name: string };
    /** One made from the picked one: its + straight after it. */
    next?: Act;
    /** The picked one taken off: none where it can't be. */
    del?: Act;
  } = $props();
</script>

<div class="ptabs">
  <!-- More than a line's worth go onto another, the bin staying at the end of the first. -->
  <div class="all" role="tablist" aria-label={label}>
    {#each tabs as t (t.key)}
      <button role="tab" aria-selected={t.key === on} class:on={t.key === on} title={t.title} onclick={() => onpick(t.key)}>{t.name}</button>
      {#if next && t.key === on}<button class="next" title={next.title} aria-label={next.title} onclick={next.run}>+</button>{/if}
    {/each}
    {#each could as c (c.name)}<button class="add off" title={c.title} onclick={c.run}>+ {c.name}</button>{/each}
    {#if add}<button class="add" onclick={add.run} title={add.title}>{add.name}</button>{/if}
  </div>
  {#if del}<button class="del" onclick={del.run} title={del.title} aria-label={del.title}><Icon name="trash" size={14} /></button>{/if}
</div>

<style>
  .ptabs {
    display: flex;
    align-items: flex-start;
    padding: 4px 6px 0;
    border-bottom: 1px solid var(--line-strong);
    background: var(--raised);
  }
  .all {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
  }
  button {
    height: 28px;
    padding: 0 10px;
    border: none;
    border-bottom: 2px solid transparent;
    border-radius: 0;
    background: none;
    color: var(--text-2);
    font-size: 12.5px;
  }
  /* The picked one and those that add keep their colour under the pointer (v0.9 E888: the picked one went white, its line grey). */
  button:hover:not(.on, .add, .next) {
    color: var(--text);
  }
  .on,
  .on:hover:not(:disabled) {
    color: var(--accent);
    font-weight: 600;
    border-bottom-color: var(--accent);
  }
  .add {
    color: var(--accent);
  }
  /* Under the picked one's own line, so it reads as part of it. */
  .next,
  .next:hover:not(:disabled) {
    margin-left: -4px;
    padding: 0 8px 0 2px;
    color: var(--accent);
    border-bottom-color: var(--accent);
    font-size: 16px;
    line-height: 1;
  }
  .off {
    border: 1px dashed var(--line-strong);
    border-radius: 10px;
    height: 20px;
    margin: 0 3px 5px;
    padding: 0 8px;
    font-size: 12px;
  }
  .del {
    color: var(--text-3);
    padding: 0 6px;
  }
  .del:hover {
    color: var(--error);
  }
</style>
