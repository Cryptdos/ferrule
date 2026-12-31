/** v0.9 E808 (asked 30 Dec 2026, 21:29): a point wired to nothing is said once, with where it goes; one wired wrong still to review. */
import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { checkProject } from "./checks";
import { clone } from "./model";
import { viewsOf } from "./modules";
import { pointsSchedule } from "./schedules";
import { wiringOf } from "./wiring";

describe("v0.9 E808: a point on a channel, wired to nothing", () => {
  const p = clone(buildCp02(null).project);
  const at = p.plant.flatMap((it) => (it.module ? [] : (it.points ?? []).map((q) => ({ it, q })))).find((x) => x.q.form === "contact" && x.q.channel && wiringOf(p, x.it, x.q).kind === "direct" && viewsOf(p, x.it.id).length === 1)!;
  const { el, page } = viewsOf(p, at.it.id)[0]!;
  const said = () => checkProject(p).filter((f) => f.message.includes(at.it.tag) && f.message.includes(at.q.name) && /wired/.test(f.message)).map((f) => `${f.level}: ${f.message}`);
  test("its wires taken off: one line, saying its channel, and nothing to confirm by hand", () => {
    expect(said()).toEqual([]);
    const own = page.segments.filter((s) => [s.from, s.to].some((r) => r[0] === el.id && at.q.pins.includes(r[1])));
    page.segments = page.segments.filter((s) => !own.includes(s));
    p.conductors = p.conductors.map((c) => ({ ...c, terminals: c.terminals.filter(([id, t]) => !(id === el.id && at.q.pins.includes(t))) }));
    expect(wiringOf(p, at.it, at.q).kind).toBe("unwired");
    const now = said();
    expect(now).toHaveLength(1);
    expect(now[0]).toMatch(/^warning: Output .* isn't wired to anything yet: its channel is \S+/);
    expect(pointsSchedule(p).find((r) => r.tag === at.it.tag && r.point === at.q.name)!.wired).toBe("not wired");
  });
});
