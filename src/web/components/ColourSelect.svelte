<script lang="ts">
  /**
   * A core colour picked from the list (`WIRE_COLOURS`) or None, and beside it
   * its stripe, None or a listed colour (v0.6 E47): blue with a white stripe is
   * Bu and Wh, held as BuWh and printed Bu/Wh. Green-yellow is one pick and
   * takes no stripe. The same pair for a wire and a distribution. A colour
   * from a file that isn't on the list is kept and shown as typed until it's
   * changed.
   *
   * A wire's list starts with *Auto* (v0.8 E92), showing what it gives
   * (*Auto · Rd*, *Auto · none*): given `auto`, the colour *Auto* gives, and
   * `onauto`, picking it gives the colour back to *Auto*; any other pick sets
   * one by hand. `isAuto` shows *Auto* picked.
   */
  import { WIRE_COLOURS, coreCode, coreParts } from "../../core/wirecolours";

  let {
    value,
    onchange,
    title,
    disabled = false,
    auto,
    isAuto = false,
    onauto,
  }: {
    value: string | undefined;
    onchange: (code: string) => void;
    title?: string;
    disabled?: boolean;
    auto?: string;
    isAuto?: boolean;
    onauto?: () => void;
  } = $props();

  /** The *Auto* entry's value in the list: no colour code can be it. */
  const AUTO = "\u0001auto";
  const showAuto = $derived(auto !== undefined && !!onauto);

  const parts = $derived(showAuto && isAuto ? { main: "", stripe: "" } : coreParts(value));
  const odd = $derived(!!parts.main && !WIRE_COLOURS.some((c) => c.code === parts.main));

  /** Hand on the change, then show what's held: the pick once it's made (and the old colour still, if a question about it is left unanswered: v0.6 E4). */
  function pick(el: HTMLSelectElement, code: string, held: string) {
    onchange(code);
    el.value = held;
  }
</script>

<span class="core">
  <select
    value={showAuto && isAuto ? AUTO : parts.main}
    {disabled}
    title={title ?? "Core colour"}
    onchange={(e) => {
      const el = e.currentTarget;
      const held = showAuto && isAuto ? AUTO : parts.main;
      if (el.value === AUTO) {
        onauto?.();
        el.value = held;
      } else pick(el, coreCode(el.value, parts.stripe), held);
    }}
  >
    {#if showAuto}<option value={AUTO}>Auto · {auto || "none"}</option>{/if}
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
    disabled={disabled || (showAuto && isAuto) || !parts.main || parts.main === "GnYe" || odd}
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
