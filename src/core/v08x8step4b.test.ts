/** v0.8.x8 step 4b: a rail's colour code slides along the rail, apart from its name (E155). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildCp02 } from "../bench/cp02";
import { codeOverlaps } from "./checks";
import { type Element, type Project } from "./model";
import { updateElement } from "./ops";
import { parseProject } from "./validate";
import { codeRects, endNameRects, localGeometry } from "./symbols";
import { elementTexts } from "./tags";

const { project: p, parts } = buildKs01(null);
const pageOf = (q: Project, el: Element) => q.pages.find((pg) => pg.elements.includes(el))!;
const geo = (q: Project, el: Element) => localGeometry(el, elementTexts(el, q));
const code = (q: Project, el: Element, end: "left" | "right" = "left") => codeRects(el, geo(q, el)).find((c) => c.end === end)!.r;
const name = (q: Project, el: Element, end: "left" | "right" = "left") => endNameRects(el, geo(q, el)).find((c) => c.end === end)!.r;

describe("E155: a rail's colour code is a label of its own", () => {
  test("KS-01 sheet 7's 0V code slid along its rail; its name left at the end, in the column", () => {
    const rail = parts.slidCode!;
    const r = code(p, rail);
    expect(r.x - rail.pos[0]).toBeCloseTo(22.4, 5);
    // On the rail: just above its line.
    expect(r.y + r.h).toBeLessThanOrEqual(rail.pos[1]);
    expect(r.y + r.h).toBeGreaterThan(rail.pos[1] - 0.6);
    expect(name(p, rail).x).toBeLessThan(rail.pos[0]);
  });
  test("moving the name doesn't move the code, nor sliding the code the name", () => {
    const q = parseProject(JSON.parse(JSON.stringify(p)));
    const rail = q.pages.flatMap((pg) => pg.elements).find((e) => e.id === parts.slidCode!.id)!;
    const pg = pageOf(q, rail).id;
    const [c0, n0] = [code(q, rail), name(q, rail)];
    updateElement(q, pg, rail.id, { nameAt: { end: "left", at: [0, -2] } });
    expect(code(q, rail)).toEqual(c0);
    expect(name(q, rail).y).toBeCloseTo(n0.y - 2, 5);
    const n1 = name(q, rail);
    updateElement(q, pg, rail.id, { codeAt: { end: "left", at: 5 } });
    expect(name(q, rail)).toEqual(n1);
    expect(code(q, rail).x).toBeCloseTo(c0.x - 17, 5);
    expect(code(q, rail).y).toBe(c0.y);
  });
  test("it stays on its rail: slid past an end, it stops at it; back to its place with null", () => {
    const q = parseProject(JSON.parse(JSON.stringify(p)));
    const rail = q.pages.flatMap((pg) => pg.elements).find((e) => e.id === parts.slidCode!.id)!;
    const pg = pageOf(q, rail).id;
    const len = Number(rail.params.length);
    updateElement(q, pg, rail.id, { codeAt: { end: "left", at: 500 } });
    const r = code(q, rail);
    expect(r.x + r.w).toBeLessThanOrEqual(rail.pos[0] + len + 0.01);
    updateElement(q, pg, rail.id, { codeAt: { end: "left", at: -500 } });
    expect(code(q, rail).x).toBeGreaterThanOrEqual(rail.pos[0] - 0.01);
    updateElement(q, pg, rail.id, { codeAt: { end: "left", at: null } });
    expect(rail.codesAt).toBeUndefined();
    expect(code(q, rail).x - rail.pos[0]).toBeCloseTo(0.4, 5);
  });
  test("where it's slid is kept in the file", () => {
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.pages.flatMap((pg) => pg.elements).find((e) => e.id === parts.slidCode!.id)!.codesAt).toEqual({ left: 22 });
  });
  test("each end's code slides on its own", () => {
    const q = parseProject(JSON.parse(JSON.stringify(p)));
    const rail = q.pages.flatMap((pg) => pg.elements).find((e) => e.id === parts.slidCode!.id)!;
    const pg = pageOf(q, rail).id;
    updateElement(q, pg, rail.id, { params: { bothEnds: true } });
    const right = code(q, rail, "right");
    updateElement(q, pg, rail.id, { codeAt: { end: "left", at: 3 } });
    expect(code(q, rail, "right")).toEqual(right);
    updateElement(q, pg, rail.id, { codeAt: { end: "right", at: -4 } });
    expect(code(q, rail, "right").x).toBeCloseTo(right.x - 4, 5);
    expect(rail.codesAt).toEqual({ left: 3, right: -4 });
  });
});

describe("E155: Check says where a code sits on a part or a wire (CK-81)", () => {
  /** KS-01's one, under its section's title (v0.9 E854). */
  const titled = "Sheet 7: 24V 3's colour code sits on its section's title: slide it clear along the rail";
  test("CP-02 says nothing, KS-01 its one; CP-02's three 0V codes, slid clear of a wire, are said when put back", async () => {
    expect(codeOverlaps(p).map((f) => f.message)).toEqual([titled]);
    const { AvoidLib } = await import("libavoid-js");
    await AvoidLib.load();
    const cp = buildCp02(AvoidLib.getInstance()).project;
    expect(codeOverlaps(cp)).toEqual([]);
    // Those at the foot of a sheet: the top rails' are clear of their section's title (v0.9 E854).
    const slid = cp.pages.flatMap((pg) => pg.elements.filter((e) => e.codesAt && e.pos[1] > 20).map((e) => [pg.number, e.codesAt] as const));
    // And sheet 29's G, a wire going round a contact over where it was (v0.9 E902).
    expect(slid).toEqual([7, 9, 10, 29].map((n) => [n, { left: 2.2 }] as const));
    for (const pg of cp.pages) for (const e of pg.elements) if (e.codesAt && e.pos[1] > 20) updateElement(cp, pg.id, e.id, { codeAt: { end: "left", at: null } });
    expect(codeOverlaps(cp).map((f) => f.message)).toEqual([7, 9, 10].map((n) => `Sheet ${n}: 0V 4's colour code sits on a wire: slide it clear along the rail`).concat("Sheet 29: G 5's colour code sits on a wire: slide it clear along the rail"));
  }, 60_000);
  test("slid onto a lamp's drop, it's said; slid clear, it isn't", () => {
    const q = parseProject(JSON.parse(JSON.stringify(p)));
    const rail = q.pages.flatMap((pg) => pg.elements).find((e) => e.id === parts.slidCode!.id)!;
    const pg = pageOf(q, rail).id;
    // Onto the first lamp's drop onto 0V.
    const drop = q.pages.find((x) => x.id === pg)!.segments.find((sg) => sg.to[0] === rail.id && sg.points.length === 2)!.points[1]![0];
    updateElement(q, pg, rail.id, { codeAt: { end: "left", at: drop - rail.pos[0] - 0.4 - 0.3 } });
    expect(codeOverlaps(q).map((f) => f.message)).toEqual([expect.stringMatching(/^Sheet 7: 0V 4's colour code sits on a wire/), titled]);
  });
});
