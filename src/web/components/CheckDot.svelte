<script lang="ts">
  /**
   * What Check has about what's picked, at its Properties' head (v0.9 E495, as drafted): E468's dot, amber for warnings,
   * red where there's an error (the worst of them), with how many. Clicked, its findings are listed under the head, each
   * with ↗ to it in Check. A finding about one of its rows still marks that row (E468). Information isn't counted, as
   * E468's marks don't count it. In Draft's and Panel's Properties, one picked or several.
   */
  import type { Finding } from "../../core/checks";
  import { findingsAbout } from "../../core/grid";
  import type { Editor } from "../editor.svelte";
  import Icon from "./Icon.svelte";
  import { portal } from "../portal";
  import { dismiss } from "../dismiss";

  let { editor, ids }: { editor: Editor; ids: readonly string[] } = $props();
  const about = $derived(findingsAbout(editor.findings, ids));
  const errors = $derived(about.filter((f) => f.level === "error").length);
  const said = $derived([errors ? `${errors} error${errors === 1 ? "" : "s"}` : "", about.length - errors ? `${about.length - errors} warning${about.length - errors === 1 ? "" : "s"}` : ""].filter(Boolean).join(", "));
  let open = $state(false);
  // Another pick closes its list.
  let was = "";
  $effect(() => {
    const now = ids.join(",");
    if (now !== was) open = false;
    was = now;
  });
  /**
   * Its list on the page's body, under the dot, its right edge at the dot's and kept in the window (found driving it: drawn
   * in Properties, a narrow panel cut its words off at the left); a click off it or `Esc` closes it.
   */
  let btn = $state<HTMLElement | undefined>();
  let pane = $state<HTMLElement | undefined>();
  const W = 300;
  const paneAt = () => {
    if (!btn) return "";
    const r = btn.getBoundingClientRect();
    const left = Math.max(8, Math.min(r.right - W, window.innerWidth - W - 8));
    return `left: ${Math.round(left)}px; top: ${Math.round(r.bottom + 4)}px; width: ${W}px; max-height: ${Math.max(120, Math.min(260, window.innerHeight - r.bottom - 16))}px`;
  };
  /** Its words without the sheet it's on, which the head already says. */
  const words = (f: Finding) => f.message.replace(/^Sheet \d+: /, "");
</script>

{#if about.length}
  <span class="ckdot" use:dismiss={{ isOpen: () => open, close: () => (open = false), also: () => [pane] }}>
    <button type="button" class="dotbtn" class:err={errors > 0} aria-expanded={open} title="Check: {said}. Click for what it says" bind:this={btn} onclick={() => (open = !open)}><span class="cdot" class:err={errors > 0}></span>{about.length}</button>
    {#if open}
      <div class="pane" role="list" aria-label="What Check says of it" style={paneAt()} use:portal bind:this={pane}>
        {#each about as f, i (i)}
          <div class="ck" role="listitem">
            <span class="cdot" class:err={f.level === "error"}></span>
            <span class="msg" title={f.message}>{words(f)}</span>
            <button type="button" class="go" title="Show it in Check" aria-label="Show it in Check" onclick={() => ((open = false), editor.showInCheck(f))}><Icon name="goTo" size={14} /></button>
          </div>
        {/each}
      </div>
    {/if}
  </span>
{/if}

<style>
  .ckdot {
    position: relative;
    flex: none;
  }
  .dotbtn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 1px 7px;
    font-size: 12px;
    color: var(--warn);
    border-color: var(--warn);
    background: none;
  }
  .dotbtn.err {
    color: var(--error);
    border-color: var(--error);
  }
  .cdot {
    display: inline-block;
    width: 7px;
    height: 7px;
    flex: none;
    border-radius: 50%;
    background: var(--warn);
  }
  .cdot.err {
    background: var(--error);
  }
  .pane {
    position: fixed;
    z-index: var(--z-popup);
    overflow: auto;
    padding: 4px 0;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    box-shadow: 0 6px 18px var(--shadow);
  }
  .ck {
    display: flex;
    align-items: flex-start;
    gap: 7px;
    padding: 5px 8px;
    font-size: 12px;
    line-height: 1.35;
  }
  .ck .cdot {
    margin-top: 4px;
  }
  .msg {
    flex: 1;
    min-width: 0;
    color: var(--text);
  }
  .go {
    flex: none;
    padding: 1px 3px;
    border: none;
    background: none;
    color: var(--accent);
  }
  .go:hover {
    color: var(--text);
  }
</style>
