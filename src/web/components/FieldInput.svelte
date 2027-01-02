<script lang="ts">
  import { resolveFields } from "../../core/fields";
  import type { Editor } from "../editor.svelte";
  import DatePick from "./DatePick.svelte";
  import Icon from "./Icon.svelte";

  /**
   * A text box whose words print, with a small icon button beside it that opens *Characters and fields* (v0.8 E334,
   * in place of E306's pop-up): a click there copies a character or a field's short code, pasted here with Ctrl+V.
   * `fields: false` where a box can't hold a field (a project detail, which the fields read): it still opens the
   * window, for its characters. A box with fields says what they give under it, and offers them as a `{` is typed in it
   * (`data-codes`, v0.9 E954: `CodePick.svelte`).
   */
  let {
    editor,
    value,
    placeholder = "",
    onchange,
    multiline = false,
    fields = true,
    autofocus = false,
    onkey,
    date = "",
  }: {
    editor: Editor;
    value: string;
    placeholder?: string;
    onchange: (v: string) => void;
    multiline?: boolean;
    fields?: boolean;
    /** Focused as it's shown, the caret at its end, ready to type (a description clicked to type over, v0.9 E617). */
    autofocus?: boolean;
    /** Its keys, before the box's own (Esc going back, v0.9 E617). */
    onkey?: (e: KeyboardEvent) => void;
    /** It's a date (E776): a calendar beside it, naming it so; typed as ever. */
    date?: string;
  } = $props();

  /** Focused, the caret at the end of what's in it, as it's drawn. */
  function ready(box: HTMLInputElement | HTMLTextAreaElement, on: boolean) {
    if (!on) return;
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
  }

  const preview = $derived(fields && value.includes("{") ? resolveFields(value, editor.project, { page: editor.project.pages.find((p) => p.id === editor.pageId) }) : "");
</script>

<div class="field">
  {#if multiline}
    <textarea {value} {placeholder} rows="3" data-codes={fields ? "" : undefined} use:ready={autofocus} onkeydown={(e) => onkey?.(e)} onchange={(e) => onchange(e.currentTarget.value)}></textarea>
  {:else}
    <!-- Cut short, the whole on hover (v0.9 E431). -->
    <input {value} {placeholder} title={value || placeholder} data-codes={fields ? "" : undefined} use:ready={autofocus} onkeydown={(e) => onkey?.(e)} onchange={(e) => onchange(e.currentTarget.value)} />
  {/if}
  {#if date}<DatePick {value} onpick={onchange} label={date} />{/if}
  <button
    class="icon chars"
    class:active={!!editor.open.chars}
    title={fields ? "Characters and fields: copy a field (it always shows the current value) or a drafting character, then paste it here. Or type { in the box, and they're offered there" : "Characters and fields: copy a drafting character, then paste it here"}
    aria-label="Characters and fields"
    onclick={() => (editor.open.chars = true)}><Icon name="chars" size={16} /></button
  >
</div>
{#if preview}<div class="preview">Shows: {preview}</div>{/if}

<style>
  .field {
    display: flex;
    gap: 4px;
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
  /* As the bar's icon buttons are (v0.8 E334). */
  .chars {
    flex: none;
    align-self: flex-start;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 4px;
    border: 1px solid transparent;
    background: none;
    border-radius: 4px;
    color: var(--text);
  }
  .chars:hover {
    background: var(--hover);
  }
  .chars.active {
    background: var(--picked);
    border-color: var(--accent);
    color: var(--on-picked);
  }
  .preview {
    font-size: 11px;
    color: var(--text-3);
  }
</style>
