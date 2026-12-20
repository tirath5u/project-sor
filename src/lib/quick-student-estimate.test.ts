import { expect, it } from "vitest";
import { quickStudentEstimate } from "./quick-student-estimate";
import { handleQuickStudentRequest } from "../routes/api/public/v2/student-quick";

const graduate = { level: "graduate", terms: [{ credits: 6 }, { credits: 6 }] };
const ug = { level: "undergraduate", grade: "thirdYearOrHigher", dependency: "dependent", terms: graduate.terms };
const disclaimer = "Estimate for planning. Not an award and not official guidance.";

it("asks for graduate full time before providing any numbers", () => {
  const result = quickStudentEstimate(graduate);
  expect(result).toMatchObject({ status: "needs_input", disclaimer, askNext: [expect.stringContaining("count as full time")] });
  expect(result).not.toHaveProperty("estimate");
});

it("uses 9 as the labeled primary example only after the graduate says they do not know", () => {
  const result = quickStudentEstimate({ ...graduate, graduateFullTimeUnknown: true });
  expect(result).toMatchObject({
    status: "estimated", primaryIsIllustrative: true,
    estimate: { fullTimeYearCredits: 18, sorPercent: 0.67, reducedSub: 0, reducedUnsub: 13735, reducedGradPlus: 0 },
    examples: [
      { fullTimeCreditsPerTerm: 6, estimate: { sorPercent: 1, reducedUnsub: 20500 }, assumptions: expect.arrayContaining([{ fact: "fullTimeCreditsPerTerm", value: 6, explanation: expect.any(String), ifWrong: expect.any(String) }]) },
      { fullTimeCreditsPerTerm: 9, estimate: { sorPercent: 0.67, reducedUnsub: 13735 } },
      { fullTimeCreditsPerTerm: 12, estimate: { sorPercent: 0.5, reducedUnsub: 10250 } },
    ],
  });
});

it("shows defaults beside the estimate and explains what would change", () => {
  const result = quickStudentEstimate(ug);
  expect(result).toMatchObject({
    status: "estimated",
    assumptions: expect.arrayContaining(
      Object.entries({ calendar: "2 standard semesters, no summer", fullTimeCreditsPerTerm: 12,
        costOfAttendance: "not limiting", otherAid: 0, financialNeed: "not limiting",
        interimException: false, distribution: "proportional", amountsAlreadyPaid: 0,
      }).map(([fact, value]) => ({ fact, value, explanation: expect.any(String), ifWrong: expect.any(String) })),
    ),
  });
  expect(result.askNext).toHaveLength(2);
});

it("uses the stated term thresholds, financial ceilings and school choice rather than defaults", () => {
  const result = quickStudentEstimate({
    ...ug, terms: [{ credits: 6, fullTimeCredits: 12 }, { credits: 6, fullTimeCredits: 15 }],
    costOfAttendance: 5000, otherAid: 1000, financialNeed: 3000,
    distribution: "equal", interimException: false,
  });
  expect(result).toMatchObject({
    status: "estimated", estimate: { fullTimeYearCredits: 27, sorPercent: 0.44, reducedSub: 1320, reducedUnsub: 440 },
    assumptions: expect.not.arrayContaining([
      expect.objectContaining({ fact: "financialNeed" }),
    ]),
  });
});

it("keeps ordinary need shifting in the initial base without refilling a reduced school budget", () => {
  expect(quickStudentEstimate({ ...ug, financialNeed: 3000 })).toMatchObject({
    estimate: { reducedSub: 1500, reducedUnsub: 2250, grossAnnualTotal: 3750 },
  });
  expect(quickStudentEstimate({ ...ug, financialNeed: 3000, costOfAttendance: 1000 })).toMatchObject({
    estimate: { reducedSub: 500, reducedUnsub: 0, grossAnnualTotal: 500 },
  });
});

it("does not infer a Grad PLUS budget or a confirmed exception", () => {
  expect(quickStudentEstimate({ ...graduate, fullTimeCreditsPerTerm: 9, requestedGradPlus: 10000 })).toMatchObject({
    estimate: { reducedGradPlus: 0 }, assumptions: expect.arrayContaining([expect.objectContaining({ fact: "interimException", value: false })]),
  });
  expect(quickStudentEstimate({ ...graduate, fullTimeCreditsPerTerm: 9, requestedGradPlus: 10000, interimException: true })).toMatchObject({
    status: "needs_input", askNext: [expect.stringContaining("cost of attendance")],
  });
});

it("calls the same estimator from REST and rejects identifiers without echo", async () => {
  const post = (body: unknown) => handleQuickStudentRequest(new Request("https://example.test/api/public/v2/student-quick", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  }));
  const input = { ...graduate, fullTimeCreditsPerTerm: 9 };
  const ok = await post(input);
  expect(ok.status).toBe(200);
  expect(await ok.json()).toEqual(JSON.parse(JSON.stringify(quickStudentEstimate(input))));
  const bad = await post({ ...input, terms: [{ credits: 6, studentName: "private-value" }] });
  expect(bad.status).toBe(422);
  expect(await bad.text()).not.toContain("private-value");
});
