/** v0.8.x10 step 9b: the Devices window, a grid and a page since v0.9 E811; devices made, copied and deleted in it (E266). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const win = readFileSync(new URL("../web/components/DevicesWindow.svelte", import.meta.url), "utf8");

describe("E266: every device, and the picked one's page", () => {
  test("a row each on the grid (v0.9 E811), *Not set* its one filter over it: what no column says", () => {
    expect(win).toContain('store="devices"');
    expect(win).toContain('{ key: "unset", label: "Not set", title:');
    expect(win).not.toContain('label: "Not used"');
    expect(win).not.toContain('label: "Most used"');
  });
  test("each row says what its kind says, *Figures*, and how many use it", () => {
    expect(win).toContain("figures: { text: deviceChips(l.dev, l.kind)");
    expect(win).toContain('used: { text: l.used === null ? "" : String(l.used),');
  });
  test("the page: Duplicate, To library…, Delete; its fields; Used by, each a link", () => {
    // A new one in the grid's empty row since v0.9 E811.
    for (const b of [">Duplicate{count(targets.length)}</button>", ">To library…{count(alone.length)}</button>", ">Delete{count(targets.length)}</button>"]) expect(win).toContain(b);
    // Its buttons in the page's heading since v0.8 E290.
    // Its buttons one snippet since v0.9 E514, the picked device's page's and several's.
    expect(win).toContain("<DeviceProps {editor} rows={deviceRows(editor.project)} pick={editor.devicePick} where={whereText} usedCount={usedRows.length} actions={pageActions}>");
    // Its window folded as it goes there since v0.9 E527.
    // One component since v0.9 E873, here and on several's page.
    expect(win).toContain("<UsedBy {editor} rows={usedRows}");
    expect(win).toContain("const goTo = (id: string) => (editor.goTo(id), win?.fold());");
  });
  test("delete is refused while it's used, naming what has it", () => {
    const rm = win.slice(win.indexOf("  function remove(list = targets)"), win.indexOf("  /**\n   * *Used by*"));
    expect(rm).toContain("give ${tags.length === 1 ? \"it\" : \"them\"} another device or none first, then delete it");
    expect(rm).not.toContain("confirm(`Delete ${what} from this project?");
  });
});
