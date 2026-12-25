import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import { platesToMake } from "./platemake";
import { layoutPlates } from "./platesheet";
import { exportDetails } from "./titleblock";

describe("v0.9 E29: a door handle links to its isolator on the backplate, and back", () => {
  test("Properties link the handle to its body and the body to its handle", () => {
    const s = readFileSync(join(import.meta.dir, "../web/components/GaProps.svelte"), "utf8");
    // A link row (v0.9 E414: the grid's): *Its body* or *Its handle*, on its surface, ↗ to it.
    expect(s).toContain('const whose = it.part === "handle" ? "Its body" : "Its handle";');
    expect(s).toContain('if (other) add({ id: "gotoOther", category: c, label: whose, value: `on ${where(other.page)}`, editor: { kind: "link", to: `goto:${other.it.id}` }');
    expect(s).toContain('if (to.startsWith("goto:")) return editor.goTo(to.slice(5));');
  });
});

describe("v0.9 E30: the plates' drawings start on a fresh page", () => {
  test("KS-01's label plates: no drawing on a page with the schedule", () => {
    const { project: p } = buildKs01(null);
    const pages = layoutPlates(platesToMake(p));
    for (const pg of pages) expect(!!pg.schedule && pg.cells.length > 0).toBe(false);
    const first = pages.findIndex((pg) => pg.cells.length);
    expect(pages[first - 1]?.schedule).toBeDefined();
  });
});

describe("v0.9 E38: the serial number on every print-out", () => {
  test("every export's head has the project's serial number", () => {
    const { project: p } = buildKs01(null);
    expect(exportDetails(p, new Date(2026, 11, 16)).find((l) => l.label === "Serial no.")?.value).toBe(p.project.serialNo);
  });
});
