/** v0.9 E900: a selector's positions are written under its label, however many lines the label's on. */
import { expect, test } from "bun:test";
import { newProject, type Element } from "./model";
import { addElement, updateElement } from "./ops";
import { elementTexts } from "./tags";
import { localGeometry, textBounds, type Prim } from "./symbols";

type Text = Extract<Prim, { t: "text" }>;

function selector(label: string, more: Record<string, string | number> = {}) {
  const project = newProject("s");
  const el = addElement(project, project.pages[0]!.id, "selector", [40, 30], { label, params: { positions: "3", poles: 2, made: "1;2", pos1: "HAND", pos0: "OFF", pos2: "AUTO", ...more } });
  return { project, el, words: (e: Element = el) => localGeometry(e, elementTexts(e, project)).prims.filter((p): p is Text => p.t === "text" && !!p.text) };
}
const said = (words: Text[], role: string) => words.filter((p) => p.role === role);
/** The words printed one over another. */
function over(words: Text[]): string[] {
  const out: string[] = [];
  words.forEach((a, i) =>
    words.slice(i + 1).forEach((b) => {
      const p = textBounds(a);
      const q = textBounds(b);
      if (p.x < q.x + q.w - 0.01 && q.x < p.x + p.w - 0.01 && p.y < q.y + q.h - 0.01 && q.y < p.y + p.h - 0.01) out.push(`${a.text} over ${b.text}`);
    }),
  );
  return out;
}

test("a label on one line: its positions are where they were", () => {
  const { words } = selector("MODE");
  expect(said(words(), "note").map((p) => p.text)).toEqual(["I HAND", "·", "0 OFF", "·", "II AUTO"]);
  expect(said(words(), "note").every((p) => p.at[1] === 2.6)).toBe(true);
  expect(over(words())).toEqual([]);
});

test("a label on two lines, or three, has its positions under its last", () => {
  for (const [label, lines] of [["HEAT PUMP 1 HAND-OFF-AUTO", 2], ["HEAT PUMP 1 HAND-OFF-AUTO SELECTOR", 3]] as const) {
    const { words } = selector(label, { labelWidth: 11 });
    const on = said(words(), "label");
    expect(on).toHaveLength(lines);
    expect(over(words())).toEqual([]);
    // The gap from its last line to them is the one a label on one line has.
    const one = selector("MODE").words();
    const gap = (ws: Text[]) => said(ws, "note")[0]!.at[1] - said(ws, "label").at(-1)!.at[1];
    expect(gap(words())).toBeCloseTo(gap(one), 6);
  }
});

test("where the label's been moved by hand, they stay where they were", () => {
  const { project, el, words } = selector("HEAT PUMP 1 HAND-OFF-AUTO", { labelWidth: 11 });
  updateElement(project, project.pages[0]!.id, el.id, { labelAt: [0, -6] });
  expect(said(words(), "note").every((p) => p.at[1] === 2.6)).toBe(true);
  expect(over(words())).toEqual([]);
});

test("the position it's in is boxed round its word still, in Simulate", () => {
  const { project, el } = selector("HEAT PUMP 1 HAND-OFF-AUTO", { labelWidth: 11 });
  const shown: Element = { ...el, params: { ...el.params, __pos: 2 } };
  const prims = localGeometry(shown, elementTexts(el, project)).prims;
  const word = prims.find((p): p is Text => p.t === "text" && p.text === "II AUTO")!;
  const box = prims.find((p) => p.t === "poly" && p.stay && p.pts.every(([, y]) => y > 1))!;
  const ys = box.t === "poly" ? box.pts.map(([, y]) => y) : [];
  expect(Math.min(...ys)).toBeLessThan(word.at[1]);
  expect(Math.max(...ys)).toBeGreaterThan(word.at[1]);
});
