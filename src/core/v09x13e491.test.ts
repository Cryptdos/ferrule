/** v0.9.x13 PR 8: the pack names a block in words alone, family first (v0.9 E491, ruled 26 Dec 2026, 12:07). */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { stripSteps } from "./buildpack";
import type { Project } from "./model";
import { billOfMaterials } from "./schedules";
import { placedStrips, type PlacedStrip } from "./strips";
import { blockWords } from "./termnames";
import { tableRows } from "./termtable";
import { pushIn } from "./pushin.testkit";

const ks = pushIn(buildKs01(null).project);
const cp01 = buildCp01(null).project;
const strip = (p: Project, n: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === n)!;
const CODE = /[PS]-\dL-\dC-/;

describe("v0.9 E491: a block's words in the order it's picked in", () => {
  test("its family, what it is, its connections, linked levels, then its size, then its colour", () => {
    expect(blockWords({ levels: [{ fn: "feed" }] }, { connection: "push", size: 2.5, colour: "Be" })).toBe("Push-in, feed-through, 2.5 mm², beige");
    expect(blockWords({ levels: [{ fn: "fuse" }, { fn: "feed" }] }, { connection: "push", size: 2.5, colour: "Bk" })).toBe("Push-in, fused / feed-through, 2.5 mm², black");
    expect(blockWords({ levels: [{ fn: "feed", conns: 4 }] }, { connection: "push", size: 2.5, colour: "Be" })).toBe("Push-in, feed-through, 4 connections, 2.5 mm², beige");
    expect(blockWords({ levels: [{ fn: "disconnect", conns: 3, twoOn: "panel" }] }, { connection: "push", size: 2.5, colour: "Gy" })).toBe("Push-in, disconnect, 3 connections, two on the panel side, 2.5 mm², grey");
    expect(blockWords({ levels: [{ fn: "disconnect" }, { fn: "feed" }, { fn: "earth" }] }, { connection: "screw", size: 4, colour: "Be" })).toBe("Screw, disconnect / feed-through with PE foot, 4 mm², beige");
    expect(blockWords({ levels: [{ fn: "earth" }, { fn: "earth" }], linked: true }, { connection: "screw", size: 2.5, colour: "GnYe" })).toBe("Screw, earth / earth, levels linked, 2.5 mm², green and yellow");
  });
});

describe("v0.9 E491: the pack names a block by its words alone", () => {
  test("no code on a strip step's lines or its pick list, anywhere in KS-01's or CP-01's pack", () => {
    for (const p of [ks, cp01])
      for (const ps of placedStrips(p))
        for (const st of stripSteps(p, ps)) {
          for (const l of st.lines) expect(l.what).not.toMatch(CODE);
          for (const r of st.pick ?? []) expect(r.what).not.toMatch(CODE);
        }
  });
  test("KS-01's X25, X24 and X31: each block's line its words, then what to do", () => {
    const x25 = stripSteps(ks, strip(ks, "X25"))[0]!;
    // Its part, then what to do under it, since v0.9 E576. Two blocks of three connections, X21's till v0.9 E584.
    expect(x25.lines.find((l) => l.part.startsWith("Push-in"))!.what).toMatch(/^Push-in, feed-through, 3 connections, two on the field side, 2\.5 mm², beige: Marker in on the field side: 41-62; Note: /);
    expect(x25.pick!.map((r) => `${r.n} × ${r.what}`)[0]).toBe("2 × Push-in, feed-through, 3 connections, two on the field side, 2.5 mm², beige");
    const x24 = stripSteps(ks, strip(ks, "X24"))[0]!;
    // Its blocks' lines, their markers and end plates under them since v0.9 E579 and E575.
    expect(x24.pick!.filter((r) => !r.sub).slice(0, 3).map((r) => r.what)).toEqual(["Push-in, fused, 2.5 mm², black", "Push-in, feed-through, 2.5 mm², beige", "Push-in, disconnect, 2.5 mm², beige"]);
    const x31 = stripSteps(ks, strip(ks, "X31")).flatMap((s) => s.lines).map((l) => l.part).filter((w) => w.startsWith("Push-in"));
    expect(x31).toContain("Push-in, feed-through, 3 connections, two on the field side, 2.5 mm², beige");
  });
  test("the code stays in the Terminals window, beside the same words; the bill says the words alone (v0.9 E565)", () => {
    const rows = tableRows(ks, strip(ks, "X25")).filter((r) => r.code);
    expect(rows[0]).toMatchObject({ code: "P-1L-3C-2.5-FT-BE", words: "Push-in, feed-through, 3 connections, two on the field side, 2.5 mm², beige" });
    expect(billOfMaterials(cp01).some((r) => r.item === "Screw, fused, 2.5 mm², black")).toBe(true);
    expect(billOfMaterials(cp01).some((r) => /S-1L-2C-2\.5-FU-BK/.test(r.item))).toBe(false);
  });
});
