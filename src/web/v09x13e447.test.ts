import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E447: jumpers from the window's bar (ruled 16:54, on mock-up 05): *Jumper* a button on the window's bar, lit when
// rows are picked; J the same. Found on 0.9.145: J on picked rows was the only way in, and hard to find.
const win = readFileSync(new URL("./components/TerminalsWindow.svelte", import.meta.url), "utf8");

describe("v0.9 E447: Jumper on the window's bar", () => {
  test("a button on the bar, lit when two or more blocks' rows are picked, saying how many; it does what J does", () => {
    expect(win).toContain('<button class="genb jumpb" disabled={pickedBlocks.length < 2} onclick={makeJumper}');
    expect(win).toContain('Jumper <span class="dim">J{pickedBlocks.length >= 2 ? ` · ${pickedBlocks.length} rows` : ""}</span></button>');
    expect(win).toContain("J does the same");
    expect(win).toContain("jumper={makeJumper}");
    expect(readFileSync(new URL("./components/TermTable.svelte", import.meta.url), "utf8")).toContain('else if (k === "j") jumper();');
  });
});
