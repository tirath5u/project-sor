import { expect, it } from "vitest";
import tool from "./mcp/tools/quick-student-estimate";

const term = (credits: number) => ({ credits });
const ug = (fall: number, spring: number) => ({
  level: "undergraduate", grade: "thirdYearOrHigher", dependency: "dependent",
  terms: [term(fall), term(spring)],
});
const grad = (fall: number, spring: number, fullTimeCreditsPerTerm = 9) => ({
  level: "graduate", terms: [term(fall), term(spring)], fullTimeCreditsPerTerm,
});

// The source flags 46 prompts as numeric. A dollar amount, date, or course count
// is not enough to infer enrollment, packaging, or exception eligibility.
// Missing personal facts are supplied only in the separately labeled example.
const estimates = [
  [2, ug(6, 6), 0.50, 3750],
  [3, ug(7, 7), 0.58, 4350],
  [5, ug(6, 6), 0.50, 3750],
  [6, { ...ug(6, 6), dependency: "independent" }, 0.50, 6250],
  [7, ug(7, 7), 0.58, 4350],
  [8, ug(9, 9), 0.75, 5625],
  [11, ug(6, 12), 0.75, 5625],
  [12, grad(6, 6), 0.67, 13735],
  [16, ug(11, 12), 0.96, 7200],
  [18, ug(8, 12), 0.83, 6225],
  [19, grad(6, 6, 6), 1, 20500],
  [20, grad(3, 3, 6), 0.50, 10250],
  [22, { ...grad(6, 6), summer: term(6) }, 0.67, 13735],
  [23, grad(9, 4), 0.72, 14760],
  [24, grad(9, 3), 0.67, 13735],
  [29, grad(6, 6), 0.67, 13735],
  [33, grad(6, 9), 0.83, 17015],
  [34, ug(7, 12), 0.79, 5925],
  [42, grad(6, 6), 0.67, 13735],
  [43, grad(3, 3, 6), 0.50, 10250],
  [44, grad(3, 3, 6), 0.50, 10250],
  [61, { ...grad(6, 0, 6), singleTermPaymentPeriod: "term1" }, 1, 10250],
  [64, grad(7, 7), 0.78, 15990],
  [65, { ...grad(0, 0, 12), summer: term(9), singleTermPaymentPeriod: "summer1" }, 0.75, 7688],
  [66, grad(9, 9), 1, 20500],
  [68, grad(6, 6), 0.67, 13735],
] as const;
const followUps = [
  [4, { level: "undergraduate" }, ug(12, 12), 1, 7500],
  [13, { level: "graduate" }, grad(6, 6), 0.67, 13735],
  [15, { level: "undergraduate" }, { ...ug(12, 12), summer: term(3) }, 0.75, 5625],
  [74, {}, ug(7, 12), 0.79, 5925],
] as const;
const review = [
  [14, "withdrawalOrTransfer", ug(6, 14), 0.83, 6225],
  [21, "remainingPeriodProration", ug(7, 12), 0.79, 5925],
  [25, "enrollmentDefinition", { ...grad(1, 0, 1), singleTermPaymentPeriod: "term1" }, 1, 10250],
  [26, "enrollmentDefinition", grad(6, 6, 6), 1, 20500],
  [28, "enrollmentDefinition", ug(9, 12), 0.88, 6600],
  [31, "paidHistory", grad(6, 9), 0.83, 17015],
  [36, "paidHistory", ug(10, 12), 0.92, 6900],
  [38, "withdrawalOrTransfer", ug(0, 12), 0.50, 3750],
  [41, "remainingPeriodProration", ug(6, 12), 0.75, 5625],
  [45, "enrollmentDefinition", { ...grad(6, 9), costOfAttendance: 13000 }, 0.83, 10790],
  [48, "exceptionOrAggregate", { ...grad(6, 6), grade: "professional" }, 0.67, 33500],
  [49, "exceptionOrAggregate", grad(6, 6), 0.67, 13735],
  [56, "exceptionOrAggregate", grad(6, 6), 0.67, 13735],
  [59, "exceptionOrAggregate", grad(9, 9), 1, 20500],
  [62, "paidHistory", grad(6, 6), 0.67, 13735],
  [69, "enrollmentDefinition", ug(9, 12), 0.88, 6600],
] as const;

async function call(input: unknown) {
  const { handler } = tool as unknown as {
    handler: (input: unknown) => Promise<{ structuredContent: Record<string, unknown> }>;
  };
  return (await handler(input)).structuredContent;
}

it("covers exactly the numeric source inventory without treating every amount as a loan input", () => {
  const ids = [...estimates, ...followUps, ...review].map(([id]) => id).sort((a, b) => a - b);
  expect(ids).toEqual([
    2, 3, 4, 5, 6, 7, 8, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22, 23, 24, 25, 26,
    28, 29, 31, 33, 34, 36, 38, 41, 42, 43, 44, 45, 48, 49, 56, 59, 61, 62, 64, 65,
    66, 68, 69, 74,
  ]);
});

it.each(estimates)("Q%s: calculates the supported or explicitly supplied planning scenario", async (_, input, percentage, gross) => {
  const result = await call(input);
  expect(result).toMatchObject({ status: "estimated", estimate: { sorPercent: percentage, grossAnnualTotal: gross } });
  expect(result.disclaimer).toBe("Estimate for planning. Not an award and not official guidance.");
  expect((result.askNext as string[]).length).toBeLessThanOrEqual(2);
});

it.each(followUps)("Q%s: asks for missing enrollment facts and calculates a separate example", async (_, input, example, percentage, gross) => {
  const result = await call(input);
  expect(result.status).toBe("needs_input");
  expect(result.estimate).toBeUndefined();
  expect(result.askNext).not.toEqual([]);
  expect(await call(example)).toMatchObject({ status: "estimated", estimate: { sorPercent: percentage, grossAnnualTotal: gross } });
});

it.each(review)("Q%s: keeps the school decision separate from the numerical contrast", async (_, schoolReview, example, percentage, gross) => {
  const result = await call({ schoolReview });
  expect(result.status).toBe("review_required");
  expect(result.estimate).toBeUndefined();
  expect(result.askNext).not.toEqual([]);
  expect(await call(example)).toMatchObject({ status: "estimated", estimate: { sorPercent: percentage, grossAnnualTotal: gross } });
});

it("Q5 does not use an offer or disbursement as a statutory cap", async () => {
  const result = await call(ug(6, 6));
  expect(result).toMatchObject({ estimate: { sorPercent: 0.5 }, assumptions: expect.arrayContaining([
    expect.objectContaining({ fact: "costOfAttendance" }), expect.objectContaining({ fact: "loanPeriod" }),
  ]) });
});

it("Q16 separates an annual example from the true one-term contrast", async () => {
  const ordinary = ug(11, 12);
  const annual = await call(ordinary);
  const single = await call({ ...ordinary, singleTermPaymentPeriod: "term1" });
  expect(annual).toMatchObject({ estimate: { sorPercent: 0.96, grossAnnualTotal: 7200 } });
  expect(single).toMatchObject({ estimate: { sorPercent: 0.92, grossAnnualTotal: 3450 } });
});
