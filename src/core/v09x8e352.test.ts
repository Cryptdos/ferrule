/** v0.9.x8 PR 1: a wire laid straight onto a lamp's test terminal stays straight (E352). */
import { beforeAll, describe, expect, test } from "bun:test";
import type { Avoid } from "libavoid-js";
import { buildKs01, type Ks01 } from "../bench/ks01";
import { loadServerAvoid } from "../server/avoid";
import { setManualRoute } from "./ops";
import { routePage } from "./routing";
import { refitManual } from "./wires";

let avoid: Avoid | null;
beforeAll(async () => {
  avoid = await loadServerAvoid();
});
const ks = (): { k: Ks01; page: Ks01["project"]["pages"][number] } => {
  const k = buildKs01(avoid);
  return { k, page: k.project.pages.find((p) => p.segments.includes(k.wires.lt!))! };
};

describe("v0.9 E352: a wire into a lamp's test terminal", () => {
  test("a straight route laid by hand is kept while its ends stay in line; out of line, the router has it", () => {
    expect(refitManual([[0, 0], [0, 5]], [0, 0], [0, 7])).toEqual([[0, 0], [0, 7]]);
    expect(refitManual([[0, 0], [0, 5]], [0, 0], [2, 5])).toBeNull();
  });

  test("KS-01: TESTED's test terminal fed from the LT rail above, laid straight by hand, stays straight; moved sideways it's routed, moved back it's routed again", () => {
    const { k, page } = ks();
    const w = page.segments.find((s) => s.id === k.wires.lt!.id)!;
    const [a, b] = [w.points[0]!, w.points[w.points.length - 1]!];
    expect(a[0]).toBe(b[0]);
    setManualRoute(k.project, page.id, w.id, [a, b]);
    expect(w.route).toBe("manual");
    routePage(avoid, page);
    expect(w.points).toEqual([a, b]);
    const lamp = page.elements.find((e) => e.id === w.to[0])!;
    lamp.pos = [lamp.pos[0] + 4, lamp.pos[1]];
    routePage(avoid, page);
    expect(w.route).toBe("auto");
    expect(w.points.length).toBeGreaterThan(2);
  });

  test("with nothing in the way, the router brings a wire into the test dot from above, not round to its right", () => {
    const { k, page } = ks();
    const w = page.segments.find((s) => s.id === k.wires.lt!.id)!;
    // FAULT's contact over TESTED, and its tag, are in the way on KS-01: moved clear, the wire comes straight down.
    const lamp = page.elements.find((e) => e.id === w.to[0])!;
    for (const e of page.elements) if (e.id !== lamp.id && e.symbol === "contact" && Math.abs(e.pos[0] - lamp.pos[0]) < 3 && e.pos[1] < lamp.pos[1] && e.pos[1] > lamp.pos[1] - 10) e.pos = [e.pos[0] - 12, e.pos[1]];
    w.points = [];
    routePage(avoid, page);
    const [p, q] = [w.points[w.points.length - 2]!, w.points[w.points.length - 1]!];
    expect(p[0]).toBe(q[0]);
    expect(p[1]).toBeLessThan(q[1]);
  });
});
