/** v0.9 E301: tags are capitals and hyphens. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { applyImport, readPointsFile } from "./importpoints";
import { newProject, type Project } from "./model";
import { addElement, addGaItem, addPlant, ensurePanel, updateElement, updateGaItem, updatePlant } from "./ops";
import { addNetSet, updateNetSet } from "./runs";
import { capitalTags, capitalTagsSaid, tagForm, tagTyping } from "./tagform";
import { addNetwork } from "./network";

const web = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");

describe("E301: as it's typed", () => {
  test("a letter a capital, a space a hyphen at once; two or more together one; a space at either end dropped", () => {
    expect(tagTyping("fcu 04  n 02 tt")).toBe("FCU-04-N-02-TT");
    expect(tagTyping("fcu ")).toBe("FCU-");
    expect(tagTyping("  fcu")).toBe("FCU");
    expect(tagTyping("ahu - 01")).toBe("AHU-01");
    expect(tagTyping("ahu--01")).toBe("AHU-01");
    expect(tagForm(" fcu 04 n ")).toBe("FCU-04-N");
    expect(tagForm("fcu-04-n-")).toBe("FCU-04-N");
    expect(tagForm("")).toBe("");
  });

  test("the boxes show it as it's typed: the plant's tag, its letters and prefix, a panel item's, a network set's", () => {
    const setUp = web("components/PlantSetUp.svelte");
    // One: the Prefix box went with v0.9 E355.
    expect((setUp.match(/oninput=\{asTag\}/g) ?? []).length).toBe(1);
    expect(setUp.includes("(letters = asTag(e))")).toBe(true);
    // A panel item's tags are rows of the grid (v0.9 E414), its text box taking a tag as every tag box does.
    expect((web("components/GaProps.svelte").match(/kind: "text", placeholder: "e\.g\. (HMI1|PAN1)", tag: true/g) ?? []).length).toBe(2);
    expect(web("components/PropGrid.svelte")).toContain("oninput={e.tag ? asTag : undefined}");
    // A network set's tags are its Properties' *Tags* since v0.9 E652 (the board's), ranges or names between semicolons
    // (v0.9 E671), so not a tag box as typed: each tag the op keeps is made capitals by `tagForm`, as every kept tag is.
    for (const f of ["NetworkView", "NetProps", "NetTopo"]) expect(web(`components/${f}.svelte`)).not.toContain("oninput={asTag}");
    expect(web("tagbox.ts").includes("box.setSelectionRange(caret, caret)")).toBe(true);
  });
});

describe("E301: however it comes in", () => {
  test("a plant's tag and prefix, typed, pasted or over MCP; its description keeps its case", () => {
    const p = newProject("t");
    const a = addPlant(p, "fcu 04 n 01 tt", "Room temperature, level 4");
    expect([a.tag, a.prefix, a.description]).toEqual(["FCU-04-N-01-TT", "FCU", "Room temperature, level 4"]);
    updatePlant(p, a.id, { tag: " ahu  01 sf " });
    expect(a.tag).toBe("AHU-01-SF");
    const b = addPlant(p, "", "Fan", [], { prefix: "sef" });
    expect(b.prefix).toBe("SEF");
    updatePlant(p, b.id, { prefix: "ef x" });
    expect(b.prefix).toBe("EF-X");
    // Two the same once made capitals are refused, as two the same always were.
    expect(() => addPlant(p, "ahu-01-sf", "Another")).toThrow("There's already a plant item AHU-01-SF");
  });

  test("an imported tag is made the same way, and matches the plant it names", () => {
    const p = newProject("t");
    const it = addPlant(p, "FCU-04-N-01-TT", "Room temperature");
    const csv = "System,Tag,Description,Point,Form,Signal,Type\n,fcu 04 n 01 tt,Room temperature,Value,Analogue input,,\n,fcu 04 n 02 tt,Room temperature,Value,Analogue input,,\n";
    const read = readPointsFile(csv);
    expect(read.rows.map((r) => r.tag)).toEqual(["FCU-04-N-01-TT", "FCU-04-N-02-TT"]);
    applyImport(p, read, "add");
    expect(p.plant.map((x) => x.tag)).toEqual(["FCU-04-N-01-TT", "FCU-04-N-02-TT"]);
    expect(it.points?.map((q) => q.name)).toEqual(["Value"]);
  });

  test("a part's tag written over MCP, a panel item's and a network set's", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const el = addElement(p, pg, "lamp", [20, 20]);
    updateElement(p, pg, el.id, { tag: "pl 1" });
    expect(el.tag).toBe("PL-1");
    const net = addNetwork(p, "bus", "Modbus RTU");
    const set = addNetSet(p, net.id, { device: "VAV controller", count: 3, tagFrom: "vav s 001" });
    expect(set.tagFrom).toBe("VAV-S-001");
    updateNetSet(p, net.id, set.id, { tagFrom: "vav n 001" });
    expect(set.tagFrom).toBe("VAV-N-001");
    ensurePanel(p);
    const door = p.pages.find((x) => x.surface && x.ga?.view === "door-front")!;
    const item = addGaItem(p, door.id, { kind: "device", x: 10, y: 10, w: 20, h: 20 });
    updateGaItem(p, door.id, item.id, { tag: "hmi 1" });
    expect(item.tag).toBe("HMI-1");
  });
});

describe("E301: a file whose tags aren't capitals, opened", () => {
  function file(): Project {
    const p = newProject("t");
    const pg = p.pages[0]!;
    for (const t of ["FCU-04-N-01-TT", "FCU-04-N-02-TT"]) addPlant(p, t, "Room temperature");
    // As a file written by hand or over MCP could hold them: lower case, and a space.
    const a = addPlant(p, "FCU-04-N-03-TT", "Room temperature, lower case");
    a.tag = "fcu-04-n-03-tt";
    const b = addPlant(p, "FCU-04-N-04-TT", "Room temperature, spaced");
    b.tag = "fcu 04 n 04 tt";
    // A pair that capitals would make the same: left as they are, and listed.
    const c = addPlant(p, "FCU-01", "Fan coil");
    const d = addPlant(p, "FCU-02", "Fan coil, lower case");
    d.tag = "fcu-01";
    const lamp = addElement(p, pg.id, "lamp", [20, 20], { label: "Fan run" });
    lamp.tag = "pl1";
    lamp.params.locked = true;
    void c;
    return p;
  }

  test("its tags made capitals, said once; a pair that would be the same left and named; labels keep their case", () => {
    const p = file();
    const r = capitalTags(p);
    expect(r.changed).toBe(3);
    expect(r.left).toEqual([["FCU-01", "fcu-01"]]);
    expect(p.plant.map((x) => x.tag)).toEqual(["FCU-04-N-01-TT", "FCU-04-N-02-TT", "FCU-04-N-03-TT", "FCU-04-N-04-TT", "FCU-01", "fcu-01"]);
    const lamp = p.pages[0]!.elements.find((e) => e.symbol === "lamp")!;
    expect([lamp.tag, lamp.label]).toEqual(["PL1", "Fan run"]);
    expect(capitalTagsSaid(r)).toBe("3 tags changed to capitals. Left as they are, as capitals would make them the same: FCU-01 and fcu-01. Put them right");
    expect(capitalTagsSaid({ changed: 14, left: [] })).toBe("14 tags changed to capitals");
    // Opened again, there's nothing more to change.
    expect(capitalTags(p)).toEqual({ changed: 0, left: [["FCU-01", "fcu-01"]] });
  });

  test("a terminal's number in one strip doesn't clash with the same in another", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const x1 = addElement(p, pg, "terminal", [20, 80]);
    const x2 = addElement(p, pg, "terminal", [20, 84], { params: { strip: "X2" } });
    x1.tag = "1-11";
    x2.tag = "1-11";
    expect(capitalTags(p)).toEqual({ changed: 0, left: [] });
  });

  test("on opening, as one undo with one note", () => {
    const editor = web("editor.svelte.ts");
    const at = editor.indexOf("capitalTags(): void {");
    const body = editor.slice(at, editor.indexOf("\n  }\n", at));
    expect(body.includes("this.apply((p) => void (done = capitalTags(p)))")).toBe(true);
    expect(body.includes("this.flash(capitalTagsSaid(done)")).toBe(true);
    expect(web("App.svelte").includes("next.capitalTags();")).toBe(true);
  });
});
