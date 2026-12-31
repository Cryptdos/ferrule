// v0.9 E648 (with E639, E640, E649, E650 and E624), as on the network board: the Network view with no list, *To add*
// pinned over the concept's left, the concept the page's whole height with its zoom at its foot, *Grid* a window,
// the count in the page's head, the picture moved with a drag.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (name: string) => readFileSync(join(import.meta.dir, "components", name), "utf8");
const view = read("NetworkView.svelte");
const markup = view.slice(view.indexOf("</script>"), view.indexOf("<style>"));
const topo = read("NetTopo.svelte");

describe("v0.9 E639: the Network view reconcepted, as on the board", () => {
  test("*Concept | Draft* at its top, one to work in and one to check against, kept on this machine", () => {
    expect(view).toContain('const VIEW = "ferrule.network.view";');
    expect(markup).toContain('<div class="viewsw" role="group" aria-label="The concept, the draft or the grid">');
    expect(markup.indexOf('onclick={() => setView("concept")}')).toBeLessThan(markup.indexOf('onclick={() => setView("draft")}'));
    // The draft is the drawing the network sheet prints, read only (till v0.9 E666 draws it as the Draft).
    expect(markup).toContain("<Prims prims={diagram.prims}");
  });
  test("the board's list and its set-aside layouts aren't brought in", () => {
    for (const s of ["Set-up: Panel", "ferrule.netList", "layoutPick", 'class="ghead"']) expect(view).not.toContain(s);
  });
});

describe("v0.9 E648: no list on the Network view (R49 and R54's P1 turned round for it)", () => {
  test("no list: the concept the whole width, *To add* over its left and *Compare with the sheets* beside it", () => {
    expect(markup).not.toContain("use:listKeys");
    expect(markup).not.toContain(" Networks · {nets.length}");
    expect(markup).toContain("<NetAddWindow {editor} bind:find bind:width={addW} oninterfaces={(id) => (ifWin = id)} />");
    expect(markup).toContain('<div class="dtools" style:left="{addW + 10}px">');
  });
  test("its search lights what it finds on the concept: a card, the controller by its tag, description or *Controller*, a set by its device or tags", () => {
    expect(topo).toContain('const hit = (...words: string[]) => !!find.trim() && words.join(" ").toLowerCase().includes(find.trim().toLowerCase());');
    expect(topo).toContain('class:hit={hit(ctrlTag, ctrlName, "Controller")}');
    expect(topo).toContain('class:hit={hit(st.device ?? "", setTags(st), st.description ?? "")}');
    expect(topo).toMatch(/\.hit \{[^}]*var\(--violet\)/);
  });
  test("Check's marks on the cards; the concept padded, its zoom at its foot: −, how far, +, 100% and Fit", () => {
    expect(markup).toContain("flagged={cardFlag}");
    expect(topo).toContain('style:padding="{PADY / (zoom || 1)}px {PADX / (zoom || 1)}px"');
    const bar = markup.slice(markup.indexOf('<div class="zoombar"'), markup.indexOf("</div>", markup.indexOf('<div class="zoombar"')));
    for (const s of ['aria-label="Zoom out">−</button>', '<span class="zpct">{Math.round(zoom * 100)}%</span>', 'aria-label="Zoom in">+</button>', ">100%</button>", ">Fit</button>"]) expect(bar).toContain(s);
  });
});

describe("v0.9 E640: the picture's card has no head (P6 turned round for it); its count in the page's head", () => {
  test("the head's line ends *· n networks ?*, a network's or a piece of equipment's", () => {
    expect(markup.match(/\{" · "\}\{@render netCount\(\)\}/g)).toHaveLength(2);
    expect(view).toContain('{#snippet netCount()}<span class="netcount">{nets.length} {nets.length === 1 ? "network" : "networks"}</span> <span class="q" title=');
    expect(markup).not.toContain('<div class="pt-head">');
  });
});

// A window of its own (v0.9 E649) till v0.9 E792: the third of the view's three.
describe("v0.9 E792: the network's grid is one of its views", () => {
  test("*Concept | Draft | Grid*: one table in the picture's place, what's picked in it picked in the concept", () => {
    expect(markup).toContain('<button class:on={view === "grid"} aria-pressed={view === "grid"} onclick={() => setView("grid")}');
    expect(markup).toContain('<div class="tablebox"><NetSheet {editor} pick={pickRow?.id ?? ""} onpick={pickFromTable}');
    expect(markup).not.toContain('title="Network grid"');
  });
  test("Duplicate ×n is on its rows, a device's alone", () => {
    expect(read("NetSheet.svelte")).toContain("gridFootKeys({ ticks: true, duplicate: true })");
  });
});

describe("v0.9 E650: nothing under the picture", () => {
  test("no *Devices on it*, no *Ports* card: the concept the page's whole height", () => {
    for (const s of ["<strong>Devices on it</strong>", '<div class="pt-card ports">', '<div class="pt-card fits">']) expect(markup).not.toContain(s);
    expect(view).toMatch(/\.pt-card\.diagram \{\s*position: relative;\s*flex: 1 1 auto;/);
  });
});

describe("v0.9 E624: the picture moved with a drag, as a sheet is", () => {
  test("the left button, the middle, or Space with the left over a card too; the wheel zooms round the pointer", () => {
    expect(markup).toContain("use:wheelZoom use:dragPan");
    expect(view).toContain("if (e.button !== 0 && e.button !== 1) return;");
    expect(view).toContain("if (!space && e.button === 0 && t.closest(\".menu, .plus, .ulq, .ulwhy, [draggable='true']\")) return;");
    expect(view).toContain("if (space) e.preventDefault();");
    expect(view).toContain("el.scrollLeft += q.left + ((x - was.left) * next) / old - x;");
  });
  test("a click that moves under 4 px still picks; a drag picks nothing as it's let go; its words never picked as text", () => {
    expect(view).toContain("if (!moved && Math.hypot(dx, dy) < 4) return;");
    expect(view).toContain('node.addEventListener("click", stop, { capture: true, once: true });');
    expect(view).toMatch(/\.picture \{[^}]*user-select: none;/);
  });
  test("a grab cursor only where it can move: at its fit, shown whole, none", () => {
    expect(view).toContain('node.classList.toggle("canmove", node.scrollWidth > node.clientWidth + 1 || node.scrollHeight > node.clientHeight + 1)');
    expect(view).toMatch(/\.picture:global\(\.canmove\) \{\s*cursor: grab;/);
    expect(view).not.toMatch(/\.picture \{[^}]*cursor: grab;/);
  });
});
