<script lang="ts" module>
  import type { Project } from "../../core/model";
  /** First sheets already fetched, by project and when it was saved. */
  const cache = new Map<string, Promise<Project>>();
</script>

<script lang="ts">
  /**
   * A small picture of a project's first sheet, on its row in the project
   * list (v0.6 E23). Fetched once the row comes into view, and again only
   * when the project has been saved since.
   */
  import { SHEET_MM } from "../../core/geometry";
  import { api } from "../api";
  import Sheet from "./Sheet.svelte";

  let { id, modified, width = 96 }: { id: string; modified: string; width?: number } = $props();

  let box: HTMLDivElement | undefined = $state();
  let project: Project | null = $state(null);
  let failed = $state(false);

  $effect(() => {
    if (!box) return;
    const key = `${id}\u0000${modified}`;
    const io = new IntersectionObserver((seen) => {
      if (!seen.some((s) => s.isIntersecting)) return;
      io.disconnect();
      if (!cache.has(key)) cache.set(key, api.firstSheet(id));
      cache
        .get(key)!
        .then((p) => (project = p))
        .catch(() => {
          cache.delete(key);
          failed = true;
        });
    });
    io.observe(box);
    return () => io.disconnect();
  });
</script>

<div class="thumb" bind:this={box} style:width="{width}px" style:height="{(width * SHEET_MM.h) / SHEET_MM.w}px">
  {#if project?.pages[0]}
    <svg viewBox="0 0 {SHEET_MM.w} {SHEET_MM.h}" width={width} height={(width * SHEET_MM.h) / SHEET_MM.w} aria-hidden="true">
      <Sheet {project} page={project.pages[0]} />
    </svg>
  {:else if failed}
    <span class="none">–</span>
  {/if}
</div>

<style>
  .thumb {
    flex: none;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 2px;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    line-height: 0;
  }
  .none {
    color: var(--text-3);
    line-height: 1;
  }
</style>
