<script lang="ts" module>
  export interface Quick {
    key: string;
    label: string;
    title: string;
    n: number;
  }
</script>

<script lang="ts">
  /**
   * A Design tab that's a grid (E705): its quick filters over it, the grid the whole width, and at its right
   * the picked row's panel, opened and shut by *Details*, its width kept on this machine. Equipment's and Parts'.
   */
  import { untrack, type Snippet } from "svelte";
  import { held, plainKey } from "../keys";

  let {
    store,
    tests,
    quick = $bindable([]),
    panel = $bindable(true),
    onclear,
    lead,
    tools,
    grid,
    side,
    wide = 380,
  }: { store: string; /** Its panel's width, till it's dragged. */ wide?: number; tests: Quick[]; quick?: string[]; panel?: boolean; onclear: () => void; /** At its bar's left, before its filters: a window's own tabs (v0.9 E876). */ lead?: Snippet; tools?: Snippet; grid: Snippet; side: Snippet } = $props();

  const KEY = `ferrule.gridShell.${untrack(() => store)}`;
  let w = $state(untrack(() => wide));
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    w = Math.max(300, Number(v.w) || wide);
    if (v.panel === false) panel = false;
  } catch {
    /* storage may be unavailable */
  }
  $effect(() => {
    const v = JSON.stringify({ w, panel });
    try {
      localStorage.setItem(KEY, v);
    } catch {
      /* storage may be unavailable */
    }
  });
  const flip = (k: string) => (quick = quick.includes(k) ? quick.filter((x) => x !== k) : [...quick, k]);
  let row: HTMLDivElement | undefined = $state();
  function dragEdge(e: PointerEvent) {
    e.preventDefault();
    const right = row?.getBoundingClientRect().right ?? 0;
    const move = (m: PointerEvent) => (w = Math.round(Math.min(720, Math.max(300, right - m.clientX))));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }
</script>

<!-- F4 opens and shuts *Details* wherever the keyboard is on the page (E766, ruled 30 Dec 2026, 15:57): Controller has no
     grid to take it. A grid that has it takes it first; a window over the page has its own. -->
<svelte:window
  onkeydown={(e) => {
    if (e.key !== "F4" || e.defaultPrevented || !plainKey(e) || held(e, "grid-range") || (e.target instanceof Element && e.target.closest('[role="dialog"]'))) return;
    e.preventDefault();
    panel = !panel;
  }}
/>
<div class="sheet">
  <div class="bar" role="group" aria-label="Show">
    {@render lead?.()}
    {#each tests as t (t.key)}
      <button class="pt-chip" class:on={quick.includes(t.key)} aria-pressed={quick.includes(t.key)} title={t.title} onclick={() => flip(t.key)}>{t.label} {t.n}</button>
    {/each}
    {#if quick.length}<button class="link" onclick={onclear} title="Every row again, the columns' own filters let go too">Clear filters</button>{/if}
    <span class="grow"></span>
    {@render tools?.()}
    <button class:active={panel} aria-pressed={panel} onclick={() => (panel = !panel)} title="The picked row's panel: what a cell can't hold (F4, or right-click)">Details</button>
  </div>
  <div class="body" bind:this={row}>
    {@render grid()}
    {#if panel}
      <div class="edge" role="separator" aria-orientation="vertical" aria-label="The panel's width" onpointerdown={dragEdge}></div>
      <div class="side" style:width="{w}px">{@render side()}</div>
    {/if}
  </div>
</div>

<style>
  .sheet {
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  .bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    padding: 8px 10px;
    border-bottom: 1px solid var(--line);
  }
  .grow {
    flex: 1;
  }
  .link {
    border: none;
    background: none;
    color: var(--accent);
    padding: 0 4px;
  }
  .body {
    flex: 1;
    display: flex;
    min-height: 0;
  }
  .body > :global(*:first-child) {
    flex: 1;
    min-width: 0;
  }
  .edge {
    flex: none;
    width: 5px;
    cursor: col-resize;
    border-left: 1px solid var(--line);
  }
  .edge:hover {
    background: var(--accent);
  }
  .side {
    flex: none;
    min-height: 0;
    overflow: hidden;
    max-width: 60%;
  }
  /* In a narrow tile beside a sheet (v0.9 E225): its panel under the grid, across. */
  @container (max-width: 760px) {
    .body {
      flex-direction: column;
    }
    .edge {
      display: none;
    }
    .side {
      flex: 1.2;
      width: auto !important;
      max-width: none;
      border-top: 1px solid var(--line);
    }
  }
  /* Its own *Show* list's holder, never a list opened by one of its buttons (+ Module's, 30 Dec 2026, 12:49). */
  .bar :global(span.menu) {
    position: relative;
  }
  .bar :global(.items) {
    position: absolute;
    right: 0;
    top: calc(100% + 4px);
    z-index: 20;
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 150px;
    padding: 8px 10px;
    background: var(--panel);
    border: 1px solid var(--line-strong);
    border-radius: 6px;
    box-shadow: 0 6px 16px var(--shadow);
    font-size: 13px;
  }
</style>
