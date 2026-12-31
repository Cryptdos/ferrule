/** v0.9 E758: cells copied go into a spreadsheet as they read. */
import { expect, test } from "bun:test";
import { cellsHtml, putCells } from "./cellsclip";

test("a cell a spreadsheet would work out says it's text; a plain number stays one", () => {
  const html = cellsHtml("Terminals\tDrawn\tQty\n+V=Input Enable=Common\t1-31\t12\n\t001\t-0.75");
  const cells = [...html.matchAll(/<td([^>]*)>([^<]*)<\/td>/g)].map((m) => [m[2], m[1]!.includes("mso-number-format:'\\@'")]);
  expect(cells).toEqual([["Terminals", true], ["Drawn", true], ["Qty", true], ["+V=Input Enable=Common", true], ["1-31", true], ["12", false], ["", false], ["001", true], ["-0.75", false]]);
  expect(html.match(/<tr>/g)).toHaveLength(3);
});
test("the words go as they are too, for anything that isn't a spreadsheet, and marks in them are kept", () => {
  const got: Record<string, string> = {};
  putCells({ setData: (t, v) => void (got[t] = v) }, "R&D <b>\tx");
  expect(got["text/plain"]).toBe("R&D <b>\tx");
  expect(got["text/html"]).toContain("R&amp;D &lt;b&gt;");
});
