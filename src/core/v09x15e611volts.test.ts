import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { signalsFor, updateDesignPoint } from "./design";
import { deviceFrom } from "./devicefrom";
import { POWER_VOLTAGES, VOLTAGE_FORMS, isSignal, newProject, type GaItem, type IoPoint, type Project } from "./model";
import { rolesFor } from "./modules";
import { addElement, addPlant, addProjectDevice, addSupply, conductorsOf, connect, placePlantView, setDevices, updatePoint } from "./ops";
import { fittedKind } from "./panel3d";
import { optionsOf, rowsOfPlant, why } from "./plantgrid";
import { parseProject } from "./validate";
import { pointVoltage } from "./voltage";
import { pointSteps } from "../web/pointstatus";

// v0.9 E611, PR 3 (ruled 28 Dec 2026, 14:03 to 15:23): a power point's voltage, from a fixed list, never the project's
// supplies (14:32); required (15:20). Its device governs once it says; the roles narrow by it; Check holds it against what
// feeds the point; New from plant… starts a device from it; the 3D reads AC or DC from it; the grid holds it.

/** A fan, a Power input of L and N, its plant view wired between a supply's two rails. */
function fanOn(supply: { voltage: number; system: "ac" | "dc" }, signal?: string): { p: Project; id: string } {
  const p = newProject("T");
  const pg = p.pages[0]!.id;
  const s = addSupply(p, { name: "Controls", voltage: supply.voltage, system: supply.system === "ac" ? "1ph" : "dc" });
  const [feed, back] = conductorsOf(p, s.id);
  // Its roles as a designer gives them for its voltage: +V and 0V on DC, Line and Neutral otherwise.
  const dc = signal?.endsWith(" DC");
  const fan = addPlant(p, "EF-1", "Fan", ["L", "N"], { points: [{ name: "Power", form: "supply-in", pins: ["L", "N"], roles: dc ? { L: "+v", N: "0v" } : { L: "line", N: "neutral" } }] });
  if (signal) updateDesignPoint(p, fan.id, "Power", { signal });
  const v = placePlantView(p, pg, fan.id, [40, 50]);
  const a = addElement(p, pg, "rail", [0, 20], { params: { dist: feed!.id, length: 140 } });
  const b = addElement(p, pg, "rail", [0, 24], { params: { dist: back!.id, length: 140 } });
  connect(p, pg, [a.id, "40"], [v.id, "1"]);
  connect(p, pg, [b.id, "42"], [v.id, "2"]);
  return { p, id: fan.id };
}

describe("v0.9 E611: a power point's voltage", () => {
  test("the list: fixed, the same in every project; an Other typed as a device's Takes is, held as the list has it", () => {
    expect(POWER_VOLTAGES).toEqual(["24 V DC", "24 V AC", "24 V AC/DC", "230 V AC", "400 V AC"]);
    const p = newProject("T");
    const it = addPlant(p, "PSU", "Supply", ["1", "2", "3", "4"], {
      points: [
        { name: "In", form: "supply-in", pins: ["1", "2"] },
        { name: "Out", form: "supply-out", pins: ["3", "4"] },
      ],
    });
    for (const q of it.points!) expect(signalsFor(it, q)).toEqual(POWER_VOLTAGES);
    updateDesignPoint(p, it.id, "In", { signal: "110vac" });
    expect(it.points![0]!.signal).toBe("110 V AC");
    updateDesignPoint(p, it.id, "Out", { signal: "12 v ac/dc" });
    expect(it.points![1]!.signal).toBe("12 V AC/DC");
    expect(() => updateDesignPoint(p, it.id, "In", { signal: "wet" })).toThrow(/isn't a signal/);
    // Kept in the file.
    expect(isSignal("110 V AC") && isSignal("24 V AC/DC")).toBe(true);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.plant[0]!.points!.map((q) => q.signal)).toEqual(["110 V AC", "12 V AC/DC"]);
  });
  test("required: a power point's Voltage is a step to set, set by its pick or by its device where it says", () => {
    const p = newProject("T");
    const it = addPlant(p, "EF-1", "Fan", ["L", "N"], { points: [{ name: "Power", form: "supply-in", pins: ["L", "N"] }] });
    const step = () => pointSteps(p, it, it.points![0]!).find((s) => s.key === "signal");
    expect(step()).toEqual({ key: "signal", label: "Voltage", set: false });
    updateDesignPoint(p, it.id, "Power", { signal: "230 V AC" });
    expect(step()!.set).toBe(true);
    expect(pointVoltage(p, it, it.points![0]!)).toEqual({ text: "230 V AC", fromDevice: false });
    // Its device governs once it says: the pick greys, reading the device's.
    const dev = addProjectDevice(p, { name: "Fan 24 V", maker: "", part: "", kind: "plant", w: 40, h: 40, takes: { v: 24, kind: "both" } } as Parameters<typeof addProjectDevice>[1]);
    setDevices(p, [`plant:${it.id}`], dev.id);
    expect(pointVoltage(p, it, it.points![0]!)).toEqual({ text: "24 V AC/DC", fromDevice: true });
    updateDesignPoint(p, it.id, "Power", { signal: "" });
    expect(step()!.set).toBe(true);
  });
  test("fail first: a power point set 24 V DC, fed from 24 V AC, is told so; with no voltage and no device, nothing", () => {
    const said = (p: Project) => checkProject(p).filter((f) => / takes /.test(f.message)).map((f) => f.message);
    expect(said(fanOn({ voltage: 24, system: "ac" }, "24 V DC").p)).toEqual(["Fan Power (EF-1) takes 24 V DC; it's fed from Controls, 24 V AC"]);
    expect(said(fanOn({ voltage: 24, system: "ac" }).p)).toEqual([]);
    // 24 V AC/DC passes either feed; a match is quiet.
    expect(said(fanOn({ voltage: 24, system: "ac" }, "24 V AC/DC").p)).toEqual([]);
    expect(said(fanOn({ voltage: 24, system: "dc" }, "24 V AC/DC").p)).toEqual([]);
    expect(said(fanOn({ voltage: 24, system: "ac" }, "24 V AC").p)).toEqual([]);
  });
  test("the roles narrow: by its device, else its voltage, else the first power role picked; a role it no longer offers cleared", () => {
    const p = newProject("T");
    const it = addPlant(p, "EF-1", "Fan", ["1", "2", "3"], { points: [{ name: "Power", form: "supply-in", pins: ["1", "2", "3"] }] });
    const q = () => it.points![0]!;
    const offered = () => rolesFor(p, it, q()).map((r) => r.role);
    expect(offered()).toEqual(["line", "neutral", "+v", "0v", "earth"]);
    // The first power role picked narrows the rest to its pair (14:06); cleared, all four again.
    updatePoint(p, it.id, "Power", { roles: { "1": "+v" } });
    expect(offered()).toEqual(["+v", "0v", "earth"]);
    expect(() => updatePoint(p, it.id, "Power", { roles: { "2": "neutral" } })).toThrow(/isn't a role/);
    updatePoint(p, it.id, "Power", { roles: { "1": "" } });
    expect(offered()).toEqual(["line", "neutral", "+v", "0v", "earth"]);
    // Its voltage narrows, and clears a role it no longer offers (R10).
    updatePoint(p, it.id, "Power", { roles: { "1": "+v", "2": "0v", "3": "earth" } });
    updateDesignPoint(p, it.id, "Power", { signal: "230 V AC" });
    expect(offered()).toEqual(["line", "neutral", "earth"]);
    expect(q().roles).toEqual({ "3": "earth" });
    // Either: all four again, as nothing says which.
    updateDesignPoint(p, it.id, "Power", { signal: "24 V AC/DC" });
    expect(offered()).toEqual(["line", "neutral", "+v", "0v", "earth"]);
    // A device that says governs: DC, and a Line given is cleared.
    updatePoint(p, it.id, "Power", { roles: { "1": "line", "2": "neutral" } });
    const dev = addProjectDevice(p, { name: "Fan DC", maker: "", part: "", kind: "plant", w: 40, h: 40, takes: { v: 24, kind: "dc" } } as Parameters<typeof addProjectDevice>[1]);
    setDevices(p, [`plant:${it.id}`], dev.id);
    expect(offered()).toEqual(["+v", "0v", "earth"]);
    expect(q().roles).toEqual({ "3": "earth" });
  });
  test("three-phase: three Lines stay, a 3-wire or 4-wire point, its voltage 400 V AC", () => {
    const p = newProject("T");
    const it = addPlant(p, "M-1", "Pump", ["U", "V", "W", "N"], { points: [{ name: "Power", form: "supply-in", pins: ["U", "V", "W", "N"], roles: { U: "line", V: "line", W: "line", N: "neutral" } }] });
    updateDesignPoint(p, it.id, "Power", { signal: "400 V AC" });
    expect(Object.values(it.points![0]!.roles!)).toEqual(["line", "line", "line", "neutral"]);
  });
  test("New from plant… starts its Takes from the Power input's voltage and its Gives from a Power output's", () => {
    const p = newProject("T");
    const it = addPlant(p, "PSU", "Supply", ["L", "N", "+", "-"], {
      points: [
        { name: "In", form: "supply-in", pins: ["L", "N"] },
        { name: "Out", form: "supply-out", pins: ["+", "-"] },
      ],
    });
    updateDesignPoint(p, it.id, "In", { signal: "230 V AC" });
    updateDesignPoint(p, it.id, "Out", { signal: "24 V DC" });
    const d = deviceFrom(p, `plant:${it.id}`);
    expect(d.takes).toEqual({ v: 230, kind: "ac" });
    expect(d.gives).toEqual({ v: 24, ac: false });
    // AC/DC takes either; a gives of either says nothing.
    updateDesignPoint(p, it.id, "In", { signal: "24 V AC/DC" });
    updateDesignPoint(p, it.id, "Out", { signal: "24 V AC/DC" });
    const e = deviceFrom(p, `plant:${it.id}`);
    expect(e.takes).toEqual({ v: 24, kind: "both" });
    expect(e.gives).toBeUndefined();
  });
  test("the 3D: with no device, taking AC and giving DC by its voltages is a power supply, before its roles", () => {
    const p = newProject("T");
    const page = p.pages[0]!;
    const kind = (points: IoPoint[], v: [string, string]) => {
      const pl = addPlant(p, "", "Supply", ["L", "N", "+", "-"], { points });
      updateDesignPoint(p, pl.id, "In", { signal: v[0] });
      updateDesignPoint(p, pl.id, "Out", { signal: v[1] });
      const it: GaItem = { id: `i${pl.id}`, kind: "device", x: 0, y: 0, w: 40, h: 125, module: pl.id };
      return fittedKind(p, page, it, new Map());
    };
    const bare = (): IoPoint[] => [
      { name: "In", form: "supply-in", pins: ["L", "N"] },
      { name: "Out", form: "supply-out", pins: ["+", "-"] },
    ];
    expect(kind(bare(), ["230 V AC", "24 V DC"])).toBe("psu");
    expect(kind(bare(), ["24 V DC", "24 V DC"])).toBe("ups");
    expect(kind(bare(), ["230 V AC", "230 V AC"])).toBe("ups");
  });
  test("the grid's Signal holds a power point's voltage and which way, and reads one typed", () => {
    const p = newProject("T");
    const it = addPlant(p, "EF-1", "Fan", ["L", "N"], { points: [{ name: "Power", form: "supply-in", pins: ["L", "N"] }] });
    const q = it.points![0]!;
    // With which way, as it's said everywhere since v0.9 E797.
    expect(optionsOf(p, rowsOfPlant(it)[0]!, "signal")).toEqual([...POWER_VOLTAGES.map((v) => `${v} in`), ...POWER_VOLTAGES.map((v) => `${v} out`), "24 V DC in/out", "Through"]);
    expect(why(p, it, q, "signal", "230 V AC")).toBeUndefined();
    expect(why(p, it, q, "signal", "110 V AC")).toBeUndefined();
    // *110vac* and *24vac out* read as they're meant, nothing asked (v0.9 E797).
    expect([why(p, it, q, "signal", "110vac"), why(p, it, q, "signal", "24vac out")]).toEqual([undefined, undefined]);
    expect(why(p, it, q, "signal", "wet")).toBeTruthy();
  });

  test("every example's power point has its voltage, its device's where it says; two modules' roles put right", () => {
    // Each built once: with the kitchen sink built twice over, this ran past a test's 30 s on a slow machine.
    const [cp02, bms, ks] = [buildCp02(null).project, buildBms01(null).project, buildKs01(null).project];
    for (const project of [buildCp01(null).project, buildDb01(null).project, cp02, bms, ks]) {
      for (const it of project.plant)
        for (const q of it.points ?? []) {
          if (!VOLTAGE_FORMS.has(q.form)) continue;
          if (it.module) continue;
          expect([it.tag, q.name, !!pointVoltage(project, it, q)]).toEqual([it.tag, q.name, true]);
        }
    }
    // CP-02's power supply module takes 24 V AC: Line and Neutral; BMS-01's takes 24 V DC: +V and 0V.
    const a = cp02.plant.find((x) => x.module && x.points?.some((q) => q.form === "supply-in"))!;
    expect(Object.values(a.points!.find((q) => q.form === "supply-in")!.roles!).sort()).toEqual(["earth", "line", "neutral"]);
    const b = bms.plant.find((x) => x.module && x.points?.some((q) => q.form === "supply-in"))!;
    expect(Object.values(b.points!.find((q) => q.form === "supply-in")!.roles!).sort()).toEqual(["+v", "0v"]);
    // KS-01's three-phase points with no device: 400 V AC.
    const tied = ks.plant.find((x) => x.description === "TIED")!;
    expect(tied.points![0]!.signal).toBe("400 V AC");
  });
});
