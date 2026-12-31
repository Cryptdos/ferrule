import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "./cp02";
import { buildKs01 } from "./ks01";
import { once } from "./once";

describe("v0.9 E851: each example is built once a run, and each test has a copy of its own", () => {
  test("built once however often it's asked for, and again for other settings or with the router", () => {
    let n = 0;
    const get = once("e851", (_avoid: object | null, opts: { a?: number } = {}) => ({ n: ++n, a: opts.a }));
    expect([get(null).n, get(null).n, get(null).n]).toEqual([1, 1, 1]);
    expect(get(null, { a: 1 })).toEqual({ n: 2, a: 1 });
    expect(get({}).n).toBe(3);
    expect(get({}).n).toBe(3);
    expect(n).toBe(3);
  });
  test("what one test does to its copy, the next one's never sees", () => {
    const [mine, was] = [buildCp02(null), buildCp02(null)];
    mine.project.pages.length = 0;
    mine.project.project.title = "Spoiled";
    const next = buildCp02(null);
    expect(next.project.project.title).toBe(was.project.project.title);
    expect(next.project).toEqual(was.project);
    expect(next.project).not.toBe(was.project);
  });
  test("the parts it hands over by name are its own project's, not another copy's", () => {
    const k = buildKs01(null);
    const here = new Set(k.project.pages.flatMap((p) => p.elements));
    for (const [name, el] of Object.entries(k.parts)) if (k.project.pages.some((p) => p.elements.some((e) => e.id === el.id))) expect({ name, here: here.has(el) }).toEqual({ name, here: true });
  });
  test("the whole run goes in as many workers as there are processors, each keeping what it's built", () => {
    const { scripts } = JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> };
    expect(scripts.test).toContain("--parallel");
    expect(scripts.test).toContain("--no-isolate");
    // GitHub's checks and the publish job run that same script, whole.
    for (const f of ["ci.yml", "publish.yml"]) expect(readFileSync(`.github/workflows/${f}`, "utf8")).toContain("bun run test");
  });
});
