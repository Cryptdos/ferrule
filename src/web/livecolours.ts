/**
 * How a live wire, rail or block draws in Simulate (v0.8 E202): in its own colour as drafted, on a pale glow. One with
 * no colour draws in a stand-in violet (selection's blue is taken). Red is a fault's, never live's.
 */
import { coreCss } from "../core/wirecolours";

/** The stand-in colour for something live with no colour of its own: a mid violet. Sheet.svelte's `.live` says it too. */
export const LIVE_NO_COLOUR = "#8a5cd6";

/**
 * Simulate's look (v0.8 E202, E228), one place for the sheet and the panel's key: a live wire's glow, fainter and
 * narrower so the wire's own colour reads first; a light wire's thin mid-grey edge; dead wires and rails thin and grey.
 */
export const SIM_LOOK = { glow: "#ffe27a", glowOpacity: 0.4, edge: "#8c8c8c", dead: "#a8a8a8" } as const;

/** A colour's relative lightness, 0 to 1, from `#rrggbb`. */
function lightness(css: string): number {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(css);
  if (!m) return 0;
  const [r, g, b] = [m[1]!, m[2]!, m[3]!].map((h) => parseInt(h, 16) / 255) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * What a live wire draws in: its colour code's colours (two for green-yellow and the like), else the stand-in; and
 * whether it's light, so it's edged dark and its moving dashes are dark.
 */
export function liveColours(code: string | undefined): { css: string[]; light: boolean } {
  const css = coreCss(code);
  const list = css.length ? css : [LIVE_NO_COLOUR];
  return { css: list, light: lightness(list[0]!) > 0.6 };
}
