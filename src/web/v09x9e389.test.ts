import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject, type Project } from "../core/model";
import { addPlant } from "../core/ops";
import { makeDeviceFor } from "../core/devicefrom";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const view = src("EditorView.svelte");
const snippet = (name: string) => view.slice(view.indexOf(`{#snippet ${name}()}`), view.indexOf("{/snippet}", view.indexOf(`{#snippet ${name}()}`)));

describe("v0.9 E389: Parts' Devices goes; Equipment's head gets New device", () => {
  test("Parts' head keeps New device, and Devices goes: it's on Design's bar (P22)", () => {
    const parts = snippet("partsActions");
    expect(parts).toContain(">New device</button>");
    expect(parts).not.toContain(">Devices</button>");
  });
  test("Equipment's head reads New system, New plant, New device", () => {
    expect(snippet("plantActions")).toContain("<button onclick={newPlantDevice}");
    // Network's head went with its list (v0.9 E648): its *+ Equipment ▾* on *To add*.
    expect(view).toContain("<DesignView {editor} {plantActions} {partsActions} {controllerActions} />");
    const list = src("PlantList.svelte");
    const head = list.slice(list.indexOf("{#snippet head()}"), list.indexOf("{/snippet}", list.indexOf("{#snippet head()}")));
    expect(head.indexOf(">New system</button>")).toBeLessThan(head.indexOf(">New plant</button>"));
    expect(head.indexOf(">New plant</button>")).toBeLessThan(head.indexOf("{@render actions()}"));
  });
  test("made from the picked plant as it's set up and given to it; several, from the first, given to them all; none, a plain one", () => {
    const fn = view.slice(view.indexOf("function newPlantDevice()"), view.indexOf("}", view.indexOf("else plainDevice(editor)", view.indexOf("function newPlantDevice()"))));
    expect(fn).toContain('newDeviceOf(editor, ids.map((id) => `plant:${id}`))');
    expect(fn).toContain("else plainDevice(editor)");
  });
  test("a plant's device is made from it as it's set up: its terminals, and given to each picked", () => {
    const p: Project = newProject("t");
    const a = addPlant(p, "FCU-01", "Fan coil", ["1", "2", "3"]);
    const b = addPlant(p, "FCU-02", "Fan coil");
    const { id } = makeDeviceFor(p, [`plant:${a.id}`, `plant:${b.id}`]);
    const dev = p.devices!.find((d) => d.id === id)!;
    expect(dev.terminals?.length).toBe(3);
    expect(p.plant.find((x) => x.id === a.id)!.device).toBe(id);
    expect(p.plant.find((x) => x.id === b.id)!.device).toBe(id);
  });
});
