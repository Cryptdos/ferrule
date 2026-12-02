/** v0.8 x2 step 2: E57 (what's confirmed by hand kept as info in Check), E56, E58, E62. */
import { describe, expect, test } from "bun:test";
import { checkProject } from "./checks";
import { addController, addModule } from "./controllers";
import { allocate } from "./design";
import { newProject } from "./model";
import { addElement, addPlant, connect, placePlantView } from "./ops";
import { refreshConductors } from "./conductors";
import { confirmWiring } from "./wiring";

describe("v0.8 E57: what's confirmed by hand is kept as info in Check, and can be put back", () => {
  /** A flow switch to a DI through a contact: to review. */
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

  test("confirmed: the warning goes and an info line says what was confirmed, with Show and Back to review", () => {
    const { p, fs, fv, review, confirmed } = rig();
    expect(review()).toHaveLength(1);
    expect(confirmed()).toHaveLength(0);
    confirmWiring(p, fs.id, "flow");
    expect(review()).toHaveLength(0);
    // One line a confirmation.
    expect(confirmed()).toHaveLength(1);
    const [line] = confirmed();
    expect(line).toMatchObject({ level: "info", unconfirm: { plant: fs.id, point: "flow" }, design: { plant: fs.id, point: "flow" } });
    expect(line!.message).toBe("Flow switch flow (FS1) to A?:DI1: confirmed by hand");
    expect(line!.ids).toEqual([fv.id]);
  });

  test("Back to review takes the confirmation off: the warning is back and the info line gone", () => {
    const { p, fs, review, confirmed } = rig();
    confirmWiring(p, fs.id, "flow");
    const c = confirmed()[0]!.unconfirm!;
    confirmWiring(p, c.plant, c.point, false);
    expect(review()).toHaveLength(1);
    expect(confirmed()).toHaveLength(0);
  });

  test("an edit at one end puts it back to review by itself, and its info line goes with it", () => {
    const { p, fs, fv, pg, wire, review, confirmed } = rig();
    confirmWiring(p, fs.id, "flow");
    const other = addElement(p, pg, "contact", [130, 40]);
    wire([fv.id, "NO"], [other.id, "13"]);
    expect(review()).toHaveLength(1);
    expect(confirmed()).toHaveLength(0);
  });

});
