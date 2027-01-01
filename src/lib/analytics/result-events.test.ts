import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sources = [
  ["src/routes/calculator.tsx", "calculator"],
  ["src/components/student/StudentCalculator.tsx", "student"],
  ["src/routes/student/advanced.tsx", "advanced"],
  ["src/routes/compare.tsx", "compare"],
  ["src/components/sor/QuickTermCalc.tsx", "quick_term"],
] as const;

describe("finished-result event privacy and scope", () => {
  it("registers only a closed website-surface property, not inputs or amounts", () => {
    const schema = JSON.parse(readFileSync(".lovable/events.json", "utf8"));
    const event = schema.events["project.sor_result_calculated"];
    expect(event.privacy.contains_pii).toBe(false);
    expect(event.properties_schema.additionalProperties).toBe(false);
    expect(Object.keys(event.properties_schema.properties)).toEqual(["surface"]);
    expect(event.properties_schema.required).toEqual(["surface"]);
    expect(event.properties_schema.properties.surface.enum).toEqual(sources.map(([, surface]) => surface));
  });

  it("each website call sends only its static surface and does not instrument bulk", () => {
    for (const [path, surface] of sources) {
      const source = readFileSync(path, "utf8");
      const calls = source.match(/window\.__lovableEvents\?\.track\?\.\("project\.sor_result_calculated",[^;]+;/g) ?? [];
      expect(calls, path).toEqual([
        `window.__lovableEvents?.track?.("project.sor_result_calculated", { surface: "${surface}" });`,
      ]);
    }
    expect(readFileSync("src/routes/bulk.tsx", "utf8")).not.toContain("project.sor_result_calculated");
  });
});