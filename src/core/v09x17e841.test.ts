/**
 * v0.9 E841: a sheet as a DXF is what prints. A detail's frame cut nothing, so the whole door was drawn over its sheet at the
 * detail's size; every pale or coloured shape was solid black, over its words; and a name squeezed to fit its box in the title
 * block wasn't, and ran into the next.
 */
import { describe, expect, test } from "bun:test";
import { dxfWithin, fanned, writeDxf, type DxfBox, type DxfEntity } from "./dxf";

const box: DxfBox = { x0: 10, y0: 10, x1: 30, y1: 20 };
const layer = "LAYOUT" as const;
const points = (e: DxfEntity): [number, number][] => (e.t === "line" ? [e.a, e.b] : e.t === "poly" || e.t === "solid" ? e.pts : e.t === "text" ? [e.at] : [[e.c[0] - e.r, e.c[1] - e.r], [e.c[0] + e.r, e.c[1] + e.r]]);
const inside = (es: DxfEntity[]) => es.flatMap(points).every(([x, y]) => x >= box.x0 - 1e-9 && x <= box.x1 + 1e-9 && y >= box.y0 - 1e-9 && y <= box.y1 + 1e-9);

describe("cut to a frame", () => {
  test("a line is the part of it that's inside, and one that misses is gone", () => {
    expect(dxfWithin({ t: "line", layer, a: [0, 15], b: [40, 15], dash: true }, box)).toEqual([{ t: "line", layer, a: [10, 15], b: [30, 15], dash: true }]);
    expect(dxfWithin({ t: "line", layer, a: [12, 12], b: [28, 18] }, box)).toEqual([{ t: "line", layer, a: [12, 12], b: [28, 18] }]);
    expect(dxfWithin({ t: "line", layer, a: [0, 0], b: [40, 5] }, box)).toEqual([]);
    // Its box crosses the frame's, and it doesn't.
    expect(dxfWithin({ t: "line", layer, a: [5, 14], b: [14, 5] }, box)).toEqual([]);
  });

  test("an outline that goes out and comes back is its runs inside", () => {
    const out = dxfWithin({ t: "poly", layer, pts: [[5, 12], [35, 12], [35, 18], [5, 18]], closed: true }, box);
    expect(out).toEqual([{ t: "poly", layer, pts: [[10, 12], [30, 12]] }, { t: "poly", layer, pts: [[30, 18], [10, 18]] }]);
    // The door's own edge, round all of it, isn't seen.
    expect(dxfWithin({ t: "poly", layer, pts: [[-100, -100], [200, -100], [200, 200], [-100, 200]], closed: true }, box)).toEqual([]);
    // One wholly inside stays the shape it is.
    const own: DxfEntity = { t: "poly", layer, pts: [[12, 12], [14, 12], [14, 14]], closed: true };
    expect(dxfWithin(own, box)).toEqual([own]);
  });

  test("circles, arcs and filled shapes cross its edge as what's inside of them", () => {
    const whole: DxfEntity = { t: "circle", layer, c: [20, 15], r: 3 };
    expect(dxfWithin(whole, box)).toEqual([whole]);
    for (const e of [{ t: "circle", layer, c: [10, 15], r: 3 }, { t: "arc", layer, c: [30, 20], r: 4, start: 180, end: 270 }, { t: "disc", layer, c: [30, 15], r: 2 }, { t: "solid", layer, pts: [[25, 5], [35, 5], [35, 25], [25, 25]] }] as DxfEntity[]) {
      const out = dxfWithin(e, box);
      expect({ is: e.t, some: out.length > 0, inside: inside(out) }).toEqual({ is: e.t, some: true, inside: true });
      expect(dxfWithin({ ...e, ...("c" in e ? { c: [100, 100] } : { pts: e.t === "solid" ? e.pts.map(([x, y]) => [x + 90, y]) : [] }) } as DxfEntity, box)).toEqual([]);
    }
    // The part of a filled box that's inside, no more and no less.
    const [q] = dxfWithin({ t: "solid", layer, pts: [[25, 5], [35, 5], [35, 25], [25, 25]] }, box);
    expect(new Set(points(q!).map(String))).toEqual(new Set(["25,10", "30,10", "30,20", "25,20"]));
    // An arc that goes past nought is followed the way it's drawn.
    expect(inside(dxfWithin({ t: "arc", layer, c: [10, 15], r: 3, start: 300, end: 60 }, box))).toBe(true);
    expect(dxfWithin({ t: "arc", layer, c: [10, 15], r: 3, start: 120, end: 240 }, box).flatMap(points).filter(([x]) => x > 10.001)).toEqual([]);
  });
});

test("a filled shape of more than four corners is triangles", () => {
  expect(fanned([[0, 0], [1, 0]], layer)).toEqual([]);
  expect(fanned([[0, 0], [1, 0], [1, 1], [0, 1]], layer)).toHaveLength(1);
  expect(fanned([[0, 0], [2, 0], [3, 1], [2, 2], [0, 2]], layer)).toHaveLength(3);
});

test("words squeezed to fit are squeezed in it", () => {
  const text = (squeeze?: number) => writeDxf([{ t: "text", layer: "TEXT", at: [5, 5], height: 1.8, text: "FERRULE", rotation: 0, align: "left", ...(squeeze ? { squeeze } : {}) }], 297, 210);
  expect(text(0.71)).toContain("\r\n1\r\nFERRULE\r\n41\r\n0.71\r\n7\r\n");
  expect(text()).toContain("\r\n1\r\nFERRULE\r\n7\r\n");
});
