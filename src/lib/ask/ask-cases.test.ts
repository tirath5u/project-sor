import { expect, it } from "vitest";
import { cases, check } from "../../../scripts/ask-cases";
import { composeAnswer } from "./compose";
import { Reading } from "./read-question";

const terms = (...credits: number[]) => credits.map((c) => ({ credits: c }));
const graduate = { level: "graduate" }, professional = { level: "professional" };
it("matches the calculator in the summer example", () => {
  const pct = (summer?: number) => composeAnswer(Reading.parse({ ...graduate, terms: terms(6, 6), fullTimePerTerm: 12, ...(summer ? { summer: { credits: summer, fullTime: 12 } } : {}), topics: [], wantsEstimate: true })).answer;
  expect(pct()).toContain("50%");
  expect(pct(12)).toContain("67%");
  expect(pct(6)).toContain("50%");
});

it.each([
  ["Part time MSW", { ...graduate, terms: terms(6, 6), fullTimePerTerm: 12 }],
  ["part time MBA", { ...graduate, terms: terms(3, 3), fullTimePerTerm: 9 }],
  ["BSN student", { level: "undergraduate", dependency: "independent", year: "thirdOrHigher", terms: terms(8, 8), fullTimePerTerm: 12 }],
  ["PhD student, 1", { ...graduate, terms: terms(1, 1), fullTimePerTerm: 1 }],
  ["3L law", { ...professional, terms: terms(10, 14), fullTimePerTerm: 12 }],
  ["first year law", { ...professional, terms: terms(9, 9), fullTimePerTerm: 12 }],
  ["I'm a dependent sophomore", { level: "undergraduate", dependency: "dependent", year: "second", terms: terms(12, 9) }],
])("gives the expected amount: %s", (start, facts) => {
  const item = cases.find((c) => c.say[0]!.startsWith(start))!;
  expect(check(composeAnswer(Reading.parse({ ...facts, topics: [], wantsEstimate: true })).answer, item)).toEqual([]);
});
