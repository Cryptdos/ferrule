<script lang="ts">
  /**
   * `+ Network ▾` (v0.5 A65): the kind is the first thing chosen, as
   * `+ Module ▾` offers types, so a bus isn't made as a LAN and remade.
   * A menu button (P23), on MenuButton since v0.9 E382: it was a copy of it.
   */
  import { addNetwork } from "../../core/network";
  import type { Editor } from "../editor.svelte";
  import MenuButton from "./MenuButton.svelte";

  let { editor }: { editor: Editor } = $props();

  const KINDS = [
    { key: "lan", label: "LAN", hint: "BACnet/IP and the like: Ethernet off the controller, through any network switch" },
    { key: "bus", label: "Bus", hint: "Modbus RTU and the like: a serial bus from one of the controller's ports" },
  ];
  function add(kind: string) {
    let id = "";
    if (editor.apply((p) => (id = addNetwork(p, kind as "lan" | "bus").id))) editor.networkPick = id;
  }
</script>

<MenuButton label="+ Network ▾" title="A network comms plant can be on: pick its kind first" items={KINDS} onpick={add} />
