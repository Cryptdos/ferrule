/**
 * v0.8.x step 1: Check's findings. An earth block's unused terminals aren't
 * listed (E48); a module's unwired channels are one info line (E49).
 * E45's cases are in v08e45.test.ts.
 */
import { describe, expect, test } from "bun:test";
import { checkProject } from "./checks";
import { addController, addModule } from "./controllers";
import { allocate } from "./design";
import { newProject } from "./model";
import { addElement, addPlant, connect, placePlantView } from "./ops";
import { refreshConductors } from "./conductors";
import { terminalNames } from "./symbols";

describe("v0.8 E48: an earth block's unused terminals aren't listed", () => {
  test("one wire on terminal 8 and an earth off one end: no finding; with nothing on it, it isn't connected", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const b = addElement(p, pg, "connector-block", [40, 30], { label: "EARTH", params: { terminals: 8 } });
    const empty = addElement(p, pg, "connector-block", [80, 30], { params: { terminals: 4 } });
    const k = addElement(p, pg, "coil", [20, 60]);
    connect(p, pg, [k.id, "A2"], [b.id, "8"]);
    const e = addElement(p, pg, "earth", [40, 70]);
    connect(p, pg, [b.id, "E1"], [e.id, terminalNames(e)[0]!]);
    refreshConductors(p);
    const f = checkProject(p).filter((x) => x.key !== "unnumbered");
    expect(f.filter((x) => x.ids.includes(b.id))).toEqual([]);
    expect(f.filter((x) => x.ids.includes(empty.id)).map((x) => x.message.replace(/^Sheet \d+: \S+ /, ""))).toEqual(["isn't connected"]);
  });
});

describe("v0.8 E49: a module's spare channels are one info line", () => {
  function rig() {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const c = addController(p, "Panel controller");
    const di = addModule(p, c.id, { type: "di", channels: 4 });
    const dout = addModule(p, c.id, { type: "do", channels: 2 });
    // Not drawn: CK-28's, and its channels aren't counted.
    addModule(p, c.id, { type: "uio", channels: 2 });
    const mv = placePlantView(p, pg, di.id, [60, 4]);
    placePlantView(p, pg, dout.id, [100, 4]);
    return { p, pg, di, dout, mv };
  }

  test("inputs and outputs alike, counted once, with no Show; nothing about a channel by itself", () => {
    const { p } = rig();
    refreshConductors(p);
    const f = checkProject(p);
    expect(f.filter((x) => /isn't wired to anything/.test(x.message))).toEqual([]);
    const spare = f.filter((x) => /^Spare:/.test(x.message));
    expect(spare).toEqual([{ level: "info", message: "Spare: 6 controller channels", ids: [], group: "Plant and controller" }]);
  });

  test("plant's two findings are untouched: an unwired input a warning, an unwired output an info line marked spare", () => {
    const { p, pg } = rig();
    const pu = addPlant(p, "P1", "Pump", ["1", "2", "3", "4"], {
      points: [
        { name: "run", form: "dry-in", pins: ["1", "2"] },
        { name: "fault", form: "contact", pins: ["3", "4"] },
      ],
    });
    placePlantView(p, pg, pu.id, [20, 70]);
    refreshConductors(p);
    const f = checkProject(p);
    expect(f.find((x) => /run/.test(x.message) && /isn't wired to anything$/.test(x.message))?.level).toBe("warning");
    expect(f.find((x) => /fault/.test(x.message) && /\(spare\)$/.test(x.message))?.level).toBe("info");
    // Plant isn't in the spares' line.
    expect(f.find((x) => /^Spare:/.test(x.message))?.message).toBe("Spare: 6 controller channels");
  });

  test("a wired channel isn't a spare; an allocated channel with no wire is CK-32's, said once", () => {
    const { p, pg, di, mv } = rig();
    const fs = addPlant(p, "FS1", "Flow switch", ["C", "NO"], { points: [{ name: "flow", form: "contact", pins: ["C", "NO"] }] });
    allocate(p, fs.id, "flow", { module: di.id, point: "DI1" });
    const fv = placePlantView(p, pg, fs.id, [20, 70]);
    refreshConductors(p);
    let f = checkProject(p);
    // Said once, by where it's to go, since v0.9 E808.
    expect(f.filter((x) => /isn't wired to anything yet: its channel is/.test(x.message)).length).toBe(1);
    expect(f.some((x) => /isn't wired straight to its channel/.test(x.message))).toBe(false);
    expect(f.find((x) => /^Spare:/.test(x.message))?.message).toBe("Spare: 6 controller channels");
    connect(p, pg, [fv.id, "NO"], [mv.id, "1"]);
    refreshConductors(p);
    f = checkProject(p);
    expect(f.find((x) => /^Spare:/.test(x.message))?.message).toBe("Spare: 5 controller channels");
  });
});
