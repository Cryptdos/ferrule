import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { railNumber } from "./ga";
import { cutPieces } from "./schedules";

/** v0.9 E390: the pack names a rail as the layout does. */
const ks = buildKs01(null).project;
const pack = buildPack(ks);

describe("v0.9 E390: the pack names a rail as the layout does", () => {
  test("KS-01's X0: its rail's fitting step says the rail the layout badges, its cut piece beside it; the strip's own, the rail alone", () => {
    const plate = ks.pages.find((p) => (p.gaItems ?? []).some((i) => i.kind === "rail" && i.y > 0) && p.title === "Backplate C2")!;
    const strip = pack.find((p) => p.head?.endsWith("terminal strip X0"))!;
    expect(strip).toBeTruthy();
    // The rail X0 sits on: its number on the layout, its sheet's rails top to bottom, and its cut piece in the cut list.
    const no = Number(/^On rail (\d+)/.exec(strip.head!)![1]);
    const rail = (plate.gaItems ?? []).filter((r) => r.kind === "rail").find((r) => railNumber(plate, r) === no)!;
    const piece = cutPieces(ks).find((c) => c.id === rail.id)!.no;
    expect(no).not.toBe(piece);
    expect(strip.head).toBe(`On rail ${no}, on backplate C2: terminal strip X0`);
    // X0 is the first thing on it, so the rail's first page goes on from it (v0.9 E907).
    expect(pack.some((p) => p.head === `On rail ${no}, cut piece ${piece}, after X0, on backplate C2`)).toBe(true);
  });
  test("where the rail's number and its cut piece's are one, it says the rail alone", () => {
    for (const pg of pack.filter((p) => p.title.startsWith("On rail "))) {
      const m = /^On rail (\d+)(?:, cut piece (\d+))?/.exec(pg.title)!;
      if (m[2] !== undefined) expect(m[2]).not.toBe(m[1]);
    }
  });
});
