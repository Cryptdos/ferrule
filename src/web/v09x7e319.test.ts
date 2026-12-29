/** v0.9 E319: Design's pattern as a rule (R54), and a point's IO type in place of its Group and Form. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { addDesignPoint, updateDesignPoint } from "../core/design";
import { IO_KINDS, IO_TYPES, formWorkedOut, ioTypeOf, kindOf, kindSignals } from "../core/iotype";
import { newProject, READ_SIGNALS } from "../core/model";
import { addPlant } from "../core/ops";
import { clearPointStep } from "../core/steps";
import { pointSteps } from "./pointstatus";

const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");

function sensor() {
  const p = newProject("t");
  const it = addPlant(p, "FCU-04-N-02-TT", "Room temperature", ["1", "2"]);
  const pt = addDesignPoint(p, it.id);
  const at = () => it.points!.find((q) => q.name === pt.name)!;
  return { p, it, name: pt.name, at };
}

describe("E319: R54, Design's pattern", () => {
  test("in rules.md under G, P1 to P24 (P24 since v0.9 E469), P9 titled by kind and name", () => {
    const at = rules.indexOf("**R54. Design follows its pattern, P1 to P24**");
    expect(at).toBeGreaterThan(rules.indexOf("## G. The interface"));
    expect(at).toBeLessThan(rules.indexOf("## H. Files"));
    for (let i = 1; i <= 24; i++) expect(rules.includes(`  - **P${i}.**`)).toBe(true);
    expect(rules).toContain("titled with its kind and its name, *Plant: U1-8*, *Point: Run*");
  });
});

describe("E319: IO type, then What kind; the form worked out", () => {
  test("the trade's code and name, a plain line under it", () => {
    expect(IO_TYPES.map((t) => [t.value, t.label, t.plain])).toEqual([
      ["AI", "Analogue input", "gives the controller a measurement"],
      ["DI", "Digital input", "tells the controller on or off"],
      ["DO", "Digital output", "the controller switches it"],
      ["AO", "Analogue output", "the controller drives it"],
      ["PWR", "Power", "power into or out of the plant"],
      ["COMMS", "Comms", "RS-485, Modbus, BACnet and the like"],
    ]);
    expect(IO_KINDS.AI.map((k) => k.label)).toEqual(["Resistance", "Voltage", "Current", "Potentiometer"]);
    expect(IO_KINDS.DI.map((k) => [k.label, k.form])).toEqual([["Volt-free contact", "contact"], ["Voltage", "powered-out"]]);
    expect(IO_KINDS.DO.map((k) => k.form)).toEqual(["dry-in", "powered-in"]);
    expect(IO_KINDS.AO.map((k) => k.label)).toEqual(["Voltage", "Current", "PWM"]);
    expect(IO_KINDS.PWR.map((k) => k.form)).toEqual(["supply-in", "supply-out", "supply-io", "through"]);
    expect(IO_KINDS.COMMS).toEqual([]);
  });

  test("a point's IO type and kind read from what it holds; a resistance's signals are its curves alone", () => {
    expect(ioTypeOf("analogue-out")).toBe("AI");
    expect(ioTypeOf("contact")).toBe("DI");
    expect(ioTypeOf("dry-in")).toBe("DO");
    expect(ioTypeOf("through")).toBe("PWR");
    expect(ioTypeOf("none")).toBeUndefined();
    expect(kindOf({ form: "analogue-out", signal: "10K3A1" })?.value).toBe("resistance");
    expect(kindOf({ form: "analogue-out", signal: "4–20 mA" })?.value).toBe("current");
    expect(kindOf({ form: "analogue-out" })).toBeUndefined();
    expect(kindOf({ form: "powered-out" })?.label).toBe("Voltage");
    const r = kindSignals(IO_KINDS.AI[0], READ_SIGNALS);
    expect(r).toContain("10K3A1");
    expect(r).not.toContain("0–10 V");
    expect(formWorkedOut("analogue-out")).toEqual({ form: "analogue output", side: "AI" });
  });

  test("its steps: IO type and What kind to start; a resistance's Sensor, and no sensor's kind to pick", () => {
    const { p, it, name, at } = sensor();
    expect(pointSteps(p, it, at()).map((s) => [s.key, s.label, s.set])).toEqual([["io", "IO type", false], ["kind", "What kind", false]]);
    updateDesignPoint(p, it.id, name, { form: "analogue-out" });
    expect(pointSteps(p, it, at()).slice(0, 3).map((s) => [s.key, s.set])).toEqual([["io", true], ["kind", false], ["signal", false]]);
    updateDesignPoint(p, it.id, name, { signal: "10K3A1" });
    const s = pointSteps(p, it, at());
    expect(s.map((x) => x.key)).toEqual(["io", "kind", "signal", "goes", "channel", "terms", "sim"]);
    expect(s.find((x) => x.key === "signal")!.label).toBe("Sensor");
    expect(at().sensor).toBe("passive");
  });

  test("a current's sensor still asks how it's powered", () => {
    const { p, it, name, at } = sensor();
    updateDesignPoint(p, it.id, name, { form: "analogue-out" });
    updateDesignPoint(p, it.id, name, { signal: "4–20 mA" });
    expect(pointSteps(p, it, at()).find((x) => x.key === "sensor")).toEqual({ key: "sensor", label: "Powered", set: false });
  });

  test("cleared: its IO type takes its form; an analogue kind its signal, the form kept", () => {
    const { p, it, name, at } = sensor();
    updateDesignPoint(p, it.id, name, { form: "analogue-out" });
    updateDesignPoint(p, it.id, name, { signal: "10K3A1" });
    clearPointStep(p, it.id, name, "kind");
    expect([at().form, at().signal]).toEqual(["analogue-out", undefined]);
    clearPointStep(p, it.id, name, "io");
    expect(at().form).toBe("none");
  });

  test("the fly-out: IO type cards with their badges, a curve searched, the three folded to one line; Group and Form gone", () => {
    const s = src("./components/PointSetUp.svelte");
    expect(s.includes("<TypeBadge type={x.value} /><strong>{x.label}</strong>")).toBe(true);
    expect(s.includes('placeholder="Find a sensor…"')).toBe(true);
    expect(s.includes('...(ioDone ? [{ key: "io", label: "IO type", answer: ioLine, badge: io }] : ioSteps)')).toBe(true);
    expect(s.includes("Its form, worked out:")).toBe(true);
    expect(s.includes('key: "group"')).toBe(false);
    expect(s.includes('key: "form"')).toBe(false);
    expect(src("./components/Steps.svelte").includes("<TypeBadge type={s.badge} />")).toBe(true);
    expect(src("./components/TypeBadge.svelte").includes(".pwr,\n  .comms {")).toBe(true);
  });
});

describe("E319's sweep: R54's P14, a pick made by hand moves a step on, in every set-up drawn as steps", () => {
  const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
  test("a device's, a module's, a channel's, a network's and a rule's picks send themselves up to their step", () => {
    // A part's device's steps went with v0.9 E473 (laid flat at Parts' right, a pick there giving it at once).
    const dev = src("PartDevice.svelte");
    expect(dev).toContain("onclick={() => (kindPick = kd)}");
    expect(dev).toContain("onclick={() => give(c)}");
    const mod = src("ControllerProps.svelte");
    // Two more with a module's Commons step (v0.9 E330).
    expect(mod.match(/picked\(e\)/g)?.length).toBe(8);
    const net = src("NetworkView.svelte");
    expect(net).toContain('import { picked as stepPicked } from "../stepnext";');
    // Two more with equipment's Kind and Device steps (v0.9 E333); two fewer with a setting's picks gone (v0.9 E678).
    expect(net.match(/stepPicked\(e\)/g)?.length).toBe(6);
    // None picked is an answer too since v0.9 E636: any pick of a protocol moves its step on.
    expect(net).toContain("{ protocol: v })), e && stepPicked(e))");
    const rule = src("RuleBuilder.svelte");
    expect(rule.match(/picked\(e\)/g)?.length).toBe(7);
    expect(src("ThingChips.svelte")).toContain("onclick={(e) => onpick(t.ref, e)}");
  });
  test("a device's column chips only narrow (at Parts' right since v0.9 E473)", () => {
    const dev = src("PartDevice.svelte");
    // Each part's narrowing kept by its key since v0.9 E524, every setting a row since v0.9 E526: a chip still only narrows.
    expect(dev).toContain("onclick={() => narrowTo(n.key, v)}>{v}</button>");
    expect(dev).toContain("narrowBy = next;");
  });
});
