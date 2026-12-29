import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "../core/model";
import { addPlant } from "../core/ops";
import * as gen from "../core/descfromtag";
import { parseProject } from "../core/validate";

// v0.9 E619 (ruled 28 Dec 2026, 23:58, as on the board; turning round v0.9 E296's *grey until it's kept*): a complete
// inferred description is set as it reads, still following its pattern; *Keep it* goes altogether (10:50: nothing an
// inferred description reads needs keeping), and `descByTag`'s *kept* is no longer made.
const src = (f: string) => readFileSync(join(import.meta.dir, f), "utf8");

describe("v0.9 E619: inferred and complete, it's set", () => {
  test("no keep: inferred is the one state a description following its pattern has", () => {
    expect("keepDescription" in gen).toBe(false);
    const p = newProject("t");
    const a = addPlant(p, "FCU-04-N-001-SA-TT", "FCU Level 04 North 001 - Supply Air Temperature");
    const key = gen.shapeKey(a.tag)!;
    gen.teachFrom(p, a.id);
    gen.savePattern(p, key);
    const b = addPlant(p, "FCU-04-N-002-SA-TT");
    expect(b.descByTag).toBe("worked");
  });
  test("a file's kept read as nothing: kept is no longer made", () => {
    const p = newProject("t");
    const a = addPlant(p, "PSU-01", "24 V DC power supply");
    const raw = JSON.parse(JSON.stringify(p));
    raw.plant.find((x: { id: string }) => x.id === a.id).descByTag = "kept";
    expect(parseProject(raw).plant.find((x) => x.id === a.id)?.descByTag).toBeUndefined();
  });
  test("nowhere grey till it's kept: the step, the list, the grid", () => {
    expect(src("components/DescFromTag.svelte")).not.toContain("Keep it</button>");
    expect(src("components/DescFromTag.svelte")).not.toContain(".desc.worked");
    expect(src("components/DesignList.svelte")).not.toContain("whatWorked");
    expect(src("components/DataGrid.svelte")).not.toContain("td.cell.worked");
    expect(src("components/PlantGrid.svelte")).not.toContain("keepDescription");
    expect(src("components/DuplicateDialog.svelte")).not.toContain("grey till it's kept");
  });
});
