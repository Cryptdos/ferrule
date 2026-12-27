/** v0.9.x14 PR 6: the strip's settings named Strip Settings (v0.9 E548, as drafted). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { placedStripRows, stripRows } from "./termpage";
import { placedStrips } from "./strips";

const win = readFileSync(new URL("../web/components/TerminalsWindow.svelte", import.meta.url), "utf8");

describe("v0.9 E548: Strip Settings", () => {
  test("the link and the category it opens both Strip Settings", () => {
    expect(win).toContain('<button class="link" onclick={() => ((pageOf = "strip"), (picked = []))}>Strip Settings</button>');
    expect(win).not.toContain("The strip's settings");
    const { project } = buildKs01(null);
    const rows = stripRows(project, "X7");
    expect([...new Set(rows.filter((r) => r.id !== "s.dflt").map((r) => r.category))]).toEqual(["Strip Settings"]);
    // A strip picked on Panel keeps its own grid's *The strip* (E410): another place, not the window's settings.
    const ps = placedStrips(project).find((q) => q.rs.strip === "X7")!;
    expect(placedStripRows(project, ps)[0]!.category).toBe("The strip");
  });
});
