<script lang="ts">
  import { fieldChoices, resolveFields } from "../../core/fields";
  import type { Editor } from "../editor.svelte";

  /** A text input for labels, with a picker that inserts every field a text can take (v0.8 E176): the project's, then plant's. */
  let {
    editor,
    value,
    placeholder = "",
    onchange,
    multiline = false,
  }: { editor: Editor; value: string; placeholder?: string; onchange: (v: string) => void; multiline?: boolean } = $props();

  let input: HTMLInputElement | HTMLTextAreaElement | undefined = $state();
  const preview = $derived(value.includes("{") ? resolveFields(value, editor.project) : "");

  function insert(field: string) {
    if (!input) return;
    const at = input.selectionStart ?? input.value.length;
    const next = input.value.slice(0, at) + field + input.value.slice(input.selectionEnd ?? at);
    onchange(next);
  }
</script>

<div class="field">
  {#if multiline}
    <textarea bind:this={input} {value} {placeholder} rows="3" onchange={(e) => onchange(e.currentTarget.value)}></textarea>
  {:else}
    <input bind:this={input} {value} {placeholder} onchange={(e) => onchange(e.currentTarget.value)} />
  {/if}
    <select
      title="Insert a field: it always shows the current value (plant tag, project title…)"
      value=""
      onchange={(e) => {
        const v = e.currentTarget.value;
        e.currentTarget.value = "";
        if (v) insert(v);
      }}
    >
      <option value="">+ field</option>
      <!-- Each field by its name, with what it gives now (v0.8 E176). -->
      {#each fieldChoices(editor.project) as g (g.group)}
        <optgroup label={g.group}>
          {#each g.fields as f (f.field)}<option value={f.field}>{f.name}{f.now ? ` · ${f.now}` : ""}</option>{/each}
        </optgroup>
      {/each}
    </select>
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
  .field select {
    width: 78px;
    flex: none;
  }
  .preview {
    font-size: 11px;
    color: var(--text-3);
  }
</style>
