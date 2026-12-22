import { expect, it } from "vitest";
import { calculateSOR, defaultInputs } from "./sor";
import tool from "./mcp/tools/calculate-sor";
import { spec } from "@/routes/api/public/v2/openapi[.]json";
import { compareApprovedMigrationFixture } from "./migration";

function graduate591(fall: number, spring: number) {
  const x = annual(fall, spring);
  x.terms.term1.ftCredits = x.terms.term2.ftCredits = 9;
  Object.assign(x, { gradeLevel: "g6", dependency: "independent", programLevel: "graduate", ayFtCredits: 18, coa: 41000 });
  return x;
}

it("V59.1 R2: two caps do not waive a missing Sub cap reason", async () => {
  const x = { ...annual(), gradeLevel: "g3", dependency: "independent", coa: 100000, preSorCaps: { enabled: true, sub: 0, unsub: 12500 } };
  for (const run of [api, mcp]) {
    const held = await run(x);
    expect(held).toMatchObject({ status: "review_required", canCalculate: false, reviewReasons: [expect.stringContaining("Why is Subsidized limited?")] });
    expect(held.data).toBeUndefined();
  }
});

it("V59.1 R1: a graduate's verified combined cap limits pre-reduction Unsub", async () => {
  const x = { ...graduate591(9, 9), preSorCaps: { enabled: true, subReason: "schoolCombined", totalStillAvailable: 7000 } };
  for (const run of [api, mcp]) {
    expect((await run(x)).data).toMatchObject({ reducedSub: 0, reducedUnsub: 7000 });
    const held = await run({ ...x, preSorCaps: { enabled: true, subReason: "schoolCombined" } });
    expect(held).toMatchObject({ status: "review_required", canCalculate: false });
    expect(held.data).toBeUndefined();
  }
});

it("V59.1 R4: the Handbook uses capped pre-reduction Unsub", async () => {
  const input = { ...graduate591(6, 6), loanLimitException: true, requestedGradPlus: 90000, preSorCaps: { enabled: true, unsub: 10000 } };
  const rest = (await api(input)).data;
  expect(rest).toMatchObject({ reducedUnsub: 6700, gradPlusBasisConflict: { primary: { amount: 22981 }, alternate: { amount: 20770 } } });
  expect(await mcp(input)).toMatchObject({ gradPlusBasisConflict: rest.gradPlusBasisConflict });
});

it("V59.1 equal split assigns the full reduced limit to the only eligible term", async () => {
  const x = { ...graduate591(9, 4), distributionModel: "equal" };
  const r = (await api(x)).data;
  expect(r).toMatchObject({ reducedUnsub: 14760, unavailableUnsub: 0, perTermCapUnsub: 7380 });
  expect(r.termResults.map((t: { finalUnsub: number }) => t.finalUnsub)).toEqual([14760, 0]);
  expect(await mcp(x)).toMatchObject({ data: { unavailableUnsub: 0, grossTermPayouts: [{ unsubsidized: 14760 }, { unsubsidized: 0 }] } });
});

it("V59: aggregate Sub cap frees room, but prior borrowing must supply the remaining combined limit", async () => {
  const x = { ...annual(), gradeLevel: "g3", dependency: "independent", annualNeed: 100000, coa: 100000 };
  for (const run of [api, mcp]) {
    expect((await run({ ...x, remainingAggregateSub: 0 })).data).toMatchObject({ reducedSub: 0, reducedUnsub: 12500 });
    expect(await run({ ...x, annualNeed: 1000, remainingAnnualSub: 0 })).toMatchObject({ status: "review_required", canCalculate: false });
    expect((await run({ ...x, annualNeed: 1000, remainingAnnualSub: 0, remainingAnnualCombined: 7000 })).data).toMatchObject({ reducedSub: 0, reducedUnsub: 7000 });
  }
});

it("V59: documented Parent PLUS exceptional circumstances qualify below the aggregate threshold", async () => {
  const x = { ...annual(), parentPlusEligibilityBasis: "documentedExceptionalCircumstances", parentPlusAggregateUsed: 0 };
  for (const run of [api, mcp]) {
    expect((await run(x)).data).toMatchObject({ reducedUnsub: 6000 });
  }
});

it("V59: single-term loan uses half the combined ceiling with zero annual need", async () => {
  const x = { ...annual(), annualNeed: 0, loanPeriodScope: "singleTerm", singleTermPaymentPeriod: "term2" };
  for (const run of [api, mcp]) {
    expect((await run(x)).data).toMatchObject({ reducedSub: 0, reducedUnsub: 2750 });
  }
});

it("V59: no payable amounts when the undergraduate proration flag is missing calculated caps", async () => {
  const x = { ...annual(6, 6), traditionalProrationApplies: true };
  for (const run of [api, mcp]) {
    const held = await run(x);
    expect(held).toMatchObject({ status: "review_required", canCalculate: false });
    expect(held.data).toBeUndefined();
    expect((await run({ ...x, preSorCaps: { enabled: true, sub: 1750, unsub: 1000 } })).data).toMatchObject({ reducedSub: 1750, reducedUnsub: 1000 });
  }
});

it.each([
  ["subsidizedAggregate", 0, undefined, 12, 0, 12500],
  ["subsidizedAggregate", 0, undefined, 9, 0, 9375],
  ["priorAcademicYearBorrowing", 0, 7000, 12, 0, 7000],
  ["priorAcademicYearBorrowing", 3500, 10500, 12, 3500, 7000],
  ["subsidizedAggregate", 0, 4000, 12, 0, 4000],
  ["schoolCombined", 5500, 7000, 12, 5500, 1500],
  ["schoolCombined", 5500, 7000, 9, 4125, 1125],
  ["schoolCombined", 5500, 3000, 12, 3000, 0],
  ["schoolCombined", 0, 0, 12, 0, 0],
  ["schoolSubsidizedOnly", 0, undefined, 12, 0, 12500],
  ["multiple", 0, 4000, 12, 0, 4000],
] as const)("V59 cap matrix: %s, %i, %s, %i credits", async (subReason, sub, totalStillAvailable, credits, reducedSub, reducedUnsub) => {
  const x = { ...annual(credits, credits), gradeLevel: "g3", dependency: "independent", annualNeed: 100000, coa: 100000 };
  for (const run of [api, mcp]) {
    expect((await run({ ...x, preSorCaps: { enabled: true, sub, subReason, totalStillAvailable } })).data).toMatchObject({ reducedSub, reducedUnsub });
  }
});

it.each([498.49, 498.50, 498.51])("V59 combined ceiling %s in both loan scopes", async (totalStillAvailable) => {
  const x = { ...annual(), preSorCaps: { enabled: true, sub: 100.50, subReason: "schoolCombined", totalStillAvailable } };
  for (const scope of [{}, { loanPeriodScope: "singleTerm", singleTermPaymentPeriod: "term2" }]) {
    for (const run of [api, mcp]) {
      expect((await run({ ...x, ...scope })).data).toMatchObject({ reducedSub: 100, reducedUnsub: 398 });
      expect((await run({ ...x, ...scope, preSorCaps: { enabled: true, totalStillAvailable } })).data).toMatchObject({ reducedSub: 498, reducedUnsub: 0 });
    }
  }
});

it("V59 prior disbursement outside a single-term loan is not charged against its modeled term payout", async () => {
  const x = { ...annual(12, 9), loanPeriodScope: "singleTerm", singleTermPaymentPeriod: "term2" };
  Object.assign(x.terms.term1, { paidSub: 1750, paidUnsub: 1000, actualCredits: 12 });
  for (const run of [api, mcp]) {
    const held = await run(x);
    expect(held).toMatchObject({ status: "review_required", canCalculate: false, reviewReasons: [expect.stringContaining("Withdrawal and Return")] });
    expect(held.data).toBeUndefined();
  }
});

it("V59 annual need remains annual: a $500 annual value is halved for the single-term calculation", async () => {
  const x = { ...annual(12, 9), annualNeed: 500, loanPeriodScope: "singleTerm", singleTermPaymentPeriod: "term2" };
  for (const run of [api, mcp]) {
    expect((await run(x)).data).toMatchObject({ reducedSub: 188, reducedUnsub: 1875 });
    expect((await run({ ...x, loanPeriodNeed: 500 })).data).toMatchObject({ reducedSub: 375, reducedUnsub: 1688 });
  }
});

it("V59 final term cap does not refill another term and cannot round up through a hard cap", async () => {
  const x = annual(6, 6);
  x.terms.term1.coaCapSub = 500.51;
  const result = (await api(x)).data;
  expect(result.reducedSub).toBe(1750);
  expect(result.termResults.map((term: { finalSub: number }) => term.finalSub)).toEqual([500, 875]);
});

it("R-012: document the new calendar inputs and no-amount response", () => {
  const inputs = spec.components.schemas.CalculateInput.properties;
  expect(inputs.ayType.enum).toContain("BBAY3");
  expect(inputs.calendarCategory.enum).toContain("nonstandardNonSE9W");
  expect(spec.components.schemas).toHaveProperty("CalendarDecision");
});

it("R-032: mutating a migration response cannot rewrite either historical snapshot", () => {
  const first = compareApprovedMigrationFixture("fixture-v19-007")!;
  first.v55.metrics.reducedGradPlus = 0;
  first.v56.metrics.reducedGradPlus = 0;
  const second = compareApprovedMigrationFixture("fixture-v19-007")!;
  expect(second.changes.reducedGradPlus).toEqual({ v55: 11310, v56: 11700, delta: 390 });
});

it.each([
  ["g1", 64999, 6000],
  ["g1", 65000, 2000],
  ["g1", 65001, 2000],
  ["g3", 64999, 7000],
  ["g3", 65000, 2000],
] as const)(
  "R-064: %s adverse denial at %i",
  async (gradeLevel, parentPlusAggregateUsed, expected) => {
    const input = {
      ...annual(),
      coa: 20000,
      gradeLevel,
      parentPlusAggregateUsed,
      parentPlusEligibilityBasis: "adverseCreditDenied",
    };
    if (gradeLevel === "g3" && parentPlusAggregateUsed === 64999) {
      expect((await api({ ...input, coa: 10000 })).data.reducedUnsub).toBe(4500);
    }
    expect((await api(input)).data.reducedUnsub).toBe(expected);
    expect(await mcp(input)).toMatchObject({ data: { reducedUnsub: expected } });
  },
);

it("R-064: missing aggregate prompts, not annual exhaustion or legacy cases", async () => {
  const input = {
    ...annual(),
    parentPlusEligibilityBasis: "adverseCreditDenied",
    parentPlusAggregateUsed: null,
  };
  expect(await mcp(input)).toMatchObject({ status: "needs_input" });
  for (const override of [{ awardYear: "2025-26" }, { loanLimitException: true }]) {
    expect((await api({ ...input, ...override })).data.reducedUnsub).toBe(6000);
  }
  expect((await api({ ...input, parentPlusEligibilityBasis: "none" })).data.reducedUnsub).toBe(
    2000,
  );
});

it.each([
  { disbursed: true },
  { paidSub: 0 },
  { paidUnsub: 0 },
  { refundSub: 50 },
  { refundUnsub: 50 },
  { paidGradPlus: 500 },
  { refundGradPlus: 50 },
])("TC-002: prompt for blank history %j", async (history) => {
  const x = annual(6, 12);
  x.viewMode = "disbursement";
  Object.assign(x.terms.term1, history, { actualCredits: null });
  for (const r of [await api(x), await api(x, "v1"), await mcp(x)]) {
    expect(r).toMatchObject({
      status: "needs_input",
      missingInputs: [{ field: "terms.term1.actualCredits" }],
    });
    expect(r.data).toBeUndefined();
  }
});

it.each([
  [6, 0.75, 2625, 1500],
  [0, 0.5, 1750, 1000],
])(
  "TC-002: %i actual hours, locked payment less refunds",
  async (actualCredits, pct, sub, unsub) => {
    const x = annual(6, 12);
    x.viewMode = "disbursement";
    Object.assign(x.terms.term1, { disbursed: true, paidSub: 1100, refundSub: 100, actualCredits });
    const r = (await api(x)).data;
    expect(r).toMatchObject({ sorPctRounded: pct, reducedSub: sub, reducedUnsub: unsub });
    expect(r.termResults[0].finalSub).toBe(1000);
    expect(r.termResults[0].eligible).toBe(actualCredits === 6);
  },
);

it("TC-002: Grad PLUS history alone uses actual hours and preserves the net payment", () => {
  const x = annual();
  Object.assign(x, {
    viewMode: "disbursement",
    gradeLevel: "g6",
    dependency: "independent",
    programLevel: "graduate",
    loanLimitException: true,
    coa: 40000,
    requestedGradPlus: 40000,
  });
  Object.assign(x.terms.term1, { paidGradPlus: 1200, refundGradPlus: 200, actualCredits: 6 });
  const result = calculateSOR(x);
  expect(result.sorPctRounded).toBe(0.75);
  expect(result.termResults[0].finalGradPlus).toBe(1000);
});

it("R-012: confirmed non-SE9W BBAY 3 is not required, not an award estimate", async () => {
  const input = {
    ...annual(6, 6),
    calType: 3,
    calendarCategory: "nonstandardNonSE9W",
    ayType: "BBAY3",
  };
  for (const result of [await api(input), await api(input, "v1"), await mcp(input)]) {
    expect(result).toMatchObject({
      status: "not_required",
      canCalculate: false,
      sorApplicable: false,
    });
    expect(result.data).toBeUndefined();
  }
});

it.each(["v1", "v2"] as const)("R-012: %s no dollars for unresolved calendars", async (version) => {
  const input = { ...annual(6, 6), calType: 3, calendarCategory: "nonstandardNeedsReview" };
  const result = await api(input, version);
  expect(result).toMatchObject({ status: "review_required", canCalculate: false });
  expect(result.data).toBeUndefined();
  expect(await mcp(input)).toMatchObject({ status: "review_required", canCalculate: false });
  const se9w = { ...input, calendarCategory: "nonstandardEqualNineWeeks" };
  expect((await api(se9w, version)).data.sorPctRounded).toBe(0.5);
  for (const bad of [
    { ...se9w, ayType: "BBAY3" },
    { ...input, calendarCategory: "nonstandardNonSE9W" },
    { ...annual(), ayType: "BBAY3" },
  ]) {
    expect((await api(bad, version)).data).toBeUndefined();
    expect((await mcp(bad)).data).toBeUndefined();
  }
});

it.each(["subscription", "clockHour", "nontermCreditHour"])(
  "R-012: no numeric leakage for %s",
  async (calendarCategory) => {
    const input = { ...annual(), calType: 4, calendarCategory };
    expect((await api(input)).data).toBeUndefined();
    expect((await mcp(input)).data).toBeUndefined();
  },
);
import { runCanonicalV2 } from "./phase-b";
import { CalculateV2InputSchema } from "./sor-v2-contract";
import { handleCalculateRequest } from "./api-calculate";

let syntheticCaller = 0;
async function api(input: unknown, version: "v1" | "v2" = "v2") {
  const response = await handleCalculateRequest(
    new Request("https://example.org/calculate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "cf-connecting-ip": `192.0.2.${++syntheticCaller}`,
      },
      body: JSON.stringify(input),
    }),
    version,
  );
  expect(response.status).not.toBe(429);
  expect(response.status).toBeLessThan(500);
  return response.json();
}

it.each([
  "remainingAnnualSub",
  "remainingAggregateSub",
  "remainingAnnualUnsub",
  "remainingAggregateUnsub",
])("R-015/046 %s binds before the percentage", async (field) => {
  const result = await api({ ...annual(6, 6), [field]: 501, ...(field === "remainingAnnualSub" ? { remainingAnnualCombined: 5500 } : {}) });
  expect(result.data[field.endsWith("Unsub") ? "reducedUnsub" : "reducedSub"]).toBe(251);
});

it("R-032 requests bind after SOR and cannot be shifted away", async () => {
  const input = {
    ...annual(6, 6),
    requestedSub: 350.51,
    requestedUnsub: 0,
    preSorCaps: { enabled: true, sub: 1200, unsub: 1000, subReason: "priorAcademicYearBorrowing", totalStillAvailable: 5500 },
    remainingAnnualSub: 900,
    remainingAnnualCombined: 5500,
    remainingAggregateSub: 800,
  };
  const r = runCanonicalV2(CalculateV2InputSchema.parse(input));
  expect(r.data).toMatchObject({
    subBaseline: 800,
    unsubBaseline: 1000,
    reducedSub: 350,
    reducedUnsub: 0,
  });
  expect(await mcp(input)).toMatchObject({
    status: "calculated",
    data: { reducedSub: 350, reducedUnsub: 0 },
  });
  expect((await api(input, "v1")).data).toBeUndefined();
});

it.each([0.49, 0.5, 0.51])("hard caps never round past %f", async (cents) => {
  const preSorCaps = { enabled: true, sub: 498 + cents, unsub: 100 + cents, subReason: "schoolCombined", totalStillAvailable: 600 };
  expect((await api({ ...annual(), preSorCaps })).data).toMatchObject({
    reducedSub: 498,
    reducedUnsub: 100,
  });
});

it("ignored disabled caps, explicit zero, and single-term caps after halving", async () => {
  expect((await api({ ...annual(), preSorCaps: { enabled: false, sub: 0 } })).data.reducedSub).toBe(
    3500,
  );
  expect((await api({ ...annual(), preSorCaps: { enabled: true, sub: 0, subReason: "subsidizedAggregate" } })).data.reducedSub).toBe(
    0,
  );
  expect(
    (
      await api({
        ...annual(12, 9),
        loanPeriodScope: "singleTerm",
        singleTermPaymentPeriod: "term2",
        remainingAnnualSub: 1000,
        remainingAnnualCombined: 2750,
      })
    ).data.reducedSub,
  ).toBe(750);
});

it.each(["remainingAnnualCombined", "remainingAggregateCombined"])(
  "R-046 %s must not be spent twice",
  async (field) => {
    const input = { ...annual(6, 6), [field]: 1000 };
    expect((await api(input)).data).toBeUndefined();
    expect(await mcp(input)).toMatchObject({ canCalculate: false });
    expect((await api({ ...input, annualNeed: 0 })).data).toMatchObject({
      reducedSub: 0,
      reducedUnsub: 500,
    });
    expect((await api({ ...input, [field]: 0 })).data).toMatchObject({
      reducedSub: 0,
      reducedUnsub: 0,
    });
    expect(
      (await api({ ...input, preSorCaps: { enabled: true, sub: 600, unsub: 400, subReason: "schoolCombined", totalStillAvailable: 1000 } })).data,
    ).toMatchObject({ reducedSub: 300, reducedUnsub: 200 });
  },
);

it("R-015 Grad PLUS cap limits the gap before reduction", () => {
  const x = annual(6, 6);
  const run = runCanonicalV2(
    CalculateV2InputSchema.parse({
      ...x,
      gradeLevel: "g6",
      dependency: "independent",
      programLevel: "graduate",
      loanLimitException: true,
      coa: 40000,
      requestedGradPlus: 10000,
      preSorCaps: { enabled: true, gradPlus: 8000 },
    }),
  );
  expect(run.data.reducedGradPlus).toBe(4000);
});

it.each([
  [40000, 17598, 13065],
  [10000, 10000, 10000],
  [15000, 15000, 13065],
  [0, 0, 0],
])(
  "TC-015/016: Grad PLUS request %i caps both results after reduction",
  async (requestedGradPlus, faq, handbook) => {
    const x = annual(6, 6);
    x.terms.term1.ftCredits = x.terms.term2.ftCredits = 9;
    Object.assign(x, {
      gradeLevel: "g6",
      dependency: "independent",
      programLevel: "graduate",
      loanLimitException: true,
      ayFtCredits: 18,
      coa: 40000,
      requestedGradPlus,
    });
    expect(calculateSOR(x).reducedGradPlus).toBe(faq);
    // R-031/032: a binding request can eliminate the dollar disagreement.
    if (faq !== handbook) {
      expect(await mcp(x)).toMatchObject({
        status: "calculated",
        canCalculate: true,
        gradPlusBasisConflict: {
          primary: { basis: "FAQ 19-20", amount: faq },
          alternate: { basis: "Handbook Vol. 8 Ch. 4", amount: handbook },
          status: "Conflict",
        },
      });
    }
  },
);

function annual(fall = 12, spring = 12) {
  const x = defaultInputs();
  x.numStandardTerms = 2;
  x.ayFtCredits = 24;
  x.annualNeed = 5500;
  x.coa = 10000;
  x.otherAid = 0;
  x.distributionModel = "proportional";
  x.terms.term3.enabled = false;
  x.terms.term1.enrolledCredits = fall;
  x.terms.term2.enrolledCredits = spring;
  return x;
}

async function mcp(input: unknown) {
  const { handler } = tool as unknown as {
    handler: (input: unknown) => Promise<{ structuredContent: Record<string, unknown> }>;
  };
  return (await handler(input)).structuredContent;
}

it("TC-010 reports unavailable amounts separately in MCP", async () => {
  const input = annual(12, 3);
  input.gradeLevel = "g2";
  expect(await mcp(input)).toMatchObject({
    data: {
      reducedSub: 2835,
      unavailableSub: 567,
      unavailableUnsub: 252,
      grossTermPayouts: [
        { subsidized: 2268, unsubsidized: 1008 },
        { subsidized: 0, unsubsidized: 0 },
      ],
    },
  });
});

it.each([
  [4, 11, 0, 1617],
  [11, 4, 1617, 0],
  [0, 12, 0, 1750],
  [6, 12, 875, 1750],
])("R-035: %i/%i enrolled hours", (a, b, first, last) => {
  const r = calculateSOR(annual(a, b));
  expect(r.termResults.map((t) => t.finalSub)).toEqual([first, last]);
  expect(r.unavailableSub).toBe(a === 4 || b === 4 ? 588 : 0);
  expect(r.unavailableSub + first + last).toBe(r.reducedSub);
});
