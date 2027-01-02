<script lang="ts" module>
  /** The codes put in last, the newest first, for this session. */
  let past: string[] = [];
  const KEPT = 4;
</script>

<script lang="ts">
  /**
   * What's offered as a short code is typed (v0.9 E954): a `{` typed in any box that takes one (`data-codes`) opens this
   * under it, and it goes on with what's typed (`codeoffers.ts`). Mounted once, for every box there is. Up and down pick,
   * Enter or Tab puts it in (with Shift, in capitals, so what it gives is), Esc puts the list away and leaves the box as it is.
   */
  import { codeAt, codeOffers, type CodeOffer } from "../../core/codeoffers";
  import { codeGroups, inCapitals, resolveFields } from "../../core/fields";
  import type { Editor } from "../editor.svelte";
  import { held } from "../keys";
  import Swatch from "./Swatch.svelte";

  let { editor }: { editor: Editor } = $props();

  type Box = HTMLInputElement | HTMLTextAreaElement;
  let box = $state.raw<Box | null>(null);
  /** What's typed of it, from its `{`, and where that is in the box. */
  let at = $state.raw<{ from: number; typed: string } | null>(null);
  let hi = $state(0);
  let place = $state({ left: 0, top: 0, up: false });
  let list: HTMLElement | undefined = $state();

  const open = $derived(!!box && !!at);
  // The project's things once as it opens: what each gives is read as it's shown.
  const groups = $derived(open ? codeGroups(editor.project) : []);
  const offers = $derived(at ? codeOffers(editor.project, at.typed, past, groups) : []);
  const page = $derived(editor.project.pages.find((p) => p.id === editor.pageId));
  const gives = (o: CodeOffer): string => (o.whole ? resolveFields(o.text, editor.project, page ? { page } : undefined) : "");

  function shut() {
    box = at = null;
  }
  /** What's being typed there now: none of it a code, and the list goes. */
  function read(b: Box) {
    const got = b.selectionStart === b.selectionEnd ? codeAt(b.value, b.selectionStart ?? 0) : undefined;
    if (!got) return shut();
    if (!at || got.typed !== at.typed || got.from !== at.from) hi = 0;
    box = b;
    at = got;
    put(b);
  }
  function put(b: Box) {
    const r = b.getBoundingClientRect();
    const up = r.bottom + 260 > window.innerHeight && r.top > window.innerHeight - r.bottom;
    place = { left: Math.max(4, Math.min(r.left, window.innerWidth - 384)), top: up ? r.top - 2 : r.bottom + 2, up };
  }
  const ours = (t: EventTarget | null): Box | undefined => ((t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) && t.dataset.codes !== undefined ? t : undefined);
  function typed(e: Event) {
    const b = ours(e.target);
    if (b) read(b);
    else if (open) shut();
  }
  /** A cell opened by typing its `{`: that's in it as it's drawn, with nothing typed since. */
  function focused(e: FocusEvent) {
    const b = ours(e.target);
    if (b && b !== box) queueMicrotask(() => b.value === "{" && document.activeElement === b && read(b));
  }
  /** Its cursor moved out of the code, by a key or a click. */
  const moved = () => box && at && document.activeElement === box && read(box);

  function take(o: CodeOffer | undefined, caps = false) {
    if (!o || !box || !at) return;
    const b = box;
    const text = caps && o.whole ? inCapitals(o.text) : o.text;
    // Over the `}` after it, where one was typed already.
    const to = (b.selectionStart ?? b.value.length) + (o.whole && b.value[b.selectionStart ?? 0] === "}" ? 1 : 0);
    if (o.whole) past = [text, ...past.filter((p) => p !== text)].slice(0, KEPT);
    b.focus();
    b.setSelectionRange(at.from, to);
    // As typed, so Ctrl+Z takes it back and the box is told of it as of a key.
    if (!document.execCommand("insertText", false, text)) {
      b.setRangeText(text, at.from, to, "end");
      b.dispatchEvent(new InputEvent("input", { bubbles: true }));
    }
  }
  function key(e: KeyboardEvent) {
    if (!open || e.target !== box || (!offers.length && e.key !== "Escape")) return;
    const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8 }[e.key];
    if (step) hi = Math.max(0, Math.min(offers.length - 1, hi + step));
    else if (e.key === "Enter" || e.key === "Tab") take(offers[hi], held(e, "codes-capitals"));
    else if (e.key === "Escape") shut();
    else return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (step) queueMicrotask(() => list?.querySelector(`[data-n="${hi}"]`)?.scrollIntoView({ block: "nearest" }));
  }
</script>

<svelte:window onkeydowncapture={key} onresize={() => box && put(box)} onscrollcapture={(e) => box && e.target !== list && put(box)} />
<svelte:document oninput={typed} onfocusin={focused} onfocusout={(e) => e.target === box && shut()} onselectionchange={moved} />

{#if open}
  <div class="codes" class:up={place.up} style:left="{place.left}px" style:top="{place.top}px">
    <div class="list" role="listbox" aria-label="Short codes" bind:this={list}>
      {#each offers as o, i (o.text + i)}
        <div class="row" role="option" tabindex="-1" aria-selected={i === hi} data-n={i} class:on={i === hi} title={o.whole ? o.text : ""} onpointerdown={(e) => (e.preventDefault(), take(o, held(e, "codes-capitals")))} onpointermove={() => (hi = i)}>
          <span class="name">{o.name}{#if o.says}<span class="says">{o.says}</span>{/if}</span>
          <span class="now">{#if o.colour}<Swatch code={o.colour} />{" "}{/if}{#if o.whole}{gives(o) || "–"}{:else}▸{/if}</span>
        </div>
      {:else}
        <p class="none">Nothing here by that name.</p>
      {/each}
    </div>
    <div class="foot"><kbd>Enter</kbd> puts it in, <kbd>Shift+Enter</kbd> in capitals. Or type it: <em>ups colour</em></div>
  </div>
{/if}

<style>
  .codes {
    position: fixed;
    z-index: calc(var(--z-popup) + 1);
    width: 380px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 4px;
    box-shadow: 0 6px 16px var(--shadow);
    font-size: 12px;
    color: var(--text);
  }
  .codes.up {
    transform: translateY(-100%);
  }
  .list {
    max-height: 212px;
    overflow: auto;
    padding: 3px;
  }
  .row {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 3px 6px;
    border-radius: 3px;
    cursor: pointer;
    white-space: nowrap;
  }
  .row.on {
    background: var(--picked);
    color: var(--on-picked);
  }
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .says {
    margin-left: 8px;
    color: var(--text-3);
  }
  .now {
    flex: none;
    max-width: 55%;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--text-2);
  }
  .row.on .says,
  .row.on .now {
    color: inherit;
  }
  .none {
    margin: 0;
    padding: 3px 6px;
    color: var(--text-3);
  }
  .foot {
    padding: 4px 9px;
    border-top: 1px solid var(--line);
    color: var(--text-3);
  }
</style>
