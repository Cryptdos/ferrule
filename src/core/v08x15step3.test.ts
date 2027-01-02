/** v0.8.x15 step 3: more short codes and characters (E335). */
import { sheetCount } from "./panel";
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { withElementIndex } from "./elementindex";
import { DRAFTING_CHARACTERS, codeGroups, resolveFields } from "./fields";
import { elementTexts } from "./tags";
import { titleBlock } from "./titleblock";

// Without its network concept (v0.9 E661 to E677): E335 resolves every field one at a time (see v08x8step2a.test.ts).
const ks = () => buildKs01(null, { concept: false });

describe("E335: more short codes", () => {
  test("{sheet} is the sheet it's drawn on; with no sheet it stays as typed", () => {
    const { project: p, sheets } = ks();
    const on27 = sheets.fields.elements.find((e) => e.symbol === "text" && e.label.startsWith("THIS SHEET"))!;
    const on28 = sheets.fields2.elements.find((e) => e.symbol === "text" && e.label.startsWith("THIS SHEET"))!;
    expect(elementTexts(on27, p).label!.split("\n")[0]).toBe(`THIS SHEET: ${sheets.fields.number} OF ${sheetCount(p)}`);
    expect(elementTexts(on28, p).label!.split("\n")[0]).toBe(`THIS SHEET: ${sheets.fields2.number} OF ${sheetCount(p)}`);
    expect(resolveFields("{sheet}", p)).toBe("{sheet}");
    expect(resolveFields("{sheet}", p, { page: { number: 4 } })).toBe("4");
  });
  test("the latest revision's date, by and description", () => {
    const { project: p } = ks();
    p.revisions.push({ rev: "B", date: "13/12/2026", drawnBy: "CD", description: "Fields added", status: "Provisional", clouds: [] });
    expect(resolveFields("{rev} {rev:date} {rev:by} {rev:description}", p)).toBe("B 13/12/2026 CD Fields added");
  });
  test("a plant's places, device, and networks; its places follow a renumber of sheets", () => {
    const { project: p, plant } = ks();
    const gw = plant.mbusGateway!;
    const places = resolveFields(`{plant:${gw.id}.places}`, p);
    // Its tag and its places together (v0.8 E343): *U18-60 (18-60)*.
    expect(places).toMatch(/^\S+ \(\d+-\d+\)$/);
    expect(resolveFields(`{plant:${gw.id}.device}`, p)).toBe("Maker A GW-MB");
    // The networks it's on by name alone: its address on each with it till v0.9 E678 (R58).
    expect(resolveFields(`{plant:${gw.id}.network}`, p)).toBe("LAN through a switch, M-Bus from the gateway");
    // Its sheet moved: the places say where it is now.
    const at = p.pages.findIndex((pg) => pg.elements.some((e) => e.params.plant === gw.id));
    const [pg] = p.pages.splice(at, 1);
    p.pages.unshift(pg!);
    p.pages.forEach((x, i) => (x.number = i + 1));
    expect(resolveFields(`{plant:${gw.id}.places}`, p)).toMatch(/ \(1-\d+\)$/);
  });
  test("a network's line and a supply's conductor; gone, they stay as typed", () => {
    const { project: p } = ks();
    const bus = p.networks!.find((n) => n.name === "Bus with sets")!;
    expect(resolveFields(`{network:${bus.id}}`, p)).toBe("Bus with sets · Modbus RTU");
    const d = p.distributions.find((x) => x.tag !== undefined)!;
    expect(resolveFields(`{supply:${d.id}}`, p)).toMatch(new RegExp(`^${d.name}( · .+)? \\(${d.tag}\\)$`));
    expect(resolveFields("{plant:gone.places} {network:gone} {supply:gone}", p)).toBe("{plant:gone.places} {network:gone} {supply:gone}");
  });
  test("the title block resolves {sheet} in a sheet's title", () => {
    const { project: p } = ks();
    const pg = p.pages[3]!;
    pg.title = "Sheet {sheet}";
    const tb = titleBlock(p, pg);
    expect(JSON.stringify(tb)).toContain('"value":"Sheet 4"');
  });
});

describe("E335: in Characters and fields", () => {
  test("a group a kind (v0.9 E954: its sheets, its panel's data, its parts and its devices as well), each thing with its codes, and each of those says something", () => {
    const { project: p, sheets } = ks();
    const gs = codeGroups(p);
    expect(gs.map((g) => g.group)).toEqual(["Project", "Sheet", "Revision", "Panel data", "Plant", "Parts", "Supplies", "Networks", "Devices"]);
    withElementIndex(p, () => {
      for (const g of gs) for (const t of g.things.slice(0, 40)) for (const c of t.codes) expect([c.code, resolveFields(c.code, p, { page: sheets.fields }) !== c.code]).toEqual([c.code, true]);
    });
    expect(gs[1]!.things[0]).toMatchObject({ name: "This sheet", codes: [{ code: "{sheet}" }] });
    expect(resolveFields("{sheet}", p, { page: sheets.fields })).toBe(String(sheets.fields.number));
    expect(gs.find((g) => g.group === "Plant")!.things.every((t) => t.codes.length === 6)).toBe(true);
  });
  test("the characters gain Δ ≤ ≥ ≈ → × ½", () => {
    const chars = DRAFTING_CHARACTERS.map((c) => c.char).join("");
    for (const c of "Δ≤≥≈→×½") expect(chars).toContain(c);
  });
});
