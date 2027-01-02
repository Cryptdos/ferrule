/** v0.8 x2 step 2: E57 (what's confirmed by hand kept as info in Check), E56, E58, E62. */
import { describe, expect, test } from "bun:test";
import { checkProject } from "./checks";
import { addController, addModule } from "./controllers";
import { allocate } from "./design";
import { newProject } from "./model";
import { addElement, addPlant, connect, placePlantView, updateElement } from "./ops";
import { requireSymbol } from "./symbols";
import { moduleOnRail, moduleTitle } from "./modules";
import { refreshConductors } from "./conductors";
import { confirmWiring } from "./wiring";

describe("v0.8 E57: what's confirmed by hand is kept as info in Check, and can be put back", () => {
  /** A flow switch to a DI through a contact, its terminals not saying what they do: it can't be followed (v0.9 E927). */
  function rig() {
    const p = newProject("t");
    const c = addController(p, "Panel controller");
    const di = addModule(p, c.id, { type: "di", channels: 4 });
    const fs = addPlant(p, "FS1", "Flow switch", ["C", "NO"], { points: [{ name: "flow", form: "contact", pins: ["C", "NO"] }] });
    allocate(p, fs.id, "flow", { module: di.id, point: "DI1" });
    const pg = p.pages[0]!.id;
    const mv = placePlantView(p, pg, di.id, [60, 4]);
    const fv = placePlantView(p, pg, fs.id, [20, 70]);
    const wire = (a: [string, string], b: [string, string]) => {
      connect(p, pg, a, b);
      refreshConductors(p);
    };
    const sw = addElement(p, pg, "contact", [40, 40]);
    wire([fv.id, "NO"], [sw.id, "13"]);
    wire([sw.id, "14"], [mv.id, "1"]);
    const review = () => checkProject(p).filter((f) => f.confirm?.plant === fs.id);
    const confirmed = () => checkProject(p).filter((f) => f.unconfirm?.plant === fs.id);
    return { p, fs, fv, pg, wire, review, confirmed };
  }

  test("confirmed: the warning goes and an info line says what was confirmed, with Show and Take it off (Back to review before v0.9 E927)", () => {
    const { p, fs, fv, review, confirmed } = rig();
    expect(review()).toHaveLength(1);
    expect(confirmed()).toHaveLength(0);
    confirmWiring(p, fs.id, "flow");
    expect(review()).toHaveLength(0);
    // One line a confirmation.
    expect(confirmed()).toHaveLength(1);
    const [line] = confirmed();
    expect(line).toMatchObject({ level: "info", unconfirm: { plant: fs.id, point: "flow" }, design: { plant: fs.id, point: "flow" } });
    expect(line!.message).toBe("Flow switch flow (FS1) to slot 1 DI1: confirmed by hand");
    expect(line!.ids).toEqual([fv.id]);
  });

  test("Take it off takes the confirmation off: the warning is back and the info line gone", () => {
    const { p, fs, review, confirmed } = rig();
    confirmWiring(p, fs.id, "flow");
    const c = confirmed()[0]!.unconfirm!;
    confirmWiring(p, c.plant, c.point, false);
    expect(review()).toHaveLength(1);
    expect(confirmed()).toHaveLength(0);
  });

  test("an edit at one end has it judged again by itself, and its info line goes with it", () => {
    const { p, fs, fv, pg, wire, review, confirmed } = rig();
    confirmWiring(p, fs.id, "flow");
    const other = addElement(p, pg, "contact", [130, 40]);
    wire([fv.id, "NO"], [other.id, "13"]);
    expect(review()).toHaveLength(1);
    expect(confirmed()).toHaveLength(0);
  });

});

describe("v0.8 E56: an earth block's Terminals field steps as its strip does, and shows what's stored", () => {
  test("a double strip steps in twos and keeps an even count (9 is stored as 10); a single strip steps by one", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const def = requireSymbol("connector-block").params.find((x) => x.key === "terminals")!;
    const blk = addElement(p, pg, "connector-block", [20, 20], { params: { terminals: 10, strip: "double" } });
    expect(def.step?.(blk)).toBe(2);
    updateElement(p, pg, blk.id, { params: { terminals: 9 } });
    expect(blk.params.terminals).toBe(10);
    updateElement(p, pg, blk.id, { params: { terminals: 8 } });
    expect(blk.params.terminals).toBe(8);
    updateElement(p, pg, blk.id, { params: { strip: "single" } });
    expect(def.step?.(blk)).toBe(1);
    updateElement(p, pg, blk.id, { params: { terminals: 9 } });
    expect(blk.params.terminals).toBe(9);
  });
});

describe("v0.8 E62: To draw says which module", () => {
  test("a module reads its place on the rail, as its title row does: two of a type told apart", () => {
    const p = newProject("t");
    const c = addController(p, "Panel controller");
    const a = addModule(p, c.id, { type: "di", channels: 16 });
    const b = addModule(p, c.id, { type: "di", channels: 16 });
    const [la, lb] = [a, b].map((m) => moduleOnRail(p, m));
    expect(la).toMatch(/^Module \d+$/);
    expect(lb).toMatch(/^Module \d+$/);
    expect(la).not.toBe(lb);
    // The title row reads the same words.
    const v = placePlantView(p, p.pages[0]!.id, b.id, [20, 4]);
    expect(moduleTitle(p, v)).toContain(`${lb} · `);
  });
});
