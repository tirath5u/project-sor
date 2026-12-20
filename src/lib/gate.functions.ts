import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader, useSession } from "@tanstack/react-start/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { passwordStamp, sessionUnlocked, type GateSession } from "./gate.server";

/**
 * Shared-password site gate.
 *
 * The expected password lives in the server-only SITE_PASSWORD env var and is
 * compared inside a server function, so it never ships in the client bundle.
 * The unlocked flag lives in an encrypted, httpOnly session cookie, so it
 * cannot be forged from devtools the way a localStorage flag could. The
 * session also records which password opened it, so changing SITE_PASSWORD
 * locks everyone who unlocked with the old one.
 */

function sessionConfig() {
  return {
    password: process.env["SESSION_SECRET"]!,
    name: "sor-gate",
    maxAge: 60 * 60 * 24 * 30,
    cookie: {
      httpOnly: true,
      secure: true,
      sameSite: "lax" as const,
      path: "/",
    },
  };
}

function passwordMatches(input: string, expected: string): boolean {
  const a = createHash("sha256").update(input, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}

/**
 * On/off switch. The gate is active only when SITE_GATE_ENABLED === "true"
 * AND SITE_PASSWORD is set. Set SITE_GATE_ENABLED to "true" to re-enable;
 * SITE_PASSWORD is kept so the old password works again immediately.
 */
function gateActive(): boolean {
  return process.env["SITE_GATE_ENABLED"] === "true" && !!process.env["SITE_PASSWORD"];
}

export const getGateStatus = createServerFn({ method: "GET" }).handler(async () => {
  if (!gateActive()) return { unlocked: true as const, gateEnabled: false as const };
  // The answer depends on this visitor's cookie, so it must never be cached
  // and served to someone else.
  setResponseHeader("Cache-Control", "private, no-store");
  const session = await useSession<GateSession>(sessionConfig());
  const unlocked = sessionUnlocked(
    session.data,
    process.env["SITE_PASSWORD"],
    process.env["SESSION_SECRET"],
  );
  return { unlocked, gateEnabled: true as const };
});

export const unlockSite = createServerFn({ method: "POST" })
  .inputValidator((data: { password: string }) => {
    if (typeof data?.password !== "string" || data.password.length > 200) {
      throw new Error("Invalid request");
    }
    return { password: data.password };
  })
  .handler(async ({ data }) => {
    const expected = process.env["SITE_PASSWORD"];
    if (!gateActive() || !expected) return { ok: true as const };
    if (!passwordMatches(data.password.trim(), expected)) {
      return { ok: false as const };
    }
    const session = await useSession<GateSession>(sessionConfig());
    await session.update({
      unlocked: true,
      stamp: passwordStamp(expected, process.env["SESSION_SECRET"]!),
    });
    return { ok: true as const };
  });

export const lockSite = createServerFn({ method: "POST" }).handler(async () => {
  const session = await useSession<GateSession>(sessionConfig());
  await session.clear();
  return { ok: true as const };
});
