// v0.9 E411 (3 of 3): Check reads the rail (ruled 13:27 to 17:28): a number on a block of another function (V1, kept at
// 17:28: the panel would be built without the fuse the drawing shows), and a strip over another part or off its rail's
// end; nothing on the arrangement (V32). Show goes into the Terminals window, or to the terminal in Draft.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { checkProject } from "./checks";
import { setBlockLevel } from "./ops";
import { numberSeats, placedStrips } from "./strips";
import { displayTag } from "./tags";

const ks = () => buildKs01(null) as { project: Project; parts: Record<string, { id: string }> };

describe("v0.9 E411: a number on a block of another function", () => {
  test("KS-01's X23: its fused number on a feed-through block, said; Show goes to the terminal in Draft", () => {
    const { project: p, parts } = ks();
    const t = p.pages.flatMap((pg) => pg.elements).find((e) => e.id === parts.x23Fused!.id)!;
    const f = checkProject(p).filter((x) => x.message.includes("is a fused terminal on the drawing"));
    expect(f.map((x) => x.message)).toEqual([`Backplate C2: rail 9: X23's ${displayTag(t, p)} is a fused terminal on the drawing, on a feed-through level (block 1): the panel would be built without the fuse the drawing shows`]);
    expect(f[0]).toMatchObject({ level: "warning", group: "Panel", ids: [t.id] });
    expect(f[0]!.strip).toBeUndefined();
    expect(f[0]!.pageId).toBe(p.pages.find((pg) => pg.elements.includes(t))!.id);
  }, 120000);

  test("the other way round: a plain number on a fused level; a disconnect on a feed-through", () => {
    const { project: p } = ks();
    const x23 = placedStrips(p).find((q) => q.rs.strip === "X23")!;
    const b = x23.rs.pieces.filter((x) => x.kind === "block");
    setBlockLevel(p, x23.page.id, x23.rail.id, "X23", [b[1]!.id], 0, { fn: "fuse" });
    const lines = checkProject(p).map((x) => x.message).filter((m) => m.includes("X23's"));
    expect(lines.some((m) => /is a plain terminal on the drawing, on a fused level \(block 2\): the panel would be built with a fuse the drawing doesn't show$/.test(m))).toBe(true);
    const x19 = placedStrips(p).find((q) => q.rs.strip === "X19")!;
    const k = [...numberSeats(p)].find(([, s]) => s.rs.strip === "X19" && s.block.levels[s.level]!.fn === "disconnect")![1];
    setBlockLevel(p, x19.page.id, x19.rail.id, "X19", [k.block.id], k.level, { fn: "feed" });
    expect(checkProject(p).some((x) => /X19's .* is a disconnect terminal on the drawing, on a feed-through level .*: the panel would be built without the knife the drawing shows$/.test(x.message))).toBe(true);
  }, 120000);

  test("a strip matching its drawing says nothing (nothing on its arrangement, V32)", () => {
    const { project: p } = ks();
    const lines = checkProject(p).map((x) => x.message).filter((m) => /is (a|an) \w+ terminal on the drawing/.test(m));
    expect(lines.filter((m) => !m.includes("X23's"))).toEqual([]);
  }, 120000);
});

describe("v0.9 E411: a strip over a part or off its rail's end, Show into the window", () => {
  test("KS-01's X23 runs off rail 9's end: Show opens it in the Terminals window", () => {
    const { project: p } = ks();
    const x23 = placedStrips(p).find((q) => q.rs.strip === "X23")!;
    const f = checkProject(p).find((x) => x.message === "Backplate C2: rail 9: strip X23 runs off the end of the rail")!;
    expect(f).toMatchObject({ level: "warning", group: "Panel", strip: { page: x23.page.id, rail: x23.rail.id, strip: "X23" } });
  }, 120000);
  test("the Check window's Show on such a line opens the window on the strip", () => {
    const dlg = readFileSync(new URL("../web/components/ChecksDialog.svelte", import.meta.url), "utf8");
    expect(dlg).toContain("{:else if f.strip}");
    expect(dlg).toContain("editor.openStrips(s.page, s.rail, s.strip);");
  });
});
