import { expect, test } from "vitest";
import { composeAnswer } from "./compose";
import { Reading } from "./read-question";

const answer = (fall: number, spring: number) => composeAnswer(Reading.parse({
  topics: [], wantsEstimate: true, level: "graduate", terms: [{ credits: fall }, { credits: spring }], fullTimePerTerm: 9, alreadyPaid: 10250,
})).answer;

test("after fall is paid, a below-half-time spring says plainly that nothing more is paid", () => {
  expect(answer(9, 3)).toContain("Your next payment would be $0, because 3 credits is below half time");
  expect(answer(9, 3)).toContain("$3,485");
  expect(answer(9, 6)).toContain("That leaves up to");
});
