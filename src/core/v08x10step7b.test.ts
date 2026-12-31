/** v0.8.x10 step 7b: Solarized Light and Dark beside Light and Dark; *Theme* in Settings in place of the dark tick (E260). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(`../web/${p}`, import.meta.url), "utf8");
const palette = read("palette.css");
const settingsTs = read("settings.svelte.ts");
const dialog = read("components/SettingsDialog.svelte");
const themes = [...palette.matchAll(/html\[data-theme="([a-z-]+)"\]\s*\{([\s\S]*?)\}/g)].map((m) => ({ name: m[1]!, body: m[2]! }));
const names = [...new Set([...palette.matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((m) => m[1]!))];

describe("E260: four themes", () => {
  test("Light, Dark, Solarized Light and Solarized Dark, each a value for every name", () => {
    expect(themes.map((t) => t.name)).toEqual(["light", "dark", "solarized-light", "solarized-dark"]);
    for (const t of themes) for (const n of names) expect(t.body, `${t.name} ${n}`).toMatch(new RegExp(`${n}:\\s*[^;]+;`));
  });
  test("the Solarized sets take the published colours: every hex in them is one of Solarized's sixteen", () => {
    const published = ["#002b36", "#073642", "#586e75", "#657b83", "#839496", "#93a1a1", "#eee8d5", "#fdf6e3", "#b58900", "#cb4b16", "#dc322f", "#d33682", "#6c71c4", "#268bd2", "#2aa198", "#859900"];
    for (const t of themes.filter((x) => x.name.startsWith("solarized"))) for (const h of t.body.match(/#[0-9a-f]{6}/gi) ?? []) expect(published, `${t.name} ${h}`).toContain(h.toLowerCase());
  });
  test("Settings: a Theme list in place of the dark tick; the tick kept before is the Dark theme", () => {
    // A line of its property list since v0.9 E855.
    expect(dialog).toContain("themes: THEMES");
    expect(read("settingsrows.ts")).toContain('{ id: "theme", category: "Look", label: "Theme", value: s.theme, editor: { kind: "select", options: o.themes.map((t) => ({ value: t.value, label: t.label })) }');
    expect(dialog).not.toContain("settings.dark");
    expect(settingsTs).toContain('{ value: "solarized-light", label: "Solarized Light" }');
    expect(settingsTs).toContain('const theme = THEMES.some((t) => t.value === kept.theme) ? kept.theme! : kept.dark ? "dark" : "light";');
    expect(settingsTs).toContain("document.documentElement.dataset.theme = settings.theme;");
  });
});
