import { expect, test } from "vitest";
import { composeAnswer } from "./compose";
import { pickTopic } from "./plain-topics";
import { Reading } from "./read-question";

const facts = { topics: ["whoIsCovered"], wantsEstimate: false, level: "undergraduate", year: "first", dependency: "independent", terms: [{ credits: 6 }, { credits: 6 }] };

test("asking who is covered with complete facts also gets the amount", () => {
  const answer = composeAnswer(Reading.parse(facts)).answer;
  expect(answer).toContain("It applies to every student who borrows");
  expect(answer).toContain("50%");
  expect(composeAnswer(Reading.parse({ ...facts, year: undefined })).answer).not.toContain("Estimated limit");
});

test("the difference between the two loans gets a short answer", () => {
  expect(pickTopic("whats the difference between subsidized and unsubsidized")).toBe("subVsUnsub");
  expect(pickTopic("what is an unsubsidized loan")).toBe("subVsUnsub");
  expect(composeAnswer(Reading.parse({ topics: ["subVsUnsub"], wantsEstimate: false })).answer).toContain("only for undergraduates with financial need");
});
