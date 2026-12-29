import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { LAMP_COLOURS, LAMP_COLOUR_USES, requireSymbol } from "./symbols";
import { paramKeyOf, paramRows } from "./partpage";

// v0.9 E608 (ruled 29 Dec 2026, 01:18, as drafted): a lamp's colours least severe first, each with what it's for. Found
// on 0.9.160: Rd red, Ye yellow, Gn green, Bu blue, Wh white, with nothing to say what each is for.
const src = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const { project } = buildKs01(null);

describe("v0.9 E608: a lamp's colours", () => {
  test("least severe first: white, green, blue, yellow, red", () => {
    expect(LAMP_COLOURS.map((c) => c.code)).toEqual(["Wh", "Gn", "Bu", "Ye", "Rd"]);
  });
  test("each with what it's for", () => {
    expect(LAMP_COLOURS.map((c) => c.use)).toEqual(["neutral, general information", "normal, safe", "mandatory action", "warning, abnormal", "danger, emergency"]);
  });
  test("a lamp's Colour: its list so, its uses faint after its words, its hint the set's, white to start", () => {
    const p = requireSymbol("lamp").params.find((x) => x.key === "colour")!;
    expect(p.default).toBe("Wh");
    expect(p.help).toBe(LAMP_COLOUR_USES);
    expect(LAMP_COLOUR_USES).toBe("Least severe first: white, neutral, general information; green, normal, safe; blue, mandatory action; yellow, warning, abnormal; red, danger, emergency.");
    const lamp = project.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "lamp" && !e.device)!;
    const row = paramRows(project, lamp, "General").find((r) => paramKeyOf(r.id) === "colour")!;
    expect(row.editor.kind).toBe("colour");
    const opts = (row.editor as { options: { label: string; says?: string }[] }).options;
    expect(opts.map((o) => `${o.label} · ${o.says}`)).toEqual(["Wh white · neutral, general information", "Gn green · normal, safe", "Bu blue · mandatory action", "Ye yellow · warning, abnormal", "Rd red · danger, emergency"]);
    expect(src("PropGrid.svelte")).toContain('<span>{o.label}</span>{#if o.says}<span class="says">{o.says}</span>{/if}');
  });
  test("a lamp device's Colour in the Devices window the same", () => {
    const d = src("DeviceProps.svelte");
    expect(d).toContain("const lampColours = LAMP_COLOURS.map((c) => ({ code: c.code, label: `${c.code} ${c.name}`, says: c.use }));");
    expect(d).toContain("Empty, each lamp's own stands. ${LAMP_COLOUR_USES}`");
  });
});
