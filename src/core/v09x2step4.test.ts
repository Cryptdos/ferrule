import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import { networkData } from "./network";
import { networkDiagram, NET_SHEET_H } from "./networkdraw";
import { plantLabel } from "./ops";

const web = (f: string) => readFileSync(join(import.meta.dir, "../web/components", f), "utf8");

describe("v0.9 E69, E70: the network diagram's boxes say what they are", () => {
  const p = buildKs01(null).project;
  const d = networkDiagram(networkData(p), 146, { height: NET_SHEET_H, part: 0 });
  const ofs = new Set(d.prims.flatMap((x) => (x.of ? [x.of] : [])));
  // By the item since v0.9 E290: a plant's box carries its id, never its tag (two not yet drawn, both U?, aren't one);
  // the controller's, not a plant, its tag.
  const idOfTag = (tag: string) => p.plant.find((x) => !x.module && plantLabel(x) === tag)?.id ?? tag;
  test("each network equipment's, device's and the controller's box carries its item, its words with it", () => {
    for (const tag of ["U18-33", "U18-60", "P18-55", "P20-36", "A5-6"]) expect(ofs.has(idOfTag(tag))).toBe(true);
    const u = d.prims.filter((x) => x.of === idOfTag("U18-60"));
    expect(u.some((x) => x.t === "line" && x.pts.length === 5)).toBe(true);
    expect(u.filter((x) => x.t === "text").map((x) => (x.t === "text" ? x.text : ""))).toContain("Gateway, Ethernet to M-Bus");
  });
  test("a set's or a way back's box isn't a plant's, and carries no tag; network equipment is all tagged", () => {
    expect([...ofs].some((t) => / to /.test(t))).toBe(false);
    const eq = p.plant.filter((x) => x.equipment);
    expect(eq.length).toBeGreaterThan(0);
    for (const q of eq.filter((q) => d.prims.some((x) => x.t === "text" && (x.text === plantLabel(q) || x.text === q.description)))) expect(ofs.has(q.id)).toBe(true);
  });
  test("a sheet's diagram draws as before: the tag is the view's alone", () => {
    expect(web("Prims.svelte")).toContain("data-i={onpick ? i : undefined}");
    expect(web("Prims.svelte")).toContain("const lit = (p: Prim) => (pick !== undefined && p.net === pick) || (pickOf !== undefined && p.of === pickOf);");
  });
});

describe("v0.9 E69: picked network equipment lit on the view's diagram", () => {
  test("the view passes the picked equipment, by the item (v0.9 E290): to the concept, the Draft picking nothing (v0.9 E666)", () => {
    expect(web("NetworkView.svelte")).toContain('<NetTopo {editor} picked={shownPick ? (shownPick.kind === "ctrl" ? "ctrl" : shownPick.id) : ""}');
    // Read only since v0.9 E666: only a network clicked on it is lit.
    expect(web("NetworkView.svelte")).toContain("pick={lit ?? undefined}");
    expect(web("NetworkView.svelte")).not.toContain("pickOf={eqPick");
  });
});

describe("v0.9 E70: a box on the diagram picks it", () => {
  const v = web("NetworkView.svelte");
  test("equipment by the item (v0.9 E290: by its tag before), else the network; the controller's box picks nothing", () => {
    // On the concept (v0.9 E648); the Draft takes a click on a network alone, to light it (v0.9 E666).
    expect(v).toContain("if (q.of && eqById.has(q.of)) return void (equipPick = q.of);");
    expect(v).toContain("canPick={(q) => !!q.net} />");
  });
  test("a box takes a click anywhere inside it, a line on a wider unseen copy, each with the hand", () => {
    const s = web("Prims.svelte");
    expect(s).toMatch(/polyline\.pk\.box \{\s+pointer-events: all;/);
    expect(s).toMatch(/polyline\.hit \{\s+stroke: transparent;\s+stroke-width: 1\.4;/);
    expect(s).toMatch(/\.pk \{\s+cursor: pointer;/);
  });
});
