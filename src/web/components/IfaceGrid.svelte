<script lang="ts">
  /**
   * A box's interfaces in a window (v0.9 E653, as on the network board), from its card: a row an interface, its kind,
   * its name, a fibre's connector, an Ethernet port's *Powers it* and a converter's *Upstream* (v0.9 E663), on every
   * grid's standard (v0.9 E477): fill down, copy and paste, several picked and deleted, undo. The empty row at its foot
   * adds one; *Add* several at once. Rows copied whole are pasted as new rows after the cursor's; cells go into cells.
   * Each change is one undo, and what it leaves its networks with is said (`settlePorts`). Given a device that holds
   * its interfaces (v0.9 E669), they're its device's, read here and edited in Devices.
   */
  import ShortGrid from "./ShortGrid.svelte";
  import DataGrid, { type GChoices, type GGroup, type GPick, type GRow } from "./DataGrid.svelte";
  import type { Editor } from "../editor.svelte";
  import { FIBRE_CONNECTORS, type NetPortKind, type Project } from "../../core/model";
  import { NET_PORT_KINDS, SWITCH_PORT_KINDS, addEquipmentPorts, asksUpstream, deviceOfItem, moveEquipmentPort, portsFixed, removeEquipmentPort, updateEquipmentPort } from "../../core/equipment";
  import { OpError } from "../../core/ops";
  import { ifaceCells, ifaceChoices, ifaceCols, ifaceKind, ifaceKinds, ifacePatch } from "../../core/ifacegrid";
  import { settlePorts } from "../../core/nettopo";

  let { editor, id }: { editor: Editor; id: string } = $props();

  const item = $derived(editor.project.plant.find((p) => p.id === id));
  const ports = $derived(item?.ports ?? []);
  /** A patch point's two (E764): renamed, or of another kind, never added to or taken from. */
  const fixed = $derived(!!item && portsFixed(item));
  /** What it can take: a switch, Ethernet and fibre (E662); anything else, any kind. */
  const isSwitch = $derived(item?.equipment === "switch");
  const kinds = $derived(ifaceKinds(isSwitch));
  /** *Upstream* where it's asked (v0.9 E663): a converter's. */
  const upCol = $derived(!!item && asksUpstream(item));
  const cols = $derived(ifaceCols(upCol));
  const keys = $derived<string[]>(cols.map((c) => c.key));
  const groups: GGroup[] = $derived([
    {
      key: id,
      rows: ports.map((p) => ({ id: p.key, cells: ifaceCells(p, fixed) })),
      ...(fixed ? {} : { empty: { hint: "+ an interface: type its name, or pick its kind", cols: { name: "its name", kind: "its kind" } } }),
    },
  ]);
  const editable = (row: GRow, _c: string) => ports.some((p) => p.key === row.id);
  const choices = (_row: GRow, c: string): GChoices | undefined => ifaceChoices(c, isSwitch);

  /** One cell set, as typed. */
  const setOne = (p: Project, key: string, c: string, value: string) => void updateEquipmentPort(p, id, key, ifacePatch(c, value, isSwitch));
  /** A change, then what it leaves its networks with (16:04): off one it can't be on now, said in the flash. One undo. */
  function change(f: (p: Project) => void, portsGone = true): boolean {
    let said = "";
    const ok = editor.apply((p) => {
      f(p);
      said = settlePorts(p, id, portsGone);
    });
    if (ok && said) editor.flash(said);
    return ok;
  }
  function oncommit(row: GRow, c: string, value: string): string | void {
    if (change((p) => setOne(p, row.id, c, value), c !== "name")) return row.id;
  }
  function onsetmany(sets: { row: GRow; col: string; value: string }[]) {
    change((p) => {
      for (const x of sets) setOne(p, x.row.id, x.col, x.value);
    }, sets.some((x) => x.col !== "name"));
  }
  function onempty(_g: GGroup, c: string, value: string): string | void {
    let made = "";
    const ok = editor.apply((p) => {
      const k = c === "kind" ? ifaceKind(value) : "ethernet";
      if (!k) throw new OpError(`"${value}" isn't a kind of interface`);
      const port = addEquipmentPorts(p, id, ifacePatch("kind", k, isSwitch).kind!, 1)[0]!;
      if (c === "name" && value.trim()) updateEquipmentPort(p, id, port.key, { name: value.trim() });
      made = port.key;
    });
    if (ok) return made;
  }
  /** A paste: rows copied whole as new rows after the cursor's; cells into cells from it, rows past the last added. */
  function onpaste(text: string, at: { row?: GRow; group: GGroup; col: string }) {
    const grid = text.replace(/\r?\n$/, "").split(/\r?\n/).map((l) => l.split("\t"));
    const whole = grid.every((cells) => cells.length === keys.length);
    const c0 = whole ? 0 : Math.max(0, keys.indexOf(at.col));
    const i0 = at.row ? ports.findIndex((p) => p.key === at.row!.id) : ports.length;
    let n = 0;
    let left = 0;
    let added = 0;
    let said = "";
    editor.apply((p) => {
      const it = p.plant.find((x) => x.id === id)!;
      grid.forEach((cells, di) => {
        let key = whole ? undefined : it.ports?.[i0 + di]?.key;
        if (!key) {
          const kc = cells[keys.indexOf("kind") - c0];
          const kk = (kc !== undefined && ifaceKind(kc)) || "ethernet";
          const port = addEquipmentPorts(p, id, isSwitch && !SWITCH_PORT_KINDS.includes(kk) ? "ethernet" : kk, 1)[0]!;
          key = port.key;
          added++;
          if (whole && at.row) moveEquipmentPort(p, id, key, Math.min(i0 + 1 + di, (it.ports?.length ?? 1) - 1));
        }
        cells.forEach((v, dc) => {
          const c = keys[c0 + dc];
          if (!c || (whole && c === "kind")) return;
          // A name already taken is left as the new one's own.
          if (c === "name" && whole && it.ports?.some((x) => x.key !== key && x.name === v.trim())) return void left++;
          try {
            if (v.trim() || c === "powers") setOne(p, key!, c, v);
            n++;
          } catch {
            left++;
          }
        });
      });
      said = settlePorts(p, id, true);
    });
    editor.flash(`${said ? `${said}. ` : ""}${added ? `${added} interface${added === 1 ? "" : "s"} added; ` : ""}pasted into ${n} cell${n === 1 ? "" : "s"}${left ? `; ${left} left, where a cell doesn't take what was copied or the name is taken` : ""}`);
  }
  const menuItems = (pick: GPick) => {
    const ks = pick.rows.map((r) => r.row.id).filter((k) => ports.some((p) => p.key === k));
    if (!ks.length) return [];
    const i = ports.findIndex((p) => p.key === ks[0]);
    return [
      ...(ks.length === 1 && i > 0 ? [{ label: "Move up", run: () => void editor.apply((p) => moveEquipmentPort(p, id, ks[0]!, i - 1)) }] : []),
      ...(ks.length === 1 && i < ports.length - 1 ? [{ label: "Move down", run: () => void editor.apply((p) => moveEquipmentPort(p, id, ks[0]!, i + 1)) }] : []),
      ...(fixed
        ? []
        : [
            {
              label: ks.length === 1 ? "Delete interface" : `Delete ${ks.length} interfaces`,
              run: () =>
                void change((p) => {
                  for (const k of ks) removeEquipmentPort(p, id, k);
                }),
            },
          ]),
    ];
  };
  let addN = $state(1);
  let addKind = $state<NetPortKind>("ethernet");
</script>

<div class="ifgrid">
  <!-- Added several at once, with no device holding them (a device's are set in Devices, v0.9 E669). -->
  {#if fixed}
  <p class="two">A patch point has two ports, one each side of its cable. For another cable, add another patch point.</p>
  {:else if !(item && deviceOfItem(editor.project, item)?.ports?.length)}
  <div class="ifadd">
    <input type="number" min="1" max="64" bind:value={addN} aria-label="How many" />
    <span>×</span>
    <select bind:value={addKind} aria-label="Kind">
      {#each kinds as k (k.value)}<option value={k.value}>{k.label}</option>{/each}
    </select>
    <button onclick={() => editor.apply((p) => void addEquipmentPorts(p, id, addKind, Math.max(1, Math.min(64, Number(addN) || 1))))}>Add</button>
  </div>
  {/if}
  <!-- Its device drives its interfaces once it's given one that holds them (19:16, v0.9 E669): read here, edited in
       Devices. Given one that holds none, they're its own, edited here (DE-163). -->
{#if item && deviceOfItem(editor.project, item)}
  {@const d = deviceOfItem(editor.project, item)!}
  <div class="whose">
    {#if d.ports?.length}<span>Its device's, <b>{d.name}</b>: the device drives them; they're edited in Devices.</span>{:else}<span>Its device, <b>{d.name}</b>, holds no interfaces yet: these are its own till they're set in Devices.</span>{/if}
    <button onclick={() => editor.goToDevice(d.id)} title="Its device in the Devices window, where its interfaces are set">Open in Devices</button>
  </div>
{/if}
{#if item && deviceOfItem(editor.project, item)?.ports?.length}
  {@const d = deviceOfItem(editor.project, item)!}
    <ShortGrid readonly groups={[{ key: "dev", rows: d.ports!.map((q) => ({ id: q.key, cells: ifaceCells(q, fixed) })) }]} {cols} label="Its device's interfaces" store="ifaces" />
{:else}
<DataGrid
    {groups}
    {cols}
    label="Its interfaces"
    store="ifaces"
    {editable}
    {choices}
    {oncommit}
    {onempty}
    {onpaste}
    {onsetmany}
    {menuItems}
    count="{ports.length} interface{ports.length === 1 ? '' : 's'}"
    flash={(s) => editor.flash(s)}
    undo={() => editor.undo()}
    redo={() => editor.redo()}
  />
{/if}
</div>

<style>
  .ifgrid {
    display: flex;
    flex-direction: column;
    gap: 8px;
    height: min(62vh, 460px);
    min-height: 0;
  }
  .ifadd {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .ifadd input {
    width: 60px;
  }
  .whose {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 8px;
    padding: 6px 10px;
    border: 1px solid var(--line);
    border-left: 3px solid var(--accent);
    border-radius: 4px;
    background: color-mix(in srgb, var(--accent) 7%, transparent);
    font-size: 12px;
    color: var(--text-2);
  }
  .whose button {
    flex: none;
  }
</style>
