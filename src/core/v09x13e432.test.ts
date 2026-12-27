import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E432 (ruled 15:51 with a picture of mock-up 1, and 16:49 on mock-up 01): *New…* in the *Device* group's heading;
// *Delete* an icon beside the head, as it isn't a property. Del still deletes.
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const props = web("Props.svelte");
const ga = web("GaProps.svelte");
const grid = web("PropGrid.svelte");

describe("v0.9 E432: New… in the Device heading; Delete beside the head", () => {
  test("the grid gives a category an action of its own, a small button at its heading's right that does only its job (P16)", () => {
    expect(grid).toContain("actions?: Record<string, { label: string; title: string; run: () => void; off?: boolean }>;");
    expect(grid).toContain('<div class="cat" role="button" tabindex="0" aria-expanded={!folded[c]}');
    expect(grid).toContain('onclick={(e) => (e.stopPropagation(), act.run())}>{act.label}</button>');
  });
  test("Draft's one part: New… in its Device heading, its device box without one of its own", () => {
    // *New from part…* since v0.9 E522.
    expect(props).toContain('return { Device: { label: "New from part…",');
    expect(props).toContain("run: () => void newDevice(editor, [key])");
    expect(props).toContain("<DeviceBox {editor} bare noNew keys={[devKey]}");
    expect(web("DeviceBox.svelte")).toContain("{#if !noNew}<button type=\"button\" onclick={() => newDevice(editor, keys)}");
  });
  test("Delete an icon beside the head, one picked or several, in Draft and Panel; none at the foot", () => {
    // A part's or several's, and a wire's beside its head since v0.9 E439.
    expect(props.match(/class="icon-btn danger del"/g)?.length).toBe(3);
    expect(props).toContain('<Icon name="trash" size={15} />');
    expect(props).not.toContain("<!-- Delete on a row of its own, as on every part (v0.8 E248). -->");
    expect(ga.match(/class="danger del"/g)?.length).toBe(2);
    expect(ga).not.toMatch(/<div class="buttons">\s*<button\s*class="danger"\s*onclick=\{\(\) => \{\s*(const ids = items|editor\.apply\(\(p\) => deleteGaItems\(p, ip\.id, \[one\.id\]\)\))/);
  });
});
