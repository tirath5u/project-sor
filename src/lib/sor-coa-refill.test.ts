import { expect, it } from "vitest";
import { calculateSOR, defaultInputs } from "./sor";

function borrower(coa: number) {
  const input = defaultInputs();
  Object.assign(input, {
    coa, otherAid: 1000, annualNeed: 3000, gradeLevel: "g1",
    dependency: "dependent", numStandardTerms: 2, ayFtCredits: 24,
  });
  input.terms.term3.enabled = false;
  input.terms.term1.enrolledCredits = 6;
  input.terms.term2.enrolledCredits = 6;
  return input;
}

it("R-015 matches audited V57 Excel and never refills a budget-constrained baseline", () => {
  const result = calculateSOR(borrower(5000));
  expect(result).toMatchObject({
    sorPctRounded: 0.5, reducedSub: 1500, reducedUnsub: 500,
    shiftedToUnsub: 0, totalFinalUnsub: 500,
    termResults: [{ finalUnsub: 250 }, { finalUnsub: 250 }],
  });
});

it("preserves the need-based mix when cost of attendance does not bind", () => {
  expect(calculateSOR(borrower(6500))).toMatchObject({
    sorPctRounded: 0.5, reducedSub: 1500, reducedUnsub: 1250,
  });
});
