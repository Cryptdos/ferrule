/** v0.9 E321: a network's devices and sets in one place, its page's card. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject } from "./model";
import { addController } from "./controllers";
import { addEquipment } from "./equipment";
import { addNetwork, onNetworkList, orderNetwork, putOnNetwork } from "./network";
import { networkMembers } from "./addresses";
import { addNetSet, orderedSets } from "./runs";
import { addPlant } from "./ops";
import { setPlantDesign } from "./design";
import { buildKs01 } from "../bench/ks01";

function bus() {
  const p = newProject("t");
  addController(p, "Outstation");
  const net = addNetwork(p, "lan", "BACnet/IP");
  const mk = (tag: string, d: string) => {
    const it = addPlant(p, tag, d);
    setPlantDesign(p, it.id, { connects: "comms" });
    return it;
  };
  const a = mk("PC-01", "Supervisor PC");
  const b = mk("PC-02", "Engineer's PC");
  const c = mk("PC-03", "Meter reader");
  const sw = addEquipment(p, "switch");
  putOnNetwork(p, [a.id, b.id, c.id, sw.id], net.id);
  return { p, net, a, b, c, sw };
}
const descs = (p: ReturnType<typeof bus>["p"], net: string) => onNetworkList(p, net).map((x) => x.description);

describe("E321: a network's order set by dragging its rows on the card", () => {
  test("a device dragged to the top takes the first row of the network's plant; the plant list's other rows stay put", () => {
    const { p, net, a, b, c, sw } = bus();
    const other = addPlant(p, "AHU-01", "Air handling unit");
    const before = p.plant.indexOf(other);
    orderNetwork(p, net.id, [
      { kind: "d", id: c.id },
      { kind: "d", id: a.id },
      { kind: "d", id: b.id },
      { kind: "d", id: sw.id },
    ]);
    expect(descs(p, net.id)).toEqual(["Meter reader", "Supervisor PC", "Engineer's PC", "Switch 1"]);
    expect(p.plant.indexOf(other)).toBe(before);
  });
  test("a switch is dragged as any device (E291)", () => {
    const { p, net, a, b, c, sw } = bus();
    orderNetwork(p, net.id, [
      { kind: "d", id: a.id },
      { kind: "d", id: sw.id },
      { kind: "d", id: b.id },
      { kind: "d", id: c.id },
    ]);
    expect(descs(p, net.id)).toEqual(["Supervisor PC", "Switch 1", "Engineer's PC", "Meter reader"]);
    expect(networkMembers(p, net).map((m) => m.item.description)).toEqual(["Supervisor PC", "Switch 1", "Engineer's PC", "Meter reader"]);
  });
  test("a set sits after as many devices as come before it, a switch not counted", () => {
    const { p, net, a, b, c, sw } = bus();
    const s1 = addNetSet(p, net.id);
    const s2 = addNetSet(p, net.id);
    orderNetwork(p, net.id, [
      { kind: "d", id: a.id },
      { kind: "s", id: s2.id },
      { kind: "d", id: sw.id },
      { kind: "d", id: b.id },
      { kind: "s", id: s1.id },
      { kind: "d", id: c.id },
    ]);
    expect(s2.at).toBe(1);
    expect(s1.at).toBe(2);
    expect(orderedSets(net, 3).map((s) => s.id)).toEqual([s2.id, s1.id]);
  });
  test("two sets at the same place keep the dragged order between them", () => {
    const { p, net, a, b, c, sw } = bus();
    const s1 = addNetSet(p, net.id);
    const s2 = addNetSet(p, net.id);
    const d = [a, b, c, sw].map((x) => ({ kind: "d" as const, id: x.id }));
    orderNetwork(p, net.id, [...d, { kind: "s", id: s2.id }, { kind: "s", id: s1.id }]);
    expect(orderedSets(net, 3).map((s) => s.id)).toEqual([s2.id, s1.id]);
  });
  test("a wrong list is refused, and so is a network whose order is the drawing's", () => {
    const { p, net, a, b } = bus();
    expect(() => orderNetwork(p, net.id, [{ kind: "d", id: a.id }, { kind: "d", id: b.id }])).toThrow("devices and sets");
    const { project: k } = buildKs01(null);
    const drawn = k.networks!.find((n) => n.name === "LAN through a switch")!;
    const seq = onNetworkList(k, drawn.id).map((x) => ({ kind: "d" as const, id: x.id }));
    expect(() => orderNetwork(k, drawn.id, seq)).toThrow("comes from the drawing");
  });
  test("its port's owner, on the network too, keeps its row and isn't dragged", () => {
    const { p, net, a, b, c, sw } = bus();
    net.port = { plant: b.id, group: "ETH" };
    orderNetwork(p, net.id, [
      { kind: "d", id: c.id },
      { kind: "d", id: sw.id },
      { kind: "d", id: a.id },
    ]);
    expect(descs(p, net.id)).toEqual(["Meter reader", "Engineer's PC", "Switch 1", "Supervisor PC"]);
  });
});

describe("E321: the card the one place, the fly-out Set up only", () => {
  const v = readFileSync(new URL("../web/components/NetworkView.svelte", import.meta.url), "utf8");
  const m = v.slice(v.indexOf("</script>"), v.indexOf("<style>"));
  test("each row a handle and a ✕; a set's row its ✕; the two actions at the card's right", () => {
    expect(m).toContain('<th class="gripcol" aria-label="Order"></th>');
    expect(m).toContain('<th class="xcol" aria-label="Take off"></th>');
    expect(m).toContain('{#if canOrder && !m.host}<span class="grip" role="button" tabindex="-1" title="Drag to reorder" draggable="true"');
    expect(m).toContain('<button class="x" title="Take it off this network" onclick={() => editor.apply((p) => putOnNetwork(p, [m.item.id], ""))}>✕</button>');
    expect(m).toContain('<td class="xcol"><button class="x" title="Remove the set"');
    expect(m.indexOf("<strong>Devices on it</strong>")).toBeLessThan(m.indexOf('label="Put a device on it…"'));
    expect(m.indexOf('label="Put a device on it…"')).toBeLessThan(m.indexOf(">+ Set</button>"));
  });
  test("no tabs in its fly-out, and no second list of its devices or sets", () => {
    expect(m).not.toContain("{#snippet tabs()}");
    expect(m).not.toContain("Devices, in order");
    expect(m).not.toMatch(/<div class="(pt-)?sub">Sets<\/div>/);
    expect(m).not.toMatch(/\bmoveOnNetwork\(/);
    expect(m).not.toMatch(/\bmoveNetSet\(/);
    // Not reached by the wiring: listed on the card.
    expect(m).toContain('<div class="pt-sub">On it in Design, not reached by the wiring</div>');
  });
});
