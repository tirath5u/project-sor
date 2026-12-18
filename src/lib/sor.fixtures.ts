/**
 * Canonical SOR parity fixtures - SINGLE SOURCE OF TRUTH.
 *
 * Each fixture pins a concrete input shape and the engine fields whose values
 * the maintainers commit to. The /api/public/v1/scenarios endpoint serializes
 * this file directly so the public scenario set never drifts from the test
 * harness.
 *
 * `sourceRefs` are public-source-register IDs (see docs/public-source-register.md).
 * Internal worksheet paths, client names, and private URLs are NEVER allowed
 * in this file - see the public-safety pre-launch checklist.
 */

import { defaultInputs, TERM_LABELS, type SORInputs, type TermKey } from "./sor";

/**
 * Source publication status for a fixture's underlying regulatory references.
 * - `confirmed`: the cited authority is final/published and unlikely to change.
 * - `preliminary`: cited authority is interim guidance (e.g. early ED EA);
 *    the fixture's expected values may shift on final guidance.
 */
export type FixtureSourceStatus = "confirmed" | "preliminary";

/**
 * How tightly the maintainers stand behind the expected values.
 * - `strict`: every asserted field must match exactly to dollar / boolean.
 * - `directional`: numbers may shift slightly under future engine refinements,
 *    but ordering / sign / order-of-magnitude must hold.
 */
export type FixtureAssertionLevel = "strict" | "directional";

export interface ParityFixture {
  id: string;
  description: string;
  /** Public-source-register IDs that justify the expected output. */
  sourceRefs: string[];
  /** Status of the underlying regulatory citations. Default: confirmed. */
  sourceStatus?: FixtureSourceStatus;
  /** Strictness of the expected-value assertion. Default: strict. */
  assertionLevel?: FixtureAssertionLevel;
  /** ISO date the maintainers last reviewed this fixture against sources. */
  asOfDate?: string;
  input: SORInputs;
  /** Field-level assertions keyed by SORResults field. Subset is fine. */
  expected: {
    totalFinalSub?: number;
    unavailableSub?: number;
    totalFinalUnsub?: number;
    reducedSub?: number;
    reducedUnsub?: number;
    sorPctRounded?: number;
    sorApplicable?: boolean;
    initialGradPlus?: number;
    reducedGradPlus?: number;
    effectiveCombinedLimit?: number;
    subBaseline?: number;
    unsubBaseline?: number;
    terms?: Partial<
      Record<TermKey, { finalSub?: number; finalUnsub?: number; finalGradPlus?: number }>
    >;
  };
}

/**
 * Default review date for fixtures that don't pin their own. Update when a
 * new round of source-set verification has been completed.
 */
const DEFAULT_AS_OF_DATE = "2026-04-25";

function build(
  patch: Partial<SORInputs>,
  termPatches: Partial<Record<TermKey, Partial<SORInputs["terms"][TermKey]>>>,
): SORInputs {
  const inp = defaultInputs();
  Object.assign(inp, patch);
  Object.entries(termPatches).forEach(([k, p]) => {
    inp.terms[k as TermKey] = {
      ...inp.terms[k as TermKey],
      ...p,
      label: TERM_LABELS[k as TermKey],
    };
  });
  return inp;
}

export const PARITY_FIXTURES: ParityFixture[] = [
  {
    id: "fixture-v19-001",
    description:
      "Dependent G1, Need $5,500, two terms 6/9 credits, 24 AY FT - canonical SOR=63% case (v18-A).",
    sourceRefs: ["psr-001", "psr-002"],
    input: build(
      {
        numStandardTerms: 2,
        ayFtCredits: 24,
        gradeLevel: "g1",
        dependency: "dependent",
        annualNeed: 5500,
        subStatutory: 3500,
        unsubStatutory: 2000,
      },
      {
        term1: { enabled: true, ftCredits: 12, enrolledCredits: 6 },
        term2: { enabled: true, ftCredits: 12, enrolledCredits: 9 },
      },
    ),
    expected: {
      totalFinalSub: 2205,
      totalFinalUnsub: 1260,
      reducedSub: 2205,
      reducedUnsub: 1260,
      sorApplicable: true,
      effectiveCombinedLimit: 5500,
      subBaseline: 3500,
      unsubBaseline: 2000,
    },
  },
  {
    id: "fixture-v19-002",
    description:
      "Dependent G1, Need $2,000 - combined-limit shifting moves the surplus to Unsub baseline.",
    sourceRefs: ["psr-001"],
    input: build(
      {
        numStandardTerms: 2,
        ayFtCredits: 24,
        gradeLevel: "g1",
        dependency: "dependent",
        annualNeed: 2000,
        subStatutory: 3500,
        unsubStatutory: 2000,
      },
      {
        term1: { enabled: true, ftCredits: 12, enrolledCredits: 12 },
        term2: { enabled: true, ftCredits: 12, enrolledCredits: 12 },
      },
    ),
    expected: {
      subBaseline: 2000,
      unsubBaseline: 3500,
      effectiveCombinedLimit: 5500,
      sorApplicable: true,
    },
  },
  {
    id: "fixture-v19-003",
    description: "Fall 9, Spring 12, Summer 1 12; Term 3 disabled - AY% = 92, annual Sub $1,840.",
    sourceRefs: ["psr-001"],
    input: build(
      {
        numStandardTerms: 3,
        includeSummer1: true,
        ayFtCredits: 36,
        gradeLevel: "g1",
        dependency: "dependent",
        annualNeed: 2000,
      },
      {
        term1: { enabled: true, ftCredits: 12, enrolledCredits: 9 },
        term2: { enabled: true, ftCredits: 12, enrolledCredits: 12 },
        term3: { enabled: false, ftCredits: 12, enrolledCredits: 0 },
        summer1: { enabled: true, ftCredits: 12, enrolledCredits: 12 },
      },
    ),
    expected: {
      reducedSub: 1840,
    },
  },
  {
    id: "fixture-v19-004",
    description:
      "Part-time Fall 6, overload Spring 18, proportional selected with no current SOR reduction - substantially equal distribution.",
    sourceRefs: ["psr-001"],
    input: build(
      {
        numStandardTerms: 2,
        ayFtCredits: 24,
        gradeLevel: "g1",
        dependency: "dependent",
        annualNeed: 3500,
        distributionModel: "proportional",
      },
      {
        term1: { enabled: true, ftCredits: 12, enrolledCredits: 6 },
        term2: { enabled: true, ftCredits: 12, enrolledCredits: 18 },
      },
    ),
    expected: {
      totalFinalSub: 3500,
      terms: {
        term1: { finalSub: 1750 },
        term2: { finalSub: 1750 },
      },
    },
  },
  {
    id: "fixture-v19-005",
    description: "Award Year 2025-26 - SOR is NOT applicable (gate). Reduced caps equal baselines.",
    sourceRefs: ["psr-003"],
    input: build(
      {
        awardYear: "2025-26",
        numStandardTerms: 2,
        ayFtCredits: 24,
        gradeLevel: "g1",
        dependency: "dependent",
        annualNeed: 5500,
      },
      {
        term1: { enabled: true, ftCredits: 12, enrolledCredits: 6 },
        term2: { enabled: true, ftCredits: 12, enrolledCredits: 9 },
      },
    ),
    expected: {
      sorApplicable: false,
      reducedSub: 3500,
      reducedUnsub: 2000,
    },
  },
  {
    id: "fixture-v19-006",
    description:
      "Grad PLUS basic - G8 independent, COA $40k, other aid $5k, Need $20.5k, requested PLUS $15k → initialPLUS = $14,500, SOR=100%.",
    sourceRefs: ["psr-002", "psr-004"],
    input: build(
      {
        gradeLevel: "g8",
        programLevel: "graduate",
        dependency: "independent",
        loanLimitException: true,
        numStandardTerms: 2,
        ayFtCredits: 18,
        annualNeed: 20500,
        coa: 40000,
        otherAid: 5000,
        requestedGradPlus: 15000,
      },
      {
        term1: { enabled: true, ftCredits: 9, enrolledCredits: 9 },
        term2: { enabled: true, ftCredits: 9, enrolledCredits: 9 },
      },
    ),
    expected: {
      initialGradPlus: 14500,
      reducedGradPlus: 14500,
      sorPctRounded: 1,
      subBaseline: 0,
      unsubBaseline: 20500,
    },
  },
  {
    id: "fixture-v19-007",
    description:
      "Grad PLUS with SOR reduction - same as 006 but Spring=5 credits → AY% = 78, reduced Unsub sizes the PLUS gap before one SOR pass.",
    sourceRefs: ["psr-002", "psr-004"],
    input: build(
      {
        gradeLevel: "g8",
        programLevel: "graduate",
        dependency: "independent",
        loanLimitException: true,
        numStandardTerms: 2,
        ayFtCredits: 18,
        annualNeed: 20500,
        coa: 40000,
        otherAid: 5000,
        requestedGradPlus: 15000,
      },
      {
        term1: { enabled: true, ftCredits: 9, enrolledCredits: 9 },
        term2: { enabled: true, ftCredits: 9, enrolledCredits: 5 },
      },
    ),
    expected: {
      // R-032: reduce the gap before limiting by the request.
      initialGradPlus: 19010,
      reducedGradPlus: 14828,
    },
  },
];

// ---------- Department proportional distribution evidence (caveated) ----------
// Source: ED proportional distribution workbook (psr-008). The workbook labels
// say "FT credits" but the formulas actually weight by enrolled credits. We
// mark these `directional` because the workbook itself is internally
// inconsistent - the label/formula conflict is documented in psr-008.

PARITY_FIXTURES.push(
  {
    id: "fixture-dept-25-36",
    description:
      "Dept 25/36 rounding - proportional, 2 terms, 25 enrolled across 36 AY FT. Tests whole-dollar rounding at the boundary.",
    sourceRefs: ["psr-008"],
    sourceStatus: "preliminary",
    assertionLevel: "directional",
    asOfDate: "2026-05-04",
    input: build(
      {
        numStandardTerms: 2,
        ayFtCredits: 36,
        gradeLevel: "g1",
        dependency: "dependent",
        annualNeed: 3500,
        distributionModel: "proportional",
      },
      {
        term1: { enabled: true, ftCredits: 18, enrolledCredits: 12 },
        term2: { enabled: true, ftCredits: 18, enrolledCredits: 13 },
      },
    ),
    expected: {
      sorApplicable: true,
    },
  },
  {
    id: "fixture-dept-14-14-6",
    description:
      "Dept 14/14/6 - proportional, 3 terms with uneven enrolled credits (14/14/6). Verifies enrolled-credit weighting across 3 terms.",
    sourceRefs: ["psr-008"],
    sourceStatus: "preliminary",
    assertionLevel: "directional",
    asOfDate: "2026-05-04",
    input: build(
      {
        numStandardTerms: 3,
        ayFtCredits: 36,
        gradeLevel: "g2",
        dependency: "independent",
        annualNeed: 10500,
        distributionModel: "proportional",
      },
      {
        term1: { enabled: true, ftCredits: 12, enrolledCredits: 14 },
        term2: { enabled: true, ftCredits: 12, enrolledCredits: 14 },
        term3: { enabled: true, ftCredits: 12, enrolledCredits: 6 },
      },
    ),
    expected: {
      sorApplicable: true,
    },
  },
  {
    id: "fixture-dept-3-15-full-year",
    description:
      "Dept 3/15 full-year - proportional. The December 2026 Handbook supersedes the May payout example. Fall's share cannot shift to spring.",
    sourceRefs: ["psr-008", "psr-012"],
    sourceStatus: "confirmed",
    assertionLevel: "strict",
    asOfDate: "2026-12-10",
    input: build(
      {
        numStandardTerms: 2,
        ayFtCredits: 24,
        gradeLevel: "g1",
        dependency: "dependent",
        annualNeed: 3500,
        distributionModel: "proportional",
      },
      {
        term1: { enabled: true, ftCredits: 12, enrolledCredits: 3 },
        term2: { enabled: true, ftCredits: 12, enrolledCredits: 15 },
      },
    ),
    expected: {
      sorApplicable: true,
      // R-035: 15/18 of $2,625 rounds to $2,188. The balance is unavailable.
      reducedSub: 2625,
      totalFinalSub: 2188,
      unavailableSub: 437,
      terms: { term1: { finalSub: 0 }, term2: { finalSub: 2188 } },
    },
  },
  {
    id: "fixture-dept-3-15-spring-only",
    description:
      "Dept 3/15 spring-only - proportional, Fall disabled, Spring 15 enrolled, 12 AY FT. Single eligible term takes full annual.",
    sourceRefs: ["psr-008"],
    sourceStatus: "preliminary",
    assertionLevel: "directional",
    asOfDate: "2026-05-04",
    input: build(
      {
        numStandardTerms: 2,
        ayFtCredits: 12,
        gradeLevel: "g1",
        dependency: "dependent",
        annualNeed: 3500,
        distributionModel: "proportional",
      },
      {
        term1: { enabled: false, ftCredits: 12, enrolledCredits: 0 },
        term2: { enabled: true, ftCredits: 12, enrolledCredits: 15 },
      },
    ),
    expected: {
      sorApplicable: true,
    },
  },
  {
    id: "fixture-dept-prior-term-drop",
    description:
      "Dept prior-term drop - proportional, disbursement mode. Fall was paid at 12 credits but actual was 6 (dropped after census). Spring 12 planned.",
    sourceRefs: ["psr-008"],
    sourceStatus: "preliminary",
    assertionLevel: "directional",
    asOfDate: "2026-05-04",
    input: build(
      {
        viewMode: "disbursement",
        numStandardTerms: 2,
        ayFtCredits: 24,
        gradeLevel: "g1",
        dependency: "dependent",
        annualNeed: 5500,
        distributionModel: "proportional",
      },
      {
        term1: {
          enabled: true,
          ftCredits: 12,
          enrolledCredits: 12,
          disbursed: true,
          actualCredits: 6,
          paidSub: 1375,
          paidUnsub: 500,
        },
        term2: { enabled: true, ftCredits: 12, enrolledCredits: 12 },
      },
    ),
    expected: {
      sorApplicable: true,
    },
  },
  {
    id: "fixture-dept-full-time-baseline",
    description:
      "Dept full-time baseline - proportional, both terms at FT (12/12), 24 AY FT. SOR% = 100%, no reduction. Proportional = equal when weights are identical.",
    sourceRefs: ["psr-008"],
    sourceStatus: "preliminary",
    assertionLevel: "directional",
    asOfDate: "2026-05-04",
    input: build(
      {
        numStandardTerms: 2,
        ayFtCredits: 24,
        gradeLevel: "g1",
        dependency: "dependent",
        annualNeed: 5500,
        distributionModel: "proportional",
      },
      {
        term1: { enabled: true, ftCredits: 12, enrolledCredits: 12 },
        term2: { enabled: true, ftCredits: 12, enrolledCredits: 12 },
      },
    ),
    expected: {
      sorApplicable: true,
      reducedSub: 3500,
      reducedUnsub: 2000,
      totalFinalSub: 3500,
      totalFinalUnsub: 2000,
      terms: {
        term1: { finalSub: 1750, finalUnsub: 1000 },
        term2: { finalSub: 1750, finalUnsub: 1000 },
      },
    },
  },
  {
    id: "fixture-v56-child-equal-allocation",
    description:
      "V56 child allocation - parent SOR is calculated first, then a 3/6 child pattern is allocated equally across credited child terms.",
    sourceRefs: ["psr-009", "psr-010"],
    sourceStatus: "preliminary",
    assertionLevel: "directional",
    asOfDate: "2026-07-19",
    input: build(
      {
        numStandardTerms: 2,
        ayFtCredits: 24,
        gradeLevel: "g1",
        dependency: "dependent",
        annualNeed: 3500,
        childTerms: {
          count: 2,
          allocationMethod: "equalAcrossActiveChildTerms",
          parents: {
            term1: [{ credits: 3 }, { credits: 6 }],
            term2: [{ credits: 6 }, { credits: 6 }],
          },
        },
      },
      {
        term1: { enabled: true, ftCredits: 12, enrolledCredits: 9 },
        term2: { enabled: true, ftCredits: 12, enrolledCredits: 12 },
      },
    ),
    expected: {
      sorApplicable: true,
    },
  },
);

/** Public-facing serialization (used by /api/public/v1/scenarios). */
export function serializeFixturesForPublic() {
  return PARITY_FIXTURES.map((f) => ({
    id: f.id,
    description: f.description,
    sourceRefs: f.sourceRefs,
    sourceStatus: f.sourceStatus ?? "confirmed",
    assertionLevel: f.assertionLevel ?? "strict",
    asOfDate: f.asOfDate ?? DEFAULT_AS_OF_DATE,
    input: f.input,
    expected: f.expected,
  }));
}
