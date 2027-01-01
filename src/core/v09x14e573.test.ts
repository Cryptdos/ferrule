import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { billOfMaterials, terminalBlockSchedule } from "./schedules";
import { blockWords } from "./termnames";
import { placedStrips } from "./strips";
import { stripSteps } from "./buildpack";
import { pushIn } from "./pushin.testkit";

// v0.9 E573 (ruled 27 Dec 2026, 08:43, as drafted): a block's words with a comma after its family, *Push-in,
// feed-through, 2.5 mm², beige*, wherever they are. Found on a print of the pack: *Push-in feed-through*.
const ks = pushIn(buildKs01(null).project) as Project;

describe("v0.9 E573: a block's words with a comma after its family", () => {
  test("its family, a comma, then what it is", () => {
    expect(blockWords({ levels: [{ fn: "feed" }] }, { connection: "push", size: 2.5, colour: "Be" })).toBe("Push-in, feed-through, 2.5 mm², beige");
    expect(blockWords({ levels: [{ fn: "fuse" }, { fn: "feed" }] }, { connection: "screw", size: 4, colour: "Be" })).toBe("Screw, fused / feed-through, 4 mm², beige");
    expect(blockWords({ levels: [{ fn: "disconnect" }, { fn: "feed" }, { fn: "earth" }] }, { connection: "screw", size: 4, colour: "Be" })).toBe("Screw, disconnect / feed-through with PE foot, 4 mm², beige");
  });
  test("wherever they're said: the pack's lines and pick list, the bill, the terminal blocks schedule", () => {
    const st = stripSteps(ks, placedStrips(ks).find((q) => q.rs.strip === "X22")!)[0]!;
    expect(st.pick!.map((r) => r.what)).toContain("Push-in, feed-through, 2.5 mm², beige");
    expect(st.lines.some((l) => l.what.startsWith("Push-in, fused / feed-through, 2.5 mm², beige"))).toBe(true);
    expect(billOfMaterials(ks).some((r) => r.item === "Push-in, feed-through, 2.5 mm², beige")).toBe(true);
    expect(terminalBlockSchedule(ks).some((r) => r.words === "Screw, fused / feed-through, 4 mm², beige")).toBe(true);
    for (const r of billOfMaterials(ks)) expect(r.item).not.toMatch(/^(Push-in|Screw) (feed-through|fused|disconnect|earth)/);
  });
});
