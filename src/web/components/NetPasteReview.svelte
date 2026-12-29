<script lang="ts">
  /**
   * A paste into the network grid (v0.9 E420), reviewed before any of it goes in, as a network sheet is (E422's review
   * for E340's sheet): each row a device on its network, *Add*, *Change* or *Same*, its cells edited in place; *Take n
   * rows* takes them, one undo; *Back* leaves it, nothing taken. Rows copied whole (v0.9 E654, as on the network board)
   * are new rows: a tag already in the project is shown taken, the next free offered (*Use DSP-02*), never put in; network
   * equipment comes in as equipment, named by its description, a copy of the one copied; they go in after the row the
   * cursor was on.
   */
  import { NET_REVIEW_COLS, applyNetReview, netReviewRows, type NetRCol } from "../../core/netreview";
  import { decisionOf, reviewSummary, type Decision, type RowKind } from "../../core/review";
  import type { readNetworkFile } from "../../core/importnetworks";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";
  import ReviewTable from "./ReviewTable.svelte";
  import { plantLabel, type EquipmentKind } from "../../core/model";
  import { EQUIPMENT_KINDS, addEquipment, addEquipmentPorts, equipmentLabel, portsText, updateEquipmentPort } from "../../core/equipment";
  import { portKindsFor, putOnNetwork } from "../../core/network";
  import { setDevices } from "../../core/ops";
  import { nextTagFree, nextNameFree } from "../../core/netgrid";

  let {
    editor,
    read,
    where,
    asNew = false,
    after,
    meta = {},
    onclose,
  }: {
    editor: Editor;
    read: ReturnType<typeof readNetworkFile>;
    where: string;
    /** Rows copied whole (v0.9 E654): each a new device, its tag its own, the designer's to give. */
    asNew?: boolean;
    /** The plant they go in after: the row the cursor was on. */
    after?: string;
    /** Each whole row's kind, device and description as copied, by line (the sheet can't say them). */
    meta?: Record<number, { kind: string; device: string; description: string }>;
    onclose: () => void;
  } = $props();

  let edits: Record<string, Record<string, string>> = $state({});
  let decided: Record<string, Decision> = $state({});
  let start: Partial<Record<RowKind, Decision>> = $state({});
  const snap = () => $state.snapshot(editor.project) as typeof editor.project;
  const eqKindOf = (s: string): EquipmentKind | undefined => EQUIPMENT_KINDS.find((k) => k.label.toLowerCase() === s.trim().toLowerCase())?.value;
  /** A row copied whole that's network equipment: named by its description, not a drafted tag (v0.9 E290). */
  const eqOf = (r: { line?: number }) => (r.line !== undefined && meta[r.line] ? eqKindOf(meta[r.line]!.kind) : undefined);
  const rows = $derived.by(() => {
    const base = netReviewRows(snap(), read, edits as Record<string, Partial<Record<NetRCol, string>>>);
    if (!asNew) return base;
    // Rows copied whole are new: a tag already in the project is the designer's to change, the next offered, never put in.
    const p = snap();
    const used = new Set(p.plant.map((x) => plantLabel(x)));
    const eqNames = new Set(p.plant.filter((x) => x.equipment).map((x) => x.description.trim().toLowerCase()));
    return base.map((r) => {
      const c = r.cells as Record<string, string>;
      const ek = eqOf(r);
      if (ek) {
        // Equipment: its description is what names it, its tag a drafted one it hasn't got.
        const desc = (c.description ?? "").trim();
        const net = (p.networks ?? []).find((n) => n.name === c.network);
        const src = p.plant.find((x) => x.equipment && x.description === meta[r.line!]?.description);
        const cells = { ...c, tag: "" };
        if (!desc) return { ...r, cells, kind: "problem" as const, what: `A ${equipmentLabel(ek).toLowerCase()} needs a description: Network names it by it`, fixes: [] };
        if (eqNames.has(desc.toLowerCase())) {
          const next = nextNameFree(eqNames, desc);
          return { ...r, cells, kind: "problem" as const, what: `${desc} is in the project already: give it a description of its own`, fixes: next ? [{ label: `Use ${next}`, col: "description", value: next }] : [] };
        }
        if (!net) return { ...r, cells, kind: "problem" as const, what: `There's no network ${c.network}`, fixes: [] };
        if (ek === "switch" && net.kind === "bus") return { ...r, cells, kind: "problem" as const, what: "A switch goes on a LAN", fixes: [] };
        const dev = meta[r.line!]?.device;
        return { ...r, cells, kind: "add" as const, what: `add ${equipmentLabel(ek).toLowerCase()}: ${desc}, on ${net.name}${src ? `, as ${src.description}: ${portsText(src)}` : ""}${dev ? `, ${dev}` : ""}`, fixes: [] };
      }
      const tag = (c.tag ?? "").trim();
      if (tag && (r.kind === "same" || r.kind === "change") && used.has(tag)) {
        const next = nextTagFree(used, tag);
        return { ...r, kind: "problem" as const, what: `${tag} is in the project already: give it a tag of its own`, fixes: next ? [{ label: `Use ${next}`, col: "tag", value: next }] : [] };
      }
      return r;
    });
  });
  const decide = (r: { id: string; kind: RowKind }) => decisionOf(r as never, decided, start);
  const summary = $derived(reviewSummary(rows as never, decide as never));
  const cols = NET_REVIEW_COLS.map(([k, label]) => ({ key: k, label, edit: true, narrow: k === "kind" }));
  const edit = (id: string, col: string, value: string) => (edits = { ...edits, [id]: { ...(edits[id] ?? {}), [col]: value } });

  function take() {
    const ds = $state.snapshot(decided) as Record<string, Decision>;
    const st = $state.snapshot(start) as Partial<Record<RowKind, Decision>>;
    const e = $state.snapshot(edits) as Record<string, Partial<Record<NetRCol, string>>>;
    const byId = new Map(rows.map((x) => [x.id, x]));
    const said = summary.said.replace(/ · one undo$/, "");
    const ok = editor.apply((p) => {
      const before = new Set(p.plant.map((x) => x.id));
      // Equipment rows aren't the sheet's (it would add a device): they're made below, as equipment.
      applyNetReview(p, read, e, (id) => (byId.get(id) && eqOf(byId.get(id)!) ? "skip" : decisionOf(byId.get(id) as never, ds, st)));
      for (const row of rows) {
        const ek = eqOf(row);
        const m = row.line !== undefined ? meta[row.line] : undefined;
        if (!m || decisionOf(row as never, ds, st) !== "take" || row.kind === "problem") continue;
        const c = row.cells as Record<string, string>;
        if (ek) {
          const net = (p.networks ?? []).find((n) => n.name === c.network);
          if (!net) continue;
          const src = p.plant.find((x) => x.equipment && x.description === m.description);
          const it = addEquipment(p, ek);
          it.description = (c.description ?? "").trim();
          // A copy of the one copied: its interfaces as its are; else the one it needs on its network.
          if (src?.ports?.length)
            for (const port of src.ports) {
              const np = addEquipmentPorts(p, it.id, port.kind, 1, port.connector)[0];
              if (np) updateEquipmentPort(p, it.id, np.key, { name: port.name, ...(port.powers ? { powers: true } : {}) });
            }
          else addEquipmentPorts(p, it.id, portKindsFor(net)[0]!, 1);
          const dev = (p.devices ?? []).find((d) => d.name === m.device) ?? (src?.device ? (p.devices ?? []).find((d) => d.id === src.device) : undefined);
          if (dev)
            try {
              setDevices(p, [`plant:${it.id}`], dev.id);
            } catch {
              /* a device that doesn't suit it is left for its card */
            }
          putOnNetwork(p, [it.id], net.id);
        } else if (m.device) {
          // A device's device, as copied.
          const it = p.plant.find((x) => !before.has(x.id) && plantLabel(x) === (c.tag ?? "").trim());
          const dev = (p.devices ?? []).find((d) => d.name === m.device);
          if (it && dev)
            try {
              setDevices(p, [`plant:${it.id}`], dev.id);
            } catch {
              /* left for its page */
            }
        }
      }
      // Rows copied whole go in after the row the cursor was on.
      const added = after ? p.plant.filter((x) => !before.has(x.id)) : [];
      if (!added.length) return;
      p.plant = p.plant.filter((x) => before.has(x.id));
      const i = p.plant.findIndex((x) => x.id === after);
      p.plant.splice(i < 0 ? p.plant.length : i + 1, 0, ...added);
    });
    if (!ok) return;
    editor.flash(`Pasted: ${said}. Undo puts it all back.`);
    onclose();
  }
</script>

<Modal title="Paste · {read.rows.length} row{read.rows.length === 1 ? '' : 's'} into {where}" store="design-net-paste" width={1100} {onclose}>
  <div class="body">
    <p class="hint">Reviewed before any of it goes in, as a network sheet is.</p>
    <ReviewTable {rows} {cols} {decide} {start} onstart={(k, d) => (start = { ...start, [k]: d })} ondecide={(ids, d) => (decided = { ...decided, ...Object.fromEntries(ids.map((id) => [id, d])) })} onedit={edit} onfix={edit} onnew={() => {}} />
  </div>
  <div class="foot">
    <span class="said">{summary.said}</span>
    <span class="grow"></span>
    <button onclick={onclose}>Back</button>
    <button class="primary" disabled={!summary.taking} title={summary.taking ? summary.said : "Nothing to take"} onclick={take}>Take {summary.taking} row{summary.taking === 1 ? "" : "s"}</button>
  </div>
</Modal>

<style>
  .body {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px 16px;
    min-height: 200px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
  .said {
    font-size: 12px;
    color: var(--text-2);
  }
  .foot {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 16px;
    border-top: 1px solid var(--line);
  }
  .grow {
    flex: 1;
  }
  .primary {
    background: var(--fill);
    border-color: var(--fill);
    color: var(--on-fill);
  }
</style>
