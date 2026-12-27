/** v0.9.x14 PR 6: Put in number order in the strip's settings (v0.9 E547, as drafted). Found on 0.9.153: hidden under ···. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { stripRows } from "./termpage";

const win = readFileSync(new URL("../web/components/TerminalsWindow.svelte", import.meta.url), "utf8");

describe("v0.9 E547: Put in number order in the strip's settings", () => {
  test("a button row of the strip's settings, Put in number order, an action (no ↗), its why saying what it does", () => {
    const { project } = buildKs01(null);
    const row = stripRows(project, "X7").find((r) => r.id === "s.order")!;
    expect(row).toMatchObject({ label: "Number order", value: "Put in number order", editor: { kind: "link", to: "numberOrder", act: true } });
    expect(row.why).toContain("into number order, each by its lower level's first number (R56)");
    expect(win).toContain('onlink={(to) => to === "numberOrder" && apply((p) => stripInNumberOrder(p, at().page, at().rail, strip))}');
  });
  test("the ··· goes, holding nothing else", () => {
    expect(win).not.toContain(">···</button>");
    expect(win).not.toContain("moreOpen");
  });
});
