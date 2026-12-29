/** v0.9 E340: N1's ruled parts: the import reads and writes terminals, roles and networks. */
import { describe, expect, test } from "bun:test";
import { newProject, type Project } from "./model";
import { addPlant, getPlant, setQuickEntry, updatePoint } from "./ops";
import { addDesignPoint } from "./design";
import { applyImport, countLine, importPlan, pointsExport, pointsTemplate, readPointsFile } from "./importpoints";
import { formatQuickEntry, roleMisfit } from "./points";
import { importNetworks, isNetworkSheet, networkPlan, networksExport, networksTemplate, readNetworkFile } from "./importnetworks";
import { addEquipmentPorts } from "./equipment";
import { addressOf } from "./addresses";

const HEAD = "System,Tag,Description,Point,Form,Signal,Type,Terminals";
const take = (p: Project, csv: string, mode: "add" | "update" | "match" = "add") => {
  const read = readPointsFile(csv);
  return { read, plan: importPlan(p, read, mode), n: applyImport(p, read, mode) };
};

describe("E340, F3: signals in any case, a sensor's kind, a plant's second point", () => {
  test("NTC 10K is taken, stored in Ferrule's spelling, NTC 10k; a digital voltage as typed", () => {
    const p = newProject("t");
    take(p, `${HEAD}\nVentilation,FCU-04-N-02-TT,Supply air temperature,Value,analogue output,NTC 10K,AI,\nVentilation,AHU-01-SF,Supply fan,Enable,digital input (voltage),24vdc,DO,\n`);
    expect(p.plant.find((x) => x.tag === "FCU-04-N-02-TT")!.points![0]!.signal).toBe("NTC 10k");
    expect(p.plant.find((x) => x.tag === "AHU-01-SF")!.points![0]!.signal).toBe("24 V DC");
  });
  test("a signal that's only ever one kind of sensor sets it: an NTC is always passive", () => {
    const p = newProject("t");
    const { plan } = take(p, `${HEAD}\nVentilation,FCU-01-TT,Temperature,Value,analogue output,ntc 10k,AI,\nVentilation,FCU-01-RH,Humidity,Value,analogue output,4–20 mA,AI,\n`);
    expect(plan.find((s) => s.tag === "FCU-01-TT" && s.what === "add point")!.text).toBe("analogue output, NTC 10k (passive)");
    expect(p.plant.find((x) => x.tag === "FCU-01-TT")!.points![0]!.sensor).toBe("passive");
    // 4–20 mA is loop-powered or active: not set.
    expect(p.plant.find((x) => x.tag === "FCU-01-RH")!.points![0]!.sensor).toBeUndefined();
  });
  test("an analogue output, not a analogue", () => {
    const read = readPointsFile(`${HEAD}\nV,FCU-01-TT,T,Value,analogue output,Bogus,AI,\n`);
    expect(read.problems[0]!.text).toStartWith('FCU-01-TT Value: "Bogus" isn\'t a signal for an analogue output');
  });
  test("a plant's only point given a second: said plainly before anything's taken", () => {
    const p = newProject("t");
    const it = addPlant(p, "FCU-01-TT", "Temperature sensor");
    addDesignPoint(p, it.id, { name: "Signal", form: "analogue-out" });
    const plan = importPlan(p, readPointsFile(`${HEAD}\nV,FCU-01-TT,Temperature sensor,Value,analogue output,NTC 10k,AI,\n`), "add");
    expect(plan.find((s) => s.what === "add point")!.warn).toBe("FCU-01-TT has one point, Signal: this gives it a second");
  });
});

describe("E340: the Terminals column, roles as terminal=role pairs", () => {
  test("terminals come in numbered in order, each with its role; one with no = gets none; an id is never a number", () => {
    const p = newProject("t");
    const { plan } = take(p, `${HEAD}\nV,AHU-01-SF,Supply fan,Fault,volt-free contact,Volt-free,DI,C=Common NO=no NC\nV,AHU-01-SF,Supply fan,Enable,dry input,Volt-free,DO,1=INPUT 2=common\n`);
    expect(plan.find((s) => s.point === "Fault")!.terms).toBe("C → Common, NO → NO, NC");
    const it = p.plant[0]!;
    expect(it.terminals).toEqual(["1", "2", "3", "4", "5"]);
    // Enable's 1 and 2 are the terminals labelled 1 and 2, numbered on after Fault's.
    expect(it.terminals.map((t) => it.pins?.[t]?.id)).toEqual(["C", "NO", "NC", "1", "2"]);
    const fault = it.points!.find((x) => x.name === "Fault")!;
    expect(fault.pins).toEqual(["1", "2", "3"]);
    expect(fault.roles).toEqual({ "1": "common", "2": "no" });
    expect(it.points!.find((x) => x.name === "Enable")!.roles).toEqual({ "4": "input", "5": "common" });
  });
  test("a role that doesn't suit the point's form is flagged with the fix; a word that isn't a role, too", () => {
    expect(roleMisfit("no", "analogue-out")).toBe("NO doesn't suit an analogue output: use Signal or Return");
    const read = readPointsFile(`${HEAD}\nV,FCU-01-TT,T,Value,analogue output,NTC 10k,AI,Sig=Signal Ret=NO\nV,FCU-02-TT,T,Value,analogue output,NTC 10k,AI,Sig=Sgnal\n`);
    expect(read.problems.map((x) => x.text)).toEqual([
      "FCU-01-TT Value: NO doesn't suit an analogue output: use Signal or Return",
      // FE among the words since v0.9 E611.
      'FCU-02-TT Value: "Sgnal" isn\'t a role: use Signal, Return, Common, NO, NC, Input, Line, Neutral, Earth, FE, +V, 0V, In or Out',
    ]);
  });
  test("a misfit can't be taken, and isn't; update writes a point's terminals again, its others kept", () => {
    const p = newProject("t");
    const it = addPlant(p, "FCU-01-TT", "T");
    addDesignPoint(p, it.id, { name: "Value", form: "analogue-out" });
    const bad = `${HEAD}\nV,FCU-01-TT,T,Value,analogue output,,AI,Sig=Common\n`;
    expect(importPlan(p, readPointsFile(bad), "update")[0]).toMatchObject({ what: "can't", text: "FCU-01-TT Value: Common doesn't suit an analogue output: use Signal or Return" });
    applyImport(p, readPointsFile(bad), "update");
    expect(getPlant(p, it.id).terminals).toEqual([]);
    applyImport(p, readPointsFile(`${HEAD}\nV,FCU-01-TT,T,Value,analogue output,,AI,Sig=Signal Ret=Return\n`), "update");
    expect(formatQuickEntry(getPlant(p, it.id))).toBe("Value: Sig=Signal Ret=Return");
    const plan = importPlan(p, readPointsFile(`${HEAD}\nV,FCU-01-TT,T,Value,analogue output,,AI,Sig=Signal 0V=Return\n`), "update");
    expect(plan[0]).toMatchObject({ what: "change point", text: "its terminals", terms: "Sig → Signal, 0V → Return" });
    applyImport(p, readPointsFile(`${HEAD}\nV,FCU-01-TT,T,Value,analogue output,,AI,Sig=Signal 0V=Return\n`), "update");
    const after = getPlant(p, it.id);
    expect([after.terminals, formatQuickEntry(after)]).toEqual([["1", "3"], "Value: Sig=Signal 0V=Return"]);
  });
  test("the count line: 6 rows: 4 to take, 2 can't be taken; the template's examples skipped", () => {
    const csv = `${HEAD}\nV,#X,ex,Value,analogue output,NTC 10k,AI,\nV,A-1,a,P,volt-free contact,,DI,\nV,A-2,a,P,volt-free contact,,DI,\nV,A-3,a,P,volt-free contact,,DI,\nV,A-4,a,P,volt-free contact,,DI,\nV,A-5,a,P,bogus,,,\nV,A-6,a,P,volt-free contact,,DI,C=Signal\n`;
    const p = newProject("t");
    const read = readPointsFile(csv);
    expect(countLine(read, importPlan(p, read, "add"))).toBe("6 rows: 4 to take, 2 can't be taken; 1 example row skipped");
  });
  test("the template: three example rows, tags starting #, always skipped; a Notes column passed over", () => {
    const t = pointsTemplate();
    expect(t.split("\n")[0]).toBe(`${HEAD},Notes`);
    const lines = t.trim().split("\n").slice(1);
    expect(lines).toHaveLength(3);
    expect(lines.every((l) => l.split(",")[1]!.startsWith("#"))).toBe(true);
    const read = readPointsFile(t);
    expect([read.rows.length, read.problems.length, read.examples]).toEqual([0, 0, 3]);
    // Filled in below the examples, it's taken.
    const p = newProject("t");
    take(p, `${t}Ventilation,SEF-01,Supply fan,Fault,volt-free contact,Volt-free,DI,C=Common NO=NO,\n`);
    expect(p.plant.map((x) => x.tag)).toEqual(["SEF-01"]);
  });
});

describe("E340: the one line writes the roles too", () => {
  test("a fan's line with its roles, copied to the next fan, carries them", () => {
    const p = newProject("t");
    const a = addPlant(p, "EF-01", "Extract fan 1");
    setQuickEntry(p, a.id, "Enable: Sig Ret | Fault: C NO");
    updatePoint(p, a.id, "Enable", { form: "powered-in", roles: { "1": "signal", "2": "return" } });
    updatePoint(p, a.id, "Fault", { form: "contact", roles: { "3": "common", "4": "no" } });
    const line = formatQuickEntry(getPlant(p, a.id));
    expect(line).toBe("Enable: Sig=Signal Ret=Return | Fault: C=Common NO=NO");
    const b = addPlant(p, "EF-02", "Extract fan 2");
    setQuickEntry(p, b.id, line);
    const fb = getPlant(p, b.id);
    expect(fb.points!.map((x) => [x.name, x.form, x.roles])).toEqual([
      // Enable guessed by its name, a powered input, which has a Signal and a Return.
      ["Enable", "powered-in", { "1": "signal", "2": "return" }],
      ["Fault", "contact", { "3": "common", "4": "no" }],
    ]);
    expect(formatQuickEntry(fb)).toBe(line);
  });
  test("a role that doesn't suit is refused in the box, saying why; a run with no = keeps its roles", () => {
    const p = newProject("t");
    const a = addPlant(p, "EF-01", "Extract fan 1");
    setQuickEntry(p, a.id, "Fault: C=Common NO=NO");
    expect(() => setQuickEntry(p, a.id, "Fault: C=Common NO=Signal")).toThrow("Fault: Signal doesn't suit a volt-free contact: use Common, NO or NC");
    expect(() => setQuickEntry(p, a.id, "Fault: C=Comon NO=NO")).toThrow('"Comon" isn\'t a role');
    setQuickEntry(p, a.id, "Fault: C NO");
    expect(getPlant(p, a.id).points![0]!.roles).toEqual({ "1": "common", "2": "no" });
    setQuickEntry(p, a.id, "Fault: C=Common NO");
    expect(getPlant(p, a.id).points![0]!.roles).toEqual({ "1": "common" });
  });
  test("the points schedule's export writes the column, so a file goes out and back", () => {
    const p = newProject("t");
    take(p, `${HEAD}\nV,AHU-01-SF,Supply fan,Fault,volt-free contact,Volt-free,DI,C=Common NO=NO\nV,FCU-01-TT,T,Value,analogue output,NTC 10k,AI,Sig=Signal Ret=Return\n`);
    const out = pointsExport(p);
    expect(out).toContain("AHU-01-SF,Supply fan,Fault,volt-free contact,Volt-free,DI,C=Common NO=NO");
    const q = newProject("u");
    take(q, out);
    expect(q.plant.map((x) => formatQuickEntry(x))).toEqual(p.plant.map((x) => formatQuickEntry(x)));
  });
});

describe("E340, N7: networks from a sheet", () => {
  const SHEET = "Network,Kind,Protocol,Parent,Tag,Description,Address\nLAN 1,LAN,BACnet/IP,A1,,Gateway 1,192.168.1.20\nLAN 1,,,,PC-01,Supervisor PC,192.168.1.21\nBus 1,Bus,modbus rtu,Gateway 1,HM-01,Heat meter 1,1\nBus 1,,,,HM-02,Heat meter 2,2\n";
  test("a sheet is known by its Network column", () => {
    expect(isNetworkSheet(["Network", "Tag"])).toBe(true);
    expect(isNetworkSheet(["System", "Tag"])).toBe(false);
  });
  test("a LAN, a gateway on it and a bus under the gateway, into a project with no controller", () => {
    const p = newProject("t");
    const read = readNetworkFile(SHEET);
    const plan = networkPlan(p, read, "add");
    // The controller added is said first; nothing's changed by the plan.
    expect(plan[0]).toMatchObject({ what: "add controller", text: "Adds A1, which LAN 1 hangs off: empty, its modules to add in Controller" });
    expect(p.controllers).toBeUndefined();
    const steps = importNetworks(p, read, "add");
    expect(steps.map((s) => s.what)).toEqual(plan.map((s) => s.what));
    expect(p.controllers).toHaveLength(1);
    expect(p.controllers![0]!.slots).toEqual([]);
    const lan = p.networks!.find((n) => n.name === "LAN 1")!;
    const bus = p.networks!.find((n) => n.name === "Bus 1")!;
    expect([lan.kind, lan.protocol, bus.kind, bus.protocol]).toEqual(["lan", "BACnet/IP", "bus", "Modbus RTU"]);
    // The sheet's Address column is passed over (v0.9 E678, R58): no address taken.
    const gw = p.plant.find((x) => x.description === "Gateway 1")!;
    // A converter since v0.9 E662 (a gateway's kind before it), said by its description.
    expect([gw.equipment, gw.network, addressOf(gw, lan.id)]).toEqual(["converter", lan.id, {}]);
    const hm = p.plant.find((x) => x.tag === "HM-02")!;
    expect([hm.connects, hm.network, addressOf(hm, bus.id)]).toEqual(["comms", bus.id, {}]);
    // No free port on either: listed, to pick in the app.
    const ports = steps.filter((s) => s.what === "port");
    expect(ports.map((s) => [s.network, s.warn])).toEqual([
      ["LAN 1", "A1 has no modules yet"],
      ["Bus 1", "it has no free serial port"],
    ]);
  });
  test("where the parent has one free port of the right kind, it's set", () => {
    const p = newProject("t");
    importNetworks(p, readNetworkFile(SHEET), "add");
    const gw = p.plant.find((x) => x.description === "Gateway 1")!;
    addEquipmentPorts(p, gw.id, "ethernet", 1);
    addEquipmentPorts(p, gw.id, "rs485", 1);
    const bus = p.networks!.find((n) => n.name === "Bus 1")!;
    delete bus.port;
    const steps = importNetworks(p, readNetworkFile(SHEET), "add");
    expect(steps.find((s) => s.what === "port" && s.network === "Bus 1")).toMatchObject({ text: "on Gateway 1's COM A" });
    expect(p.networks!.find((n) => n.name === "Bus 1")!.port).toEqual({ plant: gw.id, group: "COM A" });
    // Taken again, nothing new: each device already there.
    expect(steps.filter((s) => s.what === "skip").length).toBe(4);
  });
  test("A2, a second controller, isn't taken: one controller to a panel (R20)", () => {
    const p = newProject("t");
    const steps = networkPlan(p, readNetworkFile("Network,Kind,Protocol,Parent,Tag,Description,Address\nLAN 2,LAN,BACnet/IP,A2,PC-02,PC,192.168.2.1\n"), "add");
    expect(steps).toEqual([{ what: "can't", network: "LAN 2", line: 2, text: "LAN 2 hangs off A2: there's one controller to a panel, A1" }]);
  });
  // Update changed an address and Add left it, saying so, till v0.9 E678 (R58): a device already there is the same.
  test("a device already on its network is already there, its address column passed over, Add or Update", () => {
    const p = newProject("t");
    importNetworks(p, readNetworkFile(SHEET), "add");
    const sheet2 = SHEET.replace("HM-02,Heat meter 2,2", "HM-02,Heat meter 2,7");
    for (const mode of ["add", "update"] as const) expect(networkPlan(p, readNetworkFile(sheet2), mode).find((s) => s.device === "HM-02")!).toMatchObject({ what: "skip", text: "already there" });
    importNetworks(p, readNetworkFile(sheet2), "update");
    const bus = p.networks!.find((n) => n.name === "Bus 1")!;
    expect(addressOf(p.plant.find((x) => x.tag === "HM-02")!, bus.id)).toEqual({});
  });
  test("the template's examples are skipped; Export what's here writes the sheet, which reads back", () => {
    const t = readNetworkFile(networksTemplate());
    expect([t.rows.length, t.examples]).toEqual([0, 3]);
    const p = newProject("t");
    importNetworks(p, readNetworkFile(SHEET), "add");
    const out = networksExport(p);
    // No Address column (v0.9 E678).
    expect(out.split("\n").slice(0, 3)).toEqual(["Network,Kind,Protocol,Parent,Tag,Description", "LAN 1,LAN,BACnet/IP,,,Gateway 1", "LAN 1,,,,PC-01,Supervisor PC"]);
    const q = newProject("u");
    importNetworks(q, readNetworkFile(out), "add");
    expect(q.plant.map((x) => [x.tag, x.description])).toEqual(p.plant.map((x) => [x.tag, x.description]));
  });
});
