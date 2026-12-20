import { describe, expect, it } from "vitest";
import { isPublicPath } from "./publicPaths";

describe("isPublicPath", () => {
  it("treats Aid Rule Watch paths as public", () => {
    expect(isPublicPath("/updates")).toBe(true);
    expect(isPublicPath("/updates/")).toBe(true);
    expect(isPublicPath("/updates.xml")).toBe(true);
    expect(isPublicPath("/updates?tag=COD")).toBe(true);
  });
  it("keeps existing public paths public", () => {
    expect(isPublicPath("/changes")).toBe(true);
    expect(isPublicPath("/guides/federal-student-loan-limits-2026-27")).toBe(true);
  });
  it("keeps the calculator public and staff-only lookalike paths gated", () => {
    expect(isPublicPath("/")).toBe(true);
    expect(isPublicPath("/?scenario=example")).toBe(true);
    expect(isPublicPath("/compare")).toBe(false);
    expect(isPublicPath("/updatesx")).toBe(false);
    expect(isPublicPath("/updates/secret")).toBe(false);
  });
});
