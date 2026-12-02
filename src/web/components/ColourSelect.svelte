<script lang="ts">
  /**
   * A core colour picked from the list (`WIRE_COLOURS`) or None, and beside it
   * its stripe, None or a listed colour (v0.6 E47): blue with a white stripe is
   * Bu and Wh, held as BuWh and printed Bu/Wh. Green-yellow is one pick and
   * takes no stripe. The same pair for a wire and a distribution. A colour
   * from a file that isn't on the list is kept and shown as typed until it's
   * changed.
   */
  import { WIRE_COLOURS, coreCode, coreParts } from "../../core/wirecolours";

  let {
    value,
    onchange,
    title,
    disabled = false,
  }: { value: string | undefined; onchange: (code: string) => void; title?: string; disabled?: boolean } = $props();

  const parts = $derived(coreParts(value));
  const odd = $derived(!!parts.main && !WIRE_COLOURS.some((c) => c.code === parts.main));

  /** Hand on the change, then show what's held: the pick once it's made (and the old colour still, if a question about it is left unanswered: v0.6 E4). */
  function pick(el: HTMLSelectElement, code: string, held: string) {
    onchange(code);
    el.value = held;
  }
</script>

<span class="core">
  <select
    value={parts.main}
    {disabled}
    title={title ?? "Core colour"}
    onchange={(e) => pick(e.currentTarget, coreCode(e.currentTarget.value, parts.stripe), parts.main)}
  >
    <option value="">None</option>
    {#each WIRE_COLOURS as c (c.code)}
      <option value={c.code}>{c.code} {c.name}</option>
    {/each}
    {#if odd}
      <option value={parts.main}>(as typed: {parts.main})</option>
    {/if}
  </select>
  <select
    class="stripe"
    value={parts.stripe}
    title="Stripe"
    aria-label="Stripe"
    disabled={disabled || !parts.main || parts.main === "GnYe" || odd}
    onchange={(e) => pick(e.currentTarget, coreCode(parts.main, e.currentTarget.value), parts.stripe)}
  >
    <option value="">No stripe</option>
    {#each WIRE_COLOURS.filter((c) => c.code !== "GnYe") as c (c.code)}
      <option value={c.code}>{c.code} stripe</option>
    {/each}
  </select>
</span>

<style>
  .core {
    display: grid;
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    gap: 4px;
  }
  .core select {
    min-width: 0;
    width: 100%;
  }
</style>
