import { describe, expect, test } from "bun:test";
import { addDesignPlant, addDesignPoint } from "./design";
import { onceEach, optionGroups } from "./grid";
import { newProject, PLANT_MARKS } from "./model";
import { optionsOf, rowsOfPlant, setCell, termSetsOf, type PCol } from "./plantgrid";

/** v0.9 E705: a cell's drop-down has each of its choices once. Two that read the same stopped the grid they were opened in. */
describe("v0.9 E705: a cell's choices, each once", () => {
  const valve = () => {
    const p = newProject("T");
    const it = addDesignPlant(p, "");
    setCell(p, rowsOfPlant(it)[0]!, "tag", "CV-01-01");
    for (const [name, type] of [["Command", "AO"], ["Feedback", "AI"]] as const) {
      addDesignPoint(p, it.id, { name });
      for (const [col, v] of [["type", type], ["signal", "Voltage"]] as const) setCell(p, { id: "", plant: it.id, point: name, first: false }, col as PCol, v);
    }
    setCell(p, { id: "", plant: it.id, point: "Command", first: false }, "terminals", "Sig=Signal Ret=Return");
    return { p, it, q: it.points!.find((x) => x.name === "Feedback")! };
  };

  test("a valve's feedback, its command set the usual way: the command's return shared is there, not twice", () => {
    const { p, it, q } = valve();
    const sets = termSetsOf(p, it, q);
    expect(sets.filter((s) => s.text === "Sig=Signal Ret=Return")).toEqual([{ text: "Sig=Signal Ret=Return", says: "Command's Ret, shared" }]);
    expect(new Set(sets.map((s) => s.text)).size).toBe(sets.length);
    // What it says is what picking it does: the one return for both.
    setCell(p, { id: "", plant: it.id, point: "Feedback", first: false }, "terminals", "Sig=Signal Ret=Return");
    const at = (name: string) => it.points!.find((x) => x.name === name)!;
    expect(at("Feedback").pins.filter((t) => at("Command").pins.includes(t)).length).toBe(1);
  });

  test("letters of someone's own that are a mark's too are there once", () => {
    const { p, it } = valve();
    const own = PLANT_MARKS.find((m) => m.value !== "other")!.label;
    Object.assign(it, { mark: "other", markText: own });
    const marks = optionsOf(p, rowsOfPlant(it)[0]!, "mark");
    expect(marks.filter((x) => x === own)).toEqual([own]);
  });

  test("a list of any kind, the first of those alike: two devices of one name, in a cell's list and in a property's", () => {
    const list = [{ value: "a", label: "Fan" }, { value: "b", label: "Pump" }, { value: "a", label: "Fan again" }];
    expect(onceEach(list, (o) => o.value).map((o) => o.label)).toEqual(["Fan", "Pump"]);
    expect(optionGroups(list.map((o) => ({ ...o, group: "Project" })))).toEqual([{ name: "Project", options: [{ value: "a", label: "Fan", group: "Project" }, { value: "b", label: "Pump", group: "Project" }] }]);
    const web = (f: string) => Bun.file(new URL(`../web/components/${f}`, import.meta.url)).text();
    return Promise.all([web("DataGrid.svelte"), web("PropGrid.svelte")]).then(([grid, props]) => {
      expect(grid).toContain("const list = onceEach(got.list, (o) => o.text);");
      expect(props).toContain('"options" in r.editor ? onceEach(r.editor.options, (o) => o.value) : []');
      expect(props).toContain("onceEach(r.editor.from(), (o) => o.value)");
    });
  });
});
