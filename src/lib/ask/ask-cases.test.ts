import { expect, it } from "vitest";
import { cases, check } from "../../../scripts/ask-cases";
import { composeAnswer } from "./compose";
import { keepStatedFacts, Reading } from "./read-question";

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

const answerTo = (form: object) => composeAnswer(Reading.parse({ topics: [], wantsEstimate: true, ...form })).answer;
const freshman = { level: "undergraduate", year: "first", dependency: "dependent", fullTimePerTerm: 12 };

it("subtracts what was already paid, as in ED FAQ question 17", () => {
  const none = answerTo({ ...freshman, terms: terms(6, 6), alreadyPaid: 2750 });
  expect(none).toContain("$0 is left for the rest of the year");
  expect(none).not.toContain("nothing has been paid yet");
  expect(answerTo({ ...freshman, terms: terms(9, 9), alreadyPaid: 2000 })).toContain("up to $2,125");
  expect(answerTo({ ...freshman, terms: terms(6, 6), alreadyPaid: 3000 })).toContain("does not have to be recalculated");
});

it("reads a yearly full-time number and applies the lifetime balance before the percentage", () => {
  const senior = { level: "undergraduate", year: "thirdOrHigher", dependency: "independent", terms: terms(6, 6), summer: { credits: 12 }, notSubsidized: true };
  for (const fullTime of [{ fullTimePerYear: 36 }, { fullTimePerTerm: 36 }]) {
    const answer = answerTo({ ...senior, ...fullTime, lifetimeLeft: 4000 });
    expect(answer).toContain("$2,680 in total");
    expect(answer).toContain("67%");
    expect(answer).not.toContain("Subsidized and");
  }
  // A balance above the annual limit changes nothing.
  expect(answerTo({ ...senior, fullTimePerYear: 36, lifetimeLeft: 20000 })).toContain("$8,375 Unsubsidized");
});

it("estimates a one-term loan for a transfer student and states the assumption", () => {
  const answer = answerTo({ ...freshman, year: "second", terms: terms(9), singleTermLoan: true, topics: ["transferOrProgramChange"] });
  expect(answer).toContain("$1,688 Subsidized and $750 Unsubsidized");
  expect(answer).toContain("no federal loans from another school");
  expect(answer).not.toContain("can't give you a dependable number");
});

it("gives both Grad PLUS methods when the budget and exception are known", () => {
  const answer = answerTo({ ...graduate, terms: terms(6, 9), fullTimePerTerm: 9, costOfAttendance: 29000, otherAid: 2000, interimException: true, topics: ["gradPlus", "interimException"] });
  for (const amount of ["$17,015", "$8,288", "$5,395"]) expect(answer).toContain(amount);
});

it("asks instead of treating one stated term as the whole year", () => {
  const facts = { ...freshman, terms: terms(6), topics: [], wantsEstimate: true };
  const text = "dependent freshman, 6 in spring, 12 is full time";
  expect(keepStatedFacts(Reading.parse(facts), text).terms).toBeUndefined();
  expect(keepStatedFacts(Reading.parse({ ...facts, singleTermLoan: true }), text).terms).toHaveLength(1);
  expect(keepStatedFacts(Reading.parse({ ...facts, distribution: "equal" }), "how does it split by term").distribution).toBeUndefined();
});
