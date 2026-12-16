<script lang="ts">
  /**
   * A point's terminals in its Properties (v0.6 E27, E14): each terminal's
   * role, picked by hand from those its form offers; the plant common it
   * returns on when it has no Return; what's missing to simulate, in amber;
   * and a quick reference the ? opens in place. Shared by a plant's point
   * (Design) and a module's (Controller), so a point is set up one way.
   */
  import { POINT_ROLES, ROLE_NOTES, type IoPoint, type PinRole, type PlantItem, type PointForm } from "../../core/model";
  import { updatePoint } from "../../core/ops";
  import { rolesFor } from "../../core/modules";
  import { formLabel, plantCommons, roleProblems, signalPins } from "../../core/points";
  import { terminalLabel } from "../../core/terminals";
  import type { Editor } from "../editor.svelte";

  let { editor, item, point }: { editor: Editor; item: PlantItem; point: IoPoint } = $props();

  /** Its form's roles; a module's digital output's by its kind (v0.9 E61): IN, NO, and NC on a changeover relay only. */
  const offered = $derived(rolesFor(editor.project, item, point));
  const setRole = (pin: string, role: PinRole | "") => editor.apply((p) => updatePoint(p, item.id, point.name, { roles: { [pin]: role } }));

  /** The quick reference on terminals' roles (v0.6 E27): the form picked, or every form. */
  let roleRef: "" | "form" | "all" = $state("");

  /** A terminal as Properties shows it (v0.7 E4): by its id, else its number; a repeated id told apart in brackets. */
  function terminalName(t: string, name: string): string {
    void name;
    return terminalLabel(item, t);
  }

  /** "a volt-free contact", "an analogue input". */
  const aForm = (f: PointForm) => {
    const l = formLabel(f).toLowerCase();
    return `${"aeiou".includes(l[0]) ? "an" : "a"} ${l}`;
  };

  /** The forms the reference's All forms puts together, as the spec's table does. */
  const REF_FORMS: { label: string; form: PointForm }[] = [
    { label: "Volt-free contact", form: "contact" },
    { label: "Dry input", form: "dry-in" },
    { label: "Digital output or input (voltage)", form: "powered-in" },
    { label: "Analogue output or input", form: "analogue-in" },
    { label: "Power input, output or in/out", form: "supply-in" },
    { label: "Comms", form: "comms" },
  ];
</script>

<div class="section">Terminals
  {#if point.form !== "none"}<button class="q" class:on={!!roleRef} aria-pressed={!!roleRef} title="What each role does, and how to set a point up" onclick={() => (roleRef = roleRef ? "" : "form")}>?</button>{/if}
</div>
{#if roleRef && point.form !== "none"}
  <!-- The quick reference (v0.6 E27): its words sit with the roles, so the list, this and the spec agree. -->
  <div class="roleref">
    {#if roleRef === "all"}
      <div class="refhead"><strong>Roles: all forms</strong><button class="x" title="Back to this form's roles" onclick={() => (roleRef = "form")}>×</button></div>
      {#each REF_FORMS as rf (rf.form)}
        <div class="refform">{rf.label}</div>
        {#if POINT_ROLES[rf.form].length}
          {#each POINT_ROLES[rf.form] as r (r.role)}<div class="refrole"><span>{r.label}</span><span>{r.does}</span></div>{/each}
        {:else}<div class="refrole"><span>No roles: not simulated</span></div>{/if}
      {/each}
    {:else}
      <div class="refhead"><strong>Roles for {aForm(point.form)}</strong></div>
      {#if offered.length}
        {#each offered as r (r.role)}<div class="refrole"><span>{r.label}</span><span>{r.does}.</span></div>{/each}
      {:else}<div class="refrole"><span>No roles: not simulated</span></div>{/if}
      <ul>{#each ROLE_NOTES as n (n)}<li>{n}</li>{/each}</ul>
      <button class="link" onclick={() => (roleRef = "all")}>All forms…</button>
    {/if}
  </div>
{/if}
{#if !point.pins.length}
  <p class="hint">None yet.</p>
{:else if offered.length}
  {#each point.pins as x (x)}
    <!-- Its role as chips (v0.8 E346: no drop-down in a set-up), from its form's roles; picked again, it's let go. -->
    <div class="pinrole chips" role="group" aria-label="{terminalName(x, point.name)}'s role">
      <span class="pin">{terminalName(x, point.name)}</span>
      {#each offered as r (r.role)}<button type="button" class="chip" class:on={point.roles?.[x] === r.role} title={r.does} onclick={() => setRole(x, point.roles?.[x] === r.role ? "" : r.role)}>{r.label}</button>{/each}
    </div>
  {/each}
  {@const sp = signalPins(point)}
  {@const commons = plantCommons(item)}
  {#if sp.sig && !sp.ret && commons.length && point.form !== "contact" && point.form !== "dry-in" && point.form !== "supply-in" && point.form !== "supply-out" && point.form !== "supply-io"}
    <div class="pinrole ret"><span>Return</span><span>{commons.map((c) => terminalName(c, point.name)).join(", ")}, the plant common</span></div>
  {/if}
{:else}
  <p class="hint">{point.pins.map((x) => terminalName(x, point.name)).join("  ")}</p>
{/if}
{#each roleProblems(item, point) as m (m)}<p class="amber">{m}.</p>{/each}
{#if item.module}
  <!-- A module's terminals are its window's (v0.5 A67); a plant's are on its page, under its points (v0.8 E277). -->
  <div class="line terms">
    <span></span>
    <button onclick={() => editor.openTerminals(item.id)} title="Where a terminal is given to a point">Terminals…</button>
  </div>
{/if}

<style>
  .pinrole.chips {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    margin: 4px 0;
  }
  .pinrole.chips .pin {
    min-width: 4em;
    font-size: 12px;
    color: var(--text-2);
  }
  .chip {
    border: 1px solid var(--line-strong);
    border-radius: 12px;
    padding: 1px 9px;
    font-size: 12px;
    background: var(--panel);
  }
  .chip.on {
    border-color: var(--accent);
    background: var(--picked);
    color: var(--accent);
  }
  .section {
    margin-top: 6px;
    font-size: 12px;
    color: var(--text-2);
    border-top: 1px solid var(--line);
    padding-top: 8px;
  }
  .hint {
    margin: 0;
    font-size: 12px;
    color: var(--text-3);
  }
  .line {
    display: flex;
    gap: 4px;
    align-items: center;
  }
  .terms span {
    flex: 1;
  }
  .section .q {
    margin-left: 6px;
    width: 18px;
    height: 18px;
    padding: 0;
    border-radius: 50%;
    border: 1px solid var(--accent);
    background: var(--panel);
    color: var(--accent);
    font-size: 11px;
    font-weight: 600;
    line-height: 16px;
    cursor: pointer;
  }
  .section .q.on {
    background: var(--fill);
    color: var(--on-fill);
  }
  .roleref {
    border: 1px solid var(--line);
    background: var(--raised);
    border-radius: 5px;
    padding: 6px 8px;
    font-size: 12px;
    color: var(--text);
  }
  .roleref .refhead {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 4px;
  }
  .roleref .refhead .x {
    border: none;
    background: none;
    color: var(--text-3);
    cursor: pointer;
  }
  .roleref .refform {
    font-weight: 600;
    margin-top: 4px;
  }
  .roleref .refrole {
    display: grid;
    grid-template-columns: 8.4em 1fr;
    gap: 6px;
    padding-left: 2px;
  }
  .roleref .refrole span:first-child {
    font-weight: 500;
  }
  .roleref ul {
    margin: 6px 0 4px;
    padding-left: 14px;
  }
  .pinrole {
    display: grid;
    grid-template-columns: 6em 1fr;
    gap: 6px;
    align-items: center;
    font-size: 13px;
  }
  .pinrole.ret {
    font-size: 12px;
    color: var(--text-2);
  }
  .amber {
    margin: 0;
    font-size: 12px;
    color: var(--warn);
  }
</style>
