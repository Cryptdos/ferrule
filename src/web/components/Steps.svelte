<script lang="ts" module>
  /** One step of a set-up (v0.8 E348, E346): what it asks, and what's answered. */
  export type StepDef = {
    key: string;
    label: string;
    /** Under its label while it's to come or open: what it asks (*Hardwired, Comms, or both*). */
    hint?: string;
    /** What's set, folded to its line; empty or undefined, it's still to answer. */
    answer?: string;
    /** Whether it's still to set, where the caller counts its steps itself (a point's, v0.9 E130); else an empty answer is. */
    todo?: boolean;
    /** What's still to set, on its dot's hover, a line each (a description's codes to answer, v0.9 E614). */
    todoSaid?: string;
    /** Empties it, back to still to set (v0.9 E132): what was put in for now, to come back to. Only where it holds something. */
    clear?: () => void;
    /** For reference: never counted, never marked (a point's *Measures*, v0.9 E130). */
    optional?: boolean;
    /** Set by itself (one choice left, or from what's above): its line says so. */
    auto?: boolean;
    /** Check's finding about it, by its step (amber or red banner when open, a dot when folded). */
    flag?: { level: "error" | "warning"; text: string };
    /** Kept open though it's answered (v0.9 E289): what was picked asks for more in the step (a plant's power points to tick). */
    hold?: boolean;
    /** An IO type's coloured badge before its answer (v0.9 E319): *AI* green, *DI* blue, *DO* amber, *AO* violet. */
    badge?: "AI" | "DI" | "DO" | "AO" | "PWR" | "COMMS";
  };
</script>

<script lang="ts">
  /**
   * A set-up as steps (v0.8 E348, after E346's point): one step open at a time, numbered; an answered step folds to a
   * line with what's set and *Change*; a step to come is grey, its number in a grey circle. Answering the open step
   * opens the next one still to answer, and so does any pick made by hand in it (v0.9 E289), a default picked again
   * included: the caller's choice calls `picked()` (`stepnext.ts`). *n of m set* and its bar at the top. What each step
   * holds is the caller's: the `body` snippet is drawn for the open step's key.
   */
  import type { Snippet } from "svelte";
  import { tick, untrack } from "svelte";
  import { shortWords } from "../checkdots";
  import { FOLDED, STEP_PICK, afterPick } from "../stepnext";
  import TypeBadge from "./TypeBadge.svelte";
  import Icon from "./Icon.svelte";

  let { steps, open = $bindable(""), body, progress = true }: { steps: StepDef[]; open?: string; body: Snippet<[string]>; progress?: boolean } = $props();

  const answered = (s: StepDef) => (s.todo !== undefined ? !s.todo : !!s.optional || (s.answer !== undefined && s.answer !== ""));
  const counted = $derived(steps.filter((s) => !s.optional));
  /** *Clear* (v0.9 E132): emptied, it's still to set again; it stays folded, as it was asked to be left for later. */
  function clear(s: StepDef) {
    s.clear?.();
    open = NONE;
  }
  /** Every step folded (v0.9 E65: an open step's header clicked), not to be opened again by itself. */
  const NONE = FOLDED;
  /**
   * A pick made by hand in the open step (v0.9 E289): it folds, and the next still to answer opens; none left, every
   * step folds. Once what was picked has been applied, so a step it answers counts as answered.
   */
  async function onPick(key: string) {
    await tick();
    if (open === key) open = afterPick(steps, key, answered);
  }
  /** Listens in a step's body for its picks (v0.9 E289), sent up by `picked()`. */
  function pickIn(node: HTMLElement, key: string) {
    let k = key;
    const on = () => void onPick(k);
    node.addEventListener(STEP_PICK, on);
    return {
      update: (next: string) => void (k = next),
      destroy: () => node.removeEventListener(STEP_PICK, on),
    };
  }
  const done = $derived(counted.filter(answered).length);
  /** Opened with nothing chosen: the first step still to answer; all answered, every one folded to its line. */
  $effect(() => {
    if (open === NONE) return;
    if (!open || !steps.some((s) => s.key === open)) {
      const next = steps.find((s) => !answered(s))?.key ?? "";
      if (untrack(() => open) !== next) untrack(() => (open = next));
    }
  });
  /** The open step answered after it opened: on to the next one still to answer. */
  let wasAnswered = $state<{ key: string; was: boolean }>({ key: "", was: false });
  $effect(() => {
    const s = steps.find((x) => x.key === open);
    if (!s) return;
    const now = answered(s);
    const w = untrack(() => wasAnswered);
    if (w.key !== open) {
      wasAnswered = { key: open, was: now };
      return;
    }
    if (now && !w.was) {
      wasAnswered = { key: open, was: true };
      if (s.hold) return;
      const i = steps.indexOf(s);
      const next = [...steps.slice(i + 1), ...steps.slice(0, i)].find((x) => !answered(x));
      if (next) untrack(() => (open = next.key));
    } else if (!now && w.was) wasAnswered = { key: open, was: false };
  });
</script>

<div class="steps">
  {#if progress}
    <div class="prog" title="{done} of {counted.length} set">
      <span class="bar"><span class="fill" style:width="{counted.length ? (100 * done) / counted.length : 0}%"></span></span>
      <span class="n">{done} of {counted.length} set</span>
    </div>
  {/if}
  {#each steps as s, i (s.key)}
    {@const isOpen = s.key === open}
    {@const ok = answered(s)}
    <div class="step" class:open={isOpen} class:done={ok && !isOpen} data-step={s.key}>
      {#if isOpen}
        <!-- Its header folds it (v0.9 E65), showing what's set on its line; a folded one's line opens it, as before. -->
        <button class="shead" onclick={() => (open = NONE)} title="Fold it">
          <span class="num on">{i + 1}</span>
          <strong>{s.label}</strong>
          {#if s.hint}<span class="hint">{s.hint}</span>{/if}
          {#if !ok}<span class="pt-dot warning" title={s.todoSaid ?? "Still to set"}></span>{/if}
          <span class="fold" aria-hidden="true">▾</span>
        </button>
        {#if s.flag}<p class="banner {s.flag.level}">{s.flag.level === "error" ? "✕" : "⚠"} {s.flag.text}</p>{/if}
        <div class="sbody" use:pickIn={s.key}>{@render body(s.key)}</div>
        {#if s.clear && s.answer}<div class="sfoot"><button class="clear" aria-label="Clear" onclick={() => clear(s)} title="Clear: empty it, still to set again, to come back to. Undo brings it back"><Icon name="eraser" /></button></div>{/if}
      {:else}
        <div class="lrow">
        <!-- A click anywhere on it opens it (v0.9 E329, as a header folds on a click anywhere, P16): no *Change*. -->
        <button class="line" onclick={() => (open = s.key)} title={ok ? `Open it to change its ${s.label.toLowerCase()}` : s.hint ?? s.label}>
          {#if ok && !(s.optional && !s.answer)}<span class="num tick" aria-label="set">✓</span>{:else}<span class="num">{i + 1}</span>{/if}
          <span class="lbl">{s.label}</span>
          <span class="val" class:todo={!s.answer}>{#if s.badge && s.answer}<TypeBadge type={s.badge} />{" "}{/if}{s.answer || (s.hint ?? "")}{#if ok && s.auto}<span class="auto"> · set by itself</span>{/if}</span>
          <!-- A step still to set carries the mark its row's count comes from (v0.9 E130), Check's colour first. -->
          {#if s.flag}<span class="pt-dot {s.flag.level}" title={s.flag.text}></span>{:else if !ok}<span class="pt-dot warning" title={s.todoSaid ?? "Still to set"}></span>{/if}
          <!-- Its warning's words, shortened, on its line (v0.9 E63), not only once it's open. -->
          {#if s.flag}<span class="fwords {s.flag.level}" title={s.flag.text}>{shortWords(s.flag.text)}</span>{/if}
        </button>
        <!-- *Clear* an eraser with its hint (v0.9 E329, P12), shown while the row's hovered. -->
        {#if ok && s.clear && s.answer}<button class="clear" aria-label="Clear" onclick={() => clear(s)} title="Clear: empty it, still to set again, to come back to. Undo brings it back"><Icon name="eraser" /></button>{/if}
        </div>
      {/if}
    </div>
  {/each}
</div>

<style>
  .lrow {
    display: flex;
    align-items: center;
    padding-right: 4px;
  }
  .lrow > .line {
    flex: 1;
    min-width: 0;
  }
  .sfoot {
    display: flex;
    justify-content: flex-end;
    padding: 0 10px 8px;
  }
  /* *Clear*, an eraser (v0.9 E329): small, shown while its row is hovered, to leave the answer its room. */
  .clear {
    flex: none;
    display: inline-grid;
    place-items: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: none;
    border-radius: 4px;
    background: none;
    color: var(--text-2);
  }
  .clear :global(svg) {
    width: 16px;
    height: 16px;
  }
  .clear:hover {
    color: var(--text);
    background: var(--hover);
  }
  .lrow > .clear {
    visibility: hidden;
  }
  .lrow:hover > .clear,
  .lrow > .clear:focus-visible {
    visibility: visible;
  }
  .steps {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .prog {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 4px;
  }
  .bar {
    flex: 1;
    height: 4px;
    border-radius: 2px;
    background: var(--raised);
    overflow: hidden;
  }
  .fill {
    display: block;
    height: 100%;
    background: var(--good);
  }
  .prog .n {
    font-size: 12px;
    color: var(--text-2);
    white-space: nowrap;
  }
  .step {
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
  }
  .step.open {
    border-color: var(--accent);
    padding: 8px 10px 10px;
  }
  .shead {
    display: flex;
    align-items: baseline;
    gap: 8px;
    flex-wrap: wrap;
    width: 100%;
    margin: 0 0 8px;
    padding: 0;
    border: none;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .shead .fold {
    margin-left: auto;
    color: var(--text-3);
    font-size: 11px;
  }
  .shead:hover .fold {
    color: var(--text);
  }
  /* Its warning's words on its folded line (v0.9 E63), the line's full width under the rest, in the level's colour. */
  .fwords {
    grid-column: 2 / -1;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-size: 12px;
  }
  .fwords.warning {
    color: var(--warn);
  }
  .fwords.error {
    color: var(--error);
  }
  .shead .hint {
    font-size: 12px;
    color: var(--text-2);
  }
  .line {
    display: grid;
    grid-template-columns: 22px 9em minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 7px 10px;
    border: none;
    border-radius: 6px;
    background: none;
    text-align: left;
    cursor: pointer;
    color: var(--text);
  }
  .line:hover {
    background: var(--hover);
  }
  .step:not(.done) .lbl {
    color: var(--text-2);
  }
  /* The answer gets the room, and wraps rather than being cut (v0.9 E329). */
  .val {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .val.todo {
    color: var(--text-3);
  }
  .auto {
    color: var(--text-3);
  }
  .num {
    display: inline-grid;
    place-items: center;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    font-size: 11px;
    background: var(--raised);
    color: var(--text-3);
  }
  .num.on {
    background: var(--accent);
    color: var(--on-accent);
    align-self: center;
  }
  .num.tick {
    background: var(--good);
    color: var(--on-accent);
  }
  .pt-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
  /* Check's, by its step (v0.8 E348): a tinted banner, amber or red. */
  .banner {
    margin: 0 0 8px;
    padding: 6px 8px;
    border-radius: 5px;
    font-size: 12px;
  }
  .banner.error {
    background: var(--error-bg);
    color: var(--error);
  }
  .banner.warning {
    background: var(--warn-bg);
    color: var(--warn);
  }
</style>
