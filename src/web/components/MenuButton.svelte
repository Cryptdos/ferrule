<script lang="ts">
  /**
   * A menu button (P23; v0.9 E321, E324): a button that opens a list to pick one from, as `+ Network ▾` and
   * `+ Module ▾` do, in place of a list box that looks and acts differently. It closes as every menu Ferrule draws
   * does (a click outside, Escape, a pick); one at the right of the window opens leftward, under its button. With an
   * `icon`, on a bar (Panel's *Export*, v0.9 E427), it's drawn as the bar's other buttons are, as the Buttons setting says.
   * Its items can say which is in use, sit under the one before, or be greyed with why (Panel's views, v0.9 E429).
   * `bare`, with an `icon`: an icon and its ▾ alone, as the bar's icon buttons are (Panel's views, v0.9 E456), its
   * label its name to a screen reader.
   */
  import { fixedAt } from "../fixedat";
  import { dismiss } from "../dismiss";
  import type { IconName } from "../icons";
  import LabelButton from "./LabelButton.svelte";
  import Icon from "./Icon.svelte";

  export interface MenuItem {
    key: string;
    label: string;
    /** Its hover hint. */
    hint?: string;
    /** A second, dimmer word after it (a tag after a description). */
    sub?: string;
    /** Ticked where it's the one in use (the panel's view, v0.9 E429); a menu where any item says gets a column for the tick. */
    checked?: boolean;
    /** Indented under the one before it, as something of its (*Arrange as net* under *Net*, v0.9 E429). */
    indent?: boolean;
    /** Why it can't be picked now: greyed, the why its hint, a click doing nothing (v0.9 E429). */
    off?: string;
    /** Its icon before its words (network equipment's kinds, v0.9 E662). */
    icon?: IconName;
  }
  let {
    label,
    title = "",
    items,
    onpick,
    disabled = false,
    icon,
    bare = false,
  }: { label: string; title?: string; items: MenuItem[]; onpick: (key: string) => void; disabled?: boolean; icon?: IconName; bare?: boolean } = $props();

  let open = $state(false);
  let at = $state({ x: 0, y: 0 });
  /** What it opens under: its button, or the bar button's box. */
  let btn: HTMLElement | undefined = $state();
  /** A column for the tick where any item says whether it's the one in use (v0.9 E429). */
  const ticks = $derived(items.some((it) => it.checked !== undefined));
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
  {#if icon && bare}
    <button bind:this={btn} class="bare" class:active={open} {disabled} onclick={toggle} title={title || label} aria-label={label} aria-haspopup="menu" aria-expanded={open}><Icon name={icon} size={18} /><span class="caret" aria-hidden="true">▾</span></button>
  {:else if icon}
    <span class="anchor" bind:this={btn}><LabelButton {icon} {label} {title} active={open} {disabled} onclick={toggle} /></span>
  {:else}
    <button bind:this={btn} class:active={open} {disabled} onclick={toggle} {title} aria-haspopup="menu" aria-expanded={open}>{label}</button>
  {/if}
  {#if open}
    <div class="menu" role="menu" use:fixedAt={at} style:max-width="{WIDE}px">
      {#each items as it (it.key)}
        <button class="item" class:indent={it.indent} class:off={!!it.off} role={it.checked !== undefined ? "menuitemradio" : "menuitem"} aria-checked={it.checked !== undefined ? it.checked : undefined} aria-disabled={it.off ? "true" : undefined} title={it.off ?? it.hint ?? ""} onclick={() => !it.off && pick(it.key)}>{#if ticks}<span class="tick">{it.checked ? "✓" : ""}</span>{/if}{#if it.icon}<span class="ico"><Icon name={it.icon} size={16} /></span>{/if}{it.label}{#if it.sub}<span class="sub">{it.sub}</span>{/if}</button>
      {/each}
    </div>
  {/if}
</div>

<style>
  /* An item's icon (v0.9 E662): before its words, in its colour. */
  .ico {
    display: inline-flex;
    vertical-align: -3px;
    margin-right: 6px;
  }
  .wrap {
    position: relative;
    display: inline-block;
  }
  .anchor {
    display: inline-flex;
  }
  /* An icon and its ▾ (v0.9 E456), as the bar's icon buttons are drawn. */
  .bare {
    display: flex;
    align-items: center;
    gap: 1px;
    padding: 4px 3px 4px 4px;
    border: 1px solid transparent;
    background: none;
    border-radius: 4px;
    color: var(--text);
  }
  .bare:hover:not(:disabled) {
    background: var(--hover);
  }
  .bare.active {
    background: var(--picked);
    border-color: var(--accent);
    color: var(--on-picked);
  }
  .bare .caret {
    font-size: 10px;
    line-height: 1;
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
  .item.indent {
    padding-left: 22px;
  }
  .item.off {
    color: var(--text-3);
    cursor: default;
  }
  .item.off:hover {
    background: none;
  }
  .tick {
    display: inline-block;
    width: 16px;
    color: var(--accent);
  }
  .sub {
    color: var(--text-3);
    margin-left: 6px;
  }
</style>
