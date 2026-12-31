/** v0.9 E130, E131, E134 to E140: Design's marks, lists, cards and bars. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "../core/checks";
import { addDesignPoint, updateDesignPoint } from "../core/design";
import { pointOnChannel } from "../core/design";
import { channelSaid } from "../core/points";
import { markOf, plantFlags, setUpFlag, setUpMark } from "./checkdots";
import { channelMark, itemMarks, pointSteps, stepsLeft } from "./pointstatus";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const p = buildKs01(null).project;
const findings = checkProject(p);

describe("v0.9 E130: a point's steps are counted in one place", () => {
  test("its plant's mark, and its row's dots in the grid (v0.9 E705), are the same list", () => {
    const dots = readFileSync(new URL("./griddots.ts", import.meta.url), "utf8");
    expect(dots).toContain("for (const s of pointSteps(project, p, q)) {");
    const all = new Set(p.plant.flatMap((x) => (x.module ? [] : (x.points ?? []).flatMap((q) => pointSteps(p, x, q).map((s) => s.key)))));
    // *What kind* and *Signal* are one since v0.9 E797.
    expect([...all].every((k) => ["io", "signal", "sensor", "goes", "channel", "terms", "sim"].includes(k))).toBe(true);
  });
  test("the tip lists each step left and each finding", () => {
    const item = p.plant.find((x) => !x.module && (x.points ?? []).length)!;
    const pt = addDesignPoint(p, item.id);
    updateDesignPoint(p, item.id, pt.name, { form: "analogue-out" });
    const q = item.points!.find((x) => x.name === pt.name)!;
    const s = stepsLeft(p, item, q);
    expect(s.names).toContain("Signal");
    expect(s.names).toContain("Channel");
    // A line a step since v0.9 E599.
    expect(setUpMark(s.names)?.said).toBe([`${s.left} still to set`, ...s.names].join("\n"));
    expect(setUpMark(s.names)?.text).toBe(String(s.left));
  });
});

describe("v0.9 E131: steps left first, as a count; a ! where a finding is all that's left, wherever the mark sits", () => {
  test("a count in Check's colour; a !; none", () => {
    expect(markOf(2, ["a", "b"], { level: "error", said: "x\ny" })).toEqual({ text: "2", level: "error", said: "a\nb\nCheck: x\nCheck: y" });
    expect(markOf(0, [], { level: "warning", said: "x" })).toEqual({ text: "!", level: "warning", said: "Check: x" });
    expect(markOf(0, [])).toBeUndefined();
  });
  test("a plant's row adds its points' steps; a module's those of the points on its channels; each tip says whose", () => {
    const marks = itemMarks(p, findings);
    for (const x of p.plant.filter((x) => !x.module)) {
      const left = (x.points ?? []).reduce((n, q) => n + stepsLeft(p, x, q).left, 0);
      const flag = plantFlags(p, findings).get(x.id);
      expect(marks.get(x.id)?.text).toBe(left ? String(left) : flag ? "!" : undefined);
    }
    const withMod = [...marks].find(([id, m]) => p.plant.find((x) => x.id === id)?.module && /^\d+$/.test(m.text));
    expect(withMod?.[1].said ?? "still to set").toContain("still to set");
  });
  test("a channel's mark is its point's: the steps left on it, else a !", () => {
    for (const m of p.plant.filter((x) => x.module))
      for (const ch of m.points ?? []) {
        const on = pointOnChannel(p, { module: m.id, point: ch.name });
        const mk = channelMark(p, on, setUpFlag(findings, m.id, ch.name));
        const left = on ? stepsLeft(p, on.plant, on.point).left : 0;
        if (left) expect(mk?.text).toBe(String(left));
      }
  });
});

describe("v0.9 E139: an expectation says what its point is, and goes to it on the schematic", () => {
  test("a channel is said by the plant's point on it, else by its own label", () => {
    const [item, q] = p.plant.filter((x) => !x.module).flatMap((x) => (x.points ?? []).filter((q) => q.channel).map((q) => [x, q] as const))[0]!;
    const m = p.plant.find((x) => x.id === q.channel!.module)!;
    const ch = m.points!.find((x) => x.name === q.channel!.point)!;
    expect(channelSaid(p, m, ch)).toContain(q.name);
    expect(channelSaid(p, item, q)).toBe("");
    const spare = p.plant.filter((x) => x.module).flatMap((x) => (x.points ?? []).map((y) => [x, y] as const)).find(([x, y]) => !pointOnChannel(p, { module: x.id, point: y.name }))!;
    expect(channelSaid(p, ...spare)).toBe(spare[1].label ?? "");
  });
  test("the button goes to the view that shows it, there only where it's drawn", () => {
    const d = src("ExpectationsDialog.svelte");
    expect(d).toContain('{#if drawnAt(picked.of)}<button class="icon" title="Go to it on its sheet"');
    expect(d).toContain("if (at) return pointView(editor.project, at.item, at.point)?.el.id;");
  });
});
