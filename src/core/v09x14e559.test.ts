/**
 * v0.9.x14 PR 7: a push-in strip's group marker in its brackets' middle (v0.9 E559, as drafted). Found on 0.9.153: a
 * push-in bracket's group marker ran from its markers' end to its small round hole, so it moved when the strip's
 * markers' side did; a screw strip's sits in its bracket's middle.
 */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { bracketAnatomy, PUSH_BRACKET_L, SCREW_BRACKET_L } from "./termmodels3d";
import { bracketShapes } from "./termdraw";
import { placedStrips, stripSettingsOf } from "./strips";
import { stripModel } from "./partmodels";

const marker = (conn: "push" | "screw", side: "field" | "panel" | "both", L: number) => bracketAnatomy(conn, L, 8, side, "X1").feats.find((f) => f.k === "marker")!;

describe("v0.9 E559: a push-in strip's group marker in its brackets' middle", () => {
  test("in its middle whichever side the strip's markers are, as a screw strip's is", () => {
    for (const side of ["field", "panel", "both"] as const) {
      const m = marker("push", side, PUSH_BRACKET_L);
      expect((m.y0 + m.y1) / 2).toBeCloseTo(PUSH_BRACKET_L / 2);
      const s = marker("screw", side, SCREW_BRACKET_L);
      expect((s.y0 + s.y1) / 2).toBeCloseTo(SCREW_BRACKET_L / 2);
    }
    expect([marker("push", "panel", PUSH_BRACKET_L).y0, marker("push", "panel", PUSH_BRACKET_L).y1]).toEqual([marker("push", "field", PUSH_BRACKET_L).y0, marker("push", "field", PUSH_BRACKET_L).y1]);
  });
  test("clear of the round openings at its ends, whichever way round it is", () => {
    for (const side of ["field", "panel"] as const) {
      const a = bracketAnatomy("push", PUSH_BRACKET_L, 8, side, "X1");
      const m = a.feats.find((f) => f.k === "marker")!;
      for (const h of a.feats.filter((f) => f.k === "hole" && f.rd && (f.y1 < PUSH_BRACKET_L * 0.25 || f.y0 > PUSH_BRACKET_L * 0.75))) expect(h.y1 <= m.y0 || h.y0 >= m.y1).toBe(true);
    }
  });
  test("its face and its 3D the same: the face's group marker in its middle on the panel side", () => {
    const face = bracketShapes(8, PUSH_BRACKET_L, "X1", "push", true, "panel").find((x) => "role" in x && x.role === "group" && x.t === "rect")!;
    expect(face.t === "rect" && face.y + face.h / 2).toBeCloseTo(0);
    const ss = stripModel({ w: 8, h: PUSH_BRACKET_L, d: 40 }, [{ kind: "clamp", w: 8, h: PUSH_BRACKET_L, levels: 1, type: "plain", says: "X1", conn: "push", markers: "panel" }]);
    expect(JSON.stringify(ss)).toContain('"X1"');
  });
  test("KS-01's case: X31, push-in, marked on the panel side, its name on its brackets", () => {
    const { project } = buildKs01(null);
    expect(stripSettingsOf(project, "X31")).toMatchObject({ connection: "push", markers: "panel", group: true });
    expect(placedStrips(project).some((ps) => ps.rs.strip === "X31")).toBe(true);
  });
});
