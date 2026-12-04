/** v0.8.x3 step 7, first PR: Check's parts found by an index handed over for the run, never kept on the project (E84). */
import { describe, expect, test } from "bun:test";
/** Building CP-02 takes longer than bun's 5 s default on a slow machine (v0.8.x3 step 0). */
const CP02_TIMEOUT = 30_000;
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { checkProject, checkUnindexed } from "./checks";
import { elementById, locatedById, withElementIndex } from "./elementindex";
import { newProject } from "./model";
import { addElement, deleteElements } from "./ops";

describe("E84: Check finds the same with its index", () => {
  const fixtures = [
    ["CP-01", () => buildCp01(null).project],
    ["DB-01", () => buildDb01(null).project],
    ["CP-02", () => buildCp02(null).project],
    ["BMS-01", () => buildBms01(null).project],
    ["KS-01", () => buildKs01(null).project],
  ] as const;
  for (const [name, build] of fixtures)
    test(
      `${name}: every finding as before, in the same order`,
      () => {
        const p = build();
        expect(checkProject(p)).toEqual(checkUnindexed(p));
      },
      CP02_TIMEOUT,
    );

  test("Check leaves nothing on the project", () => {
    const p = buildKs01(null).project;
    const before = JSON.stringify(p);
    checkProject(p);
    expect(JSON.stringify(p)).toBe(before);
  });
});

describe("E84: the index is never stale", () => {
  test("it's in force only for the work it's handed to", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const a = addElement(p, pg, "lamp", [20, 20]);
    const seen = withElementIndex(p, () => elementById(p, a.id));
    expect(seen).toBe(a);
    // Outside it, an edit is seen at once: a part added, a part deleted.
    const b = addElement(p, pg, "lamp", [40, 20]);
    expect(elementById(p, b.id)).toBe(b);
    deleteElements(p, pg, [a.id]);
    expect(elementById(p, a.id)).toBeUndefined();
  });

  test("another project is searched, not looked up in the one indexed", () => {
    const p = newProject("p");
    const q = newProject("q");
    const a = addElement(p, p.pages[0]!.id, "lamp", [20, 20]);
    const b = addElement(q, q.pages[0]!.id, "lamp", [20, 20]);
    withElementIndex(p, () => {
      expect(elementById(q, b.id)).toBe(b);
      expect(elementById(q, a.id)).toBeUndefined();
      expect(locatedById(p, a.id)?.page).toBe(p.pages[0]!);
    });
  });

  test("a nested run for another project gives the first its index back", () => {
    const p = newProject("p");
    const q = newProject("q");
    const a = addElement(p, p.pages[0]!.id, "lamp", [20, 20]);
    withElementIndex(p, () => {
      withElementIndex(q, () => expect(elementById(q, a.id)).toBeUndefined());
      expect(elementById(p, a.id)).toBe(a);
    });
  });

  test("a run that throws leaves no index behind", () => {
    const p = newProject("p");
    const pg = p.pages[0]!.id;
    expect(() => withElementIndex(p, () => { throw new Error("x"); })).toThrow();
    const a = addElement(p, pg, "lamp", [20, 20]);
    expect(elementById(p, a.id)).toBe(a);
  });
});
