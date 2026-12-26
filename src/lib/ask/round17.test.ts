import { expect, test } from "vitest";
import { composeAnswer } from "./compose";
import { keepStatedFacts, Reading } from "./read-question";

const asked = "is a certificate student included, 6 credits both terms, first year independent";
const form = { topics: ["whoIsCovered"], wantsEstimate: false, level: "undergraduate", year: "first", dependency: "independent", terms: [{ credits: 6 }, { credits: 6 }] };
const answer = (change: object, words = asked) => composeAnswer(keepStatedFacts(Reading.parse({ ...form, ...change }), words)).answer;

test("a fact the form left out is taken from the student's words", () => {
  for (const missing of [{ year: undefined }, { dependency: undefined }, { terms: undefined }, { terms: [{ credits: 6 }] }]) {
    expect(answer(missing), JSON.stringify(missing)).toContain("Estimated limit for the year: $1,750 Subsidized and $3,000 Unsubsidized.");
  }
});

test("Ed asks for what is missing and does not guess the level", () => {
  const reply = answer({ level: undefined });
  expect(reply).toContain("To estimate your amount, I need one more thing.");
  expect(reply).not.toContain("Estimated limit");
});

test("unclear dependency is not filled in", () => {
  expect(answer({ dependency: undefined }, "is a certificate student included, 6 credits both terms, first year, not sure if independent")).not.toContain("Estimated limit");
});

test("the percentage answer says how it is calculated", () => {
  expect(composeAnswer(Reading.parse({ topics: ["rounding"], wantsEstimate: false })).answer).toContain("your credits for the year divided by the full-time credits");
});
