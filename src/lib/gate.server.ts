import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * What an unlocked gate session stores. `stamp` ties the session to the
 * password that opened it, so changing SITE_PASSWORD locks every session
 * that was opened with the old one.
 */
export type GateSession = { unlocked?: boolean; stamp?: string };

/** Keyed digest of the access password. Never reveals the password itself. */
export function passwordStamp(password: string, secret: string): string {
  return createHmac("sha256", secret).update(password, "utf8").digest("hex");
}

/** True only when the session was unlocked with the password in force now. */
export function sessionUnlocked(
  data: GateSession,
  currentPassword: string | undefined,
  secret: string | undefined,
): boolean {
  if (data.unlocked !== true || typeof data.stamp !== "string") return false;
  if (!currentPassword || !secret) return false;
  const expected = Buffer.from(passwordStamp(currentPassword, secret), "utf8");
  const actual = Buffer.from(data.stamp, "utf8");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
