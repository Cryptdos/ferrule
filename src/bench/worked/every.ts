/**
 * Every wiring of one output to a plant (v0.9 E927), 56,316 of them: how its relays work the plant, by up to three of eight
 * things in its line, where in it they are, volt-free either way round or powered, with a fire override or none, and with
 * another plant off the same relay or none. Asked for 1 Jan 2027: "a matrixed test bench for it with many options in multiple
 * different combinations".
 */
import { pointRef } from "../../core/points";
import { ByHand, bySimulate, sameWays, type Watched } from "./judges";
import { beside, inLine, leavesOf, Panel, type Net } from "./panel";
import type { Drawn } from "./random";

const HOW = ["one relay", "straight", "two relays", "three", "runs while it's off", "the same twice over", "latched", "hand-off-auto", "hand-off-auto on the coil", "either of two", "two in series", "locked out", "changeover"] as const;
const THINGS = ["another output's interlock", "a proving contact", "a fault", "a field contact", "an emergency stop", "a fuse", "a terminal", "an interlock of two things"] as const;
const WHERE = ["before", "after", "either side", "on the coil"] as const;
const LOADS = ["volt-free", "volt-free, the other way round", "powered"] as const;
export interface Wiring {
  how: (typeof HOW)[number];
  things: readonly (typeof THINGS)[number][];
  where: (typeof WHERE)[number];
  load: (typeof LOADS)[number];
  override: boolean;
  second: boolean;
}

/** Up to three of the things, each choice of them once. */
const some: (typeof THINGS)[number][][] = [[]];
for (const [i, a] of THINGS.entries()) {
  some.push([a]);
  for (const [j, b] of THINGS.slice(i + 1).entries()) for (const c of [undefined, ...THINGS.slice(i + j + 2)]) some.push(c ? [a, b, c] : [a, b]);
}
export const WIRINGS: readonly Wiring[] = HOW.flatMap((how) =>
  some.flatMap((things) =>
    (things.length > 1 ? WHERE : things.length ? WHERE.filter((w) => w !== "either side") : WHERE.slice(0, 1)).flatMap((where) =>
      LOADS.flatMap((load) => [false, true].flatMap((override) => [false, true].map((second): Wiring => ({ how, things, where, load, override, second })))),
    ),
  ),
);

/** One of them drawn. */
export function drawWiring(w: Wiring): Drawn {
  const panel = new Panel("contact");
  const thing = (x: (typeof THINGS)[number]): Net => {
    switch (x) {
      case "another output's interlock":
        return (panel.relay("K2", "DO:2"), "N:K2");
      case "a proving contact":
        return (panel.relay("K3", "F:proven"), "K:K3");
      case "a fault":
        return (panel.relay("K4", "F:fault"), "N:K4");
      case "a field contact":
        return "F:direct";
      case "an emergency stop":
        return "ES:stop";
      case "a fuse":
        return "FUSE";
      case "a terminal":
        return "T";
      case "an interlock of two things":
        return (panel.relay("K6", inLine("DO:2", "F:other")), "N:K6");
    }
  };
  const its = w.things.map(thing);
  const coil = w.where === "on the coil" ? its : [];
  const k1 = (...more: Net[]) => panel.relay("K1", inLine("DO:1", ...coil, ...more));
  const core = ((): Net => {
    switch (w.how) {
      case "one relay":
        return (k1(), "K:K1");
      case "straight":
        return "DO:1";
      case "two relays":
        return (k1(), panel.relay("K7", "K:K1"), "K:K7");
      case "three":
        return (k1(), panel.relay("K7", "K:K1"), panel.relay("K8", "K:K7"), "K:K8");
      case "runs while it's off":
        return (k1(), "N:K1");
      case "the same twice over":
        return (k1(), panel.relay("K7", "N:K1"), "N:K7");
      case "latched":
        return (panel.relay("K1", inLine(beside("DO:1", "K:K1"), ...coil, "ES:latch")), "K:K1");
      case "hand-off-auto":
        return (k1(), beside("SEL:1", inLine("SEL:2", "K:K1")));
      case "hand-off-auto on the coil":
        return (panel.relay("K1", inLine(beside("SEL:1", inLine("SEL:2", "DO:1")), ...coil)), "K:K1");
      case "either of two":
        return (k1(), panel.relay("K5", "DO:3"), beside("K:K1", "K:K5"));
      case "two in series":
        return (k1(), panel.relay("K5", "DO:3"), inLine("K:K1", "K:K5"));
      case "locked out":
        return (k1("N:K5"), panel.relay("K5", inLine("DO:3", "N:K1")), "K:K1");
      case "changeover":
        return (k1(), panel.relay("K5", "DO:3"), inLine("K:K1", "N:K5"));
    }
  })();
  const mine = w.where === "on the coil" ? [] : its;
  const first = w.where === "before" ? mine.length : w.where === "after" ? 0 : Math.ceil(mine.length / 2);
  let line = inLine(...mine.slice(0, first), core, ...mine.slice(first));
  if (w.override) (panel.relay("KO", "F:override"), (line = beside(line, "K:KO")));
  const powered = w.load === "powered";
  const fan = panel.add("fan", [powered ? { name: "Enable", form: "powered-in", roles: { A: "signal", B: "return" }, signal: "24 V DC" } : { name: "Enable", form: "dry-in", roles: { A: "common", B: "input" } }], "EF");
  const view = panel.view(fan, [118, 74]);
  panel.wireRelays();
  if (powered) (panel.join(panel.run(line, panel.live()), [view.id, "A"]), panel.join([view.id, "B"], panel.back()));
  else {
    const [a, b] = w.load === "volt-free" ? ["A", "B"] : ["B", "A"];
    panel.join(panel.run(line, [view.id, a!]), [view.id, b!]);
  }
  if (w.second && panel.coils.has("K1")) {
    const it = panel.add("supply fan", [{ name: "Enable", form: "dry-in", roles: { A: "common", B: "input" } }], "SF");
    const v = panel.view(it, [134, 74]);
    panel.join(panel.run("K:K1", [v.id, "A"]), [v.id, "B"]);
  }
  const watched: Watched[] = [{ net: line, ref: pointRef(fan.id, "Enable") }];
  const turn = [1, 2, 3, 4].map((n) => `DO:${n}`);
  const hand = new ByHand(panel, watched, w.how === "locked out");
  const ways = hand.ways(turn, watched);
  const sim = bySimulate(panel, hand, turn, watched);
  const names = (s: Set<string>) => new Set([...s].map((k) => k.slice(0, k.indexOf(">")).replace(":", "")));
  const [on, off] = [names(ways.on), names(ways.off)];
  const straight = new Set(leavesOf(line).filter((x) => x.startsWith("DO:")).map((x) => x.replace(":", "")));
  return {
    panel, plant: fan, point: fan.points![0]!, module: panel.outputs, channels: [1, 2, 3, 4].map((n) => `DO${n}`),
    own: on.size ? new Set([...on, ...[...off].filter((c) => straight.has(c))]) : off,
    on, off, did: [w.how, ...w.things, w.where, w.load, ...(w.override ? ["a fire override"] : []), ...(w.second ? ["another off its relay"] : [])],
    buzzes: hand.buzzes > 0 || sim.odd > 0, apart: !sameWays(ways, sim.ways), states: sim.states,
  };
}
