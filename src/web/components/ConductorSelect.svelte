<script lang="ts">
  /**
   * A supply's conductor picked for a block, a rail or a lamp's test feed (v0.8 E348): Ferrule's own list, each conductor
   * by its name with its colour's swatch, grouped by supply, so the colour is seen where it's picked. `top` are the
   * choices before the supplies (*None (local…)*, *Earth (E)*, *Wired*).
   */
  import type { Project } from "../../core/model";
  import { conductorLabel, supplyTree } from "../../core/ops";
  import { dismiss } from "../dismiss";
  import { popAt } from "../popat";
  import { portal } from "../portal";
  import Swatch from "./Swatch.svelte";

  let {
    project,
    value,
    onchange,
    top = [],
    prefix = "",
    title,
  }: { project: Project; value: string; onchange: (v: string) => void; top?: { value: string; label: string; colour?: string }[]; prefix?: string; title?: string } = $props();

  let open = $state(false);
  let box: HTMLElement | undefined = $state();
  let list: HTMLElement | undefined = $state();
  const groups = $derived(
    project.supplies.map((s) => ({ s, items: supplyTree(project, s.id).map(({ d }) => ({ value: d.id, label: `${conductorLabel(project, d)}${d.tag !== undefined ? ` ${d.tag}` : ""}`, colour: d.colour })) })),
  );
  const every = $derived([...top, ...groups.flatMap((g) => g.items)]);
  const now = $derived(every.find((x) => x.value === value));
  function pick(v: string) {
    open = false;
    if (v !== value) onchange(v);
  }
</script>

<span class="pick" use:dismiss={{ isOpen: () => open, close: () => (open = false), also: () => [list] }}>
  <button type="button" class="box" bind:this={box} {title} aria-haspopup="listbox" aria-expanded={open} onclick={() => (open = !open)}>
    <Swatch code={now?.colour} /><span class="txt">{now ? now.label : value === "~" ? "Mixed" : "None"}</span><span class="caret">▾</span>
  </button>
  {#if open}
    <ul class="list" role="listbox" style={popAt(box)} use:portal bind:this={list}>
      {#each top as t (t.value)}
        <li><button type="button" role="option" aria-selected={value === t.value} class:on={value === t.value} onclick={() => pick(t.value)}><Swatch code={t.colour} /><span>{t.label}</span></button></li>
      {/each}
      {#each groups as g (g.s.id)}
        <li class="group">{prefix}{g.s.name}</li>
        {#each g.items as it (it.value)}
          <li><button type="button" role="option" aria-selected={value === it.value} class:on={value === it.value} onclick={() => pick(it.value)}><Swatch code={it.colour} /><span>{it.label}</span></button></li>
        {/each}
      {/each}
    </ul>
  {/if}
</span>

<style>
  .pick {
    position: relative;
    display: block;
    min-width: 0;
  }
  .box {
    display: flex;
    align-items: center;
    gap: 6px;
    width: 100%;
    text-align: left;
  }
  .txt {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .caret {
    font-size: 10px;
    color: var(--text-3);
  }
  .list {
    z-index: var(--z-popup); /* over every window (v0.9 E64) */
    overflow: auto;
    margin: 2px 0 0;
    padding: 4px;
    list-style: none;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    box-shadow: 0 6px 16px var(--shadow);
  }
  .group {
    padding: 6px 8px 2px;
    font-size: 11px;
    font-weight: 600;
    color: var(--text-2);
  }
  .list button {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 3px 8px 3px 14px;
    border: none;
    background: none;
    text-align: left;
    white-space: nowrap;
  }
  .list button:hover {
    background: var(--hover);
  }
  .list button.on {
    background: var(--picked);
    color: var(--accent);
  }
</style>
