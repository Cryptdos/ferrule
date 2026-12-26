import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { clone, type Project } from "./model";
import { addStripJumper, removeStripJumper, setJumperSpan, toggleJumperTooth } from "./ops";
import { placedStrips, stripBlocks, type PlacedStrip } from "./strips";
import { otherPotentials } from "./termtable";

// v0.9 E448: a jumper across another potential takes its tooth out (ruled 15:38, as suggested): when a jumper is made or
// stretched, a block at another potential than the jumper's first gets its tooth out, following what the drawing says;
// a tooth put back there is flagged by Check. Found on 0.9.145: a tooth came out only where a row between wasn't picked.
const ks = buildKs01(null).project;
const strip = (p: Project, n: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === n)!;
const ids = (p: Project, n: string) => stripBlocks(strip(p, n).rs).map((b) => b.id);

describe("v0.9 E448: a jumper across another potential takes its tooth out", () => {
  test("made across a block at another potential, even one picked, its tooth comes out; its ends keep theirs", () => {
    const p = clone(ks);
    const x22 = strip(p, "X22");
    const b = ids(p, "X22");
    // X22's first three: N, the board's switched L1 (PAN_L1), N. Its J1 taken off and made again, all three picked.
    removeStripJumper(p, x22.page.id, x22.rail.id, "X22", x22.rs.jumpers![0]!.id);
    const j = addStripJumper(p, x22.page.id, x22.rail.id, "X22", [b[0]!, b[1]!, b[2]!], 0);
    expect(j.out).toEqual([b[1]]);
    expect(otherPotentials(p, strip(p, "X22").rs, j)).toEqual([b[1]]);
  });
  test("stretched over one, its tooth comes out; one at its own potential keeps its tooth", () => {
    const p = clone(ks);
    const x22 = strip(p, "X22");
    const b = ids(p, "X22");
    removeStripJumper(p, x22.page.id, x22.rail.id, "X22", x22.rs.jumpers![0]!.id);
    const j = addStripJumper(p, x22.page.id, x22.rail.id, "X22", [b[0]!, b[1]!], 0);
    // Its end on the switched line, another potential: an end keeps its tooth, as E402 has it.
    expect(j.out).toBeUndefined();
    setJumperSpan(p, x22.page.id, x22.rail.id, "X22", j.id, b[0]!, b[2]!);
    expect(strip(p, "X22").rs.jumpers!.find((x) => x.id === j.id)!.out).toEqual([b[1]]);
    // X6's jumper over its four 24 V blocks: all one potential, no tooth out.
    expect(strip(ks, "X6").rs.jumpers![0]!.out).toBeUndefined();
  });
  test("a tooth put back there is flagged by Check, its Show into the window; KS-01 has none", () => {
    expect(checkProject(ks).filter((f) => /its tooth is in/.test(f.message))).toEqual([]);
    const p = clone(ks);
    const x22 = strip(p, "X22");
    const b = ids(p, "X22");
    toggleJumperTooth(p, x22.page.id, x22.rail.id, "X22", x22.rs.jumpers![0]!.id, b[1]!);
    const f = checkProject(p).filter((x) => /its tooth is in/.test(x.message));
    expect(f.map((x) => x.message.replace(/\d+-\d+/g, "#"))).toEqual(["Backplate C2: rail 10: X22's J1 bridges block 2 (PAN_L1 16), at another potential than its first block's (N 10): its tooth is in"]);
    expect(f[0]!.level).toBe("warning");
    expect(f[0]!.strip).toEqual({ page: x22.page.id, rail: x22.rail.id, strip: "X22" });
  });
});
