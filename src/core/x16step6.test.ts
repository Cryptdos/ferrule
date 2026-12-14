/** v0.8.x16 step 6: a wire to plant that isn't in the panel is a field wire by itself (E353). */
import { describe, expect, test } from "bun:test";
import { setPlantDesign } from "./design";
import { newProject } from "./model";
import { addElement, addPlant, connect, placePlantView, setWireKind } from "./ops";
import { renumber } from "./renumber";
import { isFieldWire, legLabels } from "./wires";

function fan() {
  const p = newProject("E353");
  const pg = p.pages[0]!.id;
  const page = p.pages[0]!;
  const it = addPlant(p, "", "Fan", ["1", "2"], { prefix: "M" });
  const v = placePlantView(p, pg, it.id, [40, 30]);
  const h = addElement(p, pg, "lamp", [42, 14]);
  const a = connect(p, pg, [v.id, "1"], [h.id, "+V"]);
  const b = connect(p, pg, [h.id, "-V"], [v.id, "2"]);
  return { p, pg, page, it, a, b };
}

describe("E353: a wire to plant that isn't in the panel is a field wire by itself", () => {
  test("on a sheet with no boundary: field wires, numbered but not printing it; ticked In the panel, panel wires", () => {
    const { p, page, it, a, b } = fan();
    expect([isFieldWire(page, a), isFieldWire(page, b)]).toEqual([true, true]);
    renumber(p);
    expect(p.conductors.find((c) => c.id === a.conductor)!.number).not.toBe("");
    expect(legLabels(p, page).get(a.id)?.number).toBeUndefined();
    setPlantDesign(p, it.id, { inPanel: true });
    expect([isFieldWire(page, a), isFieldWire(page, b)]).toEqual([false, false]);
    setPlantDesign(p, it.id, { inPanel: false });
    expect(isFieldWire(page, a)).toBe(true);
  });

  test("a Kind set by hand still wins, either way", () => {
    const { p, pg, page, it, a } = fan();
    setWireKind(p, pg, [a.id], { field: false });
    expect(isFieldWire(page, a)).toBe(false);
    setPlantDesign(p, it.id, { inPanel: true });
    setWireKind(p, pg, [a.id], { field: true });
    expect(isFieldWire(page, a)).toBe(true);
  });
});
