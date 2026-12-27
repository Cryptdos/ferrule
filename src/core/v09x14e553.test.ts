/**
 * v0.9.x14 PR 6: a block's Note goes; its Note for the builder typed here (v0.9 E553, as drafted). Found on 0.9.153: the
 * note for the builder was read only in Terminals, and a block's *Note* beside it was printed nowhere.
 */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { FORMAT_VERSION, type TermBlock } from "./model";
import { setBlockBuilderNote } from "./ops";
import { blockBuilderNotes, blockTerminals, placedStrips, stripBlocks } from "./strips";
import { applyBlockRow, blockRows } from "./termpage";
import { tableRows } from "./termtable";
import { parseProject } from "./validate";

const at = (p: ReturnType<typeof buildKs01>["project"], s: string) => {
  const ps = placedStrips(p).find((q) => q.rs.strip === s)!;
  return { ps, page: ps.page.id, rail: ps.rail.id };
};

describe("v0.9 E553: a block's Note for the builder, typed here", () => {
  test("Note goes; Note for the builder is a typed row of Finish", () => {
    const { project: p } = buildKs01(null);
    const { ps } = at(p, "X21");
    const rows = blockRows(p, ps, stripBlocks(ps.rs)[0]!, 9);
    expect(rows.find((r) => r.id === "note")).toBeUndefined();
    expect(rows.find((r) => r.id === "builderNote")).toMatchObject({ label: "Note for the builder", editor: { kind: "text" }, from: "its terminals in Draft" });
  });
  test("typed on a block with Draft's terminals: on each of them in Draft, one value shown and edited in both", () => {
    const { project: p } = buildKs01(null);
    const { ps, page, rail } = at(p, "X21");
    const b = stripBlocks(ps.rs)[0]!;
    applyBlockRow(p, page, rail, "X21", [b.id], "builderNote", "  Fit with its cover off  ");
    const els = blockTerminals(p, b);
    expect(els.length).toBeGreaterThan(0);
    expect(els.every((e) => e.params.builderNote === "Fit with its cover off")).toBe(true);
    expect(b.builderNote).toBeUndefined();
    expect(blockBuilderNotes(p, b)).toEqual(["Fit with its cover off"]);
    // Set in Draft, the window shows it.
    for (const e of els) e.params.builderNote = "Set in Draft";
    expect(blockRows(p, ps, b, 9).find((r) => r.id === "builderNote")!.value).toBe("Set in Draft");
    // Emptied here, gone from each.
    setBlockBuilderNote(p, page, rail, "X21", [b.id], "");
    expect(els.every((e) => e.params.builderNote === undefined)).toBe(true);
  });
  test("a block with no terminal of Draft's (a spare, C5) keeps it on itself, where its provision is said", () => {
    const { project: p } = buildKs01(null);
    const { ps, page, rail } = at(p, "X30");
    const b = stripBlocks(ps.rs)[0]!;
    expect(blockTerminals(p, b)).toEqual([]);
    expect(blockRows(p, ps, b, 1).find((r) => r.id === "builderNote")!.from).toBe("here");
    setBlockBuilderNote(p, page, rail, "X30", [b.id], "spare: a second sensor");
    expect(b.builderNote).toBe("spare: a second sensor");
    expect(tableRows(p, at(p, "X30").ps).find((r) => r.block === b.id)!.forBuilder).toBe("spare: a second sensor");
    // Kept in the file; the format moves (a block's note gone).
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    const again = placedStrips(back).find((q) => q.rs.strip === "X30")!.rs.pieces.find((x) => x.id === b.id) as TermBlock;
    expect(again.builderNote).toBe("spare: a second sensor");
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(132);
  });
  test("a block's old Note isn't read from a file", () => {
    const { project: p } = buildKs01(null);
    const { ps } = at(p, "X30");
    const b = stripBlocks(ps.rs)[0]! as TermBlock & { note?: string };
    b.note = "a note";
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    const again = placedStrips(back).find((q) => q.rs.strip === "X30")!.rs.pieces.find((x) => x.id === b.id) as TermBlock & { note?: string };
    expect(again.note).toBeUndefined();
  });
});
