import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// v0.9 E600 (ruled 28 Dec 2026, 23:58, as on the board): *Teach … from this description →* where its shape has no pattern
// (E628's offer), and *… instead* where its words aren't what its pattern makes, which it replaces once it's saved (E623);
// *Forget this pattern* only on the plant that teaches it, its eraser greyed elsewhere naming that plant; the box's save,
// blue, doing what Enter does.
// Failed first in a browser (puppeteer, a scratch project of FCUs, FCU-04-N-003-SA-TT's words typed in a new order on a
// shape with a pattern): at the build before it no teaching was offered and its pattern's eraser was live on a plant that
// doesn't teach it; with it, *Teach FCU-·-·-… from this description instead →* shows, a click opening *Pattern FCU-·-·-…
// read again, from its description: to review*, and the eraser is greyed, *Forget it on FCU-04-N-001-SA-TT, the plant
// that taught it*. (The rename of 0.9.160's finding, a tag's ending renamed, keeps its shape since v0.9 E631, and a new
// layout is offered E628's teaching.)
const step = readFileSync(join(import.meta.dir, "components", "DescFromTag.svelte"), "utf8");

describe("v0.9 E600: teach from the description it has, or forget its pattern", () => {
  test("taught instead, where its words aren't what its pattern makes", () => {
    // A tag with no number too since v0.9 E745: whatever has a key.
    expect(step).toContain("const canTeach = $derived(!review && !!plant.description && !!key && (!pattern || (!plant.descByTag && work?.text !== plant.description)));");
    expect(step).toContain("{:else if canTeach && pattern && key}");
    expect(step).toContain(">Teach {shapeName(key)} from this description instead →</button>");
  });
  test("forgotten only on the plant that teaches it, from any where none does", () => {
    expect(step).toContain("{#if !teacher || teacher.id === plant.id}");
    expect(step).toContain('<button class="icon danger" disabled title="Forget it on {teacher.tag}, the plant that taught it: it\'s edited from any plant, but forgotten only there"');
  });
  test("the box's save, blue, doing what Enter does, keeping the box's focus as it's pressed", () => {
    expect(step).toContain('<button class="sq save" title="Set it, as Enter does" aria-label="Set the description" onmousedown={(e) => e.preventDefault()} onclick={setTyped}><Icon name="saveAs" size={15} /></button>');
    expect(step).toMatch(/\.sq\.save \{\s*color: var\(--accent\);/);
  });
});
