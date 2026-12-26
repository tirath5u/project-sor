import { expect, test } from "vitest";
import { composeAnswer } from "./compose";
import { readPlainly } from "./plain-reader";
import { topicText } from "./topics";

test("reads credits that carry a full time or half time label without the AI service", () => {
  const facts = readPlainly(["i was full time in fall 12 credits and half time in spring 6, undergrad second year independent"]);
  expect(facts?.terms?.map((t) => t.credits)).toEqual([12, 6]);
  expect(composeAnswer(facts!).answer).toContain("75%");
  // Two full-time labels may be the school's own numbers, so Ed does not guess.
  expect(readPlainly(["grad student, full time in fall 9 and full time in spring 9, i take 6"])).toBeNull();
});

test("loan type answers do not open with a bare yes, no, or both", () => {
  expect(topicText("whichLoans")).toMatch(/^Both Subsidized and Unsubsidized Loans are reduced/);
  expect(topicText("parentPlus")).toMatch(/^Parent PLUS Loans are not reduced/);
});
