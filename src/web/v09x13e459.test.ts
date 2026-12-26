import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E459: a strip picked in Panel shows its Properties: a click on a strip picks it and Properties shows it, the
// strip's settings as in the Terminals window, with *Open in Terminals* a link. Found on 0.9.145: a strip picked on its
// rail is `strip:<rail>:<strip>`, no item of the sheet's, so Properties, which opened for one of the sheet's items alone,
// stayed shut (E410 had drawn its page there all the same).
const web = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E459: a strip picked in Panel shows its Properties", () => {
  test("Properties open for a strip picked on its rail, as for one of the sheet's items", () => {
    const ev = web("EditorView.svelte");
    expect(ev).toContain('|| (!!editor.gaSelectionPage.ga && editor.selection.some((id) => id.startsWith("strip:"))));');
    expect(ev).toContain('{#if gaSelected || editor.sheetSettings}');
  });
  test("its page: the strip's settings as in the Terminals window, Open in Terminals a link", () => {
    const props = web("GaProps.svelte");
    expect(props).toContain('<PropGrid rows={placedStripRows(editor.project, ps)} label="The strip\'s properties"');
    expect(props).toContain('<button class="link" onclick={() => editor.openStrips(ip.id, ps.rail.id, ps.rs.strip)} title="This strip in the Terminals window, the one place its blocks are edited">Open in Terminals →</button>');
    expect(props).not.toContain(">Terminals…</button>\n    </div>\n    <p class=\"hint\">Drag it along its rail");
  });
});
