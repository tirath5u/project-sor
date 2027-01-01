import { describe, expect, it } from "vitest";
import { calculateSOR } from "@/lib/sor";
import { PARITY_FIXTURES } from "@/lib/sor.fixtures";
import { GUIDE_EXAMPLE_IDS, GUIDE_FAQ, exampleLabel, guideExamples } from "./sorGuide";

describe("guide worked examples", () => {
  it("match the engine output for the same fixture inputs", () => {
    const shown = guideExamples();
    expect(shown.map((e) => e.id)).toEqual([...GUIDE_EXAMPLE_IDS]);
    for (const ex of shown) {
      const f = PARITY_FIXTURES.find((x) => x.id === ex.id)!;
      const r = calculateSOR(f.input);
      expect(ex.result.sorPctRounded).toBe(r.sorPctRounded);
      expect(ex.result.reducedSub).toBe(r.reducedSub);
      expect(ex.result.reducedUnsub).toBe(r.reducedUnsub);
      expect(ex.result.enrolledSumAll).toBe(r.enrolledSumAll);
      expect(ex.result.ayFtUsed).toBe(r.ayFtUsed);
      expect(ex.input.terms.reduce((n, t) => n + t.enrolledCredits, 0)).toBe(r.enrolledSumAll);
      if (f.expected.reducedSub !== undefined) expect(ex.result.reducedSub).toBe(f.expected.reducedSub);
    }
  });

  it("builds the example label from inputs only", () => {
    expect(exampleLabel("dependent", "g1", 2)).toBe("Dependent first-year undergraduate, two terms");
  });
  it("lists exactly the verified questions", () => {
    expect(GUIDE_FAQ.map((f) => f.q)).toEqual([
      "What is an SOR in financial aid?",
      "Can a light fall be balanced by taking more credits in spring?",
      "Does the percentage get rounded?",
      "Why might an aid offer show a different number?",
    ]);
  });
});
