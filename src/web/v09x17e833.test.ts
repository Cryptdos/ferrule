import { describe, expect, test } from "bun:test";

// E833: *Duplicate…* and *Rename…* on the project list opened a box for the name without the keyboard in it: typing did
// nothing till it was clicked, and Enter didn't take the name offered; nor did Esc close the list's windows (found 31 Dec
// 2026).
describe("a project's new name", () => {
  test("its box opens with the keyboard, the name offered picked to type over, and Esc closes it", async () => {
    const src = await Bun.file(new URL("./components/Picker.svelte", import.meta.url)).text();
    expect(src).toContain('<input bind:value={asking.value} use:ready onkeydown={(e) => e.key === "Escape" && (asking = null)}');
    const ready = src.slice(src.indexOf("function ready("), src.indexOf("}", src.indexOf("function ready(")));
    expect(ready).toContain("box.focus();");
    expect(ready).toContain("box.select();");
  });
  test("Esc closes the list's windows, its menu first", async () => {
    const src = await Bun.file(new URL("./components/Picker.svelte", import.meta.url)).text();
    const esc = src.slice(src.indexOf('if (e.key !== "Escape") return;'), src.indexOf("else backupsOf = null;"));
    expect([...esc.matchAll(/if \((\w+)\) \1 = (?:null|false);/g)].map((m) => m[1])).toEqual(["menuOf", "browsing", "showDeleted"]);
  });
});
