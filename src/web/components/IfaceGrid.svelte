<script lang="ts">
  /**
   * A box's interfaces in a window (v0.9 E653, as on the network board), from its card: a row an interface, its kind,
   * its name, a fibre's connector, an Ethernet port's *Powers it* and a converter's *Upstream* (v0.9 E663), on every
   * grid's standard (v0.9 E477): fill down, copy and paste, several picked and deleted, undo. The empty row at its foot
   * adds one; *Add* several at once. Rows copied whole are pasted as new rows after the cursor's; cells go into cells.
   * Each change is one undo, and what it leaves its networks with is said (`settlePorts`). Given a device that holds
   * its interfaces (v0.9 E669), they're its device's, read here and edited in Devices.
   */
  import DataGrid, { type GChoices, type GGroup, type GPick, type GRow } from "./DataGrid.svelte";
  import type { Editor } from "../editor.svelte";
  import { FIBRE_CONNECTORS, type NetPortKind, type Project } from "../../core/model";
  import { NET_PORT_KINDS, SWITCH_PORT_KINDS, addEquipmentPorts, asksUpstream, deviceOfItem, moveEquipmentPort, removeEquipmentPort, updateEquipmentPort } from "../../core/equipment";
  import { OpError } from "../../core/ops";
  import { gridFootKeys } from "../keys";
  import { settlePorts } from "../../core/nettopo";

  let { editor, id }: { editor: Editor; id: string } = $props();

  const item = $derived(editor.project.plant.find((p) => p.id === id));
  const ports = $derived(item?.ports ?? []);
  /** What it can take: a switch, Ethernet and fibre (E662); anything else, any kind. */
  const isSwitch = $derived(item?.equipment === "switch");
  const kinds = $derived(isSwitch ? NET_PORT_KINDS.filter((k) => SWITCH_PORT_KINDS.includes(k.value)) : NET_PORT_KINDS);
  const takes = (k: NetPortKind) => {
    if (isSwitch && !SWITCH_PORT_KINDS.includes(k)) throw new OpError("A switch takes Ethernet and fibre interfaces only");
    return k;
  };
  const kindLabel = (k: NetPortKind) => NET_PORT_KINDS.find((x) => x.value === k)?.label ?? k;
  const kindOf = (s: string) => NET_PORT_KINDS.find((x) => x.label.toLowerCase() === s.trim().toLowerCase() || x.value === s.trim().toLowerCase())?.value;
  const connLabel = (c?: string) => FIBRE_CONNECTORS.find((x) => x.value === (c ?? "sfp"))?.label ?? "";
  const connOf = (s: string) => FIBRE_CONNECTORS.find((x) => x.label.toLowerCase() === s.trim().toLowerCase() || x.value === s.trim().toLowerCase())?.value;

  /** *Upstream* where it's asked (v0.9 E663): a converter's. */
  const upCol = $derived(!!item && asksUpstream(item));
  const cols = $derived([
    { key: "kind", label: "Kind", w: 160, drop: true },
    { key: "name", label: "Name", w: 200 },
    { key: "connector", label: "Connector", w: 120, drop: true },
    { key: "powers", label: "Powers it", w: 110, drop: true },
    ...(upCol ? [{ key: "upstream", label: "Upstream", w: 110, drop: true }] : []),
  ]);
  const keys = $derived(cols.map((c) => c.key));
  const groups: GGroup[] = $derived([
    {
      key: id,
      rows: ports.map((p, i) => ({
        id: p.key,
        n: i + 1,
        cells: {
          kind: { text: kindLabel(p.kind) },
          name: { text: p.name },
          connector: { text: p.kind === "fibre" ? connLabel(p.connector) : "" },
          powers: { text: p.kind === "ethernet" ? (p.powers ? "Yes" : "No") : "" },
          upstream: { text: p.upstream ? "Yes" : "" },
        },
      })),
      empty: { hint: "+ an interface: type its name, or pick its kind", cols: { name: "its name", kind: "its kind" } },
    },
  ]);
  const portOf = (row: GRow) => ports.find((p) => p.key === row.id);
  const editable = (row: GRow, c: string) => {
    const p = portOf(row);
    return !!p && (c === "kind" || c === "name" || (c === "upstream" && upCol) || (c === "connector" && p.kind === "fibre") || (c === "powers" && p.kind === "ethernet"));
  };
  const choices = (_row: GRow, c: string): GChoices | undefined =>
    c === "kind"
      ? { list: kinds.map((k) => ({ text: k.label })) }
      : c === "connector"
        ? { list: FIBRE_CONNECTORS.map((k) => ({ text: k.label })) }
        : c === "powers"
          ? { list: [{ text: "Yes", says: "PoE, one port at most" }, { text: "No" }] }
          : c === "upstream"
            ? { list: [{ text: "Yes", says: "the one it sits on a network by; one at most" }, { text: "No" }] }
            : undefined;

  /** One cell set, as typed. */
  function setOne(p: Project, key: string, c: string, value: string) {
    const v = value.trim();
    if (c === "kind") {
      const k = kindOf(v);
      if (!k) throw new OpError(`"${v}" isn't a kind of interface`);
      updateEquipmentPort(p, id, key, { kind: takes(k) });
    } else if (c === "name") {
      if (!v) throw new OpError("An interface needs a name");
      updateEquipmentPort(p, id, key, { name: v });
    } else if (c === "connector") {
      const k = connOf(v);
      if (!k) throw new OpError(`"${v}" isn't a connector`);
      updateEquipmentPort(p, id, key, { connector: k });
    } else if (c === "powers") updateEquipmentPort(p, id, key, { powers: /^(yes|y|true|1|✓)$/i.test(v) });
    // One at most (v0.9 E663): ticking one unticks the others, refused where a network leaves from it, saying which.
    else if (c === "upstream") updateEquipmentPort(p, id, key, { upstream: /^(yes|y|true|1|✓)$/i.test(v) });
  }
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
      const k = c === "kind" ? kindOf(value) : "ethernet";
      if (!k) throw new OpError(`"${value}" isn't a kind of interface`);
      const port = addEquipmentPorts(p, id, takes(k), 1)[0]!;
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
          const kk = (kc !== undefined && kindOf(kc)) || "ethernet";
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
      {
        label: ks.length === 1 ? "Delete interface" : `Delete ${ks.length} interfaces`,
        run: () =>
          void change((p) => {
            for (const k of ks) removeEquipmentPort(p, id, k);
          }),
      },
    ];
  };
  let addN = $state(1);
  let addKind = $state<NetPortKind>("ethernet");
</script>

<div class="ifgrid">
  <!-- Added several at once, with no device holding them (a device's are set in Devices, v0.9 E669). -->
  {#if !(item && deviceOfItem(editor.project, item)?.ports?.length)}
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
    <table class="ro">
      <thead><tr><th>Name</th><th>Kind</th><th>Connector</th><th>Powers it</th>{#if upCol}<th>Upstream</th>{/if}</tr></thead>
      <tbody>
        {#each d.ports as q (q.key)}<tr><td>{q.name}</td><td>{kindLabel(q.kind)}</td><td>{q.kind === "fibre" ? connLabel(q.connector) : ""}</td><td>{q.kind === "ethernet" ? (q.powers ? "Yes" : "No") : ""}</td>{#if upCol}<td>{q.upstream ? "Yes" : ""}</td>{/if}</tr>{/each}
      </tbody>
    </table>
{:else}
<DataGrid
    {groups}
    {cols}
    label="Its interfaces"
    {editable}
    {choices}
    {oncommit}
    {onempty}
    {onpaste}
    {onsetmany}
    {menuItems}
    footKeys={gridFootKeys({})}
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
  table.ro {
    width: 100%;
    border-collapse: collapse;
    font-size: 12.5px;
  }
  table.ro th,
  table.ro td {
    padding: 4px 8px;
    border-bottom: 1px solid var(--line);
    text-align: left;
  }
  table.ro th {
    color: var(--text-3);
    font-weight: 600;
  }
  table.ro td {
    color: var(--text-2);
  }
</style>
