import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildPack, type StripLine } from "./buildpack";
import type { Project } from "./model";
import { pushIn } from "./pushin.testkit";

// v0.9 E576 (ruled 27 Dec 2026, 08:43, as last drafted): each piece's line its part, in bold black, then what to do with
// it under it, in blue, a line each: its markers, the side said, its fuse in, its flash cover on, its note for the
// builder; a jumper's in red. No *click it on*. Where it's clipped on is said only where it matters: the strip's first
// piece, from the rail's end (E572), and the first piece after a gap, from the piece before it.
const ks = pushIn(buildKs01(null).project) as Project;
const lines = (s: string): StripLine[] => buildPack(ks).filter((pg) => pg.strip?.name === s).flatMap((pg) => pg.strip!.lines);

describe("v0.9 E576: a fitting line split, what to get, then what to do with it", () => {
  test("a block: its part, then its markers with their side, its fuse, its flash cover and its note, each a line", () => {
    const x22 = lines("X22");
    // Each terminal its own number since v0.9 E804: *4* before, the bar's.
    expect(x22.find((l) => l.marker === "41-25A / 41-25")).toMatchObject({
      part: "Push-in, fused / feed-through, 2.5 mm², beige",
      do: ["Markers in on the field side: 41-25A on the lower level, 41-25 on the upper", "A 5×20 mm 2 A fuse in"],
    });
    expect(x22.find((l) => l.marker === "41-16")!.do).toEqual(["Marker in on the field side: 41-16"]);
    // X30 marked on both sides (v0.9 E556); its last block's flash cover.
    const x30 = lines("X30");
    expect(x30.filter((l) => /^Push-in/.test(l.part)).at(-1)!.do).toEqual(["Blank marker in on both sides", "Its flash cover on"]);
    // X25's ring blocks, each with its note for the builder (v0.9 E484, E584).
    expect(lines("X25").filter((l) => l.marker).map((l) => l.do.at(-1))).toEqual(["Note: Door ring, both legs", "Note: Panel ring, both legs"]);
  });
  test("no click it on anywhere; the first piece says where it's clipped on, from the rail's left end", () => {
    for (const s of ["X0", "X5", "X19", "X22", "X30", "X33"]) expect(lines(s).some((l) => /click it on|tight against/i.test(l.what))).toBe(false);
    expect(lines("X22")[0]).toMatchObject({ part: "End bracket, 8 mm", do: ["Clip it on 24 mm from the rail's left end"] });
    expect(lines("X30")[0]).toMatchObject({ marker: "X30", do: ["X30 marker in", "Clip it on 2 mm from the rail's left end"] });
    // A screw strip's bracket still screwed down (v0.9 E487).
    expect(lines("X33")[0]!.do.at(-1)).toBe("Tighten its screw");
  });
  test("after a gap, the next piece clipped on from the piece before the gap; the gap no line of its own", () => {
    const x19 = lines("X19");
    const after = x19.find((l) => /after #/.test(l.do.join(" ")))!;
    expect(after.do).toEqual([`Clip it on 5 mm after #${after.no - 1}`]);
    expect(x19[after.no - 2]!.part).toBe("End bracket, 8 mm");
    expect(x19.some((l) => /^Leave /.test(l.what))).toBe(false);
  });
  test("its rows: the part's first, then what to do's; a jumper's part and what to do", () => {
    const l = lines("X22").find((q) => q.marker === "41-25A / 41-25")!;
    expect(l.rows.slice(0, l.partRows).join(" ")).toBe(l.part);
    expect(l.rows.slice(l.partRows).join(" ")).toBe(l.do.join(" "));
    expect(lines("X22").find((q) => q.jumper && /2 way/.test(q.part))!.do[0]).toBe("Into 41-25, 41-28, before the fuse, channel 1");
  });
});
