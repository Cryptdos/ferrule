/**
 * v0.9 E860: a link arrow with nothing typed on it says what its wire lands on at its other end, as it's printed there, then
 * where. A label typed is used in its place, and clearing it goes back.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { addController } from "./controllers";
import { arrowSaid, wiredTo } from "./linksaid";
import type { Element, Project } from "./model";
import { deleteSegments, moveElements, updateElement } from "./ops";
import { renumber } from "./renumber";
import { arrowOnEnd, localGeometry } from "./symbols";
import { setColumn, tableCell } from "./tablegrid";
import { elementTexts } from "./tags";
import { linkPlace, partnerOf } from "./xref";

const sheetOf = (p: Project, el: Element) => p.pages.find((pg) => pg.elements.includes(el))!;
/** An arrow's line as it's printed: what it says, and where. */
const printed = (p: Project, el: Element) => localGeometry(el, elementTexts(el, p)).prims.flatMap((t) => (t.t === "text" && t.text ? [t.text] : [])).join(" ");
const arrows = (p: Project, n: number) => p.pages[n - 1]!.elements.filter((e) => e.symbol === "link").sort((a, b) => a.pos[0] - b.pos[0] || a.pos[1] - b.pos[1]);
const label = (p: Project, el: Element, text: string, params: Element["params"] = {}) => updateElement(p, sheetOf(p, el).id, el.id, { label: text, params });

describe("v0.9 E860: what a link arrow says with nothing typed on it", () => {
  test("a module by its number and channel, a part by its tag and terminal: CP-02's heat pump 1 and its output", () => {
    const { project: p } = buildCp02(null);
    expect(arrows(p, 7).map((e) => elementTexts(e, p).label)).toEqual(["Module 9 DO1", "Module 9 DO1"]);
    expect(arrows(p, 28).slice(0, 2).map((e) => printed(p, e))).toEqual(["S7-19 24 (7-17)", "R7-18 A1 (7-14)"]);
    // Plant by its tag and point, read through the boundary terminal to what it serves; and the module's channel the other way.
    expect(arrows(p, 20).map((e) => printed(p, e))).toEqual(["UPS-01 FAULT (14-14)"]);
    expect(arrows(p, 14).map((e) => printed(p, e))).toEqual(["Module 5 DI4 (20-16)"]);
  });

  test("a bus's core and a supply's by name, as each has an arrow of its own; a rail by its supply; a common by its own", () => {
    const { project: p } = buildCp01(null);
    expect(arrows(p, 23).slice(0, 3).map((e) => elementTexts(e, p).label)).toEqual(["AHU-01-SF MODBUS D+", "AHU-01-SF MODBUS D-", "AHU-01-SF MODBUS 0V"]);
    expect(arrows(p, 8).map((e) => elementTexts(e, p).label)).toEqual(["0V 4", "24DC 3"]);
    expect(arrows(p, 9).map((e) => elementTexts(e, p).label)).toEqual(["PSU-01 24V OUT -", "F8-46 2"]);
    // A terminal nothing in the field is past but a network's block: by its strip and number.
    expect(elementTexts(arrows(p, 23).at(-1)!, p).label).toBe("X4 25-25");
    const { project: b } = buildBms01(null);
    expect(arrows(b, 3).slice(0, 4).map((e) => elementTexts(e, b).label)).toEqual(["Module 3 DI1", "Module 3 C", "Module 3 DI2", "Module 3 C"]);
  });

  test("an earth; a wire teed to two, the nearer and one more; plant's point whichever of its cores", () => {
    const { project: p, parts, plant } = buildKs01(null);
    const says = (k: string) => arrowSaid(p, parts[k]!)?.text;
    const lamp = (of: string) => elementTexts(p.pages.flatMap((x) => x.elements).find((e) => e.symbol === "lamp" && e.label === of)!, p).tag;
    expect(says("arrowTeed")).toBe(`${lamp("ONE")} S +1`);
    expect(says("arrowRun")).toBe(`${plant.arrowed!.tag} RUN`);
    expect(says("arrowLamp")).toBe(`${plant.arrowed!.tag} RUN`);
    expect(says("arrowEarth")).toBe(`${plant.arrowed!.tag} E`);
    expect(arrowSaid(p, partnerOf(p, parts.arrowEarth!)!.el)).toEqual({ text: "Earth", from: "wire" });
  });

  test("not linked, or its partner with no wire: its own place, as before; struck through where it isn't linked", () => {
    const { project: p, parts } = buildKs01(null);
    const lone = parts.arrowLone!;
    expect(arrowSaid(p, lone)).toBeNull();
    expect(printed(p, lone)).toBe(linkPlace(sheetOf(p, lone), lone));
    // Its partner's wire gone, there's nothing to say: the two places, as they were.
    const el = parts.arrowRail!;
    const far = partnerOf(p, el)!;
    deleteSegments(p, far.page.id, far.page.segments.filter((s) => [s.from[0], s.to[0]].includes(far.el.id)).map((s) => s.id));
    expect(arrowSaid(p, el)).toBeNull();
    expect(printed(p, el)).toBe(`${linkPlace(sheetOf(p, el), el)} (${linkPlace(far.page, far.el)})`);
  });

  test("with more than one controller, the controller's name first", () => {
    const { project: p } = buildCp02(null);
    const el = arrows(p, 7)[0]!;
    expect(elementTexts(el, p).label).toBe("Module 9 DO1");
    addController(p, "Roof controller");
    expect(elementTexts(arrows(p, 7)[0]!, p).label).toMatch(/^\S.* Module 9 DO1$/);
  });

  test("a relay renumbered, its arrow follows", () => {
    const { project: p, parts } = buildKs01(null);
    const el = parts.arrowPart!;
    expect(arrowSaid(p, el)!.text).toBe("R47-10 A1");
    const coil = partnerOf(p, el)!.page.elements.find((e) => e.symbol === "coil")!;
    moveElements(p, sheetOf(p, coil).id, [coil.id], [4, 0]);
    renumber(p);
    expect(arrowSaid(p, el)!.text).toBe(`${coil.tag} A1`);
    expect(coil.tag).not.toBe("R47-10");
  });

  test("typed, what's typed; cleared, back to its wire's; a linked destination its source's, unless it's told not to", () => {
    const { project: p, parts } = buildKs01(null);
    const [src, dst] = [parts.arrowPart!, parts.arrowCoil!];
    label(p, src, "TO RELAY");
    expect([arrowSaid(p, src), elementTexts(src, p).label]).toEqual([null, "TO RELAY"]);
    expect(arrowSaid(p, dst)).toEqual({ text: "TO RELAY", from: "source" });
    // Its own typed, and told not to follow its source.
    label(p, dst, "FROM BUTTON", { sameLabel: false });
    expect(elementTexts(dst, p).label).toBe("FROM BUTTON");
    label(p, dst, "");
    expect(arrowSaid(p, dst)).toEqual({ text: `${elementTexts(sheetOf(p, src).elements.find((e) => e.symbol === "pushbutton" && e.label === "RUN")!, p).tag} 14`, from: "wire" });
    label(p, src, "");
    label(p, dst, "", { sameLabel: true });
    expect(arrowSaid(p, src)).toEqual({ text: "R47-10 A1", from: "wire" });
    expect(arrowSaid(p, dst)!.from).toBe("wire");
  });

  test("on the examples nothing's typed, and every linked arrow says something of its own; BMS-01's the same", () => {
    for (const [name, p] of [["CP-01", buildCp01(null).project], ["CP-02", buildCp02(null).project], ["BMS-01", buildBms01(null).project]] as const) {
      const all = p.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "link"));
      expect([name, all.length > 30]).toEqual([name, true]);
      expect(all.filter((e) => e.label)).toEqual([]);
      expect(all.filter((e) => e.links.length && arrowSaid(p, e)?.from !== "wire")).toEqual([]);
    }
  });

  test("CP-02's outputs' rows are on end, clear of one another; level, 3 units apart, they ran together", () => {
    const { project: p } = buildCp02(null);
    const over = (n: number) => checkProject(p).filter((f) => f.pageId === p.pages[n - 1]!.id && /Link end's label overlaps/.test(f.message)).length;
    for (const n of [28, 30]) {
      const pg = p.pages[n - 1]!;
      const row = pg.elements.filter((e) => e.symbol === "link");
      expect([n, row.length]).toEqual([n, n === 28 ? 6 : 12]);
      expect(row.every((e) => arrowOnEnd(e))).toBe(true);
      expect(over(n)).toBe(0);
      for (const e of row) updateElement(p, pg.id, e.id, { params: { ptext: "" } });
      expect(over(n)).toBeGreaterThan(0);
    }
  });

  test("Table's label column, Claude's tools and Properties' empty box say it too, as not its own", () => {
    const { project: p, parts } = buildKs01(null);
    const t = { kind: "el" as const, page: sheetOf(p, parts.arrowPart!), el: parts.arrowPart! };
    expect(tableCell(p, t, "label")).toMatchObject({ text: "R47-10 A1", value: "", faint: true });
    setColumn(p, [t], "label", "TO RELAY");
    expect(tableCell(p, t, "label")).toMatchObject({ text: "TO RELAY", value: "TO RELAY" });
    expect(tableCell(p, t, "label").faint).toBeUndefined();
    const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
    expect(src("../server/mcp-tools.ts")).toContain("label: arrowSaid(p, el)?.text || resolveFields(el.label, p) || undefined");
    expect(src("../web/components/Props.svelte")).toContain("return says ? `from its ${says.from}: ${says.text}`");
    // *Continues at* names an arrow with none by what its own wire comes to.
    expect(wiredTo(p, { page: t.page, el: parts.arrowCoil! })).toBe("R47-10 A1");
  });
});
