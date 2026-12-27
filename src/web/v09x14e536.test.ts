import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { barBench, paletteItems, partKeys, setSlot } from "./partkeys";

// v0.9 E536 (as drafted): *Dimension* dragged from Annotate's tools drops on Annotate's hotbar like the others: with E535
// it's one of them, in the palette's *Drawing* list. Panel's own *Dimension* stays Panel's. Found on 0.9.153: it was
// dragged as Panel's (`bench: "layout"`), so Annotate's hotbar refused it.
const web = (f: string) => readFileSync(join(import.meta.dir, "components", f), "utf8");

describe("v0.9 E536: Dimension dropped onto Annotate's hotbar", () => {
  test("Dimension is the first of Annotate's Drawing tools", () => {
    const items = paletteItems("annotate");
    const dim = items.find((i) => i.tool === "ga-dim");
    expect(dim).toMatchObject({ key: "tool:ga-dim", name: "Dimension", group: "Drawing", icon: "dimension" });
    expect(items.filter((i) => i.group === "Drawing")[0]?.key).toBe("tool:ga-dim");
  });
  test("Annotate's hotbar takes it, and its key picks it; Panel's bar keeps its own", () => {
    expect(barBench("annotate")).toBe("annotate");
    const set = setSlot({}, "annotate", 2, "tool:ga-dim");
    expect(partKeys("annotate", set)[2]).toBe("tool:ga-dim");
    expect(partKeys("layout", setSlot({}, "layout", 0, "ga-dim"))[0]).toBe("ga-dim");
    // Dragged from the palette as Annotate's, as every part of its list is.
    expect(web("Palette.svelte")).toContain('ondragstart={(e) => startDrag(e, { bench, key: s.key, from: "list"');
  });
  test("Annotate's browser shows the palette alone: Panel's tools are Panel's", () => {
    const b = web("Browser.svelte");
    expect(b).toContain('{#if editor.mode === "ga"}<GaPanel {editor} {onplace} />{/if}');
    expect(b).not.toContain("editor.onLayoutSheet}<GaPanel");
  });
  test("off a layout sheet it's greyed and its key says where it goes; on one, Chain or Baseline under it", () => {
    const pal = web("Palette.svelte");
    expect(pal).toContain('disabled={s.tool === "ga-dim" && !editor.onLayoutSheet}');
    expect(pal).toContain('onclick={() => (editor.gaDimStyle = "chain")}');
    const keys = readFileSync(join(import.meta.dir, "partkeys.ts"), "utf8");
    expect(keys).toContain('if (it.tool === "ga-dim" && !editor.onLayoutSheet) return editor.flash("Dimension goes on a layout sheet");');
  });
});
