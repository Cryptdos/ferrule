/** v0.9.x8 PR 2: MCP follows the editor, refusing a part's tag (E301, ruled 22 Dec 2026 on 0.9.123). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { TOOLS, type ToolContext } from "../server/mcp-tools";

describe("v0.9 E301: MCP doesn't write a part's tag", () => {
  test("update_element with a tag is refused with the editor's reason, and the tag stays as Renumber gave it", async () => {
    const { project, parts } = buildKs01(null);
    const el = Object.values(parts).find((e) => e.tag)!;
    const was = el.tag;
    const ctx = { storage: { edit: async (_id: string, fn: (p: typeof project) => unknown) => fn(project) }, avoid: async () => null } as unknown as ToolContext;
    const tool = TOOLS.find((t) => t.name === "update_element")!;
    await expect(tool.run({ project: "ks-01", id: el.id, tag: "PMCB" }, ctx)).rejects.toThrow("A part's tag isn't written: it's given by Renumber");
    expect(el.tag).toBe(was);
    // Its label is still written.
    await tool.run({ project: "ks-01", id: el.id, label: "NEW LABEL" }, ctx);
    expect(el.label).toBe("NEW LABEL");
  });
});
