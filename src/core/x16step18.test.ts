import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { addDesignPoint, allocate, channelsFor, noChannelReason, sensorKindsFor, suggestAllocation, takenTypes, universalChannels, updateDesignPoint } from "./design";
import { parseChannelCaps } from "./devices";
import { FORMAT_VERSION } from "./model";
import { connect, updateProjectDevice } from "./ops";
import { parseProject } from "./validate";

const src = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const msgs = (p: ReturnType<typeof buildKs01>["project"]) => checkProject(p).map((f) => f.message);

describe("E340: universal channels, what each can be", () => {
  const setUp = () => {
    const { project: p } = buildCp01(null);
    const ui = p.plant.find((x) => x.module?.type === "uio")!;
    const dev = p.devices!.find((d) => d.id === ui.device)!;
    // A plant with a spare analogue output that's a current and a digital output, not yet on a channel.
    const host = p.plant.find((x) => !x.module && (x.points ?? []).some((q) => q.form === "analogue-out"))!;
    const ma = addDesignPoint(p, host.id, { name: "Spare 4-20", form: "analogue-out", signal: "Current" });
    const dout = addDesignPoint(p, host.id, { name: "Spare out", form: "powered-in" });
    // UI1 and UI9 freed, to be offered.
    for (const it of p.plant) for (const q of it.points ?? []) if (q.channel?.module === ui.id && (q.channel.point === "UI1" || q.channel.point === "UI9")) allocate(p, it.id, q.name, null);
    return { p, ui, dev, host, ma, dout };
  };

  test("nothing set: every universal channel takes any input and an analogue output; a digital output only where it's ticked (v0.9 E696)", () => {
    const { p, ui, ma } = setUp();
    expect(takenTypes(p, ui, ui.points![0]!)).toEqual(["DI", "AI", "AO"]);
    expect(channelsFor(p, ma).some((c) => c.module === ui)).toBe(true);
  });

  test("CP-01's UI-16's device without Digital output, UI9 without a current: those points aren't offered them", () => {
    const { p, ui, dev, ma, dout } = setUp();
    const all = { di: true, do: false, ai: ["Voltage", "Current", "Resistance"], ao: ["Voltage"], loop: false };
    updateProjectDevice(p, dev.id, { channelCaps: { all, by: { UI9: { ...all, ai: ["Voltage", "Resistance"] } } } });
    expect(takenTypes(p, ui, ui.points!.find((q) => q.name === "UI1")!)).toEqual(["DI", "AI", "AO"]);
    expect(channelsFor(p, dout).some((c) => c.module === ui)).toBe(false);
    expect(channelsFor(p, ma).some((c) => c.module === ui && c.channel.name === "UI9")).toBe(false);
    // Allocation refuses it by hand, and Suggest passes UI9 by.
    expect(() => allocate(p, ma.channel?.module ?? p.plant.find((x) => (x.points ?? []).includes(ma))!.id, ma.name, { module: ui.id, point: "UI9" })).toThrow(/UI9 doesn't read a current/);
    expect(suggestAllocation(p).some((s) => s.channel?.module === ui.id && s.channel.point === "UI9" && s.point === ma.name)).toBe(false);
    // Its digital output ticked, it's offered one; cleared, as it was with nothing set.
    updateProjectDevice(p, dev.id, { channelCaps: { all: { ...all, do: true }, by: {} } });
    expect(channelsFor(p, dout).some((c) => c.module === ui)).toBe(true);
    updateProjectDevice(p, dev.id, { channelCaps: undefined });
    expect(channelsFor(p, dout).some((c) => c.module === ui)).toBe(false);
    expect(channelsFor(p, ma).some((c) => c.module === ui && c.channel.name === "UI9")).toBe(true);
  });

  test("*no channel* says why: the first free channel, in rail order, that its device doesn't let take it", () => {
    const { project: p } = buildKs01(null);
    const mods = p.plant.filter((x) => x.module?.type === "uio");
    const dev = p.devices!.find((d) => d.channelCaps)!;
    for (const m of mods) m.device = dev.id;
    updateProjectDevice(p, dev.id, { channelCaps: { all: { ...dev.channelCaps!.all, ai: ["Voltage"] } } });
    const host = p.plant.find((x) => x.description === "Pressure transmitter")!;
    const pt = addDesignPoint(p, host.id, { name: "Second", form: "analogue-out", signal: "Current" });
    expect(channelsFor(p, pt)).toEqual([]);
    expect(noChannelReason(p, pt)).toMatch(/^A\d+-\d+:IO\d+ doesn't read a current$/);
  });

  test("its universal channels by name, to set one apart; read from a file, a channel's own kept", () => {
    const { p, ui, dev } = setUp();
    expect(universalChannels(p, dev)).toEqual(ui.points!.filter((q) => q.name.startsWith("UI")).map((q) => q.name));
    expect(parseChannelCaps({ all: { di: true, ai: ["Voltage", "nonsense"] }, by: { IO4: { ao: ["Current"] } } })).toEqual({
      all: { di: true, do: false, ai: ["Voltage"], ao: [], loop: false },
      by: { IO4: { di: false, do: false, ai: [], ao: ["Current"], loop: false } },
    });
    expect(parseChannelCaps(undefined)).toBeUndefined();
  });

  test("Devices: *Universal channels*, its ticks, a channel apart and *Clear*", () => {
    const s = src("DeviceProps.svelte");
    for (const t of ["Universal channels", "Digital input", "Digital output", "Analogue input", "Analogue output", "Powers a 4–20 mA loop", "Same as all", "Clear: take everything", "All its universal channels"]) expect(s).toContain(t);
  });
});

describe("E341: a sensor's kind, its loop supply, its reference (KS-01 sheet 33)", () => {
  const { project: p } = buildKs01(null);
  const sheet = p.pages.find((pg) => pg.title === "Analogue checks")!;
  const ids = new Set(sheet.elements.map((e) => e.id));
  const here = () => checkProject(p).filter((f) => (f.ids ?? []).some((i) => ids.has(i))).map((f) => f.message);

  test("each case warned once, the right one quiet", () => {
    const m = here();
    expect(m).toHaveLength(5);
    expect(m).toEqual(
      expect.arrayContaining([
        // v0.9 E62: its power is its plant's power input; v0.9 E61: a 3-wire sensor's is its Power point, here not wired.
        expect.stringMatching(/^Active sensor, unpowered Value \(B33-\d+\) is an active voltage sensor; its plant's Power isn't powered, and powers it$/),
        expect.stringMatching(/^Loop transmitter Value \(B33-\d+\) is a loop-powered sensor; nothing powers its loop: A33-\d+:IO3 doesn't, and no supply is wired into it$/),
        expect.stringMatching(/^Pressure transmitter Value \(B33-\d+\) is on A33-\d+:IO4, which doesn't read a current$/),
        expect.stringMatching(/^PT1000 sensor Value \(B33-\d+\) is a passive sensor on A33-\d+:IO5, which doesn't excite a passive sensor$/),
        expect.stringMatching(/^Valve actuator Control \(M33-\d+\)'s signal has no reference: its Return doesn't reach A33-\d+:IO6's common or 0 V$/),
      ]),
    );
    expect(m.some((x) => x.startsWith("Active sensor, powered"))).toBe(false);
  });

  test("wired right, each goes quiet: the Supply on 24V, the valve's G0 to the common, the loop's device powering it", () => {
    const q = parseProject(JSON.parse(JSON.stringify(p)));
    const pg = q.pages.find((x) => x.title === "Analogue checks")!;
    const view = (desc: string) => pg.elements.find((e) => e.symbol === "plant-view" && q.plant.find((x) => x.id === e.params.plant)?.description === desc)!;
    const rail24 = pg.elements.find((e) => e.symbol === "rail" && e.pos[1] === 38)!;
    connect(q, pg.id, [view("Active sensor, unpowered").id, "G"], [rail24.id, "2"]);
    const mod = pg.elements.find((e) => e.symbol === "plant-view" && q.plant.find((x) => x.id === e.params.plant)?.module)!;
    const uio2 = q.plant.find((x) => x.id === mod.params.plant)!;
    connect(q, pg.id, [view("Valve actuator").id, "G0"], [mod.id, uio2.points!.find((c) => c.name === "IO5")!.pins[1]!]);
    const dev = q.devices!.find((d) => d.id === uio2.device)!;
    updateProjectDevice(q, dev.id, { channelCaps: { ...dev.channelCaps!, all: { ...dev.channelCaps!.all, loop: true }, by: { IO4: { ...dev.channelCaps!.by!.IO4!, loop: true } } } });
    const ids2 = new Set(pg.elements.map((e) => e.id));
    const m = checkProject(q).filter((f) => (f.ids ?? []).some((i) => ids2.has(i))).map((f) => f.message);
    expect(m.some((x) => x.startsWith("Active sensor, unpowered"))).toBe(false);
    expect(m.some((x) => x.startsWith("Loop transmitter"))).toBe(false);
    expect(m.some((x) => x.startsWith("Valve actuator"))).toBe(false);
  });

  test("a sensor's kind unset: nothing judged", () => {
    const q = parseProject(JSON.parse(JSON.stringify(p)));
    for (const it of q.plant) for (const pt of it.points ?? []) delete pt.sensor;
    const m = msgs(q);
    expect(m.some((x) => / sensor; | is a passive /.test(x))).toBe(false);
  });

  test("kept in the file; only a plant's analogue output takes one", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(76);
    const q = parseProject(JSON.parse(JSON.stringify(p)));
    // Sheet 33's four, and sheet 5's actuator's Feedback (v0.9 E62's case).
    expect(q.plant.filter((x) => (x.points ?? []).some((pt) => pt.sensor)).length).toBe(5);
    expect(q.devices!.find((d) => d.channelCaps)!.channelCaps!.by!.IO4!.ai).toEqual(["Voltage"]);
    const valve = q.plant.find((x) => x.description === "Valve actuator")!;
    expect(() => updateDesignPoint(q, valve.id, "Control", { sensor: "passive" })).toThrow(/isn't a sensor/);
  });

  // Turned round by v0.9 E61: only the kinds its signal can be are offered; by how it's carried since v0.9 E797.
  test("only the kinds its signal can be (v0.9 E61, E797)", () => {
    expect(sensorKindsFor("Resistance").map((k) => k.value)).toEqual(["passive"]);
    expect(sensorKindsFor("Current").map((k) => k.value)).toEqual(["loop", "active-i"]);
    expect(sensorKindsFor("Voltage").map((k) => k.value)).toEqual(["active-v"]);
    expect(sensorKindsFor(undefined)).toHaveLength(4);
    // *Powered* since v0.9 E319, asked only of one with more than one it can be.
    expect(readFileSync(new URL("../web/pointstatus.ts", import.meta.url), "utf8")).toContain('sensorKindsFor(point.signal).length > 1) out.push({ key: "sensor", label: "Powered"');
  });
});
