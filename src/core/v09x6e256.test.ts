/** v0.9.x6 PR 4: *Finish and sign off* (E256), the pack's last page, and the project's own *Finishing checks*. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { DEFAULT_FINISHING_CHECKS, DEFAULT_INSPECTION_CHECKS, FINISHING_PARTS, newProject } from "./model";
import { finishPages, thisPack } from "./packend";
import { PLATES_BOTTOM } from "./platesheet";
import { testSheets } from "./testsheets";
import { exportDetails } from "./titleblock";
import { parseProject } from "./validate";

const rows = (pages: ReturnType<typeof finishPages>) => pages.flatMap((p) => p.flatMap((l) => (l.t === "row" ? [l.words.join(" ")] : [])));

describe("v0.9 E256: finish and sign off", () => {
  test("the last page, after the last step and not one itself, every line of the project's checks on it in its four parts", () => {
    for (const { project } of [buildKs01(null), buildCp02(null)]) {
      const pack = buildPack(project);
      const last = pack.at(-1)!;
      expect([last.title, last.step]).toEqual(["Finish and sign off", undefined]);
      expect(pack.filter((q) => q.finish)).toHaveLength(1);
      expect(last.finish!.flatMap((l) => (l.t === "sub" ? [l.text] : []))).toEqual(["Drilling and cutting", "Rail and trunking", "Parts and labels", "The whole panel"]);
      expect(rows([last.finish!])).toEqual(FINISHING_PARTS.flatMap(([k]) => DEFAULT_FINISHING_CHECKS[k]));
    }
  });
  test("the project's own: changed, kept in the file, a part emptied stays empty and leaves the page", () => {
    const p = newProject("t");
    p.finishingChecks.runs = ["Rail earthed"];
    p.finishingChecks.whole = [];
    const q = parseProject(JSON.parse(JSON.stringify(p)));
    expect(q.finishingChecks).toEqual({ ...DEFAULT_FINISHING_CHECKS, runs: ["Rail earthed"], whole: [] });
    expect(rows(finishPages(q))).toContain("Rail earthed");
    expect(finishPages(q)[0]!.flatMap((l) => (l.t === "sub" ? [l.text] : []))).toEqual(["Drilling and cutting", "Rail and trunking", "Parts and labels"]);
    // A new project's are its own, not shared with the next.
    expect(newProject("u").finishingChecks).toEqual(DEFAULT_FINISHING_CHECKS);
  });
  test("a long list goes on over the page, nothing past its foot", () => {
    const p = newProject("t");
    p.finishingChecks.parts = Array.from({ length: 40 }, (_, i) => `Check ${i + 1}${i % 5 ? "" : ", one whose words are long enough to want a second line of the column they're in, so that it's taller than the rest of them"}`);
    const pages = finishPages(p);
    expect(pages.length).toBeGreaterThan(1);
    expect(rows(pages)).toHaveLength(40 + 3 + 2 + 4);
    for (const l of pages.flat()) expect(l.y).toBeLessThanOrEqual(PLATES_BOTTOM);
  });
  test("it says which pack it is: the panel, its revision, its serial number and the day", () => {
    const { project } = buildCp02(null);
    expect(thisPack(exportDetails(project, new Date(2026, 11, 19)))).toBe("CP-02 PLANT ROOM CONTROL PANEL, revision C, serial no. 100-2026-003, exported 19/12/2026");
    const print = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");
    for (const w of ["Built otherwise than this pack says", "Built by", "Checked by", '"Name", "Signed", "Date"']) expect(print).toContain(w);
  });
  test("a new project's inspection checks start with the pack, built to and signed", () => {
    expect(DEFAULT_INSPECTION_CHECKS[0]).toBe("Built to its build pack, and the pack signed");
    expect(JSON.stringify(testSheets(newProject("t")))).toContain("Built to its build pack, and the pack signed");
  });
});
