import { expect, it } from "vitest";
import { passwordStamp, sessionUnlocked } from "./gate.server";

const secret = "test-only-session-secret";

it("keeps a visitor unlocked while the access password is unchanged", () => {
  const session = { unlocked: true, stamp: passwordStamp("first", secret) };
  expect(sessionUnlocked(session, "first", secret)).toBe(true);
});

it("locks a previously unlocked visitor once the access password changes", () => {
  const session = { unlocked: true, stamp: passwordStamp("first", secret) };
  expect(sessionUnlocked(session, "second", secret)).toBe(false);
});

it("locks sessions unlocked before passwords were tracked", () => {
  expect(sessionUnlocked({ unlocked: true }, "first", secret)).toBe(false);
});
