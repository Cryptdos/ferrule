/** v0.9.x8 PR 2: several picked, listed on the page (E364). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (f: string) => readFileSync(`src/web/components/${f}`, "utf8");

describe("v0.9 E364", () => {
  test("Parts with several picked: one device given to them all at its right (v0.9 E473; a row each before)", () => {
    expect(read("PartPage.svelte")).toMatch(/\{#if several\.length > 1\}[\s\S]*?<PartDevice \{editor\} keys=\{several\.map\(\(r\) => r\.key\)\} \/>/);
  });
});
