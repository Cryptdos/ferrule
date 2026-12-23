<script lang="ts">
  /**
   * A supply's conductor picked for a block, a rail or a lamp's test feed (v0.8 E348): Ferrule's own list, each conductor
   * by its name with its colour's swatch, grouped by supply, so the colour is seen where it's picked. `top` are the
   * choices before the supplies (*None (local…)*, *Earth (E)*, *Wired*).
   */
  import type { Project } from "../../core/model";
  import { conductorLabel, supplyTree } from "../../core/ops";
  import SwatchPick, { type SwatchRow } from "./SwatchPick.svelte";

  let {
    project,
    value,
    onchange,
    top = [],
    prefix = "",
    title,
  }: { project: Project; value: string; onchange: (v: string) => void; top?: { value: string; label: string; colour?: string }[]; prefix?: string; title?: string } = $props();

  const groups = $derived(
    project.supplies.map((s) => ({ s, items: supplyTree(project, s.id).map(({ d }) => ({ value: d.id, label: `${conductorLabel(project, d)}${d.tag !== undefined ? ` ${d.tag}` : ""}`, colour: d.colour })) })),
  );
  const every = $derived([...top, ...groups.flatMap((g) => g.items)]);
  const now = $derived(every.find((x) => x.value === value));
  const option = (x: { value: string; label: string; colour?: string }) => ({ key: x.value, label: x.label, colour: x.colour, on: value === x.value, pick: () => x.value !== value && onchange(x.value) });
  /** On SwatchPick (v0.9 E382): the choices before the supplies, then each supply's conductors under its name. */
  const rows: SwatchRow[] = $derived([...top.map(option), ...groups.flatMap((g) => [{ key: `group:${g.s.id}`, heading: `${prefix}${g.s.name}` }, ...g.items.map(option)])]);
</script>

<SwatchPick box={{ text: now ? now.label : value === "~" ? "Mixed" : "None", swatch: { code: now?.colour } }} {rows} {title} block indent />
