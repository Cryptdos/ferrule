import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E438 (ruled 16:53, on mock-up 04): several picked, the device a row in the grid, (mixed) where they differ, New… in
// its heading; every setting all the picked parts have a row, (mixed) where they differ, set for them all at once.
const props = readFileSync(new URL("../web/components/Props.svelte", import.meta.url), "utf8");

describe("v0.9 E438: several picked, the device and every setting they share in the grid", () => {
  test("their device is a row of the grid, held, (mixed) where they differ, with New… in its heading; no box above the grid", () => {
    expect(props).toContain('if (manyKind) out.push({ id: "device", category: "Device", label: "Device", value: manyDevices.every((d) => d === manyDevices[0])');
    expect(props).toContain("<DeviceBox {editor} bare noNew keys={manyKeys.filter((k): k is string => !!k)} devices={manyDevices} kind={manyKind} />");
    // No New… with several picked since v0.9 E522 (made from the first alone, it broke down).
    expect(props).not.toContain("manyActions");
    // The rows Check warns of marked (v0.9 E468).
    expect(props).toContain('<PropGrid rows={withChecks(manyRows, editor.findings, sel.map((e) => e.id))} onchange={changeMany} onlink={link} held={heldMany} label="What they have in common" />');
    expect(props).not.toContain("{@const devKinds = new Set(devKeys.map(");
  });
  test("Tag fixed, Released, Label, Legend, Label width and a plant view's Text width and Terminals on are among what they share", () => {
    for (const id of ['tickMany("tagFixed"', 'tickMany("released"', "if (manyLabelled) out.push(labelMany);", 'id: "legend", category: c, label: "Legend"', 'numberMany("labelWidth"', 'numberMany("textWidth"', 'out.push({ id: "termsOn", category: views'])
      expect(props).toContain(id);
  });
  test("each set on them all as one undo", () => {
    expect(props).toContain('if (id === "tagFixed" || id === "released") return editor.apply((pr) => ids.forEach((x) => updateElement(pr, pageId, x, { params: { [id === "tagFixed" ? "locked" : "released"]: value === "1" } })));');
    expect(props).toContain('return editor.apply((pr) => ids.forEach((x) => updateElement(pr, pageId, x, { params: { labelWidth: w } })));');
    expect(props).toContain('if (id === "termsOn") return editor.apply((pr) => ids.forEach((x) => setViewSide(pr, pageId, x, value as ViewSide)));');
  });
});
