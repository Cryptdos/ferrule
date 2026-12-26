<script lang="ts">
  /**
   * A part's *Device* in Draft (v0.9 E225), or that of several alike: the project's devices that suit it and the
   * library's, what doesn't greyed with why, *none yet*, and ***New…***, made from the part as it's drawn. What's
   * offered is what Design's *Device* step offers. A device is changed only in the Devices window (R12, R48).
   */
  import { deviceRows, whyNot } from "../../core/devicerows";
  import { deviceCell, kindColumns, type ProjectDevice } from "../../core/devices";
  import { deviceById } from "../../core/ga";
  import { deviceLibrary } from "../devices.svelte";
  import { dismiss } from "../dismiss";
  import type { Editor } from "../editor.svelte";
  import { giveOffer, newDevice, offersOf, type Offer } from "../newdevice";
  import { popAt } from "../popat";
  import { portal } from "../portal";
  import type { Snippet } from "svelte";

  /** `bare`: held in a row of the property grid (v0.9 E414), its label the row's, on one line, plain until hovered (06:46). */
  /** `noNew`: its *New…* is in its category's heading (v0.9 E432), not beside it. */
  let { editor, keys, devices, kind, after, bare = false, noNew = false }: { editor: Editor; keys: string[]; /** Each one's device, by id. */ devices: (string | undefined)[]; kind: string; after?: Snippet; bare?: boolean; noNew?: boolean } = $props();

  const mixed = $derived(!devices.every((d) => d === devices[0]));
  const dev = $derived(mixed ? undefined : deviceById(editor.project, devices[0]));
  const useLib = $derived(editor.project.useDeviceLibrary !== false);
  let open = $state(false);
  let find = $state("");
  let box: HTMLElement | undefined = $state();
  let list: HTMLElement | undefined = $state();

  function show() {
    open = !open;
    find = "";
    // Read when it's first offered, never as a project opens (R12).
    if (open && useLib) void deviceLibrary.load();
  }
  const rows = $derived(open ? deviceRows(editor.project).filter((r) => keys.includes(r.key)) : []);
  const all = $derived(open ? offersOf(editor.project, useLib && deviceLibrary.loaded ? deviceLibrary.list : [], kind) : []);
  const says = (d: Offer["d"]) => [[d.maker, d.part].filter(Boolean).join(" "), ...kindColumns(kind, [d]).map((c) => deviceCell(d, c, kind)).flatMap((t) => (t.unset || !t.text ? [] : [t.text]))].filter(Boolean).join(" · ");
  const found = (c: Offer) => !find.trim() || `${c.d.name} ${says(c.d)}`.toLowerCase().includes(find.trim().toLowerCase());
  const why = (c: Offer) => whyNot(editor.project, rows, c.d as ProjectDevice);
  const offered = $derived(all.filter((c) => !why(c) && found(c)));
  const not = $derived(all.filter((c) => !!why(c) && found(c)));

  function give(c: Offer | null) {
    open = false;
    giveOffer(editor, keys, c, (id) => deviceLibrary.get(id));
  }
</script>

<div class="device" class:bare use:dismiss={{ isOpen: () => open, close: () => (open = false), also: () => [list] }}>
  {#if !bare}<span class="lab">Device</span>{/if}
  <span class="line">
    <button type="button" class="box" class:unset={!dev && !mixed} bind:this={box} aria-haspopup="listbox" aria-expanded={open} onclick={show} title={keys.length > 1 ? "The real device they are: given to them all" : "The real device it is: its size, what it takes and draws, what it sets on the part"}>
      <span class="txt" title={mixed ? "(mixed)" : (dev?.name ?? "none yet")}>{mixed ? "(mixed)" : (dev?.name ?? "none yet")}</span><span class="caret">▾</span>
    </button>
    {#if !noNew}<button type="button" onclick={() => newDevice(editor, keys)} title={dev ? "A new device, a copy of this one with the part's own terminals and settings over it, opened to be named" : "A device made from the part as it's drawn, and given to it: it opens in the Devices window, its name ready to type over"}>New…</button>{/if}
  </span>
  {#if (dev && !bare) || after}
    <span class="under">
      <!-- In the grid, *Go to device* is a row of its own (v0.9 E414). -->
      {#if dev && !bare}<button class="link" onclick={() => editor.goToDevice(dev.id)} title="Devices… on the Project tab with this device picked, to edit it">Go to device</button>{/if}
      {@render after?.()}
    </span>
  {/if}
  {#if open}
    <div class="list" style={popAt(box, 380)} use:portal bind:this={list}>
      {#if all.length > 8}<input type="search" placeholder="Find a device…" bind:value={find} aria-label="Find a device" />{/if}
      <div role="listbox" aria-label="Device">
        <button type="button" role="option" aria-selected={!dev && !mixed} class:on={!dev && !mixed} onclick={() => give(null)}><span class="name">none yet</span></button>
        {#each offered as c (c.id + (c.lib ? "L" : ""))}
          <button type="button" role="option" aria-selected={!c.lib && dev?.id === c.id} class:on={!c.lib && dev?.id === c.id} onclick={() => give(c)}>
            <span class="name">{c.d.name}{#if c.lib}<span class="pill">library</span>{/if}</span>
            {#if says(c.d)}<span class="says">{says(c.d)}</span>{/if}
          </button>
        {/each}
        {#if useLib && !deviceLibrary.loaded}<p class="hint">Reading the library…</p>{/if}
        {#if !offered.length && !find}<p class="hint">None suits it yet: New… makes one from the part.</p>{/if}
        {#if not.length}
          <div class="sub">Not offered</div>
          {#each not as c (c.id + (c.lib ? "L" : ""))}<div class="off"><span class="name">{c.d.name}{#if c.lib}<span class="pill">library</span>{/if}</span><span class="says">{why(c)}</span></div>{/each}
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .device {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
  }
  /* In a row of the property grid (v0.9 E414; WPF's, 06:46): one line, the box plain until hovered or opened. */
  .device.bare {
    flex: 1;
    min-width: 0;
    flex-direction: row;
    align-items: center;
    gap: 6px;
  }
  .bare .line {
    flex: 1;
    min-width: 0;
    gap: 4px;
  }
  .bare .box {
    min-width: 80px;
    height: 22px;
    padding: 0 4px;
    border: 1px solid transparent;
    border-radius: 3px;
    background: transparent;
    font-size: 12px;
  }
  :global(.row:hover) .bare .box,
  .bare .box[aria-expanded="true"] {
    border-color: var(--line-strong);
  }
  .bare .line > button:not(.box) {
    height: 22px;
    padding: 0 6px;
    border: 0;
    background: none;
    color: var(--accent);
    font-size: 12px;
  }
  .bare .under {
    white-space: nowrap;
  }
  .lab {
    color: var(--text-2);
  }
  .line {
    display: flex;
    gap: 6px;
  }
  .box {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 6px;
    text-align: left;
  }
  .box.unset .txt {
    color: var(--text-3);
  }
  .txt {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .caret {
    color: var(--text-3);
  }
  .under {
    color: var(--text-3);
  }
  .link {
    border: none;
    background: none;
    padding: 0;
    color: var(--accent);
    cursor: pointer;
  }
  .list {
    z-index: var(--z-popup); /* over every window (v0.9 E64) */
    overflow: auto;
    max-width: 340px;
    padding: 4px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    box-shadow: 0 6px 16px var(--shadow);
    font-size: 12px;
  }
  .list input {
    width: 100%;
    margin-bottom: 4px;
  }
  .list button,
  .off {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    width: 100%;
    padding: 4px 8px;
    border: none;
    border-radius: 4px;
    background: none;
    color: var(--text);
    text-align: left;
  }
  .list button:hover {
    background: var(--hover);
  }
  .list button.on {
    background: var(--picked);
  }
  .says {
    color: var(--text-2);
    font-size: 11px;
  }
  .off,
  .off .says {
    color: var(--text-3);
  }
  .sub {
    margin: 6px 8px 2px;
    color: var(--text-3);
  }
  .hint {
    margin: 4px 8px;
    color: var(--text-3);
  }
  .pill {
    margin-left: 6px;
    border: 1px solid var(--line);
    border-radius: 9px;
    padding: 0 6px;
    font-size: 11px;
    color: var(--text-2);
  }
</style>
