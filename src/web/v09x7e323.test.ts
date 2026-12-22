/** v0.9 E323: a module's Move as two arrow icons. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const s = readFileSync(new URL("./components/ControllerView.svelte", import.meta.url), "utf8");

describe("E323: two arrow icons, each with its hover, before the other three", () => {
  test("left and right as icons, with their hints; no text buttons", () => {
    expect(s).toContain('title="Move it one place left along the rail" aria-label="Move it one place left along the rail"><Icon name="left" /></button>');
    expect(s).toContain('title="Move it one place right along the rail" aria-label="Move it one place right along the rail"><Icon name="right" /></button>');
    expect(s).not.toContain(">← Move</button>");
    expect(s).not.toContain(">Move →</button>");
  });
  test("before Terminals, Set up and ···", () => {
    const head = s.slice(s.indexOf('<Icon name="left" /></button>'));
    expect(head.indexOf('<Icon name="right" />')).toBeLessThan(head.indexOf('<Icon name="terminals" />'));
    expect(head.indexOf('<Icon name="terminals" />')).toBeLessThan(head.indexOf('<Icon name="setup" />'));
    expect(head.indexOf('<Icon name="setup" />')).toBeLessThan(head.indexOf('<Icon name="more" />'));
  });
});
