import { describe, expect, it } from "vitest";
import { buildAdvanced, scopedEstimate, type AdvancedForm } from "@/lib/advanced-estimate";
import { CalculateV2InputSchema } from "@/lib/sor-v2-contract";
import { runCanonicalV2 } from "@/lib/phase-b";

const form = (over: AdvancedForm = {}): AdvancedForm => ({
  awardYear: "2026-27", gradeLevel: "g1", dependency: "dependent", scope: "annualMultiTerm",
  singleTerm: "term1", ayType: "SAY", ftCredits: "12", ayFtCredits: "24", denominatorOverride: "",
  annualNeed: "5500", coa: "10000", otherAid: "0", fallCredits: "12", springCredits: "9",
  summer: false, summerCredits: "6", method: "equal",
  fallPaidSub: "", fallPaidUnsub: "", springPaidSub: "", springPaidUnsub: "",
  ...over,
});
const run = (f: AdvancedForm) => runCanonicalV2(CalculateV2InputSchema.parse(buildAdvanced(f)));

describe("advanced student estimate, single-term loans", () => {
  it("sends the chosen term so a single-term loan gets amounts instead of a missing-term note", () => {
    const result = run(form({ scope: "singleTerm", singleTerm: "term2" }));
    expect(result.normalized.missingRequiredInputs).toEqual([]);
    expect(result.data.singleTermScopeValid).toBe(true);
    const estimate = scopedEstimate(result.data);
    expect(estimate).toMatchObject({ amountScope: "singleTermLoanPeriod", singleTermPaymentPeriod: "term2" });
    expect(estimate).not.toHaveProperty("estimatedAnnualSub");
    expect((estimate as { estimatedLoanPeriodTotal: number }).estimatedLoanPeriodTotal).toBeGreaterThan(0);
  });

  it("falls back to Fall when the chosen term is no longer part of the setup", () => {
    const input = buildAdvanced(form({ scope: "singleTerm", singleTerm: "summer1", summer: false }));
    expect(input.singleTermPaymentPeriod).toBe("term1");
  });

  it("keeps annual labels and no chosen term for a full-year loan", () => {
    const input = buildAdvanced(form());
    expect(input.singleTermPaymentPeriod).toBeUndefined();
    const estimate = scopedEstimate(run(form()).data);
    expect(estimate.amountScope).toBe("annualMultiTerm");
    expect(estimate).not.toHaveProperty("estimatedLoanPeriodSub");
  });
});
