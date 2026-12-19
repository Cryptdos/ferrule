<script lang="ts">
  /**
   * The hotbar (v0.9 E76): six squares across the foot of the sheet's tile (v0.9 E202), centred on it, one bar for each workbench with a list (Draft,
   * Annotate, Layout), empty to start. A part or tool dragged from the list onto a square sets it (one dropped on a
   * full square replaces it); a square's part dragged off the bar clears it. Keys 1 to 6 pick them, as a click on a
   * square does. Translucent, and more so while something is held; always there, and nothing is placed through it.
   */
  import type { Editor } from "../editor.svelte";
  import Icon from "./Icon.svelte";
  import SymbolIcon from "./SymbolIcon.svelte";
  import { GA_TOOLS, PART_KEYS, barBench, paletteItems, partKeys, pickItem, setSlot } from "../partkeys";
  import { saveSettings, settings } from "../settings.svelte";
  import { hot, startDrag } from "../hotbar.svelte";

  let { editor }: { editor: Editor } = $props();

  const bench = $derived(editor.live ? null : barBench(editor.mode));
  const slots = $derived(bench ? partKeys(bench, settings.bar) : []);
  /** What a square holds, to draw it: its name and its picture. */
  const itemOf = (key: string) => {
    if (!key || !bench) return null;
    if (bench === "layout") {
      const t = GA_TOOLS.find((x) => x.tool === key);
      return t ? { name: t.name, icon: t.icon as string, symbol: undefined, active: editor.tool === t.tool } : null;
    }
    const it = paletteItems(bench).find((x) => x.key === key);
    if (!it) return null;
    const active = it.tool ? editor.tool === it.tool : editor.tool === "place" && editor.placeSymbol === it.symbol;
    return { name: it.name, icon: it.icon as string | undefined, symbol: it.icon ? undefined : it.symbol, active };
  };
  /** Something's held to place or draw: the bar goes more see-through. */
  const holding = $derived(editor.tool !== "select");
  let over: number | null = $state(null);

  const takes = () => !!hot.drag && hot.drag.bench === bench;
  function drop(e: DragEvent, i: number) {
    over = null;
    if (!takes() || !bench) return;
    e.preventDefault();
    settings.bar = setSlot(settings.bar, bench, i, hot.drag!.key);
    saveSettings();
    hot.drag = null;
  }
  /** A square's part let go anywhere but a square: taken off the bar. */
  function dragEnd(e: DragEvent, i: number) {
    const d = hot.drag;
    hot.drag = null;
    if (!bench || !d || d.from !== "bar") return;
    if (e.dataTransfer?.dropEffect === "none") {
      settings.bar = setSlot(settings.bar, bench, i, "");
      saveSettings();
    }
  }
</script>

{#if settings.hotbar && bench}
  <div class="hotbar" class:holding class:taking={takes()} role="toolbar" aria-label="Hotbar">
    {#each Array.from({ length: PART_KEYS }, (_, i) => i) as i (i)}
      {@const key = slots[i] ?? ""}
      {@const it = itemOf(key)}
      <div
        class="sq"
        class:full={!!it}
        class:active={it?.active}
        class:over={over === i}
        role="button"
        tabindex="-1"
        title={it ? `${it.name} (${i + 1}). Drag it off the bar to clear the square` : `Square ${i + 1}: drag a part here from the list, then press ${i + 1} to pick it`}
        draggable={it ? "true" : "false"}
        ondragstart={(e) => it && bench && startDrag(e, { bench, key, from: "bar", slot: i })}
        ondragend={(e) => dragEnd(e, i)}
        ondragover={(e) => {
          if (!takes()) return;
          e.preventDefault();
          if (e.dataTransfer) e.dataTransfer.dropEffect = hot.drag?.from === "bar" ? "move" : "copy";
          over = i;
        }}
        ondragleave={() => (over = over === i ? null : over)}
        ondrop={(e) => drop(e, i)}
        onclick={() => it && bench && pickItem(editor, bench, key, { toggle: true })}
        onkeydown={() => {}}>
        <span class="n">{i + 1}</span>
        {#if it}
          <span class="pic">
            {#if it.symbol}<SymbolIcon symbol={it.symbol} size={22} />{:else if it.icon}<Icon name={it.icon as never} size={18} />{/if}
          </span>
        {/if}
      </div>
    {/each}
  </div>
{/if}

<style>
  .hotbar {
    position: absolute;
    left: 50%;
    bottom: 14px;
    transform: translateX(-50%);
    z-index: 20;
    display: flex;
    /* In a tile too narrow for it, on two rows or more (v0.9 E202). */
    flex-wrap: wrap;
    justify-content: center;
    width: max-content;
    max-width: calc(100% - 12px);
    box-sizing: border-box;
    gap: 4px;
    padding: 4px;
    border-radius: 6px;
    background: color-mix(in srgb, var(--panel) 70%, transparent);
    border: 1px solid var(--line);
    opacity: 0.85;
    transition: opacity 0.12s;
  }
  .hotbar:hover,
  .hotbar.taking {
    opacity: 1;
  }
  .hotbar.holding:not(:hover) {
    opacity: 0.4;
  }
  .sq {
    position: relative;
    width: 40px;
    height: 40px;
    border-radius: 4px;
    border: 1px dashed var(--line-strong);
    background: color-mix(in srgb, var(--button) 50%, transparent);
    display: grid;
    place-items: center;
    color: var(--text);
  }
  .sq.full {
    border-style: solid;
    background: var(--button);
    cursor: pointer;
  }
  .sq.active {
    border-color: var(--accent);
    background: var(--picked);
  }
  .sq.over {
    border: 2px solid var(--accent);
  }
  .n {
    position: absolute;
    top: 1px;
    left: 3px;
    font-size: 10px;
    color: var(--text-3);
    pointer-events: none;
  }
  .pic {
    display: grid;
    place-items: center;
    pointer-events: none;
  }
</style>
