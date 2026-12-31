/** v0.9 E133: a digital input's voltages, any, typed. */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { updateModule } from "./controllers";
import { inputsOf } from "./modules";
import { digitalVoltage, FORMAT_VERSION, sortDigital } from "./model";
import { OpError, updateProjectDevice } from "./ops";
import { parseProject } from "./validate";

const build = () => buildKs01(null).project;
const back = (p: ReturnType<typeof build>) => parseProject(JSON.parse(JSON.stringify(p)));

describe("v0.9 E133: a digital input's voltages are typed, any voltage with AC or DC", () => {
  test("as typed, held one way; refused without AC or DC, or not a voltage", () => {
    for (const [t, v] of [["12 V DC", "12 V DC"], ["5dc", "5 V DC"], ["24vac", "24 V AC"], [" 110 volts AC ", "110 V AC"], ["4,5 V dc", "4.5 V DC"]] as const) expect(digitalVoltage(t)).toBe(v);
    for (const t of ["24", "24 V", "0 V DC", "AC", "x V DC", "5000 V DC", ""]) expect(digitalVoltage(t)).toBeUndefined();
    expect(sortDigital(["230 V AC", "24 V DC", "5 V DC", "24 V DC", "nonsense", "24 V AC"])).toEqual(["5 V DC", "24 V DC", "24 V AC", "230 V AC"]);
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
});
