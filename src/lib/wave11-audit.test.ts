import { expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ResultsPanel } from "@/components/sor/ResultsPanel";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CHANGES } from "@/data/changes";
import { Route as v1Route } from "@/routes/api/public/v1/openapi[.]json";
import { spec } from "@/routes/api/public/v2/openapi[.]json";
import { calculateSOR, defaultInputs } from "./sor";
import { handleCalculateRequest } from "./api-calculate";
import { PARITY_FIXTURES } from "./sor.fixtures";
import { POLICY_SNAPSHOT_DATE } from "./sor.version";
import calculator from "./mcp/tools/calculate-sor";
import advanced from "./mcp/tools/advanced-student-estimate";
import compare from "./mcp/tools/compare-sor";

function graduate(request = 40000) {
  const x = defaultInputs();
  Object.assign(x, {
    gradeLevel: "g6",
    dependency: "independent",
    programLevel: "graduate",
    numStandardTerms: 2,
    loanLimitException: true,
    ayFtCredits: 18,
    coa: 40000,
    otherAid: 0,
    requestedGradPlus: request,
  });
  x.terms.term3.enabled = false;
  for (const t of [x.terms.term1, x.terms.term2])
    Object.assign(t, { ftCredits: 9, enrolledCredits: 6 });
  return x;
}

async function call(input: unknown, tool: unknown = calculator) {
  const handler = (
    tool as { handler: (input: unknown) => Promise<{ structuredContent: Record<string, unknown> }> }
  ).handler;
  return (await handler(input)).structuredContent;
}

async function rest(input: unknown, version: "v1" | "v2") {
  const response = await handleCalculateRequest(
    new Request("https://example.org/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
    version,
  );
  expect(response.status).toBe(200);
  return response.json();
}

function panel(x: ReturnType<typeof defaultInputs>) {
  const children = createElement(ResultsPanel, { results: calculateSOR(x), inputs: x });
  return renderToStaticMarkup(createElement(TooltipProvider, { children }));
}

it("1. R-032 equal final amounts suppress the conflict without hiding loan amounts", async () => {
  const x = graduate(10000);
  expect(calculateSOR(x).gradPlusBasisConflict).toBeUndefined();
  expect(calculateSOR(x).warnings.join(" ")).not.toContain("basis conflict");
  expect(await call(x)).toMatchObject({
    data: { reducedSub: 0, reducedUnsub: 13735, reducedGradPlus: 10000 },
  });
  expect(panel(x)).not.toContain("Handbook Vol. 8 Ch. 4");
});

const estimates = {
  reducedSub: 0,
  reducedUnsub: 13735,
  reducedGradPlus: 17598,
  gradPlusBasisConflict: {
    primary: { basis: "FAQ 19-20", amount: 17598 },
    alternate: { basis: "Handbook Vol. 8 Ch. 4", amount: 13065 },
  },
};
it.each(["plan", "disbursement"] as const)(
  "2. %s MCP shows both bases and unaffected amounts",
  async (viewMode) => {
    const x = { ...graduate(), viewMode };
    for (const detailLevel of ["compact", "detailed"]) {
      expect(await call({ ...x, detailLevel })).toMatchObject({
        status: "calculated",
        canCalculate: true,
        data: estimates,
        contract: { authoritative: false, termAllocationRequiresSchoolReview:true,
          warnings: expect.arrayContaining([expect.objectContaining({id:"GRAD_PLUS_BASIS_CONFLICT"})]) },
      });
    }
  },
);
it.each(["v1", "v2"] as const)("2. %s conflict is not authoritative", async (version) => {
  expect(await rest(graduate(), version)).toMatchObject({
    data: estimates,
    contract: { calculationStatus: "review_required", authoritative: false },
  });
});
it("2. single-term, student and comparison MCP preserve review estimates", async () => {
  const x = graduate();
  expect(
    await call({ ...x, loanPeriodScope: "singleTerm", singleTermPaymentPeriod: "term1" }),
  ).toMatchObject({
    status: "calculated",
    data: { reducedUnsub: 6868, gradPlusBasisConflict: { status: "Conflict" } },
  });
  expect(await call({ input: x, resultDetail: "summary" }, advanced)).toMatchObject({
    status: "calculated",
    canCalculate: true,
    data: estimates,
    contract: {authoritative:false, termAllocationRequiresSchoolReview:true},
  });
  expect(await call({ left: x, right: graduate(10000) }, compare)).toMatchObject({
    status: "compared",
    left: { status:"calculated",data: estimates,authoritative:false },
    right: { status:"calculated",authoritative:true },
  });
});
it("2. staff shows FAQ first, then Handbook", () => {
  expect(panel(graduate())).toMatch(/FAQ 19-20.*17,598.*Handbook Vol. 8 Ch. 4.*13,065/s);
});
it("3. staff accounts for unavailable shares separately from unallocated dollars", () => {
  const x = defaultInputs();
  Object.assign(x, {
    numStandardTerms: 2,
    ayFtCredits: 24,
    gradeLevel: "g2",
    distributionModel: "proportional",
  });
  x.terms.term3.enabled = false;
  x.terms.term2.enrolledCredits = 3;
  const html = panel(x);
  expect(html).toMatch(/Unavailable.*Sub.*567.*Unsub.*252.*Vol. 8 Ch. 4/s);
  expect(html).not.toContain("Under by");
  const g = graduate();
  g.distributionModel = "proportional";
  g.terms.term2.enrolledCredits = 3;
  expect(panel(g)).toContain("Unavailable Grad PLUS");
  x.distributionModel = "equal";
  expect(calculateSOR(x).termResults[0].finalSub).toBe(2835);
  expect(panel(x)).not.toContain("Unavailable Sub");
});
it("4. R-035 locks the December override of the May example", () => {
  expect(
    PARITY_FIXTURES.find((f) => f.id === "fixture-dept-3-15-full-year")?.expected,
  ).toMatchObject({
    terms: { term1: { finalSub: 0 }, term2: { finalSub: 2188 } },
    unavailableSub: 437,
  });
});
it("5. both published schemas describe unavailable amounts and the conflict", async () => {
  const get = (
    v1Route.options as unknown as { server: { handlers: { GET: () => Promise<Response> } } }
  ).server.handlers.GET;
  const one = await (await get()).json();
  for (const schema of [
    one.components.schemas.SORResultsStable,
    spec.components.schemas.CalculateResponse.properties.data,
  ]) {
    for (const field of ["unavailableSub", "unavailableUnsub", "unavailableGradPlus"]) {
      expect(schema.required).toContain(field);
      expect(schema.properties[field].type).toBe("number");
    }
    expect(schema.properties.gradPlusBasisConflict.required).toEqual(
      expect.arrayContaining(["primary", "alternate", "status"]),
    );
  }
});
it("6. calendar changes are disclosed and MCP asks for classification", async () => {
  expect(CHANGES.find((c) => c.id === "wave-1-1-calendar")?.summary).toMatch(
    /nonstandard.*nonterm.*clock.hour.*subscription/i,
  );
});
it("6. unresolved calendar asks a follow-up without dollars", async () => {
  const x = { ...graduate(), calType: 3, calendarCategory: "nonstandardNeedsReview" };
  for (const r of [
    await call(x),
    await call({ input: x }, advanced),
    await call({ left: x, right: graduate() }, compare),
  ]) {
    expect(r.nextQuestions).toEqual([expect.stringMatching(/calendar.*\?/i)]);
    expect(r.data).toBeUndefined();
  }
});
it.each(["nontermCreditHour", "clockHour", "subscription"])(
  "7. %s uses the correct no-dollar status",
  async (calendarCategory) => {
    const x = { ...graduate(), calType: 4, calendarCategory };
    for (const r of [await call(x), await rest(x, "v1"), await rest(x, "v2")]) {
      expect(r.status).toBe(calendarCategory === "subscription" ? "blocked" : "not_required");
      expect(r.data).toBeUndefined();
      if (calendarCategory === "subscription") expect(r.nextQuestions).toBeDefined();
      else expect(r.sorApplicable).toBe(false);
    }
  },
);
it("8. snapshot reflects the dated Handbook, not the review date", () => {
  expect(POLICY_SNAPSHOT_DATE).toBe("2026-12-10");
});
