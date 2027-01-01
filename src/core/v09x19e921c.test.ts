import { describe, expect, test } from "bun:test";
import { setWires } from "./ops";
import type { Element, Segment } from "./model";
import { sizesPanel } from "./sizes.testkit";
import { noStepDowns, sizeOfLeg } from "./wiresizes";

/** A repeatable run of numbers, 0 to n − 1. */
const dice = (seed: number) => { let s = seed * 2654435761 + 1; return (n: number) => { s = (Math.imul(s ^ (s >>> 15), 2246822519) ^ (s >>> 13)) >>> 0; return s % n; }; };
const SIZES = ["0.75", "1.0", "1.5", "2.5", "4", "6", "10"];
const most = (xs: string[]) => xs.reduce((a, b) => (parseFloat(b) > parseFloat(a) ? b : a));

/**
 * v0.9 E921, at random: circuits down a sheet, each a chain of parts off L to a lamp and back to N, sizes set by hand on some
 * of their wires, and what each wire should come to worked out along the chain by itself, as it'd be done on paper.
 */
describe("v0.9 E921: every wire's size against the same worked out by hand, at random", () => {
  test("three hundred panels, some circuits through a double-pole breaker and some sharing a neutral", () => {
    let wires = 0;
    let taken = 0;
    let stepped = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const r = dice(seed);
      const [line, neutral] = [SIZES[3 + r(4)]!, SIZES[3 + r(4)]!];
      const k = sizesPanel([line, neutral]);
      const { p, pg, rails, foot, put, w, on } = k;
      const strip = { params: { strip: "X1" } };
      const want: [Segment, string][] = [];
      const hands: [Segment, string][] = [];
      const atRail: string[] = [];
      const shareAt = r(3) === 0 ? put("terminal", 70, 78, strip) : undefined;
      const shared: (string | undefined)[] = [];
      /** What lands on the shared terminal; and whether any terminal on the neutral has a size each side. */
      const landing: string[] = [];
      let down = false;
      const n = 1 + r(3);
      for (let c = 0; c < n; c++) {
        const x = 20 + 40 * c;
        const twoPole = r(3) === 0;
        /** The chain on the live's side, and the terminals on its way back. */
        const parts: [Element, string, string][] = [];
        if (twoPole) parts.push([k.breaker(x, 2), "1", "2"]);
        const kinds = [() => [k.breaker(x + r(9)), "1", "2"], () => [put("fuse", x + r(9), 30), "1", "2"], () => [put("terminal", x + r(9), 34, strip), "1", "2"], () => [put("contact", x + r(9), 40), "13", "14"], () => [put("isolator", x + r(9), 46, { params: { poles: 1 } }), "1", "2"]] as (() => [Element, string, string])[];
        for (let i = r(4); i > 0; i--) parts.push(kinds[r(kinds.length)]!());
        const lamp = put("lamp", x, 60);
        const back = Array.from({ length: r(3) }, (_, i) => put("terminal", x + 2, 64 + 4 * i, strip));
        // Wired: down to the lamp, then back.
        const live: Segment[] = [];
        let at: readonly [Element, string] = on(rails[0]!, x);
        for (const [e, a, b] of parts) { live.push(w(at, [e, a])); at = [e, b]; }
        live.push(w(at, [lamp, "+V"]));
        const ret: Segment[] = [];
        at = [lamp, "-V"];
        for (const t of back) { ret.push(w(at, [t, "1"])); at = [t, "2"]; }
        const q = twoPole ? parts[0]![0] : undefined;
        const joins = !q && shareAt && r(2) === 0;
        ret.push(w(at, q ? [q, "4"] : joins ? [shareAt, "1"] : on(foot, x + 2)));
        const over = q ? w(on(rails[1]!, x + 2), [q, "3"]) : undefined;
        // One set on the live, or two; and now and then one on the way back.
        const own = live.map(() => "");
        for (let i = r(3); i > 0; i--) own[r(live.length)] = SIZES[r(SIZES.length)]!;
        const mine = ret.map(() => "");
        const where = r(ret.length);
        // Not straight past the breaker on its neutral's pole: the live's would take that one too.
        if (r(5) === 0 && !(q && where === ret.length - 1)) mine[where] = SIZES[r(SIZES.length)]!;
        // By hand: down the live.
        let [size, hand] = [line, false];
        const sizes = live.map((_, i) => { if (own[i] && own[i] !== size) { size = own[i]!; hand = true; } else if (own[i] === size) own[i] = ""; return { size, hand }; });
        live.forEach((s, i) => { want.push([s, sizes[i]!.size]); if (own[i]) hands.push([s, own[i]!]); });
        const load = sizes.at(-1)!;
        const top = sizes[0]!;
        // And back: as the lamp's live where that's set by hand, as far as a size of its own on the way, then as it was.
        const mate = q && own[1] ? own[1] : undefined;
        const base = mate ?? neutral;
        const last = ret.length - 1;
        const plain = ret.map((_, i) => (mate && i === last ? mate : load.hand ? load.size : base));
        const set = mine.findIndex(Boolean);
        if (set >= 0 && mine[set] === plain[set]) mine[set] = "";
        const i0 = mine.findIndex(Boolean);
        const got = ret.map((_, i) => (i0 < 0 ? plain[i]! : i === i0 ? mine[i0]! : i < i0 ? (load.hand ? load.size : mine[i0]!) : base));
        if (i0 >= 0) hands.push([ret[i0]!, mine[i0]!]);
        ret.forEach((s, i) => want.push([s, got[i]!]));
        if (over) { want.push([over, top.hand ? top.size : neutral]); atRail.push(top.hand ? top.size : neutral); }
        else if (joins) { shared.push(i0 >= 0 ? undefined : load.hand ? load.size : undefined); landing.push(got[last]!); }
        else atRail.push(got[last]!);
        if (!q && got.some((z, i) => i > 0 && z !== got[i - 1])) down = true;
        if (load.hand) taken++;
      }
      if (shareAt) {
        const s = w([shareAt, "2"], on(foot, 70));
        const size = shared.length && shared.every(Boolean) ? most(shared as string[]) : neutral;
        want.push([s, size]);
        atRail.push(size);
        if (landing.some((z) => z !== size)) down = true;
      }
      for (const [s, size] of hands) setWires(p, pg.id, [s.id], { size });
      for (const [s, size] of want) expect(sizeOfLeg(p, s).size, `seed ${seed}, ${s.from.join(":")} to ${s.to.join(":")}`).toBe(size);
      wires += want.length;
      // And E928: told of the neutral where its places differ and no terminal steps it down, and nowhere else.
      const told = noStepDowns(p).some((x) => x.line.name === "N");
      expect(told, `seed ${seed}: ${atRail.join(" ")}`).toBe(new Set(atRail).size > 1 && !down);
      if (told) stepped++;
    }
    expect([wires > 2500, taken > 150, stepped > 60]).toEqual([true, true, true]);
  });
});
