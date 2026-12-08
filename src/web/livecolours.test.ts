/** v0.8.x8 step 9d: a live wire in its own colour (E202). */
import { describe, expect, test } from "bun:test";
import { coreCss } from "../core/wirecolours";
import { LIVE_NO_COLOUR, liveColours } from "./livecolours";

describe("E202: a live wire's colours", () => {
  test("its own colour as drafted; two for green-yellow; the stand-in violet with none, never red", () => {
    expect(liveColours("Bn").css).toEqual(coreCss("Bn"));
    expect(liveColours("Rd").css).toEqual(coreCss("Rd"));
    expect(liveColours("GnYe").css).toHaveLength(2);
    expect(liveColours(undefined)).toEqual({ css: [LIVE_NO_COLOUR], light: false });
    expect(liveColours("Xx").css).toEqual([LIVE_NO_COLOUR]);
    expect(LIVE_NO_COLOUR).not.toMatch(/^#(d4|e3|ff)/i);
  });
  test("a light wire is edged dark and its dashes dark; a dark one not", () => {
    expect(liveColours("Wh").light).toBe(true);
    expect(liveColours("Ye").light).toBe(true);
    expect(liveColours("Bk").light).toBe(false);
    expect(liveColours("Gy").light).toBe(false);
    expect(liveColours("Bu").light).toBe(false);
  });
});
