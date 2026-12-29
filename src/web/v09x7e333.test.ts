/** v0.9 E333: a piece of equipment's set-up as steps. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const v = readFileSync(new URL("components/NetworkView.svelte", import.meta.url), "utf8");
const m = v.slice(v.indexOf("</script>"), v.indexOf("<style>"));

describe("E333: a piece of equipment's set-up as steps", () => {
  test("Kind, Device, Description, with its progress, in the fly-out", () => {
    expect(v).toContain('{ key: "kind", label: "Kind", answer: equipmentLabel(eqPick.equipment!) }');
    expect(v).toContain('{ key: "device", label: "Device", hint: "its make, model and size", answer: eqDevices.find((d) => d.id === eqPick.device)?.name }');
    expect(v).toContain('{ key: "description", label: "Description", hint: "needed: Network names it by it", answer: eqPick.description.trim() || undefined }');
    expect(m).toContain("<Steps steps={eqSteps} bind:open={eqOpen} body={eqBody} />");
    // No list boxes for Kind beside a Device box: the steps are the set-up.
    expect(m).not.toContain('<div class="pair">');
  });
  test("a kind is a chip, a pick by hand moving the step on; a device picked moves it on, none yet doesn't", () => {
    // Each with its icon, an older kind reading as a converter (v0.9 E662).
    expect(m).toContain("onclick={(e) => (editor.apply((p) => setEquipmentKind(p, q.id, kind.value)), stepPicked(e))}><Icon name={kind.icon} size={14} /> {kind.label}</button>");
    expect(m).toContain("if (v) stepPicked(e);");
  });
  test("Done and Delete at its foot (E335); Done greyed with no description (E290)", () => {
    expect(m).toContain('doneOff={q.description.trim() ? undefined : "Give it a description first: network equipment always has one"}');
    expect(m).toContain('remove={{ label: "Delete equipment"');
  });
});
