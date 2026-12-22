import { expect, it } from "vitest";
import { defaultInputs } from "./sor";
import { handleCalculateRequest } from "./api-calculate";
import tool from "./mcp/tools/calculate-sor";

let n = 0;
type Result = { status?: string; canCalculate?: boolean; data?: any; contract?: any };
async function api(input: object): Promise<Result> {
  const response = await handleCalculateRequest(new Request("https://example.test/api/public/v2/calculate", {
    method: "POST",
    headers: { "Content-Type": "application/json", "cf-connecting-ip": `10.9.0.${++n}` },
    body: JSON.stringify(input),
  }), "v2");
  return response.json();
}
async function mcp(input: object): Promise<Result> {
  return ((await (tool as any).handler(input)) as any).structuredContent;
}
function base(credits: number[], ft: number) {
  const x = defaultInputs();
  Object.assign(x, { numStandardTerms: 2, ayFtCredits: ft * 2, annualNeed: 100000, coa: 100000, otherAid: 0, requestedGradPlus: 0 });
  (["term1", "term2"] as const).forEach((key, i) =>
    Object.assign(x.terms[key], { enabled: true, ftCredits: ft, enrolledCredits: credits[i] }));
  return x;
}
const graduate = (credits: number[]) => ({
  ...base(credits, 9), programLevel: "graduate", gradeLevel: "g8", dependency: "independent", loanLimitException: false,
});
const senior = () => ({ ...base([12, 12], 12), programLevel: "undergraduate", gradeLevel: "g4", dependency: "independent" });

// Handbook Vol. 8 Ch. 4: equal divides among payment periods where the borrower is otherwise eligible.
it.each([["equal", 14760, 0], ["proportional", 10218, 4542]] as const)(
  "%s split with one term below half time", async (distributionModel, fall, unavailable) => {
    for (const run of [api, mcp]) {
      const { data } = await run({ ...graduate([9, 4]), distributionModel });
      expect(data).toMatchObject({ sorPctRounded: 0.72, reducedUnsub: 14760, unavailableUnsub: unavailable });
      expect(data.termResults.filter((t: any) => t.enabled).map((t: any) => t.finalUnsub)).toEqual([fall, 0]);
    }
  });

it("asks why Subsidized is capped even when an Unsubsidized cap is present", async () => {
  for (const run of [api, mcp]) {
    const held = await run({ ...senior(), preSorCaps: { enabled: true, sub: 0, unsub: 12500 } });
    expect(held).toMatchObject({ status: "review_required", canCalculate: false });
    expect(held.data).toBeUndefined();
    const { data } = await run({ ...senior(), preSorCaps: { enabled: true, sub: 0, unsub: 12500, subReason: "subsidizedAggregate" } });
    expect(data).toMatchObject({ reducedSub: 0, reducedUnsub: 12500 });
  }
});

it("tells the caller to confirm school and prior-borrowing limits", async () => {
  const result = await api({ ...senior(), preSorCaps: { enabled: true, sub: 0, subReason: "priorAcademicYearBorrowing", totalStillAvailable: 7000 } });
  expect(result.data).toMatchObject({ reducedSub: 0, reducedUnsub: 7000 });
  expect(JSON.stringify(result.contract.warnings)).toContain("Confirm with the school");
});

it("applies a combined total to graduate students", async () => {
  for (const run of [api, mcp]) {
    const { data } = await run({ ...graduate([9, 9]), preSorCaps: { enabled: true, totalStillAvailable: 7000 } });
    expect(data).toMatchObject({ reducedUnsub: 7000 });
  }
});

it("uses the capped Unsubsidized amount in both Grad PLUS methods", async () => {
  const { data } = await api({
    ...graduate([6, 6]), loanLimitException: true, coa: 41000, requestedGradPlus: 41000,
    preSorCaps: { enabled: true, unsub: 10000 },
  });
  expect(data.gradPlusBasisConflict).toMatchObject({ primary: { amount: 22981 }, alternate: { amount: 20770 } });
});
