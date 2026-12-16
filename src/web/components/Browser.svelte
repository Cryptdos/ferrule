<script lang="ts">
  import type { Editor } from "../editor.svelte";
  import GaPanel from "./GaPanel.svelte";
  import Icon from "./Icon.svelte";
  import Palette from "./Palette.svelte";
  import SheetTree from "./SheetTree.svelte";

  /**
   * The floating browser over the left of the drawing: sheets (each folding
   * open to what's on it) and the workbench's parts. Folds away to a tab.
   */
  let { editor, width = $bindable(0), onplace }: { editor: Editor; width?: number; onplace?: () => void } = $props();

  const KEY = "ferrule.browser";
  type State = { shown: boolean; sheets: boolean; parts: boolean };
  function load(): State {
    try {
      return { shown: true, sheets: true, parts: true, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
    } catch {
      return { shown: true, sheets: true, parts: true };
    }
  }
  let st: State = $state(load());
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(st));
    } catch {
      /* storage may be unavailable */
    }
  }
  let el: HTMLDivElement | undefined = $state();
  $effect(() => {
    if (!el) return;
    const ro = new ResizeObserver(() => (width = st.shown && el ? el.offsetWidth + 8 : 0));
    ro.observe(el);
    return () => ro.disconnect();
  });
  $effect(() => {
    if (!st.shown) width = 0;
  });

  /**
   * *Sheets*' height (v0.9 E15): its bottom border dragged, up to 75% of the browser's, kept with the project's view
   * on this computer. Unset, it takes what its list needs, up to 55%.
   */
  const sheetsKey = () => `ferrule.browser.sheets.${new URLSearchParams(location.search).get("project") ?? ""}`;
  function loadSheetsH(): number | null {
    try {
      const v = Number(localStorage.getItem(sheetsKey()));
      return v > 0 ? Math.min(0.75, Math.max(0.15, v)) : null;
    } catch {
      return null;
    }
  }
  let sheetsH: number | null = $state(loadSheetsH());
  let sheetsEl: HTMLElement | undefined = $state();
  function dragSheets(e: PointerEvent) {
    const room = el?.parentElement?.clientHeight;
    if (!sheetsEl || !room) return;
    e.preventDefault();
    const top = sheetsEl.getBoundingClientRect().top;
    const most = room - 16;
    const move = (m: PointerEvent) => (sheetsH = Math.min(0.75, Math.max(0.15, (m.clientY - top) / most)));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      try {
        if (sheetsH) localStorage.setItem(sheetsKey(), String(Math.round(sheetsH * 1000) / 1000));
      } catch {
        /* storage may be unavailable */
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }
  /** *Panel* (v0.9 E15): how many surfaces, and whether one is open. */
  const surfaces = $derived(editor.project.pages.filter((p) => p.surface).length);

  const partsTitle = $derived(editor.mode === "ga" ? "Layout tools" : editor.mode === "annotate" ? "Annotations" : "Parts");
  const hasParts = $derived(editor.mode !== "simulate");
</script>

{#if st.shown}
  <!-- Full height once Sheets has been sized (v0.9 E15), so its share is of the browser's height and Parts fills the rest. -->
  <div class="browser" bind:this={el} style:height={sheetsH && hasParts && st.parts && st.sheets ? "calc(100% - 16px)" : undefined}>
    <div class="head">
      <span>Browser</span>
      <button class="icon" title="Fold the browser away" onclick={() => ((st.shown = false), save())}><Icon name="collapse" size={14} /></button>
    </div>
    <!-- *Panel* (v0.9 E15): the panel's canvas, in place of the Panel group in Sheets. -->
    <button
      class="panel"
      class:on={!!editor.page.surface}
      disabled={!surfaces}
      onclick={() => editor.openPanel()}
      title={surfaces ? "The panel's canvas: every surface at 1 to 1, where it's placed" : "No surfaces yet: add the backplate, a door or its inside with Surface… under ▾ in Sheets"}
    >
      <Icon name="ga" size={14} /> Panel <span class="count">{surfaces ? `${surfaces} surface${surfaces === 1 ? "" : "s"}` : "none yet"}</span>
    </button>
    <section
      bind:this={sheetsEl}
      class:grow={!hasParts || !st.parts}
      class:open={st.sheets}
      style:max-height={sheetsH && hasParts && st.parts && st.sheets ? `${sheetsH * 100}%` : undefined}
      style:height={sheetsH && hasParts && st.parts && st.sheets ? `${sheetsH * 100}%` : undefined}
    >
      <button class="sec" onclick={() => ((st.sheets = !st.sheets), save())}>{st.sheets ? "▾" : "▸"} Sheets</button>
      {#if st.sheets}<SheetTree {editor} />{/if}
    </section>
    {#if hasParts && st.parts && st.sheets}
      <!-- Its border dragged (v0.9 E15): Sheets taller or shorter, Parts the rest. -->
      <div class="sizer" role="separator" aria-orientation="horizontal" title="Drag: Sheets taller or shorter" onpointerdown={dragSheets}></div>
    {/if}
    {#if hasParts}
      <section class="grow" class:open={st.parts}>
        <button class="sec" onclick={() => ((st.parts = !st.parts), save())}>{st.parts ? "▾" : "▸"} {partsTitle}</button>
        {#if st.parts}
          <div class="scroll">
            {#if editor.mode === "ga"}<GaPanel {editor} {onplace} />{:else}<Palette {editor} />{/if}
          </div>
        {/if}
      </section>
    {/if}
  </div>
{:else}
  <button class="browser-tab" title="Show the browser: sheets and parts" onclick={() => ((st.shown = true), save())}>
    <Icon name="expand" size={14} /> Browser
  </button>
{/if}

<style>
  .browser {
    position: absolute;
    top: 8px;
    left: 8px;
    /* As tall as what it holds, never past the tile (v0.6 E39): beyond that its lists scroll. */
    max-height: calc(100% - 16px);
    width: 236px;
    z-index: 18;
    display: flex;
    flex-direction: column;
    background: var(--panel);
    backdrop-filter: blur(6px);
    border: 1px solid var(--line);
    border-radius: 6px;
    box-shadow: 0 4px 16px var(--shadow);
    pointer-events: auto;
    min-height: 0;
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px 4px 4px 10px;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-2);
    border-bottom: 1px solid var(--line);
  }
  button.icon {
    border: none;
    background: none;
    padding: 3px;
    color: var(--text-2);
    border-radius: 3px;
  }
  button.icon:hover {
    background: var(--hover);
  }
  section {
    display: flex;
    flex-direction: column;
    min-height: 0;
    flex: 0 1 auto;
    max-height: 55%;
    border-bottom: 1px solid var(--line);
  }
  section.grow.open {
    flex: 1 1 auto;
    max-height: none;
  }
  .panel {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 6px 6px 4px;
    padding: 5px 8px;
    border: 1px solid var(--line);
    border-radius: 4px;
    background: var(--button);
    color: var(--text);
    font-size: 12px;
    font-weight: 600;
    text-align: left;
    flex: none;
  }
  .panel.on {
    border-color: var(--accent);
    color: var(--accent);
  }
  .panel .count {
    margin-left: auto;
    font-weight: 400;
    font-size: 11px;
    color: var(--text-3);
  }
  .sizer {
    flex: none;
    height: 5px;
    margin-top: -3px;
    cursor: row-resize;
  }
  .sizer:hover {
    background: var(--hover);
  }
  .sec {
    border: none;
    background: none;
    text-align: left;
    padding: 5px 8px;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-2);
    flex: none;
  }
  .sec:hover {
    background: var(--hover);
  }
  .scroll {
    overflow-y: auto;
    min-height: 0;
  }
  .scroll :global(.palette) {
    background: transparent;
  }
  .browser-tab {
    position: absolute;
    top: 8px;
    left: 8px;
    z-index: 18;
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-2);
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 5px;
    padding: 5px 9px;
    box-shadow: 0 3px 10px var(--shadow);
  }
</style>
