import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { addSupply, conductorsOf } from "../core/ops";
import { newProject, toNeutral, VOLTAGES_OFFERED } from "../core/model";

const src = readFileSync(new URL("./components/SuppliesDialog.svelte", import.meta.url), "utf8");
const style = src.slice(src.indexOf("<style>"));

describe("v0.8 E350: the Supplies window as a list and a page", () => {
  test("a list: Built in, the Earth with a lock, then the supplies with their colours' dots", () => {
    expect(src).toContain('<div class="ghead">Built in</div>');
    expect(src).toContain('title="Built in: nothing to set up"');
    expect(src).toContain("Supplies · {editor.project.supplies.length}");
    // Its lines under its name since v0.9 E417, each its swatch, its name and its number, where they were dots.
    expect(src).toMatch(/linesOf\(s\.id\) as d, i \(d\.id\)}.*<Swatch code=\{d\.colour\}/);
    expect(src).toContain(">+ New supply</button>");
  });
  test("a page: its head line, Set up inline, ··· Delete supply, Conductors as a card with its ?", () => {
    expect(src).toContain("{headLine(s)}");
    expect(src).toContain('<Icon name="setup" />');
    expect(src).toContain(">Delete supply</button");
    expect(src).toContain("<strong>Conductors</strong>");
    expect(src).toContain('class="pt-q"');
    expect(src).not.toContain("<p class=\"hint\">Each supply is one voltage system");
  });
  test("the table's columns are fixed, the ✕ its own column, the pill its own row", () => {
    expect(style).toContain("table-layout: fixed");
    for (const c of ["c-role", "c-name", "c-tag", "c-mark", "c-colour", "c-size", "c-sheets", "c-del"]) expect(src).toContain(`<col class="${c}" />`);
    expect(src).toContain('<tr class="by">');
    expect(src).toMatch(/class="pt-pill" class:warn=\{t\.warn\} class:good=/);
  });
  test("New supply is a short form: name, system and voltage chips with Other…, then Add and Cancel", () => {
    const form = src.slice(src.indexOf('<form class="newcard"'), src.indexOf("</form>"));
    expect(form).toContain("SUPPLY_SYSTEMS as sys");
    expect(form).toContain("VOLTAGES_OFFERED[system] as v");
    expect(form).toContain(">Other…</button>");
    expect(form).toContain(">Cancel</button>");
    expect(form).toContain(">Add</button>");
    expect(form).toContain("Comes with");
    expect(form).not.toContain("Steps");
  });
  test("Add picks the new supply", () => {
    expect(src).toMatch(/id = addSupply\(p, s\)\.id/);
    expect(src).toContain("picked = id;");
  });
  test("the voltages offered and the volts to neutral its head says", () => {
    expect(VOLTAGES_OFFERED["1ph"]).toContain(230);
    expect(toNeutral(400)).toBe(230);
    const p = newProject("t");
    const s = addSupply(p, { name: "Sockets", voltage: 230, system: "1ph" });
    expect(conductorsOf(p, s.id).map((d) => d.tag)).toEqual([1, 2]);
  });
  test("its colours are the palette's", () => {
    expect(style).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
});
