/** v0.9 E305: a point's set-up closes from its button, and has Done. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("E305: a point's set-up closes from its button", () => {
  test("Done at its foot, Delete at the other end (E335's foot)", () => {
    expect(src("PointFly.svelte").includes('done remove={{ label: "Delete point", run: remove }}')).toBe(true);
  });
  test("clicked again, with its tab open, it closes", () => {
    const t = src("DesignTable.svelte");
    expect(t.includes("if (open) editor.designPick = { plant: [id] };")).toBe(true);
    for (const tab of ["setup", "expectations", "interlocks"]) expect(t.includes(`onclick={(e) => openPoint(e, p.id, pt.name, "${tab}")}`)).toBe(true);
  });
});
