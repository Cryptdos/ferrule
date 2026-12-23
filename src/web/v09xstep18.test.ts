import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const src = (f: string) => readFileSync(join(import.meta.dir, "components", f), "utf8");

describe("v0.9 E57: Design's views follow Equipment's pattern", () => {
  test("Parts' page head: Set up and ···, Go to it in it; the card's Set up link gone", () => {
    const s = src("PartPage.svelte");
    expect(s).toContain('<button role="menuitem" disabled={!at}');
    expect(s).toContain(">Go to it on the drawing</button>");
    expect(s).not.toContain('title="Go to it on the drawing">Go to it</button>');
    expect(s).not.toContain('title="Its device as steps in the fly-out">Set up</button>');
  });
  test("Network's diagram is a titled card", () => {
    const s = src("NetworkView.svelte");
    expect(s).toContain('<div class="pt-card diagram">');
    expect(s).toContain("<strong>Diagram</strong>");
  });
  test("one list width across the views: Equipment's", () => {
    // The width a name, set where the bar is dragged (v0.9 E318).
    const w = "grid-template-columns: var(--design-list, 360px) minmax(0, 1fr);";
    for (const f of ["DesignView.svelte", "ControllerView.svelte", "NetworkView.svelte"]) expect(src(f)).toContain(w);
  });
});
