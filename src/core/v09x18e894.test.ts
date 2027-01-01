/**
 * v0.9 E894: an enable through several contacts in series, the run relay's not the first of them, isn't said to miss its
 * signal. Each side's judged through the others, closed.
 */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { checkProject } from "./checks";
import { addController, addModule } from "./controllers";
import { allocate, updateDesignPoint } from "./design";
import { newProject, type Element, type Project } from "./model";
import { addElement, addPlant, addSupply, connect, conductorsOf, deleteSegments, linkContact, placePlantView } from "./ops";
import { terminalNames } from "./symbols";

/** A heat pump enabled through a run relay and its two flow switches' relays, the three contacts in series in the order given. */
function chained(order: ("run" | "one" | "two")[]) {
  const p = newProject("E894");
  const pg = p.pages[0]!;
  const sup = addSupply(p, { name: "Controls", voltage: 24, system: "dc", conductors: [{ name: "24V" }, { name: "0V" }] });
  const [d24, d0] = conductorsOf(p, sup.id);
  const inc = addElement(p, pg.id, "supply", [140, 4], { params: { supply: sup.id, system: "dc" } });
  const b24 = addElement(p, pg.id, "rail", [4, 40], { params: { dist: d24!.id, length: 130 } });
  const b0 = addElement(p, pg.id, "rail", [4, 42], { params: { dist: d0!.id, length: 130 } });
  const w = (a: [Element, string], b: [Element, string]) => connect(p, pg.id, [a[0].id, a[1]], [b[0].id, b[1]]);
  const [pos, neg] = terminalNames(inc);
  w([inc, pos!], [b24, "130"]);
  w([inc, neg!], [b0, "130"]);
  const m = addModule(p, addController(p, "C").id, { type: "do", channels: 1, pattern: { ids: "C NO", group: "DO#", form: "contact", roles: { C: "common", NO: "no" } } });
  m.tag = "A4-8";
  const mv = placePlantView(p, pg.id, m.id, [10, 16]);
  const [c, no] = m.points![0]!.pins;
  const hp = addPlant(p, "HP-01", "Heat pump", ["1", "2"], { points: [{ name: "Enable", form: "dry-in", pins: ["1", "2"], roles: { "1": "input", "2": "common" } }] });
  const hv = placePlantView(p, pg.id, hp.id, [80, 70]);
  const coils = Object.fromEntries((["run", "one", "two"] as const).map((k, i) => {
    const el = addElement(p, pg.id, "coil", [60 + 10 * i, 50], {});
    el.tag = `K1-${i + 2}`;
    w([el, "A2"], [b0, String(56 + 10 * i)]);
    return [k, el];
  })) as Record<"run" | "one" | "two", Element>;
  w([mv, c!], [b24, "2"]);
  w([mv, no!], [coils.run, "A1"]);
  for (const [i, k] of (["one", "two"] as const).entries()) w([coils[k], "A1"], [b24, String(66 + 10 * i)]);
  const contacts = order.map((k, i) => {
    const el = addElement(p, pg.id, "contact", [110, 50 + 6 * i], { params: { contact: "no" } });
    linkContact(p, el.id, coils[k].id);
    return el;
  });
  for (let i = 1; i < contacts.length; i++) w([contacts[i - 1]!, "14"], [contacts[i]!, "13"]);
  const first = w([contacts[0]!, "13"], [hv, "1"]);
  const last = w([contacts[contacts.length - 1]!, "14"], [hv, "2"]);
  updateDesignPoint(p, hp.id, "Enable", { goesTo: "relay" });
  allocate(p, hp.id, "Enable", { module: m.id, point: "DO1" });
  return { p, off: (s: typeof first) => deleteSegments(p, pg.id, [s.id]), first, last };
}

const said = (p: Project) => checkProject(p).filter((f) => f.level === "warning" && /HP-01/.test(f.message)).map((f) => f.message);

describe("v0.9 E894: contacts in series", () => {
  test("the run relay's contact at either end of the chain: nothing said", () => {
    expect(said(chained(["run", "one", "two"]).p)).toEqual([]);
    expect(said(chained(["one", "two", "run"]).p)).toEqual([]);
  });

  test("the other end of the chain off the plant is said still", () => {
    const a = chained(["run", "one", "two"]);
    a.off(a.last);
    expect(said(a.p)).toEqual(["HP-01 Enable's common doesn't reach the other side of K1-2's contact"]);
    const b = chained(["one", "two", "run"]);
    b.off(b.first);
    expect(said(b.p)).toEqual(["HP-01 Enable's signal doesn't reach K1-2's contact: only its common does"]);
  });

  test("CP-02's heat pump 1, its flow switches' contacts over its run relay's, and every other digital point on both examples: nothing said", () => {
    const half = (p: Project) => checkProject(p).filter((f) => f.level === "warning" && /doesn't reach|isn't on (a|its|that)/.test(f.message) && !/has no reference/.test(f.message)).map((f) => f.message);
    for (const p of [buildCp01(null).project, buildCp02(null).project]) expect(half(p)).toEqual([]);
  });
});
