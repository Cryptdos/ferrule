/** v0.6 step 1: small fixes and wording (design-v0.6.md §4). */
import { describe, expect, test } from "bun:test";
import { DEFAULT_BACKUPS, newProject, PLANT_MARKS } from "./model";
import { parseProject } from "./validate";
import { markPrims, markWidth, requireSymbol } from "./symbols";
import { SUITS } from "./ga";
import { addController, addModule } from "./controllers";
import { checkProject } from "./checks";
import { addPin } from "./ops";
import { addDesignPlant } from "./design";

describe("v0.6 step 1", () => {
  test("E10: ΔP is a mark of its own, two letters in the 4 mm circle", () => {
    expect(PLANT_MARKS.find((m) => m.value === "delta-p")?.label).toBe("ΔP");
    const prims = markPrims("delta-p", 0, 0);
    expect(prims.some((q) => q.t === "circle")).toBe(true);
    expect(prims.some((q) => q.t === "text" && q.text === "ΔP")).toBe(true);
    // The same as Other with two letters: a circle, not a lozenge.
    expect(markWidth("delta-p")).toBe(markWidth("other", "AB"));
    // It's kept through a save.
    const p = newProject("t");
    const item = addDesignPlant(p);
    item.mark = "delta-p";
    expect(parseProject(JSON.parse(JSON.stringify(p))).plant[0]!.mark).toBe("delta-p");
  });

  test("E12: a new project keeps its latest 3 backups, a copy every 30 minutes", () => {
    expect(DEFAULT_BACKUPS).toEqual({ every: 30, keep: 3 });
    expect(newProject("t").backups).toEqual({ every: 30, keep: 3 });
  });

  test("E32: the fuse is called Fuse, in the parts list and the GA's kinds", () => {
    expect(requireSymbol("fuse").name).toBe("Fuse");
    expect(SUITS.find((k) => k.key === "fuse")?.label).toBe("Fuse");
  });

  test("E40: Check says terminals, not pins, and names the Terminals window", () => {
    const p = newProject("t");
    const c = addController(p, "Outstation");
    addModule(p, c.id, { type: "host", pattern: null });
    const msgs = checkProject(p).map((f) => f.message);
    expect(msgs.some((m) => /has no terminals: Generate… or Terminals…$/.test(m))).toBe(true);
    expect(msgs.some((m) => /\bpins?\b/i.test(m))).toBe(false);
  });

  test("E40: refusals about a device's connections say terminal", () => {
    const p = newProject("t");
    const item = addDesignPlant(p);
    addPin(p, item.id, "1");
    expect(() => addPin(p, item.id, "1")).toThrow("There's already a terminal 1");
    expect(() => addPin(p, item.id, " ")).toThrow("A terminal needs a number");
  });
});
