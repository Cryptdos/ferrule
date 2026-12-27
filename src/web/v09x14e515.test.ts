import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E515: a plain click on a device picks it alone (as drafted). Found on 0.9.153: a plain click left the ticks, so
// several stayed ticked under another device picked.
const win = readFileSync(new URL("./components/DevicesWindow.svelte", import.meta.url), "utf8");
const clicked = win.slice(win.indexOf("function rowClicked("), win.indexOf("/**", win.indexOf("function rowClicked(")));

describe("v0.9 E515: a plain click picks one alone", () => {
  test("a plain click lets the ticks go and picks the row", () => {
    expect(clicked).toContain("ticks = [];\n    pick(r.key);");
  });
  test("Ctrl+click ticks or unticks, the picked one with it where nothing was ticked yet, as a grid's rows", () => {
    expect(clicked).toContain("if (!ticks.length && picked && picked !== r.key && lines.some((l) => l.id === picked)) ticks = [picked];");
    expect(clicked).toContain('if (held(e, "list-range")) {');
  });
  test("a row's own box ticks it and lets nothing go", () => {
    expect(win).toContain("ontick={(r) => tick(r.key, !ticks.includes(r.key))}");
  });
});
