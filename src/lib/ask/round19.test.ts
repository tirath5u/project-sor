import { expect, test } from "vitest";
import { composeAnswer } from "./compose";
import { keepStatedFacts, lastTermOnly, Reading } from "./read-question";

const answer = (words: string, change: object) => composeAnswer(keepStatedFacts(Reading.parse({ topics: [], wantsEstimate: true, level: "undergraduate", ...change }), words)).answer;
const senior = { year: "thirdOrHigher", dependency: "dependent" };

test("a last spring term after no fall enrollment uses the proration rule", () => {
  const words = "last semester is spring, i was not enrolled in fall, senior dependent, 6 credits";
  for (const terms of [{ terms: [{ credits: 6 }], numberOfTerms: 1 }, { terms: [{ credits: 0 }, { credits: 6 }] }, { terms: [{ credits: 6 }], singleTermLoan: true }]) {
    const reply = answer(words, { ...senior, ...terms });
    expect(reply, JSON.stringify(terms)).toContain("uses standard proration instead");
    expect(reply).not.toContain("Estimated limit");
  }
  expect(lastTermOnly("my last semester is spring, 12 credits in fall and 6 in spring")).toBe(false);
});

test("one term never gets the whole year's limit", () => {
  const reply = answer("dependent sophomore, 6 credits, spring", { year: "second", dependency: "dependent", terms: [{ credits: 6 }], numberOfTerms: 1 });
  expect(reply).toContain("one-term loan: $1,125 Subsidized and $500 Unsubsidized");
});

test("a program one semester long uses the proration rule", () => {
  const facts = { year: "first", dependency: "independent", terms: [{ credits: 12 }], singleTermLoan: true };
  expect(answer("my program is only one semester long, 12 credits, first year independent", facts)).toContain("uses standard proration instead");
  expect(answer("my loan is only for one semester, 12 credits, first year independent", facts)).toContain("Estimated limit for this one-term loan");
});
