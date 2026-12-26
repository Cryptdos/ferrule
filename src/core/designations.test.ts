import { describe, expect, test } from "bun:test";
import { FERRULE_LETTERS, OPERATOR_LETTERS, isLetteredTag, lettered, partLetters } from "./designations";

describe("v0.9 E288: Ferrule's own letters, one set", () => {
  test("R a relay, T a timer (v0.9 E442), C a contactor, TX a transformer, SKT a socket, E anything earth, B a button", () => {
    expect(FERRULE_LETTERS).toMatchObject({ relay: "R", timer: "T", contactor: "C", transformer: "TX", socket: "SKT", earth: "E", pushButton: "B" });
  });
  test("IEC's kept where it reads well: Q an isolator, F every protective device, P a lamp, X a terminal, W a busbar, S a selector", () => {
    expect(FERRULE_LETTERS).toMatchObject({ isolator: "Q", fuse: "F", breaker: "F", lamp: "P", terminal: "X", busbar: "W", cable: "W", selector: "S" });
  });
  test("a push button by its head: an emergency stop ES, a key that stays where it's turned S", () => {
    const b = (head?: string) => partLetters("pushButton", { symbol: "pushbutton", params: head ? { head } : {} });
    expect([b(), b("push"), b("estop"), b("key")]).toEqual(["B", "B", "ES", "S"]);
  });
  test("a switch worked by a quantity, by what works it: TS, PS, FS, LS, and AS for a position", () => {
    expect(OPERATOR_LETTERS).toEqual({ temperature: "TS", pressure: "PS", flow: "FS", level: "LS", position: "AS" });
    expect(partLetters("sensing", { symbol: "contact", params: { operatedBy: "pressure" } })).toBe("PS");
  });
  test("more than one letter takes a hyphen, a single one doesn't (plant's rule, for parts too)", () => {
    expect([lettered("R", "1-12"), lettered("C", "11-4"), lettered("TX", "12-2"), lettered("SKT", "3-5"), lettered("ES", "4-8")]).toEqual(["R1-12", "C11-4", "TX-12-2", "SKT-3-5", "ES-4-8"]);
  });
  test("a tag is its letters and a sheet-column, or it isn't", () => {
    expect([isLetteredTag("R1-12", "R"), isLetteredTag("TX-12-2", "TX"), isLetteredTag("R1-12A", "R")]).toEqual([true, true, true]);
    expect([isLetteredTag("FSR1", "R"), isLetteredTag("PMCB1", "F"), isLetteredTag("TX12-2", "TX")]).toEqual([false, false, false]);
  });
  test("no letter is A, I or O, as IEC bars them; A is the controller's alone (R16)", () => {
    for (const l of Object.values(FERRULE_LETTERS)) expect(["A", "I", "O"]).not.toContain(l[0]);
  });
});
