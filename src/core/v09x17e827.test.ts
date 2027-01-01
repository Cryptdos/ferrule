import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { duplicatePage } from "./ops";
import { elementById, locatedById, settleProject } from "./elementindex";
import type { Project } from "./model";
import { viewsOf } from "./modules";
import { panWays } from "./pan";
import { cableSchedule, ioSchedule, namedCables, plantPointsSchedule, pointsSchedule, terminalSchedule, wireMarkers } from "./schedules";
import { circuitOf, compile } from "./sim";

// E827: what's asked of a drawing over and over (a part by its id, a plant's views, a conductor's ends, the circuit) is gone
// through once while the drawing can't change. A job of eight panels, 279 sheets, took 7 s to open Schedules and 12 to Check
// (31 Dec 2026); 1 and 5 now. Every answer is as it was: worked out loose, from a project nothing's kept for, or kept.

const text = JSON.stringify(buildKs01(null).project);
const loose = JSON.parse(text) as Project;
const kept = JSON.parse(text) as Project;
settleProject(kept);

describe("a long drawing, looked through once", () => {
  test("a plant's views, a part and its sheet: the same found", () => {
    for (const it of loose.plant) expect(viewsOf(kept, it.id).map((v) => [v.el.id, v.page.id, v.address])).toEqual(viewsOf(loose, it.id).map((v) => [v.el.id, v.page.id, v.address]));
    for (const el of loose.pages.flatMap((pg) => pg.elements)) {
      expect(locatedById(kept, el.id)?.page.id).toBe(locatedById(loose, el.id)!.page.id);
      expect(elementById(kept, el.id)?.id).toBe(el.id);
    }
    expect(locatedById(kept, "none")).toBeNull();
    expect(viewsOf(kept, "none")).toEqual([]);
    // Each asker's own list: one that sorts it or adds to it changes no other's.
    const some = kept.plant.find((x) => viewsOf(kept, x.id).length > 1)!;
    viewsOf(kept, some.id).pop();
    expect(viewsOf(kept, some.id)).toHaveLength(viewsOf(loose, some.id).length);
  });
  test("every schedule, and Check: the same said", () => {
    for (const of of [terminalSchedule, cableSchedule, namedCables, wireMarkers, ioSchedule, plantPointsSchedule, pointsSchedule, checkProject]) expect(of(kept) as unknown).toEqual(of(loose) as unknown);
    expect([...panWays(kept)]).toEqual([...panWays(loose)] as never);
  });
  test("the circuit's one while it can't change, and made again for a project that can", () => {
    expect(circuitOf(kept)).toBe(circuitOf(kept));
    expect(circuitOf(loose)).not.toBe(circuitOf(loose));
    const [a, b] = [circuitOf(kept), compile(loose)];
    expect(a.links.map((l) => [l.a, l.b, l.el])).toEqual(b.links.map((l) => [l.a, l.b, l.el]));
    expect([...a.railNodes]).toEqual([...b.railNodes]);
  });
  test("twelve times the sheets is about twelve times the work, not a hundred and forty-four", () => {
    const one = buildCp01(null).project;
    const long = JSON.parse(JSON.stringify(one)) as Project;
    const ids = long.pages.filter((x) => !x.surface).map((x) => x.id);
    for (let i = 0; i < 11; i++) for (const id of ids) duplicatePage(long, id, []);
    /** The work it is, not the time it waits for a busy machine to do it in: this thread's own, the least of three. */
    const took = (p: Project) => Math.min(...[1, 2, 3].map(() => {
      const at = process.threadCpuUsage();
      for (const of of [cableSchedule, wireMarkers, ioSchedule, plantPointsSchedule]) of(p);
      const { user, system } = process.threadCpuUsage(at);
      return (user + system) / 1000;
    }));
    took(one);
    // Here 24 ms and 186; it was 62 and 1,130.
    expect(took(long)).toBeLessThan(Math.max(800, took(one) * 14));
  }, 60000);
});
