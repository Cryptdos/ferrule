<script lang="ts">
  /**
   * A menu button (P23; v0.9 E321, E324): a button that opens a list to pick one from, as `+ Network ▾` and
   * `+ Module ▾` do, in place of a list box that looks and acts differently. It closes as every menu Ferrule draws
   * does (a click outside, Escape, a pick); one at the right of the window opens leftward, under its button. With an
   * `icon`, on a bar (Panel's *Export*, v0.9 E427), it's drawn as the bar's other buttons are, as the Buttons setting says.
   */
  import { fixedAt } from "../fixedat";
  import { dismiss } from "../dismiss";
  import type { IconName } from "../icons";
  import LabelButton from "./LabelButton.svelte";

  export interface MenuItem {
    key: string;
    label: string;
    /** Its hover hint. */
    hint?: string;
    /** A second, dimmer word after it (a tag after a description). */
    sub?: string;
  }
  let {
    label,
    title = "",
    items,
    onpick,
    disabled = false,
    icon,
  }: { label: string; title?: string; items: MenuItem[]; onpick: (key: string) => void; disabled?: boolean; icon?: IconName } = $props();

  let open = $state(false);
  let at = $state({ x: 0, y: 0 });
  /** What it opens under: its button, or the bar button's box. */
  let btn: HTMLElement | undefined = $state();
  /** The widest a menu is drawn; one opened near the window's right edge is moved left to fit. */
  const WIDE = 280;
  function toggle() {
    if (!open && btn) {
      const r = btn.getBoundingClientRect();
      at = { x: Math.max(8, Math.min(r.left, window.innerWidth - WIDE - 8)), y: r.bottom + 4 };
    }
    open = !open;
  }
  function pick(key: string) {
    open = false;
    onpick(key);
  }
</script>

<div class="wrap" use:dismiss={{ isOpen: () => open, close: () => (open = false) }}>
  {#if icon}
    <span class="anchor" bind:this={btn}><LabelButton {icon} {label} {title} active={open} {disabled} onclick={toggle} /></span>
  {:else}
    <button bind:this={btn} class:active={open} {disabled} onclick={toggle} {title} aria-haspopup="menu" aria-expanded={open}>{label}</button>
  {/if}
  {#if open}
    <div class="menu" role="menu" use:fixedAt={at} style:max-width="{WIDE}px">
      {#each items as it (it.key)}
        <button class="item" role="menuitem" title={it.hint ?? ""} onclick={() => pick(it.key)}>{it.label}{#if it.sub}<span class="sub">{it.sub}</span>{/if}</button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .wrap {
    position: relative;
    display: inline-block;
  }
  .anchor {
    display: inline-flex;
  }
  .menu {
    position: fixed;
    z-index: var(--z-popup); /* over every window (v0.9 E64) */
    min-width: 200px;
    max-height: 60vh;
    overflow-y: auto;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    box-shadow: 0 6px 20px var(--shadow);
    padding: 6px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .item {
    text-align: left;
    border: none;
    background: none;
    padding: 4px 8px;
    border-radius: 4px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .item:hover {
    background: var(--picked);
  }
  .sub {
    color: var(--text-3);
    margin-left: 6px;
  }
</style>
