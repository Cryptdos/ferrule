/** v0.8.x13 step 5: a legend plate's own settings (E307); Check warns of a plate too small for its words (E312). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { platesToMake } from "./platemake";
import { checkProject } from "./checks";
import { updateGaItem } from "./ops";

describe("E307: a lamp's own legend plate is set where the lamp is", () => {
  const { project } = buildKs01(null);
  const plates = platesToMake(project);
  // Its words at 6 mm by its warning symbol since v0.9 E27: on two lines, NOT and THROUGH.
  const nt = plates.find((p) => p.kind === "legend" && p.lines.some((l) => l.text === "THROUGH") && p.lines.some((l) => l.text === "NOT"))!;
  test("NOT THROUGH's plate is yellow with 2 holes, grown 2.5 × Ø each end to keep its words clear", () => {
    expect(nt.colour.name).toBe("Yellow, black text");
    expect(nt.fixing).toBe("2 holes");
    // Ø3.2 to start since v0.9 E25, its centres twice that in.
    expect(nt.holes.d).toBe(3.2);
    expect(nt.holes.at).toEqual([[6.4, nt.h / 2], [nt.w - 6.4, nt.h / 2]]);
    // Centred in the room right of its symbol (v0.9 E27).
    const words = nt.lines[0]!;
    expect(words.at[0]).toBeGreaterThan(nt.w / 2);
  });
  test("one left alone is white, black text, adhesive, as before", () => {
    const other = plates.find((p) => p.kind === "legend" && p.lines.some((l) => l.text === "ABOVE"))!;
    expect(other.colour.name).toBe("White, black text");
    expect(other.fixing).toBe("Adhesive");
    expect(other.holes.at).toEqual([]);
  });
  test("set back to adhesive and white, nothing is kept", () => {
    const page = project.pages.find((p) => (p.gaItems ?? []).some((i) => i.legendPlate))!;
    const it = page.gaItems!.find((i) => i.legendPlate)!;
    updateGaItem(project, page.id, it.id, { legendPlate: { colour: "white", fixing: undefined, symbol: undefined, textMm: undefined } });
    expect(it.legendPlate).toBeUndefined();
  });
});

describe("E312: Check warns of a plate too small for its words", () => {
  test("KS-01's LP5 warns; widened, it goes", () => {
    const { project } = buildKs01(null);
    // Since v0.8 E373, judged after wrapping at its spaces, and said with what it needs.
    const lp5 = () => checkProject(project).filter((f) => /LP5's words are too big for its plate: /.test(f.message));
    expect(lp5().length).toBe(1);
    const page = project.pages.find((p) => (p.gaItems ?? []).some((i) => i.kind === "label" && i.plateNo === 5))!;
    const it = page.gaItems!.find((i) => i.kind === "label" && i.plateNo === 5)!;
    updateGaItem(project, page.id, it.id, { w: 200 });
    expect(lp5().length).toBe(0);
  });
});
