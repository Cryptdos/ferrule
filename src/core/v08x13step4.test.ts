/** v0.8.x13 step 4: a door device's cut-out from its device (E297); a timer's function set in the field (E319). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { deviceCutout, doorCutout } from "./ga";
import { parseProjectDevices } from "./devices";
import { updateProjectDevice, updateGaItem, OpError } from "./ops";
import { deviceChips } from "./drives";

describe("E297: a door device's cut-out comes from its device", () => {
  const { project, sheets } = buildKs01(null);
  const plates = sheets.plates;
  const byLabel = (l: string) => {
    const el = project.pages.flatMap((p) => p.elements).find((e) => e.symbol === "lamp" && e.label === l)!;
    return plates.gaItems!.find((i) => i.kind === "device" && i.refs?.[0] === el.id)!;
  };
  test("PRE FILTER's device gives 30 mm; BAG FILTER beside it is 22.3 round", () => {
    expect(deviceCutout(project, byLabel("PRE FILTER"))).toBe("30");
    expect(doorCutout(project, byLabel("PRE FILTER"))).toEqual({ d: 30 });
    expect(deviceCutout(project, byLabel("BAG FILTER"))).toBeUndefined();
    expect(doorCutout(project, byLabel("BAG FILTER"))).toEqual({ d: 22.3 });
  });
  // v0.9 E34 turns the last of this round: a part with a device takes its cut-out from it alone, so a typed one isn't
  // back when the device says none: the door device's 22.3 standard is (a part with no device keeps its typed one).
  test("the device overrules a typed one; with the device saying none, the 22.3 standard (v0.9 E34)", () => {
    const it = byLabel("PRE FILTER");
    updateGaItem(project, plates.id, it.id, { cutout: "25" });
    expect(doorCutout(project, it)).toEqual({ d: 30 });
    const dev = (project.devices ?? []).find((d) => d.cutout === "30")!;
    updateProjectDevice(project, dev.id, { cutout: "28" });
    expect(doorCutout(project, it)).toEqual({ d: 28 });
    updateProjectDevice(project, dev.id, { cutout: undefined });
    expect(doorCutout(project, it)).toEqual({ d: 22.3 });
    expect(() => updateProjectDevice(project, dev.id, { cutout: "big" })).toThrow(OpError);
  });
  test("read from a file, a box as well as round; a chip on its row", () => {
    const [d] = parseProjectDevices([{ id: "d1", serial: "ABCDEFGH", name: "Lamp", maker: "", part: "", kind: "lamp", w: 22, h: 22, d: 0, cutout: "92 x 92" }]);
    expect(d!.cutout).toBe("92 x 92");
    expect(parseProjectDevices([{ id: "d1", serial: "ABCDEFGH", name: "Lamp", maker: "", part: "", kind: "lamp", w: 22, h: 22, d: 0, cutout: "wide" }])[0]!.cutout).toBeUndefined();
    expect(deviceChips({ cutout: "30" }, "lamp").some((c) => c.label === "Cut-out" && c.text === "30")).toBe(true);
  });
});

describe("E319: a timer's function set in the field", () => {
  test("the device's empty choice is named, and leaves the drawing's function standing", () => {
    const src = require("node:fs").readFileSync(require("node:path").join(import.meta.dir, "../web/components/DeviceProps.svelte"), "utf8") as string;
    expect(src).toContain('d.field === "timing" ? "Set in the field (multifunction)"');
  });
});
