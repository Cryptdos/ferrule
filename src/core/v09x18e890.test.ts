/** v0.9 E890: the channel the drawing takes a point to is offered first, and picking it says how it goes there. */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { goesTo, pointType } from "./design";
import { withElementIndex } from "./elementindex";
import { clone, type Project } from "./model";
import { moduleSheets } from "./modulesheets";
import { WIRED, channelChoices, drawnTo, pointsWiredTo, putOnChannel, wiredTo } from "./wiredchannels";
import { wiredChannels, wiringOf } from "./wiring";

const cp02 = buildCp02(null).project;
const plant = (p: Project, tag: string) => p.plant.find((x) => x.tag === tag)!;
const point = (p: Project, tag: string, name: string) => plant(p, tag).points!.find((x) => x.name === name)!;

/** Every point of a project let go of its channel and said to stay in the panel, as a drawing made before Design was used has them. */
function bare(p: Project): Project {
  const q = clone(p);
  for (const it of q.plant) if (!it.module) for (const x of it.points ?? []) if (pointType(x.form)) (delete x.channel, delete x.confirmed, (x.goesTo = "panel"));
  return q;
}

describe("v0.9 E890: a point's channel, from the drawing", () => {
  test("by a relay: first in the list, and picked it's by a relay on that channel", () => {
    const p = bare(cp02);
    const [it, q] = [plant(p, "HP-02"), point(p, "HP-02", "Fault")];
    expect(wiredTo(p, it, q)).toMatchObject({ text: "A22-7 DI10", relay: "R8-51" });
    const list = channelChoices(p, it, q);
    expect(list[0]).toMatchObject({ text: "A22-7 DI10", group: WIRED, says: "via R8-51" });
    expect(list.filter((x) => x.text === "A22-7 DI10").length).toBe(1);
    expect(list[1]!.group).toMatch(/^A\d+-\d+ · \S+ · \d+ free$/);
    putOnChannel(p, it.id, "Fault", list[0]!.wired!);
    expect([goesTo(q), wiringOf(p, it, q).kind]).toEqual(["relay", "via"]);
    // On it already, there's nothing to offer.
    expect(wiredTo(p, it, q)).toBeUndefined();
  });

  test("the other way about: a channel's list has the point its contact stands for, one said to stay in the panel or not", () => {
    const p = bare(cp02);
    const m = plant(p, "A22-7");
    withElementIndex(p, () => {
      expect(pointsWiredTo(p, m, m.points!.find((x) => x.name === "DI10")!).map((x) => `${x.plant.tag} ${x.point.name} ${x.w.relay}`)).toEqual(["HP-02 Fault R8-51"]);
      expect(pointsWiredTo(p, m, m.points!.find((x) => x.name === "DI16")!)).toEqual([]);
    });
  });

  test("every point of both control panels that's on a channel is found from the drawing alone, and is wired there by Check's own rules", () => {
    for (const from of [cp02, buildCp01(null).project]) {
      const p = bare(from);
      const points = from.plant.flatMap((it) => (it.module ? [] : (it.points ?? []).filter((q) => q.channel).map((q) => ({ it, q }))));
      const found = withElementIndex(p, () => points.map(({ it, q }) => { const [i, x] = [p.plant.find((y) => y.id === it.id)!, p.plant.find((y) => y.id === it.id)!.points!.find((y) => y.name === q.name)!]; return { all: wiredChannels(p, i, x), first: wiredTo(p, i, x) }; }));
      expect(points.length).toBeGreaterThan(50);
      // None confirmed by hand (v0.9 E927): however many relays and contacts are between, the one it's on is the one it's offered.
      points.forEach(({ q }, i) => {
        expect(found[i]!.all.some((x) => x.module === q.channel!.module && x.channel === q.channel!.point)).toBe(true);
        expect(found[i]!.first).toMatchObject({ module: q.channel!.module, channel: q.channel!.point });
      });
      expect(withElementIndex(from, () => points.filter(({ it, q }) => !["direct", "via"].includes(wiringOf(from, it, q).kind)).map(({ it, q }) => `${it.tag} ${q.name}`))).toEqual([]);
    }
  }, 60000);

  test("all of them at once, each on a channel of its own, and nothing left to put there", () => {
    const p = bare(cp02);
    const list = withElementIndex(p, () => drawnTo(p));
    expect(new Set(list.map((x) => `${x.w.module} ${x.w.channel}`)).size).toBe(list.length);
    for (const x of list) putOnChannel(p, x.plant.id, x.point.name, x.w, x.w);
    withElementIndex(p, () => {
      expect(drawnTo(p)).toEqual([]);
      expect(list.every((x) => ["direct", "via"].includes(wiringOf(p, x.plant, x.point).kind))).toBe(true);
    });
    // A point to a channel has it whichever way it's got to, as the example has them; heat pump 2's two enables among them, each
    // behind the other's interlock (v0.9 E859).
    for (const it of cp02.plant) if (!it.module) for (const q of it.points ?? []) if (q.channel) expect(point(p, it.tag, q.name).channel).toEqual(q.channel);
  });

  test("a channel with something else on it isn't offered, wired there or not", () => {
    const p = bare(cp02);
    const other = plant(p, "LIFT-1");
    const m = plant(p, "A22-7");
    const take = other.points![0]!;
    delete take.goesTo;
    take.channel = { module: m.id, point: "DI10" };
    expect(wiredTo(p, plant(p, "HP-02"), point(p, "HP-02", "Fault"))).toBeUndefined();
  });

  test("Place sheets leaves its relay's room under the module for a point by a relay, its plant on a sheet of its own", () => {
    const p = clone(cp02);
    const m = plant(p, "A22-7");
    for (const pg of p.pages) pg.elements = pg.elements.filter((e) => !(e.symbol === "plant-view" && e.params.plant === m.id));
    const made = () => moduleSheets(p).filter((r) => r.module === m.id).map((r) => r.count);
    expect(made()).toEqual([16]);
    // As field devices wired straight to it, they'd take two.
    for (const it of p.plant) for (const q of it.points ?? []) if (q.channel?.module === m.id) delete q.goesTo;
    expect(made()).toEqual([8, 8]);
  });
});
