import { describe, expect, it } from "vitest";
import { WORKED_EXAMPLES, exampleContent } from "@/lib/examples/examples";
import { searchDescription } from "./description";

describe("searchDescription", () => {
  it("keeps every worked example description between 100 and 158 characters", () => {
    for (const example of WORKED_EXAMPLES) {
      const text = searchDescription(exampleContent(example).answer);
      expect(text.length, example.slug).toBeLessThanOrEqual(158);
      expect(text.length, example.slug).toBeGreaterThanOrEqual(100);
    }
  });

  it("keeps every short search title at 60 characters or fewer", () => {
    for (const example of WORKED_EXAMPLES) {
      expect((example.seoTitle ?? "").length, example.slug).toBeLessThanOrEqual(60);
      expect(example.seoTitle, example.slug).toBeTruthy();
    }
  });
});
