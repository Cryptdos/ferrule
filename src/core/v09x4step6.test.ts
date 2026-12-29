/** v0.9 E132 (a set-up step cleared) and E133 (a digital input's voltages, any, typed). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { pointSteps, itemMarks } from "../web/pointstatus";
import { updateModule } from "./controllers";
import { addDesignPoint, allocate, setPlantDesign, signalFits, signalGroups, signalsOffered, updateDesignPoint } from "./design";
import { inputsOf } from "./modules";
import { digitalVoltage, FORMAT_VERSION, signalFamily, sortDigital } from "./model";
import { OpError, updatePlant, updatePoint, updateProjectDevice } from "./ops";
import { answerStep, clearPlantStep, clearPointStep, plantTodo, POINT_STEPS } from "./steps";
import { parseProject } from "./validate";

const build = () => buildKs01(null).project;
const back = (p: ReturnType<typeof build>) => parseProject(JSON.parse(JSON.stringify(p)));

describe("v0.9 E133: a digital input's voltages are typed, any voltage with AC or DC", () => {
  test("as typed, held one way; refused without AC or DC, or not a voltage", () => {
    for (const [t, v] of [["12 V DC", "12 V DC"], ["5dc", "5 V DC"], ["24vac", "24 V AC"], [" 110 volts AC ", "110 V AC"], ["4,5 V dc", "4.5 V DC"]] as const) expect(digitalVoltage(t)).toBe(v);
    for (const t of ["24", "24 V", "0 V DC", "AC", "x V DC", "5000 V DC", ""]) expect(digitalVoltage(t)).toBeUndefined();
    expect(sortDigital(["230 V AC", "24 V DC", "5 V DC", "24 V DC", "nonsense", "24 V AC"])).toEqual(["5 V DC", "24 V DC", "24 V AC", "230 V AC"]);
    expect(signalFamily("10 V DC")).toBe("digital");
  });
  test("a module wetting at 10 V DC reads it, ticked or not; its device's voltages the same; kept in the file", () => {
    const p = build();
    const m = p.plant.find((x) => x.module?.type === "di")!;
    updateModule(p, m.id, { diWets: "10vdc", diReads: ["5 V DC"] });
    expect(m.module!.diWets).toBe("10 V DC");
    expect(inputsOf(p, m).reads).toEqual(["5 V DC", "10 V DC"]);
    updateModule(p, m.id, { diReads: [] });
    expect(inputsOf(p, m).reads).toEqual(["10 V DC"]);
    expect(() => updateModule(p, m.id, { diWets: "24" })).toThrow(OpError);
    const again = back(p).plant.find((x) => x.id === m.id)!;
    expect(again.module!.diWets).toBe("10 V DC");
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(94);
    const dev = p.devices![0]!;
    updateProjectDevice(p, dev.id, { diWets: "5 v dc", diReads: ["12 V DC", "what"] } as never);
    expect([dev.diWets, dev.diReads]).toEqual(["5 V DC", ["12 V DC"]]);
  });
  test("a plant's digital voltage point on it is offered what it reads, off the list too, and may be given any", () => {
    const p = build();
    const m = p.plant.find((x) => x.module?.type === "di")!;
    updateModule(p, m.id, { diWets: "10 V DC", diReads: ["24 V DC"] });
    const item = p.plant.find((x) => !x.module)!;
    const pt = addDesignPoint(p, item.id);
    updateDesignPoint(p, item.id, pt.name, { form: "powered-out" });
    const q = () => item.points!.find((x) => x.name === pt.name)!;
    const free = m.points!.find((ch) => !p.plant.some((x) => x.points?.some((y) => y.channel?.module === m.id && y.channel.point === ch.name)))!;
    allocate(p, item.id, pt.name, { module: m.id, point: free.name });
    expect(signalsOffered(p, item, q())).toEqual(["10 V DC", "24 V DC"]);
    expect(signalGroups(signalsOffered(p, item, q()))).toEqual([{ label: "DC", list: ["10 V DC", "24 V DC"] }]);
    updateDesignPoint(p, item.id, pt.name, { signal: "10 V DC" });
    expect(q().signal).toBe("10 V DC");
    expect(back(p).plant.find((x) => x.id === item.id)!.points!.find((x) => x.name === pt.name)!.signal).toBe("10 V DC");
    expect(signalFits(item, q(), "0–10 V")).toBe(false);
  });
});

describe("v0.9 E132: a set-up step can be cleared", () => {
  test("a point's: each step emptied is still to set again, and Goes to and In Simulate remembered as cleared", () => {
    const p = build();
    const item = p.plant.find((x) => !x.module && x.points?.some((q) => q.channel && q.signal && Object.keys(q.roles ?? {}).length))!;
    const name = item.points!.find((q) => q.channel && q.signal && Object.keys(q.roles ?? {}).length)!.name;
    const at = () => item.points!.find((q) => q.name === name)!;
    for (const key of ["signal", "channel", "terms", "goes"] as const) {
      const was = pointSteps(p, item, at()).find((s) => s.key === key)!;
      expect(was.set).toBe(true);
      clearPointStep(p, item.id, name, key);
      expect(pointSteps(p, item, at()).find((s) => s.key === key)!.set).toBe(false);
    }
    expect(back(p).plant.find((x) => x.id === item.id)!.points!.find((q) => q.name === name)!.todo).toEqual(["goes"]);
    answerStep(p, item.id, "goes", name);
    expect(pointSteps(p, item, at()).find((s) => s.key === "goes")!.set).toBe(true);
    // Its IO type cleared (v0.9 E319, in place of its Form): its form goes.
    clearPointStep(p, item.id, name, "io");
    expect(at().form).toBe("none");
    expect(POINT_STEPS).toContain("sim");
  });
  test("In Simulate: cleared, then followed, it's set; its remembered clearing no longer counts", () => {
    const p = build();
    const item = p.plant.find((x) => !x.module && x.points?.some((q) => q.follows?.length))!;
    const pt = item.points!.find((q) => q.follows?.length)!;
    const was = pt.follows!;
    clearPointStep(p, item.id, pt.name, "sim");
    const at = () => item.points!.find((q) => q.name === pt.name)!;
    expect(at().follows).toBeUndefined();
    expect(pointSteps(p, item, at()).find((s) => s.key === "sim")!.set).toBe(false);
    updatePoint(p, item.id, pt.name, { follows: was });
    expect(pointSteps(p, item, at()).find((s) => s.key === "sim")!.set).toBe(true);
  });
  test("a plant's: what it held goes, it's marked on its row and kept in the file until it's set", () => {
    const p = build();
    const item = p.plant.find((x) => !x.module && x.device && !x.network)!;
    updatePlant(p, item.id, { info: "1.5 kW" });
    setPlantDesign(p, item.id, { mark: "fan", system: "Cooling" });
    for (const k of ["mark", "system", "device", "connects", "power", "info"] as const) clearPlantStep(p, item.id, k);
    expect([item.mark, item.device, item.power, item.info || ""]).toEqual([undefined, undefined, undefined, ""]);
    expect(plantTodo(item)).toEqual(["mark", "system", "device", "connects", "power", "info"]);
    // A line a step since v0.9 E599.
    expect(itemMarks(p, []).get(item.id)!.said).toContain("6 still to set\nMark\nSystem\nDevice\nConnects by\nPower\nInformation");
    expect(plantTodo(back(p).plant.find((x) => x.id === item.id)!).length).toBe(6);
    setPlantDesign(p, item.id, { system: "Cooling" });
    updatePlant(p, item.id, { info: "1.1 kW" });
    answerStep(p, item.id, "power");
    expect(plantTodo(item)).toEqual(["mark", "device", "connects"]);
  });
  test("a module's: its inputs' voltages and its outputs' kind and most, on every channel", () => {
    const p = build();
    const m = p.plant.find((x) => x.module?.type === "do")!;
    expect(m.points!.some((q) => q.outType)).toBe(true);
    clearPlantStep(p, m.id, "outputs");
    expect(m.points!.some((q) => q.outType || q.maxA)).toBe(false);
    const di = p.plant.find((x) => x.module?.type === "di")!;
    updateModule(p, di.id, { diWets: "24 V DC" });
    clearPlantStep(p, di.id, "inputs");
    expect(di.module!.diWets).toBeUndefined();
    expect(plantTodo(di)).toEqual(["inputs"]);
  });
});
