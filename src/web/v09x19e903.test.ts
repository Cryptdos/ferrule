import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { tick } from "svelte";
import { dragPan, keepAbout, spaceHeld, wheelZoom } from "./panzoom";

const read = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const rail = read("TermRail.svelte");
const win = read("TerminalsWindow.svelte");

/** A box that scrolls, as far as these need one: 400 × 200 of a picture `w` × `h`. */
class Box extends EventTarget {
  scrollLeft = 0;
  scrollTop = 0;
  clientWidth = 400;
  clientHeight = 200;
  held = new Set<number>();
  classes = new Set<string>();
  classList = { add: (c: string) => void this.classes.add(c), remove: (c: string) => void this.classes.delete(c), toggle: (c: string, on: boolean) => void (on ? this.classes.add(c) : this.classes.delete(c)) };
  constructor(public scrollWidth: number, public scrollHeight: number) {
    super();
  }
  setPointerCapture(id: number) {
    this.held.add(id);
  }
  releasePointerCapture(id: number) {
    this.held.delete(id);
  }
  /** What a press lands on, for `closest`. */
  on = "";
  closest(sel: string) {
    return this.on && sel.split(", ").includes(this.on) ? this : null;
  }
}
const as = (b: Box) => b as unknown as HTMLElement;
const send = (b: Box, type: string, more: Record<string, unknown> = {}) => {
  const e = Object.assign(new Event(type, { cancelable: true }), { button: 0, pointerId: 1, clientX: 0, clientY: 0, ...more });
  b.dispatchEvent(e);
  return e;
};

describe("v0.9 E903: one zoom and one drag, the Network's and the rail's", () => {
  test("a drag moves the picture, the pointer's point staying under it; a press that moves under 4 px picks, and a drag picks nothing", async () => {
    const b = new Box(1000, 200);
    b.scrollLeft = 300;
    dragPan(as(b), { space: () => false });
    // Under 4 px: a press, and its click goes through.
    send(b, "pointerdown", { clientX: 100, clientY: 50 });
    send(b, "pointermove", { clientX: 102, clientY: 52 });
    send(b, "pointerup", { clientX: 102, clientY: 52 });
    expect([b.scrollLeft, send(b, "click").defaultPrevented, b.held.size]).toEqual([300, false, 0]);
    // A drag.
    send(b, "pointerdown", { clientX: 100, clientY: 50 });
    send(b, "pointermove", { clientX: 40, clientY: 50 });
    expect([b.scrollLeft, b.classes.has("panning"), b.held.has(1)]).toEqual([360, true, true]);
    send(b, "pointerup", { clientX: 40, clientY: 50 });
    expect([b.scrollLeft, send(b, "click").defaultPrevented, b.classes.has("panning"), b.held.size]).toEqual([360, true, false, 0]);
    // The next press is a press.
    await new Promise((r) => setTimeout(r, 1));
    expect(send(b, "click").defaultPrevented).toBe(false);
  });
  test("the left button, the middle, or Space with the left over what's its own; never the right, nor by its tools", () => {
    let space = false;
    const b = new Box(1000, 200);
    dragPan(as(b), { space: () => space, leave: ".tools", own: ".card" });
    const moved = (button: number, on: string) => {
      b.scrollLeft = 100;
      b.on = on;
      send(b, "pointerdown", { button, clientX: 50 });
      send(b, "pointermove", { clientX: 30 });
      send(b, "pointerup");
      return b.scrollLeft !== 100;
    };
    expect([moved(0, ""), moved(1, ""), moved(2, "")]).toEqual([true, true, false]);
    expect([moved(0, ".card"), moved(1, ".card")]).toEqual([false, true]);
    space = true;
    expect([moved(0, ".card"), moved(0, ".tools")]).toEqual([true, false]);
  });
  test("a grab cursor only where there's somewhere to move it to", () => {
    const whole = new Box(400, 200);
    dragPan(as(whole), { space: () => false });
    send(whole, "pointermove");
    const long = new Box(900, 200);
    dragPan(as(long), { space: () => false });
    send(long, "pointermove");
    expect([whole.classes.has("canmove"), long.classes.has("canmove")]).toEqual([false, true]);
  });
  test("the wheel, in and out about the pointer; over a menu it's the menu's", () => {
    const b = new Box(400, 200);
    const got: [number, number, number][] = [];
    wheelZoom(as(b), { leave: ".menu", by: (k, x, y) => void got.push([Math.round(k * 1000) / 1000, x, y]) });
    expect(send(b, "wheel", { deltaY: -100, clientX: 30, clientY: 20 }).defaultPrevented).toBe(true);
    send(b, "wheel", { deltaY: 100, clientX: 30, clientY: 20 });
    b.on = ".menu";
    expect(send(b, "wheel", { deltaY: 100 }).defaultPrevented).toBe(false);
    expect(got).toEqual([[1.1, 30, 20], [0.909, 30, 20]]);
  });
  test("what's under the pointer stays under it as it's zoomed", async () => {
    // A picture 500 × 100 at 1 to 1, its box at 10, 20 on the screen.
    let z = 2;
    const b = new Box(1000, 200);
    b.scrollLeft = 120;
    b.scrollTop = 10;
    const body = { getBoundingClientRect: () => ({ left: 10 - b.scrollLeft, top: 20 - b.scrollTop, width: 500 * z, height: 100 * z }) } as unknown as Element;
    const under = (x: number, y: number) => [(x - (10 - b.scrollLeft)) / z, (y - (20 - b.scrollTop)) / z];
    const was = under(210, 70);
    keepAbout(as(b), body, z, 5, () => void (z = 5), 210, 70);
    await tick();
    await Promise.resolve();
    expect(z).toBe(5);
    expect(under(210, 70)[0]).toBeCloseTo(was[0]!, 6);
    expect(under(210, 70)[1]).toBeCloseTo(was[1]!, 6);
  });
  test("Space is the picture's, not a box's or a button's", () => {
    const e = (on: string) => ({ key: " ", code: "Space", target: { closest: (s: string) => (on && s.includes(on) ? {} : null) } }) as unknown as KeyboardEvent;
    expect([spaceHeld(e("")), spaceHeld(e("input")), spaceHeld(e("button"))]).toEqual([true, false, false]);
    expect(spaceHeld({ key: "a", code: "KeyA", target: null } as unknown as KeyboardEvent)).toBe(false);
  });
});

describe("v0.9 E903: the rail's picture (read as source)", () => {
  test("it opens with the whole rail in view, in till a block's as wide as the pane is high, out to the whole of it", () => {
    expect(rail).toContain("Math.min((height - 6) / H, pane ? (pane - 6) / W : Infinity)");
    expect(rail).toContain("const most = $derived(Math.max(fit, height / 6));");
    expect(rail).toContain("use:wheelZoom={{ by: zoomBy }}");
    expect(rail).toContain("use:dragPan={{ space: () => space }}");
    expect(win).toContain("bind:zoom height={railH}");
  });
  test("Fit alone at the end of its row, on the 2D picture's", () => {
    expect(win).toContain('{#if tab === "2d"}<span class="zoom"><button class:on={zoom === 0}');
    expect(win).not.toMatch(/"[24]:1"/);
  });
});
