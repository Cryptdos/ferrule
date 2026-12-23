<script lang="ts">
  /**
   * *Picked* for parts (v0.9 E364 with E367; on Equipment's Picked page since v0.9 E383): with several parts ticked, its
   * head says how many and which; *What they share* sets their device together (F24), offering only devices that suit
   * them all, *(mixed)* where theirs differ, one change setting them all as one undo (a part's page edits only its
   * device, so that's what they share here); then a row each: its tick box (unticked, it's let go), its tag and what it
   * is (a part's tag is Renumber's, R53, so it's read here, not typed), its device picked there, Check's mark, and *Set
   * up*, opening its fly-out over this page with the ticks kept (v0.9 E384). A click on a row away from its fields opens
   * that one's page.
   */
  import { deviceRows, deviceSuits, rowLeft, type DeviceRow } from "../../core/devicerows";
  import { setDevices } from "../../core/ops";
  import { elementFlags, markOf } from "../checkdots";
  import type { Editor } from "../editor.svelte";
  import Icon from "./Icon.svelte";
  import PickedHead from "./PickedHead.svelte";
  import PickedTable from "./PickedTable.svelte";
  import SharedCard, { type SharedField } from "./SharedCard.svelte";

  let { editor, onsetup }: { editor: Editor; onsetup: (key: string) => void } = $props();
  const rows = $derived(deviceRows(editor.project).filter((r) => editor.deviceTicks.includes(r.key)));
  const flags = $derived(elementFlags(editor.findings));
  const offered = (r: DeviceRow) => [...(editor.project.devices ?? [])].filter((d) => deviceSuits(d, r) || d.id === r.device?.id).sort((a, b) => a.name.localeCompare(b.name));
  const markFor = (r: DeviceRow) => {
    const id = r.key.startsWith("el:") ? r.key.slice(3) : "";
    const f = id ? flags.get(id) : undefined;
    const said = f ? editor.findings.filter((x) => x.level !== "info" && (x.ids ?? []).includes(id)).map((x) => x.message).join("\n") : "";
    return markOf(rowLeft(r) ? 1 : 0, rowLeft(r) ? ["No device yet"] : [], f ? { level: f, said } : undefined);
  };
  const open = (key: string) => (editor.designPick = { plant: [], row: key });
  const prows = $derived(rows.map((r) => ({ key: r.key, label: r.tag, mark: markFor(r) })));

  /** Their device (F24): only the devices that suit every one of them. */
  const suitAll = $derived([...(editor.project.devices ?? [])].filter((d) => rows.length > 0 && rows.every((r) => deviceSuits(d, r))).sort((a, b) => a.name.localeCompare(b.name)));
  const theirs = $derived(rows.every((r) => (r.device?.id ?? "") === (rows[0]?.device?.id ?? "")) ? (rows[0]?.device?.id ?? "") : null);
  const fields: SharedField[] = $derived([
    {
      key: "device",
      label: "Device",
      kind: "select",
      value: theirs ?? "",
      mixed: theirs === null,
      options: [{ value: "", label: "None yet" }, ...suitAll.map((d) => ({ value: d.id, label: d.name }))],
      onpick: (v) => editor.apply((p) => setDevices(p, rows.map((r) => r.key), v || null)),
      title: "Only the devices that suit them all",
      note: suitAll.length ? undefined : "no device suits them all",
    },
  ]);
</script>

<PickedHead count={rows.length} noun="parts" who={rows.map((r) => r.tag || r.type).join(", ")} />
<SharedCard count={rows.length} {fields} />
<PickedTable icon="devices" columns={["Tag", "What it is", "Device"]} rows={prows} onopen={open} onuntick={(k) => (editor.deviceTicks = editor.deviceTicks.filter((x) => x !== k))}>
  {#snippet cells(key: string)}
    {@const r = rows.find((x) => x.key === key)!}
    <td class="tag">{r.tag}</td>
    <td class="dim">{r.what}</td>
    <td>
      <select value={r.device?.id ?? ""} class:unset={!r.device} onchange={(e) => editor.apply((p) => setDevices(p, [r.key], e.currentTarget.value || null))} aria-label="Device">
        <option value="">none yet</option>
        {#each offered(r) as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
      </select>
    </td>
  {/snippet}
  {#snippet acts(key: string)}
    <!-- Its Set up (v0.9 E384): its fly-out over this page, the ticks kept. -->
    <button class="icon" title="Set up: its device, as steps" onclick={() => onsetup(key)}><Icon name="setup" /></button>
  {/snippet}
</PickedTable>

<style>
  .tag {
    font-weight: 600;
  }
  .dim {
    color: var(--text-2);
  }
  select.unset {
    color: var(--text-3);
  }
</style>
