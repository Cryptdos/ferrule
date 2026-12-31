/** v0.9 E332: Schedules as a list and a page, its list folding away. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const s = readFileSync(new URL("./components/SchedulesDialog.svelte", import.meta.url), "utf8");

describe("E332: a list and a page, as the Supplies window", () => {
  test("no tab bar; a list in five groups, each schedule with its count and a plain line", () => {
    expect(s).not.toContain('<button class:active={tab === "terminals"}');
    const groups = [...s.matchAll(/group: "([A-Za-z]+)"/g)].map((m) => m[1]);
    // The set itself first, since v0.9 E824.
    expect(groups).toEqual(["Drawing", "Wiring", "Points", "Panel", "Testing"]);
    const rows = [...s.matchAll(/\{ key: "([a-z]+)", name: "([^"]+)", line: "/g)].map((m) => m[2]);
    // Markers two schedules since v0.9 E482: Wire markers where it was, Terminal markers after Device labels; Terminal
    // blocks beside them since v0.9 E564, for procurement.
    expect(rows).toEqual(["Sheets", "Terminals", "Cables", "Wire markers", "Points", "IO points", "Plant points", "Network", "Bill of materials", "Cut list", "Device labels", "Terminal blocks", "Terminal markers", "Test sheets"]);
    expect(s).toContain('<span class="pt-ssub">{r.line}</span>');
  });
  test("the picked one is the page: a tile, its name and count, what it is, its download at the head's right", () => {
    expect(s).toContain('<span class="pt-tile"><Icon name="schedules" size={18} /></span>');
    expect(s).toContain('<span class="sub">{now.says}</span>');
    const head = s.slice(s.indexOf('<div class="phead">'), s.indexOf('<p class="hint">'));
    expect(head).toContain("{@render ways(out)}");
    expect(s).toContain(">Download CSV</button>");
    expect(head).toContain(">Print test sheets</button>");
  });
  test("the list folds away by the browser's icon; a » Schedules tab brings it back; remembered on this machine", () => {
    expect(s).toContain('<button class="icon" title="Fold the list away" onclick={() => setShut(true)}><Icon name="collapse" size={14} /></button>');
    expect(s).toContain('<button class="stab" title="Show the list of schedules" onclick={() => setShut(false)}><Icon name="expand" size={14} /> Schedules</button>');
    expect(s).toContain('const SHUT_KEY = "ferrule.schedules";');
    expect(s).toContain("localStorage.setItem(SHUT_KEY, JSON.stringify({ shut: v }));");
  });
});
