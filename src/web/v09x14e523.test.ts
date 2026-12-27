import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { drivenBy, partDriven } from "../core/drives";
import { clone } from "../core/model";

// v0.9 E523: a device that doesn't fit can be given, after a warning (as drafted). Found on 0.9.153: *Don't fit*'s rows
// couldn't be clicked.
const card = readFileSync(new URL("./components/PartDevice.svelte", import.meta.url), "utf8");

describe("v0.9 E523: Don't fit, given after a warning", () => {
  test("a row that doesn't fit can be clicked, and asks first, in place: what doesn't match, what changes, Give it or Cancel", () => {
    expect(card).toContain('<button class="fit off" aria-expanded={asking === offerKey(c)}');
    expect(card).toContain("<p><strong>{c.d.name}</strong> doesn't fit: {reason(c)}.</p>");
    expect(card).toContain('onclick={() => ((asking = ""), give(c))}>Give it</button>');
    expect(card).toContain(">Cancel</button>");
  });
  test("what changes is what the device would set on the part: drivenBy, as partDriven has its own device's", () => {
    const p = clone(buildKs01(null).project);
    const el = p.pages.flatMap((pg) => pg.elements).find((e) => e.device && partDriven(p, e).length)!;
    const dev = p.devices!.find((d) => d.id === el.device)!;
    expect(drivenBy(dev, el)).toEqual(partDriven(p, el));
    // A terminal takes none.
    expect(drivenBy(dev, { ...el, symbol: "terminal" })).toEqual([]);
  });
});
