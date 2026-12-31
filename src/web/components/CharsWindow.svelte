<script lang="ts" module>
  import { newBox, type CharBox } from "../charbox";
  /** Its tab and what was being built, for this session (v0.8 E334, v0.9 E840): not kept between sessions. */
  let lastTab: "chars" | "fields" | "symbols" = "chars";
  let lastBox: CharBox = newBox();
</script>

<script lang="ts">
  /**
   * *Characters and fields* (v0.8 E334, in place of E306's picker): a window on the window handler, three tabs,
   * **Characters**, **Fields** and **Symbols** (v0.9 E781), and a search over them. A click puts what's clicked (a character, or a field's short
   * code) in the box at its top, where the cursor is, and copies what's in it (v0.9 E840, `charbox.ts`; a click only copied
   * before), a toast saying so: words are built there, typed between, and pasted with Ctrl+V into any box that takes them.
   * Where the browser won't let a page copy (Ferrule reached over plain http from another PC), the box is picked whole for
   * Ctrl+C instead: told apart by whether the page is offered the clipboard (`isSecureContext`), not by the address.
   *
   * A symbol isn't copied: a click takes it in hand, in Annotate, for the next click on the sheet to put it there
   * (`drawnparts.ts`: a component drawn alone, read by nothing).
   */
  import { untrack } from "svelte";
  import { backTo, cleared, putIn, typedIn, usedNow } from "../charbox";
  import { drawPart, findDrawn, isDrawnPart } from "../../core/drawnparts";
  import { DRAFTING_CHARACTERS, fieldChoices, resolveFields, type FieldChoice } from "../../core/fields";
  import type { Editor } from "../editor.svelte";
  import { ctrlHeld } from "../keys";
  import Icon from "./Icon.svelte";
  import Modal from "./Modal.svelte";
  import Prims from "./Prims.svelte";
  import Swatch from "./Swatch.svelte";

  let { editor, onclose, onbench }: { editor: Editor; onclose: () => void; /** To another workbench, as its button goes there. */ onbench: (bench: "annotate") => void } = $props();

  let tab: "chars" | "fields" | "symbols" = $state(lastTab);
  $effect(() => {
    lastTab = tab;
  });
  // Sent to one of them (v0.9 E781).
  $effect(() => {
    if (!editor.charsTab) return;
    tab = editor.charsTab;
    editor.charsTab = null;
  });
  let search = $state("");
  /** Whether a click can copy here. */
  const canCopy = typeof window !== "undefined" && window.isSecureContext && !!navigator.clipboard;

  const q = $derived(search.trim().toLowerCase());
  const hit = (...s: string[]) => !q || s.some((x) => x.toLowerCase().includes(q));
  const chars = $derived(DRAFTING_CHARACTERS.filter((c) => hit(c.char, c.name)));
  const page = $derived(editor.project.pages.find((p) => p.id === editor.pageId));
  const groups = $derived(
    fieldChoices(editor.project, page ? { page } : undefined)
      .map((g) => ({ ...g, fields: g.fields.filter((f) => hit(f.name, f.now, f.field, f.of ?? "", f.ofSays ?? "")) }))
      .filter((g) => g.fields.length),
  );
  /** A group's fields folded by the item they're of (each plant's), else one run. */
  const folds = (fields: FieldChoice[]) => {
    const out: { of: string; says: string; fields: FieldChoice[] }[] = [];
    for (const f of fields) {
      const last = out[out.length - 1];
      if (last && last.of === (f.of ?? "")) last.fields.push(f);
      else out.push({ of: f.of ?? "", says: f.ofSays ?? "", fields: [f] });
    }
    return out;
  };

  const symbols = $derived(findDrawn(search));
  const inHand = (id: string) => editor.tool === "place" && editor.placeSymbol === id;
  /** One in hand: the window's out of its way till it's on the sheet, as To draw is (v0.8 E280). */
  const away = $derived(editor.tool === "place" && isDrawnPart({ symbol: editor.placeSymbol ?? "" }));
  /** One taken in hand (v0.9 E781), Annotate gone to: what's drawn there isn't part of the schematic. Clicked again, it's put down. */
  function take(id: string) {
    const down = inHand(id);
    // The keys are the sheet's from here (R turns it), not a button's.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    if (editor.mode !== "annotate") onbench("annotate");
    editor.gaPlace = null;
    editor.tool = down ? "select" : "place";
    editor.placeSymbol = down ? null : id;
    editor.placeParams = {};
  }

  /** What's being built, and the box it's in. */
  let box = $state(untrack(() => lastBox));
  $effect(() => {
    lastBox = box;
  });
  let el: HTMLInputElement | undefined = $state();
  const shows = $derived(box.text.includes("{") ? resolveFields(box.text, editor.project, page ? { page } : undefined) : "");
  /** Picked whole here, for Ctrl+C: not where the cursor is, so what's typed next goes in there and not over it all. */
  let whole = false;
  function pickAll() {
    el?.focus();
    el?.select();
    whole = true;
  }
  async function copy(text = box.text) {
    if (!text) return;
    if (!canCopy) return pickAll();
    try {
      await navigator.clipboard.writeText(text);
      editor.flash(`Copied ${text}`, undefined, { timed: true });
    } catch {
      pickAll();
      editor.flash("The browser didn't let Ferrule copy that: it's picked, for Ctrl+C", undefined, { tone: "warning", timed: true });
    }
  }
  /** Shown as it stands, the cursor after what's just gone in, ready to type what's next. */
  function show() {
    if (!el) return;
    whole = false;
    el.value = box.text;
    el.focus();
    el.setSelectionRange(box.from, box.to);
  }
  function put(what: string) {
    box = putIn(box, what);
    show();
    void copy();
  }
  function again(what: string) {
    box = backTo(box, what);
    show();
    void copy();
  }
  /** Typed in, or the cursor put somewhere: where the next goes. */
  function here(e: Event) {
    const b = e.currentTarget as HTMLInputElement;
    if (whole && e.type === "keyup") return;
    whole = false;
    box = typedIn(box, b.value, b.selectionStart ?? b.value.length, b.selectionEnd ?? b.value.length);
  }
  function key(e: KeyboardEvent) {
    if (whole && !ctrlHeld(e) && !["Shift", "Control", "Meta", "Alt"].includes(e.key)) {
      whole = false;
      el?.setSelectionRange(box.from, box.to);
    }
    if (e.key === "Enter") (e.preventDefault(), void copy());
  }
</script>

<!-- Pasted anywhere but in its own box, or off to paste in another window, it's been used: the next click starts afresh. -->
<svelte:window onpaste={(e) => e.target !== el && (box = usedNow(box))} onblur={() => (box = usedNow(box))} />

<Modal title="Characters and fields" store="chars" width={420} {away} {onclose}>
  <div class="cf">
    <div class="tabs" role="tablist" aria-label="Characters and fields">
      <button role="tab" aria-selected={tab === "chars"} class:on={tab === "chars"} onclick={() => (tab = "chars")}>Characters</button>
      <button role="tab" aria-selected={tab === "fields"} class:on={tab === "fields"} onclick={() => (tab = "fields")}>Fields</button>
      <button role="tab" aria-selected={tab === "symbols"} class:on={tab === "symbols"} onclick={() => (tab = "symbols")}>Symbols</button>
    </div>
    {#if tab === "symbols"}
      {#if editor.simulating}
        <p class="how warn">Simulate is on. A symbol goes on the sheet in Annotate, with it off.</p>
      {:else}
        <p class="how">Click one, then the sheet, in Annotate: <kbd>R</kbd> turns it. Drawing only: it breaks no wire, and Check, Simulate and the schedules never see it. A value beside one is a Text.</p>
      {/if}
    {:else}
      <!-- What's being built (v0.9 E840): over the search, as it's what's copied. -->
      <div class="built">
        <input class="words" type="text" placeholder="Click characters into here, and type between them" aria-label="What's copied" title={box.text} bind:this={el} value={box.text} oninput={here} onkeyup={here} onpointerup={here} onkeydown={key} />
        {#if canCopy}<button type="button" disabled={!box.text} title="Copy what's in the box: every click does as well" onclick={() => void copy()}>Copy</button>{/if}
        <button type="button" class="icon" disabled={!box.text} title="Empty it: it stays under here to be had again" aria-label="Empty it" onclick={() => ((box = cleared(box)), show())}><Icon name="close" size={12} /></button>
      </div>
      {#if shows}<p class="shows">Shows: {shows}</p>{/if}
      {#if box.past.length}
        <div class="past" role="group" aria-label="The last few built">
          {#each box.past as p (p)}<button type="button" title="Copy {p} again" onclick={() => again(p)}>{p}</button>{/each}
        </div>
      {/if}
      {#if canCopy}
        <p class="how">Each click copies what's in the box: paste it with <kbd>Ctrl+V</kbd> into any box that takes it.</p>
      {:else}
        <p class="how warn">This browser won't let the page copy for you here (Ferrule opened from another PC). A click picks the whole box, then <kbd>Ctrl+C</kbd>.</p>
      {/if}
    {/if}
    <input class="search" type="search" placeholder="Search" bind:value={search} aria-label="Search characters, fields and symbols" />
    <div class="body">
      {#if tab === "chars"}
        <div class="chars">
          {#each chars as c (c.char)}
            <button class="char" title={c.name} aria-label="Put in {c.name}" onclick={() => put(c.char)}>{c.char}</button>
          {/each}
        </div>
        {#if !chars.length}<p class="none">No character matches.</p>{/if}
      {:else if tab === "symbols"}
        <div class="symbols">
          {#each symbols as s (s.id)}
            <button class="symbol" class:active={inHand(s.id)} aria-pressed={inHand(s.id)} disabled={editor.simulating} title={inHand(s.id) ? "In hand: click the sheet to put it there. Click here again to put it down" : `Take one in hand, to put on the sheet: ${s.name.toLowerCase()}`} onclick={() => take(s.id)}>
              <svg viewBox="-0.1 -1 3.2 2.6" width="72" height="58" aria-hidden="true" style="--prim-ink: currentColor; --paper: transparent"><Prims prims={drawPart(s, 3, 0).prims} /></svg>
              <span>{s.name}</span>
            </button>
          {/each}
        </div>
        {#if !symbols.length}<p class="none">No symbol matches.</p>{/if}
      {:else}
        {#each groups as g (g.group)}
          <div class="group">{g.group}</div>
          {#each folds(g.fields) as f (f.of + f.fields[0]!.field)}
            {#if f.of}
              <details open={!!q}>
                <!-- Its tag, a dot and its description (v0.9 E498), the description faint and whole on hover. -->
                <summary title={f.says ? `${f.of} • ${f.says}` : f.of}>{f.of}{#if f.says}<span class="dot">{" • "}</span><span class="says">{f.says}</span>{/if}</summary>
                {#each f.fields as x (x.field)}{@render row(x)}{/each}
              </details>
            {:else}
              {#each f.fields as x (x.field)}{@render row(x)}{/each}
            {/if}
          {/each}
        {/each}
        {#if !groups.length}<p class="none">No field matches.</p>{/if}
      {/if}
    </div>
  </div>
</Modal>

{#snippet row(f: FieldChoice)}
  <button class="field" title={f.field} onclick={() => put(f.field)}>
    <span class="name">{f.of && f.name.startsWith(`${f.of} `) ? f.name.slice(f.of.length + 1) : f.name}</span>
    <span class="now">{#if f.colour}<Swatch code={f.colour} /> {/if}{f.now || "–"}</span>
  </button>
{/snippet}

<style>
  .cf {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-height: 0;
  }
  .tabs {
    display: flex;
    gap: 2px;
    border-bottom: 1px solid var(--line);
  }
  .tabs button {
    border: none;
    border-bottom: 2px solid transparent;
    border-radius: 0;
    background: none;
    padding: 6px 12px;
    color: var(--text-2);
  }
  .tabs button.on {
    color: var(--text);
    border-bottom-color: var(--accent);
  }
  .search {
    width: 100%;
  }
  .built {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .words {
    flex: 1;
    min-width: 0;
    height: 32px;
    font-size: 16px;
  }
  .words::placeholder {
    font-size: 12px;
  }
  .icon {
    border: none;
    background: none;
    padding: 6px;
    color: var(--text-2);
  }
  .shows {
    margin: 0;
    font-size: 12px;
    color: var(--text-2);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* The last few built, one click each. */
  .past {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .past button {
    max-width: 100%;
    padding: 2px 8px;
    border-radius: 10px;
    font-size: 13px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .how {
    margin: 0;
    font-size: 12px;
    color: var(--text-3);
  }
  .how.warn {
    color: var(--warn);
  }
  .body {
    max-height: 60vh;
    overflow: auto;
  }
  .chars {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(40px, 1fr));
    gap: 4px;
  }
  .char {
    height: 40px;
    font-size: 20px;
    padding: 0;
    text-align: center;
  }
  /* A symbol as it's drawn, its name under it. */
  .symbols {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(86px, 1fr));
    gap: 4px;
  }
  .symbol {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 2px 4px 6px;
    font-size: 12px;
    line-height: 1.2;
    text-align: center;
  }
  /* As light as the icons beside it: at the sheet's own weight, this large, they'd be bold. */
  .symbol :global(:is(polyline, polygon, path)) {
    stroke-width: 0.09;
  }
  .group {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-3);
    margin: 10px 2px 4px;
  }
  .group:first-child {
    margin-top: 0;
  }
  details {
    margin: 0 0 2px;
  }
  summary {
    cursor: pointer;
    padding: 3px 4px;
    font-weight: 600;
    font-size: 13px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  /* A plant's description after its tag (v0.9 E498), faint. */
  summary .dot,
  summary .says {
    font-weight: 400;
    color: var(--text-3);
  }
  details .field {
    padding-left: 18px;
  }
  .field {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 10px;
    width: 100%;
    text-align: left;
    border: none;
    background: none;
    padding: 4px 6px;
    border-radius: 4px;
    font-size: 13px;
  }
  button.field:hover {
    background: var(--hover);
  }
  .field .now {
    color: var(--text-3);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 60%;
  }
  .none {
    color: var(--text-3);
    font-size: 13px;
  }
</style>
