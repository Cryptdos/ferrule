import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { parsePan } from "./pan";

describe("v0.9 E370: Its size goes from a pan's incomer", () => {
  test("not kept on its device, nor in its page", () => {
    expect(parsePan({ incomer: "block", incomerW: 230, incomerH: 260 })).not.toHaveProperty("incomerW");
    expect(readFileSync(new URL("../web/components/DeviceProps.svelte", import.meta.url), "utf8")).not.toContain('label: "Its size"');
  });
});

