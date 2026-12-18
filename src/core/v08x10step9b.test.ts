/** v0.8.x10 step 9b: the Devices window as a list and a page; devices made, copied and deleted in it (E266). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const win = readFileSync(new URL("../web/components/DevicesWindow.svelte", import.meta.url), "utf8");

describe("E266: a list and a page", () => {
  test("the list: tabs, find, kind, filters Not used and Something not set, sort by name or most used, Collapse all", () => {
    expect(win).toContain('<div class="list">');
    expect(win).toContain('{ v: "unused", label: "Not used" }');
    expect(win.match(/\{ v: "unset", label: "Something not set" \}/g)?.length).toBe(2);
    expect(win).toContain('<option value="used">Most used</option>');
    expect(win).toContain('"Expand all" : "Collapse all"');
  });
  test("each line says what its kind says and how many use it", () => {
    // Its chips since v0.8 E290; through the list it shares with Place parts since E315.
    expect(win).toContain("chips: deviceChips(l.dev, l.kind)");
    expect(win).toContain("`${l.used} used`");
  });
  test("the page: New device, Duplicate, To library…, Delete; its fields; Used by, each a link", () => {
    expect(win).toContain('<div class="page">');
    for (const b of [">New device</button>", ">Duplicate{count(targets.length)}</button>", ">To library…{count(alone.length)}</button>", ">Delete{count(targets.length)}</button>"]) expect(win).toContain(b);
    // Its buttons in the page's heading since v0.8 E290.
    expect(win).toContain("<DeviceProps {editor} rows={deviceRows(editor.project)} pick={editor.devicePick} where={whereText}>");
    expect(win).toContain('onclick={() => at && editor.goTo(at, { workbench: true })}');
  });
  test("delete is refused while it's used, naming what has it", () => {
    const rm = win.slice(win.indexOf("  function remove()"), win.indexOf("  /**\n   * *Used by*"));
    expect(rm).toContain("give ${tags.length === 1 ? \"it\" : \"them\"} another device or none first, then delete it");
    expect(rm).not.toContain("confirm(`Delete ${what} from this project?");
  });
});
