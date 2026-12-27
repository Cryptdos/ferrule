import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { fieldChoices } from "./fields";

// v0.9 E498: Characters and fields, a plant's fields under its tag and description (as drafted). Found on 0.9.153: each
// plant's fields folded under its tag alone (U1-51, E1-53, M1-25…), which doesn't say which plant it is.
const ks = buildKs01(null).project;
const win = readFileSync(new URL("../web/components/CharsWindow.svelte", import.meta.url), "utf8");

describe("v0.9 E498: a plant's fold reads its tag, a dot and its description", () => {
  test("each plant's fields carry its description; one with none carries nothing", () => {
    const plant = fieldChoices(ks).find((g) => g.group === "Plant")!.fields;
    const withDesc = ks.plant.find((p) => p.description?.trim())!;
    const f = plant.find((x) => x.field === `{plant:${withDesc.id}.tag}`)!;
    expect(f.ofSays).toBe(withDesc.description!.trim());
    const none = ks.plant.find((p) => !p.description?.trim());
    if (none) expect(plant.find((x) => x.field === `{plant:${none.id}.tag}`)!.ofSays).toBeUndefined();
  });
  test("its fold says U1-21 • Supply fan, the description faint and whole on hover; the search finds it by either", () => {
    // The dot's spaces an expression's (2 of 2): typed inside the span, Svelte trimmed them, *U1-51•Lift alarms*.
    expect(win).toContain('<summary title={f.says ? `${f.of} • ${f.says}` : f.of}>{f.of}{#if f.says}<span class="dot">{" • "}</span><span class="says">{f.says}</span>{/if}</summary>');
    expect(win).toContain('hit(f.name, f.now, f.field, f.of ?? "", f.ofSays ?? "")');
  });
});
