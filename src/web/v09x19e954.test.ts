import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { codeGroups } from "../core/fields";
import { codesPicked } from "./codespicked";
import { KEYS } from "./keys";

/** v0.9 E954: short codes offered where they're typed, and what's picked first in *Characters and fields*. */
const src = (f: string) => readFileSync(new URL(`./components/${f}.svelte`, import.meta.url), "utf8");

describe("v0.9 E954: what's picked, first", () => {
  const p = buildCp02(null).project;
  const groups = codeGroups(p);
  const els = p.pages.flatMap((pg) => pg.elements);
  const named = (ids: string[]) => codesPicked(p, ids, groups).map((t) => [t.kind, t.name]);
  test("a part, a contact's coil, a plant by its view, a rail's supply; on the panel, what's fitted there", () => {
    const lamp = els.find((e) => e.tag === "P5-19")!;
    const coil = els.find((e) => e.symbol === "coil" && e.tag === "R3-11")!;
    const contact = els.find((e) => e.symbol === "contact" && e.links.includes(coil.id))!;
    const view = els.find((e) => e.symbol === "plant-view")!;
    const rail = els.find((e) => e.symbol === "rail" && p.distributions.find((d) => d.id === e.params.dist)?.name === "UL")!;
    expect(named([lamp.id, contact.id, view.id, rail.id])).toEqual([["part", "P5-19"], ["part", "R3-11"], ["plant", groups.find((g) => g.kind === "plant")!.things.find((t) => t.ref === view.params.plant)!.name], ["supply", "UPS UL"]]);
    const items = p.pages.flatMap((pg) => pg.gaItems ?? []);
    expect(named([items.find((it) => it.refs?.includes(coil.id))!.id, items.find((it) => it.module)!.id]).map(([k]) => k)).toEqual(["part", "plant"]);
    // The one coil picked by two of its contacts is there once; a wire, and a whole sheet picked, are nothing in hand.
    expect(named([coil.id, contact.id])).toHaveLength(1);
    expect(named([p.pages[1]!.segments[0]!.id])).toEqual([]);
    expect(named(els.slice(0, 40).map((e) => e.id))).toEqual([]);
  });
});

describe("v0.9 E954: at a { in any box that takes one", () => {
  test("one list for them all, mounted once; each box says whether its words take codes", () => {
    expect(src("EditorView").match(/<CodePick \{editor\} \/>/g)).toHaveLength(1);
    expect(src("FieldInput").match(/data-codes=\{fields \? "" : undefined\}/g)).toHaveLength(2);
    expect(src("DataGrid")).toContain('data-codes={c.codes ? "" : undefined}');
    expect(src("CharsWindow")).toContain('data-codes=""');
    // A note's, a detail's title (*LAMPS, {project:panelName}*, KS-01) and a layout item's own name, as they're drawn filled in.
    for (const f of ["MarkdownEditor", "SheetsWindow", "TemplatesDialog"]) expect(src(f)).toContain('data-codes=""');
    expect(src("PropGrid")).toContain('data-codes={e.codes ? "" : undefined}');
    expect(src("GaProps")).toMatch(/id: "genName"[^\n]*kind: "text", codes: true/);
    expect(src("GaProps")).not.toContain("fields={false}");
    // Up, down, Enter, Tab and Esc are the list's while it's open, before its grid's or its window's.
    expect(src("CodePick")).toContain("onkeydowncapture={key}");
    expect(src("CodePick")).toContain("e.stopImmediatePropagation();");
    // Its keys are rows of the one table, never in the canvas's hint box: they're said along its own foot.
    expect(KEYS.filter((r) => (r.on as readonly string[]).includes("codes")).map((r) => r.key)).toEqual(["↑ ↓", "Enter", "Shift+Enter", "Esc"]);
    expect(src("CodePick")).toContain('held(e, "codes-capitals")');
    // Put in as typed, so Ctrl+Z takes it back.
    expect(src("CodePick")).toContain('document.execCommand("insertText", false, text)');
  });
});
