import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E383: several parts picked", () => {
  test("F24: several parts given one device, only what suits them all (at Parts' right since v0.9 E473); Set device gone from the list's head", () => {
    const dev = src("PartDevice.svelte");
    expect(dev).toContain("const w = whyNot(editor.project, rows, c.d as ProjectDevice);");
    expect(dev).toContain("editor.apply((p) => void setDevices(p, rows.map((r) => r.key), null))");
    expect(src("DevicesView.svelte")).not.toContain(">Set device</button>");
    expect(src("PartPage.svelte")).not.toContain("ticksSetUp");
    expect(readFileSync(new URL("./editor.svelte.ts", import.meta.url), "utf8")).not.toContain("ticksSetUp");
  });
});
