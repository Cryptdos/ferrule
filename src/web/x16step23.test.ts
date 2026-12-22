/** v0.8.x16 step 23: E347, interlocks and expectations built step by step in the fly-out. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { addInterlock, addInterlockCondition, updateInterlock } from "../core/design";
import { describeInterlock } from "../core/interlocks";
import { things } from "../core/points";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("E347: an interlock can name a part", () => {
  test("a coil, de-energised, then any of a point; its never expectations follow; said in its own words", () => {
    const { project: p } = buildCp01(null);
    const sf = p.plant.find((x) => x.tag === "AHU-01-SF")!;
    const coil = things(p).find((t) => t.kind === "part" && t.onWord === "energised")!;
    const il = addInterlock(p, sf.id, "Enable", { ref: coil.ref, on: false });
    const dmp = p.plant.find((x) => x.tag === "AHU-01-DMP-01")!;
    addInterlockCondition(p, sf.id, il.id, { ref: `plant:${dmp.id}:Open`, on: true });
    updateInterlock(p, sf.id, il.id, { join: "or" });
    const made = p.expectations.filter((x) => x.interlock === il.id);
    expect(made).toHaveLength(2);
    expect(made[0]!.when[1]).toEqual({ ref: coil.ref, on: false });
    expect(describeInterlock(p, sf, sf.interlocks!.find((x) => x.id === il.id)!)).toContain(`never on while ${coil.name} de-energised or `);
  });
  test("never itself, and never something that isn't on or off", () => {
    const { project: p } = buildCp01(null);
    const sf = p.plant.find((x) => x.tag === "AHU-01-SF")!;
    expect(() => addInterlock(p, sf.id, "Enable", { ref: `plant:${sf.id}:Enable`, on: true })).toThrow("can't be interlocked against itself");
    expect(() => addInterlock(p, sf.id, "Enable", { ref: "no-such-part", on: true })).toThrow("Pick a point or a part that can be on or off");
  });
});

describe("E347: built a step at a time", () => {
  const b = src("RuleBuilder.svelte");
  test("an interlock's Condition, Its state, Another? (Done, + all of, + any of)", () => {
    expect(b).toContain('label: mode === "interlock" ? (i ? `Condition ${i + 1}` : "Condition")');
    expect(b).toContain('label: "Its state"');
    expect(b).toContain('label: "Another?"');
    // Done a pick that moves the step on since v0.9 E319's sweep (P14).
    for (const t of ['onclick={(e) => (another(), picked(e))}>Done</button>', '>+ all of</button>', '>+ any of</button>']) expect(b).toContain(t);
  });
  test("an expectation's Kind (set by itself), Should be, When, Its state, Another? (+ and, + or), Note", () => {
    expect(b).toContain('label: "Kind"');
    expect(b).toContain("auto: kinds.length === 1");
    expect(b).toContain('label: "Should be"');
    for (const t of ['>+ and</button>', '>+ or</button>']) expect(b).toContain(t);
    expect(b).toContain('label: "Note"');
  });
  test("As it reads under the steps; Done saves it", () => {
    expect(b).toContain('<p class="reads"><span class="k">As it reads</span> {reads}</p>');
    expect(b).toContain('<button class="primary" disabled={!ready} onclick={save}>Done</button>');
  });
  test("what a condition names: searched, grouped, never itself or one already in it", () => {
    const c = src("ThingChips.svelte");
    for (const g of ['"Points"', '"Coils"', '"Contacts"', '"Push buttons"']) expect(c).toContain(g);
    expect(b).toContain("exclude={[self, ...d.conds.filter((_, j) => j !== i).map((c) => c.ref)]}");
  });
  test("each existing one a line as it reads, with Change and ✕, Check's finding under it", () => {
    const s = src("RuleSection.svelte");
    expect(s).toContain('<span class="txt">{describeInterlock(editor.project, plant, il)}</span>');
    expect(s).toContain('<button class="link" onclick={() => (building = il.id)}>Change</button>');
    expect(s).toContain('{#each fs as f, i (i)}<p class="said {f.level}">');
    expect(src("PointFly.svelte")).toContain('<RuleSection {editor} mode="interlock" {plant} {point} />');
  });
});
