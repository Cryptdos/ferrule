<script lang="ts">
  /**
   * The frame *Place sheets* works in (E800), a module's sheets and a network's alike: where they start and which sheets
   * that makes, what moves down, the sheets in a grid, the picked one as it'd be, and Place. Nothing's made till it's
   * pressed, and it's one undo.
   */
  import type { Snippet } from "svelte";
  import { SHEET_MM } from "../../core/geometry";
  import type { Page, Project } from "../../core/model";
  import Modal from "./Modal.svelte";
  import Sheet from "./Sheet.svelte";

  interface Props {
    store: string;
    width: number;
    /** How tall the grid and the picked sheet are, px at most: a few rows take less. */
    tall?: number;
    /** The project, for what's at the sheets they'd push down. */
    project: Project;
    /** The sheet they start at, as typed, and as it's taken. */
    start: number;
    at: number;
    /** How many it'd make. */
    n: number;
    /** Said in place of it all where there's nothing to offer. */
    none?: string;
    preview?: { project: Project; page: Page; number: number };
    /** Under the picked sheet, and at the foot. */
    note?: string;
    foot?: string;
    /** More beside where they start, and the grid. */
    extra?: Snippet;
    grid: Snippet;
    onplace: () => void;
    onclose: () => void;
  }
  let { store, width, tall = 640, project, start = $bindable(), at, n, none = "", preview, note = "", foot = "", extra, grid, onplace, onclose }: Props = $props();
  const sheets = $derived(project.pages.filter((p) => !p.surface));
  const after = $derived(sheets.slice(at - 1));
  const span = (a: number, b: number) => (a === b ? `${a}` : `${a} to ${b}`);
</script>

<Modal title="Place sheets" {store} {width} {onclose}>
  {#if none}
    <p class="none">{none}</p>
  {:else}
    <div class="ps" style:height="min(62vh, {tall}px)">
      <div class="main">
        <div class="top">
          <label>Start at sheet <input type="number" min="1" max={sheets.length + 1} bind:value={start} /></label>
          <strong>{n ? (n === 1 ? `makes sheet ${at}` : `makes sheets ${span(at, at + n - 1)}`) : "makes none"}</strong>
          {@render extra?.()}
        </div>
        {#if after.length && n}
          <p class="moves">{after.length === 1 ? `Sheet ${at}, ${after[0]!.title || "untitled"}, moves` : `Sheets ${span(at, sheets.length)} move`} down to {span(at + n, sheets.length + n)}. Numbers on them stay as they are until you Renumber, which gives each its new sheet's.</p>
        {/if}
        <div class="box">{@render grid()}</div>
      </div>
      <aside>
        {#if preview}
          <strong>Sheet {preview.number}, as it would be</strong>
          <div class="paper"><svg viewBox="0 0 {SHEET_MM.w} {SHEET_MM.h}" role="img" aria-label="Sheet {preview.number}, as it would be"><Sheet project={preview.project} page={preview.page} /></svg></div>
          {#if note}<p class="dim">{note}</p>{/if}
        {/if}
      </aside>
    </div>
  {/if}
  <div class="foot">
    <span class="dim">{n ? foot : ""}</span>
    <span class="grow"></span>
    <button onclick={onclose}>{none ? "Close" : "Cancel"}</button>
    {#if !none}<button class="primary" disabled={!n} onclick={onplace}>Place {n === 1 ? "1 sheet" : `${n} sheets`}</button>{/if}
  </div>
</Modal>

<style>
  .ps {
    display: flex;
    gap: 14px;
    min-height: 0;
  }
  .main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    font-size: 13px;
  }
  .top :global(label) {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .top :global(input[type="number"]) {
    width: 5em;
  }
  .top :global(input::placeholder) {
    font-size: 11px;
  }
  .moves {
    margin: 0;
    font-size: 12px;
    color: var(--text-2);
  }
  .box {
    flex: 1;
    min-height: 0;
    display: flex;
    border: 1px solid var(--line);
    border-radius: 4px;
    overflow: hidden;
  }
  .box > :global(*) {
    flex: 1;
    min-width: 0;
  }
  aside {
    flex: 0 0 440px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 13px;
  }
  .paper {
    border: 1px solid var(--line);
    background: var(--paper);
    line-height: 0;
  }
  .paper svg {
    width: 100%;
    height: auto;
  }
  .dim {
    color: var(--text-2);
    font-size: 12px;
    margin: 0;
  }
  .none {
    margin: 8px 0 16px;
  }
  .foot {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px solid var(--line);
  }
  .grow {
    flex: 1;
  }
</style>
