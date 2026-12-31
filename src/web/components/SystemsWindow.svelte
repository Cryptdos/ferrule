<script lang="ts">
  /**
   * The project's systems, in the designer's own order (safety first, then powered plant…): each renamed once for all its
   * plant, dragged or moved with the arrows, or taken off. The order's the one they come in everywhere: the grid sorted
   * by *System*, To draw, the schedules and *Suggest*. Each change is made as it's done, one undo each. A system's made by
   * typing its name in a cell, and goes with its last plant, so there's none to add here.
   */
  import { onMount } from "svelte";
  import { deleteSystem, orderSystems, renameSystem } from "../../core/design";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";

  let { editor, at = "", onclose }: { editor: Editor; /** The one it's opened from: its name ready to type over. */ at?: string; onclose: () => void } = $props();
  const list = $derived(editor.project.systems ?? []);
  const count = (s: string) => editor.project.plant.filter((p) => !p.module && p.system === s).length;
  let from: number | null = $state(null);
  let over: number | null = $state(null);
  /** A name typed that another has: whether to put the two together is asked, in its place. */
  let same: { was: string; to: string; box: HTMLInputElement } | null = $state(null);
  let ol: HTMLOListElement | undefined = $state();
  onMount(() => {
    const box = ol?.querySelectorAll<HTMLInputElement>("input.name")[Math.max(0, list.indexOf(at))];
    box?.focus();
    box?.select();
  });
  function rename(was: string, box: HTMLInputElement) {
    const to = box.value.trim();
    if (!to) return void (box.value = was);
    if (to === was) return;
    const other = list.find((s) => s !== was && s.toLowerCase() === to.toLowerCase());
    if (other) return void (same = { was, to: other, box });
    same = null;
    const n = count(was);
    if (editor.apply((p) => renameSystem(p, was, to))) editor.flash(`${was} is ${to}, on its ${n} plant`);
  }
  function together() {
    const s = same;
    same = null;
    if (s) editor.apply((p) => renameSystem(p, s.was, s.to, true));
  }
  function move(a: number, b: number) {
    if (b < 0 || b >= list.length || a === b) return;
    const l = [...list];
    const [x] = l.splice(a, 1);
    l.splice(b, 0, x!);
    editor.apply((p) => orderSystems(p, l));
  }
</script>

<Modal title="Systems" store="systems" width={480} {onclose}>
  <div class="so">
    <p class="hint">Rename one and all its plant follow. Drag them into the order you want on the drawing: To draw, the schedules, Suggest and sorting by System follow it.</p>
    <ol bind:this={ol}>
      {#each list as s, i (s)}
        <li class:over={over === i && from !== null && from !== i} class:lifted={from === i} ondragover={(e) => (e.preventDefault(), (over = i))} ondrop={(e) => (e.preventDefault(), from !== null && move(from, i), (from = over = null))}>
          <span class="grip" draggable="true" role="presentation" ondragstart={(e) => ((from = i), e.dataTransfer?.setData("text/plain", s))} ondragend={() => (from = over = null)} title="Drag it to its place">⠿</span>
          <input class="name" value={s} aria-label="{s}: its name" onkeydown={(e) => e.key === "Enter" && e.currentTarget.blur()} onchange={(e) => rename(s, e.currentTarget)} />
          <span class="hint">{count(s)} plant</span>
          <button class="small" disabled={i === 0} onclick={() => move(i, i - 1)} aria-label="Move {s} up" title="Up">↑</button>
          <button class="small" disabled={i === list.length - 1} onclick={() => move(i, i + 1)} aria-label="Move {s} down" title="Down">↓</button>
          <button class="small x" onclick={() => editor.apply((p) => deleteSystem(p, s))} aria-label="Take {s} off" title="Take it off: its {count(s)} plant are left with no system">✕</button>
        </li>
        {#if same?.was === s}
          <li class="ask"><span>There's a {same.to} already. Put these {count(s)} plant in it?</span><button class="small" onclick={together}>Put them together</button><button class="small" onclick={() => { if (same) same.box.value = s; same = null; }}>Cancel</button></li>
        {/if}
      {:else}<li class="hint">No systems yet: type one in the System column.</li>{/each}
    </ol>
    <div class="foot"><button disabled={list.length < 2} onclick={() => editor.apply((p) => orderSystems(p, p.systems ?? [], true))} title="The grid's rows put in the systems' order, each system's plant as they are">Put the rows in this order</button></div>
  </div>
</Modal>

<style>
  .so {
    display: flex;
    flex-direction: column;
    gap: 10px;
    font-size: 13px;
  }
  .hint {
    margin: 0;
    font-size: 12px;
    color: var(--text-3);
    white-space: nowrap;
  }
  p.hint {
    white-space: normal;
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
    border: 1px solid var(--line);
    border-radius: 4px;
    max-height: 50vh;
    overflow: auto;
  }
  li {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 3px 8px;
    border-bottom: 1px solid var(--line);
  }
  li:last-child {
    border-bottom: none;
  }
  li.over {
    box-shadow: inset 0 2px 0 var(--accent);
  }
  li.lifted {
    opacity: 0.5;
  }
  .ask {
    background: var(--raised);
    font-size: 12px;
  }
  .ask span {
    flex: 1;
  }
  .grip {
    color: var(--text-3);
    cursor: grab;
  }
  .name {
    flex: 1;
    min-width: 0;
    border-color: transparent;
    background: transparent;
  }
  li:hover .name {
    border-color: var(--line-strong);
  }
  .name:focus {
    background: var(--field);
  }
  .x {
    color: var(--error);
  }
  .foot {
    display: flex;
    justify-content: flex-end;
  }
</style>
