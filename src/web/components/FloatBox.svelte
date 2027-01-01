<script lang="ts">
  import { untrack, type Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import { floatSized, type FloatAt, type FloatEdge } from "../floatsize";
  import { keepPlace, placeOf } from "../places";

  /**
   * A floating, see-through box over the drawing (properties, simulation).
   * Drag it by its title bar, either side to make it wider or narrower (E769, 30 Dec 2026, 16:30), and its foot or a corner
   * of it to set its height (E881, 31 Dec 2026, 19:59): unset, it's as tall as what's in it. It stays as it was put for the
   * session (per `store` key), not after a reload (v0.5 A73).
   */
  let {
    title,
    store,
    top = 162,
    right = 12,
    width: given = 320,
    ask = 0,
    folded = false,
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
    /** Folded to its bar to start with, where it hasn't been opened or shut by hand (v0.9 E863). */
    folded?: boolean;
    onclose?: () => void;
    children: Snippet;
    actions?: Snippet;
  } = $props();

  const KEY = `box.${store}`;
  const saved = placeOf(KEY);
  let pos: { x: number; y: number } | null = $state(saved && saved.x !== undefined && saved.y !== undefined ? { x: saved.x, y: saved.y } : null);
  let min = $state(untrack(() => saved?.min ?? folded));
  let own: number | undefined = $state(saved?.w);
  const width = $derived(own ?? given);
  /** Its height set by hand; unset, as tall as what's in it. */
  let tall: number | undefined = $state(saved?.h);
  let sizing: { cx: number; cy: number; from: FloatAt; edge: FloatEdge } | null = null;
  let box: HTMLDivElement | undefined = $state();
  let drag: { cx: number; cy: number; x: number; y: number } | null = null;

  $effect(() => {
    if (ask) min = false;
  });

  function save() {
    keepPlace(KEY, { ...(pos ?? {}), ...(own !== undefined ? { w: own } : {}), ...(tall !== undefined ? { h: tall } : {}), min });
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
  const EDGES: { edge: FloatEdge; at: string; says: string }[] = [
    { edge: { left: true }, at: "left", says: "Drag to make it wider or narrower: double-click, its own width" },
    { edge: { right: true }, at: "right", says: "Drag to make it wider or narrower: double-click, its own width" },
    { edge: { foot: true }, at: "foot", says: "Drag to set its height: double-click, as tall as what's in it" },
    { edge: { left: true, foot: true }, at: "left foot", says: "Drag to size it: double-click, its own size" },
    { edge: { right: true, foot: true }, at: "right foot", says: "Drag to size it: double-click, its own size" },
  ];
  function sdown(e: PointerEvent, edge: FloatEdge) {
    if (!box) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    sizing = { cx: e.clientX, cy: e.clientY, from: { x: box.offsetLeft, y: box.offsetTop, w: box.offsetWidth, h: box.offsetHeight }, edge };
    // Held by its left from here, so the side not dragged stays where it is.
    if (edge.left || edge.right) pos = { x: box.offsetLeft, y: box.offsetTop };
  }
  function smove(e: PointerEvent) {
    const parent = box?.offsetParent as HTMLElement | null;
    if (!sizing || !parent) return;
    const { edge, from } = sizing;
    const to = floatSized(from, e.clientX - sizing.cx, e.clientY - sizing.cy, edge, { w: parent.clientWidth, h: parent.clientHeight });
    if (edge.left || edge.right) own = to.w;
    if (edge.left) pos = { x: to.x, y: from.y };
    if (edge.foot) tall = to.h;
  }
  function sup() {
    if (!sizing) return;
    sizing = null;
    save();
  }
  /** Its own size again, as far as the edge pressed twice sets it. */
  function back(edge: FloatEdge) {
    if (edge.left || edge.right) own = undefined;
    if (edge.foot) tall = undefined;
    save();
  }
  function up() {
    if (!drag) return;
    drag = null;
    save();
  }
</script>

<div
  class="float"
  class:tall={tall !== undefined && !min}
  bind:this={box}
  style:width="{width}px"
  style:height={tall !== undefined && !min ? `${tall}px` : undefined}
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
      <button class="icon pt-close" title="Close" onclick={onclose}><Icon name="close" size={12} /></button>
    {/if}
  </div>
  {#if !min}
    <div class="body">{@render children()}</div>
    {#each EDGES as s (s.at)}
      <div class="edge {s.at}" role="presentation" title={s.says} onpointerdown={(e) => sdown(e, s.edge)} onpointermove={smove} onpointerup={sup} ondblclick={() => back(s.edge)}></div>
    {/each}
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
  /* Over what's in it, a head kept in sight among it. */
  .edge {
    position: absolute;
    z-index: 3;
  }
  .edge.left,
  .edge.right {
    top: 28px;
    bottom: 8px;
    width: 8px;
    cursor: ew-resize;
  }
  .edge.left {
    left: -4px;
  }
  .edge.right {
    right: -4px;
  }
  .edge.foot {
    bottom: -4px;
    height: 8px;
    cursor: ns-resize;
  }
  .edge.foot:not(.left, .right) {
    left: 8px;
    right: 8px;
  }
  .edge.left.foot,
  .edge.right.foot {
    top: auto;
    width: 12px;
    height: 12px;
  }
  .edge.left.foot {
    cursor: nesw-resize;
  }
  .edge.right.foot {
    cursor: nwse-resize;
  }
  .body {
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    /* Never sideways (A61): what's in it wraps to the panel's width instead. */
    overflow-x: hidden;
    min-height: 0;
  }
  /* A height of its own: what's in it fills it, a property list to its foot. */
  .tall .body {
    flex: 1;
  }
  .tall .body :global(.props:has(> .pgrid)),
  .tall .body :global(.props:has(> .gagrid)),
  .tall .body :global(.pgrid),
  .tall .body :global(.gagrid) {
    flex: 1 1 auto;
    max-height: none;
  }
</style>
