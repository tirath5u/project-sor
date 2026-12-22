import { expect, it } from "vitest";
import { buildSourceChanges } from "../../scripts/build-source-commit.mjs";

it("reports where a build started and what it changed", () => {
  const { baseCommit, changedFiles } = buildSourceChanges();
  expect(baseCommit).toMatch(/^[0-9a-f]{40}$/);
  expect(Array.isArray(changedFiles)).toBe(true);
});
