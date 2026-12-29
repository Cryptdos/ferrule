<script lang="ts">
  /**
   * A plant's or a network's protocol (v0.6 E41): picked from the common
   * ones. *Other…* opens a box of its own beside the list for an edge case;
   * the list itself is never typed in.
   */
  import { PROTOCOLS } from "../../core/model";

  /**
   * `onchange` has the event too, for a step to take it as a pick made by hand (v0.9 E289). `only`: the protocols offered
   * (v0.9 E309: a network's, those that run on its kind); one set that isn't among them is still shown, as set.
   * `noneLabel`: what *None* reads as (v0.9 E636: a LAN's is *None: plain Ethernet*).
   */
  let { value, onchange, label = "Protocol", only, noneLabel = "None" }: { value: string; onchange: (v: string, e?: Event) => void; label?: string; only?: string[]; noneLabel?: string } = $props();

  const offered = $derived(only ? PROTOCOLS.filter((p) => only.includes(p) || p === value) : PROTOCOLS);
  const listed = $derived(PROTOCOLS.includes(value));
  /** Other picked, with nothing typed yet: kept here until something is. */
  let other = $state(false);
  const showOther = $derived(other || (!!value && !listed));

  function pick(v: string, e: Event) {
    if (v === "\u0000other") {
      other = true;
      if (listed) onchange("", e);
      return;
    }
    other = false;
    onchange(v, e);
  }
</script>

<span class="proto">
  <select value={showOther ? "\u0000other" : value} aria-label={label} onchange={(e) => pick(e.currentTarget.value, e)}>
    <option value="">{noneLabel}</option>
    {#each offered as p (p)}<option value={p}>{p}</option>{/each}
    <option value={"\u0000other"}>Other…</option>
  </select>
  {#if showOther}
    <input value={listed ? "" : value} placeholder="Which protocol" aria-label="Other protocol" onchange={(e) => onchange(e.currentTarget.value.trim(), e)} />
  {/if}
</span>

<style>
  .proto {
    display: flex;
    gap: 6px;
    min-width: 0;
  }
  .proto select,
  .proto input {
    flex: 1;
    min-width: 0;
  }
</style>
