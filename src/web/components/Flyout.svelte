<script lang="ts">
  import { ruleBusy } from "../rulebusy.svelte";
  /**
   * The picked thing's fly-out (v0.8 E348, R49; after E321's point panel): the third column of every Design view, a
   * list, a page and this. Where the window is wide enough for all three (1460 px: the list, a page of 720 and this),
   * it stands beside the page and makes it narrower, never covering it, so a row's columns stay in sight while it's
   * set up; in a narrower window it lies over the page's right, shadowed, the list still in sight. Its head is an
   * icon tile (`accent` on `picked`), its title and a line under it; ✕ or Esc closes it.
   * The page it's in is a row (`display: flex`, `position: relative`) with the page's own column first.
   */
  import type { Snippet } from "svelte";
  import { tick } from "svelte";
  import { flyoutFocus, focusables } from "../flyfocus";
  import { held } from "../keys";
  import Icon from "./Icon.svelte";
  import type { IconName } from "../icons";

  let {
    title,
    hint = "",
    icon = "setup",
    onclose,
    children,
    tabs,
    foot,
    done = false,
    remove,
    doneOff,
  }: {
    title: string;
    hint?: string;
    icon?: IconName;
    onclose: () => void;
    children: Snippet;
    tabs?: Snippet;
    foot?: Snippet;
    /** A set-up's *Done*, blue, at its foot's right (v0.9 E305, R54's P15): it keeps what's set and closes, as ✕ does. */
    done?: boolean;
    /** Its *Delete*, red, at its foot's left (v0.9 E335): one foot for every fly-out with one. */
    remove?: { label: string; run: () => void };
    /** Why *Done* is greyed (v0.9 E290: network equipment needs its description), where it is. */
    doneOff?: string;
  } = $props();
  /** Wide enough for the list, a page of 720 and the fly-out side by side (ruled 12 Dec 2026: a 1920 × 1080 laptop). */
  const FLYOUT_BESIDE = 1460;
  let w = $state(typeof window === "undefined" ? 1920 : window.innerWidth);
  /** Esc closes it, and nothing else (v0.8 E348): a window open over Design closes first, as Esc always had it; a box
   *  being typed in keeps its Esc. Caught before EditorView's, so the thing it's for stays picked. A box that takes Esc
   *  for itself (`data-own-esc`: a description being typed over goes back to its words, v0.9 E617) keeps it too. */
  $effect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (document.querySelector('.window[role="dialog"]:not(.away)')) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "SELECT" || t.isContentEditable || t.closest("[data-own-esc]"))) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      close();
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  });

  /**
   * The keyboard moves into it as it opens (v0.9 E338): onto its open step's first box, else its first step still to
   * set, else its name or description box. What opened it (a button, a list's row) is kept, and closed by Esc, ✕ or
   * *Done* the keyboard goes back there. Tab goes through the fly-out first, then on to the page: nothing's trapped.
   */
  let aside: HTMLElement | undefined = $state();
  const opener = typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null);
  $effect(() => {
    void tick().then(() => {
      const to = aside ? flyoutFocus(aside) : null;
      to?.focus({ preventScroll: true });
    });
  });
  function close() {
    onclose();
    if (opener && opener.isConnected && opener !== document.body) void tick().then(() => opener.focus({ preventScroll: true }));
  }
  /** Its keys on the fly-out itself, not on the window (a region takes no handler of its own in markup). */
  $effect(() => {
    const el = aside;
    if (!el) return;
    el.addEventListener("keydown", onkey);
    return () => el.removeEventListener("keydown", onkey);
  });
  /** Tab off its last stop goes on to the page beside it (E338), not round to the top of the window. */
  function onkey(e: KeyboardEvent) {
    if (e.key !== "Tab" || held(e, "fly-back") || !aside) return;
    const own = focusables(aside);
    if (document.activeElement !== own[own.length - 1]) return;
    const page = aside.previousElementSibling as HTMLElement | null;
    const next = page ? focusables(page)[0] : undefined;
    if (!next) return;
    e.preventDefault();
    next.focus();
  }
</script>

<svelte:window bind:innerWidth={w} />

<aside class="fly" class:over={w < FLYOUT_BESIDE} role="region" aria-label={title} bind:this={aside}>
  <div class="fhead">
    <span class="tile"><Icon name={icon} size={16} /></span>
    <div class="ftitle">
      <strong>{title}</strong>
      {#if hint}<span class="fhint">{hint}</span>{/if}
    </div>
    <button class="x" title="Close (Esc)" onclick={close}>✕</button>
  </div>
  {#if tabs}<div class="ftabs">{@render tabs()}</div>{/if}
  <div class="fbody">{@render children()}</div>
  {#if foot}<div class="ffoot">{@render foot()}</div>
  {:else if done || remove}
    <!-- One foot for every set-up (v0.9 E305, E335; P15): *Delete*, red, at its left, *Done*, blue, at its right. -->
    <div class="ffoot std">
      {#if remove}<button class="danger" onclick={remove.run}>{remove.label}</button>{/if}
      <span class="grow"></span>
      {#if done}<button class="done" class:plain={ruleBusy.n > 0} disabled={!!doneOff} onclick={close} title={doneOff ?? "Done: what's set is kept, and it closes"}>Done</button>{/if}
    </div>
  {/if}
</aside>

<style>
  .fly {
    flex: none;
    width: 380px;
    display: flex;
    flex-direction: column;
    min-height: 0;
    background: var(--panel);
    border-left: 2px solid var(--accent);
  }
  /* A narrower window: over the page's right, shadowed (v0.8 E348). */
  .fly.over {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: min(380px, 90%);
    z-index: 5;
    box-shadow: -6px 0 16px var(--shadow);
  }
  .fhead {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 10px 12px 6px;
  }
  /* Icon tiles only on heads (v0.8 E348): `accent` on `picked`. */
  .tile {
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border-radius: 6px;
    background: var(--picked);
    color: var(--accent);
    flex: none;
  }
  .ftitle {
    display: flex;
    flex-direction: column;
    min-width: 0;
    flex: 1;
  }
  .fhint {
    font-size: 12px;
    color: var(--text-3);
  }
  .ftabs {
    display: flex;
    gap: 2px;
    padding: 0 12px;
    border-bottom: 1px solid var(--line);
  }
  .fbody {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding: 8px 12px 12px;
  }
  /* Its own buttons at its foot (v0.8 E348: *New plant*'s *Done*), in sight however long its body. */
  .ffoot {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    padding: 8px 12px;
    border-top: 1px solid var(--line);
  }
  .ffoot .grow {
    flex: 1;
  }
  /* Blue, as what keeps your work is (R54's P13). */
  .ffoot .done {
    background: var(--fill);
    color: var(--on-fill);
    border-color: var(--fill);
    font-weight: 600;
  }
  /* Plain while a point's rule is built (v0.9 E304): the rule's *Done* is the one blue. */
  .ffoot .done.plain {
    background: none;
    color: var(--text);
    border-color: var(--line-strong);
    font-weight: normal;
  }
  .x {
    border: none;
    background: none;
    color: var(--text-2);
    cursor: pointer;
  }
</style>
