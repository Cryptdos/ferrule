import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E518: Check by severity, New, Errors, Warnings, Info (as drafted). Found on 0.9.153: by kind or by sheet first, so
// an error sat under a heading of warnings.
const dlg = readFileSync(new URL("./components/ChecksDialog.svelte", import.meta.url), "utf8");

describe("v0.9 E518: severity first", () => {
  test("New, then Errors, Warnings and Info, each folding with its count", () => {
    expect(dlg).toContain('const LEVELS = [\n    ["error", "Errors"],\n    ["warning", "Warnings"],\n    ["info", "Info"],\n  ] as const;');
    expect(dlg.indexOf('<h4 class="group new">New')).toBeLessThan(dlg.indexOf("{#each levels as l (l.key)}"));
    expect(dlg).toContain('<h4 class="group {l.level}">');
  });
  test("under each level, by kind or by sheet as the left list says, each named, each in sheet order", () => {
    expect(dlg).toContain("const every = inOrder(findings.filter((f) => f.level === level));");
    expect(dlg).toContain('{#if sub.name}<h5 class="sub">{sub.name} <span class="gn">{sub.list.length}</span></h5>{/if}');
  });
  test("the left list still narrows to one kind or sheet; Properties' ↗ opens its finding's level (E495)", () => {
    expect(dlg).toContain("const findings = $derived(only ? leveled.filter((f) => keyOf(f) === only) : leveled);");
    expect(dlg).toContain("open.open(`level:${f.level}`);");
  });
});
