/** v0.9.x13 PR 7: the pack tells the builder exactly which terminal goes where, in order (v0.9 E478). */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { buildPack, stripColRows, stripSteps } from "./buildpack";
import type { Project } from "./model";
import { layPick } from "./packtable";
import { placedStrips, stripBlocks, type PlacedStrip } from "./strips";
import { blockWords } from "./termnames";
import { pushIn } from "./pushin.testkit";

const ks = buildKs01(null);
pushIn(ks.project);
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
    // Its part, then what to do under it, since v0.9 E576; its marker in its column alone since v0.9 E910.
    expect(lines.find((l) => l.marker === "10-6")).toMatchObject({ part: "Screw, fused, 2.5 mm², black", do: ["A 5×20 mm 500 mA fuse in"] });
    expect(lines.find((l) => l.marker === "10-7")).toMatchObject({ part: "Screw, feed-through, 2.5 mm², beige", do: [] });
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
    // Each level its own number, its lower one on 0 V too, since v0.9 E804 (*4* by its supply before, v0.9 E483).
    const fused = steps.flatMap((s) => s.lines).find((l) => l.marker === "28-66A / 28-66")!;
    // Its part's rows, then what to do's, since v0.9 E576.
    expect(fused.rows.slice(0, fused.partRows).join(" ")).toBe(fused.part);
    expect(fused.rows.slice(fused.partRows).join(" ")).toBe(fused.do.join(" "));
    expect(fused.do.at(-1)).toBe("Its flash cover on");
    for (const st of stripSteps(ks.project, strip(ks.project, "X0"))) {
      // Two columns a page since v0.9 E578, each line kept whole in its column.
      for (const l of st.lines) expect(l.at + l.rows.length).toBeLessThanOrEqual(stripColRows(st.band, st.row));
      for (const l of st.lines) expect(l.rows.join(" ")).toBe([l.part, ...l.do].join(" "));
    }
    // And its pick list's (v0.9 E944), a marker's number parted only from the next, never at its dash.
    const said = (spans: readonly (readonly { text: string }[])[]) => spans.map((w) => w.map((x) => x.text).join(""));
    for (const l of layPick(steps[0]!.pick!).lines) {
      expect([said(l.what).join(" "), said(l.details).join(" ")]).toEqual([l.row.what, l.row.details ?? ""]);
      for (const row of said(l.details).slice(0, -1)) expect(row).toMatch(/,$/);
    }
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
    const pages = buildPack(ks.project).filter((pg) => pg.strip?.name === "X24");
    const st = pages[0]!.strip!;
    const blocks = pages.flatMap((pg) => pg.strip!.lines).filter((l) => l.marker);
    const sensor = ["Push-in, fused, 2.5 mm², black", "Push-in, feed-through, 2.5 mm², beige", "Push-in, disconnect, 2.5 mm², beige"];
    expect(blocks.map((l) => l.part)).toEqual([...sensor, ...sensor, ...sensor]);
    // Its fuses named since v0.9 E480, the third with none set; what to do under its part since v0.9 E576.
    expect(blocks.every((l) => /^\S+$/.test(l.marker) && l.do.every((d) => /^A 5×20 mm (1 A )?fuse in(, NO RATING)?$/.test(d)))).toBe(true);
    expect(st.lines.some((l) => l.jumper)).toBe(false);
    // Its blocks' lines, their markers and end plates under them since v0.9 E579 and E575.
    expect(st.pick!.filter((r) => !r.sub).map((r) => `${r.n} × ${r.what}`).slice(0, 3)).toEqual(sensor.map((x) => `3 × ${x}`));
  });
});
