import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { addSupply, conductorsOf } from "../core/ops";
import { newProject, toNeutral, VOLTAGES_OFFERED } from "../core/model";

const src = readFileSync(new URL("./components/SuppliesDialog.svelte", import.meta.url), "utf8");
const style = src.slice(src.indexOf("<style>"));

// A list and a page till v0.9 E812: one grid.
describe("v0.8 E350: the Supplies window", () => {
  test("the voltages offered and the volts to neutral its head says", () => {
    expect(VOLTAGES_OFFERED["1ph"]).toContain(230);
    expect(toNeutral(400)).toBe(230);
    const p = newProject("t");
    const s = addSupply(p, { name: "Sockets", voltage: 230, system: "1ph" });
    expect(conductorsOf(p, s.id).map((d) => d.tag)).toEqual([1, 2]);
  });
  test("its colours are the palette's", () => {
    expect(style).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
});
