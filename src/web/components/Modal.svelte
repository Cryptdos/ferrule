<script lang="ts" module>
  import { Z, raiseHeight } from "../layers";
  /** Windows stack in the order they were last clicked, in their band of heights (v0.9 E64: never past it). */
  let topZ: number = Z.window;
  /** How many are open: a new one opens a little down and right of the last, so none hides another. */
  let openCount = 0;
  /** Open windows, to close the topmost with Esc wherever the focus is. */
  const stack = new Set<{ z: () => number; setZ: (z: number) => void; close: () => void; away?: () => boolean }>();
  /** Bring a window to the front (v0.9 E64): one over the highest, the rest renumbered into the band where it would pass it. */
  function raiseOne(me: { z: () => number; setZ: (z: number) => void }): void {
    const all = [...stack];
    const r = raiseHeight(me.z(), all.map((w) => w.z()), topZ);
    if (r.renumbered) all.forEach((w, i) => w.setZ(r.renumbered![i]!));
    me.setZ(r.z);
    topZ = r.top;
  }
  /** Where the next window to float should appear (a tile's window dragged out of its tile). */
  let nextAt: { x: number; y: number } | null = null;
  export function floatNextAt(x: number, y: number): void {
    nextAt = { x, y };
  }
  /**
   * A drag handed over from a tile's bar (v0.6 E37): the window pulled out
   * of its tile carries on being dragged, from where the pointer is, until
   * it's let go. `cancel` puts it back in its tile (Esc).
   */
  let handed: { name: string; cx: number; cy: number; cancel: () => void } | null = null;
  export function handDrag(d: { name: string; cx: number; cy: number; cancel: () => void }): void {
    handed = d;
  }
  /** Where windows open (30 Dec 2026, 18:53): clear under the bars, so the button that opened one is there to shut it. */
  const underBars = () => Math.round(document.querySelector("[data-bars]")?.getBoundingClientRect().bottom ?? 82) + 8;
  /** Close the window on top (the one clicked last). False if none is open. */
  export function closeTopmost(): boolean {
    let top: { z: () => number; close: () => void } | null = null;
    // A window folded away for a while (v0.8 E280) isn't on top: Esc cancels what it's away for, not the window.
    for (const w of stack) if (!w.away?.() && (!top || w.z() > top.z())) top = w;
    top?.close();
    return !!top;
  }
</script>

<script lang="ts">
  import { getContext, setContext, type Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import { docking, isDockable } from "../docking.svelte";
  import { targetAt } from "../tiles";
  import { FOLD } from "../windowfold";
  import { keepPlace, placeOf } from "../places";
  import { EDGES, type Edge, sizedBy } from "../sizing";

  /**
   * A floating window (design-v0.2 §10): a title bar with minimise and close,
   * in the interface's greys. It can be dragged by its title bar, doesn't
   * block the drawing behind it, and stays where it was put for the session
   * (per `store`, the title by default), not after a reload (v0.5 A73). Esc
   * closes it while it has the focus. It's sized by dragging its edges and
   * corners (v0.9 E71), and keeps that size as it keeps its place; in a tile,
   * its tile sizes it.
   */
  let {
    title,
    onclose,
    wide = false,
    width,
    vw,
    store,
    away = false,
    vh,
    pad,
    fill = false,
    children,
  }: {
    title: string;
    onclose: () => void;
    wide?: boolean;
    width?: number;
    vw?: number;
    vh?: number;
    store?: string;
    away?: boolean;
    /** Its body's padding where it isn't every window's (the Terminals window's, v0.9 E563: its foot tight to its bottom). */
    pad?: string;
    /** What's in it takes its height and scrolls in its own parts, a list and its page each by itself (To draw's). */
    fill?: boolean;
    children: Snippet;
  } = $props();

  /** Which window this is, and the tile it's in when it's docked (design-v0.3 §7). */
  const ctx = getContext<{ name: string; tile?: string } | undefined>("ferrule.window");
  const docked = !!ctx?.tile;
  const dockName = ctx && isDockable(ctx.name) ? ctx.name : null;
  // Windows opened from inside this one (a prompt, say) float, and aren't this window.
  setContext("ferrule.window", undefined);
  // What's drawn in it folds it to its bar when it goes to a part on the drawing (v0.9 E527, `windowfold.ts`).
  setContext(FOLD, () => fold());

  const KEY = `win.${store ?? title}`;
  const placed = !docked && nextAt ? nextAt : null;
  if (placed) nextAt = null;
  const saved = placeOf(KEY);
  let pos: { x: number; y: number } | null = $state(placed ?? (saved && saved.x !== undefined && saved.y !== undefined ? { x: saved.x, y: saved.y } : null));
  let min = $state(!!saved?.min);
  /** Its size once dragged by an edge (v0.9 E71); none, and it opens at its own width and its content's height. */
  let size: { w: number; h: number } | null = $state(saved?.w && saved?.h ? { w: saved.w, h: saved.h } : null);
  let z = $state(0);
  const me = { z: () => z, setZ: (v: number) => (z = v), close: () => onclose(), away: () => away };
  // A new window opens on top, in the band (v0.9 E64).
  raiseOne(me);
  const cascade = openCount++ * 28;
  const top0 = docked ? 0 : underBars();
  $effect(() => {
    // A window in a tile isn't closed by Esc: tiles close from their bar.
    if (docked) return;
    stack.add(me);
    return () => {
      stack.delete(me);
      openCount = Math.max(0, openCount - 1);
    };
  });
  let win: HTMLDivElement | undefined = $state();
  let drag: { cx: number; cy: number; x: number; y: number; cancel?: () => void } | null = null;
  const w = $derived(width ?? (wide ? 1100 : 720));
  /**
   * As wide as asked, in pixels or a share of the screen (`vw`, after v0.6), never wider than the screen or narrower than
   * 380 px; a share with a width too, never narrower than that width (the Table's, v0.9 E500: 90% of the screen, never
   * under 1100 px).
   */
  const cssW = $derived(vw ? `min(max(${vw}vw, ${width ?? 380}px), 96vw)` : `min(${w}px, 96vw)`);

  function save() {
    keepPlace(KEY, { ...(pos ?? {}), min, ...(size ?? {}) });
  }
  /**
   * Folded to its bar (v0.9 E180), so what it's just gone to is seen on the sheet behind it, ringed: every window that goes
   * to a part on the drawing calls it (v0.9 E527); a click on its bar opens it again as it was. In a tile it covers nothing,
   * so it stays as it is.
   */
  export function fold(): void {
    if (docked || min) return;
    min = true;
    save();
  }
  /**
   * The keyboard taken into the window (v0.9 E513): one opened by a button elsewhere (*Go to device ↗*) leaves that button
   * nothing, so `Esc` then `Enter` can't press it again and open the window it's just closed. Not where something in it
   * has the keyboard already (a device's name, ready to type over).
   */
  export function focusIt(): void {
    if (win && !docked && !win.contains(document.activeElement)) win.focus({ preventScroll: true });
  }
  /** A press on a folded window's bar: let go where it was pressed, it opens again (v0.9 E527); dragged, it only moves. */
  let foldedPress: { x: number; y: number } | null = null;
  /** When a click last opened it, so the second press of a double-click doesn't fold it again. */
  let openedAt = 0;
  let sizing: { edge: Edge; cx: number; cy: number; x: number; y: number; w: number; h: number } | null = null;
  /** A press on an edge or a corner (v0.9 E71): the window follows the pointer on that side, within the screen. */
  function sizeDown(e: PointerEvent, edge: Edge) {
    if (!win || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const r = win.getBoundingClientRect();
    pos = { x: r.left, y: r.top };
    sizing = { edge, cx: e.clientX, cy: e.clientY, x: r.left, y: r.top, w: r.width, h: r.height };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function sizeMove(e: PointerEvent) {
    const s = sizing;
    if (!s) return;
    const r = sizedBy(s.edge, s, e.clientX - s.cx, e.clientY - s.cy, { w: window.innerWidth, h: window.innerHeight });
    pos = { x: r.x, y: r.y };
    size = { w: r.w, h: r.h };
  }
  function sizeUp() {
    if (!sizing) return;
    sizing = null;
    save();
  }
  function clamp(p: { x: number; y: number }): { x: number; y: number } {
    const ww = win?.offsetWidth ?? w;
    return { x: Math.max(-ww + 120, Math.min(window.innerWidth - 120, p.x)), y: Math.max(0, Math.min(window.innerHeight - 34, p.y)) };
  }
  // Keep it reachable when the browser window shrinks.
  $effect(() => {
    const fit = () => {
      if (pos) pos = clamp(pos);
    };
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  });

  function raise() {
    if (z !== topZ) raiseOne(me);
  }
  /** The last press on the bar, to tell a double-click ourselves: the browser's can be lost to the drag. */
  let lastDown = { t: 0, x: 0, y: 0 };
  function down(e: PointerEvent) {
    if ((e.target as HTMLElement).closest("button") || !win) return;
    e.preventDefault();
    const now = performance.now();
    const twice = now - lastDown.t < 450 && Math.abs(e.clientX - lastDown.x) < 6 && Math.abs(e.clientY - lastDown.y) < 6;
    lastDown = twice ? { t: 0, x: 0, y: 0 } : { t: now, x: e.clientX, y: e.clientY };
    // A double-click on the bar folds the window away, and brings it back (one that its first click opened stays open).
    if (twice) {
      if (now - openedAt > 450) toggleMin();
      return;
    }
    foldedPress = min ? { x: e.clientX, y: e.clientY } : null;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    startDrag({ cx: e.clientX, cy: e.clientY, x: win.offsetLeft, y: win.offsetTop });
  }
  /** A drag follows the pointer anywhere on the page, so one handed over from a tile's bar works the same. */
  function startDrag(d: NonNullable<typeof drag>) {
    drag = d;
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("keydown", escDrag, true);
  }
  function endDrag() {
    drag = null;
    docking.hint = null;
    docking.over = null;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("keydown", escDrag, true);
  }
  // A window just pulled out of its tile is already being dragged (v0.6 E37).
  if (!docked && handed && handed.name === dockName) {
    const h = handed;
    handed = null;
    const at = placed ?? { x: h.cx - 120, y: h.cy - 14 };
    startDrag({ cx: h.cx, cy: h.cy, x: at.x, y: at.y, cancel: h.cancel });
  }
  $effect(() => () => {
    if (drag) endDrag();
  });
  /**
   * Esc while dragging cancels the drag (A53): the window goes back where it
   * was, still open, and no tile stays lit. One pulled out of a tile goes back
   * in its tile (v0.6 E37).
   */
  function escDrag(e: KeyboardEvent) {
    if (e.key !== "Escape" || !drag) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const d = drag;
    endDrag();
    if (d.cancel) d.cancel();
    else pos = clamp({ x: d.x, y: d.y });
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    pos = clamp({ x: drag.x + e.clientX - drag.cx, y: drag.y + e.clientY - drag.cy });
    // Over a tile its dock guides show; over a guide, the half it would take is lit (v0.6 E35). Anywhere else it just moves.
    if (dockName && docking.allowed) {
      const tileEl = document
        .elementsFromPoint(e.clientX, e.clientY)
        .map((el) => (el as HTMLElement).closest<HTMLElement>("[data-tile]"))
        .find((el) => !!el && !win?.contains(el));
      const r = tileEl?.getBoundingClientRect();
      const rect = r ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
      const zone = rect ? targetAt(rect, e.clientX, e.clientY) : null;
      docking.over = tileEl && rect ? { tile: tileEl.dataset.tile!, rect } : null;
      docking.hint = tileEl && rect && zone ? { tile: tileEl.dataset.tile!, zone, rect } : null;
    }
  }
  function up(e?: PointerEvent) {
    if (!drag) return;
    const hint = docking.hint;
    endDrag();
    const p = foldedPress;
    foldedPress = null;
    if (p && e && min && Math.abs(e.clientX - p.x) < 4 && Math.abs(e.clientY - p.y) < 4) {
      min = false;
      openedAt = performance.now();
      save();
      return;
    }
    save();
    if (hint && dockName && docking.allowed) docking.dock?.(dockName, hint.tile, hint.zone);
  }
  function toggleMin() {
    min = !min;
    save();
  }
</script>

{#if docked}
  <div class="docked" role="region" aria-label={title} bind:this={win}>{@render children()}</div>
{:else}
<!-- `away`: hidden for a while and kept as it was, where it was (v0.8 E280: To draw while you place). -->
<div
  class="window"
  class:away
  bind:this={win}
  role="dialog"
  aria-label={title}
  tabindex="-1"
  style:z-index={z}
  style:width={size ? `min(${size.w}px, 100vw)` : cssW}
  style:height={size && !min ? `min(${size.h}px, 100vh)` : vh && !min ? `min(${vh}vh, 100vh - ${top0 + cascade + 8}px)` : undefined}
  style:max-height={(size || vh) && !min ? "none" : `calc(100vh - ${top0 + 10}px)`}
  class:fill
  class:sized={(!!size || !!vh) && !min}
  style:left={pos ? `${pos.x}px` : `calc(50% - ${cssW} / 2 + ${cascade}px)`}
  style:top={pos ? `${pos.y}px` : `${top0 + cascade}px`}
  onpointerdowncapture={raise}
  onkeydown={(e) => {
    if (e.key === "Escape" && !away) {
      e.stopPropagation();
      onclose();
    }
  }}
>
  <div
    class="bar"
    role="toolbar"
    tabindex="-1"
    aria-label={title}
    title={min ? "Click to open it again; drag to move it" : dockName && docking.allowed ? "Drag by here; drop it on a dock guide in a tile to put it there" : undefined}
    onpointerdown={down}
  >
    <span class="title">{title}</span>
    <!-- – folds it away, ⌄ opens it again; ⌃ puts it in a tile beside the sheet; close is red (after v0.6). -->
    <button class="icon" title={min ? "Open it again" : "Fold away"} onclick={toggleMin}><Icon name={min ? "down" : "minimise"} size={14} /></button>
    {#if dockName && docking.beside && docking.allowed}
      <button class="icon" title="Put it in a tile, beside the sheet" onclick={() => docking.beside?.(dockName)}><Icon name="up" size={14} /></button>
    {/if}
    <button class="icon pt-close" title="Close (Esc)" onclick={onclose}><Icon name="close" size={12} /></button>
  </div>
  {#if !min}
    <div class="body" style:padding={pad}>{@render children()}</div>
    <!-- Its edges and corners (v0.9 E71): dragged, they size it. -->
    {#each EDGES as edge (edge)}
      <div class="grip {edge}" aria-hidden="true" onpointerdown={(e) => sizeDown(e, edge)} onpointermove={sizeMove} onpointerup={sizeUp} onpointercancel={sizeUp}></div>
    {/each}
  {/if}
</div>
{/if}

<style>
  .window.away {
    visibility: hidden;
    pointer-events: none;
  }
  .window {
    position: fixed;
    display: flex;
    flex-direction: column;
    background: var(--panel);
    color: var(--text);
    border: 1px solid var(--line);
    border-radius: 6px;
    box-shadow: 0 6px 24px var(--shadow);
    outline: none;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 4px 4px 4px 12px;
    background: var(--raised);
    border-bottom: 1px solid var(--line);
    border-radius: 6px 6px 0 0;
    cursor: grab;
    user-select: none;
    flex: none;
  }
  .bar:active {
    cursor: grabbing;
  }
  .title {
    flex: 1;
    font-size: 13px;
    font-weight: 600;
    color: var(--text-2);
    text-align: center;
    padding-left: 44px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  button.icon {
    border: none;
    background: none;
    padding: 4px;
    color: var(--text-2);
    border-radius: 3px;
  }
  button.icon:hover {
    background: var(--hover);
  }
  .body {
    overflow-y: auto;
    min-height: 0;
    padding: 10px 18px 16px;
  }
  .window.fill .body {
    display: flex;
    flex-direction: column;
  }
  /* Sized by its edges (v0.9 E71): the body fills what's under the bar, its rows one under another, and scrolls. */
  .window.sized .body {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
  }
  .grip {
    position: absolute;
    z-index: 1;
  }
  .grip.n,
  .grip.s {
    left: 8px;
    right: 8px;
    height: 6px;
    cursor: ns-resize;
  }
  .grip.n {
    top: -3px;
  }
  .grip.s {
    bottom: -3px;
  }
  .grip.e,
  .grip.w {
    top: 8px;
    bottom: 8px;
    width: 6px;
    cursor: ew-resize;
  }
  .grip.e {
    right: -3px;
  }
  .grip.w {
    left: -3px;
  }
  .grip.ne,
  .grip.nw,
  .grip.se,
  .grip.sw {
    width: 12px;
    height: 12px;
  }
  .grip.ne {
    top: -3px;
    right: -3px;
    cursor: nesw-resize;
  }
  .grip.sw {
    bottom: -3px;
    left: -3px;
    cursor: nesw-resize;
  }
  .grip.nw {
    top: -3px;
    left: -3px;
    cursor: nwse-resize;
  }
  .grip.se {
    bottom: -3px;
    right: -3px;
    cursor: nwse-resize;
  }
  /* In a tile: it fills the tile and scrolls; the tile's bar has its name and close. */
  .docked {
    height: 100%;
    overflow: auto;
    padding: 10px 14px 16px;
    background: var(--panel);
    color: var(--text);
  }
</style>
