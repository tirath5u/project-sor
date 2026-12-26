import { expect, test } from "vitest";
import { composeAnswer } from "./compose";
import { keepStatedFacts, loanWasPaid, Reading } from "./read-question";

const question = "I am a dependent freshman. I dropped 6 of my 12 fall credits after my loan was paid, and I am taking 6 in spring. What happens to my spring loan?";
const reading = Reading.parse({ topics: ["midYearChange"], wantsEstimate: true, level: "undergraduate", year: "first", dependency: "dependent", terms: [{ credits: 6 }, { credits: 6 }] });

test("a loan paid without an amount never shows spring money as if nothing was paid", () => {
  const { answer } = composeAnswer(keepStatedFacts(reading, question));
  expect(answer).toContain("$1,750 Subsidized");
  expect(answer).toContain("it can be $0");
  expect(answer).not.toContain("By term:");
  expect(answer).not.toContain("nothing has been paid");
});

test("with the amount, the answer matches ED FAQ question 17", () => {
  const { answer } = composeAnswer({ ...keepStatedFacts(reading, question), alreadyPaid: 2750 });
  expect(answer).toContain("$0 is left for the rest of the year");
});

test("reads only a payment that already happened", () => {
  for (const s of ["after my loan was paid", "my fall loan has already been disbursed", "My loan got paid in September"]) expect(loanWasPaid(s), s).toBe(true);
  for (const s of ["my loan was not paid", "when will my loan be paid", "I dropped before my loan was paid", "my loan was paid off", "how much loan can I get"]) expect(loanWasPaid(s), s).toBe(false);
});
