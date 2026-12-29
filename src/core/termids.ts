/**
 * A terminal's ids offered by context (v0.9 E611, ruled 28 Dec 2026, 15:03): those that fit its role and its point's
 * voltage, a dropdown on its id box, taken by a pick and never filled in by itself. The examples' own commonest (14:40):
 * 24 V AC *G* and *G0*; 230 V AC *L* and *N*; 400 V AC *L1*, *L2*, *L3* (*U*, *V*, *W* on a *Power output*) and *N*;
 * DC *+* and *−*; *E* and *PE* for *Earth*, *FE* for *FE*; *S* and *Y* for *Signal*, *C* and *0V* for *Return*, *C* and
 * *COM* for *Common*, *DI* for *Input*, *NO*, *NC*. A plant given a device takes its device's ids, as before (v0.8 E267).
 */
import { powerVoltage, voltageKind, type PinRole, type PointForm } from "./model";

/** The symbol picker's (15:03): added to what's typed, where the cursor is. */
export const ID_SYMBOLS = ["⊥", "⏚", "~", "⎓", "+", "−", "±"];

export function idsOffered(role: PinRole | undefined, form: PointForm, voltage: string | undefined): string[] {
  const v = voltage ? powerVoltage(voltage) : undefined;
  const volts = v ? parseFloat(v) : undefined;
  const k = voltageKind(v);
  // AC as ELV (24 V AC: G and G0) or as mains (L and N), three-phase at 400 V; nothing said, both offered.
  const low = volts !== undefined && volts <= 50;
  switch (role) {
    case "line":
      if (k === "dc") return [];
      if (volts === 400) return form === "supply-out" ? ["U", "V", "W"] : ["L1", "L2", "L3"];
      return volts === undefined ? ["L", "G"] : low ? ["G"] : ["L"];
    case "neutral":
      if (k === "dc") return [];
      return volts === undefined ? ["N", "G0"] : low ? ["G0"] : ["N"];
    case "+v":
      return ["+"];
    case "0v":
      return ["−"];
    case "earth":
      return ["E", "PE"];
    case "fe":
      return ["FE"];
    case "signal":
      return ["S", "Y"];
    case "return":
      return ["C", "0V"];
    case "common":
      return ["C", "COM"];
    case "input":
      return ["DI"];
    case "no":
      return ["NO"];
    case "nc":
      return ["NC"];
    default:
      return [];
  }
}
