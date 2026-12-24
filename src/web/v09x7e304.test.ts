/** v0.9 E304: buttons coloured by what they do, everywhere. */
import { describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";

const dir = new URL("components/", import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith(".svelte"));
const read = (f: string) => readFileSync(new URL(f, dir), "utf8");
const style = readFileSync(new URL("style.css", import.meta.url), "utf8");

/** Every button in a component's markup: its words and its classes. */
function buttons(src: string): { text: string; classes: string[] }[] {
  const m = src.slice(src.indexOf("</script>"), src.includes("<style") ? src.indexOf("<style") : undefined);
  const out: { text: string; classes: string[] }[] = [];
  for (const at of m.matchAll(/<button\b/g)) {
    let k = at.index!;
    let depth = 0;
    for (; k < m.length; k++) {
      const c = m[k];
      if (c === "{") depth++;
      else if (c === "}") depth--;
      else if (c === ">" && depth === 0) break;
    }
    const tag = m.slice(at.index!, k + 1);
    const inner = m.slice(k + 1, m.indexOf("</button>", k));
    const text = inner.replace(/<[^>]+>/g, "").replace(/\{[^{}]*\}/g, "").replace(/\s+/g, " ").trim();
    const classes = [...(tag.match(/\bclass="([^"]*)"/)?.[1].replace(/\{[^}]*\}/g, "").split(/\s+/) ?? []), ...[...tag.matchAll(/class:([\w-]+)/g)].map((x) => x[1]!)].filter(Boolean);
    out.push({ text, classes });
  }
  return out;
}
const all = files.flatMap((f) => buttons(read(f)).map((b) => ({ ...b, file: f })));
const find = (file: string, text: string) => all.find((b) => b.file === file && b.text === text);

describe("E304: blue keeps your work, red loses something, plain changes nothing", () => {
  test("one blue and one red, the same in every window: global, not each component's own", () => {
    expect(style).toMatch(/button\.primary \{\s*background: var\(--fill\);\s*border-color: var\(--fill\);\s*color: var\(--on-fill\);/);
    expect(style).toMatch(/button\.danger \{\s*color: var\(--error\);/);
  });
  test("what keeps your work is blue", () => {
    for (const [f, t] of [
      ["NewPlant.svelte", "Done"],
      ["SuggestDialog.svelte", "Apply"],
      ["DuplicateDialog.svelte", "Create plant"],
      // The import's and a paste's *Take n rows* (v0.9 E422, E419).
      ["ImportDialog.svelte", "Take row"],
      ["PasteReview.svelte", "Take row"],
      ["FileBrowser.svelte", "Save here"],
      ["Panel3dWindow.svelte", "Save PNG"],
      ["PlantPage.svelte", "Save"],
      ["DeletedDialog.svelte", "Restore"],
      ["BackupsDialog.svelte", "Restore as a new project"],
      ["RuleBuilder.svelte", "Done"],
    ] as const)
      expect(find(f, t)?.classes, `${f}: ${t}`).toContain("primary");
  });
  test("what loses something is red", () => {
    for (const [f, t] of [
      ["NewPlant.svelte", "Throw away"],
      ["DeleteSystemDialog.svelte", "Delete its plant too"],
      ["DeletedDialog.svelte", "Delete permanently"],
      ["FileBrowser.svelte", "Replace it"],
      ["ProjectDialog.svelte", "Remove"],
      ["TerminalsBody.svelte", "Clear all numbers"],
      ["DevicesWindow.svelte", "Delete"],
    ] as const)
      expect(find(f, t)?.classes, `${f}: ${t}`).toContain("danger");
    // A set-up's Delete, at its fly-out's foot (E335).
    expect(read("Flyout.svelte")).toContain('{#if remove}<button class="danger" onclick={remove.run}>{remove.label}</button>{/if}');
  });
  test("what changes nothing is plain, everywhere; Keep its plant plain as E310 ruled", () => {
    const plain = all.filter((b) => /^(Cancel|Close|Back|Skip|Skip this one|Keep its plant)$/.test(b.text));
    expect(plain.length).toBeGreaterThan(10);
    for (const b of plain) expect(b.classes.filter((c) => c === "primary" || c === "danger"), `${b.file}: ${b.text}`).toEqual([]);
  });
  test("a button that deletes is never left plain", () => {
    const del = all.filter((b) => /^(Delete|Throw away|Discard)\b/.test(b.text));
    for (const b of del) expect(b.classes, `${b.file}: ${b.text}`).toContain("danger");
  });
  test("Ask's first answer is bold, never blue: it can be any answer", () => {
    expect(read("Ask.svelte")).toContain("<button class:lead={i === 0}");
  });
  test("a window's close is its red circle, a fly-out's a grey ✕", () => {
    expect(read("Flyout.svelte")).toMatch(/\.x \{[^}]*color: var\(--text-2\);/);
  });
});
