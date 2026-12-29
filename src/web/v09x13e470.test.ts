import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E470 (ruled 25 Dec 2026, 15:43 and 16:58, on mock-up 08): Devices' Sort by goes (it sorted within each folded kind
// alone; narrowing P17), its kinds alphabetical; With a warning in one row with All, Used and Not used; Something not set
// and Differs from the library stay, for now, to assess (shortened to Warning, Not set and Differs by v0.9 E592).
const win = readFileSync(new URL("./components/DevicesWindow.svelte", import.meta.url), "utf8");
const list = readFileSync(new URL("./components/DesignList.svelte", import.meta.url), "utf8");
const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");

describe("v0.9 E470: Devices' sort and filters", () => {
  test("no Sort by: each kind's devices by name, the kinds alphabetical", () => {
    expect(win).not.toContain("SORTS");
    expect(win).not.toContain("sortBy");
    expect(win).toContain("const cmp = (a: Line, b: Line) => a.name.localeCompare(b.name, undefined, { numeric: true });");
    expect(list).toContain("{#if sorts?.length && prefs && onsort}<SortMenu");
    expect(rules).toContain("Devices has no *Sort by*");
  });
  test("With a warning in one row with All, Used and Not used; the chips a row of their own", () => {
    // Their names shortened since v0.9 E592 (*Warning*, *Not set*, *Differs*, R40), the six on one line.
    const at = (s: string) => win.indexOf(s);
    expect(at('{ v: "used", label: "Used"')).toBeLessThan(at('{ v: "unused", label: "Not used"'));
    expect(at('{ v: "unused", label: "Not used"')).toBeLessThan(at('{ v: "warn", label: "Warning"'));
    expect(at('{ v: "warn", label: "Warning"')).toBeLessThan(at('{ v: "unset", label: "Not set"'));
    expect(win).toContain('...(libReady ? [{ v: "differs", label: "Differs", title: "Differs from the library\'s" }] : []),');
    expect(list).toContain('{#if c.br}<span class="brk" aria-hidden="true"></span>{/if}');
    // The chips start a row of their own under the search and its kind (mock-up 08): they ran on after the kind, and
    // *With a warning* fell to a row of its own.
    expect(win).toContain('const chips = $derived([{ key: "", label: `All ${ofKind.length}`, br: true }, ...FILTERS');
  });
  test("a device with a warning: its row has Check's mark, what its kind reads left unset", () => {
    expect(win).toContain('(f === "warn" && unsetOf(l).length > 0) ||');
  });
});
