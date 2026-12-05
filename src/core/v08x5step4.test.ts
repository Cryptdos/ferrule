/** v0.8.x5 step 4: the load at each protective or switching device, against its rating (E107). */
import { describe, expect, test } from "bun:test";
import { deviceRatingText } from "./devices";
import { newProject, type Project } from "./model";
import { addElement, addProjectDevice, addSupply, connect, updateProjectDevice } from "./ops";
import { compile, initialState, toggle } from "./sim";
import { deviceFigureLines, deviceOver, supplyLoads } from "./supplyload";
import { paramApplies, requireSymbol, localGeometry } from "./symbols";
import { elementTexts } from "./tags";
import { parseProject } from "./validate";

const device = (p: Project, d: Parameters<typeof updateProjectDevice>[2]) => {
  const dev = addProjectDevice(p, { name: "Device", maker: "", part: "", kind: "", w: 10, h: 10, d: 10 });
  updateProjectDevice(p, dev.id, d);
  return dev;
};

/** Mains into two breakers in parallel, both onto one lamp's +V; the lamp's -V back to N. */
function parallel() {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const mains = addSupply(p, { name: "Mains", voltage: 230, system: "1ph" });
  const inc = addElement(p, pg, "supply", [10, 6], { params: { supply: mains.id } });
  const b1 = addElement(p, pg, "isolator", [10, 20], { params: { function: "breaker", poles: 1 } });
  const b2 = addElement(p, pg, "isolator", [20, 20], { params: { function: "breaker", poles: 1 } });
  const lamp = addElement(p, pg, "lamp", [16, 40]);
  connect(p, pg, [inc.id, "L"], [b1.id, "1"]);
  connect(p, pg, [inc.id, "L"], [b2.id, "1"]);
  connect(p, pg, [b1.id, "2"], [lamp.id, "+V"]);
  connect(p, pg, [b2.id, "2"], [lamp.id, "+V"]);
  connect(p, pg, [lamp.id, "-V"], [inc.id, "N"]);
  lamp.device = device(p, { takes: { v: 230, kind: "ac" }, va: 460 }).id;
  return { p, inc, b1, b2, lamp };
}

describe("v0.8 E107: the load through a protective or switching device", () => {
  test("a load fed two ways counts in full through each device that can feed it; live only through a closed one", () => {
    const { p, b1, b2 } = parallel();
    const c = compile(p);
    let s = initialState(c);
    const at = (st: typeof s) => supplyLoads(p, c, st).devices;
    for (const d of at(s).filter((x) => x.id === b1.id || x.id === b2.id)) {
      expect(d.worstVa).toBeCloseTo(460, 6);
      expect(d.poles.worst[0]).toBeCloseTo(2, 6);
    }
    s = toggle(c, s, b1.id);
    const d1 = at(s).find((x) => x.id === b1.id)!;
    expect(d1.poles.live![0]).toBe(0);
    expect(d1.poles.worst[0]).toBeCloseTo(2, 6);
    expect(at(s).find((x) => x.id === b2.id)!.poles.live![0]).toBeCloseTo(2, 6);
  });

  test("over its rating is a warning: is over live, can go over at its max; no rated current, never", () => {
    const { p, b1, b2 } = parallel();
    b1.device = device(p, { kind: "mcb", ratedA: 1.5 }).id;
    b2.device = device(p, { kind: "mcb", ratedA: 6 }).id;
    const c = compile(p);
    const ds = supplyLoads(p, c, initialState(c)).devices;
    expect(deviceOver(ds.find((x) => x.id === b1.id)!)).toEqual({ live: true, max: true });
    expect(deviceOver(ds.find((x) => x.id === b2.id)!)).toEqual({ live: false, max: false });
    // Opened by hand, it's no longer over live, but can still go over.
    const open = toggle(c, initialState(c), b1.id);
    expect(deviceOver(supplyLoads(p, c, open).devices.find((x) => x.id === b1.id)!)).toEqual({ live: false, max: true });
  });

  test("every function has a Rating box; with a rated current its device's prints, the box greyed From its device", () => {
    const { p, b1 } = parallel();
    const rating = requireSymbol("isolator").params.find((x) => x.key === "rating")!;
    expect(rating.labelFor!(b1)).toBe("Rating");
    expect(paramApplies(rating, b1, p)).toBe(true);
    b1.params.rating = "6A";
    const typed = localGeometry(b1, elementTexts(b1, p)).prims.some((x) => x.t === "text" && x.text === "6A");
    expect(typed).toBe(true);
    const d = device(p, { kind: "mcb", ratedA: 10, prints: "type B" });
    b1.device = d.id;
    expect(paramApplies(rating, b1, p)).toBe(false);
    expect(rating.fixed).toBe("From its device");
    expect(deviceRatingText(d)).toBe("10 A type B");
    expect(localGeometry(b1, elementTexts(b1, p)).prims.some((x) => x.t === "text" && x.text === "10 A type B")).toBe(true);
    // An overload relay's is its Setting, as before.
    const ol = addElement(p, p.pages[0]!.id, "isolator", [60, 20], { params: { function: "overload" } });
    expect(rating.labelFor!(ol)).toBe("Setting");
  });

  test("a device's rated current and what it prints are saved and read back", () => {
    const { p } = parallel();
    const d = device(p, { kind: "mcb", ratedA: 10, prints: "type B 6 kA" });
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.devices!.find((x) => x.id === d.id)).toMatchObject({ ratedA: 10, prints: "type B 6 kA" });
  });

  test("the figures say what they are", () => {
    const { p, b1 } = parallel();
    b1.device = device(p, { kind: "mcb", ratedA: 6 }).id;
    const c = compile(p);
    const d = supplyLoads(p, c, initialState(c)).devices.find((x) => x.id === b1.id)!;
    expect(deviceFigureLines(d, "A")).toEqual(["Live 2.00 A · max 2.00 A of 6 A"]);
    expect(deviceFigureLines(d, "VA")).toEqual(["Live 460 VA · max 460 VA of 1.4 kVA"]);
  });
});
