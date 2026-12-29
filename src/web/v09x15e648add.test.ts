// v0.9 E648, as on the network board: *To add*, pinned over the concept's left (its place in the view, PR 11's next
// commit), its groups folded, what's on a network greyed and last, *+ Equipment ▾* under its search, folding to a tab.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const add = readFileSync(join(import.meta.dir, "components", "NetAddWindow.svelte"), "utf8");

describe("v0.9 E648: To add", () => {
  test("*To add*: its groups folded to start, a search opening them, what's on a network greyed and last", () => {
    expect(add).toContain("const isShut = (k: string) => shut.has(k) && !q;");
    expect(add).toContain("rows: [...rows.filter((r) => !r.on), ...rows.filter((r) => r.on)]");
    expect(add).toContain('<div class="row" class:placed={!!r.on} role="listitem" draggable="true"');
    expect(add).toMatch(/\.row\.placed \{[^}]*opacity: 0\.5;/);
  });
  test("*+ Equipment ▾* under its search; it folds to a tab with its count, kept on this machine", () => {
    expect(add.indexOf('type="search"')).toBeLessThan(add.indexOf('label="+ Equipment ▾"'));
    expect(add).toContain('const KEY = "ferrule.network.toAdd";');
    expect(add).toContain('<Icon name="expand" size={14} /> To add · {tabCount}</button>');
  });
});
