/** E721: *Hide terminal numbers* set on the device, followed by every plant that's it, each able to have its own. */
import { describe, expect, test } from "bun:test";
import { buildFloor } from "../bench/floor";
import type { Project } from "./model";
import { parseProject } from "./validate";
import { addProjectDevice, setDevices, updatePlant, updateProjectDevice } from "./ops";

const at = (p: Project, tag: string) => p.plant.find((x) => x.tag === tag)!;
const sensor = (p: Project, hideNumbers?: boolean) => addProjectDevice(p, { name: "Room sensor", maker: "", part: "", kind: "plant", w: 50, h: 50, d: 0, terminals: [{ n: "1", id: "T1" }, { n: "2", id: "T2" }], ...(hideNumbers ? { hideNumbers } : {}) } as never);

describe("E721 terminal numbers hidden by the device", () => {
  test("given a device that hides them, plant hides them; its device changed, it follows", () => {
    const p = buildFloor();
    const d = sensor(p, true);
    const a = at(p, "AHU-SA-TT");
    setDevices(p, [`plant:${a.id}`], d.id);
    expect(a.hideNumbers).toBe(true);
    expect(a.hideOwn).toBeUndefined();
    updateProjectDevice(p, d.id, { hideNumbers: false } as never);
    expect(a.hideNumbers).toBeUndefined();
  });
  test("one set by hand has its own answer: its device's changing leaves it alone, and set back as its device has it, it follows again", () => {
    const p = buildFloor();
    const d = sensor(p);
    const [a, b] = [at(p, "AHU-SA-TT"), at(p, "AHU-EA-TT")];
    setDevices(p, [`plant:${a.id}`, `plant:${b.id}`], d.id);
    updateProjectDevice(p, d.id, { hideNumbers: true } as never);
    expect([a.hideNumbers, b.hideNumbers]).toEqual([true, true]);
    updatePlant(p, a.id, { hideNumbers: false });
    expect([a.hideNumbers, a.hideOwn]).toEqual([undefined, true]);
    updateProjectDevice(p, d.id, { hideNumbers: false } as never);
    updateProjectDevice(p, d.id, { hideNumbers: true } as never);
    expect([a.hideNumbers, b.hideNumbers]).toEqual([undefined, true]);
    updatePlant(p, a.id, { hideNumbers: true });
    expect([a.hideNumbers, a.hideOwn]).toEqual([true, undefined]);
  });
  test("plant with no device is as it was, and both are kept in the file", () => {
    const p = buildFloor();
    const a = at(p, "AHU-SA-TT");
    updatePlant(p, a.id, { hideNumbers: true });
    expect([a.hideNumbers, a.hideOwn]).toEqual([true, undefined]);
    const d = sensor(p, true);
    const b = at(p, "AHU-EA-TT");
    setDevices(p, [`plant:${b.id}`], d.id);
    updatePlant(p, b.id, { hideNumbers: false });
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(at(back, "AHU-EA-TT").hideOwn).toBe(true);
    expect(back.devices!.find((x) => x.id === d.id)!.hideNumbers).toBe(true);
  });
});
