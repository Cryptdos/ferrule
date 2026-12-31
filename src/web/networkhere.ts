/** A network made from the plant that's to be on it: of what it speaks, with it on it. Named, and the rest of it, in Network. */
import { addNetwork, kindsFor, putOnNetwork } from "../core/network";
import type { Editor } from "./editor.svelte";

export function newNetworkHere(editor: Editor, ids: string[]): void {
  let [name, id] = ["", ""];
  const made = editor.apply((p) => {
    const proto = p.plant.find((x) => x.id === ids[0])?.protocol ?? "";
    const net = addNetwork(p, kindsFor(proto)[0]!, proto);
    [name, id] = [net.name, net.id];
    putOnNetwork(p, ids, net.id);
  });
  if (made) editor.flash(`${name} made, with ${ids.length === 1 ? "it" : `these ${ids.length}`} on it`, { label: "Name it in Network", run: () => editor.goToNetwork(ids[0]!, id) }, { timed: true });
}
