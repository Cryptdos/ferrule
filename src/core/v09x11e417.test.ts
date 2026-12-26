import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

/** v0.9 E417: Supplies: each row's lines under its name. */
const dlg = readFileSync(new URL("../web/components/SuppliesDialog.svelte", import.meta.url), "utf8");

describe("v0.9 E417: a supply's lines under its name", () => {
  test("its own lines in its system's order, then those switched from them", () => {
    expect(dlg).toContain("const linesOf = (id: string) => [...conductorsOf(editor.project, id), ...editor.project.distributions.filter((d) => d.supply === id && d.from)];");
  });
  test("each its name and number, in its colour, on the list's row", () => {
    // In a grid since v0.9 E464: its colour, name and number, a cell each line.
    expect(dlg).toContain('<span class="lines">{#each linesOf(s.id) as d (d.id)}');
    expect(dlg).toContain('<Swatch code={d.colour} size={9} /><span class="lname">{d.name}</span>{#if d.tag !== undefined}<span class="num">{d.tag}</span>{/if}');
    // Its voltage and system still under them, and the Earth's row as it was.
    expect(dlg).toContain('<span class="pt-ssub">{s.voltage ? `${s.voltage} V` : "no voltage yet"} · {systemOf(s.system).label}</span>');
  });
});
