/** v0.9 E897: a window in a tile beside the sheet, in Design, which shows no tiles: its button brings it out floating there. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

describe("v0.9 E897: in Design, a window in a tile floats, and its tile's kept", () => {
  const e = src("./editor.svelte.ts");
  const v = src("./components/EditorView.svelte");
  test("its button says whether it's in sight, and brings it out or puts it away there, its tile as it was", () => {
    expect(v).toContain('if (tile && bench === "design") editor.overDesign[name] = !editor.overDesign[name];\n    else if (tile) editor.closeTile(tile);');
    expect(v).toContain('(!inTile.has(name) || (bench === "design" && editor.overDesign[name]))');
    for (const n of ["checks", "schedules", "logic", "devices", "project", "settings", "chars"]) {
      expect(v).not.toContain(`active={!!open.${n}}`);
      expect(v).toContain(`active={editor.inSight("${n}")}`);
    }
  });
  test("whatever opens one there opens it where it's seen: a device gone to, a finding shown, a schedule, the logic", () => {
    for (const n of ["devices", "checks", "schedules", "distribution", "logic"]) expect(e).not.toContain(`this.open.${n} = true`);
    expect(e).toContain('if (this.mode === "design" && this.windowTile(name)) this.overDesign[name] = true;');
    expect(src("./components/DesignView.svelte")).toContain('{#if editor.checkBack && !editor.inSight("checks")}');
  });
});
