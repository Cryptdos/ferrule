// v0.9 E637 (ruled 28 Dec 2026, 23:58, as on the board): a network asks only what the panel needs, and marks nothing it
// doesn't. Its port is optional, never counted; its row's mark is Check's alone (its settings went with E678).
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const view = readFileSync(join(import.meta.dir, "../web/components/NetworkView.svelte"), "utf8");

describe("v0.9 E637: nothing marked as left to set", () => {
  test("where it leaves from optional on a LAN: never marked there; a bus's marked till it's given", () => {
    // A row of its Properties since v0.9 E652.
    const props = readFileSync(join(import.meta.dir, "../web/components/NetProps.svelte"), "utf8");
    expect(props).toContain('...(net.kind === "bus" && !net.port ? { warn: true } : {}),');
  });
  test("its card's mark is Check's alone (the list's row went with v0.9 E648)", () => {
    expect(view).toContain("const flags = $derived(plantFlags(editor.project, editor.findings));");
    expect(view).toContain("(f) => f.level !== \"info\" && (f.message.includes(n.name) || f.plant.some((pid) => on.some((m) => m.item.id === pid))),");
    expect(view).not.toContain("leftSaid(");
  });
});
