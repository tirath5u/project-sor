import { expect, test } from "vitest";
import { composeAnswer } from "./compose";
import { keepStatedFacts, Reading } from "./read-question";

const answer = (words: string, change: object) => composeAnswer(keepStatedFacts(Reading.parse({ topics: [], wantsEstimate: true, level: "undergraduate", year: "first", dependency: "dependent", ...change }), words)).answer;

test("starting in January is one term, not a fall and a spring", () => {
  const words = "im starting college in january, 6 credits, dependent freshman";
  for (const change of [{ terms: [{ credits: 6 }, { credits: 6 }] }, { terms: [{ credits: 6 }] }, { terms: [{ credits: 0 }, { credits: 6 }] }]) {
    const reply = answer(words, change);
    expect(reply, JSON.stringify(change)).toContain("one-term loan: $875 Subsidized and $500 Unsubsidized");
    expect(reply).not.toContain("- Fall");
  }
  expect(answer("starting in january, 6 credits each term, dependent freshman", { terms: [{ credits: 6 }, { credits: 6 }] })).toContain("Estimated limit for the year");
});

test("not going in spring is zero credits", () => {
  const reply = answer("i was full time in fall 12 credits and im not going in spring, freshman dependent", { terms: [{ credits: 12 }, { credits: 0 }] });
  expect(reply).toContain("Estimated limit for the year: $1,750 Subsidized and $1,000 Unsubsidized");
  expect(reply).toContain("- Spring: $0");
});

test("a one-semester program gets the proration rule when the form leaves out the level", () => {
  const words = "my program is only one semester long, 12 credits, first year independent";
  const facts = { dependency: "independent", terms: [{ credits: 12 }], singleTermLoan: true };
  expect(answer(words, { ...facts, level: undefined })).toContain("uses standard proration instead");
  expect(answer(words, { ...facts, level: "graduate" })).not.toContain("uses standard proration instead");
});
