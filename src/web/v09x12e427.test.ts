/** v0.9 E427: Panel's exports in one *Export* menu (ruled 25 Dec 2026, 08:45). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E427: one Export menu on Panel's bar, its three items each as its button was", () => {
  const view = src("EditorView.svelte");
  test("one menu button, Export ▾, drawn as the bar's buttons are; the three buttons gone", () => {
    expect(view).toContain('<MenuButton icon="pdf" label="Export ▾"');
    for (const b of ['label="Export label plates…"', 'label="Export layouts…"', 'label="Export build pack…"']) expect(view).not.toContain(b);
  });
  test("its items, Label plates…, Layouts… and Build pack…, each doing what its button did", () => {
    expect(view).toContain('{ key: "plates", label: "Label plates…", hint:');
    expect(view).toContain('{ key: "layouts", label: "Layouts…", hint:');
    expect(view).toContain('{ key: "pack", label: "Build pack…", hint:');
    expect(view).toContain('if (key === "plates") void exportPlates();');
    expect(view).toContain('else if (key === "layouts") layoutsAsk = true;');
    expect(view).toContain('else if (key === "pack") void exportPdf(false, false, true);');
  });
  test("a menu button with an icon is the bar's LabelButton (the Buttons setting's), opening under it as every menu does", () => {
    const m = src("MenuButton.svelte");
    expect(m).toContain('<span class="anchor" bind:this={btn}><LabelButton {icon} {label} {title} active={open} {disabled} onclick={toggle} /></span>');
    expect(m).toContain("use:dismiss={{ isOpen: () => open, close: () => (open = false) }}");
  });
});
