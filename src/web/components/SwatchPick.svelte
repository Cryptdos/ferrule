<script lang="ts" module>
  /** A row of a swatch drop-down: an option, or a heading over the options under it. */
  export type SwatchRow =
    | {
        key: string;
        label: string;
        /** Its swatch: a colour code (none drawn empty), or `null` for the dashed circle that means no colour. */
        colour: string | undefined | null;
        /** A dimmer code at its right (*Bu*). */
        code?: string;
        on: boolean;
        pick: () => void;
      }
    | { key: string; heading: string };
  /** What the box shows: its words, and a swatch before them, after them, or none. */
  export interface SwatchBox {
    text: string;
    swatch?: { code: string | undefined; after?: boolean };
  }
</script>

<script lang="ts">
  /**
   * A drop-down that shows a colour where it's picked (v0.8 E348): Ferrule's own list, each option by its words with its
   * swatch, in the box and in the list, which a browser's drop-down can't draw. The parent of a core colour's and a
   * stripe's (`ColourSelect.svelte`); a supply's conductor's was one too (v0.9 E382) until it became the property
   * grid's colour list (v0.9 E436). A box can fill its line (`block`) and its options sit in under their group
   * (`indent`); a colour's box shrinks in its column (`shrink`) and its list is drawn wider (`width`).
   */
  import { dismiss } from "../dismiss";
  import { keepIn, popAt } from "../popat";
  import { portal } from "../portal";
  import Swatch from "./Swatch.svelte";

  let {
    box: shown,
    rows,
    title,
    label,
    listLabel,
    disabled = false,
    width,
    block = false,
    shrink = false,
    indent = false,
  }: {
    box: SwatchBox;
    rows: SwatchRow[];
    title?: string;
    /** Its name, for a screen reader, where the box's words don't say it; the list's too, unless `listLabel` is given. */
    label?: string;
    listLabel?: string;
    disabled?: boolean;
    /** The list's width, where it's drawn wider than its box. */
    width?: number;
    block?: boolean;
    shrink?: boolean;
    indent?: boolean;
  } = $props();

  let open = $state(false);
  let boxEl: HTMLElement | undefined = $state();
  let list: HTMLElement | undefined = $state();
  function pick(row: { pick: () => void }) {
    open = false;
    row.pick();
  }
</script>

<span class="pick" class:block use:dismiss={{ isOpen: () => open, close: () => (open = false), also: () => [list] }}>
  <button type="button" class="box" class:shrink bind:this={boxEl} {disabled} {title} aria-label={label} aria-haspopup="listbox" aria-expanded={open} onclick={() => (open = !open)}>
    {#if shown.swatch && !shown.swatch.after}<Swatch code={shown.swatch.code} />{/if}<span class="txt" title={shown.text}>{shown.text}</span>{#if shown.swatch?.after}<Swatch code={shown.swatch.code} />{/if}
    <span class="caret">▾</span>
  </button>
  {#if open}
    <ul class="list" class:indent role="listbox" aria-label={listLabel ?? label} style={popAt(boxEl, width)} use:portal use:keepIn bind:this={list}>
      {#each rows as r (r.key)}
        {#if "heading" in r}
          <li class="group">{r.heading}</li>
        {:else}
          <li>
            <button type="button" role="option" aria-selected={r.on} class:on={r.on} onclick={() => pick(r)}>
              {#if r.colour === null}<span class="none"></span>{:else}<Swatch code={r.colour} />{/if}<span>{r.label}</span>{#if r.code}<span class="code">{r.code}</span>{/if}
            </button>
          </li>
        {/if}
      {/each}
    </ul>
  {/if}
</span>

<style>
  .pick {
    position: relative;
    min-width: 0;
  }
  .pick.block {
    display: block;
  }
  .box {
    display: flex;
    align-items: center;
    gap: 6px;
    width: 100%;
    text-align: left;
  }
  .box.shrink {
    min-width: 0;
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
    padding: 3px 8px;
    border: none;
    background: none;
    text-align: left;
    white-space: nowrap;
  }
  .list.indent button {
    padding: 3px 8px 3px 14px;
  }
  .list button:hover {
    background: var(--hover);
  }
  .list button.on {
    background: var(--picked);
    color: var(--on-picked);
  }
  .code {
    margin-left: auto;
    color: var(--text-3);
    font-size: 11px;
  }
  .none {
    display: inline-block;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    border: 1px dashed var(--line-strong);
  }
</style>
