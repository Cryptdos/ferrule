<script lang="ts">
  /**
   * What several picked plant share, edited together (v0.9 E316, E311's rule in Design's lists): *Device*, offering only
   * devices that suit them all; *Put on network*, a LAN or a bus for all of them at once; and the other settings they
   * share, *Connects by*, *Mark* and *Power*. Where theirs differ it says *(mixed)* and nothing is lit. One change sets
   * them all, as one undo. What's one plant's alone (its tag, its points) isn't here.
   */
  import { CONNECTS, PLANT_MARKS, type PlantItem, type PlantMark } from "../../core/model";
  import { setDevices, tookTerminalsText, updatePlant, type TookTerminals } from "../../core/ops";
  import { deviceRows, deviceSuits } from "../../core/devicerows";
  import { setPlantDesign } from "../../core/design";
  import { putOnNetwork } from "../../core/network";
  import type { Editor } from "../editor.svelte";
  import SharedCard, { type SharedField } from "./SharedCard.svelte";

  let { editor, many }: { editor: Editor; many: PlantItem[] } = $props();
  const MIXED = "\u0000mixed";
  const ids = $derived(many.map((p) => p.id));
  /** One value where they all have it, else MIXED. */
  const shared = <T,>(f: (p: PlantItem) => T): T | typeof MIXED => (many.every((p) => f(p) === f(many[0]!)) ? f(many[0]!) : MIXED);

  const rows = $derived(deviceRows(editor.project).filter((r) => ids.some((id) => r.key === `plant:${id}`)));
  /** Only the devices that suit every one of them. */
  const offered = $derived([...(editor.project.devices ?? [])].filter((d) => rows.length === many.length && rows.every((r) => deviceSuits(d, r))).sort((a, b) => a.name.localeCompare(b.name)));
  const device = $derived(shared((p) => p.device ?? ""));
  function giveDevice(id: string) {
    let took: TookTerminals[] = [];
    editor.apply((p) => (took = setDevices(p, ids.map((x) => `plant:${x}`), id || null)));
    if (took.length) editor.flash(took.map(tookTerminalsText).join("; "));
  }

  const nets = $derived(editor.project.networks ?? []);
  const network = $derived(shared((p) => p.network ?? ""));
  const connects = $derived(shared((p) => p.connects ?? "hardwired"));
  const mark = $derived(shared((p) => p.mark ?? ""));
  const power = $derived(shared((p) => p.power ?? "none"));
  function setPower(v: "none" | "others" | "panel") {
    editor.apply((p) => ids.forEach((id) => updatePlant(p, id, { power: v, ...(v !== "panel" ? { powerPoints: [] } : {}) })));
  }
  const one = (v: string) => (v === MIXED ? { value: "", mixed: true } : { value: v, mixed: false });
  const fields: SharedField[] = $derived([
    { key: "device", label: "Device", kind: "select", ...one(device), options: [{ value: "", label: "None yet" }, ...offered.map((d) => ({ value: d.id, label: d.name }))], onpick: giveDevice, title: "Only the devices that suit them all", note: offered.length ? undefined : "no device suits them all" },
    {
      key: "network",
      label: "Put on network",
      kind: "select",
      ...one(network),
      options: [{ value: "", label: "None" }, ...nets.map((n) => ({ value: n.id, label: `${n.name || "(unnamed)"}${n.protocol ? ` · ${n.protocol}` : ""}` }))],
      onpick: (v) => editor.apply((p) => putOnNetwork(p, ids, v)),
      title: "Every one of them on this LAN or bus at once",
      note: nets.length ? undefined : "no networks yet: + Network in Network",
    },
    { key: "connects", label: "Connects by", kind: "chips", ...one(connects), options: CONNECTS.map((c) => ({ value: c.value, label: c.label })), onpick: (v) => editor.apply((p) => ids.forEach((id) => setPlantDesign(p, id, { connects: v as (typeof CONNECTS)[number]["value"] }))) },
    { key: "mark", label: "Mark", kind: "select", ...one(mark), options: [{ value: "", label: "No mark" }, ...PLANT_MARKS.map((m) => ({ value: m.value, label: m.label }))], onpick: (v) => editor.apply((p) => ids.forEach((id) => setPlantDesign(p, id, { mark: v as PlantMark | "" }))) },
    {
      key: "power",
      label: "Power",
      kind: "chips",
      ...one(power),
      options: [
        { value: "none", label: "None" },
        { value: "others", label: "By others", title: "Each view prints POWER BY OTHERS" },
        { value: "panel", label: "From the panel", title: "Its power points are ticked on each plant's own set-up" },
      ],
      onpick: (v) => setPower(v as "none" | "others" | "panel"),
    },
  ]);
</script>

<!-- On the one card of what several share (v0.9 E383), as Parts' Picked page is. -->
<SharedCard count={many.length} {fields} />
