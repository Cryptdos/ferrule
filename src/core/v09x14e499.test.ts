import { describe, expect, test } from "bun:test";
import { DRAFTING_CHARACTERS } from "./fields";

// v0.9 E499: more characters, ℃ № • ✓ ✕ ⌀ ↯ ⊛ ① to ⑨ (as drafted), each with its name; ⌀ beside Ø, which stays.
describe("v0.9 E499: more characters", () => {
  const name = (c: string) => DRAFTING_CHARACTERS.find((x) => x.char === c)?.name;
  test("each added with its name", () => {
    expect(name("℃")).toBe("Degree Celsius");
    expect(name("№")).toBe("Numero");
    expect(name("•")).toBe("Bullet");
    expect(name("✓")).toBe("Tick");
    expect(name("✕")).toBe("Cross");
    expect(name("⌀")).toBe("Diameter sign");
    expect(name("↯")).toBe("Electric shock");
    expect(name("⊛")).toBe("Circled asterisk");
    ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨"].forEach((c, i) => expect(name(c)).toBe(`Circled ${i + 1}`));
  });
  test("⌀ beside Ø, which stays; no character twice", () => {
    const at = (c: string) => DRAFTING_CHARACTERS.findIndex((x) => x.char === c);
    expect(name("Ø")).toBe("Diameter");
    expect(at("⌀")).toBe(at("Ø") + 1);
    expect(new Set(DRAFTING_CHARACTERS.map((x) => x.char)).size).toBe(DRAFTING_CHARACTERS.length);
  });
});
