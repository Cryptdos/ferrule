/** v0.9.x5 step 18: universal IO's colour, *Generate* folded, a lamp put in a button, and a button that can't be lit (E198 to E201). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { deviceById, syncDoorDevices } from "./ga";
import { newProject } from "./model";
import { addElement, addProjectDevice, setDevices, tieLamp, updateElement } from "./ops";
import { renumber } from "./renumber";
import { displayTag } from "./tags";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

describe("v0.9 E200: a lamp put in a push button keeps its own device and tag till the button has an illuminated device", () => {
  function setUp() {
    const p = newProject("t");
    const pg = p.pages[0]!;
    const pb = addElement(p, pg.id, "pushbutton", [40, 20], { label: "START" });
    const lamp = addElement(p, pg.id, "lamp", [60, 40], { label: "RUNNING" });
    renumber(p);
    updateElement(p, pg.id, lamp.id, { tag: "H7" });
    updateElement(p, pg.id, lamp.id, { params: { locked: true } });
    const own = addProjectDevice(p, { name: "Lamp 24 V", maker: "", part: "", kind: "lamp", w: 30, h: 30, d: 50, va: 2, takes: { v: 24, kind: "ac" } });
    lamp.device = own.id;
    return { p, pg, pb, lamp, own };
  }
  const now = (s: ReturnType<typeof setUp>) => (syncDoorDevices(s.p), [s.lamp.device, s.lamp.tag, s.lamp.params.locked]);
  test("picked with the button's device not set: nothing of the lamp's is wiped, through a Renumber and an edit, and taken out it's as it was", () => {
    const s = setUp();
    tieLamp(s.p, s.lamp.id, s.pb.id);
    expect(now(s)).toEqual([s.own.id, "H7", true]);
    renumber(s.p);
    expect(now(s)).toEqual([s.own.id, "H7", true]);
    // One part with its button meanwhile: it reads as the button's.
    expect(displayTag(s.lamp, s.p)).toBe(displayTag(s.pb, s.p));
    tieLamp(s.p, s.lamp.id, null);
    expect([now(s), displayTag(s.lamp, s.p)]).toEqual([[s.own.id, "H7", true], "H7"]);
  });
  test("the button given an illuminated device: the lamp's is that, and its own tag goes", () => {
    const s = setUp();
    tieLamp(s.p, s.lamp.id, s.pb.id);
    const lit = addProjectDevice(s.p, { name: "Illuminated push button", maker: "", part: "", kind: "pushbutton", w: 30, h: 40, d: 60, illuminated: true });
    setDevices(s.p, [`el:${s.pb.id}`], lit.id);
    expect(now(s)).toEqual([lit.id, "", undefined]);
    // As it does at once where the button has one already.
    const t = setUp();
    const lit2 = addProjectDevice(t.p, { name: "Illuminated push button", maker: "", part: "", kind: "pushbutton", w: 30, h: 40, d: 60, illuminated: true });
    t.pb.device = lit2.id;
    tieLamp(t.p, t.lamp.id, t.pb.id);
    expect(now(t)).toEqual([lit2.id, "", undefined]);
    // Let go, it isn't left with a push button's.
    tieLamp(t.p, t.lamp.id, null);
    syncDoorDevices(t.p);
    expect(deviceById(t.p, t.lamp.device)).toBeUndefined();
  });
});

describe("v0.9 E198: universal IO has a colour of its own, cyan", () => {
  const palette = read("web/palette.css");
  const set = (t: string) => new RegExp(`html\\[data-theme="${t}"\\]\\s*\\{([\\s\\S]*?)\\}`).exec(palette)![1]!;
  test("a token in each theme, as ruled but for light's, darker so its words read on their ground", () => {
    for (const [t, v] of [["light", "#007189"], ["dark", "#29c5e6"], ["solarized-light", "#2aa198"], ["solarized-dark", "#2aa198"]]) expect(set(t!)).toContain(`--cyan: ${v};`);
    // Light's, 4.5 to 1 or more.
    const lum = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i]!, 0);
    const bg = /--cyan-bg: (#[0-9a-f]{6})/.exec(set("light"))![1]!;
    expect((lum(bg) + 0.05) / (lum("#007189") + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
  test("on the UIO and UI pills, the Needs line's, and a universal module's head; mixed fixed types stay grey", () => {
    expect(read("web/components/TypeBadge.svelte")).toMatch(/\.ui,\s*\.uio \{\s*color: var\(--cyan\);/);
    // The Needs line's universal kinds are their badges since v0.9 E359.
    expect(read("web/components/NeedsLine.svelte").match(/<TypeBadge type="UIO" \/>/g)!.length).toBe(2);
    const c = read("web/components/ControllerView.svelte");
    expect(c).toContain('every((k) => k === "UI" || k === "UIO")) return "io-uio"');
    expect(c).toMatch(/\.phead\.io-uio \{\s*background: var\(--cyan-bg\);/);
    expect(c).toMatch(/\.phead\.io-mixed \{\s*background: var\(--raised\);/);
    expect(c).not.toContain('class="uio"');
  });
});

describe("v0.9 E199 and E201", () => {
  test("a module's Generate is folded to a line once it has terminals, and open while it has none", () => {
    const b = read("web/components/TerminalsBody.svelte");
    expect(b).toContain("genHand?.id === id ? genHand.open : !item?.terminals.length");
    expect(b).toContain("aria-expanded={genOpen}");
  });
  test("a button whose device isn't Illuminated says so on its Device line, and is greyed in a lamp's list with the same words", () => {
    const b = read("web/components/Props.svelte");
    expect(b).toContain("{#if notLit(one)}");
    // Its list a row's drop-down (v0.9 E414): one not illuminated greyed (an option off), with the same words.
    expect(b).toContain('...(notLit(x.b) && x.b.id !== master?.el.id ? { off: "Its device isn\'t ticked Illuminated" } : {})');
    expect(b.match(/Not illuminated</g)!.length).toBe(1);
    expect(b).toContain('": Not illuminated"');
  });
});
