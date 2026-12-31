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
    set = true,
    onnew,
    none = "No system",
  }: {
    systems: string[];
    value: string;
    /** A system picked, or "" for none. */
    /** Whether it's been answered: none is lit till then (E689). */
    set?: boolean;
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
  {#each systems as s (s)}<button class="pt-chip" class:on={value === s} onclick={(e) => onpick(s, e)}>{s}</button>{/each}
  <button class="pt-chip" class:on={!value && set} onclick={(e) => onpick("", e)}>{none}</button>
  {#if adding}
    <input class="newsys" bind:value={name} placeholder="Its name, then Enter" aria-label="New system's name" use:focusNow onkeydown={enter} onblur={() => !name.trim() && (adding = false)} />
  {:else}
    <button class="pt-chip" onclick={() => (adding = true)} title="A system made here and now, its name typed and Enter: what's set up goes in it">New system…</button>
  {/if}
</div>

<style>
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }
  .newsys {
    width: 14em;
  }
</style>
