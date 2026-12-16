import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import { pointRef } from "./points";
import { setExpectation } from "./ops";
import { compile, initialState, judge, toggle } from "./sim";
import { parseProject } from "./validate";
import { plantLabel } from "./model";

const web = (f: string) => readFileSync(join(import.meta.dir, "../web", f), "utf8");

describe("v0.9 E60: expectations on a channel", () => {
  const { project: p } = buildKs01(null);
  const m = p.plant.find((x) => x.module && plantLabel(x) === "A5-6")!;
  const io7 = pointRef(m.id, "IO7");
  const io8 = pointRef(m.id, "IO8");

  test("a channel's expectation is set, kept in the file and judged in Simulate (KS-01's A5-6:IO8 should be on when A5-6:IO7 on)", () => {
    // KS-01's sheet 5 holds one already (v0.8 E126): a channel is a module's point, named as a plant's is.
    const e = p.expectations.find((x) => x.point === io8 && x.when[0]?.ref === io7)!;
    expect(e).toBeDefined();
    const id = setExpectation(p, { kind: "never", when: [{ ref: io8, on: true }] });
    expect(parseProject(JSON.parse(JSON.stringify(p))).expectations.find((x) => x.id === id)?.when[0]?.ref).toBe(io8);
    const c = compile(p);
    let s = initialState(c);
    expect(judge(c, s, e)).toBe("ok");
    const never = p.expectations.find((x) => x.id === id)!;
    expect(judge(c, s, never)).toBe("ok");
    s = toggle(c, s, io7);
    expect(judge(c, s, e)).toBe("wait");
  });

  test("a channel's fly-out in Controller has Expectations, as a point's has", () => {
    const v = web("components/ControllerView.svelte");
    expect(v).toContain('onclick={() => (editor.pointTab = "expectations")}>Expectations');
    expect(v).toContain('<RuleSection {editor} mode="expectation" plant={picked.plant} point={picked.point} />');
  });

  test("the window lists every expectation by plant and by channel, each with a link to where it's set", () => {
    const d = web("components/ExpectationsDialog.svelte");
    expect(d).toContain("By plant · {groups.plant.length}");
    expect(d).toContain("By channel · {groups.channels.length}");
    expect(d).toContain('aria-label="Go to where it\'s set" onclick={() => goTo(e)}');
    expect(d).toContain("+ Should be … when …</button>");
    expect(web("editor.svelte.ts")).toContain("goToExpectations(ref: string): boolean");
  });
});
