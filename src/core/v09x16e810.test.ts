/**
 * v0.9 E810 (ruled 30 Dec 2026, 18:56): the Expectations window on the grid, a point's own rules as a property list. Here,
 * what both are written on: an expectation as one line, *what*, *should be* or *never*, *when*, *why*.
 */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { addDesignPlant, addDesignPoint, addInterlock, setInterlockWhen } from "./design";
import { newProject, type Project } from "./model";
import { updatePlant } from "./ops";
import { setCell, type PRow } from "./plantgrid";
import { findThing, things } from "./points";
import { canShould, facing, mostWhen, putRule, readRuleWord, ruleOf, ruleRows, ruleSaid, ruleWhole, ruleWord, ruleWords, setRuleRow, type Rule } from "./rules";
import { parseProject } from "./validate";
import { setWhen, whenRows } from "./whenrows";

/** A fan's start, and two things that say something: a damper's open, a fire alarm's trip. */
function three(): { p: Project; ref: Record<"start" | "open" | "trip", string>; id: string } {
  const p = newProject("t");
  const mk = (tag: string, type: string, name: string) => {
    const it = addDesignPlant(p, "");
    updatePlant(p, it.id, { tag });
    const point = addDesignPoint(p, it.id).name;
    const row: PRow = { id: "", plant: it.id, point, first: true };
    setCell(p, row, "type", type);
    setCell(p, row, "point", name);
    return { id: it.id, ref: `plant:${it.id}:${p.plant.find((x) => x.id === it.id)!.points![0]!.name}` };
  };
  const [a, b, c] = [mk("EF-01", "DO", "Start"), mk("DMP-01", "DI", "Open"), mk("FAI-01", "DI", "Trip")];
  return { p, ref: { start: a.ref, open: b.ref, trip: c.ref }, id: a.id };
}
const line = (over: Partial<Rule>): Rule => ({ id: "new:1", of: "", never: false, on: true, when: [], join: "and", note: "", ...over });

describe("v0.9 E810: an expectation as one line", () => {
  test("should be is for an input; anything else is a never, whatever it's asked for", () => {
    const { p, ref } = three();
    const list = things(p);
    const of = (r: string) => list.find((t) => t.ref === r);
    expect([canShould(of(ref.start)), canShould(of(ref.open))]).toEqual([true, false]);
    expect(ruleWords(of(ref.start)).map((w) => w.label)).toEqual(["should be on", "should be off", "never on", "never off"]);
    expect(ruleWords(of(ref.open)).map((w) => w.label)).toEqual(["never on", "never off"]);
    const id = putRule(p, line({ of: ref.open, when: [{ ref: ref.trip, on: true }] }), list);
    expect(ruleOf(p.expectations.find((e) => e.id === id)!)).toMatchObject({ never: true, of: ref.open, on: true, when: [{ ref: ref.trip, on: true }] });
  });
  test("it's whole once it says what and when, and comes back from the project the same", () => {
    const { p, ref } = three();
    const r = line({ of: ref.start, when: [{ ref: ref.open, on: true }, { ref: ref.trip, on: false }], join: "or", note: "once it's proved open" });
    expect([ruleWhole(line({ of: ref.start })), ruleWhole(line({ when: r.when })), ruleWhole(r)]).toEqual([false, false, true]);
    const id = putRule(p, r, things(p));
    expect(ruleOf(p.expectations[0]!)).toEqual({ ...r, id });
    expect(ruleOf(parseProject(JSON.parse(JSON.stringify(p))).expectations[0]!)).toEqual({ ...r, id });
    // Changed in place, by its id.
    expect(putRule(p, { ...r, id, on: false }, things(p))).toBe(id);
    expect(p.expectations.map((e) => e.on)).toEqual([false]);
  });
  test("its words typed any way they're said", () => {
    const { p, ref } = three();
    const t = things(p).find((x) => x.ref === ref.start);
    expect([readRuleWord(t, "should be off"), readRuleWord(t, "never"), readRuleWord(t, "off"), readRuleWord(t, "never0"), readRuleWord(t, "sideways"), readRuleWord(t, "")]).toEqual([
      { never: false, on: false }, { never: true, on: true }, { never: false, on: false }, { never: true, on: false }, undefined, undefined]);
    expect(ruleWord({ never: true, on: false })).toBe("never0");
  });
  test("a never names one thing beside what it's about, and reads from either", () => {
    const { p, ref } = three();
    const list = things(p);
    const r = line({ id: "e1", of: ref.start, never: true, when: [{ ref: ref.open, on: false }] });
    expect([mostWhen(r), mostWhen({ never: false })]).toEqual([1, 2]);
    const turned = facing(r, ref.open);
    expect(turned).toMatchObject({ of: ref.open, on: false, when: [{ ref: ref.start, on: true }] });
    expect(facing(turned, ref.start)).toEqual(r);
    expect(facing(r, ref.trip)).toEqual(r);
    expect(ruleSaid(r, list, true)).toMatch(/^never on when .* is off$/);
  });
  test("as rows: what, should be, when, is and why; changed by the row, a should's second thing dropped as it's made a never", () => {
    const { p, ref } = three();
    const list = things(p);
    const r = line({ id: "e1", of: ref.start, when: [{ ref: ref.open, on: true }, { ref: ref.trip, on: true }] });
    expect(ruleRows(r, list, { about: true }).map((x) => x.label)).toEqual(["What", "Should be", "When", "Is", "And / or", "Also", "Is", "Why"]);
    expect(ruleRows(line({ of: ref.open, never: true }), list).map((x) => x.label)).toEqual(["Should be", "When", "Why"]);
    expect(setRuleRow(r, list, "is1", "0")!.when[1]).toEqual({ ref: ref.trip, on: false });
    expect(setRuleRow(r, list, "word", "never1")).toMatchObject({ never: true, when: [{ ref: ref.open, on: true }] });
    // Picking what isn't an input makes it a never, and it's never about what it's when.
    expect(setRuleRow(r, list, "of", ref.open)).toMatchObject({ of: ref.open, never: true, when: [{ ref: ref.trip, on: true }] });
    // Several in one list, each by its key.
    expect(ruleRows(r, list, { key: "e1.", category: "Expectation 1" }).every((x) => x.id.startsWith("e1.") && x.category === "Expectation 1")).toBe(true);
    expect([setRuleRow(r, list, "e2.note", "x", "e1."), setRuleRow(r, list, "e1.note", "x", "e1.")?.note]).toEqual([undefined, "x"]);
  });
  test("an interlock's own are read, and changed on its point: its conditions all at once, one at least", () => {
    const { p, ref, id } = three();
    const il = addInterlock(p, id, p.plant.find((x) => x.id === id)!.points![0]!.name, { ref: ref.trip, on: true });
    const [e] = p.expectations;
    expect(ruleRows(ruleOf(e!), things(p), { about: true }).every((x) => !!x.off)).toBe(true);
    setInterlockWhen(p, id, il.id, [{ ref: ref.trip, on: true }, { ref: ref.open, on: false }], "and");
    expect(p.plant.find((x) => x.id === id)!.interlocks![0]).toMatchObject({ join: "and", when: [{ ref: ref.trip, on: true }, { ref: ref.open, on: false }] });
    expect(p.expectations.length).toBe(1);
    setInterlockWhen(p, id, il.id, [{ ref: ref.trip, on: true }, { ref: ref.open, on: false }], "or");
    expect(p.expectations.length).toBe(2);
    expect(() => setInterlockWhen(p, id, il.id, [], "or")).toThrow("delete the interlock");
  });
  test("up to six on an interlock, in their own words", () => {
    const { p, ref } = three();
    const rows = whenRows(things(p), [{ ref: ref.open, on: true }], "or", { label: "Never on while", why: "", most: 6, key: "il.", joins: { and: "all of them", or: "any of them", why: "" } });
    expect(rows.map((r) => r.label)).toEqual(["Never on while", "Is", "And another"]);
    const two = setWhen([{ ref: ref.open, on: true }], "or", "il.when1", ref.trip, "il.")!;
    expect(two).toEqual({ when: [{ ref: ref.open, on: true }, { ref: ref.trip, on: true }], join: "or" });
    expect(whenRows(things(p), two.when, two.join, { label: "x", why: "", most: 6 }).map((r) => r.label)).toEqual(["x", "Is", "And / or", "Also", "Is", "And another"]);
  });
  test("no two things by one name: a relay's coil by its own, its contacts by where they are", () => {
    for (const p of [buildCp01(null).project, buildKs01(null).project]) {
      const names = things(p).map((t) => t.name);
      expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
    }
    const p = buildKs01(null).project;
    const list = things(p);
    const r = list.filter((t) => t.name.startsWith("RELAY (R8-8)")).map((t) => t.name);
    expect(r[0]).toBe("RELAY (R8-8)");
    expect(r.slice(1)).toEqual(expect.arrayContaining(["RELAY (R8-8) contact 8-16, 1st down", "RELAY (R8-8) contact 8-16, 2nd down"]));
    // Typed as it's said, it's found.
    for (const t of list) expect(findThing(p, t.name, list)?.ref).toBe(t.ref);
  });
  test("the example's own come out as they went in", () => {
    const p = buildCp01(null).project;
    const list = things(p);
    const was = JSON.stringify(p.expectations);
    for (const e of p.expectations.filter((x) => !x.interlock)) putRule(p, ruleOf(e), list);
    expect(JSON.parse(JSON.stringify(p.expectations))).toEqual(JSON.parse(was));
  });
});
