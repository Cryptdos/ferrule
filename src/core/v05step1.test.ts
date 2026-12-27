/** v0.5 step 1: small fixes (design-v0.5.md §4). */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement, setFlip } from "./ops";
import { addDesignPlant, duplicatePlant, insertDesignTemplate, designTemplateOf } from "./design";
import { localGeometry, poleMates, requireSymbol } from "./symbols";

const sheet = () => {
  const p = newProject("t");
  return { p, pg: p.pages[0]!.id };
};

describe("v0.5 step 1", () => {
  test("A13: the lamp test setting names its terminal LT", () => {
    expect(requireSymbol("lamp").params.find((x) => x.key === "testPin")!.label).toBe("Test terminal (T)"); // v0.9 E494: it read Lamp test terminal (T)
  });

  test("A25: a push button carries colour through every pole, NO or NC", () => {
    const { p, pg } = sheet();
    const s = addElement(p, pg, "pushbutton", [10, 10], { params: { poles: 4, pole1: "nc", pole2: "no", pole3: "no", pole4: "nc" } });
    expect(poleMates(s, "11")).toEqual(["12"]);
    expect(poleMates(s, "24")).toEqual(["23"]);
    expect(poleMates(s, "33")).toEqual(["34"]);
    expect(poleMates(s, "42")).toEqual(["41"]);
    // Numbers a pole doesn't have carry nothing.
    expect(poleMates(s, "13")).toEqual([]);
  });

  test("A40, v0.6 E5: flipped, only the symbol turns over; the tag and label stay exactly where they were", () => {
    const { p, pg } = sheet();
    // A selector no longer flips (v0.8 E363: no changeover poles); a changeover contact does.
    for (const [sym, params] of [["contact", { contact: "co" }]] as const) {
      const el = addElement(p, pg, sym, [20, 20], { label: "RUN", params });
      const at = (role: string) => {
        const g = localGeometry(el, { tag: "K1", label: "RUN" });
        const t = g.prims.find((q) => q.t === "text" && q.role === role);
        return t && t.t === "text" ? t.at[1] : NaN;
      };
      const [tag, label] = [at("tag"), at("label")];
      expect(tag).toBeLessThan(label);
      setFlip(p, pg, [el.id], true);
      expect(at("tag")).toBe(tag);
      expect(at("label")).toBe(label);
    }
  });

  // A74 is turned round by v0.9 E296: a copy's description is worked out from its tag where a pattern knows its shape,
  // else kept as typed (SF1 has no unit number to follow, so its copies keep it).
  test("A74 as v0.9 E296 has it: copies from Duplicate ×n keep a description that doesn't follow a tag; a template keeps its own", () => {
    const p = newProject("d");
    const a = addDesignPlant(p);
    Object.assign(a, { tag: "SF1", description: "Supply fan 1" });
    const r = duplicatePlant(p, [a.id], 3, 1);
    expect(r.plant.map((x) => x.description)).toEqual(["Supply fan 1", "Supply fan 1", "Supply fan 1"]);
    expect(a.description).toBe("Supply fan 1");
    const t = designTemplateOf(p, [a.id], "Fan");
    const ins = insertDesignTemplate(p, t);
    expect(ins.plant[0]!.description).toBe("Supply fan 1");
  });
});
