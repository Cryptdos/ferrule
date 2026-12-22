<script lang="ts">
  /**
   * A system picked where you are (v0.9 E302): every system as a chip, *No system*, and ***New system…***, a name box
   * there and then, Enter making it. Its caller puts the plant (or the copies) in it, in the same undo, and stays where
   * it was. The System step of a plant's set-up has it, and the Duplicate window's *Put copies in*.
   */
  let {
    systems,
    value,
    onpick,
    onnew,
    none = "No system",
  }: {
    systems: string[];
    value: string;
    /** A system picked, or "" for none. */
    onpick: (name: string, e: Event) => void;
    /** A new system's name typed and Enter pressed: its caller makes it and puts what's set up in it. */
    onnew: (name: string, e: Event) => void;
    none?: string;
  } = $props();
  let adding = $state(false);
  /** Its name box takes the keyboard as it shows, in a fly-out or a window alike (a window keeps its own focus). */
  function focusNow(node: HTMLInputElement) {
    setTimeout(() => node.focus(), 0);
  }
  let name = $state("");
  function enter(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.stopPropagation();
      adding = false;
      return;
    }
    if (e.key !== "Enter") return;
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    adding = false;
    name = "";
    // A name it has already is that system: picked, not made again.
    if (systems.includes(n)) onpick(n, e);
    else onnew(n, e);
  }
</script>

<div class="chips">
  {#each systems as s (s)}<button class="chip" class:on={value === s} onclick={(e) => onpick(s, e)}>{s}</button>{/each}
  <button class="chip" class:on={!value} onclick={(e) => onpick("", e)}>{none}</button>
  {#if adding}
    <input class="newsys" bind:value={name} placeholder="Its name, then Enter" aria-label="New system's name" use:focusNow onkeydown={enter} onblur={() => !name.trim() && (adding = false)} />
  {:else}
    <button class="chip" onclick={() => (adding = true)} title="A system made here and now, its name typed and Enter: what's set up goes in it">New system…</button>
  {/if}
</div>

<style>
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }
  /* As the set-up's chips. */
  .chip {
    border: 1px solid var(--line-strong);
    border-radius: 14px;
    padding: 3px 12px;
    background: var(--panel);
  }
  .chip.on {
    border-color: var(--accent);
    background: var(--picked);
    color: var(--accent);
  }
  .newsys {
    width: 14em;
  }
</style>
