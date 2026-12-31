/** v0.8.x10 step 7a: the interface's colours come from one palette; dark is a set of its own, the filter gone (E260, E258). */
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Z } from "../web/layers";

const web = new URL("../web/", import.meta.url).pathname;
const read = (p: string) => readFileSync(join(web, p), "utf8");
const palette = read("palette.css");
const style = read("style.css");

/** The components that draw the sheet: the drawing's colours, unthemed, written in place (design-v0.2 §10). */
const DRAWING = ["Sheet", "GaLayer", "ElementView", "Prims", "TitleBlock", "Frame", "PrintView", "PlatesPrint", "PackPrint", "ExportHead", "StripDrawing", "TermRail"];
const COLOUR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(|\b(?:white|black|red|blue|green|orange|yellow|grey|gray|silver)\b(?![-\w])/;

function components(): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(join(web, dir), { withFileTypes: true })) {
      if (e.isDirectory()) walk(join(dir, e.name));
      else if (e.name.endsWith(".svelte")) out.push(join(dir, e.name));
    }
  };
  walk("");
  return out;
}
/** A component's style, its <style> blocks and its style attributes, comments taken out. */
function styleOf(src: string): string[] {
  const blocks = [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]!);
  const markup = src.replace(/<style[^>]*>[\s\S]*?<\/style>/g, "").replace(/<script[^>]*>[\s\S]*?<\/script>/g, "");
  const attrs = [...markup.matchAll(/\bstyle(?::[a-z-]+)?=(?:"([^"]*)"|\{([^}]*)\})/g)].map((m) => m[1] ?? m[2] ?? "");
  return [...blocks, ...attrs].map((s) => s.replace(/\/\*[\s\S]*?\*\//g, ""));
}
/** A style's declared values, not its selectors (`.alert.red` names a class, not a colour). */
const values = (s: string) => [...s.matchAll(/[a-z-]+\s*:([^;{}]*)/g)].map((m) => m[1]!);
const NAMES = [...palette.matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((m) => m[1]!);
const THEMES = [...palette.matchAll(/html\[data-theme="([a-z-]+)"\]\s*\{([\s\S]*?)\}/g)].map((m) => ({ name: m[1]!, body: m[2]! }));

describe("E260: one palette", () => {
  test("about twenty names, each theme a value for every one", () => {
    const names = [...new Set(NAMES)];
    expect(names.length).toBeGreaterThanOrEqual(20);
    expect(names.length).toBeLessThanOrEqual(32); // cyan and its ground since v0.9 E198
    expect(THEMES.map((t) => t.name)).toEqual(expect.arrayContaining(["light", "dark"]));
    for (const t of THEMES) for (const n of names) expect(t.body, `${t.name} ${n}`).toMatch(new RegExp(`${n}:\\s*[^;]+;`));
  });
  test("no component's style writes a colour in place; the sheet's drawing components exempt, by file", () => {
    const bad: string[] = [];
    for (const f of components()) {
      const name = f.split("/").pop()!.replace(".svelte", "");
      if (DRAWING.includes(name)) continue;
      for (const s of styleOf(read(f))) for (const v of values(s)) if (COLOUR.test(v.replace(/var\(--[a-z0-9-]+\)/g, ""))) bad.push(`${f}: ${v.trim()}`);
    }
    expect(bad).toEqual([]);
  });
  test("style.css reads names too", () => {
    const body = style.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(values(body).filter((l) => COLOUR.test(l))).toEqual([]);
  });
  test("every name a component reads is in the palette, the drawing's colours, set on the sheet or the ladder of heights (v0.9 E64)", () => {
    const drawing = read("drawing.css");
    const heights = Object.keys(Z).map((k) => `--z-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`);
    const known = new Set([...NAMES, ...heights, ...[...drawing.matchAll(/(--[a-z0-9-]+):/g)].map((m) => m[1]!), "--drawing-font", "--thin", "--thick", "--detail", "--tag", "--wire", "--heading", "--frame", "--paper", "--prim-ink",
      // The plant list's width, set where its bar is dragged (v0.9 E318).
      "--design-list",
      // A list's mark column, set where a list's mark needs more room (v0.9 E383: Parts' Check).
      "--mark-col",
      // A list's third column, set where a count needs less room than a device's name (v0.9 E415: Devices' Used by).
      "--third-col",
      // Parts' grid's width, set where its edge is dragged (v0.9 E473).
      "--parts-grid",
      // Place parts' columns, set from its widths (v0.9 E458).
      "--cols",
      // The copied cells' ring, each side's dashes on a cell at that edge of what's copied (v0.9 E502).
      "--ant-t",
      "--ant-b",
      "--ant-l",
      "--ant-r",
      // A grid's column heads held in view as it scrolls, set on its scroll box from how far it's scrolled (v0.9 E591).
      "--head-y",
      // A module's head and edge on Controller, each in its IO type's colour, in turn where it's of several, and its rows' (v0.9 E730).
      "--ft",
      "--ftb",
      "--line-m",
      "--head",
      "--edge",
      // A property list's label column, narrower on a module's card and in *Suggest* (v0.9 E730, E731).
      "--label-w",
      // A choice's own colour in a property list: an IO type's (v0.9 E736).
      "--tone",
      "--tone-bg",
      // The columns a device sets, a shade lighter (v0.9 E765).
      "--dev-tint"]);
    const unknown = new Set<string>();
    for (const f of components()) for (const s of styleOf(read(f))) for (const m of s.matchAll(/var\((--[a-z0-9-]+)/g)) if (!known.has(m[1]!)) unknown.add(`${f}: ${m[1]}`);
    expect([...unknown]).toEqual([]);
  });
});

describe("E260, E258: dark is a set of its own; the filter goes", () => {
  test("no filter turns the interface over, and no list of panels", () => {
    expect(style).not.toMatch(/invert\(/);
    expect(style).not.toMatch(/hue-rotate/);
    expect(style).not.toContain('html[data-theme="dark"] :is(');
  });
  test("dark's quiet text reads on its panel (contrast 4.5:1 or more), and its warning and error too", () => {
    const dark = THEMES.find((t) => t.name === "dark")!.body;
    // A hex, or a mix of two hexes as the grounds are mixed (v0.8 E288: color-mix(in srgb, #a N%, #b)).
    const val = (n: string): string => {
      const hex = new RegExp(`${n}:\\s*(#[0-9a-f]{6})`).exec(dark);
      if (hex) return hex[1]!;
      const m = new RegExp(`${n}:\\s*color-mix\\(in srgb, (#[0-9a-f]{6}) (\\d+)%, (#[0-9a-f]{6})\\)`).exec(dark)!;
      const w = Number(m[2]) / 100;
      const ch = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
      return "#" + [1, 3, 5].map((i) => Math.round(ch(m[1]!, i) * w + ch(m[3]!, i) * (1 - w)).toString(16).padStart(2, "0")).join("");
    };
    const lum = (h: string) => {
      const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    };
    const ratio = (a: string, b: string) => {
      const [x, y] = [lum(val(a)), lum(val(b))].sort((p, q) => q - p);
      return (x! + 0.05) / (y! + 0.05);
    };
    for (const [fg, bg] of [["--text-3", "--panel"], ["--text-3", "--raised"], ["--warn", "--warn-bg"], ["--error", "--error-bg"], ["--good", "--good-bg"], ["--accent", "--panel"], ["--text", "--field"], ["--text-3", "--field"], ["--on-fill", "--fill"], ["--on-accent", "--error"], ["--on-accent", "--warn"], ["--lit", "--lit-bg"], ["--violet", "--violet-bg"], ["--cyan", "--cyan-bg"], ["--on-tip", "--tip"]]) expect(ratio(fg!, bg!), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
  });
});
