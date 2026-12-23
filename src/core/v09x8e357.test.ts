/** v0.9.x8 PR 1: a drawing's routes come out the same every time (E357). */
import { beforeAll, describe, expect, test } from "bun:test";
import type { Avoid } from "libavoid-js";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { loadServerAvoid } from "../server/avoid";
import type { Page, Project } from "./model";
import { fanIn, routeOf } from "./wires";

let avoid: Avoid | null;
beforeAll(async () => {
  avoid = await loadServerAvoid();
});

/** Every page's fans, by the wires' places on the page: what's drawn, whatever the wires' ids. */
const fans = (p: Project) =>
  p.pages.map((pg: Page) => {
    const f = fanIn(pg, (s) => routeOf(pg, s));
    return pg.segments.map((s) => JSON.stringify(f.get(s.id) ?? null));
  });
/** The same drawing, its wires' ids made afresh in the other order. */
function renamed(p: Project): Project {
  const q = structuredClone(p);
  for (const pg of q.pages) {
    const n = pg.segments.length;
    pg.segments.forEach((s, i) => (s.id = `w_${String(n - i).padStart(4, "0")}`));
  }
  return q;
}

describe("v0.9 E357: the fan's ties broken by the wires' order on the page, not their ids", () => {
  test("CP-02 and KS-01 fan the same with their wires' ids swapped round", () => {
    for (const p of [buildCp02(avoid).project, buildKs01(avoid).project]) {
      const a = fans(p);
      const b = fans(renamed(p));
      expect(b).toEqual(a);
    }
  });
});
