<script lang="ts">
  /**
   * A network equipment device's interfaces (v0.9 E669), on the grid (E817): the product's, held on its device and edited
   * here alone; equipment given it takes them. A row an interface, as a box's own has them (`IfaceGrid`), dragged into
   * their order by their numbers; one more in the empty row, or several at once with *Add*. Each change is the whole list,
   * checked as an item's is. A converter's mark its *Upstream* one (v0.9 E663), where the product fixes it: the one it sits
   * on a network by, one at most.
   */
  import type { NetPort, NetPortKind } from "../../core/model";
  import { checkedPorts, portsAdded, portsMoved, portsPatched } from "../../core/equipment";
  import { ifaceCells, ifaceChoices, ifaceCols, ifaceKind, ifaceKinds, ifacePatch } from "../../core/ifacegrid";
  import type { GRow } from "./DataGrid.svelte";
  import ShortGrid from "./ShortGrid.svelte";

  let { ports, switchOnly = false, passive = false, upstream = false, onset, onerror, undo, redo }: { ports: NetPort[]; switchOnly?: boolean; passive?: boolean; upstream?: boolean; onset: (list: NetPort[]) => void; onerror: (message: string) => void; undo?: () => void; redo?: () => void } = $props();

  const kinds = $derived(ifaceKinds(switchOnly));
  let addCount = $state(1);
  let addKind = $state<NetPortKind>("ethernet");

  /** A list changed, checked as an item's is: refused, it says why and nothing changes. */
  function set(make: () => NetPort[]): boolean {
    try {
      onset(checkedPorts(make(), switchOnly));
      return true;
    } catch (e) {
      onerror((e as Error).message);
      return false;
    }
  }
  const cells = (sets: { row: GRow; col: string; value: string }[]) => void set(() => sets.reduce((l, x) => portsPatched(l, x.row.id, ifacePatch(x.col, x.value, switchOnly)), ports));
  const add = (list: NetPort[], kind: NetPortKind, n = 1) => portsAdded(list, new Set(list.map((p) => p.key)), kinds.some((k) => k.value === kind) ? kind : "ethernet", n);
  /** One more, from the empty row: named, or of the kind picked. */
  function more(lines: Record<string, string>[]): string | undefined {
    let key = "";
    const ok = set(() =>
      lines.reduce((l, x) => {
        const { ports: next, added } = add(l, ifaceKind(x.kind ?? "") ?? "ethernet");
        key = added[0]!.key;
        // A name that's taken is left as its own, as a box's is.
        return Object.entries(x).reduce((a, [c, v]) => (v && c !== "kind" && !(c === "name" && a.some((p) => p.key !== key && p.name === v.trim())) ? portsPatched(a, key, ifacePatch(c, v, switchOnly)) : a), next);
      }, ports),
    );
    return ok ? key : undefined;
  }
</script>

<div class="ifaces">
  <ShortGrid
    groups={[{ key: "ports", rows: ports.map((p) => ({ id: p.key, cells: ifaceCells(p, passive) })), empty: { hint: "", cols: { kind: "Another: pick its kind", name: "Another: type its name" }, ghost: { name: "<name>" } } }]}
    cols={ifaceCols(upstream)}
    label="Its interfaces"
    store="device.ifaces"
    ordered
    editable={() => true}
    choices={(_r, c) => ifaceChoices(c, switchOnly)}
    emptyChoices={(c) => (c === "kind" ? ifaceChoices(c, switchOnly) : undefined)}
    onset={cells}
    onpast={(lines) => void more(lines)}
    onempty={(_g, c, v) => (v.trim() ? more([{ [c]: v }]) : undefined)}
    ondeleterows={(rs) => void set(() => ports.filter((p) => !rs.some((r) => r.id === p.key)))}
    onmoverows={(rs, before) => void set(() => { const ids = rs.map((r) => r.id); const rest = ports.filter((p) => !ids.includes(p.key)); const at = before ? rest.findIndex((p) => p.key === before.id) : rest.length; return [...rest.slice(0, at), ...ports.filter((p) => ids.includes(p.key)), ...rest.slice(at)]; })}
    {undo}
    {redo}
    onmove={(rs, dir) => rs.length === 1 && void set(() => portsMoved(ports, rs[0]!.id, ports.findIndex((p) => p.key === rs[0]!.id) + dir))} />
  <div class="add">
    <input type="number" min="1" max="48" bind:value={addCount} aria-label="How many" />
    <span>×</span>
    <select bind:value={addKind} aria-label="Kind of interface">
      {#each kinds as k (k.value)}<option value={k.value}>{k.label}</option>{/each}
    </select>
    <button onclick={() => set(() => add(ports, addKind, addCount).ports)}>Add</button>
  </div>
</div>

<style>
  .ifaces {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 0 0 4px;
  }
  .add {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0 8px;
  }
  .add input {
    width: 4em;
  }
</style>
