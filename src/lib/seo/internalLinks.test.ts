import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { WORKED_EXAMPLES, moreExamples } from "@/lib/examples/examples";

describe("links between pages", () => {
  it("links every worked example from at least three others", () => {
    const linked = WORKED_EXAMPLES.flatMap((e) => moreExamples(e).map((m) => m.slug));
    for (const { slug } of WORKED_EXAMPLES) expect(linked.filter((s) => s === slug).length, slug).toBeGreaterThanOrEqual(3);
  });
  it("never links an example to itself or to another audience", () => {
    for (const e of WORKED_EXAMPLES)
      for (const m of moreExamples(e)) expect(m.slug !== e.slug && m.audience === e.audience, e.slug).toBe(true);
  });
  it("links question guides and case studies to each other", () => {
    expect(readFileSync("src/components/site/QuestionGuidePage.tsx", "utf8")).toContain("QUESTION_GUIDES.filter(");
    expect(readFileSync("src/routes/work.$slug.tsx", "utf8")).toContain("CASE_STUDIES.filter(");
  });
});
