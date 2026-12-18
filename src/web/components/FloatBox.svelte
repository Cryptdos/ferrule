<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import { keepPlace, placeOf } from "../places";

  /**
   * A floating, see-through box over the drawing (properties, simulation).
   * Drag it by its title bar; it stays where it was put for the session
   * (per `store` key), not after a reload (v0.5 A73).
   */
  let {
    title,
    store,
    top = 162,
    right = 12,
    width = 320,
    ask = 0,
    onclose,
    children,
    actions,
  }: {
    title: string;
    store: string;
    top?: number;
    right?: number;
    width?: number;
    /** Counted up to open it out where it's folded away (v0.9 E97). */
    ask?: number;
    onclose?: () => void;
    children: Snippet;
    actions?: Snippet;
  } = $props();

  const KEY = `box.${store}`;
  const saved = placeOf(KEY);
  let pos: { x: number; y: number } | null = $state(saved && saved.x !== undefined && saved.y !== undefined ? { x: saved.x, y: saved.y } : null);
  let min = $state(!!saved?.min);
  let box: HTMLDivElement | undefined = $state();
  let drag: { cx: number; cy: number; x: number; y: number } | null = null;

  $effect(() => {
    if (ask) min = false;
  });

  function save() {
    keepPlace(KEY, { ...(pos ?? {}), min });
  }

  function clamp(p: { x: number; y: number }): { x: number; y: number } {
    const parent = box?.offsetParent as HTMLElement | null;
    if (!parent || !box) return p;
    return {
      x: Math.max(0, Math.min(parent.clientWidth - box.offsetWidth, p.x)),
      y: Math.max(0, Math.min(parent.clientHeight - 36, p.y)),
    };
  }

  // Keep it on screen when the window shrinks.
  $effect(() => {
    const parent = box?.offsetParent as HTMLElement | null;
    if (!parent) return;
    const ro = new ResizeObserver(() => {
      if (pos) pos = clamp(pos);
    });
    ro.observe(parent);
    return () => ro.disconnect();
  });

  /** The last press on the bar, to tell a double-click ourselves: the browser's can be lost to the drag. */
  let lastDown = { t: 0, x: 0, y: 0 };
  function toggleMin() {
    min = !min;
    save();
  }
  function down(e: PointerEvent) {
    if ((e.target as HTMLElement).closest("button") || !box) return;
    e.preventDefault();
    const now = performance.now();
    const twice = now - lastDown.t < 450 && Math.abs(e.clientX - lastDown.x) < 6 && Math.abs(e.clientY - lastDown.y) < 6;
    lastDown = twice ? { t: 0, x: 0, y: 0 } : { t: now, x: e.clientX, y: e.clientY };
    // A double-click on the bar folds the box away, and brings it back.
    if (twice) {
      toggleMin();
      return;
    }
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag = { cx: e.clientX, cy: e.clientY, x: box.offsetLeft, y: box.offsetTop };
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    pos = clamp({ x: drag.x + e.clientX - drag.cx, y: drag.y + e.clientY - drag.cy });
  }
  function up() {
    if (!drag) return;
    drag = null;
    save();
  }
</script>

<div
  class="float"
  bind:this={box}
  style:width="{width}px"
  style:left={pos ? `${pos.x}px` : undefined}
  style:right={pos ? undefined : `${right}px`}
  style:top="{pos ? pos.y : top}px"
  style:max-height="calc(100% - {(pos ? pos.y : top) + 10}px)"
>
  <div class="bar" role="toolbar" tabindex="-1" aria-label={title} onpointerdown={down} onpointermove={move} onpointerup={up}>
    <span class="title">{title}</span>
    {@render actions?.()}
    <!-- – folds it away, ⌄ opens it again; close is red (after v0.6). -->
    <button class="icon" title={min ? "Open it again" : "Fold away"} onclick={toggleMin}>
      <Icon name={min ? "down" : "minimise"} size={14} />
    </button>
    {#if onclose}
      <button class="icon close" title="Close" onclick={onclose}><Icon name="close" size={12} /></button>
    {/if}
  </div>
  {#if !min}
    <div class="body">{@render children()}</div>
  {/if}
</div>

<style>
  .float {
    position: absolute;
    z-index: 20;
    display: flex;
    flex-direction: column;
    background: var(--panel);
    backdrop-filter: blur(6px);
    border: 1px solid var(--line);
    border-radius: 6px;
    box-shadow: 0 4px 16px var(--shadow);
    min-height: 0;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 4px 4px 4px 10px;
    border-bottom: 1px solid var(--line);
    cursor: grab;
    user-select: none;
    flex: none;
  }
  .bar:active {
    cursor: grabbing;
  }
  .title {
    flex: 1;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-2);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  button.icon {
    border: none;
    background: none;
    padding: 3px;
    color: var(--text-2);
    border-radius: 3px;
  }
  button.icon:hover {
    background: var(--hover);
  }
  /* Close: a white cross in a red circle, easy to find in either theme (after v0.6). */
  button.icon.close {
    margin-left: 4px;
    padding: 3px;
    border-radius: 50%;
    background: var(--error);
    color: var(--on-accent);
  }
  button.icon.close:hover {
    background: var(--error);
  }
  .body {
    overflow-y: auto;
    /* Never sideways (A61): what's in it wraps to the panel's width instead. */
    overflow-x: hidden;
    min-height: 0;
  }
</style>
