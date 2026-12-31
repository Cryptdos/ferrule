import { expect, test } from "bun:test";

// E842: the 3D window, shut, gives back what it had. Each opening kept its graphics memory (some 150 MB) and the panel it had
// drawn (65 MB more on a forty-sheet drawing) until the page was closed: nine openings and the page was at 4 GB (31 Dec 2026).
// It draws in a browser alone, so what's here is that everything it made is let go of, in the order that works; it was
// measured in one, opened and shut eight times: the same each time.

const src = await Bun.file(new URL("./scene3d.ts", import.meta.url)).text();
const at = src.indexOf("  dispose(): void {");
const dispose = src.slice(at, src.indexOf("\n  }\n", at));

test("shut, the 3D view lets go of its lights, its room, its controls and its graphics memory", () => {
  for (const x of ["this.env?.dispose();", "this.sun.dispose();", "this.controls.dispose();", "this.renderer.dispose();", "this.renderer.forceContextLoss();"]) expect(dispose).toContain(x);
  // The room its light is taken of is only for the taking.
  expect(src).toContain("room.dispose();");
  // The whole of what the light was drawn into, not its picture alone.
  expect(src).toContain("private env: T3.WebGLRenderTarget | null");
});

test("its controls let go of the page's keys while their picture's on the page, as they look for the page by it", async () => {
  const orbit = await Bun.file(new URL("../../node_modules/three/examples/jsm/controls/OrbitControls.js", import.meta.url)).text();
  const undo = orbit.slice(orbit.indexOf("\tdisconnect() {"), orbit.indexOf("\n\t}\n", orbit.indexOf("\tdisconnect() {")));
  // Still how three.js does it: where it isn't, this can go.
  expect(undo).toContain("this.domElement.getRootNode()");
  const back = dispose.indexOf("document.body.appendChild(this.renderer.domElement)");
  expect(back).toBeGreaterThan(0);
  expect(back).toBeLessThan(dispose.indexOf("this.controls.dispose();"));
  expect(dispose.indexOf("this.renderer.domElement.remove();")).toBeGreaterThan(dispose.indexOf("this.controls.dispose();"));
});
