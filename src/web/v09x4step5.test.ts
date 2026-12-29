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
  test("its row's mark, its tip and its fly-out's steps are the same list", () => {
    const set = src("PointSetUp.svelte");
    expect(set).toContain("pointSteps(editor.project, plant, point)");
    // A step that's optional by itself (v0.9 E627's *Measures*, in the IO type's group) stays optional.
    expect(set).toMatch(/set\.has\(s\.key\) && !\("optional" in s\) \? \{ todo: !set\.get\(s\.key\) \} : \{ optional: true \}/);
    // The point named on its hover's first line since v0.9 E599.
    expect(src("PointFly.svelte")).toContain("setUpMark(steps.names, setUpFlag(editor.findings, plant.id, point.name), `${plantLabel(plant)} ${point.name}`)");
    expect(src("DesignTable.svelte")).toContain('title="Set up{mk ? `\\n${mk.said}` : ""}"');
  });
  test("the keys counted are the keys the fly-out draws, Measures not one of them", () => {
    const set = src("PointSetUp.svelte");
    // IO type and What kind in place of Group and Form since v0.9 E319.
    for (const key of ["io", "kind", "signal", "sensor", "goes", "channel", "terms", "sim"]) expect(set).toContain(`{ key: "${key}"`);
    const all = new Set(p.plant.flatMap((x) => (x.module ? [] : (x.points ?? []).flatMap((q) => pointSteps(p, x, q).map((s) => s.key)))));
    expect(all.has("measures")).toBe(false);
  });
  test("the tip lists each step left and each finding", () => {
    const item = p.plant.find((x) => !x.module && (x.points ?? []).length)!;
    const pt = addDesignPoint(p, item.id);
    updateDesignPoint(p, item.id, pt.name, { form: "powered-out" });
    const q = item.points!.find((x) => x.name === pt.name)!;
    const s = stepsLeft(p, item, q);
    expect(s.names).toContain("Signal");
    expect(s.names).toContain("Channel");
    // A line a step since v0.9 E599.
    expect(setUpMark(s.names)?.said).toBe([`${s.left} still to set`, ...s.names].join("\n"));
    expect(setUpMark(s.names)?.text).toBe(String(s.left));
  });
  test("every unset step carries the amber mark, open or folded", () => {
    // Its hover what's still to set where the step says (a description's codes to answer, v0.9 E614).
    expect(src("Steps.svelte").match(/<span class="pt-dot warning" title=\{s\.todoSaid \?\? "Still to set"\}><\/span>/g)?.length).toBe(2);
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

describe("v0.9 E134 to E136: the controller's cards", () => {
  const c = src("ControllerView.svelte");
  test("a channel on a card opens its module with it picked, on Set up", () => {
    expect(c).toContain("<tr onclick={() => openChannel(om.id, ch.name)}");
    expect(c).toContain('editor.pointTab = "setup";\n    editor.designPick = { plant: [module], point };');
  });
  test("a module's head is coloured by its IO type, from the palette; none with no channels", () => {
    expect(c).toContain('<button class="ohead {ioKind(om)}"');
    expect(c).toContain('<div class="phead {ioKind(m)}">');
    for (const k of ["io-di", "io-do", "io-ai", "io-ao", "io-uio", "io-mixed"]) expect(c).toContain(`.phead.${k} {`);
  });
  test("a module's terminals are the fly-out from the foot, one piece of code with a plant's; the window is gone", () => {
    expect(c).toContain("<TermFoot ");
    expect(src("PlantPage.svelte")).toContain("<TermFoot ");
    expect(src("EditorView.svelte")).not.toContain("TerminalsDialog");
  });
});

test("v0.9 E137: Equipment's and Parts' lists fold every group and open them again", () => {
  // Equipment's and Parts' on their one parent list since v0.9 E383.
  // The Devices window's too since v0.9 E415.
  // The fold button since v0.9 E583.
  expect(src("DesignList.svelte")).toContain("<FoldAllButton expands={allFolded}");
  for (const f of ["PlantList.svelte", "DevicesView.svelte", "DevicesWindow.svelte"]) expect(src(f)).toContain("<DesignList");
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
  test("the button goes to the view that shows it, off where it isn't drawn", () => {
    const d = src("ExpectationsDialog.svelte");
    expect(d).toContain("disabled={!at}");
    expect(d).toContain("editor.goTo(at.el.id)");
  });
});
