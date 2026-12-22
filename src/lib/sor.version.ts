/**
 * Engine + policy versioning, decoupled.
 *
 * - ENGINE_VERSION: semver of the calculation code. Bump on any change to
 *   sor.ts that could affect outputs (additive feature → minor; bug fix → patch;
 *   breaking input/output meaning → major).
 * - POLICY_YEAR: the federal Award Year the engine treats as the default.
 * - POLICY_SNAPSHOT_DATE: ISO date when the cited regulatory sources were
 *   last reviewed against the engine.
 * - DEPLOYMENT_MARKER: authoritative public deployment identifier. Equals
 *   RELEASE_ID. This is the value consumers should cite.
 * - SOURCE_COMMIT: build checkout SHA when available, otherwise null. Never
 *   inferred from a request header or the current remote branch.
 */

export const ENGINE_VERSION = "1.6.0" as const;
export const POLICY_YEAR = "2026-27" as const;
// Publication date of the latest reviewed written source, not the build date.
export const POLICY_SNAPSHOT_DATE = "2026-12-10" as const;
export const MCP_VERSION = "0.10.0" as const;
export const RELEASE_ID = `sor-v60-${ENGINE_VERSION}-mcp-${MCP_VERSION}` as const;

export const DEPLOYMENT_MARKER: string = RELEASE_ID;

declare const __SOR_SOURCE_COMMIT__: string | null;
declare const __SOR_SOURCE_COMMIT_STATUS__: string;
const provenanceGlobals = globalThis as Record<string, unknown>;
export const SOURCE_COMMIT: string | null =
  typeof __SOR_SOURCE_COMMIT__ !== "undefined"
    ? __SOR_SOURCE_COMMIT__
    : typeof provenanceGlobals["__SOR_SOURCE_COMMIT__"] === "string"
      ? (provenanceGlobals["__SOR_SOURCE_COMMIT__"] as string)
      : null;
export const SOURCE_COMMIT_STATUS: string =
  typeof __SOR_SOURCE_COMMIT_STATUS__ !== "undefined"
    ? __SOR_SOURCE_COMMIT_STATUS__
    : typeof provenanceGlobals["__SOR_SOURCE_COMMIT_STATUS__"] === "string"
      ? (provenanceGlobals["__SOR_SOURCE_COMMIT_STATUS__"] as string)
      : "not_available_in_lovable_build";

declare const __SOR_SOURCE_FINGERPRINT__: string;
export const SOURCE_FINGERPRINT: string =
  typeof __SOR_SOURCE_FINGERPRINT__ !== "undefined"
    ? __SOR_SOURCE_FINGERPRINT__
    : typeof provenanceGlobals["__SOR_SOURCE_FINGERPRINT__"] === "string"
      ? (provenanceGlobals["__SOR_SOURCE_FINGERPRINT__"] as string)
      : "";

/**
 * Award-year support matrix. Surfaced in /health and /openapi so consumers
 * know which years are confirmed vs. preliminary.
 */
export const SUPPORTED_AWARD_YEARS = {
  "2025-26": "supported",
  "2026-27": "supported",
} as const;

export type AwardYearStatus = (typeof SUPPORTED_AWARD_YEARS)[keyof typeof SUPPORTED_AWARD_YEARS];

declare const __SOR_SOURCE_CHANGES__: { baseCommit: string | null; changedFiles: string[] };
/** Why a build differs from its commit: the starting commit and the changed public paths. */
export const SOURCE_CHANGES: { baseCommit: string | null; changedFiles: string[] } =
  typeof __SOR_SOURCE_CHANGES__ !== "undefined"
    ? __SOR_SOURCE_CHANGES__
    : { baseCommit: null, changedFiles: [] };
