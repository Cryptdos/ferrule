/** v0.9.x6 PR 4: a label on every device in the panel and one beside it (E253), one list read by Schedules and the pack. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { deviceLabels, LABEL_COLS } from "./devicelabels";
import { gaItemName } from "./ga";
import { inventory } from "./inventory";
import { oneLabel } from "./onelabel.testkit";
import { panSeats } from "./pan";
import { clone, type Project } from "./model";
import { railDrawn } from "./packpages";
import { toCsv } from "./schedules";
import { parseProject } from "./validate";

const all: [string, Project][] = ([["KS-01", buildKs01], ["CP-01", buildCp01], ["CP-02", buildCp02], ["DB-01", buildDb01], ["BMS-01", buildBms01]] as const).map(([n, b]) => [n, b(null).project]);

describe("v0.9 E253: device labels", () => {
  test("a row for each device on a plate, a side or a door, and none twice; none for a strip, a plate, a handle or a part with no tag", () => {
    for (const [name, p] of all) {
      const labels = deviceLabels(p);
      const ids = labels.map((l) => l.id);
      expect([name, ids.length - new Set(ids).size]).toEqual([name, 0]);
      const laid = p.pages.filter((x) => x.surface && x.ga && x.ga.view !== "detail").flatMap((x) => x.gaItems ?? []);
      // A breaker on a pan's ways has none (v0.9 E286).
      const onWays = new Set(panSeats(p).filter((s) => s.seat.pole).map((s) => s.it.id));
      // A strip's on its rail, not an item (v0.9 E397), so isn't among them.
      const want = laid.filter((it) => it.kind === "device" && it.part !== "handle" && !onWays.has(it.id) && (it.refs?.length || it.module || it.tag) && gaItemName(p, it));
      expect([name, want.filter((it) => !ids.includes(it.id)).map((it) => gaItemName(p, it))]).toEqual([name, []]);
      for (const l of labels) expect(l.tag.trim()).not.toBe("");
    }
  });
  test("two each, one for a door device on its back; by where they are, in the order they're fitted", () => {
    const p = all[2]![1];
    const labels = deviceLabels(p);
    expect(labels.filter((l) => !l.back)).toHaveLength(79);
    // One each (v0.9 E345); a door device's inside the door, above it.
    expect([...new Set(labels.map((l) => l.n))]).toEqual([1]);
    expect([...new Set(labels.filter((l) => l.back).map((l) => `${l.where} ${l.n}`))]).toEqual(["Door, inside the door, above it 1"]);
    // CP-02 has no trunking: each one's on the backplate above it (v0.9 E345).
    const rail2 = labels.filter((l) => l.where.split(";")[0] === "Backplate, rail 2").map((l) => l.tag);
    const page = buildPack(p).find((q) => q.title === "On rail 2")!;
    expect(rail2).toEqual(page.rail!.parts.filter((q) => !q.strip).map((q) => q.tag));
    expect(labels.find((l) => l.tag === "Q2-7")).toMatchObject({ label: "DOOR INTERLOCKED ISOLATOR", where: "Backplate, rail 2; no trunking above it: on the backplate above it", n: 1 });
  });
  test("on a pan assembly: its incomer by its place, and a breaker on its ways none (v0.9 E286), the pan's cover naming its way", () => {
    const labels = deviceLabels(oneLabel(clone(all[0]![1])));
    expect(labels.find((l) => l.tag === "F36-54")).toBeUndefined();
    expect(labels.find((l) => l.tag === "Q36-10")).toMatchObject({ where: "Backplate C1, PAN1; no trunking above it: on the backplate above it" });
    expect(labels.find((l) => l.tag === "PAN1")).toMatchObject({ where: "Backplate C1; no trunking above it: on the backplate above it" });
  });
  test("its CSV: the tag alone in the first column", () => {
    const [head, first] = toCsv(deviceLabels(all[2]![1]), LABEL_COLS).split("\n");
    expect(head).toBe("Tag,Label,Where,Quantity");
    // Ferrule's letters (v0.9 E288): more than one take a hyphen, SKT-14-6.
    expect(first!.split(",")[0]).toMatch(/^([A-Z]|[A-Z]{2,3}-)\d+-\d+$/);
  });
  test("one each, on the trunking above it (v0.9 E345): the inventory counts one each; no Second label kept in the file", () => {
    const p = oneLabel(buildKs01(null).project);
    const got = inventory(p).fixings.find((f) => f.what.startsWith("device label"))!;
    expect([got.what, Number(got.n)]).toEqual(["device label, 1 each", deviceLabels(p).length]);
    expect(parseProject(JSON.parse(JSON.stringify({ ...p, layoutRules: { secondLabel: "none" } }))).layoutRules).toBeUndefined();
  });
  // It had another on the device till v0.9 E912: the one it has goes on the trunking above it (v0.9 E345).
  test("the rail's picture shows it where it goes, over everything on the rail", () => {
    for (const [, p] of all) for (const q of buildPack(p).filter((x) => x.rail)) {
      const d = railDrawn(q.rail!);
      const top = Math.min(...d.parts.map((b) => b.box.y));
      for (const b of d.parts) {
        // Every device's one label (v0.9 E345), wherever it goes.
        expect(!!b.label).toBe(!b.part.strip && !!b.part.tag);
        if (b.label) expect(b.label.y + b.label.h).toBeLessThan(top);
      }
    }
  });
  test("a tab of its own in Schedules, with its CSV", () => {
    const s = readFileSync(new URL("../web/components/SchedulesDialog.svelte", import.meta.url), "utf8");
    // A row of the list since v0.9 E332 (a tab before), its count beside it.
    expect(s).toContain('{ key: "labels", name: "Device labels"');
    expect(s).toContain("count: labels.length");
    expect(s).toContain('table("device labels", labels, LABEL_COLS)');
  });
});
