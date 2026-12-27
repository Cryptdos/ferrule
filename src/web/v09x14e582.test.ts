import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E582 (ruled 27 Dec 2026, 08:34, concept C): To draw's list head in two lines, across the window: the search with
// *Group by* and *Expand all* (a small icon button, its name on hover, *Collapse all* once every group's open); under it every
// chip on one line, *All*, *Left* and *Drawn*, then *Power*, *Controls* and *Power and controls*, then the IO types,
// each set apart by a thin line, wrapping onto the next line only where the window's too narrow. Found: five lines of it
// down the list's column.
const view = readFileSync(new URL("./components/ToDrawView.svelte", import.meta.url), "utf8");
const fold = readFileSync(new URL("./components/FoldAllButton.svelte", import.meta.url), "utf8");

describe("v0.9 E582: To draw's list head in two lines", () => {
  test("the search, Group by and the fold button on its first line", () => {
    const line = view.slice(view.indexOf('<div class="findline">'), view.indexOf('<div class="pt-chips chipline">'));
    expect(line).toContain('<input type="search"');
    expect(line).toContain('<SortMenu word="Group by"');
    expect(line).toContain("<FoldAllButton expands={!allOpen} disabled={!visibleGroups.length} onclick={foldAll} />");
    // The text link it was (v0.9 E567) gone.
    expect(view).not.toContain('class="link all"');
  });
  test("every chip on its second line, its three sets apart by a thin line, wrapping where it must", () => {
    const line = view.slice(view.indexOf('<div class="pt-chips chipline">'), view.indexOf('<div class="split">'));
    expect(line.match(/<span class="chipsep" aria-hidden="true"><\/span>/g)).toHaveLength(2);
    for (const s of ['aria-label="What it has"', 'aria-label="IO types"', ">All {found.length}</button>", ">Left {", ">Drawn {"]) expect(line).toContain(s);
    expect(view).toMatch(/\.chipline \{\s*display: flex;\s*flex-wrap: wrap;/);
    expect(view).toMatch(/\.chipset \{\s*display: contents;/);
  });
  test("across the window, over the list and the plant: not down the list's column", () => {
    expect(view.indexOf('<div class="pt-lhead find">')).toBeLessThan(view.indexOf('<div class="split">'));
  });
  // 10:26 and 10:28, on the first build of it: *Type* and the fold button broke onto two lines tiled narrow, and the chips stood
  // centred under the search.
  test("Group by and its Type stay one piece however narrow; the chips start under the search, from the left", () => {
    expect(view).toMatch(/\.findline > :global\(\.sortby\) \{\s*flex: none;\s*white-space: nowrap;/);
    expect(view).toMatch(/\.todraw \.find \{\s*flex-direction: column;\s*align-items: stretch;/);
  });
  test("the fold button names itself on hover and for a screen reader: Expand all, or Collapse all", () => {
    expect(fold).toContain('const name = $derived(expands ? "Expand all" : "Collapse all");');
    expect(fold).toContain('title={name} aria-label={name}');
    expect(fold).toContain('<Icon name={expands ? "foldAll" : "foldIn"} size={16} />');
  });
});
