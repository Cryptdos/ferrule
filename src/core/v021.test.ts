/**
 * v0.2.1 (docs/design-v0.2.1.md): fixes and changes from QA of the v0.2 builds.
 */
import { describe, expect, test } from "bun:test";
import { FORMAT, FORMAT_VERSION, newProject } from "./model";
import { addElement, setFlip, updateElement } from "./ops";
import { localGeometry } from "./symbols";
import { elementTexts } from "./tags";
import { parseProject } from "./validate";

function sheet() {
  const p = newProject("t");
  return { p, pg: p.pages[0]!.id };
}

describe("step 2a: parts and Annotate", () => {
  test("Auto call-outs number in placing order, skipping numbers set by hand (6)", () => {
    const { p, pg } = sheet();
    const a = addElement(p, pg, "callout", [10, 10]);
    const hand = addElement(p, pg, "callout", [20, 10], { params: { auto: false, n: 2 } });
    const b = addElement(p, pg, "callout", [30, 10]);
    const num = (el: typeof a) => localGeometry(el, elementTexts(el, p)).prims.find((x) => x.t === "text")!;
    expect([a, hand, b].map((el) => (num(el) as { text: string }).text)).toEqual(["1", "2", "3"]);
    p.pages[0]!.elements = p.pages[0]!.elements.filter((e) => e.id !== a.id);
    expect((num(b) as { text: string }).text).toBe("1");
  });

  test("labels are one line: a line break becomes a space, with a width that keeps it wrapping (18)", () => {
    const { p, pg } = sheet();
    const k = addElement(p, pg, "coil", [10, 10], { label: "FANS\nFAIL" });
    expect(k.label).toBe("FANS FAIL");
    expect(k.params.labelWidth).toBeGreaterThan(0);
    updateElement(p, pg, k.id, { label: "A\nB" });
    expect(k.label).toBe("A B");
    // Text keeps its lines.
    const t = addElement(p, pg, "text", [10, 30], { label: "# Notes\n- one" });
    expect(t.label).toBe("# Notes\n- one");
  });

  test("files: lamps with no colour or clear are white", () => {
    const { p, pg } = sheet();
    const l1 = addElement(p, pg, "lamp", [10, 10]);
    const l2 = addElement(p, pg, "lamp", [20, 10]);
    const raw = JSON.parse(JSON.stringify(p));
    raw.pages[0].elements.find((e: { id: string }) => e.id === l1.id).params.colour = "";
    raw.pages[0].elements.find((e: { id: string }) => e.id === l2.id).params.colour = "Cl";
    expect(raw.format).toBe(FORMAT);
    expect(raw.version).toBe(FORMAT_VERSION);
    const back = parseProject(raw);
    const els = back.pages[0]!.elements;
    expect(els.filter((e) => e.symbol === "lamp").map((e) => e.params.colour)).toEqual(["Wh", "Wh"]);
  });

  test("a flipped incoming supply keeps its names beyond the arrows' tails; its label stays where it was (30, v0.6 E5)", () => {
    const { p, pg } = sheet();
    const s = addElement(p, pg, "supply", [20, 20], { label: "415V" });
    const labelAt = () => {
      const l = localGeometry(s, elementTexts(s, p)).prims.find((x) => x.t === "text" && x.text === "415V")!;
      return l.t === "text" ? l.at : null;
    };
    const was = labelAt();
    setFlip(p, pg, [s.id], true);
    const g = localGeometry(s, elementTexts(s, p));
    // Flipped, the arrows point up: their tails are below, at +2.6, with the names under them.
    const name = g.prims.find((x) => x.t === "text" && x.text === "L1")!;
    expect(name.t === "text" && name.at[1]).toBeGreaterThan(2.6);
    expect(labelAt()).toEqual(was);
  });
});

describe("step 2b: Markdown, push buttons, selectors", () => {
  test("Markdown text: headings set their sizes, inline marks, quotes, tasks and code blocks", async () => {
    const { notesLayout } = await import("./annotations");
    const n = notesLayout("# T\n## H\nA **b** *i* ~~s~~ `c` [l](u)\n> q\n- [x] done\n```\nX_Y\n```", 1, 60);
    const texts = n.prims.filter((p) => p.t === "text") as Extract<(typeof n.prims)[number], { t: "text" }>[];
    expect(texts.find((t) => t.text === "T")!.size).toBe(2);
    expect(texts.find((t) => t.text === "H")!.size).toBe(1.4);
    expect(texts.find((t) => t.text === "b")!.bold).toBe(true);
    expect(texts.find((t) => t.text === "i")!.italic).toBe(true);
    // Code as written and a link as its text, in the plain run after the struck word.
    expect(texts.some((t) => t.text === "c l")).toBe(true);
    expect(n.prims.some((p) => p.t === "line" && p.pts.length === 2 && p.pts[0]![1] === p.pts[1]![1])).toBe(true);
    expect(texts.some((t) => t.text === "X_Y")).toBe(true);
  });

  test("push buttons have poles, numbered NO k3/k4 and NC k1/k2; files' contact setting maps across (24)", () => {
    const { p, pg } = sheet();
    const b = addElement(p, pg, "pushbutton", [20, 20], { params: { poles: 3, pole1: "no", pole2: "nc", pole3: "nc" } });
    expect(localGeometry(b, "S1").terminals.map((t) => t.name)).toEqual(["13", "14", "21", "22", "31", "32"]);
    const old = addElement(p, pg, "pushbutton", [40, 20], { params: { contact: "nc" } });
    expect(localGeometry(old, "S2").terminals.map((t) => t.name)).toEqual(["11", "12"]);
  });

  test("a 3-position switch, a pole made in I and one in II (v0.8 E363, in place of a changeover), open in 0; names drawn as the legend (23)", async () => {
    const { compile, initialState, toggle } = await import("./sim");
    const { connect } = await import("./ops");
    const { controlBusbars } = await import("./testing");
    const { p, pg } = sheet();
    const { cct, ov } = controlBusbars(p, pg);
    const s = addElement(p, pg, "selector", [40, 40], { params: { positions: "3", poles: 2, made: "1;2", pos1: "SUPPLY 1", pos0: "OFF", pos2: "SUPPLY 2" } });
    const g = localGeometry(s, "S1");
    expect(g.terminals.map((t) => t.name).sort()).toEqual(["13", "14", "23", "24"]);
    // The legend gives each position's code with its name (v0.8 E363).
    expect(g.prims.filter((x) => x.t === "text").map((x) => (x.t === "text" ? x.text : ""))).toEqual(expect.arrayContaining(["I SUPPLY 1", "0 OFF", "II SUPPLY 2"]));
    const k1 = addElement(p, pg, "coil", [20, 70]);
    const k2 = addElement(p, pg, "coil", [60, 70]);
    connect(p, pg, [cct.id, "39"], [s.id, "13"]);
    connect(p, pg, [cct.id, "42"], [s.id, "23"]);
    connect(p, pg, [s.id, "14"], [k1.id, "A1"]);
    connect(p, pg, [s.id, "24"], [k2.id, "A1"]);
    connect(p, pg, [k1.id, "A2"], [ov.id, "20"]);
    connect(p, pg, [k2.id, "A2"], [ov.id, "60"]);
    const c = compile(p);
    let st = initialState(c);
    expect([st.energised[k1.id], st.energised[k2.id]]).toEqual([false, false]);
    st = toggle(c, st, s.id);
    expect([st.energised[k1.id], st.energised[k2.id]]).toEqual([true, false]);
    // In the order on its face (v0.8 E365): back through 0 to II.
    st = toggle(c, st, s.id);
    expect([st.energised[k1.id], st.energised[k2.id]]).toEqual([false, false]);
    st = toggle(c, st, s.id);
    expect([st.energised[k1.id], st.energised[k2.id]]).toEqual([false, true]);
    // In Simulate the position it's in is boxed (and drawn bold).
    const boxed = localGeometry({ ...s, params: { ...s.params, __pos: 2 } }, "S1").prims.find((x) => x.t === "text" && x.text === "II SUPPLY 2");
    expect(boxed && boxed.t === "text" && boxed.bold).toBe(true);
  });
});
