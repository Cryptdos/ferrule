/** v0.9.x13 PR 7: the pack tells the builder exactly which terminal goes where, in order (v0.9 E478). */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { STRIP_PACK_LINES, buildPack, stripSteps } from "./buildpack";
import type { Project } from "./model";
import { wrapWords } from "./packpages";
import { placedStrips, stripBlocks, type PlacedStrip } from "./strips";
import { blockWords } from "./termnames";

const ks = buildKs01(null);
const cp01 = buildCp01(null).project;
const strip = (p: Project, n: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === n)!;

describe("v0.9 E478: a block in words, everything that sets it apart", () => {
  test("its levels upper first, its connection, size and colour; three or four connections, an earth foot and linked levels said", () => {
    expect(blockWords({ levels: [{ fn: "fuse" }] }, { connection: "screw", size: 2.5, colour: "Bk" })).toBe("Screw, fused, 2.5 mm², black");
    expect(blockWords({ levels: [{ fn: "fuse" }, { fn: "feed" }] }, { connection: "push", size: 4, colour: "Be" })).toBe("Push-in, fused / feed-through, 4 mm², beige");
    expect(blockWords({ levels: [{ fn: "feed", conns: 3 }] }, { connection: "push", size: 2.5, colour: "Be" })).toBe("Push-in, feed-through, 3 connections, two on the field side, 2.5 mm², beige");
    expect(blockWords({ levels: [{ fn: "disconnect", conns: 3, twoOn: "panel" }] }, { connection: "push", size: 2.5, colour: "Gy" })).toBe("Push-in, disconnect, 3 connections, two on the panel side, 2.5 mm², grey");
    expect(blockWords({ levels: [{ fn: "feed", conns: 4 }] }, { connection: "screw", size: 2.5, colour: "Be" })).toBe("Screw, feed-through, 4 connections, 2.5 mm², beige");
    expect(blockWords({ levels: [{ fn: "disconnect" }, { fn: "feed" }, { fn: "earth" }] }, { connection: "screw", size: 4, colour: "Be" })).toBe("Screw, disconnect / feed-through with PE foot, 4 mm², beige");
    expect(blockWords({ levels: [{ fn: "earth" }, { fn: "earth" }], linked: true }, { connection: "screw", size: 2.5, colour: "GnYe" })).toBe("Screw, earth / earth, levels linked, 2.5 mm², green and yellow");
  });
});

describe("v0.9 E478: every block's line names it in full, whatever its strip's setup", () => {
  test("CP-01's X1: its fused blocks and its feed-throughs each by levels, connection, size and colour", () => {
    const lines = stripSteps(cp01, strip(cp01, "X1")).flatMap((s) => s.lines);
    // Its short code first since v0.9 E490.
    // Its fuse named since v0.9 E480.
    expect(lines.find((l) => l.marker === "10-6")!.what).toBe("Screw, fused, 2.5 mm², black: marker in, click it on, a 5×20 mm 500 mA fuse in");
    expect(lines.find((l) => l.marker === "10-7")!.what).toBe("Screw, feed-through, 2.5 mm², beige: marker in, click it on");
  });
  test("the pick list counts by the same words: a block of three or four connections isn't counted with two-wire ones", () => {
    const pick = stripSteps(ks.project, strip(ks.project, "X31"))[0]!.pick!.map((r) => `${r.n} × ${r.what}`);
    expect(pick).toEqual(
      expect.arrayContaining([
        "1 × Push-in, feed-through, 3 connections, two on the field side, 2.5 mm², beige",
        "1 × Push-in, feed-through, 4 connections, 2.5 mm², beige",
        "1 × Push-in, disconnect, 3 connections, two on the panel side, 2.5 mm², beige",
      ]),
    );
    expect(pick.some((r) => /^\d+ × Push-in, feed-through, 2\.5 mm², beige$/.test(r))).toBe(false);
  });
  test("a line too long for its column wraps onto the next rows, nothing cut; a page holds its rows, not its lines", () => {
    const steps = stripSteps(ks.project, strip(ks.project, "X6"));
    // Its lower level on 0 V numbered 4 by it since v0.9 E483.
    const fused = steps.flatMap((s) => s.lines).find((l) => l.marker === "4 / 28-66")!;
    expect(fused.rows.length).toBe(2);
    expect(fused.rows.join(" ")).toBe(fused.what);
    expect(fused.what.endsWith("its flash cover on")).toBe(true);
    for (const st of stripSteps(ks.project, strip(ks.project, "X0"))) {
      expect(st.lines.reduce((a, l) => a + l.rows.length, 0)).toBeLessThanOrEqual(STRIP_PACK_LINES);
      for (const l of st.lines) expect(l.rows).toEqual(wrapWords(l.what, 165 - 42 - 1));
    }
    for (const r of steps[0]!.pick!) expect(r.rows.join(" ")).toBe(r.what);
  });
});

describe("v0.9 E478: KS-01's sensor row", () => {
  test("sheet 44: three sensors, each 24 V fused, 0 V and its signal on a disconnect, on X24 on the internal wall's left face; no jumper", () => {
    expect(ks.sheets.sensors.number).toBe(44);
    const x24 = strip(ks.project, "X24");
    expect(x24.page.ga?.wall?.face).toBe("left");
    expect(stripBlocks(x24.rs).map((b) => b.levels.map((l) => l.fn).join("/"))).toEqual(["fuse", "feed", "disconnect", "fuse", "feed", "disconnect", "fuse", "feed", "disconnect"]);
    expect(x24.rs.jumpers ?? []).toEqual([]);
  });
  test("its step names every block as it's picked, in fitting order, its markers in", () => {
    const st = buildPack(ks.project).find((pg) => pg.strip?.name === "X24")!.strip!;
    const blocks = st.lines.filter((l) => l.marker);
    const sensor = ["Push-in, fused, 2.5 mm², black", "Push-in, feed-through, 2.5 mm², beige", "Push-in, disconnect, 2.5 mm², beige"];
    expect(blocks.map((l) => l.what.split(":")[0])).toEqual([...sensor, ...sensor, ...sensor]);
    // Its fuses named since v0.9 E480, the third with none set.
    expect(blocks.every((l) => /marker in, click it on(, a 5×20 mm (1 A )?fuse in(, NO RATING)?)?$/.test(l.what))).toBe(true);
    expect(st.lines.some((l) => l.jumper)).toBe(false);
    expect(st.pick!.map((r) => `${r.n} × ${r.what}`).slice(0, 3)).toEqual(sensor.map((x) => `3 × ${x}`));
  });
});
