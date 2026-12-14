/** v0.8.x3 step 3, second PR: a part's wires go with a terminal it no longer has (E76). */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildDb01 } from "../bench/db01";
import { buildBms01 } from "../bench/bms01";
import { buildKs01 } from "../bench/ks01";
import { newProject, type Element, type Page, type Project } from "./model";
import { addElement, connect, updateElement } from "./ops";
import { parseProject } from "./validate";

const on = (page: Page, el: Element) => page.segments.filter((s) => s.from[0] === el.id || s.to[0] === el.id).map((s) => (s.from[0] === el.id ? s.from[1] : s.to[1])).sort();

/** A part with a wire on each of the given terminals, to a terminal strip each. */
function wired(symbol: string, params: Record<string, string | number | boolean>, pins: string[]) {
  const p = newProject("T");
  const pg = p.pages[0]!;
  const el = addElement(p, pg.id, symbol, [40, 40], { params });
  pins.forEach((t, i) => {
    const x = addElement(p, pg.id, "terminal", [10 + 4 * i, 70]);
    connect(p, pg.id, [el.id, t], [x.id, "1"]);
  });
  return { p, pg: p.pages[0]!, el };
}

describe("v0.8 E76: a change that takes a terminal off a part takes the wires off it (since E366, left with a free end)", () => {
  const cases: [string, string, Record<string, string | number | boolean>, string[], Record<string, string | number | boolean>, string[]][] = [
    ["a breaker's poles, two to one", "isolator", { function: "breaker", poles: 2 }, ["1", "2", "3", "4"], { poles: 1 }, ["1", "2"]],
    ["an isolator's auxiliaries taken off", "isolator", { poles: 3, aux: 1 }, ["1", "13", "14"], { aux: 0 }, ["1"]],
    ["a fuse's poles, three to one", "fuse", { poles: 3 }, ["1", "5", "6"], { poles: 1 }, ["1"]],
    ["a push button's poles, two to one", "pushbutton", { poles: 2, pole2: "no" }, ["13", "14", "23", "24"], { poles: 1 }, ["13", "14"]],
    ["a selector's poles, two to one", "selector", { poles: 2 }, ["13", "14", "23", "24"], { poles: 1 }, ["13", "14"]],
    // Turned round by v0.8 E366: a terminal renamed in the same place keeps its wire (13-14 to 21-22; changeover's
    // 11 is where normally open's 13 is); one that's gone leaves its wire with a free end, a link end, not on the part.
    ["a contact's kind, normally open to normally closed: its wires carried to 21 and 22 (E366)", "contact", { contact: "no" }, ["13", "14"], { contact: "nc" }, ["21", "22"]],
    ["a contact's kind, changeover to normally open: 11 carried to 13, 12 gone (E366)", "contact", { contact: "co" }, ["11", "12", "14"], { contact: "no" }, ["13", "14"]],
    ["a lamp's test terminal unticked", "lamp", { testPin: true }, ["+V", "-V", "LT"], { testPin: false }, ["+V", "-V"]],
  ];
  for (const [what, symbol, params, pins, change, left] of cases) {
    test(what, () => {
      const { p, pg, el } = wired(symbol, params, pins);
      expect(on(pg, el)).toEqual([...pins].sort());
      updateElement(p, pg.id, el.id, { params: change });
      const page = p.pages[0]!;
      expect(on(page, el)).toEqual([...left].sort());
      // Nothing left on a terminal it hasn't got, and the conductors worked out again.
      expect(p.conductors.flatMap((c) => c.terminals).filter(([id, t]) => id === el.id && !left.includes(t))).toEqual([]);
    });
  }

  test("a change that takes nothing off leaves every wire", () => {
    const { p, pg, el } = wired("isolator", { function: "breaker", poles: 2 }, ["1", "2", "3", "4"]);
    updateElement(p, pg.id, el.id, { params: { rating: "6A" } });
    expect(on(p.pages[0]!, el)).toEqual(["1", "2", "3", "4"]);
  });

  test("an earth block keeps a wired terminal, as since v0.6 E2: its count isn't taken below it", () => {
    const { p, pg, el } = wired("connector-block", { terminals: 10, strip: "double" }, ["8"]);
    updateElement(p, pg.id, el.id, { params: { terminals: 4 } });
    expect(on(p.pages[0]!, el)).toEqual(["8"]);
    expect(p.pages[0]!.elements.find((e) => e.id === el.id)!.params.terminals).toBe(8);
  });

  test("KS-01's SECONDARY set to one pole: its wires on 3 and 4 go", () => {
    const ks = buildKs01(null);
    const pg = ks.sheets.current;
    const brk = ks.parts.secondary!;
    expect(on(pg, brk)).toEqual(["1", "2", "3", "4"]);
    updateElement(ks.project, pg.id, brk.id, { params: { poles: 1 } });
    expect(on(ks.project.pages[0]!, brk)).toEqual(["1", "2"]);
  });

  test("a file holding a wire on a terminal its part hasn't got: dropped as it's read, numbers kept", () => {
    const { p, pg, el } = wired("isolator", { function: "breaker", poles: 2 }, ["1", "2", "3", "4"]);
    const before = p.conductors.map((c) => c.number);
    const file = JSON.parse(JSON.stringify(p)) as Project;
    // As a file saved before E76: the pole taken off, its wires left behind.
    file.pages[0]!.elements.find((e) => e.id === el.id)!.params.poles = 1;
    const back = parseProject(file);
    expect(on(back.pages[0]!, el)).toEqual(["1", "2"]);
    expect(back.conductors.flatMap((c) => c.terminals).some(([id, t]) => id === el.id && (t === "3" || t === "4"))).toBe(false);
    expect(back.conductors.every((c) => before.includes(c.number))).toBe(true);
    void pg;
  });

  test("the fixtures lose nothing on reading: every wire's on a terminal its part has, plant and module views included", () => {
    for (const b of [buildCp01, buildDb01, buildBms01, buildKs01]) {
      const p = (b as (x: null) => { project: Project })(null).project;
      const back = parseProject(JSON.parse(JSON.stringify(p)));
      expect(back.pages.map((pg) => pg.segments.length)).toEqual(p.pages.map((pg) => pg.segments.length));
    }
  }, 30_000);
});
