<script lang="ts">
  /**
   * A workbench or menu button (design-v0.3 §8): its name, its name with an
   * icon, or the icon alone, as the Buttons setting says. With the icon
   * alone, its name leads the hover text.
   */
  import type { IconName } from "../icons";
  import { settings } from "../settings.svelte";
  import Icon from "./Icon.svelte";

  let {
    icon,
    label,
    title = "",
    active = false,
    disabled = false,
    compact = false,
    badge = null,
    onclick,
  }: {
    icon: IconName;
    label: string;
    title?: string;
    active?: boolean;
    disabled?: boolean;
    /** Icon only for now, whatever the setting, where the bar is too narrow for names (v0.6 E36). */
    compact?: boolean;
    /** A count on its corner (Check's, v0.6 E31): red for errors, amber for warnings. */
    badge?: { text: string; level: "error" | "warning" } | null;
    onclick: () => void;
  } = $props();

  const mode = $derived(compact ? "icons" : settings.buttons);
  const hover = $derived(mode === "icons" ? (title ? `${label}: ${title}` : label) : title);
</script>

<button class="lb" class:active class:iconly={mode === "icons"} {disabled} title={hover} aria-label={label} {onclick}>
  {#if mode !== "labels"}<Icon name={icon} size={17} />{/if}
  {#if mode !== "icons"}<span>{label}</span>{/if}
  {#if badge}<span class="badge {badge.level}">{badge.text}</span>{/if}
</button>

<style>
  .lb {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    position: relative;
  }
  .badge {
    position: absolute;
    top: -7px;
    right: -7px;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    box-sizing: border-box;
    border-radius: 8px;
    font-size: 10px;
    font-weight: 700;
    line-height: 16px;
    text-align: center;
    color: var(--on-accent);
    pointer-events: none;
    z-index: 1;
  }
  .badge.error {
    background: var(--error);
  }
  .badge.warning {
    background: var(--warn);
  }
  .lb.iconly {
    padding-left: 6px;
    padding-right: 6px;
  }
</style>
