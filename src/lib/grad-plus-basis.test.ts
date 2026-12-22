import { expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ResultsPanel } from "@/components/sor/ResultsPanel";
import { TooltipProvider } from "@/components/ui/tooltip";
import { handleCalculateRequest } from "./api-calculate";
import compare from "./mcp/tools/compare-sor";
import tool from "./mcp/tools/calculate-sor";
import { calculateSOR, defaultInputs, type SORInputs } from "./sor";

function graduate(
  coa: number,
  credits: [number, number],
  split: "equal" | "proportional",
  request: number,
  basis?: "faq" | "handbook",
) {
  const x = defaultInputs();
  Object.assign(x, {
    gradeLevel: "g8",
    dependency: "independent",
    programLevel: "graduate",
    loanLimitException: true,
    numStandardTerms: 2,
    ayFtCredits: 18,
    annualNeed: 0,
    coa,
    otherAid: 0,
    requestedGradPlus: request,
    distributionModel: split,
    ...(basis ? { gradPlusBasis: basis } : {}),
  });
  x.terms.term3.enabled = false;
  [x.terms.term1, x.terms.term2].forEach((t, i) =>
    Object.assign(t, { ftCredits: 9, enrolledCredits: credits[i] }),
  );
  return x;
}
let n = 0;
async function rest(input: object, version: "v1" | "v2" = "v2"): Promise<any> {
  const r = await handleCalculateRequest(
    new Request(`https://example.test/api/public/${version}/calculate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "cf-connecting-ip": `10.8.0.${++n}` },
      body: JSON.stringify(input),
    }),
    version,
  );
  return { httpStatus: r.status, ...(await r.json()) };
}
const call = async (t: any, input: object) => (await t.handler(input)).structuredContent;
const panel = (input: SORInputs) =>
  renderToStaticMarkup(
    createElement(
      TooltipProvider,
      null,
      createElement(ResultsPanel, {
        results: calculateSOR(input),
        distributionModel: input.distributionModel,
      } as any),
    ),
  );

// Annual amounts read from desktop Excel, workbook V59.2, by switching cell B101. Not produced by this engine.
const WORKBOOK = [
  [48000, [9, 6], "proportional", 48000, 25718, 22825],
  [40000, [6, 6], "equal", 40000, 17598, 13065],
  [40000, [6, 6], "equal", 10000, 10000, 10000],
  [48000, [9, 9], "equal", 48000, 27500, 27500],
  [20500, [6, 6], "equal", 20500, 4533, 0],
  [48000, [9, 4], "proportional", 48000, 23933, 19800],
] as const;

it.each(WORKBOOK)(
  "COA %d, credits %j, %s, request %d matches the workbook on both methods",
  async (coa, credits, split, request, faq, handbook) => {
    for (const [basis, used, other] of [
      ["faq", faq, handbook],
      ["handbook", handbook, faq],
    ] as const) {
      const input = graduate(coa, [...credits], split, request, basis);
      for (const { data } of [await rest(input), await call(tool, input)]) {
        expect(data.reducedGradPlus).toBe(used);
        if (used === other) expect(data.gradPlusBasisConflict).toBeUndefined();
        else
          expect(data.gradPlusBasisConflict).toMatchObject({
            primary: { amount: used },
            alternate: { amount: other },
            status: "Conflict",
          });
      }
      const r = calculateSOR(input);
      expect(r.totalFinalGradPlus + r.unavailableGradPlus).toBe(used);
    }
  },
);

it("uses the FAQ method when nothing is chosen", () => {
  const faq = calculateSOR(graduate(48000, [9, 6], "proportional", 48000, "faq"));
  expect(calculateSOR(graduate(48000, [9, 6], "proportional", 48000))).toEqual(faq);
});

it("keeps the review status and names the method in use", async () => {
  const input = graduate(48000, [9, 6], "proportional", 48000, "handbook");
  const api = await rest(input);
  expect(api.contract).toMatchObject({
    calculationStatus: "review_required",
    authoritative: false,
  });
  expect(api.data.warnings.join(" ")).toContain("the Handbook method is in use");
  const mcp = await call(tool, input);
  expect(mcp.contract.authoritative).toBe(false);
  expect(JSON.stringify(mcp.contract.warnings)).toContain("The Handbook estimate was selected");
  expect((await rest(input, "v1")).data.reducedGradPlus).toBe(22825);
});

it("leaves Sub and Unsub alone and ignores the choice when nothing is reduced or the year is 2025-26", () => {
  const input = graduate(48000, [9, 6], "proportional", 48000, "handbook");
  expect(calculateSOR(input).reducedUnsub).toBe(17015);
  const pick = (
    basis: "faq" | "handbook",
    awardYear: "2025-26" | "2026-27",
    credits: [number, number],
  ) =>
    calculateSOR({ ...graduate(48000, credits, "equal", 48000, basis), awardYear }).reducedGradPlus;
  expect(pick("handbook", "2025-26", [9, 6])).toBe(pick("faq", "2025-26", [9, 6]));
  expect(pick("handbook", "2026-27", [9, 9])).toBe(pick("faq", "2026-27", [9, 9]));
});

it("compares the two methods side by side", async () => {
  const out = await call(compare, {
    left: graduate(48000, [9, 6], "proportional", 48000, "faq"),
    right: graduate(48000, [9, 6], "proportional", 48000, "handbook"),
  });
  expect([out.left.data.reducedGradPlus, out.right.data.reducedGradPlus]).toEqual([25718, 22825]);
});

it("shows the chosen method first, even when it allows $0", () => {
  expect(panel(graduate(40000, [6, 6], "equal", 40000, "handbook"))).toMatch(
    /use the Handbook estimate.*Handbook Vol. 8 Ch. 4.*13,065.*FAQ 19-20.*17,598/s,
  );
  expect(panel(graduate(20500, [6, 6], "equal", 20500, "handbook"))).toMatch(
    /Handbook Vol. 8 Ch. 4.*FAQ 19-20.*4,533/s,
  );
});

it("rejects an unknown method", async () => {
  expect(
    (await rest({ ...graduate(40000, [6, 6], "equal", 40000), gradPlusBasis: "both" })).httpStatus,
  ).toBe(422);
});
