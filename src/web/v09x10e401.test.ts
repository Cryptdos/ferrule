import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const win = src("./components/TerminalsWindow.svelte");
const table = src("./components/TermTable.svelte");
const grid = src("./components/PropGrid.svelte");
const keys = src("./keys.ts");

describe("v0.9 E401: the numbers list down the Terminals window's left", () => {
  test("the strip's numbers, Unplaced and All with their counts, a find, where each sits; picked as a run with Shift and Ctrl, by keys.ts's rows", () => {
    expect(win).toContain('<aside class="nums"');
    expect(win).toContain("Unplaced {unplacedN}");
    expect(win).toContain("All {numbers.length}");
    expect(win).toContain('placeholder="Find a number…"');
    expect(win).toContain('{n.at ? n.at.said : "unplaced"}');
    expect(win).toContain('held(e, "strip-num-run")');
    expect(win).toContain('held(e, "strip-num-add")');
    expect(keys).toContain('id: "strip-num-run"');
    expect(keys).toContain('id: "strip-num-add"');
  });
  test("dragged onto a block's cell or its page's Terminal row, each lit: the cursor saying where it goes and whose place it takes, a run placed in one go", () => {
    expect(table).toContain("lit={(row, c) => (dragged && target(row, c) ? true : undefined)}");
    expect(win).toContain("dropSaid(editor.project, ps.rs, numDrag.map(tagOfNum), t, tagOfNum)");
    expect(win).toContain("placeNumbers(p, at().page, at().rail, strip, t, ids)");
    expect(win).toContain('class="droptip"');
    expect(win).toContain("droppable={(r) => !!numDrag.length && !!pageTarget(r)}");
  });
  test("a number typed in a cell: the strip's numbers, unplaced first; empty takes it off; a block with none free", () => {
    expect(table).toContain("cellOffers(project, ps.rs, t).map(");
    expect(table).toContain("if (!value) return void takeNumberOff(p, page, rail, strip, t);");
    expect(table).toContain('r.number ? { text: r.number.tag, strong: true } : { text: "", ghost: "free" }');
  });
  test("the grid still knows nothing of what it's of: a drop is only a row and a callback", () => {
    expect(grid).toContain("droppable?: (r: GridRow) => boolean;");
    // Svelte's type for a held editor, and where a combo's drop-down opens, apart (v0.9 E415); a tag's box typed as every
    // tag box is (v0.9 E301, E414), apart; a colour list closes on a click beside it as every list does (v0.9 E435); its
    // right-click menu and the copy it holds, every grid's alike (v0.9 E557), apart; a value of several's Values window
    // reads its fields, as data, and a key typed on it through keys.ts (v0.9 E570, E207); its head's fold button is every
    // list's (v0.9 E583), knowing nothing but whether it opens or folds; its dots say what every dot does (v0.9 E738), and
    // a row's own icon.
    expect([...grid.matchAll(/^\s*import .* from "([^"]+)";$/gm)].map((m) => m[1]).filter((f) => !["svelte", "../popat", "../portal", "../tagbox", "../dismiss", "./ContextMenu.svelte", "../heldcopy", "../keys", "../../core/valuefields", "./FoldAllButton.svelte", "../dottip.svelte", "./Icon.svelte", "../icons"].includes(f!))).toEqual(["../../core/grid"]);
  });
});

describe("v0.9 E407: Generate from numbers… at the window's head", () => {
  test("common blocks only, previewed and ticked line by line, then one undo", () => {
    expect(win).toContain("Generate from numbers… <span class=\"dim\">common blocks only</span>");
    expect(win).toContain("generatedBlocks(project, strip, numsPicked.length ? numsPicked : undefined)");
    expect(win).toContain('type="checkbox" checked={gen.ticked.includes(l.id)}');
    expect(win).toContain("generateFromNumbers(p, at().page, at().rail, strip, ids)");
    expect(win).toContain("Take {gen.ticked.length}");
  });
});

describe("v0.9 E408: mains marked by supply; v0.9 E444: no Add cover", () => {
  test("no Add cover button (a cover is set in the block's page); mains, a cover and a note shown on a row", () => {
    expect(win).not.toContain("Add cover ▾");
    expect(win).not.toContain("addCovers(");
    expect(table).toContain('title: "Mains: its number reaches a low-voltage supply. A cover\'s yours to add, in Cover"');
    expect(table).toContain('title: "A flash cover over it"');
    // Its note for the builder since v0.9 E553: a block's Note went, the one note typed on its row or its page.
    expect(table).toContain('const note = r.forBuilder ?? "";');
    expect(win).not.toContain("{#if r.said}");
  });
});

describe("v0.9 E409: What this rail takes, a read-only fold at the foot", () => {
  test("folded, every strip on the rail counted, no bill tab", () => {
    expect(win).toContain('<details class="takes">');
    expect(win).toContain("<strong>What this rail takes</strong>");
    expect(win).toContain("railTakes(project, view)");
    expect(win).not.toMatch(/role="tab"[^>]*>Bill/);
  });
});
