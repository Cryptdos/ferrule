/** v0.8.x16 step 21c: E348's set-ups as steps, the windows folded into the views, and colours shown as colours. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { deviceRows, rowsNeed, whyNot } from "../core/devicerows";
import { codeGroups } from "../core/fields";
import { colourName } from "../core/wirecolours";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const { project: cp01 } = buildCp01(null);

describe("E348: a part's device, what isn't offered and why", () => {
  test("a coil's parts' poles; a device with fewer said why; one of another kind said why", () => {
    const rows = deviceRows(cp01).filter((r) => r.type.startsWith("Coil, relay"));
    const need = rowsNeed(cp01, rows);
    expect(need.poles).toBeGreaterThan(0);
    expect(whyNot(cp01, rows, { kind: "relay", poles: need.poles })).toBeUndefined();
    expect(whyNot(cp01, rows, { kind: "relay", poles: need.poles - 1 })).toMatch(new RegExp(`^${need.poles - 1} poles?: .+ uses ${need.poles}$`));
    expect(whyNot(cp01, rows, { kind: "lamp" })).toMatch(/^it's .+: not for coil, relay$/);
  });
});

describe("E348: where the information is a colour, the colour is shown", () => {
  test("a colour said in words, a stripe as both", () => {
    expect(colourName("Rd")).toBe("Red");
    expect(colourName("BuWh")).toBe("Blue / White");
    expect(colourName("GnYe")).toBe("Green-yellow");
    expect(colourName(undefined)).toBe("None");
  });
  test("Ferrule's own lists, each colour with its swatch; the conductor picker too", () => {
    const cs = src("ColourSelect.svelte");
    expect(cs).not.toContain("<select");
    // Both pickers draw their lists with one piece since v0.9 E382: each row its swatch, then its name.
    expect(cs).toContain("...WIRE_COLOURS.map((c) => ({ key: c.code, label: name(c), colour: c.code,");
    expect(cs).toContain("<SwatchPick box={mainBox} rows={mainRows}");
    expect(src("SwatchPick.svelte")).toContain("<Swatch code={r.colour} />{/if}<span>{r.label}</span>");
    // A supply's conductors are the property grid's colour list since v0.9 E436, each with its colour's swatch.
    const props = src("Props.svelte");
    expect(props).not.toContain("<ConductorSelect ");
    expect(props).toContain("...(swatchCss(d.colour) ? { swatch: swatchCss(d.colour) } : {})");
  });
  test("a supply's conductor in Characters and fields carries its colour", () => {
    const g = codeGroups(cp01).find((x) => x.group === "Supplies")!;
    expect(g.things.some((t) => !!t.colour)).toBe(true);
    expect(src("CharsWindow.svelte")).toContain('{#if t.colour && c.name === "Colour"}<Swatch code={t.colour} />{" "}{/if}');
  });
});
