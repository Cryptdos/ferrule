/** v0.8.x11 step 1: part icons and the Network view on a dark theme (E274, E275), the top bars (E282, E283), To draw
 * folding away while you place (E280), and a door device's Devices link with no device (E279, Layout's part). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const web = (p: string) => readFileSync(new URL(`../web/${p}`, import.meta.url), "utf8");
const bar = web("components/EditorView.svelte");
/** The labels of a bar's buttons in order, from `start` to `end` in the source, with each rule as "|". */
function order(src: string, start: string, end: string): string[] {
  const a = src.indexOf(start);
  const b = src.indexOf(end, a);
  const part = src.slice(a, b);
  const out: string[] = [];
  for (const m of part.matchAll(/<span class="sep"><\/span>|label="([^"]+)"|>([A-Z][A-Za-z ×n]+…?)<\/button>/g)) out.push(m[0].startsWith("<span") ? "|" : (m[1] ?? m[2])!);
  return out;
}

describe("E274, E275: the sheet's drawing in the theme's text where it's interface", () => {
  const prims = web("components/Prims.svelte");
  test("Prims draws in one ink, black unless its parent sets it", () => {
    expect(prims.match(/var\(--prim-ink, #000\)/g)?.length).toBe(4);
    expect(prims).not.toMatch(/(stroke|fill): #000;/);
  });
  test("a part's icon and the Network view set it to the palette's text; nothing on a sheet does", () => {
    expect(web("components/SymbolIcon.svelte")).toContain("--prim-ink: var(--text)");
    expect(web("components/NetworkView.svelte")).toContain("--prim-ink: var(--text)");
    for (const f of ["Sheet", "ElementView", "PrintView", "GaLayer", "Canvas"]) expect(web(`components/${f}.svelte`)).not.toContain("--prim-ink");
  });
});

describe("E282: Design's bar", () => {
  // v0.9 E42, E43 turn the rest of this round: from the left, and Devices, Place as sheet and Export PDF on it.
  test("(v0.9 E42, after v0.8 E348 and E282) the views, then Check, Schedules, Logic (v0.9 E863, Expectations before it), Devices; on Network Place as sheet, Export PDF", () => {
    const at = bar.indexOf("<!-- Design's bar (v0.9 E42");
    const seg = bar.slice(at, bar.indexOf("{:else}", at));
    expect([...seg.matchAll(/>(Equipment|Parts|Controller|Network)<\/button>/g)].map((m) => m[1])).toEqual(["Equipment", "Parts", "Controller", "Network"]);
    expect([...seg.matchAll(/ label="([^"]+)"/g)].map((m) => m[1])).toEqual(["Check", "Schedules", "Import / Export…", "Logic…", "Devices"]);
    expect(seg).not.toMatch(/Devices…|Templates…|Import points…|To draw…|Suggest…/);
    expect(seg).toContain(">Place sheets…</button>");
  });
  test("Points schedule is Schedules, still opening on its Points tab, and shut from it (v0.9 E790); Duplicate ×n… is off the bar", () => {
    expect(bar).toContain('<LabelButton icon="schedules" label="Schedules" active={editor.inSight("schedules")} onclick={toggleSchedules}');
    expect(bar).not.toContain('label="Points schedule"');
    expect(bar).not.toContain(">Duplicate ×n…</button>");
  });
  // v0.9 E43: in Design too the Devices window, from its bar; Parts' list head's went with v0.9 E389 (P22).
  test("Devices… is on the bar once, not again in Parts' own buttons; in Design it opens the window (v0.9 E43)", () => {
    expect(bar.match(/>Devices…<\/button>/g)).toBeNull();
    expect(bar.match(/>Devices<\/button>/g)).toBeNull();
    expect(bar).toContain('<LabelButton icon="devices" label="Devices" active={editor.inSight("devices")} onclick={() => toggle("devices")}');
  });
});

describe("E283: Draft's bar", () => {
  test("(v0.9 E140) Check, To draw, Supplies, Renumber, Logic (v0.9 E863) | Schedules, Templates, Table, Devices", () => {
    const o = order(bar, "<!-- Draft's bar (v0.9 E140", '{:else if bench === "ga"}');
    expect(o).toEqual(["Check", "To draw…", "Supplies", "Renumber", "Logic…", "|", "Schedules", "Templates", "Table", "Devices"]);
  });
});

describe("E280: To draw folds away while you place", () => {
  const td = web("components/ToDrawView.svelte");
  test("every place from it hides the window, kept where and as it was", () => {
    // A plant's, a piece of one's, the site's LAN's (v0.9 E772) and a run's block's.
    expect(td.match(/if \(startPlacing(Site|Sets)?\(editor, [^)]+\)\) editor\.todrawAway = true/g)?.length).toBe(4);
    expect(bar).toContain("away={editor.todrawAway}");
    expect(web("components/Modal.svelte")).toMatch(/\.window\.away \{\s*visibility: hidden;/);
  });
  test("it comes back once the view is placed or the placing ends", () => {
    expect(bar).toContain('if (editor.todrawAway && !(editor.tool === "place" && ["plant-view", "run", "sitelan"].includes(editor.placeSymbol ?? ""))) editor.todrawAway = false;');
  });
});

describe("E279, in Layout", () => {
  test("a door device with no device: Devices → opens the Devices window; In Design → still goes where a device is given", () => {
    const ga = web("components/GaProps.svelte");
    // Links in its rows (v0.9 E414: the grid's): its size's to its device, or the window; its device's to its row in Design.
    expect(ga).toContain('editor: { kind: "link", to: dd ? `device:${dd.id}` : "devices" }');
    expect(ga).toContain('if (to === "devices") return editor.openDevices([]);');
    expect(ga).toContain("return editor.showDevice(x.rowKey);");
  });
});

describe("E280: Esc while it's away", () => {
  test("a window folded away isn't the top one: Esc cancels the placing, not the window", () => {
    const m = web("components/Modal.svelte");
    expect(m).toContain("for (const w of stack) if (!w.away?.() && (!top || w.z() > top.z())) top = w;");
    expect(m).toContain('if (e.key === "Escape" && !away) {');
  });
});
