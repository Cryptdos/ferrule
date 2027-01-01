import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { KEYS, keysFor } from "./keys";

const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const win = src("./components/TerminalsWindow.svelte");
// Its table on the grid every other one is on since v0.9 E774.
const table = src("./components/TermTable.svelte");
const rail = src("./components/TermRail.svelte");
const rail3d = src("./components/TermRail3d.svelte");
const scene = src("./scene3d.ts");
const view = src("./components/EditorView.svelte");

describe("v0.9 E400: the Terminals window, the table first", () => {
  test("a window as the others are: it moves and tiles, titled Terminals, opened from Panel's bar and a rail's Properties", () => {
    // Read as source, as the other window tests do: the docking state is a rune module, compiled by Svelte.
    const docking = src("./docking.svelte.ts");
    expect(docking).toMatch(/DOCKABLE = \[[^\]]*"strips"/);
    expect(docking).toMatch(/strips: "Terminals"/);
    expect(win).toContain('<Modal title="Terminals" store="strips"');
    expect(view).toContain('label="Terminals…"');
    expect(view).toContain("function openTerminals()");
    // A rail's Properties: its strips' row, a link (v0.9 E414: the property grid's).
    const ga = src("./components/GaProps.svelte");
    expect(ga).toContain('add({ id: "rterms", category: c, label: "Its terminal strips", value: "Terminals…", editor: { kind: "link", to: "rterms" }');
    expect(ga).toContain("return editor.openStrips(pid, it.id);");
  });
  test("its columns: a block's one terminal and what's on each side of it (v0.9 E904, E917; a column a connection, and Potential, before)", () => {
    expect(table).not.toMatch(/Field [12]|Panel [12]|"Potential"/);
    for (const c of ["Kind", "Terminal", "Field side", "Panel side", "Jumpers", "Levels", "Connection", "Size, mm²", "Colour", "Cover", "Marker", "Note for the builder"]) expect(table).toContain(`label: "${c}"`);
  });
  test("adding without going back to the top: a row put in anywhere, one at the foot, each a copy, the default or a gap", () => {
    expect(table).toContain("oninsert={(row, below, n) => {");
    expect(table).toContain('onadd={() => insert("copy", rows.map(pieceOf).filter(Boolean).pop() ?? null)}');
    // On a row's right-click, each with its key.
    for (const w of ['key: "Enter", run: () => insert("copy", after)', 'key: "D", run: () => insert("default", after)', 'key: "G", run: () => insert("gap", after)']) expect(win).toContain(w);
  });
  test("keys alongside clicks, read through the one table of keys (R41)", () => {
    const ids = keysFor("layout", ["strip-table"]).map((r) => r.id);
    // Shift-click picks a run since v0.9 E450; Ctrl-click adds or takes away a row.
    expect(ids).toEqual(["strip-pick-add", "strip-pick-run", "strip-copy", "strip-default", "strip-gap", "strip-delete", "strip-move", "strip-num-run", "strip-num-add", "strip-cell-type", "strip-jumper", "strip-jumper-end", "strip-jumper-tooth", "strip-jumper-off"]);
    expect(KEYS.find((r) => r.id === "strip-pick-add")!.mods).toEqual(["ctrl"]);
    expect(KEYS.find((r) => r.id === "strip-pick-run")!.mods).toEqual(["shift"]);
    // With whole rows picked, so a letter typed in a cell is still a letter (v0.9 E774).
    for (const k of ['k === "enter"', 'k === "d"', 'k === "g"', 'k === "j"']) expect(table).toContain(k);
    expect(table).toContain("ondeleterows={(rs) => takeOut(piecesOf(rs))}");
  });
  test("rows dragged into a new order; nothing in it checks the arrangement (10:55, V32)", () => {
    expect(table).toContain("moveStripPieces(p, page, rail, strip, ids, next)");
    for (const f of [win, table]) expect(f).not.toMatch(/checkProject|checks"/);
  });
  // The rail's select first since v0.9 E544, saying where it is and the room on it (*Another rail ▾* before).
  test("its head and foot: the rail's select, Put in number order under ···, the status bar's counts", () => {
    expect(win).toContain('<select class="rails" value={rail?.id ?? ""} aria-label="The rail"');
    expect(win).toContain("Put in number order");
    expect(win).toContain("numbers placed");
    // The rail's tally in its select since v0.9 E550 (ruled 23:33), out of the foot.
    expect(win).not.toContain("mm used of");
  });
});

describe("v0.9 E403: the rail under the table, in 2D and 3D", () => {
  test("paper white in both themes (R47), the field side's arrow at its start, overlays and the space left", () => {
    expect(rail).toContain('fill="#fff"');
    expect(rail).toContain(">field</text>");
    expect(rail).toContain(">panel</text>");
    expect(rail).toContain("overlays.markers");
    expect(rail).toContain("overlays.jumpers");
    expect(rail).toContain("overlays.potentials");
    expect(rail).toContain("mm free");
  });
  test("a click on it picks the row; drawn from the table, nothing edited on it", () => {
    expect(rail).toContain("onpick(blk.id, s.rs.strip)");
    expect(rail).not.toMatch(/editor\.apply|from "..\/..\/core\/ops"/);
  });
  test("its 3D tab frames the rail with the rest faint, marks the block picked, and points to the field side", () => {
    expect(rail3d).toContain("s.focus(f.box, f.keep)");
    expect(rail3d).toContain("pieceBox3d(model, q, picked)");
    expect(rail3d).toContain("s.pointer(f.arrow.at, f.arrow.way, 30)");
    expect(scene).toContain("focus(box: Box3mm | null, keep: readonly string[] = []): void");
    expect(scene).toContain("onpick: (id: string, at: [number, number, number] | null) => void");
    // The 3D window takes the head's 3D… the same way, and Reset view lets it go.
    const w3 = src("./components/Panel3dWindow.svelte");
    expect(w3).toContain("editor.view3dFocus");
    expect(w3).toContain("(editor.view3dFocus = null), scene?.reset()");
  });
});

describe("v0.9 E404, E405: the page at its right is the property grid", () => {
  test("a block's page, or several picked as one page, or the strip's", () => {
    expect(win).toContain("<PropGrid");
    expect(win).toContain("gridMerged(pickedBlocks.map((b) => blockRows(project, ps, b, railNo)))");
    expect(win).toContain("stripRows(project, strip)");
    // Named *Strip Settings* since v0.9 E548.
    expect(win).toContain(">Strip Settings</button>");
  });
  test("Make it the strip's default; Split into common blocks only where it's offered", () => {
    expect(win).toContain("Make it the strip's default");
    expect(win).toContain("{#if splittable}");
  });
  // Through `layStripHere` since v0.9 E545, which moves one laid elsewhere or begins one not laid yet.
  test("every strip not laid before asks its connection and size (v0.9 E918; the project's first alone before)", () => {
    expect(win).toContain("{#if toLay.find((t) => t.name === laying?.name)?.fresh}");
    expect(win).toContain("layStripHere(p, at().page, at().rail, l.name, l.at, { connection: l.connection, size: l.size })");
  });
});
