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
   * (*Auto · Red* ●): given `auto`, the colour *Auto* gives, and
   * `onauto`, picking it gives the colour back to *Auto*; any other pick sets
   * one by hand. `isAuto` shows *Auto* picked.
   *
   * Ferrule's own list (v0.8 E348: where the information is a colour, the colour is shown): each colour by its name with
   * its swatch, in the box and in the list, which a browser's drop-down can't draw. `stripe={false}` for a colour alone
   * (a block's or rail's own). For several wires at once (v0.9 E228), `mixed` says *(mixed)* where they differ, and
   * *Auto* with no colour where what it gives differs from one to the next.
   */
  import { WIRE_COLOURS, colourName, coreCode, coreParts } from "../../core/wirecolours";
  import SwatchPick, { type SwatchBox, type SwatchRow } from "./SwatchPick.svelte";

  let {
    value,
    onchange,
    title,
    disabled = false,
    auto,
    isAuto = false,
    onauto,
    stripe: withStripe = true,
    mixed = false,
    autoMixed = false,
  }: {
    value: string | undefined;
    onchange: (code: string) => void;
    title?: string;
    disabled?: boolean;
    auto?: string;
    isAuto?: boolean;
    onauto?: () => void;
    stripe?: boolean;
    mixed?: boolean;
    autoMixed?: boolean;
  } = $props();

  const showAuto = $derived(auto !== undefined && !!onauto);
  const parts = $derived(showAuto && isAuto ? { main: "", stripe: "" } : coreParts(value));
  const odd = $derived(!!parts.main && !WIRE_COLOURS.some((c) => c.code === parts.main));
  const autoText = $derived(autoMixed ? "Auto" : `Auto · ${auto ? colourName(auto) : "none"}`);
  const stripeOff = $derived(disabled || mixed || (showAuto && isAuto) || !parts.main || parts.main === "GnYe" || odd);
  const name = (c: { code: string; name: string }) => c.name.charAt(0).toUpperCase() + c.name.slice(1).replace(" (earth)", "");

  /** The core colour's box, on SwatchPick (v0.9 E382): *(mixed)*, *Auto* with what it gives after it, a colour not on the list as typed, or the colour. */
  const mainBox: SwatchBox = $derived(
    mixed
      ? { text: "(mixed)" }
      : showAuto && isAuto
        ? { text: autoText, swatch: autoMixed ? undefined : { code: auto, after: true } }
        : odd
          ? { text: `(as typed: ${parts.main})` }
          : { text: parts.main ? colourName(parts.main) : "None", swatch: { code: parts.main } },
  );
  const mainRows: SwatchRow[] = $derived([
    ...(showAuto ? [{ key: "auto", label: autoText, colour: autoMixed ? null : auto, on: isAuto, pick: () => onauto?.() }] : []),
    { key: "none", label: "None", colour: null, on: !mixed && !isAuto && !parts.main, pick: () => onchange(coreCode("", "")) },
    ...WIRE_COLOURS.map((c) => ({ key: c.code, label: name(c), colour: c.code, code: c.code, on: !isAuto && parts.main === c.code, pick: () => onchange(coreCode(c.code, parts.stripe)) })),
  ]);
  const stripeBox: SwatchBox = $derived(parts.stripe ? { text: `${colourName(parts.stripe)} stripe`, swatch: { code: parts.stripe } } : { text: "No stripe" });
  const stripeRows: SwatchRow[] = $derived([
    { key: "none", label: "No stripe", colour: null, on: !parts.stripe, pick: () => onchange(coreCode(parts.main, "")) },
    ...WIRE_COLOURS.filter((c) => c.code !== "GnYe").map((c) => ({ key: c.code, label: `${name(c)} stripe`, colour: c.code, code: c.code, on: parts.stripe === c.code, pick: () => onchange(coreCode(parts.main, c.code)) })),
  ]);
</script>

<span class="core" class:one={!withStripe}>
  <SwatchPick box={mainBox} rows={mainRows} {disabled} title={title ?? "Core colour"} listLabel="Core colour" width={340} shrink />
  {#if withStripe}
    <SwatchPick box={stripeBox} rows={stripeRows} disabled={stripeOff} title="Stripe" label="Stripe" width={340} shrink />
  {/if}
</span>

<style>
  .core {
    display: grid;
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    gap: 4px;
  }
  .core.one {
    grid-template-columns: minmax(0, 1fr);
  }
</style>
