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
  for (const s of [
    "after my loan was paid", "my fall loan has already been disbursed", "My loan got paid in September",
    "My fall loan paid. Then I dropped two classes. Why is my spring loan $0?",
    "What happens if I drop a class after my loan was paid?",
    "I dropped 6 credits after my loan was paid, will I get $0 if I take 6 in spring?",
    "If I drop to 6 credits, my fall loan was already paid, so what happens?",
    "I already got my fall loan and then dropped to 6 credits",
    "My loan already came in and I dropped two classes",
    "I got my refund, then dropped 2 classes",
    "I dropped a class after I received my first disbursement",
  ]) expect(loanWasPaid(s), s).toBe(true);
  for (const s of [
    "my loan was not paid", "when will my loan be paid", "I dropped before my loan was paid", "my loan was paid off", "how much loan can I get",
    "what if my loan was paid", "I haven't received my loan", "has my loan been disbursed", "I got my loan offer for spring", "why was my loan cut when I got my loan reduced",
    "I will drop once my loan was paid", "my loan was paid last year", "I got my tax refund", "I dropped before I got my refund",
  ]) expect(loanWasPaid(s), s).toBe(false);
});

test("a hypothetical drop after payment shows no term amounts", () => {
  const { answer } = composeAnswer(keepStatedFacts(reading, "I am a dependent freshman with 12 credits. What happens if I drop to 6 in fall after my loan was paid, and take 6 in spring?"));
  expect(answer).toContain("it can be $0");
  expect(answer).not.toContain("By term:");
});
