/** v0.9.x7 PR 7: a network switch, and the back of a screen, built from their ports (E274). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject, type GaItem } from "./model";
import { addGaItem, addPlant, addProjectDevice, ensurePanel } from "./ops";
import { panelPlates } from "./ga";
import { netSwitchModel } from "./partmodels";
import { screenModel } from "./models3d";
import { panel3d } from "./panel3d";
import { bounds, type Solid } from "./solids";
import { buildKs01 } from "../bench/ks01";

const { project: ks } = buildKs01(null);

const flat = (ss: Solid[]): Solid[] => ss.flatMap((s) => (s.t === "group" ? [s, ...flat(s.parts)] : [s]));
const of = (ss: Solid[], c: string) => flat(ss).filter((s) => "c" in s && s.c === c);
const glows = (ss: Solid[]) => flat(ss).flatMap((s) => (s.t !== "group" && s.t !== "text" && s.t !== "paths" && s.glow ? [s.glow] : []));
const words = (ss: Solid[]) => flat(ss).flatMap((s) => (s.t === "text" ? [s] : []));
const size = { w: 62, h: 140, d: 108 };

describe("v0.9 E274: a network switch built from its ports", () => {
  test("one model, dark blue: its Ethernet ports two abreast, its fibre ones a duplex pair each, 8 Ethernet with none given", () => {
    const none = netSwitchModel(size, []);
    expect(of(none, "#2f3947").length).toBe(1);
    // A port's surround a port.
    expect(of(none, "#b9bfc3").length).toBe(8);
    expect(of(none, "#c8752e").length).toBe(0);
    const mixed = netSwitchModel(size, [...Array.from({ length: 2 }, () => ({ kind: "fibre" as const })), ...Array.from({ length: 6 }, () => ({ kind: "ethernet" as const }))]);
    expect([of(mixed, "#b9bfc3").length, of(mixed, "#c8752e").length]).toEqual([6, 4]);
    // Numbered fibre first, then Ethernet.
    expect(words(mixed).map((t) => t.s).filter((s) => /^\d+$/.test(s))).toEqual(["1", "2", "3", "4", "5", "6", "7", "8"]);
    // Its pluggable terminal black, in this one instance; its lights Power and Status; made its size.
    expect(of(mixed, "#141619").length).toBeGreaterThan(0);
    expect(words(mixed).map((t) => t.s)).toEqual(expect.arrayContaining(["Power", "Status"]));
    const b = bounds(mixed);
    expect([Math.round(b.x[0]) || 0, Math.round(b.x[1]), Math.round(b.y[1])]).toEqual([0, 62, 140]);
  });
  test("its link lights by its ports' places among its plant's, Power while it's supplied; more ports, a taller model made its size", () => {
    const m = netSwitchModel(size, [{ kind: "ethernet", link: 3 }, { kind: "fibre", link: 1 }, { kind: "ethernet", link: 2 }]);
    // Its Status never lit, as Simulate knows nothing of what it would show.
    expect(glows(m).sort()).toEqual(["link1", "link2", "link3", "power"]);
    const many = netSwitchModel(size, Array.from({ length: 16 }, (_, i) => ({ kind: "ethernet" as const, link: i + 1 })));
    expect(of(many, "#b9bfc3").length).toBe(16);
    expect(Math.round(bounds(many).y[1])).toBe(140);
  });
  test("in a panel: a switch's ports from its plant, by kind, its lights by their places", () => {
    const p = newProject("t");
    ensurePanel(p);
    const plate = panelPlates(p)[0]!;
    const ports = ["~FIBRE1", "~ETHERNET1", "~ETHERNET2"];
    const pl = addPlant(p, "SW1", "Switch", ["1", "2", ...ports], { pins: { "~FIBRE1": { shownAs: "fibre" }, "~ETHERNET1": { shownAs: "ethernet" }, "~ETHERNET2": { shownAs: "ethernet" } } });
    pl.device = addProjectDevice(p, { name: "Switch", maker: "", part: "", kind: "netEquipment", w: 62, h: 140, d: 108 }).id;
    const it: GaItem = addGaItem(p, plate.id, { kind: "device", x: 50, y: 50, w: 62, h: 140, refs: [], module: pl.id });
    const block = panel3d(p)!.blocks.find((b) => b.id === it.id)!;
    expect([of(block.model!, "#b9bfc3").length, of(block.model!, "#c8752e").length]).toEqual([2, 2]);
    expect(glows(block.model!).filter((g) => g.startsWith("link")).sort()).toEqual(["link1", "link2", "link3"]);
    // A bus's terminals, kept as ports too, aren't a switch's ports: KS-01's gateway has its one Ethernet port.
    const gw = panel3d(ks)!.blocks.find((b) => b.name.startsWith("U18-60"))!;
    expect(of(gw.model!, "#b9bfc3").length).toBe(1);
  });
});

describe("v0.9 E274: an operator screen's back, from its data", () => {
  const fit = { w: 274, h: 214, cut: 0, proud: 6, gap: 2, d: 50 };
  test("its ports along its foot, each named; its supply's green terminal, its status light; its labels, read from inside", () => {
    const m = screenModel(fit, { w: 260, h: 200 }, { eth: 2, usb: 2, serial: 2, rating: "24 V DC   25 VA" });
    const back = words(m).filter((t) => t.back);
    expect(back.map((t) => t.s)).toEqual(expect.arrayContaining(["WARNING", "Operator screen", "24 V DC   25 VA", "USB1", "USB2", "ETH1", "ETH2", "COM1", "COM2", "STATUS"]));
    // All behind the door, on its back.
    expect(back.every((t) => t.z < -fit.gap - fit.d + 1)).toBe(true);
    expect(glows(m)).toEqual(expect.arrayContaining(["power"]));
    expect(of(m, "#2fa24a").length).toBeGreaterThan(1);
    expect(of(m, "#f1a21f").length).toBe(1);
    // Read from inside: the first port at the left there, at the model's right.
    const usb1 = back.find((t) => t.s === "USB1")!;
    const com2 = back.find((t) => t.s === "COM2")!;
    expect(usb1.at[0]).toBeGreaterThan(com2.at[0]);
    // No ports in its data, none drawn.
    const bare = screenModel(fit, { w: 260, h: 200 }, { eth: 0, usb: 0, serial: 0, rating: "" });
    expect(words(bare).map((t) => t.s).filter((s) => /^(USB|ETH|COM)/.test(s))).toEqual([]);
  });
  test("its words on a face that looks into the enclosure: a plane of their own, each word's place turned round, the word not", () => {
    const scene = readFileSync(new URL("../web/scene3d.ts", import.meta.url), "utf8");
    expect(scene).toContain('const key = `${s.z}|${when ?? ""}|${back ? "b" : ""}`;');
    expect(scene).toContain("cx.fillText(s.s, back ? b.x1 - s.at[0] : s.at[0], s.at[1] + s.mm * 0.35);");
    expect(scene).toContain("geo.setIndex(back ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]);");
  });
});
