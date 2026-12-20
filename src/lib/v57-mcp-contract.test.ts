import { describe, expect, it } from "vitest";
import calculateSorTool from "./mcp/tools/calculate-sor";
import advancedStudentTool from "./mcp/tools/advanced-student-estimate";
import compareSorTool from "./mcp/tools/compare-sor";
import { defaultInputs } from "./sor";
import { conferenceScenarios } from "./sor-conference-scenarios";

function graduate(fall: number, spring: number) {
  const example = conferenceScenarios.find(({ id }) => id === "conf-2026-gradplus-request")!;
  const input = structuredClone(example.input);
  input.requestedGradPlus = 0;
  input.distributionModel = "proportional";
  input.terms.term1.enrolledCredits = fall;
  input.terms.term2.enrolledCredits = spring;
  return input;
}

async function call(
  input: unknown,
  tool: unknown = calculateSorTool,
): Promise<Record<string, unknown>> {
  const handler = (
    tool as unknown as {
      handler: (value: unknown) => Promise<{ structuredContent: Record<string, unknown> }>;
    }
  ).handler;
  const result = await handler(input);
  return result.structuredContent;
}

describe("V57 MCP calculation contract", () => {
  it("labels calculated gross term payouts separately from zero paid history", async () => {
    const input = defaultInputs();
    input.numStandardTerms = 2;
    input.ayFtCredits = 24;
    input.terms.term3.enabled = false;
    input.terms.term1.enrolledCredits = 6;
    input.terms.term2.enrolledCredits = 6;
    input.annualNeed = 5500;
    input.coa = 10000;
    input.otherAid = 0;
    const result = await call(input);
    const data = result.data as Record<string, unknown>;
    expect(result.status).toBe("calculated");
    expect(data.grossTermPayouts).toEqual([
      { key: "term1", label: "Fall", subsidized: 875, unsubsidized: 500, gradPlus: 0 },
      { key: "term2", label: "Spring", subsidized: 875, unsubsidized: 500, gradPlus: 0 },
    ]);
    expect((data.termResults as Array<{ paidSub: number; paidUnsub: number }>)[0]).toMatchObject({
      paidSub: 0,
      paidUnsub: 0,
    });
    const detailed = await call({ ...input, detailLevel: "detailed" });
    expect((detailed.data as Record<string, unknown>).grossTermPayouts).toEqual(
      data.grossTermPayouts,
    );
  });

  it("asks which term a one-term loan covers without redefining the academic year", async () => {
    const input = defaultInputs();
    input.numStandardTerms = 2;
    input.terms.term3.enabled = false;
    input.loanPeriodScope = "singleTerm";
    const result = await call(input);
    expect(result.status).toBe("needs_input");
    expect(result.canCalculate).toBe(false);
    expect((result.missingInputs as Array<{ field: string }>).map((item) => item.field)).toContain(
      "singleTermPaymentPeriod",
    );
  });

  it("matches the selected spring-only half-annual result", async () => {
    const input = defaultInputs();
    input.numStandardTerms = 2;
    input.terms.term3.enabled = false;
    input.loanPeriodScope = "singleTerm";
    input.singleTermPaymentPeriod = "term2";
    input.terms.term2.enrolledCredits = 9;
    const result = await call(input);
    const data = result.data as Record<string, unknown>;
    expect(result.status).toBe("calculated");
    expect(data.sorPctRounded).toBe(0.75);
    expect(data.reducedSub).toBe(1313);
    expect((data.termResults as Array<{ key: string }>).map((item) => item.key)).toEqual(["term2"]);
  });

  it("asks for the Parent PLUS aggregate instead of awarding an unverified uplift", async () => {
    const input = defaultInputs();
    input.parentPlusDenied = true;
    const result = await call(input);
    expect(result.status).toBe("needs_input");
    expect((result.missingInputs as Array<{ field: string }>).map((item) => item.field)).toContain(
      "parentPlusAggregateUsed",
    );
  });

  it("blocks an unresolved subscription calendar from an authoritative result", async () => {
    const input = defaultInputs();
    input.calType = 4;
    input.calendarCategory = "subscription";
    const result = await call(input);
    expect(result.status).toBe("blocked");
    expect(result.canCalculate).toBe(false);
    expect(result.data).toBeUndefined();
  });

  it("returns the annual result and both residual placements for two payable terms", async () => {
    const input = defaultInputs();
    input.numStandardTerms = 2;
    input.ayFtCredits = 24;
    input.terms.term3.enabled = false;
    input.terms.term1.enrolledCredits = 8;
    const result = await call(input);
    expect(result).toMatchObject({
      status: "calculated",
      canCalculate: true,
      data: { reducedSub: 2905 },
      contract: { authoritative: true, termAllocationRequiresSchoolReview: true },
    });
    expect(result.termSplitOptions).toMatchObject([{ loanType: "subsidized", annualAmount: 2905 }]);
  });

  it("T-13 returns 67%, $13,735 Unsub, and both one-dollar placements", async () => {
    const result = await call(graduate(6, 6));
    expect(result).toMatchObject({
      status: "calculated",
      canCalculate: true,
      data: {
        sorPctRounded: 0.67,
        reducedUnsub: 13735,
        unavailableUnsub: 0,
        grossTermPayouts: [
          { key: "term1", unsubsidized: 6868 },
          { key: "term2", unsubsidized: 6867 },
        ],
      },
      contract: {
        authoritative: true,
        termAllocationRequiresSchoolReview: true,
        warnings: expect.arrayContaining([
          expect.objectContaining({ id: "TERM_SPLIT_RESIDUAL_DOLLAR" }),
        ]),
      },
      termSplitOptions: [
        {
          loanType: "unsubsidized",
          annualAmount: 13735,
          placements: [
            { term1: 6868, term2: 6867 },
            { term1: 6867, term2: 6868 },
          ],
        },
      ],
    });
  });

  it.each([undefined, "dependent"])(
    "uses graduate independence and 18 derived full-time credits with dependency %s",
    async (dependency) => {
      const input = graduate(6, 6);
      const result = await call({
        ...input,
        dependency,
        ayFtCredits: undefined,
        detailLevel: "detailed",
      });
      expect(result).toMatchObject({
        status: "calculated",
        data: {
          ftSumAll: 18,
          sorPctRounded: 0.67,
          reducedSub: 0,
          reducedUnsub: 13735,
          reducedGradPlus: 0,
          unavailableUnsub: 0,
          grossTermPayouts: [
            { key: "term1", unsubsidized: 6868 },
            { key: "term2", unsubsidized: 6867 },
          ],
        },
        contract: {
          termAllocationRequiresSchoolReview: true,
          warnings: expect.arrayContaining([
            expect.objectContaining({ id: "TERM_SPLIT_RESIDUAL_DOLLAR" }),
          ]),
        },
        termSplitOptions: [
          { placements: [{ term1: 6868, term2: 6867 }, { term1: 6867, term2: 6868 }] },
        ],
      });
      expect(result.data).toEqual((await call({ ...input, detailLevel: "detailed" })).data);
    },
  );

  it("does not ask graduates for dependency when other facts still need input", async () => {
    const result = await call({ programLevel: "graduate" });
    expect(result.status).toBe("needs_input");
    expect(result.data).toBeUndefined();
    const fields = (result.missingInputs as Array<{ field: string }>).map(({ field }) => field);
    expect(fields).not.toContain("dependency");
    expect(fields).toEqual(expect.arrayContaining(["coa", "gradeLevel", "terms"]));
  });

  it("still asks an undergraduate for dependency even when the AY total is derivable", async () => {
    const result = await call({ ...defaultInputs(), dependency: undefined, ayFtCredits: undefined });
    expect(result.status).toBe("needs_input");
    expect(result.missingInputs).toMatchObject([{ field: "dependency" }]);
  });

  it("includes enabled optional terms, but excludes inactive supplied terms from the derived total", async () => {
    const input = graduate(6, 6);
    input.includeSummer1 = true;
    Object.assign(input.terms.summer1, { enabled: true, ftCredits: 6, enrolledCredits: 6 });
    const result = await call({ ...input, ayFtCredits: undefined, detailLevel: "detailed" });
    expect(result).toMatchObject({
      status: "calculated",
      data: { ftSumAll: 24, sorPctRounded: 0.75 },
    });
  });

  it("does not derive an AY total from missing or zero full-time credit values", async () => {
    const input = graduate(6, 6);
    input.includeSummer1 = true;
    for (const ftCredits of [undefined, 0]) {
      const result = await call({
        ...input,
        ayFtCredits: undefined,
        terms: { ...input.terms, summer1: { enabled: true, enrolledCredits: 0, ftCredits } },
      });
      expect(result.status).toBe("needs_input");
      expect(result.data).toBeUndefined();
      expect(result.missingInputs).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: "ayFtCredits" })]),
      );
    }
  });

  it("keeps an explicit year denominator and a positive school override", async () => {
    const input = graduate(6, 6);
    const explicit = await call({ ...input, ayFtCredits: 24, detailLevel: "detailed" });
    expect(explicit).toMatchObject({
      status: "calculated",
      data: { ftSumAll: 24, sorPctRounded: 0.5, reducedUnsub: 10250 },
    });
    const override = await call({
      ...input,
      ayFtCredits: undefined,
      ayDenominatorOverride: 24,
      detailLevel: "detailed",
    });
    expect(override).toMatchObject({
      status: "calculated",
      data: { ftSumAll: 24, sorPctRounded: 0.5, reducedUnsub: 10250 },
    });
  });

  it("T-14 preserves the half-time exclusion and unavailable amount", async () => {
    const result = await call(graduate(9, 4));
    expect(result).toMatchObject({
      status: "calculated",
      canCalculate: true,
      data: {
        sorPctRounded: 0.72,
        reducedUnsub: 14760,
        unavailableUnsub: 4542,
        grossTermPayouts: [
          { key: "term1", unsubsidized: 10218 },
          { key: "term2", unsubsidized: 0 },
        ],
      },
      contract: { termAllocationRequiresSchoolReview: false },
    });
    expect(result.termSplitOptions).toBeUndefined();
  });

  it("does not offer a move that exceeds the smaller term's cap", async () => {
    const input = graduate(6, 6);
    input.terms.term2.coaCapUnsub = 6867;
    const result = await call(input);
    expect(result.status).toBe("calculated");
    expect(result.data).toMatchObject({
      reducedUnsub: 13735,
      grossTermPayouts: [{ unsubsidized: 6868 }, { unsubsidized: 6867 }],
    });
    expect(result.termSplitOptions).toBeUndefined();
  });

  it("asks for review when single-term history is supplied", async () => {
    const input = defaultInputs();
    input.loanPeriodScope = "singleTerm";
    input.singleTermPaymentPeriod = "term2";
    input.terms.term1.paidSub = 100;
    const result = await call(input);
    expect(result.status).toBe("review_required");
    expect(result.data).toEqual({
      sorPctRounded: 1,
      reducedSub: 1750,
      reducedUnsub: 1000,
      reducedGradPlus: 0,
    });
  });

  it("does not echo the caller's full input while asking for missing facts", async () => {
    const input = { ...defaultInputs(), coa: undefined };
    const result = await call(input);
    expect(result.status).toBe("needs_input");
    expect(result.normalizedInputState).toBeUndefined();
  });

  it("rejects identifying fields before returning a calculation", async () => {
    const result = await call({
      ...defaultInputs(),
      studentId: "fictional-id",
      studentName: "Fictional Student",
    });
    expect(result.status).toBe("needs_input");
    expect(result.canCalculate).toBe(false);
    expect(result.data).toBeUndefined();
    expect(JSON.stringify(result)).not.toContain("fictional-id");
    expect(JSON.stringify(result)).not.toContain("Fictional Student");
  });

  it("rejects an explicit zero AY denominator", async () => {
    const result = await call({ ...defaultInputs(), ayFtCredits: 0 });
    expect(result.status).toBe("needs_input");
    expect(result.canCalculate).toBe(false);
    expect(result.data).toBeUndefined();
  });

  it("does not echo a caller-provided free-text term label", async () => {
    const input = defaultInputs();
    input.terms.term1.label = "private student label";
    const result = await call({ ...input, detailLevel: "detailed" });
    expect(result.status).toBe("calculated");
    expect(JSON.stringify(result)).not.toContain("private student label");
  });

  it("preserves the preview and residual options in the advanced student tool", async () => {
    const input = defaultInputs();
    input.numStandardTerms = 2;
    input.ayFtCredits = 24;
    input.terms.term3.enabled = false;
    input.terms.term1.enrolledCredits = 8;
    const result = await call({ input, resultDetail: "summary" }, advancedStudentTool);
    expect(result).toMatchObject({
      status: "calculated",
      canCalculate: true,
      estimate: { estimatedAnnualSub: 2905 },
      data: { reducedSub: 2905 },
      termSplitOptions: [{ loanType: "subsidized", annualAmount: 2905 }],
    });
  });

  it("compares the modeled payouts and keeps residual options on the affected side", async () => {
    const left = defaultInputs();
    left.numStandardTerms = 2;
    left.ayFtCredits = 24;
    left.terms.term3.enabled = false;
    left.terms.term1.enrolledCredits = 8;
    const result = await call({ left, right: defaultInputs() }, compareSorTool);
    expect(result).toMatchObject({
      status: "compared",
      canCalculate: true,
      left: {
        status: "calculated",
        data: { reducedSub: 2905 },
        termSplitOptions: [{ loanType: "subsidized", annualAmount: 2905 }],
      },
      right: { status: "calculated" },
    });
    expect(result.comparison).toBeDefined();
  });

  it("asks for credits in a selected optional payment period", async () => {
    const input = defaultInputs();
    input.includeSummer1 = true;
    input.terms.summer1.enabled = true;
    input.loanPeriodScope = "singleTerm";
    input.singleTermPaymentPeriod = "summer1";
    const request = { ...input, terms: { ...input.terms, summer1: { enabled: true } } };
    const result = await call(request);
    expect(result.status).toBe("needs_input");
    expect((result.missingInputs as Array<{ field: string }>).map((item) => item.field)).toEqual(
      expect.arrayContaining(["terms.summer1.ftCredits", "terms.summer1.enrolledCredits"]),
    );
  });
});
