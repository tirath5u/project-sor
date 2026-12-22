/**
 * Regression tests for the Schedule of Reductions engine.
 *
 * Run with:  bun run test:run
 */
import { describe, it, expect } from "vitest";
import { calculateSOR, defaultInputs, type TermKey } from "./sor";
import { SCENARIOS } from "./scenarios";
import { DEPLOYMENT_MARKER, RELEASE_ID, SOURCE_COMMIT, SOURCE_COMMIT_STATUS } from "./sor.version";

describe("SOR engine - scenario regression", () => {
  for (const s of SCENARIOS) {
    if (!s.expectedTerms && !s.expectedTotals) continue;
    it(`${s.id} - ${s.title}`, () => {
      const r = calculateSOR(s.build());
      if (s.expectedTotals?.sub !== undefined) {
        expect(r.totalFinalSub).toBe(s.expectedTotals.sub);
      }
      if (s.expectedTotals?.unsub !== undefined) {
        expect(r.totalFinalUnsub).toBe(s.expectedTotals.unsub);
      }
      if (s.expectedTerms) {
        for (const [key, exp] of Object.entries(s.expectedTerms)) {
          const term = r.termResults.find((t) => t.key === (key as TermKey));
          expect(term, `term ${key}`).toBeDefined();
          if (exp?.sub !== undefined) {
            expect(term!.finalSub, `${key} sub`).toBe(exp.sub);
          }
          if (exp?.unsub !== undefined) {
            expect(term!.finalUnsub, `${key} unsub`).toBe(exp.unsub);
          }
        }
      }
    });
  }
});

describe("SOR engine - invariants", () => {
  it("uses a selected spring single-term loan inside a two-term academic year", () => {
    const inp = defaultInputs();
    inp.numStandardTerms = 2;
    inp.loanPeriodScope = "singleTerm";
    inp.singleTermPaymentPeriod = "term2";
    inp.gradeLevel = "g1";
    inp.terms.term3.enabled = false;
    inp.terms.term2.enrolledCredits = 9;
    const result = calculateSOR(inp);
    expect(result.singleTermScopeValid).toBe(true);
    expect(result.sorPctRounded).toBe(0.75);
    expect(result.reducedSub).toBe(1313);
    expect(result.termResults).toHaveLength(1);
    expect(result.termResults[0].key).toBe("term2");
    expect(result.termResults[0].finalSub).toBe(1313);
  });

  it("counts a below-half-time fall in annual SOR but pays only spring", () => {
    const inp = defaultInputs();
    inp.numStandardTerms = 2;
    inp.ayFtCredits = 24;
    inp.terms.term3.enabled = false;
    inp.terms.term1.enrolledCredits = 4;
    inp.terms.term2.enrolledCredits = 11;
    const result = calculateSOR(inp);
    expect(result.enrolledSumAll).toBe(15);
    expect(result.sorPctRounded).toBe(0.63);
    expect(result.reducedSub).toBe(2205);
    expect(result.termResults[0].finalSub).toBe(0);
    expect(result.termResults[1].finalSub).toBe(2205);
  });

  it("honors the Parent PLUS exhaustion boundary without shrinking a denial uplift to one dollar", () => {
    const inp = defaultInputs();
    inp.parentPlusDenied = true;
    inp.parentPlusAggregateUsed = 64999;
    expect(calculateSOR(inp).additionalUnsubBase).toBe(4000);
    inp.parentPlusAggregateUsed = 65000;
    expect(calculateSOR(inp).additionalUnsubBase).toBe(0);
  });

  it("does not silently count blank actual credits as zero for an already-paid fall", () => {
    const inp = defaultInputs();
    inp.numStandardTerms = 2;
    inp.terms.term3.enabled = false;
    inp.ayFtCredits = 24;
    inp.viewMode = "disbursement";
    inp.terms.term1.disbursed = true;
    inp.terms.term1.actualCredits = null;
    inp.terms.term1.enrolledCredits = 6;
    inp.terms.term2.enrolledCredits = 12;
    const result = calculateSOR(inp);
    expect(result.enrolledSumAll).toBe(18);
    expect(result.warnings.some((warning) => warning.includes("Actual credits are required"))).toBe(true);
  });

  it("applies COA and other aid caps before SOR for graduate unsub", () => {
    const inp = defaultInputs();
    inp.gradeLevel = "g11";
    inp.dependency = "independent";
    inp.annualNeed = 17250;
    inp.coa = 17250;
    inp.otherAid = 0;
    inp.numStandardTerms = 3;
    inp.ayFtCredits = 36;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 12, enrolledCredits: 12 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 12, enrolledCredits: 12 };
    inp.terms.term3 = { ...inp.terms.term3, enabled: true, ftCredits: 12, enrolledCredits: 12 };

    const r = calculateSOR(inp);
    expect(r.subBaseline).toBe(0);
    expect(r.unsubBaseline).toBe(17250);
    expect(r.totalFinalUnsub).toBe(17250);
  });

  it("single-term full-time uses one half of initial maximum eligibility", () => {
    const inp = defaultInputs();
    inp.loanPeriodScope = "singleTerm";
    inp.gradeLevel = "g3";
    inp.numStandardTerms = 1;
    inp.ayFtCredits = 12;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 12, enrolledCredits: 12 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: false };
    inp.terms.term3 = { ...inp.terms.term3, enabled: false };

    const r = calculateSOR(inp);
    expect(r.totalFinalSub).toBe(2750);
    expect(r.totalFinalUnsub).toBe(1000);
    expect(r.warnings).toContain(
      "Single-term mode active. Equal and Proportional distribution do not apply.",
    );
  });

  it("single-term less-than-full-time applies the term percentage after the half-year base", () => {
    const inp = defaultInputs();
    inp.loanPeriodScope = "singleTerm";
    inp.gradeLevel = "g3";
    inp.numStandardTerms = 1;
    inp.ayFtCredits = 12;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 12, enrolledCredits: 9 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: false };
    inp.terms.term3 = { ...inp.terms.term3, enabled: false };

    const r = calculateSOR(inp);
    expect(r.totalFinalSub).toBe(2063);
    expect(r.totalFinalUnsub).toBe(750);
  });

  it("single-term below-half-time pays zero", () => {
    const inp = defaultInputs();
    inp.loanPeriodScope = "singleTerm";
    inp.gradeLevel = "g3";
    inp.numStandardTerms = 1;
    inp.ayFtCredits = 12;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 12, enrolledCredits: 3 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: false };
    inp.terms.term3 = { ...inp.terms.term3, enabled: false };

    const r = calculateSOR(inp);
    expect(r.totalFinalSub).toBe(0);
    expect(r.totalFinalUnsub).toBe(0);
    expect(r.warnings).toContain(
      "Single-term mode is below half-time. Final Direct Loan payout is $0.",
    );
  });

  it("proportional distribution uses a balance-forward remaining-credit denominator", () => {
    const inp = defaultInputs();
    inp.overrideLimits = true;
    inp.annualNeed = 1840;
    inp.subStatutory = 1840;
    inp.unsubStatutory = 0;
    inp.distributionModel = "proportional";
    inp.numStandardTerms = 3;
    inp.ayFtCredits = 33;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 12, enrolledCredits: 12 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 12, enrolledCredits: 6 };
    inp.terms.term3 = { ...inp.terms.term3, enabled: true, ftCredits: 12, enrolledCredits: 15 };

    const r = calculateSOR(inp);
    const fall = r.termResults.find((t) => t.key === "term1")!;
    const spring = r.termResults.find((t) => t.key === "term2")!;
    const t3 = r.termResults.find((t) => t.key === "term3")!;

    // The selected method remains visible, but no-current-SOR eligibility uses
    // the approved substantially-equal allocation rule.
    expect(fall.finalSub).toBe(614);
    expect(spring.finalSub).toBe(613);
    expect(t3.finalSub).toBe(613);
    expect(r.totalFinalSub).toBe(1840);
    expect(r.effectiveDistributionModel).toBe("equal");
    expect(r.warnings.some((warning) => warning.includes("Remaining allocation uses Equal"))).toBe(
      true,
    );
  });

  it("annual Sub never exceeds the reduced annual cap", () => {
    for (const s of SCENARIOS) {
      const r = calculateSOR(s.build());
      // Allow 1-dollar rounding tolerance
      expect(r.totalFinalSub).toBeLessThanOrEqual(r.reducedSub + 1);
    }
  });

  it("annual Unsub never exceeds the reduced annual cap", () => {
    for (const s of SCENARIOS) {
      const r = calculateSOR(s.build());
      expect(r.totalFinalUnsub).toBeLessThanOrEqual(r.reducedUnsub + 1);
    }
  });

  it("history anchoring: paid terms keep their net-paid amount", () => {
    const inp = defaultInputs();
    inp.viewMode = "disbursement";
    inp.terms.term1 = {
      ...inp.terms.term1,
      enabled: true,
      ftCredits: 12,
      enrolledCredits: 6,
      disbursed: true,
      actualCredits: 6,
      paidSub: 875,
    };
    inp.terms.term2 = {
      ...inp.terms.term2,
      enabled: true,
      ftCredits: 12,
      enrolledCredits: 12,
    };
    const r = calculateSOR(inp);
    const fall = r.termResults.find((t) => t.key === "term1")!;
    expect(fall.finalSub).toBe(875);
  });

  it("COA caps clamp the final disbursement", () => {
    const inp = defaultInputs();
    inp.terms.term1 = {
      ...inp.terms.term1,
      enabled: true,
      ftCredits: 12,
      enrolledCredits: 12,
      coaCapSub: 100,
    };
    inp.terms.term2 = {
      ...inp.terms.term2,
      enabled: true,
      ftCredits: 12,
      enrolledCredits: 12,
    };
    const r = calculateSOR(inp);
    const fall = r.termResults.find((t) => t.key === "term1")!;
    expect(fall.finalSub).toBeLessThanOrEqual(100);
  });

  it("below-half-time term is ineligible (no disbursement)", () => {
    const inp = defaultInputs();
    inp.annualNeed = 5500;
    inp.subStatutory = 3500;
    inp.unsubStatutory = 2000;
    inp.terms.term1 = {
      ...inp.terms.term1,
      enabled: true,
      ftCredits: 12,
      enrolledCredits: 9,
    };
    inp.terms.term2 = {
      ...inp.terms.term2,
      enabled: true,
      ftCredits: 12,
      enrolledCredits: 3, // below half-time
    };
    const r = calculateSOR(inp);
    const spring = r.termResults.find((t) => t.key === "term2")!;
    expect(spring.eligible).toBe(false);
    expect(spring.finalSub).toBe(0);
    expect(spring.finalUnsub).toBe(0);
  });
});

describe("SOR engine - Combined Limit Shifting Rule (regression)", () => {
  function depFreshman(need: number): ReturnType<typeof defaultInputs> {
    const inp = defaultInputs();
    inp.gradeLevel = "g1";
    inp.dependency = "dependent";
    inp.overrideLimits = false;
    inp.annualNeed = need;
    // Lookup says g1/dep = $3,500 / $2,000 (combined $5,500). The engine must
    // resolve these from the lookup, NOT trust whatever subStatutory /
    // unsubStatutory the inputs object happens to carry.
    inp.subStatutory = 3500;
    inp.unsubStatutory = 2000;
    inp.terms.term1 = {
      ...inp.terms.term1,
      enabled: true,
      ftCredits: 12,
      enrolledCredits: 12,
    };
    inp.terms.term2 = {
      ...inp.terms.term2,
      enabled: true,
      ftCredits: 12,
      enrolledCredits: 12,
    };
    return inp;
  }

  it("Need $5,000 -> Sub $3,500 / Unsub $2,000 baselines", () => {
    const r = calculateSOR(depFreshman(5000));
    expect(r.subBaseline).toBe(3500);
    expect(r.unsubBaseline).toBe(2000);
    expect(r.effectiveCombinedLimit).toBe(5500);
  });

  it("Need $2,000 -> Sub $2,000 / Unsub $3,500 baselines (shifting)", () => {
    const r = calculateSOR(depFreshman(2000));
    expect(r.subBaseline).toBe(2000);
    expect(r.unsubBaseline).toBe(3500);
    expect(r.effectiveCombinedLimit).toBe(5500);
  });

  it("Stale unsubStatutory=0 in state is ignored when overrideLimits is false", () => {
    const inp = depFreshman(5000);
    // Simulate stale scenario state.
    inp.subStatutory = 3500;
    inp.unsubStatutory = 0;
    const r = calculateSOR(inp);
    expect(r.effectiveUnsubStatutory).toBe(2000);
    expect(r.unsubBaseline).toBe(2000);
  });

  it("overrideLimits=true honors the manually-typed caps", () => {
    const inp = depFreshman(5000);
    inp.overrideLimits = true;
    inp.subStatutory = 1000;
    inp.unsubStatutory = 0;
    const r = calculateSOR(inp);
    expect(r.effectiveSubStatutory).toBe(1000);
    expect(r.effectiveUnsubStatutory).toBe(0);
    expect(r.effectiveCombinedLimit).toBe(1000);
    expect(r.subBaseline).toBe(1000);
    expect(r.unsubBaseline).toBe(0);
  });

  it("override snap-back: toggling overrideLimits off re-derives caps from lookup", () => {
    const inp = depFreshman(5000);
    // User had override on with arbitrary manual caps...
    inp.overrideLimits = true;
    inp.subStatutory = 1234;
    inp.unsubStatutory = 0;
    const overridden = calculateSOR(inp);
    expect(overridden.effectiveSubStatutory).toBe(1234);
    expect(overridden.effectiveUnsubStatutory).toBe(0);
    // ...then turns it off. Manual caps stay in inputs (UI doesn't auto-clear)
    // but the engine MUST ignore them and use the lookup table.
    inp.overrideLimits = false;
    const snapped = calculateSOR(inp);
    expect(snapped.effectiveSubStatutory).toBe(3500);
    expect(snapped.effectiveUnsubStatutory).toBe(2000);
    expect(snapped.effectiveCombinedLimit).toBe(5500);
    expect(snapped.subBaseline).toBe(3500);
    expect(snapped.unsubBaseline).toBe(2000);
  });
});

describe("SOR engine - partial-entry disbursement bug (regression)", () => {
  function threeTermDep(): ReturnType<typeof defaultInputs> {
    const inp = defaultInputs();
    inp.viewMode = "disbursement";
    inp.gradeLevel = "g1";
    inp.dependency = "dependent";
    inp.overrideLimits = false;
    inp.annualNeed = 2000;
    inp.numStandardTerms = 3;
    inp.ayFtCredits = 36;
    (["term1", "term2", "term3"] as TermKey[]).forEach((k) => {
      inp.terms[k] = {
        ...inp.terms[k],
        enabled: true,
        ftCredits: 12,
        enrolledCredits: 12,
      };
    });
    return inp;
  }

  it("Paid Sub entered first does NOT force Unsub to 0 in the same term", () => {
    const inp = threeTermDep();
    // User has typed Paid Sub for Fall but has NOT touched Paid Unsub yet
    // (still null = blank). The engine must not interpret blank as $0.
    inp.terms.term1 = { ...inp.terms.term1, paidSub: 666 };
    const r = calculateSOR(inp);
    const fall = r.termResults.find((t) => t.key === "term1")!;
    const spring = r.termResults.find((t) => t.key === "term2")!;
    const t3 = r.termResults.find((t) => t.key === "term3")!;
    // Fall Sub is anchored at 666
    expect(fall.finalSub).toBe(666);
    // Fall Unsub must keep its planned share - NOT zero
    expect(fall.finalUnsub).toBeGreaterThan(0);
    // The Unsub pool must NOT have been entirely pushed into Spring + Term3
    // (the bug symptom was 0 / 1750 / 1750 for a $3,500 Unsub pool).
    expect(spring.finalUnsub).toBeLessThan(1750);
    expect(t3.finalUnsub).toBeLessThan(1750);
  });

  it("Explicit Paid Unsub = 0 (not blank) DOES anchor and redistribute", () => {
    const inp = threeTermDep();
    inp.terms.term1 = {
      ...inp.terms.term1,
      paidSub: 666,
      paidUnsub: 0, // EXPLICIT zero - user committed to no Unsub this term
    };
    const r = calculateSOR(inp);
    const fall = r.termResults.find((t) => t.key === "term1")!;
    const spring = r.termResults.find((t) => t.key === "term2")!;
    const t3 = r.termResults.find((t) => t.key === "term3")!;
    expect(fall.finalSub).toBe(666);
    expect(fall.finalUnsub).toBe(0);
    // The full Unsub pool now flows to Spring + Term3
    expect(spring.finalUnsub + t3.finalUnsub).toBe(r.reducedUnsub);
  });

  it("Symmetry: Paid Unsub entered first does NOT force Sub to 0", () => {
    const inp = threeTermDep();
    inp.terms.term1 = { ...inp.terms.term1, paidUnsub: 1166 };
    const r = calculateSOR(inp);
    const fall = r.termResults.find((t) => t.key === "term1")!;
    expect(fall.finalUnsub).toBe(1166);
    expect(fall.finalSub).toBeGreaterThan(0);
  });

  it("Both buckets explicitly committed: term anchors as expected", () => {
    const inp = threeTermDep();
    inp.terms.term1 = {
      ...inp.terms.term1,
      paidSub: 666,
      paidUnsub: 1166,
    };
    const r = calculateSOR(inp);
    const fall = r.termResults.find((t) => t.key === "term1")!;
    expect(fall.finalSub).toBe(666);
    expect(fall.finalUnsub).toBe(1166);
  });
});

describe("SOR engine - v19 Grad PLUS bucket", () => {
  function gradTwoTerm(opts: Partial<ReturnType<typeof defaultInputs>> = {}) {
    const inp = defaultInputs();
    inp.gradeLevel = "g8";
    inp.dependency = "independent";
    inp.numStandardTerms = 2;
    inp.ayFtCredits = 18;
    inp.annualNeed = 20500;
    inp.coa = 40000;
    inp.otherAid = 5000;
    inp.requestedGradPlus = 15000;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 9, enrolledCredits: 9 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 9, enrolledCredits: 9 };
    Object.assign(inp, opts);
    return inp;
  }

  it("Scenario 6 - Basic Grad PLUS, grandfathered, full-time", () => {
    const inp = gradTwoTerm({ loanLimitException: true });
    const r = calculateSOR(inp);
    expect(r.subBaseline).toBe(0);
    expect(r.unsubBaseline).toBe(20500);
    // Full-time SOR leaves the ordinary reduced amounts unchanged.
    expect(r.initialGradPlus).toBe(14500);
    expect(r.sorPctRounded).toBe(1);
    expect(r.reducedGradPlus).toBe(14500);
    // Equal split, two terms
    const t1 = r.termResults.find((t) => t.key === "term1")!;
    const t2 = r.termResults.find((t) => t.key === "term2")!;
    expect(t1.finalGradPlus + t2.finalGradPlus).toBe(14500);
  });

  it("Scenario 8 - LLE = false (non-grandfathered) zeros Grad PLUS for 2026-27 public scope", () => {
    const grandfathered = calculateSOR(gradTwoTerm({ loanLimitException: true }));
    const nonGrandfathered = calculateSOR(gradTwoTerm({ loanLimitException: false }));
    expect(grandfathered.initialGradPlus).toBeGreaterThan(0);
    expect(nonGrandfathered.initialGradPlus).toBe(0);
    expect(nonGrandfathered.reducedGradPlus).toBe(0);
    expect(nonGrandfathered.warnings.some((w) => w.includes("Grad PLUS is not calculated"))).toBe(
      true,
    );
  });

  it("Scenario 9 - Undergrad with Requested Grad PLUS = $5,000 returns 0", () => {
    const inp = defaultInputs();
    inp.gradeLevel = "g2";
    inp.dependency = "dependent";
    inp.coa = 25000;
    inp.otherAid = 1000;
    inp.requestedGradPlus = 5000;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 12, enrolledCredits: 12 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 12, enrolledCredits: 12 };
    const r = calculateSOR(inp);
    expect(r.initialGradPlus).toBe(0);
    expect(r.reducedGradPlus).toBe(0);
  });

  it("Scenario 7 - Grad PLUS with SOR reduction (78%)", () => {
    const inp = gradTwoTerm({ loanLimitException: true });
    // Term 2 at 5 credits → AY% = (9+5)/18 = 77.78 → 78
    inp.terms.term2 = { ...inp.terms.term2, enrolledCredits: 5 };
    const r = calculateSOR(inp);
    expect(Math.round(r.sorPctRounded * 100)).toBe(78);
    // The Grad PLUS gap is sized after the SOR-reduced Unsub amount:
    // R-032: 19,010 x 78% rounds to 14,828, below the 15,000 request.
    expect(r.initialGradPlus).toBe(19010);
    expect(r.reducedGradPlus).toBe(14828);
  });

  it("sizes single-term Grad PLUS from the single-term COA gap without a second half-year reduction", () => {
    const inp = gradTwoTerm({
      loanPeriodScope: "singleTerm",
      loanLimitException: true,
      programLevel: "graduate",
    });
    inp.numStandardTerms = 1;
    inp.ayFtCredits = 9;
    inp.coa = 19000;
    inp.otherAid = 0;
    inp.requestedGradPlus = 15000;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 9, enrolledCredits: 9 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: false };
    const r = calculateSOR(inp);
    expect(r.initialGradPlus).toBe(8750);
    expect(r.reducedGradPlus).toBe(8750);
  });

  it("uses the exact single-term 9-of-12 lower-of path before Grad PLUS", () => {
    const inp = defaultInputs();
    inp.gradeLevel = "g8";
    inp.dependency = "independent";
    inp.programLevel = "graduate";
    inp.awardYear = "2026-27";
    inp.loanLimitException = true;
    inp.loanPeriodScope = "singleTerm";
    inp.numStandardTerms = 1;
    inp.ayFtCredits = 12;
    inp.annualNeed = 20500;
    inp.coa = 19000;
    inp.otherAid = 0;
    inp.requestedGradPlus = 15000;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 12, enrolledCredits: 9 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: false };

    const r = calculateSOR(inp);

    expect(r.sorPctRounded).toBe(0.75);
    expect(r.reducedUnsub).toBe(7688);
    expect(r.initialGradPlus).toBe(11312);
    expect(r.reducedGradPlus).toBe(8484);
  });

  it("puts the no-current-SOR residual in the first eligible term", () => {
    const inp = defaultInputs();
    inp.overrideLimits = true;
    inp.annualNeed = 20500;
    inp.subStatutory = 0;
    inp.unsubStatutory = 20500;
    inp.coa = 20500;
    inp.otherAid = 0;
    inp.distributionModel = "proportional";
    inp.numStandardTerms = 3;
    inp.ayFtCredits = 24;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 12, enrolledCredits: 9 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 12, enrolledCredits: 9 };
    inp.terms.term3 = { ...inp.terms.term3, enabled: true, ftCredits: 12, enrolledCredits: 9 };

    const r = calculateSOR(inp);

    expect(r.sorPctRounded).toBe(1);
    expect(r.effectiveDistributionModel).toBe("equal");
    expect(r.termResults.map((term) => term.finalUnsub)).toEqual([6834, 6833, 6833]);
  });
});

describe("V56 applicability guard", () => {
  it("suppresses SOR when traditional undergraduate proration is selected", () => {
    const inp = defaultInputs();
    inp.awardYear = "2026-27";
    inp.annualNeed = 5500;
    inp.ayFtCredits = 24;
    inp.traditionalProrationApplies = true;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 12, enrolledCredits: 6 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 12, enrolledCredits: 6 };
    const r = calculateSOR(inp);
    expect(r.sorApplicable).toBe(false);
    expect(r.sorPctRounded).toBe(1);
    expect(r.reducedSub).toBe(r.subBaseline);
    expect(r.warnings.some((warning) => warning.includes("suppressed"))).toBe(true);
  });
});

describe("SOR engine - v19 Award Year gate", () => {
  it("AY 2025-26 disables SOR - reduced limits = baselines", () => {
    const inp = defaultInputs();
    inp.awardYear = "2025-26";
    inp.gradeLevel = "g1";
    inp.dependency = "dependent";
    inp.annualNeed = 5500;
    inp.numStandardTerms = 2;
    inp.ayFtCredits = 24;
    // Half-time enrollment that would normally cause a reduction
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 12, enrolledCredits: 6 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 12, enrolledCredits: 9 };
    const r = calculateSOR(inp);
    expect(r.sorApplicable).toBe(false);
    // No SOR reduction → reduced = baseline (3500 / 2000)
    expect(r.reducedSub).toBe(3500);
    expect(r.reducedUnsub).toBe(2000);
  });

  it("AY 2026-27 (default) applies SOR normally", () => {
    const inp = defaultInputs();
    inp.gradeLevel = "g1";
    inp.dependency = "dependent";
    inp.annualNeed = 5500;
    inp.numStandardTerms = 2;
    inp.ayFtCredits = 24;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 12, enrolledCredits: 6 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 12, enrolledCredits: 9 };
    const r = calculateSOR(inp);
    expect(r.sorApplicable).toBe(true);
    // SOR% = 63 → 3500 × 0.63 = 2205
    expect(r.reducedSub).toBe(2205);
  });
});

describe("SOR engine - Jennifer-scope regressions", () => {
  function profTwoTerm(grade: "g8" | "g9" | "g10" | "g11" | "g12" | "g13") {
    const inp = defaultInputs();
    inp.awardYear = "2026-27";
    inp.gradeLevel = grade;
    inp.dependency = "independent";
    inp.numStandardTerms = 2;
    inp.ayFtCredits = 18;
    inp.annualNeed = 100000;
    inp.coa = 80000;
    inp.otherAid = 0;
    inp.requestedGradPlus = 10000;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 9, enrolledCredits: 9 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 9, enrolledCredits: 9 };
    return inp;
  }

  it("dependent undergrad canonical SOR is unchanged (g1, half-time term1)", () => {
    const inp = defaultInputs();
    inp.awardYear = "2026-27";
    inp.gradeLevel = "g1";
    inp.dependency = "dependent";
    inp.annualNeed = 5500;
    inp.numStandardTerms = 2;
    inp.ayFtCredits = 24;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 12, enrolledCredits: 6 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 12, enrolledCredits: 9 };
    const r = calculateSOR(inp);
    expect(r.sorApplicable).toBe(true);
    expect(r.reducedSub).toBe(2205); // 3500 × 0.63
  });

  it("2026-27 professional code 10 non-LLE uses $50,000 combined (DLUN cap)", () => {
    const inp = profTwoTerm("g10");
    inp.loanLimitException = false;
    const r = calculateSOR(inp);
    expect(r.subBaseline).toBe(0);
    expect(r.unsubBaseline).toBe(50000);
    expect(r.effectiveCombinedLimit).toBe(50000);
  });

  it("2026-27 professional code 10 with LLE uses legacy $20,500", () => {
    const inp = profTwoTerm("g10");
    inp.loanLimitException = true;
    const r = calculateSOR(inp);
    expect(r.unsubBaseline).toBe(20500);
    expect(r.effectiveCombinedLimit).toBe(20500);
  });

  it("2026-27 graduate codes 8/9/12 keep $20,500 combined", () => {
    for (const g of ["g8", "g9", "g12"] as const) {
      const inp = profTwoTerm(g);
      inp.loanLimitException = false;
      const r = calculateSOR(inp);
      expect(r.unsubBaseline, `${g} unsub baseline`).toBe(20500);
    }
  });

  it("2026-27 non-LLE Grad PLUS returns $0 with NSLDS warning", () => {
    const inp = profTwoTerm("g10");
    inp.loanLimitException = false;
    inp.requestedGradPlus = 25000;
    const r = calculateSOR(inp);
    expect(r.initialGradPlus).toBe(0);
    expect(r.reducedGradPlus).toBe(0);
    expect(r.totalFinalGradPlus).toBe(0);
    expect(r.remainingGradPlus).toBe(0);
    expect(r.warnings.some((w) => w.includes("Grad PLUS is not calculated"))).toBe(true);
  });

  it("LLE Grad PLUS preview still calculates and emits NSLDS-not-modeled warning", () => {
    const inp = profTwoTerm("g10");
    inp.loanLimitException = true;
    inp.requestedGradPlus = 25000;
    const r = calculateSOR(inp);
    expect(r.initialGradPlus).toBeGreaterThan(0);
    expect(r.reducedGradPlus).toBeGreaterThan(0);
    expect(r.warnings.some((w) => w.includes("aggregate") || w.includes("lifetime"))).toBe(true);
  });
});

describe("SOR engine - Department proportional distribution regressions", () => {
  it("25/36 rounding - proportional split sums to reduced annual", () => {
    const inp = defaultInputs();
    inp.distributionModel = "proportional";
    inp.numStandardTerms = 2;
    inp.ayFtCredits = 36;
    inp.gradeLevel = "g1";
    inp.dependency = "dependent";
    inp.annualNeed = 3500;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 18, enrolledCredits: 12 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 18, enrolledCredits: 13 };
    const r = calculateSOR(inp);
    // SOR% = (12+13)/36 = 69%
    expect(r.sorPctRounded).toBe(0.69);
    expect(r.totalFinalSub).toBe(r.reducedSub);
    // Proportional split by enrolled credits 12:13
    const t1 = r.termResults.find((t) => t.key === "term1")!;
    const t2 = r.termResults.find((t) => t.key === "term2")!;
    expect(t1.finalSub + t2.finalSub).toBe(r.reducedSub);
    // t2 should get slightly more (13 > 12)
    expect(t2.finalSub).toBeGreaterThanOrEqual(t1.finalSub);
  });

  it("14/14/6 - three terms, proportional enrolled-credit weighting", () => {
    const inp = defaultInputs();
    inp.distributionModel = "proportional";
    inp.numStandardTerms = 3;
    inp.ayFtCredits = 36;
    inp.gradeLevel = "g2";
    inp.dependency = "independent";
    inp.annualNeed = 10500;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 12, enrolledCredits: 14 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 12, enrolledCredits: 14 };
    inp.terms.term3 = { ...inp.terms.term3, enabled: true, ftCredits: 12, enrolledCredits: 6 };
    const r = calculateSOR(inp);
    // SOR% = (14+14+6)/36 = 94%
    expect(r.sorPctRounded).toBe(0.94);
    const t1 = r.termResults.find((t) => t.key === "term1")!;
    const t2 = r.termResults.find((t) => t.key === "term2")!;
    const t3 = r.termResults.find((t) => t.key === "term3")!;
    // t1 and t2 should be equal (same enrolled credits)
    expect(t1.finalSub).toBe(t2.finalSub);
    // t3 should get less (6 enrolled vs 14)
    expect(t3.finalSub).toBeLessThan(t1.finalSub);
    expect(r.totalFinalSub).toBe(r.reducedSub);
  });

  it("3/15 full-year - Fall LTHT + Spring overload, proportional", () => {
    const inp = defaultInputs();
    inp.distributionModel = "proportional";
    inp.numStandardTerms = 2;
    inp.ayFtCredits = 24;
    inp.gradeLevel = "g1";
    inp.dependency = "dependent";
    inp.annualNeed = 3500;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 12, enrolledCredits: 3 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 12, enrolledCredits: 15 };
    const r = calculateSOR(inp);
    const t1 = r.termResults.find((t) => t.key === "term1")!;
    const t2 = r.termResults.find((t) => t.key === "term2")!;
    // Fall is below half-time → ineligible
    expect(t1.eligible).toBe(false);
    expect(t1.finalSub).toBe(0);
    // R-035: the fall share is unavailable, including on an overloaded spring.
    expect(t2.finalSub).toBe(2188);
    // LTHT warning should be emitted
    expect(r.warnings.some((w) => w.includes("Less-than-half-time") && w.includes("Fall"))).toBe(
      true,
    );
  });

  it("12/3/3 reserves the two unavailable shares only for proportional payouts", () => {
    for (const distributionModel of ["equal", "proportional"] as const) {
      const inp = defaultInputs();
      inp.distributionModel = distributionModel;
      inp.numStandardTerms = 3;
      inp.ayFtCredits = 36;
      inp.gradeLevel = "g3";
      inp.dependency = "dependent";
      inp.annualNeed = 10000;
      inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 12, enrolledCredits: 12 };
      inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 12, enrolledCredits: 3 };
      inp.terms.term3 = { ...inp.terms.term3, enabled: true, ftCredits: 12, enrolledCredits: 3 };

      const r = calculateSOR(inp);
      const t1 = r.termResults.find((t) => t.key === "term1")!;
      const t2 = r.termResults.find((t) => t.key === "term2")!;
      const t3 = r.termResults.find((t) => t.key === "term3")!;

      expect(r.sorPctRounded).toBe(0.5);
      expect(t1.finalSub).toBe(distributionModel === "equal" ? 2750 : 1833);
      expect(t1.finalUnsub).toBe(distributionModel === "equal" ? 1000 : 667);
      expect(t2.finalSub + t3.finalSub).toBe(0);
      expect(t2.finalUnsub + t3.finalUnsub).toBe(0);
    }
  });

  it("3/15 spring-only - single enabled term takes full annual", () => {
    const inp = defaultInputs();
    inp.distributionModel = "proportional";
    inp.numStandardTerms = 2;
    inp.ayFtCredits = 12;
    inp.gradeLevel = "g1";
    inp.dependency = "dependent";
    inp.annualNeed = 3500;
    inp.terms.term1 = { ...inp.terms.term1, enabled: false, ftCredits: 12, enrolledCredits: 0 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 12, enrolledCredits: 15 };
    const r = calculateSOR(inp);
    const t2 = r.termResults.find((t) => t.key === "term2")!;
    expect(t2.finalSub).toBe(r.reducedSub);
    expect(r.sorPctRounded).toBe(1);
  });

  it("prior-term drop - disbursement with dropped credits redistributes", () => {
    const inp = defaultInputs();
    inp.viewMode = "disbursement";
    inp.distributionModel = "proportional";
    inp.numStandardTerms = 2;
    inp.ayFtCredits = 24;
    inp.gradeLevel = "g1";
    inp.dependency = "dependent";
    inp.annualNeed = 5500;
    inp.terms.term1 = {
      ...inp.terms.term1,
      enabled: true,
      ftCredits: 12,
      enrolledCredits: 12,
      disbursed: true,
      actualCredits: 6,
      paidSub: 1375,
      paidUnsub: 500,
    };
    inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 12, enrolledCredits: 12 };
    const r = calculateSOR(inp);
    const t1 = r.termResults.find((t) => t.key === "term1")!;
    const t2 = r.termResults.find((t) => t.key === "term2")!;
    // Fall locked at paid amounts
    expect(t1.finalSub).toBe(1375);
    expect(t1.finalUnsub).toBe(500);
    // Spring gets remainder
    expect(t2.finalSub).toBe(r.reducedSub - 1375);
    expect(t2.finalUnsub).toBe(r.reducedUnsub - 500);
  });

  it("full-time baseline - proportional = equal when weights match", () => {
    const inp = defaultInputs();
    inp.distributionModel = "proportional";
    inp.numStandardTerms = 2;
    inp.ayFtCredits = 24;
    inp.gradeLevel = "g1";
    inp.dependency = "dependent";
    inp.annualNeed = 5500;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 12, enrolledCredits: 12 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 12, enrolledCredits: 12 };
    const r = calculateSOR(inp);
    expect(r.sorPctRounded).toBe(1);
    const t1 = r.termResults.find((t) => t.key === "term1")!;
    const t2 = r.termResults.find((t) => t.key === "term2")!;
    expect(t1.finalSub).toBe(1750);
    expect(t2.finalSub).toBe(1750);
    expect(t1.finalUnsub).toBe(1000);
    expect(t2.finalUnsub).toBe(1000);
  });
});

describe("SOR engine - LTHT warnings", () => {
  it("emits LT-HT warning for below-half-time terms", () => {
    const inp = defaultInputs();
    inp.annualNeed = 5500;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 12, enrolledCredits: 3 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 12, enrolledCredits: 12 };
    const r = calculateSOR(inp);
    expect(r.warnings.some((w) => w.includes("Less-than-half-time") && w.includes("LT-HT"))).toBe(
      true,
    );
    expect(r.warnings.some((w) => w.includes("Fall"))).toBe(true);
  });

  it("does not emit LT-HT warning when all terms are at or above half-time", () => {
    const inp = defaultInputs();
    inp.annualNeed = 5500;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 12, enrolledCredits: 6 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 12, enrolledCredits: 9 };
    const r = calculateSOR(inp);
    expect(r.warnings.some((w) => w.includes("Less-than-half-time"))).toBe(false);
  });

  it("LT-HT warning lists multiple terms when applicable", () => {
    const inp = defaultInputs();
    inp.numStandardTerms = 3;
    inp.ayFtCredits = 36;
    inp.annualNeed = 5500;
    inp.terms.term1 = { ...inp.terms.term1, enabled: true, ftCredits: 12, enrolledCredits: 3 };
    inp.terms.term2 = { ...inp.terms.term2, enabled: true, ftCredits: 12, enrolledCredits: 12 };
    inp.terms.term3 = { ...inp.terms.term3, enabled: true, ftCredits: 12, enrolledCredits: 4 };
    const r = calculateSOR(inp);
    const lthtWarning = r.warnings.find((w) => w.includes("Less-than-half-time"));
    expect(lthtWarning).toBeDefined();
    expect(lthtWarning).toContain("Fall");
    expect(lthtWarning).toContain("Term 3");
    expect(lthtWarning).toContain("these terms");
  });
});

describe("deployment markers", () => {
  it("uses releaseId as the authoritative deployment marker", () => {
    expect(DEPLOYMENT_MARKER).toBe(RELEASE_ID);
    expect(RELEASE_ID).toBe("sor-v57-1.5.2-rc.2-mcp-0.9.1-rc.2-wave-1-1");
  });

  it("reports a build SHA or an honest unavailable status", () => {
    if (SOURCE_COMMIT === null) {
      expect(["not_available_in_lovable_build", "uncommitted_source"]).toContain(SOURCE_COMMIT_STATUS);
    } else {
      expect(SOURCE_COMMIT).toMatch(/^[0-9a-f]{40}$/);
      expect(["build_git_checkout", "build_environment"]).toContain(SOURCE_COMMIT_STATUS);
    }
  });
});
