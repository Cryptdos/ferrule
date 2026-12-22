/** v0.9 E292: a point keeps its settings when its terminals go; Check says it has none. */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { addPin, deletePin, updatePin } from "./ops";
import { cleanPoints } from "./points";

const ks = buildKs01(null).project;
/** KS-01's lift alarms (U1-51): an *Alarm* contact on terminals 3 and 4, as FAI-04's was. A copy each time. */
function liftAlarms() {
  const p = structuredClone(ks);
  const it = p.plant.find((x) => x.description === "Lift alarms")!;
  return { p, it, alarm: () => it.points!.find((q) => q.name === "Alarm") };
}

describe("v0.9 E292: a point stays when its terminals go", () => {
  test("both of its terminals deleted, the point is still there with its form, its signal and what it's for", () => {
    const { p, it, alarm } = liftAlarms();
    const before = alarm()!;
    expect(before.pins).toEqual(["3", "4"]);
    const was = { form: before.form, signal: before.signal, goesTo: before.goesTo };
    deletePin(p, it.id, "3");
    deletePin(p, it.id, "4");
    const after = alarm();
    expect(after?.name).toBe("Alarm");
    expect(after!.pins).toEqual([]);
    expect({ form: after!.form, signal: after!.signal, goesTo: after!.goesTo }).toEqual(was);
  });
  test("its roles go with its terminals, as each is a terminal's; the others' points are untouched", () => {
    const { p, it, alarm } = liftAlarms();
    deletePin(p, it.id, "3");
    deletePin(p, it.id, "4");
    expect(alarm()!.roles ?? {}).toEqual({});
    expect(it.points!.find((q) => q.name === "Fault")!.pins).toEqual(["1", "2"]);
  });
  test("terminals added again and given to it, it's the same point", () => {
    const { p, it, alarm } = liftAlarms();
    deletePin(p, it.id, "3");
    deletePin(p, it.id, "4");
    addPin(p, it.id, "3");
    expect(alarm()?.form).toBe("contact");
  });
  test("its terminals given to another point in Terminals, it stays too, with its settings", () => {
    const { p, it, alarm } = liftAlarms();
    const was = alarm()!.form;
    updatePin(p, it.id, "3", { point: "Fault" });
    updatePin(p, it.id, "4", { point: "Fault" });
    expect(alarm()).toMatchObject({ name: "Alarm", form: was, pins: [] });
    expect(it.points!.find((q) => q.name === "Fault")!.pins).toEqual(["1", "2", "3", "4"]);
  });
  test("cleanPoints keeps a point whose terminals have all gone, as it keeps one that never had any", () => {
    const [kept] = cleanPoints([{ name: "Alarm", form: "contact", pins: ["3", "4"], roles: { "3": "common", "4": "no" } }], ["1", "2"]);
    expect(kept).toMatchObject({ name: "Alarm", form: "contact", pins: [] });
  });
  test("Check says it has none, a warning against the point", () => {
    const { p, it } = liftAlarms();
    deletePin(p, it.id, "3");
    deletePin(p, it.id, "4");
    const f = checkProject(p).find((x) => x.design?.plant === it.id && x.design.point === "Alarm" && /has no terminals/.test(x.message));
    expect(f?.level).toBe("warning");
    expect(f!.message).toBe("Lift alarms Alarm (U1-51) has no terminals: give it some in its plant's Terminals, or delete it in its set-up");
  });
});
