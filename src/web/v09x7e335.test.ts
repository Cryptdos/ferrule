/** v0.9 E335: every fly-out's Delete at its foot, opposite Done. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

// The fly-out's foot went with it (v0.9 E705).
describe("E335: one place for *Delete*", () => {
  test("a network's and a piece of equipment's *Delete* on its card", () => {
    // Network's set-ups went with v0.9 E651 and E652 (the board's): a network's deleted by its ✕ on the concept, asked
    // first, its devices staying on no network; a piece of equipment by its card's, where it's on no sheet and in no panel.
    expect(src("NetTopo.svelte")).toContain('{#if ondeletenet}<button class="cardx" title="Delete {n.net.name}" aria-label="Delete the network"');
    expect(src("NetworkView.svelte")).toContain("if (n && confirm(`Delete ${n.name}? Its devices stay, on no network.`)) editor.apply((p) => deleteNetwork(p, n.id));");
    for (const f of ["NetworkView.svelte", "NetTopo.svelte", "NetProps.svelte"]) {
      expect(src(f).includes(">Delete equipment</button>")).toBe(false);
      expect(src(f).includes(">Delete network</button>")).toBe(false);
    }
  });
});
