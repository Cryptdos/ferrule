// v0.9 E652 (with E642), as on the network board: what's clicked on the concept is set up in *Properties*, a property
// grid in a window (R49, P9 and P20 turned round for the Network view), with E677 A's roles in words.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (name: string) => readFileSync(join(import.meta.dir, "components", name), "utf8");
const props = read("NetProps.svelte");
const view = read("NetworkView.svelte");
const labels = (s: string) => [...s.matchAll(/label: "([^"]+)"/g)].map((m) => m[1]!);
/** The rows written for one kind of pick, from its `if (pick.kind === …)` to the next. */
const rowsFor = (kind: string) => {
  const from = props.indexOf(`if (pick.kind === "${kind}") {`);
  return props.slice(from, props.indexOf("if (pick.kind ===", from + 10) > 0 ? props.indexOf("if (pick.kind ===", from + 10) : props.indexOf("const c = project.controllers?.[0];", from));
};

describe("v0.9 E652: Properties, a property grid in a window", () => {
  test("a click on any card, device, set or the controller opens it, the window brought into view and following the picks", () => {
    expect(view).toContain("function pickOn(q: { net?: string; of?: string; dev?: string; set?: string; ctrl?: boolean }) {\n    if (!propsOpen) fitProps();\n    propsOpen = true;");
    expect(view).toContain('<Modal title="Properties" store="network-props" width={400} onclose={() => (propsOpen = false)}>');
    expect(view).toContain("<NetProps {editor} pick={shownPick} />");
  });
  test("the app's property grid: its categories open (P24), the why under its rows, growing to them", () => {
    // Room for the help however few its rows, the grid counted as at least 360 px here alone (E496's third elsewhere).
    expect(props).toContain("<PropGrid {rows} onchange={change} onlink={link} label={title} helpFloor={360} />");
    expect(read("PropGrid.svelte")).toContain("const whyMost = $derived(helpMost(Math.max(gridH, helpFloor)));");
    // A folded summary held to one line, in this grid alone.
    expect(props).toMatch(/\.ngrid :global\(\.coll\) \{\s*min-width: 0;\s*max-width: 100%;\s*overflow: hidden;\s*white-space: nowrap;\s*text-overflow: ellipsis;/);
  });
  test("a network: its name, its kind as it was made, its protocol, where it leaves from, a bus's return leg; the site's its uplinks", () => {
    const net = rowsFor("net");
    for (const l of ["Name", "Kind", "Protocol", "Leaves from", "Return leg ends in the panel", "Uplinks", "Used", "Plugged straight in"]) expect(labels(net)).toContain(l);
    expect(net).toContain('{ id: "kind", category: "Network", label: "Kind", value: net.kind, shown: net.kind === "lan" ? "LAN" : "Bus", editor: { kind: "read" }');
  });
  test("a piece of equipment: its description, kind, device, interfaces, what it links up by, its roles, its network", () => {
    const eq = rowsFor("equip");
    for (const l of ["Description", "Kind", "Device", "Interfaces", "Links up by", "Network"]) expect(labels(eq)).toContain(l);
    expect(eq).toContain("...(it.equipment === \"patch\" ? [] : roleRows(it, \"Its interfaces' roles\")),");
  });
  test("a device on a network: its name and tag read, its device, on it from the drawing or in Design only, where it's plugged in", () => {
    const dev = rowsFor("dev");
    for (const l of ["Name", "Tag", "Device", "On it"]) expect(labels(dev)).toContain(l);
    expect(dev).toContain('{ id: "ddesc", category: "Device", label: "Name", value: it.description, editor: { kind: "read" }');
    expect(dev).toContain("plugRow(net, it.id, it.pluggedInto ?? \"\", \"dplugged\")");
  });
  test("a set: its device, how many, its tags by ranges with *Ranges…*, every tag, where it's plugged in", () => {
    const set = rowsFor("set");
    for (const l of ["Device", "How many", "Tags", "Its tags"]) expect(labels(set)).toContain(l);
    expect(set).toContain('after: { label: "Ranges…", to: "set:dup"');
  });
  test("the controller: its tag and its description read only (its name is its page's), its device, its roles, what it sits on", () => {
    const c = props.slice(props.indexOf("const c = project.controllers?.[0];"), props.indexOf("function change("));
    expect(c).toContain('{ id: "cdesc", category: "Controller", label: "Description", value: c.description, editor: { kind: "read" }');
    for (const l of ["Tag", "Description", "Device", "Network"]) expect(labels(c)).toContain(l);
  });
  test("no address and no setting anywhere in it (R58)", () => {
    for (const s of ['label: "IP address"', 'label: "Device instance"', 'label: "Subnet"', 'label: "Baud"', 'label: "Addresses"', "By others"]) expect(props).not.toContain(s);
  });
  test("each change one undo, a refusal saying why; a description never left empty (v0.9 E290)", () => {
    expect(props).toContain("const ok = editor.apply((p) => {");
    expect(props).toContain('if (!value.trim()) throw new OpError("Network equipment needs a description: Network names it by it");');
  });
});

describe("v0.9 E642, with E652: nothing moves as things are picked", () => {
  test("no fly-out beside the picture: Properties lies over it in a window that's moved and sized as every window is", () => {
    expect(view).not.toContain("<Flyout");
    expect(view).toContain('const k = "win.network-props";');
  });
});

describe("v0.9 E677 A: a port's role said in words, against each interface, with no role to set", () => {
  test("its link up, what's switched into its LAN through it, a network leaving it, the rest free or short", () => {
    for (const s of ['says: "its link up"', "says: `switched into ${on.name}`", "says: `${n.name} leaves here`", "label: `${short(k)} · free`", "label: `${short(k)} · short`"]) expect(props).toContain(s);
    expect(props).toContain("value: `${mine.length} of ${total} used`,");
  });
  test("read only: a role follows from what uses the port, so none is picked", () => {
    expect(props).toContain('...mine.map((u, i) => ({ id: `role:${k}:${i}`, category, label: `${short(k)} · ${u.says}`, value: u.what, editor: { kind: "read" as const } })),');
  });
});
