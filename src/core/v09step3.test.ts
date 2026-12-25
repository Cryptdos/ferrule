import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { checkProject } from "./checks";
import { parseMounting } from "./devices";
import { gaCandidates, gaItemName, placedAs } from "./ga";
import type { GaItem, Page, Project } from "./model";
import { parseProject } from "./validate";
import { updateGaItem, updateProjectDevice } from "./ops";
import { surfacesOf } from "./panel";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const ks = () => {
  const { project: p, parts } = buildKs01(null);
  const plate = surfacesOf(p).find((pg) => pg.title === "Backplate C2")!;
  const named = (n: string) => plate.gaItems!.find((it) => gaItemName(p, it) === n)!;
  return { p, parts, plate, named };
};
const about = (p: Project, it: GaItem) => checkProject(p).filter((f) => f.ids?.includes(it.id) && /mounted|screwed|DIN rail|door/.test(f.message));
/** The pack's page an item is a heavy (numbered) thing on, by its stage's title. */
const stageOf = (p: Project, pg: Page, it: GaItem) =>
  buildPack(p).find((x) => x.of.startsWith(pg.title!) && x.items.some((i) => i.id === it.id && i.heavy))?.title;

describe("v0.9 E3: a device's mountings, ticked; a placed part takes one of them", () => {
  test("ticks, one or more, in the file; an older single one read as its tick", () => {
    expect(parseMounting(["door", "din", "x"])).toEqual(["din", "door"]);
    expect(parseMounting("backplate")).toEqual(["backplate"]);
    expect(parseMounting(undefined)).toEqual([]);
    const { p } = ks();
    const iso = p.devices!.find((d) => d.name === "Isolator 2P 20 A")!;
    expect(iso.mounting).toEqual(["din", "backplate"]);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.devices!.find((d) => d.id === iso.id)!.mounting).toEqual(["din", "backplate"]);
  });

  test("KS-01: one isolator device ticked both, Q1-5 on its rail and Q10-16 screwed down; Check quiet, the pack right for each", () => {
    const { p, plate, named } = ks();
    const onRail = named("Q1-5");
    const screwed = named("Q10-16");
    expect(placedAs(p, plate, onRail)).toBe("din");
    expect(placedAs(p, plate, screwed)).toBe("backplate");
    expect(about(p, onRail)).toEqual([]);
    expect(about(p, screwed)).toEqual([]);
    expect(stageOf(p, plate, screwed)).toBe("Screwed down");
    expect(stageOf(p, plate, onRail)).toMatch(/^On rail/);
  });

  test("set by hand in its Properties: screwed down though it's over a rail, and back to where it's placed", () => {
    const { p, plate, named } = ks();
    const q = named("Q1-5");
    updateGaItem(p, plate.id, q.id, { mount: "backplate" });
    expect(q.mount).toBe("backplate");
    expect(placedAs(p, plate, q)).toBe("backplate");
    expect(stageOf(p, plate, q)).toBe("Screwed down");
    expect(about(p, q)).toEqual([]);
    updateGaItem(p, plate.id, q.id, { mount: undefined });
    expect(q.mount).toBeUndefined();
    expect(placedAs(p, plate, q)).toBe("din");
  });

  test("a hand-set mounting counts only while its device ticks both; with one tick there's nothing to pick", () => {
    const { p, plate, named } = ks();
    const q = named("Q1-5");
    updateGaItem(p, plate.id, q.id, { mount: "backplate" });
    updateProjectDevice(p, p.devices!.find((d) => d.name === "Isolator 2P 20 A")!.id, { mounting: ["din"] });
    expect(placedAs(p, plate, q)).toBe("din");
    expect(placedAs(p, plate, q)).toBe("din");
    // Q10-16, off any rail, is now warned: its device is DIN rail only.
    expect(about(p, named("Q10-16")).map((f) => f.message)).toEqual(["Backplate C2: Q10-16 is DIN rail mounted and on no rail"]);
  });

  test("Check warns where a part is mounted a way its device doesn't tick", () => {
    const { p, named } = ks();
    const f = named("F9-61");
    updateProjectDevice(p, p.devices!.find((d) => d.name.startsWith("RCBO"))!.id, { mounting: ["door"] });
    expect(about(p, f).map((x) => x.message)).toEqual(["Backplate C2: F9-61 is on a DIN rail, and its device isn't ticked DIN rail"]);
    updateProjectDevice(p, p.devices!.find((d) => d.name.startsWith("RCBO"))!.id, { mounting: ["backplate"] });
    expect(about(p, f).map((x) => x.message)).toEqual(["Backplate C2: F9-61 is screwed to the backplate and sits over a rail"]);
  });

  test("Place parts offers a device ticked Door on a door, and on a backplate too where it ticks a way of going there", () => {
    const { p, parts } = ks();
    const tr = p.devices!.find((d) => d.kind === "transformer" && d.name.includes("100 VA"))!;
    const cand = () => gaCandidates(p, () => "").find((c) => c.refs[0] === parts.fromBelow!.id)!;
    expect(cand().door).toBe(false);
    updateProjectDevice(p, tr.id, { mounting: ["door"] });
    expect(cand()).toMatchObject({ door: true });
    expect(cand().plate).toBeUndefined();
    updateProjectDevice(p, tr.id, { mounting: ["door", "backplate"] });
    expect(cand()).toMatchObject({ door: true, plate: true });
    expect(src("web/components/PlacePartsDialog.svelte")).toContain("candidateFits(c, view)");
  });

  test("the interface: three ticks on the device; Mounting on a part only where its device ticks both", () => {
    const dp = src("web/components/DeviceProps.svelte");
    // Ticks in a collection of its page's grid since v0.9 E415.
    expect(dp).toContain("rows: MOUNTINGS.map((m) =>");
    expect(src("core/devices.ts")).toContain('din: "DIN rail", backplate: "Backplate", door: "Door"');
    const gp = src("web/components/GaProps.svelte");
    expect(gp).toContain('.filter((m) => m === "din" || m === "backplate").length > 1');
    // A row's drop-down (v0.9 E414: the grid's), its first choice by where it's placed.
    expect(gp).toContain('gopt("", `By where it\'s placed: ${as === "din" ? "DIN rail" : "Backplate"}`)');
  });
});
