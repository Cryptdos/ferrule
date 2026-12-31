/** v0.9 E886: the *IO check* sheet says what's done with power and comms, and that a point has no channel yet once. */
import { describe, expect, test } from "bun:test";
import { addDesignPlant, addDesignPoint } from "./design";
import { newProject } from "./model";
import { testSheets } from "./testsheets";

describe("v0.9 E886: the IO check", () => {
  const p = newProject("t");
  const fan = addDesignPlant(p);
  fan.tag = "SF-01";
  const it = fan.id;
  addDesignPoint(p, it, { name: "Fault", form: "contact" });
  addDesignPoint(p, it, { name: "Mains in", form: "supply-in" });
  addDesignPoint(p, it, { name: "Modbus", form: "comms" });
  const rows = testSheets(p).find((s) => s.key === "io")!.rows.map((r) => [r[2], r[5], r[6], r[7]]);

  test("a point with no channel yet says so in Channel alone", () => {
    expect(rows[0]).toEqual(["Fault", "not allocated yet", "Operate SF-01 Fault at the plant (or close its terminals)", "Its channel on; off when released"]);
  });

  test("power is measured with its supply on and off, a comms point asked for on its network, neither with a channel", () => {
    expect(rows.slice(1)).toEqual([
      ["Mains in", "", "With its supply on, measure SF-01 Mains in at its terminals", "Its voltage; dead with it off"],
      ["Modbus", "", "Ask for SF-01 Modbus on its network", "It answers"],
    ]);
  });
});
