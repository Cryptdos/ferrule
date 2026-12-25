/** v0.8.x11 step 6a: a device drives its part, for every kind (E291). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildBms01 } from "../bench/bms01";
import { buildKs01 } from "../bench/ks01";
import { checkProject, groupOf } from "./checks";
import { deviceSays, drivenFields, parseProjectDevices } from "./devices";
import { DRIVES, drawnFromDevice, earthBarDiffers, kindDrives, partDiffers, partDriven } from "./drives";
import { FORMAT_VERSION, type Element } from "./model";
import { compile } from "./sim";
import { localGeometry } from "./symbols";
import { elementTexts } from "./tags";
import { addProjectDevice, takeDevice, takeEarthBarDevice, updateProjectDevice } from "./ops";

const ks = () => buildKs01(null);
const texts = (project: ReturnType<typeof ks>["project"], el: Element) =>
  localGeometry(el, elementTexts(el, project)).prims.flatMap((p) => (p.t === "text" ? [p.text] : []));
const pageOf = (project: ReturnType<typeof ks>["project"], el: Element) => project.pages.find((p) => p.elements.includes(el))!;

describe("E291: which properties each kind sets", () => {
  test("sorted by the rule: what changes terminals is taken by hand, the rest drawn from the device", () => {
    const byField = (k: string) => kindDrives(k).map((d) => `${d.field}${d.terminals ? "*" : ""}`);
    expect(byField("timer")).toEqual(["timing", "code"]);
    expect(byField("mcb")).toEqual(["poles*", "aux*", "auxNc*"]);
    expect(byField("isolator")).toEqual(["poles*", "aux*", "auxNc*"]);
    expect(byField("fuse")).toEqual(["poles*"]);
    // A selector's and a push button's poles are Check's, on it and apart; its positions table in place of *Changeover* (v0.8 E363).
    expect(byField("selector")).toEqual(["positions*", "made*"]);
    expect(byField("pushbutton")).toEqual([]);
    expect(byField("lamp")).toEqual(["testPin*"]);
    expect(byField("connBlock")).toEqual(["ways*"]);
    expect(byField("plugSocket")).toEqual(["ways*"]);
    expect(byField("transformer")).toEqual(["safety"]);
    // Relay and contactor coils have no part settings of their own: their poles are Check's (A70). A contactor's
    // normally closed main poles are its main contacts' (v0.8 E369), compared by Check.
    expect(byField("relay")).toEqual([]);
    expect(byField("contactor")).toEqual(["mainNc*"]);
    // Tag, label, places, flip, what drives a contact and a lamp's test feed are never a device's.
    expect(DRIVES.some((d) => ["tag", "label", "testRail", "operatedBy", "time", "etop", "horizontal"].includes(d.param))).toBe(false);
  });
  test("a device's page offers poles and ways for the kinds whose parts take them", () => {
    for (const k of ["mcb", "isolator", "fuse", "pushbutton", "selector"]) expect(deviceSays(k).poles).toBe(true);
    for (const k of ["connBlock", "plugSocket", "earthBar", "block"]) expect(deviceSays(k).ways).toBe(true);
  });
});

describe("E291: drawn and simulated from the device", () => {
  test("TIMED A: its device's off delay and code B, its own On kept under", () => {
    const { project, parts } = ks();
    const a = parts.timedA!;
    expect(a.params.mode).toBe("on");
    expect(drawnFromDevice(project, a)).toEqual({ mode: "off", code: "B" });
    expect(texts(project, a).some((t) => /\(B\)/.test(t))).toBe(true);
    // Its contact's marks follow its coil's timing.
    expect(elementTexts(parts.timedAContact!, project).timed).toBe("off");
    // Simulate reads it too.
    const c = compile(project);
    expect(c.timers.get(a.id)?.mode).toBe("off");
  });
  test("TIMED B: its device leaves the code empty, so its own (A) stands", () => {
    const { project, parts } = ks();
    const b = parts.timedB!;
    expect(drawnFromDevice(project, b)).toEqual({ mode: "interval" });
    expect(texts(project, b).some((t) => /\(A\)/.test(t))).toBe(true);
  });
  test("with no device, Draft sets everything", () => {
    const { project, parts } = ks();
    const a = parts.timedA!;
    delete a.device;
    expect(partDriven(project, a)).toEqual([]);
    expect(texts(project, a).some((t) => /\(B\)/.test(t))).toBe(false);
  });
});

describe("E291: what changes terminals is taken by hand", () => {
  test("3P DRAWN stays three poles; Check says so, in Devices", () => {
    const { project, parts } = ks();
    const el = parts.threeDrawn!;
    expect(localGeometry(el, elementTexts(el, project)).terminals.length).toBe(6);
    expect(partDiffers(project, el).map((x) => [x.drive.field, x.value, x.own])).toEqual([["poles", 2, 3]]);
    const f = checkProject(project).find((x) => /3P DRAWN/.test(x.message))!;
    expect(f.level).toBe("warning");
    expect(f.message).toMatch(/^Sheet 17: 3P DRAWN \(F\S+\): Poles drawn 3, its device, MCB 2P 6 A type B, has 2$/);
    expect(groupOf(f)).toBe("Devices");
  });
  test("Take the device's redraws it to two poles: the wire on pole 1 kept, the finding gone", () => {
    const { project, parts } = ks();
    const el = parts.threeDrawn!;
    const page = pageOf(project, el);
    takeDevice(project, page.id, el.id);
    expect(el.params.poles).toBe(2);
    expect(localGeometry(el, elementTexts(el, project)).terminals.length).toBe(4);
    expect(page.segments.some((s) => s.from[0] === el.id || s.to[0] === el.id)).toBe(true);
    expect(checkProject(project).some((x) => /3P DRAWN/.test(x.message))).toBe(false);
    // Nothing more to take.
    takeDevice(project, page.id, el.id);
    expect(el.params.poles).toBe(2);
  });
  test("a device's value is never drawn by itself where it changes terminals", () => {
    const { project, parts } = ks();
    expect(drawnFromDevice(project, parts.threeDrawn!)).toBeUndefined();
  });
});

describe("E291: an earth bar's thread and ways, taken by hand", () => {
  test("its device's differ: said, and taken", () => {
    const { project } = buildCp01(null);
    const plate = project.pages.find((p) => p.gaItems?.some((i) => i.kind === "earthbar"))!;
    const bar = plate.gaItems!.find((i) => i.kind === "earthbar")!;
    expect(earthBarDiffers(project, bar)).toEqual([]);
    updateProjectDevice(project, bar.device!, { thread: "M8", ways: 12 });
    expect(earthBarDiffers(project, bar).map((x) => x.field)).toEqual(["thread", "ways"]);
    expect(checkProject(project).some((f) => /an earth bar: Thread M5, its device, .*, has M8/.test(f.message))).toBe(true);
    takeEarthBarDevice(project, plate.id, bar.id);
    expect([bar.hole, bar.points]).toEqual(["M8", 12]);
    expect(earthBarDiffers(project, bar)).toEqual([]);
  });
});

describe("E291: the device's fields", () => {
  test("read from a file only as values they can be", () => {
    // *Changeover* went for the positions table (v0.8 E363): a table of digits by commas and semicolons.
    expect(drivenFields({ timing: "off", code: " B ", aux: 0, auxNc: 4, positions: 3, changeover: true, made: "1;2", testPin: "yes", safety: false, rating: "", thread: "M7" })).toEqual({ timing: "off", code: "B", aux: 0, positions: 3, made: "1;2", safety: false });
    const [d] = parseProjectDevices([{ id: "d1", name: "T", kind: "timer", timing: "flash-on", code: "C" }]);
    expect([d!.timing, d!.code]).toEqual(["flash-on", "C"]);
  });
  test("set and cleared in the project; an auxiliary count of 0 kept", () => {
    const { project } = ks();
    const d = addProjectDevice(project, { name: "Iso", maker: "", part: "", kind: "isolator", w: 36, h: 85, d: 0 });
    updateProjectDevice(project, d.id, { aux: 0, auxNc: 1 });
    expect([d.aux, d.auxNc]).toEqual([0, 1]);
    updateProjectDevice(project, d.id, { aux: undefined });
    expect("aux" in d).toBe(false);
  });
  test("the file's format moves on", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(58);
  });
});

describe("E291: the fixtures' devices say what their parts are drawn with", () => {
  test("no part on CP-01, DB-01, CP-02 or BMS-01 differs from its device; KS-01's one is 3P DRAWN", () => {
    for (const b of [buildCp01, buildDb01, buildCp02, buildBms01]) expect(checkProject(b(null).project).filter((f) => / drawn .*, its device, /.test(f.message))).toEqual([]);
    expect(checkProject(ks().project).filter((f) => / drawn .*, its device, /.test(f.message)).length).toBe(1);
  }, 60_000);
  test("filled from their parts: CP-01's breakers have their poles", () => {
    const { project } = buildCp01(null);
    expect(project.devices!.filter((d) => d.kind === "mcb").every((d) => typeof d.poles === "number")).toBe(true);
  });
});

describe("E291: Properties", () => {
  const src = readFileSync(new URL("../web/components/Props.svelte", import.meta.url), "utf8");
  test("a driven setting is greyed at its device's value, a differing one said, and Take the device's offered", () => {
    // Its rows (v0.9 E414, partpage.ts): read only at its device's value, □ its device, a differing one in amber.
    const page = readFileSync(new URL("./partpage.ts", import.meta.url), "utf8");
    expect(page).toContain("const driven = new Map(partDriven(project, el).map((x) => [x.drive.param, x]));");
    expect(page).toContain("shown: `${said(dv.value)} (its device's)`");
    expect(src).toContain("Take the device's");
    expect(src).toContain("return editor.apply((p) => takeDevice(p, pageId, eid));");
  });
});
