/** v0.9 E229: a part found by what it's used as, and where to look for what isn't a part. */
import { describe, expect, test } from "bun:test";
import { findParts } from "./partfind";
import { pickItem } from "./partkeys";
import type { Editor } from "./editor.svelte";
import { newProject } from "../core/model";
import { addElement } from "../core/ops";

const list = (q: string, bench: "draft" | "annotate" = "draft") => findParts(bench, q).groups.flatMap(([, f]) => f.map((x) => `${x.item.name}${x.use ? `: ${x.use}` : ""}`));
const first = (q: string, bench: "draft" | "annotate" = "draft") => {
  const f = findParts(bench, q).first;
  return f && `${f.item.name}${f.use ? `: ${f.use}` : ""}`;
};
const ISOLATOR = "Isolator / MCB / contactor";

describe("v0.9 E229: a part found by what it's used as", () => {
  test("the seven words that found nothing: each finds its part, or says where it is", () => {
    expect(list("breaker")).toEqual([`${ISOLATOR}: Circuit breaker / MCB`, `${ISOLATOR}: Motor protection breaker`]);
    expect(first("relay")).toBe("Coil: Relay");
    expect(list("switch")).toEqual(expect.arrayContaining([ISOLATOR, "Selector", "Contact"].map((n) => expect.stringContaining(n))));
    expect(first("RCD")).toBe(`${ISOLATOR}: RCD / RCBO`);
    expect(first("light")).toBe("Indicator lamp");
    expect(findParts("draft", "heater").where).toEqual({ text: "It's plant:", go: "plant" });
    expect(findParts("draft", "pan").where).toEqual({ text: "It's placed in", go: "panel" });
  });

  test("a part whose own name matches comes first, so Enter still picks it", () => {
    expect([first("earth"), first("terminal"), first("contact"), first("fuse"), first("coil")]).toEqual(["Earth", "Terminal", "Contact", "Fuse", "Coil"].map((n) => expect.stringMatching(new RegExp(`^${n}`))));
    expect(first("contactor")).toBe(ISOLATOR);
    expect(first("mcb")).toBe(ISOLATOR);
  });

  test("the everyday words", () => {
    const words: [string, string][] = [["beacon", "Indicator lamp"], ["sounder", "Indicator lamp"], ["thermostat", "Contact: Temperature"], ["e-stop", "Push button: Emergency stop"], ["estop", "Push button: Emergency stop"], ["emergency stop", "Push button: Emergency stop"], ["ground", "Earth"], ["timer", "Coil: Timer"], ["level", "Contact: Level"], ["pressure", "Contact: Pressure"], ["commando", "Socket outlet: Commando"]];
    for (const [q, want] of words) expect([q, first(q)]).toEqual([q, want]);
    expect(first("note", "annotate")).toBe("Text");
  });

  test("only what says what a part is: not a colour, a size or a way round", () => {
    expect(list("earth").some((x) => /rail|block: /i.test(x) && !/Earth block/.test(x))).toBe(false);
    expect(list("title", "annotate")).toEqual([]);
    expect(list("green-yellow")).toEqual([]);
    expect(list("blue")).toEqual([]);
  });

  test("plant and what's placed in Panel say where they are, and so does the other list's", () => {
    for (const q of ["motor", "fan", "pump", "valve", "damper", "power supply", "Pumps"]) expect([q, findParts("draft", q).where?.go]).toEqual([q, "plant"]);
    for (const q of ["DIN rail", "trunking"]) expect([q, findParts("draft", q).where?.go]).toEqual([q, "panel"]);
    expect(findParts("draft", "call-out").where).toEqual({ text: "Call-out is in", go: "annotate" });
    expect(findParts("annotate", "fuse").where).toEqual({ text: "Fuse is in", go: "draft" });
    expect(findParts("draft", "zzz")).toEqual({ groups: [], first: null, where: null });
  });

  test("nothing typed: the list as it's drawn", () => {
    expect(list("").slice(0, 4)).toEqual(["Contact", "Push button", "Selector", ISOLATOR]);
  });

  test("rcbo and Enter, then a click: an RCBO", () => {
    const f = findParts("draft", "rcbo").first!;
    const e = { tool: "select", placeSymbol: null as string | null, placeParams: {} as Record<string, string> };
    pickItem(e as unknown as Editor, "draft", f.item.key, { params: f.params });
    expect([e.tool, e.placeSymbol, e.placeParams]).toEqual(["place", "isolator", { function: "rcd" }]);
    const p = newProject("t");
    expect(addElement(p, p.pages[0]!.id, e.placeSymbol!, [40, 40], { params: e.placeParams }).params.function).toBe("rcd");
    // Picked again, it's put down; another use of the same part is picked up.
    pickItem(e as unknown as Editor, "draft", f.item.key, { params: { function: "breaker" }, toggle: true });
    expect([e.tool, e.placeParams.function]).toEqual(["place", "breaker"]);
  });
});
