import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E522: New… on a part's device says it's made from the part (as drafted). Found on 0.9.153: *New…* made a device
// from the part as it's drawn, and didn't say so; with several picked, from the first of them alone.
const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E522: New from part…, one part alone", () => {
  test("Parts' card: New from part…, its hover saying what it does; gone with several picked", () => {
    const card = src("PartDevice.svelte");
    // Its words a plant's on a plant's page since v0.9 E531 (*New from plant…*), a part's in Parts.
    expect(card).toContain('{#if !bySize && rows.length === 1}<button class="small" onclick={newOne} title={ofPlant ? "A device made from the plant as it\'s set up, given to it, open to be named" : "A device made from this part as it\'s drawn, given to it, open to be named"}>{ofPlant ? "New from plant…" : "New from part…"}</button>{/if}');
    expect(card).not.toContain(">New…</button>");
  });
  test("Properties' Device heading the same; several picked have none", () => {
    const props = src("Props.svelte");
    expect(props).toContain('return { Device: { label: "New from part…", title: "A device made from this part as it\'s drawn, given to it, open to be named"');
    expect(props).not.toContain("manyActions");
  });
});
