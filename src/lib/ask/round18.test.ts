import { expect, test } from "vitest";
import { composeAnswer } from "./compose";
import { keepStatedFacts, lastTermOnly, Reading } from "./read-question";

test("an undergraduate taking only a last spring term gets the proration rule, not an amount", () => {
  const words = "im a senior graduating in may, 6 credits spring only, dependent";
  const form = Reading.parse({ topics: [], wantsEstimate: true, level: "undergraduate", year: "thirdOrHigher", dependency: "dependent", singleTermLoan: true, terms: [{ credits: 6 }] });
  const { answer } = composeAnswer(keepStatedFacts(form, words));
  expect(answer).toContain("uses standard proration instead");
  expect(answer).not.toContain("Estimated limit");
});

test("graduating in May after a full year is not one last term", () => {
  expect(lastTermOnly("senior graduating in may, only taking spring classes")).toBe(true);
  for (const text of ["senior graduating in may, 6 credits each term", "graduating in may, 12 in fall and only 6 in spring", "dependent sophomore, 6 credits spring only"]) expect(lastTermOnly(text), text).toBe(false);
});
