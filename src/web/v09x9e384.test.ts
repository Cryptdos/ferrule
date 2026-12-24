import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E384: a picked part's Set up opens its fly-out over the Picked page", () => {
  test("its button sets up that part, the ticks kept; its fly-out is drawn while the Picked page shows", () => {
    const picked = src("PartsPicked.svelte");
    // Its Set up is the page's own, not a jump to its page that let go of the Picked list.
    expect(picked).toContain("onclick={() => onsetup(key)}");
    const page = src("PartPage.svelte");
    expect(page).toContain("<PartsPicked {editor} onsetup={(k) => (setUpFor = k)} />");
    // The fly-out is for the part it was opened on, whichever page is under it; closing it lets that go, and only that.
    expect(page).toContain("const fly = $derived(setUpFor ? rows.find((r) => r.key === setUpFor) : undefined);");
    // A strip's row went with v0.9 E397, so every part's fly-out shows.
    expect(page).toMatch(/\{#if fly\}/);
    expect(page).toContain('onclose={() => (setUpFor = "")}');
    expect(page).not.toMatch(/onclose=\{[^}]*deviceTicks/);
  });
});
