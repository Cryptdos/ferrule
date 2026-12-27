import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { KEYS, keysFor } from "./keys";

const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const win = src("./components/TerminalsWindow.svelte");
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
  test("its columns, by role (17:08), and 🚫 where a block hasn't got a connection", () => {
    expect(win).toContain("<span>Block</span><span>Kind</span>");
    expect(win).toContain("CONN_LABELS[c]");
    expect(win).toContain("<span>Potential</span><span>Jumpers</span>");
    expect(win).toContain("🚫");
  });
  test("adding without going back to the top: + between rows, Add a block at the foot, each a copy, the default or a gap", () => {
    expect(win).toContain('class="plus"');
    expect(win).toContain("+ Add a block");
    expect(win).toContain('insert("copy", m.after)');
    expect(win).toContain('insert("default", m.after)');
    expect(win).toContain('insert("gap", m.after)');
  });
  test("keys alongside clicks, read through the one table of keys (R41)", () => {
    const ids = keysFor("layout", ["strip-table"]).map((r) => r.id);
    // Shift-click picks a run since v0.9 E450; Ctrl-click adds or takes away a row.
    expect(ids).toEqual(["strip-pick-add", "strip-pick-run", "strip-copy", "strip-default", "strip-gap", "strip-delete", "strip-move", "strip-num-run", "strip-num-add", "strip-cell-type", "strip-jumper", "strip-jumper-end", "strip-jumper-tooth", "strip-jumper-off"]);
    expect(KEYS.find((r) => r.id === "strip-pick-add")!.mods).toEqual(["ctrl"]);
    expect(KEYS.find((r) => r.id === "strip-pick-run")!.mods).toEqual(["shift"]);
    expect(win).toContain('held(e, "strip-pick-add")');
    for (const k of ['k === "Enter"', 'k === "d" || k === "D"', 'k === "g" || k === "G"', 'k === "Delete"']) expect(win).toContain(k);
  });
  test("rows dragged into a new order; nothing in it checks the arrangement (10:55, V32)", () => {
    expect(win).toContain("moveStripPieces(p, at().page, at().rail, strip, ids, before)");
    expect(win).not.toMatch(/checkProject|checks"/);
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
  test("a project's first strip asks its connection and size (R9)", () => {
    expect(win).toContain("{#if firstStrip && toLay.length}");
    expect(win).toContain("layStripHere(p, at().page, at().rail, l.name, l.at, firstStrip ? { connection: l.connection, size: l.size } : undefined)");
  });
});
