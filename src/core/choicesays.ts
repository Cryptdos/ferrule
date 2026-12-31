/**
 * What each choice means, a few words beside it (30 Dec 2026, 12:03): one place, said by a grid's drop-downs, a device's own
 * points and the panel's lists alike. Nothing for a choice that says itself.
 */
import { IO_TYPES, SIGNALS, type IoType, ownSignal } from "./iotype";
import { GOES_TO, SENSOR_KINDS, isLead, type PlantItem, type Project } from "./model";
import { ioWord } from "./devicepoints";
import { kindsFor } from "./network";
import type { PCol } from "./plantgrid";

const EXAMPLES: Record<IoType, string> = {
  DI: ": running, a fault",
  DO: ": an enable, a start",
  AI: ": a temperature, a pressure",
  AO: ": a speed, a valve's position",
  PWR: "",
  COMMS: "",
};
const PROTOCOL: Record<string, string> = {
  "BACnet/IP": "an Ethernet port",
  "Modbus TCP": "an Ethernet port",
  "OPC UA": "an Ethernet port",
  MQTT: "an Ethernet port",
  "BACnet MS/TP": "RS-485",
  "Modbus RTU": "RS-485",
  "M-Bus": "meters, on a pair",
  KNX: "its own pair, or a LAN",
  DALI: "lighting, on a pair",
  LonWorks: "its own pair",
  USB: "one lead, to one other thing",
};
/** What a protocol runs on, its heading in a list of them (ruled 30 Dec 2026, 12:44). */
export const protocolGroup = (p: string): string => (isLead(p) ? "Lead" : kindsFor(p).length === 1 && kindsFor(p)[0] === "lan" ? "LAN" : "Bus");

/** What an IO type is to the controller. */
export const typeSays = (t: string): string | undefined => {
  const x = IO_TYPES.find((k) => k.value === t);
  return x && `${x.plain}${EXAMPLES[x.value]}`;
};
export const goesSays = (v: string): string | undefined => GOES_TO.find((g) => g.value === v)?.hint;
export const sensorSays = (v: string): string | undefined => SENSOR_KINDS.find((k) => k.value === v)?.hint;

/** What a choice in one of a plant's columns means. */
export function choiceSays(project: Project, c: PCol, text: string, at: { plant?: PlantItem; type?: string } = {}): string | undefined {
  if (!text) return undefined;
  switch (c) {
    case "type":
      return typeSays(text);
    case "signal":
      return at.type === "COMMS" ? PROTOCOL[text] : SIGNALS[at.type as "AI"]?.find((x) => x.value === text)?.plain;
    case "power":
      return { None: "nothing about its power is printed", "By others": "prints POWER BY OTHERS on its view", "From the panel": "fed from here, by the points ticked" }[text];
    case "system": {
      const n = project.plant.filter((p) => p.system === text && !p.module && !p.equipment).length;
      return `${n} plant`;
    }
    case "network": {
      const n = project.networks?.find((x) => x.name === text);
      return n && [n.kind === "lan" ? "a LAN" : "a bus", n.protocol].filter(Boolean).join(", ");
    }
    case "device": {
      const d = project.devices?.find((x) => x.name === text);
      return d?.points?.length ? d.points.map((q) => [q.name, ioWord(q.form), ownSignal(q)].filter(Boolean).join(" ")).join(", ") : [d?.maker, d?.part].filter(Boolean).join(" ") || undefined;
    }
    default:
      return undefined;
  }
}
