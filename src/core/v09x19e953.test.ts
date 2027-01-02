import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { codeGroups, inCapitals, resolveFields } from "./fields";
import { newProject } from "./model";
import { addElement, addSupply, setWireRow, updateDistribution, updateSupply } from "./ops";
import { importTemplate, saveSheetTemplate, stampTemplate } from "./templates";
import { colourWords } from "./wirecolours";

/**
 * v0.9 E953 (2 Jan 2027, 07:10): "this plate should be made up manually? This shouldn't be an automation. … The user can enter
 * something like {supply:d_kjdl3xw} to fill in the colour etc."
 */
const panel = () => {
  const p = newProject("t");
  const s = addSupply(p, { name: "UPS", voltage: 230, system: "1ph", conductors: [{ name: "UL", colour: "Og" }, { name: "UN", colour: "BuWh" }] });
  const [ul, un] = p.distributions.filter((d) => d.supply === s.id);
  updateDistribution(p, ul!.id, { size: "2.5", tag: 12 });
  return { p, s, ul: ul!, un: un!, say: (t: string) => resolveFields(t, p) };
};

describe("v0.9 E953: a supply's colour, and the rest of it, as a short code", () => {
  test("its colour, in the case the code's in; its size, its voltage, its number, its name and its supply's", () => {
    const { ul, un, say } = panel();
    expect(say(`{supply:${ul.id}.colour} {supply:${ul.id}.Colour} {supply:${ul.id}.COLOUR}`)).toBe("orange Orange ORANGE");
    expect(say(`{supply:${un.id}.COLOUR} WIRES`)).toBe("BLUE AND WHITE WIRES");
    expect(["size", "voltage", "number", "name", "supply", "SIZE", "SUPPLY"].map((k) => say(`{supply:${ul.id}.${k}}`))).toEqual(["2.5mm²", "230 V AC", "12", "UL", "UPS", "2.5mm²", "UPS"]);
    // All of it, as it was before.
    expect(say(`{supply:${ul.id}}`)).toBe("UL · 230 V AC (12)");
    expect([colourWords("GnYe"), colourWords("Rd"), colourWords(undefined)]).toEqual(["green and yellow", "red", ""]);
  });
  test("by its name as Supplies has it, typed by hand; one that's gone, or asks for what there isn't, stays as typed", () => {
    const { p, s, ul, say } = panel();
    expect([say("{supply:UPS UL.colour}"), say("{supply:ups ul.colour}"), say("{supply:UL.colour}")]).toEqual(["orange", "orange", "orange"]);
    for (const t of ["{supply:gone.colour}", "{supply:UPS UL.weight}", "{supply}", "{supply:}", "{colour:UL}"]) expect(say(t)).toBe(t);
    // Two called UL: which one isn't said.
    addSupply(p, { name: "Second", voltage: 230, system: "1ph", conductors: [{ name: "UL" }, { name: "N" }] });
    expect(say("{supply:UL.colour}")).toBe("{supply:UL.colour}");
    // By its id it follows a rename, and its colour.
    updateSupply(p, s.id, { name: "Battery" });
    updateDistribution(p, ul.id, { name: "BL", colour: "Vt" });
    expect(say(`{supply:${ul.id}.supply} {supply:${ul.id}.name} {supply:${ul.id}.colour}`)).toBe("Battery BL violet");
  });
  test("Supplies' built-in rows by theirs: the plate over the isolator, and CP-02's note, say what they're coloured", () => {
    const { p, say } = panel();
    setWireRow(p, "external-elv", { colour: "Vt", size: "0.75" });
    expect([say("{supply:external-elv.colour}"), say("{supply:External ELV.Colour}"), say("{supply:external-elv.size}"), say("{supply:external-lv.colour}")]).toEqual(["violet", "Violet", "0.75mm²", ""]);
    setWireRow(p, "external-elv", { colour: "Gy" });
    expect(say("{supply:external-elv.COLOUR} WIRES")).toBe("GREY WIRES");
    for (const built of [buildCp01(null).project, buildCp02(null).project]) {
      const plate = built.pages.flatMap((pg) => pg.gaItems ?? []).find((it) => /STAY LIVE/.test(it.text ?? ""))!;
      expect(resolveFields(plate.text!, built)).toStartWith("ORANGE AND VIOLET WIRES\n");
      setWireRow(built, "external-elv", { colour: "Tq" });
      expect(resolveFields(plate.text!, built)).toStartWith("ORANGE AND TURQUOISE WIRES\n");
    }
  });
  test("offered with what each gives now, folded by its conductor; any other kind's in capitals as well", () => {
    const { p, ul, say } = panel();
    const its = codeGroups(p).find((g) => g.group === "Supplies")!.things.find((t) => t.name === "UPS UL")!;
    expect(its.codes.map((c) => [c.name, say(c.code)])).toEqual([["All of it", "UL · 230 V AC (12)"], ["Colour", "orange"], ["Size", "2.5mm²"], ["Voltage", "230 V AC"], ["Wire number", "12"], ["Name", "UL"], ["Supply", "UPS"]]);
    expect([its.colour, its.codes[1]!.code]).toEqual(["Og", `{supply:${ul.id}.colour}`]);
    expect([its.codes[1]!.code, its.codes[0]!.code, "{project:title}", "{sheet}", "{rev:date}"].map(inCapitals)).toEqual([`{supply:${ul.id}.COLOUR}`, `{supply:${ul.id}}`, "{project:TITLE}", "{sheet}", "{rev:date}"]);
    p.project.title = "Plant room";
    p.project.drawingNo = "E-101a";
    expect([say("{project:title}"), say("{project:TITLE}"), say("{project:drawingNo}"), say("{project:DRAWINGNO}")]).toEqual(["Plant room", "PLANT ROOM", "E-101a", "E-101A"]);
  });
  test("a template takes the supply its words are of with it, and says the one it lands on", () => {
    const { p, ul } = panel();
    addElement(p, p.pages[0]!.id, "text", [10, 10], { label: `{supply:${ul.id}.Colour} WIRES` });
    const t = saveSheetTemplate(p, p.pages[0]!.id, "Note");
    expect(t.supplies?.map((x) => x.name)).toEqual(["UPS"]);
    // Into a job with a UPS of its own, in another colour: that one's.
    const q = newProject("q");
    addSupply(q, { name: "UPS", voltage: 230, system: "1ph", conductors: [{ name: "UPS L", colour: "Rd" }, { name: "UPS N" }] });
    const made = stampTemplate(q, importTemplate(q, t).id).page.elements[0]!;
    expect(resolveFields(made.label, q)).toBe("Red WIRES");
  });
});
