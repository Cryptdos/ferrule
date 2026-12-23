/** v0.9.x8 PR 2: a network whose kind changes is taken off a port it can't be on (E321, ruled 22 Dec 2026 on 0.9.123). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { updateNetwork } from "./network";

describe("v0.9 E321: a network's kind changed", () => {
  test("a LAN on an Ethernet group made a bus is taken off it, with a note", () => {
    const { project } = buildKs01(null);
    const n = project.networks!.find((x) => x.name === "LAN straight")!;
    const note = updateNetwork(project, n.id, { kind: "bus", protocol: "" });
    expect(n.kind).toBe("bus");
    expect(n.port).toBeUndefined();
    expect(note).toMatch(/^LAN straight taken off .+'s ETH B: a bus can't be on it$/);
  });
  test("a bus's serial port, once it's a LAN: taken off it, with a note; a kind given again that fits keeps it", () => {
    const { project } = buildKs01(null);
    const n = project.networks!.find((x) => x.name === "Bus with sets")!;
    const note = updateNetwork(project, n.id, { kind: "lan", protocol: "" });
    expect(n.port).toBeUndefined();
    expect(note).toMatch(/^Bus with sets taken off .+'s COM A: a LAN can't be on it$/);
    const m = project.networks!.find((x) => x.name === "LAN through a switch")!;
    expect(updateNetwork(project, m.id, { kind: "lan" })).toBeUndefined();
    expect(m.port?.group).toBe("ETH A");
  });
});
