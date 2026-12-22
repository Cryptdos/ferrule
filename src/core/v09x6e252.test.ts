/** v0.9.x6 PR 4: *Tick when done* (E252), at the foot of a step's last page: the project's *Finishing checks*, each where it belongs. */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack, type PackPage } from "./buildpack";
import { panelPlates, plateRect } from "./ga";
import { newProject, type Project } from "./model";
import { addGaItem, ensurePanel, setLayoutRules, setPanelSize } from "./ops";
import { DONE, doneRows, footOf, listColumns, markFrame, pageKey } from "./packpages";
import { textWidth } from "./textwidth";

const ks = buildKs01(null).project;
const of = (p: Project, title: RegExp) => buildPack(p).filter((q) => title.test(q.title));
const DRILL = ["Every hole and cut edge deburred", "Anti-corrosion treatment on all bare metal", "Swarf cleared"];
// On the trunking to start (v0.9 E286).
const LABELS = "Device labels on: one on it, one on the trunking above it or to its left, as the layout shows";
const job = (q: PackPage) => `${q.title.replace(" (continued)", "")}|${q.of.replace(/ \((part|pass) .*\)$/, "")}`;

describe("v0.9 E252: tick when done", () => {
  test("once a step, on its last page; none on the front pages, the last two, or where there's nothing to do before the next", () => {
    for (const p of [ks, buildCp01(null).project, buildCp02(null).project]) {
      const pack = buildPack(p);
      pack.forEach((q, i) => {
        if (pack[i + 1] && job(pack[i + 1]!) === job(q)) expect([q.title, q.of, q.done]).toEqual([q.title, q.of, undefined]);
      });
      for (const q of pack.filter((x) => x.legend || x.inventory || x.together || x.finish)) expect(q.done).toBeUndefined();
      // Marking out anything but a plate leaves nothing to tick.
      for (const q of pack.filter((x) => x.title === "Mark out" && !x.of.startsWith("Backplate"))) expect(q.done).toBeUndefined();
    }
  });
  test("drilling and cutting out: deburred, treated, swarf cleared, not paint", () => {
    for (const q of [...of(ks, /^Drill /), ...of(ks, /^Cut out/)].filter((x) => x.done)) expect(q.done).toEqual(DRILL);
    expect(of(ks, /^Drill /).filter((x) => x.done).length).toBe(new Set(of(ks, /^Drill /).map(job)).size);
    expect(JSON.stringify(buildPack(ks))).not.toMatch(/\bpaint/i);
  });
  test("rail and trunking: its own lines, then drilling's; nothing of trunking where there's none", () => {
    expect(of(ks, /^Rail and trunking/).find((q) => q.of === "Backplate C1")!.done).toEqual(["Tight, level and square", "Trunking lids cut", "Trunking drilled out over the plate's fixings", ...DRILL]);
    // Inside the door there's rail alone; and only a plate has fixings of its own under it.
    expect(of(ks, /^Rail and trunking/).find((q) => q.of === "Door: inside")!.done).toEqual(["Tight, level and square", ...DRILL]);
    expect(of(ks, /^Rail and trunking/).find((q) => q.of === "Left side")!.done).toEqual(["Tight, level and square", "Trunking lids cut", ...DRILL]);
  });
  test("Ferrule's own two, only where they apply: laid out before drilling, and trunking within 60 mm of a plate's edge", () => {
    const p = newProject("t");
    ensurePanel(p);
    setPanelSize(p, { w: 600, h: 800, d: 250 });
    const plate = panelPlates(p)[0]!;
    const { w, h } = plateRect(plate.ga!, p.panel);
    expect(of(p, /^Mark out/).filter((q) => q.done)).toEqual([]);
    const tr = addGaItem(p, plate.id, { kind: "trunking", x: 60, y: 60, w: w - 120, h: 40 });
    expect(of(p, /^Mark out/)[0]!.done).toEqual(["Rail, trunking and the biggest parts laid on it, before anything is drilled"]);
    const said = () => of(p, /^Rail and trunking/)[0]!.done!.some((l) => l.includes("over the plate's fixings"));
    expect(said()).toBe(false);
    tr.x = 59;
    expect(said()).toBe(true);
    Object.assign(tr, { x: 60, y: h - 60 - 39 });
    expect(said()).toBe(true);
    // Neither is on the last page.
    expect(JSON.stringify(buildPack(p).at(-1)!.finish)).not.toMatch(/laid on it|plate's fixings/);
  });
  test("what fits parts: held and labelled, by *Second label*; label plates by their own line; a strip has its markers", () => {
    expect(of(ks, /^On rail 12$/)[0]!.done).toEqual(["Every part held, the right way up", LABELS]);
    expect(of(ks, /^Screwed down$/).find((q) => q.of === "Left side")!.done).toEqual([...DRILL, "Every part held, the right way up", LABELS]);
    expect(of(ks, /^The door: label plates/).filter((q) => q.done).map((q) => q.done)).toEqual([["Label plates on, as the drawings"]]);
    expect(of(ks, /^The door: what's fitted/).at(-1)!.done).toEqual(["Every part held, the right way up", "Device labels on: one on the back of each"]);
    expect(of(ks, /terminal strip X0/).at(-1)!.done).toEqual(["Every part held, the right way up"]);
    // Glands have no tag, so no label.
    expect(of(ks, /^The bottom: what's fitted/).at(-1)!.done).toEqual(["Every part held, the right way up"]);
    const p = buildKs01(null).project;
    setLayoutRules(p, { secondLabel: "backplate" });
    expect(of(p, /^On rail 12$/)[0]!.done![1]).toBe("Device labels on: one on it, one on the backplate above it, or on the trunking where it can't be seen there");
    setLayoutRules(p, { secondLabel: "none" });
    expect(of(p, /^On rail 12$/)[0]!.done![1]).toBe("Device labels on");
  });
  test("the project's own list: a line changed there changes at its steps and on the last page", () => {
    const p = buildKs01(null).project;
    p.finishingChecks.drilling = ["Edges filed"];
    const pack = buildPack(p);
    expect(pack.filter((q) => q.title.startsWith("Drill") && q.done).every((q) => q.done!.join() === "Edges filed")).toBe(true);
    expect(JSON.stringify(pack.at(-1)!.finish)).toContain("Edges filed");
    p.finishingChecks.drilling = [];
    expect(buildPack(p).filter((q) => q.title.startsWith("Drill") && q.done)).toEqual([]);
  });
  test("its lines flow across the page, none on another or past its edge, and the page's own things stay over it", () => {
    const rows = doneRows([...DRILL, "Every part held, the right way up", LABELS]);
    for (const [i, a] of rows.entries()) {
      expect(a.x + DONE.box + textWidth(a.text, 2.4)).toBeLessThanOrEqual(DONE.w);
      const b = rows[i + 1];
      if (b && b.row === a.row) expect(b.x).toBeGreaterThan(a.x + DONE.box + textWidth(a.text, 2.4));
    }
    for (const p of [ks, buildCp02(null).project]) for (const q of buildPack(p).filter((x) => x.done && x.marks && x.list && !x.drawn)) {
      const key = pageKey(q);
      expect(listColumns(q.list!, key.marks.length + key.forms.length, footOf(q)).fits).toBe(true);
      const f = markFrame(q);
      expect(f.y + f.view.h * f.k).toBeLessThanOrEqual(footOf(q) + 0.01);
    }
  });
});
