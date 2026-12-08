/** v0.8.x8 step 6a: a lamp's test terminal as a stub and dot, fed Wired or From a rail by name (E142). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { netJoins } from "./conductors";
import { type Project } from "./model";
import { connect, setLampTestFeed } from "./ops";
import { wireMarkers } from "./schedules";
import { localGeometry } from "./symbols";
import { elementTexts } from "./tags";
import { testSheets } from "./testsheets";
import { parseProject } from "./validate";
import * as sim from "./sim";

const { project: p, parts } = buildKs01(null);
const page1 = p.pages.find((x) => x.number === 1)!;
const copy = (q: Project) => parseProject(JSON.parse(JSON.stringify(q)));

describe("E142: a lamp's test feed", () => {
  test("From a rail: the rail's name over its stub, no wire on it, and none can be drawn", () => {
    const on1 = parts.on1!;
    const ts = localGeometry(on1, elementTexts(on1, p)).prims.filter((x) => x.t === "text");
    expect(ts.some((x) => x.t === "text" && x.text === "LT" && x.at[1] < 0)).toBe(true);
    expect(page1.segments.some((s) => [s.from, s.to].some((r) => r[0] === on1.id && r[1] === "LT"))).toBe(false);
    const q = copy(p);
    expect(() => connect(q, q.pages[0]!.id, [parts.ltRail!.id, "4"], [on1.id, "LT"])).toThrow(/fed from a rail by name/);
  });
  test("Wired: nothing printed by its stub; TESTED wired from its dot to the LT rail", () => {
    const t = parts.ltLamp!;
    expect(t.params.testRail).toBeFalsy();
    expect(localGeometry(t, elementTexts(t, p)).prims.some((x) => x.t === "text" && x.text === "LT")).toBe(false);
    expect(page1.segments.some((s) => [s.from, s.to].some((r) => r[0] === t.id && r[1] === "LT"))).toBe(true);
  });
  test("read as a drop onto that rail: joined to its conductor; the wire check has its row with the rail's number", () => {
    const joins = netJoins(p);
    expect(joins.some((j) => [j.a, j.b].some((r) => r[0] === parts.on1!.id && r[1] === "LT"))).toBe(true);
    const rows = testSheets(p).find((x) => x.key === "wires")!.rows;
    const tag = elementTexts(parts.on1!, p).tag;
    const row = rows.find((r) => r[2] === `${tag}:T`)!;
    expect(row[1]).toBe("11");
    expect(row[3]).toBe("LT 11");
    // Its two markers, the rail's number.
    expect(wireMarkers(p).filter((m) => m.text === "11").length).toBeGreaterThanOrEqual(4);
  });
  test("Simulate: lamp test held lights it through the rail", () => {
    const c = sim.compile(p);
    const q = copy(p);
    const on1 = q.pages.flatMap((pg) => pg.elements).find((e) => e.id === parts.on1!.id)!;
    // With its +V wire gone, it's lit only by the lamp test.
    const pg = q.pages[0]!;
    pg.segments = pg.segments.filter((s) => !(s.to[0] === on1.id && s.to[1] === "+V"));
    const cq = sim.compile(q);
    const rest = sim.initialState(cq);
    expect(rest.lamps[on1.id]).toBeFalsy();
    expect(sim.hold(cq, rest, parts.lampTest!.id, true).lamps[on1.id]).toBe(true);
    void c;
  });
  test("set to Wired again, it's a terminal to wire; From a rail takes a wire on it away", () => {
    const q = copy(p);
    const pg = q.pages[0]!.id;
    setLampTestFeed(q, pg, [parts.on1!.id], null);
    expect(() => connect(q, pg, [parts.ltRail!.id, "4"], [parts.on1!.id, "LT"])).not.toThrow();
    setLampTestFeed(q, pg, [parts.on1!.id], parts.ltRail!.params.dist as string);
    expect(q.pages[0]!.segments.some((s) => [s.from, s.to].some((r) => r[0] === parts.on1!.id && r[1] === "LT"))).toBe(false);
  });
  test("Check warns where the rail picked isn't drawn anywhere (CK-82)", () => {
    const q = copy(p);
    expect(checkProject(q).some((f) => /test feed is from/.test(f.message))).toBe(false);
    for (const pg of q.pages) pg.elements = pg.elements.filter((e) => e.id !== parts.ltRail!.id);
    expect(checkProject(q).filter((f) => /test feed is from LT, which isn't drawn/.test(f.message)).length).toBe(2);
  });
});
