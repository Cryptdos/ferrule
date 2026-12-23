<script lang="ts">
  /**
   * A plant's or a module's terminals at its page's foot (v0.8 E320; a module's by v0.9 E136, in place of a window): one
   * line, each id a chip; a click opens the table upward, over the page, and folds it again. Edited in the table. Opened
   * or folded by hand for the thing it was done on; another picked goes back to what it says itself. What it says is
   * worked out here, for a plant and a module alike (v0.9 E395: a module's said only how many): how many and how they
   * stand with its device's, amber and open by itself where they differ or a point has none, and Check's dot where a
   * finding about it names a terminal.
   */
  import type { PlantItem } from "../../core/model";
  import { terminalsLine } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import TerminalsBody from "./TerminalsBody.svelte";

  let { editor, item, open = $bindable(false) }: { editor: Editor; item: PlantItem; open?: boolean } = $props();

  const line = $derived(terminalsLine(editor.project, item));
  const said = $derived(line.said);
  const warn = $derived(line.warn);
  /** Check's dot on its line (v0.8 E348): a finding about it that names a terminal. */
  const flag = $derived.by(() => {
    const fs = editor.findings.filter((f) => f.level !== "info" && f.design?.plant === item.id && /terminal/i.test(f.message));
    return fs.length ? { level: fs.some((f) => f.level === "error") ? "error" : "warning", text: fs.map((f) => f.message).join("\n") } : undefined;
  });

  let hand = $state<{ id: string; open: boolean } | null>(null);
  const shown = $derived(hand?.id === item.id ? hand.open : line.auto);
  $effect(() => {
    open = shown;
  });
  // Asked for from a point's *Terminals* (`editor.openTerminals`).
  $effect(() => {
    if (editor.terminalsAsk !== item.id) return;
    hand = { id: item.id, open: true };
    editor.terminalsAsk = "";
  });
  export function toggle(): void {
    hand = { id: item.id, open: !shown };
  }
</script>

<div class="tfoot" class:open={shown}>
  {#if shown}
    <div class="tpanel" role="region" aria-label="Terminals"><TerminalsBody {editor} id={item.id} /></div>
  {/if}
  <button class="tline" class:warn aria-expanded={shown} onclick={toggle} title={shown ? "Fold its terminals away" : "Open its terminals, over the page"}>
    <span class="caret">{shown ? "▾" : "▸"}</span>
    <span class="tk">Terminals</span>
    <span class="n">{said}</span>
    {#if flag}<span class="tdot {flag.level}" title={flag.text}></span>{/if}
    {#if !shown}
      <span class="chips">{#each (item.terminals ?? []).slice(0, 24) as t (t)}<span class="chip">{t}</span>{/each}{#if (item.terminals ?? []).length > 24}<span class="more">+{(item.terminals ?? []).length - 24}</span>{/if}</span>
    {/if}
  </button>
</div>

<style>
  /* Its terminals at the foot (v0.8 E320): one line; open, the table rises over the points from it. */
  .tfoot {
    position: relative;
    border-top: 1px solid var(--line);
    background: var(--panel);
  }
  .tpanel {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 100%;
    max-height: min(60vh, 520px);
    overflow: auto;
    padding: 8px 12px;
    background: var(--panel);
    border-top: 2px solid var(--accent);
    box-shadow: 0 -6px 16px var(--shadow);
    z-index: 4;
  }
  .tline {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 6px 12px;
    border: none;
    border-radius: 0;
    background: none;
    color: var(--text-2);
    cursor: pointer;
    text-align: left;
    overflow: hidden;
    white-space: nowrap;
  }
  .tline .tk {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .tline .n {
    font-size: 12px;
    color: var(--text-3);
  }
  .tline.warn .n {
    color: var(--warn);
  }
  .caret {
    font-size: 10px;
    width: 10px;
  }
  .chips {
    display: flex;
    gap: 4px;
    overflow: hidden;
  }
  .chip {
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 0 7px;
    font-size: 12px;
    color: var(--text);
  }
  .more {
    font-size: 12px;
    color: var(--text-3);
  }
  .tdot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex: none;
  }
  .tdot.error {
    background: var(--error);
  }
  .tdot.warning {
    background: var(--warn);
  }
</style>
