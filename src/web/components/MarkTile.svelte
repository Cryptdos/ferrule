<script lang="ts">
  /**
   * A plant's mark drawn as the sheet draws it (v0.9 E56), for its *Mark* step's tiles: the sheet's own prims
   * (`markPrims`), centred, in the theme's text on no paper, so a tile shows what the mark will be.
   */
  import { markPrims, markOutline } from "../../core/symbols";
  import Prims from "./Prims.svelte";

  let { mark, letters = "", size = 34 }: { mark: string; letters?: string; size?: number } = $props();
  const prims = $derived(mark ? markPrims(mark, 0, 0, letters || (mark === "other" ? "AB" : "")) : []);
  /** The box round its outline, a little room each side. */
  const box = $derived.by(() => {
    const o = mark ? markOutline(mark, 0, 0, letters || (mark === "other" ? "AB" : "")) : null;
    const xs = o?.map((q) => q[0]) ?? [-2, 2];
    const ys = o?.map((q) => q[1]) ?? [-2, 2];
    const w = Math.max(...xs) - Math.min(...xs);
    const h = Math.max(...ys) - Math.min(...ys);
    const s = Math.max(w, h) * 1.25 || 4;
    return { x: (Math.max(...xs) + Math.min(...xs)) / 2 - s / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2 - s / 2, s };
  });
</script>

<svg viewBox="{box.x} {box.y} {box.s} {box.s}" width={size} height={size} aria-hidden="true" style="--prim-ink: var(--text); --paper: transparent">
  {#if prims.length}<Prims {prims} />{:else}<line x1={box.x + box.s * 0.3} y1={box.y + box.s / 2} x2={box.x + box.s * 0.7} y2={box.y + box.s / 2} stroke="var(--text-3)" stroke-width={box.s * 0.03} />{/if}
</svg>
