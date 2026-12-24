/** v0.9.x7 PR 7: a fuse terminal's hinged carrier (E283). */
import { describe, expect, test } from "bun:test";
import { stripModel, type StripBit } from "./partmodels";
import { TERMINAL_CSS } from "./models3d";
import { terminalColour } from "./devices";
import { bounds, type Solid } from "./solids";

const words = (ss: Solid[]) => ss.flatMap((s) => (s.t === "text" ? [s.s] : []));
const bit = (type: StripBit["type"], colour?: string, n = 1): StripBit => ({ kind: "block", w: type === "fuse" ? 8.2 : 5.2, h: 60, levels: 1, type, says: String(n), n, ...(colour ? { colour } : {}) });

describe("v0.9 E283: a fuse terminal's hinged carrier", () => {
  test("black to start, a carrier on its front with its slot, LINE by its top and LOAD by its foot; its marker at its field side's end (v0.9 E413)", () => {
    expect(terminalColour(undefined, "fuseTerminal")).toBe("Bk");
    const m = stripModel({ w: 8.2, h: 60, d: 45 }, [bit("fuse", TERMINAL_CSS.Bk, 4)]);
    expect(m.some((s) => s.t === "prism" && s.c === TERMINAL_CSS.Bk)).toBe(true);
    // Its carrier, standing out of its front.
    const carrier = m.find((s) => s.t === "prism" && s.c === "#1b1d20")!;
    expect(bounds([carrier]).z[1]).toBeCloseTo(45 * 1.2, 5);
    expect(words(m)).toEqual(expect.arrayContaining(["LINE", "LOAD", "4"]));
    // Its marker at its field side's end, on its deck (v0.9 E413: on its carrier before); its window red while it's blown.
    const marker = m.find((s) => s.t === "text" && s.s === "4")!;
    expect(marker.t === "text" && marker.z).toBeLessThan(45 * 1.2);
    expect(marker.t === "text" && marker.at[1]).toBeLessThan(60 * 0.12);
    expect(m.some((s) => s.t === "box" && s.shows === "blown4" && s.on === "#ff2d20")).toBe(true);
  });
  test("its colour its device's where set, as any terminal's (E273); a feed-through beside it beige", () => {
    const m = stripModel({ w: 13.4, h: 60, d: 45 }, [bit("plain", TERMINAL_CSS.Be, 1), bit("fuse", TERMINAL_CSS.Rd, 2)]);
    expect(m.filter((s) => s.t === "prism" && (s.c === TERMINAL_CSS.Be || s.c === TERMINAL_CSS.Rd)).length).toBe(2);
    // A feed-through has no carrier.
    expect(words(stripModel({ w: 5.2, h: 60, d: 45 }, [bit("plain")]))).not.toContain("LINE");
  });
});
