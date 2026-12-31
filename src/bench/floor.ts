/**
 * One floor's plant as Design has it, nothing drawn and nothing on a channel: fan coils by wing, extract fans, a cooling
 * unit, a fire alarm interface, and a controller of five modules. What the tests of the grids and of a plant device work
 * on; no example, and it's on no project list.
 */
import { addController, addModule, updateController } from "../core/controllers";
import { addSystem, setPlantDesign } from "../core/design";
import { newProject, type IoPoint, type Project } from "../core/model";
import { addPlant, updatePlant } from "../core/ops";

export function buildFloor(): Project {
  const p = newProject("floor", "One floor");
  for (const s of ["Air handling unit", "FCU supply air, north", "FCU supply air, south", "FCU supply air, east", "Extract fans", "Cooling", "Safety"]) addSystem(p, s);
  const add = (system: string, tag: string, words: string, points: IoPoint[], ids: string[], mark: { mark: "fan" | "other"; markText?: string }) => {
    const pins = Object.fromEntries(ids.map((id, i) => [String(i + 1), { id }]));
    const it = addPlant(p, "", words, Object.keys(pins), { points, pins });
    updatePlant(p, it.id, { tag });
    setPlantDesign(p, it.id, { system, ...mark });
  };
  const sensor = (system: string, tag: string, words: string, fe = true) =>
    add(
      system,
      tag,
      words,
      [{ name: "Point 1", form: "analogue-out", signal: "Resistance", sensor: "passive", pins: fe ? ["1", "2", "3"] : ["1", "2"], roles: { "1": "signal", "2": "return", ...(fe ? { "3": "fe" as const } : {}) } }],
      ["T1", "T2", ...(fe ? ["FE"] : [])],
      { mark: "other", markText: "T" },
    );
  sensor("Air handling unit", "AHU-SA-TT", "Air handling unit supply air temperature", false);
  sensor("Air handling unit", "AHU-EA-TT", "Air handling unit extract air temperature", false);
  // Unit 05 of the north wing is two, A and B, as an added one is often tagged.
  const north = ["01", "02", "03", "04", "05A", "05B", ...Array.from({ length: 9 }, (_, i) => String(i + 6).padStart(2, "0"))];
  const south = Array.from({ length: 16 }, (_, i) => String(i + 1).padStart(2, "0"));
  for (const [w, word, units] of [["N", "north", north], ["S", "south", south], ["E", "east", ["01", "02"]]] as const)
    for (const u of units) sensor(`FCU supply air, ${word}`, `FCU-02-${w}-${u}-TT`, `Fan coil, Level 02, ${word}, unit ${u}, supply air temperature`);
  for (const [tag, words] of [["EF-02-N-001", "Extract fan, north"], ["EF-02-S-001", "Extract fan, south 1"], ["EF-02-S-002", "Extract fan, south 2"]] as const) {
    add(
      "Extract fans",
      tag,
      words,
      [
        { name: "Point 1", form: "dry-in", pins: ["1", "2"], roles: { "1": "input", "2": "common" } },
        { name: "Point 2", form: "contact", pins: ["3", "4"], roles: { "3": "common", "4": "no" } },
      ],
      ["EN", "24V", "C", "NO"],
      { mark: "fan" },
    );
    sensor("Extract fans", `${tag}-TT`, `${words}, temperature`);
  }
  sensor("Cooling", "AC-02-TT", "Cooling unit, space temperature", false);
  add("Safety", "FA-02", "Fire alarm interface, by others", [{ name: "Point 1", form: "contact", pins: ["1", "2"], roles: { "1": "common", "2": "nc" } }], ["C", "NC"], { mark: "other", markText: "FA" });
  const c = addController(p, "Panel controller");
  updateController(p, c.id, { spareWanted: 10 });
  addModule(p, c.id, { type: "host" });
  for (const [type, channels] of [["di", 16], ["uio", 16], ["uio", 16], ["uio", 16], ["do", 8]] as const) addModule(p, c.id, { type, channels });
  return p;
}
