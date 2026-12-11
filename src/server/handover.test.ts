/** v0.8 E298: a new Ferrule asks before handing over to a different one that's running. */
import { describe, expect, test } from "bun:test";
import { answerOf, onRunning, questionText } from "./handover";

describe("E298: starting while another Ferrule runs", () => {
  const base = { self: "0.8.183", open: true, mcp: false, terminal: true };
  test("a different version, with someone at the console: it asks", () => {
    expect(onRunning({ ...base, running: "0.8.180" })).toBe("ask");
  });
  test("the same version reopens its page without asking", () => {
    expect(onRunning({ ...base, running: "0.8.183" })).toBe("reopen");
  });
  test("never waits for a key where no one's there", () => {
    expect(onRunning({ ...base, running: "0.8.180", open: false })).toBe("leave");
    expect(onRunning({ ...base, running: "0.8.180", terminal: false })).toBe("reopen");
    expect(onRunning({ ...base, running: "0.8.180", mcp: true })).toBe("relay");
  });
  test("Enter, O and Esc answer; anything else waits", () => {
    expect(answerOf("\r")).toBe("replace");
    expect(answerOf("o")).toBe("open");
    expect(answerOf("O")).toBe("open");
    expect(answerOf("\u001b")).toBe("leave");
    expect(answerOf("x")).toBeNull();
  });
  test("the question names the running one, and says how to close one too old to be told", () => {
    const q = questionText({ version: "0.8.180", address: "http://127.0.0.1:4810", projects: "C:\\Ferrule\\projects", exe: "C:\\Ferrule\\ferrule.exe", canQuit: true }, "0.8.183");
    expect(q).toContain("0.8.180");
    expect(q).toContain("C:\\Ferrule\\projects");
    expect(q).toContain("Enter  close that one and start this one");
    expect(questionText({ version: "0.8.100", address: "x", canQuit: false }, "0.8.183")).toContain("too old to be told");
  });
});
