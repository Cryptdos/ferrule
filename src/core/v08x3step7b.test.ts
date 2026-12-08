/** v0.8.x3 step 7, second PR: a shared common drawn once, on its home view (E85); Check's line for a view showing no terminals (E86). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { addController, addModule } from "./controllers";
import { newProject, type Element, type Project } from "./model";
import { channelItems, elsewhereByView } from "./modules";
import { addElement, addPlant, connect, deleteElements, deletePage, addPage, placePlantView, setPlantViewTerminals } from "./ops";
import { terminalLabel } from "./terminals";

const shownOf = (el: Element) => String(el.params.show ?? "").split(",").filter(Boolean);
const heading = (el: Element, pin: string) => (JSON.parse(String(el.params.ppins)) as string[][]).find((r) => r[0] === pin)![3];

const lines = (p: Project, view: Element, item = p.plant[0]!) => elsewhereByView(p, view, channelItems(item, view, (t) => terminalLabel(item, t))).lines.map((l) => `${l.at.address}: ${l.text}`);
const onTwoSheets = (p: Project) => checkProject(p).filter((f) => /more than one sheet/.test(f.message));

describe("E85: a common shared by channels on different views is drawn once", () => {
  // Modules' shared commons on runs of channels: v08x4step2.test.ts (v0.8.x4 E94).
  test("plant isn't split (v0.8.x4 E88): its one view shows every terminal, a shared common with them", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const fan = addPlant(p, "", "Fan", ["1", "2", "3"], {
      prefix: "U",
      points: [
        { name: "Run", form: "contact", pins: ["1", "2"], roles: { "1": "common", "2": "no" } },
        { name: "Fault", form: "contact", pins: ["1", "3"], roles: { "1": "common", "3": "nc" } },
      ],
    });
    const one = placePlantView(p, pg, fan.id, [10, 30], ["1", "2"]);
    expect(shownOf(one)).toEqual(["1", "2", "3"]);
    expect(() => placePlantView(p, pg, fan.id, [60, 30], ["3"])).toThrow(/Plant is drawn once/);
  });

  test("KS-01 sheet 5 (v0.8.x4 E94): IO1–IO3 left, IO4–IO8 right; C (5) on the left under IO3, named on the right's line", () => {
    const k = buildKs01(null);
    expect(shownOf(k.parts.uioB)).not.toContain("5");
    expect(shownOf(k.parts.uioA)).toContain("5");
    expect(heading(k.parts.uioA, "5")).toBe("IO3");
    expect(lines(k.project, k.parts.uioB, k.plant.uio)).toEqual(["5-6: IO1–IO3, C (5)"]);
    expect(onTwoSheets(k.project)).toEqual([]);
  });
});

describe("E86: Check says when a module view shows no channels (worded for E94)", () => {
  test("KS-01: an info line for sheet 5's empty DI view, with Show", () => {
    const k = buildKs01(null);
    const f = checkProject(k.project).filter((x) => /shows no channels/.test(x.message));
    expect(f).toEqual([
      { level: "info", message: "Sheet 5: A5-6A's view shows no channels: set its Channels, or delete it", pageId: k.sheets.views.id, ids: [k.parts.diEmpty.id], group: "Plant and controller" },
    ]);
  });

  test("not for plant (v0.8.x4 E88): a plant view shows every terminal, even a plant with none has no line", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const fan = addPlant(p, "", "Fan", [], { prefix: "U" });
    placePlantView(p, pg, fan.id, [10, 30]);
    expect(checkProject(p).filter((x) => /shows no (terminals|channels)/.test(x.message))).toEqual([]);
  });
});
