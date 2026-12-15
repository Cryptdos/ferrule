<script lang="ts">
  import { tick } from "svelte";
  import type { Thing } from "../../core/points";
  import { pickGroups, pickLine } from "../../core/picklist";

  /**
   * Picking a thing in a condition (v0.8 E172): a box showing what's picked, tag first so it reads when cut short,
   * that opens a list wide enough to read each line in full, a filter at its top. One list for every condition:
   * *Follows*, each line of *+ and/or…*, an interlock's and an expectation's.
   */
  let {
    list,
    value,
    onchange,
    label = "Condition",
  }: {
    list: Thing[];
    value: string;
    onchange: (ref: string) => void;
    label?: string;
  } = $props();

  let open = $state(false);
  let q = $state("");
  let at = $state({ left: 0, top: 0, width: 0, up: false });
  let button: HTMLButtonElement | undefined = $state();
  let filter: HTMLInputElement | undefined = $state();
  let active = $state(0);

  const current = $derived(list.find((t) => t.ref === value));
  const shown = $derived(current ? pickLine(current).text : "(missing)");
  const groups = $derived(open ? pickGroups(list, q) : []);
  const flat = $derived(groups.flatMap((g) => g.lines));

  async function show() {
    if (!button) return;
    const r = button.getBoundingClientRect();
    const width = Math.min(Math.max(r.width, 420), window.innerWidth - 16);
    const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8));
    const up = r.bottom + 320 > window.innerHeight && r.top > 320;
    at = { left, top: up ? r.top : r.bottom + 2, width, up };
    q = "";
    open = true;
    await tick();
    active = Math.max(0, flat.findIndex((l) => l.ref === value));
    filter?.focus();
    await tick();
    document.querySelector(".tp-list .on")?.scrollIntoView({ block: "center" });
  }
  function choose(ref: string) {
    open = false;
    if (ref !== value) onchange(ref);
    button?.focus();
  }
  function key(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.stopPropagation();
      open = false;
      button?.focus();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      active = Math.max(0, Math.min(flat.length - 1, active + (e.key === "ArrowDown" ? 1 : -1)));
      void tick().then(() => document.querySelector(".tp-list .on")?.scrollIntoView({ block: "nearest" }));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const l = flat[active];
      if (l) choose(l.ref);
    }
  }
</script>

<button bind:this={button} class="tp-box" class:missing={!current} aria-label={label} title={shown} onclick={() => (open ? (open = false) : void show())}>
  <span>{shown}</span><span class="caret">▾</span>
</button>
{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <div class="tp-back" role="presentation" onclick={() => (open = false)}></div>
  <div class="tp-pop" class:up={at.up} style:left="{at.left}px" style:top="{at.top}px" style:width="{at.width}px" role="dialog" aria-label={label}>
    <input bind:this={filter} bind:value={q} placeholder="Type a tag, description or point" onkeydown={key} oninput={() => (active = 0)} />
    <div class="tp-list" role="listbox">
      {#each groups as g (g.kind)}
        <div class="tp-head">{g.heading}</div>
        {#each g.lines as l (l.ref)}
          {@const i = flat.indexOf(l)}
          <button class="tp-line" class:on={i === active} class:picked={l.ref === value} role="option" aria-selected={l.ref === value} onclick={() => choose(l.ref)} onmouseenter={() => (active = i)}>
            <b>{l.tag}</b>{#if l.desc}<span>, {l.desc}</span>{/if}{#if l.point}<span>, {l.point}</span>{/if}
          </button>
        {/each}
      {:else}
        <div class="tp-none">Nothing matches</div>
      {/each}
    </div>
  </div>
{/if}

<style>
  .tp-box {
    display: flex;
    align-items: center;
    gap: 4px;
    flex: 1;
    min-width: 0;
    text-align: left;
    padding: 2px 6px;
  }
  .tp-box span:first-child {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tp-box.missing span:first-child {
    font-style: italic;
    opacity: 0.7;
  }
  .caret {
    opacity: 0.6;
    font-size: 0.8em;
  }
  .tp-back {
    position: fixed;
    inset: 0;
    z-index: calc(var(--z-overlay) - 1); /* v0.9 E64 */
  }
  .tp-pop {
    position: fixed;
    z-index: var(--z-overlay); /* v0.9 E64 */
    display: flex;
    flex-direction: column;
    max-height: 320px;
    background: var(--panel);
    color: inherit;
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    box-shadow: 0 4px 14px var(--shadow);
  }
  .tp-pop.up {
    transform: translateY(calc(-100% - 2px));
  }
  .tp-pop input {
    margin: 6px;
  }
  .tp-list {
    overflow-y: auto;
    padding-bottom: 4px;
  }
  .tp-head {
    padding: 4px 8px 2px;
    font-size: 0.8em;
    font-weight: 600;
    opacity: 0.65;
    text-transform: uppercase;
  }
  .tp-line {
    display: block;
    width: 100%;
    text-align: left;
    border: none;
    border-radius: 0;
    background: none;
    padding: 3px 12px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tp-line.on {
    background: var(--picked);
  }
  .tp-line.picked b {
    text-decoration: underline;
  }
  .tp-none {
    padding: 6px 12px;
    opacity: 0.7;
  }
</style>
