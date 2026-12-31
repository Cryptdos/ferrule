/** v0.9 E837: the undo list holds what differs between its steps, not the whole project for each. */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildCp02 } from "../bench/cp02";
import { moveElements } from "../core/ops";
import { Steps } from "./steps";

/** The same numbers every run. */
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe("Steps", () => {
  test("come off as they went on, whatever changed between them", () => {
    const r = random(7);
    const some = (n: number) => Array.from({ length: n }, () => String.fromCharCode(97 + Math.floor(r() * 26))).join("");
    let s = some(90_000);
    const steps = new Steps();
    const kept: string[] = [];
    for (let i = 0; i < 120; i++) {
      steps.push(s);
      kept.push(s);
      const at = Math.floor(r() * s.length);
      const end = Math.min(s.length, at + Math.floor(r() * (i % 9 === 0 ? 60_000 : 300)));
      // Something put in, taken out, changed; everything, now and then; nothing at all.
      if (i % 10 === 4) continue;
      s = i % 30 === 29 ? some(70_000) : s.slice(0, at) + some(Math.floor(r() * 400)) + s.slice(end);
      if (i % 40 === 39) s = "";
      if (!s) s = i % 80 === 79 ? "" : some(20);
    }
    expect(steps.length).toBe(120);
    for (let i = 0; i < 20; i++) steps.shift();
    for (const was of kept.slice(20).reverse()) expect(steps.pop() === was).toBe(true);
    expect(steps.pop()).toBeUndefined();
    expect(steps.length).toBe(0);
  });

  test("a part nudged 60 times on CP-02 holds little more than CP-02", async () => {
    await AvoidLib.load();
    const p = buildCp02(AvoidLib.getInstance()).project;
    const page = p.pages.find((x) => x.number === 7)!;
    const el = page.elements.find((e) => e.symbol === "text") ?? page.elements[0]!;
    const steps = new Steps();
    const kept: string[] = [];
    for (let i = 0; i < 60; i++) {
      const s = JSON.stringify(p);
      steps.push(s);
      kept.push(s);
      moveElements(p, page.id, [el.id], [i % 2 ? 1 : -1, 0]);
    }
    const whole = kept[0]!.length;
    expect(steps.held).toBeLessThan(whole * 4);
    expect(kept.reduce((n, x) => n + x.length, 0)).toBeGreaterThan(whole * 55);
    for (const was of kept.reverse()) expect(steps.pop() === was).toBe(true);
  }, 60_000);
});
