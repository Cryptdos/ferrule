import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { kindSection } from "../core/drives";
import { buildKs01 } from "../bench/ks01";

const props = readFileSync(join(import.meta.dir, "components/DeviceProps.svelte"), "utf8");

describe("v0.9 E44: every device's page shows its kind's section", () => {
  test("the section isn't kept to the kinds that drive a field (it was, so an isolator's Handle never showed)", () => {
    // The section is shown by what it holds, not by a list of kinds.
    expect(props).not.toContain('{#if kindBlock.length || dev.kind === "lamp"');
    expect(props).toContain("{#if kindSection(dev).length}");
  });

  test("KS-01's isolator: Handle, Mounting, Clear above and below; a lever its length", () => {
    const ks = buildKs01(null);
    const iso = (ks.project.devices ?? []).find((d) => d.kind === "isolator");
    expect(iso).toBeDefined();
    const rows = kindSection(iso!);
    for (const r of ["Handle", "Mounting", "Clear above, below", "Cut-out"]) expect(rows).toContain(r);
    expect(kindSection({ kind: "isolator", handle: "lever" })).toContain("Length (mm)");
    expect(kindSection({ kind: "isolator" })).not.toContain("Length (mm)");
  });

  test("an MCB's and a relay's pages show their mountings and clearances", () => {
    for (const kind of ["mcb", "relay", "contactor", "terminal", "module", "psu"]) {
      const rows = kindSection({ kind });
      expect(rows).toContain("Mounting");
      expect(rows).toContain("Clear above, below");
    }
  });

  test("a door device keeps its door rows; no kind keeps its thread", () => {
    expect(kindSection({ kind: "lamp" })).toEqual(expect.arrayContaining(["Colour", "Door cut-out", "Mounting"]));
    expect(kindSection({ kind: "selector" })).not.toContain("Clear above, below");
    expect(kindSection({})).toContain("Thread");
  });
});
