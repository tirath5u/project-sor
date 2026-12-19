import { defaultInputs, type SORInputs } from "./sor";

function twoTerms(patch: Partial<SORInputs>, fall: number, spring: number, ft = 12) {
  const input = {
    ...defaultInputs(),
    annualNeed: 10000,
    coa: 18000,
    numStandardTerms: 2 as const,
    ayFtCredits: 2 * ft,
    ...patch,
  };
  Object.assign(input.terms.term1, { ftCredits: ft, enrolledCredits: fall });
  Object.assign(input.terms.term2, { ftCredits: ft, enrolledCredits: spring });
  input.terms.term3.enabled = false;
  input.terms.term3.enrolledCredits = 0;
  return input;
}

function graduate(requestedGradPlus: number) {
  return twoTerms(
    {
      gradeLevel: "g6",
      dependency: "independent",
      programLevel: "graduate",
      loanLimitException: true,
      coa: 40000,
      otherAid: 0,
      requestedGradPlus,
    },
    6,
    6,
    9,
  );
}

export const conferenceScenarios = [
  {
    id: "conf-2026-ltht",
    description: "12 credits in fall, 3 in spring (TC-010)",
    input: twoTerms({ gradeLevel: "g2", distributionModel: "proportional" }, 12, 3),
    expected: {
      sorPctRounded: 0.63,
      reducedSub: 2835,
      reducedUnsub: 1260,
      unavailableSub: 567,
      unavailableUnsub: 252,
      terms: { term1: { finalSub: 2268, finalUnsub: 1008 }, term2: { finalSub: 0, finalUnsub: 0 } },
    },
  },
  {
    id: "conf-2026-first-year-ltht",
    description: "First year: 3 credits in fall, 12 in spring",
    input: twoTerms({ distributionModel: "proportional" }, 3, 12),
    expected: {
      sorPctRounded: 0.63,
      reducedSub: 2205,
      reducedUnsub: 1260,
      unavailableSub: 441,
      unavailableUnsub: 252,
      terms: { term1: { finalSub: 0 }, term2: { finalSub: 1764 } },
    },
  },
  {
    id: "conf-2026-half-time-senior",
    description: "Fourth year: 6 credits in each term",
    input: twoTerms({ gradeLevel: "g4" }, 6, 6),
    expected: {
      sorPctRounded: 0.5,
      reducedSub: 2750,
      reducedUnsub: 1000,
      terms: { term1: { finalSub: 1375 }, term2: { finalSub: 1375 } },
    },
  },
  {
    id: "conf-2026-gradplus-request",
    description: "$10,000 Grad PLUS request (TC-016)",
    input: graduate(10000),
    expected: { sorPctRounded: 0.67, reducedUnsub: 13735, reducedGradPlus: 10000 },
  },
  {
    id: "conf-2026-gradplus-conflict",
    description: "FAQ versus Handbook Grad PLUS methods (TC-015)",
    input: graduate(40000),
    expected: {
      status: "review_required",
      reducedGradPlus: 17598,
      gradPlusBasisConflict: {
        status: "Conflict",
        primary: { basis: "FAQ 19-20", amount: 17598 },
        alternate: { basis: "Handbook Vol. 8 Ch. 4", amount: 13065 },
      },
    },
  },
  {
    id: "conf-2026-bbay3",
    description: "Non-SE9W nonstandard term on BBAY 3",
    input: twoTerms(
      { calType: 3, calendarCategory: "nonstandardNonSE9W", ayType: "BBAY3" },
      12,
      12,
    ),
    expected: { status: "not_required", canCalculate: false },
  },
].map((scenario) => ({
  ...scenario,
  sourceRefs: scenario.id.includes("gradplus") ? ["psr-011", "psr-012"] : ["psr-012"],
  sourceStatus: scenario.id.endsWith("conflict") ? "conflict" : "confirmed",
  assertionLevel: "strict",
  asOfDate: "2026-12-19",
}));
