/** v0.9 E289: a step moves on when you answer it, by a pick made by hand, a default picked again included. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { FOLDED, afterPick } from "./stepnext";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
/** What a source holds, said shortly when it doesn't (a whole component in a failure is no help). */
const holds = (s: string, k: string) => (s.includes(k) ? k : `missing: ${k}`);
const steps = src("Steps.svelte");
const plant = src("PlantSetUp.svelte");
const point = src("PointSetUp.svelte");

type S = { key: string; set: boolean };
const done = (s: S) => s.set;
const row = (...keys: [string, boolean][]) => keys.map(([key, set]) => ({ key, set }));

describe("v0.9 E289: the next step after a pick made by hand", () => {
  test("a default picked again on an answered step folds it and opens the next still to answer", () => {
    // *System*'s *No system* on a plant set up already: answered before and after, so nothing moved before E289.
    const s = row(["device", true], ["tag", true], ["system", true], ["connects", false], ["mark", false]);
    expect(afterPick(s, "system", done)).toBe("connects");
  });
  test("it looks past the step picked and then from the top, never opening the one picked again", () => {
    expect(afterPick(row(["a", false], ["b", true], ["c", true]), "b", done)).toBe("a");
    expect(afterPick(row(["a", true], ["b", false], ["c", true]), "b", done)).toBe(FOLDED);
  });
  test("with every step answered, every step folds", () => {
    expect(afterPick(row(["a", true], ["b", true]), "a", done)).toBe(FOLDED);
  });
});

describe("v0.9 E289: the set-ups send their picks to their step", () => {
  test("Steps folds the step a pick was made in and opens the next", () => {
    expect(holds(steps, "use:pickIn={s.key}")).toBe("use:pickIn={s.key}");
    expect(holds(steps, "open = afterPick(steps, key, answered)")).toBe("open = afterPick(steps, key, answered)");
  });
  test("a plant's choices are picks: device, a tag used, system, connects by, protocol, network, mark, power", () => {
    // A plant's device on its page's card since v0.9 E531, not a step.
    for (const k of ["giveTag(proposed), picked(e)", 'saw("system"), picked(e)', 'saw("connects"), picked(e)', 'saw("network"), picked(e)'])
      expect(holds(plant, k)).toBe(k);
    expect(holds(plant, 'onclick={(e) => (set({ mark: m.value }), saw("mark"), m.value !== "other" && picked(e))}')).toBe('onclick={(e) => (set({ mark: m.value }), saw("mark"), m.value !== "other" && picked(e))}');
  });
  test("*Other* keeps Mark open until its letters are typed: it isn't answered till then, and the letters are the pick", () => {
    expect(/v === "other" \? \(plant\.markText\?\.trim\(\) \? `Other: \$\{plant\.markText\.trim\(\)\}` : undefined\)/.test(plant)).toBe(true);
    expect(holds(plant, 'onchange={(e) => (set({ markText: e.currentTarget.value }), e.currentTarget.value.trim() && picked(e))}')).toBe('onchange={(e) => (set({ markText: e.currentTarget.value }), e.currentTarget.value.trim() && picked(e))}');
  });
  test("*Nothing to add* always shows while Information is open, and always ends it", () => {
    expect(plant.includes('{#if fresh}<button onclick={() => saw("info")}>Nothing to add</button>{/if}')).toBe(false);
    expect(holds(plant, '<button onclick={(e) => (saw("info"), picked(e))}>Nothing to add</button>')).toBe('<button onclick={(e) => (saw("info"), picked(e))}>Nothing to add</button>');
  });
  // Its group and form went with v0.9 E319: its IO type and what kind are the picks now.
  test("a point's IO type, what kind, signal, sensor, goes to, channel and Clicked are picks", () => {
    for (const k of ["pickIo(x.value), picked(e)", "pickKind(x), picked(e)", "set({ sensor: kd.value }), picked(e)", "picked(e);", "allocate(p, plant.id, point.name, on ? null"])
      expect(holds(point, k)).toBe(k);
  });
});
