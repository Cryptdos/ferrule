import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E527: a window that goes to a part folds to its bar (as drafted). Found on 0.9.153: a go-to left its window over
// the part it had gone to; `Modal`'s fold (v0.9 E180) was called by nothing.
const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const modal = src("Modal.svelte");

describe("v0.9 E527: a window folds to its bar when it goes to a part on the drawing", () => {
  test("a window gives what's drawn in it its fold; in a tile it covers nothing, so it stays", () => {
    expect(modal).toContain("setContext(FOLD, () => fold());");
    expect(modal).toContain("if (docked || min) return;");
    expect(readFileSync(new URL("./windowfold.ts", import.meta.url), "utf8")).toContain("const fold = getContext<(() => void) | undefined>(FOLD);");
  });
  test("a click on its bar opens it again as it was; a drag only moves it; a double-click its first click opened stays open", () => {
    expect(modal).toContain("foldedPress = min ? { x: e.clientX, y: e.clientY } : null;");
    expect(modal).toContain("if (p && e && min && Math.abs(e.clientX - p.x) < 4 && Math.abs(e.clientY - p.y) < 4) {");
    expect(modal).toContain("if (now - openedAt > 450) toggleMin();");
  });
  test("every window that goes to a part folds: the Table, Check, Devices, Expectations, Place parts", () => {
    const table = src("TableView.svelte");
    expect(table).toContain("const foldWindow = foldsItsWindow();");
    expect(table.slice(table.indexOf("function go(row: GRow)"), table.indexOf("function go(row: GRow)") + 300)).toContain("foldWindow();");
    expect(src("ChecksDialog.svelte")).toContain("editor.goToAll(f.ids);\n          // Folded to its bar, not closed");
    expect(src("ChecksDialog.svelte")).toContain("<Modal bind:this={win} title=\"Check\"");
    expect(src("DevicesWindow.svelte")).toContain("const goTo = (id: string) => (editor.goTo(id), win?.fold());");
    expect(src("ExpectationsDialog.svelte")).toContain("onclick={() => at && (editor.goTo(at.el.id), win?.fold())}");
    // Place detail's *Show* is *Place views and details*' *Show ↗* since v0.9 E535.
    expect(src("PlaceViewsDialog.svelte")).toContain("editor.goTo(r.shown ? r.shown.it.id : r.id);\n    win?.fold();");
  });
});
