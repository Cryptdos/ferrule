<script lang="ts">
  import { fieldChoices, resolveFields } from "../../core/fields";
  import { DRAFTING_CHARACTERS } from "../../core/fields";
  import { dismiss } from "../dismiss";
  import type { Editor } from "../editor.svelte";

  /**
   * A text box whose words print, with one picker beside it (v0.8 E306, from E176's *+ field*): a small *+* at its
   * right opens **Fields** (the project's, then plant's: each always shows its current value) and **Characters** (the
   * drafting characters), and puts what's picked where the caret was. `fields: false` where a box can't hold a field
   * (a project detail, which the fields read): *Characters* only.
   */
  let {
    editor,
    value,
    placeholder = "",
    onchange,
    multiline = false,
    fields = true,
  }: { editor: Editor; value: string; placeholder?: string; onchange: (v: string) => void; multiline?: boolean; fields?: boolean } = $props();

  let input: HTMLInputElement | HTMLTextAreaElement | undefined = $state();
  let open = $state(false);
  /** Where the caret was in the box when the picker was opened: what's picked goes there. */
  let at = { start: 0, end: 0 };
  const preview = $derived(fields && value.includes("{") ? resolveFields(value, editor.project) : "");

  function keepCaret() {
    if (!input) return;
    at = { start: input.selectionStart ?? input.value.length, end: input.selectionEnd ?? input.value.length };
  }
  function insert(text: string) {
    if (!input) return;
    const v = input.value;
    const next = v.slice(0, at.start) + text + v.slice(at.end);
    onchange(next);
    open = false;
    const caret = at.start + text.length;
    at = { start: caret, end: caret };
    queueMicrotask(() => {
      input?.focus();
      input?.setSelectionRange(caret, caret);
    });
  }
</script>

<div class="field" use:dismiss={{ isOpen: () => open, close: () => (open = false) }}>
  {#if multiline}
    <textarea bind:this={input} {value} {placeholder} rows="3" onblur={keepCaret} onkeyup={keepCaret} onclick={keepCaret} onchange={(e) => onchange(e.currentTarget.value)}></textarea>
  {:else}
    <input bind:this={input} {value} {placeholder} onblur={keepCaret} onkeyup={keepCaret} onclick={keepCaret} onchange={(e) => onchange(e.currentTarget.value)} />
  {/if}
  <button
    class="plus"
    class:active={open}
    title={fields ? "Insert a field (it always shows the current value) or a drafting character" : "Insert a drafting character"}
    onmousedown={(e) => {
      // Keep the box's caret where it is while the picker opens.
      e.preventDefault();
      keepCaret();
    }}
    onclick={() => (open = !open)}>+</button
  >
  {#if open}
    <div class="menu" role="menu">
      {#if fields}
        <div class="head">Fields</div>
        <!-- Each field by its name, with what it gives now (v0.8 E176). -->
        {#each fieldChoices(editor.project) as g (g.group)}
          <div class="group">{g.group}</div>
          {#each g.fields as f (f.field)}
            <button class="item" role="menuitem" onmousedown={(e) => e.preventDefault()} onclick={() => insert(f.field)}>{f.name}{#if f.now}<span class="now"> · {f.now}</span>{/if}</button>
          {/each}
        {/each}
      {/if}
      <div class="head">Characters</div>
      <div class="chars">
        {#each DRAFTING_CHARACTERS as c (c.char)}
          <button class="char" role="menuitem" title={c.name} aria-label={c.name} onmousedown={(e) => e.preventDefault()} onclick={() => insert(c.char)}>{c.char}</button>
        {/each}
      </div>
    </div>
  {/if}
</div>
{#if preview}<div class="preview">Shows: {preview}</div>{/if}

<style>
  .field {
    display: flex;
    gap: 4px;
    position: relative;
  }
  .field textarea {
    flex: 1;
    min-width: 0;
    font: inherit;
    font-size: 13px;
    resize: vertical;
  }
  .field input {
    flex: 1;
    min-width: 0;
  }
  .plus {
    flex: none;
    width: 26px;
    padding: 0;
    align-self: flex-start;
  }
  .menu {
    position: absolute;
    right: 0;
    top: calc(100% + 2px);
    z-index: 60;
    min-width: 220px;
    max-height: 320px;
    overflow: auto;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    box-shadow: 0 6px 20px var(--shadow);
    padding: 6px;
  }
  .head {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-3);
    margin: 4px 2px 2px;
  }
  .group {
    font-size: 11px;
    color: var(--text-3);
    margin: 4px 2px 0;
  }
  .item {
    display: block;
    width: 100%;
    text-align: left;
    border: none;
    background: none;
    padding: 3px 6px;
  }
  .item:hover,
  .char:hover {
    background: var(--hover);
  }
  .now {
    color: var(--text-3);
  }
  .chars {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 2px;
  }
  .char {
    font-size: 15px;
    padding: 3px 0;
    border: 1px solid var(--line);
    background: none;
  }
  .preview {
    font-size: 11px;
    color: var(--text-3);
  }
</style>
