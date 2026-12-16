import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import { railNumber } from "../core/ga";

const layer = readFileSync(join(import.meta.dir, "components/GaLayer.svelte"), "utf8");

describe("v0.9 E17: rails numbered on the layout; a part's cut number off it", () => {
  test("the badge is each rail's number, on screen only; no cut number on the layout", () => {
    expect(layer).toContain('<g class="railno">');
    expect(layer).toContain("railNumber(pg, r)");
    expect(layer).not.toContain("pieceNo");
    expect(layer).toContain(":global(body.printing) .ga .railno");
  });
  test("KS-01's backplate: its rails numbered as Check names them", () => {
    const { project: p } = buildKs01(null);
    const pg = p.pages.find((x) => (x.gaItems ?? []).filter((r) => r.kind === "rail").length > 1)!;
    const rails = pg.gaItems!.filter((r) => r.kind === "rail");
    expect(rails.map((r) => railNumber(pg, r)).sort()).toEqual(rails.map((_, i) => i + 1));
  });
});
