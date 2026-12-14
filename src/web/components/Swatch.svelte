<script lang="ts" module>
  import { WIRE_COLOURS, coreParts } from "../../core/wirecolours";
  /** A colour code said in words (v0.8 E348): *Red*, *Blue / White* with its stripe, *Green-yellow*; as typed where it's not one of the list. */
  export function colourName(code: string | undefined): string {
    if (!code) return "None";
    const { main, stripe } = coreParts(code);
    const word = (c: string) => {
      const n = WIRE_COLOURS.find((x) => x.code === c)?.name.replace(" (earth)", "");
      return n ? n.charAt(0).toUpperCase() + n.slice(1) : c;
    };
    return stripe ? `${word(main)} / ${word(stripe)}` : word(main);
  }
</script>

<script lang="ts">
  /**
   * A wire's or a conductor's colour, shown as its colour (v0.8 E348, ruled 13 Dec 2026: the name is the information,
   * the swatch the evidence): a round swatch in the wire colours' own colours, the same in every theme, with an edge
   * so black and white read on either ground; a stripe (or green-yellow) as its two halves.
   */
  import { coreCss } from "../../core/wirecolours";

  let { code, size = 12 }: { code: string | undefined; size?: number } = $props();
  const css = $derived(coreCss(code));
  const fill = $derived(css.length === 2 ? `linear-gradient(90deg, ${css[0]} 50%, ${css[1]} 50%)` : (css[0] ?? "transparent"));
</script>

{#if css.length}<span class="sw" style:width="{size}px" style:height="{size}px" style:background={fill} aria-hidden="true"></span>{/if}

<style>
  .sw {
    display: inline-block;
    flex: none;
    border-radius: 50%;
    border: 1px solid var(--line-strong);
    vertical-align: middle;
  }
</style>
