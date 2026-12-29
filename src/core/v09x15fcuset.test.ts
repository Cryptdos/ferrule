import { describe, expect, test } from "bun:test";
import { addPlant } from "./ops";
import { newProject, type PlantItem } from "./model";
import { fits, savePattern, shapeKey, tagParts, teachFrom, teachWord, teaches, workOut } from "./descfromtag";

// The description generator's drafts (v0.9 E597, E612, E613, E618, E620, E622, E623, E628, E630, E631, E633), run on the
// FCU test set of `docs/design-descgen.md` §8: thousands of FCUs, seeded so it's the same each time, generic (R45). On it,
// taught from FCU-01-N-001-SA-TT and FCU-20-N-01-592-SA-TT and every code given, as the board was validated (12:04).
function bigSet(): string[] {
  let seed = 0x5eed;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const pad = (n: number, w: number) => String(n).padStart(w, "0");
  const floors = [...Array.from({ length: 12 }, (_, i) => pad(i + 1, 2)), "15", "20", "25", "50", "75", "99", "100", "150", "250", "500", "999", "GF", "B1", "B2"];
  const sides = ["N", "S", "E", "W", "NE", "NW", "SE", "SW"];
  const points: [string, number][] = [["SA-TT", 0.9], ["RA-TT", 0.9], ["FAN", 0.85], ["CONDENSE", 0.7], ["RM-TT", 0.4], ["CHW-VLV", 0.35], ["LTHW-VLV", 0.25], ["FLT-DP", 0.3], ["FAN-SPD", 0.2], ["PIR", 0.15], ["SP", 0.15]];
  const tags = new Set<string>();
  for (const f of floors)
    for (const sd of sides) {
      const units = new Set(["001"]);
      while (units.size < 3) units.add(pad(1 + Math.floor(rnd() * 999), 3));
      for (const u of units) {
        const base = `FCU-${f}-${sd}-${u}`;
        tags.add(base);
        for (const [pt, chance] of points) if (rnd() < chance) tags.add(`${base}-${pt}`);
      }
    }
  for (const f of ["20", "25", "50"])
    for (const sd of sides)
      for (const a of ["01", "02"]) {
        const base = `FCU-${f}-${sd}-${a}-${pad(1 + Math.floor(rnd() * 999), 3)}`;
        tags.add(base);
        for (const pt of ["SA-TT", "RA-TT", "FAN"]) tags.add(`${base}-${pt}`);
      }
  for (const t of ["FCU-4-N-001", "FCU-4-N-001-SA-TT", "FCU-03-N-012A", "FCU-03-N-012A-SA-TT", "FCU-01-N-001-TT", "FCU-02-E-007-CHW-VLV-POS"]) tags.add(t);
  return [...tags];
}

/** Every code's words, as a designer would give them: sides, an ending's qualifiers and its endings. */
const SIDES: Record<string, string> = { N: "North", S: "South", E: "East", W: "West", NE: "North East", NW: "North West", SE: "South East", SW: "South West" };
const QUALIFIERS: Record<string, string> = { SA: "Supply Air", RA: "Return Air", RM: "Room", CHW: "Chilled Water", LTHW: "Low Temperature Hot Water", FLT: "Filter", FAN: "Fan" };
const ENDINGS: Record<string, string> = { TT: "Temperature", FAN: "Fan", CONDENSE: "Condensate", VLV: "Valve", DP: "Differential Pressure", SPD: "Speed", PIR: "Occupancy", SP: "Setpoint" };
/** What a tag reads as, worked out here apart from the generator, by the teachers' words and the codes above. */
function expected(tag: string): string {
  const parts = Object.fromEntries(tagParts(tag)!.map((p) => [p.place, p.text]));
  const four = "f3" in parts;
  const head = four ? `FCU Level ${parts.f1} ${SIDES[parts.f2!]} Area ${parts.f3} Unit ${parts.unit}` : `FCU Level ${parts.f1} ${SIDES[parts.f2!]} ${parts.unit}`;
  const tail = [parts.end2 ? QUALIFIERS[parts.end2] : "", parts.end ? ENDINGS[parts.end] : ""].filter(Boolean).join(" ");
  return tail ? `${head} - ${tail}` : head;
}

describe("the FCU test set (design-descgen.md §8)", () => {
  const p = newProject("fcu");
  const tags = bigSet();
  const items = new Map<string, PlantItem>();
  for (const t of tags) items.set(t, addPlant(p, t));
  // Two layouts, each taught from one plant's words, reviewed and saved; then every code found on its tags given.
  const three = items.get("FCU-01-N-001-SA-TT")!;
  const four = items.get(tags.find((t) => t.startsWith("FCU-20-N-01-") && t.endsWith("-SA-TT"))!)!;
  three.description = "FCU Level 01 North 001 - Supply Air Temperature";
  four.description = `FCU Level 20 North Area 01 Unit ${tagParts(four.tag)!.find((x) => x.place === "unit")!.text} - Supply Air Temperature`;
  for (const it of [three, four]) {
    teachFrom(p, it.id);
    savePattern(p, shapeKey(it.tag)!);
  }
  for (const key of [shapeKey(three.tag)!, shapeKey(four.tag)!])
    for (const t of tags.filter((x) => shapeKey(x) === key))
      for (const part of tagParts(t)!) {
        const words = part.place === "f2" ? SIDES : part.place === "end2" ? QUALIFIERS : part.place === "end" ? ENDINGS : undefined;
        const pat = p.tagPatterns![key]!;
        if (words?.[part.text] && pat.words[part.place]?.[part.text] === undefined && pat.segs.some((s) => !("t" in s) && s.place === part.place)) teachWord(p, key, part.place, part.text, words[part.text]);
      }

  test("a few thousand, no two tags alike, two layouts, each a pattern taught by one plant", () => {
    expect(tags.length).toBeGreaterThan(4000);
    expect(new Set(tags).size).toBe(tags.length);
    expect(Object.keys(p.tagPatterns!).sort()).toEqual(["FCU-·-·-·…", "FCU-·-·…"]);
    expect(teaches(p, three)).toBe(true);
    expect(teaches(p, four)).toBe(true);
  });
  test("every inferred row exactly what its pattern makes, and what it should read, floor, side, area and unit", () => {
    let n = 0;
    for (const it of items.values()) {
      if (!it.descByTag) continue;
      n++;
      expect(it.description).toBe(workOut(p.tagPatterns![shapeKey(it.tag)!]!, it.tag).text);
      expect(it.description).toBe(expected(it.tag));
    }
    expect(n).toBe(tags.length - 3);
  });
  test("none outside its pattern followed; no code left to answer", () => {
    const outside = items.get("FCU-02-E-007-CHW-VLV-POS")!;
    expect(fits(p.tagPatterns![shapeKey(outside.tag)!]!, outside.tag)).toBe(false);
    expect(outside.descByTag).toBeUndefined();
    expect(outside.description).toBe("");
    for (const it of items.values()) if (it.descByTag) expect(workOut(p.tagPatterns![shapeKey(it.tag)!]!, it.tag).gaps.filter((g) => g.gap === "new")).toEqual([]);
  });
  test("the edges: a floor with no nought, a unit with a letter, TT alone, an FCU's own tag", () => {
    expect(items.get("FCU-4-N-001")!.description).toBe("FCU Level 4 North 001");
    expect(items.get("FCU-03-N-012A-SA-TT")!.description).toBe("FCU Level 03 North 012A - Supply Air Temperature");
    expect(items.get("FCU-01-N-001-TT")!.description).toBe("FCU Level 01 North 001 - Temperature");
    expect(items.get("FCU-01-N-001")!.description).toBe("FCU Level 01 North 001");
  });
});
