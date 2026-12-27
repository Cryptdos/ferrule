import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { cutoutFields } from "./devices";
import { newProject } from "./model";
import { addProjectDevice, updateProjectDevice } from "./ops";
import { firstFault, readCells, shownFields } from "./valuefields";

// v0.9 E570 (ruled 27 Dec 2026, 07:27): a device's cut-out a value of several, set in E568's Values window: Shape (Round
// or Rectangle), then Diameter, or Width and Height, each in mm and checked; shown joined as now (22.3 round, 92 × 92);
// cells pasted into it filling its fields in order; copied flat (07:25). Found in the sweep for E568: typed as words,
// read with a pattern.
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");

describe("v0.9 E570: a device's cut-out set in the Values window", () => {
  test("read from what's kept: round, a rectangle, or not set; shown joined as it's kept", () => {
    const round = cutoutFields("22.3", true);
    expect(round.values).toMatchObject({ shape: "round", d: "22.3" });
    expect(shownFields(round, round.values).map((f) => f.label)).toEqual(["Shape", "Diameter"]);
    expect(round.join(round.values)).toBe("22.3");
    const rect = cutoutFields("92 x 92", false);
    expect(rect.values).toMatchObject({ shape: "rect", w: "92", h: "92" });
    expect(shownFields(rect, rect.values).map((f) => [f.label, f.unit])).toEqual([["Shape", undefined], ["Width", "mm"], ["Height", "mm"]]);
    expect(rect.join(rect.values)).toBe("92 × 92");
    const none = cutoutFields(undefined, true);
    expect(none.values.shape).toBe("none");
    expect(shownFields(none, none.values).map((f) => f.label)).toEqual(["Shape"]);
    expect(none.join(none.values)).toBe("");
    expect(none.title).toBe("Door cut-out");
    expect(cutoutFields(undefined, false).title).toBe("Cut-out");
  });

  test("each box checked as it's typed", () => {
    const vf = cutoutFields("92 x 92", false);
    expect(firstFault(vf, { shape: "rect", w: "92", h: "" })).toBe("Height: give it a figure");
    expect(firstFault(vf, { shape: "round", d: "0", w: "", h: "" })).toBe("Diameter: a figure over 0, in mm");
    expect(firstFault(vf, { shape: "none", d: "", w: "", h: "" })).toBe("");
  });

  test("cells pasted fill its fields in order: Round and a diameter, Rectangle and two figures; two figures a rectangle, one a round one", () => {
    const vf = cutoutFields(undefined, true);
    expect(readCells(vf, ["Round", "22.3"])).toEqual({ shape: "round", d: "22.3", w: "", h: "" });
    expect(readCells(vf, ["Rectangle", "92", "68 mm"])).toEqual({ shape: "rect", d: "", w: "92", h: "68" });
    expect(readCells(vf, ["92", "92"])).toEqual({ shape: "rect", d: "", w: "92", h: "92" });
    expect(readCells(vf, ["30.5"])).toEqual({ shape: "round", d: "30.5", w: "", h: "" });
    expect(readCells(vf, ["92 x 92"])).toMatch(/^Door cut-out takes a shape and its sizes/);
    expect(readCells(vf, ["Round", "0"])).toBe("Not pasted into Door cut-out: Diameter: a figure over 0, in mm");
  });

  test("saved as it's kept: its words joined, a rectangle's with ×; cleared, each one's own", () => {
    const p = newProject("t");
    const d = addProjectDevice(p, { name: "Lamp", kind: "lamp", w: 30, h: 30 } as never);
    const vf = cutoutFields(undefined, true);
    updateProjectDevice(p, d.id, { cutout: vf.join({ shape: "rect", d: "", w: "92", h: "92" }) });
    expect(p.devices!.find((x) => x.id === d.id)!.cutout).toBe("92 × 92");
    updateProjectDevice(p, d.id, { cutout: vf.join({ shape: "none", d: "", w: "", h: "" }) });
    expect(p.devices!.find((x) => x.id === d.id)!.cutout).toBeUndefined();
  });

  test("Devices: both cut-out rows its Values window's; the property grid opens it, saving as the row's change", () => {
    const dp = web("DeviceProps.svelte");
    expect(dp).toContain('editor: { kind: "fields", fields: dc, placeholder: "Not set: each one\'s own" }');
    expect(dp).toContain('editor: { kind: "fields", fields: oc, placeholder: "Not set" }');
    const pg = web("PropGrid.svelte");
    expect(pg).toContain('{:else if e.kind === "fields"}');
    expect(pg).toContain("save: f.save ?? ((v) => onchange(r.id, f.join(v)))");
    expect(pg).toContain('const valuesWindow = () => import("./ValuesWindow.svelte");');
  });
});
