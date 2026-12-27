/** v0.8.x10 step 9b: the Devices window as a list and a page; devices made, copied and deleted in it (E266). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const win = readFileSync(new URL("../web/components/DevicesWindow.svelte", import.meta.url), "utf8");

describe("E266: a list and a page", () => {
  test("the list: tabs, find, kind, filters Not used, With a warning and Something not set, no Sort by (v0.9 E470), Expand all", () => {
    expect(win).toContain('<div class="list">');
    expect(win).toContain('{ v: "unused", label: "Not used" }');
    // Starting a row of its own since v0.9 E470, *With a warning* in one row with All, Used and Not used.
    expect(win.match(/\{ v: "unset", label: "Something not set", br: true \}/g)?.length).toBe(2);
    expect(win).toContain('{ v: "warn", label: "With a warning" }');
    // *Collapse all* is the parent list's since v0.9 E415; its *Sort by* went with v0.9 E470.
    expect(win).not.toContain('label: "Most used"');
    // Every kind folded as it opens since v0.9 E469 (P24).
    expect(win).toContain("onfoldall={open.all}");
  });
  test("each line says what its kind says and how many use it", () => {
    // Its chips since v0.8 E290; through the list it shares with Place parts since E315.
    // Its chips since v0.8 E290; its words on the parent list since v0.9 E415.
    expect(win).toContain("...deviceChips(l.dev, l.kind).map((c) =>");
    expect(win).toContain("`${l.used} used`");
  });
  test("the page: New device, Duplicate, To library…, Delete; its fields; Used by, each a link", () => {
    expect(win).toContain('<div class="page">');
    for (const b of [">New device</button>", ">Duplicate{count(targets.length)}</button>", ">To library…{count(alone.length)}</button>", ">Delete{count(targets.length)}</button>"]) expect(win).toContain(b);
    // Its buttons in the page's heading since v0.8 E290.
    // Its buttons one snippet since v0.9 E514, the picked device's page's and several's.
    expect(win).toContain("<DeviceProps {editor} rows={deviceRows(editor.project)} pick={editor.devicePick} where={whereText} usedCount={usedRows.length} actions={pageActions}>");
    // Its window folded as it goes there since v0.9 E527.
    expect(win).toContain('onclick={() => at && goTo(at)}');
    expect(win).toContain("const goTo = (id: string) => (editor.goTo(id), win?.fold());");
  });
  test("delete is refused while it's used, naming what has it", () => {
    const rm = win.slice(win.indexOf("  function remove()"), win.indexOf("  /**\n   * *Used by*"));
    expect(rm).toContain("give ${tags.length === 1 ? \"it\" : \"them\"} another device or none first, then delete it");
    expect(rm).not.toContain("confirm(`Delete ${what} from this project?");
  });
});
