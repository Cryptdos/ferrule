/** v0.9 E306: a point's Terminals step lists all the plant's terminals, to tick. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject } from "./model";
import { addPlant, addPointPin, tickPointPin } from "./ops";
import { pointOfPin } from "./points";

function fan() {
  const p = newProject("t");
  const it = addPlant(p, "EF-1", "Extract fan", ["1", "2", "3", "4"], {
    points: [
      { name: "Enable", form: "powered-in", pins: [] },
      { name: "Fault", form: "contact", pins: ["3", "4"] },
    ],
  });
  return { p, id: it.id, it: () => p.plant.find((x) => x.id === it.id)! };
}
const pins = (f: ReturnType<typeof fan>, name: string) => f.it().points!.find((q) => q.name === name)!.pins;

describe("E306: terminals ticked on a point", () => {
  test("ticking ties it to the point, in the plant's order; the name link underneath agrees", () => {
    const f = fan();
    tickPointPin(f.p, f.id, "Enable", "2", true);
    tickPointPin(f.p, f.id, "Enable", "1", true);
    expect(pins(f, "Enable")).toEqual(["1", "2"]);
    expect(pointOfPin(f.it()).get("1")).toBe("Enable");
  });
  test("ticking one on another point moves it; unticking frees it from this point only", () => {
    const f = fan();
    tickPointPin(f.p, f.id, "Enable", "3", true);
    expect(pins(f, "Enable")).toEqual(["3"]);
    expect(pins(f, "Fault")).toEqual(["4"]);
    tickPointPin(f.p, f.id, "Enable", "3", false);
    expect(pins(f, "Enable")).toEqual([]);
    expect(pins(f, "Fault")).toEqual(["4"]);
    // Both its points stay (E292).
    expect(f.it().points!.map((q) => q.name)).toEqual(["Enable", "Fault"]);
  });
  test("New terminal adds the next number to the plant, ticked", () => {
    const f = fan();
    expect(addPointPin(f.p, f.id, "Enable")).toBe("5");
    expect(f.it().terminals).toEqual(["1", "2", "3", "4", "5"]);
    expect(pins(f, "Enable")).toEqual(["5"]);
  });
  test("the step lists every terminal, a tick each; another point's in grey; New terminal at its foot", () => {
    const s = readFileSync(new URL("../web/components/PointTerminals.svelte", import.meta.url), "utf8");
    // Its index for a row's place to drop on since v0.9 E529: its place in its plant's list, the rows its own, the free and
    // the commons of its other points since v0.9 E611.
    expect(s).toContain("{#each rows as t (t)}");
    expect(s).toContain("{@const i = item.terminals.indexOf(t)}");
    // Its name beside it, typed over in place, since v0.9 E530: the tick named for screen readers.
    expect(s).toContain('<input type="checkbox" checked={mine} onchange={(e) => tickPin(t, e.currentTarget.checked)} aria-label="{terminalName(t, point.name)} on {point.name}" />');
    expect(s).toContain('<span class="was">moved from {moved[t]}</span>');
    expect(s).toContain(">+ New terminal</button>");
  });
});
