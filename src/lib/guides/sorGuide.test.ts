import { describe, expect, it } from "vitest";
import { calculateSOR } from "@/lib/sor";
import { PARITY_FIXTURES } from "@/lib/sor.fixtures";
import { GUIDE_EXAMPLE_IDS, guideExamples } from "./sorGuide";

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
      if (f.expected.reducedSub !== undefined) expect(ex.result.reducedSub).toBe(f.expected.reducedSub);
    }
  });
});
