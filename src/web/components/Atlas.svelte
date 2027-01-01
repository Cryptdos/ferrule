<script lang="ts">
  import { SHEET_MM } from "../../core/geometry";
  import type { Page, Project } from "../../core/model";
  import Sheet from "./Sheet.svelte";

  /**
   * The whole sheet in miniature with the part in view outlined. Drag the
   * outline (or click anywhere) to move the view about the sheet.
   */
  let {
    project,
    page,
    view,
    viewH,
    sheet = "",
    store = "ferrule.atlas",
    panel = null,
    away = $bindable(false),
    onmove,
  }: {
    project: Project;
    page: Page;
    view: { x: number; y: number; w: number };
    viewH: number;
    /** Which sheet this is, e.g. "3 / 14", shown under the overview (note 10). */
    sheet?: string;
    /** Where it remembers being folded away. */
    store?: string;
    /** The panel's canvas (v0.9 E89): everything on it and how far it goes, in place of the sheet. */
    panel?: { box: { x0: number; y0: number; x1: number; y1: number }; surfaces: { id: string; here: boolean; rect: Box; parts: Box[] }[] } | null;
    /** Folded for now by a window beside the sheet, its own setting left as it is: opened by hand, it stays (v0.9 E863, ruled 31 Dec 2026, 18:23). */
    away?: boolean;
    onmove: (x: number, y: number) => void;
  } = $props();
  type Box = { x: number; y: number; w: number; h: number };
  /** What the overview shows: the sheet, or everything on the panel's canvas. */
  const shows = $derived(panel ? { x: panel.box.x0, y: panel.box.y0, w: panel.box.x1 - panel.box.x0, h: panel.box.y1 - panel.box.y0 } : { x: 0, y: 0, w: SHEET_MM.w, h: SHEET_MM.h });

  const W = 190;
  const KEY = store;
  let kept = $state(load());
  const shown = $derived(kept && !away);
  function load(): boolean {
    try {
      return localStorage.getItem(KEY) !== "off";
    } catch {
      return true;
    }
  }
  function toggle() {
    kept = !shown;
    away = false;
    try {
      localStorage.setItem(KEY, kept ? "on" : "off");
    } catch {
      /* storage may be unavailable */
    }
  }

  let svg: SVGSVGElement | undefined = $state();
  let grab: [number, number] | null = null;

  function toMm(e: PointerEvent): [number, number] {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg!.getScreenCTM()!.inverse());
    return [p.x, p.y];
  }
  function down(e: PointerEvent) {
    e.preventDefault();
    e.stopPropagation();
    svg!.setPointerCapture(e.pointerId);
    const [x, y] = toMm(e);
    const inside = x >= view.x && x <= view.x + view.w && y >= view.y && y <= view.y + viewH;
    if (!inside) onmove(x - view.w / 2, y - viewH / 2);
    grab = inside ? [x - view.x, y - view.y] : [view.w / 2, viewH / 2];
  }
  function move(e: PointerEvent) {
    if (!grab) return;
    const [x, y] = toMm(e);
    onmove(x - grab[0], y - grab[1]);
  }
  function up() {
    grab = null;
  }
  // The whole sheet is in view: the outline would just be the sheet's edge.
  const all = $derived(view.x <= shows.x && view.y <= shows.y && view.x + view.w >= shows.x + shows.w && view.y + viewH >= shows.y + shows.h);
</script>

<div class="atlas" class:folded={!shown}>
  {#if shown}
    <svg
      bind:this={svg}
      class:panelled={!!panel}
      width={W}
      height={Math.min(180, (W * shows.h) / shows.w)}
      viewBox="{shows.x} {shows.y} {shows.w} {shows.h}"
      role="application"
      aria-label={panel ? "The panel's overview: drag the outline to move the view" : "Sheet overview: drag the outline to move the view"}
      onpointerdown={down}
      onpointermove={move}
      onpointerup={up}
    >
      {#if panel}
        <g class="panel">
          {#each panel.surfaces as s (s.id)}
            <rect class="surface" class:here={s.here} x={s.rect.x} y={s.rect.y} width={s.rect.w} height={s.rect.h} />
            {#each s.parts as r, i (i)}<rect class="part" x={r.x} y={r.y} width={r.w} height={r.h} />{/each}
          {/each}
        </g>
      {:else}
        <g class="mini"><Sheet {project} {page} /></g>
      {/if}
      {#if !all}
        <rect class="shade" x={shows.x} y={shows.y} width={shows.w} height={shows.h} mask="url(#atlas-hole)" />
        <mask id="atlas-hole">
          <rect x={shows.x} y={shows.y} width={shows.w} height={shows.h} fill="#fff" />
          <rect x={view.x} y={view.y} width={view.w} height={viewH} fill="#000" />
        </mask>
        <rect class="port" x={view.x} y={view.y} width={view.w} height={viewH} />
      {/if}
    </svg>
  {/if}
  {#if sheet}<div class="sheetno" class:folded={!shown}>{page.surface ? sheet : `Sheet ${sheet}`}</div>{/if}
  <button class="fold" onclick={toggle} title={shown ? "Hide the sheet overview" : "Show the sheet overview"}>{shown ? "–" : "Overview"}</button>
</div>

<style>
  .atlas {
    position: absolute;
    top: 8px;
    right: 8px;
    z-index: 15;
    background: color-mix(in srgb, var(--panel) 90%, transparent);
    border: 1px solid var(--line);
    border-radius: 5px;
    box-shadow: 0 3px 12px var(--shadow);
    padding: 4px;
    line-height: 0;
  }
  .atlas.folded {
    padding: 0;
  }
  .sheetno {
    line-height: 1;
    font-size: 11px;
    color: var(--text-2);
    text-align: center;
    padding: 4px 0 1px;
  }
  .sheetno.folded {
    padding: 4px 70px 4px 8px;
  }
  svg {
    display: block;
    cursor: pointer;
    background: var(--paper);
    overflow: hidden;
  }
  .mini,
  .panel {
    pointer-events: none;
  }
  svg.panelled {
    background: var(--desk);
  }
  .surface {
    fill: var(--paper);
    stroke: var(--line-strong);
    vector-effect: non-scaling-stroke;
  }
  .surface.here {
    stroke: var(--accent);
  }
  .part {
    fill: var(--text-3);
    opacity: 0.45;
  }
  .shade {
    fill: color-mix(in srgb, var(--tip) 18%, transparent);
    pointer-events: none;
  }
  .port {
    fill: none;
    stroke: var(--accent);
    stroke-width: 2;
    vector-effect: non-scaling-stroke;
    cursor: move;
  }
  .fold {
    position: absolute;
    top: 2px;
    right: 2px;
    border: none;
    background: color-mix(in srgb, var(--panel) 80%, transparent);
    font-size: 11px;
    line-height: 1;
    padding: 2px 5px;
    border-radius: 3px;
    color: var(--text-2);
  }
  .folded .fold {
    position: static;
    padding: 5px 8px;
  }
</style>
