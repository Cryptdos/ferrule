/** v0.9.x8 PR 1: the 3D view's lights built once, so turning one on doesn't stall (E347). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const scene = () => readFileSync("src/web/scene3d.ts", "utf8");

describe("v0.9 E347: the enclosure light's light stays in the scene", () => {
  test("it's never hidden, so the number of lights shining never changes as it's turned on or off", () => {
    const s = scene();
    // Switched by its brightness alone, never by showing and hiding it.
    expect(s).not.toMatch(/light\.visible = false/);
    expect(s).not.toMatch(/l\.on\.visible =/);
    expect(s).toContain("l.on.intensity = on(l.key) ? ENCLOSURE_LIGHT : 0;");
    // Its shadow isn't drawn again while it's off.
    expect(s).toContain("light.shadow.autoUpdate = false;");
    expect(s).toContain("l.on.shadow.autoUpdate = on(l.key);");
  });

  test("every shader is built once, as the view opens, hidden parts shown for the compile and put back", () => {
    const s = scene();
    expect(s).toMatch(/this\.warm\(\);\s*this\.show\(this\.states\);/);
    expect(s).toMatch(/private warm\(\): void \{[\s\S]*?this\.renderer\.compile\(few, this\.camera, this\.scene\);\s*for \(const o of hid\) o\.visible = false;/);
  });
});
