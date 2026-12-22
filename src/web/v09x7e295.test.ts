/** v0.9 E295: a tag's family is everything up to its unit number. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { newProject } from "../core/model";
import { addPlant } from "../core/ops";
import { familyOf, freeTag, tagFamilies } from "./tagfamilies";

const cp01 = buildCp01(null).project;

/** A project with an FCU family on level 4's north side, units 01 to 14 (08B among them), each with its TT. */
function fcus() {
  const p = newProject("fcu");
  for (const n of ["01", "02", "03", "04", "05", "06", "07", "08", "08B", "09", "10", "11", "12", "13", "14"]) addPlant(p, `FCU-04-N-${n}-TT`, "Room temperature");
  addPlant(p, "FCU-04-S-01-TT", "Room temperature");
  return p;
}

describe("E295: a family is everything up to the unit number", () => {
  test("the unit is the tag's last number, letters after it included; what follows it is kept", () => {
    const fams = ["FCU-04-N", "AHU"];
    expect(familyOf("FCU-04-N-08B-TT", fams)).toEqual({ family: "FCU-04-N", number: "08B", letters: "TT" });
    expect(familyOf("FCU-04-N-01", fams)).toEqual({ family: "FCU-04-N", number: "01", letters: "" });
    // As before for a family of letters alone.
    expect(familyOf("AHU-01-SF", fams)).toEqual({ family: "AHU", number: "01", letters: "SF" });
    expect(familyOf("FCU-04-S-01-TT", fams)).toBeUndefined();
  });

  test("the project's families, from tags typed: a tag Renumber gave makes none", () => {
    const p = fcus();
    expect(tagFamilies(p)).toEqual(["FCU-04-N", "FCU-04-S"]);
    // A Renumber tag (its letters and a sheet-column) isn't a family's: SEF-3-13, B3-13.
    const sef = addPlant(p, "", "Safety extract fan", [], { prefix: "SEF" });
    sef.tag = "SEF-3-13";
    const b = addPlant(p, "", "Sensor", [], { prefix: "B" });
    b.tag = "B3-13";
    expect(tagFamilies(p)).toEqual(["FCU-04-N", "FCU-04-S"]);
    expect(tagFamilies(cp01)).toContain("AHU");
  });

  test("the next free counts on the unit number, as wide as the family's; what follows is kept", () => {
    const p = fcus();
    expect(freeTag(p, "FCU-04-N", "TT")).toBe("FCU-04-N-15-TT");
    expect(freeTag(p, "FCU-04-S", "TT")).toBe("FCU-04-S-02-TT");
    // A unit with a role still free is offered first, as before: 08B has no FS.
    expect(freeTag(p, "FCU-04-N", "FS")).toBe("FCU-04-N-01-FS");
    // With nothing after the number, a family whose tags have none.
    const q = newProject("bare");
    for (const n of ["01", "02"]) addPlant(q, `FCU-04-N-${n}`, "Fan coil");
    expect(freeTag(q, "FCU-04-N", "")).toBe("FCU-04-N-03");
  });

  test("Plant set up offers the family's next free with no letters typed only where the family's tags have none", () => {
    const setUp = readFileSync(new URL("./components/PlantSetUp.svelte", import.meta.url), "utf8");
    expect(setUp.includes("familyBare(editor.project, family")).toBe(true);
  });
});
