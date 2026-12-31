/** v0.9 E844, ruled 31 Dec 2026, 15:05: "go ahead". What's picked stands out in Solarized, light and dark. */
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";

const palette = readFileSync("src/web/palette.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const themes = Object.fromEntries([...palette.matchAll(/html\[data-theme="([a-z-]+)"\]\s*\{([\s\S]*?)\n\}/g)].map((m) => [m[1]!, Object.fromEntries([...m[2]!.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)].map((x) => [x[1]!, x[2]!.trim()]))]));
type Rgb = [number, number, number];
/** A palette's value as its three figures: a hex, another name, or two hexes mixed. */
function rgb(theme: string, v: string): Rgb {
  const name = /^var\((--[a-z0-9-]+)\)$/.exec(v)?.[1];
  if (name) return rgb(theme, themes[theme]![name]!);
  const mix = /^color-mix\(in srgb, (#\w{6}) (\d+)%, (#\w{6})\)$/.exec(v);
  if (mix) {
    const [a, b, k] = [rgb(theme, mix[1]!), rgb(theme, mix[3]!), Number(mix[2]) / 100];
    return a.map((x, i) => x * k + b[i]! * (1 - k)) as Rgb;
  }
  return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)) as Rgb;
}
const lum = (c: Rgb) => c.map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i]!, 0);
/** How much two of a theme's colours stand out from each other: 1 is not at all, 4.5 is what small words want. */
function contrast(theme: string, a: string, b: string): number {
  const [x, y] = [a, b].map((n) => lum(rgb(theme, themes[theme]![n]!))).sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

describe("v0.9 E844: what's picked stands out", () => {
  test("in both Solarized themes its words are over 4.5 to 1 on their ground", () => {
    for (const t of ["solarized-light", "solarized-dark"]) {
      expect(contrast(t, "--on-picked", "--picked"), t).toBeGreaterThan(4.5);
      expect(contrast(t, "--text", "--picked"), t).toBeGreaterThan(7);
      // Its ground is still seen against the panel's: at least as well as Light's.
      expect(contrast(t, "--picked", "--panel"), t).toBeGreaterThan(contrast("light", "--picked", "--panel"));
      // As it was: the accent on its own tint, about half that.
      expect(contrast(t, "--accent", "--picked"), t).toBeLessThan(3);
    }
  });
  test("Light and Dark stay as they were: the accent", () => {
    for (const t of ["light", "dark"]) expect(themes[t]!["--on-picked"]).toBe("var(--accent)");
    expect([themes.light!["--picked"], themes.dark!["--picked"]]).toEqual(["#e8f0fd", "#04395e"]);
  });
  test("nothing on a picked ground is written in the accent itself", () => {
    const bad: string[] = [];
    const css = (f: string, s: string) => {
      for (const m of s.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]*)\{([^{}]*)\}/g)) if (/background(-color)?:[^;]*var\(--picked\)/.test(m[2]!) && /(?<![-\w])color:\s*var\(--accent\)/.test(m[2]!)) bad.push(`${f}: ${m[1]!.trim()}`);
    };
    for (const f of readdirSync("src/web/components").filter((x) => x.endsWith(".svelte"))) css(f, readFileSync(`src/web/components/${f}`, "utf8").split("<style").slice(1).join(""));
    for (const f of ["style.css", "pattern.css"]) css(f, readFileSync(`src/web/${f}`, "utf8"));
    expect(bad).toEqual([]);
  });
});
