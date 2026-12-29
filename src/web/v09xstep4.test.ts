import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Z, raiseHeight, renumber } from "./layers";

const read = (f: string) => readFileSync(join(import.meta.dir, f), "utf8");

describe("v0.9 E64: one ladder of heights for windows and what opens from them", () => {
  test("a window brought forward a thousand times never climbs past its band, and keeps the others' order", () => {
    // Three windows; the Supplies window brought forward again and again, the others now and then.
    let top: number = Z.window;
    const z = [0, 0, 0];
    const raise = (i: number) => {
      const r = raiseHeight(z[i]!, z, top);
      if (r.renumbered) r.renumbered.forEach((h, k) => (z[k] = h));
      z[i] = r.z;
      top = r.top;
    };
    [0, 1, 2].forEach(raise);
    for (let n = 0; n < 1000; n++) raise(n % 7 === 0 ? 1 : 0);
    raise(2);
    for (const h of z) expect(h).toBeLessThan(Z.windowTop);
    expect(Math.max(...z)).toBe(z[2]);
    expect(z[0]!).toBeGreaterThan(z[1]!); // window 0 was raised after window 1 last
    expect(Math.max(...z)).toBeLessThan(Z.popup);
  });

  test("renumbering keeps their order, from the band's foot", () => {
    expect(renumber([700, 790, 650])).toEqual([Z.window + 2, Z.window + 3, Z.window + 1]);
  });

  test("the colour and conductor lists, the add menus and the canvas's menu are over every window", () => {
    // The colour and conductor lists are one picker, and `+ Network ▾` a MenuButton, since v0.9 E382.
    for (const f of ["components/SwatchPick.svelte", "components/AddModuleMenu.svelte", "components/MenuButton.svelte"]) {
      expect(read(f)).toContain("z-index: var(--z-popup)");
    }
    // A supply's conductor's list is the property grid's colour list since v0.9 E436 (PropGrid.svelte, above every window too).
    expect(read("components/ColourSelect.svelte")).toContain("<SwatchPick ");
    expect(read("components/PropGrid.svelte")).toContain("z-index: var(--z-popup)");
    // `+ Equipment ▾` on the Network view's *To add* (v0.9 E648), `+ Network ▾` having gone with its list.
    expect(read("components/NetAddWindow.svelte")).toContain("<MenuButton");
    expect(read("components/Canvas.svelte")).toContain("calc(var(--z-popup) + 1)");
    // No list on the page's body at a fixed height under the windows' band's top any more (it was 60).
    for (const f of ["components/ColourSelect.svelte", "components/SwatchPick.svelte", "components/PropGrid.svelte"]) expect(read(f)).not.toMatch(/z-index: *60;/);
  });

  test("Modal raises within the band (it took ++topZ with no end)", () => {
    const m = read("components/Modal.svelte");
    expect(m).not.toContain("z = ++topZ");
    expect(m).toContain("raiseOne(me)");
  });
});
