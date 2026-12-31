<script lang="ts">
  /**
   * A wire's or a conductor's colour, shown as its colour (v0.8 E348, ruled 13 Dec 2026: the name is the information,
   * the swatch the evidence): a round swatch in the wire colours' own colours, the same in every theme, with an edge
   * so black and white read on either ground; a stripe (or green-yellow) as its two halves.
   */
  import { swatchCss } from "../../core/wirecolours";

  /** A wire colour's code, or a colour itself as CSS: a terminal's body, a lamp. */
  let { code, size = 12 }: { code: string | undefined; size?: number } = $props();
  const fill = $derived(swatchCss(code) ?? (code && !/^([A-Z][a-z]){1,2}$/.test(code) ? code : undefined));
</script>

{#if fill}<span class="sw" style:width="{size}px" style:height="{size}px" style:background={fill} aria-hidden="true"></span>{/if}

<style>
  .sw {
    display: inline-block;
    flex: none;
    border-radius: 50%;
    border: 1px solid var(--line-strong);
    vertical-align: middle;
  }
</style>
