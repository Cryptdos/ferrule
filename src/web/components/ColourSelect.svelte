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
  import { dismiss } from "../dismiss";
  import { popAt } from "../popat";
  import { portal } from "../portal";
  import Swatch from "./Swatch.svelte";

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

  let open: "" | "main" | "stripe" = $state("");
  let mainBox: HTMLElement | undefined = $state();
  let stripeBox: HTMLElement | undefined = $state();
  let mainList: HTMLElement | undefined = $state();
  let stripeList: HTMLElement | undefined = $state();
  const name = (c: { code: string; name: string }) => c.name.charAt(0).toUpperCase() + c.name.slice(1).replace(" (earth)", "");
</script>

<span class="core" class:one={!withStripe} use:dismiss={{ isOpen: () => !!open, close: () => (open = ""), also: () => [mainList, stripeList] }}>
  <span class="pick">
    <button type="button" class="box" bind:this={mainBox} {disabled} title={title ?? "Core colour"} aria-haspopup="listbox" aria-expanded={open === "main"} onclick={() => (open = open === "main" ? "" : "main")}>
      {#if mixed}
        <span class="txt">(mixed)</span>
      {:else if showAuto && isAuto}
        <span class="txt">{autoText}</span>{#if !autoMixed}<Swatch code={auto} />{/if}
      {:else if odd}
        <span class="txt">(as typed: {parts.main})</span>
      {:else}
        <Swatch code={parts.main} /><span class="txt">{parts.main ? colourName(parts.main) : "None"}</span>
      {/if}
      <span class="caret">▾</span>
    </button>
    {#if open === "main"}
      <ul class="list" role="listbox" aria-label="Core colour" style={popAt(mainBox, 340)} use:portal bind:this={mainList}>
        {#if showAuto}
          <li><button type="button" role="option" aria-selected={isAuto} class:on={isAuto} onclick={() => ((open = ""), onauto?.())}>{#if autoMixed}<span class="none"></span>{:else}<Swatch code={auto} />{/if}<span>{autoText}</span></button></li>
        {/if}
        <li><button type="button" role="option" aria-selected={!mixed && !isAuto && !parts.main} class:on={!mixed && !isAuto && !parts.main} onclick={() => ((open = ""), onchange(coreCode("", "")))}><span class="none"></span><span>None</span></button></li>
        {#each WIRE_COLOURS as c (c.code)}
          <li><button type="button" role="option" aria-selected={!isAuto && parts.main === c.code} class:on={!isAuto && parts.main === c.code} onclick={() => ((open = ""), onchange(coreCode(c.code, parts.stripe)))}><Swatch code={c.code} /><span>{name(c)}</span><span class="code">{c.code}</span></button></li>
        {/each}
      </ul>
    {/if}
  </span>
  {#if withStripe}
    <span class="pick">
      <button type="button" class="box stripe" bind:this={stripeBox} disabled={stripeOff} title="Stripe" aria-label="Stripe" aria-haspopup="listbox" aria-expanded={open === "stripe"} onclick={() => (open = open === "stripe" ? "" : "stripe")}>
        {#if parts.stripe}<Swatch code={parts.stripe} /><span class="txt">{colourName(parts.stripe)} stripe</span>{:else}<span class="txt">No stripe</span>{/if}
        <span class="caret">▾</span>
      </button>
      {#if open === "stripe"}
        <ul class="list" role="listbox" aria-label="Stripe" style={popAt(stripeBox, 340)} use:portal bind:this={stripeList}>
          <li><button type="button" role="option" aria-selected={!parts.stripe} class:on={!parts.stripe} onclick={() => ((open = ""), onchange(coreCode(parts.main, "")))}><span class="none"></span><span>No stripe</span></button></li>
          {#each WIRE_COLOURS.filter((c) => c.code !== "GnYe") as c (c.code)}
            <li><button type="button" role="option" aria-selected={parts.stripe === c.code} class:on={parts.stripe === c.code} onclick={() => ((open = ""), onchange(coreCode(parts.main, c.code)))}><Swatch code={c.code} /><span>{name(c)} stripe</span><span class="code">{c.code}</span></button></li>
          {/each}
        </ul>
      {/if}
    </span>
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
  .pick {
    position: relative;
    min-width: 0;
  }
  .box {
    display: flex;
    align-items: center;
    gap: 6px;
    width: 100%;
    min-width: 0;
    text-align: left;
  }
  .txt {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .caret {
    font-size: 10px;
    color: var(--text-3);
  }
  .list {
    z-index: var(--z-popup); /* over every window (v0.9 E64) */
    overflow: auto;
    margin: 2px 0 0;
    padding: 4px;
    list-style: none;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    box-shadow: 0 6px 16px var(--shadow);
  }
  .list button {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 3px 8px;
    border: none;
    background: none;
    text-align: left;
    white-space: nowrap;
  }
  .list button:hover {
    background: var(--hover);
  }
  .list button.on {
    background: var(--picked);
    color: var(--accent);
  }
  .code {
    margin-left: auto;
    color: var(--text-3);
    font-size: 11px;
  }
  .none {
    display: inline-block;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    border: 1px dashed var(--line-strong);
  }
</style>
