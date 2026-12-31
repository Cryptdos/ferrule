import { describe, expect, test } from "bun:test";
import { addDesignPlant, addDesignPoint } from "./design";
import { STAND, editOnDevice, pointTerm, setTerm } from "./devicestand";
import { equipmentRows, layoutOf, reviewSheet, takeSheet, type SheetLine } from "./gridsheet";
import type { ProjectDevice } from "./devices";
import { newProject, type PlantItem, type Project } from "./model";
import { addElement, connect, placePlantView, updatePin, updatePlant } from "./ops";
import { cellOf, setCell, takeKept, type PRow } from "./plantgrid";
import { nameOrNumber, setPointTerms } from "./pointterms";
import { pinWiredAt } from "./modules";
import { parseProject } from "./validate";

const row = (it: PlantItem, point: string): PRow => ({ id: "", plant: it.id, point, first: true });
/** A plant with these points, a contact each unless said. */
function made(points: Record<string, "contact" | "dry-in" | "analogue-in"> = { Running: "contact", Enable: "dry-in" }): { p: Project; it: PlantItem } {
  const p = newProject("t");
  const it = addDesignPlant(p, "");
  updatePlant(p, it.id, { tag: "EF-01" });
  for (const [name, form] of Object.entries(points)) addDesignPoint(p, it.id, { name, form });
  return { p, it: p.plant.find((x) => x.id === it.id)! };
}
const type = (p: Project, it: PlantItem, point: string, line: string) => (setCell(p, row(it, point), "terminals", line), takeKept(p));
const says = (p: Project, it: PlantItem, point: string) => cellOf(p, row(it, point), "terminals").text;
const wrong = (p: Project, it: PlantItem, point: string) => cellOf(p, row(it, point), "terminals").wrong?.says;
/** A box's number and what's marked under it. */
const boxes = (it: PlantItem) => it.terminals.map((t) => [t, it.pins?.[t]?.id ?? ""]);

describe("v0.9 E843: a whole number typed as a terminal is that terminal's number", () => {
  test("two points typed in either order: each box is the number typed, with nothing under it", () => {
    for (const order of [["Running", "Enable"], ["Enable", "Running"]]) {
      const { p, it } = made();
      for (const n of order) type(p, it, n, n === "Running" ? "3=Common 4=NO" : "1=Input 2=Common");
      expect(it.points!.map((q) => [q.name, q.pins])).toEqual([["Running", ["3", "4"]], ["Enable", ["1", "2"]]]);
      expect(boxes(it).map(([, id]) => id)).toEqual(["", "", "", ""]);
      expect([says(p, it, "Running"), says(p, it, "Enable")]).toEqual(["3=Common 4=NO", "1=Input 2=Common"]);
    }
  });
  test("5 6 alone: a plant's numbers can start anywhere, and have gaps", () => {
    const { p, it } = made({ Fault: "contact" });
    type(p, it, "Fault", "5 6");
    expect(boxes(it)).toEqual([["5", ""], ["6", ""]]);
    type(p, it, "Fault", "5 60");
    expect(it.terminals).toEqual(["5", "60"]);
  });
  test("numbers and names on one point: a name's under a box numbered past every number there", () => {
    const { p, it } = made({ Position: "analogue-in", Fault: "contact" });
    type(p, it, "Position", "Y=Signal 2=Return");
    expect(boxes(it)).toEqual([["3", "Y"], ["2", ""]]);
    type(p, it, "Fault", "C NO");
    expect(boxes(it)).toEqual([["3", "Y"], ["2", ""], ["4", "C"], ["5", "NO"]]);
    expect(says(p, it, "Position")).toBe("Y=Signal 2=Return");
  });
  test("written by its number, a terminal that had a name is known by the number, but where another point has it by its name", () => {
    const { p, it } = made({ Power: "analogue-in", Position: "analogue-in" });
    type(p, it, "Power", "G=Signal G0=Return");
    type(p, it, "Position", "Y=Signal 2=Return");
    expect(says(p, it, "Position")).toBe("Y=Signal G0=Return");
    expect(it.points![1]!.pins).toEqual(["3", "2"]);
    type(p, it, "Position", "3=Signal 2=Return");
    expect(says(p, it, "Position")).toBe("3=Signal G0=Return");
    expect(boxes(it)).toEqual([["1", "G"], ["2", "G0"], ["3", ""]]);
  });
  test("one another point has as its common is shared; its NO isn't, and says whose it is", () => {
    const { p, it } = made({ Running: "contact", Fault: "contact" });
    type(p, it, "Running", "1=Common 2=NO");
    type(p, it, "Fault", "1=Common 3=NO");
    expect(it.terminals).toEqual(["1", "2", "3"]);
    expect(it.points!.map((q) => q.pins)).toEqual([["1", "2"], ["1", "3"]]);
    type(p, it, "Fault", "1=Common 2=NO");
    expect(wrong(p, it, "Fault")).toBe("2 is Running's NO");
    expect(it.points!.map((q) => q.pins)).toEqual([["1", "2"], ["1", "3"]]);
    // Running moved off it, it's taken by itself.
    type(p, it, "Running", "1=Common 4=NO");
    expect(wrong(p, it, "Fault")).toBeUndefined();
    expect(it.points!.map((q) => q.pins)).toEqual([["1", "4"], ["1", "2"]]);
    // Nor is its common a NO of this one's.
    type(p, it, "Fault", "9=Common 1=NO");
    expect(wrong(p, it, "Fault")).toBe("1 is Running's Common");
  });

  /** On a sheet, a wire off each terminal named to a terminal of its own: which box each wire's at. */
  function wired(p: Project, it: PlantItem, keys: string[]): () => Record<string, string | undefined> {
    const page = p.pages[0]!;
    const view = placePlantView(p, page.id, it.id, [20, 60]);
    const wires = keys.map((t, i) => connect(p, page.id, [addElement(p, page.id, "terminal", [20 + i * 4, 30]).id, "1"], [view.id, t]).id);
    return () => Object.fromEntries(keys.map((k, i) => [k, page.segments.find((s) => s.id === wires[i])?.to[1]]));
  }
  test("a wired terminal typed over with another number keeps its wire, and so does one named that's given its number", () => {
    const { p, it } = made({ Fault: "contact", Running: "contact" });
    type(p, it, "Fault", "1=Common 2=NO");
    type(p, it, "Running", "C=Common NO=NO");
    const at = wired(p, it, ["1", "2", "3", "4"]);
    type(p, it, "Fault", "11=Common 14=NO");
    type(p, it, "Running", "21=Common 24=NO");
    expect(at()).toEqual({ "1": "11", "2": "14", "3": "21", "4": "24" });
    expect(boxes(it)).toEqual([["11", ""], ["14", ""], ["21", ""], ["24", ""]]);
    expect(parseProject(JSON.parse(JSON.stringify(p))).plant[0]!.terminals).toEqual(["11", "14", "21", "24"]);
  });
  test("two points' numbers changed over, a row at a time as they're pasted: both land, each wire on its own box", () => {
    const { p, it } = made();
    type(p, it, "Running", "3=Common 4=NO");
    type(p, it, "Enable", "1=Input 2=Common");
    const at = wired(p, it, ["1", "2", "3", "4"]);
    setCell(p, row(it, "Running"), "terminals", "1=Common 2=NO");
    expect(wrong(p, it, "Running")).toBe("1 is Enable's Input");
    setCell(p, row(it, "Enable"), "terminals", "3=Input 4=Common");
    takeKept(p);
    expect([wrong(p, it, "Running"), wrong(p, it, "Enable")]).toEqual([undefined, undefined]);
    expect(it.points!.map((q) => [q.name, q.pins, q.roles])).toEqual([
      ["Running", ["1", "2"], { "1": "common", "2": "no" }],
      ["Enable", ["3", "4"], { "3": "input", "4": "common" }],
    ]);
    expect(at()).toEqual({ "1": "1", "2": "2", "3": "3", "4": "4" });
  });

  /** As a file made before this has it: what was typed marked under the box Ferrule numbered. */
  function older(): { p: Project; it: PlantItem } {
    const { p, it } = made();
    for (const [i, id] of ["3", "4", "1", "2"].entries()) {
      it.terminals.push(String(i + 1));
      it.pins = { ...it.pins, [String(i + 1)]: { id } };
    }
    it.points![0]!.pins = ["1", "2"];
    it.points![0]!.roles = { "1": "common", "2": "no" };
    it.points![1]!.pins = ["3", "4"];
    it.points![1]!.roles = { "3": "input", "4": "common" };
    return { p, it };
  }
  test("what's in a file already stays till it's typed again, and then each wire goes with its terminal", () => {
    const { p, it } = older();
    expect([says(p, it, "Running"), says(p, it, "Enable")]).toEqual(["3=Common 4=NO", "1=Input 2=Common"]);
    const at = wired(p, it, ["1", "2", "3", "4"]);
    type(p, it, "Running", "3=Common 4=NO");
    // Running's are boxes 3 and 4 now; Enable's, in the way and marked 1 and 2, are those.
    expect(boxes(it)).toEqual([["3", ""], ["4", ""], ["1", ""], ["2", ""]]);
    expect(it.points!.map((q) => q.pins)).toEqual([["3", "4"], ["1", "2"]]);
    expect(at()).toEqual({ "1": "3", "2": "4", "3": "1", "4": "2" });
    type(p, it, "Enable", "1=Input 2=Common");
    expect(at()).toEqual({ "1": "3", "2": "4", "3": "1", "4": "2" });
  });
  test("read from a file, not typed over, a number isn't given to a terminal that was another", () => {
    const { p, it } = made({ Fault: "contact" });
    setPointTerms(p, it.id, "Fault", [{ id: "1", role: "common" }, { id: "2", role: "no" }]);
    const at = wired(p, it, ["1", "2"]);
    setPointTerms(p, it.id, "Fault", [{ id: "1", role: "common" }, { id: "7", role: "no" }]);
    expect(it.terminals).toEqual(["1", "7"]);
    expect(at()["1"]).toBe("1");
    expect(at()["2"]).not.toBe("7");
  });

  test("a terminal's Name takes a whole number as its number, changing places with one that has it; a name, a port and a module's stay names", () => {
    const { p, it } = made({ Fault: "contact" });
    type(p, it, "Fault", "C=Common NO=NO");
    const at = wired(p, it, ["1", "2"]);
    expect(nameOrNumber(p, it.id, "1", " 11 ")).toBe("11");
    expect(boxes(it)).toEqual([["11", ""], ["2", "NO"]]);
    expect(setTerm(p, "2", "name", "11", it.id)).toBe("11");
    expect(boxes(it)).toEqual([["2", ""], ["11", ""]]);
    expect(at()).toEqual({ "1": "2", "2": "11" });
    expect(setTerm(p, "2", "name", "COM", it.id)).toBe("2");
    expect(boxes(it)).toEqual([["2", "COM"], ["11", ""]]);
    updatePin(p, it.id, "11", { shownAs: "ethernet", id: "LAN" });
    const port = it.terminals.find((t) => t.startsWith("~"))!;
    nameOrNumber(p, it.id, port, "2");
    expect(it.terminals.filter((t) => !t.startsWith("~"))).toEqual(["2"]);
    expect(pinWiredAt(p, it.id, "2")).toBeDefined();
  });
  test("a terminal added to a point's list by its number is that one: free, shared or new, never another's NO", () => {
    const { p, it } = made({ Running: "contact", Fault: "contact" });
    type(p, it, "Running", "1=Common 2=NO");
    expect(pointTerm(p, it.id, "Fault", "1")).toBe("1");
    expect(it.points![1]!.roles).toEqual({ "1": "common" });
    expect(pointTerm(p, it.id, "Fault", "6")).toBe("6");
    expect(it.terminals).toEqual(["1", "2", "6"]);
    expect(() => pointTerm(p, it.id, "Fault", "2")).toThrow("2 is Running's NO");
    expect(() => pointTerm(p, it.id, "Fault", "6")).toThrow("6 is on Fault already");
    updatePlant(p, it.id, { terminals: [...it.terminals, "8"] });
    expect(pointTerm(p, it.id, "Fault", "8")).toBe("8");
    expect(it.terminals).toEqual(["1", "2", "6", "8"]);
  });
  const sheet = (rows: string[][]): SheetLine[] => { const l = layoutOf(rows); if (l.kind !== "grid") throw new Error(l.kind); return l.lines; };
  test("exported and imported: the same where nothing's changed, the same numbers in a new project, and two changed over both land", () => {
    const { p, it } = made();
    type(p, it, "Running", "3=Common 4=NO");
    type(p, it, "Enable", "1=Input COM=Common");
    const rows = equipmentRows(p);
    expect(reviewSheet(p, sheet(rows)).rows.map((r) => r.kind)).toEqual(["same", "same"]);
    const q = newProject("t2");
    const got = reviewSheet(q, sheet(rows));
    expect(got.rows.map((r) => [r.kind, r.bad])).toEqual([["add", undefined], ["add", undefined]]);
    takeSheet(q, got.rows, () => true);
    const theirs = q.plant.find((x) => x.tag === "EF-01")!;
    expect([says(q, theirs, "Running"), says(q, theirs, "Enable")]).toEqual(["3=Common 4=NO", "1=Input COM=Common"]);
    expect(boxes(theirs)).toEqual([["3", ""], ["4", ""], ["1", ""], ["5", "COM"]]);
    // Changed over in the sheet: the review has both as changes, neither flagged, as they're taken.
    const at = rows[0]!.indexOf("Terminals");
    const over = rows.map((r) => r.map((c, i) => (i !== at ? c : c === "3=Common 4=NO" ? "1=Common 5=NO" : c === "1=Input COM=Common" ? "3=Input 4=Common" : c)));
    const review = reviewSheet(p, sheet(over));
    expect(review.rows.map((r) => [r.kind, r.bad])).toEqual([["change", undefined], ["change", undefined]]);
    takeSheet(p, review.rows, () => true);
    takeKept(p);
    expect([says(p, it, "Running"), says(p, it, "Enable")]).toEqual(["1=Common 5=NO", "3=Input 4=Common"]);
  });
  test("on a device too, typed on its point's line or in its list", () => {
    const p = newProject("t");
    const dev: Pick<ProjectDevice, "id" | "name"> & Partial<ProjectDevice> = { id: "d1", name: "Damper actuator", terminals: [], points: [{ name: "Open", form: "contact", pins: [] }] };
    const got = editOnDevice(p, dev, (q) => {
      const it = q.plant.find((x) => x.id === STAND)!;
      setCell(q, row(it, "Open"), "terminals", "31=Common 34=NO");
    });
    expect(got.terminals).toEqual([{ n: "31" }, { n: "34" }]);
    expect(got.points[0]!.pins).toEqual(["31", "34"]);
    const again = editOnDevice(p, { ...dev, ...got }, (q) => void setTerm(q, "34", "name", "32"));
    expect(again.terminals).toEqual([{ n: "31" }, { n: "32" }]);
    expect(again.points[0]!.roles).toEqual({ "31": "common", "32": "no" });
  });
});
