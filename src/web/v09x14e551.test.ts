/** v0.9.x14 PR 6: every key in the hint drawn as a key (v0.9 E551, as drafted). Found on 0.9.153: J alone in `<kbd>`. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const win = readFileSync(new URL("./components/TerminalsWindow.svelte", import.meta.url), "utf8");

describe("v0.9 E551: every key in the Terminals window's hint drawn as a key", () => {
  test("the app's other hints with keys drawn the same way, as keys", () => {
    const web = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
    expect(win).toContain('<span class="ok"><kbd>↵</kbd> places it · <kbd>Tab</kbd> to the next connection · empty takes it off</span>');
    expect(win).toContain('<span class="fhint"><kbd>↵</kbd> on the last row does the same');
    expect(win).toContain('<span class="ok"><kbd>↵</kbd> sets it · <kbd>Esc</kbd> leaves it</span>');
    expect(web("GaPanel.svelte")).toContain("{active.how} <kbd>Esc</kbd> stops.");
    expect(web("ProjectDialog.svelte")).toContain("paste one (<kbd>Ctrl+V</kbd>) while this is open.");
    expect(web("CharsWindow.svelte")).toContain("paste it with <kbd>Ctrl+V</kbd> into any box that takes it.");
    expect(web("CharsWindow.svelte")).toContain("then <kbd>Ctrl+C</kbd>.</p>");
    expect(readFileSync(new URL("./style.css", import.meta.url), "utf8")).toContain("kbd {\n  padding: 0 4px;");
  });
  test("↵, D, G, Del and J each in <kbd>", () => {
    const at = win.indexOf('<span class="sub">the one place it\'s edited');
    const hint = win.slice(at, win.indexOf("</span>", at));
    for (const k of ["↵", "D", "G", "Del", "J"]) expect(hint).toContain(`<kbd>${k}</kbd>`);
    expect(hint).not.toMatch(/keys: ↵ a copy/);
  });
});
