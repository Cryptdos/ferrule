<script lang="ts" module>
  /** Its tab while it's open (v0.8 E334); what's open isn't kept between sessions. */
  let lastTab: "chars" | "fields" = "chars";
</script>

<script lang="ts">
  /**
   * *Characters and fields* (v0.8 E334, in place of E306's picker): a window on the window handler, two tabs,
   * **Characters** and **Fields**, and a search over them. A left click copies what's clicked (a character, or a
   * field's short code) to the clipboard and a toast says so; it's pasted with Ctrl+V into any box that takes it.
   * Where the browser won't let a page copy (Ferrule reached over plain http from another PC), each shows its text in
   * a read-only box instead, a click selecting it whole for Ctrl+C: told apart by whether the page is offered the
   * clipboard (`isSecureContext`), not by the address.
   */
  import { DRAFTING_CHARACTERS, fieldChoices, type FieldChoice } from "../../core/fields";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";
  import Swatch from "./Swatch.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  let tab: "chars" | "fields" = $state(lastTab);
  $effect(() => {
    lastTab = tab;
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

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      editor.flash(`Copied ${text}`, undefined, { timed: true });
    } catch {
      editor.flash("The browser didn't let Ferrule copy that", undefined, { tone: "warning", timed: true });
    }
  }
  const selectAll = (e: Event) => (e.currentTarget as HTMLInputElement).select();
</script>

<Modal title="Characters and fields" store="chars" width={420} {onclose}>
  <div class="cf">
    <div class="tabs" role="tablist" aria-label="Characters and fields">
      <button role="tab" aria-selected={tab === "chars"} class:on={tab === "chars"} onclick={() => (tab = "chars")}>Characters</button>
      <button role="tab" aria-selected={tab === "fields"} class:on={tab === "fields"} onclick={() => (tab = "fields")}>Fields</button>
    </div>
    <input class="search" type="search" placeholder="Search" bind:value={search} aria-label="Search characters and fields" />
    {#if canCopy}
      <p class="how">Click one to copy it, then paste it with <kbd>Ctrl+V</kbd> into any box that takes it.</p>
    {:else}
      <p class="how warn">This browser won't let the page copy for you here (Ferrule opened from another PC). Click a box to select it, then <kbd>Ctrl+C</kbd>.</p>
    {/if}
    <div class="body">
      {#if tab === "chars"}
        <div class="chars">
          {#each chars as c (c.char)}
            {#if canCopy}
              <button class="char" title="{c.name}: click to copy" aria-label="Copy {c.name}" onclick={() => void copy(c.char)}>{c.char}</button>
            {:else}
              <input class="char box" readonly value={c.char} title={c.name} aria-label={c.name} onclick={selectAll} onfocus={selectAll} />
            {/if}
          {/each}
        </div>
        {#if !chars.length}<p class="none">No character matches.</p>{/if}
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
  {#if canCopy}
    <button class="field" title="Click to copy {f.field}" onclick={() => void copy(f.field)}>
      <span class="name">{f.of && f.name.startsWith(`${f.of} `) ? f.name.slice(f.of.length + 1) : f.name}</span>
      <span class="now">{#if f.colour}<Swatch code={f.colour} /> {/if}{f.now || "–"}</span>
    </button>
  {:else}
    <label class="field">
      <span class="name">{f.of && f.name.startsWith(`${f.of} `) ? f.name.slice(f.of.length + 1) : f.name}<span class="now">&nbsp;· {#if f.colour}<Swatch code={f.colour} /> {/if}{f.now || "–"}</span></span>
      <input class="box" readonly value={f.field} onclick={selectAll} onfocus={selectAll} />
    </label>
  {/if}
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
  .char.box {
    width: 100%;
    box-sizing: border-box;
    font-size: 20px;
    text-align: center;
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
  label.field {
    flex-direction: column;
    align-items: stretch;
    gap: 2px;
  }
  .field .now {
    color: var(--text-3);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 60%;
  }
  .box {
    font-family: monospace;
    font-size: 12px;
  }
  .none {
    color: var(--text-3);
    font-size: 13px;
  }
</style>
