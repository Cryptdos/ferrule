/** E796 (ruled 30 Dec 2026, 19:24): where the site's LAN comes from is said, *by others* till it is, or nothing. */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addNetwork, updateNetwork } from "./network";
import { siteLines } from "./runs";
import { parseProject } from "./validate";

describe("E796: the site's LAN, by others or not", () => {
  test("by others till it's said; what's typed; nothing where it's cleared; kept in the file", () => {
    const p = newProject("t");
    const n = addNetwork(p, "lan", "");
    updateNetwork(p, n.id, { name: "Site LAN", sitsOn: true });
    const says = () => siteLines(parseProject(JSON.parse(JSON.stringify(p))), n.id);
    expect(says()).toEqual(["by others", "Site LAN"]);
    updateNetwork(p, n.id, { beyond: "Comms room, level 2" });
    expect(says()).toEqual(["Comms room, level 2", "Site LAN"]);
    updateNetwork(p, n.id, { beyond: "" });
    expect(says()).toEqual(["Site LAN"]);
    updateNetwork(p, n.id, { beyond: "By others" });
    expect(says()).toEqual(["by others", "Site LAN"]);
  });
});
