import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { buildSourceChanges } from "../../scripts/build-source-commit.mjs";
import { HOST_GENERATED_FILE } from "../../scripts/source-fingerprint.mjs";

it("reports where a build started and what it changed", () => {
  const { baseCommit, changedFiles } = buildSourceChanges();
  expect(baseCommit).toMatch(/^[0-9a-f]{40}$/);
  expect(Array.isArray(changedFiles)).toBe(true);
});

it("leaves only an unused generated file out of the fingerprint", () => {
  expect(HOST_GENERATED_FILE).toBe("src/integrations/supabase/client.ts");
  const users = (readdirSync("src", { recursive: true }) as string[])
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => /\.tsx?$/.test(file) && !file.startsWith("integrations/supabase/"))
    .filter((file) => /supabase\/(client|auth-attacher)["']/.test(readFileSync(`src/${file}`, "utf8")));
  expect(users).toEqual([]);
});
